/**
 * The Meadow: Midsummer Eve on an island at the edge of the sky. land.ts where things stand · light.ts the night · green.ts what grows · farm.ts, feast.ts, shore.ts what was built · beasts.ts dragons of wood and bone · glyphs.ts signs that wake · air.ts what flies, burns and rolls · sky.ts what is outside the rim.
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import type { Outcrop, Peak } from '@/kit/island';
import { Batch, type Built } from '@/kit';
import type { SwarmEvent } from '../../types';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { createStream, createWater } from '@/render/water';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { seeThrough } from '../kit/see';
import { noise2, smooth } from '@/core/math';
import { APPLES, BARN, BOATHOUSE, BROOK_HALF, FIELD, FIRE, HALF, POLE, STAGE, WATER_Y, brookX, brookY, ground, shoreZ } from './land';
import { NIGHT } from './light';
import { green } from './green';
import { loop, tread } from './tread';
import { reveal } from './reveal';
import { skyOnWater } from './moonwater';
import { pour, skirt } from './skirt';
import { Gems } from '../kit/isle';
import { STAR, barrow, crossing, dance, glade, hollow, lamps, starpole } from './feast';
import { farm, fields } from './farm';
import { shore } from './shore';
import { Rolling, bonfire, fireflies, wisps } from './air';
import { Signs } from './glyphs';
import { Skein, moored } from './sky';
import { serpent } from './beasts';

/** the land runs out in two horns on either side of the wide fall; the keel hangs west of the middle, a lesser one under the birches, a small one under the barrow */
const PEAKS: Peak[] = [{ x: -9, z: 5, h: 54, r: 32 }, { x: 27, z: -17, h: 38, r: 21 }, { x: -37, z: -24, h: 26, r: 14 }], VEINS: [number, number][] = [[-HALF, 22], [HALF, -4], [-6, -HALF], [-22, HALF]];
const CROPS: Outcrop[] = [{ x: -22, z: HALF, w: 9, out: 4.2, turf: false }, { x: 22.5, z: HALF, w: 10.5, out: 5.0, turf: false }, { x: HALF, z: 22, w: 11, out: 4.6, lantern: 1.7 }, { x: HALF, z: -17, w: 7.5, out: 3.0 }, { x: HALF, z: -43, w: 13, out: 5.6, tree: 4.2 },
  { x: 8, z: -HALF, w: 9, out: 3.4 }, { x: -22, z: -HALF, w: 14, out: 5.8, arch: 5.2 }, { x: -HALF, z: -39, w: 8, out: 3.4, tree: 3.4 }, { x: -HALF, z: -10, w: 13, out: 5.4, spire: 3.4 }, { x: -HALF, z: 30, w: 9.5, out: 4.0, crystal: 1.6 }];

