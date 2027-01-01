/** Trails that many feet have kept open: one unbroken ribbon that breathes a little in width, a thin worn hem beside it, and ends that run out before they arrive. Two masks for `buildTerrain` (with `road: null`), drawn along `def.paths`. Both arenas use it. */
import { noise2, smooth } from '@/core/math';
import type { LevelDef } from '@/levels/types';
import type { Mask } from '@/kit/terrain';

/** `bare`: where the ground shows · `worn`: the hem. `grow`: how much of its width the trail has given back to the grass · `hem`: width of the worn band, units · `runout`: units over which its ends vanish */
export function tread(def: LevelDef, o: { grow?: number; hem?: number; runout?: number } = {}): { bare: Mask; worn: Mask } {
  const g = o.grow ?? 0.12, hem = o.hem ?? 0.22, out = o.runout ?? 3, ends = def.paths.flatMap((p) => [p.pts[0], p.pts[p.pts.length - 1]]);
  const off = (x: number, z: number): number => { let e = 1e9; for (const q of ends) e = Math.min(e, Math.hypot(q[0] - x, q[1] - z)); return g + 0.34 * (noise2(x * 0.19 + 5, z * 0.19) - 0.5) + 0.34 * (noise2(x * 0.62, z * 0.62 + 9) - 0.5) + 0.16 * (noise2(x * 1.9, z * 1.9) - 0.5) + 1.1 * smooth(out, 0, e); };
  return { bare: (x, z, _h, _s, p) => (p.road > 0.9 ? 0 : 1 - smooth(-0.05, 0.05, p.road + off(x, z))), worn: (x, z, _h, _s, p) => (p.road > 1.4 ? 0 : 1 - smooth(-0.05, 0.05, p.road + off(x, z) - hem * (0.6 + 0.8 * noise2(x * 0.8 + 3, z * 0.8)))) };
}
/** a trodden ring: radius r, `w` wide, closed all the way round */
export const loop = (cx: number, cz: number, r: number, w: number) => (x: number, z: number): number => { const d = Math.abs(Math.hypot(x - cx, z - cz) - r - 0.5 * (noise2(x * 0.22 + 3, z * 0.22) - 0.5)) + 0.34 * (noise2(x * 0.62, z * 0.62 + 9) - 0.5) + 0.16 * (noise2(x * 1.9, z * 1.9) - 0.5); return 1 - smooth(w / 2 - 0.05, w / 2 + 0.05, d); };
