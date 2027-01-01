/**
 * What the sky has done to the place since the water left: pillars that hold up a stone without touching it, a halo of broken stone round the temple, a serpent of jade that still gives water, a drop that never falls, somebody's nest.
 * And the star script (runes.ts): the wheel where you turn the sluice, the two channels down the processional way, the tide stone that tells from afar how ready the sluice is.
 */
import * as THREE from 'three';
import { Batch, ball, box, convex, cyl, extrude, lathe, prism, ring, sheet, tube, type V2, type V3 } from '@/kit';
import { lerp, smooth } from '@/core/math';
import { JADE, JADE_TINT, LIME, LIME_COOL, disc, dropShape, head, ripple, rr } from './carve';
import { HEADS, TEMPLE, WAY, WHEEL, ground, height, masonry, roadA, roadY, toWorld } from './land';
import { HEART, NICHE } from './temple';
import { tone } from './masonry';
import type { Runes } from './runes';

/** [x, z, radius]: standing things, colliders for them are in land.ts */
export const PILLARS: V3[] = [[14, -21.4, 1.0], [-9.5, -20.4, 1.0]], NEST: V3 = [-26, 22, 1.6], SHRINE: V3 = [-22.5, -3.3, 1.2], TIDE: V3 = [10, 6, 0.5];
export const SERPENT = { x: 16, z: 0.3, yaw: -0.5, /** the mouth, in the serpent's own frame */ mouth: [0.02, 3.02, 1.62] as V3 }, FALLEN = { x: 13.6, z: 21.4, yaw: -0.5, s: 1.3, y: -1.35, tilt: [-0.55, -0.22] as [number, number] };
const M = (k: number): THREE.Matrix4 => new THREE.Matrix4().makeScale(k, k, k);
const on = (x: number, z: number): number => Math.max(ground(x, z), masonry(x, z));

