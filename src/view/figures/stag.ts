/**
 * Those who gallop: the stag of the Wild Hunt and everybody who rides like it.
 *   moon    Linnea's stag: a living animal of dark glass with starlight in it, antlers of white light
 *   rime    the same after Rime Riders: ice, white to the tips
 *   hunt    as it runs through the Horde: brighter, with a cloaked rider, gone at the hooves
 *   knight  the three riders of the Knights' Hall: white horses in the owner's colour, lances down (flesh and steel, drawn like every figure)
 * One skeleton, one gallop, one instanced draw each. Spirits are solid in the FX layer, so that limbs never add up, and carry a hard rim of light instead of ink.
 */
import * as THREE from 'three';
import { lerp, smooth, TAU } from '@/core/math';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';
import { FigureBuilder, LOD, M, ball, lathe, loft, plate, rod, sheet, tube, type PartOpts, type Ring } from './builder';
import { detail } from '@/core/detail';
import { SKIN_GLSL, figUniforms, figureDepth, figureMaterial, type FigUniforms } from './material';
import { folds } from './parts';
import { BoneTexture, Rig, type BoneDef } from './rig';

export type StagLook = 'moon' | 'rime' | 'hunt' | 'knight';
type P3 = [number, number, number];
const ROWS = 4, KNEE = 0.64, HY = 1.36, FY = 1.30;
const DEFS: BoneDef[] = [
  { name: 'body', at: [0, 1.50, 0] }, { name: 'neck', parent: 'body', at: [0, 1.66, 0.60] }, { name: 'head', parent: 'neck', at: [0, 2.40, 1.12] }, { name: 'tail', parent: 'body', at: [0, 1.72, -0.90] }, { name: 'mane', parent: 'neck', at: [0, 2.20, 0.90] },
  { name: 'rider', parent: 'body', at: [0, 1.80, -0.08] }, { name: 'rhead', parent: 'rider', at: [0, 2.40, 0.0] }, { name: 'rcape', parent: 'rider', at: [0, 2.30, -0.16] }, { name: 'lance', parent: 'rider', at: [-0.27, 2.02, 0.10] },
  ...(['HL', 'HR', 'FL', 'FR'] as const).flatMap((n): BoneDef[] => { const s = n[1] === 'L' ? 1 : -1, f = n[0] === 'F', y = f ? FY : HY, z = f ? 0.46 : -0.62; return [{ name: 'u' + n, parent: 'body', at: [s * 0.18, y, z] }, { name: 'l' + n, parent: 'u' + n, at: [s * 0.18, y - KNEE, z + (f ? 0.02 : -0.10)] }]; }),
];
/** what a part is made of; every look has its own paint for it. Spirits: the colour channel says which tone a part belongs to (r darker, g light of its own, b how far down a leg) */
type Stuff = 'coat' | 'leg' | 'dark' | 'light' | 'mane' | 'cloth' | 'hem' | 'steel' | 'gold' | 'eye' | 'face';
const SPIRIT: Record<Stuff, string> = { coat: '#000000', leg: '#000000', dark: '#ff0000', light: '#00ff00', mane: '#00ff00', cloth: '#ff0000', hem: '#00ff00', steel: '#000000', gold: '#00ff00', eye: '#00ff00', face: '#ff0000' };
const LIVING: Record<Stuff, Partial<PartOpts>> = { coat: { mat: M.felt, color: '#f4f1f8' }, leg: { mat: M.felt, color: '#f4f1f8' }, dark: { mat: M.leather, color: '#5b4a62' }, light: { mat: M.brass, color: '#f2bd48' }, mane: { mat: M.cloth, color: '#c9b6ea' }, cloth: { mat: M.cloth, tint: true }, hem: { mat: M.cloth, color: '#fbf2dc' }, steel: { mat: M.steel, color: '#cfdaee' }, gold: { mat: M.brass, color: '#f2bd48' }, eye: { mat: M.flat, color: '#2b2438' }, face: { mat: M.flat, color: '#1f2744' } };
type Add = (g: THREE.BufferGeometry, bone: string, s: Stuff, o?: Partial<PartOpts>) => void;
const along = (r: Ring[], seg: number): THREE.BufferGeometry => loft(r, { seg, sub: 2 }).rotateX(Math.PI / 2); // y of the rings runs toward the head, front = belly

