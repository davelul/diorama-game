/** Set dressing: puts the models of lighthouse/harbour/boats/shore/animals.ts in their places. One batch for everything, so all of it is a handful of draw calls. */
import * as THREE from 'three';
import type { Obstacle } from '@/render/water';
import { Batch, ball, box, cyl, lathe, log, ring, type V3 } from '@/kit';
import { clamp01 } from '@/core/math';
import { DECKS, HOLM, LATER, LOW_ROAD, MOLE, PLACES as P, ROCK_Y, WATER_Y, coastPoints, ground, height, roadPath, sandy } from './land';
import { brokenLight } from '@/view/hearth/beacon';
import { keeperStore } from './lighthouse';
import { LIMEWASH, barrel, bollard, crate, float, lampPost, naust, netHeap, pile, planking, pot, rorbu, washing } from './harbour';
import { faering, flag, sleeper, smack } from './boats';
import { cat, cod, puffin, seal } from './animals';
import { boulder, driftwood, rack, ropeRail, shells, skirt, wrack } from './shore';
import { OCHRE, RED, RED_OLD, WHITE, lantern } from './parts';

/** skerries: x, z, radius, centre height */
const SKERRIES: [number, number, number, number][] = [
  [24.4, 4.6, 2.1, -0.75], [26.7, 6.4, 1.25, -0.5], [22.4, 6.5, 0.95, -0.45], [14.6, 13.4, 1.35, -0.6], [16.4, 14.3, 0.8, -0.35], [5.4, 19.8, 1.5, -0.55], [7.2, 21.0, 0.95, -0.35], [3.6, 21.4, 0.7, -0.2], [27.6, -7.2, 1.3, -0.4], [28.2, -4.9, 0.85, -0.3], [11.9, -21.4, 0.9, -0.2],
  [25.2, 11.6, 2.0, -0.75], [22.4, 11.0, 1.0, -0.45], [26.9, 14.9, 1.3, -0.5],   // what the wreck ran into (keep them last: birds sit on the first ones by number)
];
/** what floats: position, heading, and how long a piece of sea it rides on */
export const BOATS = [{ name: 'smack', x: -11.95, z: 18.4, yaw: 0.02, span: 1.6 }, { name: 'gig', x: -21.35, z: 14.4, yaw: 3.05, span: 1.0 }, { name: 'nap', x: -19.6, z: 19.2, yaw: 0.55, span: 1.0 }, { name: 'buoy', x: 18.6, z: 10.4, yaw: 0, span: 0.5 }];

