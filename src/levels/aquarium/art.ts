/** 10 · The Aquarium — the diorama. Each craft has its own file; this one fills the tank, lights it and keeps it moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildDeep } from './deep';
import { buildTank } from './tank';
import { ATMOSPHERE } from './hours';
import { buildCastle } from './castle';
import { buildGalleon } from './galleon';
import { buildProps } from './props';
import { buildReef } from './reef';
import { buildFish } from './fish';
import { buildLife } from './life';
import { buildCritters } from './critters';
import { gates as makeGates } from './gates';
import { PLACES as P } from './land';

const tick = (): Promise<void> => new Promise((r) => setTimeout(r));
export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(); group.name = 'aquarium'; const bin: { dispose(): void }[] = []; const T0 = performance.now(), log: string[] = []; const lap = (n: string): void => { log.push(`${n} ${Math.round(performance.now() - T0)}`); };
  const deep = buildDeep(engine); group.add(deep.group); bin.push(deep);
  const land = buildTerrain(engine, def, {
    ledge: null, macro: { a: '#f2fff8', b: '#d6e6f2', amount: 0.35 },
    // the value plan: a deep teal floor, a light road of raked sand with its ripples drawn across, swept plots of the same sand. Everything loud is coral. Sea green in the west, blue in the east
    road: { tex: 'sand', color: '#efdfb8', scale: 2.6, rut: 0, soft: 0.05, wobble: 0.05, aligned: true }, plot: { tex: 'sand', color: '#ead6aa', scale: 2.2 },
    layers: [
      { tex: 'sand', color: '#2c7d88', scale: 1.7 },
      { tex: 'sand', color: '#35877e', scale: 1.7, mask: m.all(m.patches(0.07, 0.36, 0.05, 8), (x: number) => (x < 2 ? 1 : 0)) },
      { tex: 'sand', color: '#336c9a', scale: 1.7, mask: m.all(m.patches(0.07, 0.36, 0.05, 3), (x: number) => (x > -4 ? 1 : 0)) },
      { tex: 'sand', color: '#256b80', mask: m.onSlope(0.8, 1.15) },
    ],
  }); lap('terrain'); await tick();
  const plinth = buildPlinth(engine, def, { strata: [{ tex: 'coralSand', thick: 0.8, tint: '#f7e8c8', out: 0 }, { tex: 'gravel', thick: 0.6, color: '#a18fd6', scale: 0.6, flat: 0.8, out: 0 }, { tex: 'gravel', thick: 0.5, color: '#ee9a8c', scale: 0.6, flat: 0.9, out: 0 }, { tex: 'pebbles', flat: 1, color: '#6fa8b4', out: 0 }], wood: 'mahogany', metal: 'brass', depth: 2.2, relief: 0.35, embed: false });
  plinth.group.traverse((o) => { o.castShadow = false; }); group.add(land.group, plinth.group); bin.push(land, plinth); deep.calm((x, z) => land.field.road(x, z), (x, z) => land.field.plot(x, z)); lap('plinth'); await tick();
  const tank = buildTank(plinth.baseY); group.add(tank.group); bin.push(tank); lap('tank'); await tick();
  const castle = buildCastle(engine); group.add(castle.group); bin.push(castle); lap('castle'); await tick();
  const ship = buildGalleon(engine); group.add(ship.group); bin.push(ship); lap('galleon'); await tick();
  const props = buildProps(engine); group.add(props.group); bin.push(props); lap('props'); await tick();
  const reef = buildReef({ def, engine, rng, quality: engine.quality }, land); group.add(reef.group); bin.push(reef); lap('reef'); await tick();
  const fish = buildFish(engine, reef.homes); group.add(fish.group); bin.push(fish); lap('fish'); await tick();
  const life = buildLife(engine, { ...props.vents, castle: castle.vent }); group.add(life.group); bin.push(life); const crits = buildCritters(); group.add(crits.group); bin.push(crits); const gates = makeGates(engine, def); group.add(gates.group); lap('life');
  land.shadeBox?.(P.castle.x, P.castle.z, P.castle.hx, P.castle.hz, 0); land.shadeBox?.(P.galleon.x, P.galleon.z, P.galleon.hx * 0.9, P.galleon.hz, P.galleon.rot); land.shade?.(P.diver.x, P.diver.z, 1.3, 0.6);
  console.log('[v] aquarium ' + log.join(' · '));
  return {
    group, gates, atmosphere: ATMOSPHERE, wind: { dir: 60, strength: 0.16, gust: 0.1 },
    update(dt, t, _day, night) { deep.update(engine.air); tank.update(dt, engine.camera, night); castle.update(dt, t, night); ship.update(dt, t, night); props.update(dt, t, night); fish.update(dt, t, night, life.scare); life.update(dt, t, night, fish.gold); crits.update(dt, t, night); },
    onMech(_i, phase, p) { props.onMech(phase, p); life.onMech(phase, p); }, onLamp: castle.onLamp,
    dispose() { for (const x of bin) x.dispose(); },
    beauty: [
      { pos: [9.5, 2.9, 21.2], look: [-1.2, 6.0, -14], fov: 52, day: 0.3, focus: 30, aperture: 0.05 },
      { pos: [-4, 2.4, 16], look: [-22, 4, -16], fov: 42, day: 0.55, focus: 18, aperture: 0.12 },
      { pos: [9.6, 3.9, 2.4], look: [-1.6, 6.6, -20], fov: 50, day: 0.8, focus: 20, aperture: 0.14 },
    ],
  };
};