export const buildArt: ArtBuilder = async ({ def, engine, rng, quality }) => {
  const group = new THREE.Group(); group.name = 'meadow'; const T0 = performance.now(), took: string[] = []; const lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); };
  // ---- ground: one calm green, two drifts of it, the mown field, sand
  const field = m.box(FIELD.x, FIELD.z, FIELD.hx, FIELD.hz, FIELD.rot, 0.8), stripe = (x: number, z: number): number => (Math.sin((x * Math.sin(0.35) + z * Math.cos(0.35)) * 1.9) > 0 ? 1 : 0), rim = m.shore(-9, 0.42, 0.14);
  const tr = tread(def), ring = loop(POLE.x, POLE.z, 5.2, 1.9); // where they danced round the pole
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'grass', color: '#82b84a' }, { tex: 'grass', color: '#6ca442', mask: (x, z, h, sl, p) => m.patches(0.035, 0.4, 0.05, 3)(x, z, h, sl, p) * smooth(19, 27, Math.hypot(x - POLE.x, z - POLE.z)) }, { tex: 'grass', color: '#a8c956', mask: m.any(tr.worn, m.all(m.patches(0.045, 0.2, 0.05, 11), m.not(field), (x, z) => smooth(19, 27, Math.hypot(x - POLE.x, z - POLE.z))), m.disc(POLE.x, POLE.z, 6, 1.8)) },
    { tex: 'dryGrass', color: '#c0bd62', mask: field }, { tex: 'dryGrass', color: '#d6cd7a', mask: (x, z, h, s, p) => field(x, z, h, s, p) * stripe(x, z) },
    { tex: 'dirt', color: '#c9a878', mask: m.any(tr.bare, ring, m.box(BARN.x, BARN.z + 7.2, 5.4, 2.2, 0, 1.6), m.disc(FIRE.x, FIRE.z, 3.7, 1.3)) },
    { tex: 'sand', color: '#dcc8a2', mask: rim },
    { tex: 'pebbles', color: '#8f9488', mask: (x, z) => (z < 41 && Math.abs(x - brookX(z)) < BROOK_HALF + 0.35 ? 1 : 0) },
  ], road: null, plot: null, ledge: null, step: 0.32, shore: WATER_Y, macro: { a: '#fbf3c0', b: '#c4e0c0', amount: 0.55 } });
  group.add(land.group); lap('ground');
  land.shadeBox(BARN.x, BARN.z, BARN.hx, BARN.hz, 0, 1.2, 0.6); land.shadeBox(BOATHOUSE.x, BOATHOUSE.z, BOATHOUSE.hx, BOATHOUSE.hz, 0, 1, 0.6); land.shadeBox(STAGE.x, STAGE.z, STAGE.hx, STAGE.hz, 0, 0.8, 0.5);
  // ---- water: the sea with its long swell, and the brook that has somewhere to be
  const sea = createWater(engine, { kind: 'sea', side: false, bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-HALF, 12, HALF, HALF], swell: { dir: 200, amp: 0.1, period: 3.4, sets: 0.7 }, tones: ['#9fe6e0', '#58bcd6', '#2f86c0', '#2560a4'], obstacles: [{ x: 21, z: 52, r: 1.6 }] }); group.add(sea.group);
  const path: [number, number, number][] = []; for (let z = -HALF; z <= 40; z += 4) path.push([brookX(z), brookY(z), z]);
  const brook = createStream(engine, { path, width: BROOK_HALF * 2 + 1.5, bed: ground, depth: 0.32, speed: 0.9, kind: 'lake', cut: 'start', white: 0.5, tones: ['#9adcd0', '#4fa9bd', '#2f80aa', '#24608f'], fade: { end: 1.2 } });  group.add(brook.group);
  // the sky has fallen into the water: stars down the brook and across the bay, and a moon in each
  const low = quality.name === 'low', stars: [number, number, number][] = [], sr = rng.fork('sky'); for (let z = -53; z < 37; z += low ? 2.6 : 1.7) stars.push([brookX(z) + sr.range(-0.85, 0.85), brookY(z), z]); for (let k = 0; k < (low ? 40 : 80); k++) { const x = sr.range(-52, 54), z = shoreZ(x) + sr.range(2.5, 14); if (z < 54.5) stars.push([x, WATER_Y + 0.1, z]); }
  group.add(skyOnWater(stars, [[25.6, brookY(15.6), 15.6, 0.72], [31, WATER_Y + 0.1, 46.4, 2.1]])); lap('water');
  // ---- what grows, then the island it stands on
  const plants = green(engine, def, rng, land); lap('green'); group.add(plants.group);
  const plinth = buildPlinth(engine, def, { strata: 'loam', island: {
    look: 'loam', crystal: 'aether', turf: ['#7d9f3c', '#cdd75a'], bloom: '#ffd24a', water: sea, depth: 54, peaks: PEAKS, outcrops: CROPS, veins: VEINS,
    falls: [{ x: 0, z: HALF, width: 30, speed: 2.8, flow: 1.2 }, { x: -31, z: HALF, width: 3, speed: 1.8 }, { x: 33, z: HALF, width: 3, speed: 1.8 }],
    dress: (k) => { skirt(k, { half: HALF, peaks: PEAKS, keep: VEINS, seed: 3 }); pour(k, 0, { back: 0.5, n: 12, size: 3.8 }); pour(k, 1); pour(k, 2);
      // the brook comes out of a cleft at the northern rim, between two stones that lean together
      const x = brookX(-HALF), y = brookY(-HALF); k.rocks.mass(y + 6, 20); for (const [dx, h, l] of [[-2.9, 5.2, 0.9], [2.9, 4.4, -0.8], [0.3, 3.2, 0.2]] as const) k.rocks.spire({ x: x + dx, z: -HALF - (dx > 2 || dx < -2 ? 0.9 : 2.2), foot: y - 1.4, r: 1.5, h, lean: [l, 0.3], moss: 0.5 }); k.crystals.cluster({ at: [x - 1.2, y + 0.4, -HALF - 1.6], dir: [0.2, 1, 0.3], r: 0.3, len: 2.1, n: 5, on: k.rocks }); k.air.halo(x - 1.2, y + 1.3, -HALF - 1.4, 2.4, k.glow, 0.8); },
  } }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group); lap('plinth');
  // ---- what was built: one batch for each quarter of the land and one for the middle, so that only what is near is drawn
  const quarters = ['nw', 'ne', 'sw', 'se'].map((n) => new Batch({ seed: 'meadow-' + n, ground })), q = (x: number, z: number): Batch => quarters[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)], mid = new Batch({ seed: 'meadow-mid', ground });
  const swell = (x: number, z: number): number => (sea.heightAt(x, z) ?? WATER_Y) - WATER_Y; starpole(mid); crossing(mid); lamps(q); dance(q(1, -1)); hollow(q(1, -1)); const signs = new Signs(); for (const s of barrow(q(1, -1))) signs.add(...s); glade(q(-1, -1));
  // it came down the brook to the sea, once, and was nearly there
  { const Z = (t: number): number => 7.6 + t * 12.6; serpent(q(1, 1), (t) => [brookX(Z(t)) + 0.55 * Math.sin(t * 9), brookY(Z(t)), Z(t)], (t) => -0.28 + 0.82 * Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - 0.45 * t) + (t > 0.9 ? 0.25 : 0), 24, 0.95); } farm(q); fields(q, low); shore(q, swell);
  const built: Built[] = [mid, ...quarters].map((b) => b.build()); for (const b of built) { group.add(b.group); b.install(engine); } lap('built');
  const fire = bonfire(engine, FIRE.x, FIRE.z, 1.35), flies = fireflies(low ? 90 : 220), hay = new Rolling(engine); group.add(fire, flies, hay.group, signs.build(), wisps([...APPLES.map((p): [number, number, number] => [p.x, ground(p.x, p.z) + 2.2, p.z]), ...APPLES.slice(0, low ? 1 : 3).map((p): [number, number, number] => [p.x + 2, ground(p.x + 2, p.z + 1) + 1.3, p.z + 1])]));
  const gems = new Gems('meadow', 'aether'); gems.one([STAR[0], ground(POLE.x, POLE.z) + STAR[1] - 0.62, STAR[2]], [0, 1, 0], 0.30, 1.25, 1.2).halo(STAR[0], ground(POLE.x, POLE.z) + STAR[1], STAR[2], 2.6, 0.9, '#bfe4ff'); { const y = ground(21, 52) + 1.5; gems.grow([21, y, 52], 1.9, { r: 0.26, n: 5, light: 1 }); } group.add(gems.build());
  // outside the rim: drawn only when the picture reaches it
  const out = new Batch({ seed: 'meadow-out', ground: null }); moored(out); const outer = out.build(), geese = low ? null : new Skein(), hang = plinth.group.getObjectByName('embeds') ?? group; outer.group.traverse((o) => { o.castShadow = false; o.userData.noContact = o.userData.noFit = true; }); hang.add(outer.group); if (geese) hang.add(geese.mesh);
  const see = [reveal(plants.tall, engine, { open: 2.6, band: 2.2, foot: 1.1 }), ...built.map((b) => seeThrough(b.group, engine, { rx: 4.6, rz: 4, from: 2.3, to: 3.4 }))]; land.settle(group); cutGround(land); const seen = new InView().add(group), dusk = new Dusk(engine, { from: [0.17, 0.3], shade: 0.46 }).add(group); lap('all');
  console.info('[v] meadow', took.join(' · '), '· kit', built.map((b) => (b.tris / 1e3).toFixed(0)).join('+') + 'k');
  return {
    group, atmosphere: NIGHT, wind: { dir: 20, strength: 0.4, gust: 0.7 },
    update(dt, t, day, night) { dusk.update(day); sea.update(dt, t); brook.update(dt, t); for (const b of built) b.update(dt, t, night); hay.update(dt); outer.update(dt, t, night); geese?.update(t); signs.power.value = 0.10 * night + 0.90 * smooth(0.34, 0.46, day) * smooth(0.72, 0.60, day) + 0.04; for (const s of see) s.update(); seen.update(engine); },
    onEvent(e: SwarmEvent) { if (e.e === 'arena' && e.what === 'hay') hay.go(e); },
    dispose() { dusk.dispose(); sea.dispose(); brook.dispose(); land.dispose(); hay.dispose(); gems.dispose(); outer.dispose(); geese?.dispose(); plinth.dispose(); for (const b of built) b.dispose(); },
  };
};