/** the broken light on its rock (the Hearth burns in it, see art.ts), the keeper's store, and the road's end */
export function headland(b: Batch): void {
  b.at([P.lighthouse.x, ROCK_Y, P.lighthouse.z], P.lighthouse.rot, () => brokenLight(b));
  b.at([P.keeper.x, ground(P.keeper.x, P.keeper.z), P.keeper.z], P.keeper.rot, () => keeperStore(b, P.keeper.hx, P.keeper.hz));
  const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z]; barrel(b, at(23.4, -10.6)); barrel(b, at(22.9, -11.2), 0.85, '#6f7f7a'); crate(b, at(22.5, -12.2), 0.7);
}
/** three rorbuer, boardwalk, jetty, boathouse, quay, breakwater */
export function village(b: Batch): void {
  const R = b.rng, at = (x: number, z: number, y = 0): V3 => [x, height(x, z) + y, z], spec = [{ color: RED, cover: 'slate', roof: '#5a6570', bareBack: true }, { color: OCHRE, cover: 'turf', roof: '#76854a' }, { color: RED, cover: 'slate', roof: '#626a70' }] as const;
  P.rorbuer.forEach((p, i) => b.at([p.x, 0, p.z], p.rot, () => rorbu(b, { w: p.hx * 2, d: p.hz * 2, ...spec[i] })));
  b.at([P.house.x, ground(P.house.x, P.house.z), P.house.z], P.house.rot, () => { b.add(box(P.house.hx * 2 + 0.1, 0.7, P.house.hz * 2 + 0.1, { bevel: 0.05 }), 'wall.rubble', { at: [0, 0.02, 0], color: '#a39d94' }); rorbu(b, { w: P.house.hx * 2, d: P.house.hz * 2, h: 2.5, rise: 1.75, floor: 0.4, legs: 0, color: LIMEWASH, trim: '#5f7f78', cover: 'slate', roof: '#4e565f' }); });
  b.at([P.barn.x, ground(P.barn.x, P.barn.z), P.barn.z], P.barn.rot, () => rorbu(b, { w: P.barn.hx * 2, d: P.barn.hz * 2, h: 1.75, rise: 1.25, floor: 0.18, legs: 0, color: RED_OLD, cover: 'turf', roof: '#7a8450', chimney: 0 }));
  // decks and their piles
  for (const k of DECKS) b.at([k.x, 0, k.z], k.rot, () => { const turn = k.hx > k.hz, w = turn ? k.hz * 2 : k.hx * 2, l = turn ? k.hx * 2 : k.hz * 2; b.at([0, 0, 0], turn ? Math.PI / 2 : 0, () => { planking(b, w, l, k.y); const n = Math.max(2, Math.round(l / 2.1)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const z = (i / n - 0.5) * (l - 0.4), tall = (i + (s > 0 ? 1 : 0)) % 3 === 0; pile(b, s * (w / 2 - 0.06), z, -2.5, k.y + (tall ? 0.55 : 0.1), 0.115); } }); });
  // jetty: bollards, a ladder, lamps, a morning's work
  for (const [x, z] of [[-13.4, 15.6], [-13.4, 19.6], [-16.9, 21.2]]) bollard(b, [x, 0.95, z]); lampPost(b, [-14.95, 0.95, 18.6], -Math.PI / 2 + 0.2); lampPost(b, [-22.75, 0.95, 11.5], Math.PI / 2); lampPost(b, [-22.75, 0.95, 17.4], Math.PI / 2);
  for (const s of [-0.2, 0.2]) b.add(cyl(0.03, 0.03, 2.4, 6), 'iron.rusty', { at: [-13.2, -1.2, 17 + s] }); for (let i = 0; i < 7; i++) b.add(cyl(0.02, 0.02, 0.42, 5), 'iron.rusty', { at: [-13.2, -0.9 + i * 0.3, 16.79], rot: [Math.PI / 2, 0, 0] });
  crate(b, [-16.6, 0.95, 22.4], 0.2, { fish: true }); crate(b, [-15.7, 0.95, 22.45], -0.15, { color: '#4f7d84' }); crate(b, [-15.9, 1.29, 22.42], 0.3, { fish: true }); netHeap(b, [-14.0, 0.95, 22.3], 0.62); barrel(b, [-22.9, 0.95, 9.0]); pot(b, [-22.85, 0.95, 15.2], 1.5); pot(b, [-22.8, 1.44, 15.25], 1.35); pot(b, [-22.85, 0.95, 16.0], 1.65); netHeap(b, [-22.85, 0.95, 21.2], 0.5, '#8a5a3a');
  // quay: big edge stones, gear
  for (const q of coastPoints(0.95)) { if (q.x < -21 || q.x > -10.4 || q.z < 8) continue; const x = q.x - q.nx * 0.5, z = q.z - q.nz * 0.5; b.add(box(R.range(0.85, 0.98), 0.5, 0.62, { bevel: 0.05, wobble: 0.03, rng: R }), 'granite', { at: [x, Math.max(ground(x, z), 0.75) - 0.12, z], rot: Math.atan2(q.nx, q.nz) + R.range(-0.04, 0.04), jitter: 0.05, color: '#b8b2aa' }); }
  barrel(b, at(-19.6, 9.9)); barrel(b, at(-19.0, 9.4), 0.9, '#7d5b3c'); pot(b, at(-14.6, 11.9), 0.4); netHeap(b, at(-12.4, 12.2), 0.8); for (const [x, z, r] of [[-11.6, 12.5, 0.2], [-13.2, 11.7, 0.16], [-20.2, 10.2, 0.2], [-20.0, 10.5, 0.13]]) float(b, at(x, z, r * 0.9), r); lampPost(b, at(-13.0, 11.2), 2.4); lampPost(b, at(-6.7, 12.9), 0.4, 2.0);
  // boathouse with a gig half out on its rollers
  b.at([P.naust.x, ground(P.naust.x, P.naust.z), P.naust.z], P.naust.rot, () => { naust(b, P.naust.hx, P.naust.hz); b.at([0.1, 0.34, 1.15], [0.03, Math.PI, 0.09], () => faering(b, ['#6d5136', '#6d5136', '#86684a', '#e6dfcf'], { oars: false })); for (let i = 0; i < 5; i++) b.add(log(1.5, 0.07), 'log.old', { at: [0, 0.06, 0.5 + i * 0.75], rot: 0.05 * (i % 2 ? 1 : -1) }); });
  // breakwater of tipped blocks and its little light
  const [a, c] = MOLE, dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L; for (let i = 0; i < 74; i++) { const t = R.next() * 1.02, s = R.range(-1.9, 1.9), x = a[0] + dx * t + nx * s, z = a[1] + dz * t + nz * s, k = R.range(0.5, 1.0); b.add(boulder(k * 0.66, 'mole' + i, { flat: 0.78, long: R.range(1.05, 1.4), cuts: 14, detail: 3, wet: 0.25 - ground(x, z) }), 'granite', { at: [x, ground(x, z) + k * 0.06, z], rot: [0, R.range(0, 6), 0], jitter: 0.05, color: '#b4b0ae' }); }
  b.at([c[0] + 0.3, 0.85, c[1] - 0.25], 0, () => { b.add(lathe([[0, 0], [0.42, 0], [0.36, 0.3], [0.2, 0.42], [0.15, 1.5], [0.2, 1.55], [0.2, 1.62], [0, 1.62]], 14), 'enamel', { color: '#2f7a55' }); b.add(lathe([[0.1, 1.62], [0.13, 1.76], [0.1, 1.9]], 12), 'glow', { color: '#4dffa0' }); b.add(lathe([[0.15, 1.9], [0.17, 1.93], [0, 2.05]], 12), 'enamel', { color: '#2f7a55' }); b.light([0, 1.8, 0], { color: '#46f09a', intensity: 9, radius: 6, night: 1 }); b.anchor('perch', [0, 2.05, 0]); });
  // the flag, the washing, the woodpile
  const f = at(-1.6, -17.8); b.at(f, 0, () => { b.add(log(5.4, 0.06, 0.035), 'wood.paint.new', { at: [0, 2.7, 0], rot: [0, 0, Math.PI / 2], color: WHITE }); b.add(ball(0.075, 10), 'gold', { at: [0, 5.44, 0] }); flag(b, [0.03, 5.25, 0], -0.5, 1.35); }); washing(b, at(-2.9, -16.5, 1.95), at(2.7, -16.1, 1.95));
  for (let i = 0; i < 22; i++) { const r = Math.floor(i / 6); b.add(log(0.5, 0.075), 'birch', { at: at(-2.35 + (i % 6) * 0.155 + (r % 2) * 0.07, -21.3, 0.08 + r * 0.14), rot: Math.PI / 2 }); }
}
/** rocks, skerries, wrack, driftwood, racks, the cat */
export function shoreline(b: Batch, obstacles: Obstacle[]): V3[] {
  const R = b.rng, M = new THREE.Matrix4(), weed: THREE.Matrix4[] = [], tops: V3[] = [];
  SKERRIES.forEach(([x, z, r, y], i) => { const g = boulder(r, 'skerry' + i, { flat: 0.72, wet: -y + 0.22 }); M.makeTranslation(x, y, z); b.add(g, 'rock', { m: M, color: i % 3 ? '#aaa7a8' : '#b8b0a6', jitter: 0.03 }); skirt(g, M, -y, Math.round(r * 12), R, weed); let top = 0; for (let k = 1; k < g.p.length; k += 3) top = Math.max(top, g.p[k]); tops.push([x, y + top, z]); obstacles.push({ x, z, r: r * 0.95, top: y + top * 0.8 }); });
  // boulders along the rocky coast, half in, half out
  for (const q of coastPoints(1.15)) { const s = sandy(q.x, q.z); if (R.next() < s * 1.15 || (q.x > -21.5 && q.x < -10 && q.z > 8) || Math.abs(q.x) > 28.6 || q.z < -25 || q.z > 24.5) continue; for (let k = 0; k < 2; k++) { const o = R.range(-0.9, 0.55), x = q.x + q.nx * o + R.range(-0.4, 0.4), z = q.z + q.nz * o + R.range(-0.4, 0.4), r = R.range(0.35, 0.85) * (k ? 0.6 : 1), y = ground(x, z) + r * 0.12; if (Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5)) > 1.15) continue; const g = boulder(r, x * 7 + z * 13 + k, { wet: 0.2 - y }); M.makeRotationY(0).setPosition(x, y, z); b.add(g, 'rock', { m: M, color: '#b0adac', jitter: 0.05, top: y + r * 0.5 > 0.7 ? 'moss' : 'none', topAmount: 0.35 }); if (y - r * 0.6 < 0 && y + r * 0.6 > 0) skirt(g, M, -y, Math.round(r * 8), R, weed); } }
  b.instanced(weed, (q) => wrack(q), { ground: null, castShadow: false });
  // a table of rock round the holm, so the plot stands on stone and not on a cake
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 + R.range(-0.1, 0.1), d = R.range(2.15, 2.45), x = HOLM.x + Math.sin(a) * d, z = HOLM.z + Math.cos(a) * d, r = R.range(0.62, 0.95), y = 0.42 + R.range(-0.12, 0.05); const g = boulder(r, 'holm' + i, { flat: 0.8, wet: 0.3 - y }); M.makeRotationY(a).setPosition(x, y, z); b.add(g, 'rock', { m: M, color: '#b4afa8', jitter: 0.04, top: 'moss', topAmount: 0.25 }); }
  // tideline: driftwood, shells, dried wrack
  driftwood(b, [6.9, ground(6.9, 7.2) + 0.08, 7.2], 0.75, 2.3, 0.13); driftwood(b, [10.4, ground(10.4, -1.2) + 0.06, -1.2], 1.3, 1.7, 0.1); driftwood(b, [4.6, ground(4.6, 10.4) + 0.05, 10.4], 0.5, 1.3, 0.075);
  shells(b, (r) => { const q = r.pick(COAST_SAND); const o = r.range(-3.2, -0.7), x = q.x + q.nx * o + r.range(-0.5, 0.5), z = q.z + q.nz * o + r.range(-0.5, 0.5); return [x, ground(x, z) + 0.05, z]; }, 60);
  const dry: { at: V3; rot: V3; scale: number }[] = []; for (const [i, q] of COAST_SAND.entries()) if (i % 3 === 0) { const o = -2.35 + 0.5 * Math.sin(q.x * 1.7 + q.z) + R.range(-0.2, 0.2), x = q.x + q.nx * o + R.range(-0.4, 0.4), z = q.z + q.nz * o + R.range(-0.4, 0.4); if (Math.hypot(x - 8.5, z - 4.4) > 3) dry.push({ at: [x, ground(x, z) + 0.06, z], rot: [-1.45, R.range(0, 6.28), 0], scale: R.range(0.8, 1.2) }); } b.instanced(dry, (q) => wrack(q, 0.4, ['#8f8250', '#a8965c', '#7c7a4a']), { ground: null, castShadow: false });
  P.racks.forEach((r, i) => b.at([r.x, ground(r.x, r.z), r.z], r.rot, () => rack(b, r.hx * 2 - 0.5, i ? { rows: 2, h: 1.9 } : { rows: 3 })));
  const c: V3 = [-1.25, ground(-1.25, 15.9), 15.9]; crate(b, c, 0.3, { w: 0.6, d: 0.5, h: 0.4 }); b.add(box(0.62, 0.04, 0.54), 'wood.rough', { at: [c[0], c[1] + 0.4, c[2]], rot: 0.3 }); b.at([c[0], c[1] + 0.42, c[2]], 2.0, () => cat(b));
  // a small committee of puffins on the big skerry
  const [px, py, pz] = tops[0]; for (const [dx, dz, r] of [[-0.55, 0.35, 0.3], [-0.2, 0.62, -0.2], [0.3, 0.45, 2.4]]) b.at([px + dx, py - 0.17, pz + dz], r, () => puffin(b));
  return tops;
}
const COAST_SAND = coastPoints(0.6).filter((q) => sandy(q.x, q.z) > 0.75 && q.z > -5);

