/**
 * Small sculpting toolkit for plants. Everything ends up in one vertex format drawn by the single flora material:
 * tubes, blades and blobs are plain or bark, `card` lays a drawn spray where you say, `crown` makes painted foliage: lumpy opaque clumps with leaf clusters along their silhouette.
 */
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

/** kinds in the vertex stream. HULL = opaque clump of a crown with leaf strokes, LEAF = leaf cluster that turns to the viewer and stands out along the clump's silhouette */
export const KIND = { PLAIN: 0, SPRAY: 1, BARK: 2, HULL: 3, LEAF: 4 } as const;
export type Tex = { spray: SprayName } | { bark: LayerName; size: number } | { mass: SprayName } | { leaf: SprayName } | null;
/** One clump of a crown: centre and radii. `lump` 0..1 irregular, `flat` 0..1 how much its underside is pressed in */
export interface Puff { c: V3; r: V3; lump?: number; flat?: number; /** 0 round … 1 a box with soft edges (clipped hedges) */ box?: number; /** body colour, sunlit colour */ leaf?: V3; sun?: V3 }
export interface CrownOpts {
  /** drawn leaf cluster at the edge, and the strokes inside */ spray: SprayName; mass?: SprayName;
  /** size of a leaf cluster in units */ size: number;
  /** cells along one side of the biggest clumps (4 fine … 2 coarse); smaller ones get fewer by themselves */ cells?: number;
  /** leaf clusters per clump-sized piece of surface; 1 = the edge just closes */ dense?: number;
  /** the crown as one big shape: its shading is mixed in with `whole` 0..1 */ centre?: V3; radius?: V3; whole?: number;
  /** clusters hang (-1) … stand up (+1) */ hang?: number;
  /** share of its size a cluster keeps when it faces the viewer */ inner?: number;
  /** body and sunlit colour */ leaf: V3; sun: V3; /** colour of the parts that hang in the crown's own shade, share 0..1 */ deep?: number;
  flutter?: number; trans?: number; /** nothing is built below this height */ ground?: number; /** units per tile of strokes */ grain?: number; /** clusters on the underside too */ under?: number;
  /** branch sway by distance from this point */ hub?: V3; sway?: number;
}
/** a drawn mark on a crown never repeats from one clump to the next */
const cube: [V3, V3, V3][] = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
const lerp1 = (a: number, b: number, t: number): number => a + (b - a) * t;
const st = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Collected textures are resolved to array layers by the flora material when the sculpt is built. */
export class Sculpt {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; f: number[] = []; g: number[] = []; idx: number[] = [];
  /** crown only: outward direction and size of leaf clusters, sunlit colour (sparse: from vertex → 4 / 3 numbers); triangles of clumps, of leaf clusters, and of the simple stand-ins that cast the shadow */
  private l = new Map<number, [number, number, number, number]>(); private c2 = new Map<number, V3>(); private hull: number[] = []; private leaves: number[] = []; private stand: number[] = [];
  /** current brush state */
  tint: V3 = [0.5, 0.5, 0.5]; ao = 1; /** height above which the trunk starts to sway and by how much at `swayTop` */ swayTop = 1; swayAmt = 0; /** branch sway weight (units), its phase, leaf flutter (units), light transmission 0..1 */ branch = 0; phase = 0; flutter = 0; trans = 0; rough = 0.8; snow = 1; /** colour where the sun hits squarely, for solid shapes and sprays; crowns bring their own */ sun: V3 | null = null; /** leaf clusters of crowns and tiers are drawn this much larger: a plant set at half its size keeps leaves one can see */ grow = 1;
  private tex: Tex = null; private texId = 0; readonly texes: Tex[] = [null];
  use(t: Tex): this { this.tex = t; const k = JSON.stringify(t); let i = this.texes.findIndex((q) => JSON.stringify(q) === k); if (i < 0) { i = this.texes.length; this.texes.push(t); } this.texId = i; return this; }
  get count(): number { return this.p.length / 3; }
  get tris(): number { return (this.idx.length + this.hull.length + this.leaves.length) / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, w = 0, ao = this.ao, tint = this.tint, branchK = 1): number {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); this.c.push(tint[0], tint[1], tint[2], ao);
    const t = clamp01(y / this.swayTop); this.f.push(this.texId, this.swayAmt * t * t, this.phase, this.branch * branchK); this.g.push(this.trans, this.flutter * branchK, this.rough, this.snow); const i = this.p.length / 3 - 1; if (this.sun) this.c2.set(i, this.sun); return i;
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
  /** Narrow blade, two vertices wide: grass, reeds, stalks. 2 triangles per segment */
  blade(base: V3, dir: V3, up: V3, l: number, w: number, o: { bend?: number; segs?: number; tipTint?: V3; tip?: number; wide?: number } = {}): void {
    let d = norm(dir); const side = norm(cross(d, up)), segs = o.segs ?? 3, tt = o.tipTint ?? this.tint; let p = base, a = -1, b = -1;
    for (let i = 0; i <= segs; i++) { const t = i / segs, m = o.wide ?? 0.35, hw = w * 0.5 * (t < m ? lerp1(0.65, 1, t / m) : lerp1(1, o.tip ?? 0.06, Math.pow((t - m) / (1 - m), 1.4))), u = norm(cross(side, d)), c = mixV(this.tint, tt, t), k = this.ao * (0.55 + 0.45 * Math.min(1, t * 2.5)), q0 = add(p, side, -hw), q1 = add(p, side, hw), i0 = this.v(q0[0], q0[1], q0[2], u[0] - side[0] * 0.5, u[1] - side[1] * 0.5, u[2] - side[2] * 0.5, 0, t, k, c, t), i1 = this.v(q1[0], q1[1], q1[2], u[0] + side[0] * 0.5, u[1] + side[1] * 0.5, u[2] + side[2] * 0.5, 1, t, k, c, t); if (a >= 0) this.quad(a, b, i1, i0); a = i0; b = i1; if (i < segs) { const d2 = rotAxis(d, side, -(o.bend ?? 0) / segs); p = add(p, norm(add(d, d2)), l / segs); d = d2; } }
  }
  /** A flower drawn with few strokes: a ring of flat petals. `open` = angle above the flower's plane, `blunt` 0 pointed … 1 square, `at` = where a petal is widest. 2–3 triangles a petal */
  bloom(r: Rng, p: V3, n: V3, o: { n: number; l: number; w: number; open?: number; blunt?: number; at?: number; tip?: V3; a0?: number; jit?: number; ao?: number; off?: number }): void {
    const u = anyPerp(n), a0 = o.a0 ?? r.next() * 6.283, op0 = o.open ?? 0.2, bl = o.blunt ?? 0, at = o.at ?? 0.6, tt = o.tip ?? this.tint; for (let i = 0; i < o.n; i++) {
      const e = rotAxis(u, n, a0 + (i / o.n) * 6.283 + (r.next() - 0.5) * (o.jit ?? 0.12)), op = op0 + (r.next() - 0.5) * (o.jit ?? 0.12), d = norm(add([e[0] * Math.cos(op), e[1] * Math.cos(op), e[2] * Math.cos(op)], n, Math.sin(op))), sd = cross(n, e), N = norm(add([n[0], n[1], n[2]], e, -0.30 * Math.sin(op) + (i % 2 ? 0.10 : -0.04))), l = o.l * (0.93 + 0.14 * r.next()), b0 = add(p, d, o.off ?? 0), V = (t: number, s: number, ao: number): number => { const q = add(add(b0, d, l * t), sd, s * o.w * 0.5); return this.v(q[0], q[1], q[2], N[0], N[1], N[2], 0.5 + s * 0.5, t, ao, mixV(this.tint, tt, t)); };
      const b = V(0, 0, o.ao ?? 0.8), x = V(at, -1, 1), y = V(at, 1, 1); if (bl > 0.01) { const c = V(1, -bl, 1), e2 = V(1, bl, 1); this.tri(b, x, y); this.quad(x, c, e2, y); } else { const c = V(1, 0, 1); this.tri(b, x, y); this.tri(x, c, y); } }
  }
  /** Shallow dish: a fan of triangles from its middle to an edge that may wave (poppies, eyes of flowers, spots, caps from below). `depth` > 0 = the edge stands above the middle */
  dish(p: V3, n: V3, R: number, o: { seg?: number; depth?: number; wave?: number; teeth?: number; tip?: V3; ao?: number; a0?: number; rx?: number } = {}): void {
    const S = o.seg ?? 6, u = anyPerp(n), w = cross(n, u), dp = o.depth ?? 0, c0 = this.v(p[0], p[1], p[2], n[0], n[1], n[2], 0.5, 0.5, o.ao ?? 1); let pv = -1; for (let k = 0; k <= S; k++) { const a = (o.a0 ?? 0) + (k / S) * 6.283, z = R * (1 + (o.wave ?? 0) * Math.sin(a * (o.teeth ?? 3))), e = norm(add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], w, Math.sin(a))), q = add(add(p, e, z), n, dp * (1 + (o.wave ?? 0) * 2 * Math.cos(a * (o.teeth ?? 3)))), N = norm(add(n, e, -dp / R * 0.6)), v = this.v(q[0], q[1], q[2], N[0], N[1], N[2], 0, 0, 1, o.tip ?? this.tint); if (pv >= 0) this.tri(c0, pv, v); pv = v; }
  }
  /**
   * Painted foliage. Every puff becomes a lumpy opaque shape; pieces hidden inside a neighbour are left out, leaf clusters are strewn evenly over what is left.
   * Shading comes from big round shapes (the clump, mixed with the whole crown), so light and shade stay two or three large areas.
   */
  crown(r: Rng, puffs: Puff[], o: CrownOpts): void {
    if (this.grow !== 1) o = { ...o, size: o.size * this.grow };
    const floor = o.ground ?? -1e9, cells = o.cells ?? 3, whole = o.whole ?? 0.42, mass = o.mass ?? 'mLeaf', grain = o.grain ?? Math.max(0.55, o.size * 2.6), hang = o.hang ?? 0; let lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
    for (const q of puffs) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q.c[k] - q.r[k]); hi[k] = Math.max(hi[k], q.c[k] + q.r[k]); }
    const C = o.centre ?? [(lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * 0.42, (lo[2] + hi[2]) / 2], R = o.radius ?? [Math.max(0.05, (hi[0] - lo[0]) / 2), Math.max(0.05, (hi[1] - lo[1]) / 2), Math.max(0.05, (hi[2] - lo[2]) / 2)];
    const ell = (p: V3, c: V3, q: V3): number => Math.hypot((p[0] - c[0]) / q[0], (p[1] - c[1]) / q[1], (p[2] - c[2]) / q[2]), save = { b: this.branch, p: this.phase, f: this.flutter, t: this.trans, r: this.rough, s: this.snow, c: this.tint, a: this.ao, u: this.sun }; this.sun = null; this.trans = o.trans ?? 0.6; this.rough = 0.9;
    const biggest = Math.max(...puffs.map((q) => q.r[0] + q.r[1] + q.r[2])) / 3, spots: { p: V3; n: V3; g: V3; ao: number; u: Puff; ph: number; br: number }[] = [];
    for (const u of puffs) {
      const ph = r.range(0, 6.28), a1 = r.range(0, 6.28), a2 = r.range(0, 6.28), lump = u.lump ?? 0.16, flat = u.flat ?? 0.25, near = puffs.filter((q) => q !== u && ell(u.c, q.c, [q.r[0] + u.r[0], q.r[1] + u.r[1], q.r[2] + u.r[2]]) < 1);
      const shape = (d: V3): V3 => { const w = 1 + lump * (0.55 * Math.sin(d[0] * 3.1 + d[1] * 2.3 + a1) * Math.sin(d[2] * 3.3 - d[1] * 1.7 + a2) + 0.5 * Math.sin(d[0] * 5.3 - d[2] * 4.7 + a2) * Math.sin(d[1] * 5.1 + a1)); if (u.box) { const q = 2 + u.box * 9, k = w / Math.pow(Math.pow(Math.abs(d[0]), q) + Math.pow(Math.abs(d[1]), q) + Math.pow(Math.abs(d[2]), q), 1 / q); return [u.c[0] + d[0] * u.r[0] * k, u.c[1] + d[1] * u.r[1] * k, u.c[2] + d[2] * u.r[2] * k]; } return [u.c[0] + d[0] * u.r[0] * w, u.c[1] + d[1] * u.r[1] * w * (d[1] < 0 ? 1 - flat * 0.7 : 1), u.c[2] + d[2] * u.r[2] * w]; };
      const inside = (p: V3, k: number): boolean => near.some((q) => ell(p, q.c, q.r) < k); const look = (p: V3, d: V3): { n: V3; ao: number } => {
        const sq = (x: number, e: number): number => Math.sign(x) * Math.pow(Math.abs(x), e), a = u.box ? norm([sq(d[0], 1 + u.box * 6), sq(d[1], 1 + u.box * 6), sq(d[2], 1 + u.box * 6)]) : norm([d[0] / u.r[0], d[1] / u.r[1], d[2] / u.r[2]]), b = norm([(p[0] - C[0]) / R[0], (p[1] - C[1]) / R[1], (p[2] - C[2]) / R[2]]), n = norm([a[0] * (1 - whole) + b[0] * whole, a[1] * (1 - whole) + b[1] * whole + 0.06, a[2] * (1 - whole) + b[2] * whole]); let near1 = 9; for (const q of near) if (q.c[1] + q.r[1] * 0.2 > p[1] - 0.02) near1 = Math.min(near1, ell(p, q.c, q.r));
        const e = ell(p, C, R); return { n, ao: Math.min(1, 0.45 + 0.55 * st(0.92, 1.30, near1)) * (0.50 + 0.50 * st(-0.70, 0.22, d[1])) * (0.72 + 0.28 * st(0.45, 0.95, e)) };
      };
      const mean = (u.r[0] + u.r[1] + u.r[2]) / 3, br = (o.sway ?? 0.05) * (o.hub ? 0.35 + 0.65 * clamp01(len(sub(u.c, o.hub)) / Math.max(0.1, (R[0] + R[2]) / 2)) : 1); this.branch = br; this.phase = ph; this.flutter = 0; this.snow = 1; this.tint = u.leaf ?? o.leaf; const sun = u.sun ?? o.sun;
      const cast = (n: number, into: number[], k: number): void => {
        this.use({ mass }); for (const [N, U, V] of cube) { const at: number[] = [], hid: boolean[] = [], uo = r.next(), vo = r.next(), sz = (Math.abs(U[0]) * u.r[0] + Math.abs(U[1]) * u.r[1] + Math.abs(U[2]) * u.r[2]) * (1.9 / grain), sv = (Math.abs(V[0]) * u.r[0] + Math.abs(V[1]) * u.r[1] + Math.abs(V[2]) * u.r[2]) * (1.9 / grain); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = Math.tan(((i / n) * 2 - 1) * 0.7854), y = Math.tan(((j / n) * 2 - 1) * 0.7854), d = norm([N[0] + U[0] * x + V[0] * y, N[1] + U[1] * x + V[1] * y, N[2] + U[2] * x + V[2] * y]), p = shape(d); if (k !== 1) for (let c = 0; c < 3; c++) p[c] = u.c[c] + (p[c] - u.c[c]) * k; const q = look(p, d); hid.push(inside(p, 0.92) || p[1] < floor); const vi = this.v(p[0], p[1], p[2], q.n[0], q.n[1], q.n[2], uo + (i / n) * sz, vo + (j / n) * sv, q.ao); this.c2.set(vi, sun); at.push(vi); }
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = b + n + 1, d = a + n + 1, t = (x: number, y: number, z: number): void => { if (!(hid[x] && hid[y] && hid[z])) into.push(at[x], at[y], at[z]); }; if ((i + j) % 2) { t(a, b, c); t(a, c, d); } else { t(a, b, d); t(b, c, d); } } }
      };
      const h0 = this.hull.length, cl = Math.max(2, cells - (mean > biggest * 0.80 ? 0 : mean > biggest * 0.45 ? 1 : 2)), few = cl <= 2; cast(cl, this.hull, 1); if (few) for (let i = h0; i < this.hull.length; i++) this.stand.push(this.hull[i]); else cast(2, this.stand, 0.97);
      // leaf clusters, evenly spread (golden spiral), none where a neighbour covers them
      const [rx, ry, rz] = u.r, area = u.box ? 8 * (rx * ry + ry * rz + rz * rx) : 4 * Math.PI * mean * mean, m = o.dense === 0 ? 0 : Math.max(4, Math.round(((o.dense ?? 1) * area) / (o.size * o.size * 0.62)));
      for (let i = 0; i < m; i++) {
        let d: V3; if (u.box) { /* faces by their area, a low-discrepancy grid on each */ const f = ((i + 0.5) * 0.7548777) % 1, g = (i * 0.5698403 + 0.31) % 1, w = [ry * rz, ry * rz, rx * rz, 0, rx * ry, rx * ry], sum = w.reduce((a, b) => a + b); let t = ((i + 0.5) / m) * sum, k = 0; while (k < 5 && t > w[k]) t -= w[k++]; const [N, U, V] = cube[k]; d = norm(add(add(N, U, f * 1.96 - 0.98), V, g * 1.96 - 0.98)); }
        else { const y = 1 - ((i + 0.5) / m) * 2, a = i * 2.39996 + a1, s = Math.sqrt(1 - y * y); d = norm([Math.cos(a) * s + r.range(-0.12, 0.12), y + r.range(-0.12, 0.12), Math.sin(a) * s + r.range(-0.12, 0.12)]); }
        if (d[1] < -0.35 && r.next() > (o.under ?? 0.35)) continue; const p = shape(d); if (p[1] < floor || inside(p, 1.04)) continue; const q = look(p, d); spots.push({ p, n: q.n, g: u.box ? norm([d[0] * Math.abs(d[0]), d[1] * Math.abs(d[1]), d[2] * Math.abs(d[2])]) : norm([d[0] / rx, d[1] / ry, d[2] / rz]), ao: Math.min(1, q.ao * 1.06), u, ph: ph + r.range(-0.5, 0.5), br });
      }
    }
    for (const q of spots) { this.branch = q.br; this.leaf(q.p, q.g, o.spray, o.size * r.range(0.82, 1.22), { n: q.n, ao: q.ao, leaf: q.u.leaf ?? o.leaf, sun: q.u.sun ?? o.sun, hang: hang + r.range(-0.12, 0.12), inner: o.inner ?? 0.62, flutter: o.flutter ?? 0.05, phase: q.ph }); }
    this.branch = save.b; this.phase = save.p; this.flutter = save.f; this.trans = save.t; this.rough = save.r; this.snow = save.s; this.tint = save.c; this.ao = save.a; this.sun = save.u;
  }
  /**
   * One tier of a conifer: a drooping skirt of boughs around the stem. Every bough is a rounded lobe with its own light and shade side and a hanging fringe of needles at its tip.
   * `c` = where it leaves the stem, `R` reach, `drop` how far the tips hang below `c`.
   */
  tier(r: Rng, c: V3, o: { R: number; drop: number; boughs: number; fine?: number; rings?: number; size: number; leaf: V3; sun: V3; spray?: SprayName; mass?: SprayName; sway?: number; dark?: number; gap?: number; lift?: number; cards?: number }): void {
    const L = o.boughs, per = o.fine ?? 2, rings = o.rings ?? 2, n = L * per, off = r.next(), len0: number[] = [], sag: number[] = [], grain = 1.15, dark = o.dark ?? 0.35, gap = o.gap ?? 0.60; for (let i = 0; i < L; i++) { len0.push(r.range(0.84, 1.14)); sag.push(r.range(-0.10, 0.12)); }
    const save = [this.branch, this.phase, this.flutter, this.trans, this.rough, this.snow, this.ao], tint = this.tint, tx = r.range(-0.07, 0.07), tz = r.range(-0.07, 0.07); this.branch = (o.sway ?? 0.05) * o.R; this.phase = r.range(0, 6.28); this.flutter = 0; this.trans = 0.4; this.rough = 0.9; this.snow = 1; this.ao = 1; this.tint = o.leaf;
    const at = (q: number, t: number): { p: V3; n: V3; k: number } => { const w = (((q / per) % L) + L) % L, i = Math.floor(w), f = w - i, a = ((q / per + off) / L) * Math.PI * 2, k = Math.pow(0.5 - 0.5 * Math.cos(f * Math.PI * 2), 0.8), R = o.R * (gap + (1 - gap) * k) * (1 + (len0[i] - 1) * k), e: V3 = [Math.cos(a), 0, Math.sin(a)], y = c[1] - o.drop * Math.pow(t, 1.12) * (1 + sag[i] * k) + o.R * (0.10 * (1 - k) * t + 0.07 * k * Math.sin(Math.PI * Math.min(1, t)) + (o.lift ?? 0.10) * k * st(0.62, 1, t)) + (e[0] * tx + e[2] * tz) * o.R * t, side = (f - 0.5) * 2 * Math.min(1, t * 1.6) * 0.75; return { p: [c[0] + e[0] * R * t, y, c[2] + e[2] * R * t], n: norm([e[0] * 0.80 - e[2] * side * 0.62, 0.55, e[2] * 0.80 + e[0] * side * 0.62]), k }; };
    const skirt = (step: number, rg: number, into: number[], under: boolean): void => {
      this.use({ mass: o.mass ?? 'mNeedle' }); let prev: number[] = []; const w = (Math.PI * 2 * o.R) / grain, h = Math.hypot(o.R, o.drop) / grain, u0 = r.next(); const m = n / step; for (let j = 0; j <= rg; j++) { const t = 0.06 + 0.94 * (j / rg), row: number[] = []; for (let i = 0; i <= m; i++) { const q = at(i * step, t), v = this.v(q.p[0], q.p[1], q.p[2], q.n[0], q.n[1], q.n[2], u0 + (i / m) * w, -t * h, (dark + (1 - dark) * st(0.18, 0.80, t)) * (0.74 + 0.26 * Math.max(q.k, 1 - t))); this.c2.set(v, o.sun); row.push(v); } if (j) for (let i = 0; i < m; i++) into.push(prev[i], prev[i + 1], row[i + 1], prev[i], row[i + 1], row[i]); prev = row; }
      if (!under) return; const a: number[] = [], b: number[] = []; for (let i = 0; i <= m; i++) { const q = at(i * step, 1), g: V3 = [q.p[0] - c[0], 0, q.p[2] - c[2]], d = norm([g[0], -0.9 * o.R, g[2]]), v = this.v(q.p[0], q.p[1], q.p[2], d[0], d[1], d[2], u0 + (i / m) * w, 0, 0.55), z = this.v(c[0] + g[0] * 0.22, c[1] - o.drop * 0.60, c[2] + g[2] * 0.22, d[0], d[1], d[2], u0 + (i / m) * w, h * 0.7, 0.2); this.c2.set(v, o.sun); this.c2.set(z, o.sun); a.push(v); b.push(z); } for (let i = 0; i < m; i++) into.push(a[i], b[i], b[i + 1], a[i], b[i + 1], a[i + 1]);
    };
    skirt(1, rings, this.hull, true); skirt(per > 2 ? per / 2 : 1, 1, this.stand, false); const nc = o.cards ?? 1; for (let i = 0; i < L; i++) for (let j = 0; j < nc; j++) { const f = nc === 1 ? 0.5 : j === 0 ? 0.5 : j === 1 ? 0.14 : 0.82, q = at((i + f + r.range(-0.05, 0.05)) * per, 0.90 + 0.06 * (j ? 1 : 0)), e = norm([q.p[0] - c[0], 0, q.p[2] - c[2]]); this.leaf(q.p, norm([e[0], -0.30, e[2]]), o.spray ?? 'fringe', o.size * this.grow * (j ? 0.82 : 1) * r.range(0.9, 1.15), { n: q.n, ao: j ? 0.88 : 1, leaf: o.leaf, sun: o.sun, hang: -0.55, inner: 0.75, flutter: 0.03 }); }
    [this.branch, this.phase, this.flutter, this.trans, this.rough, this.snow, this.ao] = save; this.tint = tint;
  }
  /** One leaf cluster at `p` that turns to the viewer: it stands out along `out` when seen from the side, shrinks to `inner` when it faces the eye, and is gone behind the crown. */
  leaf(p: V3, out: V3, spray: SprayName, size: number, o: { n?: V3; ao?: number; leaf: V3; /** colour at the tip of the cluster */ tip?: V3; sun: V3; hang?: number; inner?: number; flutter?: number; phase?: number }): void {
    this.use({ leaf: spray }); const n = o.n ?? out, sv = [this.snow, this.flutter, this.phase, this.ao]; this.snow = clamp01(0.5 + 0.5 * (o.hang ?? 0)); this.flutter = o.flutter ?? 0.05; this.phase = o.phase ?? this.phase; this.ao = 1; const at: number[] = []; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const i = this.v(p[0], p[1], p[2], n[0], n[1], n[2], u, v, o.ao ?? 1, v && o.tip ? o.tip : o.leaf); this.l.set(i, [out[0], out[1], out[2], Math.min(15.9, size) + 16 * Math.round(clamp01(o.inner ?? 0.62) * 8)]); this.c2.set(i, o.sun); at.push(i); }
    this.leaves.push(at[0], at[1], at[2], at[0], at[2], at[3]); [this.snow, this.flutter, this.phase, this.ao] = sv;
  }
  /** multiply/transform all vertices from index `from` (local modelling helper) */
  move(from: number, fn: (p: V3) => V3, rotN?: (n: V3) => V3): void { for (let i = from; i < this.count; i++) { const q = fn([this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]); this.p[i * 3] = q[0]; this.p[i * 3 + 1] = q[1]; this.p[i * 3 + 2] = q[2]; if (rotN) { const m = rotN([this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]]); this.n[i * 3] = m[0]; this.n[i * 3 + 1] = m[1]; this.n[i * 3 + 2] = m[2]; const q2 = this.l.get(i); if (q2) { const e = rotN([q2[0], q2[1], q2[2]]); this.l.set(i, [e[0], e[1], e[2], q2[3]]); } } } }
  /** Pack. `resolve` maps a texture to [kind, array layer, colour it is multiplied with]. `userData.shadow` = the same plant with simple stand-ins for its clumps: give that to the shadow map. */
  /** `foot`: what grows out of the ground lies in its own shade up to this height (0 = hangs, floats or stands on something) */
  build(resolve: (t: Tex) => [number, number, V3?], foot = 0): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), N = this.count, lut = this.texes.map(resolve); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); const n8 = new Int8Array(N * 4); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) n8[i * 4 + k] = Math.max(-127, Math.min(127, Math.round(this.n[i * 3 + k] * 127))); g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    const root8 = (x: number): number => Math.min(255, Math.round(Math.sqrt(Math.max(0, x)) * 255)), c8 = new Uint8Array(N * 4), g8 = new Uint8Array(N * 4), f = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const [kd, ly, mul] = lut[this.f[i * 4]]; for (let k = 0; k < 3; k++) c8[i * 4 + k] = root8(this.c[i * 4 + k] * (mul ? mul[k] : 1)); const up = foot > 0 ? clamp01(this.p[i * 3 + 1] / foot) : 1; c8[i * 4 + 3] = clamp01(this.c[i * 4 + 3] * (0.48 + 0.52 * up * (2 - up))) * 255; f[i * 4] = kd * 64 + ly; f[i * 4 + 1] = this.f[i * 4 + 1]; f[i * 4 + 2] = this.f[i * 4 + 2]; f[i * 4 + 3] = this.f[i * 4 + 3]; g8[i * 4] = clamp01(this.g[i * 4]) * 255; g8[i * 4 + 1] = clamp01(this.g[i * 4 + 1] * 4) * 255; g8[i * 4 + 2] = clamp01(this.g[i * 4 + 2]) * 255; g8[i * 4 + 3] = clamp01(this.g[i * 4 + 3]) * 255; }
    g.setAttribute('aCol', new THREE.BufferAttribute(c8, 4, true)); g.setAttribute('aF', new THREE.BufferAttribute(f, 4)); g.setAttribute('aG', new THREE.BufferAttribute(g8, 4, true));
    if (this.c2.size) { const s8 = new Uint8Array(N * 4), l4 = new Float32Array(N * 4); for (let i = 0; i < N; i++) s8[i * 4 + 3] = 255; for (const [i, c] of this.c2) { for (let k = 0; k < 3; k++) s8[i * 4 + k] = root8(c[k]); s8[i * 4 + 3] = 0; } for (const [i, q] of this.l) l4.set(q, i * 4); g.setAttribute('aC2', new THREE.BufferAttribute(s8, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(l4, 4)); }
    // solid things first, leaf clusters last: most of them are then hidden before they are drawn
    g.setIndex([...this.idx, ...this.hull, ...this.leaves]); g.computeBoundingSphere(); g.computeBoundingBox(); let big = 0; for (const q of this.l.values()) big = Math.max(big, q[3] % 16); if (big) { g.boundingSphere!.radius += big; g.boundingBox!.expandByScalar(big * 0.8); }
    if (this.hull.length) { const sh = new THREE.BufferGeometry(); for (const k in g.attributes) sh.setAttribute(k, g.attributes[k]); sh.setIndex([...this.idx, ...this.stand, ...this.leaves]); sh.boundingSphere = g.boundingSphere; sh.boundingBox = g.boundingBox; g.userData.shadow = sh; }
    return g;
  }
}
