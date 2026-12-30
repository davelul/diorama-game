/** Two things from a cabinet: a camel that is wound up, and has sunk in; and the hourglass, which is empty. */
import { Batch, ball, box, cyl, extrude, lathe, ring, tube, type V2, type V3 } from '@/kit';
import { noise2, smooth } from '@/core/math';
import { cap, egg, skin, smaxd, smin, type Sdf } from '@/levels/oasis/sdf';
import { CAMEL, GLASS, height, local } from './land';

const T = 6.2832, BRASS = '#d9a24a', PATINA = '#6fae9c', RUST = '#a9623c';
export const gear = (r: number, n: number, d: number): ReturnType<typeof extrude> => { const o: V2[] = []; for (let k = 0; k < n; k++) for (const [f, q] of [[0.06, r], [0.20, r * 1.16], [0.42, r * 1.16], [0.56, r]]) { const a = ((k + f) / n) * T; o.push([Math.cos(a) * q, Math.sin(a) * q]); } const hole = Array.from({ length: 14 }, (_, k): V2 => [Math.cos((k / 14) * T) * r * 0.28, Math.sin((k / 14) * T) * r * 0.28]); return extrude(o, d, { bevel: 0.03, holes: [hole] }); };

export function clockwork(b: Batch): void {
  const y = height(CAMEL.x, CAMEL.z), hump: Sdf = (x, yy, z) => { let d = egg(x, yy, z, [0, -0.6, 0], [2.6, 2.5, 3.3]); d = smin(d, egg(x, yy, z, [0, 1.5, -0.45], [1.35, 2.1, 1.35]), 1.3); d = smin(d, cap(x, yy, z, [0, 0.2, 2.4], [0, -0.7, 3.9], 1.0, 0.8), 0.7); return Math.max(d, -yy - 0.6); };
  // seams between the plates, and the green that has crept out of them
  const plate = (x: number, yy: number, z: number): [number, number, number] => { const a = Math.atan2(x, z + 0.4), v = yy * 1.05 + 0.1 * Math.sin(a * 2), s = Math.min(Math.abs(((v + 9) % 1.1) - 0.55), 0.55), n = noise2(a * 2.2 + 4, yy * 1.3), low = smooth(1.3, -0.2, yy + n); void s; const p = 1 - 0.10 * (Math.floor(v / 1.1 + 9) % 2) - 0.08 * (Math.floor((a + 9) * 1.9 + Math.floor(v / 1.1) * 0.5) % 2); return n > 0.60 + 0.25 * smooth(0, 2.5, yy) ? [0.50 * p, 0.98 * p, 1.7 * p] : [p * (1 - 0.18 * low), p * (1 - 0.22 * low), p * (1 - 0.18 * low)]; };
  b.at([CAMEL.x, y, CAMEL.z], [0.05, CAMEL.rot, -0.12], () => {
    b.add(skin(hump, [-3.1, -0.7, -3.9], [3.1, 3.9, 5.0], 0.16).paint(plate), 'brass', { color: BRASS, jitter: 0 });
    // rivets along the seams, a belt, a hatch with its works showing
    const surf = (a: number, yy: number): V3 => { let r = 4; for (let k = 0; k < 60; k++) { const d = hump(Math.sin(a) * r, yy, Math.cos(a) * r - 0.4); if (d < 0.02) break; r -= Math.max(0.01, d * 0.7); } return [Math.sin(a) * r, yy, Math.cos(a) * r - 0.4]; };
    for (const yy of [0.55, 1.65, 2.72]) { const L = Array.from({ length: 41 }, (_, k) => surf((k / 40) * T, yy)); b.add(tube(L, 0.07, { around: 6, seg: 60, smooth: true }), 'brass.polished', { color: '#e6b45c' }); for (let k = 0; k < 40; k += 2) b.add(ball(0.10, 6), 'brass.polished', { at: L[k] }); }
    const h = surf(1.15, 1.1); b.at([h[0] + 0.02, 1.05, h[2]], [0, 1.15 + 0.12, 0], () => { b.add(cyl(0.95, 0.95, 0.24, 26).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 0, -0.12], color: '#3c3040' }); b.add(ring(0.98, 0.11, 28, 7).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0, 0, 0.12] }); b.add(ball(0.16, 8), 'glow', { at: [-0.52, -0.42, 0.16], color: '#ffb04a' }); b.light([0, 0.1, 1.3], { color: '#ffd84c', intensity: 13, radius: 9, night: 0.8, flicker: 0.1, priority: 1.4 });
      b.node('cog1', [0.22, 0.20, 0.20], 0, (c) => c.add(gear(0.46, 11, 0.12), 'brass.polished', { color: '#e8ba62' }), (o, t) => { o.rotation.z = tick(t) * 0.5; }); b.add(gear(0.27, 7, 0.12), 'copper', { at: [-0.42, -0.02, 0.17], rot: [0, 0, 0.3] }); });
    // saddle cloth of enamel, chipped
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const p = surf(s * 1.57, 2.45 - k * 0.42), q = surf(s * 1.57, 2.05 - k * 0.42); b.add(tube([[p[0] + s * 0.05, p[1], -0.95], [p[0] + s * 0.07, p[1], -0.05], [p[0] + s * 0.03, p[1], 0.7]], 0.02, { around: 4 }), 'enamel', { color: '#f0dcb0' }); void q; }
    // the key, in its back; it still turns, very slowly, and every now and then gives up a little
    b.node('key', [0, 3.35, -1.15], [-0.72, 0, 0], (c) => { c.add(cyl(0.20, 0.20, 1.5, 12), 'iron', { at: [0, -0.2, 0], color: '#6d5a58' }); c.add(ring(0.62, 0.17, 22, 8).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [-0.62, 1.8, 0] }); c.add(ring(0.62, 0.17, 22, 8).rot(Math.PI / 2, 0, 0), 'brass.polished', { at: [0.62, 1.8, 0] }); c.add(ball(0.28, 10), 'brass.polished', { at: [0, 1.4, 0] }); }, (o, t) => { o.rotation.y = tick(t * 0.5) * 0.8; });
  });
  // neck and head, some way ahead, out of the sand on their own
  const [nx, nz] = local(CAMEL, 0, 3.6), hy = height(nx, nz); b.at([nx, hy, nz], [0, CAMEL.rot, 0], () => {
    for (let k = 0; k < 7; k++) { const t = k / 6, a = 0.15 + t * 0.5; b.add(lathe([[0, 0], [0.80 - 0.32 * t, 0], [0.86 - 0.34 * t, 0.24], [0.74 - 0.32 * t, 0.52], [0, 0.52]], 16, { bevel: 0.04 }), k % 3 === 1 ? 'copper.patina' : 'brass', { at: [0, -0.35 + k * 0.53, 0.05 + 0.10 * k + 0.05 * k * k * 0.2], rot: [a * 0.4, 0, 0], color: k % 3 === 1 ? PATINA : BRASS, jitter: 0.05 }); }
    const head: Sdf = (x0, yy, z) => { const x = Math.abs(x0); let d = egg(x, yy, z, [0, 0.35, 0], [0.62, 0.62, 0.85]); d = smin(d, egg(x, yy, z, [0, 0.08, 1.0], [0.42, 0.40, 0.72]), 0.35); d = smin(d, egg(x, yy, z, [0, -0.02, 1.58], [0.42, 0.30, 0.30]), 0.16); d = smin(d, egg(x, yy, z, [0.36, 0.62, 0.38], [0.20, 0.20, 0.26]), 0.12); d = smaxd(d, -egg(x, yy, z, [0.17, 0.12, 1.88], [0.07, 0.05, 0.12]), 0.04); return d; };
    b.node('head', [0, 3.35, 0.95], [0.10, 0, 0.05], (c) => { c.add(skin(head, [-0.8, -0.6, -1.0], [0.8, 1.05, 2.0], 0.085).paint((x, yy, z) => { const n = noise2(x * 2 + z * 1.6, yy * 2 + 4); return n > 0.70 ? [0.55, 0.95, 1.6] : z > 0.62 && z < 0.72 ? [0.7, 0.66, 0.6] : [1, 1, 1]; }), 'brass', { color: BRASS, jitter: 0 }); for (const s of [-1, 1]) { c.add(ball(0.155, 12), 'lacquer', { at: [s * 0.50, 0.55, 0.50], color: '#2a1a22' }); c.add(ball(0.05, 6), 'glow.always', { at: [s * 0.60, 0.62, 0.56], color: '#ffe9b8' }); c.add(lathe([[0, 0], [0.13, 0], [0.16, 0.25], [0.05, 0.62], [0, 0.62]], 9), 'copper', { at: [s * 0.36, 0.78, -0.15], rot: [-0.35, 0, -s * 0.5], color: RUST }); c.add(ring(0.17, 0.035, 14, 5).rot(0, 0, Math.PI / 2), 'brass.polished', { at: [s * 0.51, 0.55, 0.50] }); } c.add(box(0.72, 0.06, 0.5, { bevel: 0.02 }), 'copper', { at: [0, -0.22, 1.48], rot: [0.16, 0, 0], color: RUST }); c.add(ring(0.50, 0.06, 20, 6).rot(Math.PI / 2, 0, 0), 'enamel', { at: [0, 0.1, 0.92], color: '#3f8f92' }); c.light([0, 0.6, 1.2], { color: '#ffd9a0', intensity: 3, radius: 4, night: 1 }); }, (o, t) => { const k = tick(t * 0.35); o.rotation.y = 0.28 * Math.sin(k * 0.9); o.rotation.x = 0.10 + 0.05 * Math.sin(k * 1.7); });
  });
  // one hoof it had got free
  const [fx, fz] = local(CAMEL, -3.6, 1.9); b.at([fx, height(fx, fz), fz], [0.5, CAMEL.rot - 0.6, 0.35], () => { b.add(cyl(0.34, 0.26, 1.2, 12), 'brass', { at: [0, -0.3, 0], color: BRASS }); b.add(ball(0.42, 12), 'brass.polished', { at: [0, 1.0, 0] }); b.add(lathe([[0, 0], [0.62, 0], [0.70, 0.2], [0.42, 0.55], [0, 0.6]], 14), 'copper.patina', { at: [0, 1.15, 0.12], rot: [-0.7, 0, 0], color: PATINA }); }); void box;
}
/** the hand of a clock: rests, then goes on by one */
const tick = (t: number): number => { const i = Math.floor(t), f = t - i; return i + smooth(0.72, 0.86, f) + 0.12 * Math.sin((f - 0.86) * 40) * Math.exp(-(f - 0.86) * 22) * (f > 0.86 ? 1 : 0); };

