/** The edge of a used road: stones kicked aside gather in drifts, thickest on the outside of bends, with tufts where nobody steps. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { Rng } from '@/core/rng';
import { noise2, smooth } from '@/core/math';
import { along, landOf, type Spot, type Terrain } from '../terrain';
import { plant, type PlantOpts } from '../flora';
import { rocks, type RockLook } from './index';

export interface VergeOpts {
  /** 0..2, how many stones; 0 = none. Default 1 */ stones?: number; stone?: RockLook;
  /** 0..2, how many plants; 0 = none. Default 1 */ tufts?: number; /** species for the tufts, default ['dryTuft'] */ plants?: string[]; plantOpts?: PlantOpts;
  /** only one road */ path?: number; terrain?: Terrain; seed?: string; /** extra test for a spot, e.g. keep it off a paved square */ keep?: (x: number, z: number) => boolean;
}
export function verge(engine: Engine, def: LevelDef, o: VergeOpts = {}): THREE.Group {
  const g = new THREE.Group(); g.name = 'verge'; const rng = new Rng(`verge:${def.id}:${o.seed ?? ''}`), f = landOf(def), few = engine.quality.name === 'low' ? 0.5 : 1;
  const ok = (s: Spot): boolean => (def.waterY === null || s.y > def.waterY + 0.05) && (!o.keep || o.keep(s.x, s.z));
  const drift = (s: Spot, k: number): boolean => rng.next() < smooth(0.36, 0.66, noise2(s.x * 0.32 + k, s.z * 0.32)) * 0.95 + 0.05;
  const n = (o.stones ?? 1) * few, t = (o.tufts ?? 1) * few;
  if (n > 0) {
    const big = along(def, rng, { every: 1.1 / n, off: [0.10, 0.42], jitter: 0.8, scale: [0.8, 1.7], path: o.path }).filter((s) => ok(s) && drift(s, 3)), small = along(def, rng, { every: 0.62 / n, off: [-0.12, 0.34], jitter: 0.9, scale: [0.28, 0.72], path: o.path }).filter((s) => ok(s) && drift(s, 3));
    for (const s of [...big, ...small]) s.rot = rng.next() * 6.283; for (const s of big) s.y -= 0.03 * s.scale;
    g.add(rocks(engine, 'stone', [...big, ...small], { tint: '#d2cabd', ...o.stone, vary: 0.16, wild: 0.35, terrain: o.terrain, seed: 'verge', lod: 2, variants: 3 }));
  }
  if (t > 0) { const names = o.plants ?? ['dryTuft']; names.forEach((p, i) => { const s = along(def, rng, { every: (1.9 * names.length) / t, off: [0.12, 0.5], jitter: 0.8, scale: [0.6, 1.05], path: o.path }).filter((q) => ok(q) && drift(q, 40 + i * 7) && f.road(q.x, q.z) > 0.08); g.add(plant(engine, p, s, { castShadow: false, lod: 1, variants: 2, ...o.plantOpts, terrain: o.terrain, seed: 'verge' + i })); }); }
  g.userData.tris = g.children.reduce((q, c) => q + ((c.userData.tris as number | undefined) ?? 0), 0); return g;
}