function beast(add: Add, horse: boolean): void {
  add(along([{ y: -1.00, w: 0 }, { y: -0.92, w: 0.17, f: 0.14, b: 0.18 }, { y: -0.66, w: 0.275, f: 0.25, b: 0.30 }, { y: -0.22, w: 0.225, f: 0.22, b: 0.25 }, { y: 0.15, w: 0.245, f: 0.35, b: 0.245 }, { y: 0.50, w: 0.285, f: 0.44, b: 0.34 }, { y: 0.80, w: 0.215, f: 0.28, b: 0.34 }, { y: 0.96, w: 0 }], 14), 'body', 'coat');
  add(loft([{ y: -0.26, w: 0 }, { y: -0.12, w: 0.22, f: 0.24, b: 0.24 }, { y: 0.20, w: 0.185, f: 0.24, b: 0.20 }, { y: 0.55, w: 0.135, f: 0.18, b: 0.16 }, { y: 0.90, w: 0.108, f: 0.115, b: 0.13 }, { y: 1.02, w: 0 }], { seg: 12, sub: 2 }).rotateX(0.60), 'neck', 'coat');
  add(along([{ y: -0.18, w: 0 }, { y: -0.08, w: 0.120, f: 0.12, b: 0.12 }, { y: 0.08, w: 0.128, f: 0.125, b: 0.13 }, { y: 0.28, w: 0.080, f: 0.105, b: 0.06, z: 0.02 }, { y: 0.46, w: 0.066, f: 0.085, b: 0.035, z: 0.05 }, { y: 0.55, w: 0, z: 0.05 }], 12), 'head', 'coat'); add(ball(0.040, 8, 0.8), 'head', 'dark', { at: [0, -0.02, 0.53] });
  for (const s of [1, -1]) { const l = horse ? 0.18 : 0.30; add(sheet((u, v, q) => { const w = (horse ? 0.055 : 0.085) * Math.sin(Math.min(1, v * 1.15 + 0.10) * Math.PI * 0.92); q.set(s * (0.085 + l * v * (horse ? 0.35 : 1)), 0.10 + (horse ? l : 0.07) * v + (u - 0.5) * 2 * w * (horse ? 0.2 : 1), -0.05 - 0.10 * v + (horse ? (u - 0.5) * 2 * w : 0)); }, 2, 5, { thick: 0.03 }), 'head', 'coat'); add(ball(0.030, 7, 1.25, 1.1), 'head', 'eye', { at: [s * 0.110, 0.050, 0.135] }); }
  for (const n of ['HL', 'HR', 'FL', 'FR']) {
    const f = n[0] === 'F', kz = f ? 0.02 : -0.10, h = f ? FY : HY, L = h - KNEE; add(loft(f ? [{ y: -KNEE - 0.05, w: 0, z: kz }, { y: -KNEE, w: 0.060, z: kz }, { y: -0.30, w: 0.078, z: 0.02 }, { y: 0.02, w: 0.135, f: 0.16 }, { y: 0.22, w: 0 }] : [{ y: -KNEE - 0.05, w: 0, z: kz }, { y: -KNEE, w: 0.060, z: kz }, { y: -0.34, w: 0.092, f: 0.11, z: 0.06 }, { y: -0.06, w: horse ? 0.110 : 0.155, f: horse ? 0.17 : 0.24, z: 0.03 }, { y: 0.24, w: 0 }], { seg: 9, sub: 1 }), 'u' + n, 'coat');
    add(tube([[0, 0.03, 0], [0, -L * 0.5, 0.02], [0, -L + 0.13, 0.04], [0, -L + 0.07, 0.07]], (t) => (0.053 - 0.018 * t) * (horse ? 1.25 : 1) + (horse ? 0.016 * t * t : 0), 7, 5), 'l' + n, 'leg', horse ? {} : { color: (p) => new THREE.Color(0, 0, Math.min(1, Math.max(0, -p.y / L))).getHex() }); add(loft([{ y: -L - 0.01, w: 0.060, f: 0.10, b: 0.05, z: 0.08 }, { y: -L + 0.10, w: 0.040, z: 0.055 }], { seg: 7, sub: 1, bot: true, top: true }), 'l' + n, 'dark');
  }
}
/** antlers as wide as the animal is long: a main beam sweeping out and forward, tines like drawn strokes; a mane that burns like a white flame */
function crown(add: Add): void {
  for (const s of [1, -1]) {
    const T = (p: P3[], r0: number, r1: number): void => add(tube(p.map(([x, y, z]) => [s * x, y, z] as P3), (t) => lerp(r0, r1, t), 5, p.length * 3), 'head', 'light');
    T([[0.06, 0.10, -0.02], [0.24, 0.38, -0.24], [0.58, 0.70, -0.34], [0.84, 1.10, -0.14], [0.78, 1.54, 0.18]], 0.074, 0.014); T([[0.09, 0.18, -0.06], [0.17, 0.28, 0.22], [0.20, 0.52, 0.44]], 0.052, 0.012); T([[0.38, 0.52, -0.30], [0.42, 0.74, 0.02], [0.38, 1.06, 0.20]], 0.052, 0.012); T([[0.66, 0.84, -0.30], [0.58, 1.14, -0.22], [0.46, 1.44, -0.06]], 0.048, 0.012); T([[0.82, 1.04, -0.18], [1.06, 1.22, -0.16], [1.18, 1.52, -0.02]], 0.048, 0.012); T([[0.83, 1.28, 0.0], [0.98, 1.50, 0.10], [0.98, 1.76, 0.24]], 0.040, 0.010);
  }
  for (const [y, z, s] of [[0.44, 0.50, 0.34], [0.18, 0.38, 0.42], [-0.12, 0.22, 0.40]] as const) add(sheet((u, v, q) => { const w = 0.19 * Math.sqrt(Math.max(0, 1 - v)) * (0.7 + 0.6 * v), a = (u - 0.5) * 2; q.set(a * w, y - v * s, z + 0.05 + 0.10 * Math.sin(v * 2.4) - Math.abs(a) * w * 0.5); }, 4, 4, { thick: 0.05 }), 'neck', 'mane');
  for (const [x, z, l, r] of [[0, 0.02, 0.62, 0.2], [0.06, -0.22, 0.60, -0.1], [-0.06, -0.24, 0.56, 0.1], [0.03, -0.48, 0.54, 0.0]] as const) add(sheet((u, v, q) => { const a = (u - 0.5) * 2, w = 0.085 * Math.sin(Math.min(1, v * 0.9 + 0.18) * Math.PI); q.set(x * (1 + v) + 0.06 * Math.sin(v * 5 + r * 9) * v, 0.12 + z * 0.9 + a * w + 0.14 * Math.sin(v * 2.6), -0.12 + z * 0.55 - v * l); }, 2, 6, { thick: 0.035 }), 'mane', 'mane');
  add(loft([{ y: -0.42, w: 0 }, { y: -0.24, w: 0.060 }, { y: -0.04, w: 0.085 }, { y: 0.06, w: 0 }], { seg: 7, sub: 1 }).rotateX(0.9), 'tail', 'mane');
}
/** the one on its back: cloak, hood and a spear for the Hunt, a helmet and a lance for the hall */
function rider(add: Add, k: boolean): void {
  const S = 1.42; for (const s of [1, -1]) { add(tube([[s * 0.10, 0.02, 0.02], [s * 0.29, -0.10, 0.26], [s * 0.30, -0.44, 0.16], [s * 0.29, -0.52, 0.18]], (t) => 0.105 - 0.045 * t, 7, 6), 'rider', k ? 'steel' : 'dark'); add(loft([{ y: 0, w: 0.056, f: 0.16, b: 0.06 }, { y: 0.07, w: 0.05, f: 0.07 }], { seg: 7, sub: 1, bot: true, top: true }), 'rider', k ? 'steel' : 'dark', { at: [s * 0.29, -0.60, 0.17] }); }
  add(loft([{ y: -0.10, w: 0.165, f: 0.15 }, { y: 0.06, w: 0.135, f: 0.120 }, { y: 0.28, w: 0.190, f: 0.155, b: 0.14 }, { y: 0.48, w: 0.165, f: 0.120 }, { y: 0.58, w: 0.070 }], { seg: 11, sub: 1, top: true }), 'rider', k ? 'hem' : 'dark'); add(loft([{ y: -0.28, w: 0.30, f: 0.30, b: 0.32 }, { y: -0.08, w: 0.235, f: 0.21 }, { y: 0.10, w: 0.145, f: 0.130 }], { seg: 12, sub: 1, warp: folds(6, 0.10) }), 'rider', k ? 'hem' : 'cloth');
  for (const s of [1, -1]) { add(ball(0.095, 8, 0.85), 'rider', k ? 'steel' : 'cloth', { at: [s * 0.215, 0.46, 0] }); if (s > 0) { add(tube([[0.21, 0.43, 0], [0.275, 0.22, 0.05], [0.16, 0.16, 0.30]], (t) => 0.062 - 0.016 * t, 7, 6), 'rider', k ? 'steel' : 'dark'); add(ball(0.055, 7), 'rider', 'dark', { at: [0.15, 0.16, 0.32] }); } }
  add(tube([[0.0, 0.0, 0.0], [-0.055, 0.14, -0.10], [0.05, 0.42, -0.10]], (t) => 0.050 + 0.014 * t, 7, 6), 'lance', k ? 'steel' : 'dark'); add(ball(0.056, 7), 'lance', 'dark');
  if (k) { const P = { rot: [1.48, 0, 0] as P3 }; add(lathe([[0, -0.52], [0.030, -0.50, 0], [0.034, 0.06, 0], [0.110, 0.10, 0], [0.040, 0.22, 0], [0.034, 1.60, 0], [0, 1.62]], 7), 'lance', 'hem', P); add(lathe([[0.040, 0.10, 0], [0.118, 0.09, 0], [0.050, 0.21, 0]], 8), 'lance', 'gold', P); add(lathe([[0, 1.56], [0.052, 1.60, 0], [0, 1.92]], 5), 'lance', 'steel', P); add(sheet((u, v, q) => q.set(0.03 + 0.06 * Math.sin(v * 5.5) * v, 1.50 - v * 0.62, 0.03 + (0.5 + (u - 0.5) * (1 - v * 0.92)) * 0.22), 2, 6, { thick: 0.014 }), 'lance', 'cloth', P); } else { const P = { rot: [1.05, 0, 0] as P3 }; add(rod(0.020, 0.018, -0.85, 1.20, 6, 0), 'lance', 'dark', P); add(plate([[0, 0], [-0.085, 0.14], [0, 0.56], [0.085, 0.14]], 0.03, 0), 'lance', 'light', { at: [0, 0.59, 1.03], rot: [1.05, 0, 0] }); }
  add(sheet((u, v, q) => { const a = (u - 0.5) * 2, w = lerp(0.22, k ? 0.34 : 0.50, v), t = k ? 0 : 0.18 * v * Math.abs(((u * 3.5) % 1) - 0.5) * 2; q.set(a * w, 0.12 - v * (k ? 0.95 : 1.15) + t, -0.02 - 0.34 * Math.sin(Math.min(1, v * 1.5) * 1.57) + 0.62 * v * v + 0.10 * a * a * (1 - v * 0.6) + 0.045 * v * Math.cos(a * 7)); }, 9, 7, { thick: 0.02, flip: true }), 'rcape', 'cloth', k ? { pat: 'trim', pal: 'cream', fold: -5, uv: (_p, u, v) => [u, 1 - v] } : {});
  if (k) { const r = 0.126 * S; add(loft([{ y: 0.0, w: r * 0.62 }, { y: 0.06, w: r * 0.90, f: r * 0.96 }, { y: 0.17, w: r * 1.02, f: r * 1.08 }, { y: 0.27, w: r * 0.90 }, { y: 0.35, w: r * 0.46 }, { y: 0.37, w: 0 }], { seg: 12, sub: 1, bot: true }), 'rhead', 'steel'); add(sheet((u, v, q) => { const a = (u - 0.5) * 2.7; q.set(Math.sin(a) * r * 1.08, 0.165 + (v - 0.5) * 0.050, Math.cos(a) * r * 1.14); }, 9, 1, { thick: 0.016 }), 'rhead', 'face'); add(loft([{ y: 0.190, w: r * 1.08, f: r * 1.18, b: r * 1.10 }, { y: 0.212, w: r * 1.12, f: r * 1.24, b: r * 1.14 }, { y: 0.232, w: r * 1.02, f: r * 1.10 }], { seg: 12, sub: 1 }), 'rhead', 'gold'); add(loft([{ y: -0.04, w: r * 0.50, f: r * 0.9, b: 0 }, { y: 0.06, w: r * 0.86, f: r * 1.24, b: 0 }, { y: 0.138, w: r * 0.98, f: r * 1.22, b: 0 }], { seg: 10, sub: 1 }), 'rhead', 'steel'); for (const [x, l] of [[0, 1], [0.045, 0.78], [-0.045, 0.78]] as const) add(tube([[x * 0.3, 0.33, 0.09], [x, 0.49, -0.02], [x * 1.4, 0.46, -0.24 * l], [x * 1.6, 0.22, -0.46 * l], [x * 1.2, -0.04 + 0.12 * (1 - l), -0.50 * l]], (t) => 0.072 * Math.sin(Math.min(1, t * 0.92 + 0.10) * Math.PI) + 0.001, 5, 8, 0.7), 'rhead', 'cloth'); } else { const r = 0.20; add(loft([{ y: -0.08, w: r * 0.9, f: 0.04, b: r * 0.9 }, { y: 0.06, w: r * 1.05, f: 0.06, b: r * 1.15 }, { y: 0.22, w: r, f: r * 0.95, b: r * 1.15 }, { y: 0.34, w: r * 0.62, f: r * 0.5, b: r * 0.9, z: -0.05 }, { y: 0.44, w: 0, z: -0.16 }], { seg: 11, sub: 2 }), 'rhead', 'cloth'); for (const s of [1, -1]) { add(ball(0.030, 6, 0.8), 'rhead', 'eye', { at: [s * 0.064, 0.125, 0.150] }); add(tube([[s * 0.12, 0.26, 0.0], [s * 0.26, 0.40, -0.04], [s * 0.24, 0.66, 0.02]], (t) => 0.034 * (1 - t * 0.92), 5, 5), 'rhead', 'light'); add(tube([[s * 0.25, 0.44, -0.03], [s * 0.38, 0.54, 0.0], [s * 0.40, 0.70, 0.05]], (t) => 0.024 * (1 - t * 0.9), 4, 4), 'rhead', 'light'); } add(ball(r * 0.86, 9, 1, 0.9), 'rhead', 'face', { at: [0, 0.12, 0.0] }); }
}
/** a warhorse in the colours of the hall: cloth over its back with a pale border, a plate on the brow, a plaited mane */
function harness(add: Add): void {
  add(loft([{ y: -0.60, w: 0.425, f: 0.62, b: 1.02, e: 2.9 }, { y: -0.26, w: 0.372, f: 0.60, b: 0.98, e: 3 }, { y: 0.10, w: 0.330, f: 0.56, b: 0.91, e: 2.9 }, { y: 0.262, w: 0.190, f: 0.44, b: 0.72, e: 2.6 }, { y: 0.315, w: 0, f: 0.3, b: 0.4 }], { seg: 20, sub: 1, wall: 0.02, warp: folds(9, 0.045) }), 'body', 'cloth', { at: [0, 0, -0.06], pat: 'trim', pal: 'cream', fold: 9, uv: (p, u) => [u, (p.y + 0.61) / 0.92] }); add(loft([{ y: 0.20, w: 0.19, f: 0.26, b: 0.30 }, { y: 0.30, w: 0.18, f: 0.25, b: 0.30 }, { y: 0.34, w: 0.13, f: 0.18, b: 0.22 }], { seg: 10, sub: 1, top: true }), 'body', 'dark', { at: [0, 0, -0.08] });
  add(loft([{ y: -0.02, w: 0.245, f: 0.26, b: 0.26 }, { y: 0.28, w: 0.200, f: 0.25, b: 0.215 }, { y: 0.66, w: 0.140, f: 0.17, b: 0.16 }], { seg: 12, sub: 1 }).rotateX(0.60), 'neck', 'steel'); for (const y of [0.0, 0.28]) add(loft([{ y: y - 0.02, w: 0.245 - y * 0.16, f: 0.265 - y * 0.05, b: 0.265 - y * 0.16 }, { y: y + 0.02, w: 0.245 - y * 0.16, f: 0.262 - y * 0.05, b: 0.262 - y * 0.16 }], { seg: 12, sub: 1 }).rotateX(0.60), 'neck', 'gold');
  add(sheet((u, v, q) => { const a = (u - 0.5) * 2; q.set(a * lerp(0.095, 0.055, v), 0.150 - v * 0.10 - Math.abs(a) * 0.05, 0.02 + v * 0.42); }, 4, 3, { thick: 0.02 }), 'head', 'steel'); add(lathe([[0, 0], [0.035, 0.01, 0], [0, 0.26]], 6), 'head', 'gold', { at: [0, 0.155, 0.10], rot: [0.5, 0, 0] });
  for (let i = 0; i < 6; i++) { const t = i / 5; add(sheet((u, v, q) => { const a = (u - 0.5) * 2, w = 0.10 * Math.sin(Math.min(1, v * 0.85 + 0.2) * Math.PI); q.set(0.05 + 0.10 * Math.sin(v * 2), -0.62 * t + 0.16 + a * w - v * 0.18, -0.10 - 0.36 * t - v * 0.34); }, 2, 4, { thick: 0.04 }), 'mane', 'mane'); }
  for (const x of [-0.07, 0.07, 0]) add(sheet((u, v, q) => { const a = (u - 0.5) * 2, w = 0.10 * Math.sin(Math.min(1, v * 0.9 + 0.12) * Math.PI); q.set(x * (1 + v) + a * w, -v * 0.80, -0.02 - 0.20 * Math.sin(v * 2.4) - Math.abs(a) * 0.02); }, 2, 6, { thick: 0.05 }), 'tail', 'mane');
}
function sculpt(look: StagLook): THREE.BufferGeometry {
  LOD.k = detail.name === 'low' ? 1.5 : 1; const b = new FigureBuilder(new Rig(DEFS)), live = look === 'knight'; const add: Add = (g, bone, s, o = {}) => { if (live) b.add(g, { ...LIVING[s], ao: '', ...o, bone } as PartOpts); else { const { pat, pal, fold, uv, ...rest } = o; void pat; void pal; void fold; void uv; b.add(g, { mat: M.glow, color: SPIRIT[s], ao: '', ...rest, bone }); } };
  try { beast(add, live); if (live) harness(add); else crown(add); if (live || look === 'hunt') rider(add, live); } finally { LOD.k = 1; } return b.build({ ao: false });
}

