/**
 * 1 · Lighthouse Cove — the diorama. Each craft lives in its own file; this one lays the table and keeps things moving.
 *   land.ts shape of the ground and where things stand · light.ts the day · lighthouse/harbour/boats/shore.ts models · air.ts smoke, beam, gulls
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createWater, type Obstacle } from '@/render/water';
import { buildTerrain, mask as m, scatter, type Mask, type Terrain } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildGrass } from '@/kit/grass';
import { plant } from '@/kit/flora';
import { Batch, ball, box, cyl, lathe, log, ring, stone, type V3 } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { DECKS, HOLM, LAMP, MOLE, PLACES as P, ROCK_Y, WATER_Y, coastPoints, ground, height, plots, roadPath, sandy } from './land';
import { DAYLIGHT } from './light';
import { FLAME, keeperStore, lighthouse } from './lighthouse';
import { LIMEWASH, barrel, bollard, crate, float, lampPost, naust, netHeap, pile, planking, pot, rorbu, washing } from './harbour';
import { faering, flag, sleeper, smack } from './boats';
import { cat, cod, puffin, seal } from './animals';
import { boulder, driftwood, rack, ropeRail, shells, skirt, wrack } from './shore';
import { Beam, Gulls, mistBank, smoke } from './air';
import { OCHRE, RED, RED_OLD, WHITE, lantern } from './parts';

/** skerries: x, z, radius, centre height */
const SKERRIES: [number, number, number, number][] = [
  [24.4, 4.6, 2.1, -0.75], [26.7, 6.4, 1.25, -0.5], [22.4, 6.5, 0.95, -0.45], [14.6, 13.4, 1.35, -0.6], [16.4, 14.3, 0.8, -0.35], [5.4, 19.8, 1.5, -0.55], [7.2, 21.0, 0.95, -0.35], [3.6, 21.4, 0.7, -0.2], [27.6, -7.2, 1.3, -0.4], [28.2, -4.9, 0.85, -0.3], [11.9, -21.4, 0.9, -0.2],
];
const BOATS = [{ name: 'smack', x: -11.95, z: 18.4, yaw: 0.02, span: 1.6 }, { name: 'gig', x: -21.35, z: 14.4, yaw: 3.05, span: 1.0 }, { name: 'nap', x: -19.6, z: 19.2, yaw: 0.55, span: 1.0 }, { name: 'buoy', x: 18.6, z: 10.4, yaw: 0, span: 0.5 }];

function layGround(engine: Parameters<ArtBuilder>[0]['engine'], def: Parameters<ArtBuilder>[0]['def']): Terrain {
  const sand: Mask = (x, z) => sandy(x, z), rocky: Mask = (x, z) => 1 - sandy(x, z);
  // Few, large, quiet shapes: turf, one rock spine, sand. Everything lively (heather, shells, stones) sits at the borders between them.
  const spine: Mask = m.all(m.patches(0.085, 0.17, 0.045, 8), m.above(1.2)), holm = m.disc(HOLM.x, HOLM.z, 3.1, 0.3);
  return buildTerrain(engine, def, { ground, layers: [
    { tex: 'grass', tint: '#cfd8b0', bump: 0.6 },
    { tex: 'dryGrass', tint: '#b9cdb6', bump: 0.6, mask: m.patches(0.055, 0.3, 0.22) },
    { tex: 'gravel', tint: '#f0eadd', mask: m.any(m.times(m.nearRoad(0.12, 0.3), 0.85), ...[P.house, P.barn, P.naust, P.keeper].map((p) => m.disc(p.x, p.z, 2.9, 0.8)), m.alongLine([[-21, 8.6], [-17, 11.2], [-12, 12.4]], 1.3, 0.7)) },
    { tex: 'rock', tint: '#ecedec', scale: 1.35, bump: 0.8, mask: m.any(m.onSlope(0.6, 0.95), m.all(rocky, m.shore(-9, 0.8, 0.35)), m.all(spine, m.not(m.nearRoad(0.7, 0.5))), holm, m.disc(P.lighthouse.x, P.lighthouse.z, 3.6, 0.8)) },
    { tex: 'pebbles', mask: m.all(m.shore(-0.7, 0.55, 0.25), m.patches(0.3, 0.4, 0.1, 5), m.not(holm)) },
    { tex: 'snow', mask: m.all(m.above(6.6, 1.2), m.patches(0.34, 0.42, 0.06, 11), m.not(m.onSlope(1.5, 2.2))) },          // last winter, still hiding in the gullies
    { tex: 'sand', tint: '#f4f2ea', mask: m.any(m.all(sand, m.shore(-9, 0.95, 0.3), m.onFlat(0.7, 1.1)), m.shore(-9, -1.7, 0.4)) },
    { tex: 'wetSand', mask: m.all(sand, m.shore(-9, 0.1, 0.12), m.onFlat(0.7, 1.1)) },
  ], road: { tex: 'road', color: '#dcd3c0', scale: 0.7, bump: 0.45, rut: 0.35, wobble: 0.45, soft: 0.3 }, plot: { tex: 'road', color: '#a39882', scale: 0.7, bump: 0.6 }, macro: { a: '#fbf4e4', b: '#d6e2da', amount: 0.55 } });
}

