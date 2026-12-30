/** Triangle soup with scalar cuts: the snow and ice surface is one grid that gets sawn along the slab's edge, the bay and the tide crack. */
import * as THREE from 'three';

export class Cutter {
  x: number[] = []; z: number[] = []; tri: number[] = [];
  /** regular grid over a rectangle */
  static grid(x0: number, z0: number, x1: number, z1: number, step: number, keep?: (x: number, z: number) => boolean): Cutter {
    const c = new Cutter(), nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step); const id = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
    const at = (i: number, j: number): number => { const k = j * (nx + 1) + i; if (id[k] < 0) { id[k] = c.x.length; c.x.push(x0 + ((x1 - x0) * i) / nx); c.z.push(z0 + ((z1 - z0) * j) / nz); } return id[k]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (keep && !keep(x0 + ((x1 - x0) * (i + 0.5)) / nx, z0 + ((z1 - z0) * (j + 0.5)) / nz)) continue; const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); if ((i + j) & 1) c.tri.push(a, d, b, b, d, e); else c.tri.push(a, d, e, a, e, b); }
    return c;
  }
  /** keep only where f ≥ 0 */
  cut(f: (x: number, z: number) => number): this {
    const n0 = this.x.length, v = new Float32Array(n0); for (let i = 0; i < n0; i++) { const q = f(this.x[i], this.z[i]); v[i] = Math.abs(q) < 1e-4 ? 1e-4 : q; }
    const out: number[] = [], cache = new Map<number, number>(); const mid = (a: number, b: number): number => { if (a > b) { const t = a; a = b; b = t; } const k = a * 4194304 + b; let r = cache.get(k); if (r === undefined) { const t = v[a] / (v[a] - v[b]); r = this.x.length; this.x.push(this.x[a] + (this.x[b] - this.x[a]) * t); this.z.push(this.z[a] + (this.z[b] - this.z[a]) * t); cache.set(k, r); } return r; };
    for (let i = 0; i < this.tri.length; i += 3) { const t = [this.tri[i], this.tri[i + 1], this.tri[i + 2]], s = t.map((q) => v[q] > 0); const n = +s[0] + +s[1] + +s[2]; if (n === 3) out.push(...t); else if (n) { let k = 0; if (n === 1) { while (!s[k]) k++; const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3]; out.push(a, mid(a, b), mid(a, c)); } else { while (s[k]) k++; const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3]; const p = mid(a, b), q = mid(a, c); out.push(p, b, c, p, c, q); } } }
    this.tri = out; return this;
  }
  clone(): Cutter { const c = new Cutter(); c.x = this.x.slice(); c.z = this.z.slice(); c.tri = this.tri.slice(); return c; }
  /** drop unused vertices */
  pack(): this { const map = new Int32Array(this.x.length).fill(-1), x: number[] = [], z: number[] = []; this.tri = this.tri.map((t) => { if (map[t] < 0) { map[t] = x.length; x.push(this.x[t]); z.push(this.z[t]); } return map[t]; }); this.x = x; this.z = z; return this; }
  /** open edges as [a, b] with the solid on the left-hand side seen from above */
  rim(): [number, number][] { const N = this.x.length, m = new Map<number, [number, number] | null>(); const t = this.tri; for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { const a = t[i + k], b = t[i + (k + 1) % 3], key = a < b ? a * N + b : b * N + a; m.set(key, m.has(key) ? null : [a, b]); } return [...m.values()].filter((e): e is [number, number] => !!e); }
}
/** vertical strip under a list of rim edges. Attributes: position, normal (outward), aTop = y of the rim above. `rows` levels between top and bottom */
export function skirt(c: Cutter, edges: [number, number][], top: (x: number, z: number) => number, bottom: (x: number, z: number) => number, o: { rows?: number; out?: number; relief?: (x: number, y: number, z: number, k: number) => number; extra?: number } = {}): THREE.BufferGeometry {
  const rows = o.rows ?? 1, nrm = new Map<number, [number, number]>(); for (const [a, b] of edges) { const dx = c.x[b] - c.x[a], dz = c.z[b] - c.z[a], nx = -dz, nz = dx; for (const v of [a, b]) { const q = nrm.get(v) ?? [0, 0]; q[0] += nx; q[1] += nz; nrm.set(v, q); } }
  const first = new Map<number, number>(), P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [], X: number[] = [];
  const col = (v: number): number => { let s = first.get(v); if (s !== undefined) return s; s = P.length / 3; first.set(v, s); const n = nrm.get(v)!, l = Math.hypot(n[0], n[1]) || 1, nx = n[0] / l, nz = n[1] / l, x = c.x[v], z = c.z[v], y1 = top(x, z), y0 = bottom(x, z); for (let k = 0; k <= rows; k++) { const t = k / rows, y = y1 + (y0 - y1) * t, r = (o.out ?? 0) + (o.relief ? o.relief(x, y, z, t) : 0); P.push(x + nx * r, y, z + nz * r); N.push(nx, 0, nz); T.push(y1); X.push(o.extra ?? 0); } return s; };
  for (const [a, b] of edges) { const p = col(a), q = col(b); for (let k = 0; k < rows; k++) I.push(p + k, p + k + 1, q + k, q + k, p + k + 1, q + k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aExtra', new THREE.Float32BufferAttribute(X, 1)); g.setIndex(I); return g;
}
