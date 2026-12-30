/** The other brother's mill: a tarred log house with a turf roof, a wooden flume from the spring and a wheel that never stops. */
import { Batch, beam, box, cyl, door, hexa, house, lantern, lathe, log, mixc, plank, ring, rope, sheet, stone, tube, window, type V3 } from '@/kit';
import { clamp01 } from '@/core/math';
import { PLACES as Q, ground } from './land';
import { sack } from './windmill';

const PI = Math.PI, OAK = '#6f5a46', GREY = '#8d8374', BLUE = '#4a6f86';
/** turns per second × 2π; top moves toward −x, the brook runs +x under it */
export const WHEEL_W = 0.85, BUCKETS = 20;

/** One frame of the flume every couple of units, planks between, legs to the ground. */
export const flumeSamples = ((): V3[] => { const f = Q.flume, out: V3[] = []; for (let i = 0; i < f.length - 1; i++) { const a = f[i], b = f[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.9)); for (let k = 0; k < n; k++) { const t = k / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } } out.push([...f[f.length - 1]] as V3); return out; })();

function flume(b: Batch): void {
  const R = b.rng, S = flumeSamples, W = 0.34, n = S.length; const side = (i: number): [number, number] => { const a = S[Math.max(0, i - 1)], c = S[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]); return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l]; };
  const at = (i: number, o: number, y: number): V3 => { const [x, z] = side(i); return [S[i][0] + x * o, S[i][1] + y, S[i][2] + z * o]; };
  for (let i = 0; i < n - 1; i++) {
    const c = mixc(GREY, '#6f6455', R.next());
    b.add(hexa([at(i, -W, -0.28), at(i, W, -0.28), at(i, W, -0.2), at(i, -W, -0.2), at(i + 1, -W, -0.28), at(i + 1, W, -0.28), at(i + 1, W, -0.2), at(i + 1, -W, -0.2)].map((p, k, a) => a[[4, 5, 6, 7, 0, 1, 2, 3][k]]), { bevel: 0.01, grain: 'z' }), 'wood.old', { color: c });
    for (const s of [1, -1]) b.add(beam(at(i, s * W, -0.03), at(i + 1, s * W, -0.03), 0.065, 0.44, { rng: R, wobble: 0.012 }), 'wood.old', { color: mixc(GREY, '#6f6455', R.next()), jitter: 0.1 });
  }
  for (let i = 0; i < n; i++) {
    const p = at(i, 0, 0), g = ground(p[0], p[2]), drop = p[1] - 0.36 - g; const [sx, sz] = side(i);
    // frame around the trough
    for (const s of [1, -1]) b.add(beam(at(i, s * 0.42, -0.42), at(i, s * 0.42, 0.3), 0.09, 0.09, { rng: R }), 'wood.rough', { color: OAK }); b.add(beam(at(i, -0.62, -0.34), at(i, 0.62, -0.34), 0.13, 0.13, { rng: R }), 'wood.rough', { color: OAK }); if (i % 2) b.add(beam(at(i, -0.46, 0.26), at(i, 0.46, 0.26), 0.07, 0.06, { rng: R }), 'wood.old');
    if (drop < 0.35 || i === n - 1) continue;
    const spread = 0.42 + drop * 0.13, foot = (s: number): V3 => { const x = p[0] + sx * s * spread, z = p[2] + sz * s * spread; return [x, Math.max(ground(x, z), -0.6) - 0.15, z]; };
    for (const s of [1, -1]) { b.add(beam(foot(s), at(i, s * 0.42, -0.4), 0.15, 0.15, { rng: R }), 'wood.rough', { color: mixc(OAK, GREY, R.next() * 0.6) }); const f = foot(s); b.add(stone(0.46, 0.3, 0.42, { rng: R, round: 0.5 }), 'stone', { at: [f[0], f[1] + 0.18, f[2]], rot: R.next() * 6 }); }
    if (drop > 1.1) { const m = (s: number, t: number): V3 => { const f = foot(s), h = at(i, s * 0.42, -0.4); return [f[0] + (h[0] - f[0]) * t, f[1] + (h[1] - f[1]) * t, f[2] + (h[2] - f[2]) * t]; }; b.add(beam(m(-1, 0.18), m(1, 0.86), 0.08, 0.1, { rng: R }), 'wood.old'); b.add(beam(m(1, 0.2), m(-1, 0.88), 0.08, 0.1, { rng: R }), 'wood.old'); }
  }
  // spring box where the water leaves the hill
  const s0 = S[0]; b.at([s0[0], s0[1] - 0.3, s0[2] - 0.9], 0, () => { for (const [x, z, w, d] of [[-0.75, 0, 0.35, 1.9], [0.75, 0, 0.35, 1.9], [0, -0.9, 1.8, 0.35]] as const) b.add(stone(w, 0.85, d, { rng: R, round: 0.25, rough: 0.05, cuts: 4 }), 'stone', { at: [x, 0.05, z], color: '#8f8a80' }); for (let k = 0; k < 7; k++) b.add(stone(R.range(0.5, 1.1), R.range(0.4, 0.8), R.range(0.5, 0.9), { rng: R, round: 0.35, rough: 0.07, cuts: 4 }), 'stone', { top: 'moss', topAmount: 0.8, at: [R.range(-1.6, 1.6), R.range(-0.2, 0.35), -1.2 + R.range(-0.5, 0.4)], rot: R.next() * 6 }); });
}

