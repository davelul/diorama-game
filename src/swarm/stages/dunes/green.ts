/** The little that grows: everything at once round the water, one tree that has been told it is not possible, and grass on the lee side of things. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { Rng } from '@/core/rng';
import { mask as m, scatter, type Spot, type Terrain } from '@/kit/terrain';
import { plant } from '@/kit/flora';
import { rocks } from '@/kit/rocks';
import { buildGrass } from '@/kit/grass';
import { smooth } from '@/core/math';
import { PALMS, PLACES, POOL, TREE, WATER_Y, ground, height, onFloor, pool } from './land';

const spot = (x: number, z: number, rot: number, scale: number, r: number, y = ground(x, z)): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
export function green(engine: Engine, def: LevelDef, rng: Rng, T: Terrain): { group: THREE.Group; /** everything with leaves: crowns may be seen through, and one twin of the shader does for all of them */ tall: THREE.Group } {
  const g = new THREE.Group(), tall = new THREE.Group(), low = engine.quality.name === 'low', calm = (x: number, z: number): number => (Math.hypot(x, z) > 22 && !Object.values(PLACES).some(([a, b]) => Math.hypot(a - x, b - z) < 4.4) ? 1 : 0);
  tall.add(plant(engine, 'datePalm', PALMS.map(([x, z, rot, s], i) => spot(x, z, rot, s * 1.12, (i * 0.37) % 1)), { terrain: T, lod: low ? 2 : 1, variants: 2, leaf: '#6f9f48', leaf2: '#9aba56' }));
  tall.add(plant(engine, 'pine', [spot(TREE.x, TREE.z, 0.6, 0.92, 0.3)], { terrain: T, lod: 0, variants: 1, leaf: '#8c9a48', leaf2: '#c0bd62', bark: '#9a6a4a' }));
  const young: [number, number, number][] = [[-44.6, 36.2, 0.46], [-24.8, 24.6, 0.42], [-35.8, 41.0, 0.5], [-29.4, 20.6, 0.4], [-45.6, 28.2, 0.4]]; tall.add(plant(engine, 'datePalm', young.map(([x, z, s], i) => spot(x, z, i * 2.1, s, i * 0.21)), { terrain: T, lod: 2, variants: 1, leaf: '#7dab4e', leaf2: '#a8c462' }));
  // nothing is sprinkled: grass stands where something keeps the wind off it
  const LEE: [number, number, number][] = [[-46, 6, 6.5], [-31, -10.6, 4.4], [-24.4, 1.8, 4.6], [49.6, -9.4, 5], [51.4, -28, 5.5], [33.4, -42, 5], [-20.4, -34.6, 4.4], [21.6, 44.6, 5.4], [30, -8.6, 4.2], [-8, 45, 5], [26, 9.6, 4], [-46.6, -39, 4.4]], tufts = (x: number, z: number): number => { let k = 0; for (const [a, c, r] of LEE) k = Math.max(k, smooth(r, r * 0.55, Math.hypot(x - a, (z - c) * 1.25) + 1.3 * Math.sin(x * 0.9 + z * 0.6))); return k; };
  const grass = (o: Parameters<typeof buildGrass>[2]): void => { g.add(buildGrass(engine, def, { cell: 22, ...o } as Parameters<typeof buildGrass>[2]).group); };
  grass({ kind: 'reeds', mask: m.all(m.shore(-0.38, 0.16, 0.08), (x, z) => (x < -20 && z > 16 ? 1 : 0), (x, z) => (Math.hypot(x - PLACES.pool[0], z - PLACES.pool[1]) > 5.6 ? 1 : 0), m.patches(0.20, 0.52, 0.06, 6)), on: [], density: 0.8, height: 0.95 });
  grass({ kind: 'wild', mask: m.all((x, z) => smooth(1.40, 1.16, pool(x, z)), m.above(-0.22, 0.05), m.patches(0.24, 0.66, 0.08, 2), calm), on: [], density: 0.6, height: 0.5, dryness: 0.3 });
  grass({ kind: 'dune', mask: m.all(m.patches(0.42, 0.55, 0.08, 5), tufts, calm, (x, z) => (pool(x, z) > 1.3 && onFloor(x, z).d > 0.6 ? 1 : 0), (x, z) => smooth(0.55, 0.3, Math.abs(ground(x, z + 0.4) - ground(x, z - 0.4)))), on: [], density: low ? 0.35 : 0.5, height: 0.75, dryness: 0.55 });
  const free = { road: 0.6, collider: 0.3, edge: 0.6 }; tall.add(plant(engine, 'dryTuft', scatter({ def, rng: rng.fork('tuft'), count: low ? 24 : 46, radius: 1, avoid: free, cluster: { freq: 0.06, amount: 1, seed: 3 }, slope: 0.35, mask: (x, z) => (pool(x, z) > 1.35 && onFloor(x, z).d > 0.6 ? calm(x, z) * tufts(x, z) : 0), scale: [1.0, 1.7] }), { terrain: T, lod: low ? 2 : 1, variants: 1, castShadow: false }));
  tall.add(plant(engine, 'agave', [[-46.8, 6.6, 1.3], [-50.4, 11.0, 1.0], [-25.4, 17.8, 1.1], [-20.2, 32.2, 1.0], [-31.6, 41.4, 1.2], [15.6, 47.4, 1.1], [27.2, -46.6, 1.1], [20.6, -46.0, 0.9], [48.4, -1.6, 1.0], [-15.6, -41.6, 1.1], [30.2, 25.4, 0.9]].map(([x, z, s], i) => spot(x, z, i * 1.7, s * 1.25, (i * 0.31) % 1)), { terrain: T, lod: 1, variants: 1 }));
  tall.add(plant(engine, 'aloe', scatter({ def, rng: rng.fork('aloe'), count: 22, radius: 1.4, avoid: free, slope: 0.4, mask: (x, z) => smooth(1.75, 1.3, pool(x, z)) * (pool(x, z) > 1.12 ? 1 : 0) * calm(x, z), scale: [1.0, 1.5] }), { terrain: T, lod: 1, variants: 1, castShadow: false, flower: '#e8703a' }));
  tall.add(plant(engine, 'lilyPads', [[-39.6, 26.2], [-40.6, 28.4], [-38.2, 24.6], [-29.4, 35.8], [-31.6, 36.6], [-41.4, 33.6], [-27.6, 27.0]].map(([x, z], i) => spot(x, z, i * 1.3, 0.95 + 0.16 * (i % 3), (i * 0.27) % 1, WATER_Y + 0.03)), { variants: 1, lod: 1, castShadow: false }));
  const shore = scatter({ def, rng: rng.fork('shore'), count: low ? 30 : 48, radius: 0.8, avoid: { road: 0.6, collider: 0.1, edge: 0.3 }, water: [-0.5, 0.35], cluster: { freq: 0.3, amount: 0.7, seed: 4 }, mask: (x, z) => (pool(x, z) > 0.86 && pool(x, z) < 1.12 && Math.hypot(x - PLACES.pool[0], z - PLACES.pool[1]) > 4.6 ? 1 : 0), scale: [1.0, 2.5] });
  g.add(rocks(engine, 'stone', shore, { variants: 2, tex: 'sandstone', color: '#ecd0a6', top: 'sand', topAmount: 0.25, terrain: T }));
  g.add(rocks(engine, 'boulder', [[-51.8, 5.6, 1.0], [-46.2, 10.6, 0.6], [-23.6, 18.6, 0.7], [53.2, -8.0, 1.0], [52.6, 12.6, 0.9], [-53.4, 18.4, 0.8], [30.4, -47.6, 0.9], [18.2, -49.4, 0.8], [-13.4, 45.6, 0.8], [53.4, -36.6, 1.0], [-53.6, 39.4, 0.9]].map(([x, z, s], i) => spot(x, z, i * 2.3, s, (i * 0.29) % 1)), { variants: 2, tex: 'sandstone', color: '#dc9f7c', top: 'sand', topAmount: 0.5, terrain: T }));
  void height; void POOL; return { group: g, tall };
}
