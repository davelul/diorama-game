/**
 * Round masses: clouds to walk on, smoke, steam. Every one is a handful of round lobes of clearly different sizes, on a flat foot if it has one, melted together into one skin (a distance field, meshed once by surface nets). Colours are the business of whoever draws it.
 *   const c = new Lobes('a name');  c.form([[x, y, z, rx, ry, rz], …], { k, foot });  c.heap(x, y, z, w, h, d);  const g = c.skin(lite);
 * attributes: position, normal, aC = (bob, height of the foot, height of the top)
 */
import * as THREE from 'three';
import { bob } from '@/kit/island';
import { Rng } from '@/core/rng';
import { clamp01, noise2 } from '@/core/math';

/** a lobe: middle and half sizes */
export type Lobe = [number, number, number, number, number, number];
export interface Form { lobes: Lobe[]; /** how far neighbours melt into each other */ k: number; /** the flat foot, and how round its edge is */ foot: number; soft: number; /** size of a facet */ cell: number; top: number; bob: number; /** a flat way along x on top of it: middle, height, half width, from, to */ way?: [number, number, number, number, number] }

export class Lobes {
  private forms: Form[] = []; private R: Rng; tris = 0;
  constructor(seed: string) { this.R = new Rng(seed); }
  form(lobes: Lobe[], o: Partial<Form> = {}): this { const top = Math.max(...lobes.map((l) => l[1] + l[4])); this.forms.push({ lobes, k: 0.3, foot: -1e3, soft: 0.4, cell: 0.4, top, bob: 0, ...o }); return this; }
  /**
   * A heap with a flat foot at y: one great dome (not in the middle), then lobes of 0.75, 0.55, 0.42 … of its size down both sides, and on the shoulders of each some small round ones. w, d = how wide and deep, h = how high the dome stands. `crest` -0.5 .. 0.5 = where along the width the dome is
   */
  heap(x: number, y: number, z: number, w: number, h: number, d: number, o: { n?: number; crest?: number; cell?: number; turn?: number; bob?: number; fine?: number } = {}): this {
    const R = this.R, n = o.n ?? 6, cr = o.crest ?? R.range(-0.22, 0.22), L: Lobe[] = [], cs = Math.cos(o.turn ?? 0), sn = Math.sin(o.turn ?? 0), at = (u: number, v: number): [number, number] => [x + u * cs + v * sn, z - u * sn + v * cs];
    const put = (u: number, v: number, r: number, lift: number, m: number): void => { const [a, b] = at(u, v), ry = r * R.range(0.84, 0.98), c: Lobe = [a, y + lift, b, r * R.range(1.02, 1.18), ry, r * R.range(0.95, 1.08)]; L.push(c);
      // round heads along its outline: a larger, a smaller, never two alike side by side. They stand out by half, so the edge is scalloped from every side
      for (let k = 0; k < m; k++) { const f = (k / m) * 6.283 + R.range(-0.35, 0.35), e = k % 3 === 1 ? R.range(0.75, 1.25) : R.range(0.05, 0.6), q = r * (k % 2 ? R.range(0.24, 0.34) : R.range(0.38, 0.52)); L.push([c[0] + Math.cos(f) * Math.cos(e) * c[3] * 0.93, c[1] + Math.sin(e) * ry * 0.93, c[2] + Math.sin(f) * Math.cos(e) * c[5] * 0.93, q * 1.06, q * 0.96, q]); } };
    const big = h * 0.56, F = o.fine ?? 8; put(cr * w, 0, big, h - big * 0.96, F + 2); const size = [0.70, 0.56, 0.48, 0.66, 0.36, 0.42, 0.28, 0.32]; let l = big * 0.78, r = big * 0.78;
    for (let k = 0; k < n - 1; k++) { const s = k % 2 ? 1 : -1, q = big * size[k % 8] * R.range(0.92, 1.08), room = (s < 0 ? w * (0.5 + cr) : w * (0.5 - cr)) - q * 0.9, go = Math.min(room, (s < 0 ? l : r) + q * 0.62); if (s < 0) l = go + q * 0.62; else r = go + q * 0.62; put(cr * w + s * go, R.range(-0.28, 0.34) * d * (0.5 + 0.5 * clamp01(k / 2)), q, q * R.range(0.34, 0.9), F - 1); }
    for (let k = 0; k < 2; k++) put(R.range(-0.3, 0.3) * w, (k ? 0.36 : -0.32) * d, big * R.range(0.42, 0.58), big * 0.28, F - 2); return this.form(L, { k: 0.045 * big + 0.05, foot: y, soft: 0.22 * big, cell: o.cell ?? 0.5, top: y + h, bob: bob(o.bob ?? 0.1, R.next()) });
  }
  skin(lite: boolean): THREE.BufferGeometry {
    const pos: number[] = [], nor: number[] = [], ac: number[] = [], idx: number[] = []; for (const f of this.forms) mesh(f, lite ? 1.6 : 1, pos, nor, ac, idx); this.tris = idx.length / 3;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(ac, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
}

const smin = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** distance to a form: lobes melted together, the foot cut flat, and where rails are to lie a level way with a soft edge laid into it */
function depth(f: Form, L: Lobe[], x: number, y: number, z: number): number {
  let d = 1e3; for (const [cx, cy, cz, rx, ry, rz] of L) { const px = x - cx, py = y - cy, pz = z - cz, a = px / rx, b = py / ry, c = pz / rz, k0 = Math.sqrt(a * a + b * b + c * c); if (k0 > 3.2) continue; const u = a / rx, v = b / ry, w = c / rz, k1 = Math.sqrt(u * u + v * v + w * w), e = k0 < 1e-3 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1; if (e - d < f.k) d = smin(d, e, f.k); }
  if (f.way) { const [cz, top, half, a, b] = f.way, edge = half + 0.34 * (noise2(x * 0.9 + 3, z > cz ? 5 : 9) - 0.5) * 2 + 0.16 * Math.abs(Math.sin(x * 1.9 + (z > cz ? 1 : 0))), q = Math.abs(z - cz) - edge, e = Math.max(a - x, x - b), t = (y - top) * 1.0, s = Math.hypot(Math.max(q + 0.5, 0), Math.max(t + 0.5, 0)) + Math.min(Math.max(q + 0.5, t + 0.5), 0) - 0.5, u = top - 1.15 - 0.35 * noise2(x * 0.5, 2) - y; d = smin(d, Math.max(s, e, u + 0.5 * Math.max(0, q + 1.1)), 0.35); }
  const g = f.foot + 0.25 * f.soft * (noise2(x * 0.3, z * 0.3) - 0.5) - y; return -smin(-d, -g, f.soft);
}
/** surface nets: one vertex in every cell the surface passes through, set where its edges are cut */
function mesh(f: Form, grow: number, pos: number[], nor: number[], ac: number[], idx: number[]): void {
  const c = f.cell * grow, L = f.lobes, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const l of L) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], l[a] - l[a + 3]); hi[a] = Math.max(hi[a], l[a] + l[a + 3]); } if (f.way) { lo[0] = Math.min(lo[0], f.way[3]); hi[0] = Math.max(hi[0], f.way[4]); lo[1] = Math.min(lo[1], f.way[1] - 1.8); lo[2] = Math.min(lo[2], f.way[0] - f.way[2] - 0.7); hi[2] = Math.max(hi[2], f.way[0] + f.way[2] + 0.7); } lo[1] = Math.max(lo[1], f.foot - 0.3 * f.soft);
  const N = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / c) + 3), O = lo.map((v) => v - c), [nx, ny, nz] = N, V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i: number, j: number, k: number): number => i + nx * (j + ny * k); // first in blocks of five: where the skin is far away one number does for all of them, and near it only the lobes that reach in are asked
  const S = 5, half = ((S - 1) / 2) * c, reach = half * 1.733 * 1.5 + f.k + 0.1, bx = Math.ceil(nx / S), by = Math.ceil(ny / S), near: Lobe[][] = []; for (let K = 0; K < nz; K += S) for (let J = 0; J < ny; J += S) for (let I = 0; I < nx; I += S) { const x = O[0] + I * c + half, y = O[1] + J * c + half, z = O[2] + K * c + half, d = depth(f, L, x, y, z), far = Math.abs(d) > reach, M = far ? L : L.filter((l) => Math.hypot(Math.max(0, Math.abs(x - l[0]) - l[3]), Math.max(0, Math.abs(y - l[1]) - l[4]), Math.max(0, Math.abs(z - l[2]) - l[5])) < reach); near[I / S + bx * (J / S + by * (K / S))] = M; for (let k = K; k < Math.min(nz, K + S); k++) for (let j = J; j < Math.min(ny, J + S); j++) for (let i = I; i < Math.min(nx, I + S); i++) V[at(i, j, k)] = far ? d : depth(f, M, O[0] + i * c, O[1] + j * c, O[2] + k * c); }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, x = 0, y = 0, z = 0, m = 0; for (let q = 0; q < 8; q++) if (V[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    for (let q = 0; q < 8; q++) for (let a = 0; a < 3; a++) { const e = 1 << a; if (q & e) continue; const A = (m >> q) & 1, B = (m >> (q | e)) & 1; if (A === B) continue; const va = V[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))], r = q | e, vb = V[at(i + (r & 1), j + ((r >> 1) & 1), k + (r >> 2))], t = va / (va - vb); x += (q & 1) + (a === 0 ? t : 0); y += ((q >> 1) & 1) + (a === 1 ? t : 0); z += (q >> 2) + (a === 2 ? t : 0); n++; }
    const px = O[0] + (i + x / n) * c, py = O[1] + (j + y / n) * c, pz = O[2] + (k + z / n) * c, h = 0.05, M = near[((i / S) | 0) + bx * (((j / S) | 0) + by * ((k / S) | 0))], q0 = depth(f, M, px + h, py - h, pz - h), q1 = depth(f, M, px - h, py - h, pz + h), q2 = depth(f, M, px - h, py + h, pz - h), q3 = depth(f, M, px + h, py + h, pz + h), gx = q0 - q1 - q2 + q3, gy = -q0 - q1 + q2 + q3, gz = -q0 + q1 - q2 + q3, l = Math.hypot(gx, gy, gz) || 1; id[at(i, j, k)] = pos.length / 3; pos.push(px, py, pz); nor.push(gx / l, gy / l, gz / l); ac.push(f.bob, f.foot > -900 ? f.foot : f.top - 1.2, f.top);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = V[at(i, j, k)] < 0; for (let a = 0; a < 3; a++) { const w = V[at(i + (a === 0 ? 1 : 0), j + (a === 1 ? 1 : 0), k + (a === 2 ? 1 : 0))] < 0; if (v === w) continue; const d = (p: number, q: number): number => id[a === 0 ? at(i, j - p, k - q) : a === 1 ? at(i - q, j, k - p) : at(i - p, j - q, k)], A = d(1, 1), B = d(0, 1), C = d(0, 0), D = d(1, 0); if (A < 0 || B < 0 || C < 0 || D < 0) continue; if (v) idx.push(A, B, C, A, C, D); else idx.push(A, C, B, A, D, C); } }
}

