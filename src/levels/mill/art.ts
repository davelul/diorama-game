/**
 * 2 · Windmill Hill, where the wind is kept. Each craft lives in its own file; this one puts them on the island and keeps them moving.
 *   land.ts the lie of the land · isle.ts what it hangs on · hours.ts the day · windmill/watermill/farm/fields.ts models and crops · magic.ts the sleeping giant, harps, stones, the wonder · air.ts smoke, swallows, geese, bees, the gust
 */
import { planGates } from '@/kit/gates/plan';
import { hollowTree } from './hollow';
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, lantern, plankBridge, rope, stoneBridge, type V3 } from '@/kit';
import { setBend } from '@/kit/grass';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m, type Spot } from '@/kit/terrain';
import { rocks } from '@/kit/rocks';
import { createStream, createWaterfall, Motes } from '@/render/water';
import { coarse, plain } from './coarse';
import { U } from '@/render/shared';
import { damp, smooth } from '@/core/math';
import { Hearth } from '@/view/hearth';
import { BRIDGE, BROOK, CART, LANTERNS, MILL, P, PLACES as Q, PLANKS, WATER_Y, bedHalf, brookPath, ground, onBridge, paths } from './land';
import { Gale, Geese, Swallows, smokeAndBees } from './air';
import { farm } from './farm';
import { gates as makeGates } from './gates';
import { barley, crow, highField, plantFields, stubble, wheat } from './fields';
import { HOURS } from './hours';
import { ISLE, grow, FEW } from './isle';
import { keepOpen } from './open';
import { Magic } from './magic';
import { GIANT } from './places';
import { WHEEL_W, watermill } from './watermill';
import { ducks, sheep, yard } from './yard';
import { windmill, type Spin } from './windmill';

/** `?part=mill,water` builds only those crafts, for quick looks at the bench */
const only = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('part'); const want = (p: string): boolean => !only || only.split(',').includes(p);
/** stones the brook has to go round: x, z, radius */
const BROOKROCKS: [number, number, number][] = [[-7.6, -15.4, 0.34], [-7.2, -9.8, 0.3], [0.2, 1.9, 0.34], [3.4, 2.9, 0.26], [11.2, 3.2, 0.3], [21.0, 5.9, 0.4], [22.0, 11.2, 0.36], [18.7, 21.2, 0.34], [19.8, 23.8, 0.28]];
const WIND = { dir: 200, strength: 0.48, gust: 0.85 }, IDLE = 0.62;