/** jade that was carved, not lit: what the serpent and the boats are made of */
const STONE_JADE: [string, { rough: number }] = ['terracotta.glazed', { rough: 0.42 }], DEEP = '#2f8f7c', PALE = '#8fdcc0';
function pillar(b: Batch, h: number): void {
  const R = b.rng; b.add(prism(rr(1.0, 1.0, 0.16), 0.36, { bevel: 0.07 }), 'limestone', { at: [0, -0.15, 0], color: LIME_COOL, top: 'moss', topAmount: 0.5 }); b.add(prism(rr(0.8, 0.8, 0.14), 0.3, { bevel: 0.06 }), 'limestone', { at: [0, 0.2, 0], color: LIME, top: 'moss', topAmount: 0.4 });
  let y = 0.48; for (let i = 0; i < 3; i++) { const H = h * [0.40, 0.33, 0.27][i], q = 0.56 - i * 0.045; b.add(prism(rr(q, q, 0.1), H - 0.02, { bevel: 0.05, top: 0.95 }), 'limestone', { at: [R.range(-0.03, 0.03), y, R.range(-0.03, 0.03)], rot: R.range(-0.04, 0.04), color: tone(R), jitter: 0.08, top: 'moss', topAmount: 0.3 }); for (const a of [0, 1]) b.at([0, y + H * 0.5, 0], a * 1.5708, () => { for (const s of [1, -1]) b.at([0, -0.18, s * (q * 0.975)], s < 0 ? Math.PI : 0, () => ripple(b, 0.66, { rings: 2, depth: 0.12, color: '#ddd3b6' })); }); y += H; }
  b.add(prism(rr(0.62, 0.62, 0.12), 0.22, { bevel: 0.05 }), 'limestone', { at: [0, y - 0.02, 0], color: '#d9cfb1' }); b.add(prism(rr(0.5, 0.5, 0.1), 0.09, { bevel: 0.02 }), 'gold', { at: [0, y + 0.19, 0], jitter: 0 }); b.add(lathe([[0, 0], [0.24, 0], [0.16, 0.16], [0, 0.34]], 12), JADE, { at: [0, y + 0.27, 0], color: JADE_TINT, jitter: 0 });
}
/** the stone over a pillar: a cube with its corners taken off, bands of gold, light in the four faces */
function afloat(b: Batch): void {
  b.add(box(1.16, 1.0, 1.16, { bevel: 0.16 }), 'limestone', { color: '#ddd3b6', jitter: 0.02, top: 'moss', topAmount: 0.5 }); for (const y of [-0.40, 0.40]) b.add(box(1.2, 0.09, 1.2, { bevel: 0.03 }), 'gold', { at: [0, y, 0], jitter: 0 }); for (let i = 0; i < 4; i++) b.at([0, 0, 0], i * 1.5708, () => b.add(extrude(dropShape(0.42, 0.58, 12), 0.08, { bevel: 0.02, skipBack: true }), JADE, { at: [0, 0.02, 0.57], color: JADE_TINT, jitter: 0 }));
  b.add(convex([[-0.3, 0, 0.3], [0.3, 0, 0.3], [0.3, 0, -0.3], [-0.3, 0, -0.3], [0, -0.55, 0]], [[3, 2, 1, 0], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], { bevel: 0.03 }), 'limestone', { at: [0, -0.5, 0], color: LIME_COOL }); for (const [x, y, z, k] of [[0.9, -0.5, 0.4, 0.3], [-0.8, 0.2, -0.6, 0.22], [-0.7, -0.9, 0.5, 0.16]]) b.add(box(k, k * 0.8, k * 0.9, { bevel: 0.04 }), 'limestone', { at: [x, y, z], rot: [x, y * 3, z], color: LIME });
}
/** eleven stones of a ring that broke and stayed where it was */
function halo(b: Batch): void {
  const R = b.rng, N = 11, r0 = 8.3, r1 = 9.25; for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.2832, half = (3.1416 / N) * [0.84, 0.66, 0.9, 0.5, 0.86, 0.78, 0.9, 0.58, 0.88, 0.72, 0.82][i], n = 5, P: V2[] = []; const arc = (r: number, k: number): V2 => { const t = -half + (2 * half * k) / n; return [Math.sin(t) * r, Math.cos(t) * r - 8.8]; }; for (let k = 0; k <= n; k++) P.push(arc(r1, k)); for (let k = n; k >= 0; k--) P.push(arc(r0, k)); const jade = (q0: number, q1: number): V2[] => { const o: V2[] = []; for (let k = 0; k <= n; k++) { const t = (-half + (2 * half * k) / n) * 0.8; o.push([Math.sin(t) * q1, Math.cos(t) * q1 - 8.8]); } for (let k = n; k >= 0; k--) { const t = (-half + (2 * half * k) / n) * 0.8; o.push([Math.sin(t) * q0, Math.cos(t) * q0 - 8.8]); } return o; };
    const dip = R.range(-0.35, 0.35), out = 8.8 + R.range(-0.25, 0.3); b.at([Math.sin(a) * out, dip, -Math.cos(a) * out], [0, -a, 0], () => b.at([0, 0, 0], [R.range(-0.14, 0.14), 0, R.range(-0.10, 0.10)], () => { b.add(prism(P.map(([x, z]): V2 => [x, -z]), 0.5, { bevel: 0.07 }), 'limestone', { at: [0, -0.25, 0], color: tone(R), jitter: 0.06, top: 'moss', topAmount: 0.3 }); b.add(prism(jade(8.68, 8.86).map(([x, z]): V2 => [x, -z]), 0.05, { bevel: 0.015 }), JADE, { at: [0, 0.235, 0], color: JADE_TINT, jitter: 0 }); b.add(prism(jade(9.23, 9.29).map(([x, z]): V2 => [x, -z]), 0.16, { bevel: 0.02 }), 'gold', { at: [0, -0.08, 0], jitter: 0 }); }));
  }
}
/** it lies in the lagoon in two loops, and its neck stands out of the water. Carved from one block of jade; the water has never stopped running out of its mouth */
function serpent(b: Batch): void {
  const S = STONE_JADE, back = (t: number): string => (t < 0.5 ? DEEP : DEEP); void back;
  const loop = (p: V3[], r: (t: number) => number): void => { b.add(tube(p, r, { around: 14, seg: 30 }), S, { color: DEEP, jitter: 0 }); };
  const neck: V3[] = [[1.05, -1.5, -0.75], [1.1, -0.3, -0.72], [0.72, 0.62, -0.55], [0.02, 1.2, -0.3], [-0.42, 1.92, -0.2], [-0.22, 2.72, 0.06], [0.0, 3.16, 0.52], [0.02, 3.2, 0.9]], nr = (t: number): number => lerp(0.5, 0.33, t) + 0.05 * Math.sin(t * 9);
  loop(neck, nr); loop([[1.0, -1.4, -0.7], [0.1, 0.05, -1.25], [-0.95, 0.42, -1.15], [-1.75, -0.1, -0.55], [-1.9, -1.3, -0.1]], (t) => 0.46 - 0.05 * t); loop([[-1.75, -1.3, 0.2], [-1.45, -0.12, 0.75], [-0.75, 0.16, 1.15], [0.05, -0.2, 1.35], [0.4, -1.1, 1.3]], (t) => 0.34 - 0.13 * t);
  // belly plates of pale jade down the front of the neck, fins of gold along the back
  const at = (t: number): V3 => { const q = t * (neck.length - 1), i = Math.min(neck.length - 2, Math.floor(q)), f = q - i; return [0, 1, 2].map((k) => lerp(neck[i][k], neck[i + 1][k], f)) as V3; };
  for (let i = 0; i < 11; i++) { const t = 0.20 + i * 0.066, p = at(t), q = at(t + 0.03), v = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), f = new THREE.Vector3(0, 0, 1).addScaledVector(v, -v.z).normalize(), x = new THREE.Vector3().crossVectors(v, f), m = new THREE.Matrix4().makeBasis(x, v, f).setPosition(...p); b.within(m, () => { b.add(ball(1, 12).scale(nr(t) * 0.72, 0.16, nr(t) * 0.34), S, { at: [0, 0, nr(t) * 0.80], color: PALE, jitter: 0 }); b.add(convex([[-0.05, -0.20, 0], [0.05, -0.20, 0], [0.05, 0.16, 0], [-0.05, 0.16, 0], [0, 0.34, -0.50 + 0.02 * i]], [[0, 1, 2, 3], [1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4]], { bevel: 0.01 }), 'gold', { at: [0, 0, -nr(t) * 0.82], jitter: 0 }); }); }
  b.add(ring(0.47, 0.085, 26, 8), 'gold', { at: at(0.77), rot: [0.5, 0, -0.18], jitter: 0 });
  // the head: a long snout, a jaw that hangs open, swept horns, two whiskers
  b.at([0.02, 3.2, 0.92], [0.10, 0, 0], () => {
    const jaw = (w: number, h: number, l: number, y: number, rx: number, c: string): void => { b.at([0, y, 0.02], [rx, 0, 0], () => b.add(sheet(10, 10, (u, v): V3 => { const a = (u - 0.5) * Math.PI, k = Math.pow(1 - v, 0.55) * 0.55 + 0.45 * (1 - v * v); return [Math.sin(a) * w * (0.34 + 0.66 * k), Math.cos(a) * h * (0.45 + 0.55 * k) * Math.sign(y + 0.001), v * l]; }, { thick: 0.07, map: 'tri' }), S, { color: c, jitter: 0 })); };
    b.add(ball(0.44, 18).scale(1, 0.84, 1.05), S, { at: [0, 0.10, -0.12], color: DEEP, jitter: 0 }); jaw(0.40, 0.30, 1.02, 0.03, -0.14, DEEP); jaw(0.32, 0.18, 0.86, -0.12, 0.42, DEEP); b.add(box(0.44, 0.06, 0.55, { bevel: 0.02 }), 'matte', { at: [0, -0.06, 0.24], rot: [0.16, 0, 0], color: '#163c44' });
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) b.add(convex([[-0.035, 0, 0.035], [0.035, 0, 0.035], [0.035, 0, -0.035], [-0.035, 0, -0.035], [0, k ? -0.11 : -0.14, 0]], [[3, 2, 1, 0], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], { bevel: 0 }), 'bone', { at: [s * (0.17 + 0.05 * k), 0.07 - 0.005 * k, 0.94 - 0.2 * k], rot: [-0.1, 0, 0], color: '#fbf3dc' });
      b.add(ball(0.10, 12), 'glow', { at: [s * 0.27, 0.27, 0.22], color: '#ffc04a', jitter: 0 }); b.add(tube([[s * 0.34, 0.30, 0.38], [s * 0.34, 0.41, 0.2], [s * 0.25, 0.44, -0.04]], 0.055, { around: 7 }), 'gold', { jitter: 0 }); b.add(tube([[s * 0.2, 0.38, -0.12], [s * 0.34, 0.62, -0.5], [s * 0.42, 0.72, -0.95], [s * 0.34, 0.98, -1.25]], (t) => 0.095 * (1 - 0.86 * t), { around: 8 }), 'gold', { jitter: 0 }); b.add(tube([[s * 0.16, 0.08, 1.0], [s * 0.46, 0.0, 1.22], [s * 0.66, -0.3, 1.1], [s * 0.62, -0.62, 0.9]], (t) => 0.035 * (1 - 0.6 * t), { around: 6 }), 'gold', { jitter: 0 });
      for (let k = 0; k < 3; k++) b.add(convex([[0, 0.14, 0], [0, -0.14, 0], [s * 0.08, 0, 0], [s * (0.5 + 0.1 * k), 0.28 - 0.3 * k, -0.48 + 0.06 * k]], [[0, 1, 3], [1, 2, 3], [2, 0, 3], [0, 2, 1]].map((f) => (s > 0 ? f : [...f].reverse())), { bevel: 0.01 }), 'copper.patina', { at: [s * 0.34, 0.14 - 0.10 * k, -0.18], color: '#f0875a' });
    }
  });
}
function nest(b: Batch): void {
  const R = b.rng; b.add(lathe([[0, 0.1], [0.9, 0.16], [1.3, 0.55], [1.5, 0.95], [1.3, 1.0], [0.95, 0.62], [0, 0.5]], 20), 'straw', { color: '#8d6a42', jitter: 0 });
  for (let i = 0; i < 84; i++) { const y = 0.12 + 1.05 * ((i * 0.618) % 1), r = 1.0 + 0.55 * smooth(0, 1, y) + R.range(-0.08, 0.1), a = R.range(0, 6.283), L = R.range(0.9, 1.7), t = a + 1.5708, dx = Math.cos(t), dz = Math.sin(t), dy = R.range(-0.2, 0.22); const c: V3 = [Math.cos(a) * r, y, Math.sin(a) * r]; b.add(tube([[c[0] - dx * L * 0.5 - Math.cos(a) * 0.18, c[1] - dy, c[2] - dz * L * 0.5 - Math.sin(a) * 0.18], c, [c[0] + dx * L * 0.5 - Math.cos(a) * 0.18, c[1] + dy, c[2] + dz * L * 0.5 - Math.sin(a) * 0.18]], R.range(0.035, 0.075), { around: 5, seg: 4 }), 'bark', { color: R.pick(['#a07a50', '#8a6440', '#b8925e', '#6f5238']), jitter: 0.12 }); }
  const egg = (h: number): ReturnType<typeof lathe> => lathe([[0, 0], [0.2 * h, 0.03 * h], [0.36 * h, 0.2 * h], [0.4 * h, 0.42 * h], [0.33 * h, 0.7 * h], [0.18 * h, 0.92 * h], [0, h]], 20, { bevel: 0, crease: 180 });
  for (const [x, z, h, tilt, c] of [[-0.34, 0.16, 1.36, 0.16, '#bdeee2'], [0.5, -0.2, 1.16, -0.3, '#ffe9c8']] as const) b.at([x, 0.5, z], [0.1, 0, -tilt], () => { b.add(egg(h), 'bone', { color: c, jitter: 0 }); for (let i = 0; i < 26; i++) { const v = 0.16 + 0.7 * ((i * 0.618) % 1), a = i * 2.4, r = 0.405 * h * Math.sqrt(Math.max(0, 1 - ((v - 0.42) / 0.59) ** 2)); b.add(ball(R.range(0.03, 0.065), 7).scale(1, 1, 0.3), 'matte', { at: [Math.sin(a) * r, v * h, Math.cos(a) * r], rot: [0, a, 0], color: c === '#bdeee2' ? '#2f8f9a' : '#d8783c' }); } if (h < 1.3) { // somebody is on the way out
        b.add(tube([[-0.28, 0.62 * h, 0.33], [-0.12, 0.74 * h, 0.35], [-0.02, 0.60 * h, 0.44], [0.1, 0.74 * h, 0.35], [0.2, 0.60 * h, 0.40], [0.3, 0.70 * h, 0.26]], 0.03, { around: 5, smooth: false }), 'glow.always', { color: '#ffd27a', jitter: 0 }); } });
  // three feathers as long as an arm
  for (const [a, l, c, e] of [[0.7, 1.9, '#2fb5a0', '#ffc24a'], [2.1, 1.6, '#f2687c', '#ffe09a'], [-1.0, 1.75, '#3c9be0', '#ffd27a']] as const) b.at([Math.sin(a) * 1.35, 0.85, Math.cos(a) * 1.35], [0.22 * Math.cos(a), a * 0.22, -0.55 * Math.sin(a)], () => { b.add(sheet(6, 10, (u, v): V3 => { const q = (u - 0.5) * 2, w = 0.21 * Math.pow(Math.sin(Math.min(1, v * 1.06) * 3.1), 0.6) + 0.004; return [q * w, v * l, 0.55 * v * v - 0.05 * Math.abs(q)]; }, { thick: 0.02 }), 'felt', { color: c, jitter: 0 }); b.add(sheet(4, 6, (u, v): V3 => { const q = (u - 0.5) * 2, w = 0.12 * Math.sin(v * 3.14) + 0.003; return [q * w, l * (0.66 + 0.28 * v), 0.55 * (0.66 + 0.28 * v) ** 2 + 0.03]; }, { thick: 0.02 }), 'felt', { color: e, jitter: 0 }); b.add(tube([[0, -0.3, 0], [0, l * 0.5, 0.14], [0, l * 0.96, 0.52]], (t) => 0.024 * (1 - 0.6 * t), { around: 5 }), 'bone', { color: '#fff6de' }); });
}
/** three steps, a bow of stone, and between its arms a drop that has been about to fall since they built it */
function shrine(b: Batch): void {
  for (const [r, y, h, c] of [[1.25, -0.2, 0.36, LIME_COOL], [0.98, 0.14, 0.22, LIME], [0.72, 0.34, 0.2, '#d9cfb1']] as const) b.add(cyl(r, r * 0.97, h, 8, { bevel: 0.06 }), 'limestone', { at: [0, y, 0], rot: 0.39, color: c, top: 'moss', topAmount: 0.4 });
  b.add(lathe([[0, 0.05], [0.36, 0.06], [0.42, 0.16], [0.5, 0.16], [0.5, 0.0], [0, 0.0]].reverse() as V2[], 20), 'gold', { at: [0, 0.52, 0], jitter: 0 }); b.add(cyl(0.4, 0.4, 0.02, 18), 'lacquer', { at: [0, 0.62, 0], color: '#49d6d6' });
  for (const s of [-1, 1]) { b.add(tube([[s * 0.62, 0.45, 0], [s * 1.02, 1.1, 0], [s * 1.08, 1.85, 0], [s * 0.78, 2.5, 0], [s * 0.34, 2.86, 0]], (t) => lerp(0.2, 0.12, t), { around: 8 }), 'limestone', { color: '#ddd3b6', jitter: 0, top: 'moss', topAmount: 0.3 }); b.add(ring(0.16, 0.05, 14, 6), 'gold', { at: [s * 1.06, 1.5, 0], jitter: 0 }); b.add(ball(0.13, 12), JADE, { at: [s * 0.3, 2.9, 0], color: JADE_TINT, jitter: 0 }); }
}
/** how ready the sluice is, told in stone where the whole lagoon can see it. The signs on it are in `write` */
function tide(b: Batch): void { b.add(prism(rr(0.5, 0.42, 0.1), 0.22, { bevel: 0.05 }), 'limestone', { at: [0, -0.1, 0], color: LIME_COOL, top: 'moss', topAmount: 0.5 }); b.add(prism(rr(0.36, 0.26, 0.08), 1.16, { bevel: 0.05, top: 0.86 }), 'limestone', { at: [0, 0.1, 0], color: '#ddd3b6', jitter: 0 }); b.add(prism(rr(0.38, 0.28, 0.08), 0.1, { bevel: 0.03 }), 'gold', { at: [0, 1.24, 0], jitter: 0 }); b.add(lathe([[0, 0], [0.12, 0.02], [0.2, 0.14], [0.19, 0.24], [0.1, 0.42], [0, 0.56]], 14, { crease: 60 }), JADE, { at: [0, 1.32, 0], color: JADE_TINT, jitter: 0 }); }
/** an offering: a leaf of jade with a drop of light in it. They let them go on the lagoon when somebody was away. ~2.5 long, bow toward +Z, waterline at y = 0 */
export function boat(b: Batch): void {
  const L = 1.25, B = (u: number): number => 0.40 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.2), 0.8) + 0.012, S = (u: number): number => 0.17 + 0.34 * Math.abs(u) ** 3, K = (u: number): number => -0.13 + 0.30 * Math.abs(u) ** 4, hull = (i: number) => (u0: number, v0: number): V3 => { const u = u0 * 2 - 1, a = (v0 - 0.5) * Math.PI, k = B(u) - i * 0.7; return [Math.sign(a) * Math.pow(Math.abs(Math.sin(a)), 0.85) * Math.max(0.004, k), S(u) - (S(u) - K(u) - i) * Math.pow(Math.cos(a), 0.6), u * (L - i)]; };
  b.add(sheet(24, 12, hull(0), { thick: 0.03 }), STONE_JADE, { color: DEEP, jitter: 0 }); b.add(sheet(24, 12, hull(0.035), { thick: 0.012 }), STONE_JADE, { color: PALE, jitter: 0 }); for (const s of [-1, 1]) b.add(tube(Array.from({ length: 13 }, (_, i): V3 => { const u = (i / 12) * 2 - 1; return [s * B(u), S(u) + 0.01, u * L]; }), 0.028, { around: 6 }), 'gold', { jitter: 0 });
  b.add(tube([[0, 0.46, 1.16], [0, 0.72, 1.36], [0, 0.96, 1.28], [0, 0.94, 1.08], [0, 0.80, 1.10]], (t) => 0.05 * (1 - 0.5 * t), { around: 7 }), 'gold', { jitter: 0 }); b.add(lathe([[0, 0], [0.2, 0], [0.23, 0.06], [0.13, 0.13]], 14), 'gold', { at: [0, 0.0, -0.1], jitter: 0 }); b.add(lathe([[0, 0], [0.11, 0.02], [0.2, 0.14], [0.2, 0.24], [0.14, 0.38], [0.05, 0.52], [0, 0.6]], 16, { crease: 60 }), 'glow', { at: [0, 0.12, -0.1], color: '#ffae4a', jitter: 0 });
  for (const [x, z, c] of [[0.1, 0.34, '#f27a9c'], [-0.12, 0.5, '#fff0d8'], [0.06, 0.66, '#ffb24a'], [-0.05, -0.62, '#f27a9c'], [0.1, -0.5, '#fff0d8']] as const) for (let k = 0; k < 5; k++) b.add(ball(0.055, 7).scale(1, 0.4, 1.5), 'matte', { at: [x + Math.sin(k * 1.257) * 0.06, 0.03 + Math.abs(z) * 0.02, z + Math.cos(k * 1.257) * 0.06], rot: [0.3, k * 1.257, 0], color: c }); b.light([0, 0.6, -0.1], { color: '#ffb050', intensity: 9, radius: 5, night: 1, flicker: 0.14 });
}
/** the round stone at a wonder: where you stand to use it */
export function stand(b: Batch): void { b.add(cyl(1.14, 1.1, 0.16, 20, { bevel: 0.05 }), 'limestone', { at: [0, -0.04, 0], color: '#d9cfb1', jitter: 0 }); b.add(ring(1.08, 0.045, 40, 6), 'gold', { at: [0, 0.10, 0], jitter: 0 }); }

