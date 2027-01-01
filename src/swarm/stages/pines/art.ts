/**
 * The Pines: an island that has gone to forest, with a church in it. land.ts where things stand · light.ts the night · green.ts what grows · church.ts and camp.ts what was built, and what only looks it · spirits.ts faces, toadstools, the stag · ravens.ts · air.ts mist and moonlight.
 * The crowns hang ten units up: they frame the picture, and a tree that stands before the figure steps aside (../meadow/reveal.ts); their shadows stay on the moss.
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { ROCK_LOOKS, type Outcrop, type Peak } from '@/kit/island';
import type { SwarmEvent } from '../../types';
import { Batch, bakeKit, flock, type Built } from '@/kit';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { createWater } from '@/render/water';
import { smoke } from '@/levels/cove/air';
import { noise2, smooth } from '@/core/math';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { seeThrough } from '../kit/see';
import { ANTS, CHURCH, HALF, HUT, JETTY, KILN, LANDING, RUNE, STONES, STORE, STRUCK, TARN, TROLL, WATER_Y, bank, grove, ground } from './land';
import { NIGHT } from './light';
import { green } from './green';
import { camp, runestone } from './camp';
import { mist, shafts, wisps } from './air';
import { Stag, faces, toadstools } from './spirits';
import { Ravens } from './ravens';
import { Gems } from '../kit/isle';
import { bonfire } from '../meadow/air';
import { braid } from '../meadow/braid';
import { tread } from '../meadow/tread';
import { reveal } from '../meadow/reveal';
import { skyOnWater } from '../meadow/moonwater';
import { lip, pour, skirt, spare, thrift, wild } from '../meadow/skirt';

/** a steep island: spires and bare shoulders in the north, a long tongue of moss in the south-west, the keel under the glade and two lesser points that lean away from each other */
const PEAKS: Peak[] = [{ x: 11, z: -9, h: 54, r: 30 }, { x: -27, z: 15, h: 38, r: 22 }, { x: 37, z: 25, h: 25, r: 13 }], VEINS: [number, number][] = [[-HALF, 15], [HALF, -14], [20, -HALF], [-22, HALF]];
const CROPS: Outcrop[] = [{ x: -34, z: HALF, w: 14, out: 5.6, crystal: 1.4 }, { x: -9, z: HALF, w: 7.5, out: 2.8 }, { x: 12, z: HALF, w: 11, out: 4.4, turf: true }, { x: HALF, z: 0, w: 8, out: 3.2 }, { x: HALF, z: -33, w: 13, out: 5.4, spire: 7.5 }, { x: 41, z: -HALF, w: 12, out: 5.6, tree: 5.4 },
  { x: 5, z: -HALF, w: 8, out: 3.4, spire: 4.6 }, { x: -28, z: -HALF, w: 13, out: 5.2, spire: 9 }, { x: -HALF, z: -35, w: 9, out: 3.8, tree: 4.4 }, { x: -HALF, z: -5, w: 13.5, out: 5.8, arch: 6.0 }, { x: -HALF, z: 37, w: 8.5, out: 3.4 }];

