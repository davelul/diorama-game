/**
 * What the ice keeps: a dragon that fell asleep in it, a serpent that lies under it, and the things people have raised between the two. Built into the level's own batch (glass is one more draw call, moving parts one each).
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { Geo, ball, cyl, lathe, prism, ring, rope, tube, type Batch, type V2, type V3 } from '@/kit';
import { clamp01, lerp, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { dragonHead, leaf, loft, serpentBody, type BeastColours } from './beasts';
import { signs } from './dragonship';
import { heap, onGround as at } from './hamlet';
import { SAW, surface } from './land';
import { runeSlab } from './rune';

const none = { top: 'none' as const, jitter: 0.02 }, GOLD = '#f2b93c', STONE = '#f1edf8', BLUE = '#31408c';
/** −1, −18.6: a dragon asleep with its back in the glacier. The ice has let go of the head, a wing and one claw; the rest it keeps */
export function iceDragon(b: Batch): void {
  const C: BeastColours = { back: '#5cb0fa', belly: '#eefaff', fin: '#8a74ff', trim: '#ffd777', eye: '#fff0a0', horn: '#f4f0ff', tongue: '#f0607c', surface: 'lacquer' }; b.at(at(-1, -18.6, -0.35), 0.10, () => {
    // the sleeper: neck from behind on the right, head low and forward on the left, one wing thrown up
    serpentBody(b, [[3.3, 0.5, -1.3], [2.5, 1.8, -1.0], [1.5, 2.55, -0.5], [0.5, 2.35, 0.0], [-0.1, 1.85, 0.25]], (t) => lerp(0.85, 0.50, t), C, { n: 20, fin: 0.9, around: 12, plates: true }); b.at([-0.15, 1.80, 0.28], [0, Math.PI + 0.42, -0.16], () => b.within(new THREE.Matrix4().makeScale(1.35, 1.35, 1.35), () => dragonHead(b, C, { open: 0.24, whiskers: false })));
    const root: V3 = [1.9, 2.0, -1.0], tips: V3[] = [[2.9, 5.2, -1.3], [1.3, 5.3, -1.35], [-0.3, 4.75, -1.3], [-1.5, 3.9, -1.2]]; for (const t of tips) b.add(tube([root, [lerp(root[0], t[0], 0.5) + 0.25, lerp(root[1], t[1], 0.5) + 0.25, lerp(root[2], t[2], 0.5)], t], (q) => lerp(0.15, 0.03, q), { around: 6, seg: 8 }), 'lacquer', { color: C.back, ...none }); for (let i = 0; i < 3; i++) { const p = tips[i], q = tips[i + 1]; b.add(leaf([root, p, [(p[0] + q[0]) / 2 * 0.92 + root[0] * 0.08, (p[1] + q[1]) / 2 * 0.90 + root[1] * 0.10, (p[2] + q[2]) / 2], q], 0.06), 'lacquer', { color: i % 2 ? '#6a58e0' : '#7f6bff', ...none }); }
    // the claw that came out: an arm over the edge of the ice, four talons in the snow
    b.add(tube([[1.7, 1.3, 0.4], [2.3, 1.45, 1.7], [2.35, 0.95, 2.6], [2.3, 0.55, 3.0]], (t) => lerp(0.42, 0.25, t), { around: 9, seg: 12 }), 'lacquer', { color: C.back, top: 'snow', topAmount: 0.5, jitter: 0.02 }); for (const [dx, yaw] of [[-0.34, -0.5], [-0.11, -0.14], [0.13, 0.14], [0.36, 0.52]] as const) { b.at([2.3 + dx, 0.55, 3.05], yaw, () => { b.add(tube([[0, 0, -0.05], [0, 0.16, 0.30], [0, -0.06, 0.58]], (t) => lerp(0.15, 0.10, t), { around: 7, seg: 7 }), 'lacquer', { color: C.back, ...none }); b.add(tube([[0, -0.04, 0.54], [0, -0.06, 0.78], [0, -0.26, 0.96]], (t) => lerp(0.09, 0.01, t), { around: 6, seg: 6 }), 'matte', { color: '#fff6e0', ...none }); }); }
    // the ice: a few great clear blocks. Behind them and at their feet opaque ones, so that the clear ones have something to be clear against
    const block = (x: number, z: number, rx: number, rz: number, h: number, seed: number, o: { glass?: boolean; lean?: number; tone?: string } = {}): void => { const R = new Rng('ice' + seed), n = 6, pts: V2[] = []; for (let k = 0; k < n; k++) { const a = -((k + R.range(-0.22, 0.22)) / n) * 6.2832; pts.push([Math.cos(a) * rx * R.range(0.86, 1.1), Math.sin(a) * rz * R.range(0.86, 1.1)]); } const g = prism(pts, h, { bevel: 0.10, top: 0.74 }); g.warp((p) => { p[0] += p[1] * (o.lean ?? 0); p[1] += p[1] > h * 0.5 ? p[0] * 0.16 - p[2] * 0.12 : 0; }).smooth(25); b.add(g, o.glass ? 'glow' : 'ice', o.glass ? { at: [x, 0, z], bucket: 'glass', color: o.tone ?? '#7fd4f6', data: [0, 1, 0, 30], top: 'none', jitter: 0 } : { at: [x, 0, z], color: o.tone ?? '#8fd0ee', top: 'snow', topAmount: 1, jitter: 0.03 }); };
    block(2.35, -0.55, 1.75, 1.45, 3.5, 5, { glass: true, lean: -0.04, tone: '#c4f0ff' });
    block(0.5, -2.9, 3.2, 1.2, 4.6, 7, { tone: '#a9dcf6' }); block(-2.9, -2.2, 1.5, 1.2, 3.3, 9, { tone: '#bde6fa' }); block(4.2, -1.7, 1.2, 1.3, 2.7, 8, { tone: '#bde6fa' }); block(-0.35, 0.25, 1.9, 1.15, 0.95, 3, { tone: '#c9edfb' }); block(-3.2, 0.6, 0.8, 0.7, 1.4, 11, { tone: '#c9edfb' }); block(4.1, 0.7, 0.7, 0.6, 1.2, 12, { tone: '#c9edfb' }); block(-1.9, 1.8, 0.6, 0.45, 0.7, 13);
    heap(b, [-0.5, 0.2, 1.5], 2.9, 0.9, 0.55, 0, 5); heap(b, [2.3, 0.15, 3.1], 1.1, 0.9, 0.45, 0, 9);
  });
}
/** −20, −1.5: the crew's work. He takes it seriously */
export function snowKnight(b: Batch): void {
  b.at(at(-20, -1.5, -0.08), 0.35, () => {
    heap(b, [0, 0, 0], 1.1, 1.0, 0.3, 0, 3); b.add(ball(0.74, 20, 0.86), 'snow', { at: [0, 0.58, 0], ...none }); b.add(ball(0.53, 18, 0.9), 'snow', { at: [0, 1.38, 0.02], ...none }); b.add(ball(0.37, 16), 'snow', { at: [0, 1.96, 0.05], ...none });
    // great helm with a cross of gold, and a plume like the lights
    b.add(lathe([[0.415, 1.66], [0.44, 1.72], [0.43, 2.20], [0.34, 2.44], [0.12, 2.56], [0, 2.57]], 14, {}), 'steel', { at: [0, 0, 0.05], color: '#b9c8ea', top: 'snow', topAmount: 0.35 }); b.add(tube([[-0.37, 2.06, 0.285], [-0.2, 2.06, 0.435], [0, 2.06, 0.505], [0.2, 2.06, 0.435], [0.37, 2.06, 0.285]], 0.052, { around: 5 }), 'gold', { color: GOLD, ...none }); b.add(tube([[0, 1.70, 0.495], [0, 2.1, 0.50], [0, 2.4, 0.36]], 0.05, { around: 5 }), 'gold', { color: GOLD, ...none }); for (const s of [1, -1]) b.add(ball(0.055, 7).scale(1.8, 0.7, 0.6), 'glow.always', { at: [s * 0.19, 1.975, 0.455], rot: [0, s * 0.4, 0], color: '#58dcb4', ...none });
    for (let k = 0; k < 4; k++) b.add(leaf([[0, 2.52, 0.0], [-0.10 - k * 0.06, 2.92 - k * 0.10, -0.16 - k * 0.13], [0, 2.84 - k * 0.14, -0.42 - k * 0.16], [0.03, 2.5 - k * 0.05, -0.18]], 0.07), 'lacquer', { color: k % 2 ? '#3fb9a8' : '#58dcb4', ...none });
    // cloak, belt, shield with a sign, spear of one long icicle
    b.add(loft([{ p: [0, 1.78, -0.10], w: 0.34, h: 0.30 }, { p: [0, 1.3, -0.22], w: 0.60, h: 0.42 }, { p: [0, 0.62, -0.30], w: 0.80, h: 0.56 }, { p: [0.05, 0.12, -0.36], w: 0.92, h: 0.62 }], 12, { up: [0, 0, 1], closed: true }), 'felt', { color: BLUE, top: 'snow', topAmount: 0.5, jitter: 0.02 }); b.add(ring(0.50, 0.05, 20, 6), 'leather', { at: [0, 1.06, 0.03], color: '#8a5228', ...none });
    b.at([-0.62, 1.12, 0.42], [0, -0.45, 0.08], () => { b.add(prism([[0, -0.52], [0.36, -0.12], [0.38, 0.40], [0, 0.50], [-0.38, 0.40], [-0.36, -0.12]].map(([x, y]): V2 => [x, -y]), 0.10, { bevel: 0.03 }).rot(Math.PI / 2, 0, 0), 'lacquer', { color: '#1f7486', ...none }); signs(b, [3], 0.5, (x, y) => [x - 0.20, y - 0.22, 0.13], { r: 0.035, surface: 'gold', color: GOLD }); });
    b.add(tube([[0.45, 1.5, 0.05], [0.72, 1.28, 0.30], [0.80, 1.34, 0.52]], 0.11, { around: 8 }), 'snow', none); b.add(tube([[0.84, 0.06, 0.55], [0.80, 1.4, 0.52], [0.78, 1.78, 0.51]], 0.05, { around: 6 }), 'wood.varnish', { color: '#8a5228', ...none }); b.add(loft([{ p: [0.78, 1.70, 0.51], w: 0.10, h: 0.10 }, { p: [0.775, 1.95, 0.505], w: 0.085, h: 0.085 }, { p: [0.76, 2.85, 0.50], w: 0.012, h: 0.012 }], 6, { up: [0, 0, 1], crease: 20 }), 'ice', { color: '#bfeaff', ...none }); b.add(ring(0.10, 0.03, 10, 5), 'gold', { at: [0.78, 1.70, 0.51], color: GOLD, ...none });
  });
}
/** a standing stone with signs on its face. Front = +z */
function pillar(b: Batch, p: V3, yaw: number, h: number, r: number, ids: number[], cap = true): void {
  b.at(p, yaw, () => { b.add(loft([{ p: [0, -0.3, 0], w: r * 1.15, h: r * 0.95, q: 1.5 }, { p: [0, 0.14, 0], w: r * 1.12, h: r * 0.92, q: 1.5 }, { p: [0, 0.2, 0], w: r, h: r * 0.8, q: 1.5 }, { p: [0.02, h * 0.9, 0], w: r * 0.80, h: r * 0.62, q: 1.5 }, { p: [0.02, h, 0], w: r * 0.5, h: r * 0.36, q: 1.4 }], 8, { up: [0, 0, 1], crease: 24 }), 'marble', { color: STONE, top: 'snow', topAmount: 0.9, jitter: 0.02 }); if (cap) b.add(loft([{ p: [0.01, h * 0.80, 0], w: r * 0.87, h: r * 0.69, q: 1.5 }, { p: [0.015, h * 0.86, 0], w: r * 0.86, h: r * 0.68, q: 1.5 }], 8, { up: [0, 0, 1] }), 'gold', { color: GOLD, ...none }); const s = Math.min(r * 1.25, (h * 0.66) / ids.length); ids.forEach((g, i) => signs(b, [g], s * 0.86, (x, y) => [x - s * 0.34, 0.26 + i * s + y, r * 0.80 - (0.26 + i * s + y) * ((r * 0.18) / h) + 0.02], { r: 0.026, color: '#7ff0cc' })); });
}
/** −5, 21.3: five low stones in a ring, and a floor between them. Here the lights come down at night */
export function skyStones(b: Batch): void {
  const [x, , z] = at(-5, 21.3), R = 1.85; b.at([x, surface(x, z) - 0.02, z], 0.2, () => runeSlab(b, { r: 0.95 })); [[0.25, 1.5], [1.45, 2.0], [2.75, 2.6], [3.95, 2.2], [5.15, 1.7]].forEach(([a, h], i) => { const px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; pillar(b, [px, surface(px, pz) - 0.06, pz], Math.cos(a) > 0 ? a * 0.15 : (a - Math.PI) * 0.45, h, 0.34, [i * 2 % 10, (i * 3 + 1) % 10].slice(0, h > 1.9 ? 2 : 1)); heap(b, [px, surface(px, pz) - 0.05, pz], 0.62, 0.55, 0.2, a, i + 2); });
}
/** −26, −22: the moon's own stone, on the cliff */
export function moonObelisk(b: Batch): void {
  b.at(at(-26, -22, -0.2), 0.35, () => { b.add(lathe([[0, 0], [1.05, 0], [0.98, 0.35], [0.74, 0.42], [0.72, 0.72], [0, 0.72]], 4, { bevel: 0.04 }).rot(0, Math.PI / 4, 0), 'marble', { color: STONE, top: 'snow', topAmount: 0.9 }); b.add(lathe([[0, 0.7], [0.56, 0.7], [0.36, 4.2], [0.34, 4.26], [0, 4.26]], 4, { bevel: 0.03 }).rot(0, Math.PI / 4, 0), 'marble', { color: STONE, top: 'none', jitter: 0.02 }); b.add(lathe([[0, 4.2], [0.42, 4.2], [0.38, 4.36], [0, 4.5]], 4, { bevel: 0.02 }).rot(0, Math.PI / 4, 0), 'gold', { color: GOLD, top: 'snow', topAmount: 0.5 }); [2, 6, 0, 9].forEach((g, i) => signs(b, [g], 0.48, (x, y) => [x - 0.19, 1.05 + i * 0.66 + y, 0.395 - (1.05 + i * 0.66 + y - 0.7) * 0.0405 + 0.025], { r: 0.032 }));
    const moon: V3[] = [], ar = 11; for (let k = 0; k <= ar; k++) { const a = lerp(-2.35, 2.35, k / ar); moon.push([Math.sin(a) * 0.62, 5.16 - Math.cos(a) * 0.62, 0]); } b.add(tube(moon, (t) => 0.03 + 0.13 * Math.sin(t * Math.PI), { around: 7 }), 'gold', { color: '#ffd777', top: 'snow', topAmount: 0.3 }); b.add(ball(0.17, 10), 'glow.always', { at: [0, 5.22, 0], color: '#bff6ff', ...none }); heap(b, [0, 0.12, 0], 1.7, 1.5, 0.45, 0, 7); });
}
/** −26.5, −6: a small house for the frost, so that it has somewhere to be */
export function frostShrine(b: Batch): void {
  b.at(at(-26.5, -6, -0.12), 0.62, () => {
    b.add(lathe([[0, 0], [1.25, 0], [1.2, 0.26], [1.02, 0.30], [1.0, 0.46], [0, 0.46]], 8, { bevel: 0.03 }), 'stone', { color: '#bfc3e2', top: 'snow' }); for (const [x, z] of [[0.62, 0.55], [-0.62, 0.55], [0.62, -0.55], [-0.62, -0.55]]) { b.add(cyl(0.11, 0.095, 1.45, 8), 'lacquer', { at: [x, 0.44, z], color: '#3a66b8', ...none }); b.add(lathe([[0, 0], [0.16, 0], [0.13, 0.12], [0, 0.12]], 8), 'gold', { at: [x, 1.76, z], color: GOLD, ...none }); }
    // two roofs over each other, the corners turned up, snow on both
    for (const [y, w, h] of [[1.86, 1.28, 0.62], [2.38, 0.78, 0.62]] as const) { const e = (u: number): V3 => { const a = u * 6.2832 + Math.PI / 4, s = Math.sin(a), c = Math.cos(a), m = Math.max(Math.abs(s), Math.abs(c)), k = Math.min(1, Math.hypot(s / m, c / m) - 1) / 0.414; return [(s / m) * w * (1 + 0.08 * k), y + 0.20 * k * k, (c / m) * w * (1 + 0.08 * k)]; }; const rings = (o: number, up: number): V3[][] => [0, 0.45, 0.8, 1].map((t) => Array.from({ length: 25 }, (_, i) => { const p = e(i / 24), q = 1 - t * 0.94; return [p[0] * q * o, lerp(p[1], y + h, t ** 0.72) + up * (1 - 0.3 * t), p[2] * q * o] as V3; })); b.add(roof(rings(1, 0)), 'slate', { color: '#3a5aa8', ...none }); b.add(roof(rings(0.90, 0.10)), 'snow', none); b.add(tube([...Array(25)].map((_, i) => e(i / 24)), 0.055, { around: 5, smooth: false, caps: false }), 'gold', { color: GOLD, ...none }); }
    b.add(loft([{ p: [0, 3.0, 0], w: 0.08, h: 0.08 }, { p: [0, 3.15, 0], w: 0.11, h: 0.11 }, { p: [0, 3.55, 0], w: 0.01, h: 0.01 }], 8, { up: [0, 0, 1] }), 'gold', { color: GOLD, ...none });
    b.add(loft([{ p: [0, 0.52, 0], w: 0.10, h: 0.10 }, { p: [0, 0.95, 0], w: 0.30, h: 0.30 }, { p: [0, 1.66, 0], w: 0.01, h: 0.01 }], 6, { up: [0, 0, 1], crease: 20 }), 'glow.always', { color: '#9fe8ff', ...none }); for (const s of [1, -1]) b.add(loft([{ p: [s * 0.30, 0.48, 0.12], w: 0.06, h: 0.06 }, { p: [s * 0.36, 0.70, 0.16], w: 0.12, h: 0.12 }, { p: [s * 0.44, 1.05, 0.22], w: 0.01, h: 0.01 }], 6, { up: [0, 0, 1], crease: 20 }), 'glow.always', { color: '#6cc6ff', ...none });
    b.light([0, 1.1, 1.2], { color: '#8fdcff', intensity: 4.5, radius: 5, night: 1, flicker: 0.02, priority: 0.5 }); heap(b, [0.9, 0.02, 0.9], 0.7, 0.5, 0.28, 0.4, 12);
  });
}
/** rings of points, outermost first → roof skin seen from above */
function roof(R: V3[][]): Geo { const g = new Geo(), n = R[0].length; for (const r of R) for (const p of r) g.v(...p, 0, 1, 0, p[0], p[2], p[1]); for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, c = a + n; g.quad(a, a + 1, c + 1, c); } const u = R[0]; const o = g.verts; for (const p of u) g.v(p[0], p[1] - 0.02, p[2], 0, -1, 0, p[0], p[2], p[1]); const k = g.v(0, u[0][1] - 0.1, 0, 0, -1, 0, 0, 0, 0); for (let i = 0; i + 1 < n; i++) g.tri(k, o + i + 1, o + i); return g.smooth(40); }
/** the gong over the crack, in a frame of whalebone, and the stone one stands on to strike it. Node 'gong' swings, node 'beater' hits */
export function gong(b: Batch): void {
  const x = SAW.x + 0.1, z = SAW.z - 1.45, yaw = -0.12; b.at(at(SAW.x, SAW.z, 0.0), 0.3, () => runeSlab(b)); b.at(at(x, z, -0.1), yaw, () => {
    for (const s of [1, -1]) { b.add(tube([[s * 1.42, -0.1, 0.12], [s * 1.50, 0.9, 0.02], [s * 1.12, 1.95, -0.02], [s * 0.38, 2.48, 0], [s * -0.22, 2.52, 0.02]], (t) => lerp(0.17, 0.075, t), { around: 9, seg: 18 }), 'bone', { color: '#f3ead6', top: 'snow', topAmount: 0.7, jitter: 0.02 }); b.add(tube([[s * 1.44, 0.28, 0.02], [s * 1.28, 0.34, -0.5], [s * 1.34, -0.1, -0.95]], 0.075, { around: 7 }), 'bone', { color: '#e5d8bd', ...none }); for (const [px, py] of [[1.49, 0.62], [1.46, 1.12]]) b.add(ring(0.165, 0.032, 12, 5), 'gold', { at: [s * px, py, 0.03], rot: [0, 0, s * 0.12], color: GOLD, ...none }); heap(b, [s * 1.42, 0.05, 0.05], 0.55, 0.5, 0.30, 0, 5 + s); }
    for (const o of [-0.07, 0, 0.07]) b.add(ring(0.165, 0.028, 12, 5).rot(0, 0, Math.PI / 2), 'rope', { at: [o, 2.5, 0.01], color: '#c8536a', ...none }); for (let i = 0; i < 3; i++) b.add(leaf([[-0.02 + i * 0.05, 2.5, 0.16], [0.10 + i * 0.13, 1.96 - i * 0.10, 0.22], [0.20 + i * 0.13, 2.04 - i * 0.10, 0.2], [0.10 + i * 0.05, 2.5, 0.15]], 0.035), 'silk', { bucket: 'solid', color: i % 2 ? '#8a7bff' : '#58dcb4', ...none });
    b.node('gong', [0, 2.42, 0.02], 0, (q) => { for (const s of [1, -1]) q.add(rope([s * 0.10, 0.02, 0], [s * 0.42, -0.50, 0], 0.032), 'rope', { color: '#c8536a', ...none }); q.at([0, -1.14, 0], [Math.PI / 2, 0, 0], () => { q.add(lathe([[0, -0.05], [0.74, -0.05], [0.82, -0.10], [0.86, -0.02], [0.82, 0.07], [0.72, 0.045], [0.30, 0.045], [0.24, 0.11], [0, 0.15]], 30, { bevel: 0 }), 'copper', { color: '#e08a44', ...none }); q.add(ring(0.80, 0.055, 32, 6), 'gold', { at: [0, 0.0, 0], color: GOLD, ...none }); q.add(ring(0.52, 0.022, 28, 5), 'gold', { at: [0, 0.055, 0], color: '#ffd777', ...none }); }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; signs(q, [i + 3], 0.20, (u, v) => { const X = u - 0.08, Y = 0.64 + v - 0.1, c = Math.cos(a), s = Math.sin(a); return [X * c + Y * s, -1.14 - X * s + Y * c, 0.075]; }, { r: 0.016, surface: 'gold', color: '#ffe9a8' }); } });
    b.node('beater', [1.62, 1.30, 0.55], [0, -0.35, 0.35], (q) => { q.add(tube([[0, -0.75, 0], [0, 0.35, 0]], 0.042, { around: 6, smooth: false }), 'bone', { color: '#f3ead6', ...none }); q.add(ball(0.17, 10, 1.2), 'felt', { at: [0, 0.46, 0], color: '#8a7bff', ...none }); q.add(ring(0.10, 0.03, 10, 5), 'gold', { at: [0, 0.30, 0], color: GOLD, ...none }); });
  });
}
/** how the gong swings t seconds after it was struck */
export const swing = (t: number): number => (t < 0 ? 0 : -0.42 * Math.exp(-t * 0.9) * Math.sin(t * 6.2));

