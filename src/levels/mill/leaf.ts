/** Real leaves for branches, antlers and harps: flat, pointed, folded along the middle, each its own way. Eight triangles a leaf, all in the batch. */
import type { Batch, V3 } from '@/kit';
import { Geo } from '@/kit';

export interface SprayOpts { /** how many */ n?: number; /** length of a leaf */ s?: number; /** how far from the twig they sit */ r?: number; cols: string[]; /** 1 = they hang, 0 = they stand out */ droop?: number; surface?: string }

/** one leaf from the origin along +Y, its face towards +Z */
export function leaf(s: number, w = 0.42, bend = 0.22): Geo {
  const g = new Geo(), P: V3[] = [[0, 0, 0], [-w * 0.5 * s, 0.42 * s, 0.1 * s], [0, 0.45 * s, 0], [w * 0.5 * s, 0.42 * s, 0.1 * s], [0, s, -bend * s]]; g.c = [];
  for (const side of [1, -1]) { const f = (k: number): number => { const p = P[k], q = k === 2 ? 0.86 : k === 4 ? 1.12 : 1; g.c!.push(q, q, q * 0.96); return g.v(p[0], p[1], p[2] - (side < 0 ? 0.004 : 0), 0, 0.25, side, p[0], p[1], p[2], 0, 0, side, 2); }, a = P.map((_, k) => f(k)); for (const t of [[0, 2, 1], [0, 3, 2], [1, 2, 4], [2, 3, 4]]) if (side > 0) g.tri(a[t[0]], a[t[1]], a[t[2]]); else g.tri(a[t[0]], a[t[2]], a[t[1]]); }
  return g.smooth(40);
}
/** a loose handful of leaves round a point */
export function spray(b: Batch, p: V3, o: SprayOpts): void {
  const R = b.rng, n = o.n ?? 9, s = o.s ?? 0.26, r = o.r ?? 0.2, d = o.droop ?? 0.35;
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + R.range(-0.4, 0.4), up = R.range(-0.5, 0.9) - d, q = Math.sqrt(Math.max(0.05, 1 - up * up)), k = r * R.range(0.15, 1); b.add(leaf(s * R.range(0.75, 1.25), R.range(0.38, 0.52), R.range(0.05, 0.4)), o.surface ?? 'moss', { at: [p[0] + Math.cos(a) * q * k, p[1] + up * k, p[2] + Math.sin(a) * q * k], rot: [Math.acos(Math.max(-1, Math.min(1, up))), PI2 - a, R.range(-0.5, 0.5)], color: R.pick(o.cols), jitter: 0.1, top: 'none' }); }
}
const PI2 = Math.PI / 2;