/** the lighthouse on its rock, the keeper's store, and the road's end */
function headland(b: Batch): void {
  b.at([P.lighthouse.x, ROCK_Y, P.lighthouse.z], P.lighthouse.rot, () => lighthouse(b));
  b.at([P.keeper.x, ground(P.keeper.x, P.keeper.z), P.keeper.z], P.keeper.rot, () => keeperStore(b, P.keeper.hx, P.keeper.hz));
  const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z]; barrel(b, at(23.4, -10.6)); barrel(b, at(22.9, -11.2), 0.85, '#6f7f7a'); crate(b, at(26.2, -9.4), 0.7);
}
/** three rorbuer, boardwalk, jetty, boathouse, quay, breakwater */
function village(b: Batch): void {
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
  for (const q of coastPoints(0.95)) { if (q.x < -21 || q.x > -10.4 || q.z < 8) continue; const x = q.x - q.nx * 0.5, z = q.z - q.nz * 0.5; b.add(box(R.range(0.85, 0.98), 0.5, 0.62, { bevel: 0.05, wobble: 0.03, rng: R }), 'granite', { at: [x, Math.max(ground(x, z), 0.75) - 0.12, z], rot: Math.atan2(q.nx, q.nz) + R.range(-0.04, 0.04), jitter: 0.12, color: '#9b978f' }); }
  barrel(b, at(-19.6, 9.9)); barrel(b, at(-19.0, 9.4), 0.9, '#7d5b3c'); pot(b, at(-14.6, 11.9), 0.4); netHeap(b, at(-12.4, 12.2), 0.8); for (const [x, z, r] of [[-11.6, 12.5, 0.2], [-13.2, 11.7, 0.16], [-20.2, 10.2, 0.2], [-20.0, 10.5, 0.13]]) float(b, at(x, z, r * 0.9), r); lampPost(b, at(-13.0, 11.2), 2.4); lampPost(b, at(-6.7, 12.9), 0.4, 2.0);
  // boathouse with a gig half out on its rollers
  b.at([P.naust.x, ground(P.naust.x, P.naust.z), P.naust.z], P.naust.rot, () => { naust(b, P.naust.hx, P.naust.hz); b.at([0.1, 0.34, 1.15], [0.03, Math.PI, 0.09], () => faering(b, ['#6d5136', '#6d5136', '#86684a', '#e6dfcf'], { oars: false })); for (let i = 0; i < 5; i++) b.add(log(1.5, 0.07), 'log.old', { at: [0, 0.06, 0.5 + i * 0.75], rot: 0.05 * (i % 2 ? 1 : -1) }); });
  // breakwater of tipped blocks and its little light
  const [a, c] = MOLE, dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L; for (let i = 0; i < 74; i++) { const t = R.next() * 1.02, s = R.range(-1.9, 1.9), x = a[0] + dx * t + nx * s, z = a[1] + dz * t + nz * s, k = R.range(0.5, 1.0); b.add(stone(k * 1.25, k * 0.8, k, { rng: R, round: 0.12, rough: 0.07, detail: 2, cuts: 4 }).paint((_x, y) => { const w = clamp01((0.35 - (y + ground(x, z))) * 2); return [1 - 0.6 * w, 1 - 0.55 * w, 1 - 0.6 * w]; }), 'granite', { at: [x, ground(x, z) + k * 0.06, z], rot: [R.range(-0.3, 0.3), R.range(0, 6), R.range(-0.3, 0.3)], jitter: 0.16, color: '#94908a' }); }
  b.at([c[0] + 0.3, 0.85, c[1] - 0.25], 0, () => { b.add(lathe([[0, 0], [0.42, 0], [0.36, 0.3], [0.2, 0.42], [0.15, 1.5], [0.2, 1.55], [0.2, 1.62], [0, 1.62]], 14), 'enamel', { color: '#2f7a55' }); b.add(lathe([[0.1, 1.62], [0.13, 1.76], [0.1, 1.9]], 12), 'glow', { color: '#4dffa0' }); b.add(lathe([[0.15, 1.9], [0.17, 1.93], [0, 2.05]], 12), 'enamel', { color: '#2f7a55' }); b.light([0, 1.8, 0], { color: '#46f09a', intensity: 9, radius: 6, night: 1 }); b.anchor('perch', [0, 2.05, 0]); });
  // the flag, the washing, the woodpile
  const f = at(-1.6, -17.8); b.at(f, 0, () => { b.add(log(5.4, 0.06, 0.035), 'wood.paint.new', { at: [0, 2.7, 0], rot: [0, 0, Math.PI / 2], color: WHITE }); b.add(ball(0.075, 10), 'gold', { at: [0, 5.44, 0] }); flag(b, [0.03, 5.25, 0], -0.5, 1.35); }); washing(b, at(4.6, -18.6, 1.75), at(8.1, -17.5, 1.75));
  for (let i = 0; i < 22; i++) { const r = Math.floor(i / 6); b.add(log(0.5, 0.075), 'birch', { at: at(-2.35 + (i % 6) * 0.155 + (r % 2) * 0.07, -21.3, 0.08 + r * 0.14), rot: Math.PI / 2 }); }
}
/** rocks, skerries, wrack, driftwood, racks, the cat */
function shoreline(b: Batch, obstacles: Obstacle[]): V3[] {
  const R = b.rng, M = new THREE.Matrix4(), weed: THREE.Matrix4[] = [], tops: V3[] = [];
  SKERRIES.forEach(([x, z, r, y], i) => { const g = boulder(r, 'skerry' + i, { flat: 0.72, wet: -y + 0.22 }); M.makeTranslation(x, y, z); b.add(g, 'rock', { m: M, color: i % 3 ? '#8f8c88' : '#9a938a', jitter: 0.05 }); skirt(g, M, -y, Math.round(r * 12), R, weed); let top = 0; for (let k = 1; k < g.p.length; k += 3) top = Math.max(top, g.p[k]); tops.push([x, y + top, z]); obstacles.push({ x, z, r: r * 0.95, top: y + top * 0.8 }); });
  // boulders along the rocky coast, half in, half out
  for (const q of coastPoints(1.15)) { const s = sandy(q.x, q.z); if (R.next() < s * 1.15 || (q.x > -21.5 && q.x < -10 && q.z > 8) || Math.abs(q.x) > 28.6 || q.z < -25 || q.z > 24.5) continue; for (let k = 0; k < 2; k++) { const o = R.range(-0.9, 0.55), x = q.x + q.nx * o + R.range(-0.4, 0.4), z = q.z + q.nz * o + R.range(-0.4, 0.4), r = R.range(0.35, 0.85) * (k ? 0.6 : 1), y = ground(x, z) + r * 0.12; if (Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5)) > 1.15) continue; const g = boulder(r, x * 7 + z * 13 + k, { wet: 0.2 - y }); M.makeRotationY(0).setPosition(x, y, z); b.add(g, 'rock', { m: M, color: '#928f8a', jitter: 0.09, top: y + r * 0.5 > 0.7 ? 'moss' : 'none', topAmount: 0.35 }); if (y - r * 0.6 < 0 && y + r * 0.6 > 0) skirt(g, M, -y, Math.round(r * 8), R, weed); } }
  b.instanced(weed, (q) => wrack(q), { ground: null, castShadow: false });
  // a table of rock round the holm, so the plot stands on stone and not on a cake
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 + R.range(-0.1, 0.1), d = R.range(2.15, 2.45), x = HOLM.x + Math.sin(a) * d, z = HOLM.z + Math.cos(a) * d, r = R.range(0.62, 0.95), y = 0.42 + R.range(-0.12, 0.05); const g = boulder(r, 'holm' + i, { flat: 0.8, wet: 0.3 - y }); M.makeRotationY(a).setPosition(x, y, z); b.add(g, 'rock', { m: M, color: '#969189', jitter: 0.06, top: 'moss', topAmount: 0.25 }); }
  // tideline: driftwood, shells, dried wrack
  driftwood(b, [6.9, ground(6.9, 7.2) + 0.08, 7.2], 0.75, 2.3, 0.13); driftwood(b, [10.4, ground(10.4, -1.2) + 0.06, -1.2], 1.3, 1.7, 0.1); driftwood(b, [4.6, ground(4.6, 10.4) + 0.05, 10.4], 0.5, 1.3, 0.075);
  shells(b, (r) => { const q = r.pick(COAST_SAND); const o = r.range(-3.2, -0.7), x = q.x + q.nx * o + r.range(-0.5, 0.5), z = q.z + q.nz * o + r.range(-0.5, 0.5); return [x, ground(x, z) + 0.05, z]; }, 130);
  const dry: { at: V3; rot: V3; scale: number }[] = []; for (const q of COAST_SAND) for (let k = 0; k < 3; k++) { const o = -2.35 + 0.5 * Math.sin(q.x * 1.7 + q.z) + R.range(-0.2, 0.2), x = q.x + q.nx * o + R.range(-0.4, 0.4), z = q.z + q.nz * o + R.range(-0.4, 0.4); if (Math.hypot(x - 8.5, z - 4.4) > 3) dry.push({ at: [x, ground(x, z) + 0.06, z], rot: [-1.45, R.range(0, 6.28), 0], scale: R.range(0.5, 0.9) }); } b.instanced(dry, (q) => wrack(q, 0.4), { ground: null, castShadow: false });
  P.racks.forEach((r, i) => b.at([r.x, ground(r.x, r.z), r.z], r.rot, () => rack(b, r.hx * 2 - 0.5, i ? { rows: 2, h: 1.9 } : { rows: 3 })));
  const c: V3 = [-1.25, ground(-1.25, 15.9), 15.9]; crate(b, c, 0.3, { w: 0.6, d: 0.5, h: 0.4 }); b.add(box(0.62, 0.04, 0.54), 'wood.rough', { at: [c[0], c[1] + 0.4, c[2]], rot: 0.3 }); b.at([c[0], c[1] + 0.42, c[2]], 2.0, () => cat(b));
  // a small committee of puffins on the big skerry
  const [px, py, pz] = tops[0]; for (const [dx, dz, r] of [[-0.55, 0.35, 0.3], [-0.2, 0.62, -0.2], [0.3, 0.45, 2.4]]) b.at([px + dx, py - 0.17, pz + dz], r, () => puffin(b));
  return tops;
}
const COAST_SAND = coastPoints(0.6).filter((q) => sandy(q.x, q.z) > 0.75 && q.z > -5);