/** The wheel in its own frame, axle along Z. */
function wheel(b: Batch): void {
  const R = b.rng, r = Q.wheel.r, w = Q.wheel.w, C = '#75604a', P = (a: number, q: number, z: number): V3 => [Math.cos(a) * q, Math.sin(a) * q, z];
  b.add(log(w + 1.15, 0.17, 0.17, { rng: R, wob: 0 }), 'log.old', { rot: [0, PI / 2, 0], color: '#6a5542' }); for (const z of [-w / 2, w / 2]) b.add(ring(0.185, 0.03, 16, 6).rot(PI / 2, 0, 0), 'iron.rusty', { at: [0, 0, z * 1.12] });
  for (const s of [1, -1]) {
    const z = s * (w / 2); // shrouds: curved boards that hold the buckets
    const n = 10; for (let k = 0; k < n; k++) { const a0 = (k / n) * 2 * PI + 0.012, a1 = ((k + 1) / n) * 2 * PI - 0.012, m = 3; for (let q = 0; q < m; q++) { const u = a0 + ((a1 - a0) * q) / m, v = a0 + ((a1 - a0) * (q + 1)) / m; b.add(hexa([P(v, r - 0.36, z + 0.035), P(u, r - 0.36, z + 0.035), P(u, r, z + 0.035), P(v, r, z + 0.035), P(v, r - 0.36, z - 0.035), P(u, r - 0.36, z - 0.035), P(u, r, z - 0.035), P(v, r, z - 0.035)], { bevel: q === 0 || q === m - 1 ? 0.01 : 0 }), 'wood.dark', { color: mixc(C, '#5d6a4a', 0.25 + 0.4 * R.next()), jitter: 0.05 }); } }
    for (let k = 0; k < 4; k++) { const a = (k * PI) / 4 + (s > 0 ? 0 : 0); b.add(beam(P(a, -r + 0.2, z * 0.96), P(a, r - 0.2, z * 0.96), 0.11, 0.09, { up: [0, 0, 1], rng: R }), 'wood.dark', { color: mixc(C, '#8b7a63', R.next()) }); } b.add(cyl(0.34, 0.34, 0.1, 18).rot(PI / 2, 0, 0), 'wood.old', { at: [0, 0, z - 0.05] });
  }
  for (let k = 0; k < BUCKETS; k++) { const a = (k / BUCKETS) * 2 * PI, a2 = a - 0.17, zz = w / 2 - 0.03; b.add(hexa([P(a, r - 0.35, zz), P(a2, r + 0.03, zz), P(a2 - 0.02, r + 0.03, zz), P(a - 0.025, r - 0.35, zz), P(a, r - 0.35, -zz), P(a2, r + 0.03, -zz), P(a2 - 0.02, r + 0.03, -zz), P(a - 0.025, r - 0.35, -zz)].map((p, i, o) => o[[3, 2, 1, 0, 7, 6, 5, 4][i]]), { bevel: 0 }), 'wood.dark', { color: mixc(C, '#46543a', R.next() * 0.7) }); const b1 = ((k + 1) / BUCKETS) * 2 * PI; b.add(hexa([P(b1, r - 0.37, zz), P(a, r - 0.37, zz), P(a, r - 0.33, zz), P(b1, r - 0.33, zz), P(b1, r - 0.37, -zz), P(a, r - 0.37, -zz), P(a, r - 0.33, -zz), P(b1, r - 0.33, -zz)], { bevel: 0 }), 'wood.dark', { color: '#5a4a39' }); }
  // moss rides along
  for (let k = 0; k < 16; k++) { const a = R.next() * 6.28, s = R.chance(0.5) ? 1 : -1; b.add(stone(R.range(0.1, 0.24), 0.05, R.range(0.08, 0.14), { rng: R, round: 0.9, detail: 2 }), 'moss', { at: P(a, r - R.range(0.02, 0.3), s * (w / 2 + 0.03)), rot: [PI / 2, 0, a], color: '#6d8a3c' }); }
}

