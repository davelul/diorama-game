/** What grows under the pines: moss, heather, blueberry, fern, and a great many trunks. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { Rng } from '@/core/rng';
import { smooth } from '@/core/math';
import { buildGrass } from '@/kit/grass';
import { plant } from '@/kit/flora';
import { rocks } from '@/kit/rocks';
import { scatter, type Spot, type Terrain } from '@/kit/terrain';
import { ANTS, BOULDERS, KILN, RUNE, STONES, STRUCK, TARN, TREES, TROLL, WATER_Y, bank, grove, ground } from './land';

const spot = (x: number, z: number, scale = 1, r = 0.5, rot = 0, y = 0): Spot => ({ x, y: ground(x, z) + y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
export const wild = (x: number, z: number): number => smooth(15, 26, Math.hypot(x - RUNE.x, z - RUNE.z));

export function green(engine: Engine, def: LevelDef, rng: Rng, T: Terrain): { group: THREE.Group; tall: THREE.Group } {
  const group = new THREE.Group(), tall = new THREE.Group(), low = engine.quality.name === 'low', R = rng.fork('green'); group.add(tall); const lod = low ? 2 : 1;
  const wood = (kind: string): Spot[] => TREES.filter((t) => t.kind === kind).map((t) => spot(t.x, t.z, t.s * (1 - 0.42 * smooth(8, 4.5, Math.hypot(t.x - KILN.x - 5, t.z - KILN.z - 6.5))), t.r, R.range(0, 6.28), -0.1)); // nothing tall before the face of him who sleeps
  tall.add(plant(engine, 'pine', wood('pine'), { terrain: T, lod, leaf: '#2f8062', leaf2: '#8cc468' }), plant(engine, 'spruce', wood('spruce'), { terrain: T, lod, variants: 2, leaf: '#2c6e60', leaf2: '#6fae72' }));
  tall.add(plant(engine, 'deadTree', [spot(STRUCK.x, STRUCK.z, 1.7, 0.3, 0.6, -0.1)], { terrain: T, variants: 1 }));
  // a few young spruces: on the troll, by the boulders, in the corners
  const young = scatter({ def, rng: rng.fork('young'), count: 26, radius: 2.2, avoid: { road: 1.4, collider: 0.7, edge: 1 }, mask: (x, z) => (wild(x, z) > 0.98 && bank(x, z) > 2 && Math.abs(grove(x, z)) < 0.3 ? 1 : 0), cluster: { freq: 0.08, amount: 0.8 }, scale: [0.55, 0.95] }); young.push({ ...spot(TROLL.x - 0.9, TROLL.z - 0.4, 0.62), y: ground(TROLL.x, TROLL.z) + 5.1 }, { ...spot(TROLL.x + 0.5, TROLL.z - 0.7, 0.45), y: ground(TROLL.x, TROLL.z) + 5.15 });
  group.add(plant(engine, 'sapling', young, { terrain: T, variants: 2, leaf: '#3a8a68', leaf2: '#8cc474' }));
  const drift = (name: string, seed: number, count: number, o: object, area: (x: number, z: number) => number, scale: [number, number] = [0.8, 1.25]): void => { group.add(plant(engine, name, scatter({ def, rng: rng.fork(name), count: low ? Math.round(count * 0.55) : count, radius: 0.6, avoid: { road: 0.35, collider: 0.15, edge: 0.4 }, mask: area, cluster: { freq: 0.09, amount: 0.95, seed }, scale }), { terrain: T, variants: 2, castShadow: false, ...o })); };
  const dry = (x: number, z: number): number => (bank(x, z) > 1.2 ? 1 : 0), shade = (x: number, z: number): number => (grove(x, z) > -0.08 && bank(x, z) > 1.2 ? 1 : 0), hem = (x: number, z: number): number => (Math.abs(grove(x, z) + 0.05) < 0.17 && bank(x, z) > 1.2 ? 1 : 0);
  drift('fern', 3, 190, { leaf: '#4f9a5c', leaf2: '#a4d070' }, (x, z) => wild(x, z) * shade(x, z), [1.1, 1.9]); drift('fernTall', 6, 40, { leaf: '#4a9464', leaf2: '#9ccc74' }, (x, z) => wild(x, z) * shade(x, z), [1.0, 1.4]);
  drift('bush', 8, 90, { leaf: '#3f7f60', leaf2: '#7fb46c' }, (x, z) => wild(x, z) * hem(x, z), [0.42, 0.7]);
  drift('amanita', 11, 34, {}, (x, z) => wild(x, z) * hem(x, z), [1.2, 2.2]); drift('mossCushion', 13, 170, { leaf: '#5c9a58', leaf2: '#a0cc68' }, (x, z) => wild(x, z) * shade(x, z), [1.5, 3.2]);
  if (!low) drift('cones', 15, 60, {}, (x, z) => wild(x, z) * shade(x, z), [1.3, 2]);
  // the tarn: lilies in three rafts, cattails where the bank is soft
  const pads: Spot[] = [], lilies: Spot[] = [], q = rng.fork('lily'); for (const [cx, cz, rx, rz, n] of [[41.5, 16.6, 4.2, 2.4, 11], [31, 26.4, 4.6, 1.8, 10], [28.4, 14.2, 2.6, 1.4, 5]] as const) for (let i = 0; i < n; i++) { const a = q.range(0, 6.28), d = Math.sqrt(q.next()), x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz; if (bank(x, z) > -0.7) continue; (q.chance(0.36) ? lilies : pads).push({ ...spot(x, z, q.range(1.0, 1.6), q.next(), q.range(0, 6.28)), y: WATER_Y + 0.02 }); }
  group.add(plant(engine, 'lilyPads', pads, { variants: 2, castShadow: false }), plant(engine, 'waterLily', lilies, { variants: 2, castShadow: false, flower: '#fff2f4' }));
  group.add(buildGrass(engine, def, { kind: 'reeds', on: [], mask: (x, z) => { const b = bank(x, z); return b > -1.5 && b < 0.9 && !(Math.abs(z - 20.6) < 2.6 && x < 27) ? smooth(0.5, 0.68, 0.5 + 0.5 * Math.sin(Math.atan2(z - TARN.z, x - TARN.x) * 5 + 1.4)) : 0; }, tip: '#8cb878', cell: 28, density: 0.7, road: 0.5, castShadow: false, seed: 'reeds' }).group);
  // stones
  group.add(rocks(engine, 'boulder', BOULDERS.map(([x, z, r], i) => ({ ...spot(x, z, r * 0.95, (i * 0.37) % 1, i * 2.1, -0.25), sy: 1.1 })), { variants: 3, tint: '#b4bcc8', top: 'moss', topAmount: 0.75, terrain: T }));
  group.add(rocks(engine, 'shard', STONES.map(([x, z, r], i) => ({ ...spot(x, z, 0.95, 0.2 + i * 0.5, r, -0.2), sx: 1.3 })), { tint: '#a9b2c4', top: 'moss', topAmount: 0.5, variants: 1, terrain: T }));
  const pebble = scatter({ def, rng: rng.fork('pebble'), count: low ? 60 : 130, radius: 0.7, avoid: { road: -0.3, collider: 0.1, edge: 0.3 }, mask: (x, z) => Math.max(wild(x, z) * 0.6, bank(x, z) < 1.2 && bank(x, z) > -1 ? 1 : 0), cluster: { freq: 0.12, amount: 0.7 }, scale: [0.9, 2.4] }); group.add(rocks(engine, 'stone', pebble, { variants: 2, tint: '#b4bcc6', top: 'moss', topAmount: 0.5, terrain: T }));
  // heather in drifts round the rim of the glade, thin forest grass beyond; the glade itself is moss
  const noAnt = (x: number, z: number): number => (Math.hypot(x - ANTS.x, z - ANTS.z) < ANTS.r + 1 ? 0 : dry(x, z)), patch = (x: number, z: number, s: number): number => 0.5 + 0.5 * Math.sin(x * 0.17 + s) * Math.cos(z * 0.21 + s * 2 + x * 0.06);
  const h = buildGrass(engine, def, { kind: 'heather', on: ['moss', 'needles', 'grass'], cell: low ? 28 : 19, density: low ? 0.42 : 0.55, height: 0.95, mask: (x, z) => { const g = grove(x, z); return noAnt(x, z) * wild(x, z) * smooth(-0.82, -0.36, g + 0.16 * Math.sin(x * 0.31 + 1.7 * Math.sin(z * 0.23)) * Math.cos(z * 0.37 + 1)) * smooth(0.14, 0.04, g) * smooth(0.36, 0.44, patch(x, z, 1)); }, road: 0.3, seed: 'heather', castShadow: false }); group.add(h.group);
  const g = buildGrass(engine, def, { kind: 'lawn', on: ['moss', 'needles', 'grass'], cell: low ? 28 : 19, density: low ? 0.26 : 0.36, height: 1.1, tip: '#8cbc6c', root: '#4c7c4c', dryness: 0.1, mask: (x, z) => noAnt(x, z) * (0.12 + 0.6 * wild(x, z)) * smooth(0.3, 0.05, grove(x, z)), road: -3, seed: 'floor', castShadow: false, flowers: { colors: ['#fff6e4', '#d4dcff'], amount: 0.25 } }); group.add(g.group);
  console.info(`[v] pines grass ${((g.tris + h.tris) / 1e3).toFixed(0)}k in ${g.group.children.length + h.group.children.length}`);
  return { group, tall };
}
