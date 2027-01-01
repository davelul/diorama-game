/**
 * The big form of an island, before anything is carved: its edge (where it runs out, where it draws in) and the mountain that hangs upside down under it. Numbers only.
 *   const e = new Edge(def, land, bays);     the outline of the level, with bites taken out of it: e.at(s), e.near(x, z), e.wet(r), e.sd(x, z)
 *   outcrops(e, rng, falls)                  outcrops for any level: three to five on every side, none alike, none over a fall
 *   peaks(hx, hz, depth, rng)                one keel off the middle, two lesser points: see `deep`
 */
import type { Bounds, LevelDef } from '@/levels/types';
import { lerp, noise2, smooth } from '@/core/math';
import type { Rng } from '@/core/rng';
import type { LandField } from '../terrain/field';
import { rimOf, type Rim } from '../terrain/mesh';
import { boundsHalf, outlineSdf, perimeter } from '../terrain/outline';

/** a piece of land that stands out from the edge */
export interface Outcrop {
  /** a place near the edge; the nearest point of the outline is taken */ x: number; z: number;
  /** how long it is along the edge */ w: number; /** how far it reaches outside the edge, 2 to 5.5 */ out: number;
  /** its top lies this far under the ground behind it; negative = it stands higher. Default 0.3 */ drop?: number;
  /** false = bare stone. Default: green where the ground behind is dry and green */ turf?: boolean;
  /** height of a standing stone with two lesser ones */ spire?: number; /** height of a tree */ tree?: number; /** length of the leader of a cluster of crystals */ crystal?: number; /** height of a lantern */ lantern?: number; /** height of a ruined gate */ arch?: number;
  /** how deep the stone under it hangs, default 5 + 1.2 out */ depth?: number;
  /** slides along the edge: -1 .. 1, which shoulder is the higher one. Default by chance */ lean?: number;
}
export interface Peak { x: number; z: number; /** depth of the point under y 0 */ h: number; /** how wide it is at the top */ r: number }

/** a round bite out of the outline: everything within r of (x, z) is gone. Only where nobody can walk: open water, cliffs (def.blocked) */
export interface Bay { x: number; z: number; r: number }

/** the outline of a level, walked by arc length counter-clockwise (seen from above) from the middle of the front edge */
export class Edge {
  readonly B: Bounds; readonly W: number | null; readonly per: number; readonly hx: number; readonly hz: number; readonly rim: Rim[];
  constructor(def: LevelDef, readonly land: LandField, readonly bays: Bay[] = []) {
    this.B = def.bounds; this.W = def.waterY; [this.hx, this.hz] = boundsHalf(def.bounds); if (!bays.length) { this.rim = rimOf(land); this.per = perimeter(def.bounds); return; }
    // with bays: cast rays from the middle, then walk what they found in even steps
    const N = 1440, far = Math.hypot(this.hx, this.hz) + 1, P: [number, number][] = []; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283185, dx = Math.sin(a), dz = Math.cos(a); let t = far; while (t > 1 && this.sd(dx * t, dz * t) > 0) t -= 0.5; let lo = t, hi = t + 0.5; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (this.sd(dx * m, dz * m) > 0) hi = m; else lo = m; } P.push([dx * lo, dz * lo]); }
    const L = [0]; for (let i = 0; i < N; i++) { const p = P[i], q = P[(i + 1) % N]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); } this.per = L[N]; const m = Math.round(this.per / 0.25), rim: Rim[] = []; let j = 0;
    for (let i = 0; i < m; i++) { const s = (i / m) * this.per; while (L[j + 1] < s) j++; const t = (s - L[j]) / Math.max(1e-6, L[j + 1] - L[j]), p = P[j % N], q = P[(j + 1) % N], x = lerp(p[0], q[0], t), z = lerp(p[1], q[1], t), e = 0.35, gx = this.sd(x + e, z) - this.sd(x - e, z), gz = this.sd(x, z + e) - this.sd(x, z - e), l = Math.hypot(gx, gz) || 1; rim.push({ x, y: land.height(x, z), z, nx: gx / l, nz: gz / l, s }); } this.rim = rim;
  }
  /** distance to the edge, negative inside. Bays have a ragged shore */
  sd(x: number, z: number): number { let d = outlineSdf(this.B, x, z); for (const b of this.bays) { const q = b.r * (0.92 + 0.22 * noise2(x * 0.16 + 5, z * 0.16 + 9)) - Math.hypot(x - b.x, z - b.z), h = Math.max(0, 1 - Math.abs(d - q) / 1.6); d = Math.max(d, q) + h * h * 0.4; } return d; }
  at(s: number): Rim { s = ((s % this.per) + this.per) % this.per; const r = this.rim; let a = 0, b = r.length - 1; while (a < b) { const m = (a + b) >> 1; if (r[m].s < s) a = m + 1; else b = m; } return r[a]; }
  near(x: number, z: number): Rim { return this.rim.reduce((a, r) => (Math.hypot(r.x - x, r.z - z) < Math.hypot(a.x - x, a.z - z) ? r : a)); }
  /** along the edge, the short way round */
  dist(a: number, b: number): number { const d = Math.abs(a - b) % this.per; return Math.min(d, this.per - d); }
  /** from a forward to b */
  ahead(a: number, b: number): number { return (((b - a) % this.per) + this.per) % this.per; }
  wet(r: { y: number }): boolean { return this.W !== null && r.y < this.W - 0.04; }
  /** ground or water, whichever one sees */
  top(r: { y: number }): number { return this.wet(r) ? this.W! : r.y; }
  /** 1 on a corner, 0 along a side */
  corner(r: Rim): number { return smooth(0.55, 0.9, 2 * Math.abs(r.nx * r.nz)); }
  /** local axes at s: u along the edge (counter-clockwise from above), v outward */
  frame(s: number): { r: Rim; p: (u: number, v: number) => [number, number]; turn: number; n: [number, number] } { const r = this.at(s), nx = r.nx, nz = r.nz; return { r, n: [nx, nz], turn: Math.atan2(-nx, nz), p: (u, v) => [r.x + nz * u + nx * v, r.z - nx * u + nz * v] }; }
}