/** the serpent's back: three arches of ice scales that come up through the crack one after another, and go under. Nodes coil0 … coil2, resting well below the ice. x, z, yaw: each arch stands along its own stretch of the crack (+x turns toward -z), so that both feet are in the open seam; the middle one straddles the last road and keeps off the gong and the disc you strike it from */
export const COILS: [number, number, number][] = [[-16.6, 2.45, 0.31], [-3.8, 6.42, -0.10], [18.6, -0.46, -0.45]];
const SCALE: BeastColours = { back: '#3c5cc8', belly: '#d8f4ff', fin: '#b8f6ff', trim: GOLD, eye: '#fff', horn: '#fff', surface: 'lacquer' };
export function coils(b: Batch): void { COILS.forEach(([x, z, yaw], i) => b.node('coil' + i, [x, -4, z], yaw, (q) => { const R = 2.15, p: V3[] = []; for (let k = 0; k <= 10; k++) { const a = lerp(-1.9, 1.9, k / 10); p.push([Math.sin(a) * R, Math.cos(a) * R * 0.92, 0]); } serpentBody(q, p, (t) => 0.62 + 0.24 * Math.sin(Math.PI * t), SCALE, { n: 22, around: 12, fin: 0.9, every: 2, plates: true, scutes: '#2c43a4' }); })); }
/** height of coil i, t seconds after the blow */
export const coilY = (t: number, i: number): number => { const s = t - i * 0.16, k = smooth(0, 0.34, s) * smooth(1.95, 1.25, s); return lerp(-3.9, -0.6, k); };

