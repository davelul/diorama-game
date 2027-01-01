/** What people have put up here: the camp with its three tents, the red cabin, the boathouse, the round-up fence, the snow hole and the sign. All of it larger and simpler than life, so that it reads from above. */
import { Batch, ball, barrel, bench, box, cyl, firewood, flag, house, lantern, lathe, ring, rowboat, sheet, sign, tube, xform, type V3 } from '@/kit';
import { heap, kicksled, skis, sledge } from '@/levels/aurora/hamlet';
import { dogAsleep, fishingHole, watcher } from '@/levels/aurora/life';
import { TAU, lerp } from '@/core/math';
import { starlet } from '../kit/runes';
import { BOATHOUSE, CABIN, CAMPFIRE, FENCES, HOLE, ICE_Y, LAVVOS, PRIVY, ROWBOAT, SIGN, SNOWHOLE, at3, height } from './land';

/** Lavvo: a ring of poles that meet at the top and canvas round them. At night the canvas glows, warmest at the bottom where the fire is. Door toward +Z */
function lavvo(b: Batch, k: number, seed: number): void {
  const H = 3.9 * k, R = 2.35 * k, N = 18, rad = (v: number): number => R * (1 - v) + 0.30 * k * v + 0.06 * Math.sin(v * Math.PI) * R * -1;
  const skin = (v0: number, v1: number, color: string, glow: number): void => { b.add(sheet(N * 2, 3, (u, q) => { const v = lerp(v0, v1, q), a = 0.20 + u * (TAU - 0.40), r = rad(v) * (1 + 0.035 * Math.cos(a * N * 0.5) * (1 - v)); return [Math.sin(a) * r, 0.02 + H * v, Math.cos(a) * r]; }, { thick: 0.03 }), glow ? ['canvas', { emissive: glow, night: 1, flicker: 0.12 }] : 'canvas', { color, bucket: 'solid', top: 'snow', topAmount: 0.12, jitter: 0.02 }); };
  skin(0, 0.13, '#3d4aa0', 0.10); skin(0.13, 0.44, '#f6cf96', 0.46); skin(0.44, 0.72, '#e8b074', 0.26); skin(0.72, 1, '#3d4aa0', 0);
  // the sky they travel under, sewn on: large stars round the middle, small ones over them, the moon beside the door
  const lean = -Math.atan2(R - 0.3 * k, H), on = (a: number, v: number, fn: () => void): void => void b.at([Math.sin(a) * (rad(v) + 0.07), 0.02 + H * v, Math.cos(a) * (rad(v) + 0.07)], [0, a, 0], () => b.at([0, 0, 0], [lean, 0, 0], fn)), G = { surface: 'glow.paper', deep: 0.05 } as const;
  for (let i = 0; i < 7; i++) { const a = 0.80 + (i / 6) * (TAU - 1.6); on(a, 0.29, () => starlet(b, 0.40 * k, { ...G, color: i % 2 ? '#fff2c0' : '#4f62c8', n: i % 2 ? 8 : 4, q: i % 2 ? 0.55 : 0.34 })); if (i < 6) on(a + (TAU - 1.6) / 12, 0.56, () => starlet(b, 0.21 * k, { ...G, color: '#fff2c0' })); }
  for (let i = 0; i < 14; i++) on(0.42 + (i / 13) * (TAU - 0.84), 0.065, () => starlet(b, 0.12 * k, { ...G, color: '#ffe08a' }));
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.28, r0 = R * 1.0, c = Math.sin(a), s = Math.cos(a), t = 1.17 + 0.09 * Math.sin(i * 2.4 + seed); b.add(tube([[c * r0, 0, s * r0], [c * r0 * (1 - 0.92), H * 0.965, s * r0 * (1 - 0.92)], [c * r0 * (1 - 1.04 * t), H * t, s * r0 * (1 - 1.04 * t)]], 0.045 * k, { around: 5, smooth: false }), 'birch', { color: '#cdb594', top: 'none' }); }
  // door: a flap thrown aside, and the light inside
  b.add(sheet(2, 4, (u, v) => { const a = (u - 0.5) * 0.40, r = rad(v * 0.52) - 0.05; return [Math.sin(a) * r, 0.03 + H * 0.52 * v, Math.cos(a) * r]; }, { thick: 0.02 }), ['canvas', { emissive: 0.9, night: 0.8, flicker: 0.12 }], { color: '#ffa03c', bucket: 'solid', top: 'none' });
  b.add(sheet(4, 4, (u, v) => { const a = 0.20 + u * 0.36, r = rad(v * 0.54) + 0.06 + 0.10 * Math.sin(u * 3); return [Math.sin(a) * r, 0.02 + H * 0.54 * v, Math.cos(a) * r]; }, { thick: 0.04 }), 'canvas', { color: '#c9ab84', bucket: 'solid', top: 'none' });
  for (let i = 0; i < 9; i++) { const a = 0.5 + (i / 9) * (TAU - 0.6); heap(b, [Math.sin(a) * (R + 0.05), -0.06, Math.cos(a) * (R + 0.05)], 0.62 * k, 0.42 * k, 0.32 * k, a, seed + i); }
  b.light([0, 1.0 * k, R + 0.7], { color: '#ffa24a', intensity: 12, radius: 7.5, night: 1, flicker: 0.10, priority: 1.4 }); b.anchor('smoke', [0, H * 1.07, 0]);
}
/** logs in a star, flames that are cut from coloured paper */
function fire(b: Batch): void {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; b.add(cyl(0.11, 0.10, 0.95, 8).rot(0, 0, 1.25), 'log.tar', { at: [Math.sin(a) * 0.12, 0.10, Math.cos(a) * 0.12], rot: a, top: 'none' }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.add(ball(0.19, 7, 0.75), 'granite', { at: [Math.sin(a) * 0.95, 0.05, Math.cos(a) * 0.95], color: i % 3 ? '#7f84a6' : '#6b7096', top: 'snow', topAmount: 0.6 }); }
  b.node('flame', [0, 0.18, 0], 0, (q) => { for (const [s, h, c, r] of [[0.46, 1.15, '#ff7a22', 0], [0.36, 0.95, '#ffa630', 1.1], [0.24, 0.68, '#ffe08a', 2.3]] as const) for (let k = 0; k < 3; k++) q.add(sheet(2, 6, (u, v) => [(u - 0.5) * 2 * s * Math.sin(Math.min(1, v * 1.25 + 0.16) * Math.PI) ** 0.8 * (1 - v * 0.5), h * v, 0.05 * Math.sin(v * 5)], { thick: 0.02 }), 'glow.always', { rot: r + (k * TAU) / 3, color: c, bucket: 'solid', top: 'none' }); }, (o, t) => { o.scale.set(1 + 0.07 * Math.sin(t * 9), 1 + 0.12 * Math.sin(t * 7.3 + 1) + 0.06 * Math.sin(t * 17), 1 + 0.07 * Math.cos(t * 8)); o.rotation.y = 0.4 * Math.sin(t * 0.9); });
  b.light([0, 1.2, 0], { color: '#ff9440', intensity: 24, radius: 11, night: 0.7, flicker: 0.16, priority: 2.2 }); b.anchor('smoke', [0, 1.3, 0]);
}
/** poles with skins and split fish hung out to freeze-dry */
function rack(b: Batch, len: number): void {
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.add(tube([[s * len / 2, 0, k * 0.6], [s * len / 2, 2.1, -k * 0.10]], 0.055, { around: 6 }), 'birch', { top: 'none' });
  b.add(tube([[-len / 2 - 0.4, 1.95, 0], [len / 2 + 0.4, 1.95, 0]], 0.055, { around: 6 }), 'birch', { top: 'snow', topAmount: 0.6 });
  const C = ['#8d6a52', '#c9b79c', '#6f5a50', '#b08e6a']; for (let i = 0; i < Math.floor(len / 0.8); i++) { const x = -len / 2 + 0.55 + i * 0.8, w = 0.62, h = i % 2 ? 1.15 : 1.4; b.add(sheet(4, 5, (u, v) => [x + (u - 0.5) * w * (1 - 0.35 * Math.sin(v * 3.1)), 1.97 - v * h, 0.06 + 0.05 * Math.sin(u * 5 + i)], { thick: 0.03, sway: (_u, v) => [0, 0, 0.1, v * 0.5] }), 'felt', { color: C[i % 4], top: 'none' }); }
}
/** pulk: a small boat for snow */
function pulk(b: Batch, color: string): void { b.add(sheet(10, 12, (u, v) => { const z = 1.25 - v * 2.4, w = 0.42 * Math.sin(Math.min(1, v * 1.7 + 0.08) * Math.PI / 2) ** 0.7, a = (u - 0.5) * Math.PI; return [Math.sin(a) * w, 0.36 - Math.cos(a) * 0.34 + 0.34 * Math.max(0, 0.22 - v) * 4, z]; }, { thick: 0.04 }), 'wood.paint', { color, bucket: 'solid', top: 'none' }); b.add(ball(0.36, 10, 0.62).scale(1, 1, 2.1), 'canvas', { at: [0, 0.36, -0.15], color: '#8b8f6a', top: 'snow', topAmount: 0.5 }); for (const z of [-0.6, 0.1]) b.add(ring(0.36, 0.02, 12, 4, Math.PI).rot(Math.PI, 0, 0).scale(1.05, 0.7, 1), 'rope', { at: [0, 0.36, z], top: 'none' }); }

