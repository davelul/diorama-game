/**
 * What stands on the ground, printed into it once: no screen pass, no extra texture. Every solid of the finished diorama that comes near the turf leaves its height in a coarse grid,
 * and each patch of ground then looks round in eight directions and measures how much of its sky they take. The paint draws that in clear tones (material.ts).
 * A pebble gets a thin rim, a post a small pool, a house a broad band along its foundation. Some 30 to 60 ms per diorama, at the first frame, behind the loading screen.
 */
import * as THREE from 'three';
import { clamp, noise2 } from '@/core/math';
import { LAYER } from '@/render/shared';
import { CELL, PLOT_R, type LandField } from './field';

/** grid step in cells of the field (0.25 u); nothing higher than TOP matters to the ground at its foot */
const Q = 2, TOP = 1.5, LOW = -0.35, STEP = 0.25;
/** how far a patch looks, in grid steps, each ring turned a little against the last */
const RINGS = [1, 2, 3, 4.5, 6];

interface Prints { /** highest and lowest solid over each patch, above the ground there */ top: Float32Array; low: Float32Array; h: Float32Array; nx: number; nz: number; x0: number; z0: number }
let K = 1; // how much of its height the thing at hand counts for
const put = (g: Prints, x: number, y: number, z: number): void => {
  const i = Math.round((x - g.x0) / (CELL * Q)), j = Math.round((z - g.z0) / (CELL * Q)); if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) return;
  const k = j * g.nx + i, r = (y - g.h[k]) * K; if (!(r > LOW && r < TOP)) return; if (r > g.top[k]) g.top[k] = r; if (r < g.low[k]) g.low[k] = r;
};
/** points strewn over the triangles of a shape, `STEP` apart, as far as they lie between y = lo and hi; what falls together counts once */
const strewn = new WeakMap<THREE.BufferGeometry, Map<string, Float32Array>>();
function strew(g: THREE.BufferGeometry, s: number): Float32Array {
  const key = (Math.round(Math.log2(Math.max(s, 0.05)) * 2) / 2).toFixed(1); let m = strewn.get(g); if (!m) strewn.set(g, m = new Map()); const hit = m.get(key); if (hit) return hit;
  const P = g.getAttribute('position'), I = g.index, n = I ? I.count : P.count, st = STEP / s, lo = LOW / s, hi = TOP / s, out: number[] = [], seen = new Set<number>();
  const add = (x: number, y: number, z: number): void => { if (y < lo || y > hi) return; const k = ((Math.round(x / st * 1.5) + 512) << 20) ^ ((Math.round(z / st * 1.5) + 512) << 10) ^ (Math.round(y / st) + 64); if (!seen.has(k)) { seen.add(k); out.push(x, y, z); } };
  for (let t = 0; t + 2 < n; t += 3) {
    const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2, ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), ux = P.getX(b) - ax, uy = P.getY(b) - ay, uz = P.getZ(b) - az, vx = P.getX(c) - ax, vy = P.getY(c) - ay, vz = P.getZ(c) - az;
    if (Math.min(ay, ay + uy, ay + vy) > hi || Math.max(ay, ay + uy, ay + vy) < lo) continue; const l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)); if (l < 1e-5) continue; const q = Math.min(24, Math.ceil(l / st));
    for (let i = 0; i <= q; i++) for (let j = 0; j <= q - i; j++) add(ax + (ux * i + vx * j) / q, ay + (uy * i + vy * j) / q, az + (uz * i + vz * j) / q);
  }
  const r = new Float32Array(out); m.set(key, r); return r;
}
const solid = (o: THREE.Object3D): o is THREE.Mesh => {
  const m = o as THREE.Mesh, mat = m.material as THREE.MeshStandardMaterial | undefined; if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(mat) || !mat?.isMeshStandardMaterial || mat.transparent || o.userData.noContact) return false;
  if (o.layers.mask !== 1 << LAYER.OPAQUE) return false; const g = m.geometry; return !(g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry && !g.morphAttributes.position;
};
const V = new THREE.Vector3(), M = new THREE.Matrix4(); let buf = new Float32Array(0);

