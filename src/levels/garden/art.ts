/**
 * 5 · Moon Garden — the diorama. This file lays things out and keeps them moving; the crafts are next door:
 *   land.ts the plan · ground.ts moss and paths · teahouse.ts + kawara.ts the house · bridges.ts · gate.ts · stones.ts + rocks.ts
 *   court.ts raked gravel · pond.ts koi and petals · trees.ts + planting.ts · moon.ts · life.ts animals and small jokes · light.ts the day
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createStream, createWater, createWaterfall, type Obstacle } from '@/render/water';
import { Batch } from '@/kit';
import { BRIDGE, HOUSE, ISLE, KOGETSU, LANTERN, WATER_Y, ground, roadA, roadB } from './land';
import { layGround } from './ground';
import { DAYLIGHT } from './light';
import { teahouse } from './teahouse';
import { vermilionBridge, yatsuhashi } from './bridges';
import { moonGate } from './gate';
import { andon, kasuga, kogetsudai, tsukubai, yotsume, yukimi } from './stones';
import { setRocks } from './rocks';
import { kerb, rakedGravel } from './court';
import { Koi, petalRaft } from './pond';
import { Moon } from './moon';
import { planting } from './planting';
import { bench, heron, rake, shishiOdoshi, sleepingCat } from './life';
import { shakkei } from './shakkei';
import { RoundWindow, SkyLanterns } from './lanterns';

export const buildArt: ArtBuilder = async (ctx) => {
  const { def, engine, quality } = ctx, group = new THREE.Group(); group.name = 'garden'; const breathe = (): Promise<void> => new Promise((r) => { setTimeout(r); });
  const land = layGround(ctx, group), obstacles: Obstacle[] = []; await breathe();
  const b = new Batch({ seed: 'garden', ground }), on = (x: number, z: number, y = 0): [number, number, number] => [x, ground(x, z) + y, z];
  b.at([HOUSE.x, HOUSE.y - 0.04, HOUSE.z], HOUSE.rot, () => teahouse(b)); vermilionBridge(b); yatsuhashi(b); moonGate(b); await breathe();
  setRocks(b, obstacles); kerb(b); b.at([KOGETSU.x, 0.61, KOGETSU.z], 0, () => kogetsudai(b, KOGETSU.r, KOGETSU.top, KOGETSU.h));
  b.at(on(LANTERN.x, LANTERN.z, -0.05), 0.35, () => kasuga(b, { s: 1.25, light: 1.3 })); b.at(on(ISLE.x + 1.9, ISLE.z - 1.35, -0.02), 0.6, () => yukimi(b, { s: 1.0 })); b.at(on(-18.4, -12.6, -0.05), 0.5, () => kasuga(b, { s: 0.86, moss: 0.7 })); b.at(on(6.6, 16.7, -0.05), 0.2, () => kasuga(b, { s: 0.72, moss: 0.6 })); b.at(on(-19.0, 10.6, -0.04), 0.9, () => yukimi(b, { s: 0.85 }));
  b.at(on(8.0, -12.9, 0.02), 0.7, () => tsukubai(b)); yotsume(b, [[21.4, -9.6], [22.1, -6.4], [23.3, -3.2], [23.9, 0.2], [23.7, 3.4]], ground); yotsume(b, [[-21.9, 5.4], [-21.3, 7.6], [-20.6, 9.6]], ground, 0.55); await breathe();
  for (const r of obstacles) if ('r' in r) land.shade(r.x, r.z, r.r + 0.3, 0.35);
  const mount = shakkei(b, ground); group.add(mount);
  b.at([HOUSE.x - 3.1, HOUSE.y - 0.04 + 0.64, HOUSE.z + 3.62], 0.5, () => sleepingCat(b)); b.at([-14.9, -0.42, 16.3], 2.2, () => heron(b, 0.42)); b.at(on(-17.6, 1.2, 0), 1.75, () => shishiOdoshi(b));
  b.at(on(-3.5, 19.5, 0.02), -1.35, () => bench(b)); b.at([9.05, 0.66, 6.4], 2.05, () => rake(b));
  for (const [p, s, e] of [[roadA, 13.5, -1.95], [roadA, 47, 1.95], [roadA, 61, -1.95], [roadA, 74, 1.95], [roadB, 7, 1.95], [roadB, 41, 1.95]] as const) { const q = p.at(s, e); b.at(on(q.x, q.z, 0), s, () => andon(b, { s: 0.95 })); }
  const built = b.build(); group.add(built.group); const engineLights = built.install(engine); await breathe();
  planting(ctx, land, group); group.add(rakedGravel()); await breathe();

  const water = createWater(engine, { kind: 'pond', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-18.5, -14.2, -1.5, 29.5], swell: null, obstacles, absorb: [0.27, 0.13, 0.19], scatter: [0.055, 0.13, 0.095], density: 0.2, caustics: 1.35 }); group.add(water.group);
  // two steps of falling water: a brook out of the hill, a basin where it thinks it over, and the pond
  const brook = createStream(engine, { path: [[-7.78, 3.98, -19.0], [-7.95, 3.9, -18.2], [-8.22, 3.84, -17.12]], width: 1.75, bed: ground, depth: 0.14, fade: { start: 0.5, end: 0.12 } }), basin = createStream(engine, { path: [[-8.4, 2.02, -16.55], [-8.56, 2.0, -15.4], [-8.79, 1.97, -14.22]], width: 2.0, bed: ground, depth: 0.2, fade: { start: 0.15, end: 0.12 }, rocks: [{ x: -8.15, z: -15.1, r: 0.2 }] });
  const fallA = createWaterfall(engine, { x: -8.24, y: 3.82, z: -17.08, dir: -11.7, width: 1.45, bottomY: 2.0, speed: 0.75, flow: 0.75, breakup: 0.55, mist: 0.35, pool: false }), fallB = createWaterfall(engine, { x: -8.8, y: 1.96, z: -14.18, dir: -11.7, width: 1.7, bottomY: WATER_Y, speed: 0.8, flow: 0.85, breakup: 0.5, mist: 0.6, into: water, rate: 0 }); const falls = [brook, basin, fallA, fallB]; for (const f of falls) group.add(f.group); await breathe();
  const lamp = new RoundWindow(engine), sky = new SkyLanterns(engine, [on(LANTERN.x - 0.5, LANTERN.z + 0.3), on(-12.4, 6.6), on(9.6, -9.6), on(-2.2, 8.4), on(12.6, -10.6), on(1.2, 12.6), on(-17.5, -8.8)], quality.name === 'low' ? 21 : 42); group.add(lamp.mesh, sky.mesh);
  const lit = built.group.children.length ? engineLights.map((l) => ({ l, i: l.intensity, n: l.night })) : [];
  const koi = new Koi(quality.name === 'low' ? 8 : quality.name === 'medium' ? 13 : 16, water), raft = petalRaft([{ x: -5.6, z: -6, r: 4 }, { x: -5.4, z: -3, r: 3.2 }, { x: -15.4, z: 6.5, r: 3.4 }, { x: -4.6, z: 9, r: 3 }, { x: -10, z: 2, r: 5 }, { x: -7, z: 12, r: 3.5 }, { x: -10, z: 20, r: 6 }], quality.name === 'low' ? 260 : 760), moon = new Moon(water, BRIDGE); group.add(koi.mesh, raft, moon.group);
  let flare = 0, want = 0;
  return {
    group, atmosphere: DAYLIGHT, wind: { dir: 105, strength: 0.28, gust: 0.4 },
    weather: [{ kind: 'petals', amount: (d) => (d < 0.6 ? 0.42 : 0.2) }, { kind: 'fireflies', amount: (d) => (d > 0.58 && d < 0.96 ? 0.5 : 0) }],
    update(dt, t, day, night) { water.update(dt, t); built.update(dt, t, night); koi.update(dt, t); moon.update(day, t, flare); for (const f of falls) f.update(dt, t);
      flare += (want - flare) * Math.min(1, dt * (want > flare ? 5 : 1.2)); if (flare > 0.003 || want > 0) for (const o of lit) { o.l.intensity = o.i * (1 + 1.6 * flare); o.l.night = o.n * (1 - flare * 0.8); } lamp.update(dt, night, flare); sky.update(dt, night); },
    onMech(_i, phase) { if (phase === 'warn') want = 0.55; else if (phase === 'active') { if (want < 1) sky.fire(); want = 1; } else want = 0; },
    onLamp(hp, age) { lamp.onLamp(hp, age); },
    beauty: [
      { pos: [-16, 15, 45], look: [-0.5, 2.4, -3.5], fov: 32, day: 0.42, aperture: 0.8 },
      { pos: [-6.4, 1.25, 11.6], look: [-9.4, 1.5, -1], fov: 34, day: 0.12, aperture: 1.4 },
      { pos: [2.5, 6.8, 15.5], look: [-9.5, 2.6, -4.5], fov: 36, day: 0.8, aperture: 1.0 },
    ],
    dispose() { water.dispose(); land.dispose(); built.dispose(); moon.dispose(); lamp.dispose(); sky.dispose(); for (const f of falls) f.dispose(); koi.mesh.geometry.dispose(); raft.geometry.dispose(); },
  };
};