export interface WheelState { angle: number }
export function watermill(b: Batch, st: WheelState): void {
  const K = Q.kvern, R = b.rng, y = Math.max(ground(K.x, K.z - K.hz), ground(K.x - K.hx, K.z), 1.55);
  b.at([K.x, y, K.z], K.rot, () => {
    house(b, { w: K.hx * 2 - 0.15, d: K.hz * 2 - 0.15, h: 2.0, kind: 'log', color: '#6b5a49', trim: '#5d4d3f', foundation: 0.35, footing: 2.3, roof: { cover: 'turf', rise: 1.35, overGable: 0.4, overEave: 0.38, color: '#8a9447' }, front: { windows: [{ x: -0.55, y: 0.95, w: 0.6, h: 0.65 }] }, left: { door: { w: 0.85, h: 1.65, color: BLUE, style: 'plank' }, attic: true }, right: { windows: 1, attic: true }, back: { windows: 1 }, window: { panes: [2, 2], frame: '#d9d2bf', lit: 1, w: 0.6, h: 0.7 }, chimney: { x: 0.95, z: -0.35, w: 0.5, d: 0.5, kind: 'stone' }, lights: 3 });
    // his half of the bench, propped up on a stone
    b.at([-K.hx - 0.62, -0.02, 0.95], PI / 2 + 0.06, () => halfBench(b, BLUE)); sack(b, [-K.hx - 0.4, 0, -1.05], 0.8, 0.4); sack(b, [-K.hx - 0.85, 0, -1.2], 0.72, -0.3);
    lantern(b, { at: [-K.hx - 0.02, 2.1, 0.62], rot: -PI / 2, kind: 'wall', light: 0.8 });
  });
  // outer bearing on a pier of stones in the pool, inner one in the wall
  const w = Q.wheel, zo = w.z + w.w / 2 + 0.42; let py = ground(w.x, zo) - 0.2; while (py < w.y - 0.32) { const h = R.range(0.26, 0.36); for (const s of [-1, 1]) b.add(stone(0.5, h, 0.52, { rng: R, round: 0.22, rough: 0.05, cuts: 3 }), 'stone', { at: [w.x + s * 0.24, py + h / 2, zo + R.range(-0.03, 0.03)], color: mixc('#8d8a82', '#6f7a62', R.next() * 0.7), jitter: 0.12 }); py += h * 0.96; } b.add(box(0.62, 0.22, 0.42, { rng: R, bevel: 0.03 }), 'wood.old', { at: [w.x, w.y - 0.24, zo] });
  b.node('wheel', [w.x, w.y, w.z], 0, wheel, (o) => { o.rotation.z = st.angle; });
  flume(b);
  // sluice: a board with a handle where the flume ends
  const e = Q.flume[Q.flume.length - 1]; b.at([e[0] + 0.9, e[1], e[2]], 0, () => { b.add(box(0.05, 0.75, 0.56, { rng: R }), 'wood.old', { at: [0, 0.52, 0] }); for (const s of [1, -1]) b.add(box(0.09, 1.15, 0.09, { rng: R, grain: 'y' }), 'wood.rough', { at: [0, 0.4, s * 0.42], color: OAK }); b.add(plank(0.12, 1.0, 0.09, { rng: R }), 'wood.rough', { at: [0, 0.98, 0], color: OAK }); b.add(tube([[0, 0.8, 0], [0, 1.3, 0]], 0.025, { around: 6 }), 'iron'); });
  void door; void window; void rope; void sheet; void lathe; void clamp01;
}
/** Half a bench. The saw went straight through the middle; nobody has offered to glue it. */
export function halfBench(b: Batch, color: string): void {
  const R = b.rng, L = 0.95; b.add(box(L, 0.07, 0.42, { rng: R }), 'wood.paint.worn', { at: [L / 2, 0.44, 0], color }); for (const y of [0.62, 0.8]) b.add(box(L, 0.13, 0.045, { rng: R }), 'wood.paint.worn', { at: [L / 2, y, -0.2], color }); for (const z of [-0.17, 0.17]) b.add(box(0.07, z < 0 ? 0.9 : 0.42, 0.07, { rng: R, grain: 'y' }), 'wood.paint.worn', { at: [L - 0.08, z < 0 ? 0.45 : 0.21, z], color }); // fresh wood shows at the cut
  b.add(box(0.008, 0.066, 0.41, { bevel: 0 }), 'wood.light', { at: [-0.003, 0.44, 0], color: '#e2c08a' }); b.add(stone(0.34, 0.42, 0.36, { rng: R, round: 0.4 }), 'stone', { at: [0.14, 0.2, 0] });
}
