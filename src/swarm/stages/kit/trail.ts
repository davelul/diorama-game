/** Trails that feet have made, not a road office: they narrow, let the grass in, and run out before they arrive. Two masks for `buildTerrain` (with `road: null`), drawn along `def.paths`. */
import { noise2, smooth } from '@/core/math';
import type { LevelDef } from '@/levels/types';
import type { Mask } from '@/kit/terrain';

/** `bare`: where the ground shows · `worn`: the trodden rim beside it, one tone off the grass. `grow` 0..1: how much of the trail has closed again. `runout`: units over which its ends vanish. */
export function trails(def: LevelDef, o: { grow?: number; runout?: number; wide?: number } = {}): { bare: Mask; worn: Mask } {
  const g = o.grow ?? 0.5, out = o.runout ?? 3.2, wide = o.wide ?? 0.55, ends = def.paths.flatMap((p) => [p.pts[0], p.pts[p.pts.length - 1]]);
  const off = (x: number, z: number): number => { let e = 1e9; for (const q of ends) e = Math.min(e, Math.hypot(q[0] - x, q[1] - z)); return g * 1.25 * (noise2(x * 0.17 + 5, z * 0.17) - 0.18) + 0.42 * (noise2(x * 0.75, z * 0.75 + 9) - 0.5) + 0.16 * (noise2(x * 2.3, z * 2.3) - 0.5) + 1.0 * smooth(out, 0, e); };
  return { bare: (x, z, _h, _s, p) => (p.road > 0.6 ? 0 : 1 - smooth(-0.07, 0.07, p.road + off(x, z))), worn: (x, z, _h, _s, p) => (p.road > 1.9 ? 0 : 1 - smooth(-0.12, 0.12, p.road + off(x, z) * 0.8 - wide)) };
}
