/** Where they come from: the ice cave under the mountain at the end of the village street, the cleft in the glacier, the ship's cowl and the dormer of the lodge. Positions are in land.ts. The two caves are built here, the kit paints the dark in them. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { extrude, lathe, stone, type Batch, type V2, type V3 } from '@/kit';
import { placeGates, planGates, type GateSet } from '@/kit/gates';
import { mass, outline, wash } from '@/kit/gates/shapes';
import { surface } from './land';

const SEEDS = [4, 9], BULK: V2[] = [[1.55, 1.5], [1.55, 1.75]], ROCK = ['#b9d6ee', '#8fcbe6'], PALE = '#d3ecf6';

/** Two caves of ice: one big faceted mass with a cleft in it, plates that lean away from the opening, a few long icicles and a drift at each foot. Nothing stands in the way out. */
export function caves(b: Batch, def: LevelDef): void {
  planGates(def).filter((p) => !p.air).forEach((p, i) => {
    const rng = new Rng(`aurora:ice:${SEEDS[i]}`), hole = outline('crack', p.w, p.h, { rag: 0.05, rng }) /* the same outline as the dark behind it */, W = p.w / 2 + BULK[i][0], H = p.h + BULK[i][1], depth = Math.min(p.depth - 0.7, 4.6), rock = ROCK[i];
    b.within(new THREE.Matrix4().makeRotationY(p.heading).setPosition(p.x, p.y, p.z), () => {
      b.add(mass(hole, { W, H, depth, rough: 0.42, freq: 0.42, square: 2.0, crease: 20, seed: SEEDS[i], lip: 0.7, belly: 0.25 }).paint(wash(H)), 'ice', { color: rock, jitter: 0.02, top: 'snow', topAmount: 0.95, aligned: true });
      const plate = (x: number, z: number, w: number, h: number, t: number, rot: V3, color: string): void => { const k = rng.next(), s: V2[] = [[-w / 2, -0.9], [w / 2, -0.9], [w * 0.46, h * 0.62], [w * (0.08 + 0.2 * k), h], [-w * 0.36, h * 0.8]]; b.add(extrude(s, t, { bevel: 0.08 }), 'ice', { at: [x, 0, z], rot, color, top: 'snow', topAmount: 0.8 }); };
      const a = p.w / 2; plate(-a - 1.05, 0.28, 1.25, p.h + 0.7, 0.5, [-0.10, 0.34, 0.30], PALE); plate(a + 1.1, 0.22, 1.35, p.h + 1.2, 0.55, [-0.12, -0.30, -0.27], PALE); plate(-a - 1.9, -0.6, 1.2, p.h - 0.3, 0.5, [-0.16, 0.5, 0.5], rock); plate(a + 2.0, -0.7, 1.2, p.h - 0.1, 0.5, [-0.16, -0.5, -0.5], rock);
      for (const [q, l] of [[-0.56, 0.42], [-0.26, 0.7], [0.06, 0.36], [0.3, 0.62], [0.6, 0.34]] as const) { const y = p.h * (1 - Math.abs(q) ** 1.25) + 0.16; b.add(lathe([[0, -l], [0.045, -l * 0.6], [0.11, 0], [0, 0.08]], 7), 'ice', { at: [q * a, y, 0.16], color: '#dff6ff', top: 'none' }); }
      for (const [x, z, s] of [[-a - 0.75, 0.95, 0.62], [a + 0.85, 0.9, 0.7], [a + 1.9, 0.55, 0.5]] as const) b.add(stone(s * 2.1, s * 0.8, s * 1.5, { rng, round: 0.95, rough: 0.03, detail: 3, cuts: 0 }), 'snow', { at: [x, 0.04, z], color: '#e6eefb' });
    });
  });
}
export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground: surface, own: [0, 1], all: { rock: '#a4d2ea', stone: PALE, dark: '#122a5c', tone: '#4a86b8', glow: '#6fe0d0' }, looks: [
  { rock: ROCK[0], bulk: BULK[0], sign: -1, seed: SEEDS[0] },
  { rock: ROCK[1], bulk: BULK[1], sign: -1, seed: SEEDS[1] },
  { metal: '#d9a441', accent: '#d8364a', sign: 1 },
  { wood: '#7d5a3a', accent: '#c8372b', stone: '#ece6d8', stand: 'roof', sign: 1 },
] });