/** dark tone, lit tone, rim, light of its own, the river of stars along the flank */
const TONES: Record<Exclude<StagLook, 'knight'>, [string, string, string, string, string]> = { moon: ['#131a4a', '#2c3f96', '#9fe2ff', '#f2fbff', '#7a5be0'], rime: ['#3f7fc4', '#8fd2f6', '#ffffff', '#ffffff', '#d8f4ff'], hunt: ['#22408f', '#5f8fe8', '#dff6ff', '#ffffff', '#9fb0ff'] };
const VS = /* glsl */`
uniform vec2 uResolution;
${SKIN_GLSL}
attribute vec3 color; uniform vec2 uLife[${ROWS}]; varying vec3 vT, vN, vK, vW; varying float vL, vH;
void main(){ mat4 m = figM(gl_InstanceID); vL = uLife[gl_InstanceID].x; vec4 p = m * vec4(position, 1.0); vT = position; vH = p.y; vK = color; vN = normalize((modelMatrix * instanceMatrix * vec4(mat3(m) * normal, 0.0)).xyz); vec4 w = modelMatrix * instanceMatrix * p; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; if (vL < 0.001) gl_Position = vec4(0.0, 0.0, 9.0, 1.0);
#ifdef LINE /* the same animal a little larger and dark, seen from inside: the line round antlers, mane and everything else of it that is as bright as a cloud */
  else { vec2 n = (projectionMatrix * vec4((viewMatrix * vec4(vN, 0.0)).xy, 0.0, 0.0)).xy; gl_Position.xy += n / max(length(n), 1e-4) * min(1.0, length(n) * 2.0) * (color.g > 0.5 ? max(1.3, uResolution.y * 0.0019) : max(0.7, uResolution.y * 0.0009)) * 2.0 / uResolution * gl_Position.w; }
#endif
}`;
const FS = /* glsl */`
uniform float uTime, uInvExp; uniform vec3 uTone[5]; varying vec3 vT, vN, vK, vW; varying float vL, vH;
vec3 h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/* stars that lie a little under the skin */
float stars(vec3 p, float k, float r){ vec3 q = p * k, i = floor(q), h = h3(i + 7.0); float d = length(fract(q) - 0.25 - 0.5 * h), w = max(fwidth(q.x) + fwidth(q.y), 0.02); return (1.0 - smoothstep(r - w, r + w, d)) * step(0.45, h.x) * (0.55 + 0.45 * sin(uTime * (2.0 + 4.0 * h.y) + h.z * 40.0)); }
void main(){
  // it comes and goes as brush strokes from tail to nose, not as dust
  float cut = vT.z * 0.30 + 0.42 + 0.10 * sin(vT.y * 9.0 + vT.x * 5.0), e = vL * 1.6 - cut; if (e < 0.0) discard;
#ifdef LINE
  if (vH < 0.26) discard; gl_FragColor = vec4(mix(uTone[0], uTone[1], 0.25) * 0.75 * uInvExp, 1.0); return;
#endif
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (!gl_FrontFacing) N = -N; float k = dot(N, normalize(vec3(-0.45, 0.80, 0.35))), w = max(fwidth(k), 0.02), fr = 1.0 - max(0.0, dot(N, V)), fw = max(fwidth(fr), 0.02);
  vec3 c = mix(uTone[0], uTone[1], smoothstep(0.28 - w, 0.28 + w, k)); if (vK.r > 0.5) c = mix(uTone[0] * 0.55, uTone[0] * 1.5, smoothstep(0.1 - w, 0.1 + w, k));
  vec3 P = vT - V * 0.05; float y = vT.y - 1.56 - 0.13 * sin(vT.z * 3.4 + 0.9), rv = 0.17 + 0.07 * sin(vT.z * 7.0 + 1.0), rw = max(fwidth(y), 0.01); // the river: two flat tones of dusk and a scatter of stars
  float a = 1.0 - smoothstep(rv - rw, rv + rw, abs(y)), b = 1.0 - smoothstep(rv * 0.42 - rw, rv * 0.42 + rw, abs(y + 0.03 * sin(vT.z * 11.0))); if (vK.g < 0.5) { c = mix(c, mix(c, uTone[4], 0.62), a * (1.0 - vK.r)); c = mix(c, uTone[4] * 1.25, b * 0.75 * (1.0 - vK.r)); c += uTone[2] * (1.5 * stars(P, 5.0, 0.085) + 1.1 * stars(P + 3.1, 9.0, 0.085) * (0.35 + a)); }
  c = mix(c, uTone[2], smoothstep(0.66 - fw, 0.66 + fw, fr) * (1.0 - vK.g) * (vK.r > 0.5 ? 0.65 : 1.0));
  // antlers and mane: white where the moon falls, ice blue on the other side, a step deeper toward the root
  if (vK.g > 0.5) { vec3 ice = mix(uTone[1], uTone[2], 0.62); c = mix(ice, uTone[3] * 1.15, smoothstep(0.36 - w, 0.36 + w, k)); c = mix(c, mix(uTone[1], uTone[2], 0.34), smoothstep(-0.50 + w, -0.50 - w, k)); }
  // down the legs the night thins out into light, hooves leave the picture in stripes
  c = mix(c, uTone[2], 0.75 * smoothstep(0.35, 1.0, vK.b)); c = mix(c, uTone[3] * 1.25, smoothstep(0.10, 0.06, e) * step(vL, 0.98)); if (vH < 0.26 && fract(vH * 11.0 + uTime * 2.0) > vH * 1.8 + 0.56) discard;
  gl_FragColor = vec4(c * uInvExp * 0.95, 1.0);
}`;

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mt = new THREE.Matrix4();
export class Stags {
  readonly group = new THREE.Group(); readonly rows = ROWS; readonly tris: number; /** the living ones: uPlayer is the colour of their cloth */ readonly uniforms: FigUniforms | null = null; private rig = new Rig(DEFS); private bt = new BoneTexture(DEFS.length, ROWS); private life = Array.from({ length: ROWS }, () => new THREE.Vector2()); private a: THREE.InstancedMesh; private line: THREE.InstancedMesh | null = null; private ix: Record<string, number>; private tones: { value: THREE.Color[] } | null = null;
  constructor(readonly look: StagLook = 'moon') {
    const g = sculpt(look); this.tris = g.userData.tris as number; this.ix = Object.fromEntries(this.rig.names.map((n, i) => [n, i]));
    if (look === 'knight') { const u = this.uniforms = figUniforms(this.bt, 0); u.uFx.value.z = 1; const m = figureMaterial(u); this.a = new THREE.InstancedMesh(g, m, ROWS); this.a.castShadow = this.a.receiveShadow = true; this.a.customDepthMaterial = figureDepth(m); }
    else { this.tones = { value: TONES[look].map((c) => new THREE.Color(c)) }; const uniforms = { tBones: { value: this.bt.tex }, uLife: { value: this.life }, uTone: this.tones, uTime: U.uTime, uInvExp: FX.uInvExp, uResolution: U.uResolution }; this.a = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }), ROWS);
      const l = this.line = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, defines: { LINE: '' } }), ROWS); l.instanceMatrix = this.a.instanceMatrix; l.renderOrder = -21; l.layers.set(LAYER.FX); l.frustumCulled = false; l.name = 'stag line'; this.group.add(l); this.a.renderOrder = -20; this.a.layers.set(LAYER.FX); }
    this.a.frustumCulled = false; this.a.name = 'stags ' + look; this.group.add(this.a); this.group.visible = false; mt.makeScale(0, 0, 0); for (let i = 0; i < ROWS; i++) this.a.setMatrixAt(i, mt);
  }
  /** the same animal in other tones (Rime Riders is taken in the middle of a run); only between spirits */
  tone(look: Exclude<StagLook, 'knight'>): void { this.tones?.value.forEach((c, i) => c.set(TONES[look][i])); }
  /** life 0..1: drawn into the air / wiped away */
  put(row: number, x: number, y: number, z: number, yaw: number, size: number, phase: number, life: number, buck: number): void {
    const r = this.rig, B = this.ix, w = phase * TAU, s1 = Math.sin(w), c1 = Math.cos(w), up = Math.sin(w + 0.6); this.life[row].x = life;
    r.set(B.body, v.set(0, 1.50 + 0.17 * Math.max(-0.4, up), 0), q.setFromEuler(e.set(-0.13 * c1 + buck * 0.12, 0, 0)));
    r.fk(B.neck, 0.20 + 0.15 * s1 + buck * 0.55, 0, 0); r.fk(B.head, -0.10 - 0.13 * s1 + buck * 0.35, 0, 0); r.fk(B.tail, 0.75 + 0.35 * c1, 0, 0.1 * s1); r.fk(B.mane, 0.14 * c1, 0.10 * s1, 0);
    // the rider gives way at hip and neck, the cloak flies, the spear stays where it points
    const lean = 0.30 + 0.13 * c1 + 0.10 * s1 + buck * 0.15; r.fk(B.rider, lean, 0, 0); r.pos[B.rider].y += 0.05 * Math.max(0, Math.sin(w - 0.3)); r.set(B.rider, r.pos[B.rider], r.quat[B.rider]); r.fk(B.rhead, -lean * 0.8, 0, 0); r.fk(B.rcape, 0.62 + 0.22 * Math.sin(w - 1.2), 0.06 * s1, 0); r.fk(B.lance, -lean + 0.13 * c1 + buck * 0.1, 0, 0);
    // a rotary gallop: hind pair, then front pair, then a moment with nothing on the ground
    this.leg('HL', 0, true, phase); this.leg('HR', 0.90, true, phase); this.leg('FL', 0.50, false, phase); this.leg('FR', 0.40, false, phase);
    this.bt.put(r, row); const k = this.look === 'knight' ? smooth(0, 0.6, life) : 1; mt.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), sc.setScalar(size * k)); this.a.setMatrixAt(row, mt); this.a.instanceMatrix.needsUpdate = true;
  }
  private leg(n: string, off: number, hind: boolean, phase: number): void { const B = this.ix, p = (phase + off) % 1, st = p < 0.34, k = st ? p / 0.34 : (p - 0.34) / 0.66, amp = hind ? 0.86 : 0.80, sw = st ? lerp(-amp, amp, k) : lerp(amp, -amp, smooth(0, 1, k)), fold = st ? 0.10 : Math.sin(Math.min(1, k * 1.15) * Math.PI) * (hind ? 1.25 : 1.75); this.rig.fk(B['u' + n], sw - (hind ? fold * 0.25 : fold * 0.40) + 0.05, 0, 0); this.rig.fk(B['l' + n], (hind ? 0.16 : 0.0) + fold, 0, 0); }
  clear(row: number): void { this.life[row].x = 0; if (this.look === 'knight') { mt.makeScale(0, 0, 0); this.a.setMatrixAt(row, mt); this.a.instanceMatrix.needsUpdate = true; } }
  sync(): void { this.group.visible = this.life.some((l) => l.x > 0.001); }
  dispose(): void { this.group.removeFromParent(); this.a.geometry.dispose(); (this.a.material as THREE.Material).dispose(); this.a.dispose(); if (this.line) { (this.line.material as THREE.Material).dispose(); this.line.dispose(); } this.bt.tex.dispose(); }
}
