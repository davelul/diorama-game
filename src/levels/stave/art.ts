/**
 * 3 · The Stave Wood, under the oldest roofs. Each craft lives in its own file; this one puts them on the island and keeps them moving.
 *   land.ts ground and places · isle.ts what it hangs on · atmos.ts the day · church.ts/carving.ts the landmark · buildings.ts the rest · magic.ts skull, mushrooms, guardians, the wonder · forest.ts what grows · life.ts what moves
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, type Built } from '@/kit';
import { createStream, createWater, type Stream, type Water } from '@/render/water';
import { buildTerrain, mask as m, type Mask, type Terrain } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { damp, smooth } from '@/core/math';
import { BELFRY, BOULDERS, BROOK, CHURCH, GATE, GIANTS, SPRUCES, STABBUR, TROLL, WATER_Y, churchLocal, churchPt, ground, lineD, paths, roads, tarnD } from './land';
import { DAYLIGHT } from './atmos';
import { church, GALLERY } from './church';
import { belfry, boulders, bridge, deadwood, edging, graves, lychgate, runestone, stabbur, tarn, troll, walls, yard } from './buildings';
import { growForest } from './forest';
import { gates as makeGates } from './gates';
import { Birds, Fox } from './life';
import { birdhouse, owl } from './wit';
import { Hearth } from '@/view/hearth';
import { ISLE, grow } from './isle';
import { keepOpen } from '../mill/open';
import { Magic } from './magic';
import { ELDER, SKULL } from './places';
import { rays } from './rays';
import { plant } from '@/kit/flora';
import type { V3 } from '@/kit';

const near = (list: { x: number; z: number; r: number }[], a: number, b: number): Mask => (x, z) => { let s = 0; for (const t of list) s = Math.max(s, smooth(t.r + b, t.r + a, Math.hypot(t.x - x, t.z - z))); return s; };
function layGround(engine: Parameters<ArtBuilder>[0]['engine'], def: Parameters<ArtBuilder>[0]['def']): Terrain {
  const trees = near([...GIANTS, ...SPRUCES.map(([x, z, s]) => ({ x, z, r: s * 0.5 }))], 0.6, 3.6); const T = buildTerrain(engine, def, { ground, layers: [
    // three greens and no more: cool moss for the floor of the wood, a lighter lawn where the sun gets in, and a warm coat of needles only right under the big trees
    { tex: 'moss', color: '#54804e', scale: 1.7 },
    { tex: 'needles', color: '#77704c', mask: m.all(trees, m.patches(0.11, 0.62, 0.1, 3), (_x, z) => smooth(2, -6, z)) },
    { tex: 'grass', color: '#729f5a', mask: m.all(m.patches(0.055, 0.44, 0.08, 21), m.not(trees)) },
    { tex: 'rock', tint: '#c9cbc4', mask: m.onSlope(0.85, 1.25) },
    { tex: 'pebbles', color: '#a5a596', mask: m.any(m.all((x, z) => smooth(1.0, 0.5, lineD(x, z, BROOK)), m.above(-0.2)), m.all(m.shore(-0.55, 0.12, 0.1), m.patches(0.3, 0.4, 0.1, 5))) },
    { tex: 'soil', tint: '#8f8270', mask: m.shore(-9, -0.35, 0.2) },
  ], road: { tex: 'dirt', color: '#cfc2a4', scale: 0.55, rut: 0.6, wobble: 0.3, soft: 0.26, strip: 0 }, plot: { tex: 'cobble', color: '#a9aca0', scale: 0.8 }, macro: { a: '#f2f0c8', b: '#a3c8b0', amount: 0.6 } });
  // things press the light out of the ground they stand on
  { const [cx, cz] = churchPt(0, 0); T.shadeBox(cx, cz, SVX, 4.9, CHURCH.rot, 1.3, 0.6); const [ax, az] = churchPt(0, -8); T.shadeBox(ax, az, 3.0, 3.6, CHURCH.rot, 1.2, 0.6); } T.shadeBox(BELFRY.x, BELFRY.z, 1.6, 1.6, BELFRY.rot, 1, 0.55); T.shadeBox(STABBUR.x, STABBUR.z, 1.5, 1.7, STABBUR.rot, 1.1, 0.6); T.shade(TROLL.x, TROLL.z, 2.1, 0.6); T.shade(SKULL.x, SKULL.z, 2.6, 0.55); T.shade(ELDER.x, ELDER.z, 2.6, 0.5); for (const p of BOULDERS) T.shade(p.x, p.z, p.r * 1.7, 0.55); return T;
}
const SVX = 4.2;

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(), t0 = performance.now(); group.name = 'stave'; U.uWaterY.value = WATER_Y; const rng = new Rng('stave-art');
  const breathe = (): Promise<void> => new Promise((r) => setTimeout(r, 0)); const T = layGround(engine, def); group.add(T.group); const t1 = performance.now(); await breathe();

  const b = new Batch({ seed: 'stavkirke', ground: (x, z) => ground(x, z) }); b.at([CHURCH.x, CHURCH.y, CHURCH.z], CHURCH.rot, () => church(b)); belfry(b); lychgate(b); stabbur(b); bridge(b); walls(b); const g = graves(b); runestone(b); troll(b); boulders(b); deadwood(b); yard(b); tarn(b); edging(b); owl(b); birdhouse(b); const magic = new Magic(b, def.mechs[0].cd); group.add(magic.group);
  // stones that make the brook talk
  const wet: { x: number; z: number; r: number }[] = []; { const { stone } = await import('@/kit'); for (let i = 0; i < 46; i++) { const k = rng.int(0, BROOK.length - 2), f = rng.next(), x = BROOK[k][0] + (BROOK[k + 1][0] - BROOK[k][0]) * f + rng.range(-1.1, 1.1), z = BROOK[k][1] + (BROOK[k + 1][1] - BROOK[k][1]) * f + rng.range(-0.5, 0.5), r = rng.range(0.14, 0.38), d = lineD(x, z, BROOK); if (z < -25.4 || tarnD(x, z) < 0.3) continue; b.add(stone(r * 2, r * 1.3, r * 1.8, { rng: b.rng, round: 0.75, detail: 2 }), 'rock', { at: [x, ground(x, z) + r * 0.2, z], rot: rng.next() * 6, color: '#807f7b', top: 'moss', topAmount: d > 0.5 ? 0.6 : 0.1 }); if (d < 0.5 && r > 0.2) wet.push({ x, z, r }); } }
  const tb = performance.now(), built: Built = b.build(); built.install(engine); group.add(built.group); const t2 = performance.now(); await breathe();
  // four real lights do for the gallery what the painted glow cannot: spill onto the grass
  for (const [i, k] of [[0, 1], [1, 0.8], [3, 1], [5, 0.9]]) { const p = GALLERY[i], [x, z] = churchPt(p[0] * 1.45, p[2]); engine.lights.add({ x, y: CHURCH.y + p[1] - 0.2, z, color: '#ff9f48', intensity: 6.5 * k, radius: 7, night: 1, flicker: 0.12, priority: 1.5 }); }
  for (const [i, p] of g.lights.entries()) if (i % 2 === 0) engine.lights.add({ x: p[0], y: p[1], z: p[2], color: '#ff7a30', intensity: 2.6, radius: 3, night: 1, flicker: 0.3, priority: 0.6 });

  const wood = growForest(engine, def, T, rng); group.add(wood.group); const t3 = performance.now(); await breathe();
  const isle = buildPlinth(engine, def, { strata: 'forest', island: { ...ISLE, dress: grow } }); keepOpen(isle.group, paths, roads, ground); group.add(isle.group);
  const water: Water = createWater(engine, { kind: 'pond', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-1, -2.5, 19, 26], side: false, tones: ['#b9e2b4', '#62b99c', '#2a8a8e', '#17566f'], clear: 1.0 }); group.add(water.group);
  const brook: Stream = createStream(engine, { path: BROOK, width: 1.9, bed: ground, depth: 0.2, speed: 1.0, kind: 'lake', rocks: wet, white: 0.55, into: water, rate: 0.35, fade: { end: 0.9 } }); group.add(brook.group);
  const t4 = performance.now(); await breathe();

  // ---- life
  const gates = makeGates(engine, def); group.add(gates.group); const hearth = Hearth.for(engine, def, CHURCH.y); group.add(hearth.group); const ridgeY = CHURCH.y + 10.95, ridge = [-1.9, -1.2, 0.95, 1.7].map((z, i) => { const [x, wz] = churchPt(0, z); return { at: [x, ridgeY, wz] as V3, yaw: CHURCH.rot + Math.PI / 2 + (i % 2 ? Math.PI : 0) }; }); for (const z of [-7.2, -6.5]) { const [x, wz] = churchPt(0, z); ridge.push({ at: [x, CHURCH.y + 9.15, wz], yaw: CHURCH.rot + 1.2 }); } ridge.push({ at: [GATE.x, ground(GATE.x, GATE.z) + 4.72, GATE.z + 0.7], yaw: 0.6 });
  const beams = rays(engine.quality.name === 'low'); group.add(beams.mesh);
  const birds = new Birds(ridge, [...GIANTS.map((t): V3 => [t.x, ground(t.x, t.z) + t.h * 0.62, t.z]), ...SPRUCES.filter((_, i) => i % 2 === 0).map(([x, z, s]): V3 => [x, ground(x, z) + 5.2 * s, z])], engine.quality.name === 'low' ? 26 : 54, engine.quality.name === 'low' ? 0 : 2); group.add(birds.mesh);
  const fox = new Fox([[-26.6, -18.6], [-24.0, -17.2], [-20.2, -16.6], [-16.4, -13.9], [-13.4, -13.3], [-11.4, -14.6], [-11.0, -16.8], [-12.6, -18.0], [-14.6, -16.9], [-17.3, -17.0], [-19.1, -18.7], [-19.4, -21.0], [-21.4, -22.0], [-24.2, -21.5], [-26.0, -20.4]], [{ u: 0.36, secs: 9, sit: true, look: 1.9 }, { u: 0.62, secs: 2.6, sit: false, look: -2.6 }]); group.add(fox.mesh);
  // the boulder has hair, a beard and, on top, a young tree with prospects
  for (const [x, y, z] of built.anchors.trollhead ?? []) { const s = (dx: number, dy: number, dz: number, scale: number, rot: number) => ({ x: x + dx, y: y + dy, z: z + dz, rot, scale, nx: 0, ny: 1, nz: 0, r: (rot * 0.37) % 1 }); group.add(plant(engine, 'sapling', [s(0.1, -0.05, 0, 0.42, 1), s(-0.5, -0.15, 0.1, 0.2, 2)], { lod: 1 }), plant(engine, 'fern', [s(-0.45, -0.12, 0.35, 0.8, 1), s(0.6, -0.15, 0.2, 0.75, 3), s(0.1, -0.05, 0.5, 0.6, 5), s(-0.9, -0.5, -0.2, 0.8, 4)], { lod: 1 }), plant(engine, 'staveLichen', [-0.6, -0.25, 0.1, 0.4].map((k, i) => { const a = TROLL.rot; return s(-0.2 + Math.cos(a) * k + Math.sin(a) * 1.28, -1.62, 0.3 - Math.sin(a) * k + Math.cos(a) * 1.28, 0.75, i); }), { lod: 1 })); }
  const tEnd = performance.now(); if (import.meta.env.DEV) console.warn(`[v] stave: ground ${(t1 - t0).toFixed(0)} parts ${(tb - t1).toFixed(0)} merge ${(t2 - tb).toFixed(0)} forest ${(t3 - t2).toFixed(0)} plinth+water ${(t4 - t3).toFixed(0)} life ${(tEnd - t4).toFixed(0)} ms; build ${Math.round(built.tris / 1000)}k forest ${Math.round(wood.tris / 1000)}k tris`);

  let phase: 'warn' | 'active' | 'idle' = 'idle', prog = -1; const heads = [built.nodes.dragon0, built.nodes.dragon1]; let swing = 0, vel = 0, pull = 0, ringing = 0, clock = 0, fish = 5; const lineY = built.nodes.rope?.position.y ?? 0; const bell = built.nodes.bell, little = built.nodes.ridgebell, line = built.nodes.rope, boat = built.nodes.boat;
  return {
    group, gates, atmosphere: DAYLIGHT(), wind: { dir: 70, strength: 0.22, gust: 0.35 },
    weather: [{ kind: 'pollen', amount: (d) => 0.9 * smooth(0.62, 0.5, d) + 0.6 * smooth(0.94, 1, d) }, { kind: 'fireflies', amount: (d) => 0.75 * smooth(0.52, 0.66, d) * smooth(1, 0.93, d) }],
    update(dt, t, day, night) {
      clock = t; beams.update(day); water.update(dt, t); brook.update(dt, t); built.update(dt, t, night); hearth.update(dt); magic.update(engine, dt, phase, prog); for (const [i, d] of heads.entries()) if (d) d.rotation.z = (0.34 + 0.05 * i) * magic.open + 0.012 * Math.sin(t * 0.8 + i * 2); birds.update(dt, t); fox.update(dt, t);
      // the big bell is a pendulum with a grudge: pulled by the rope, forgiven slowly
      vel += (-swing * 9.5 - vel * (ringing > 0 ? 0.12 : 0.7) + Math.sin(t * 0.7) * 0.012) * dt; swing += vel * dt; if (ringing > 0) ringing -= dt; if (bell) bell.rotation.x = swing; if (little) little.rotation.z = Math.sin(t * 3.6) * Math.min(0.5, Math.abs(swing) * 0.8) + Math.sin(t * 0.9) * 0.02;
      pull = damp(pull, 0, 3.4, dt); if (line) { line.position.y = lineY - pull * 0.85 - Math.max(0, swing) * 0.35; line.rotation.z = Math.sin(t * 0.8) * 0.025; line.rotation.x = Math.sin(t * 0.63 + 1) * 0.02; }
      if (boat) { boat.position.y = -0.12 + 0.018 * Math.sin(t * 0.9) + 0.01 * Math.sin(t * 1.7); boat.rotation.z = 0.022 * Math.sin(t * 0.8 + 1); boat.rotation.x = 0.03 * Math.sin(t * 1.1); boat.rotation.y = 0.32 + 0.06 * Math.sin(t * 0.23); }
      fish -= dt; if (fish < 0) { fish = 4 + rng.next() * 7; const a = rng.next() * 6.28, r = Math.sqrt(rng.next()) * 3; water.splash(8 + Math.cos(a) * r, 4.6 + Math.sin(a) * r * 0.8, 0.16, 0.45); }
    },
    onMech(_i, ph, p) { phase = ph; prog = p; if (phase === 'warn') pull = Math.max(pull, smooth(0, 0.7, p)); else if (phase === 'active' && ringing <= 0 && p < 0.5) { ringing = 2.6; vel = 4.4; birds.ring(clock); fox.spook(); } },
    onLamp(hp, age) { hearth.health(hp, age); },
    dispose() { water.dispose(); brook.dispose(); T.dispose(); built.dispose(); hearth.dispose(); magic.dispose(); isle.dispose(); birds.dispose(); fox.dispose(); beams.dispose(); },
    beauty: [
      { pos: [-34, 13.5, 92], look: [0, -2.6, 0], fov: 40, day: 0.1, aperture: 0.05 },
      { pos: [-15.5, 9.2, 24], look: [1.5, 6.2, -9], fov: 34, day: 0.02, focus: 36, aperture: 0.28 },
      { pos: [-10.6, 1.9, 21.6], look: [-3.4, 3.2, -6], fov: 34, day: 0.45, focus: 5.6, aperture: 0.26 },
      { pos: [12.8, 2.7, 1.4], look: [2.2, 5.3, -10], fov: 39, day: 0.74, focus: 11.5, aperture: 0.35 },
    ],
  };
};
