/**
 * The Dunes, put on the table. land.ts where things stand · dune.ts the maths of a dune · light.ts the night · sand.ts the ground and what blows off it
 *   ruin.ts the hall, the face, the compass, the waymark, the anchor · bones.ts the snake · camel.ts the clockwork camel and the hourglass · camp.ts, beasts.ts, cloth.ts the caravan · lamps.ts a colour for every place · green.ts what grows · chart.ts the sky the whole thing lies on · walls.ts the trick
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, type Built, type V3 } from '@/kit';
import { buildPlinth } from '@/kit/plinth';
import { Motes, createWater } from '@/render/water';
import { damp } from '@/core/math';
import { InView, cutGround } from '../kit/cull';
import { seeThrough } from '../kit/see';
import { Dusk } from '../kit/dusk';
import { PLACES, POOL, WATER_Y, WIND_DEG, ground, height } from './land';
import { NIGHT, ember } from './light';
import { Spindrift, laySand } from './sand';
import { anchor, compass, face, flags, hall, waymark } from './ruin';
import { skeleton } from './bones';
import { clockwork, hourglass } from './camel';
import { camp, pennants } from './camp';
import { beasts } from './beasts';
import { Carpets } from './cloth';
import { lamps } from './lamps';
import { green } from './green';
import { Chart } from './chart';
import { SandWalls } from './walls';

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(); group.name = 'dunes'; const T0 = performance.now(), took: string[] = [], built: Built[] = [], fires: V3[] = []; const lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); };
  // one batch to a landmark: what is not looked at is not drawn
  const batch = (seed: string, fill: (b: Batch) => void, floor = false): Built => { const b = new Batch({ seed, ground: height }); fill(b); const r = b.build(); r.group.name = seed; if (floor) r.group.traverse((o) => { o.userData.noContact = true; o.castShadow = false; }); group.add(r.group); r.install(engine); built.push(r); fires.push(...(r.anchors.fire ?? [])); lap(seed); return r; };
  const sand = laySand(engine, def), T = sand.terrain; group.add(T.group); lap('sand');
  const water = createWater(engine, { kind: 'lagoon', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [POOL.x - 14.5, POOL.z - 12, POOL.x + 14.5, POOL.z + 12], swell: null, edges: { '-x': 'wall', '+x': 'wall', '-z': 'wall', '+z': 'wall' }, tones: ['#b4f4de', '#52dac8', '#1caebc', '#1383a2'], clear: 2.4, ripple: 0.022, caustics: 1.2, foam: 0.12 }); group.add(water.group); lap('water');
  const rugs = new Carpets();
  batch('compass', (b) => { compass(b); flags(b, PLACES.cistern[0], PLACES.cistern[1], 4.1, 22); flags(b, PLACES.pool[0], PLACES.pool[1], 4.0, 20, '#ecd0a8'); }, true);
  batch('hall', hall); batch('face', face); batch('bones', skeleton); batch('camel', clockwork); batch('hourglass', hourglass); batch('waymark', waymark); batch('anchor', (b) => { anchor(b); pennants(b); });
  batch('camp', (b) => camp(b, rugs)); batch('beasts', (b) => beasts(b, rugs)); batch('lamps', lamps); const cloth = rugs.build(); group.add(cloth.mesh); lap('rugs');
  const plants = green(engine, def, rng.fork('green'), T); group.add(plants.group, plants.tall); lap('green');
  const plinth = buildPlinth(engine, def, { strata: [{ tex: 'sand', thick: 0.55, color: '#e3b27c', out: 0.02 }, { tex: 'sandstone', thick: 0.9, color: '#dc9a78', flat: 0.8, out: 0.05 }, { tex: 'sandstone', thick: 0.45, color: '#f2dcba', flat: 0.9, out: -0.04 }, { tex: 'sandstone', thick: 0.8, color: '#ab5d4a', flat: 1, out: 0.06 }, { tex: 'sandstone', flat: 1, color: '#dcab7c', out: 0.08 }], wood: 'walnut', metal: 'brass' }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group);
  const chart = new Chart(plinth.tableY + 0.02); group.add(chart.group); lap('plinth, chart');
  const drift = new Spindrift(), walls = new SandWalls(engine); group.add(drift.mesh); const dusk = new Dusk(engine).add(group); group.add(walls.mesh); for (const p of fires) group.add(new Motes(engine, { kind: 'embers', count: 14, from: p, jitter: 0.25, vel: [0.1, 1.5, 0.1], spread: 0.35, life: 1.9, size: 0.035, color: '#ffb060' }).object);
  const see = seeThrough(plants.tall, engine); T.settle(group); cutGround(T); const seen = new InView().add(group); lap('all'); console.info('[v] dunes', took.join(' · '));
  let blow = 0.45;
  return {
    group, atmosphere: NIGHT, wind: { dir: WIND_DEG, strength: 0.6, gust: 0.55 },
    update(dt, t, day, night) { sand.glow.value = ember(day); dusk.update(day); walls.update(dt); blow = damp(blow, 0.42 + 0.58 * walls.k, 1.5, dt); drift.power.value = blow; chart.update(night); water.update(dt, t); for (const b of built) b.update(dt, t, night); see.update(); seen.update(engine); },
    onEvent(e) { if (e.e === 'arena' && e.what === 'sandwall') walls.walk(e.x, e.z, e.dir ?? 0, e.len ?? 46, e.r, e.dur); else if (e.e === 'tell' && e.id <= -9) walls.rise(e.x, e.z, e.dir ?? 0, e.len ?? 46, e.r, e.dur); },
    dispose() { dusk.dispose(); sand.dispose(); water.dispose(); drift.dispose(); walls.dispose(); chart.dispose(); cloth.dispose(); for (const b of built) b.dispose(); },
  };
};