/** Six metres of brass and glass, and it has run out. */
export function hourglass(b: Batch): void {
  const y = height(GLASS.x, GLASS.z + 3.7) - 0.9; b.at([GLASS.x, y, GLASS.z], [0.16, 0.35, -0.13], () => {
    const plateP: V2[] = [[0, 0], [3.0, 0], [3.1, 0.12], [3.1, 0.30], [2.9, 0.42], [2.75, 0.62], [2.4, 0.70], [0, 0.70]]; b.add(lathe(plateP, 36, { bevel: 0.04 }), 'brass', { color: BRASS }); b.add(lathe(plateP.map(([r, h]): V2 => [r, 0.70 - h]).reverse(), 36, { bevel: 0.04 }), 'brass', { at: [0, 8.0, 0], color: BRASS }); b.add(lathe([[0, 0], [1.2, 0], [1.0, 0.35], [0.4, 0.5], [0, 0.52]], 24), 'brass.polished', { at: [0, 8.7, 0] });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * T + 0.5, x = Math.sin(a) * 2.55, z = Math.cos(a) * 2.55; b.add(lathe([[0, 0], [0.26, 0], [0.30, 0.2], [0.15, 0.5], [0.13, 1.6], [0.24, 2.0], [0.15, 2.3], [0.13, 3.3], [0.30, 3.65], [0.13, 4.0], [0.15, 5.0], [0.24, 5.3], [0.13, 5.7], [0.15, 6.8], [0.30, 7.1], [0.26, 7.3], [0, 7.3]], 12), 'brass.polished', { at: [x, 0.68, z] }); }
    const bulb = (s: number): V2[] => Array.from({ length: 15 }, (_, k): V2 => { const t = k / 14, r = 0.20 + 1.95 * Math.pow(Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.5), 0.9) * (t > 0.82 ? 1 - 0.55 * smooth(0.82, 1, t) : 1); return [r, s * t * 3.55]; }); const up = bulb(1), lo = bulb(-1).reverse();
    b.add(lathe(up, 28, { bevel: 0, crease: 180 }), 'matte', { at: [0, 4.35, 0], bucket: 'glass', color: '#bfe3dc', data: [0, 1, 0, 60] }); b.add(lathe(lo.slice(4), 28, { bevel: 0, crease: 180 }), 'matte', { at: [0, 4.35, 0], bucket: 'glass', color: '#bfe3dc', data: [0, 1, 0, 60] });
    b.add(ring(0.30, 0.14, 18, 7), 'brass.polished', { at: [0, 4.35, 0] }); b.add(lathe([[0, 0], [0.18, 0.02], [0.9, 0.32], [1.3, 0.42], [0.8, 0.50], [0, 0.46]], 22), 'sand', { at: [0, 4.42, 0], color: '#f2c98c' });                    // the last of it, stuck to the glass
    b.add(lathe([[1.95, 0], [1.4, 0.75], [0.6, 1.5], [0.12, 2.0], [0.07, 3.3], [0, 3.3]], 22, { bevel: 0, crease: 180 }), 'sand', { at: [0, 0.7, 0], color: '#f2c98c' }); b.add(lathe([[0, 0], [2.18, 0], [2.24, 0.12], [2.18, 0.24], [0, 0.24]], 28), 'wood.varnish', { at: [0, 0.68, 0], color: '#7c4030' }); b.add(lathe([[0, 0], [2.18, 0], [2.24, 0.12], [2.18, 0.24], [0, 0.24]], 28), 'wood.varnish', { at: [0, 7.78, 0], color: '#7c4030' });
    b.light([0, 3.0, 2.6], { color: '#ffecb0', intensity: 18, radius: 12, night: 1, priority: 1.2 });
  });
}