/** outcrops worked out from the outline alone. `closed` = stretches that must stay free (falls): [s, half width] */
export function outcrops(e: Edge, R: Rng, closed: [number, number][]): Outcrop[] {
  const o: Outcrop[] = [], k = Math.min(1, Math.min(e.hx, e.hz) / 24); let s = R.range(0, 6), big = R.chance(0.5), i = 0; const end = s + e.per - 5;
  while (s < end) {
    const w = (big ? R.range(9, 14) : R.range(4.5, 6.5)) * k, m = s + w / 2, r = e.at(m), c = e.corner(r), free = closed.every(([q, h]) => e.dist(q, m) > h + w * 0.5 + 0.6);
    if (!free) { s += 1.2; continue; }
    const out = (big ? R.range(4.0, 6.4) : R.range(1.8, 3.0)) * k * (c > 0.3 ? 0.45 : 1) /* a corner that runs out makes the square squarer */; o.push({ x: r.x, z: r.z, w, out, drop: e.wet(r) ? -R.range(0.1, 0.5) : R.range(0.1, 0.9) + Math.max(0, r.y - 3.5) * 0.6, ...(big ? [{ tree: R.range(2.0, 2.8) * k }, { crystal: 2.1 * k }, { spire: 3.2 * k }, { lantern: 1.5 * k }][i++ % 4] : {}) });
    s += w + (big ? R.range(3, 6.5) : R.range(2.5, 5)) * k; big = big ? R.chance(0.35) : true;
  }
  return o;
}

/** the three points the root gathers round: a keel, off the middle, and two that are about half and a third as deep */
export function peaks(hx: number, hz: number, depth: number, R: Rng): Peak[] {
  const N = Math.min(hx, hz), side = R.sign(); if (N < 9) return [{ x: 0.12 * side * hx, z: 0, h: depth, r: N * 0.9 }];
  return [{ x: -0.22 * side * hx, z: 0.04 * hz, h: depth, r: 0.80 * N }, { x: 0.46 * side * hx, z: 0.24 * hz, h: depth * 0.52, r: 0.46 * N }, { x: -0.72 * side * hx, z: -0.32 * hz, h: depth * 0.38, r: 0.36 * N }];
}
/** how deep the stone hangs at a place: shallow at the edge, hollow slopes, a point under every peak */
export function deep(e: Edge, P: Peak[], x: number, z: number): number {
  const N = Math.min(e.hx, e.hz), i = Math.max(0, -e.sd(x, z)) / N; let d = lerp(0.24, 0.40, Math.min(1, i * 2.2)) * N * (0.72 + 0.6 * noise2(x * 0.09 + 7, z * 0.09 + 3)); for (const p of P) { const q = 1 - Math.hypot(x - p.x, z - p.z) / (p.r * 1.25); if (q > 0) d = Math.max(d, p.h * Math.pow(q, 1.25)); } return d;
}
