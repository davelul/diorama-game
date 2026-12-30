/** Moss, lawn, pond clay, paths and the cut edge. */
import type { ArtContext } from '../types';
import { buildTerrain, mask as m, type Mask, type Terrain } from '@/kit/terrain';
import { buildPlinth } from '@/kit/plinth';
import type * as THREE from 'three';
import { CHERRIES, COURT, GATE, HOUSE, ground, terraceD } from './land';
import { smooth } from '@/core/math';

/** inside the moon gate the lawn dips under the painted floor of the dark; the feet of the pests still follow `ground` */
const gs = Math.sin(GATE.rot), gc = Math.cos(GATE.rot), underGate = (x: number, z: number): number => { const dx = x - GATE.x, dz = z - GATE.z, out = dx * gs + dz * gc, side = Math.abs(dx * gc - dz * gs); return smooth(-0.55, -1.15, out) * smooth(-4.6, -4.0, out) * smooth(2.5, 2.0, side) * Math.max(0, ground(x, z) - ground(GATE.x, GATE.z) + 0.6); };

export function layGround({ engine, def }: ArtContext, parent: THREE.Object3D): Terrain {
  const under: Mask = m.any(...CHERRIES.map((c) => m.all(m.disc(c.x, c.z, 3.4 * c.s, 1.6), m.patches(0.7, 0.62, 0.2, 4))));
  const court: Mask = (x, z) => (Math.hypot(x - COURT.x, z - COURT.z) < COURT.r + 0.1 ? 1 : 0), yard: Mask = (x, z) => (terraceD(x, z) > 0.05 ? 1 : 0);
  const land = buildTerrain(engine, def, { ground: (x, z) => ground(x, z) - underGate(x, z), layers: [
    { tex: 'moss', color: '#6f9c57', bump: 0.5, scale: 0.42 },
    { tex: 'grass', color: '#88b25a', bump: 0.55, mask: m.all(m.patches(0.06, 0.78, 0.1, 2), m.onFlat(0.35, 0.7), m.not(m.nearEdge(1.2, 0.8))) },
    { tex: 'needles', color: '#a8a06a', mask: m.all(m.box(24.6, -1, 4.0, 6.2, 0, 1.2), m.patches(0.3, 0.75, 0.2, 7)) },
    { tex: 'leaves', color: '#f8bfd2', mask: m.all(under, m.above(0.12, 0.05)) },
    { tex: 'rock', tint: '#c9c8c4', mask: m.any(m.onSlope(0.6, 0.95), m.all(m.disc(-8.7, -14.6, 2.3, 0.8), m.above(0.4, 0.4))) },
    { tex: 'pebbles', tint: '#d6d6d2', mask: m.any(m.all(m.shore(-0.75, 0.24, 0.16), m.onFlat(0.55, 0.95)), yard) },
    { tex: 'clay', color: '#9fa88a', mask: m.shore(-9, -0.6, 0.25) },
    { tex: 'gravel', tint: '#efeae0', mask: court },
  ], plot: { tex: 'wetSand', color: '#cdc3b4', rough: 0.9, bump: 0.4 }, road: { tex: 'wetSand', color: '#e2d5bf', rough: 0.9, bump: 0.4, rut: 0.08, wobble: 0.22, soft: 0.22 }, macro: { a: '#f6f2d2', b: '#c9d8c4', amount: 0.5 }, ledge: { size: 0.7, k: 0.35 } });
  land.shadeBox(HOUSE.x, HOUSE.z, HOUSE.hx, HOUSE.hz, HOUSE.rot, 1, 0.6);
  parent.add(land.group, buildPlinth(engine, def, { wood: 'ebony', strata: [{ tex: 'moss', thick: 0.18, dry: true, out: 0.12, tint: '#c3cc92' }, { tex: 'soil', thick: 0.62, out: -0.1 }, { tex: 'clay', thick: 0.7, flat: 0.5, tint: '#c4b49c' }, { tex: 'rock', flat: 1, out: 0.08, tint: '#b9b8b8' }] }).group);
  return land;
}
