/**
 * 5 · Moon Garden — the diorama. This file lays things out and keeps them moving; the crafts are next door:
 *   land.ts the plan · ground.ts moss and paths · teahouse.ts + kawara.ts the house · bridges.ts · gate.ts · stones.ts + rocks.ts
 *   court.ts raked gravel · pond.ts koi and petals · trees.ts + planting.ts · life.ts animals and small jokes · light.ts the day
 *   isle.ts the island itself · places.ts + wonders.ts what the moon brought · moon.ts + face.ts · nightlife.ts lotus, koi of light, paper dragon
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createStream, createWater, type Obstacle } from '@/render/water';
import { smooth } from '@/core/math';
import { Batch, type V3 } from '@/kit';
import { Edge } from '@/kit/island';
import { buildPlinth } from '@/kit/plinth';
import { landOf } from '@/kit/terrain/field';
import { Hearth } from '@/view/hearth';
import { U } from '@/render/shared';
import { RuneRing } from '../aurora/rune';
import { pieces } from '../aurora/pieces';
import { BRIDGE, FENCE, HOUSE, ISLE, KOGETSU, LANTERN, WATER_Y, ground, roadA, roadB } from './land';
import { layGround } from './ground';
import { DAYLIGHT } from './light';
import { teahouse } from './teahouse';
import { vermilionBridge, yatsuhashi } from './bridges';
import { moonGate } from './gate';
import { andon, kasuga, kogetsudai, tsukubai, yotsume, yukimi } from './stones';
import { setRocks } from './rocks';
import { kerb, rakedGravel } from './court';
import { Koi, petalRaft } from './pond';
import { LIP_STONES } from './lip';
import { Moon, moonRise } from './moon';
import { BENCH } from './places';
import { planting } from './planting';
import { bench, heron, rake, shishiOdoshi, sleepingCat } from './life';
import { BAYS, FOOT, ISLE as ISLAND, grow } from './isle';
import { Fireflies, Kindle, LightKoi, Lotus, PaperDragon } from './nightlife';
import { LANTERN_SLAB, bells, fiveGates, foxes, foxfire, lanternStone, moonHare, moonPost, sleeper, starLantern } from './wonders';
import { Light, even, light } from './glow';
import { RoundWindow, SkyLanterns } from './lanterns';
import { gates as mouths } from './gates';

export const buildArt: ArtBuilder = async (ctx) => {
  const { def, engine, quality } = ctx, group = new THREE.Group(); group.name = 'garden'; const breathe = (): Promise<void> => new Promise((r) => { setTimeout(r); });
  const land = layGround(ctx), edge = new Edge(def, landOf(def), BAYS), rim = (x: number, z: number): number => -edge.sd(x, z), obstacles: Obstacle[] = []; await breathe();
  const b = new Batch({ seed: 'garden', ground }), on = (x: number, z: number, y = 0): [number, number, number] => [x, ground(x, z) + y, z];
  b.at([HOUSE.x, HOUSE.y - 0.04, HOUSE.z], HOUSE.rot, () => teahouse(b)); vermilionBridge(b); yatsuhashi(b); moonGate(b); await breathe();
  setRocks(b, obstacles); kerb(b); b.at([KOGETSU.x, 0.61, KOGETSU.z], 0, () => kogetsudai(b, KOGETSU.r, KOGETSU.top, KOGETSU.h));
  b.at(on(LANTERN.x, LANTERN.z, -0.05), 0.35, () => kasuga(b, { s: 1.25, light: 1.3 })); b.at(on(ISLE.x + 1.9, ISLE.z - 1.35, -0.02), 0.6, () => yukimi(b, { s: 1.0 })); b.at(on(-18.4, -12.6, -0.05), 0.5, () => kasuga(b, { s: 0.86, moss: 0.7 })); b.at(on(6.6, 16.7, -0.05), 0.2, () => kasuga(b, { s: 0.72, moss: 0.6 })); b.at(on(-18.2, 6.1, -0.04), 0.9, () => yukimi(b, { s: 0.85 }));
  b.at(on(8.0, -12.9, 0.02), 0.7, () => tsukubai(b)); yotsume(b, FENCE, ground); await breathe();
  for (const r of obstacles) if ('r' in r) land.shade(r.x, r.z, r.r + 0.3, 0.35);
  lanternStone(b); fiveGates(b); foxes(b); moonHare(b); sleeper(b); bells(b); starLantern(b); moonPost(b); await breathe();
  b.at([HOUSE.x - 3.1, HOUSE.y - 0.04 + 0.64, HOUSE.z + 3.62], 0.5, () => sleepingCat(b)); b.at([-7.0, -0.52, 17.3], -1.95, () => heron(b, 0.52)); b.at(on(-17.6, 1.2, 0), 1.75, () => shishiOdoshi(b));
  b.at(on(BENCH.x, BENCH.z, 0.02), BENCH.yaw, () => bench(b)); b.at([9.05, 0.66, 6.4], 2.05, () => rake(b));
  for (const [p, s, e] of [[roadA, 11.9, -1.95], [roadA, 45.4, 1.95], [roadA, 59.4, -1.95], [roadA, 72.4, 1.95], [roadB, 9.5, -1.95], [roadB, 50.7, 1.95]] as const) { const q = p.at(s, e); b.at(on(q.x, q.z, 0), s, () => andon(b, { s: 0.95 })); }
  const built = b.build(); pieces(built.group); group.add(built.group); const engineLights = built.install(engine); await breathe();
  planting(ctx, land, group, rim); group.add(rakedGravel()); await breathe();

  const water = createWater(engine, { kind: 'pond', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-18.5, -14.2, -1.5, 29.5], swell: null, spray: 0, obstacles, tones: ['#c4ecd0', '#86d4c0', '#46a9b0', '#2f7fa0'], clear: 1.5, caustics: 1.35, side: false }); group.add(land.group, water.group);
  const isle = buildPlinth(engine, def, { strata: 'basalt', depth: 1.5, island: { ...ISLAND, trim: [land.group, water.group], dress: grow(group) } }); group.add(isle.group); await breathe();
  // two steps of falling water: a brook out of the hill, a basin where it thinks it over, and the pond
  const brook = createStream(engine, { path: [[-7.78, 3.98, -19.0], [-7.95, 3.9, -18.2], [-8.22, 3.84, -17.12]], width: 1.75, bed: ground, depth: 0.14, fade: { start: 0.5, end: 0.12 } }), basin = createStream(engine, { path: [[-8.4, 2.02, -16.55], [-8.56, 2.0, -15.4], [-8.79, 1.97, -14.22]], width: 2.0, bed: ground, depth: 0.2, fade: { start: 0.15, end: 0.12 }, rocks: [{ x: -8.15, z: -15.1, r: 0.2 }] });
  // the two steps themselves hang in the island's own mesh of falling water (isle.ts); here only what they do to the pond
  const falls = [brook, basin], churn = (dt: number, t: number): void => { const T = Math.min(dt * 60, 3); for (const [i, u] of [-0.5, 0.1, 0.6].entries()) { const k = Math.sin(t * (9 + i * 1.7) + i * 2.4); if (k > 0.4) water.addFoam(FOOT.x + u, FOOT.z, 1.15, 0.14 * T); water.churn(FOOT.x + u + Math.sin(t * 5 + i) * 0.3, FOOT.z + Math.cos(t * 4.3 + i * 2) * 0.3, 0.6, k * 0.03 * T); } // and a little white in front of every stone in the lip, where the water has to choose
    for (const [i, [x, z, r]] of LIP_STONES.entries()) if (i && Math.sin(t * 2.1 + i * 1.9) > -0.3) { const l = Math.hypot(x, z); water.addFoam(x - (x / l) * r * 0.9, z - (z / l) * r * 0.9, 0.5 + 0.4 * r, 0.05 * T); } }; for (const f of falls) group.add(f.group); await breathe();
  const lamp = new RoundWindow(), hearth = Hearth.for(engine, def), rune = new RuneRing([LANTERN.x, ground(LANTERN.x, LANTERN.z) + 0.125, LANTERN.z], { cd: def.mechs[0].cd, colour: '#ff9ad0', r: LANTERN_SLAB.r, skin: (own) => light(Light.Rune, own) }), sky = new SkyLanterns(engine, quality.name === 'low' ? 2 : 3); even(rune.mesh.geometry); group.add(lamp.mesh, hearth.group, rune.mesh, sky.mesh);
  // every lantern knows how far it is from the big one: the wonder reaches it after so many seconds
  const lit = built.group.children.length ? engineLights.map((l) => ({ l, i: l.intensity, n: l.night, k: 0, wait: Math.hypot(l.pos.x - LANTERN.x, l.pos.z - LANTERN.z) * 0.065 })) : [];
  const koi = new Koi(quality.name === 'low' ? 8 : quality.name === 'medium' ? 13 : 16, water), raft = petalRaft([{ x: -5.6, z: -6, r: 4 }, { x: -5.4, z: -3, r: 3.2 }, { x: -15.4, z: 6.5, r: 3.4 }, { x: -4.6, z: 9, r: 3 }, { x: -10, z: 2, r: 5 }, { x: -7, z: 12, r: 3.5 }, { x: -10, z: 20, r: 6 }], quality.name === 'low' ? 130 : 340), moon = new Moon(water, BRIDGE), lotus = new Lotus(), leap = new LightKoi(water), dragon = new PaperDragon(), flies = new Fireflies(quality.name === 'low' ? 24 : 54), kindle = new Kindle(lit.map(({ l, i, wait }) => ({ x: l.pos.x, y: l.pos.y, z: l.pos.z, size: 0.7 + 0.055 * i, wait }))); group.add(flies.mesh, kindle.mesh, koi.mesh, raft, moon.group, lotus.mesh, leap.mesh, dragon.mesh);
  const gates = mouths(engine, def); group.add(gates.group);
  let want = 0, flare = 0, lean = 0, clock = -1, last = 'idle'; const fire = built.nodes.foxfire, was = new THREE.Vector3(9, 9, 9), base = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** the light of the night comes from the moon: when it leans in, every shadow in the garden turns with it */
  const swing = (angle: number): void => { const d = engine.air.sunDir; if (!d.equals(was)) base.copy(d); if (Math.abs(angle) < 1e-4) { if (d.equals(was)) { d.copy(base); U.uSunDir.value.copy(d); } was.set(9, 9, 9); return; } d.copy(base).applyAxisAngle(UP, angle); was.copy(d); U.uSunDir.value.copy(d); };
  return {
    group, gates, atmosphere: DAYLIGHT, wind: { dir: 105, strength: 0.28, gust: 0.4 },
    weather: [{ kind: 'petals', amount: 0.4 }],
    update(dt, t, day, night) {
      water.update(dt, t); built.update(dt, t, night); koi.update(dt, t); for (const f of falls) f.update(dt, t); churn(dt, t); const up = moonRise(day);
      // the wonder: first the big lantern, then one after another as the news gets round, and the moon comes to see
      if (clock >= 0) clock += dt; flare += (want - flare) * Math.min(1, dt * (want > flare ? 5 : 1.2)); lean += (Math.max(0, want * 2 - 1) - lean) * Math.min(1, dt * (want > 0.9 ? 1.5 : 0.9)); if (lean < 0.0005) lean = 0;
      for (const o of lit) { const to = want === 0 ? 0 : want < 1 ? (o.wait < 0.2 ? 0.8 : 0) : clock > o.wait ? 1 + 0.9 * Math.exp(-(clock - o.wait) * 2.6) : 0; if (o.k === to) continue; o.k += (to - o.k) * Math.min(1, dt * (to > o.k ? 9 : 1.2)); if (Math.abs(to - o.k) < 0.004) o.k = to; o.l.intensity = o.i * (1 + 1.6 * o.k); o.l.night = o.n * (1 - 0.8 * Math.min(1, o.k)); }
      kindle.update(clock, lean * 1.2); flies.update(smooth(0.40, 0.5, day) * smooth(0.97, 0.92, day)); moon.update(day, t, lean); swing(0.24 * lean * up); lotus.update(dt, Math.max(up, lean), lean); leap.update(dt, Math.max(smooth(0.5, 1, up), lean)); foxfire(fire, t, Math.max(night, lean)); lamp.update(dt); hearth.update(dt); rune.update(dt); sky.update(dt, night);
    },
    onMech(_i, phase, p) { if (phase === 'warn') want = 0.55; else if (phase === 'active') { if (last !== 'active') { sky.fire(); clock = 0; } want = 1; } else want = 0; last = phase; rune.phase(phase, p); },
    onLamp(hp, age) { lamp.health(hp, age); hearth.health(hp, age); },
    beauty: [
      { pos: [-30, 10, 74], look: [-0.5, -1.6, -2], fov: 41, day: 0.66 },
      { pos: [-10.5, 2.9, 30], look: [-8.6, 5.6, -8], fov: 50, day: 0.62, aperture: 0.03 },
      { pos: [-13.5, 16, 45], look: [-1.9, 0.9, -3.5], fov: 32, day: 0.28, aperture: 0.28 },
      { pos: [-5.7, 2.5, 13.2], look: [-9.7, 0.95, 0.5], fov: 36, day: 0.14, aperture: 0.6 },
    ],
    dispose() { water.dispose(); land.dispose(); built.dispose(); moon.dispose(); lamp.dispose(); hearth.dispose(); rune.dispose(); isle.dispose(); lotus.dispose(); leap.dispose(); dragon.dispose(); kindle.dispose(); flies.dispose(); sky.dispose(); for (const f of falls) f.dispose(); koi.mesh.geometry.dispose(); raft.geometry.dispose(); },
  };
};
