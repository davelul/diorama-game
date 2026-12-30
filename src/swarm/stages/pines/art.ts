/**
 * The Pines, put on the table. land.ts where things stand · light.ts the night · green.ts what grows · church.ts and camp.ts what was built · air.ts mist and moonlight.
 * The crowns hang ten units up: they frame the picture and open over the figure (../kit/see.ts), their shadows stay on the moss.
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import type { SwarmEvent } from '../../types';
import { Batch, flock, type Built } from '@/kit';
import { buildPlinth } from '@/kit/plinth';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { createWater } from '@/render/water';
import { smoke } from '@/levels/cove/air';
import { smooth } from '@/core/math';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { seeThrough } from '../kit/see';
import { skyOnWater } from '../kit/skywater';
import { trails } from '../kit/trail';
import { ANTS, CHURCH, HUT, JETTY, KILN, LANDING, RUNE, STORE, TARN, TROLL, WATER_Y, bank, grove, ground } from './land';
import { NIGHT } from './light';
import { green } from './green';
import { camp, runestone } from './camp';
import { mist, shafts, wisps } from './air';

/** the angle of the bell at time t */
export type MakeBell = (t: number, dt: number) => number;
export const buildArt: ArtBuilder = async ({ def, engine, rng, quality }) => {
  const group = new THREE.Group(); group.name = 'pines'; const T0 = performance.now(), took: string[] = [], lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); }, low = quality.name === 'low';
  // ---- ground: moss in the glade, needles under the trees, brown water's edge
  const wet = (x: number, z: number): number => bank(x, z);
  const tr = trails(def, { grow: 0.55, wide: 0.45 });
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'moss', color: '#558f66' }, { tex: 'grass', color: '#78a868', mask: m.patches(0.04, 0.42, 0.06, 7) },
    { tex: 'needles', color: '#a5795a', mask: (x, z) => smooth(-0.02, 0.12, grove(x, z) + 0.12 * Math.sin(x * 0.9) * Math.sin(z * 0.8 + 1)) },
    { tex: 'needles', color: '#8f9672', mask: tr.worn }, { tex: 'dirt', color: '#959a8c', mask: m.any(tr.bare, m.disc(KILN.x, KILN.z, KILN.r + 2.2, 1.2), m.disc(ANTS.x, ANTS.z, ANTS.r + 0.9, 0.8), m.box(LANDING.x, LANDING.z, 6, 2.8, 0, 1.2)) },
    { tex: 'mud', color: '#5f5a52', mask: (x, z) => (wet(x, z) < 0.9 ? 1 : 0) }, { tex: 'rock', color: '#98a0ac', mask: m.onSlope(0.8, 1.2) },
  ], road: null, plot: null, ledge: null, step: 0.32, shore: WATER_Y, macro: { a: '#eef4cc', b: '#b4d8d8', amount: 0.5 } });
  group.add(land.group); land.shadeBox(CHURCH.x, CHURCH.z, CHURCH.hx, CHURCH.hz, 0, 1.4, 0.6); land.shadeBox(HUT.x, HUT.z, HUT.hx, HUT.hz, 0.12, 1, 0.5); land.shadeBox(STORE.x, STORE.z, STORE.hx, STORE.hz, 0, 1.2, 0.5); land.paint('dirt', RUNE.x, RUNE.z, 2.6, 0.7); land.paint('needles', TROLL.x, TROLL.z, 5, 0.6); lap('ground');
  const tarn = createWater(engine, { kind: 'lake', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [TARN.x - 17, TARN.z - 12, TARN.x + 17, TARN.z + 12], tones: ['#6fb8a8', '#2f7f88', '#1d5470', '#173c5c'], obstacles: [{ x: JETTY.x + 6, z: JETTY.z + 2.3, r: 0.8 }] }); group.add(tarn.group);
  const stars: [number, number, number][] = [], sr = rng.fork('sky'); for (let k = 0; k < 600 && stars.length < (low ? 24 : 46); k++) { const x = TARN.x + sr.range(-14, 14), z = TARN.z + sr.range(-9, 9); if (bank(x, z) < -1 && Math.hypot(x - 36, z - 21) > 2.6) stars.push([x, WATER_Y, z]); } group.add(skyOnWater(stars, [36, WATER_Y, 21, 1.05])); lap('water');
  const plants = green(engine, def, rng, land); group.add(plants.group); lap('green');
  const plinth = buildPlinth(engine, def, { strata: 'forest', wood: 'walnut' }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group); lap('plinth');
  // ---- the bell: hangs still, is pulled when the arena says so, and takes its time to stop
  let rung = 99, pull = 0, awake = 0; const swing = (_t: number, dt: number): number => { rung += dt; const a = Math.max(0, 1 - rung / 7); return Math.sin(rung * 4.1) * 1.05 * a * a * Math.min(1, rung * 5) + Math.sin(pull * 9) * 0.12 * pull; };
  const quarters = ['nw', 'ne', 'sw', 'se'].map((n) => new Batch({ seed: 'pines-' + n, ground })), q = (x: number, z: number): Batch => quarters[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)], mid = new Batch({ seed: 'pines-mid', ground }); runestone(mid, () => awake); camp(q, swing); flock(q(CHURCH.x, CHURCH.z), { at: [CHURCH.x, 13, CHURCH.z + 2], kind: 'crow', n: 5, r: 7, dy: 2 });
  const built: Built[] = [mid, ...quarters].map((b) => b.build()); for (const b of built) { group.add(b.group); b.install(engine); } lap('built');
  const beams = shafts(low), fog = mist(low), lights = wisps(low ? 14 : 30), puffs = smoke([[KILN.x, ground(KILN.x, KILN.z) + 3.4, KILN.z], [KILN.x + 1.6, ground(KILN.x, KILN.z) + 2.7, KILN.z + 1.2], ...built.flatMap((b) => b.anchors.smoke ?? [])], { color: '#e4e2ee' }); puffs.userData.noContact = true; group.add(beams.mesh, fog.mesh, lights, puffs);
  const see = [seeThrough(plants.tall, engine, { rx: 15, rz: 10, from: 2.4, to: 4.6, leaf: 0.8 }), ...built.map((b) => seeThrough(b.group, engine, { rx: 4.6, rz: 4, from: 2.4, to: 3.6 }))]; land.settle(group); cutGround(land); const seen = new InView().add(group), dusk = new Dusk(engine, { hue: [0.4, 1.06, 1.42], light: 0.5, shade: 0.47 }).add(group); lap('all');
  console.info('[v] pines', took.join(' · '), '· kit', built.map((b) => (b.tris / 1e3).toFixed(0)).join('+') + 'k');
  return {
    group, atmosphere: NIGHT, wind: { dir: 60, strength: 0.22, gust: 0.5 },
    update(dt, t, day, night) { dusk.update(day); tarn.update(dt, t); pull = Math.max(0, pull - dt * 0.6); awake = Math.max(0, Math.min(1, rung * 4) * (1 - rung / 6)); for (const b of built) b.update(dt, t, night); beams.update(day, engine.focus.x, engine.focus.z); fog.update(day); for (const s of see) s.update(); seen.update(engine); },
    onEvent(e: SwarmEvent) { if (e.e === 'arena' && e.what === 'bell') rung = 0; else if (e.e === 'tell' && e.id <= -9) pull = 1; },
    dispose() { dusk.dispose(); tarn.dispose(); land.dispose(); for (const b of built) b.dispose(); },
  };
};
