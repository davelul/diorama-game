/**
 * Living fire: hair, tails, torches, breath. A blaze is three to five tongues of CLEARLY different length that all sweep one way and end in points: then the black outline alone says fire.
 *
 *   const T: Tongue[] = [{ at: [0, 0.24, 0], h: 0.52, w: 0.10, bone: 3 }, { at: [0.07, 0.23, -0.02], h: 0.33, w: 0.08, bone: 4 }, …];
 *   blaze(s, T, { sweep: [0.6, -0.8] });                                  // sweep = which way the points go, x and z
 *   pose: flicker(r, v, T, parent, { fan: 0.34 * v.run, … });             // redrawn on twos: every tongue grows, shrinks and bends in its own time
 *
 * Colour is PAT.flame: white-yellow root, orange, red points, always in that order. Do not paint fire in any other way; only `hot` (the middle) and `outer` (the points) may change, for cold or sick fires.
 */
import type { Rig } from './rig';
import { hex, PAT, prof, type Col, type Sculpt, type V3 } from './sculpt';
import type { PestView } from './types';

export interface Tongue { /** where it grows */ at: V3; h: number; /** half width */ w: number; bone: number; /** how far the point is blown to the side, share of h */ blow?: number; n?: number; m?: number; /** overrides the sweep of the blaze */ sweep?: [number, number] }
export const FIRE = { hot: hex('#ff8a12'), outer: hex('#ef2414'), /** ghost fire */ cold: hex('#35b4ff'), coldOuter: hex('#3a35d8') } as const;
const BLADE = prof([[0, 0.60], [0.10, 0.90], [0.26, 1], [0.46, 0.74], [0.68, 0.40], [0.86, 0.15], [1, 0]]);
export function blaze(s: Sculpt, T: Tongue[], o: { sweep: [number, number]; hot?: Col; outer?: Col }): void {
  for (const q of T) {
    const [sx, sz] = q.sweep ?? o.sweep, l = Math.hypot(sx, sz) || 1, X = sx / l, Z = sz / l, b = q.blow ?? 0.62; /* an S: first against the wind, then over and away */ const go = (t: number): number => q.h * (-0.22 * Math.sin(Math.PI * Math.min(1, t * 1.5)) * (1 - t) + b * Math.pow(t, 2.3));
    s.loft({ path: (t) => [q.at[0] + X * go(t), q.at[1] + q.h * (t - 0.20 * b * t * t * t), q.at[2] + Z * go(t)], up: [-Z, 0, X], sec: (t) => { const k = q.w * BLADE(t); return [k, k * 0.74]; }, n: q.n ?? 5, m: q.m ?? 6, ts: 'lin' }, { col: o.hot ?? FIRE.hot, col2: o.outer ?? FIRE.outer, pat: PAT.flame, bone: q.bone });
  }
}
const h1 = (n: number): number => { const x = Math.sin(n * 91.7) * 4375.85; return x - Math.floor(x); };
/** One bone per tongue (tongues may share one; the first that names it is its root). Twelve drawings a second. `fan` leans all of them back, `k` is the strength of the fire. */
export function flicker(r: Rig, v: PestView, T: Tongue[], parent: number, o: { fan?: number; side?: number; k?: number } = {}): void {
  const s = Math.floor(v.clock * 12 + 1e-4), k = o.k ?? 1; let done = 0; T.forEach((q, i) => { const bit = 1 << (q.bone & 31); if (done & bit) return; done |= bit; const a = h1(s % 24 + i * 7.3), b = h1((s % 24) * 1.7 + i * 3.1 + 5), slow = Math.sin(v.clock * 6.25 + i * 2.1), g = k * (0.90 + 0.34 * a + 0.08 * slow);
    r.joint(q.bone, parent, q.at[0], q.at[1], q.at[2], -(o.fan ?? 0) + (b - 0.5) * 0.16 + 0.05 * slow, 0, (o.side ?? 0) + (a - 0.5) * 0.20 + 0.06 * Math.sin(v.clock * 3.125 + i), 0, 0, 0, 0.92 + 0.16 * (1 - a), g, 1); });
}