/**
 * 11.5, 21: what lies under the ice. A dark coil seen through it: it takes light away from whatever the ice shows, so cracks, snow and northern lights still lie on top of it. It moves one unit a minute.
 */
export class UnderIce {
  readonly mesh: THREE.Mesh; private u = { uS: { value: 0 }, uK: { value: 1 }, uTime: U.uTime };
  constructor() {
    // one broad ribbon along its spine; the drawing on it is made in its own measures: a = along (0 tail … 12.4 nose), c = across
    const N = 64, P: number[] = [], I: number[] = []; for (let i = 0; i <= N; i++) { for (const c of [-1.5, 1.5]) P.push((i / N) * 12.4, 0, c); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(10.8, 0, 21.6), 9);
    const m = new THREE.ShaderMaterial({ name: 'underice', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: this.u,
      vertexShader: /* glsl */`uniform float uS; varying vec2 vQ; vec2 spine(float a){ float l = a/12.4, y = 1.25*(.30 + .70*sin(3.1416*min(1., l*1.15)))*sin(a*.64 - uS); vec2 u = vec2(.935, -.354); return vec2(10.6, 21.9) + u*(a - 6.2) + vec2(-u.y, u.x)*y; }
        void main(){ float a = position.x; vec2 p = spine(a), t = normalize(spine(a + .05) - spine(a - .05)); vQ = vec2(a, position.z); vec2 w = p + vec2(-t.y, t.x)*position.z; gl_Position = projectionMatrix*modelViewMatrix*vec4(w.x, .016, w.y, 1.); }`,
      // flat tones, soft only where the ice blurs them: a long body with a saw of fins on both sides, a wedge of a head with two horns, a fan of a tail
      fragmentShader: /* glsl */`uniform float uS, uK; varying vec2 vQ; float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; float h = clamp(dot(p - a, d)/dot(d, d), 0., 1.); return length(p - a - d*h) + h*.10; }
        void main(){ float a = vQ.x, c = abs(vQ.y), h = a - 10.1; float body = mix(.10, .62, smoothstep(.6, 4.6, a))*(1. - .28*smoothstep(7.5, 10., a)); body = h > 0. ? mix(.46, .86, smoothstep(0., .55, h))*(1. - .62*smoothstep(.55, 1.7, h))*(1. - smoothstep(1.85, 2.35, h)) : body; float d = c - body;
          float saw = fract(a*1.15); float fin = c - body - .42*saw*smoothstep(1.2, 2.6, a)*smoothstep(9.6, 8.6, a); float fan = a < 1.3 ? max(c - (.14 + .95*smoothstep(1.3, .1, a)) + .16*abs(sin(c*9.)), .04 - a) : 9.; float horn = h > -2.2 ? seg(vec2(h, c), vec2(.35, .55), vec2(-1.8, 1.22)) - .19 : 9.;
          float soft = .07, k = smoothstep(soft, -soft, d), k2 = smoothstep(soft, -soft, min(min(fin, fan), horn)); float ridge = smoothstep(.13, .07, c)*step(h, .9), scale_ = smoothstep(.30, .42, abs(fract(a*1.9 + c*1.3) - .5))*k*step(h, 0.)*smoothstep(1., 3., a);
          vec3 q = mix(vec3(1.), vec3(.42, .64, .90), k2*.95); q = mix(q, vec3(.13, .30, .62), k); q = mix(q, vec3(.24, .46, .78), max(ridge*k, scale_*.55)); float eye = smoothstep(.13, .08, length(vec2((h - .95)*.75, c - .40))); q = mix(q, vec3(1.7, 2.1, 1.6), eye); gl_FragColor = vec4(mix(vec3(1.), q, uK), 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -20; this.mesh.name = 'underice'; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  /** away = 0..1: it has gone to where the gong is */
  update(t: number, away: number): void { this.u.uS.value = t * 0.24; this.u.uK.value = clamp01(1 - away); }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
