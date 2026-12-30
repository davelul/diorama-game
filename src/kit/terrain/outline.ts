/** The diorama's footprint: signed distance, perimeter walk, inside tests. Shared by terrain, slab, plinth (and handy for water edges). */
import type { Bounds } from '@/levels/types';

/** signed distance to the footprint edge, negative inside; `grow` offsets the outline outward */
export function outlineSdf(b: Bounds, x: number, z: number, grow = 0): number {
  if (b.type === 'circle') return Math.sqrt(x * x + z * z) - b.r - grow;
  const r = b.r + Math.max(grow, -b.r + 0.01), qx = Math.abs(x) - (b.hx + grow) + r, qz = Math.abs(z) - (b.hz + grow) + r;
  return Math.min(Math.max(qx, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - r;
}
export interface RimPoint { x: number; z: number; /** outward normal */ nx: number; nz: number; /** arc length from the start of the walk */ s: number }
export function perimeter(b: Bounds, grow = 0): number {
  if (b.type === 'circle') return 2 * Math.PI * (b.r + grow);
  const r = b.r + Math.max(grow, -b.r + 0.01); return 4 * (b.hx + grow - r) + 4 * (b.hz + grow - r) + 2 * Math.PI * r;
}
/** Point at arc length s. Walk starts at the middle of the front edge (0,+Z) and runs counter-clockwise seen from above (toward +X first). */
export function rimAt(b: Bounds, s: number, grow = 0): RimPoint {
  const P = perimeter(b, grow); s = ((s % P) + P) % P;
  if (b.type === 'circle') { const R = b.r + grow, a = s / R; const nx = Math.sin(a), nz = Math.cos(a); return { x: nx * R, z: nz * R, nx, nz, s }; }
  const r = b.r + Math.max(grow, -b.r + 0.01), ax = b.hx + grow - r, az = b.hz + grow - r, q = Math.PI * r / 2; let t = s;
  const arc = (cx: number, cz: number, a0: number, u: number): RimPoint => { const a = a0 + u / r; const nx = Math.sin(a), nz = Math.cos(a); return { x: cx + nx * r, z: cz + nz * r, nx, nz, s }; };
  if (t <= ax) return { x: t, z: az + r, nx: 0, nz: 1, s }; t -= ax;
  if (t <= q) return arc(ax, az, 0, t); t -= q;
  if (t <= 2 * az) return { x: ax + r, z: az - t, nx: 1, nz: 0, s }; t -= 2 * az;
  if (t <= q) return arc(ax, -az, Math.PI / 2, t); t -= q;
  if (t <= 2 * ax) return { x: ax - t, z: -az - r, nx: 0, nz: -1, s }; t -= 2 * ax;
  if (t <= q) return arc(-ax, -az, Math.PI, t); t -= q;
  if (t <= 2 * az) return { x: -ax - r, z: -az + t, nx: -1, nz: 0, s }; t -= 2 * az;
  if (t <= q) return arc(-ax, az, Math.PI * 1.5, t); t -= q;
  return { x: -ax + t, z: az + r, nx: 0, nz: 1, s };
}
/** Closed list of rim points, `step` apart (no duplicate end point). */
export function outlinePoints(b: Bounds, step = 0.25, grow = 0): RimPoint[] {
  const P = perimeter(b, grow), n = Math.max(24, Math.round(P / step)); const out: RimPoint[] = [];
  for (let i = 0; i < n; i++) out.push(rimAt(b, (i / n) * P, grow)); return out;
}
/** half size of the bounding box */
export const boundsHalf = (b: Bounds): [number, number] => (b.type === 'circle' ? [b.r, b.r] : [b.hx, b.hz]);