/** the road and the building sites, set out with what the tide brought */
function edging(b: Batch): void {
  const R = b.rng, rail: V3[] = [], logs: { at: V3; rot: V3; scale: V3 }[] = [], ring: { at: V3; rot: number; scale: V3 }[] = [];
  const side = (s: number, o: number): V3 => { const q = roadPath.at(s), x = q.x + q.tz * o, z = q.z - q.tx * o; return [x, ground(x, z), z]; };
  const sea = inlandSide(76); for (let s = 73; s <= 90.5; s += 2.15) rail.push(side(s, sea * 1.8)); ropeRail(b, rail);
  for (let s = 3; s < 96; s += 1.75) for (const o of [-1, 1]) { if (R.next() < 0.36 || (o === sea && s > 71 && s < 92)) continue; const p = side(s, o * (1.68 + R.range(0, 0.14))), q = roadPath.at(s), e = side(s + 0.7, o * 1.7), f = side(s - 0.7, o * 1.7); logs.push({ at: [p[0], p[1] + 0.05, p[2]], rot: [0, Math.atan2(-q.tz, q.tx) + R.range(-0.09, 0.09), Math.atan2(e[1] - f[1], 1.4)], scale: [R.range(0.75, 1.1), R.range(0.8, 1.25), R.range(0.8, 1.25)] }); }
  b.instanced(logs, (q) => q.add(log(1.5, 0.095, 0.07, { wob: 0.05, seg: 6 }), 'wood.drift'), { ground: null });
  for (const p of plots) if (p.kind === 'std') for (let i = 0, n = 15; i < n; i++) { if (R.chance(0.12)) continue; const a = (i / n) * 6.283 + R.range(-0.08, 0.08), d = 1.52 + R.range(-0.05, 0.08), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; ring.push({ at: [x, ground(x, z) + 0.03, z], rot: R.range(0, 6.28), scale: [R.range(0.7, 1.35), R.range(0.6, 1.1), R.range(0.7, 1.2)] }); }
  b.instanced(ring, (q) => q.add(boulder(0.16, 5, { detail: 1 }), 'rock', { color: '#b7b2a8' }), { ground: null });
}
const inlandSide = (s: number): number => { const q = roadPath.at(s); return ground(q.x + q.tz * 3, q.z - q.tx * 3) < ground(q.x - q.tz * 3, q.z + q.tx * 3) ? 1 : -1; };
/** lean a planting downwind (toward −X −Z, as the sea wind blows), roots stay put */
function windbent(g: THREE.Group, angle: number): THREE.Group {
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), L = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-0.57, 0, 0.82), angle);
  g.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh) return; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); M.decompose(P, Q, S); im.setMatrixAt(i, M.compose(P, Q.premultiply(L), S)); } im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }); return g;
}

