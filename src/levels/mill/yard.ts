/** Small lives: the miller's yard, the sack hoist, ducks, the cat on the old millstone. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { Batch, ball, barrel, beam, box, bucket, choppingBlock, clutter, cobbles, crate, cyl, extrude, firewood, haystack, icon, lathe, log, ring, rope, sack as flour, tool, tube, wheel, type V2, type V3 } from '@/kit';
import { clamp01, smooth } from '@/core/math';
import { LAMP, MILL, PLACES as Q, brookPath, ground } from './land';
import { halfBench } from './watermill';
import { DOOR, RED, WHITE } from './windmill';

const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z]; const PI = Math.PI;
/** polar place round the mill; a = 0 is where the sails look */
const round = (a: number, r: number): [number, number] => [MILL.x + Math.sin(a) * r, MILL.z + Math.cos(a) * r];

export function yard(b: Batch): void {
  // a fan of setts in front of the door
  const [dx, dz] = round(DOOR, 3.3), [ex, ez] = round(DOOR, 5.6); cobbles(b, [[dx, dz], [ex, ez]], { w: 2.5, size: 0.36, ground, color: '#a39a8a' });
  // the altar of the Hearth stands out there (view/hearth); the last two sheaves of the harvest are tied to its back
  for (const s of [1, -1]) b.at([LAMP.x + s * 1.06, ground(LAMP.x, LAMP.z + 1.6) + 0.17, LAMP.z + 0.72], [-0.16, s * 0.5, -s * 0.14], () => offering(b));
  { const [x, z] = round(2.35, 4.2); b.at(at(x, z), 2.2, () => clutter(b, { kind: 'farm' })); }
  hoist(b); cat(b);
  // the farmyard gets used
  b.at(at(-22.3, 7.4), 1.7, () => { choppingBlock(b, { at: [0, 0, 0] }); firewood(b, { at: [1.35, 0, -0.35], rot: 0.1, w: 1.5, h: 0.85 }); }); b.at(at(-22.6, 12.3), 0, () => { barrel(b, { at: [0, 0, 0] }); crate(b, { at: [0.15, 0, 0.8], rot: 0.4, open: true, fill: 'apples' }); });
  b.at(at(-21.4, 24.1), 0.4, () => haystack(b, { r: 0.95, h: 1.7 })); b.at(at(Q.barn.x - 2.62 * Math.cos(Q.barn.rot), Q.barn.z + 2.62 * Math.sin(Q.barn.rot)), Q.barn.rot - PI / 2, () => { tool(b, { at: [0, 0, 0], kind: 'rake' }); tool(b, { at: [0.35, 0, 0], kind: 'fork' }); wheel(b, { at: [1.2, 0.42, -0.03], r: 0.42 }); });
  // the scythe where the reaper let it lie, at the edge of the standing wheat
  b.at(at(-4.7, 21.2, 0.12), [0, 0.7, 0], () => { b.add(tube([[-0.9, 0.02, 0], [-0.2, 0.1, 0.05], [0.55, 0.04, 0]], 0.022, { around: 6 }), 'wood.light'); b.add(tube([[0.55, 0.04, 0], [0.75, 0.05, 0.28], [0.7, 0.05, 0.62], [0.48, 0.04, 0.86]], (t) => 0.035 * (1 - t * 0.8), { around: 4 }), 'steel', { scale: [1, 0.4, 1] }); b.add(tube([[-0.25, 0.1, 0.05], [-0.27, 0.24, 0.12]], 0.018, { around: 5 }), 'wood.light'); });
}
/** A sack goes up to the gallery, waits, and the empty rope comes down again. All day. */
function hoist(b: Batch): void {
  const a = -0.42, y = MILL.y, [x, z] = round(a, 3.95), [ix, iz] = round(a, 3.2), top = y + 5.05; b.add(beam([ix, y + 2.5, iz], [ix, top + 0.05, iz], 0.13, 0.13, { rng: b.rng }), 'wood.rough', { color: '#7b5c41' }); b.add(beam([ix, top, iz], [x, top, z], 0.11, 0.13, { rng: b.rng }), 'wood.rough', { color: '#7b5c41' }); b.add(beam([ix, top - 0.6, iz], [ix + (x - ix) * 0.7, top - 0.05, iz + (z - iz) * 0.7], 0.07, 0.08), 'wood.rough', { color: '#7b5c41' }); b.at([x, top - 0.14, z], a, () => { b.add(ring(0.1, 0.03, 14, 6).rot(0, 0, PI / 2), 'iron'); });
  const lift = (t: number): number => { const k = (t % 26) / 26; return smooth(0.06, 0.42, k) * (1 - smooth(0.62, 0.9, k)); }, load = (t: number): number => { const k = (t % 26) / 26; return k < 0.52 ? 1 : 0.001; };
  b.node('hoistRope', [x, top - 0.2, z], 0, (q) => { q.add(rope([0, 0, 0], [0, -1, 0], 0.018), 'rope'); }, (o, t) => { o.scale.y = 3.95 - 2.55 * lift(t); }); b.node('hoistSack', [x, y + 0.16, z], 0, (q) => { flour(q, { at: [0, 0.0, 0], h: 0.72 }); }, (o, t) => { o.position.y = y + 0.1 + 2.55 * lift(t); o.rotation.y = 0.8 * Math.sin(t * 0.7) * lift(t); o.scale.setScalar(load(t)); });
}
/** The mill cat, on the retired millstone, tail over the edge. It has seen the rat problem and is delegating. */
function cat(b: Batch): void {
  const [x, z] = round(DOOR + 0.509, 3.3); b.at([x, MILL.y + 1.04, z], DOOR + PI / 2, () => {
    const C = '#c9823f'; b.add(lathe([[0, -0.23], [0.1, -0.2], [0.135, -0.05], [0.12, 0.12], [0.07, 0.22], [0, 0.24]], 14, { bevel: 0, crease: 150, shape: (a) => 1 - 0.12 * Math.cos(a * 2) }).rot(PI / 2, 0, 0), 'felt', { at: [0, 0.1, 0], color: C }); for (let k = 0; k < 4; k++) b.add(ring(0.122 - 0.006 * k, 0.012, 16, 5).rot(PI / 2, 0, 0), 'felt', { at: [0, 0.103, -0.13 + k * 0.08], color: '#9a5a26' }); for (const s of [1, -1]) b.add(ball(0.045, 9, 0.7), 'felt', { at: [s * 0.06, 0.03, 0.24], color: '#f0e2cc' });
    b.node('cat', [0, 0.17, 0.22], 0, (q) => { q.add(ball(0.092, 14, 0.9), 'felt', { color: C }); q.add(ball(0.045, 10, 0.75), 'felt', { at: [0, -0.02, 0.068], color: '#f0e2cc' }); for (const s of [1, -1]) { q.add(lathe([[0, 0], [0.035, 0], [0, 0.075]], 4, { bevel: 0 }), 'felt', { at: [s * 0.055, 0.06, 0], color: C }); q.add(box(0.03, 0.007, 0.01, { bevel: 0 }), 'coal', { at: [s * 0.036, 0.015, 0.085] }); } q.add(ball(0.011, 6), 'coal', { at: [0, 0.0, 0.112] }); }, (o, t) => { const s = smooth(0.92, 0.97, Math.sin(t * 0.21)); o.rotation.x = 0.25 - 0.35 * s; o.rotation.y = 0.7 * s * Math.sin(t * 0.9); });
    b.node('tail', [0.03, 0.09, -0.2], 0, (q) => { q.add(tube([[0, 0, 0], [0.1, 0.0, -0.1], [0.17, -0.1, -0.12], [0.18, -0.25, -0.1]], (t) => 0.026 - 0.008 * t, { around: 7 }), 'felt', { color: '#9a5a26' }); }, (o, t) => { o.rotation.z = 0.22 * Math.sin(t * 1.1) + 0.12 * Math.sin(t * 2.7); o.rotation.y = 0.2 * Math.sin(t * 0.8); });
  });
}
/** Mother duck and three opinions about where to go. */
export function ducks(b: Batch): (t: number) => void {
  const s0 = 50.5, D: { o: THREE.Group | null; ds: number; off: number; s: number }[] = [];
  const duck = (q: Batch, big: boolean, k: number): void => { const body = big ? '#8a6a4a' : '#d8b45a', head = big ? '#7a5a3c' : '#e0c06a'; q.at([0, 0, 0], [0, 0, 0], () => { const sc = k; q.add(lathe([[0, -0.3], [0.06, -0.27], [0.15, -0.12], [0.165, 0.04], [0.11, 0.2], [0, 0.27]].map(([r, y]): V2 => [r * sc, y * sc]), 14, { bevel: 0, crease: 150 }).rot(PI / 2 - 0.12, 0, 0), 'felt', { at: [0, 0.06 * sc, 0], scale: [1, 0.72, 1], color: body }); q.add(tube([[0, 0.1 * sc, 0.17 * sc], [0, 0.22 * sc, 0.22 * sc], [0, 0.29 * sc, 0.21 * sc]], 0.05 * sc, { around: 9 }), 'felt', { color: head }); q.add(ball(0.078 * sc, 12, 0.95), 'felt', { at: [0, 0.32 * sc, 0.23 * sc], color: head }); q.add(box(0.07 * sc, 0.022 * sc, 0.1 * sc, { bevel: 0.008 }), 'enamel', { at: [0, 0.31 * sc, 0.335 * sc], color: big ? '#d08a2c' : '#e08a3a' }); for (const s of [1, -1]) { q.add(ball(0.012 * sc, 6), 'coal', { at: [s * 0.058 * sc, 0.345 * sc, 0.28 * sc] }); if (big) q.add(lathe([[0, -0.2], [0.05, -0.12], [0.085, 0.05], [0, 0.16]], 9, { bevel: 0, crease: 150 }).rot(PI / 2 - 0.1, 0, 0), 'felt', { at: [s * 0.13, 0.1, -0.03], scale: [0.4, 0.8, 1], color: '#6e5238' }); } }); };
  [[0, 0, 1], [-0.62, 0.12, 0.5], [-0.95, -0.16, 0.48], [-1.3, 0.05, 0.5]].forEach(([ds, off, k], i) => { D.push({ o: null, ds, off, s: k }); b.node('duck' + i, [0, 0, 0], 0, (q) => duck(q, i === 0, k), (o) => { D[i].o = o; }); });
  return (t) => { for (let i = 0; i < D.length; i++) { const d = D[i]; if (!d.o) continue; const s = s0 + 5.5 * Math.sin(t * 0.11 + d.ds * 0.22) + d.ds, q = brookPath.at(s), v = Math.cos(t * 0.11 + d.ds * 0.22), o = d.off + 0.35 * Math.sin(s * 0.6 + i), yaw = Math.atan2(q.tx * v, q.tz * v), e = 0.25; d.o.position.set(q.x - q.tz * o, 0.02 + 0.02 * Math.sin(t * 2.3 + i * 2), q.z + q.tx * o); d.o.rotation.y = THREE.MathUtils.euclideanModulo(yaw + e * Math.sin(t * 0.9 + i * 1.7) * (1 - Math.abs(v)), 2 * PI); d.o.rotation.z = 0.05 * Math.sin(t * 2.9 + i); } };
}

