/**
 * Geo — a light mesh container for the kit. Every vertex carries, besides position and normal, its *texture-space* position (`l`, metric),
 * a texture-space normal and a mapping mode, so wood grain, masonry etc. follow the part wherever it ends up.
 * All constructors live in the sibling files; everything is Y-up, units = mini-metres.
 */
import * as THREE from 'three';

export type V3 = [number, number, number];
export type V2 = [number, number];
/** 1 = l.xy are uv; 2 = triplanar in part space (grain along l.x); 3 = centred cap: triplanar, never offset (sawn log ends) */
export type MapMode = 1 | 2 | 3;
/** added to a vertex' mapping mode: it is one of four consecutive corners (in order around) of a flat face, which gets drawn edge strokes */
export const FACE = 8;
/** such a face with its light stroke along the *lower* edge: shingles, clapboards, anything with a lip that catches the light */
export const LIP = 16;

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

export class Geo {
  p: number[] = []; n: number[] = []; l: number[] = []; ln: number[] = []; m: number[] = []; i: number[] = [];
  /** optional per-vertex colour multiplier (linear rgb) */
  c: number[] | null = null;
  /** optional cloth data: xyz = wave direction × amplitude, w = freedom 0..1 (only read by the `sheet`/`cut` buckets) */
  sway: number[] | null = null;
  get verts(): number { return this.p.length / 3; }
  get tris(): number { return this.i.length / 3; }

