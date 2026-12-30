/**
 * Mod — the little workshop every contraption is made in.
 * Writes bevelled, smooth-shaded primitives of any material into ONE rigidly skinned vertex buffer (plus one for glass), so a finished
 * tower costs one opaque and at most one glass draw call no matter how many moving parts and materials it has.
 *
 * Conventions: +Y up, +Z front (turret forward). `x,y,z` of box/cyl/lathe is the centre of the BASE. Angles in radians.
 */
import * as THREE from 'three';
import { bevelled, keepRows, sides } from '@/core/detail';
import { Rng } from '@/core/rng';
import type { Surf } from './surf';
import { inkRect, type InkName } from './ink';

export type V3 = [number, number, number];
export type V2 = [number, number];
const TAU = Math.PI * 2;

class Buf {
  n = 0; a: Float32Array;
  constructor(cap = 4096) { this.a = new Float32Array(cap); }
  need(k: number): void { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
}
/** one vertex stream (opaque or glass) */
class Stream {
  /** px py pz | nx ny nz | lx ly lz | r g b ao | kind rough metal p | u v | bone | flutter phase */
  static STRIDE = 22;
  v = new Buf(1 << 16); idx: number[] = [];
  get count(): number { return this.v.n / Stream.STRIDE; }
}
export interface JointDef { name: string; parent: number; rest: THREE.Matrix4; inv: THREE.Matrix4; drop: number; fromY: number }
export interface Anchor { joint: number; pos: THREE.Vector3 }
export interface Opt {
  /** bevel radius */ b?: number; seg?: number; /** which local axis the grain follows */ grain?: 'x' | 'y' | 'z';
  /** printed ink from the atlas */ ink?: InkName; /** flutter weight at (local) position */ flutter?: number;
  taper?: number; taperZ?: number; a0?: number; a1?: number;
}
/** round things need fewer sides than one thinks: smooth normals carry them */
const thrift = (n: number): number => (n > 14 ? 14 + Math.round((n - 14) * 0.7) : n);
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0);