/** a sheaf on its foot, ears up, with the blue ribbon of the Hearth round its waist */
function offering(b: Batch): void { const R = b.rng, ph = R.next() * 6; b.add(lathe([[0, 0], [0.2, 0], [0.13, 0.42], [0.11, 0.55], [0.17, 0.85], [0.27, 1.16], [0.2, 1.34], [0, 1.28]], 15, { bevel: 0, crease: 150, shape: (a, t) => 1 + 0.1 * Math.sin(a * 5 + ph) + 0.1 * Math.sin(a * 9 + ph * 3) * t }), 'straw', { color: '#eec65e' }); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.08 + 0.2 * Math.sqrt(k / 14); b.add(tube([[Math.cos(a) * r * 0.8, 1.1, Math.sin(a) * r * 0.8], [Math.cos(a) * r * 1.15, 1.38, Math.sin(a) * r * 1.15], [Math.cos(a) * r * 1.6, 1.5 - r * 0.3, Math.sin(a) * r * 1.6]], (t) => 0.03 * (0.5 + 0.7 * Math.sin(t * PI)), { around: 4, caps: false }), 'straw', { color: '#f6d98a' }); } b.add(ring(0.128, 0.035, 16, 5), 'silk', { at: [0, 0.53, 0], color: '#3b4a9c' }); for (const s of [1, -1]) b.add(tube([[0, 0.53, 0.13], [s * 0.08, 0.4, 0.19], [s * 0.12, 0.22, 0.2]], 0.022, { around: 4 }), 'silk', { color: '#3b4a9c' }); }
/** Three sheep behind the skigard. One of them has found the gap. */
export function sheep(b: Batch): void {
  const R = b.rng; for (const [x, z, a, k, live] of [[17.4, -20.0, 0.9, 1, 1], [20.4, -21.6, 2.6, 0.92, 0], [15.3, -15.9, -0.5, 1.05, 1]] as const) b.at(at(x, z), a, () => {
    const wool = '#efe7d6', dark = '#3a302b'; for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, q = Math.sqrt(1 - y * y), u = i * 2.39996; b.add(ball(R.range(0.12, 0.165) * k, 8), 'felt', { at: [Math.cos(u) * q * 0.2 * k, (0.56 + y * 0.18) * k, Math.sin(u) * q * 0.36 * k], color: wool, jitter: 0.05 }); }
    b.add(ball(0.3 * k, 12, 0.8), 'felt', { at: [0, 0.56 * k, 0], scale: [0.8, 1, 1.3], color: wool }); for (const s of [1, -1]) for (const q of [1, -1]) b.add(tube([[s * 0.13 * k, 0.45 * k, q * 0.24 * k], [s * 0.13 * k, 0, q * 0.25 * k]], 0.035 * k, { around: 6 }), 'felt', { color: dark });
    const head = (h: Batch): void => { h.add(lathe([[0, -0.04], [0.085, 0], [0.09, 0.1], [0.055, 0.25], [0, 0.28]].map(([r, y]): V2 => [r * k, y * k]), 11, { bevel: 0, crease: 150 }).rot(PI / 2 + 0.55, 0, 0), 'felt', { color: dark }); h.add(ball(0.095 * k, 9, 0.7), 'felt', { at: [0, 0.07 * k, 0.0], color: wool }); for (const s of [1, -1]) h.add(ball(0.05 * k, 7, 0.45), 'felt', { at: [s * 0.12 * k, 0.03 * k, 0.03 * k], rot: [0, 0, -s * 0.4], scale: [1.4, 1, 0.8], color: dark }); };
    const at0: V3 = [0, 0.66 * k, 0.42 * k]; if (!live) b.at(at0, [0.7, 0.2, 0], () => head(b)); else b.node('sheep', at0, 0, head, (o, t) => { const s = smooth(-0.2, 0.3, Math.sin(t * 0.23 + x)); o.rotation.x = 1.0 * s + 0.09 * Math.sin(t * 5.2) * s; o.rotation.y = 0.5 * (1 - s) * Math.sin(t * 0.6); o.position.y = (0.66 - 0.2 * s) * k; });
  });
}
