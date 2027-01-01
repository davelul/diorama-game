/**
 * The Singing Sands: a desert that drifted up into the sky and kept its voice. land.ts where things stand · dune.ts the maths of a dune · light.ts the night · sand.ts the ground and what blows off it
 *   ruin.ts the hall and its harp, the face that hums, the bronze sun, the waymark, the anchor · bones.ts the wyrm · camel.ts the camel of stone · spire.ts the tower of sand that runs upward · camp.ts, beasts.ts, cloth.ts the caravan · lamps.ts a colour for every place · green.ts what grows · walls.ts the trick
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, type Built } from '@/kit';
import { buildPlinth } from '@/kit/plinth';
import { BLACK_TEX, U } from '@/render/shared';
import { createWater } from '@/render/water';
import { damp } from '@/core/math';
import { InView, cutGround } from '../kit/cull';
import { seeThrough } from '../kit/see';
import { Dusk } from '../kit/dusk';
import { GOLD, Gems, Passer } from '../kit/isle';
import { ANCHOR, GLASS, HALF, PLACES, POOL, RUIN, STONE, WATER_Y, WIND_DEG, ground, height, local } from './land';
import { NIGHT, ember } from './light';
import { Spindrift, laySand } from './sand';
import { anchor, face, flags, hall, harp, sunDisc, waymark } from './ruin';
import { skeleton } from './bones';
import { kneeling } from './camel';
import { Rising, spire } from './spire';
import { camp, pennants, riders } from './camp';
import { beasts } from './beasts';
import { Carpets } from './cloth';
import { lamps } from './lamps';
import { green } from './green';
import { SandWalls } from './walls';

export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(); group.name = 'dunes'; const T0 = performance.now(), took: string[] = [], built: Built[] = []; const lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); };
  // one batch to a landmark: what is not looked at is not drawn
  const batch = (seed: string, fill: (b: Batch) => void, floor = false): Built => { const b = new Batch({ seed, ground: height }); fill(b); const r = b.build(); r.group.name = seed; if (floor) r.group.traverse((o) => { o.userData.noContact = true; o.castShadow = false; }); group.add(r.group); r.install(engine); built.push(r); lap(seed); return r; };
  const sand = laySand(engine, def), T = sand.terrain; group.add(T.group); lap('sand');
  const water = createWater(engine, { kind: 'lagoon', bed: ground, waterY: WATER_Y, bounds: def.bounds, rect: [POOL.x - 14.5, POOL.z - 12, POOL.x + 14.5, POOL.z + 12], swell: null, edges: { '-x': 'wall', '+x': 'wall', '-z': 'wall', '+z': 'wall' }, tones: ['#b4f4de', '#52dac8', '#1caebc', '#1383a2'], clear: 2.4, ripple: 0.022, spray: 0, foam: 0.12 }); group.add(water.group); U.tCaustics.value = BLACK_TEX; /* a still pool, seen from above at night: no net of light on the bottom, so neither its shaders nor its time */ lap('water');
  const rugs = new Carpets();
  batch('sun', (b) => { sunDisc(b); flags(b, PLACES.cistern[0], PLACES.cistern[1], 4.1, 22); flags(b, PLACES.pool[0], PLACES.pool[1], 4.0, 20, '#ecd0a8'); }, true);
  batch('hall', hall); batch('face', face); batch('bones', skeleton); batch('camel', kneeling); batch('spire', spire); batch('waymark', waymark); batch('anchor', (b) => { anchor(b); pennants(b); });
  batch('camp', (b) => camp(b, rugs)); batch('beasts', (b) => beasts(b, rugs)); batch('lamps', lamps); const cloth = rugs.build(); group.add(cloth.mesh); lap('rugs');
  const plants = green(engine, def, rng.fork('green'), T); group.add(plants.group, plants.tall); lap('green');
  // sand runs over the edge in three places and never runs out
  const plinth = buildPlinth(engine, def, { strata: 'sand', island: { base: -5.5,
    look: 'sand', crystal: GOLD, turf: ['#9aa84e', '#e4cf74'], bloom: '#ff8a7a', tones: ['#f4d090', '#e0ac70', '#b87858'], falls: [{ x: -8, z: 60, width: 6.5, flow: 0.7, speed: 0.9 }, { x: 60, z: -17, width: 5, flow: 0.6, speed: 0.9 }, { x: -60, z: -24, width: 4.5, flow: 0.6, speed: 0.9 }],
    outcrops: [{ x: -34, z: 60, w: 16, out: 6.4, drop: 0.2, tree: 3.4, lean: 1 }, { x: 14, z: 60, w: 10, out: 4, drop: 0.5, lean: -1, lantern: 1.8 }, { x: 40, z: 60, w: 14, out: 5.6, drop: 0.2, arch: 5.4, lean: -1 }, { x: 60, z: 36, w: 9, out: 3.2, drop: 0.6 }, { x: 60, z: 12, w: 14, out: 5.6, drop: 0.4, crystal: 3.2, lean: 1 }, { x: 60, z: -38, w: 11, out: 4.4, drop: 0.4, spire: 5.4, lean: -1 }, { x: 34, z: -60, w: 14, out: 5.4, drop: 0.5, spire: 7, lean: 1 }, { x: 4, z: -60, w: 11, out: 4, drop: 0.4, crystal: 3.6 }, { x: -24, z: -60, w: 13, out: 5.6, drop: 0.4, arch: 6, lean: -1 }, { x: -60, z: -44, w: 10, out: 4.2, drop: 0.5, spire: 6 }, { x: -60, z: 0, w: 15, out: 6, drop: 0.4, lean: 1, tree: 3 }, { x: -60, z: 26, w: 9, out: 3.4, drop: 0.4, crystal: 2.4 }],
    peaks: [{ x: -16, z: 6, h: 40, r: 30 }, { x: 26, z: 14, h: 24, r: 19 }, { x: 20, z: -28, h: 19, r: 16 }, { x: -40, z: -28, h: 16, r: 12 }],
    islets: [{ x: HALF + 11, y: -4, z: -30, r: 5.4, tower: 5, roof: '#3f86b4', chain: true }, { x: -HALF - 11, y: -5, z: 30, r: 4.6, tree: 2, lantern: true, chain: true }, { x: 22, y: -14, z: HALF + 13, r: 4.6, kind: 'arch' }, { x: -HALF - 23, y: -14, z: -20, r: 6.6, kind: 'twin', tower: 5.5, roof: '#c8643c' }, { x: -4, y: -6, z: -HALF - 15, r: 6, tower: 7, roof: '#3f86b4', fall: true }, { x: HALF + 23, y: -17, z: 30, r: 5.4, crystal: true, tree: 1 }],
  } }); group.add(plinth.group); lap('plinth');
  const rising = new Rising(engine.quality.name === 'low'), pass = engine.quality.name === 'low' ? null : new Passer(batch('riders', riders).group, { rx: HALF + 20, rz: HALF + 20, y: -7, lift: 2, every: -150, from: 0.08, bank: 0.2 }); group.add(rising.mesh);
  // amber that has grown up through the sand where the old things lie
  const gems = new Gems('dunes', GOLD), on = (x: number, z: number, h: number, o = {}): void => { gems.grow([x, height(x, z), z], h, o); }; on(-52.4, -51.6, 3.4, { dir: [0.2, 1, 0.3], n: 7 }); on(50.6, -50.8, 4.2, { dir: [-0.2, 1, 0.3], n: 7 }); on(52.8, -44.8, 1.7, { dir: [0.1, 1, 0.3], n: 4 }); on(ANCHOR.x + 0.7, ANCHOR.z + 0.5, 1.0, { dir: [0.3, 1, 0.4], n: 4 }); on(STONE.x - 0.9, STONE.z + 0.6, 1.0, { dir: [-0.3, 1, 0.4], n: 4 }); { const [x, z] = local(RUIN, -11.2, 6.2); gems.grow([x + 0.3, RUIN.y + 1.3, z], 1.4, { dir: [0.25, 1, 0.3], n: 5 }); } { const [x, z] = local(RUIN, -11.2, 1.4); gems.grow([x, RUIN.y + 2.1, z + 0.2], 1.0, { dir: [-0.2, 1, 0.3], n: 4 }); }
  { const y = height(GLASS.x, GLASS.z + 2.4); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.8 + 1.5 * ((i * 0.618) % 1); gems.air.mote(GLASS.x + Math.sin(a) * r, y + 1 + (i % 5), GLASS.z + Math.cos(a) * r, 9, i % 3 ? '#ffdf9a' : '#ffb95c', 0.10); } gems.halo(GLASS.x, y + 9.8, GLASS.z + 0.6, 4.2, 0.5); gems.halo(GLASS.x, y + 1.4, GLASS.z + 2.0, 2.6, 0.6); } group.add(gems.build()); lap('gems');
  const drift = new Spindrift(), walls = new SandWalls(engine); group.add(drift.mesh); const see = seeThrough(plants.tall, engine), dusk = new Dusk(engine).add(group); group.add(walls.mesh);
  T.settle(group); cutGround(T); const seen = new InView().add(group); lap('all'); console.info('[v] dunes', took.join(' · '));
  let blow = 0.45, sings = 0;
  return {
    group, atmosphere: NIGHT, wind: { dir: WIND_DEG, strength: 0.6, gust: 0.55 },
    update(dt, t, day, night) { sand.glow.value = ember(day); dusk.update(day); walls.update(dt); blow = damp(blow, 0.42 + 0.58 * walls.k, 1.5, dt); drift.power.value = blow; pass?.update(t); sings -= dt; harp.k = damp(harp.k, sings > 0 ? 1 : 0.06, sings > 0 ? 9 : 1.1, dt); water.update(dt, t); for (const b of built) b.update(dt, t, night); see.update(); seen.update(engine); },
    onEvent(e) { if (e.e === 'arena' && e.what === 'sandwall') walls.walk(e.x, e.z, e.dir ?? 0, e.len ?? 46, e.r, e.dur); else if (e.e === 'tell' && e.id <= -9) { walls.rise(e.x, e.z, e.dir ?? 0, e.len ?? 46, e.r, e.dur); sings = (e.dur ?? 2) + 0.4; } },
    dispose() { dusk.dispose(); sand.dispose(); U.tCaustics.value = water.caustics.rt.texture; /* so that it clears up after itself */ water.dispose(); drift.dispose(); walls.dispose(); rising.dispose(); gems.dispose(); harp.k = 0; cloth.dispose(); for (const b of built) b.dispose(); },
  };
};
