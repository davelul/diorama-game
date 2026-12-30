/** Things shaped by hand — mud walls, camels, doves — are modelled as distance fields and skinned with surface nets: soft joints, no seams. */
import { Geo, type V3 } from '@/kit';

export type Sdf = (x: number, y: number, z: number) => number;
export const smin = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smaxd = (a: number, b: number, k: number): number => -smin(-a, -b, k);
/** rounded box: centre, half size, corner radius */
export const rbox = (x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number): number => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
/** cone-capsule from a to b */
export function cap(x: number, y: number, z: number, a: V3, b: V3, ra: number, rb = ra): number { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz + 1e-9))); return Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - (ra + (rb - ra) * t); }
export const egg = (x: number, y: number, z: number, c: V3, r: V3): number => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], l = Math.hypot(a, b, d), g = Math.hypot(a / r[0], b / r[1], d / r[2]); return g < 1e-6 ? -Math.min(...r) : (l * (l - 1)) / g; };

/** Surface nets. Faces lying on the bounding box stay open (put the foot of a wall below the ground). */
export function skin(f: Sdf, lo: V3, hi: V3, cell: number): Geo {
  const n = [0, 1, 2].map((q) => Math.ceil((hi[q] - lo[q]) / cell) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), at = (i: number, j: number, k: number): number => i + j * X + k * X * Y;
  // look at blocks of 4³ first; only those near the surface are worth sampling
  const Q = 4, far = Q * cell * 0.5 * 1.7321 * 1.25; for (let k = 0; k < Z; k += Q) for (let j = 0; j < Y; j += Q) for (let i = 0; i < X; i += Q) { const o = (Q - 1) / 2, d = f(lo[0] + (i + o) * cell, lo[1] + (j + o) * cell, lo[2] + (k + o) * cell), all = Math.abs(d) < far; for (let c = k; c < Math.min(Z, k + Q); c++) for (let b = j; b < Math.min(Y, j + Q); b++) for (let a = i; a < Math.min(X, i + Q); a++) F[at(a, b, c)] = all ? f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell) : d; }
  const id = new Int32Array(X * Y * Z).fill(-1), g = new Geo(), e = cell * 0.25;
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0; const v = (a: number, b: number, d: number): number => F[at(i + a, j + b, k + d)]; const first = v(0, 0, 0) < 0; let mixed = false; for (let q = 1; q < 8 && !mixed; q++) if (v(q & 1, (q >> 1) & 1, q >> 2) < 0 !== first) mixed = true; if (!mixed) continue;
    const edge = (a: number, b: number, d: number, a2: number, b2: number, d2: number): void => { const p = v(a, b, d), q = v(a2, b2, d2); if (p < 0 === q < 0) return; const t = p / (p - q); sx += a + (a2 - a) * t; sy += b + (b2 - b) * t; sz += d + (d2 - d) * t; c++; };
    for (let q = 0; q < 4; q++) { const s = q & 1, u = q >> 1; edge(0, s, u, 1, s, u); edge(s, 0, u, s, 1, u); edge(s, u, 0, s, u, 1); }
    let x = lo[0] + (i + sx / c) * cell, y = lo[1] + (j + sy / c) * cell, z = lo[2] + (k + sz / c) * cell; const n0 = f(x + e, y - e, z - e), n1 = f(x - e, y - e, z + e), n2 = f(x - e, y + e, z - e), n3 = f(x + e, y + e, z + e); let nx = n0 - n1 - n2 + n3, ny = -n0 - n1 + n2 + n3, nz = -n0 + n1 - n2 + n3; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const d = Math.max(-cell * 0.4, Math.min(cell * 0.4, (n0 + n1 + n2 + n3) * 0.25)); x -= nx * d; y -= ny * d; z -= nz * d;
    id[at(i, j, k)] = g.v(x, y, z, nx, ny, nz, x, y, z, nx, ny, nz, 2);
  }
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const a = F[at(i, j, k)] < 0; const q = (b: boolean, p0: number, p1: number, p2: number, p3: number): void => { if (p0 < 0 || p1 < 0 || p2 < 0 || p3 < 0) return; if (b) g.quad(p0, p1, p2, p3); else g.quad(p3, p2, p1, p0); };
    if (a !== F[at(i + 1, j, k)] < 0) q(a, id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]);
    if (a !== F[at(i, j + 1, k)] < 0) q(a, id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]);
    if (a !== F[at(i, j, k + 1)] < 0) q(a, id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]);
  }
  return g;
}