  /** add a vertex; returns its index */
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, lx: number, ly: number, lz: number, a = 0, b = 1, c = 0, mode: MapMode = 2): number {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.l.push(lx, ly, lz); this.ln.push(a, b, c); this.m.push(mode); return this.m.length - 1;
  }
  /** the last four vertices are the corners, in order around, of a flat face: light and dark strokes are drawn along its edges */
  face(lip = 0): void { const m = this.m, n = m.length; for (let k = n - 4; k < n; k++) m[k] |= FACE | lip; }
  tri(a: number, b: number, c: number): void { this.i.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number): void { this.i.push(a, b, c, a, c, d); }

  /** Transform in place (grain/uv stay attached to the part). Returns this. */
  apply(m: THREE.Matrix4): this {
    const { p, n } = this; _nm.getNormalMatrix(m);
    for (let k = 0; k < p.length; k += 3) { _v.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(m); p[k] = _v.x; p[k + 1] = _v.y; p[k + 2] = _v.z; _n.set(n[k], n[k + 1], n[k + 2]).applyMatrix3(_nm).normalize(); n[k] = _n.x; n[k + 1] = _n.y; n[k + 2] = _n.z; }
    if (this.sway) { const s = this.sway; const l = new THREE.Vector3(); for (let k = 0; k < s.length; k += 4) { l.set(s[k], s[k + 1], s[k + 2]); const len = l.length(); if (len > 0) { l.transformDirection(m).multiplyScalar(len); s[k] = l.x; s[k + 1] = l.y; s[k + 2] = l.z; } } }
    if (m.determinant() < 0) this.flip(); return this;
  }
  move(x: number, y: number, z: number): this { const p = this.p; for (let k = 0; k < p.length; k += 3) { p[k] += x; p[k + 1] += y; p[k + 2] += z; } return this; }
  rot(x: number, y: number, z: number, order: THREE.EulerOrder = 'YXZ'): this { return this.apply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, order))); }
  scale(x: number, y = x, z = x): this { return this.apply(new THREE.Matrix4().makeScale(x, y, z)); }
  /** reverse winding (not normals) */
  flip(): this { const i = this.i; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } return this; }

  merge(...gs: Geo[]): this {
    for (const g of gs) {
      const o = this.verts; const push = (a: number[], b: number[]): void => { for (let k = 0; k < b.length; k++) a.push(b[k]); };
      if (g.c || this.c) { this.c ??= new Array(o * 3).fill(1); push(this.c, g.c ?? new Array(g.verts * 3).fill(1)); }
      if (g.sway || this.sway) { this.sway ??= new Array(o * 4).fill(0); push(this.sway, g.sway ?? new Array(g.verts * 4).fill(0)); }
      push(this.p, g.p); push(this.n, g.n); push(this.l, g.l); push(this.ln, g.ln); push(this.m, g.m); for (let k = 0; k < g.i.length; k++) this.i.push(g.i[k] + o);
    } return this;
  }
  clone(): Geo { const g = new Geo(); g.p = this.p.slice(); g.n = this.n.slice(); g.l = this.l.slice(); g.ln = this.ln.slice(); g.m = this.m.slice(); g.i = this.i.slice(); g.c = this.c?.slice() ?? null; g.sway = this.sway?.slice() ?? null; return g; }

  /** Move every vertex: fn receives and mutates [x,y,z]. Call `.smooth()` afterwards when the shape changes a lot. */
  warp(fn: (p: V3, k: number) => void): this { const p = this.p, t: V3 = [0, 0, 0]; for (let k = 0; k < p.length; k += 3) { t[0] = p[k]; t[1] = p[k + 1]; t[2] = p[k + 2]; fn(t, k / 3); p[k] = t[0]; p[k + 1] = t[1]; p[k + 2] = t[2]; } return this; }
  /** per-vertex colour multiplier from position */
  paint(fn: (x: number, y: number, z: number, k: number) => V3): this { const p = this.p; const c = this.c ?? new Array(this.verts * 3).fill(1); for (let k = 0; k < p.length; k += 3) { const r = fn(p[k], p[k + 1], p[k + 2], k / 3); c[k] *= r[0]; c[k + 1] *= r[1]; c[k + 2] *= r[2]; } this.c = c; return this; }
  /** Bend around Z: x becomes arc length on a circle of the given radius (centre above for r>0). */
  bend(r: number): this { return this.warp((p) => { const a = p[0] / r, R = r - p[1]; p[0] = Math.sin(a) * R; p[1] = r - Math.cos(a) * R; }).smooth(); }

  /** Recompute normals, welding by position. Faces meeting at more than `crease` degrees stay sharp (vertices must already be split there to stay sharp). */
  smooth(crease = 180): this {
    const { p, n, i } = this; const cosc = Math.cos((crease * Math.PI) / 180); const N = this.verts; const key = new Map<string, number>(); const w = new Int32Array(N);
    for (let k = 0; k < N; k++) { const s = `${Math.round(p[k * 3] * 2000)},${Math.round(p[k * 3 + 1] * 2000)},${Math.round(p[k * 3 + 2] * 2000)}`; const o = key.get(s); if (o === undefined) { key.set(s, k); w[k] = k; } else w[k] = o; }
    const F = i.length / 3; const fn = new Float64Array(F * 3); const adj: number[][] = Array.from({ length: N }, () => []); const own: number[][] = Array.from({ length: N }, () => []);
    for (let f = 0; f < F; f++) {
      const a = i[f * 3] * 3, b = i[f * 3 + 1] * 3, c = i[f * 3 + 2] * 3; const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      fn[f * 3] = uy * vz - uz * vy; fn[f * 3 + 1] = uz * vx - ux * vz; fn[f * 3 + 2] = ux * vy - uy * vx;
      for (let q = 0; q < 3; q++) { const vi = i[f * 3 + q]; adj[w[vi]].push(f); own[vi].push(f); }
    }
    for (let k = 0; k < N; k++) {
      let rx = 0, ry = 0, rz = 0; for (const f of own[k]) { rx += fn[f * 3]; ry += fn[f * 3 + 1]; rz += fn[f * 3 + 2]; } const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
      let x = 0, y = 0, z = 0; for (const f of adj[w[k]]) { const fx = fn[f * 3], fy = fn[f * 3 + 1], fz = fn[f * 3 + 2]; const fl = Math.hypot(fx, fy, fz) || 1; if (crease >= 180 || (fx * rx + fy * ry + fz * rz) / fl > cosc) { x += fx; y += fy; z += fz; } }
      const l = Math.hypot(x, y, z) || 1; n[k * 3] = x / l; n[k * 3 + 1] = y / l; n[k * 3 + 2] = z / l;
    }
    return this;
  }
  /** Re-derive texture space from the current shape: triplanar with grain along the given axis. */
  remap(grain: 'x' | 'y' | 'z' = 'x'): this {
    const { p, n, l, ln, m } = this; const o = grain === 'x' ? [0, 1, 2] : grain === 'y' ? [1, 0, 2] : [2, 1, 0];
    for (let k = 0; k < p.length; k += 3) for (let q = 0; q < 3; q++) { l[k + q] = p[k + o[q]]; ln[k + q] = n[k + o[q]]; }
    for (let k = 0; k < m.length; k++) m[k] = 2 | (m[k] & (FACE | LIP)); return this;
  }
  bounds(): THREE.Box3 { const b = new THREE.Box3(); for (let k = 0; k < this.p.length; k += 3) b.expandByPoint(_v.set(this.p[k], this.p[k + 1], this.p[k + 2])); return b; }

  /** For plain meshes: position, normal, uv (metric) — pair with `mat()`; pass-through colours if painted. */
  toBuffer(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); const uv = new Float32Array(this.verts * 2); for (let k = 0; k < this.verts; k++) { uv[k * 2] = this.l[k * 3]; uv[k * 2 + 1] = this.l[k * 3 + 1]; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (this.c) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i.slice()); return g;
  }
  /** Import any three geometry (indexed or not). map: 'tri' (default) or 'uv' (uses its uv × uvScale). */
  static from(g: THREE.BufferGeometry, map: 'tri' | 'uv' = 'tri', uvScale = 1): Geo {
    const o = new Geo(); if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = n.getX(k), b = n.getY(k), d = n.getZ(k); if (map === 'uv' && u) o.v(x, y, z, a, b, d, u.getX(k) * uvScale, u.getY(k) * uvScale, 0, 0, 1, 0, 1); else o.v(x, y, z, a, b, d, x, y, z, a, b, d, 2); }
    if (c) { o.c = []; for (let k = 0; k < c.count; k++) o.c.push(c.getX(k), c.getY(k), c.getZ(k)); }
    if (g.index) for (let k = 0; k < g.index.count; k++) o.i.push(g.index.getX(k)); else for (let k = 0; k < p.count; k++) o.i.push(k); return o;
  }
}
