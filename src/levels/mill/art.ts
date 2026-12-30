/** 2 · The Mill — the diorama. Each craft lives in its own file; this one puts them on the table and keeps them moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createWater } from '@/render/water';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { DAY } from '@/render/presets';
import { WATER_Y, ground } from './land';

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'mill';
  const land = buildTerrain(engine, def, { ground, layers: [{ tex: 'grass' }, { tex: 'dryGrass', mask: m.patches(0.09, 0.4, 0.15) }] });
  group.add(land.group, buildPlinth(engine, def, { strata: 'loam', wood: 'oak' }).group);
  const water = createWater(engine, { kind: 'pond', bed: ground, waterY: WATER_Y, bounds: def.bounds }); group.add(water.group);
  return { group, atmosphere: DAY(), wind: { dir: 200, strength: 0.4, gust: 0.5 }, update(dt, t) { water.update(dt, t); } };
};