export function camp(b: Batch): void {
  LAVVOS.forEach(([x, z, yaw, k], i) => b.at(at3(x, z, -0.03), yaw, () => lavvo(b, k, i * 3 + 1))); b.at(at3(CAMPFIRE.x, CAMPFIRE.z), 0, () => fire(b));
  b.at(at3(-38.6, -47.6, -0.05), 0.2, () => rack(b, 4.4)); b.at(at3(-51.6, -31.8, -0.05), 1.3, () => rack(b, 3.4));
  b.at(at3(-41.6, -29.4), 2.3, () => pulk(b, '#c03a2c')); b.at(at3(-40.2, -28.4), 2.0, () => pulk(b, '#2f6f9e')); b.at(at3(-28.4, -39.4, -0.02), 0.6, () => sledge(b));
  b.at(at3(-37.6, -36.6), -2.3, () => watcher(b, '#2f5f9e', '#c8372b', { tilt: 0.1 })); b.at(at3(-41.8, -36), 2.0, () => watcher(b, '#a83a30', '#e0a63a', { tilt: 0.1 })); b.at(at3(-37.4, -33.0, -0.02), 0.6, () => bench(b, { kind: 'log' }));
  for (const [x, z, i] of [[-42.4, -32.6, 0], [-41.4, -31.8, 2], [-36.4, -38.6, 1]] as const) b.at(at3(x, z, -0.03), 0, () => { b.within(xform([0, 0, 0], 0, 1.45), () => dogAsleep(b, i, i * 2.1 + 0.6)); });
  firewood(b, { at: at3(-34.6, -47.4), rot: 0.2, w: 2.2, h: 1.0 }); b.at(at3(-50.2, -36.6), 0.5, () => skis(b)); b.at(at3(-28.8, -45.8), -0.3, () => skis(b, '#6d3f22'));
}
export function cabin(b: Batch): void {
  const red = '#b5382a', white = '#f2ead8';
  b.at(at3(CABIN.x, CABIN.z), CABIN.rot, () => {
    house(b, { w: 6.6, d: 4.7, h: 2.35, kind: 'plank', color: red, trim: white, foundation: 0.35, footing: 0.6, front: { door: { x: -1.6, color: '#2f5a4a', style: 'plank' }, windows: [{ x: 0.5, w: 1.0, h: 1.0 }, { x: 2.1, w: 1.0, h: 1.0 }] }, left: { windows: 1, attic: { round: true } }, right: { windows: 1 }, back: { windows: 2 }, roof: { cover: 'turf', rise: 2.0, snow: 0.6, sag: 0.05, overEave: 0.55 }, chimney: { x: 1.7, kind: 'stone' } });
    b.light([1.3, 1.5, 3.4], { color: '#ffb35c', intensity: 20, radius: 9, night: 1, flicker: 0.04, priority: 1.8 }); firewood(b, { at: [-4.3, 0, 0.2], rot: -Math.PI / 2, w: 3, h: 1.4 }); bench(b, { at: [1.3, 0, 2.9] }); for (const [x, y] of [[-2.8, 0], [-3.05, 0]]) b.at([x, y, 2.62], [-0.12, 0, 0.04], () => skis(b, x < -2.9 ? '#2f6f9e' : '#b5672c'));
    heap(b, [4.4, -0.05, -0.8], 1.3, 2.6, 0.8, 0, 3); heap(b, [0.4, -0.05, -3.2], 4.2, 1.1, 0.9, 0, 5); lantern(b, { kind: 'wall', at: [-0.65, 1.9, 2.42], glow: '#ffb35c', light: 0 }); b.at([3.4, 0, 4.2], -0.5, () => kicksled(b)); barrel(b, { at: [-3.9, 0, 2.6] });
  });
  b.at(at3(PRIVY.x, PRIVY.z), PRIVY.rot, () => { house(b, { w: 1.6, d: 1.7, h: 2.0, kind: 'plank', color: red, trim: white, front: { door: { x: 0, w: 0.9, style: 'plank', color: white } }, roof: { cover: 'plank', rise: 0.7, snow: 1 }, lights: 0 }); heap(b, [0, -0.05, -1.2], 1.3, 0.7, 0.6, 0, 9); });
  b.at(at3(49.4, -1.4), 0, () => flag(b, { h: 7.2, kind: 'pennant', color: '#c8372b' })); b.at(at3(39.4, -9.6), 0.4, () => sign(b, { kind: 'post', icon: 'moon' }));
}
export function boathouse(b: Batch): void {
  b.at(at3(BOATHOUSE.x, BOATHOUSE.z), BOATHOUSE.rot, () => { house(b, { w: 3.4, d: 4.8, h: 1.9, kind: 'plank', color: '#8a7f78', trim: '#5f5a60', ridge: 'z', foundation: 0.2, footing: 0.5, front: { door: { x: 0, w: 1.7, h: 1.7, style: 'double', color: '#5a4a44' } }, left: { windows: 1 }, right: { windows: 1 }, roof: { cover: 'turf', rise: 1.6, snow: 1 } }); lantern(b, { kind: 'wall', at: [0, 2.15, 2.5], glow: '#7dff8c', light: 0 }); b.light([0, 2.0, 3.2], { color: '#7dff8c', intensity: 13, radius: 7, night: 1, priority: 1.2 }); heap(b, [-2, -0.05, 0], 0.7, 2.4, 0.6, 0, 2); });
  // the boat nobody took in before the frost
  b.at([ROWBOAT.x, ICE_Y - 0.24, ROWBOAT.z], [0.05, ROWBOAT.yaw, 0.16], () => rowboat(b, { len: 4.4, color: '#e9e2d0', stripe: '#b5382a', oars: true })); b.at([ROWBOAT.x, ICE_Y - 0.05, ROWBOAT.z], ROWBOAT.yaw, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; heap(b, [Math.sin(a) * 0.95, 0, Math.cos(a) * 2.35], 0.7, 0.45, 0.2, a, i); } });
  b.at([HOLE.x, ICE_Y + 0.01, HOLE.z], 0.4, () => { b.within(xform([0, 0, 0], 0, 1.5), () => fishingHole(b)); }); b.at([HOLE.x + 1.6, ICE_Y, HOLE.z - 0.5], 0, () => { lantern(b, { kind: 'candle', glow: '#ffb35c', light: 0 }); b.light([0, 0.8, 0], { color: '#ffb35c', intensity: 7, radius: 5, night: 1, priority: 0.7 }); });
}
/** the round-up fence: three rails on stout posts, snow on the top one */
export function roundup(b: Batch): void {
  for (const [ax, az, bx, bz] of FENCES) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 2)), p = (t: number, y: number, side = 0): V3 => { const x = lerp(ax, bx, t), z = lerp(az, bz, t); return [x - ((bz - az) / L) * side, height(x, z) + y, z + ((bx - ax) / L) * side]; };
    for (let i = 0; i <= n; i++) b.add(cyl(0.12, 0.10, 1.75, 7), 'log.old', { at: p(i / n, -0.2), rot: [0.03 * Math.sin(i * 3 + ax), i, 0.04 * Math.cos(i * 5 + az)], top: 'snow', topAmount: 1 });
    for (const [y, d] of [[0.42, 0.13], [0.86, -0.13], [1.28, 0.13]]) for (let i = 0; i < n; i++) b.add(tube([p(i / n - 0.05, y + 0.04 * Math.sin(i * 2 + y * 5), d), p((i + 1) / n + 0.05, y - 0.04 * Math.sin(i * 3), d)], 0.062, { around: 6 }), 'log.old', { color: '#94806c', top: y > 1 ? 'snow' : 'none', topAmount: 0.9 });
    for (const t of [0, 1]) { b.add(cyl(0.15, 0.12, 0.34, 8), 'glow', { at: p(t, 1.52), color: '#d49aff', top: 'none' }); b.add(cyl(0.19, 0.06, 0.12, 8), 'iron', { at: p(t, 1.86), color: '#3a3f5c', top: 'snow', topAmount: 1 }); } }
}
/** dug into a drift by somebody who had time: an opening, and candles in the wall */
export function snowhole(b: Batch): void {
  b.at(at3(SNOWHOLE.x, SNOWHOLE.z), 0, () => {
    const dome = (r: number, k: number): void => { b.add(sheet(22, 9, (u, v) => { const a = (u - 0.5) * (TAU - 1.05) + Math.PI, e = v * Math.PI / 2, q = r * (1 + 0.05 * Math.sin(a * 3 + 1)); return [Math.sin(a) * q * Math.cos(e), -0.1 + q * k * Math.sin(e), Math.cos(a) * q * Math.cos(e)]; }, { thick: 0.22 }), 'snow', { bucket: 'solid', top: 'none' }); }; dome(2.35, 0.92);
    b.add(sheet(8, 6, (u, v) => { const a = (u - 0.5) * 1.05, r = 2.2; return [Math.sin(a) * r * 0.98, 2.1 * v, Math.cos(a) * r - 1.05 * Math.sin(v * 1.4)]; }), 'glow.fire', { color: '#ff9c48', bucket: 'solid', top: 'none' }); for (const s of [-1, 1]) b.add(tube([[s * 1.12, 0, 2.02], [s * 1.0, 1.15, 1.86], [s * 0.5, 1.82, 1.6], [0, 2.02, 1.45]], 0.24, { around: 8 }), 'snow', { top: 'none' });
    for (const [x, z] of [[-1.9, 2.4], [1.9, 2.4], [-2.7, 1.2], [2.7, 1.2]]) b.add(cyl(0.10, 0.09, 0.30, 8), 'glow', { at: [x, 0, z], color: '#ffd28a', top: 'none' }); b.light([0, 1.1, 2.9], { color: '#ffa24a', intensity: 13, radius: 7, night: 1, flicker: 0.08, priority: 1.1 }); b.at([2.9, 0, 0.4], 0.3, () => skis(b, '#c8372b')); heap(b, [-2.6, -0.05, -0.6], 1.2, 1.6, 0.7, 0, 4); heap(b, [2.4, -0.05, -1.2], 1.4, 1.2, 0.6, 0, 8);
  });
}
/** four arms, four distances, none of them short */
export function signpost(b: Batch): void {
  b.at(at3(SIGN.x, SIGN.z, -0.1), 0, () => { b.add(cyl(0.15, 0.12, 3.6, 8), 'log.old', { top: 'snow', topAmount: 1 }); const A: [number, number, string][] = [[3.1, 0.35, '#b5382a'], [2.62, 2.5, '#d9a23a'], [2.14, -1.35, '#3f7fb0'], [1.66, 4.1, '#b5382a']]; for (const [y, a, c] of A) b.at([0, y, 0], a, () => { b.add(box(0.36, 0.34, 1.35), 'wood.paint', { at: [0, 0, 0.72], scale: [0.25, 1, 1], color: c, top: 'snow', topAmount: 0.9 }); b.add(cyl(0.24, 0, 0.36, 4).rot(Math.PI / 2, 0, 0).scale(0.28, 1, 1), 'wood.paint', { at: [0, 0, 1.38], color: c, top: 'none' }); }); heap(b, [0, 0.05, 0], 0.9, 0.8, 0.32, 0.3, 6); b.add(lathe([[0, 0], [0.13, 0], [0.13, 0.2], [0, 0.26]], 8), 'glow', { at: [0, 3.6, 0], color: '#ff9ac0', top: 'none' }); b.light([0, 3.2, 0.6], { color: '#ff8ab4', intensity: 11, radius: 7, night: 1, priority: 1 }); });
}