/** the angle of the bell at time t */
export type MakeBell = (t: number, dt: number) => number;
export const buildArt: ArtBuilder = async ({ def, engine, rng, quality }) => {
  const group = new THREE.Group(); group.name = 'pines'; const T0 = performance.now(), took: string[] = [], lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); }, low = quality.name === 'low';
  /** trodden bare, with an edge nobody drew with a ruler */
  const lump = (cx: number, cz: number, rx: number, rz: number) => (x: number, z: number): number => { const k = Math.hypot((x - cx) / rx, (z - cz) / rz); return k > 1.4 ? 0 : smooth(1.03, 0.82, k + (noise2(x * 0.33 + 7, z * 0.33) - 0.5) * 0.42 + (noise2(x * 1.1, z * 1.1 + 5) - 0.5) * 0.12); };
  // ---- ground: moss in the glade, needles under the trees, brown water's edge
  const wet = (x: number, z: number): number => bank(x, z);
  const tr = tread(def, { grow: 0.14 });
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'moss', color: '#5fa456' }, { tex: 'grass', color: '#79b052', mask: m.patches(0.04, 0.42, 0.06, 7) },
    { tex: 'needles', color: '#9a7858', mask: (x, z) => smooth(-0.02, 0.12, grove(x, z) + 0.12 * Math.sin(x * 0.9) * Math.sin(z * 0.8 + 1)) },
    { tex: 'needles', color: '#96a45c', mask: tr.worn }, { tex: 'dirt', color: '#bfa684', mask: m.any(tr.bare, lump(KILN.x, KILN.z, KILN.r + 2.6, KILN.r + 2.4), lump(ANTS.x, ANTS.z, ANTS.r + 1.2, ANTS.r + 1), lump(LANDING.x, LANDING.z + 0.2, 6.8, 3.4)) },
    { tex: 'mud', color: '#5f5a52', mask: (x, z) => (wet(x, z) < 0.9 ? 1 : 0) }, { tex: 'rock', color: '#98a0ac', mask: m.onSlope(0.8, 1.2) },
  ], road: null, plot: null, ledge: null, step: 0.32, shore: WATER_Y, macro: { a: '#f8f4c0', b: '#bcdcc0', amount: 0.5 } });
  group.add(land.group); land.shadeBox(CHURCH.x, CHURCH.z, CHURCH.hx, CHURCH.hz, 0, 1.4, 0.6); land.shadeBox(HUT.x, HUT.z, HUT.hx, HUT.hz, 0.12, 1, 0.5); land.shadeBox(STORE.x, STORE.z, STORE.hx, STORE.hz, 0, 1.2, 0.5); land.paint('dirt', RUNE.x, RUNE.z, 2.6, 0.7); land.paint('needles', TROLL.x, TROLL.z, 5, 0.6); lap('ground');
  const tarn = createWater(engine, { kind: 'lake', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [TARN.x - 17, TARN.z - 12, TARN.x + 17, TARN.z + 12], tones: ['#6fb8a8', '#2f7f88', '#1d5470', '#173c5c'], obstacles: [{ x: JETTY.x + 6, z: JETTY.z + 2.3, r: 0.8 }] }); group.add(tarn.group);
  const stars: [number, number, number][] = [], sr = rng.fork('sky'); for (let k = 0; k < 600 && stars.length < (low ? 24 : 46); k++) { const x = TARN.x + sr.range(-14, 14), z = TARN.z + sr.range(-9, 9); if (bank(x, z) < -1 && Math.hypot(x - 36, z - 21) > 2.6) stars.push([x, WATER_Y, z]); } const mirrored = skyOnWater(stars, [[36, WATER_Y, 21, 1.5]]); group.add(mirrored); lap('water');
  const plants = green(engine, def, rng, land); group.add(plants.group); lap('green');
  const plinth = buildPlinth(engine, def, { strata: 'forest', island: {
    look: { ...ROCK_LOOKS.slate, moss: '#4a8a4a', moss2: '#78ac50' }, crystal: 'verdant', turf: ['#4a8c4a', '#86b854'], bloom: '#e8f0ff', trees: ['#2f8062', '#8cc468'], trim: [land.group],
    depth: 54, peaks: PEAKS, outcrops: CROPS, veins: VEINS,
    falls: [{ x: HALF, z: TARN.z, width: 4.5 }, { x: HALF, z: TARN.z + 7, width: 1.6 }, { x: TARN.x, z: HALF, width: 3.6 }, { x: TARN.x - 6, z: HALF, width: 1.2 }],   // the tarn has no outlet. It comes out of the rock, a long way down
    dress: (k) => { skirt(k, { half: HALF, peaks: PEAKS, keep: VEINS, short: [0.38, 0.78], seed: 8 }); for (const i of [0, 1, 2, 3]) pour(k, i, { back: 0.3 }); for (const [x, z, h, a] of [[-HALF, 31, 1.8, -1], [HALF, -24, 2.2, 1]] as const) { const y = ground(x, z); k.crystals.cluster({ at: [x + a * 0.9, y - 0.7, z], dir: [a * 0.25, 1, 0], r: 0.30, len: h, n: 6, on: k.rocks }); k.air.halo(x + a * 1.0, y + 0.5, z, 2.4, k.glow, 0.8); } },
  } }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group); lip(plinth.group); lap('plinth');
  // ---- the bell: hangs still, is pulled when the arena says so, and takes its time to stop
  let rung = 99, pull = 0, awake = 0; const swing = (_t: number, dt: number): number => { rung += dt; const a = Math.max(0, 1 - rung / 7); return Math.sin(rung * 4.1) * 1.05 * a * a * Math.min(1, rung * 5) + Math.sin(pull * 9) * 0.12 * pull; };
  const quarters = ['nw', 'ne', 'sw', 'se'].map((n) => new Batch({ seed: 'pines-' + n, ground })), q = (x: number, z: number): Batch => quarters[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)], mid = new Batch({ seed: 'pines-mid', ground }); runestone(mid, () => awake); camp(q, swing); const old = faces(q), caps = toadstools(q, low); flock(q(CHURCH.x, CHURCH.z), { at: [CHURCH.x, 13, CHURCH.z + 2], kind: 'crow', n: 5, r: 7, dy: 2 });
  const built: Built[] = [mid, ...quarters].map((b) => b.build()); for (const b of built) { group.add(b.group); b.install(engine); } lap('built');
  const beams = shafts(low), fog = mist(low), lights = wisps(low ? 14 : 30), puffs = smoke([...built.flatMap((b) => b.anchors.smoke ?? [])], { color: '#e4e2ee' }); puffs.userData.noContact = true; const stag = new Stag(), cold = bonfire(engine, STRUCK.x, STRUCK.z, 0.72, ground(STRUCK.x, STRUCK.z) + 0.5, 1); const small = [mirrored, beams.mesh, fog.mesh, lights, puffs, old.mesh, caps.mesh, stag.group, cold]; group.add(...small); braid(small);
  const gems = new Gems('pines', 'verdant'); for (const [x, z, h] of [[RUNE.x + 2.1, RUNE.z - 1.5, 1.1], [STONES[0][0] - 1.1, STONES[0][1] - 0.5, 1.5], [STONES[1][0] + 1.1, STONES[1][1] - 0.4, 1.3], [-37.5, -41.5, 1.8], [49.5, 29.5, 2.0], [-22, -33, 1.5], [26, 11.4, 1.3]] as const) gems.grow([x, ground(x, z), z], h); group.add(gems.build()); const ravens = low ? null : new Ravens(); if (ravens) (plinth.group.getObjectByName('embeds') ?? group).add(...ravens.groups);
  const see = [reveal(plants.tall, engine, { open: 6.5, band: 3, foot: 1.3 }), ...built.map((b) => seeThrough(b.group, engine, { rx: 4.6, rz: 4, from: 2.4, to: 3.6 })), ...(ravens?.groups ?? []).map((g) => seeThrough(g, engine, { from: 90, to: 99 }))]; /* the birds for the sake of the shader: one for everything that was built */ wild(group); land.settle(group); cutGround(land); const seen = new InView().add(group), edge = spare(seen), dusk = new Dusk(engine, { from: [0.17, 0.3], hue: [0.4, 1.06, 1.42], light: 0.5, shade: 0.47 }).add(group); thrift(group); bakeKit(); /* the see-through twins do not ask for their brushwork themselves */ lap('all');
  console.info('[v] pines', took.join(' · '), '· kit', built.map((b) => (b.tris / 1e3).toFixed(0)).join('+') + 'k');
  return {
    group, atmosphere: NIGHT, wind: { dir: 60, strength: 0.22, gust: 0.5 },
    update(dt, t, day, night) { dusk.update(day); tarn.update(dt, t); pull = Math.max(0, pull - dt * 0.6); awake = Math.max(0, Math.min(1, rung * 4) * (1 - rung / 6)); for (const b of built) b.update(dt, t, night); beams.update(day, engine.focus.x, engine.focus.z); fog.update(day); old.update(day, engine.focus.x, engine.focus.z); caps.update(dt, engine.focus.x, engine.focus.z); stag.update(t, day, engine.focus.x, engine.focus.z); ravens?.update(dt, t, night); for (const s of see) s.update(); seen.update(engine); edge.update(); },
    onEvent(e: SwarmEvent) { if (e.e === 'arena' && e.what === 'bell') rung = 0; else if (e.e === 'tell' && e.id <= -9) pull = 1; },
    dispose() { dusk.dispose(); tarn.dispose(); land.dispose(); for (const b of built) b.dispose(); gems.dispose(); stag.dispose(); ravens?.dispose(); plinth.dispose(); },
  };
};
