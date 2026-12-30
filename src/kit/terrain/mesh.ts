/** Terrain mesh clipped exactly to the footprint; also yields the ordered rim used by the slab so both share vertices. */
import * as THREE from 'three';
import { clamp, smooth } from '@/core/math';
import { boundsHalf, outlineSdf, perimeter } from './outline';
import type { LandField } from './field';
import type { Bounds } from '@/levels/types';

export interface Rim { x: number; y: number; z: number; nx: number; nz: number; s: number }
const rims = new WeakMap<LandField, Rim[]>();
export const rimOf = (f: LandField): Rim[] => { let r = rims.get(f); if (!r) { buildTerrainGeometry(f, () => 0, 0.25); r = rims.get(f)!; } return r; };

function rimNormal(b: Bounds, x: number, z: number): [number, number] { const e = 0.01, a = outlineSdf(b, x + e, z) - outlineSdf(b, x - e, z), c = outlineSdf(b, x, z + e) - outlineSdf(b, x, z - e), l = Math.hypot(a, c) || 1; return [a / l, c / l]; }
/** arc length of the closest rim point, same convention as rimAt() */
export function rimS(b: Bounds, x: number, z: number): number {
  if (b.type === 'circle') { let a = Math.atan2(x, z); if (a < 0) a += Math.PI * 2; return a * b.r; }
  const r = b.r, ax = b.hx - r, az = b.hz - r, q = Math.PI * r / 2, qx = Math.abs(x) > ax, qz = Math.abs(z) > az; const side = 2 * az, top = 2 * ax;
  if (qx && qz && r > 0.01) { const a = Math.atan2(x - Math.sign(x) * ax, z - Math.sign(z) * az); const A = a < 0 ? a + Math.PI * 2 : a, u = A % (Math.PI / 2); const c = Math.floor(A / (Math.PI / 2) + 1e-6); return (c === 0 ? ax : c === 1 ? ax + q + side : c === 2 ? ax + 2 * q + side + top : ax + 3 * q + 2 * side + top) + u * r; }
  if (z > 0 && Math.abs(z) - b.hz >= Math.abs(x) - b.hx) return x >= 0 ? x : perimeter(b) + x;
  if (x > 0 && Math.abs(x) - b.hx >= Math.abs(z) - b.hz) return ax + q + (az - z);
  if (z < 0 && Math.abs(z) - b.hz >= Math.abs(x) - b.hx) return ax + 2 * q + side + (ax - x);
  return ax + 3 * q + side + top + (z + az);
}

/**
 * `tol`: where the ground is that flat (units), squares of the grid are joined, up to 16 × 16. Nothing is lost but triangles: the shading reads its slope from the field texture, not from the mesh.
 * `shore`: a height where water ends on this ground. There the squares stay five times as true, or the line of the water shows their corners.
 * `keep` holds on to every vertex where somebody wants to move them afterwards.
 */
