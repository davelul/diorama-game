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
    ledge: null, macro: { a: '#fff6e6', b: '#eadfe0', amount: 0.35 },
    // the road is the palest thing down here: raked shell sand between round stones. Building plots are swept clean. Rose sand lies in the west, lilac in the east
    road: { tex: 'coralSand', color: '#f9ecd0', scale: 0.95, rut: 0.06, soft: 0.05, wobble: 0.05, aligned: true }, plot: { tex: 'coralSand', color: '#f7e6c8', scale: 0.6 },
    layers: [
      { tex: 'sand', color: '#e6c391', scale: 1.1 },
      { tex: 'gravel', color: '#e59a94', scale: 0.55, mask: m.all(m.patches(0.07, 0.36, 0.05, 8), (x: number) => (x < 2 ? 1 : 0)) },
      { tex: 'pebbles', color: '#b3a2dc', scale: 0.55, mask: m.all(m.patches(0.07, 0.36, 0.05, 3), (x: number) => (x > -4 ? 1 : 0)) },
      { tex: 'coral', color: '#dba6b6', mask: m.onSlope(0.8, 1.15) },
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
      { pos: [9, 3.2, 31], look: [-0.5, 6.4, -10], fov: 44, day: 0.3, focus: 34, aperture: 0.06 },
      { pos: [-4, 2.4, 16], look: [-22, 4, -16], fov: 42, day: 0.55, focus: 18, aperture: 0.12 },
      { pos: [11, 3.0, 4], look: [-2, 6.4, -20], fov: 48, day: 0.8, focus: 20, aperture: 0.14 },
    ],
  };
};
