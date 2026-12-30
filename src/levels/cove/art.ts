/** 1 · Lighthouse Cove — the diorama. Each craft lives in its own file; this one puts them on the table and keeps them moving. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { createWater } from '@/render/water';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { U } from '@/render/shared';
import { DAY } from '@/render/presets';
import { WATER_Y, ground, sandy } from './land';

export const buildArt: ArtBuilder = async ({ def, engine }) => {
  const group = new THREE.Group(); group.name = 'cove'; U.uWaterY.value = WATER_Y;
  const isSand = (x: number, z: number): number => sandy(x, z);
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'grass' },
    { tex: 'dryGrass', mask: m.patches(0.09, 0.4, 0.15) },
    { tex: 'moss', mask: m.all(m.patches(0.13, 0.4, 0.1, 3), m.inHollow(0, 0.3)) },
    { tex: 'rock', mask: m.any(m.onSlope(0.62, 1.0), m.all((x, z) => 1 - isSand(x, z), m.shore(-9, 0.95, 0.35))) },
    { tex: 'pebbles', mask: m.all(m.shore(-0.6, 0.6, 0.25), m.patches(0.3, 0.45, 0.1, 5)) },
    { tex: 'sand', mask: m.any(m.all(isSand, m.shore(-9, 1.0, 0.3)), m.shore(-9, -1.6, 0.4)) },
    { tex: 'wetSand', mask: m.all(isSand, m.shore(-9, 0.12, 0.12)) },
  ] });
  group.add(land.group, buildPlinth(engine, def, { strata: [{ tex: 'dryGrass', thick: 0.16, dry: true, out: 0.1 }, { tex: 'soil', thick: 0.7, dry: true, out: -0.1 }, { tex: 'sand', thick: 0.5, flat: 0.3, out: -0.02 }, { tex: 'rock', flat: 1, out: 0.08 }], wood: 'walnut' }).group);
  const water = createWater(engine, { kind: 'sea', bed: ground, waterY: WATER_Y, bounds: def.bounds, swell: { dir: 232 } }); group.add(water.group);
  return { group, atmosphere: DAY(), wind: { dir: 235, strength: 0.4, gust: 0.4 }, update(dt, t) { water.update(dt, t); } };
};