export class Mod {
  readonly solid = new Stream(); readonly glassy = new Stream();
  readonly joints: JointDef[] = []; readonly anchors: Record<string, Anchor> = {};
  readonly rng: Rng;
  private out = this.solid;
  private M = new THREE.Matrix4(); private N = new THREE.Matrix3(); private stack: THREE.Matrix4[] = []; private flip = false;
  private joint = 1;
  private lo: V3 = [0, 0, 0]; private tone = 1; private S!: Surf;
  /** cloth flutter applied to following geometry */
  flutter = 0;
  /** hand-made colour variation between parts */
  vary = 0.05;
  constructor(seed: string) {
    this.rng = new Rng(seed);
    const I = new THREE.Matrix4();
    this.joints.push({ name: '#data', parent: -1, rest: I.clone(), inv: I.clone(), drop: -1, fromY: 0 });
    this.joints.push({ name: 'base', parent: -1, rest: I.clone(), inv: I.clone(), drop: 0, fromY: 0 });
  }
  // ---------------------------------------------------------------- frames
  private refresh(): void { this.N.getNormalMatrix(this.M); this.flip = this.M.determinant() < 0; }
  /** run `f` in a frame moved to p, rotated by r (XYZ euler), scaled by s */
  at(p: V3, f: () => void, r?: V3, s: number | V3 = 1): this {
    this.stack.push(this.M.clone());
    if (r) _q.setFromEuler(_e.set(r[0], r[1], r[2])); else _q.identity();
    if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
    this.M.multiply(_m.compose(_p.set(p[0], p[1], p[2]), _q, _s)); this.refresh();
    f();
    this.M = this.stack.pop()!; this.refresh(); return this;
  }
  /** frame at A whose +Y looks toward B; f gets the length */
  span(a: V3, b: V3, f: (len: number) => void, roll = 0): this {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); d.multiplyScalar(1 / (l || 1));
    this.stack.push(this.M.clone());
    _q.setFromUnitVectors(_Y, d); if (roll) _q.multiply(new THREE.Quaternion().setFromAxisAngle(_Y, roll));
    this.M.multiply(_m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(1, 1, 1))); this.refresh();
    f(l);
    this.M = this.stack.pop()!; this.refresh(); return this;
  }
  /** n copies around Y */
  ring(n: number, r: number, f: (i: number, a: number) => void, a0 = 0): this { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; this.at([Math.sin(a) * r, 0, Math.cos(a) * r], () => f(i, a), [0, a, 0]); } return this; }
  /** A moving part. Geometry made inside `f` (relative to pivot p) is rigidly bound to it. */
  part(name: string, p: V3, f: () => void, r?: V3): this {
    return this.at(p, () => {
      const old = this.joint;
      this.M.decompose(_p, _q, _s); const rest = new THREE.Matrix4().compose(_p, _q, new THREE.Vector3(1, 1, 1));
      this.joints.push({ name, parent: old, rest, inv: rest.clone().invert(), drop: -1, fromY: 0 });
      this.joint = this.joints.length - 1; f(); this.joint = old;
    }, r);
  }
  /** A static group that arrives as one piece in the build-up animation; `order` 0,1,2… , `from` = how far above it falls from */
  drop(order: number, f: () => void, from = 2.4): this {
    const old = this.joint;
    this.M.decompose(_p, _q, _s); const rest = new THREE.Matrix4().compose(_p, _q, new THREE.Vector3(1, 1, 1));
    this.joints.push({ name: 'drop' + this.joints.length, parent: old === 1 ? -1 : old, rest, inv: rest.clone().invert(), drop: order, fromY: from });
    this.joint = this.joints.length - 1; f(); this.joint = old; return this;
  }
  /** remember a point (muzzle, wick, spark ball…) that follows the current part */
  anchor(name: string, x: number, y: number, z: number): this {
    const w = new THREE.Vector3(x, y, z).applyMatrix4(this.M); this.anchors[name] = { joint: this.joint, pos: w.applyMatrix4(this.joints[this.joint].inv) }; return this;
  }
  /** geometry made inside goes to the glass buffer */
  glass(f: () => void): this { const o = this.out; this.out = this.glassy; f(); this.out = o; return this; }

  // ---------------------------------------------------------------- raw emit
  private begin(S: Surf): void {
    this.S = S; const r = this.rng; this.tone = 1 + (r.next() - 0.5) * 2 * this.vary;
    this.lo = S.free ? [r.range(-0.3, 0.3), r.range(0, 7), r.range(-0.3, 0.3)] : [0, S.free === false ? 0 : r.range(0, 7) * 0, 0];
  }
  private vtx(px: number, py: number, pz: number, nx: number, ny: number, nz: number, lx: number, ly: number, lz: number, u = 0, v = 0, fl = 0, tone = 1): number {
    const o = this.out, b = o.v; b.need(Stream.STRIDE); const a = b.a; let i = b.n; const S = this.S, t = this.tone * tone;
    _p.set(px, py, pz).applyMatrix4(this.M); _n.set(nx, ny, nz).applyMatrix3(this.N).normalize();
    a[i++] = _p.x; a[i++] = _p.y; a[i++] = _p.z; a[i++] = _n.x; a[i++] = _n.y; a[i++] = _n.z;
    a[i++] = lx + this.lo[0]; a[i++] = ly + this.lo[1]; a[i++] = lz + this.lo[2];
    a[i++] = Math.min(1, S.c[0] * t); a[i++] = Math.min(1, S.c[1] * t); a[i++] = Math.min(1, S.c[2] * t); a[i++] = S.a ?? 1;
    a[i++] = S.kind; a[i++] = S.rough; a[i++] = S.metal; a[i++] = S.p;
    a[i++] = u; a[i++] = v; a[i++] = this.joint; a[i++] = fl; a[i++] = this.rngPhase;
    b.n = i; return i / Stream.STRIDE - 1;
  }
  /** the one real light this tower may register */
  light?: import('./rig').LightDef;
  private rngPhase = 0;
  private tri(a: number, b: number, c: number): void { if (a === b || b === c || a === c) return; if (this.flip) this.out.idx.push(a, c, b); else this.out.idx.push(a, b, c); }
  private quad(a: number, b: number, c: number, d: number): void { this.tri(a, b, c); this.tri(a, c, d); }

  // ---------------------------------------------------------------- primitives
  /** Bevelled box; base centre at x,y,z. */
  box(S: Surf, w: number, h: number, d: number, x = 0, y = 0, z = 0, o: Opt = {}): this {
    this.begin(S);
    const b = bevelled(Math.min(o.b ?? 0.035, w * 0.45, h * 0.45, d * 0.45), Math.min(w, h, d)), hx = w / 2, hy = h / 2, hz = d / 2, tx = o.taper ?? 1, tz = o.taperZ ?? tx;
    const g = o.grain ?? (h >= w && h >= d ? 'y' : w >= d ? 'x' : 'z');
    const L = (X: number, Y: number, Z: number): V3 => (g === 'y' ? [X, Y, Z] : g === 'x' ? [Y, X, Z] : [X, Z, Y]);
    const id: number[] = []; const R = o.ink ? inkRect(o.ink) : null;
    // 8 corners × 3 faces (axis 0,1,2)
    for (let c = 0; c < 8; c++) {
      const sx = c & 1 ? 1 : -1, sy = c & 2 ? 1 : -1, sz = c & 4 ? 1 : -1, k = sy > 0 ? 1 : 0, wx = k ? tx : 1, wz = k ? tz : 1;
      for (let ax = 0; ax < 3; ax++) {
        const X = sx * (hx * wx - (ax === 0 ? 0 : b)), Y = sy * (hy - (ax === 1 ? 0 : b)), Z = sz * (hz * wz - (ax === 2 ? 0 : b));
        const l = L(X, Y, Z); let u = 0, v = 0;
        if (R && ax === 2 && sz > 0) { u = R[0] + (sx > 0 ? 1 : 0) * R[2]; v = R[1] + (sy > 0 ? 1 : 0) * R[3]; }
        id.push(this.vtx(x + X, y + hy + Y, z + Z, ax === 0 ? sx : 0, ax === 1 ? sy : 0, ax === 2 ? sz : 0, l[0], l[1], l[2], u, v));
      }
    }
    const V = (sx: number, sy: number, sz: number, ax: number): number => id[((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + ax];
    for (const s of [1, -1]) {
      const q = (a: number, b2: number, c: number, e: number): void => { if (s > 0) this.quad(a, b2, c, e); else this.quad(e, c, b2, a); };
      q(V(s, -1, 1, 0), V(s, -1, -1, 0), V(s, 1, -1, 0), V(s, 1, 1, 0));
      q(V(-1, s, 1, 1), V(1, s, 1, 1), V(1, s, -1, 1), V(-1, s, -1, 1));
      q(V(-1, -1, s, 2), V(1, -1, s, 2), V(1, 1, s, 2), V(-1, 1, s, 2));
    }
    if (b > 0.001) {
      for (const p of [1, -1]) for (const q of [1, -1]) {
        const s = p * q;
        const e = (a: number, b2: number, c: number, d2: number): void => { if (s > 0) this.quad(a, b2, c, d2); else this.quad(d2, c, b2, a); };
        e(V(p, -1, q, 2), V(p, -1, q, 0), V(p, 1, q, 0), V(p, 1, q, 2));           // vertical edges x-z
        e(V(-1, p, q, 1), V(-1, p, q, 2), V(1, p, q, 2), V(1, p, q, 1));           // along x, y-z
        e(V(p, q, -1, 1), V(p, q, 1, 1), V(p, q, 1, 0), V(p, q, -1, 0));           // along z, x-y
      }
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const a = V(sx, sy, sz, 0), c = V(sx, sy, sz, 1), e = V(sx, sy, sz, 2); if (sx * sy * sz > 0) this.tri(a, c, e); else this.tri(a, e, c); }
    }
    return this;
  }
  /** Surface of revolution. Profile [r,y] runs from the bottom axis outward, up, and back to the axis; hollow cups go back down inside. */
  lathe(S: Surf, prof: V2[], x = 0, y = 0, z = 0, o: Opt & { ell?: number; inkY?: V2; inkA?: number; lobes?: number; lobe?: number; /** store offset from the centre in tower space (lens refraction) */ lpWorld?: boolean } = {}): this {
    this.begin(S);
    const P = bevelProfile(prof, bevelled(o.b ?? 0.03)); let rm = 0; for (const p of P) rm = Math.max(rm, p[0]);
    const sg = o.seg ?? (rm < 0.05 ? 6 : rm < 0.1 ? 8 : rm < 0.2 ? 12 : rm < 0.5 ? 18 : rm < 0.9 ? 26 : 34), seg = o.lobes ? sg : sides(thrift(sg), rm);
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, ez = o.ell ?? 1, R = o.ink ? inkRect(o.ink) : null, iy = o.inkY ?? [P[0][1], P[P.length - 1][1]], ia = o.inkA ?? 1.2;
    // rings: each profile point yields 1 or 2 rows depending on crease
    const rows: { r: number; y: number; nr: number; ny: number; s: number }[] = []; let s = 0;
    const seg2 = (i: number): V2 | null => { if (i < 0 || i >= P.length - 1) return null; const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; };
    const len = (i: number): number => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    const link: number[] = [];
    for (let i = 0; i < P.length; i++) {
      const a = seg2(i - 1), b = seg2(i); if (i) s += len(i - 1);
      if (a && b && a[0] * b[0] + a[1] * b[1] < 0.6) { rows.push({ r: P[i][0], y: P[i][1], nr: a[0], ny: a[1], s }); link.push(1); rows.push({ r: P[i][0], y: P[i][1], nr: b[0], ny: b[1], s }); link.push(0); }
      else {
        let nr = 0, ny = 0; if (a) { const w = len(i - 1); nr += a[0] * w; ny += a[1] * w; } if (b) { const w = len(i); nr += b[0] * w; ny += b[1] * w; }
        const l = Math.hypot(nr, ny) || 1; rows.push({ r: P[i][0], y: P[i][1], nr: nr / l, ny: ny / l, s }); link.push(0);
      }
    }
    const base = this.out.count, full = Math.abs(a1 - a0 - TAU) < 1e-4, W = seg + 1;
    for (const q of rows) for (let k = 0; k <= seg; k++) {
      const a = a0 + ((a1 - a0) * (k % (full ? seg : W))) / seg, sn = Math.sin(a), cs = Math.cos(a); let r = q.r, nr = q.nr;
      if (o.lobes) { r *= 1 + (o.lobe ?? 0.08) * (Math.abs(Math.cos(a * o.lobes * 0.5)) - 0.6); }
      let u = 0, v = 0;
      if (R) { const aa = Math.atan2(sn, cs); const uu = Math.min(1, Math.max(0, 0.5 + aa / ia)), vv = Math.min(1, Math.max(0, (q.y - iy[0]) / (iy[1] - iy[0]))); u = R[0] + uu * R[2]; v = R[1] + vv * R[3]; }
      let nx = nr * sn, nz = (nr * cs) / ez; if (o.lobes) { const t = -(o.lobe ?? 0.08) * o.lobes * 0.5 * Math.sin(a * o.lobes * 0.5) * Math.sign(Math.cos(a * o.lobes * 0.5)); nx -= t * cs * nr; nz += t * sn * nr; }
      let lx = sn * q.r, ly = q.y, lz = cs * q.r; if (o.lpWorld) { const e = this.M.elements; const tx = e[0] * lx + e[4] * ly + e[8] * lz, ty = e[1] * lx + e[5] * ly + e[9] * lz, tz = e[2] * lx + e[6] * ly + e[10] * lz; lx = tx; ly = ty; lz = tz; }
      this.vtx(x + sn * r, y + q.y, z + cs * r * ez, nx, q.ny, nz, lx, ly, lz, u, v);
    }
    for (let i = 0; i < rows.length - 1; i++) {
      if (link[i]) continue;
      for (let k = 0; k < seg; k++) { const a = base + i * W + k, b = a + 1, c = a + W, d = c + 1; if (rows[i].r > 1e-5) this.tri(a, b, d); if (rows[i + 1].r > 1e-5) this.tri(a, d, c); }
    }
    return this;
  }
  /** solid (tapered) cylinder, base at y */
  cyl(S: Surf, r0: number, r1: number, h: number, x = 0, y = 0, z = 0, o: Opt = {}): this { return this.lathe(S, [[0, 0], [r0, 0], [r1, h], [0, h]], x, y, z, { b: Math.min(0.03, h * 0.3, r0 * 0.5), ...o }); }
  /** open tube / ring with thickness t */
  pipe(S: Surf, r: number, t: number, h: number, x = 0, y = 0, z = 0, o: Opt = {}): this { return this.lathe(S, [[r - t, 0], [r, 0], [r, h], [r - t, h], [r - t, 0]], x, y, z, { b: Math.min(t * 0.35, h * 0.3, 0.03), ...o }); }
  /** ellipsoid, centre at x,y,z; yr = [from,to] vertical fraction 0..1 for domes */
  ball(S: Surf, r: number | V3, x = 0, y = 0, z = 0, o: Opt & { yr?: V2; inkA?: number } = {}): this {
    this.begin(S); const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r, rm = Math.max(rx, ry, rz);
    const seg = sides(thrift(o.seg ?? (rm < 0.06 ? 7 : rm < 0.14 ? 10 : rm < 0.35 ? 16 : rm < 0.7 ? 24 : 32)), rm), yr = o.yr ?? [0, 1], rowsN = Math.max(3, Math.round((seg / 2) * (yr[1] - yr[0]))), base = this.out.count, W = seg + 1, R = o.ink ? inkRect(o.ink) : null, ia = o.inkA ?? 1.6;
    for (let i = 0; i <= rowsN; i++) {
      const t = yr[0] + ((yr[1] - yr[0]) * i) / rowsN, ph = Math.PI * (1 - t), yy = Math.cos(ph), rr = Math.sin(ph);
      for (let k = 0; k <= seg; k++) {
        const a = ((k % seg) / seg) * TAU, sn = Math.sin(a) * rr, cs = Math.cos(a) * rr; let u = 0, v = 0;
        if (R) { const cz = Math.abs(cs) < 1e-3 ? 1e-3 : Math.abs(cs); void cz; u = R[0] + Math.min(1, Math.max(0, 0.5 + (Math.atan2(sn, cs)) / ia)) * R[2]; v = R[1] + Math.min(1, Math.max(0, 0.5 + yy / 1.4)) * R[3]; }
        this.vtx(x + sn * rx, y + yy * ry, z + cs * rz, sn / rx, yy / ry, cs / rz, sn * rx, yy * ry, cs * rz, u, v);
      }
    }
    for (let i = 0; i < rowsN; i++) for (let k = 0; k < seg; k++) { const a = base + i * W + k, b = a + 1, c = a + W, d = c + 1; if (i > 0 || yr[0] > 0) this.tri(a, b, d); if (i < rowsN - 1 || yr[1] < 1) this.tri(a, d, c); }
    return this;
  }
  /** ring in the XZ plane around +Y, centre at x,y,z */
  torus(S: Surf, R: number, r: number, x = 0, y = 0, z = 0, o: Opt & { ry?: number } = {}): this {
    this.begin(S); const seg = sides(thrift(o.seg ?? (R < 0.15 ? 12 : R < 0.5 ? 20 : 32)), R + r), rs = sides(r < 0.03 ? 5 : r < 0.08 ? 7 : 10, r), base = this.out.count, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, full = Math.abs(a1 - a0 - TAU) < 1e-4, W = rs + 1, ry = o.ry ?? r;
    for (let i = 0; i <= seg; i++) { const a = a0 + ((a1 - a0) * (full ? i % seg : i)) / seg, sn = Math.sin(a), cs = Math.cos(a); for (let k = 0; k <= rs; k++) { const b = ((k % rs) / rs) * TAU, cb = Math.cos(b), sb = Math.sin(b), q = R + cb * r; this.vtx(x + sn * q, y + sb * ry, z + cs * q, sn * cb, sb * (r / ry), cs * cb, cb * r, (a / TAU) * R * TAU, sb * r); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < rs; k++) { const a = base + i * W + k, b = a + W; this.quad(a, b, b + 1, a + 1); }
    if (!full) for (const e of [0, 1]) { const a = e ? a1 : a0, sn = Math.sin(a), cs = Math.cos(a), nx = e ? cs : -cs, nz = e ? -sn : sn, c = this.vtx(x + sn * R, y, z + cs * R, nx, 0, nz, 0, 0, 0); const id: number[] = []; for (let k = 0; k <= rs; k++) { const b = (k / rs) * TAU, q = R + Math.cos(b) * r; id.push(this.vtx(x + sn * q, y + Math.sin(b) * ry, z + cs * q, nx, 0, nz, Math.cos(b) * r, 0, Math.sin(b) * r)); } for (let k = 0; k < rs; k++) if (e) this.tri(c, id[k + 1], id[k]); else this.tri(c, id[k], id[k + 1]); }
    return this;
  }
  /** round rod from a to b */
  rod(S: Surf, r: number, a: V3, b: V3, o: Opt & { r2?: number } = {}): this { return this.span(a, b, (l) => { this.lathe(S, [[0, 0], [r, 0], [o.r2 ?? r, l], [0, l]], 0, 0, 0, { b: Math.min(0.02, r * 0.4), ...o }); }); }
  /** square stick from a to b (matches, laths) */
  stick(S: Surf, w: number, a: V3, b: V3, o: Opt & { d?: number; roll?: number } = {}): this { return this.span(a, b, (l) => { this.box(S, w, l, o.d ?? w, 0, 0, 0, { b: Math.min(0.022, w * 0.2), grain: 'y', ...o }); }, o.roll ?? 0); }
  /** round tube through points (Catmull-Rom) */
  tube(S: Surf, r: number | ((t: number) => number), pts: V3[], o: Opt & { n?: number; closed?: boolean; raw?: boolean; flat?: number } = {}): this {
    this.begin(S); const rf = typeof r === 'number' ? () => r : r, C = o.raw ? null : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed, 'centripetal');
    const n = o.raw ? pts.length - 1 : thrift(o.n ?? Math.max(4, (pts.length - 1) * 4)), rs = sides(o.seg ?? (rf(0.5) < 0.025 ? 5 : rf(0.5) < 0.07 ? 7 : 10), Math.max(rf(0), rf(0.5), rf(1))), W = rs + 1, base = this.out.count;
    const Q: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) Q.push(o.raw ? new THREE.Vector3(...pts[i]) : C!.getPoint(o.closed ? (i % n) / n : i / n));
    const K = o.closed || this.flutter ? null : keepRows(n + 1, (a, k, b) => { const A = Q[a], l = _s.subVectors(Q[b], A), t = _n.subVectors(Q[k], A).dot(l) / (l.lengthSq() || 1e-9), ra = rf(a / n); return Math.max(_n.addScaledVector(l, -t).length(), Math.abs(rf(k / n) - ra - (rf(b / n) - ra) * t)); }), last = K ? K.length - 1 : n, on = K && last < n ? new Set(K) : null;
    let nor = new THREE.Vector3(), s = 0; const tan = new THREE.Vector3(), prev = new THREE.Vector3(), bin = new THREE.Vector3(), fl = o.flat ?? 1;
    for (let i = 0; i <= n; i++) {
      const a = Q[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = Q[o.closed ? (i + 1) % n : Math.min(n, i + 1)]; tan.subVectors(b, a).normalize();
      if (i === 0) { nor.set(Math.abs(tan.y) < 0.9 ? 0 : 1, Math.abs(tan.y) < 0.9 ? 1 : 0, 0).cross(tan).normalize(); } else { _q.setFromUnitVectors(prev, tan); nor.applyQuaternion(_q); s += Q[i].distanceTo(Q[i - 1]); }
      prev.copy(tan); if (on && !on.has(i)) continue; bin.crossVectors(tan, nor); const rr = rf(i / n);
      for (let k = 0; k <= rs; k++) { const t = ((k % rs) / rs) * TAU, cs = Math.cos(t), sn = Math.sin(t); this.vtx(Q[i].x + (nor.x * cs + bin.x * sn * fl) * rr, Q[i].y + (nor.y * cs + bin.y * sn * fl) * rr, Q[i].z + (nor.z * cs + bin.z * sn * fl) * rr, nor.x * cs + (bin.x * sn) / fl, nor.y * cs + (bin.y * sn) / fl, nor.z * cs + (bin.z * sn) / fl, cs * rr, s, sn * rr); }
    }
    for (let i = 0; i < last; i++) for (let k = 0; k < rs; k++) { const a = base + i * W + k, b = a + W; this.quad(a, a + 1, b + 1, b); }
    if (!o.closed) for (const e of [0, 1]) { const q = Q[e ? n : 0], t = tan.copy(e ? Q[n] : Q[0]).sub(e ? Q[n - 1] : Q[1]).normalize(); if (rf(e) < 1e-3) continue; const c = this.vtx(q.x, q.y, q.z, t.x, t.y, t.z, 0, e ? s : 0, 0); for (let k = 0; k < rs; k++) { const a = base + (e ? last : 0) * W + k; if (e) this.tri(c, a, a + 1); else this.tri(c, a + 1, a); } }
    return this;
  }
  /** helix around +Y */
  coil(S: Surf, R: number | ((t: number) => number), r: number, turns: number, h: number, x = 0, y = 0, z = 0, o: Opt = {}): this {
    const n = Math.round(turns * (o.seg ?? 14)), pts: V3[] = [], f = typeof R === 'number' ? () => R : R; for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU; pts.push([x + Math.sin(a) * f(t), y + t * h, z + Math.cos(a) * f(t)]); } return this.tube(S, r, pts, { raw: true, seg: 6 });
  }
  /** flat outline (CCW, x/y) extruded along Z (centred) with bevel */
  ext(S: Surf, pts: V2[], depth: number, o: Opt & { holes?: V2[][]; inkBox?: [number, number, number, number]; back?: boolean } = {}): this {
    this.begin(S); if (area2(pts) < 0) pts = [...pts].reverse(); const holes = (o.holes ?? []).map((h) => (area2(h) > 0 ? [...h].reverse() : h)); const b = bevelled(Math.min(o.b ?? 0.03, depth * 0.45)), hz = depth / 2, R = o.ink ? inkRect(o.ink) : null, ib = o.inkBox ?? bbox(pts);
    const g = o.grain ?? 'y', L = (X: number, Y: number, Z: number): V3 => (g === 'y' ? [X, Y, Z] : g === 'x' ? [Y, X, Z] : [X, Z, Y]);
    const loops = [pts, ...holes], inset = loops.map((l) => offset(l, -b));
    const F = inset.flat(), uvOf = (p: V2): V2 => (R ? [R[0] + Math.min(1, Math.max(0, (p[0] - ib[0]) / (ib[2] - ib[0]))) * R[2], R[1] + Math.min(1, Math.max(0, (p[1] - ib[1]) / (ib[3] - ib[1]))) * R[3]] : [0, 0]);
    const tris = THREE.ShapeUtils.triangulateShape(inset[0].map((p) => new THREE.Vector2(...p)), inset.slice(1).map((l) => l.map((p) => new THREE.Vector2(...p))));
    const fi = F.map((p) => { const l = L(p[0], p[1], hz), u = uvOf(p); return this.vtx(p[0], p[1], hz, 0, 0, 1, l[0], l[1], l[2], u[0], u[1]); }), bi = F.map((p) => { const l = L(p[0], p[1], -hz); return this.vtx(p[0], p[1], -hz, 0, 0, -1, l[0], l[1], l[2]); });
    for (const t of tris) { this.tri(fi[t[0]], fi[t[1]], fi[t[2]]); this.tri(bi[t[0]], bi[t[2]], bi[t[1]]); }
    let off = 0;
    for (const l of loops) {
      const n = l.length, en: V2[] = l.map((p, i) => { const q = l[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], k = Math.hypot(dx, dy) || 1; return [dy / k, -dx / k]; });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, e = en[i], ep = en[(i - 1 + n) % n], nx = en[j]; const na = e[0] * ep[0] + e[1] * ep[1] > 0.55 ? norm2(e[0] + ep[0], e[1] + ep[1]) : e, nb = e[0] * nx[0] + e[1] * nx[1] > 0.55 ? norm2(e[0] + nx[0], e[1] + nx[1]) : e;
        const A = l[i], B = l[j]; const mk = (p: V2, q: V2, z: number): number => { const t = L(p[0], p[1], z); return this.vtx(p[0], p[1], z, q[0], q[1], 0, t[0], t[1], t[2]); };
        const a1 = mk(A, na, hz - b), b1 = mk(B, nb, hz - b), a2 = mk(A, na, -hz + b), b2 = mk(B, nb, -hz + b);
        this.quad(a1, a2, b2, b1); if (b <= 0) continue; this.quad(fi[off + i], a1, b1, fi[off + j]); this.quad(a2, bi[off + i], bi[off + j], b2);
      }
      off += n;
    }
    return this;
  }
  /** Parametric sheet (cloth, paper, petals); two-sided. Return position for u,v in 0..1; `fl` = flutter weight; `S2` = crisp per-column material. */
  sheet(S: Surf, nu: number, nv: number, f: (u: number, v: number) => V3, o: { fl?: (u: number, v: number) => number; ink?: InkName; two?: boolean; tone?: (u: number, v: number) => number; S2?: (u: number, v: number) => Surf } = {}): this {
    this.begin(S); this.rngPhase = this.rng.next(); const R = o.ink ? inkRect(o.ink) : null, S0 = S;
    const N: V3[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, e = 0.01, a = f(Math.min(1, u + e), v), b = f(Math.max(0, u - e), v), c = f(u, Math.min(1, v + e)), d = f(u, Math.max(0, v - e));
      _s.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); _n.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
      if (_s.lengthSq() < 1e-10) { const w = Math.min(0.97, Math.max(0.03, v)), a2 = f(Math.min(1, u + e), w), b2 = f(Math.max(0, u - e), w); _s.set(a2[0] - b2[0], a2[1] - b2[1], a2[2] - b2[2]); }
      if (_n.lengthSq() < 1e-10) { const w = Math.min(0.97, Math.max(0.03, u)), c2 = f(w, Math.min(1, v + e)), d2 = f(w, Math.max(0, v - e)); _n.set(c2[0] - d2[0], c2[1] - d2[1], c2[2] - d2[2]); }
      _s.cross(_n); if (_s.lengthSq() < 1e-20) _s.set(0, 1, 0); _s.normalize(); N.push([_s.x, _s.y, _s.z]);
    }
    for (const side of o.two === false ? [1] : [1, -1]) {
      const put = (i: number, j: number): number => { const u = i / nu, v = j / nv, p = f(u, v), n = N[j * (nu + 1) + i]; return this.vtx(p[0], p[1], p[2], n[0] * side, n[1] * side, n[2] * side, u, v, 0, R ? R[0] + (side > 0 ? u : 1 - u) * R[2] : 0, R ? R[1] + v * R[3] : 0, o.fl ? o.fl(u, v) : this.flutter, o.tone ? o.tone(u, v) : 1); };
      const face = (a: number, b: number, c: number, d: number): void => { if (side > 0) { this.tri(a, b, d); this.tri(a, d, c); } else { this.tri(a, d, b); this.tri(a, c, d); } };
      if (o.S2) for (let i = 0; i < nu; i++) { this.S = o.S2((i + 0.5) / nu, 0.5); const base = this.out.count; for (let j = 0; j <= nv; j++) { put(i, j); put(i + 1, j); } for (let j = 0; j < nv; j++) { const a = base + j * 2; face(a, a + 1, a + 2, a + 3); } }
      else { const base = this.out.count, W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) put(i, j); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * W + i; face(a, a + 1, a + W, a + W + 1); } }
    }
    this.S = S0; this.rngPhase = 0; return this;
  }
  /** convex-ish faceted solid: rings of n corners [r,y,twist?], flat shaded (cut glass, ice, gems) */
  facets(S: Surf, n: number, rings: [number, number, number?][], x = 0, y = 0, z = 0, jit = 0): this {
    this.begin(S); const g = this.rng, k: number[] = Array.from({ length: n }, () => 1 + g.range(-jit, jit));
    const P = rings.map(([r, h, tw]) => Array.from({ length: n }, (_, i): V3 => { const a = ((i + (tw ?? 0)) / n) * TAU; return [x + Math.sin(a) * r * k[i], y + h, z + Math.cos(a) * r * k[i]]; }));
    const f = (a: V3, b: V3, c: V3): void => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], l = Math.hypot(nx, ny, nz); if (l < 1e-7) return; const q = [a, b, c].map((p) => this.vtx(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[0] - x, p[1] - y, p[2] - z)); this.tri(q[0], q[1], q[2]); };
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; f(P[j][i], P[j][e], P[j + 1][e]); f(P[j][i], P[j + 1][e], P[j + 1][i]); }
    return this;
  }
  /** printed plate facing +Z, centred at x,y,z */
  card(S: Surf, ink: InkName, w: number, h: number, x = 0, y = 0, z = 0): this {
    this.begin(S); const R = inkRect(ink), id: number[] = []; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) id.push(this.vtx(x + (a - 0.5) * w, y + (b - 0.5) * h, z, 0, 0, 1, (a - 0.5) * w, (b - 0.5) * h, 0, R[0] + a * R[2], R[1] + b * R[3])); this.quad(id[0], id[1], id[2], id[3]); return this;
  }
  /** small faceted flakes animated in the vertex shader; `r` = swarm radius around the current origin, S.kind must be SNOWFLAKE */
  flakes(S: Surf, n: number, r: number, size: number): this {
    const v = this.vary; this.vary = 0;
    for (let i = 0; i < n; i++) {
      this.begin(S); this.lo = [0, 0, 0]; const g = this.rng; let x = 0, y = 0, z = 0; do { x = g.range(-1, 1); y = g.range(-1, 1); z = g.range(-1, 1); } while (x * x + y * y + z * z > 1); x *= r; y *= r; z *= r; const q = size * g.range(0.6, 1.4);
      const o: V3[] = [[q, 0, 0], [0, 0, q], [-q, 0, 0], [0, 0, -q], [0, q * 0.6, 0], [0, -q * 0.6, 0]]; const id = o.map((p) => this.vtx(x + p[0], y + p[1], z + p[2], p[0], p[1], p[2], x, y, z, 0, 0, r, 1));
      for (let k = 0; k < 4; k++) { const a = id[k], b = id[(k + 1) % 4]; this.tri(id[4], b, a); this.tri(id[5], a, b); }
    }
    this.vary = v; return this;
  }

  // ---------------------------------------------------------------- finish
  private bake(s: Stream, ao: Float32Array | null): THREE.BufferGeometry | null {
    const n = s.count; if (!n) return null; const a = s.v.a, K = Stream.STRIDE;
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), lp = new Float32Array(n * 3), col = new Uint8Array(n * 4), srf = new Uint8Array(n * 4), uv = new Uint16Array(n * 2), sk = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), fx = new Float32Array(n * 2); let hasFx = false;
    for (let i = 0; i < n; i++) {
      const o = i * K; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = a[o + k]; nor[i * 4 + k] = Math.round(a[o + 3 + k] * 127); lp[i * 3 + k] = a[o + 6 + k]; col[i * 4 + k] = Math.round(a[o + 9 + k] * 255); }
      col[i * 4 + 3] = Math.round((ao ? ao[i] : a[o + 12]) * 255); srf[i * 4] = a[o + 13]; srf[i * 4 + 1] = Math.round(a[o + 14] * 255); srf[i * 4 + 2] = Math.round(a[o + 15] * 255); srf[i * 4 + 3] = Math.round(a[o + 16] * 255);
      uv[i * 2] = Math.round(a[o + 17] * 65535); uv[i * 2 + 1] = Math.round(a[o + 18] * 65535); sk[i * 4] = a[o + 19]; sw[i * 4] = 255; fx[i * 2] = a[o + 20]; fx[i * 2 + 1] = a[o + 21]; if (a[o + 20]) hasFx = true;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aLp', new THREE.BufferAttribute(lp, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aSrf', new THREE.BufferAttribute(srf, 4, false)); g.setAttribute('aInk', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(sk, 4, false)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 2)); void hasFx;
    if (ao) { const A: number[] = [], F: number[] = []; for (let t = 0; t < s.idx.length; t += 3) (a[s.idx[t] * K + 13] === 15 ? F : A).push(s.idx[t], s.idx[t + 1], s.idx[t + 2]); if (F.length) { s.idx = A.concat(F); g.userData.casts = A.length; } }
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(s.idx) : new Uint16Array(s.idx), 1));
    return g;
  }
  finish(): { solid: THREE.BufferGeometry; glass: THREE.BufferGeometry | null; tris: number; height: number } {
    const ao = voxelAO(this.solid.v.a, this.solid.count, Stream.STRIDE, this.solid.idx); let h = 0; for (let i = 0; i < this.solid.count; i++) h = Math.max(h, this.solid.v.a[i * Stream.STRIDE + 1]); for (let i = 0; i < this.glassy.count; i++) h = Math.max(h, this.glassy.v.a[i * Stream.STRIDE + 1]);
    return { solid: this.bake(this.solid, ao)!, glass: this.bake(this.glassy, null), tris: (this.solid.idx.length + this.glassy.idx.length) / 3, height: h };
  }
}

