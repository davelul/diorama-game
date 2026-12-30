/** Rank and file: stiff cast or turned toys with big heads and drawn faces, on a small shared rig. Every kind is one instanced draw call, well under 2000 triangles a head. */
import * as THREE from 'three';
import { clamp01, lerp, smooth, TAU } from '@/core/math';
import type { SoldierKind } from '@/sim/types';
import { detail } from '@/core/detail';
import { FigureBuilder, LOD, M, ball, lathe, loft, plate, rbox, rod, sheet, tube } from './builder';
import { brush, type FaceStyle } from './face';
import { figUniforms, figureDepth, figureMaterial, type FigUniforms } from './material';
import { BRASS, calm } from './parts';
import { BoneTexture, Rig, type BoneDef } from './rig';

export type TroopKind = Exclude<SoldierKind, 'stag'>;
type P3 = [number, number, number];
interface TroopSpec { rows: number; size: number; hip: number; neck: number; sh: [number, number]; hand: number; legW: number; head: number; face: FaceStyle; build(b: FigureBuilder, s: TroopSpec): void }
const E = M.enamel, FLESH = '#ffdcc0', NAVY = '#2b3f7d', RED = '#e03a30', BLACK = '#2f3046', WHITE = '#fdf6e6', TIN = '#cfd9ec', no = { ao: '' } as const;
const BONES = (s: TroopSpec): BoneDef[] => [
  { name: 'fig', at: [0, 0, 0] }, { name: 'hips', parent: 'fig', at: [0, s.hip, 0] }, { name: 'chest', parent: 'hips', at: [0, s.hip + 0.02, 0] }, { name: 'head', parent: 'chest', at: [0, s.neck, 0] }, { name: 'jaw', parent: 'head', at: [0, s.neck + 0.115, 0.03] }, { name: 'plume', parent: 'head', at: [0, s.neck, 0] },
  { name: 'armL', parent: 'chest', at: [s.sh[0], s.sh[1], 0] }, { name: 'armR', parent: 'chest', at: [-s.sh[0], s.sh[1], 0] }, { name: 'gearL', parent: 'armL', at: [s.sh[0], s.sh[1] - s.hand, 0] }, { name: 'gearR', parent: 'armR', at: [-s.sh[0], s.sh[1] - s.hand, 0] },
  { name: 'legL', parent: 'hips', at: [s.legW, s.hip, 0] }, { name: 'legR', parent: 'hips', at: [-s.legW, s.hip, 0] },
];
/** the whole regiment was painted by the same hand in one afternoon */
const FACE = (o: { colour?: string; brow?: string; browT?: number; moustache?: string } = {}): FaceStyle => ({
  eye: { x: 0.066, w: 0.026, h: 0.036, inner: 0, outer: 0, peak: 0, square: 2.2, lash: 0.010, wing: [0.004, 0.002], colour: '#2a2438' }, iris: { w: 0.0225, h: 0.034, top: o.colour ?? '#2c4a86', mid: o.colour ?? '#2c4a86', low: '#7fb2ea', ring: '#1c2140', pupil: '#141830' },
  brow: { y: 0.062, w: 0.028, t: o.browT ?? 0.012, arch: 0.004, colour: o.brow ?? '#5a3a34', block: 1 }, mouth: { y: -0.076, w: 0.018, line: '#8a3c36' }, skin: { base: FLESH, shade: '#eeb09c', line: '#cf8d7c', blush: '#f0655c' },
  marks(g, s) { for (const k of [1, -1]) { g.globalAlpha = 0.55; g.fillStyle = s.blush; g.beginPath(); g.ellipse(k * 0.104, -0.052, 0.025, 0.020, 0, 0, 7); g.fill(); } g.globalAlpha = 1; if (o.moustache) for (const [grow, col] of [[0.012, '#5a3f52'], [0, o.moustache]] as const) for (const k of [1, -1]) brush(g, (t) => [k * 0.115 * t, -0.060 - 0.026 * Math.sin(t * 2.2) + 0.046 * t * t], (t) => (0.040 + grow) * Math.sqrt(1 - t) * (0.6 + 0.4 * t) + grow * 0.3, col, 14); else brush(g, (t) => [0.002, -0.028 - 0.012 * t], () => 0.005, s.line, 6); },
});
/** round head with a painted face; r = radius, the eyes sit a little under the middle */
function dollHead(b: FigureBuilder, r: number, hair: string | null): void {
  const cy = r * 0.98, e = cy * 0.88; b.add(calm(loft([{ y: 0, w: 0 }, { y: 0.010, w: r * 0.52, f: r * 0.52 }, { y: cy * 0.45, w: r * 0.94, f: r * 0.90 }, { y: cy * 0.95, w: r * 1.05, f: r * 0.98 }, { y: cy * 1.5, w: r * 0.88, f: r * 0.84 }, { y: cy * 1.98, w: 0 }], { seg: 16, sub: 2 }), [0, cy, 0], 0.7), { bone: 'head', mat: M.face, color: FLESH, ao: 'h', aoMul: 0.5, uv: (p) => [Math.atan2(p.x, p.z + 0.02) * r * 1.05, p.y - e] });
  if (hair) b.add(ball(r * 1.07, 12, 1, 1), { bone: 'head', at: [0, cy, -0.006], mat: M.hair, color: hair, ao: 'h', keep: (p) => p.z < -r * 0.22 && p.y > -r * 0.62, uv: (_p, u, v) => [Math.sin(u * 31.4) * 0.9, 1 - v], along: 0.3 });
}
function band(y: number, r: number, h: number, k = 1): THREE.BufferGeometry { return lathe([[r - 0.008, y - h], [r + 0.004, y - h, 0], [r + 0.004, y + h, 0], [r - 0.008, y + h]], 14).scale(1, 1, k); }
function shako(b: FigureBuilder, r: number, plume: string | null): void {
  const y = r * 1.32; b.add(lathe([[0, y - 0.01], [r * 1.06, y, 0.004], [r * 0.98, y + 0.10, 0.004], [r * 1.10, y + 0.190, 0.004], [0, y + 0.196]], 14), { bone: 'head', mat: E, color: BLACK, ao: 'h', aoMul: 0.4 }); for (const [yy, rr] of [[y + 0.014, r * 1.07], [y + 0.180, r * 1.10]] as const) b.add(band(yy, rr, 0.012), { bone: 'head', mat: M.brass, color: BRASS, ...no });
  b.add(sheet((u, v, o) => { const a = (u - 0.5) * 2.1, q = r * (1.02 + 0.42 * v * Math.cos((u - 0.5) * 2.8)); o.set(Math.sin(a) * q, y + 0.004 - v * 0.024, Math.cos(a) * q); }, 7, 1, { thick: 0.014 }), { bone: 'head', mat: E, color: BLACK, ...no });
  b.add(rod(0.034, 0.034, -0.008, 0.008, 8, 0.003).rotateX(Math.PI / 2), { bone: 'head', at: [0, y + 0.094, r * 1.02], mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0, 0], [0.026, 0.02, 0], [0.044, 0.085, 0], [0.034, 0.140, 0], [0, 0.175]], 7), { bone: 'plume', at: [0, y + 0.150, r * 0.98], mat: M.wool, tint: !plume, color: plume ?? '#ffffff', ...no });
}
function body(b: FigureBuilder, s: TroopSpec, coat: string, trou: string, k = 1): void {
  const y1 = s.neck - s.hip - 0.02; b.add(loft([{ y: -0.050, w: 0.132 * k, f: 0.110 * k }, { y: 0.050, w: 0.106 * k, f: 0.090 * k, k: true }, { y: 0.170, w: 0.132 * k, f: 0.108 * k }, { y: y1 - 0.045, w: 0.118 * k, f: 0.094 * k }, { y: y1, w: 0.050, f: 0.050 }], { seg: 12, sub: 1, bot: true, top: true }), { bone: 'chest', mat: E, color: coat, ao: 'b' });
  b.add(plate([[-0.022, 0.075], [-0.050, 0.225], [0.050, 0.225], [0.022, 0.075]], 0.016, 0.004), { bone: 'chest', at: [0, 0, 0.100 * k], mat: E, color: WHITE, ...no }); b.add(band(0.056, 0.112 * k, 0.016, 0.86), { bone: 'chest', mat: M.leather, tint: true, ...no });
  for (const [t, sg] of [['L', 1], ['R', -1]] as const) {
    b.add(lathe([[0, 0.036], [0.042, 0.018, 0], [0.036, -0.11, 0], [0.036, -s.hand + 0.052, 0], [0.050, -s.hand + 0.050, 0], [0.050, -s.hand + 0.022, 0], [0, -s.hand + 0.02]], 8), { bone: 'arm' + t, mat: E, color: (p) => (p.y < -s.hand + 0.0515 ? NAVY : coat), ...no }); b.add(ball(0.042, 7), { bone: 'arm' + t, at: [0, -s.hand - 0.004, 0.004], mat: E, color: WHITE, ...no }); b.add(ball(0.052, 7, 0.5), { bone: 'arm' + t, at: [sg * 0.006, 0.030, 0], mat: M.flat, color: '#f6c33f', ...no });
    b.add(lathe([[0, 0.02], [0.058, 0.0, 0], [0.047, -s.hip + 0.13, 0], [0, -s.hip + 0.12]], 8), { bone: 'leg' + t, mat: E, color: trou, ...no }); b.add(loft([{ y: 0, w: 0.050, f: 0.100, b: 0.052 }, { y: 0.040, w: 0.050, f: 0.086, b: 0.052 }, { y: 0.074, w: 0.044, f: 0.044, b: 0.046 }, { y: 0.150, w: 0.056, f: 0.056 }], { seg: 9, sub: 1, bot: true, top: true }), { bone: 'leg' + t, at: [sg * 0.004, -s.hip, 0], mat: E, color: BLACK, ...no });
  }
}
/** musket along +Y from the right hand, barrel up */
function musket(b: FigureBuilder): void { b.add(loft([{ y: -0.200, w: 0.020, f: 0.046, b: 0.034 }, { y: -0.060, w: 0.020, f: 0.026, b: 0.022 }, { y: 0.300, w: 0.016, f: 0.016, b: 0.016 }], { seg: 6, sub: 1, bot: true, top: true }), { bone: 'gearR', at: [0, 0, 0.008], mat: M.darkwood, color: '#b8683a', ...no }); b.add(rod(0.012, 0.012, 0.02, 0.430, 5, 0), { bone: 'gearR', at: [0, 0, 0.026], mat: M.steel, color: '#a9b3c6', ...no }); b.add(rod(0.012, 0.001, 0.42, 0.600, 4, 0), { bone: 'gearR', at: [0.006, 0, 0.028], mat: M.steel, color: '#eef3ff', ...no }); b.add(rbox(0.022, 0.010, 0.026, 0), { bone: 'gearR', at: [0, 0.22, 0.016], mat: M.brass, color: BRASS, ...no }); }