export function buildTerrainGeometry(f: LandField, lift: (x: number, z: number) => number, step = 0.25, tol = 0, keep?: (x: number, z: number) => boolean, shore = -1e9): THREE.BufferGeometry {
  const b = f.def.bounds, [hx, hz] = boundsHalf(b); const nx = Math.ceil((hx * 2) / step) + 1, nz = Math.ceil((hz * 2) / step) + 1, sx = (hx * 2) / (nx - 1), sz = (hz * 2) / (nz - 1);
  const X = new Float32Array(nx * nz), Z = new Float32Array(nx * nz), D = new Float32Array(nx * nz);
  const pos: number[] = [], road: number[] = [], idx: number[] = []; const vid = new Int32Array(nx * nz).fill(-1); const rim: Rim[] = [];
  const add = (x: number, z: number, onRim: boolean): number => {
    const y = f.height(x, z) + lift(x, z); const id = pos.length / 3; pos.push(x, y, z); const k = f.idx(x, z);
    // lateral/arc in full float precision, refined from the grid by the local tangent
    const cx = f.x0 + (k % f.nx) * 0.125, cz = f.z0 + Math.floor(k / f.nx) * 0.125; let la = f.lane[k], ar = f.run[k];
    if (Math.abs(la) < 6) { const kx = k + 1 < f.lane.length ? f.lane[k + 1] - la : 0, kz = k + f.nx < f.lane.length ? f.lane[k + f.nx] - la : 0, axx = k + 1 < f.run.length ? f.run[k + 1] - ar : 0, axz = k + f.nx < f.run.length ? f.run[k + f.nx] - ar : 0; const u = (x - cx) / 0.125, v = (z - cz) / 0.125; if (Math.abs(kx) < 0.3 && Math.abs(kz) < 0.3) la += kx * u + kz * v; if (Math.abs(axx) < 0.3 && Math.abs(axz) < 0.3) ar += axx * u + axz * v; }
    road.push(la, ar, f.half[k]);
    if (onRim) { const n = rimNormal(b, x, z); rim.push({ x, y, z, nx: n[0], nz: n[1], s: rimS(b, x, z) }); }
    return id;
  };
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    let x = -hx + i * sx, z = -hz + j * sz, d = outlineSdf(b, x, z);
    if (Math.abs(d) < step * 0.22) { for (let q = 0; q < 3; q++) { const n = rimNormal(b, x, z); x -= n[0] * d; z -= n[1] * d; d = outlineSdf(b, x, z); } d = 0; }
    X[k] = x; Z[k] = z; D[k] = d; if (d <= 0) vid[k] = add(x, z, d === 0);
  }
  const cut = new Map<number, number>();
  const edge = (a: number, c: number): number => { const key = a < c ? a * 4194304 + c : c * 4194304 + a; let v = cut.get(key); if (v !== undefined) return v; let lo = 0, hi = 1; if (D[a] > 0) { lo = 1; hi = 0; } for (let q = 0; q < 18; q++) { const m = (lo + hi) / 2; if (outlineSdf(b, X[a] + (X[c] - X[a]) * m, Z[a] + (Z[c] - Z[a]) * m) <= 0) lo = m; else hi = m; } const t = (lo + hi) / 2; v = add(X[a] + (X[c] - X[a]) * t, Z[a] + (Z[c] - Z[a]) * t, true); cut.set(key, v); return v; };
  // which squares may be joined: every vertex inside must lie within tol of the big square's own surface, and on roads the road coordinates must run straight
  const big = new Uint8Array(nx * nz), used = new Uint8Array(nx * nz), covered = new Uint8Array(nx * nz);
  if (tol > 0) {
    const P = (k: number, c: number): number => pos[vid[k] * 3 + c], R = (k: number, c: number): number => road[vid[k] * 3 + c], kept = keep ? Uint8Array.from(X, (x, k) => (vid[k] >= 0 && keep(x, Z[k]) ? 1 : 0)) : null;
    for (let s = 2, ok = true; s <= 16 && ok; s *= 2) { ok = false; for (let j = 0; j + s < nz; j += s) next: for (let i = 0; i + s < nx; i += s) {
      const a = j * nx + i, b = a + s, c = a + s * nx, d = c + s; if (s > 2) { const h = s / 2; if (!(big[a] === h && big[a + h] === h && big[a + h * nx] === h && big[a + h * nx + h] === h)) continue; }
      for (let v = 0; v <= s; v++) for (let u = 0; u <= s; u++) if (!(D[a + v * nx + u] < 0) || kept?.[a + v * nx + u]) continue next;
      for (let v = 0; v <= s; v++) for (let u = 0; u <= s; u++) { const k = a + v * nx + u, p = u / s, q = v / s, w0 = (1 - p) * (1 - q), w1 = p * (1 - q), w2 = (1 - p) * q, w3 = p * q; if (Math.abs(P(a, 1) * w0 + P(b, 1) * w1 + P(c, 1) * w2 + P(d, 1) * w3 - P(k, 1)) > (Math.abs(P(k, 1) - shore) < 0.14 ? tol * 0.2 : tol)) continue next; if (Math.abs(R(k, 0)) - R(k, 2) < 1.2) for (const e of [0, 1, 2]) if (Math.abs(R(a, e) * w0 + R(b, e) * w1 + R(c, e) * w2 + R(d, e) * w3 - R(k, e)) > Math.max(0.01, tol)) continue next; }
      big[a] = s; ok = true;
    } }
    for (let s = 16; s >= 2; s /= 2) for (let j = 0; j + s < nz; j += s) for (let i = 0; i + s < nx; i += s) { const a = j * nx + i; if (big[a] !== s) continue; if (covered[a]) { big[a] = 0; continue; } for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) covered[a + v * nx + u] = 1; used[a] = used[a + s] = used[a + s * nx] = used[a + s * nx + s] = 1; }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (!covered[a]) used[a] = used[a + 1] = used[a + nx] = used[a + nx + 1] = 1; }
    // a big square is a fan that takes in every vertex its neighbours use, so there are no cracks
    const ring: number[] = []; for (let k = 0; k < big.length; k++) { const s = big[k]; if (!s) continue; ring.length = 0; for (let v = 0; v < s; v++) if (used[k + v * nx]) ring.push(vid[k + v * nx]); for (let u = 0; u < s; u++) if (used[k + s * nx + u]) ring.push(vid[k + s * nx + u]); for (let v = s; v > 0; v--) if (used[k + v * nx + s]) ring.push(vid[k + v * nx + s]); for (let u = s; u > 0; u--) if (used[k + u]) ring.push(vid[k + u]); const m = vid[k + (s / 2) * nx + s / 2]; for (let q = 0; q < ring.length; q++) idx.push(m, ring[q], ring[(q + 1) % ring.length]); }
  }
  const poly: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (covered[j * nx + i]) continue;
    const a = j * nx + i, B = a + 1, c = a + nx, d = c + 1; const ina = D[a] <= 0, inb = D[B] <= 0, inc = D[c] <= 0, ind = D[d] <= 0; if (!ina && !inb && !inc && !ind) continue;
    if (ina && inb && inc && ind) { // split along the flatter diagonal
      const ya = pos[vid[a] * 3 + 1], yb = pos[vid[B] * 3 + 1], yc = pos[vid[c] * 3 + 1], yd = pos[vid[d] * 3 + 1];
      if (Math.abs(ya - yd) < Math.abs(yb - yc)) idx.push(vid[a], vid[c], vid[d], vid[a], vid[d], vid[B]); else idx.push(vid[a], vid[c], vid[B], vid[B], vid[c], vid[d]); continue;
    }
    poly.length = 0; const ring = [a, c, d, B]; for (let q = 0; q < 4; q++) { const u = ring[q], v = ring[(q + 1) % 4]; if (D[u] <= 0) poly.push(vid[u]); if ((D[u] < 0 && D[v] > 0) || (D[u] > 0 && D[v] < 0)) poly.push(edge(u, v)); }
    for (let q = 1; q < poly.length - 1; q++) idx.push(poly[0], poly[q], poly[q + 1]);
  }
  rim.sort((p, q) => p.s - q.s); const clean: Rim[] = []; for (const r of rim) { const l = clean[clean.length - 1]; if (!l || Math.hypot(r.x - l.x, r.z - l.z) > 1e-3) clean.push(r); } rims.set(f, clean);
  if (tol > 0) { const to = new Int32Array(pos.length / 3).fill(-1); let n = 0; for (let k = 0; k < idx.length; k++) { let v = to[idx[k]]; if (v < 0) { v = to[idx[k]] = n++; } idx[k] = v; } const P = new Float32Array(n * 3), R = new Float32Array(n * 3); for (let k = 0; k < to.length; k++) { const v = to[k]; if (v >= 0) for (let c = 0; c < 3; c++) { P[v * 3 + c] = pos[k * 3 + c]; R[v * 3 + c] = road[k * 3 + c]; } } pos.length = road.length = 0; for (const v of P) pos.push(v); for (const v of R) road.push(v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  const n = new Float32Array(pos.length), nn: [number, number, number] = [0, 1, 0]; for (let i = 0; i < pos.length; i += 3) { f.normal(pos[i], pos[i + 2], nn); n[i] = nn[0]; n[i + 1] = nn[1]; n[i + 2] = nn[2]; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aRoad', new THREE.BufferAttribute(new Float32Array(road), 3)); g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
/** steepness-driven ledges that give heightfield cliffs a bedded, chiselled look */
export function ledges(ground: (x: number, z: number) => number, slope: (x: number, z: number) => number, noise: (x: number, z: number) => number, size: number, k: number): (x: number, z: number) => number {
  return (x, z) => { const h = ground(x, z), s = smooth(0.8, 1.7, slope(x, z)); if (s <= 0) return h; const q = h / size + noise(x, z), f = q - Math.floor(q); return h + (smooth(0.12, 0.72, f) - f) * size * s * clamp(k, 0, 1); };
}