// -------------------------------------------------------------------- helpers
export function bevelProfile(p: V2[], b: number): V2[] {
  if (b <= 0 || p.length < 3) return p; const o: V2[] = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], c = p[i], d = p[i + 1], ax = a[0] - c[0], ay = a[1] - c[1], dx = d[0] - c[0], dy = d[1] - c[1], la = Math.hypot(ax, ay), ld = Math.hypot(dx, dy);
    if (la < 1e-6 || ld < 1e-6 || c[0] < 1e-6) { o.push(c); continue; }
    const cs = (ax * dx + ay * dy) / (la * ld); if (cs < -0.86) { o.push(c); continue; }
    const ka = Math.min(b, la * 0.42) / la, kd = Math.min(b, ld * 0.42) / ld; o.push([c[0] + ax * ka, c[1] + ay * ka], [c[0] + dx * kd, c[1] + dy * kd]);
  }
  o.push(p[p.length - 1]); return o;
}
/** smooth profile through control points */
export function turned(p: V2[], per = 4): V2[] { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], 0)), false, 'centripetal'), n = (p.length - 1) * per, o: V2[] = []; for (let i = 0; i <= n; i++) { const v = c.getPoint(i / n); o.push([Math.max(0, v.x), v.y]); } return o; }
const area2 = (p: V2[]): number => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const norm2 = (x: number, y: number): V2 => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const bbox = (p: V2[]): [number, number, number, number] => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
/** move outline outward by d (CCW outer loops and CW holes both work) */
function offset(p: V2[], d: number): V2[] {
  const n = p.length; return p.map((c, i) => { const a = p[(i - 1 + n) % n], b = p[(i + 1) % n], e1 = norm2(c[1] - a[1], a[0] - c[0]), e2 = norm2(b[1] - c[1], c[0] - b[0]), m = norm2(e1[0] + e2[0], e1[1] + e2[1]), k = Math.max(0.35, m[0] * e1[0] + m[1] * e1[1]); return [c[0] + (m[0] * d) / k, c[1] + (m[1] * d) / k] as V2; });
}
/** 2D shape helpers for `ext` */
export const circle = (r: number, n = 24, x = 0, y = 0, a0 = 0): V2[] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as V2; });
export const star = (n: number, r: number, r2: number, a0 = Math.PI / 2): V2[] => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i / (n * 2)) * TAU, q = i % 2 ? r2 : r; return [Math.cos(a) * q, Math.sin(a) * q] as V2; });
export const rrect = (w: number, h: number, r: number, n = 3): V2[] => { const o: V2[] = []; for (const [cx, cy, a] of [[1, -1, -0.25], [1, 1, 0], [-1, 1, 0.25], [-1, -1, 0.5]]) for (let i = 0; i <= n; i++) { const t = (a + (i / n) * 0.25) * TAU; o.push([cx * (w / 2 - r) + Math.cos(t) * r, cy * (h / 2 - r) + Math.sin(t) * r]); } return o; };
export function spline2(p: V2[], closed = true, per = 5): V2[] { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], 0)), closed, 'centripetal'), n = p.length * per, o: V2[] = []; for (let i = 0; i < n; i++) { const v = c.getPoint(i / (closed ? n : n - 1)); o.push([v.x, v.y]); } return o; }