/** lips that part: the great face in the lagoon has held its breath the longest. `k` 0 shut … 1 wide open */
export const openMouth = (o: THREE.Object3D, k: number): void => { o.visible = k > 0.01; o.scale.set(0.62 + 0.38 * k, Math.max(0.02, k), 1); };
function lips(b: Batch): void { b.add(extrude(rr(0.36, 0.2, 0.19, 5), 0.1, { bevel: 0.02 }), 'matte', { at: [0, 0, -0.005], color: '#12343c' }); b.add(ring(0.30, 0.085, 28, 9).scale(1.22, 1, 0.84), 'limestone', { at: [0, 0, 0.03], rot: [Math.PI / 2, 0, 0], color: '#d8ceb0', jitter: 0 }); }

export function wonders(b: Batch): void {
  PILLARS.forEach(([x, z], i) => b.at([x, ground(x, z), z], [0.02, 0.3 - i * 0.7, i ? -0.03 : 0.02], () => pillar(b, 4.5)));
  b.node('afloat', [0, 0, 0], 0, (q) => PILLARS.forEach(([x, z], i) => q.at([x, ground(x, z) + 6.5 - 0.25 * i, z], [0.06, 0.5 + i, -0.05], () => afloat(q))), (o, t) => { o.position.y = 0.16 * Math.sin(t * 0.8); });
  const [hx, hz] = toWorld(0, -1.2); b.node('halo', [hx, 15.0, hz], [0.13, 0, -0.13], (q) => q.within(new THREE.Matrix4(), () => halo(q)), (o, t) => { o.rotation.set(0.13, (t / 240) * 6.2832, -0.13, 'ZXY'); o.position.y = 15.0 + 0.18 * Math.sin(t * 0.45); });
  b.at([SERPENT.x, 0, SERPENT.z], SERPENT.yaw, () => serpent(b)); b.at([NEST[0], ground(NEST[0], NEST[1]) - 0.1, NEST[1]], 0.4, () => nest(b)); b.at([SHRINE[0], ground(SHRINE[0], SHRINE[1]), SHRINE[1]], 0.5, () => shrine(b)); b.at([TIDE[0], on(TIDE[0], TIDE[1]), TIDE[1]], -0.12, () => tide(b));
  b.node('drop', [SHRINE[0], ground(SHRINE[0], SHRINE[1]) + 2.2, SHRINE[1]], 0.5, (q) => { q.add(lathe([[0, -0.95], [0.16, -0.91], [0.29, -0.78], [0.33, -0.62], [0.28, -0.42], [0.16, -0.18], [0.07, 0.06], [0.025, 0.3], [0, 0.42]], 20, { bevel: 0, crease: 180 }), ['glow', { emissive: 0.5, night: 0.75, flicker: 0.02 }], { color: '#3fc4de', jitter: 0 }); q.add(ball(0.07, 9).scale(1, 1.5, 0.5), 'glow.always', { at: [-0.13, -0.55, 0.25], rot: [0, -0.4, 0.3], color: '#f4ffff', jitter: 0 }); }, (o, t) => { const k = Math.sin(t * 1.3), g = Math.max(0, Math.sin(t * 0.37)) ** 6; o.scale.set(1 - 0.05 * g + 0.012 * k, 1 + 0.16 * g - 0.015 * k, 1 - 0.05 * g + 0.012 * k); });
  b.at([FALLEN.x, FALLEN.y, FALLEN.z], [FALLEN.tilt[0], FALLEN.yaw, FALLEN.tilt[1]], () => b.within(M(FALLEN.s), () => head(b, { moss: 0.55, color: '#c6c3a4', detail: [84, 62] })));
  b.at([WHEEL.sx, height(WHEEL.sx, WHEEL.sz), WHEEL.sz], 0, () => stand(b));
  { const g = HEADS[0], m = new THREE.Matrix4().compose(new THREE.Vector3(g.x, g.y, g.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(g.tilt[0], g.yaw, g.tilt[1], 'YXZ')), new THREE.Vector3(g.s, g.s, g.s)), P = new THREE.Vector3(0, 0.72, 1.06).applyMatrix4(m); b.node('mouth', [P.x, P.y, P.z], [g.tilt[0], g.yaw, g.tilt[1]], (q) => q.within(M(g.s), () => lips(q))); }
}
/** where the great face breathes out, and which way */
export const BREATH = ((): { at: V3; to: V3 } => { const g = HEADS[0], m = new THREE.Matrix4().compose(new THREE.Vector3(g.x, g.y, g.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(g.tilt[0], g.yaw, g.tilt[1], 'YXZ')), new THREE.Vector3(g.s, g.s, g.s)), p = new THREE.Vector3(0, 0.72, 1.2).applyMatrix4(m), d = new THREE.Vector3(0, 0.1, 1).transformDirection(m); return { at: p.toArray() as V3, to: d.toArray() as V3 }; })();
/**
 * Everything that is written. Channels: 0 how ready the sluice is · 1 the light that runs down the processional way with the water · 2 the Hearth's signs in the niche: how well it is · 3 what wakes at night.
 */
