/** What was here before the cabin: stones piled by hand with an old light on them, sticks, reindeer, birches bent by the wind; and outside, where the lake runs over the edge of the world, the fall that froze in one night. */
import { Batch, ball, cyl, sheet, stone, tube, xform, type V3 } from '@/kit';
import { heap } from '@/levels/aurora/hamlet';
import { definePlants } from '@/kit/flora';
import { Path } from '@/sim/path';
import { Rng } from '@/core/rng';
import { TAU, lerp, noise2, smooth } from '@/core/math';
import { rune } from '../kit/runes';
import { cap, egg, skin, smin, type Sdf } from '@/levels/oasis/sdf';
import { BIRCHES, CAIRNS, DEER, HALF, ICE_Y, ROUTES, SUMMIT, VARDE, at3, ground, lakeD } from './land';
import { STRANDS } from './strands';

const GREY = ['#8f94b4', '#7d83a8', '#a3a6bf', '#878aa6', '#9a96ae'];
/** a cairn: courses of flat stones, each a little smaller and turned, one that has slipped */
function cairn(b: Batch, r: number, h: number, seed: number, mark = false): void {
  const R = new Rng('cairn' + seed), t = 0.27 * Math.max(0.8, r / 1.1), n = Math.round(h / t);
  for (let k = 0; k < n; k++) { const v = k / n, q = r * (1 - 0.70 * v ** 1.25), m = Math.max(1, Math.round((TAU * q) / (0.72 * Math.max(0.8, r / 1.15)))); if (q > 0.45) b.add(cyl(q * 0.72, q * 0.66, t * 1.02, 8), 'granite', { at: [0, k * t - 0.05, 0], color: '#6d7298', top: 'none' });
    for (let i = 0; i < (q < 0.42 ? 1 : m); i++) { const a = ((i + (k % 2) * 0.5 + R.range(-0.08, 0.08)) / m) * TAU, w = q < 0.42 ? q * 2.2 : ((TAU * q) / m) * 1.12, d = q < 0.42 ? q * 2 : 0.52 * Math.max(0.8, r / 1.15), c = q < 0.42 ? 0 : q - d * 0.36; b.add(stone(w, t * R.range(0.98, 1.16), d, { rng: R, round: 0.35, cuts: 2 }), 'granite', { at: [Math.sin(a) * c, k * t + t * 0.45, Math.cos(a) * c], rot: [R.range(-0.05, 0.05), a, R.range(-0.05, 0.05)], color: GREY[R.int(0, 4)], top: v > 0.72 || (i + k) % 5 === 0 ? 'snow' : 'none', topAmount: 0.7 }); } }
  // a slab with the sign of the old road on the side one looks at
  if (mark) { const z = r * 0.66, y = h * 0.52; b.add(stone(1.25, 1.15, 0.34, { rng: R, round: 0.2, cuts: 2 }), 'granite', { at: [0, y, z], rot: [-0.30, 0, 0], color: '#a3a6bf', top: 'snow', topAmount: 0.7 }); b.at([0, y, z + 0.155], [-0.30, 0, 0], () => rune(b, seed === 1 ? 1 : 7, 0.86, { color: '#8fe8ff', w: 0.15, deep: 0.08 })); }
}
export function middle(b: Batch): void {
  b.at(at3(VARDE.x, VARDE.z, -0.05), 0.12, () => { cairn(b, VARDE.r, 2.5, 1, true); heap(b, [1.25, 0, -0.5], 1.4, 0.9, 0.42, 0.2, 3); b.light([0, 3.4, 1.0], { color: '#8fd4ff', intensity: 19, radius: 11, night: 0.9, flicker: 0.02, priority: 2 }); }); // the crystal on top is in art.ts
  CAIRNS.forEach(([x, z, k], i) => b.at(at3(x, z, -0.05), i * 1.3, () => cairn(b, 0.58 * k, 1.35 * k, i + 5)));
  // birch sticks along the routes, a ribbon on each, thinner the further one gets from people
  for (const r of ROUTES) { const p = new Path(r.pts, 1), n = Math.floor((p.length - 2) / 7.4); let side = 1; for (let i = 0; i <= n; i++) { side = -side; const c = p.at(2 + i * 7.4, side * 1.05), y = lakeD(c.x, c.z) > 0 ? ICE_Y : ground(c.x, c.z), a = Math.sin(c.x * 3 + c.z) * 0.10, e = Math.cos(c.x + c.z * 2) * 0.08; b.at([c.x, y - 0.15, c.z], [e, 0.4 * a * 10, a], () => { b.add(tube([[0, 0, 0], [0.03, 1.2, 0.02], [0.0, 2.25, 0.05]], (t) => 0.058 - 0.022 * t, { around: 6 }), 'birch', { color: '#a88f74', top: 'none' }); b.add(tube([[0.02, 1.55, 0.03], [0.20, 1.95, 0.10]], 0.026, { around: 5 }), 'birch', { color: '#a88f74', top: 'none' }); b.add(sheet(3, 1, (u, v) => [0.03 + u * 0.62, 2.02 - 0.14 * u * u + v * 0.24 * (1 - 0.3 * u), 0.05 + 0.08 * Math.sin(u * 4)], { thick: 0.025, sway: (u) => [0, 0.05, 0.16, u] }), 'silk', { color: r.color, top: 'none' }); }); } }
}
export function summit(b: Batch): void {
  b.at(at3(SUMMIT.x, SUMMIT.z, -0.05), 0, () => cairn(b, SUMMIT.r, 3.3, 2, true)); // a low wall against the wind, open toward the view
  for (let i = 0; i < 9; i++) { const a = lerp(-2.55, -0.6, i / 8), x = SUMMIT.x + 6.4 * Math.sin(a), z = SUMMIT.z + 1 + 6.4 * Math.cos(a) * 0.8; b.at(at3(x, z, 0.12), a, () => { b.add(stone(1.2, 0.5, 0.7, { rng: b.rng, round: 0.3, cuts: 2 }), 'granite', { color: GREY[i % 5], top: 'snow', topAmount: 0.9 }); if (i % 3) b.add(stone(0.9, 0.36, 0.6, { rng: b.rng, round: 0.3, cuts: 2 }), 'granite', { at: [0.1, 0.4, 0], color: GREY[(i + 2) % 5], top: 'snow', topAmount: 0.9 }); }); }
  for (const [dx, dz, h, a, i] of [[4.4, 1.5, 1.9, -0.5, 3], [5.4, -0.9, 1.35, -0.9, 8]] as const) b.at(at3(SUMMIT.x + dx, SUMMIT.z + dz, -0.1), [-0.10, a, 0.05], () => { b.add(stone(0.95, h * 1.15, 0.5, { rng: b.rng, round: 0.25, cuts: 3 }), 'granite', { at: [0, h * 0.5, 0], color: '#9aa0c4', top: 'snow', topAmount: 0.8 }); b.at([0, h * 0.56, 0.24], [0, 0, 0], () => rune(b, i, 0.72, { color: '#8fe8ff', w: 0.14, deep: 0.08 })); });
}
/** paper lanterns in the birches, for whoever has to wait there */
export function birchLamps(b: Batch): void { for (const [x, z, k] of BIRCHES.slice(0, 4)) b.at(at3(x + 0.55 * k, z + 0.75, 1.15), 0, () => { b.add(ball(0.30, 12, 1.2), 'glow.paper', { color: '#ffe27a', top: 'none' }); for (const s of [1, -1]) b.add(cyl(0.13, 0.13, 0.07, 8), 'wood.dark', { at: [0, s * 0.35 - 0.035, 0], top: 'none' }); b.add(tube([[0, 0.38, 0], [-0.1, 0.95, -0.3]], 0.022, { around: 4 }), 'rope', { top: 'none' }); }); b.light(at3(-32.5, 26.6, 2.4), { color: '#ffd84a', intensity: 15, radius: 11, night: 1, flicker: 0.02, priority: 1.3 }); }
/** a reindeer, 1.35 at the shoulder. 0 grazing, 1 looking, 2 lying */
export function reindeer(b: Batch): void {
  DEER.forEach(([x, z, yaw, pose], i) => b.at(at3(x, z, pose === 2 ? -0.62 : 0), yaw, () => {
    const coat = ['#8c7a74', '#a08c7e', '#75686c'][i % 3], pale = '#e8dfd0', S = { top: 'snow', topAmount: 0.35, jitter: 0.02 } as const, k = 1.18; b.within(xform([0, 0, 0], 0, k), () => {
      b.add(tube([[0, 1.05, -0.72], [0, 1.10, -0.35], [0, 1.06, 0.1], [0, 1.12, 0.52], [0, 1.20, 0.70]], (t) => 0.22 + 0.13 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85) ** 0.8, { around: 12 }), 'felt', { color: coat, ...S }); b.add(ball(0.15, 8), 'felt', { at: [0, 1.14, -0.84], color: pale, top: 'none' });
      for (const [lx, lz, f] of [[0.17, 0.52, 1], [-0.17, 0.50, 1], [0.18, -0.58, 0], [-0.18, -0.60, 0]] as const) { if (pose === 2) { b.add(ball(0.12, 7, 0.8).scale(1, 1, 2.4), 'felt', { at: [lx * 1.5, 0.80, lz + (f ? 0.2 : 0.1)], color: coat, top: 'none' }); continue; } b.add(tube([[lx, 1.0, lz], [lx, 0.55, lz + (f ? 0.03 : -0.10)], [lx, 0.06, lz + 0.02]], (t) => 0.105 - 0.055 * t, { around: 7 }), 'felt', { color: coat, top: 'none' }); b.add(ball(0.085, 7, 0.75).scale(1, 1, 1.25), 'felt', { at: [lx, 0.05, lz + 0.04], color: '#4a4250', top: 'none' }); }
      const head = (q: Batch): void => { const d = pose === 0 ? 1 : 0, nx: V3[] = d ? [[0, 0, 0], [0, -0.32, 0.36], [0, -0.72, 0.52]] : [[0, 0, 0], [0, 0.26, 0.26], [0, 0.50, 0.40]], e = nx[2]; q.add(tube(nx, (t) => 0.235 - 0.09 * t, { around: 10 }), 'felt', { color: pale, ...S }); q.at(e, d ? 1.15 : 0.35, () => {}); q.at(e, [d ? 0.95 : 0.25, 0, 0], () => { q.add(ball(0.155, 10, 0.95).scale(0.9, 1, 1.25), 'felt', { at: [0, 0.03, 0.05], color: coat, top: 'none' }); q.add(ball(0.10, 9, 0.9).scale(1, 1, 1.6), 'felt', { at: [0, -0.03, 0.27], color: '#5d525c', top: 'none' }); q.add(ball(0.052, 7), 'felt', { at: [0, -0.01, 0.42], color: '#e9e2d6', top: 'none' });
        for (const s of [1, -1]) { q.add(ball(0.06, 6, 0.6).scale(1.9, 1, 1), 'felt', { at: [s * 0.19, 0.10, -0.03], rot: [0, 0, s * 0.3], color: coat, top: 'none' }); q.add(ball(0.024, 6), 'lacquer', { at: [s * 0.125, 0.07, 0.14], color: '#15121a', top: 'none' }); const an: V3[] = [[s * 0.07, 0.14, 0.0], [s * 0.22, 0.40, -0.22], [s * 0.42, 0.72, -0.16], [s * 0.36, 0.98, 0.10]]; q.add(tube(an, (t) => 0.040 - 0.014 * t, { around: 6 }), 'bone', { color: '#d9c7a4', top: 'none' }); q.add(tube([an[2], [s * 0.58, 0.88, -0.30]], 0.026, { around: 5 }), 'bone', { color: '#d9c7a4', top: 'none' }); q.add(tube([[s * 0.09, 0.18, 0.0], [s * 0.10, 0.34, 0.22], [s * 0.04, 0.40, 0.34]], 0.027, { around: 5 }), 'bone', { color: '#d9c7a4', top: 'none' }); } }); };
      b.node('deer' + i, [0, 1.20, 0.66], 0, head, (o, t) => { const g = Math.sin(t * 0.31 + i * 1.9), l = Math.max(0, g) ** 6; if (pose === 0) { o.rotation.x = -0.10 * l + 0.035 * Math.sin(t * 2.1 + i); o.rotation.y = 0.25 * Math.sin(t * 0.21 + i); } else { o.rotation.y = 0.7 * Math.sin(t * 0.17 + i * 2) * l; o.rotation.x = 0.03 * Math.sin(t * 0.9 + i); } });
    });
  }));
}
/** the small birches of the mountain: several crooked stems from one root, bent away from the wind, and the last rust-red leaves */
definePlants({ fellBirch: { variants: 3, h: 3.6, shade: 0.9, floor: null, vary: 0.05, sink: 0.1, tilt: 0.08, build({ s, r, lod, col }: any) {
  s.swayTop = 3; s.swayAmt = 0.08; const wood = col('bark', '#d9d3da'), n = 3 + (lod < 2 ? 1 : 0), tips: { c: V3; r: V3 }[] = [];
  s.use(null); s.rough = 0.8; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r.range(-0.4, 0.4), H = r.range(2.3, 3.4), q = r.range(0.35, 0.75); const p: V3[] = [[Math.sin(a) * 0.08, -0.15, Math.cos(a) * 0.08], [Math.sin(a) * 0.30 * q, H * 0.3, Math.cos(a) * 0.30 * q], [Math.sin(a) * 0.62 * q + 0.22, H * 0.66, Math.cos(a) * 0.62 * q], [Math.sin(a) * 0.86 * q + 0.62, H, Math.cos(a) * 0.86 * q]]; s.tint = wood; s.tube(p, (t: number) => 0.105 - 0.075 * t, { sides: [8, 6, 5][lod], rng: r, lump: 0.02 });
    for (let k = 0; k < (lod < 2 ? 4 : 2); k++) { const t = 0.45 + k * 0.15, i0 = Math.min(2, Math.floor(t * 3)), f = t * 3 - i0, o: V3 = [lerp(p[i0][0], p[i0 + 1][0], f), lerp(p[i0][1], p[i0 + 1][1], f), lerp(p[i0][2], p[i0 + 1][2], f)], e = a + r.range(-1.5, 1.5), L = r.range(0.5, 0.95); s.tint = col('bark2', '#6d5560'); const q2: V3 = [o[0] + Math.sin(e) * L * 0.7 + 0.25, o[1] + L * 0.55, o[2] + Math.cos(e) * L * 0.7]; s.tube([o, [lerp(o[0], q2[0], 0.5), o[1] + L * 0.34, lerp(o[2], q2[2], 0.5)], q2], (u: number) => 0.040 - 0.018 * u, { sides: 5, rng: r, lump: 0.01 }); if (r.next() < 0.5) tips.push({ c: q2, r: [0.30, 0.17, 0.27] }); } }
  if (tips.length) s.crown(r, tips, { spray: 'birch', size: 0.34, cells: [3, 2, 2][lod], dense: 0.55, leaf: col('leaf', '#b5532c'), sun: col('leaf2', '#e08a3c') });
} } } as never);


