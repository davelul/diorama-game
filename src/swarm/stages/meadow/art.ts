/**
 * The Meadow, put on the table. land.ts where things stand · light.ts the night · green.ts what grows · farm.ts, feast.ts, shore.ts what was built · air.ts what flies, burns and rolls.
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, type Built } from '@/kit';
import type { SwarmEvent } from '../../types';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { createStream, createWater } from '@/render/water';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { seeThrough } from '../kit/see';
import { skyOnWater } from '../kit/skywater';
import { trails } from '../kit/trail';
import { noise2, smooth } from '@/core/math';
import { BARN, BOATHOUSE, BROOK_HALF, FIELD, FIRE, HALF, POLE, STAGE, WATER_Y, brookX, brookY, ground, shoreZ } from './land';
import { NIGHT } from './light';
import { green } from './green';
import { crossing, dance, glade, lamps, maypole } from './feast';
import { farm, fields } from './farm';
import { shore } from './shore';
import { Rolling, bonfire, fireflies } from './air';

export const buildArt: ArtBuilder = async ({ def, engine, rng, quality }) => {
  const group = new THREE.Group(); group.name = 'meadow'; const T0 = performance.now(), took: string[] = []; const lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); };
  // ---- ground: one calm green, two drifts of it, the mown field, sand
  const field = m.box(FIELD.x, FIELD.z, FIELD.hx, FIELD.hz, FIELD.rot, 0.8), stripe = (x: number, z: number): number => (Math.sin((x * Math.sin(0.35) + z * Math.cos(0.35)) * 1.9) > 0 ? 1 : 0), rim = m.shore(-9, 0.42, 0.14);
  const tr = trails(def, { grow: 0.5 }), ring = (x: number, z: number): number => { const r = Math.hypot(x - POLE.x, z - POLE.z); if (r < 3.6 || r > 6.8) return 0; const d = Math.abs(r - 5.2) + 1.3 * (noise2(x * 0.5, z * 0.5) - 0.5) + 0.6 * (noise2(x * 1.8, z * 1.8) - 0.5) + 1.2 * smooth(0.6, 0.8, noise2(x * 0.9 + 3, z * 0.9)); return 1 - smooth(0.34, 0.46, d); }; // where they danced round the pole
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'grass', color: '#7aaa5a' }, { tex: 'grass', color: '#649850', mask: (x, z, h, sl, p) => m.patches(0.035, 0.4, 0.05, 3)(x, z, h, sl, p) * smooth(19, 27, Math.hypot(x - POLE.x, z - POLE.z)) }, { tex: 'grass', color: '#a3bf66', mask: m.any(tr.worn, m.all(m.patches(0.045, 0.2, 0.05, 11), m.not(field), (x, z) => smooth(19, 27, Math.hypot(x - POLE.x, z - POLE.z))), m.disc(POLE.x, POLE.z, 6, 1.8)) },
    { tex: 'dryGrass', color: '#b8b86c', mask: field }, { tex: 'dryGrass', color: '#ccc884', mask: (x, z, h, s, p) => field(x, z, h, s, p) * stripe(x, z) },
    { tex: 'dirt', color: '#9ea08c', mask: m.any(tr.bare, ring, m.box(BARN.x, BARN.z + 7.2, 5.4, 2.2, 0, 1.6), m.disc(FIRE.x, FIRE.z, 3.7, 1.3)) },
    { tex: 'sand', color: '#dcc8a2', mask: rim },
    { tex: 'pebbles', color: '#8f9488', mask: (x, z) => (z < 41 && Math.abs(x - brookX(z)) < BROOK_HALF + 0.35 ? 1 : 0) },
  ], road: null, plot: null, ledge: null, step: 0.32, shore: WATER_Y, macro: { a: '#f4f4cc', b: '#bcdcd8', amount: 0.62 } });
  group.add(land.group); lap('ground');
  land.shadeBox(BARN.x, BARN.z, BARN.hx, BARN.hz, 0, 1.2, 0.6); land.shadeBox(BOATHOUSE.x, BOATHOUSE.z, BOATHOUSE.hx, BOATHOUSE.hz, 0, 1, 0.6); land.shadeBox(STAGE.x, STAGE.z, STAGE.hx, STAGE.hz, 0, 0.8, 0.5);
  // ---- water: the sea with its long swell, and the brook that has somewhere to be
  const sea = createWater(engine, { kind: 'sea', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [-HALF, 12, HALF, HALF], swell: { dir: 200, amp: 0.1, period: 3.4, sets: 0.7 }, tones: ['#9fe6e0', '#58bcd6', '#2f86c0', '#2560a4'], obstacles: [{ x: 21, z: 52, r: 1.6 }] }); group.add(sea.group);
  const path: [number, number, number][] = []; for (let z = -HALF; z <= 40; z += 4) path.push([brookX(z), brookY(z), z]);
  const brook = createStream(engine, { path, width: BROOK_HALF * 2 + 1.5, bed: ground, depth: 0.32, speed: 0.9, kind: 'lake', cut: 'start', white: 0.5, tones: ['#9adcd0', '#4fa9bd', '#2f80aa', '#24608f'], fade: { end: 1.2 } });  group.add(brook.group);
  // the sky has fallen into the water: stars down the brook and across the bay, and a moon in each
  const low = quality.name === 'low', stars: [number, number, number][] = [], sr = rng.fork('sky'); for (let z = -53; z < 37; z += low ? 2.6 : 1.7) stars.push([brookX(z) + sr.range(-0.85, 0.85), brookY(z), z]); for (let k = 0; k < (low ? 40 : 80); k++) { const x = sr.range(-52, 54), z = shoreZ(x) + sr.range(2.5, 14); if (z < 54.5) stars.push([x, WATER_Y + 0.1, z]); }
  group.add(skyOnWater(stars, [25.6, brookY(15.6), 15.6, 0.72]), skyOnWater([], [31, WATER_Y + 0.1, 46.4, 1.9])); lap('water');
  // ---- what grows, then the table it stands on
  const plants = green(engine, def, rng, land); lap('green'); group.add(plants.group);
  const plinth = buildPlinth(engine, def, { strata: 'loam', wood: 'walnut' }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group); lap('plinth');
  // ---- what was built: one batch for each quarter of the land and one for the middle, so that only what is near is drawn
  const quarters = ['nw', 'ne', 'sw', 'se'].map((n) => new Batch({ seed: 'meadow-' + n, ground })), q = (x: number, z: number): Batch => quarters[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)], mid = new Batch({ seed: 'meadow-mid', ground });
  const swell = (x: number, z: number): number => (sea.heightAt(x, z) ?? WATER_Y) - WATER_Y; maypole(mid); crossing(mid); lamps(q); dance(q(1, -1)); glade(q(-1, -1)); farm(q); fields(q, low); shore(q, swell);
  const built: Built[] = [mid, ...quarters].map((b) => b.build()); for (const b of built) { group.add(b.group); b.install(engine); } lap('built');
  const fire = bonfire(engine, FIRE.x, FIRE.z, 1.35), flies = fireflies(low ? 90 : 220), hay = new Rolling(engine); group.add(fire, flies, hay.group);
  const see = [seeThrough(plants.tall, engine), ...built.map((b) => seeThrough(b.group, engine, { rx: 4.6, rz: 4, from: 2.3, to: 3.4 }))]; land.settle(group); cutGround(land); const seen = new InView().add(group), dusk = new Dusk(engine, { shade: 0.46 }).add(group); lap('all');
  console.info('[v] meadow', took.join(' · '), '· kit', built.map((b) => (b.tris / 1e3).toFixed(0)).join('+') + 'k');
  return {
    group, atmosphere: NIGHT, wind: { dir: 20, strength: 0.4, gust: 0.7 },
    update(dt, t, day, night) { dusk.update(day); sea.update(dt, t); brook.update(dt, t); for (const b of built) b.update(dt, t, night); hay.update(dt); for (const s of see) s.update(); seen.update(engine); },
    onEvent(e: SwarmEvent) { if (e.e === 'arena' && e.what === 'hay') hay.go(e); },
    dispose() { dusk.dispose(); sea.dispose(); brook.dispose(); land.dispose(); hay.dispose(); for (const b of built) b.dispose(); },
  };
};
