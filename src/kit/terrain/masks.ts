/** Layer masks: small functions of the ground, freely combined. All return 0..1. */
import { clamp01, noise2, smooth } from '@/core/math';
import type { FieldSample } from './field';

export type Mask = (x: number, z: number, h: number, slope: number, p: FieldSample) => number;
/** 0 below slope a, 1 above b (rise/run: 0.35 gentle, 0.8 steep, 1.4 cliff) */
export const onSlope = (a: number, b: number): Mask => (_x, _z, _h, s) => smooth(a, b, s);
export const onFlat = (a: number, b: number): Mask => (_x, _z, _h, s) => 1 - smooth(a, b, s);
/** world-height band with soft shoulders */
export const inBand = (lo: number, hi: number, soft = 0.4): Mask => (_x, _z, h) => smooth(lo - soft, lo + soft, h) * (1 - smooth(hi - soft, hi + soft, h));
export const above = (y: number, soft = 0.4): Mask => (_x, _z, h) => smooth(y - soft, y + soft, h);
export const below = (y: number, soft = 0.4): Mask => (_x, _z, h) => 1 - smooth(y - soft, y + soft, h);
/** band above/below the still water line, e.g. shore(-1, 0.6) */
export const shore = (lo: number, hi: number, soft = 0.2): Mask => (_x, _z, _h, _s, p) => smooth(lo - soft, lo + soft, p.water) * (1 - smooth(hi - soft, hi + soft, p.water));
const RING = [[0.27, 0.12], [-0.12, 0.27], [-0.27, -0.12], [0.12, -0.27]] as const;
/** patches: freq ≈ 1/size in units, cover 0..1 = how much of the area, soft = edge softness. Round lobes: the big shapes are averaged over a small ring (plain noise lies along its grid, with straight sides and square corners), the small ones run askew to it */
export const patches = (freq: number, cover: number, soft = 0.12, seed = 0): Mask => (x, z) => {
  const u = x * freq + seed * 17.3, v = z * freq - seed * 9.1; let a = 0; for (const [p, q] of RING) a += noise2(u + p, v + q);
  const b = noise2((u * 0.8 - v * 0.6) * 2.1 + 17.3, (u * 0.6 + v * 0.8) * 2.1 + 9.1) + noise2((u * 0.6 + v * 0.8) * 2.3 + 3.3, (v * 0.6 - u * 0.8) * 2.3 + 5.9), c = noise2((u * 0.45 - v * 0.9) * 4.6 + 1.7, (u * 0.9 + v * 0.45) * 4.6 + 8.2);
  return smooth(1 - cover - soft, 1 - cover + soft, 0.5 + 0.56 * (a * 0.5 - 1) + 0.275 * (b - 1) + 0.1 * (c * 2 - 1));
};
export const nearRoad = (d: number, soft = 0.4): Mask => (_x, _z, _h, _s, p) => 1 - smooth(d - soft, d + soft, p.road);
export const nearPlot = (d: number, soft = 0.4): Mask => (_x, _z, _h, _s, p) => 1 - smooth(d - soft, d + soft, p.plot);
export const nearEdge = (d: number, soft = 0.5): Mask => (_x, _z, _h, _s, p) => 1 - smooth(d - soft, d + soft, p.edge);
/** hollows collect moss, leaves, snow drifts */
export const inHollow = (a = 0.05, b = 0.4): Mask => (_x, _z, _h, _s, p) => smooth(a, b, -p.curv);
export const onRidge = (a = 0.05, b = 0.4): Mask => (_x, _z, _h, _s, p) => smooth(a, b, p.curv);
export const disc = (cx: number, cz: number, r: number, soft = 1): Mask => (x, z) => 1 - smooth(r - soft, r + soft, Math.hypot(x - cx, z - cz) + (noise2(x * 0.9, z * 0.9) - 0.5) * soft);
/** rotated rectangle with half sizes hx,hz */
export const box = (cx: number, cz: number, hx: number, hz: number, rot = 0, soft = 0.3): Mask => { const c = Math.cos(rot), s = Math.sin(rot); return (x, z) => { const dx = x - cx, dz = z - cz, u = Math.abs(dx * c - dz * s) - hx, v = Math.abs(dx * s + dz * c) - hz; return 1 - smooth(-soft, soft, Math.max(u, v)); }; };
/** hand-drawn blob from points: distance to a polyline */
export const alongLine = (pts: [number, number][], w: number, soft = 0.5): Mask => (x, z) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], bx = pts[i + 1][0] - ax, bz = pts[i + 1][1] - az, t = clamp01(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-6)); d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return 1 - smooth(w - soft, w + soft, d); };
export const all = (...m: Mask[]): Mask => (x, z, h, s, p) => { let r = 1; for (const f of m) { r *= f(x, z, h, s, p); if (r <= 0) return 0; } return r; };
export const any = (...m: Mask[]): Mask => (x, z, h, s, p) => { let r = 0; for (const f of m) r = Math.max(r, f(x, z, h, s, p)); return r; };
export const not = (m: Mask): Mask => (x, z, h, s, p) => 1 - m(x, z, h, s, p);
export const times = (m: Mask, k: number): Mask => (x, z, h, s, p) => clamp01(m(x, z, h, s, p) * k);
