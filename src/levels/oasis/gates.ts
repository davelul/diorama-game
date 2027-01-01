/**
 * Where they come from: a gallery through the ridge that the great dune is closing, an oil jar the last caravan let roll, and the cellar over the old water tunnel, which has come up in the middle of the market.
 * In the air: two pigeon towers whose pigeons have moved in with the star. Positions are in land.ts.
 */
import type { Engine } from '@/render/engine';
import { Batch, ball, box, lathe, log, tube, type V3 } from '@/kit';
import { placeGates, type GateSet } from '@/kit/gates';
import { lerp, smooth } from '@/core/math';
import type { LevelDef } from '../types';
import { AIR, HOUSES, MOUTHS, ground } from './land';
import { INDIGO, LIME, MUD, lin, mixv } from './town';
import { rbox, skin, smaxd, smin, type Sdf } from './sdf';

/** A pigeon tower of mud, thicker at the foot, with a cap like a loaf. The opening's middle is the origin, +Z the way out; `foot` = where it stands */
function tower(b: Batch, m: (typeof AIR)[0], foot: number, wash: string, deep: string): void {
  const R = 1.32, y0 = foot - m.y - 0.35, y1 = 1.18, O = 0.7; const rad = (y: number): number => (y < 0 ? R + 0.42 * (y / y0) ** 1.4 : R - 0.10 * (y / y1)) + 0.025 * Math.sin(y * 3.1);
  const f: Sdf = (x, y, z) => {
    const q = Math.hypot(x, z + R); let d = smaxd(q - rad(y), y - y1, 0.12); d = smin(d, Math.hypot(Math.max(0, Math.abs(q - R + 0.04) - 0.06), y - y1) - 0.15, 0.1); d = smin(d, (Math.hypot(q / 1.06, (y - y1) / 0.92) - 1) * 0.92, 0.12);
    if (z > -2.1 && Math.abs(x) < 1 && Math.abs(y) < 1) { const arch = (y > 0.1 ? Math.hypot(x, (y - 0.02) * 1.02) : Math.abs(x)) - O - 0.02; d = smaxd(d, -Math.max(arch, -(y + O + 0.12), -(z + 1.86)), 0.07); } return d;
  };
  b.at([m.at[0], m.y, m.at[1]], (m.deg * Math.PI) / 180, () => {
    const g = skin(f, [-2.0, y0, -R - 2.0], [2.0, y1 + 1.1, 0.75], 0.14), w = lin(wash), d = lin(deep), lime = lin(LIME);
    // painted, not weathered: a lime collar round the mouth, a lime band under the cap, a darker foot
    g.paint((x, y, z) => { let c = mixv(d, w, smooth(y0 + 0.4, y0 + 1.5, y)); const band = y > y1 - 0.14 && y < y1 + 0.2 ? 1 : 0, r = y > 0.1 ? Math.hypot(x, y - 0.02) : Math.max(Math.abs(x), y < -O ? 9 : 0), collar = z > -0.9 && r < O + 0.24 && y > -O - 0.05 ? 1 : 0; c = mixv(c, lime, Math.max(band, collar) * 0.95); return c; });
    b.add(g, 'plaster', { color: '#ffffff', jitter: 0, wear: 0 });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.2832 + 0.63, x = Math.sin(a) * 1.16, z = -R + Math.cos(a) * 1.16; b.add(lathe([[0.17, 0], [0.17, 0.10], [0.09, 0.36], [0.03, 0.56], [0, 0.58]], 9), 'plaster', { at: [x, y1 + 0.10, z], color: LIME }); }
    // the sill they used to land on, shutters thrown wide, perches all round
    b.add(box(1.9, 0.14, 0.62, { bevel: 0.03, grain: 'x' }), 'wood.paint', { at: [0, -O - 0.05, 0.12], color: '#b98a5a' }); for (const s of [-1, 1]) b.at([s * 0.80, 0, -0.16], s * -0.42, () => { b.add(box(0.62, 1.32, 0.08, { bevel: 0.02, grain: 'y' }), 'wood.paint', { at: [s * 0.36, 0, 0.12], color: INDIGO }); for (const y of [-0.38, 0.38]) b.add(box(0.56, 0.12, 0.05, { bevel: 0.012 }), 'wood.paint', { at: [s * 0.36, y, 0.18], color: '#4a66b4' }); });
    for (const y of [-1.25, 0.92]) for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.2832 + y; if (y > 0 && Math.cos(a) > 0.6) continue; const q = rad(y) + 0.16; if (y - 0.4 < y0) continue; b.add(log(0.5, 0.055, 0.045, { around: 6 }).rot(0, a - Math.PI / 2, 0), 'bark', { at: [Math.sin(a) * q, y, -R + Math.cos(a) * q], color: '#a07f5b' }); }
    // the side that looks out over the sky: a door for whoever comes on wings, three holes over it, the ends of the beams that carry the floor
    { const w = Math.PI; for (const [a, y, r] of [[w - 0.42, 0.42, 0.13], [w, 0.56, 0.15], [w + 0.42, 0.42, 0.13], [w, -0.42, 0.30]] as const) { const q = rad(y) - 0.02; b.at([Math.sin(a) * q, y, -R + Math.cos(a) * q], a, () => { b.add(lathe([[r + 0.11, 0], [r + 0.11, 0.05], [r + 0.02, 0.09], [r, 0.0]], 16).rot(Math.PI / 2, 0, 0), 'plaster', { color: LIME }); b.add(lathe([[0, 0], [r + 0.02, 0], [r + 0.02, 0.03], [0, 0.03]], 16).rot(Math.PI / 2, 0, 0), 'matte', { at: [0, 0, 0.005], color: '#4a2436' }); }); }
      for (const d of [-0.62, -0.31, 0, 0.31, 0.62]) { const q = rad(-1.0) + 0.10; b.add(log(0.5, 0.075, 0.065, { around: 7 }).rot(0, w + d - Math.PI / 2, 0), 'bark', { at: [Math.sin(w + d) * q, -1.0, -R + Math.cos(w + d) * q], color: '#8f6b4a' }); } }
    if (y0 < -2.4) for (const a of [-0.5, 0, 0.5]) b.add(box(0.26, 0.34, 0.3, { bevel: 0.02 }), 'matte', { at: [Math.sin(a) * (rad(-1.8) - 0.10), -1.75, -R + Math.cos(a) * (rad(-1.8) - 0.10)], rot: a, color: '#4a2436' });
  });
}
/** The cellar in the market: a loaf of mud with a limewashed brow, indigo doors thrown wide, four air-holes along its back. Origin on the sill, +Z the way out */
function cellar(b: Batch): void {
  const m = MOUTHS[2], W = 1.92, O = 1.4, Y = 0.82, D = 3.75, y = ground(m.at[0] + m.out[0] * 0.3, m.at[1] + m.out[1] * 0.3); const f: Sdf = (x, q, z) => {
    const r = q > Y ? Math.hypot(x, (q - Y) * 0.98) : Math.abs(x), w = W + 0.10 * Math.max(0, 1 - q) ** 2; let d = smaxd(smaxd(r - w, z - 0.02, 0.22), -(z + D), 0.3); d = smin(d, Math.hypot(Math.max(0, Math.abs(r - w + 0.02) - 0.12), z + 0.10) - 0.17, 0.12);
    return z > -3.6 && r < O + 0.6 ? smaxd(d, -Math.max(r - O, -(z + 3.3)), 0.07) : d; };
  b.at([m.at[0], y, m.at[1]], (m.deg * Math.PI) / 180, () => {
    const g = skin(f, [-2.4, -0.5, -D - 0.3], [2.4, 3.2, 0.5], 0.15), w = lin('#e8c092'), d = lin('#cf9b6a'), lime = lin(LIME);
    g.paint((x, q, z) => { const r = q > Y ? Math.hypot(x, q - Y) : Math.abs(x), brow = z > -0.34 ? 1 : 0, inside = r < O + 0.03 && z < -0.4 ? 1 : 0; let c = mixv(d, w, smooth(0.1, 1.3, q)); c = mixv(c, lime, brow * 0.96); if (inside) c = mixv(c, d, 0.8); return c; });
    b.add(g, 'plaster', { color: '#ffffff', jitter: 0, wear: 0 });
    for (let k = 0; k < 4; k++) b.at([0, W + Y - 0.06, -0.75 - k * 0.72], 0, () => { b.add(lathe([[0.30, 0], [0.27, 0.14], [0.17, 0.26], [0.10, 0.30], [0, 0.30]], 12), 'plaster', { color: '#f0d2a6' }); b.add(lathe([[0, 0], [0.10, 0], [0.10, 0.02], [0, 0.02]], 10), 'matte', { at: [0, 0.29, 0], color: '#4a2436' }); });
    // doors, standing open against the wall
    for (const s of [-1, 1]) b.at([s * (O + 0.10), 0, 0.16], s * 0.38, () => { for (let k = 0; k < 4; k++) { const x = (k + 0.5) * 0.33, h = Y + Math.sqrt(Math.max(0, O * O - (O - x) ** 2)) - 0.05; b.add(box(0.32, h, 0.10, { bevel: 0.02, grain: 'y' }), 'wood.paint', { at: [s * x, h / 2 + 0.05, 0], color: k % 2 ? '#3355a8' : INDIGO }); } for (const q of [0.5, 1.25]) b.add(box(1.24, 0.13, 0.05, { bevel: 0.015 }), 'wood.paint', { at: [s * 0.68, q, 0.07], color: '#e2a23a' }); });
    b.add(box(2.9, 0.16, 0.5, { bevel: 0.04 }), 'sandstone', { at: [0, -0.02, 0.22], color: '#f0dcba' });
  });
}
export function towers(b: Batch): void {
  cellar(b);
  tower(b, AIR[0], 1.55 + 2.72, '#e2ae78', '#c98d5e'); const [x, z] = AIR[1].at; tower(b, AIR[1], ground(x, z) - 0.2, '#e8c092', '#d09a68');
  // somebody still leaves water out for them
  const y = ground(x + 2.0, z - 0.6); b.add(lathe([[0, 0], [0.30, 0], [0.42, 0.10], [0.44, 0.17], [0.38, 0.16], [0.30, 0.07], [0, 0.06]], 16), 'terracotta', { at: [x + 2.0, y, z - 0.6], color: '#c4683f' }); void ball; void tube; void lerp; void MUD; void HOUSES; void rbox; void ([] as V3[]);
}
export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, own: [2, 3, 4], looks: [
  { rock: '#d99a70', stone: '#f0cfa2', bulk: [1.9, 1.7], signAt: [0.4, 0, 0.8], sign: 1, seed: 3 },
  { signAt: [0.5, 0, 0.7], sign: 1, seed: 2 },
  { rock: '#e9c79c', stone: '#fbeed6', accent: '#2f5fc0', sign: -1, signAt: [-0.2, 0, 0.3], seed: 4 },
  {}, {},
] });
