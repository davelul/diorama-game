/** Clay: signed distance functions poured into a smooth mesh (surface nets). For the two things at the forge that no mason cut: the hand of stone and the helmet of the giant. */
import { Geo, type V3 } from '@/kit';

export type Sdf = (x: number, y: number, z: number) => number;
export const smin = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);
/** ellipsoid (approximate distance) */
export const ell = (x: number, y: number, z: number, c: V3, r: V3): number => { const X = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2]; const k = Math.hypot(X, Y, Z), q = Math.hypot(X / r[0], Y / r[1], Z / r[2]) || 1e-6; return (k * (k - 1)) / q; };
/** capsule with two radii */
export const cap = (x: number, y: number, z: number, a: V3, b: V3, ra: number, rb: number): number => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); };

export function clay(f: Sdf, lo: V3, hi: V3, step: number): Geo {
  const nx = Math.ceil((hi[0] - lo[0]) / step) + 1, ny = Math.ceil((hi[1] - lo[1]) / step) + 1, nz = Math.ceil((hi[2] - lo[2]) / step) + 1; const D = new Float32Array(nx * ny * nz); let k = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[k++] = f(lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
  const g = new Geo(), id = new Int32Array(nx * ny * nz).fill(-1); const at = (x: number, y: number, z: number): number => x + y * nx + z * nx * ny; const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]; const e = step * 0.5;
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const v: number[] = []; let m = 0; for (let c = 0; c < 8; c++) { const d = D[at(x + (c & 1), y + ((c >> 1) & 1), z + ((c >> 2) & 1))]; v.push(d); if (d < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of E) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; Z += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++; }
    const px = lo[0] + (x + X / n) * step, py = lo[1] + (y + Y / n) * step, pz = lo[2] + (z + Z / n) * step; const gx = f(px + e, py, pz) - f(px - e, py, pz), gy = f(px, py + e, pz) - f(px, py - e, pz), gz = f(px, py, pz + e) - f(px, py, pz - e), l = Math.hypot(gx, gy, gz) || 1; id[at(x, y, z)] = g.v(px, py, pz, gx / l, gy / l, gz / l, px, py, pz, gx / l, gy / l, gz / l, 2);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = D[at(x, y, z)] < 0; const q = (a: number, b: number, c: number, d: number, flip: boolean): void => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) g.quad(a, d, c, b); else g.quad(a, b, c, d); };
    if (s !== D[at(x + 1, y, z)] < 0) q(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], !s); if (s !== D[at(x, y + 1, z)] < 0) q(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], !s); if (s !== D[at(x, y, z + 1)] < 0) q(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], !s);
  }
  return g;
}
