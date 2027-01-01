/** 10 · The Sky Reef. A sea that has settled on a rock among the clouds. Each craft has its own file; this one puts them together, lights them and keeps them moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildDeep } from './deep';
import { ISLE, grow } from './isle';
import { ATMOSPHERE, nightSand } from './hours';
import { buildPalace } from './palace';
import { buildWreck } from './wreck';
import { buildProps } from './props';
import { buildReef } from './reef';
import { buildFish } from './fish';
import { buildDrops } from './drops';
import { buildLife } from './life';
import { buildCritters } from './critters';
import { ReefWhale } from './whale';
import { gates as makeGates } from './gates';
import { PLACES as P } from './land';

const tick = (): Promise<void> => new Promise((r) => setTimeout(r));
export const buildArt: ArtBuilder = async ({ def, engine, rng }) => {
  const group = new THREE.Group(); group.name = 'aquarium'; const bin: { dispose(): void }[] = []; const T0 = performance.now(), log: string[] = []; const lap = (n: string): void => { log.push(`${n} ${Math.round(performance.now() - T0)}`); };
  const deep = buildDeep(engine); group.add(deep.group); bin.push(deep);
  const land = buildTerrain(engine, def, {
    ledge: null, macro: { a: '#f2fff8', b: '#d6e6f2', amount: 0.35 },
    // the value plan: a deep teal floor, a light road of raked sand with its ripples drawn across, swept plots of the same sand. Everything loud is coral. Sea green in the west, blue in the east
    road: { tex: 'sand', color: '#f3e0b6', scale: 2.6, rut: 0, soft: 0.05, wobble: 0.05, aligned: true }, plot: { tex: 'sand', color: '#f6e0b0', scale: 2.2 },
    layers: [
      { tex: 'sand', color: '#2b94a4', scale: 1.7 },
      { tex: 'moss', color: '#3fa88c', scale: 1.5, mask: m.all(m.patches(0.075, 0.40, 0.06, 8), (x: number) => (x < 6 ? 1 : 0)) },
      { tex: 'sand', color: '#4378c4', scale: 1.7, mask: m.all(m.patches(0.07, 0.38, 0.05, 3), (x: number) => (x > -6 ? 1 : 0)) },
      { tex: 'sand', color: '#3c8fc6', scale: 1.5, mask: m.patches(0.10, 0.13, 0.05, 21) },
      { tex: 'sand', color: '#2380a0', mask: m.onSlope(0.8, 1.15) },
    ],
  }); nightSand(land.mesh.material as THREE.Material, true); lap('terrain'); await tick();
  const isle = buildPlinth(engine, def, { strata: [{ tex: 'coralSand', thick: 0.8, tint: '#f7e8c8', out: 0 }, { tex: 'gravel', thick: 0.6, color: '#c98fa6', scale: 0.6, flat: 0.8, out: 0 }, { tex: 'pebbles', flat: 1, color: '#d88a98', out: 0 }], island: { ...ISLE, turf: ['#cf6f92', '#ffbfae'], dress: grow } }); group.add(land.group, isle.group); bin.push(land, isle); deep.calm((x, z) => land.field.road(x, z), (x, z) => land.field.plot(x, z)); lap('isle'); await tick();
  const palace = buildPalace(engine, def); group.add(palace.group); bin.push(palace); lap('palace'); await tick();
  const ship = buildWreck(engine); group.add(ship.group); bin.push(ship); lap('wreck'); await tick();
  const props = buildProps(engine); group.add(props.group); bin.push(props); lap('props'); await tick();
  const reef = buildReef({ def, engine, rng, quality: engine.quality }, land); group.add(reef.group); bin.push(reef); lap('reef'); await tick();
  const fish = buildFish(engine, reef.homes); group.add(fish.group); bin.push(fish); const drops = buildDrops(engine); group.add(drops.group); bin.push(drops); const whale = engine.quality.name === 'low' ? null : new ReefWhale(); if (whale) { group.add(whale.mesh); bin.push(whale); } lap('fish'); await tick();
  const life = buildLife(engine, { ...props.vents, palace: palace.vent }); group.add(life.group); bin.push(life); const crits = buildCritters(); group.add(crits.group); bin.push(crits); const gates = makeGates(engine, def); group.add(gates.group); lap('life');
  land.shadeBox?.(P.castle.x, P.castle.z, P.castle.hx, P.castle.hz, 0); land.shadeBox?.(P.galleon.x, P.galleon.z, P.galleon.hx * 0.9, P.galleon.hz, P.galleon.rot); land.shade?.(P.diver.x, P.diver.z, 1.3, 0.6);
  console.log('[v] aquarium ' + log.join(' · '));
  let hurt = 99, singing = false, was = 'idle';
  return {
    group, gates, atmosphere: ATMOSPHERE, wind: { dir: 60, strength: 0.16, gust: 0.1 },
    update(dt, t, _day, night) { deep.update(dt, engine.air); palace.update(dt, t, night); ship.update(dt, t, night); props.update(dt, t, night); fish.update(dt, t, night, life.scare); drops.update(dt, t, night); whale?.update(t, dt, singing); life.update(dt, t, night); crits.update(dt, t, night); },
    onMech(_i, phase, p) { if (phase === 'active' && was !== 'active') deep.knock([P.valve.x, 3, P.valve.z]); was = phase; singing = phase === 'active' || (phase === 'warn' && p > 0.4); props.onMech(phase, p); life.onMech(phase, p); }, onLamp(hp, age) { palace.hearth.health(hp, age); if (age < hurt && age < 0.4) { const h = palace.hearth.heart; deep.knock([h.x, h.y, h.z]); } hurt = age; },
    dispose() { for (const x of bin) x.dispose(); },
    beauty: [
      { pos: [34, 10.5, 78], look: [0, -1.2, 0], fov: 41, day: 0.12, aperture: 0.05 },
      { pos: [9.5, 2.9, 21.2], look: [-1.2, 6.0, -14], fov: 52, day: 0.3, focus: 30, aperture: 0.05 },
      { pos: [2.2, 4.4, -4.6], look: [-16.5, 5.4, -18.2], fov: 50, day: 0.4, focus: 22, aperture: 0.08 },
      { pos: [9.6, 3.9, 2.4], look: [-1.6, 6.6, -20], fov: 50, day: 0.8, focus: 20, aperture: 0.14 },
      { pos: [55, 11.5, 17], look: [31, 8.4, -5], fov: 42, day: 0.12, aperture: 0.05 },
      { pos: [-62, -3, 62], look: [-8, 0.5, -2], fov: 42, day: 0.5, aperture: 0.05 },
    ],
  };
};
