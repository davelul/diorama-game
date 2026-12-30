/** Small sculpting toolkit for plants: tubes, leaf cards, blades, blobs — everything ends up in one vertex format drawn by the single flora material. */
import * as THREE from 'three';
import type { Rng } from '@/core/rng';
import { clamp01 } from '@/core/math';
import type { SprayName } from './sprays';
import type { LayerName } from '../terrain/layers';

export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mixV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rotAxis = (v: V3, k: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
export const anyPerp = (d: V3): V3 => norm(Math.abs(d[1]) < 0.9 ? cross(d, [0, 1, 0]) : cross(d, [1, 0, 0]));
export const randDir = (r: Rng): V3 => { const z = r.range(-1, 1), a = r.range(0, Math.PI * 2), q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, z, Math.sin(a) * q]; };
const tmp = new THREE.Color();
/** hex/CSS colour → linear rgb */
export const rgb = (c: THREE.ColorRepresentation): V3 => { tmp.set(c); return [tmp.r, tmp.g, tmp.b]; };

/** kinds in the vertex stream */
export const KIND = { PLAIN: 0, SPRAY: 1, BARK: 2 } as const;
export type Tex = { spray: SprayName } | { bark: LayerName; size: number } | null;
/** Collected textures are resolved to array layers by the flora material when the sculpt is built. */
export class Sculpt {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; f: number[] = []; g: number[] = []; idx: number[] = [];
  /** current brush state */
  tint: V3 = [0.5, 0.5, 0.5]; ao = 1; /** height above which the trunk starts to sway and by how much at `swayTop` */ swayTop = 1; swayAmt = 0; /** branch sway weight (units), its phase, leaf flutter (units), light transmission 0..1 */ branch = 0; phase = 0; flutter = 0; trans = 0; rough = 0.8; snow = 1;
  private tex: Tex = null; private texId = 0; readonly texes: Tex[] = [null];
  use(t: Tex): this { this.tex = t; const k = JSON.stringify(t); let i = this.texes.findIndex((q) => JSON.stringify(q) === k); if (i < 0) { i = this.texes.length; this.texes.push(t); } this.texId = i; return this; }
  get count(): number { return this.p.length / 3; }
  get tris(): number { return this.idx.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, w = 0, ao = this.ao, tint = this.tint, branchK = 1): number {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); this.c.push(tint[0], tint[1], tint[2], ao);
    const t = clamp01(y / this.swayTop); this.f.push(this.texId, this.swayAmt * t * t, this.phase, this.branch * branchK); this.g.push(this.trans, this.flutter * branchK, this.rough, this.snow); return this.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number): void { this.idx.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number): void { this.idx.push(a, b, c, a, c, d); }
  /** Swept tube. r(t) radius, lump = irregularity 0..1, flare multiplies the radius at the base (roots). uv in units / texture size. */
  tube(path: V3[], r: (t: number) => number, o: { sides?: number; cap?: boolean; lump?: number; lobes?: number; lobeAmt?: (t: number) => number; rng?: Rng; aoFn?: (t: number, a: number) => number; tintFn?: (t: number, a: number) => V3; branchFn?: (t: number) => number; uOff?: number; vScale?: number; seam?: number } = {}): void {
    const S = o.sides ?? 8, n = path.length; const size = this.tex && 'bark' in this.tex ? this.tex.size : 1; let T = norm(sub(path[1], path[0])); let U = anyPerp(T); let L = 0; const ph = o.rng ? o.rng.range(0, 6.28) : 0; const rMean = r(0.3); const rep = Math.max(1, Math.round((2 * Math.PI * rMean) / size)); let prev = -1; const uo = o.uOff ?? 0;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1); const d = norm(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])); const ax = cross(T, d), al = len(ax); if (al > 1e-5) U = rotAxis(U, norm(ax), Math.asin(Math.min(1, al))); T = d; U = norm(sub(U, [T[0] * dot(U, T), T[1] * dot(U, T), T[2] * dot(U, T)])); const V = cross(T, U); if (i) L += len(sub(path[i], path[i - 1])); const R = r(t), dr = (r(Math.min(1, t + 0.02)) - r(Math.max(0, t - 0.02))) / 0.04 / Math.max(0.01, len(sub(path[n - 1], path[0]))); const row = this.count;
      for (let k = 0; k <= S; k++) { const a = (k / S) * Math.PI * 2; let q = 1; if (o.lump) q += o.lump * (0.5 * Math.sin(a * 2 + ph + t * 5) + 0.35 * Math.sin(a * 3 - ph * 2 + t * 9) + 0.25 * Math.sin(a * 5 + t * 17 + ph)); let sl = 0; if (o.lobes) { const am = o.lobeAmt ? o.lobeAmt(t) : 0.3; q += am * (Math.pow(0.5 + 0.5 * Math.cos(a * o.lobes + ph), 1.5) - 0.3); sl = am * 0.9 * Math.sin(a * o.lobes + ph) * o.lobes * 0.35; } const c = Math.cos(a), s = Math.sin(a); const N: V3 = norm([U[0] * (c - s * sl) + V[0] * (s + c * sl) - T[0] * dr, U[1] * (c - s * sl) + V[1] * (s + c * sl) - T[1] * dr, U[2] * (c - s * sl) + V[2] * (s + c * sl) - T[2] * dr]); const x = path[i][0] + (U[0] * c + V[0] * s) * R * q, y = path[i][1] + (U[1] * c + V[1] * s) * R * q, z = path[i][2] + (U[2] * c + V[2] * s) * R * q; this.v(x, y, z, N[0], N[1], N[2], (k / S) * rep + uo, (L / size) * (o.vScale ?? 1), (o.aoFn ? o.aoFn(t, a) : 1) * this.ao, o.tintFn ? o.tintFn(t, a) : this.tint, o.branchFn ? o.branchFn(t) : 1); }
      if (prev >= 0) for (let k = 0; k < S; k++) this.quad(prev + k, prev + k + 1, row + k + 1, row + k); prev = row;
    }
    if (o.cap) { const e = path[n - 1], c0 = this.v(e[0], e[1], e[2], T[0], T[1], T[2]); for (let k = 0; k < S; k++) this.tri(prev + k, prev + k + 1, c0); }
  }
  /**
   * Leaf card: grows from `base` along `dir`, facing `up`. bend = droop (rad over its length), fold = roof angle across, segs along.
   * `nrm(p)` returns the shading normal at a point so whole crowns shade like soft volumes.
   */
  card(base: V3, dir: V3, up: V3, w: number, l: number, o: { bend?: number; fold?: number; segs?: number; nrm?: (p: V3) => V3; aoFn?: (p: V3, t: number) => number; tint?: V3; u0?: number; u1?: number; v0?: number; v1?: number; taper?: number; branch0?: number; tint1?: V3; /** >0 puts the bend near the base (willow, weeping things) */ bendPow?: number } = {}): void {
    let d = norm(dir); const side = norm(cross(d, up)); let u = norm(cross(side, d)); const segs = o.segs ?? 1, bw = (i: number): number => Math.pow(1 - i / segs, o.bendPow ?? 0); let bs = 0; for (let i = 0; i < segs; i++) bs += bw(i); const fold = o.fold ?? 0, cols = fold ? 2 : 1, tint = o.tint ?? this.tint; let p: V3 = base; let prev = -1; const u0 = o.u0 ?? 0, u1 = o.u1 ?? 1, v0 = o.v0 ?? 0, v1 = o.v1 ?? 1;
    for (let i = 0; i <= segs; i++) { const t = i / segs, row = this.count, hw = w * 0.5 * (1 - (o.taper ?? 0) * t), tn = o.tint1 ? mixV(tint, o.tint1, t) : tint; for (let c = 0; c <= cols; c++) { const s = (c / cols) * 2 - 1, dz = -Math.abs(s) * fold * hw; const q: V3 = [p[0] + side[0] * s * hw + u[0] * dz, p[1] + side[1] * s * hw + u[1] * dz, p[2] + side[2] * s * hw + u[2] * dz]; const N = o.nrm ? o.nrm(q) : norm([u[0] + side[0] * s * fold, u[1] + side[1] * s * fold, u[2] + side[2] * s * fold]); this.v(q[0], q[1], q[2], N[0], N[1], N[2], u0 + (u1 - u0) * (c / cols), v0 + (v1 - v0) * t, o.aoFn ? o.aoFn(q, t) : this.ao, tn, (o.branch0 ?? 0.4) + (1 - (o.branch0 ?? 0.4)) * t); }
      if (prev >= 0) for (let c = 0; c < cols; c++) this.quad(prev + c, prev + c + 1, row + c + 1, row + c); prev = row; if (i < segs) { const a = (-(o.bend ?? 0) * bw(i)) / bs; const d2 = rotAxis(d, side, a); p = add(p, norm(add(d, d2)), l / segs); d = d2; u = norm(cross(side, d)); } }
  }
  /** Closed ellipsoid-like blob with noise; for fruit, cushions, coral heads, snow caps, stones in plants */
  blob(c: V3, r: V3, o: { seg?: number; rings?: number; lump?: number; rng?: Rng; y0?: number; y1?: number; tintFn?: (n: V3) => V3; aoFn?: (n: V3) => number; tip?: number; ribs?: number; ribAmt?: number; uvK?: number } = {}): void {
    const S = o.seg ?? 10, R = o.rings ?? 6, a0 = o.y0 ?? 0, a1 = o.y1 ?? 1, ph = o.rng ? o.rng.range(0, 6.28) : 0; const f = (th: number, a: number): V3 => { const s = Math.sin(th), y = Math.cos(th); let q = 1 + (o.lump ?? 0) * (Math.sin(a * 2 + ph + th * 2) * 0.5 + Math.sin(a * 3 - ph + th * 5) * 0.4 * s) ; if (o.ribs) q *= 1 - (o.ribAmt ?? 0.12) * s * (1 - Math.pow(Math.abs(Math.sin((a * o.ribs) / 2)), 0.6)); let yy = y; if (o.tip) yy = y > 0 ? Math.pow(y, 1 - o.tip * 0.5) * (1 + o.tip * y * y) : y; return [Math.cos(a) * s * q * r[0], yy * (o.ribs ? 1 : q) * r[1], Math.sin(a) * s * q * r[2]]; };
    const st = this.count; for (let i = 0; i <= R; i++) { const th = Math.PI * (a0 + (a1 - a0) * (i / R)); for (let k = 0; k <= S; k++) { const a = (k / S) * Math.PI * 2, e = 0.03; const p = f(th, a), pa = sub(f(th, a + e), f(th, a - e)), pt = sub(f(Math.min(Math.PI - 1e-3, th + e), a), f(Math.max(1e-3, th - e), a)); let N = cross(pa, pt); if (len(N) < 1e-7) N = [0, Math.cos(th), 0]; N = norm(N); if (dot(N, [p[0] / r[0], p[1] / r[1], p[2] / r[2]]) < 0) N = [-N[0], -N[1], -N[2]]; this.v(c[0] + p[0], c[1] + p[1], c[2] + p[2], N[0], N[1], N[2], (k / S) * (o.uvK ?? 1), (i / R) * (o.uvK ?? 1), (o.aoFn ? o.aoFn(N) : 1) * this.ao, o.tintFn ? o.tintFn(N) : this.tint); } }
    for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) { const a = st + i * (S + 1) + k, b = a + S + 1; if (i > 0 || a0 > 0) this.tri(a, b + 1, a + 1); if (i < R - 1 || a1 < 1) this.tri(a, b, b + 1); }
  }
  /** Curved solid leaf/petal surface with a midrib fold (no texture): for flowers, lily pads, agaves, big leaves up close */
  petal(base: V3, dir: V3, up: V3, l: number, w: number, o: { cup?: number; bend?: number; segs?: number; shape?: number; tipTint?: V3; notch?: number; thick?: number } = {}): void {
    let d = norm(dir); const side = norm(cross(d, up)); let u = norm(cross(side, d)); const segs = o.segs ?? 3, cup = o.cup ?? 0.25; let p = base, prev = -1; const tt = o.tipTint ?? this.tint, sh = o.shape ?? 0.5;
    for (let i = 0; i <= segs; i++) { const t = i / segs, hw = w * 0.5 * Math.max(0.0, Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.06 + Math.pow(t, sh) * 0.93)), 0.7)), row = this.count, tint = mixV(this.tint, tt, t); for (let c = 0; c <= 2; c++) { const s = c - 1, rise = Math.abs(s) * cup * hw * 2 - (o.notch && c === 1 && i === segs ? 0 : 0); const q: V3 = [p[0] + side[0] * s * hw + u[0] * rise, p[1] + side[1] * s * hw + u[1] * rise, p[2] + side[2] * s * hw + u[2] * rise]; const N = norm([u[0] - side[0] * s * cup * 1.2, u[1] - side[1] * s * cup * 1.2, u[2] - side[2] * s * cup * 1.2]); this.v(q[0], q[1], q[2], N[0], N[1], N[2], c / 2, t, this.ao * (0.62 + 0.38 * t), tint, t); } if (prev >= 0) for (let c = 0; c < 2; c++) this.quad(prev + c, prev + c + 1, row + c + 1, row + c); prev = row; if (i < segs) { const a = -(o.bend ?? 0) / segs, d2 = rotAxis(d, side, a); p = add(p, norm(add(d, d2)), l / segs); d = d2; u = norm(cross(side, d)); } }
  }
  /** multiply/transform all vertices from index `from` (local modelling helper) */
  move(from: number, fn: (p: V3) => V3, rotN?: (n: V3) => V3): void { for (let i = from; i < this.count; i++) { const q = fn([this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]); this.p[i * 3] = q[0]; this.p[i * 3 + 1] = q[1]; this.p[i * 3 + 2] = q[2]; if (rotN) { const m = rotN([this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]]); this.n[i * 3] = m[0]; this.n[i * 3 + 1] = m[1]; this.n[i * 3 + 2] = m[2]; } } }
  /** Pack. `resolve` maps a texture to [kind, array layer]. */
  build(resolve: (t: Tex) => [number, number]): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), N = this.count, lut = this.texes.map(resolve); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); const n8 = new Int8Array(N * 4); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) n8[i * 4 + k] = Math.max(-127, Math.min(127, Math.round(this.n[i * 3 + k] * 127))); g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    const c8 = new Uint8Array(N * 4), g8 = new Uint8Array(N * 4), f = new Float32Array(N * 4); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) c8[i * 4 + k] = Math.min(255, Math.round(Math.sqrt(Math.max(0, this.c[i * 4 + k])) * 255)); c8[i * 4 + 3] = clamp01(this.c[i * 4 + 3]) * 255; const [kd, ly] = lut[this.f[i * 4]]; f[i * 4] = kd * 64 + ly; f[i * 4 + 1] = this.f[i * 4 + 1]; f[i * 4 + 2] = this.f[i * 4 + 2]; f[i * 4 + 3] = this.f[i * 4 + 3]; g8[i * 4] = clamp01(this.g[i * 4]) * 255; g8[i * 4 + 1] = clamp01(this.g[i * 4 + 1] * 4) * 255; g8[i * 4 + 2] = clamp01(this.g[i * 4 + 2]) * 255; g8[i * 4 + 3] = clamp01(this.g[i * 4 + 3]) * 255; }
    g.setAttribute('aCol', new THREE.BufferAttribute(c8, 4, true)); g.setAttribute('aF', new THREE.BufferAttribute(f, 4)); g.setAttribute('aG', new THREE.BufferAttribute(g8, 4, true)); g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
