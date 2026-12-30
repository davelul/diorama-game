/** Moss, lawn, pond clay, paths and the cut edge. */
import type { ArtContext } from '../types';
import { buildTerrain, mask as m, type Mask, type Terrain } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import type * as THREE from 'three';
import { BOUNDS, COURT, HOUSE, ground, terraceD } from './land';

/** the roots of the four cherries; petals lie thick below them */
export const CHERRIES: { x: number; z: number; s: number; rot: number }[] = [
  { x: -2.9, z: -8.7, s: 1.12, rot: 0.25 }, { x: -18.9, z: 8.5, s: 1.05, rot: 2.2 }, { x: -3.3, z: 11.0, s: 0.72, rot: 1.1 }, { x: 4.6, z: -13.4, s: 0.95, rot: 4.0 },
];
export function layGround({ engine, def }: ArtContext, parent: THREE.Object3D): Terrain {
  const under: Mask = m.any(...CHERRIES.map((c) => m.all(m.disc(c.x, c.z, 3.4 * c.s, 1.6), m.patches(0.7, 0.62, 0.2, 4))));
  const court: Mask = (x, z) => (Math.hypot(x - COURT.x, z - COURT.z) < COURT.r + 0.1 ? 1 : 0), yard: Mask = (x, z) => (terraceD(x, z) > 0.05 ? 1 : 0);
  const land = buildTerrain(engine, def, { ground, layers: [
    { tex: 'moss', color: '#75864a', bump: 0.55, scale: 0.75 },
    { tex: 'grass', color: '#83954c', bump: 0.6, mask: m.all(m.patches(0.06, 0.45, 0.1, 2), m.onFlat(0.35, 0.7), m.not(m.nearEdge(1.2, 0.8))) },
    { tex: 'needles', tint: '#d9c4a4', mask: m.all(m.box(24.4, -4, 4.2, 9.5, 0, 1.2), m.patches(0.3, 0.75, 0.2, 7)) },
    { tex: 'leaves', color: '#eeb6c4', mask: m.all(under, m.above(0.12, 0.05)) },
    { tex: 'rock', tint: '#c9c8c4', mask: m.any(m.onSlope(0.75, 1.1), m.all(m.disc(-8.7, -14.6, 2.3, 0.8), m.above(0.4, 0.4))) },
    { tex: 'pebbles', tint: '#d6d6d2', mask: m.any(m.shore(-0.75, 0.24, 0.16), yard) },
    { tex: 'clay', color: '#a59d7c', mask: m.shore(-9, -0.6, 0.25) },
    { tex: 'gravel', tint: '#efeae0', mask: court },
  ], plot: { tex: 'wetSand', color: '#a39b8a', rough: 0.5, bump: 0.6 }, road: { tex: 'wetSand', color: '#b7aa94', rough: 0.5, bump: 0.6, rut: 0.08, wobble: 0.22, soft: 0.22 }, macro: { a: '#f6f2d2', b: '#c9d8c4', amount: 0.5 }, ledge: { size: 0.7, k: 0.35 } });
  land.shadeBox(HOUSE.x, HOUSE.z, HOUSE.hx, HOUSE.hz, HOUSE.rot, 1, 0.6);
  parent.add(land.group, buildPlinth(engine, def, { wood: 'ebony', strata: [{ tex: 'moss', thick: 0.18, dry: true, out: 0.12, tint: '#c3cc92' }, { tex: 'soil', thick: 0.62, out: -0.1 }, { tex: 'clay', thick: 0.7, flat: 0.5, tint: '#c4b49c' }, { tex: 'rock', flat: 1, out: 0.08, tint: '#b9b8b8' }] }).group);
  void BOUNDS; return land;
}
