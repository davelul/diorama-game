/** Geometry of the cut slab: signed distance, projection and perimeter sampling for LevelDef.bounds. */
import type { Bounds } from '@/levels/types';
/** negative inside */
export function sdf(b: Bounds, x: number, z: number): number {
  if (b.type === 'circle') return Math.hypot(x, z) - b.r;
  const qx = Math.abs(x) - b.hx + b.r, qz = Math.abs(z) - b.hz + b.r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - b.r;
}
/** pull a point that lies outside back onto the outline */
export function pull(b: Bounds, x: number, z: number, inset = 0): [number, number] {
  if (b.type === 'circle') { const l = Math.hypot(x, z), r = b.r - inset; return l > r ? [(x / l) * r, (z / l) * r] : [x, z]; }
  const hx = b.hx - inset, hz = b.hz - inset, r = Math.max(0, b.r - inset); const cx = hx - r, cz = hz - r; const ax = Math.abs(x), az = Math.abs(z); const sx = Math.sign(x) || 1, sz = Math.sign(z) || 1;
  if (ax > cx && az > cz) { const dx = ax - cx, dz = az - cz, l = Math.hypot(dx, dz); return l > r ? [sx * (cx + (dx / l) * r), sz * (cz + (dz / l) * r)] : [x, z]; }
  return [Math.max(-hx, Math.min(hx, x)), Math.max(-hz, Math.min(hz, z))];
}
export interface PerimeterPoint { x: number; z: number; nx: number; nz: number; s: number }
export function perimeter(b: Bounds, step: number, inset = 0): PerimeterPoint[] {
  const out: PerimeterPoint[] = []; let s = 0; const add = (x: number, z: number, nx: number, nz: number): void => { const p = out[out.length - 1]; if (p) s += Math.hypot(x - p.x, z - p.z); out.push({ x, z, nx, nz, s }); };
  if (b.type === 'circle') { const r = b.r - inset, n = Math.ceil((Math.PI * 2 * r) / step); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; add(Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)); } return out; }
  const hx = b.hx - inset, hz = b.hz - inset, r = Math.max(0.001, b.r - inset), na = Math.max(3, Math.ceil((r * Math.PI) / 2 / Math.min(step, 0.25)));
  const corners: [number, number, number][] = [[hx - r, hz - r, 0], [hx - r, -hz + r, 1], [-hx + r, -hz + r, 2], [-hx + r, hz - r, 3]];
  // clockwise seen from above starting on the front (+Z) side
  for (let c = 0; c < 4; c++) {
    const [cx, cz, q] = corners[c], [px, pz, pq] = corners[(c + 3) % 4]; const a0 = (q * Math.PI) / 2; const ex = px + Math.sin((pq + 1) * Math.PI / 2) * r, ez = pz + Math.cos((pq + 1) * Math.PI / 2) * r, sx = cx + Math.sin(a0) * r, sz = cz + Math.cos(a0) * r;
    const L = Math.hypot(sx - ex, sz - ez), n = Math.max(1, Math.ceil(L / step)); for (let i = 0; i < n; i++) add(ex + ((sx - ex) * i) / n, ez + ((sz - ez) * i) / n, Math.sin(a0), Math.cos(a0));
    for (let i = 0; i < na; i++) { const a = a0 + ((i / na) * Math.PI) / 2; add(cx + Math.sin(a) * r, cz + Math.cos(a) * r, Math.sin(a), Math.cos(a)); }
  }
  const f = out[0]; add(f.x, f.z, f.nx, f.nz); return out;
}
