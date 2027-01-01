/** What grows in the Meadow. Tall grass and flowers keep to the rim; where the fighting is, it is mown. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { Rng } from '@/core/rng';
import { smooth } from '@/core/math';
import { buildGrass } from '@/kit/grass';
import { plant } from '@/kit/flora';
import { rocks } from '@/kit/rocks';
import { scatter, type Spot, type Terrain } from '@/kit/terrain';
import { APPLES, BARN, BIRCHES, BROOK_HALF, DANCE, FIELD, OAK, POLE, brookX, ground, shoreZ, type Birch } from './land';

const spot = (x: number, z: number, scale = 1, r = 0.5, rot = 0, y = 0): Spot => ({ x, y: ground(x, z) + y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
/** 0 in the calm middle, 1 toward the rim */
export const wild = (x: number, z: number): number => smooth(17, 34, Math.hypot(x - POLE.x, (z - POLE.z) * 1.08));

/** 0 in the yard before the hall and under the dance floor: nothing comes up there */
const free = (x: number, z: number): number => (Math.hypot((x - BARN.x) / 1.45, z - BARN.z - 6.6) < 5.4 || Math.hypot(x - DANCE.x, z - DANCE.z) < DANCE.r + 1.0 ? 0 : 1);

export function green(engine: Engine, def: LevelDef, rng: Rng, T: Terrain): { group: THREE.Group; tall: THREE.Group } {
  const group = new THREE.Group(), tall = new THREE.Group(), low = engine.quality.name === 'low'; group.add(tall); const R = rng.fork('green');
  const trees = (l: Birch[]): Spot[] => l.map((b, i) => spot(b.x, b.z, b.s, (i * 0.618) % 1, R.range(0, 6.28)));
  tall.add(plant(engine, 'birch', trees(BIRCHES), { terrain: T, leaf: '#6aa652', leaf2: '#b4d86a' }), plant(engine, 'apple', trees(APPLES), { terrain: T, variants: 1, flower: '#f6d8e2' }), plant(engine, 'oak', [spot(OAK.x, OAK.z, 1.35)], { terrain: T, leaf: '#4f8a4c' }));
  const bush = scatter({ def, rng: rng.fork('bush'), count: 34, radius: 1.8, avoid: { road: 0.8, collider: 0.5, edge: 1.2 }, mask: (x, z) => (wild(x, z) > 0.9 ? free(x, z) : 0), cluster: { freq: 0.07, amount: 0.9 }, scale: [0.7, 1.15] });
  group.add(plant(engine, 'bush', bush, { terrain: T, variants: 2, leaf: '#4f8f52', leaf2: '#9fc862' }));
  const beds = (l: [number, number, number][]) => (x: number, z: number): number => { let v = 0; for (const [a, b, r] of l) v = Math.max(v, 1 - smooth(r * 0.55, r, Math.hypot(x - a, (z - b) * 1.25) + 2.4 * Math.sin(x * 0.5 + b) * Math.cos(z * 0.43 + a))); return v; };
  const drift = (name: string, seed: number, count: number, o: object, area: (x: number, z: number) => number): void => { group.add(plant(engine, name, scatter({ def, rng: rng.fork(name), count: low ? Math.round(count * 0.6) : count, radius: 0.55, avoid: { road: 0.2, collider: 0.1, edge: 0.5 }, mask: (x, z) => area(x, z) * free(x, z), cluster: { freq: 0.12, amount: 0.5, seed }, scale: [0.8, 1.2] }), { terrain: T, variants: 2, castShadow: false, ...o })); };
  const dry = (x: number, z: number): number => (Math.abs(x - FIELD.x) < FIELD.hx && Math.abs(z - FIELD.z) < FIELD.hz ? 0 : 1);
  // flowers grow in beds, each in its own corner, so that a corner has a colour; none where the fighting is
  drift('lupin', 2, 170, { flower: '#8a6ad8', flower2: '#c89af0' }, beds([[-41, -14, 9], [-3, -37, 8], [47, 5, 6.5], [10.5, 32, 6]])); drift('daisy', 5, 200, {}, beds([[-31, -13, 7], [29, -12, 8], [-13, 27, 6.5], [46, -21, 8], [-34, -46, 6]])); drift('cornflower', 9, 150, {}, beds([[-22, 36, 6], [17, -37, 8], [-52, 6, 7], [30, 10, 6]]));
  // the wet edge: reeds where the brook meets the bay, iris along the banks
  const wetEdge = (x: number, z: number): number => { const d = shoreZ(x) - z; return x > 26 && d > -3.4 && d < 1.2 ? 1 : 0; };
  group.add(buildGrass(engine, def, { kind: 'reeds', on: [], mask: (x, z) => (wetEdge(x, z) && Math.hypot(x - 43, z - 31.5) > 2.2 ? smooth(0.42, 0.56, 0.5 + 0.5 * Math.sin(x * 0.55) * Math.cos(z * 0.6 + x * 0.2)) : 0), tip: '#9cc070', cell: low ? 38 : 28, density: 0.8, road: 0.6, castShadow: false, seed: 'reeds' }).group);
  drift('iris', 4, 34, {}, (x, z) => { const u = Math.abs(x - brookX(z)); return z < 36 && u > BROOK_HALF && u < BROOK_HALF + 1.2 ? 1 : 0; });
  // stones: along the brook, on the beach
  const small: Spot[] = [], big: Spot[] = [], q = rng.fork('stones'); for (let z = -55; z < 38; z += 0.62) { if (Math.abs(z + 26.6) < 2 || Math.abs(z + 0.4) < 1.5) continue; const s = q.sign(), x = brookX(z) + s * (BROOK_HALF + q.range(0, 0.9)); if (q.chance(0.72)) small.push(spot(x, z, q.range(0.9, 2.4), q.next(), q.range(0, 6.28))); if (q.chance(0.1)) big.push(spot(x + s * 0.3, z, q.range(0.4, 0.75), q.next(), q.range(0, 6.28), -0.05)); }
  for (const [x, z, k] of [[21, 52, 2.4], [19.2, 50.8, 1.2], [23.4, 53, 1.3], [-14, 47.6, 0.9], [-12.4, 48.6, 0.6], [2.4, 45.4, 0.8], [52, 23.6, 0.9], [-37, 47, 1.0], [-8, 51.4, 1.3], [44, 45, 1.5], [46, 44.2, 0.9]]) big.push(spot(x, z, k, q.next(), q.range(0, 6.28), -0.12));
  group.add(rocks(engine, 'stone', small, { variants: 2, tint: '#cfd4d8', top: 'moss', topAmount: 0.05, terrain: T }), rocks(engine, 'boulder', big, { variants: 3, tint: '#c4c8d0', top: 'moss', topAmount: 0.3, terrain: T }));
  // the meadow itself: short and thin in the middle, so that a beetle has nowhere to hide
  const g = buildGrass(engine, def, { kind: 'meadow', cell: low ? 28 : 19, density: low ? 0.55 : 0.66, height: 0.8, road: -3, tip: '#a8d070', dry: '#c8d088', dryness: 0.2, mask: (x, z) => (Math.hypot(x - POLE.x, z - POLE.z) < 3.2 || !free(x, z) ? 0 : dry(x, z) ? 0.3 + 0.7 * wild(x, z) : 0.18), flowers: { colors: ['#fffaf0', '#c8d4ff', '#f4c4dc', '#fff0b0'], amount: 0.1 } });
  group.add(g.group); console.info(`[v] meadow grass ${(g.tris / 1e3).toFixed(0)}k in ${g.group.children.length}`);
  return { group, tall };
}
