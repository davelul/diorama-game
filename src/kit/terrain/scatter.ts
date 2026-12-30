/** Deterministic placement of natural things: blue-noise spacing, drifts, and good manners toward roads, plots, colliders, water and sightlines. */
import type { LevelDef } from '@/levels/types';
import type { Rng } from '@/core/rng';
import { fbm2, smooth } from '@/core/math';
import { landOf, newSample } from './field';
import { boundsHalf, outlineSdf, rimAt, perimeter } from './outline';
import type { Mask } from './masks';

export interface Spot { x: number; y: number; z: number; rot: number; scale: number; /** ground normal, for things that lean with the slope */ nx: number; ny: number; nz: number; /** 0..1 random, for variant/colour choice */ r: number }
export interface ScatterOpts {
  def: LevelDef; rng: Rng;
  /** how many to try to place */
  count: number;
  /** minimum spacing between neighbours (units) */
  radius: number;
  /** clearances measured from the edge of the road / plot pad / collider / footprint. Set a value to -99 to ignore. */
  avoid?: { road?: number; plot?: number; collider?: number; edge?: number; lamp?: number; spots?: { list: Spot[]; r: number }[] };
  /** density 0..1 */
  mask?: Mask;
  /** drifts: freq ≈ 1/size, amount 0..1 = how strongly things clump */
  cluster?: { freq: number; amount: number; seed?: number };
  scale?: [number, number];
  /** max rise/run, default 0.9 */
  slope?: number;
  /** allowed height above still water, default [0.15, 99] */
  water?: [number, number];
  /** 0 = heroes and coins stay visible: thins out things in front (+Z) of roads and plots. Pass the height of the thing in units. */
  tall?: number;
  /** rectangle to fill, default the whole footprint */
  area?: { x0: number; z0: number; x1: number; z1: number };
}
/** signed distance to a collider's edge */
function collD(def: LevelDef, x: number, z: number): number { let d = 1e9; for (const c of def.colliders) { const dx = x - c.c[0], dz = z - c.c[1]; if ('r' in c) d = Math.min(d, Math.hypot(dx, dz) - c.r); else { const s = Math.sin(c.rot), k = Math.cos(c.rot), u = Math.abs(dx * k - dz * s) - c.h[0], v = Math.abs(dx * s + dz * k) - c.h[1]; d = Math.min(d, Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0))); } } return d; }
export function scatter(o: ScatterOpts): Spot[] {
  const { def, rng } = o, f = landOf(def), [hx, hz] = boundsHalf(def.bounds), a = { road: 0.3, plot: 0.3, collider: 0.2, edge: 0.4, lamp: 1.6, ...o.avoid }, w = o.water ?? [0.15, 99], sc = o.scale ?? [0.85, 1.15];
  const ar = o.area ?? { x0: -hx, z0: -hz, x1: hx, z1: hz }; const cell = Math.max(0.05, o.radius) / Math.SQRT2, gx = Math.ceil((ar.x1 - ar.x0) / cell) + 1, gz = Math.ceil((ar.z1 - ar.z0) / cell) + 1; const grid = o.radius > 0 ? new Int32Array(gx * gz).fill(-1) : null;
  const out: Spot[] = [], s = newSample(); const tries = Math.min(400000, o.count * 14 + 200); const cs = (o.cluster?.seed ?? 0) * 13.7 + 5.1;
  for (let t = 0; t < tries && out.length < o.count; t++) {
    const x = rng.range(ar.x0, ar.x1), z = rng.range(ar.z0, ar.z1), roll = rng.next();
    if (outlineSdf(def.bounds, x, z) > -a.edge) continue;
    if (o.cluster) { const n = fbm2(x * o.cluster.freq + cs, z * o.cluster.freq - cs, 3) + 0.5; const k = smooth(0.42, 0.72, n); if (roll > (1 - o.cluster.amount) + o.cluster.amount * k) continue; }
    f.sample(x, z, s); if (s.road < a.road || s.plot < a.plot || s.slope > (o.slope ?? 0.9) || s.water < w[0] || s.water > w[1]) continue;
    if (o.mask && rng.next() > o.mask(x, z, s.h, s.slope, s)) continue;
    if (Math.hypot(x - def.lamp.x, z - def.lamp.z) < a.lamp || (def.colliders.length && collD(def, x, z) < a.collider) || f.deck(x, z)) continue;
    if (a.spots?.some((q) => q.list.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < q.r * q.r))) continue;
    if (o.tall) { let hide = false; for (let q = 1; q <= 3 && !hide; q++) { const zz = z - (o.tall * 0.8 * q) / 3; const k = f.idx(x, zz); if (Math.abs(f.lat[k]) - f.half[k] < 0 || f.plotD[k] < 0) hide = true; } if (hide) continue; }
    if (grid) { const ci = Math.floor((x - ar.x0) / cell), cj = Math.floor((z - ar.z0) / cell); let ok = true; for (let j = Math.max(0, cj - 2); ok && j <= Math.min(gz - 1, cj + 2); j++) for (let i = Math.max(0, ci - 2); i <= Math.min(gx - 1, ci + 2); i++) { const id = grid[j * gx + i]; if (id >= 0 && (out[id].x - x) ** 2 + (out[id].z - z) ** 2 < o.radius * o.radius) { ok = false; break; } } if (!ok) continue; grid[cj * gx + ci] = out.length; }
    const n = f.normal(x, z); out.push({ x, y: s.h, z, rot: rng.range(0, Math.PI * 2), scale: rng.range(sc[0], sc[1]), nx: n[0], ny: n[1], nz: n[2], r: rng.next() });
  }
  return out;
}
/** Spots along both sides of every road: verge stones, tufts, lamp posts. off = distance range from the road edge */
export function along(def: LevelDef, rng: Rng, o: { every: number; jitter?: number; off: [number, number]; side?: -1 | 0 | 1; scale?: [number, number]; path?: number; chance?: number }): Spot[] {
  const f = landOf(def), out: Spot[] = [], sc = o.scale ?? [0.8, 1.2];
  f.paths.forEach((p, i) => { if (o.path !== undefined && o.path !== i) return; for (const side of o.side ? [o.side] : [-1, 1]) for (let s = rng.range(0, o.every); s < p.length; s += o.every * (1 + (rng.next() - 0.5) * 2 * (o.jitter ?? 0.4))) { if (o.chance !== undefined && !rng.chance(o.chance)) continue; const q = p.at(s, side * (p.width / 2 + rng.range(o.off[0], o.off[1]))); if (outlineSdf(def.bounds, q.x, q.z) > -0.15 || f.plot(q.x, q.z) < 0.05 || f.road(q.x, q.z) < o.off[0] - 0.15 || f.deck(q.x, q.z)) continue; const n = f.normal(q.x, q.z), at: Spot = { x: q.x, y: f.height(q.x, q.z), z: q.z, rot: Math.atan2(q.tx, q.tz) + (side > 0 ? Math.PI : 0), scale: rng.range(sc[0], sc[1]), nx: n[0], ny: n[1], nz: n[2], r: rng.next() }; if (f.plot(q.x, q.z) > 0.2 + 0.12 * at.scale) out.push(at); /* nothing leans on the kerb of a building site */ } });
  return out;
}
/** Spots on the cut edge, facing outward (overhanging grass, ivy, icicles). inset > 0 moves them inside. */
export function ring(def: LevelDef, rng: Rng, o: { every: number; inset?: number; scale?: [number, number]; mask?: Mask }): Spot[] {
  const f = landOf(def), P = perimeter(def.bounds), out: Spot[] = [], sc = o.scale ?? [0.8, 1.2], sm = newSample();
  for (let s = 0; s < P; s += o.every * rng.range(0.6, 1.4)) { const r = rimAt(def.bounds, s), x = r.x - r.nx * (o.inset ?? 0), z = r.z - r.nz * (o.inset ?? 0); f.sample(x, z, sm); if (o.mask && rng.next() > o.mask(x, z, sm.h, sm.slope, sm)) continue; const n = f.normal(x, z); out.push({ x, y: sm.h, z, rot: Math.atan2(r.nx, r.nz), scale: rng.range(sc[0], sc[1]), nx: n[0], ny: n[1], nz: n[2], r: rng.next() }); }
  return out;
}
