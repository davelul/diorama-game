/**
 * Tiny sculpting toolkit: signed distance functions + narrow-band surface nets.
 * Vertices are projected back onto the surface and normals come from the gradient, so coarse grids still shade like clay under a macro lens,
 * and creases become one-cell bevels (nothing hand-made has a razor edge).
 */
import * as THREE from 'three';
import { Rng } from '@/core/rng';

export type SDF = (x: number, y: number, z: number) => number;
type V3 = readonly [number, number, number];
const { min, max, abs, sqrt, sin, cos } = Math;
const len = (x: number, y: number, z: number): number => sqrt(x * x + y * y + z * z);

// ---- primitives -----------------------------------------------------------------------------------------------
export const sphere = (c: V3, r: number): SDF => (x, y, z) => len(x - c[0], y - c[1], z - c[2]) - r;
export const ellipsoid = (c: V3, r: V3): SDF => (x, y, z) => {
  x -= c[0]; y -= c[1]; z -= c[2];
  const k0 = len(x / r[0], y / r[1], z / r[2]), k1 = len(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 < 1e-9 ? -min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
};
/** Super-ellipsoid-ish: rounded box with generous radius. h = half sizes incl. radius. */
export const rbox = (c: V3, h: V3, r: number): SDF => (x, y, z) => {
  const qx = abs(x - c[0]) - h[0] + r, qy = abs(y - c[1]) - h[1] + r, qz = abs(z - c[2]) - h[2] + r;
  return len(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
/** Capsule with two radii. */
export const cone = (a: V3, b: V3, ra: number, rb: number): SDF => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px * bx + py * by + pz * bz) / bb; t = t < 0 ? 0 : t > 1 ? 1 : t;
    return len(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
  };
};
/** Vertical (y) capped cone, r0 at y0, r1 at y1, rounded by k; optional z flattening. */
export const cyl = (y0: number, y1: number, r0: number, r1: number, k = 0.01, sx = 1, sz = 1, cx = 0, cz = 0): SDF => (x, y, z) => {
  const t = min(1, max(0, (y - y0) / (y1 - y0))), r = r0 + (r1 - r0) * t;
  const m = min(sx, sz), d = (sqrt(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2) - r) * m + k, e = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + k;
  return min(max(d, e), 0) + sqrt(max(d, 0) ** 2 + max(e, 0) ** 2) - k;
};
export const torus = (c: V3, R: number, r: number, sx = 1, sz = 1): SDF => (x, y, z) => {
  const q = (sqrt(((x - c[0]) / sx) ** 2 + ((z - c[2]) / sz) ** 2) - R) * min(sx, sz); return sqrt(q * q + (y - c[1]) ** 2) - r;
};
export const plane = (n: V3, d: number): SDF => { const l = len(...n); const a = n[0] / l, b = n[1] / l, c = n[2] / l; return (x, y, z) => a * x + b * y + c * z - d; };
/** Surface of revolution of a smooth radius function r(y), y in [y0,y1]. Approximate distance. */
export const spun = (y0: number, y1: number, r: (y: number) => number, sx = 1, sz = 1): SDF => (x, y, z) => {
  const yy = y < y0 ? y0 : y > y1 ? y1 : y, m = min(sx, sz), d = (sqrt((x / sx) ** 2 + (z / sz) ** 2) - r(yy)) * m * 0.9, e = max(y0 - y, y - y1);
  return e > 0 ? sqrt(max(d, 0) ** 2 + e * e) : max(d, e);
};

// ---- operators ------------------------------------------------------------------------------------------------
export const union = (...s: SDF[]): SDF => (x, y, z) => { let d = 1e9; for (const f of s) { const e = f(x, y, z); if (e < d) d = e; } return d; };
export const smin = (a: number, b: number, k: number): number => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const blend = (k: number, ...s: SDF[]): SDF => (x, y, z) => { let d = s[0](x, y, z); for (let i = 1; i < s.length; i++) d = smin(d, s[i](x, y, z), k); return d; };
export const cut = (a: SDF, b: SDF, k = 0): SDF => k ? (x, y, z) => -smin(-a(x, y, z), b(x, y, z), k) : (x, y, z) => max(a(x, y, z), -b(x, y, z));
export const inter = (a: SDF, b: SDF, k = 0): SDF => k ? (x, y, z) => -smin(-a(x, y, z), -b(x, y, z), k) : (x, y, z) => max(a(x, y, z), b(x, y, z));
export const shell = (a: SDF, t: number): SDF => (x, y, z) => abs(a(x, y, z)) - t;
export const grow = (a: SDF, r: number): SDF => (x, y, z) => a(x, y, z) - r;
export const mirrorX = (a: SDF): SDF => (x, y, z) => a(abs(x), y, z);
export const warp = (a: SDF, f: (p: [number, number, number]) => void): SDF => { const p: [number, number, number] = [0, 0, 0]; return (x, y, z) => { p[0] = x; p[1] = y; p[2] = z; f(p); return a(p[0], p[1], p[2]); }; };
export const at = (a: SDF, c: V3, rot: V3 = [0, 0, 0], s = 1): SDF => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ')).transpose().elements;
  return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return a((m[0] * x + m[4] * y + m[8] * z) / s, (m[1] * x + m[5] * y + m[9] * z) / s, (m[2] * x + m[6] * y + m[10] * z) / s) * s; };
};
/** Low-frequency hand wobble. */
export const wobble = (a: SDF, amp: number, freq: number, seed = 0): SDF => (x, y, z) => a(x, y, z) + amp * (sin(x * freq + seed) * cos(y * freq * 1.3 + seed * 2.1) + sin(z * freq * 0.9 + seed * 1.7) * cos(x * freq * 0.7 + y * freq * 0.8)) * 0.5;