/** Cheap baked ambient occlusion: rasterise triangles into a coarse grid, then probe it along each vertex normal. */
function voxelAO(a: Float32Array, n: number, K: number, idx: number[]): Float32Array {
  const C = 0.11, X = 56, Y = 72, Z = 56, ox = (-X / 2) * C, oy = -0.25, oz = (-Z / 2) * C, g = new Float32Array(X * Y * Z);
  const put = (x: number, y: number, z: number): void => { const i = Math.floor((x - ox) / C), j = Math.floor((y - oy) / C), k = Math.floor((z - oz) / C); if (i >= 0 && j >= 0 && k >= 0 && i < X && j < Y && k < Z) g[i + X * (j + Y * k)] = 1; };
  for (let t = 0; t < idx.length; t += 3) {
    const A = idx[t] * K, B = idx[t + 1] * K, D = idx[t + 2] * K; if (a[A + 13] === 15) continue;
    const e = Math.max(Math.hypot(a[B] - a[A], a[B + 1] - a[A + 1], a[B + 2] - a[A + 2]), Math.hypot(a[D] - a[A], a[D + 1] - a[A + 1], a[D + 2] - a[A + 2]), Math.hypot(a[D] - a[B], a[D + 1] - a[B + 1], a[D + 2] - a[B + 2])), m = Math.min(24, Math.max(1, Math.ceil(e / (C * 0.8))));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v; put(a[A] * w + a[B] * u + a[D] * v, a[A + 1] * w + a[B + 1] * u + a[D + 1] * v, a[A + 2] * w + a[B + 2] * u + a[D + 2] * v); }
  }
  // ground plane + separable blur
  for (let k = 0; k < Z; k++) for (let i = 0; i < X; i++) { g[i + X * (0 + Y * k)] = 1; g[i + X * (1 + Y * k)] = 1; }
  const blur = (src: Float32Array): Float32Array => { let s = src; for (const [st, L2] of [[1, X], [X, Y], [X * Y, Z]] as const) { const d = new Float32Array(s.length); for (let q = 0; q < s.length; q++) { const c = Math.floor(q / st) % L2; d[q] = (s[q] * 2 + (c > 0 ? s[q - st] : 0) + (c < L2 - 1 ? s[q + st] : 0)) * 0.25; } s = d; } return s; };
  const g1 = blur(g), g2 = blur(blur(g1));
  const smp = (f: Float32Array, x: number, y: number, z: number): number => { const i = Math.round((x - ox) / C - 0.5), j = Math.round((y - oy) / C - 0.5), k = Math.round((z - oz) / C - 0.5); return i < 0 || j < 0 || k < 0 || i >= X || j >= Y || k >= Z ? 0 : f[i + X * (j + Y * k)]; };
  const tri = (f: Float32Array, x: number, y: number, z: number): number => { const h = C * 0.5; return (smp(f, x - h, y, z) + smp(f, x + h, y, z) + smp(f, x, y - h, z) + smp(f, x, y + h, z) + smp(f, x, y, z - h) + smp(f, x, y, z + h)) / 6; };
  const o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const q = i * K, x = a[q], y = a[q + 1], z = a[q + 2], nx = a[q + 3], ny = a[q + 4], nz = a[q + 5]; const s1 = tri(g1, x + nx * 0.17, y + ny * 0.17, z + nz * 0.17), s2 = tri(g2, x + nx * 0.38, y + ny * 0.38, z + nz * 0.38); o[i] = Math.min(1, Math.max(0.34, 1.05 - Math.max(0, s1 - 0.12) * 0.8 - Math.max(0, s2 - 0.1) * 0.95)); }
  return o;
}
