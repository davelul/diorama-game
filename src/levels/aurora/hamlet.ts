/** People were here: the lodge and the weather station, sauna and hot tub, the fish rack, the tent, lanterns of ice along the road. */
import { Batch, ball, box, cyl, lathe, log, ring, rope, rrect, sheet, sweep, tube, type V2, type V3 } from '@/kit';
import { house, lantern, type Color } from '@/kit/build';
import { lerp, noise2, smooth } from '@/core/math';
import { leaf, loft } from './beasts';
import { HUTS, colliders, crackD, plots, roads, surface } from './land';
import { signs } from './dragonship';

const at = (x: number, z: number, y = 0): V3 => [x, surface(x, z) + y, z];
const hut = (id: string): (typeof HUTS)[number] => HUTS.find((h) => h.id === id)!;
const RED = '#9c2f20', OCHRE = '#cf8f35', WHITE = '#ece6d8';
/** soft heap of snow: base radius rx,rz, height h */
export function heap(b: Batch, p: V3, rx: number, rz: number, h: number, yaw = 0, seed = 1): void { b.add(sheet(18, 5, (u, v) => { const a = -u * 6.2832, r = 1 - v, k = 1 + 0.24 * (noise2(Math.cos(a) * 1.4 + seed * 3.1, Math.sin(a) * 1.4 + seed) - 0.5) * 2 * r; return [Math.cos(a) * rx * r * k, h * smooth(1, 0, r) - 0.05 * r, Math.sin(a) * rz * r * k]; }, { closedU: true }), 'snow', { at: p, rot: yaw, top: 'none', jitter: 0.02 }); }