/** the road, set out with what the tide brought */
export function edging(b: Batch): void {
  const R = b.rng, rail: V3[] = [], logs: { at: V3; rot: V3; scale: V3 }[] = [];
  const side = (s: number, o: number): V3 => { const q = roadPath.at(s), x = q.x + q.tz * o, z = q.z - q.tx * o; return [x, ground(x, z), z]; };
  const sea = inlandSide(76 + LATER); for (let s = 73 + LATER; s <= 90.5 + LATER; s += 2.15) rail.push(side(s, sea * 1.8)); ropeRail(b, rail);
  for (let s = 5.6; s < 96 + LATER; s += 1.75) for (const o of [-1, 1]) { if (R.next() < 0.36 || (o === sea && s > LOW_ROAD.from && s < LOW_ROAD.to + 1)) continue; const p = side(s, o * (1.68 + R.range(0, 0.14))), q = roadPath.at(s), e = side(s + 0.7, o * 1.7), f = side(s - 0.7, o * 1.7); logs.push({ at: [p[0], p[1] + 0.05, p[2]], rot: [0, Math.atan2(-q.tz, q.tx) + R.range(-0.09, 0.09), Math.atan2(e[1] - f[1], 1.4)], scale: [R.range(0.75, 1.1), R.range(0.8, 1.25), R.range(0.8, 1.25)] }); }
  b.instanced(logs, (q) => q.add(log(1.5, 0.095, 0.07, { wob: 0.05, seg: 6 }), 'wood.drift'), { ground: null });
}
const inlandSide = (s: number): number => { const q = roadPath.at(s); return ground(q.x + q.tz * 3, q.z - q.tx * 3) < ground(q.x - q.tz * 3, q.z + q.tx * 3) ? 1 : -1; };