const at2 = (p: readonly number[]): [number, number] => [p[0], p[2]];
export const buildArt: ArtBuilder = async ({ def, rng, engine, quality }) => {
  const group = new THREE.Group(); group.name = 'mill'; const off: (() => void)[] = [];
  // ---- ground
  const K = Q.kvern, near = m.any(m.disc(MILL.x, MILL.z, 4.9, 0.7), m.disc(K.x - 1.6, K.z, 2.3, 0.6), m.box(Q.house.x + 0.6, Q.house.z + 3.4, 3.2, 1.5, 0.1, 0.7), m.box(Q.barn.x - 1.3, Q.barn.z + 3.8, 2.2, 1.0, Q.barn.rot, 0.6));
  const land = buildTerrain(engine, def, { ground, ...({ low: { step: 0.36 }, medium: { step: 0.31 } }[engine.quality.name as string] ?? {}), layers: [
    { tex: 'grass', tint: '#dfe0a0' }, { tex: 'dryGrass', color: '#9ba653', mask: m.patches(0.075, 0.42, 0.1) },
    { tex: 'dirt', color: '#c9a878', mask: near }, { tex: 'tilled', color: '#a5824e', mask: m.box(-27.4, -1.4, 1.7, 1.7, 0, 0.25) },
    // the fields are sown in their own gold: whatever shows between the stalks belongs to the field
    { tex: 'dryGrass', color: '#d2a24c', mask: m.any(wheat, highField) }, { tex: 'dryGrass', color: '#e6cd92', mask: m.any(barley, stubble) },
    { tex: 'rock', mask: m.onSlope(0.95, 1.3) }, { tex: 'pebbles', color: '#a39a86', scale: 1.5, mask: m.shore(-9, 0.16, 0.16) },
  ], road: { tex: 'wetSand', color: '#dcc394', rough: 0.6, scale: 0.9, rut: 0.55, wobble: 0.34, strip: 0.12 }, plot: { tex: 'road', color: '#cdb084' }, macro: { a: '#fff0c8', b: '#d6d8a8', amount: 0.5 } });
  group.add(land.group);
  land.shade(MILL.x, MILL.z, 4.6, 0.6); land.shade(GIANT.x, GIANT.z, 2.6, 0.5); for (const p of [Q.house, Q.barn, Q.privy, Q.kvern]) land.shadeBox(p.x, p.z, p.hx, p.hz, p.rot, 1.1, 0.6); land.shadeBox(CART.x, CART.z, 1.2, 0.5, CART.rot, 0.9, 0.55);
  // ---- everything that was built
  const back = plain(); const b = new Batch({ seed: 'mill', ground }), spin: Spin = { angle: 0.35, speed: IDLE, target: IDLE }, wheel = { angle: 0 };
  if (want('mill')) windmill(b, spin); if (want('kvern')) watermill(b, wheel); if (want('farm')) farm(b); if (want('yard')) { yard(b); sheep(b); } const swim = want('yard') ? ducks(b) : null, magic = want('magic') ? new Magic(b, crow, def.mechs[0].cd) : null; if (magic) { group.add(magic.group); off.push(() => magic.dispose()); }
  if (want('bridge')) { b.at([BRIDGE.x, BRIDGE.y0, BRIDGE.z], Math.atan2(-BRIDGE.tz, BRIDGE.tx), () => { stoneBridge(b, { len: BRIDGE.half * 2, w: 3.74, rise: BRIDGE.rise, drop: 2.35, parapet: 0.5, color: '#aaa294' }); for (const s of [1, -1]) lantern(b, { at: [s * (BRIDGE.half - 0.05), 0.72, -s * 1.76], kind: 'stone', h: 0.95, light: 1.3 }); });
    b.at([PLANKS.x, PLANKS.y0, PLANKS.z], Math.atan2(-PLANKS.tz, PLANKS.tx), () => plankBridge(b, { len: PLANKS.half * 2, w: 3.3, rise: PLANKS.rise, rail: 'rope' })); }
  // lanterns that make the road readable at night
  for (const [x, z, r] of LANTERNS) b.at([x, ground(x, z), z], r, () => lantern(b, { kind: 'post', h: 1.9, light: 1.25 }));
  hollowTree(b, planGates(def)[2], { bark: '#8a7763', wood: 'log.old', lip: '#cfa77c', moss: '#5f7f42', moss2: '#86994a', leaves: ['#7f9a48', '#a79f48', '#c39a46', '#cc8340'], fungi: '#e8a23a', seed: 1.3 });
  const gates = makeGates(engine, def); group.add(gates.group);
  const T0 = performance.now(), built = b.build(); back(); group.add(built.group); built.install(engine);
  // the brake rope: slack until someone leans on it
  const top = built.anchors.brakeTop?.[0], end = built.anchors.brakeEnd?.[0]; if (top && end) { const r = new Batch({ seed: 'rope', ground: null }); r.add(rope(top, end, 0.032, 0.35), 'rope'); r.add(rope([end[0], end[1] + 0.02, end[2]], [end[0], end[1] - 0.32, end[2]], 0.05), 'rope', { color: '#b03a26' }); const q = r.build(); group.add(q.group); off.push(() => q.dispose()); }
  // ---- stones: a kerb of cobbles down both banks of the brook, boulders where it turns
  if (want('water')) {
    const R = rng.fork?.('stones') ?? rng, small: Spot[] = [], big: Spot[] = []; const put = (l: Spot[], x: number, z: number, k: number, sink = 0): void => { if (Math.abs(x) < 29.4 && Math.abs(z) < 25.6) l.push({ x, z, y: ground(x, z) - sink, rot: R.next() * 6.28, scale: k, nx: 0, ny: 1, nz: 0, r: R.next() }); };
    for (let s = 6; s < brookPath.length - 6; s += quality.name === 'low' ? 0.5 : 0.34) { const q = brookPath.at(s), w = bedHalf(s), sd = R.sign(), o = (w + R.range(0.25, 1.15)) * sd, x = q.x - q.tz * o, z = q.z + q.tx * o; if (Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 3.4 && Math.abs(onBridge(x, z).v) < 1.9) continue; put(small, x, z, R.range(0.8, 2.1) * (R.chance(0.2) ? 1.5 : 1)); if (R.chance(0.09)) put(big, x + q.tz * 0.25 * sd, z - q.tx * 0.25 * sd, R.range(0.45, 0.85), 0.05); }
    for (const [x, z, r] of BROOKROCKS) put(big, x, z, r * 1.5, -0.12); for (const [x, z, k] of [[-28.4, -17.4, 1.1], [23.4, -22.8, 1.2], [28.0, -21.6, 0.9], [13.6, -8.9, 0.7], [-1.9, -13.4, 0.8], [-10.6, -20.2, 0.8], [24.4, 9.6, 0.8], [-29.0, -8.4, 0.8]]) put(big, x, z, k);
    group.add(rocks(engine, 'stone', small, { variants: quality.name === 'low' ? 2 : 4, lod: quality.name === 'low' ? 2 : 'auto', tint: '#d9d2c4', top: 'moss', topAmount: 0.12 /* the same paint as the boulders: one program less */, terrain: land }), rocks(engine, 'boulder', big, { variants: quality.name === 'low' ? 2 : 3, lod: quality.name === 'low' ? 2 : 'auto', tint: '#cfc9bd', top: 'moss', topAmount: 0.42, terrain: land }));
  }
  // ---- plants, the island under it all
  const tris = want('green') ? plantFields(engine, def, rng, land, group) : 0; const isle = buildPlinth(engine, def, { strata: 'loam', island: { ...ISLE, ...(quality.name === 'low' ? { islets: ISLE.islets!.filter((_, i) => FEW.includes(i)) } : {}), dress: (k) => grow(k, quality.name === 'low') } }); keepOpen(isle.group, paths, P, ground); group.add(isle.group); off.push(() => isle.dispose());
  // ---- water: the brook, the flume, the wheel at work
  const wet: { update(dt: number, t?: number): void }[] = [];
  if (want('water')) {
    const pts = brookPath.nearest(-8.3, -26).s, e = brookPath.nearest(19.25, 26).s, inner = BROOK.filter((p) => Math.abs(p[1]) < 25.5), path: V3[] = [[brookPath.at(pts).x, WATER_Y + 0.05, -26], ...inner.map((p, i): V3 => [p[0], WATER_Y + 0.05 * (1 - i / inner.length), p[1]]), [brookPath.at(e).x, WATER_Y, 26]];
    const brook = createStream(engine, { path, width: (q) => bedHalf(pts + q * (e - pts)) * 2 + 2.6, bed: ground, depth: 0.45, speed: 0.95, kind: 'lake', white: 0.8, rocks: BROOKROCKS.map(([x, z, r]) => ({ x, z, r })) }); if (quality.name === 'low') coarse(brook, 3, 3); group.add(brook.group); wet.push(brook); off.push(() => brook.dispose());
    const flume = createStream(engine, { path: Q.flume.map((p): V3 => [p[0], p[1] - 0.06, p[2]]), width: 0.62, depth: 0.14, speed: 1.9, kind: 'lake', white: 0.7, fade: { start: 0.4, end: 0.05 } }); if (quality.name === 'low') coarse(flume, 2, 2); group.add(flume.group); wet.push(flume); off.push(() => flume.dispose());
    const w = Q.wheel, [fx, fy, fz] = Q.flume[Q.flume.length - 1], fall = createWaterfall(engine, { x: fx - 0.1, y: fy - 0.05, z: fz, dir: -90, width: 0.52, bottomY: w.y + w.r - 0.35, speed: 1.3, flow: 0.8, breakup: 0.5, pool: false, mist: 0 }); group.add(fall.group); wet.push(fall); off.push(() => fall.dispose());
    const spill = createWaterfall(engine, { x: w.x - w.r * 0.8, y: w.y - 0.55, z: w.z, dir: -90, width: w.w * 0.85, bottomY: WATER_Y - 0.02, speed: 0.35, flow: 0.65, breakup: 1, pool: false, mist: 0.5 }); group.add(spill.group); wet.push(spill); off.push(() => spill.dispose());
    // drops off the buckets, a leak at every third joint
    for (const o of [{ kind: 'drops', count: 46, from: [w.x - w.r * 0.95, w.y + 0.5, w.z], to: [w.x - w.r * 0.45, w.y - w.r * 0.7, w.z], jitter: 0.32, vel: [-0.2, 0.1, 0], spread: 0.35, life: 0.7, size: 0.05 }, { kind: 'drops', count: 14, from: [24.3, 3.8, -1.2], to: [24.26, 3.8, -1.1], jitter: 0.05, vel: [0, 0, 0], spread: 0.08, life: 0.8, size: 0.04 }] as const) { const q = new Motes(engine, o as never); group.add(q.object); off.push(() => q.dispose()); }
  }
  // ---- air
  const geese = want('air') && quality.name !== 'low' ? new Geese() : null; if (geese) group.add(geese.mesh); const birds = want('air') ? new Swallows(7) : null, gale = new Gale(quality.name === 'low' ? 110 : 240); if (birds) { group.add(birds.mesh, smokeAndBees(built.anchors.smoke ?? [], built.anchors.bees?.[0] ?? [Q.hives.x, 2.5, Q.hives.z])); } group.add(gale.mesh);
  // ---- the Hearth: an altar in the yard before the door
  const hearth = Hearth.for(engine, def, ground(...at2(Hearth.spot(def)))); group.add(hearth.group); off.push(() => hearth.dispose());
  console.info(`[mill] built ${(b.tris / 1e3).toFixed(0)}k, plants ${(tris / 1e3).toFixed(0)}k tris, batch ${(performance.now() - T0).toFixed(0)} ms`);

  let gust = 0, phase: 'warn' | 'active' | 'idle' = 'idle', front = 0, prog = -1;
  return {
    group, gates, atmosphere: HOURS, wind: WIND,
    weather: [{ kind: 'pollen', amount: (d) => 0.5 * smooth(0.25, 0.42, d) * (1 - smooth(0.63, 0.7, d)) + 0.2 * (1 - smooth(0.1, 0.3, d)) }, { kind: 'fireflies', amount: (d) => smooth(0.64, 0.76, d) * (1 - smooth(0.95, 1, d)) }],
    update(dt, t, _day, night) {
      // sails have mass: they answer slowly, breathe with the wind, and coast for a long time. When the wind wakes, they run backward
      const breath = 0.16 * Math.sin(t * 0.31) + 0.08 * Math.sin(t * 0.83), goal = phase === 'active' ? -6.4 : phase === 'warn' ? 0 : IDLE + breath; spin.speed = damp(spin.speed, goal, phase === 'active' ? 1.9 : phase === 'warn' ? 4 : 0.45, dt); spin.angle += spin.speed * dt; wheel.angle += WHEEL_W * (1 + 0.05 * Math.sin(wheel.angle * 3)) * dt;
      gust = damp(gust, phase === 'active' ? 1 : 0, phase === 'active' ? 5 : 1.3, dt); front = phase === 'active' ? Math.min(52, front + dt * 46) : front * Math.exp(-dt * 1.5); setBend(7, MILL.x, 2.1, MILL.z, front > 1.5 ? front * (0.93 + 0.07 * Math.sin(t * 9)) : 0); U.uWind.value.w = WIND.gust + 0.9 * gust; gale.update(dt, gust);
      built.update(dt, t, night); for (const w of wet) w.update(dt, t); birds?.update(t, night);
      hearth.update(dt); magic?.update(engine, dt, phase, prog); geese?.update(t); swim?.(t);
    },
    onMech(_i, p, k) { phase = p; prog = k; }, onLamp(h, age) { hearth.health(h, age); },
    dispose() { setBend(7, 0, -999, 0, 0); for (const f of off) f(); built.dispose(); },
    beauty: [
      { pos: [-32, 12.5, 84], look: [0, -5.2, 0], fov: 40, day: 0.3, aperture: 0.05 },
      { pos: [-8.7, 6.8, 27.1], look: [3, 6.5, -9], fov: 30, day: 0.48, focus: 35, aperture: 0.2 },
      { pos: [22.4, 2.6, 13.4], look: [18.2, 2.6, 7.6], fov: 38, day: 0.4, focus: 5.6, aperture: 0.3 },
      { pos: [11.2, 1.75, 4.6], look: [18.2, 2.1, 0.5], fov: 37, day: 0.31, focus: 7.6, aperture: 0.35 },
      { pos: [25.5, 8.2, 24.5], look: [2.2, 7.2, -9], fov: 30, day: 0.45, focus: 34, aperture: 0.35 },
    ],
  };
};
