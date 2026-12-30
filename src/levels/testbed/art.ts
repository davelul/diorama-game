import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { DAY } from '@/render/presets';
import { createWater } from '@/render/water';
import { buildTerrain, mask as m, scatter } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildGrass } from '@/kit/grass';
import { plant } from '@/kit/flora';

/** Shared proving ground, dressed with the landscape kit. Also the reference example for docs/kit-land.md. */
export const buildArt: ArtBuilder = ({ def, engine, rng }) => {
  const g = new THREE.Group();
  const T = buildTerrain(engine, def, { layers: [
    { tex: 'grass' },
    { tex: 'dryGrass', mask: m.patches(0.09, 0.3, 0.15) },
    { tex: 'needles', mask: m.all(m.below(99), () => 0) },
    { tex: 'rock', mask: m.onSlope(0.75, 1.15) },
    { tex: 'pebbles', mask: m.shore(-0.7, 0.5, 0.25) },
    { tex: 'sand', mask: m.any(m.shore(-9, 0.3, 0.2), m.all(m.shore(-9, 0.9, 0.3), m.patches(0.1, 0.35))) },
  ] });
  const spruces = scatter({ def, rng: rng.fork('spruce'), count: 34, radius: 2.1, avoid: { road: 1.5, plot: 1.4, edge: 1.4 }, water: [0.6, 99], tall: 7, cluster: { freq: 0.09, amount: 0.85 }, scale: [0.62, 1.05] });
  g.add(plant(engine, 'spruce', spruces, { terrain: T }));
  const young = scatter({ def, rng: rng.fork('young'), count: 26, radius: 1.1, avoid: { road: 0.8, plot: 0.8, edge: 0.6, spots: [{ list: spruces, r: 1.3 }] }, water: [0.6, 99], tall: 2.4, cluster: { freq: 0.09, amount: 0.9 }, scale: [0.4, 0.9] });
  g.add(plant(engine, 'sapling', young, { terrain: T }));
  g.add(T.group, buildGrass(engine, def, { kind: 'meadow' }).group, buildPlinth(engine, def, { wood: 'walnut' }).group);
  const water = createWater(engine, { kind: 'sea', bed: def.height, waterY: def.waterY!, bounds: def.bounds, rect: [4, -26, 30, 26], swell: { dir: -80 } });
  g.add(water.group);
  return { group: g, atmosphere: DAY(), dispose() { water.dispose(); T.dispose(); } };
};