/** boats and the bell buoy: own pivots, moved by the water */
export function afloat(b: Batch): void {
  const make: Record<string, (q: Batch) => void> = {
    smack, gig: (q) => faering(q, ['#3a8a7c', '#3a8a7c', '#fdf5e6', '#d63c2a'], { load: true }), nap: (q) => { faering(q, ['#f0a638', '#f0a638', '#f0a638', '#fdf5e6'], { oars: false }); sleeper(q); },
    buoy: (q) => { q.add(lathe([[0, -0.5], [0.4, -0.45], [0.62, -0.1], [0.6, 0.2], [0.42, 0.34], [0, 0.34]], 20), 'enamel.worn', { color: RED }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.4; q.add(log(1.35, 0.03, 0.025), 'iron.rusty', { at: [Math.sin(a) * 0.21, 0.95, Math.cos(a) * 0.21], rot: [0, a - Math.PI / 2, Math.PI / 2 + 0.17], color: RED }); } for (const y of [0.75, 1.25]) q.add(ring(0.33 - y * 0.12, 0.02, 14, 5), 'iron.rusty', { at: [0, y, 0], color: RED }); q.node('clapper', [0, 1.2, 0], 0, (k) => k.add(lathe([[0.17, -0.3], [0.15, -0.26], [0.1, -0.1], [0.05, -0.02], [0, 0]], 14), 'brass'), (o, t) => { o.rotation.set(0.3 * Math.sin(t * 2.1), 0, 0.3 * Math.sin(t * 1.7 + 1)); }); lantern(q, [0, 1.95, 0], { s: 0.8, color: '#ff5a3a', power: 9, radius: 6 }); q.add(cyl(0.05, 0.05, 0.12, 8), 'iron', { at: [0, 1.62, 0] }); },
  };
  for (const s of BOATS) b.node(s.name, [s.x, WATER_Y, s.z], s.yaw, make[s.name]);
  b.node('seal', [20.6, -2, 14.6], -0.5, seal); b.node('cod', [-18.6, -3, 23.2], 0.9, cod);
}