const SPECS: Record<TroopKind, TroopSpec> = {
  tin: { rows: 40, size: 0.96, hip: 0.330, neck: 0.610, sh: [0.146, 0.550], hand: 0.205, legW: 0.062, head: 0.152, face: FACE(), build(b, s) {
    dollHead(b, s.head, '#7a4a2c'); shako(b, s.head, null); body(b, s, RED, NAVY); musket(b); for (const k of [1, -1]) b.add(tube([[k * 0.095, 0.262, 0.03], [k * 0.050, 0.200, 0.112], [k * -0.070, 0.085, 0.098]], 0.015, 4, 5, 0.4, [0, 0, 1]), { bone: 'chest', mat: M.cloth, color: WHITE, ...no });
    b.add(rbox(0.078, 0.074, 0.036, 0.010), { bone: 'chest', at: [0, 0.165, -0.132], mat: M.leather, color: '#8a5434', ao: 'b', aoMul: 0.4 }); b.add(rod(0.028, 0.028, -0.092, 0.092, 7, 0).rotateZ(Math.PI / 2), { bone: 'chest', at: [0, 0.258, -0.132], mat: M.felt, color: '#c9d3e4', ...no });
  } },
  drummer: { rows: 10, size: 0.96, hip: 0.330, neck: 0.610, sh: [0.146, 0.550], hand: 0.190, legW: 0.062, head: 0.152, face: FACE({ colour: '#7a4a24', brow: '#e8a23c' }), build(b, s) {
    dollHead(b, s.head, '#f2b04a'); b.add(loft([{ y: 0.200, w: 0.158, f: 0.150 }, { y: 0.225, w: 0.184, f: 0.176 }, { y: 0.330, w: 0.194, f: 0.186 }, { y: 0.440, w: 0.160, f: 0.154 }, { y: 0.500, w: 0.090, f: 0.088 }, { y: 0.516, w: 0 }], { seg: 12, sub: 1, bot: true, warp: (p, a, v) => { const k = 1 + 0.05 * Math.sin(a * 6 + v * 14); p.x *= k; p.z *= k; } }), { bone: 'head', mat: M.wool, color: '#3d3458', ao: 'h', aoMul: 0.4 }); b.add(lathe([[0, 0], [0.030, 0.02, 0], [0.040, 0.075, 0], [0, 0.145]], 7), { bone: 'plume', at: [0.170, 0.300, 0.03], rot: [0, 0, -0.35], mat: M.wool, tint: true, ...no });
    body(b, s, '#3f7fc0', WHITE); const D = { bone: 'chest', at: [0, 0.045, 0.240] as P3, rot: [0.22, 0, 0] as P3 }; b.add(lathe([[0, -0.080], [0.124, -0.080, 0], [0.124, 0.080, 0], [0, 0.080]], 14), { ...D, mat: M.paintwood, color: (p) => (p.y > 0.079 && Math.hypot(p.x, p.z) < 0.05 ? WHITE : p.y > 0.0795 ? WHITE : RED), pat: 'zigzag', pal: 'gold', uv: (p, u) => [u, p.y > 0.0795 ? 0.9 : (p.y + 0.070) / 0.36], ...no }); for (const y of [-0.078, 0.076]) b.add(band(y, 0.127, 0.015), { ...D, mat: M.brass, color: BRASS, ...no });
    b.add(tube([[0.10, 0.06, 0.18], [0.125, 0.17, 0.085], [0.06, 0.262, 0.02]], 0.014, 4, 6, 0.4, [0, 0, 1]), { bone: 'chest', mat: M.leather, color: WHITE, ...no }); for (const g of ['gearL', 'gearR']) { b.add(rod(0.009, 0.007, -0.04, 0.170, 5, 0), { bone: g, at: [0, 0, 0.01], rot: [1.35, 0, 0], mat: M.birch, color: '#f0cc92', ...no }); b.add(ball(0.018, 6), { bone: g, at: [0, 0.038, 0.178], mat: M.birch, color: '#f0cc92', ...no }); }
  } },
  guard: { rows: 20, size: 1.12, hip: 0.330, neck: 0.610, sh: [0.156, 0.550], hand: 0.205, legW: 0.064, head: 0.152, face: FACE({ browT: 0.018, brow: '#8a93ad' }), build(b, s) {
    dollHead(b, s.head, null); b.add(loft([{ y: 0.090, w: 0.150, f: 0.02, b: 0.158 }, { y: 0.150, w: 0.170, f: 0.05, b: 0.168 }, { y: 0.196, w: 0.176, f: 0.165, b: 0.172 }, { y: 0.260, w: 0.158, f: 0.152 }, { y: 0.318, w: 0.098, f: 0.096 }, { y: 0.340, w: 0 }], { seg: 14, sub: 1 }), { bone: 'head', mat: M.tin, color: TIN, ao: 'h', aoMul: 0.4 }); b.add(band(0.200, 0.174, 0.014, 0.97), { bone: 'head', mat: M.brass, color: BRASS, ...no });
    b.add(sheet((u, v, o) => { const a = lerp(-0.95, 2.35, u); o.set((v - 0.5) * 0.05 * (1 - 0.4 * u), 0.205 + Math.cos(a) * (0.150 + 0.090 * (0.5 + 0.5 * Math.abs(Math.sin(u * 15)))), -Math.sin(a) * (0.165 + 0.075)); }, 10, 1, { thick: 0.05 }), { bone: 'plume', mat: M.wool, tint: true, ...no });
    body(b, s, NAVY, '#8792b4', 1.05); b.add(loft([{ y: 0.076, w: 0.118, f: 0.104 }, { y: 0.170, w: 0.150, f: 0.128 }, { y: 0.240, w: 0.132, f: 0.112 }, { y: 0.255, w: 0.10, f: 0.09 }], { seg: 12, sub: 1 }), { bone: 'chest', mat: M.tin, color: TIN, ao: 'b', aoMul: 0.4 });
    { const p: [number, number][] = [[-0.140, 0.150], [0, 0.182], [0.140, 0.150], [0.142, 0.0], [0.100, -0.125], [0, -0.215], [-0.100, -0.125], [-0.142, 0.0]], S = { bone: 'gearL', rot: [0, 0.35, 0] as P3 }; b.add(plate(p, 0.030, 0.008), { ...S, at: [0.030, 0.030, 0.062], mat: M.brass, color: BRASS, ...no }); b.add(plate(p.map(([x, y]) => [x * 0.84, y * 0.86] as [number, number]), 0.040, 0.004), { ...S, at: [0.030, 0.028, 0.062], mat: E, tint: true, pat: 'sun', pal: 'gold', uv: (q) => [0.5 + q.x / 0.20, 0.5 + q.y / 0.20], ...no }); }
    b.add(rod(0.015, 0.014, -0.31, 0.52, 6, 0), { bone: 'gearR', mat: M.darkwood, color: '#b8683a', ...no }); b.add(lathe([[0.012, 0.50], [0.026, 0.53, 0], [0, 0.71]], 4), { bone: 'gearR', mat: M.steel, color: '#eef3ff', ...no }); b.add(plate([[0.008, -0.05], [0.080, -0.095], [0.118, 0.0], [0.080, 0.095], [0.008, 0.05], [-0.008, 0.03], [-0.080, 0.0], [-0.008, -0.03]], 0.018, 0.005).rotateY(-Math.PI / 2), { bone: 'gearR', at: [0, 0.455, 0], mat: M.steel, color: '#dfe6f6', ...no });
  } },
  nutcracker: { rows: 8, size: 1.18, hip: 0.420, neck: 0.890, sh: [0.238, 0.785], hand: 0.330, legW: 0.095, head: 0.205, face: { ...FACE({ colour: '#2f6a52', moustache: '#fffaf0' }), iris: { w: 0.034, h: 0.044, top: '#1f6a55', mid: '#1f6a55', low: '#7fdcae', ring: '#1c2140', pupil: '#141830' }, eye: { x: 0.092, w: 0.044, h: 0.054, inner: 0, outer: 0, peak: 0, square: 2.2, lash: 0.012, wing: [0.004, 0.002], colour: '#2a2438' }, brow: { y: 0.090, w: 0.052, t: 0.024, arch: 0.012, colour: '#6a4a52', block: 1 } }, build(b, s) {
    const W = M.enamel, GOLD = '#f0bf4e';
    b.add(calm(loft([{ y: 0, w: 0.150, f: 0.140 }, { y: 0.030, w: 0.198, f: 0.186 }, { y: 0.190, w: 0.212, f: 0.200 }, { y: 0.330, w: 0.192, f: 0.182 }, { y: 0.350, w: 0.150, f: 0.140 }], { seg: 18, sub: 1, bot: true, top: true }), [0, 0.17, 0], 0.35), { bone: 'head', mat: M.face, color: FLESH, ao: 'h', aoMul: 0.4, uv: (p) => [Math.atan2(p.x, p.z) * 0.20, p.y - 0.200] });
    b.add(ball(0.030, 7, 1.2, 1.2), { bone: 'head', at: [0, 0.180, 0.206], mat: W, color: '#ffb99c', ...no }); b.add(rbox(0.078, 0.034, 0.052, 0.012), { bone: 'jaw', at: [0, -0.066, 0.142], mat: W, color: FLESH, ...no }); b.add(rbox(0.066, 0.015, 0.012, 0.003), { bone: 'jaw', at: [0, -0.030, 0.190], mat: W, color: '#fffaf0', ...no });
    b.add(loft([{ y: -0.310, w: 0, z: 0.185 }, { y: -0.240, w: 0.052, f: 0.036, z: 0.185 }, { y: -0.150, w: 0.098, f: 0.048, z: 0.175 }, { y: -0.075, w: 0.104, f: 0.046, z: 0.160 }, { y: -0.055, w: 0, z: 0.155 }], { seg: 10, sub: 1 }), { bone: 'jaw', mat: M.hair, color: '#f7f1e4', uv: (_p, u) => [Math.sin(u * 25) * 0.9, 0.2], along: 0.3, ...no });
    b.add(tube([[0, -0.02, -0.14], [0, -0.05, -0.255], [0, -0.20, -0.300], [0, -0.34, -0.280]], (t) => lerp(0.026, 0.040, t), 4, 4, 0.7), { bone: 'jaw', mat: M.birch, color: '#e0a05e', ...no }); b.add(ball(0.222, 10, 0.86, 0.92), { bone: 'head', at: [0, 0.170, -0.020], mat: M.hair, color: '#f7f1e4', ao: 'h', aoMul: 0.4, keep: (p) => p.z < 0.02 && p.y < 0.14, uv: (_p, u, v) => [Math.sin(u * 37.7) * 0.9, 1 - v], along: 0.3 });
    b.add(lathe([[0, 0.330], [0.216, 0.334, 0], [0.216, 0.368, 0], [0.196, 0.372, 0], [0.222, 0.545, 0], [0.236, 0.548, 0], [0.236, 0.582, 0], [0, 0.590]], 14), { bone: 'head', mat: W, color: (p) => (p.y < 0.3685 || p.y > 0.5465 ? GOLD : NAVY), ao: 'h', aoMul: 0.4 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; b.add(plate([[-0.066, 0], [0, 0.120], [0.066, 0]], 0.018, 0), { bone: 'head', at: [Math.sin(a) * 0.226, 0.572, Math.cos(a) * 0.226], rot: [0.12, a, 0], mat: M.brass, color: GOLD, ...no }); } b.add(ball(0.044, 7, 1.2, 0.5), { bone: 'head', at: [0, 0.458, 0.214], mat: M.glass, color: '#ff5a5a', ...no }); b.add(ball(0.066, 8, 1.3), { bone: 'plume', at: [0, 0.655, 0], mat: M.wool, tint: true, ...no });
    const y1 = s.neck - s.hip - 0.02; b.add(loft([{ y: -0.080, w: 0.232, f: 0.194 }, { y: 0.070, w: 0.180, f: 0.152, k: true }, { y: 0.220, w: 0.204, f: 0.172 }, { y: 0.330, w: 0.218, f: 0.178 }, { y: 0.400, w: 0.170, f: 0.140 }, { y: y1, w: 0.085, f: 0.080 }], { seg: 16, sub: 1, bot: true, top: true }), { bone: 'chest', mat: W, color: RED, ao: 'b', pat: 'hem', pal: 'gold', uv: (p) => [0, (p.y + 0.085) / 0.16] });
    b.add(band(0.076, 0.190, 0.026, 0.85), { bone: 'chest', mat: M.leather, tint: true, ...no }); b.add(rbox(0.040, 0.034, 0.012, 0.004), { bone: 'chest', at: [0, 0.076, 0.166], mat: M.brass, color: GOLD, ...no }); for (let i = 0; i < 3; i++) { const y = 0.165 + i * 0.076, z = [0.166, 0.176, 0.178][i], w = 0.078 + i * 0.014; b.add(tube([[-w, y + 0.006, z - w * w * 3.2], [0, y - 0.004, z + 0.004], [w, y + 0.006, z - w * w * 3.2]], 0.012, 4, 5), { bone: 'chest', mat: M.flat, color: GOLD, ...no }); for (const x of [-w, w]) b.add(ball(0.020, 6), { bone: 'chest', at: [x, y, z + 0.006 - x * x * 3.2], mat: M.brass, color: GOLD, ...no }); }
    for (const [t, sg] of [['L', 1], ['R', -1]] as const) {
      b.add(lathe([[0, 0.060], [0.064, 0.034, 0], [0.056, -0.16, 0], [0.054, -s.hand + 0.084, 0], [0.074, -s.hand + 0.082, 0], [0.074, -s.hand + 0.034, 0], [0, -s.hand + 0.03]], 9), { bone: 'arm' + t, mat: W, color: (p) => (p.y < -s.hand + 0.0825 ? GOLD : RED), ...no }); b.add(ball(0.062, 8), { bone: 'arm' + t, at: [0, -s.hand - 0.008, 0.004], mat: W, color: WHITE, ...no }); b.add(lathe([[0, 0.082], [0.070, 0.066, 0], [0.092, 0.030, 0], [0.092, -0.006, 0], [0.060, 0.0]], 10), { bone: 'arm' + t, at: [sg * 0.008, 0, 0], mat: M.flat, color: GOLD, pat: 'stripes', pal: 'brown', uv: (p, u) => [0, p.y < 0.02 ? u * 6 : 0.08], ...no });
      b.add(lathe([[0, 0.02], [0.096, 0.0, 0], [0.080, -0.20, 0], [0, -0.21]], 10), { bone: 'leg' + t, mat: W, color: WHITE, ...no }); b.add(loft([{ y: 0, w: 0.084, f: 0.150, b: 0.084 }, { y: 0.070, w: 0.082, f: 0.126, b: 0.084 }, { y: 0.110, w: 0.074, f: 0.078 }, { y: 0.215, w: 0.094, f: 0.094 }, { y: 0.240, w: 0.094, f: 0.094 }], { seg: 10, sub: 1, bot: true, top: true }), { bone: 'leg' + t, at: [sg * 0.006, -s.hip, 0], mat: W, color: (_p, _u, v) => (v > 0.76 ? GOLD : BLACK), ...no });
    }
    b.add(rod(0.018, 0.020, -0.055, 0.055, 6, 0), { bone: 'gearR', mat: M.leather, color: '#5a3a2c', ...no }); b.add(tube([[0, 0.060, -0.010], [0, 0.040, 0.085], [0, -0.030, 0.090], [0, -0.062, 0.010]], 0.012, 4, 7), { bone: 'gearR', mat: M.brass, color: GOLD, ...no }); b.add(plate([[-0.026, 0.055], [0.028, 0.055], [0.048, 0.30], [0.022, 0.560], [-0.036, 0.720], [-0.022, 0.52], [-0.004, 0.30]], 0.018, 0.005).rotateY(-Math.PI / 2), { bone: 'gearR', mat: M.steel, color: '#eef3ff', ...no });
  } },
};

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mt = new THREE.Matrix4();
interface Piece { b: number; p: THREE.Vector3; q: THREE.Quaternion; v: THREE.Vector3; w: THREE.Vector3; half: number; /** middle of the piece along its own axis */ y: number; rest: boolean }
export interface Wreck { pieces: Piece[]; t: number }
const AX = new THREE.Vector3();
/** drives one unit's pose */
export interface TroopInput { t: number; phase: number; mv: number; guard: number /* 0..1 weapon levelled */; atk: number /* seconds since the last blow */; seed: number; born: number /* seconds since it appeared */ }
export class Troop {
  readonly spec: TroopSpec; readonly rig: Rig; readonly bones: BoneTexture; readonly uniforms: FigUniforms; readonly mesh: THREE.InstancedMesh; readonly tris: number; private free: number[] = []; private material: THREE.MeshStandardMaterial; private b: Record<string, number>;
  constructor(readonly kind: TroopKind) {
    const s = this.spec = SPECS[kind]; this.rig = new Rig(BONES(s)); this.b = Object.fromEntries(this.rig.names.map((n, i) => [n, i])); const fb = new FigureBuilder(this.rig); LOD.k = { low: 1.5, medium: 1.2 }[detail.name] ?? 1; try { s.build(fb, s); } finally { LOD.k = 1; } const g = fb.build(); this.tris = g.userData.tris as number;
    this.bones = new BoneTexture(this.rig.n, s.rows); this.uniforms = figUniforms(this.bones, 0, { id: kind, style: s.face }); this.material = figureMaterial(this.uniforms); this.mesh = new THREE.InstancedMesh(g, this.material, s.rows); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = figureDepth(this.material); this.mesh.name = 'soldiers ' + kind; this.uniforms.uFaceA.value.w = 0; mt.makeScale(0, 0, 0); for (let i = s.rows - 1; i >= 0; i--) { this.mesh.setMatrixAt(i, mt); this.free.push(i); } this.mesh.count = 0;
  }
  take(): number { const r = this.free.pop() ?? -1; if (r >= 0) this.mesh.count = Math.max(this.mesh.count, r + 1); return r; }
  release(row: number): void { mt.makeScale(0, 0, 0); this.mesh.setMatrixAt(row, mt); this.mesh.instanceMatrix.needsUpdate = true; this.free.push(row); this.free.sort((a, b) => b - a); while (this.mesh.count > 0 && this.free.includes(this.mesh.count - 1)) this.mesh.count--; }
  place(row: number, x: number, y: number, z: number, yaw: number, k: number): void { mt.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), sc.setScalar(k * this.spec.size)); this.mesh.setMatrixAt(row, mt); this.mesh.instanceMatrix.needsUpdate = true; }
  put(row: number): void { this.bones.put(this.rig, row); }
  /** Stiff toy marching: the whole figure rocks from boot to boot. */
  pose(i: TroopInput): void {
    const r = this.rig, B = this.b, s = this.spec, w = Math.sin(i.phase * TAU), mv = i.mv, nut = this.kind === 'nutcracker', dr = this.kind === 'drummer', gd = this.kind === 'guard', t = i.t + i.seed * 7.3;
    const P = nut ? 1.1 : 0.62, a = i.atk < P ? i.atk / P : 1, hit = a < 1 ? smooth(0.0, 0.08, a) * (1 - smooth(0.35, 1, a)) : 0; // the sim deals damage at age 0: the blow lands at once, the rest is follow-through
    const sway = Math.sin(t * 1.3) * 0.018 * (1 - mv), g = i.guard, co = Math.cos(i.phase * TAU), bob = s.hip * (Math.cos(w * 0.62 * mv) - 1) + Math.abs(co) * 0.012 * mv /* straight legs: the hip rides an arc over the planted boot */, drop = i.born < 0.35 ? Math.sin(clamp01(i.born / 0.35) * Math.PI) * 0.35 : 0;
    r.set(B.fig, v.set(0, drop, 0), q.setFromEuler(e.set(0.05 * mv + hit * 0.16, 0, co * 0.085 * mv + sway, 'YXZ')));
    r.fk(B.hips, 0, w * 0.10 * mv, 0); const lunge = hit * (nut ? 0.30 : 0.22); r.pos[B.hips].y += bob; r.pos[B.hips].z += lunge * 0.35; r.set(B.hips, r.pos[B.hips], r.quat[B.hips]);
    r.fk(B.chest, 0.02 + g * 0.07 + hit * 0.22 + Math.sin(t * 1.9) * 0.010, -w * 0.20 * mv + (dr ? 0 : -g * 0.30 + hit * 0.45), 0); const look = Math.sin(t * 0.37) * Math.sin(t * 0.83 + i.seed * 5) * 0.6 * (1 - mv) * (1 - g);
    r.fk(B.head, -0.04 - hit * 0.12, look + (dr ? 0 : g * 0.25 - hit * 0.35), 0); r.fk(B.plume, mv * Math.sin(i.phase * TAU * 2) * 0.03, 0, 0);
    const chomp = nut ? Math.max(hit > 0 ? Math.abs(Math.sin(i.atk * 17)) * (1 - a) : 0, (Math.sin(t * 0.9) > 0.93 ? Math.abs(Math.sin(t * 16)) * 0.6 : 0)) : 0; r.fk(B.jaw, chomp * 0.30, 0, 0);
    // legs: straight, swinging from the hip
    r.fk(B.legL, -w * 0.62 * mv - lunge * 0.9, 0, 0); r.fk(B.legR, w * 0.62 * mv + lunge * 0.5, 0, 0);
    if (dr) { const bt = i.t * 5.2, l = Math.max(0, Math.sin(bt)), k = Math.max(0, Math.sin(bt + Math.PI)), rl = Math.sin(bt * 0.25) > 0.7 ? Math.abs(Math.sin(bt * 4)) * 0.4 : 0; r.fk(B.armL, -0.62 - (l + rl) * 0.34, -0.30, 0.06); r.fk(B.armR, -0.62 - (k + rl) * 0.34, 0.30, -0.06); r.fk(B.gearL, 0.10 - (l + rl) * 0.75, 0, 0); r.fk(B.gearR, 0.10 - (k + rl) * 0.75, 0, 0); return; }
    if (nut) { // sabre: shouldered, then a great flat chop
      const up = a < 1 ? smooth(0.42, 0.95, a) : 0, x = lerp(lerp(-0.35, -1.10, g), 0.30, hit); r.fk(B.armR, x - up * 0.35 * (1 - g), 0, lerp(-0.10, -0.30, g) - hit * 0.25); r.fk(B.gearR, lerp(lerp(0.15, 0.55, g), 1.95, hit), 0, 0); r.fk(B.armL, w * 0.55 * mv - g * 0.35 + hit * 0.4, 0, 0.12 + g * 0.25); r.fk(B.gearL); return;
    }
    if (gd) { r.fk(B.armL, -0.55 - g * 0.55, 0.30 + g * 0.35, 0.10); r.fk(B.gearL, 0.55 + g * 0.55, -0.2, 0); const th = hit * 0.55; r.fk(B.armR, lerp(-0.10 - w * 0.25 * mv, -0.75, g) - th * 0.7, 0, -0.10); r.fk(B.gearR, lerp(0.10 + w * 0.25 * mv, 2.05, g) + th * 0.35, 0, 0); return; }
    // tin: musket at the shoulder, levelled when something bites
    r.fk(B.armR, lerp(-0.42, -0.62, g) - hit * 0.62, lerp(0.0, 0.25, g), lerp(0.10, 0.02, g)); r.fk(B.gearR, lerp(0.30, 1.98, g) + hit * 0.42, 0, lerp(0.06, 0, g)); r.fk(B.armL, lerp(w * 0.75 * mv, -1.15, g) - hit * 0.30, lerp(0, -0.42, g), 0.06 * (1 - g)); r.fk(B.gearL);
  }
  /** Break the current pose into loose pieces: every bone becomes a rigid body in figure space. */
  shatter(dirX: number, dirZ: number, power: number, rand: () => number): Wreck {
    const r = this.rig, B = this.b, P: Piece[] = [], nut = this.kind === 'nutcracker'; const put = (n: string, half: number, up: number, spread: number, y = 0): void => { const b = B[n], p = r.pos[b].clone(); P.push({ b, y, p, q: r.quat[b].clone(), v: new THREE.Vector3(dirX * power * (0.5 + rand() * 0.6) + (p.x * 2.2 + (rand() - 0.5)) * spread, up * (0.75 + rand() * 0.5), dirZ * power * (0.5 + rand() * 0.6) + (rand() - 0.5) * spread), w: new THREE.Vector3((rand() - 0.5) * 9 + dirZ * power * 2, (rand() - 0.5) * 6, (rand() - 0.5) * 9 - dirX * power * 2), half, rest: false }); };
    const k = nut ? 1.5 : 1; put('chest', 0.10 * k, 1.6, 0.4, 0.12 * k); put('head', 0.12 * k, 3.4, 0.7, 0.12 * k); if (nut) { put('jaw', 0.05, 2.6, 1.0, -0.08); put('plume', 0.05, 3.6, 1.0, 0.65); } else put('plume', 0.04, 3.8, 1.0, 0.34); put('armL', 0.045 * k, 2.4, 1.5, -0.10); put('armR', 0.045 * k, 2.4, 1.5, -0.10); put('gearR', 0.03, 3.0, 1.6, 0.14); if (this.kind !== 'tin') put('gearL', 0.04, 2.8, 1.6, 0.0); put('legL', 0.055 * k, 1.2, 1.1, -0.20); put('legR', 0.055 * k, 1.2, 1.1, -0.20); return { pieces: P, t: 0 };
  }
  /** returns false when everything has sunk away. The rig is left in the wreck's pose. */
  settle(w: Wreck, dt: number, floor: (x: number, z: number) => number): boolean {
    const r = this.rig; w.t += dt; const HOLD = 2.4, sink = Math.max(0, w.t - HOLD), k = 1 - smooth(0.25, 0.8, sink); for (let i = 0; i < r.n; i++) r.hide(i);
    for (const c of w.pieces) {
      if (!c.rest) {
        c.v.y -= 15 * dt; c.p.addScaledVector(c.v, dt); const a = c.w.length() * dt; if (a > 1e-5) c.q.premultiply(q.setFromAxisAngle(v.copy(c.w).normalize(), a)); v.set(0, c.y, 0).applyQuaternion(c.q); const g = floor(c.p.x + v.x, c.p.z + v.z) + c.half, over = g - (c.p.y + v.y);
        if (over > 0) { c.p.y += over; if (c.v.y < -1.0) { c.v.y *= -0.34; c.w.multiplyScalar(0.55); } else c.v.y = 0; c.v.x *= 0.62; c.v.z *= 0.62; // lie down: turn the long axis towards the ground
          const u = v.set(0, 1, 0).applyQuaternion(c.q), t = u.y; if (Math.abs(t) > 0.06) { const ax = AX.set(u.z, 0, -u.x); if (ax.lengthSq() < 1e-4) ax.set(1, 0, 0); c.w.addScaledVector(ax.normalize(), Math.sign(t || 1) * 34 * dt); } c.w.multiplyScalar(Math.exp(-7 * dt)); if (w.t > 1.3 && c.v.lengthSq() < 0.02 && c.w.lengthSq() < 0.3) c.rest = true; }
      }
      if (k > 0) r.set(c.b, v.copy(c.p).setY(c.p.y - sink * 0.16), c.q, sc.setScalar(Math.max(0.001, k)));
    } return k > 0;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.material.dispose(); this.bones.tex.dispose(); this.mesh.dispose(); }
}