/** boats and the bell buoy: own pivots, moved by the water */
function afloat(b: Batch): void {
  const make: Record<string, (q: Batch) => void> = {
    smack, gig: (q) => faering(q, ['#2f5d57', '#2f5d57', '#e9e4d6', '#b8402e'], { load: true }), nap: (q) => { faering(q, ['#c98a2c', '#c98a2c', '#c98a2c', '#e9e4d6'], { oars: false }); sleeper(q); },
    buoy: (q) => { q.add(lathe([[0, -0.5], [0.4, -0.45], [0.62, -0.1], [0.6, 0.2], [0.42, 0.34], [0, 0.34]], 20), 'enamel.worn', { color: RED }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.4; q.add(log(1.35, 0.03, 0.025), 'iron.rusty', { at: [Math.sin(a) * 0.21, 0.95, Math.cos(a) * 0.21], rot: [0, a - Math.PI / 2, Math.PI / 2 + 0.17], color: RED }); } for (const y of [0.75, 1.25]) q.add(ring(0.33 - y * 0.12, 0.02, 14, 5), 'iron.rusty', { at: [0, y, 0], color: RED }); q.node('clapper', [0, 1.2, 0], 0, (k) => k.add(lathe([[0.17, -0.3], [0.15, -0.26], [0.1, -0.1], [0.05, -0.02], [0, 0]], 14), 'brass'), (o, t) => { o.rotation.set(0.3 * Math.sin(t * 2.1), 0, 0.3 * Math.sin(t * 1.7 + 1)); }); lantern(q, [0, 1.95, 0], { s: 0.8, color: '#ff5a3a', power: 9, radius: 6 }); q.add(cyl(0.05, 0.05, 0.12, 8), 'iron', { at: [0, 1.62, 0] }); },
  };
  for (const s of BOATS) b.node(s.name, [s.x, WATER_Y, s.z], s.yaw, make[s.name]);
  b.node('seal', [20.6, -2, 14.6], -0.5, seal); b.node('cod', [-18.6, -3, 23.2], 0.9, cod);
}

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(), lite = engine.quality.name === 'low'; group.name = 'cove'; 
  const land = layGround(engine, def); group.add(land.group, buildPlinth(engine, def, { wood: 'walnut', strata: [{ tex: 'dryGrass', thick: 0.16, dry: true, out: 0.1, tint: '#d8d0b0' }, { tex: 'soil', thick: 0.7, dry: true, out: -0.1 }, { tex: 'sand', thick: 0.5, flat: 0.3, out: -0.02 }, { tex: 'rock', flat: 1, out: 0.08 }] }).group);

  // --- models
  const obstacles: Obstacle[] = [], b = new Batch({ seed: 'cove', ground }); headland(b); village(b); const tops = shoreline(b, obstacles); edging(b); afloat(b);
  for (const p of [...Object.values(P).flat()]) if ('hx' in p) land.shadeBox(p.x, p.z, p.hx, p.hz, p.rot, 0.8, 0.55); else land.shade(p.x, p.z, p.r + 1.3, 0.7);
  const built = b.build(); group.add(built.group); built.install(engine);
  await new Promise((r) => setTimeout(r));

  // --- things that grow (after the buildings, so they keep out of the way)
  // The play camera looks down from +Z: a tree hides what lies up to its own height behind it, so birches only stand where that is neither road nor plot.
  const open = (x: number, z: number): number => { for (const p of plots) if (Math.abs(p.x - x) < 2.2 && z > p.z - 1.6 && z < p.z + 6) return 0; for (let s = 0; s < roadPath.length; s += 1) { const q = roadPath.at(s); if (Math.abs(q.x - x) < 1.8 && z > q.z - 1.8 && z < q.z + 5.4) return 0; } return 1; };
  const birches = scatter({ def, rng: rng.fork('birch'), count: 11, radius: 1.5, tall: 3, avoid: { road: 1.2, plot: 1.3, edge: 1, collider: 0.9 }, water: [1.2, 6], mask: (x, z) => (x < 9 ? open(x, z) : 0), scale: [0.42, 0.66], slope: 0.8 });
  group.add(windbent(plant(engine, 'birch', birches, { terrain: land, leaf: '#76803f', leaf2: '#a3a65c' }), 0.24));
  const wild: Mask = m.not(m.any(m.nearRoad(0.25, 0.25), m.nearPlot(0.2, 0.25))), heath: Mask = m.all(m.patches(0.075, 0.42, 0.05, 6), m.above(1.3, 0.3), wild), noDeck: Mask = (x, z) => (height(x, z) - ground(x, z) > 0.2 ? 0 : 1);
  group.add(buildGrass(engine, def, { kind: 'heather', mask: heath, on: ['grass', 'dryGrass'], root: '#3b3a26', tip: '#6c7048', dry: '#77754c', head: '#93667f', height: 0.85 }).group);
  group.add(buildGrass(engine, def, { kind: 'meadow', mask: m.all(m.not(m.times(heath, 0.8)), noDeck, m.not(m.disc(HOLM.x, HOLM.z, 3.4, 0.2))), root: '#4d5a34', tip: '#90a25f', dry: '#b9b683', dryness: 0.4, height: 0.5, density: 0.8 }).group);
  group.add(buildGrass(engine, def, { kind: 'dune', on: ['sand', 'grass', 'dryGrass'], mask: m.all((x, z) => sandy(x, z), m.shore(0.42, 1.5, 0.15), m.patches(0.35, 0.6, 0.15, 2), m.not(m.nearRoad(0.3, 0.2))) }).group);

  // --- the sea
  const water = createWater(engine, { kind: 'sea', bed: ground, waterY: WATER_Y, bounds: def.bounds, swell: { dir: 238, amp: 0.25 }, obstacles, runup: 3 }); group.add(water.group);

  // --- air
  const chimneys = built.anchors.smoke ?? []; group.add(smoke(chimneys), mistBank(-29.5, 96, 24)); const flame: V3 = [LAMP.x, ROCK_Y + FLAME, LAMP.z], beam = new Beam(flame); group.add(beam.group);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffcf8a', emissiveIntensity: 8 })); bulb.position.set(...flame); bulb.scale.y = 1.35; group.add(bulb);
  const lampGlow = engine.lights.add({ x: flame[0], y: flame[1], z: flame[2], color: '#ffc983', intensity: 60, radius: 15, night: 0.7, priority: 4 });
  // the beam also touches what it passes over: one real spotlight, no shadow, tilted down so it rakes the hill
  const sweep = new THREE.SpotLight('#ffdca8', 0, 70, 0.3, 1, 0.6); sweep.position.set(...flame); sweep.layers.enableAll(); if (!lite) group.add(sweep, sweep.target);
  const perch = (p: V3, yaw: number): { at: V3; yaw: number } => ({ at: p, yaw }); const gulls = new Gulls([perch(tops[0], 0.6), perch(tops[3], -0.4), perch(tops[5], 0.2), perch(built.anchors.perch[0], -0.7), perch([-16.85, 1.38, 21.2], 0.5), perch([P.house.x + 1.6, ground(P.house.x, P.house.z) + 4.75, P.house.z + 0.2], 0.3), perch(tops[1], 1)], lite ? 6 : 11, [[18, 9, 6], [-14, 8, 17], [20, 15, -10], [6, 10, 12]]); group.add(gulls.mesh);

  // --- motion
  const boats = BOATS.map((s) => ({ ...s, o: built.nodes[s.name], yawQ: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw) })); const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(); let hp = 1, hit = 99, tide: 'warn' | 'active' | 'idle' = 'idle', blaze = 1, sealUp = false, jump = false;
  const red = new THREE.Color('#ff5a2a'), warm = new THREE.Color('#ffdba0'), tint = new THREE.Color();
  return {
    group, atmosphere: DAYLIGHT, wind: { dir: 235, strength: 0.42, gust: 0.45 },
    weather: [{ kind: 'pollen', amount: (d) => (d < 0.5 ? 0.35 : 0.1) }],
    update(dt, t, day, night) {
      water.update(dt, t); built.update(dt, t, night); gulls.update(dt, t);
      for (const s of boats) { const y = water.heightAt(s.x, s.z); if (y === null) continue; water.normalAt(s.x, s.z, n, s.span); const k = s.span < 0.8 ? 9 : 5; s.o.position.y = damp(s.o.position.y, y, k, dt); s.o.quaternion.slerp(q.setFromUnitVectors(up, n).multiply(s.yawQ), 1 - Math.exp(-k * 0.7 * dt)); }
      // the seal comes up to look at the player, then thinks better of it; the cod jumps because it can
      { const o = built.nodes.seal, c = (t / 26) % 1, k = smooth(0.1, 0.16, c) * smooth(0.5, 0.45, c), y = water.heightAt(o.position.x, o.position.z) ?? 0; o.position.y = y - 0.62 * (1 - k) - 0.02; o.rotation.y = -0.5 + 0.7 * Math.sin(t * 0.45); o.visible = k > 0.01; if (sealUp !== k > 0.5) { sealUp = !sealUp; water.splash(o.position.x, o.position.z, 0.4, 0.3); } }
      { const o = built.nodes.cod, c = (t % 19) / 0.95, up1 = c < 1; o.visible = up1; if (up1) { o.position.set(-18.6 + 1.7 * c, 3.4 * c * (1 - c) - 0.1, 23.2 + 1.1 * c); o.rotation.set(-1.05 + 2.1 * c, 1.0, 0.5 * c); } if (jump !== up1) { jump = up1; water.splash(up1 ? -18.6 : -16.9, up1 ? 23.2 : 24.3, 0.35); } }
      // the light: steady when healthy, reddening and fluttering as it is eaten
      const flutter = hit < 0.9 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 31) * Math.sin(t * 17)) : 1 - (1 - hp) * 0.35 * (0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3)); blaze = damp(blaze, flutter * lerp(0.35, 1, hp), 18, dt); tint.copy(warm).lerp(red, clamp01(0.9 - hp) * 0.8);
      (bulb.material as THREE.MeshStandardMaterial).emissive.copy(tint); (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = (7 + 16 * night) * blaze; lampGlow.intensity = 60 * blaze; lampGlow.color.copy(tint);
      const yaw = P.lighthouse.rot + t * 0.36, k = Math.max(night, 0.22 * smooth(0.1, 0, day), 0.012) * blaze; built.nodes.optic.rotation.y = t * 0.36; beam.color.copy(tint); beam.update(yaw, k);
      // whichever of the two beams points into the picture gets the light
      const s = Math.cos(yaw + 0.75) > 0 ? 1 : -1; sweep.target.position.set(flame[0] + Math.sin(yaw) * s * 26, 1, flame[2] + Math.cos(yaw) * s * 26); sweep.intensity = 60 * night * blaze * clamp01(Math.abs(Math.cos(yaw + 0.75)) * 3); sweep.color.copy(tint);
    },
    onMech(_i, phase) {
      if (phase === tide) return; tide = phase; const M = def.mechs[0];
      if (phase === 'warn') { water.setLevel(WATER_Y - 0.6, M.warn * 0.8); water.swellScale = 0.35; }                 // the sea holds its breath
      else if (phase === 'active') { water.setLevel(WATER_Y, 1); water.surge(1.35, M.dur + 2); water.swellScale = 1.6; }  // and lets go
      else { water.setLevel(WATER_Y, 2); water.swellScale = 1; }
    },
    onLamp(h, age) { hp = h; hit = age; },
    dispose() { water.dispose(); land.dispose(); built.dispose(); beam.dispose(); gulls.dispose(); },
    beauty: [
      { pos: [-15, 13.5, 47], look: [3.5, 3.2, -2], fov: 30, day: 0.42, aperture: 0.32, focus: 52 },              // the whole cove in the last sun
      { pos: [25.6, 2.2, 13], look: [22.9, 4.7, 0], fov: 44, day: 0.03, aperture: 0.5, focus: 8.6 },                 // committee meeting under the light
      { pos: [-13, 5.2, 27.5], look: [-20, 0.9, 17.5], fov: 26, day: 0.62, aperture: 0.7 },                           // nothing biting
    ],
  };
};