export function write(r: Runes): void {
  const y = height(WHEEL.sx, WHEEL.sz) + 0.135; r.ring(WHEEL.sx, y, WHEEL.sz, 1.0, 0);
  // two channels along the kerbs of the processional way: a cut with a sign every two and a half steps. The light comes from the gate
  const S0 = WAY.s0 + 0.4, S1 = WAY.s1 - 0.6, n = Math.floor((S1 - S0) / 2.35); for (const side of [-1, 1]) { const at = (s: number, v: number): V3 => { const q = roadA.at(s, v); return [q.x, roadY(0, s) + 0.035, q.z]; }; for (let i = 0; i < n; i++) { const s = S1 - (i + 0.5) * 2.35, t = (i + 0.5) / n; r.glyph(i * 3 + (side > 0 ? 1 : 5), 0.44, (u, v) => at(s + v, side * 1.02 - u), { ch: 1, t, w: 0.055 }); for (const e of [-1, 1]) r.line([[s + 0.42, 0], [s + 1.15, 0], [s + 1.93, 0]], (u, v) => at(u, side * (1.02 + e * 0.17) + v), { ch: 1, t: [t - 0.4 / n, t - 1.1 / n], w: 0.034 }); } }
  // the tide stone: five signs from the foot up
  { const [x, z] = TIDE, y0 = on(x, z), c = Math.cos(-0.12), q = Math.sin(-0.12); for (let i = 0; i < 4; i++) r.glyph(i * 2 + 1, 0.24, (u, v) => { const h = 0.30 + i * 0.265 + v; return [x + c * u + q * (0.275 - 0.035 * h), y0 + h, z - q * u + c * (0.275 - 0.035 * h)]; }, { ch: 0, t: 0.1 + i * 0.27, w: 0.04 }); }
  // the niche: half a wheel of signs round the star
  { const [cx, cy] = [HEART.x, HEART.y - 0.25], P = (lx: number, ly: number): V3 => { const [x, z] = toWorld(lx, NICHE.z + 0.05); return [x, ly, z]; }; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 3.5, c = Math.cos(a), q = Math.sin(a), R = 2.02; if (cy + c * R > 6.0) continue; r.glyph(i, 0.46, (u, v) => P(cx + q * (R + v) + c * u, cy + c * (R + v) - q * u), { ch: 2, t: 0.08 + 0.84 * Math.abs(i / 8 - 0.5) * 2, w: 0.06 }); } }
  // the pillars, the brow of the great face and of the elder
  PILLARS.forEach(([x, z], k) => { const y0 = ground(x, z); for (const face of [0, 1]) for (let i = 0; i < 3; i++) r.glyph(i * 3 + k, 0.4, (u, v) => { const a = 0.3 - k * 0.7 + face * 1.5708 * (k ? 1 : -1), d = 0.585 - 0.02 * i; return [x + Math.cos(a) * u + Math.sin(a) * d, y0 + 1.95 + i * 1.28 + v, z - Math.sin(a) * u + Math.cos(a) * d]; }, { ch: 3, t: 0.2 + 0.25 * i, w: 0.05 }); });
  void TEMPLE;
}