/** where the lake goes over the front edge: from, to */
export const SPILL: [number, number] = (() => { let a = 99, c = -99; for (let x = -50; x <= 50; x += 0.5) if (lakeD(x, HALF - 0.3) > 0.5) { a = Math.min(a, x); c = Math.max(c, x); } return [a, c]; })();
/** the lake on its way down, as it was on the night of the great frost: ropes of ice, thick and thin, one in front of the other, blue inside and white where the snow has caught */
export function icefall(b: Batch): void {
  const R = new Rng('icefall'), [x0, x1] = SPILL, W = x1 - x0, long = (x: number): number => { const u = (x - x0) / W; return (4.5 + 10.5 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) ** 0.7) * (0.55 + 0.75 * noise2(x * 0.28 + 3, 7)); };
  for (let row = 0; row < 3; row++) for (let x = x0 + 0.4 + row * 0.35; x < x1 - 0.3; ) { const r = [R.range(0.75, 1.15), R.range(0.42, 0.72), R.range(0.18, 0.34)][row], l = long(x) * [0.8, 1.0, 0.7][row] * R.range(0.75, 1.1), out = [0.35, 1.0, 1.5][row] + R.range(-0.1, 0.25), lean = R.range(-0.12, 0.12);
    b.add(tube([[x, ICE_Y - 0.22, HALF - 1.2], [x, ICE_Y - 0.20 - r * 0.25, HALF + out * 0.55], [x, ICE_Y - 1.3, HALF + out], [x + lean, ICE_Y - 0.45 * l, HALF + out + 0.15], [x + lean * 2, ICE_Y - l, HALF + out]], (t) => r * (0.50 + 0.55 * smooth(0, 0.3, t)) * (1 - 0.94 * smooth(0.42, 1, t) ** 1.15), { around: 7, seg: 12 }).paint((_x, y) => { const d = smooth(ICE_Y - 0.4, ICE_Y - 7, y); return [1 - 0.30 * d, 1 - 0.13 * d, 1]; }), row === 0 ? 'snow' : 'ice', { color: ['#a9d6f4', '#c6ecfb', '#f2fbff'][row], top: 'none' }); x += r * [1.25, 2.2, 4.6][row] * R.range(0.9, 1.3); }
  // and what has leaked out from under the glacier
  STRANDS.forEach((p, i) => { const r = R.range(0.34, 0.62) * (i % 3 === 1 ? 0.6 : 1); b.add(tube(p, (t) => r * (0.55 + 0.5 * smooth(0, 0.25, t)) * (1 + 0.16 * Math.sin(t * 19 + i)) * (1 - 0.95 * smooth(0.5, 1, t) ** 1.2), { around: 7, seg: 14 }), i % 3 === 1 ? 'snow' : 'ice', { color: ['#a9d6f4', '#f2fbff', '#c6ecfb'][i % 3], top: 'none' }); });
}
/** a whale of cloud, from a country where all of this is sea */
const whaleF: Sdf = (x0, y, z) => { const x = Math.abs(x0); let d = egg(x, y, z, [0, 0, 2.4], [2.9, 2.6, 6.2]); d = smin(d, cap(x, y, z, [0, 0.3, -2], [0, 1.3, -8.4], 1.7, 0.42), 1.6); d = smin(d, cap(x, y, z, [0, 1.35, -8.2], [3.3, 2.1, -10.2], 0.5, 0.24), 0.5); d = smin(d, cap(x, y, z, [2.2, -1.0, 3.2], [5.6, -2.2, 0.6], 0.55, 0.24), 0.5); return smin(d, cap(x, y, z, [0, 2.1, -1.6], [0, 2.9, -2.8], 0.45, 0.16), 0.4); };
export function whale(b: Batch): void {
  b.add(skin(whaleF, [-6.4, -3.2, -11], [6.4, 3.6, 9.2], 1.06).paint((x, y, z) => { const belly = smooth(0.3, -0.9, y), spot = smooth(0.58, 0.64, noise2(x * 0.55 + 3, z * 0.42)), w = Math.max(belly, 0.75 * spot); return [0.78 + 0.26 * w, 0.84 + 0.18 * w, 1]; }), ['matte', { ink: 0.5 }], { color: '#dbe4ff', top: 'none', jitter: 0 }); for (const s of [-1, 1]) b.add(ball(0.24, 6), 'lacquer', { at: [s * 2.48, -0.3, 5.9], color: '#2c3466', top: 'none' });
  for (const [x, y, z, r] of [[0, 2.35, 3.4, 1.2], [0.9, 2.2, 1.9, 1.4], [-0.9, 2.25, 0.6, 1.1], [0.2, 2.0, -1.4, 0.9], [-0.5, 2.3, 5.0, 0.8]]) b.add(ball(r, 7, 0.62), ['matte', { ink: 0.3 }], { at: [x, y, z], color: '#ffffff', top: 'none' });
}