export interface Smokes { chimneys: V3[]; steam: V3[] }
export function buildings(b: Batch): Smokes {
  const chimneys: V3[] = [], steam: V3[] = []; const l = hut('lodge'), s = hut('station'), k = hut('sauna');
  b.at(at(l.x, l.z, -0.12), l.rot, () => {
    house(b, { w: l.hx * 2, d: l.hz * 2, h: 2.0, kind: 'log', color: '#7d5a3a', trim: WHITE, foundation: 0.3, footing: 0.8, roof: { cover: 'slate', snow: 1, rise: 1.75 }, front: { door: { x: -0.6, color: RED, frame: WHITE, glass: true }, windows: [{ x: -1.85, w: 0.8, h: 0.85, y: 0.62, shutters: RED }, { x: 1.35, w: 1.0, h: 0.85, y: 0.62, panes: [3, 2], shutters: RED }] }, window: { frame: WHITE, lit: 1.0 }, chimney: { x: 1.3, kind: 'stone', h: 1.5 }, lights: 2 });
    b.anchor('lodge', [0, 0, 0]); lantern(b, { kind: 'wall', at: [0.25, 1.85, l.hz + 0.12], glow: '#ffb35c', light: 1 });
    // wreath, skis against the wall, wood stack under the eave
    b.add(ring(0.17, 0.05, 16, 6).rot(Math.PI / 2, 0, 0), 'moss', { at: [-0.6, 1.55, l.hz + 0.2], color: '#3f6238', top: 'snow' }); b.add(ball(0.045, 7), 'silk', { at: [-0.6, 1.38, l.hz + 0.25], color: '#c8201c' });
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9 - (r % 2); i++) b.add(log(0.55, 0.075, 0.072, { rng: b.rng, around: 7, seg: 1 }), b.rng.chance(0.5) ? 'birch' : 'log', { at: [l.hx + 0.42, 0.10 + r * 0.135, -1.15 + i * 0.158 + (r % 2) * 0.08], jitter: 0.15, top: r === 4 ? 'snow' : 'none' });
  });
  b.at(at(s.x, s.z, -0.1), s.rot, () => {
    house(b, { w: s.hx * 2, d: s.hz * 2, h: 2.15, kind: 'plank', color: OCHRE, trim: WHITE, foundation: 0.25, footing: 0.7, roof: { cover: 'slate', snow: 1, rise: 1.5 }, front: { door: { x: 0.75, color: '#35635b', frame: WHITE, glass: true }, windows: [{ x: -0.95, w: 1.05, h: 0.95, y: 0.66, panes: [3, 2] }] }, window: { frame: WHITE, lit: 1.0 }, chimney: { x: -0.9, kind: 'brick', h: 1.25 }, lights: 1 });
    // a mast on the gable with a golden moon that turns with the wind
    b.add(cyl(0.055, 0.035, 4.9, 8), 'wood.varnish', { at: [s.hx + 0.15, 0, -0.2], color: '#8a5228' }); for (const y of [1.2, 2.4]) b.add(ring(0.085, 0.03, 10, 5), 'gold', { at: [s.hx + 0.15, y, -0.2], color: '#f2b93c' });
    b.node('vane', [s.hx + 0.15, 4.95, -0.2], 0, (q) => { q.add(tube(Array.from({ length: 11 }, (_, i): V3 => { const a = lerp(-2.3, 2.3, i / 10); return [-0.34 * Math.cos(a), 0.38 + 0.34 * Math.sin(a), 0]; }), (t) => 0.02 + 0.055 * Math.sin(t * Math.PI), { around: 6 }), 'gold', { color: '#f2b93c', top: 'none' }); q.add(tube([[0.10, 0.38, 0], [0.85, 0.38, 0]], 0.022, { around: 5 }), 'gold', { color: '#f2b93c', top: 'none' }); q.add(leaf([[0.65, 0.38, 0], [1.25, 0.66, 0], [1.10, 0.38, 0], [1.25, 0.10, 0]], 0.03), 'lacquer', { color: '#58dcb4', top: 'none' }); }, (o, t) => { o.rotation.y = 0.35 + 0.35 * Math.sin(t * 0.33) + 0.1 * Math.sin(t * 1.7); });
  });
  b.at(at(k.x, k.z, -0.1), k.rot, () => {
    house(b, { w: k.hx * 2 - 0.1, d: k.hz * 2 - 0.1, h: 1.7, kind: 'log', color: '#5e4029', foundation: 0.2, footing: 0.6, roof: { cover: 'slate', snow: 0.95, rise: 1.0 }, front: { door: { x: 0.45, w: 0.75, h: 1.4, color: '#7d4a25', frame: '#5e4029' }, windows: [{ x: -0.6, w: 0.5, h: 0.42, y: 0.8, panes: [2, 1] }] }, window: { frame: '#5e4029', lit: 1.1, glow: '#ff9a3c' }, chimney: { x: -0.7, kind: 'stone', h: 0.9, w: 0.5, d: 0.5 }, lights: 1 });
  });
  hotTub(b, steam); rackOfFish(b); tent(b); return { chimneys, steam };
}
function hotTub(b: Batch, steam: V3[]): void {
  const c = colliders.find((q) => 'r' in q && q.c[0] === -25.6) as { c: V2 }; b.at(at(c.c[0], c.c[1], -0.05), 0.5, () => {
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; b.add(box(0.272, 0.95, 0.065, { grain: 'y' }), 'wood', { at: [Math.sin(a) * 0.86, 0.47, Math.cos(a) * 0.86], rot: a, color: '#a9713f', jitter: 0.12, top: 'snow', topAmount: 0.85 }); } for (const y of [0.18, 0.74]) b.add(ring(0.905, 0.022, 40, 5), 'copper', { at: [0, y, 0] });
    b.add(sheet(24, 3, (u, v) => { const a = -u * 6.2832, r = 0.82 * (1 - v * 0.98); return [Math.cos(a) * r, 0.78 + 0.012 * Math.sin(a * 5 + v * 9), Math.sin(a) * r]; }, { closedU: true }), ['lacquer', { rough: 0.35 }], { color: '#3f7f86', top: 'none', jitter: 0 });
    steam.push(b.point([0, 0.85, 0]), b.point([0.3, 0.85, 0.2])); b.light([0, 1.15, 0], { color: '#ffb868', intensity: 4.5, radius: 4, night: 1, flicker: 0.08, priority: 0.5 });
    // the bather: eyes shut, hat on, has no plans
    b.node('bather', [-0.42, 0.80, -0.30], 0.9, (q) => { q.add(ball(0.21, 12, 0.6), 'matte', { at: [0, -0.02, 0], color: '#dba07c' }); q.add(ball(0.155, 14), 'matte', { at: [0, 0.23, 0.02], color: '#e2a685' }); q.add(ball(0.03, 7), 'matte', { at: [0, 0.225, 0.175], color: '#d98a6c' }); for (const s of [1, -1]) { q.add(tube([[s * 0.085, 0.265, 0.15], [s * 0.055, 0.252, 0.162], [s * 0.025, 0.263, 0.163]], 0.009, { around: 4 }), 'matte', { color: '#3a241a' }); q.add(ball(0.035, 7), 'matte', { at: [s * 0.095, 0.205, 0.135], color: '#e58f77' }); } q.add(ball(0.13, 10, 0.75), 'felt', { at: [0, 0.145, 0.085], color: '#e9e2d4' }); q.add(ball(0.168, 14, 1.05), 'knit', { at: [0, 0.29, -0.01], color: '#c8372b', tex: 0.3, top: 'snow', topAmount: 0.5 }); q.add(ring(0.158, 0.035, 18, 6), 'knit', { at: [0, 0.29, 0.0], color: '#efe8da', tex: 0.3 }); q.add(ball(0.055, 8), 'felt', { at: [0, 0.48, -0.02], color: '#efe8da' }); for (const s of [1, -1]) q.add(tube([[s * 0.17, 0.02, 0], [s * 0.46, 0.05, 0.02], [s * 0.60, 0.15, -0.12]], 0.05, { around: 7 }), 'matte', { color: '#dba07c' }); }, (o, t) => { o.position.y = 0.80 + 0.018 * Math.sin(t * 0.8); o.rotation.z = 0.02 * Math.sin(t * 0.5); });
    b.add(box(0.62, 0.2, 0.4), 'wood.old', { at: [0.2, 0.12, 1.15], top: 'snow', topAmount: 0.5 }); b.add(cyl(0.09, 0.075, 0.16, 10), 'copper', { at: [0.86, 0.95, 0.05] }); heap(b, [-0.9, 0.0, 0.7], 0.6, 0.45, 0.35, 0.3, 4);
  });
}
function rackOfFish(b: Batch): void {
  const c = colliders.find((q) => q.c[0] === -21.6) as { c: V2; rot: number }; const R = b.rng, L = 3.3, h = 2.3; b.at(at(c.c[0], c.c[1], -0.05), c.rot, () => {
    const pole = (a: V3, e: V3, r: number): void => { b.add(tube([a, e], (t) => r * (1 - 0.25 * t), { around: 7, smooth: false }), 'bark', { color: '#9a8c7c', top: 'snow', topAmount: 0.8 }); };
    for (let i = 0; i < 3; i++) { const x = (i / 2 - 0.5) * L; for (const s of [1, -1]) pole([x, -0.1, s * 0.75], [x + R.range(-0.05, 0.05), h + 0.3, -s * 0.12], 0.055); b.add(ring(0.07, 0.022, 9, 4).rot(0, 0, Math.PI / 2), 'rope', { at: [x, h + 0.08, 0] }); }
    pole([-L / 2 - 0.35, h + 0.12, 0], [L / 2 + 0.35, h + 0.14, 0], 0.06); const fish: { at: V3; rot: V3; scale: number }[] = []; for (const [y, z] of [[h * 0.86, 0.17], [h * 0.86, -0.17], [h * 0.58, 0.36], [h * 0.58, -0.36]]) { pole([-L / 2 - 0.3, y, z], [L / 2 + 0.3, y, z], 0.04); for (let k = 0; k < 13; k++) if (!R.chance(0.06)) fish.push({ at: [((k + 0.5) / 13 - 0.5) * L + R.range(-0.03, 0.03), y, z], rot: [0, R.range(-0.5, 0.5) + (R.chance(0.3) ? 1.4 : 0), R.range(-0.08, 0.08)], scale: R.range(0.8, 1.15) }); }
    // cod in pairs, tied by the tail
    b.instanced(fish, (q) => { for (const s of [1, -1]) q.at([0, 0, s * 0.055], [s * 0.10, 0, s * 0.04], () => { q.add(sheet(8, 7, (u, v) => { const a = -u * 6.2832, w = 0.012 + 0.075 * Math.sin(Math.min(1, v * 1.18) * Math.PI) ** 0.8 * (0.5 + 0.75 * v); return [Math.cos(a) * w * 1.15, 0.02 - v * 0.62, Math.sin(a) * w * 0.42]; }, { closedU: true }), 'leather', { color: '#cdb78e', bucket: 'solid', jitter: 0.14, top: 'none' }); q.add(sheet(2, 1, (u, v) => [(u - 0.5) * (0.03 + 0.14 * v), 0.02 + v * 0.10, 0], { thick: 0.01 }), 'leather', { color: '#b59c70', bucket: 'solid', top: 'none' }); }); }, { ground: null, ao: 0 });
  });
}
function tent(b: Batch): void {
  const c = colliders.find((q) => 'r' in q && q.c[0] === -27.4) as { c: V2 }; b.at(at(c.c[0], c.c[1], -0.04), 0.75, () => {
    const h = 2.15, r = 1.35, n = 6; const g = sheet(n * 5, 8, (u, v) => { const f = u * n, i = Math.floor(f) % n, q = f - Math.floor(f), a0 = -(i / n) * 6.2832, a1 = -((i + 1) / n) * 6.2832, x = lerp(Math.cos(a0), Math.cos(a1), q), z = lerp(Math.sin(a0), Math.sin(a1), q); const k = (1 - v) ** 1.0 * r * (1 - 0.10 * Math.sin(q * Math.PI) * Math.sin(v * Math.PI)); return [x * (k + 0.03), v * h, z * (k + 0.03)]; }, { closedU: true });
    g.paint((x, y, z) => { const a = ((Math.atan2(z, x) / 6.2832 + 1) * 12) % 2; return y < 0.16 || Math.abs(y - h * 0.60) < 0.05 ? [0.9, 0.55, 0.12] : a < 1 ? [0.05, 0.13, 0.42] : [0.10, 0.24, 0.62]; }); b.add(g, 'glow.paper', { color: '#ffffff', bucket: 'solid', top: 'snow', topAmount: 0.55, jitter: 0 }); b.add(cyl(0.03, 0.03, 0.4, 6), 'wood', { at: [0, h - 0.1, 0] }); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; b.add(rope([Math.cos(a) * r * 0.5, h * 0.52, Math.sin(a) * r * 0.5], [Math.cos(a) * 2.0, 0.05, Math.sin(a) * 2.0], 0.012, 0.02, { around: 4 }), 'rope', { top: 'none' }); }
    b.add(sheet(28, 3, (u, v) => { const a = -u * 6.2832, rr = r + 0.42 - v * 0.42; return [Math.cos(a) * rr, smooth(0, 1, v) * 0.22 * (0.7 + 0.6 * noise2(u * 9, 2)), Math.sin(a) * rr]; }, { closedU: true }), 'snow', { top: 'none' });
    b.add(cyl(0.05, 0.05, 0.5, 8), 'iron', { at: [0.35, h * 0.62, 0.1] }); b.anchor('tentsmoke', [0.35, h * 0.62 + 0.55, 0.1]); b.light([0, 0.9, 1.7], { color: '#ff9a4a', intensity: 6, radius: 5.5, night: 1, flicker: 0.10, priority: 0.7 });
  });
}
/** lanterns of ice along both roads, a light inside each; a stone at the junction that knows all the ways */
export function roadside(b: Batch): V3[] {
  const R = b.rng, lamps: V3[] = []; const flags: { at: V3; rot: V3 }[] = [], done: V2[] = []; roads.forEach((q, i) => { let side = i ? 1 : -1; for (let s = 9; s < q.length - 3; s += 5.4) { side = -side; const c = q.at(s, side * 1.95); if (Math.abs(c.x) > 29.4 || done.some((d) => Math.hypot(d[0] - c.x, d[1] - c.z) < 3.4)) continue; if (roads.some((o) => o.nearest(c.x, c.z).d < 1.75) || plots.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 1.9)) continue; done.push([c.x, c.z]); if (crackD(c.x, c.z) > -0.35) continue; flags.push({ at: at(c.x, c.z, -0.05), rot: [R.range(-0.08, 0.08), Math.atan2(c.tx, c.tz) + (side > 0 ? 0 : Math.PI), R.range(-0.08, 0.08)] }); } });
  b.instanced(flags, iceLantern, { contact: 0.6 });
  b.at(at(-22.4, 4.9, -0.1), 0.25, () => { b.add(loft([{ p: [0, 0, 0], w: 0.52, h: 0.34 }, { p: [0.02, 0.9, 0], w: 0.46, h: 0.28 }, { p: [-0.03, 1.75, 0.02], w: 0.36, h: 0.22 }, { p: [-0.02, 2.15, 0], w: 0.16, h: 0.12 }], 7, { up: [0, 0, 1], crease: 24 }), 'stone', { color: '#c9cdea', top: 'snow', topAmount: 1 }); [1, 4, 7].forEach((g, i) => signs(b, [g], 0.40, (x, y) => [x - 0.17, 0.42 + i * 0.47 + y, 0.315 - (0.42 + i * 0.47 + y) * 0.052], { r: 0.026 })); });
  for (const [x, z, yaw] of [[-13.9, -12.6, 0.5], [6.2, -2.6, 0.2], [27.0, 7.4, 2.6], [-26.6, 12.4, 1.2]] as const) { b.at(at(x, z, -0.06), yaw, () => lantern(b, { kind: 'post', h: 1.9, glow: '#ffb35c' })); lamps.push(at(x, z)); heap(b, at(x, z, -0.05), 0.55, 0.5, 0.26, yaw, x); }
  return lamps;
}
/** one way mark: a block of clear ice hollowed out round a flame, under a cap of ice */
export function iceLantern(b: Batch): void {
  const ice = { top: 'none' as const, jitter: 0.02 }; b.add(lathe([[0, 0], [0.30, 0], [0.24, 0.16], [0, 0.16]], 6, { bevel: 0.02 }), 'ice', { color: '#a9dcf4', ...ice }); b.add(lathe([[0, 0.16], [0.125, 0.16], [0.14, 0.38], [0.10, 0.60], [0, 0.60]], 6, { bevel: 0 }), 'glow', { color: '#ffc468', ...ice });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832 + 0.52; b.add(tube([[Math.sin(a) * 0.185, 0.14, Math.cos(a) * 0.185], [Math.sin(a) * 0.20, 0.40, Math.cos(a) * 0.20], [Math.sin(a) * 0.17, 0.66, Math.cos(a) * 0.17]], 0.042, { around: 5, smooth: false }), 'ice', { color: '#d5f2ff', ...ice }); }
  b.add(lathe([[0, 0.62], [0.27, 0.62], [0.25, 0.70], [0.10, 0.90], [0, 1.10]], 6, { bevel: 0.015 }), 'ice', { color: '#bfe7fa', top: 'snow', topAmount: 0.8 });
}
/** the star mark on the skerry: a splinter of sky ice in a cage of stone. Burns all winter for ships that will not come before May */
export function starMark(b: Batch): void {
  b.add(lathe([[0, 0], [0.66, 0], [0.56, 0.36], [0.50, 0.46], [0, 0.48]], 8), 'stone', { color: '#bfc3e2', top: 'snow' }); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, x = Math.cos(a), z = Math.sin(a); b.add(tube([[x * 0.42, 0.40, z * 0.42], [x * 0.50, 1.0, z * 0.50], [x * 0.38, 1.62, z * 0.38], [x * 0.10, 1.98, z * 0.10]], (t) => lerp(0.105, 0.05, t), { around: 6, seg: 8 }), 'marble', { color: '#f1edf8', top: 'none' }); } b.add(ring(0.47, 0.035, 20, 5), 'gold', { at: [0, 1.12, 0], color: '#f2b93c', top: 'none' }); b.add(lathe([[0, 1.90], [0.16, 1.92], [0.12, 2.06], [0, 2.34]], 8), 'gold', { color: '#f2b93c', top: 'snow', topAmount: 0.5 }); heap(b, [0, -0.04, 0], 1.0, 0.95, 0.24, 0.6, 21);
  b.node('starmark', [0, 1.12, 0], 0, (q) => { q.add(loft([{ p: [0, -0.46, 0], w: 0.01, h: 0.01 }, { p: [0, 0.02, 0], w: 0.20, h: 0.20 }, { p: [0, 0.52, 0], w: 0.01, h: 0.01 }], 6, { up: [0, 0, 1], crease: 20 }), 'glow.always', { color: '#9fe8ff', top: 'none' }); }, (o, t) => { o.rotation.y = t * 0.6; o.position.y = 1.12 + 0.05 * Math.sin(t * 1.3); });
}
/** used by the camp in the Fells arena */
export function kicksled(b: Batch, color: Color = '#8a5228'): void { for (const s of [1, -1]) { b.add(tube([[s * 0.2, 0.14, 1.0], [s * 0.2, 0.05, 0.85], [s * 0.2, 0.035, 0.4], [s * 0.2, 0.035, -1.15]], 0.016, { around: 5 }), 'steel', { top: 'none' }); b.add(tube([[s * 0.2, 0.05, 0.55], [s * 0.2, 0.46, 0.45]], 0.02, { around: 6 }), 'wood.varnish', { color }); b.add(tube([[s * 0.2, 0.05, -0.05], [s * 0.2, 0.5, 0.0], [s * 0.21, 1.0, -0.12]], 0.022, { around: 6 }), 'wood.varnish', { color }); } for (let k = 0; k < 4; k++) b.add(box(0.46, 0.022, 0.095), 'wood.varnish', { at: [0, 0.47, 0.05 + k * 0.12], color, top: 'snow', topAmount: 0.7 }); b.add(cyl(0.02, 0.02, 0.62, 7).rot(0, 0, Math.PI / 2), 'wood.varnish', { at: [0.31, 1.0, -0.12], color }); for (const y of [0.66, 0.82]) b.add(box(0.42, 0.06, 0.02), 'wood.varnish', { at: [0, y, -0.06], color }); }
export function skis(b: Batch, color = '#a8602c'): void { for (const s of [1, -1]) b.at([s * 0.14, 0, 0], [0, 0, s * 0.05], () => b.add(sweep(rrect(0.085, 0.018, 0.004), [[0, -0.3, 0], [0, 1.0, 0], [0, 1.65, 0.0], [0, 1.88, 0.05], [0, 1.98, 0.13]], { up: [0, 0, 1] }), 'wood.varnish', { color, top: 'snow', topAmount: 0.6 })); for (const s of [1, -1]) { b.add(cyl(0.014, 0.012, 1.35, 5), 'birch', { at: [s * 0.36, -0.1, 0.02], rot: [0, 0, s * 0.06] }); b.add(ring(0.075, 0.008, 10, 4), 'leather', { at: [s * 0.355, 0.05, 0.02] }); } }
/** the expedition sledge: ash runners, lashed load under canvas */
export function sledge(b: Batch): void { for (const s of [1, -1]) { b.add(sweep(rrect(0.05, 0.05), [[1.75, 0.55, s * 0.32], [1.55, 0.2, s * 0.32], [1.2, 0.06, s * 0.32], [0.5, 0.04, s * 0.32], [-1.6, 0.04, s * 0.32]]), 'wood.varnish', { color: '#a56a35', top: 'none' }); for (let k = 0; k < 5; k++) b.add(box(0.05, 0.3, 0.05), 'wood.varnish', { at: [1.05 - k * 0.6, 0.2, s * 0.32], color: '#a56a35' }); b.add(box(3.0, 0.045, 0.06), 'wood.varnish', { at: [0.05, 0.36, s * 0.32], color: '#a56a35' }); b.add(tube([[-1.2, 0.36, s * 0.32], [-1.65, 0.95, s * 0.3]], 0.026, { around: 6 }), 'wood.varnish', { color: '#a56a35' }); } b.add(cyl(0.024, 0.024, 0.66, 6).rot(Math.PI / 2, 0, 0), 'wood.varnish', { at: [-1.64, 0.94, -0.33] }); for (let k = 0; k < 9; k++) b.add(box(0.10, 0.025, 0.7), 'wood.varnish', { at: [1.15 - k * 0.3, 0.4, 0], color: '#b47a42' });
  b.add(box(0.75, 0.42, 0.56), 'wood.rough', { at: [-0.75, 0.63, 0], color: '#a98253', top: 'snow' }); b.add(box(0.6, 0.34, 0.5), 'wood.rough', { at: [0.02, 0.59, 0.02], color: '#8f6c45', top: 'snow' }); b.add(tube([[0.45, 0.58, 0], [0.9, 0.62, 0], [1.25, 0.56, 0]], (t) => 0.2 * (0.7 + 0.3 * Math.sin(t * Math.PI)), { around: 10 }), 'canvas', { color: '#7f8a6a', bucket: 'solid', top: 'snow' }); b.add(ball(0.17, 10, 0.75), 'enamel', { at: [0.05, 0.86, 0.02], color: '#2f5f7a', top: 'snow' }); for (const x of [-1.0, -0.5, 0.05, 0.6, 1.05]) b.add(tube([[x, 0.4, 0.34], [x + 0.02, 0.88 - Math.abs(x + 0.4) * 0.12, 0.2], [x + 0.02, 0.89 - Math.abs(x + 0.4) * 0.12, -0.2], [x, 0.4, -0.34]], 0.014, { around: 4 }), 'rope', { top: 'none' }); }
export { at as onGround };
