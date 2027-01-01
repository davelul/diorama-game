/** Small things the meadow is made of: hay, wheels of the sun, wreaths, garlands. Everything a third larger than life: they are looked at from fifty steps away. */
import { Batch, ball, extrude, log, ring, sheet, tube, type V3 } from '@/kit';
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
/** A wheel of plaited straw with the face of the sun on both sides: it waits for the night it may burn. Axle along X, middle at the origin. `fire`: it does burn */
export function sunwheel(b: Batch, r = 1.1, w = 0.8, fire = false): void {
  const R = b.rng, S = 20, GOLD = '#f2c14e', straw = fire ? '#f0a63c' : HAY;
  b.add(sheet(5, S, (u, v) => { const a = -v * T, q = r * (1 - 0.10 * Math.pow(Math.abs(u - 0.5) * 2, 3)) * (1 + 0.02 * Math.sin(a * 10)); return [(u - 0.5) * w, Math.cos(a) * q, Math.sin(a) * q]; }), 'straw', { color: straw, jitter: 0.04 }); for (const x of [-0.27, 0, 0.27]) b.add(ring(r * 1.02, 0.05, 26, 5).rot(0, 0, Math.PI / 2), 'rope', { at: [x * w, 0, 0], color: '#a8703a' }); for (let k = 0; k < 10; k++) { const a = (k / 10) * T; b.add(tube([[-w * 0.5, Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0], [w * 0.5, Math.cos(a + 0.3) * r * 1.0, Math.sin(a + 0.3) * r * 1.0]], 0.045, { around: 4 }), 'rope', { color: '#8a5a30' }); }
  for (const s of [-1, 1]) b.at([s * w * 0.5, 0, 0], [0, s * Math.PI / 2, 0], () => {
    b.add(sheet(S, 3, (u, v) => { const a = -u * T, q = v * r * 0.93; return [Math.sin(a) * q, Math.cos(a) * q, 0.10 * (1 - v)]; }), 'straw', { color: fire ? '#d9832c' : '#c9a95c' });
    for (let k = 0; k < 12; k++) b.at([0, 0, 0.09], [0, 0, (k / 12) * T], () => b.add(extrude(k % 2 ? [[-0.11 * r, 0.5 * r], [0.11 * r, 0.5 * r], [0, 0.78 * r]] : [[-0.13 * r, 0.5 * r], [0.13 * r, 0.5 * r], [0.05 * r, 0.74 * r], [0, 0.95 * r], [-0.05 * r, 0.74 * r]], 0.05, { bevel: 0.012 }), 'brass.polished', { color: k % 2 ? '#ff9a3c' : GOLD })); b.add(ball(0.5 * r, 18, 1), fire ? ['glow.always', { emissive: 1.5 }] : 'brass.polished', { at: [0, 0, 0.07], scale: [1, 1, 0.30], color: '#ffd35e' }); b.add(ring(0.5 * r, 0.05 * r, 26, 6).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0, 0.10], color: '#e0952c' });
    const z = 0.07 + 0.15 * r, D = '#7a3a1c'; for (const e of [-1, 1]) { b.add(tube([-1, -0.4, 0.4, 1].map((q): V3 => [e * 0.19 * r + q * 0.085 * r, (0.09 + 0.05 * (1 - q * q)) * r, z - 0.012 * r]), 0.022 * r + 0.006, { around: 5 }), 'matte', { color: D }); b.add(ball(0.055 * r, 7), 'matte', { at: [e * 0.29 * r, -0.04 * r, z - 0.045 * r], scale: [1, 0.7, 0.3], color: '#f0784a' }); } b.add(tube([-1, -0.5, 0, 0.5, 1].map((q): V3 => [q * 0.16 * r, (-0.15 - 0.07 * (1 - q * q)) * r, z - 0.01 * r - 0.03 * q * q * r]), 0.022 * r + 0.006, { around: 5 }), 'matte', { color: D });
  });
  // tongues that the wind of its own going lays back along the rim: broad at the root, a hook at the tip
  if (fire) for (let k = 0; k < 27; k++) { const a = (k / 27) * T + R.range(-0.06, 0.06), h = r * R.range(0.34, 0.66), x = ((k % 3) - 1) * w * 0.36 + R.range(-0.06, 0.06), B = r * R.range(0.20, 0.30), c = ['#ff6a24', '#ffb03a', '#ffe28a'][k % 3]; b.add(sheet(2, 7, (u, v) => { const q = r * 0.94 + h * (1 - Math.pow(1 - v, 1.3)), an = a - 0.62 * v * v, wd = B * Math.pow(1 - v, 0.75) * (0.55 + 0.9 * Math.sin(Math.min(1, v * 1.5 + 0.12) * Math.PI) * 0.6); return [x + (u - 0.5) * 2 * wd * 0.55, Math.cos(an - (u - 0.5) * 0.34 * (1 - v)) * q, Math.sin(an - (u - 0.5) * 0.34 * (1 - v)) * q]; }, { thick: 0.05 }), ['glow.always', { emissive: k % 3 ? 2.0 : 2.8 }], { color: c, jitter: 0 }); }
}
/** Green wreath in the XY plane with flowers all round it. */
export function wreath(b: Batch, r: number, thick: number, flowers: string[], n = Math.round(r * 34)): void {
  const R = b.rng; b.add(ring(r, thick, Math.round(12 + r * 8), 6).rot(Math.PI / 2, 0, 0).warp((p) => { p[2] *= 1 + 0.16 * Math.sin(p[0] * 13 + p[1] * 17); }), 'moss', { color: '#6aa850' });
  for (let k = 0; k < n; k++) { const a = (k / n) * T + R.range(-0.05, 0.05), c = R.range(0, T), x = Math.cos(a) * (r + Math.cos(c) * thick), y = Math.sin(a) * (r + Math.cos(c) * thick), z = Math.sin(c) * thick; if (k % 2) { const f = R.pick(flowers), lit = k % 6 === 1; b.add(ball(thick * R.range(0.5, 0.74), 7), lit ? ['glow', { emissive: 0.9, night: 0.9 }] : 'silk', { at: [x, y, z], color: lit ? '#ffe2a0' : f }); } else b.add(sheet(1, 1, (u, v) => [(u - 0.5) * 0.2, v * 0.4, 0]), 'moss', { at: [x, y, z], rot: [R.range(-1, 1), R.range(0, T), a - Math.PI / 2 + R.range(-0.9, 0.9)], color: '#93c95e' }); }
}
/** leaves wound round a line */
export function garland(b: Batch, pts: V3[], r: number, flowers: string[], per = 3): void {
  const R = b.rng; b.add(tube(pts, r * 0.62, { around: 5 }), 'moss', { color: '#4f8a4a' }); for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(1, Math.round(L * per)); for (let k = 0; k < n; k++) { const t = (k + R.next()) / n, a = R.range(0, T), o: V3 = [p[0] + (q[0] - p[0]) * t + Math.cos(a) * r * 0.6, p[1] + (q[1] - p[1]) * t + R.range(-0.4, 0.4) * r, p[2] + (q[2] - p[2]) * t + Math.sin(a) * r * 0.6]; if (k % 3 === 0) b.add(ball(r * R.range(0.4, 0.55), 6), 'silk', { at: o, color: R.pick(flowers) }); else b.add(sheet(1, 1, (u, v) => [(u - 0.5) * r * 1.1, v * r * 1.7, 0]), 'moss', { at: o, rot: [R.range(0.4, 2.4), a, R.range(-0.5, 0.5)], color: R.chance(0.5) ? '#72ab54' : '#5d9a50' }); } }
}
/** a heap of hay */
export function heap(b: Batch, r: number, h: number): void { const p = b.rng.next() * 9, P = (u: number, v: number): V3 => { const a = u * T, q = r * Math.sqrt(v) * (1 + 0.1 * Math.sin(a * 3 + p) + 0.05 * Math.sin(a * 7 + p)); return [Math.sin(a) * q, h * Math.pow(Math.max(0, 1 - v * v), 0.8), Math.cos(a) * q]; }; b.add(sheet(16, 6, (u, v) => P(1 - u, v)), 'straw', { color: HAY, jitter: 0.04 }); tufts(b, Math.round(r * 26), (u, v) => P(u, 0.25 + v * 0.7), (u) => [u * T, -0.7], HAY); }
