import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { DAY } from '@/render/presets';
import { createWater } from '@/render/water';
import { buildTerrain, mask as m, scatter } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import { buildGrass } from '@/kit/grass';
import { plant } from '@/kit/flora';
import { cliffLine, rocks, verge } from '@/kit/rocks';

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
  const dry: [number, number] = [0.6, 99], birches = scatter({ def, rng: rng.fork('birch'), count: 9, radius: 3, avoid: { road: 1.6, plot: 1.6, edge: 1.6, spots: [{ list: spruces, r: 2.6 }] }, water: dry, tall: 6.5, cluster: { freq: 0.07, amount: 0.8, seed: 4 }, scale: [0.8, 1.05] });
  g.add(plant(engine, 'birch', birches, { terrain: T }));
  // stone: a small crag in the hill, mossy boulders on land, bare ones in the surf
  g.add(cliffLine(engine, [[-25, -19.6], [-20, -21.6], [-14.5, -21.2]], { height: 1.9, low: true, foot: (x, z) => def.height(x, z) - 0.35, top: 'moss', topAmount: 0.55, terrain: T }));
  const land = scatter({ def, rng: rng.fork('boulder'), count: 12, radius: 2.4, avoid: { road: 1.2, plot: 1.2, edge: 0.8, spots: [{ list: spruces, r: 1.3 }, { list: birches, r: 1.3 }] }, water: dry, tall: 1, scale: [0.6, 1.25] });
  g.add(rocks(engine, 'boulders', land, { top: 'moss', topAmount: 0.5, terrain: T }));
  const surf = scatter({ def, rng: rng.fork('surf'), count: 13, radius: 1.9, avoid: { road: 2, plot: 1.5, edge: 0.7 }, water: [-1.4, 0.35], cluster: { freq: 0.12, amount: 0.7 }, scale: [0.6, 1.5] });
  g.add(rocks(engine, 'boulder', surf, { tint: '#b9b4ae' }));
  g.add(verge(engine, def, { terrain: T }));
  // small life: heads of colour in drifts, never an even sprinkle
  const herbs = (name: string, count: number, seed: number): void => { g.add(plant(engine, name, scatter({ def, rng: rng.fork(name), count, radius: 0.45, avoid: { road: 0.2, plot: 0.3, edge: 0.3 }, water: dry, cluster: { freq: 0.14, amount: 0.92, seed }, scale: [0.85, 1.2] }), { castShadow: false })); };
  herbs('daisy', 90, 2); herbs('buttercup', 70, 7); herbs('poppy', 60, 11);
  g.add(plant(engine, 'dryTuft', scatter({ def, rng: rng.fork('tuft'), count: 34, radius: 0.8, avoid: { road: 0.3, plot: 0.4, edge: 0.3 }, water: [0.3, 1.0], cluster: { freq: 0.2, amount: 0.7 } }), { castShadow: false }));
  g.add(T.group, buildGrass(engine, def, { kind: 'meadow' }).group, buildPlinth(engine, def, { wood: 'walnut' }).group);
  const water = createWater(engine, { kind: 'sea', bed: def.height, waterY: def.waterY!, bounds: def.bounds, rect: [4, -26, 30, 26], swell: { dir: -80 } });
  g.add(water.group);
  return { group: g, atmosphere: DAY(), dispose() { water.dispose(); T.dispose(); } };
};
