/** Small things the meadow is made of: hay in four shapes, wreaths, garlands. Everything a third larger than life: they are looked at from fifty steps away. */
import { Batch, ball, log, ring, sheet, tube, type V3 } from '@/kit';
import { ground } from './land';

export const HAY = '#dcc27a', RED = '#a93624', WHITE = '#efe9dc';
export const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];
const T = Math.PI * 2;

/** loose ends of hay hanging from a skin P(u, v) */
const tufts = (b: Batch, n: number, P: (u: number, v: number) => V3, out: (u: number, v: number) => [number, number], c: string): void => { const R = b.rng; for (let k = 0; k < n; k++) { const u = R.next(), v = R.next(), [x, y, z] = P(u, v), [yaw, tilt] = out(u, v), l = R.range(0.3, 0.6); b.add(sheet(1, 2, (s, t) => [(s - 0.5) * 0.2 * (1 - t), -t * l, t * t * 0.14]), 'straw', { at: [x, y, z], rot: [tilt, yaw + R.range(-0.4, 0.4), 0], color: c, jitter: 0.16 }); } };
/** A hay rack: hay hung over wires to dry, like washing that belongs to a cow. Along X. */
export function rack(b: Batch, x: number, z: number, len: number, rot: number): void {
  const R = b.rng, h = 1.75; b.at(at(x, z), rot, () => {
    for (const s of [-1, 1]) { const px = s * (len / 2 + 0.12), y = ground(x + px * Math.cos(rot), z - px * Math.sin(rot)) - ground(x, z); b.add(log(h + 0.9, 0.11, 0.085, { rng: R }), 'log.old', { at: [px, y + (h + 0.9) / 2 - 0.3, 0], rot: [0, 0, Math.PI / 2] }); b.add(log(1.9, 0.075, 0.06, { rng: R }), 'log.old', { at: [px + s * 0.55, y + 0.78, 0], rot: [0, 0, s * (Math.PI / 2 + 0.62)] }); }
    const fall = (X: number): number => ground(x + X * Math.cos(rot), z - X * Math.sin(rot)) - ground(x, z);
    const p = R.next() * 9, P = (u: number, v: number): V3 => { const X = (u - 0.5) * len, a = (v - 0.5) * 2, k = Math.abs(a), w = 0.36 + 0.065 * Math.sin(u * 17 + p) + 0.1 * Math.sin(u * 41 + p + v * 5), y = h + 0.1 - Math.pow(k, 1.9) * (h - 0.32) + 0.05 * Math.sin(u * 23 + p), end = Math.pow(Math.abs(u - 0.5) * 2, 10); return [X * (1 - 0.02 * k), y + fall(X), Math.sign(a) * Math.min(1, k * 2.4) * w * (0.75 + 0.35 * k) * (1 - 0.45 * end)]; };
    b.add(sheet(Math.round(len * 2.4), 12, P, { thick: 0.1 }), 'straw', { color: HAY, jitter: 0.05 }); tufts(b, Math.round(len * 9), P, (_u, v) => [v < 0.5 ? Math.PI : 0, 0.05], HAY);
  });
}
/** A round bale, lying on its side: axle along X, middle at the origin. */
export function bale(b: Batch, r = 1.05, w = 2.0): void {
  const R = b.rng, p = R.next() * 9, S = 18; const rim = (a: number, u: number): number => r * (1 + 0.025 * Math.sin(a * 7 + p) + 0.02 * Math.sin(a * 13 + u * 9)) * (1 - 0.09 * Math.pow(Math.abs(u - 0.5) * 2, 6));
  b.add(sheet(6, S, (u, v) => { const a = -v * T, q = rim(a, u); return [(u - 0.5) * w, Math.cos(a) * q, Math.sin(a) * q]; }), 'straw', { color: HAY, jitter: 0.04 });
  for (const s of [-1, 1]) { b.add(sheet(S, 3, (u, v) => { const a = -s * u * T, q = v * rim(a, 0) * 0.99; return [s * (w / 2 - 0.02 + 0.07 * (1 - v)), Math.cos(a) * q, Math.sin(a) * q]; }), 'straw', { color: '#c9a95c' }); const spiral: V3[] = Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = t * T * 2.6 + p, q = r * (0.12 + 0.76 * t); return [s * (w / 2 + 0.03 + 0.05 * (1 - t)), Math.cos(a) * q, Math.sin(a) * q]; }); b.add(tube(spiral, 0.045, { around: 4 }), 'straw', { color: '#a5803f' }); }
  for (const x of [-0.55, 0.55]) b.add(ring(r * 1.012, 0.028, 22, 4).rot(0, 0, Math.PI / 2), 'rope', { at: [x, 0, 0], color: '#8c6a3c' });
}
/** Green wreath in the XY plane with flowers all round it. */
export function wreath(b: Batch, r: number, thick: number, flowers: string[], n = Math.round(r * 34)): void {
  const R = b.rng; b.add(ring(r, thick, Math.round(12 + r * 8), 6).rot(Math.PI / 2, 0, 0).warp((p) => { p[2] *= 1 + 0.16 * Math.sin(p[0] * 13 + p[1] * 17); }), 'moss', { color: '#4f8a4a' });
  for (let k = 0; k < n; k++) { const a = (k / n) * T + R.range(-0.05, 0.05), c = R.range(0, T), x = Math.cos(a) * (r + Math.cos(c) * thick), y = Math.sin(a) * (r + Math.cos(c) * thick), z = Math.sin(c) * thick; if (k % 2) b.add(ball(thick * R.range(0.5, 0.74), 7), 'silk', { at: [x, y, z], color: R.pick(flowers) }); else b.add(sheet(1, 1, (u, v) => [(u - 0.5) * 0.2, v * 0.4, 0]), 'moss', { at: [x, y, z], rot: [R.range(-1, 1), R.range(0, T), a - Math.PI / 2 + R.range(-0.9, 0.9)], color: '#72ab54' }); }
}
/** leaves wound round a line */
export function garland(b: Batch, pts: V3[], r: number, flowers: string[], per = 3): void {
  const R = b.rng; b.add(tube(pts, r * 0.62, { around: 5 }), 'moss', { color: '#4f8a4a' }); for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(1, Math.round(L * per)); for (let k = 0; k < n; k++) { const t = (k + R.next()) / n, a = R.range(0, T), o: V3 = [p[0] + (q[0] - p[0]) * t + Math.cos(a) * r * 0.6, p[1] + (q[1] - p[1]) * t + R.range(-0.4, 0.4) * r, p[2] + (q[2] - p[2]) * t + Math.sin(a) * r * 0.6]; if (k % 3 === 0) b.add(ball(r * R.range(0.4, 0.55), 6), 'silk', { at: o, color: R.pick(flowers) }); else b.add(sheet(1, 1, (u, v) => [(u - 0.5) * r * 1.1, v * r * 1.7, 0]), 'moss', { at: o, rot: [R.range(0.4, 2.4), a, R.range(-0.5, 0.5)], color: R.chance(0.5) ? '#72ab54' : '#5d9a50' }); } }
}
/** a heap of hay */
export function heap(b: Batch, r: number, h: number): void { const p = b.rng.next() * 9, P = (u: number, v: number): V3 => { const a = u * T, q = r * Math.sqrt(v) * (1 + 0.1 * Math.sin(a * 3 + p) + 0.05 * Math.sin(a * 7 + p)); return [Math.sin(a) * q, h * Math.pow(Math.max(0, 1 - v * v), 0.8), Math.cos(a) * q]; }; b.add(sheet(16, 6, (u, v) => P(1 - u, v)), 'straw', { color: HAY, jitter: 0.04 }); tufts(b, Math.round(r * 26), (u, v) => P(u, 0.25 + v * 0.7), (u) => [u * T, -0.7], HAY); }