/** Knife cuts: each stroke scoops a very shallow, large-radius gouge out of the surface around `centre`. */
export function whittle(a: SDF, centre: V3, reach: number, opt: { n: number; depth: number; R?: number; seed?: number; stretch?: number; keep?: (x: number, y: number, z: number) => boolean }): SDF {
  const rng = new Rng(opt.seed ?? 1), R = opt.R ?? 0.5, st = opt.stretch ?? 1, cs: number[] = [];
  for (let i = 0; i < opt.n; i++) {
    const t = (i + 0.5) / opt.n, y = 1 - 2 * t, r = sqrt(1 - y * y), ph = i * 2.399963 + rng.range(-0.25, 0.25);
    const dy = min(1, max(-1, y + rng.range(-0.08, 0.08))), dx = cos(ph) * r, dz = sin(ph) * r;
    let s = reach; for (let k = 0; k < 40; k++) { const d = a(centre[0] + dx * s, centre[1] + dy * s * st, centre[2] + dz * s); if (d < 0.0005) break; s -= max(d, 0.0008); if (s < 0.01) break; }
    const px = centre[0] + dx * s, py = centre[1] + dy * s * st, pz = centre[2] + dz * s; if (opt.keep && !opt.keep(px, py, pz)) continue;
    const e = 0.004; let nx = a(px + e, py, pz) - a(px - e, py, pz), ny = a(px, py + e, pz) - a(px, py - e, pz), nz = a(px, py, pz + e) - a(px, py, pz - e); const l = len(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const dep = opt.depth * rng.range(0.6, 1.3), rr = R * rng.range(0.7, 1.3); cs.push(px + nx * (rr - dep), py + ny * (rr - dep), pz + nz * (rr - dep), rr);
  }
  const c = Float32Array.from(cs), n = c.length;
  return (x, y, z) => { let d = a(x, y, z); if (d > 0.08) return d; for (let i = 0; i < n; i += 4) { const X = x - c[i], Y = y - c[i + 1], Z = z - c[i + 2], q = c[i + 3]; const s2 = X * X + Y * Y + Z * Z, w = q - (d > -0.08 ? d : -0.08); if (s2 < w * w) { const v = q - sqrt(s2); if (v > d) d = v; } } return d; };
}
/** Knife facets for convex pieces (limbs): long flat strokes along y. */
export function facet(a: SDF, y0: number, y1: number, opt: { sides: number; rows: number; depth: number; seed?: number; cx?: number; cz?: number }): SDF {
  const rng = new Rng(opt.seed ?? 1), pl: number[] = [], cx = opt.cx ?? 0, cz = opt.cz ?? 0;
  for (let r = 0; r < opt.rows; r++) for (let s = 0; s < opt.sides; s++) {
    const an = ((s + (r % 2) * 0.5 + rng.range(-0.18, 0.18)) / opt.sides) * 6.2832, y = y0 + ((r + 0.5 + rng.range(-0.2, 0.2)) / opt.rows) * (y1 - y0), dx = cos(an), dz = sin(an);
    let t = 0.6; for (let k = 0; k < 40; k++) { const d = a(cx + dx * t, y, cz + dz * t); if (d < 0.0004) break; t -= max(d, 0.0006); if (t < 0.004) break; }
    const px = cx + dx * t, pz = cz + dz * t, e = 0.012; let nx = a(px + e, y, pz) - a(px - e, y, pz), ny = a(px, y + e, pz) - a(px, y - e, pz), nz = a(px, y, pz + e) - a(px, y, pz - e); ny += rng.range(-0.1, 0.1) * 2 * e; const l = len(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    pl.push(nx, ny, nz, nx * px + ny * y + nz * pz - opt.depth * rng.range(0.5, 1.4));
  }
  const p = Float32Array.from(pl), n = p.length;
  return (x, y, z) => { let d = a(x, y, z); if (d > 0.06) return d; for (let i = 0; i < n; i += 4) { const v = p[i] * x + p[i + 1] * y + p[i + 2] * z - p[i + 3]; if (v > d) d = v; } return d; };
}

// ---- mesher ---------------------------------------------------------------------------------------------------
/** Surface nets over box [lo,hi] with cell size h. */
/** Global coarseness while a low-detail copy of a figure is being built (shadows, x-ray, afterimages). */
export const LOD = { k: 1 };
export function mesh(f: SDF, lo: V3, hi: V3, h: number, opt: { safety?: number; smooth?: number } = {}): THREE.BufferGeometry {
  h *= LOD.k;
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz).fill(NaN), B = 4, S = (opt.safety ?? 1.7) * 3.47 * h, sx = 1, sy = nx, sz = nx * ny;
  const val = (i: number, j: number, k: number): number => { const q = i + j * sy + k * sz; let v = F[q]; if (v !== v) v = F[q] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); return v; };
  const vert = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [], cells: number[] = [];
  const cx = [0, 1, 0, 1, 0, 1, 0, 1], cy = [0, 0, 1, 1, 0, 0, 1, 1], cz = [0, 0, 0, 0, 1, 1, 1, 1];
  const ea = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], eb = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7], g = new Float64Array(8);
  for (let bk = 0; bk < nz - 1; bk += B) for (let bj = 0; bj < ny - 1; bj += B) for (let bi = 0; bi < nx - 1; bi += B) {
    if (abs(f(lo[0] + (bi + B / 2) * h, lo[1] + (bj + B / 2) * h, lo[2] + (bk + B / 2) * h)) > S) continue;
    for (let k = bk; k < min(bk + B, nz - 1); k++) for (let j = bj; j < min(bj + B, ny - 1); j++) for (let i = bi; i < min(bi + B, nx - 1); i++) {
      let m = 0; for (let c = 0; c < 8; c++) { g[c] = val(i + cx[c], j + cy[c], k + cz[c]); if (g[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let X = 0, Y = 0, Z = 0, n = 0;
      for (let e = 0; e < 12; e++) { const a = ea[e], b = eb[e]; if ((g[a] < 0) === (g[b] < 0)) continue; const t = g[a] / (g[a] - g[b]); X += cx[a] + (cx[b] - cx[a]) * t; Y += cy[a] + (cy[b] - cy[a]) * t; Z += cz[a] + (cz[b] - cz[a]) * t; n++; }
      vert[i + j * sy + k * sz] = P.length / 3; P.push(lo[0] + (i + X / n) * h, lo[1] + (j + Y / n) * h, lo[2] + (k + Z / n) * h); cells.push(i, j, k);
    }
  }
  const idx: number[] = [], sgn = (i: number, j: number, k: number): boolean => val(i, j, k) < 0;
  for (let c = 0; c < cells.length; c += 3) {
    const i = cells[c], j = cells[c + 1], k = cells[c + 2], q = i + j * sy + k * sz, s0 = sgn(i, j, k);
    const quad = (a: number, b: number, d: number, e: number, flip: boolean): void => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e); };
    if (j > 0 && k > 0 && s0 !== sgn(i + 1, j, k)) quad(vert[q], vert[q - sy], vert[q - sy - sz], vert[q - sz], !s0);
    if (i > 0 && k > 0 && s0 !== sgn(i, j + 1, k)) quad(vert[q], vert[q - sz], vert[q - sx - sz], vert[q - sx], !s0);
    if (i > 0 && j > 0 && s0 !== sgn(i, j, k + 1)) quad(vert[q], vert[q - sx], vert[q - sx - sy], vert[q - sy], !s0);
  }
  const N = new Float32Array(P.length), pos = Float32Array.from(P), e = h * 0.3, ne = h * (opt.smooth ?? 0.5);
  for (let v = 0; v < pos.length; v += 3) {
    let x = pos[v], y = pos[v + 1], z = pos[v + 2]; const ox = x, oy = y, oz = z;
    for (let it = 0; it < 2; it++) {
      const d = f(x, y, z); let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = len(gx, gy, gz) || 1, s = min(h * 0.5, max(-h * 0.5, d)); gx /= l; gy /= l; gz /= l;
      x -= gx * s * 0.8; y -= gy * s * 0.8; z -= gz * s * 0.8;
    }
    if (len(x - ox, y - oy, z - oz) > h) { x = ox; y = oy; z = oz; }
    pos[v] = x; pos[v + 1] = y; pos[v + 2] = z;
    const gx = f(x + ne, y, z) - f(x - ne, y, z), gy = f(x, y + ne, z) - f(x, y - ne, z), gz = f(x, y, z + ne) - f(x, y, z - ne), l = len(gx, gy, gz) || 1; N[v] = gx / l; N[v + 1] = gy / l; N[v + 2] = gz / l;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setIndex(idx); return G;
}
