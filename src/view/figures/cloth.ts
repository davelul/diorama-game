/** Verlet felt & ribbon: small grids with real thickness, simulated in figure space (frame motion is injected as inertia). One mesh for all sheets of a figure. */
import * as THREE from 'three';
import type { FrameDelta, Rig } from './rig';

export interface SheetDef {
  /** columns × rows (row 0 is pinned) */
  w: number; h: number;
  /** authored rest shape in figure space; u 0..1 across, v 0..1 down */
  shape(u: number, v: number, out: THREE.Vector3): void;
  /** bone that carries the pinned row (and optionally more rows) */
  bone: string; pinRows?: number;
  thick: number; mat: number; color: THREE.ColorRepresentation; tint?: boolean; wear?: number; cell?: number; uv?: (u: number, v: number) => [number, number];
  stiff?: number /* 0..1 bending */; damp?: number; grav?: number; drag?: number /* how much wind/air it catches */; tex?: number /* texture scale */;
  /** per-vertex edge scallop: shift along the outward edge direction */
}
export interface Ball { bone: number; at: THREE.Vector3; r: number }

class Sheet {
  readonly p: Float32Array; readonly o: Float32Array; readonly rest: Float32Array; readonly links: Uint16Array; readonly lens: Float32Array; readonly ks: Float32Array; readonly boneI: number;
  constructor(readonly d: SheetDef, rig: Rig) {
    const { w, h } = d, n = w * h, v = new THREE.Vector3(); this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.rest = new Float32Array(n * 3); this.boneI = rig.index(d.bone);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { d.shape(i / (w - 1), j / (h - 1), v); v.toArray(this.rest, (j * w + i) * 3); }
    this.p.set(this.rest); this.o.set(this.rest); const L: number[] = [], K: number[] = [], add = (a: number, b: number, k: number): void => { L.push(a, b); K.push(k); }, s = d.stiff ?? 0.4;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * w + i; if (i < w - 1) add(q, q + 1, 1); if (j < h - 1) add(q, q + w, 1); if (i < w - 1 && j < h - 1) { add(q, q + w + 1, 0.6); add(q + 1, q + w, 0.6); } if (i < w - 2) add(q, q + 2, s); if (j < h - 2) add(q, q + 2 * w, s); }
    this.links = Uint16Array.from(L); this.ks = Float32Array.from(K); this.lens = new Float32Array(K.length); const r = this.rest; for (let k = 0; k < K.length; k++) { const a = L[k * 2] * 3, b = L[k * 2 + 1] * 3; this.lens[k] = Math.hypot(r[a] - r[b], r[a + 1] - r[b + 1], r[a + 2] - r[b + 2]); }
  }
}
const W = new THREE.Vector3();
/** rest point q, relative to its bone, put where matrix e says */
function hang(r: Float32Array, q: number, bx: number, by: number, bz: number, e: ArrayLike<number>, out: Float32Array): void { const x = r[q] - bx, y = r[q + 1] - by, z = r[q + 2] - bz; out[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; out[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; out[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
function carry(a: Float32Array, n: number, e: ArrayLike<number>): void { for (let q = 0; q < n * 3; q += 3) { const x = a[q], y = a[q + 1], z = a[q + 2]; a[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
export class ClothMesh {
  readonly geometry = new THREE.BufferGeometry(); private sheets: Sheet[]; private pos: THREE.BufferAttribute; private nrm: THREE.BufferAttribute; private live = false; private N: Float32Array; private t = 0; private gx: Float32Array; private gy: Float32Array; private gz: Float32Array;
  constructor(readonly rig: Rig, defs: SheetDef[], readonly balls: Ball[]) {
    this.sheets = defs.map((d) => new Sheet(d, rig)); const col: number[] = [], tex: number[] = [], uv: number[] = [], mat: number[] = [], idx: number[] = []; let base = 0, mx = 0; const c = new THREE.Color();
    defs.forEach((d, si) => {
      const { w, h } = d, n = w * h; mx = Math.max(mx, n); c.set(d.color); const ts = d.tex ?? 1, R = this.sheets[si].rest, mid = Math.floor(h * 0.6) * w; let sw = 0, sl = 0; for (let i = 1; i < w; i++) sw += Math.hypot(R[(mid + i) * 3] - R[(mid + i - 1) * 3], R[(mid + i) * 3 + 1] - R[(mid + i - 1) * 3 + 1], R[(mid + i) * 3 + 2] - R[(mid + i - 1) * 3 + 2]); for (let j = 1; j < h; j++) sl += Math.hypot(R[j * w * 3] - R[(j - 1) * w * 3], R[j * w * 3 + 1] - R[(j - 1) * w * 3 + 1], R[j * w * 3 + 2] - R[(j - 1) * w * 3 + 2]);
      const push = (i: number, j: number, ao: number): void => { const u = i / (w - 1), v = j / (h - 1), _ = 0; void _; col.push(c.r, c.g, c.b); tex.push((u - 0.5) * sw * ts + si * 3.1, v * sl * ts, si * 1.7); const t = d.uv ? d.uv(u, v) : [-1, -1]; uv.push(t[0], t[1]); mat.push(d.mat + (d.tint ? 64 : 0), d.wear ?? 0.4, d.cell ?? -1, ao); };
      for (let s = 0; s < 2; s++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) push(i, j, s ? 0.62 : 0.85 + 0.15 * (j / (h - 1)));
      for (let s = 0; s < 2; s++) for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = base + s * n + j * w + i; if (!s) idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); else idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
      const loop = rim(w, h); const rb = base + 2 * n; for (const q of loop) { push(q % w, Math.floor(q / w), 0.95); push(q % w, Math.floor(q / w), 0.95); }
      for (let k = 0; k < loop.length; k++) { const a = rb + k * 2, b = rb + ((k + 1) % loop.length) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      base += 2 * n + loop.length * 2;
    });
    const g = this.geometry; this.pos = new THREE.BufferAttribute(new Float32Array(base * 3), 3).setUsage(THREE.DynamicDrawUsage); this.nrm = new THREE.BufferAttribute(new Float32Array(base * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nrm); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aTex', new THREE.Float32BufferAttribute(tex, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 4)); g.setAttribute('aBone', new THREE.Float32BufferAttribute(new Float32Array(base * 3), 3)); g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 3); this.N = new Float32Array(mx * 3); this.gx = new Float32Array(mx); this.gy = new Float32Array(mx); this.gz = new Float32Array(mx); this.write();
  }
  /** gravity & wind are given in figure space */
  update(dt: number, frame: FrameDelta, down: THREE.Vector3, wind: THREE.Vector3): void {
    this.t += dt; const steps = dt > 0.022 ? 3 : 2, h = Math.min(dt, 0.05) / steps, rig = this.rig;
    for (const s of this.sheets) {
      const { w, h: rows, damp = 2.2, grav = 7, drag = 1 } = s.d, n = w * rows, pin = (s.d.pinRows ?? 1) * w, B = rig.world[s.boneI], bx = rig.rest[s.boneI * 3], by = rig.rest[s.boneI * 3 + 1], bz = rig.rest[s.boneI * 3 + 2], p = s.p, o = s.o;
      const rest = s.rest, B0 = B.elements;
      if (!this.live || frame.teleport) for (let i = 0; i < n; i++) { hang(rest, i * 3, bx, by, bz, B0, p); const q = i * 3; o[q] = p[q]; o[q + 1] = p[q + 1]; o[q + 2] = p[q + 2]; }
      else { carry(p, n, frame.m.elements); carry(o, n, frame.m.elements); }
      // the wind breathes slowly: once per frame is enough
      const X = this.gx, Y = this.gy, Z = this.gz, gx = down.x * grav, gy = down.y * grav, gz = down.z * grav, k = h * h, f = Math.exp(-damp * h);
      for (let i = pin; i < n; i++) { const c = i % w, r = (i - c) / w, g = (0.55 + 0.45 * Math.sin(this.t * 3.1 + c * 0.7 + r * 0.5) * Math.sin(this.t * 1.7 + c * 0.3)) * drag * (r / (rows - 1)); X[i] = (gx + wind.x * g) * k; Y[i] = (gy + wind.y * g) * k; Z[i] = (gz + wind.z * g) * k; }
      for (let st = 0; st < steps; st++) {
        for (let i = 0; i < pin; i++) { const q = i * 3; hang(rest, q, bx, by, bz, B0, p); o[q] = p[q]; o[q + 1] = p[q + 1]; o[q + 2] = p[q + 2]; }
        for (let i = pin; i < n; i++) {
          const q = i * 3, x = p[q], y = p[q + 1], z = p[q + 2]; let u = (x - o[q]) * f, v = (y - o[q + 1]) * f, t = (z - o[q + 2]) * f;
          u = u > 0.12 ? 0.12 : u < -0.12 ? -0.12 : u; v = v > 0.12 ? 0.12 : v < -0.12 ? -0.12 : v; t = t > 0.12 ? 0.12 : t < -0.12 ? -0.12 : t;
          p[q] = x + u + X[i]; p[q + 1] = y + v + Y[i]; p[q + 2] = z + t + Z[i]; o[q] = x; o[q + 1] = y; o[q + 2] = z;
        }
        const L = s.links, R = s.lens, K = s.ks;
        for (let it = 0; it < 4; it++) for (let k = 0; k < R.length; k++) {
          const a = L[k * 2], b = L[k * 2 + 1], A = a * 3, C = b * 3, dx = p[C] - p[A], dy = p[C + 1] - p[A + 1], dz = p[C + 2] - p[A + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, pa = a < pin, pb = b < pin; if (pa && pb) continue;
          const g = ((l - R[k]) / l) * K[k] * (pa || pb ? 1 : 0.5); if (!pa) { p[A] += dx * g; p[A + 1] += dy * g; p[A + 2] += dz * g; } if (!pb) { p[C] -= dx * g; p[C + 1] -= dy * g; p[C + 2] -= dz * g; }
        }
        for (const c of this.balls) { W.copy(c.at).applyMatrix4(rig.world[c.bone]); const r = c.r + s.d.thick; for (let i = pin; i < n; i++) { const q = i * 3, dx = p[q] - W.x, dy = p[q + 1] - W.y, dz = p[q + 2] - W.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-6, m = r / d; p[q] = W.x + dx * m; p[q + 1] = W.y + dy * m; p[q + 2] = W.z + dz * m; o[q] += (p[q] - o[q]) * 0.3; o[q + 1] += (p[q + 1] - o[q + 1]) * 0.3; o[q + 2] += (p[q + 2] - o[q + 2]) * 0.3; } } }
        if (down.y < -0.9) for (let i = pin; i < n; i++) if (p[i * 3 + 1] < 0.02) p[i * 3 + 1] = 0.02;
      }
    }
    this.live = true; this.write();
  }
  private write(): void {
    const P = this.pos.array as Float32Array, M = this.nrm.array as Float32Array, N = this.N; let b = 0;
    for (const s of this.sheets) {
      const { w, h, thick } = s.d, n = w * h, p = s.p, th = thick / 2;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const l = (j * w + Math.max(0, i - 1)) * 3, r = (j * w + Math.min(w - 1, i + 1)) * 3, u = (Math.max(0, j - 1) * w + i) * 3, d = (Math.min(h - 1, j + 1) * w + i) * 3;
        const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const m = Math.sqrt(x * x + y * y + z * z) || 1; x /= m; y /= m; z /= m;
        const q = (j * w + i) * 3; N[q] = x; N[q + 1] = y; N[q + 2] = z;
        for (let a = 0; a < 3; a++) { const nn = a === 0 ? x : a === 1 ? y : z; P[b * 3 + q + a] = p[q + a] + nn * th; M[b * 3 + q + a] = nn; P[(b + n) * 3 + q + a] = p[q + a] - nn * th; M[(b + n) * 3 + q + a] = -nn; }
      }
      const lp = rim(w, h); let k = (b + 2 * n) * 3;
      for (const q of lp) {
        const i = q % w, j = Math.floor(q / w), c = q * 3, inn = (Math.min(h - 2, Math.max(1, j)) * w + Math.min(w - 2, Math.max(1, i))) * 3; let x = p[c] - p[inn], y = p[c + 1] - p[inn + 1], z = p[c + 2] - p[inn + 2]; const m = Math.sqrt(x * x + y * y + z * z) || 1; x /= m; y /= m; z /= m;
        for (let sd = 1; sd >= -1; sd -= 2) { for (let a = 0; a < 3; a++) { const nn = N[c + a] * sd, e = a === 0 ? x : a === 1 ? y : z; P[k + a] = p[c + a] + nn * th + 0; M[k + a] = nn * 0.35 + e * 0.93; } k += 3; }
      }
      b += 2 * n + lp.length * 2;
    }
    this.pos.needsUpdate = this.nrm.needsUpdate = true;
  }
}
const rims = new Map<number, number[]>();
/** boundary indices, counter-clockwise seen from the front */
function rim(w: number, h: number): number[] { const k = w * 1000 + h; let r = rims.get(k); if (!r) { r = []; for (let j = 0; j < h - 1; j++) r.push(j * w); for (let i = 0; i < w - 1; i++) r.push((h - 1) * w + i); for (let j = h - 1; j > 0; j--) r.push(j * w + w - 1); for (let i = w - 1; i > 0; i--) r.push(i); rims.set(k, r); } return r; }
