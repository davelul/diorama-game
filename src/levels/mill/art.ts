/**
 * 2 · The Mill — the diorama. Each craft lives in its own file; this one puts them on the table and keeps them moving.
 *   land.ts the lie of the land · hours.ts the day · windmill/watermill/farm/fields.ts models and crops · air.ts smoke, swallows, bees, the gust
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, lantern, rope, stoneBridge, type V3 } from '@/kit';
import { setBend } from '@/kit/grass';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { createStream, createWaterfall, Motes } from '@/render/water';
import { U } from '@/render/shared';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { BRIDGE, BROOK, LAMP, MILL, PLACES as Q, WATER_Y, bedHalf, brookPath, ground } from './land';
import { Gale, Swallows, bees, smoke } from './air';
import { farm } from './farm';
import { barley, plantFields, scarecrow, stubble, wheat } from './fields';
import { HOURS } from './hours';
import { WHEEL_W, watermill } from './watermill';
import { windmill, type Spin } from './windmill';

/** `?part=mill,water` builds only those crafts, for quick looks at the bench */
const only = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('part'); const want = (p: string): boolean => !only || only.split(',').includes(p);
const WIND = { dir: 200, strength: 0.42, gust: 0.62 }, IDLE = 0.62;

export const buildArt: ArtBuilder = async ({ def, rng, engine, quality }) => {
  const group = new THREE.Group(); group.name = 'mill'; const off: (() => void)[] = [];
  // ---- ground
  const K = Q.kvern, near = m.any(m.disc(MILL.x, MILL.z, 4.9, 0.7), m.disc(K.x - 1.6, K.z, 2.3, 0.6), m.box(Q.house.x + 3.2, Q.house.z, 1.6, 3.2, 0, 0.6), m.box(Q.barn.x + 0.3, Q.barn.z + 3.9, 2.2, 1.0, 0, 0.6));
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'grass', tint: '#d9d6a6' }, { tex: 'dryGrass', tint: '#e6d3a4', mask: m.patches(0.09, 0.46, 0.15) },
    { tex: 'dirt', tint: '#e2c49a', mask: m.any(near, m.times(m.patches(0.2, 0.18, 0.05, 6), 0.7)) },
    { tex: 'tilled', tint: '#d8b98a', mask: m.any(wheat, barley, m.box(-27.4, -1.4, 1.7, 1.7, 0, 0.25)) },
    { tex: 'dryGrass', tint: '#ffdf9a', mask: stubble },
    { tex: 'rock', mask: m.onSlope(0.95, 1.3) }, { tex: 'pebbles', tint: '#d8ccb6', mask: m.shore(-9, 0.16, 0.16) },
  ], road: { tex: 'dirt', tint: '#e9cfa6', rut: 0.9, wobble: 0.4, strip: 0.55 } as never, macro: { a: '#fff0c8', b: '#d6d8a8', amount: 0.6 } });
  group.add(land.group);
  land.shade(MILL.x, MILL.z, 4.6, 0.6); for (const p of [Q.house, Q.barn, Q.privy, Q.kvern]) land.shadeBox(p.x, p.z, p.hx, p.hz, p.rot, 1.1, 0.6); land.shadeBox(-15.6, 20.6, 1.2, 0.5, 0.35, 0.9, 0.55);
  // ---- everything that was built
  const b = new Batch({ seed: 'mill', ground }), spin: Spin = { angle: 0.35, speed: IDLE, target: IDLE }, wheel = { angle: 0 };
  if (want('mill')) windmill(b, spin); if (want('kvern')) watermill(b, wheel); if (want('farm')) farm(b); if (want('scare')) scarecrow(b);
  if (want('bridge')) { b.at([BRIDGE.x, BRIDGE.y0, BRIDGE.z], Math.atan2(-BRIDGE.tz, BRIDGE.tx), () => { stoneBridge(b, { len: BRIDGE.half * 2, w: 3.74, rise: BRIDGE.rise, drop: 2.35, parapet: 0.5, color: '#aaa294' }); for (const s of [1, -1]) lantern(b, { at: [s * (BRIDGE.half - 0.05), 0.72, -s * 1.76], kind: 'stone', h: 0.95, light: 1.3 }); }); }
  // lanterns that make the road readable at night
  for (const [x, z, r] of [[-21.9, -15.9, 0.4], [-19.0, -10.3, -1.2], [-18.2, 1.9, 2.2], [-15.1, 12.9, 2.6], [-3.5, 14.0, 1.6], [8.6, 17.6, 2.9], [13.6, -1.2, 1.2], [17.6, -9.4, -2.4], [9.2, -8.6, 0.9]] as const) b.at([x, ground(x, z), z], r, () => lantern(b, { kind: 'post', h: 1.9, swing: true, light: 1.25 }));
  const T0 = performance.now(), built = b.build(); group.add(built.group); built.install(engine);
  // the brake rope: slack until someone leans on it
  const top = built.anchors.brakeTop?.[0], end = built.anchors.brakeEnd?.[0]; if (top && end) { const r = new Batch({ seed: 'rope', ground: null }); r.add(rope(top, end, 0.032, 0.35), 'rope'); r.add(rope([end[0], end[1] + 0.02, end[2]], [end[0], end[1] - 0.32, end[2]], 0.05), 'rope', { color: '#b03a26' }); const q = r.build(); group.add(q.group); off.push(() => q.dispose()); }
  // ---- plants, plinth
  const tris = want('green') ? plantFields(engine, def, rng, land, group) : 0; group.add(buildPlinth(engine, def, { strata: 'loam', wood: 'oak' }).group);
  // ---- water: the brook, the flume, the wheel at work
  const wet: { update(dt: number, t?: number): void }[] = [];
  if (want('water')) {
    const L = brookPath.length, pts = brookPath.nearest(-8.3, -26).s, e = brookPath.nearest(22.8, 26).s, inner = BROOK.filter((p) => Math.abs(p[1]) < 25.5), path: V3[] = [[brookPath.at(pts).x, WATER_Y + 0.05, -26], ...inner.map((p, i): V3 => [p[0], WATER_Y + 0.05 * (1 - i / inner.length), p[1]]), [brookPath.at(e).x, WATER_Y, 26]];
    const brook = createStream(engine, { path, width: (q) => bedHalf(pts + q * (e - pts)) * 2 + 2.6, bed: ground, depth: 0.45, speed: 0.95, kind: 'lake', cut: 'both', white: 0.8, rocks: [{ x: -7.6, z: -15.4, r: 0.34 }, { x: -7.2, z: -9.8, r: 0.3 }, { x: 0.2, z: 1.9, r: 0.34 }, { x: 11.2, z: 3.2, r: 0.3 }, { x: 22.6, z: 5.7, r: 0.4 }, { x: 24.3, z: 11.6, r: 0.36 }, { x: 22.6, z: 18.4, r: 0.34 }] }); group.add(brook.group); wet.push(brook); off.push(() => brook.dispose()); void L;
    const flume = createStream(engine, { path: Q.flume.map((p): V3 => [p[0], p[1] - 0.06, p[2]]), width: 0.62, depth: 0.14, speed: 1.9, kind: 'lake', white: 0.7, fade: { start: 0.4, end: 0.05 } }); group.add(flume.group); wet.push(flume); off.push(() => flume.dispose());
    const w = Q.wheel, [fx, fy, fz] = Q.flume[Q.flume.length - 1], fall = createWaterfall(engine, { x: fx - 0.1, y: fy - 0.05, z: fz, dir: -90, width: 0.52, bottomY: w.y + w.r - 0.35, speed: 1.3, flow: 0.8, breakup: 0.5, pool: false, mist: 0 }); group.add(fall.group); wet.push(fall); off.push(() => fall.dispose());
    const spill = createWaterfall(engine, { x: w.x - w.r * 0.8, y: w.y - 0.55, z: w.z, dir: -90, width: w.w * 0.85, bottomY: WATER_Y - 0.02, speed: 0.35, flow: 0.65, breakup: 1, mist: 0.5 }); group.add(spill.group); wet.push(spill); off.push(() => spill.dispose());
    // drops off the buckets, a leak at every third joint
    for (const o of [{ kind: 'drops', count: 46, from: [w.x - w.r * 0.95, w.y + 0.5, w.z], to: [w.x - w.r * 0.45, w.y - w.r * 0.7, w.z], jitter: 0.32, vel: [-0.2, 0.1, 0], spread: 0.35, life: 0.7, size: 0.05 }, { kind: 'drops', count: 14, from: [24.3, 3.8, -1.2], to: [24.26, 3.8, -1.1], jitter: 0.05, vel: [0, 0, 0], spread: 0.08, life: 0.8, size: 0.04 }] as const) { const q = new Motes(engine, o as never); group.add(q.object); off.push(() => q.dispose()); }
  }
  // ---- air
  const birds = want('air') ? new Swallows(7) : null, gale = new Gale(quality.name === 'low' ? 160 : 420); if (birds) { group.add(birds.mesh, smoke(built.anchors.smoke ?? []), bees(built.anchors.bees?.[0] ?? [Q.hives.x, 2.5, Q.hives.z])); } group.add(gale.mesh);
  // ---- the Lamp: a miller's lantern in the open door. The mill's windows are its gauge
  const glow = engine.lights.add({ x: LAMP.x, y: LAMP.y, z: LAMP.z, color: '#ffb45a', intensity: 5, radius: 11, priority: 6 });
  console.info(`[mill] built ${(b.tris / 1e3).toFixed(0)}k, plants ${(tris / 1e3).toFixed(0)}k tris, batch ${(performance.now() - T0).toFixed(0)} ms`);

  let gust = 0, phase: 'warn' | 'active' | 'idle' = 'idle', front = 0, hp = 1, hit = 99;
  return {
    group, atmosphere: HOURS, wind: WIND,
    weather: [{ kind: 'pollen', amount: (d) => 0.5 * smooth(0.3, 0.5, d) * (1 - smooth(0.68, 0.76, d)) + 0.2 * (1 - smooth(0.1, 0.3, d)) }, { kind: 'fireflies', amount: (d) => smooth(0.72, 0.82, d) * (1 - smooth(0.95, 1, d)) }],
    update(dt, t, _day, night) {
      // sails have mass: they answer slowly, breathe with the wind, and coast for a long time
      const breath = 0.16 * Math.sin(t * 0.31) + 0.08 * Math.sin(t * 0.83), goal = phase === 'active' ? 6.4 : phase === 'warn' ? 0.08 : IDLE + breath; spin.speed = damp(spin.speed, goal, phase === 'active' ? 1.9 : phase === 'warn' ? 4 : 0.45, dt); spin.angle += spin.speed * dt; wheel.angle += WHEEL_W * (1 + 0.05 * Math.sin(wheel.angle * 3)) * dt;
      gust = damp(gust, phase === 'active' ? 1 : 0, phase === 'active' ? 5 : 1.3, dt); front = phase === 'active' ? Math.min(52, front + dt * 46) : front * Math.exp(-dt * 1.5); setBend(7, MILL.x, 2.1, MILL.z, front > 1.5 ? front * (0.93 + 0.07 * Math.sin(t * 9)) : 0); U.uWind.value.w = WIND.gust + 0.9 * gust; gale.update(dt, gust);
      built.update(dt, t, night); for (const w of wet) w.update(dt, t); birds?.update(t);
      hit += dt; const f = 0.93 + 0.07 * Math.sin(t * 11.3) * Math.sin(t * 7.1), dip = 1 - 0.6 * Math.exp(-hit * 3) * (0.5 + 0.5 * Math.sin(hit * 34)); glow.intensity = lerp(5, 30, clamp01(night * 1.2)) * lerp(0.35, 1, hp) * f * dip;
    },
    onMech(_i, p) { phase = p; }, onLamp(h, age) { hp = h; if (age < hit) hit = age; },
    dispose() { setBend(7, 0, -999, 0, 0); for (const f of off) f(); built.dispose(); },
    beauty: [
      { pos: [25.5, 8.2, 24.5], look: [2.2, 7.2, -9], fov: 30, day: 0.53, focus: 34, aperture: 0.35 },
      { pos: [6.6, 2.75, 12.4], look: [1.6, 4.4, 0], fov: 34, day: 0.57, focus: 5.6, aperture: 0.6 },
      { pos: [12.6, 3.6, 10.2], look: [18.2, 2.2, 0.6], fov: 32, day: 0.5, focus: 11.4, aperture: 0.4 },
    ],
  };
};
