/** What grows where. Asymmetry on purpose: everything comes in threes, fives and sevens, and nothing is in the middle. */
import type * as THREE from 'three';
import type { ArtContext } from '../types';
import { plant } from '@/kit/flora';
import { buildGrass } from '@/kit/grass';
import { mask as m, scatter, type Mask, type Spot, type Terrain } from '@/kit/terrain';
import { COURT, WATER_Y, ground, height, inland, terraceD } from './land';
import { CHERRIES } from './ground';
import './trees';

const S = (x: number, z: number, scale = 1, rot = 0, y = ground(x, z)): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r: Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 });

export function planting({ def, engine, rng }: ArtContext, land: Terrain, parent: THREE.Object3D): void {
  const T = { terrain: land }, add = (...o: THREE.Object3D[]): void => { parent.add(...o); };
  // --- trees that carry the picture
  const [w, ...rest] = CHERRIES; add(plant(engine, 'shidare', [S(w.x, w.z, w.s, w.rot)], { ...T, lod: 0 }), plant(engine, 'cherry', rest.map((c) => S(c.x, c.z, c.s, c.rot)), { ...T, variants: 3, leaf: '#efb1c3', leaf2: '#fadfe6', bark: '#6d605d' }));
  add(plant(engine, 'niwaki', [S(-14.0, 6.1, 1.0, 2.4), S(8.2, -13.9, 1.12, 0.4), S(-23.9, -4.3, 0.95, 1.2)], { ...T, lod: 0 }));
  const maples = [S(-12.9, -15.6, 1.05, 0.4), S(-4.4, -14.6, 1.12, 2.1), S(1.8, -17.6, 0.95, 4.2), S(-17.0, -17.2, 0.9, 5.3), S(22.8, -12.4, 0.9, 1)]; add(plant(engine, 'momiji', maples, { ...T, lod: 1 }));
  add(plant(engine, 'pine', [S(-10.4, -24.4, 0.86, 0.3), S(-4.6, -25.2, 1.0, 1.9), S(-1.2, -24.0, 0.78, 4.4), S(5.0, -24.6, 0.82, 2.7), S(-19.6, -22.2, 0.0001)].filter((q) => q.scale > 0.1), { ...T, lod: 1 }));
  const grove: Mask = m.any(m.box(24.6, -3.6, 3.4, 9.2, 0, 0.8), m.box(17.6, -24.0, 5.0, 1.4, -0.3, 0.6)); const bam = scatter({ def, rng: rng.fork('bamboo'), count: 30, radius: 1.35, avoid: { road: 1.0, plot: 1.0, edge: 0.7, collider: 0.7 }, mask: grove, scale: [0.72, 1.08], slope: 1.2, area: { x0: 10, z0: -28, x1: 29, z1: 8 } }); add(plant(engine, 'bamboo', bam, { ...T, lod: 1 }));
  // --- clipped cushions: waves along the hill's foot, along the lower road, round the mounds
  const domes: Spot[] = []; const wave = (x: number, z: number, n: number, dir: number, s0 = 1): void => { const R = rng.fork('wave' + x); for (let i = 0; i < n; i++) { const t = i - (n - 1) / 2, k = s0 * R.range(0.72, 1.3) * (1 - 0.1 * Math.abs(t)), d = 1.05 * s0, px = x + Math.cos(dir) * t * d + (i % 2 ? 1 : -1) * 0.28 * s0, pz = z - Math.sin(dir) * t * d + R.range(-0.25, 0.25); if (inland(px, pz) < 0.35) continue; domes.push({ ...S(px, pz, k, R.next() * 6), y: ground(px, pz) - 0.06 }); } };
  wave(-3.4, -12.2, 5, 0.5, 1.1); wave(-17.9, -10.2, 3, 1.4); wave(4.2, -9.9, 5, 0.7, 1.05); wave(11.0, -9.2, 3, -0.8, 0.9); wave(-0.9, 21.6, 5, -0.5, 1.0); wave(4.8, 23.9, 7, 0.05, 1.15); wave(12.6, 21.3, 5, 0.6, 0.95); wave(18.2, 15.3, 3, 0.7, 0.95); wave(24.2, 9.4, 5, 1.2, 1.0); wave(-24.4, 4.2, 5, 1.7, 1.1); wave(-25.0, 10.6, 3, 1.3, 0.9); wave(6.4, 11.9, 3, 0.2, 0.75); wave(-0.9, 11.2, 3, 0.9, 0.8); wave(5.2, -2.8, 2, 0.4, 0.7); wave(20.2, -11.0, 3, 0.2, 0.9); wave(-16.6, -14.9, 3, 0.2, 0.9);
  const clear = domes.filter((d) => Math.hypot(d.x, d.z) < 27.6 && def.plots.every((p) => p.kind === 'path' || Math.hypot(p.x - d.x, p.z - d.z) > 1.55 + 0.75 * d.scale)); add(plant(engine, 'karikomi', clear, { ...T, lod: clear.length > 30 ? 1 : 0, variants: 3 }));
  // --- the wet edge: irises at the zigzag bridge, lotus in the bay, lilies where the fish want shade
  const wet: Mask = (x, z) => (height(x, z) - ground(x, z) > 0.1 ? 0 : 1); add(plant(engine, 'iris', scatter({ def, rng: rng.fork('iris'), count: 74, radius: 0.46, avoid: { road: 0.05, plot: 0.3, edge: 0.4 }, mask: m.all(wet, m.any(m.disc(-15.6, 13.4, 3.4, 1), m.disc(-7.4, 13.6, 3.0, 1), m.disc(-15.2, 18.6, 2.0, 0.6))), water: [-0.42, 0.3], scale: [0.95, 1.35], slope: 2 }), { ...T, flower: '#4a37a4', flower2: '#efc64a', variants: 3 }));
  add(plant(engine, 'iris', scatter({ def, rng: rng.fork('iris2'), count: 18, radius: 0.5, avoid: { road: 0.05, plot: 0.3, edge: 0.4 }, mask: m.all(wet, m.any(m.disc(-13.6, 11.2, 1.8, 0.6), m.disc(-6.2, 16.6, 1.8, 0.6))), water: [-0.42, 0.3], scale: [0.95, 1.3], slope: 2 }), { ...T, flower: '#eceaf6', flower2: '#e6d070', variants: 1 }));
  const pad = (x: number, z: number, s: number, r: number): Spot => S(x, z, s, r, WATER_Y + 0.01); add(plant(engine, 'lotus', [pad(-4.6, 7.3, 1.05, 0.2), pad(-5.3, 8.6, 0.95, 2.2), pad(-6.3, 9.4, 1.0, 4.0), pad(-4.4, 8.7, 0.85, 5.1), pad(-7.3, 10.0, 0.8, 1.1)], { variants: 3, lod: 0 }));
  add(plant(engine, 'waterLily', [pad(-15.4, 3.4, 0.95, 0.4), pad(-8.6, 9.0, 0.9, 2.4), pad(-10.2, 17.6, 1.05, 3.3), pad(-12.6, 20.9, 0.9, 5.2), pad(-6.9, -6.4, 0.85, 1.7)], { variants: 2 }), plant(engine, 'lilyPads', [pad(-14.6, 2.5, 0.9, 1.4), pad(-15.7, 4.6, 0.85, 2.7), pad(-9.2, 18.5, 1.0, 0.7), pad(-11.6, 21.8, 0.95, 4.1), pad(-8.0, 22.2, 0.9, 2.2), pad(-12.2, -8.4, 0.8, 3.2), pad(-6.6, 8.1, 0.8, 5.4)], { variants: 3 }));
  // --- shade and stone
  add(plant(engine, 'fern', scatter({ def, rng: rng.fork('fern'), count: 74, radius: 0.55, avoid: { road: 0.35, plot: 0.5, collider: 0.15, edge: 0.4 }, mask: m.any(m.disc(-9, -15, 5.2, 1.5), m.disc(2, -18, 4, 1.5), m.box(23.6, -4, 3.2, 9, 0, 1), m.disc(9, -12.4, 2.6, 0.8)), cluster: { freq: 0.25, amount: 0.8 }, scale: [0.7, 1.15], slope: 1.6 }), { ...T, variants: 3, lod: 2 }));
  add(plant(engine, 'mossCushion', scatter({ def, rng: rng.fork('cushion'), count: 60, radius: 0.5, avoid: { road: 0.15, plot: 0.2, collider: 0.1, edge: 0.3 }, mask: m.all((x, z) => (Math.hypot(x - COURT.x, z - COURT.z) > COURT.r + 1 ? 1 : 0), m.patches(0.2, 0.4, 0.1, 3)), scale: [0.8, 1.7] }), { ...T, variants: 2, lod: 2 }));
  add(plant(engine, 'petals', CHERRIES.flatMap((c, i) => scatter({ def, rng: rng.fork('petal' + i), count: 34, radius: 0.42, avoid: { road: -0.8, plot: -99, collider: -99, edge: 0.2 }, mask: m.all(m.disc(c.x, c.z, 3.1 * c.s, 1.2), wet), scale: [0.8, 1.3], area: { x0: c.x - 5, z0: c.z - 5, x1: c.x + 5, z1: c.z + 5 } })), { flower: '#f3c3d0', variants: 3, lod: 2, castShadow: false }));
  // --- a mown strip here and there
  add(buildGrass(engine, def, { kind: 'lawn', on: ['grass'], height: 0.62, density: 0.8, root: '#4b6428', tip: '#9ab652', dry: '#b9c070', dryness: 0.15, mask: (x, z) => (terraceD(x, z) > -0.3 ? 0 : 1) }).group);
}
