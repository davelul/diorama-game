/**
 * The Night Palace: half of it, torn loose, open to the sky. land.ts where things stand · light.ts the night · floor.ts, mosaic.ts what one walks on · palace.ts the north front, the columns, the moon, the steps the floor remembers
 *   court.ts mirror gate, treasure, bear, model, organ, horn, dais · games.ts chess, tablets, orbs, pieces of the roof, jester, fountain · dragon.ts the Moon Dragon, who is also the trick · parts.ts what it is all built of
 */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { Batch, type Built, type V3 } from '@/kit';
import { buildPlinth } from '@/kit/plinth';
import { InView, cutGround } from '../kit/cull';
import { Dusk } from '../kit/dusk';
import { Gems, Passer } from '../kit/isle';
import { HALF, height } from './land';
import { NIGHT } from './light';
import { layFloor } from './floor';
import { Portals } from './parts';
import { COLS, cracks, front, moon, sides, stars, waltz } from './palace';
import { bear, chest, dais, horn, mirror, model, organ } from './court';
import { chess, jester, orbs, ruins, spring, tablets, weather } from './games';
import { Dragon, TOTAL } from './dragon';

/** white marble, violet where the sun does not get to, with gold for moss */
const LOOK = { top: '#eeeaf6', mid: '#a49cc8', low: '#4c4690', band: '#8a80b4', moss: '#b8a05a', moss2: '#ffe08a' };
export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'attic'; const T0 = performance.now(), took: string[] = [], built: Built[] = [], low = engine.quality.name === 'low'; const lap = (s: string): void => { took.push(`${s} ${(performance.now() - T0).toFixed(0)}`); };
  const floor = layFloor(engine, def, TOTAL), T = floor.terrain; group.add(T.group); lap('floor');
  const plinth = buildPlinth(engine, def, { strata: 'basalt', island: { base: -5.5,
    look: LOOK, crystal: 'dusk', turf: false, tones: ['#fffef0', '#ffe28a', '#e8a8ff'], falls: [{ x: -14, z: HALF, width: 5, flow: 0.5, speed: 0.4 }, { x: HALF, z: 36, width: 4, flow: 0.5, speed: 0.4 }],
    outcrops: [...COLS.map(([s, z, left], i) => ({ x: s * HALF, z, w: left > 0.7 ? 8.5 : 7, out: left > 0.7 ? 4.8 : 4, drop: 0.25, lean: i % 2 ? 1 : -1 })), { x: -50, z: -HALF, w: 15, out: 11, drop: 0.3, lean: -1 }, { x: 49, z: -HALF, w: 14, out: 10.5, drop: 0.3, lean: 1 }, { x: 0, z: -HALF, w: 21, out: 6.4, drop: 0.3 }, { x: -26, z: -HALF, w: 16, out: 5.6, drop: 0.3, lean: 1 }, { x: 26, z: -HALF, w: 16, out: 5.6, drop: 0.3, lean: -1 }, { x: -42, z: HALF, w: 12, out: 4.4, drop: 0.4, crystal: 2.6, lean: 1 }, { x: 13, z: HALF, w: 10, out: 4, drop: 0.5, crystal: 2 }, { x: 37, z: HALF, w: 11, out: 4.6, drop: 0.4, crystal: 3, lean: -1 }],
    islets: [{ x: 76, y: -4, z: -30, r: 7.5, kind: 'arch', lantern: true }, { x: -77, y: -6, z: 6, r: 6.5, tower: 6, roof: '#4a62d6', lantern: true }, { x: 66, y: -11, z: 74, r: 5.2, kind: 'twin' }, { x: -58, y: -9, z: 78, r: 6, kind: 'bare', crystal: true }] } }); plinth.group.traverse((o) => { if (o.parent?.name === 'embeds') o.castShadow = false; }); group.add(plinth.group); lap('island');
  const batch = (seed: string, fill: (b: Batch) => void, o: { flat?: boolean; ground?: boolean } = {}): Built => { const b = new Batch({ seed, ground: o.ground === false ? null : height }); fill(b); const r = b.build(); r.group.name = seed; if (o.flat) r.group.traverse((q) => { q.userData.noContact = true; q.userData.noFit = true; }); group.add(r.group); r.install(engine); built.push(r); lap(`${seed} ${(r.tris / 1000).toFixed(0)}k`); return r; };
  const portals = new Portals(); batch('front', (b) => front(b, portals), { flat: true, ground: false }); batch('sides', sides, { flat: true, ground: false }); batch('joins', cracks, { flat: true, ground: false }).group.traverse((o) => { o.castShadow = false; });
  batch('mirror', (b) => mirror(b, portals)); batch('treasure', (b) => { chest(b); bear(b); }); batch('model', model); batch('music', (b) => { organ(b); horn(b); }); batch('dais', dais); batch('chess', chess); batch('tablets', tablets); batch('ruins', ruins); batch('orbs', orbs); batch('jester', jester); batch('spring', spring);
  const dragon = new Dragon(engine, floor, portals, portals.bright), sky = moon(), dance = waltz(low), glass = weather(); group.add(dragon.fixed, dragon.group, portals.build(), sky.mesh, dance.mesh, glass.mesh); lap('dragon');
  const gems = new Gems('palace', 'dusk'), at = (x: number, z: number): V3 => [x, height(x, z), z]; gems.grow(at(-54, -45.6), 3.6, { dir: [0.16, 1, 0.1], n: 6 }); gems.grow(at(54.2, -52.6), 3.2, { dir: [-0.2, 1, 0.12], n: 6 }); gems.grow(at(-54, 19), 2.4, { dir: [0.2, 1, 0], n: 5 }); gems.grow(at(54.2, 51.4), 2.6, { dir: [-0.2, 1, -0.2], n: 5 }); gems.grow(at(22.6, -54), 2.2, { dir: [0, 1, 0.2], n: 5 }); group.add(gems.build());
  const pass = low ? null : new Passer(batch('falling stars', stars, { flat: true, ground: false }).group, { rx: HALF + 24, rz: HALF + 23, y: -8, lift: 3, every: 96, from: 0.05, bank: 0.1 });
  const dusk = new Dusk(engine).add(group); T.settle(group); cutGround(T); const seen = new InView().add(group); lap('all'); console.info('[v] palace', took.join(' · '));
  return {
    group, atmosphere: NIGHT, wind: { dir: 20, strength: 0.2, gust: 0.3 },
    update(dt, t, day, night) { dusk.update(day); dragon.update(dt, t, night); pass?.update(t); for (const b of built) b.update(dt, t, night); seen.update(engine); },
    onEvent(e) { if (e.e === 'arena' && e.what === 'train') dragon.go(e.dur); else if (e.e === 'tell' && e.id <= -9) dragon.announce(e.dur); },
    dispose() { dusk.dispose(); floor.dispose(); plinth.dispose(); dragon.dispose(); portals.dispose(); sky.dispose(); dance.dispose(); glass.dispose(); gems.dispose(); for (const b of built) b.dispose(); },
    beauty: [{ pos: [24, 11, 34], look: [-4, 4, -30], fov: 42, day: 0.5, aperture: 0.03 }, { pos: [-20, 7, -26], look: [-40, 6, -52], fov: 44, day: 0.4, aperture: 0.04 }, { pos: [26, 8, 6], look: [48, 4, -18], fov: 42, day: 0.6, aperture: 0.04 }],
  };
};