/** The open sky over each cell of the field, 1 = all of it, as far as the things under `root` take it. `skip` = the ground itself. Mark what flies or walks with `userData.noContact`; `userData.contact` 0..1 makes light things count for less (flowers). */
export function contact(f: LandField, root: THREE.Object3D, skip: Set<THREE.Object3D>): Float32Array {
  const nx = Math.ceil(f.nx / Q), nz = Math.ceil(f.nz / Q), n = nx * nz, g: Prints = { nx, nz, x0: f.x0, z0: f.z0, top: new Float32Array(n), low: new Float32Array(n).fill(9), h: new Float32Array(n) };
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) g.h[k] = f.h[Math.min(f.nz - 1, j * Q) * f.nx + Math.min(f.nx - 1, i * Q)];
  root.updateWorldMatrix(true, true);
  const visit = (o: THREE.Object3D): void => {
    if (skip.has(o) || !o.visible || o.userData.noContact) return; for (const c of o.children) visit(c); if (!solid(o)) return; K = (o.userData.contact as number | undefined) ?? 1; const geo = o.geometry, im = o as unknown as THREE.InstancedMesh;
    if (im.isInstancedMesh) {
      const P: Record<string, Float32Array> = {}; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); M.premultiply(o.matrixWorld); const e = M.elements, s = Math.hypot(e[4], e[5], e[6]); if (s < 1e-4) continue; const id = (Math.round(Math.log2(Math.max(s, 0.05)) * 2) / 2).toFixed(1), p = P[id] ??= strew(geo, Math.pow(2, +id)); for (let k = 0; k < p.length; k += 3) { V.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(M); put(g, V.x, V.y, V.z); } }
      return;
    }
    const p = geo.getAttribute('position'), N = p.count, e = o.matrixWorld.elements, A = p.array as Float32Array, st = (p as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? 0 : p.itemSize; if (!st) return; if (buf.length < N * 4) buf = new Float32Array(N * 4); const B = buf;
    for (let i = 0, a = 0, b = 0; i < N; i++, a += st, b += 4) { const x = A[a], y = A[a + 1], z = A[a + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; const u = clamp(Math.round((X - g.x0) / (CELL * Q)), 0, nx - 1), v = clamp(Math.round((Z - g.z0) / (CELL * Q)), 0, nz - 1); B[b] = X; B[b + 1] = Y; B[b + 2] = Z; B[b + 3] = Y - g.h[v * nx + u]; }
    const I = geo.index?.array, T = I ? I.length : N; for (let t = 0; t + 2 < T; t += 3) {
      const a = (I ? I[t] : t) * 4, b = (I ? I[t + 1] : t + 1) * 4, c = (I ? I[t + 2] : t + 2) * 4, ra = B[a + 3], rb = B[b + 3], rc = B[c + 3]; if ((ra > TOP && rb > TOP && rc > TOP) || (ra < LOW && rb < LOW && rc < LOW)) continue;
      const ax = B[a], ay = B[a + 1], az = B[a + 2], ux = B[b] - ax, uy = B[b + 1] - ay, uz = B[b + 2] - az, vx = B[c] - ax, vy = B[c + 1] - ay, vz = B[c + 2] - az, l2 = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz);
      if (l2 < STEP * STEP) { put(g, ax + (ux + vx) / 3, ay + (uy + vy) / 3, az + (uz + vz) / 3); continue; } const q = Math.min(60, Math.ceil(Math.sqrt(l2) / STEP)); for (let i = 0; i <= q; i++) for (let j = 0; j <= q - i; j++) put(g, ax + (ux * i + vx * j) / q, ay + (uy * i + vy * j) / q, az + (uz * i + vz * j) / q);
    }
  };
  visit(root);
  K = 1; // the kerb of every building site; its model belongs to the game, not to the diorama
  for (const p of f.def.plots) if (p.kind !== 'path') for (let r = 0.2; r < PLOT_R + 0.12; r += 0.2) for (let a = 0; a < 6.28; a += 0.2 / r) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; put(g, x, f.height(x, z) + 0.17, z); }
  // what hangs in the air throws nothing on the ground at its foot
  const { top, low, h } = g; let any = 0; const B = 8, bx = Math.ceil(nx / B), near = new Uint8Array(bx * Math.ceil(nz / B)); for (let k = 0; k < n; k++) { top[k] = low[k] < 0.4 ? Math.max(0, top[k] - 0.05) : 0; if (top[k] > 0.02) { any++; const i = k % nx, j = (k - i) / nx; for (let v = Math.max(0, j - 7) >> 3; v <= Math.min(nz - 1, j + 7) >> 3; v++) for (let u = Math.max(0, i - 7) >> 3; u <= Math.min(nx - 1, i + 7) >> 3; u++) near[v * bx + u] = 1; } }
  const sky = new Float32Array(f.nx * f.nz).fill(1); if (!any) return sky;
  // a post is thinner than the grid: whatever stands up takes the patches around it a little with it, so that it has a foot to stand on
  { const t = top.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) { const m = 0.62 * Math.max(t[k - 1], t[k + 1], t[k - nx], t[k + nx]); if (m > 0.1 && m > top[k]) top[k] = m; } }
  const lo = new Float32Array(n).fill(1), D = 8, R = RINGS.length, dx = new Int32Array(D * R), dz = new Int32Array(D * R), far = new Float32Array(R); for (let a = 0; a < D; a++) for (let q = 0; q < R; q++) { const w = (a / D + q * 0.037) * Math.PI * 2; dx[a * R + q] = Math.round(Math.cos(w) * RINGS[q]); dz[a * R + q] = Math.round(Math.sin(w) * RINGS[q]); far[q] = 1 / (RINGS[q] * CELL * Q); }
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    if (!near[(j >> 3) * bx + (i >> 3)]) continue; let o = 0; const hk = h[k];
    for (let a = 0, p = 0; a < D; a++) { let m = 0; for (let q = 0; q < R; q++, p++) { const u = i + dx[p], v = j + dz[p]; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const w = v * nx + u, t = top[w]; if (t < 0.02) continue; const s = (h[w] < hk ? t + h[w] - hk : t) * far[q]; if (s > m) m = s; } if (m > 0) o += m / Math.sqrt(1 + m * m); }
    lo[k] = 1 - o / D;
  }
  // softened once, then back to the fine grid, its rim never quite straight
  const so = lo.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) so[k] = lo[k] * 0.36 + (lo[k - 1] + lo[k + 1] + lo[k - nx] + lo[k + nx]) * 0.12 + (lo[k - nx - 1] + lo[k - nx + 1] + lo[k + nx - 1] + lo[k + nx + 1]) * 0.04;
  for (let j = 0, k = 0; j < f.nz; j++) for (let i = 0; i < f.nx; i++, k++) {
    const ci = Math.min(nx - 2, i >> 1), cj = Math.min(nz - 2, j >> 1), q = cj * nx + ci; if (so[q] + so[q + 1] + so[q + nx] + so[q + nx + 1] > 3.94) continue;
    const x = f.x0 + i * CELL, z = f.z0 + j * CELL, w = noise2(x * 1.7, z * 1.7) - 0.5, u = clamp(i / Q + w * 0.9, 0, nx - 1.01), v = clamp(j / Q - w * 0.7, 0, nz - 1.01), iu = u | 0, iv = v | 0, fu = u - iu, fv = v - iv, c = iv * nx + iu; sky[k] = (so[c] * (1 - fu) + so[c + 1] * fu) * (1 - fv) + (so[c + nx] * (1 - fu) + so[c + nx + 1] * fu) * fv;
  }
  return sky;
}
