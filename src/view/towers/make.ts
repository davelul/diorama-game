/**
 * Make: the toy maker's bench. Writes chunky, painted shapes of any substance into ONE rigidly skinned vertex buffer (plus one for glass),
 * so a finished contraption is one opaque and at most one glass draw call however many moving parts and materials it has.
 *
 * Paint, not detail: every vertex knows how far it is from the edge of its face (`aEdge`), so the shader picks edges out with a lighter brush stroke
 * at no cost in triangles. Bevels are only modelled where they shape the silhouette.
 *
 * Conventions: +Y up, +Z front (turret forward). `x,y,z` of box/cyl/lathe is the centre of the BASE. Angles in radians.
 */
import * as THREE from 'three';
import { bevelled, detail, keepRows, sides } from '@/core/detail';
import { Rng } from '@/core/rng';
import { K, type Surf } from './paint';
import { decalRect, type DecalName } from './decals';

export type V3 = [number, number, number];
export type V2 = [number, number];
/** profile point; third entry 1 = a drawn edge runs here although the corner is soft */
export type P2 = [number, number, number?];
const TAU = Math.PI * 2;
/** "no edge anywhere near" */
const FAR = 7;

class Buf {
  n = 0; a: Float32Array;
  constructor(cap: number) { this.a = new Float32Array(cap); }
  need(k: number): void { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
}
/** pos 0-2 | normal 3-5 | rgb ao 6-9 | kind gloss metal p 10-13 | edge a b A B 14-17 | decal uv 18-19 | bone 20 | flutter phase 21-22 */
const ST = 23;
class Stream { v = new Buf(1 << 14); idx: number[] = []; get count(): number { return this.v.n / ST; } }

export interface JointDef { name: string; parent: number; rest: THREE.Matrix4; inv: THREE.Matrix4; /** order of arrival, -1 = comes with its parent */ drop: number }
export interface Anchor { joint: number; pos: THREE.Vector3 }
export interface Opt {
  /** bevel radius (0 = sharp, painted edge only) */ b?: number; seg?: number; /** axis the grain follows */ grain?: 'x' | 'y' | 'z';
  /** picture on the front (+Z) */ ink?: DecalName; taper?: number; taperZ?: number; a0?: number; a1?: number; /** painted edge strokes, default true */ edge?: boolean;
}
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0);

export class Make {
  readonly solid = new Stream(); readonly glassy = new Stream();
  readonly joints: JointDef[] = []; readonly anchors: Record<string, Anchor> = {}; readonly rng: Rng;
  private out = this.solid; private M = new THREE.Matrix4(); private N = new THREE.Matrix3(); private stack: THREE.Matrix4[] = []; private flip = false; private joint = 1;
  private S!: Surf; private tone = 1; private ea = 0; private eb = 0; private eA = FAR; private eB = FAR; private phase = 0;
  /** cloth flutter applied to following geometry */ flutter = 0;
  /** hand-made difference in tone between parts */ vary = 0.05;
  /** following surfaces have a resting look, `k` of the way to this colour (see Rig.tag); null = none */ rest: { to: [number, number, number]; k: number } | null = null;
  /** the one real light this tower may register */ light?: import('./rig').LightDef;
  constructor(seed: string) {
    this.rng = new Rng(seed); const I = new THREE.Matrix4();
    this.joints.push({ name: '#data', parent: -1, rest: I.clone(), inv: I.clone(), drop: -1 }); this.joints.push({ name: 'base', parent: -1, rest: I.clone(), inv: I.clone(), drop: 0 });
  }
  // ---------------------------------------------------------------- frames
  private refresh(): void { this.N.getNormalMatrix(this.M); this.flip = this.M.determinant() < 0; }
  /** run `f` in a frame moved to p, rotated by r (XYZ euler), scaled by s */
  at(p: V3, f: () => void, r?: V3, s: number | V3 = 1): this {
    this.stack.push(this.M.clone()); if (r) _q.setFromEuler(_e.set(r[0], r[1], r[2])); else _q.identity();
    if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]); this.M.multiply(_m.compose(_p.set(p[0], p[1], p[2]), _q, _s)); this.refresh();
    f(); this.M = this.stack.pop()!; this.refresh(); return this;
  }
  /** frame at A whose +Y looks toward B; f gets the length */
  span(a: V3, b: V3, f: (len: number) => void, roll = 0): this {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); d.multiplyScalar(1 / (l || 1));
    this.stack.push(this.M.clone()); _q.setFromUnitVectors(_Y, d); if (roll) _q.multiply(new THREE.Quaternion().setFromAxisAngle(_Y, roll));
    this.M.multiply(_m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(1, 1, 1))); this.refresh(); f(l); this.M = this.stack.pop()!; this.refresh(); return this;
  }
  /** n copies around Y */
  ring(n: number, r: number, f: (i: number, a: number) => void, a0 = 0): this { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; this.at([Math.sin(a) * r, 0, Math.cos(a) * r], () => f(i, a), [0, a, 0]); } return this; }
  /** mirrored copies at +x and -x; f gets the sign */
  pair(f: (s: 1 | -1) => void): this { f(1); f(-1); return this; }
  private bone(name: string, drop: number, f: () => void): void {
    const old = this.joint; this.M.decompose(_p, _q, _s); const rest = new THREE.Matrix4().compose(_p, _q, new THREE.Vector3(1, 1, 1));
    this.joints.push({ name, parent: drop >= 0 && old === 1 ? -1 : old, rest, inv: rest.clone().invert(), drop }); this.joint = this.joints.length - 1; f(); this.joint = old;
  }
  /** A moving part. Geometry made inside `f` (relative to pivot p) is rigidly bound to it. */
  part(name: string, p: V3, f: () => void, r?: V3): this { return this.at(p, () => this.bone(name, -1, f), r); }
  /** A group that arrives as one piece while the tower is being built; `order` 0,1,2… */
  drop(order: number, f: () => void, name = 'drop' + this.joints.length): this { this.bone(name, order, f); return this; }
  /** remember a point (muzzle, wick, spark ball…) that follows the current part */
  anchor(name: string, x: number, y: number, z: number): this { const w = new THREE.Vector3(x, y, z).applyMatrix4(this.M); this.anchors[name] = { joint: this.joint, pos: w.applyMatrix4(this.joints[this.joint].inv) }; return this; }
  /** geometry made inside goes to the glass buffer */
  glass(f: () => void): this { const o = this.out; this.out = this.glassy; f(); this.out = o; return this; }

  // ---------------------------------------------------------------- raw emit
  private begin(S: Surf): void { this.S = S; this.tone = 1 + (this.rng.next() - 0.5) * 2 * this.vary; this.ea = this.eb = 0; this.eA = this.eB = FAR; }
  private edge(a: number, b: number, A = FAR, B = FAR): void { this.ea = a; this.eb = b; this.eA = A; this.eB = B; }
  private vtx(px: number, py: number, pz: number, nx: number, ny: number, nz: number, tone = 1, u = 0, v = 0, fl = 0): number {
    const b = this.out.v; b.need(ST); const a = b.a, S = this.S, t = this.tone * tone; let i = b.n;
    _p.set(px, py, pz).applyMatrix4(this.M); _n.set(nx, ny, nz).applyMatrix3(this.N).normalize();
    a[i++] = _p.x; a[i++] = _p.y; a[i++] = _p.z; a[i++] = _n.x; a[i++] = _n.y; a[i++] = _n.z;
    a[i++] = Math.min(1, S.c[0] * t); a[i++] = Math.min(1, S.c[1] * t); a[i++] = Math.min(1, S.c[2] * t); a[i++] = 1;
    a[i++] = S.kind; a[i++] = S.gloss; a[i++] = S.metal; a[i++] = S.p; a[i++] = this.ea; a[i++] = this.eb; a[i++] = this.eA; a[i++] = this.eB;
    a[i++] = u; a[i++] = v; a[i++] = this.joint; const R = this.rest; a[i++] = R ? -1 : fl; a[i++] = R ? [0, 1, 2].reduce((q, j) => q * 256 + Math.round(Math.min(1, Math.max(0, S.c[j] * t * (1 - R.k) + R.to[j] * R.k)) * 255), 0) : this.phase; b.n = i; return i / ST - 1;
  }
  private tri(a: number, b: number, c: number): void { if (a === b || b === c || a === c) return; if (this.flip) this.out.idx.push(a, c, b); else this.out.idx.push(a, b, c); }
  private quad(a: number, b: number, c: number, d: number): void { this.tri(a, b, c); this.tri(a, c, d); }

  // ---------------------------------------------------------------- primitives
  /** Box; base centre at x,y,z. Lighter toward the top. */
  box(S: Surf, w: number, h: number, d: number, x = 0, y = 0, z = 0, o: Opt = {}): this {
    this.begin(S); const mn = Math.min(w, h, d), b = o.b ? bevelled(Math.min(o.b, w * 0.45, h * 0.45, d * 0.45), mn) : 0, H = [w / 2, h / 2, d / 2], tx = o.taper ?? 1, tz = o.taperZ ?? tx, E = o.edge !== false && mn > 0.055;
    const g = { x: 0, y: 1, z: 2 }[o.grain ?? (h >= w && h >= d ? 'y' : w >= d ? 'x' : 'z')], R = o.ink ? decalRect(o.ink) : null;
    const P = (ax: number, s: number[], put: (X: number, Y: number, Z: number) => number): number => { const k = s[1] > 0, wx = k ? tx : 1, wz = k ? tz : 1; return put(s[0] * (H[0] * wx - (ax === 0 ? 0 : b)), s[1] * (H[1] - (ax === 1 ? 0 : b)), s[2] * (H[2] * wz - (ax === 2 ? 0 : b))); };
    const corner = (ax: number, s: number[], bevel: boolean): number => P(ax, s, (X, Y, Z) => {
      const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, c = [X, Y, Z], along = u === g ? u : v, cross = along === u ? v : u; // strokes run along the grain if the face shows it
      if (bevel) this.edge(0, 0, 0, 0); else this.edge(c[cross], c[along], E ? H[cross] - b : FAR, E ? H[along] - b : FAR);
      let du = 0, dv = 0; if (R && ax === 2 && s[2] > 0) { du = R[0] + (s[0] > 0 ? R[2] : 0); dv = R[1] + (s[1] > 0 ? R[3] : 0); }
      return this.vtx(x + X, y + H[1] + Y, z + Z, ax === 0 ? s[0] : 0, ax === 1 ? s[1] : 0, ax === 2 ? s[2] : 0, s[1] > 0 ? 1.05 : 0.93, du, dv);
    });
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) { const a = (ax + 1) % 3, c = (ax + 2) % 3, mk = (p: number, q: number): number => { const k = [0, 0, 0]; k[ax] = s; k[a] = p; k[c] = q; return corner(ax, k, false); }; const i = [mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1)]; if (s > 0) this.quad(i[0], i[1], i[2], i[3]); else this.quad(i[3], i[2], i[1], i[0]); }
    if (b > 0) {
      const V: number[] = []; for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) V.push(corner(ax, [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1], true)); const G = (sx: number, sy: number, sz: number, ax: number): number => V[((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + ax];
      for (const p of [1, -1]) for (const q of [1, -1]) {
        const s = p * q, e = (a: number, b2: number, c: number, d2: number): void => { if (s > 0) this.quad(a, b2, c, d2); else this.quad(d2, c, b2, a); };
        e(G(p, -1, q, 2), G(p, -1, q, 0), G(p, 1, q, 0), G(p, 1, q, 2)); e(G(-1, p, q, 1), G(-1, p, q, 2), G(1, p, q, 2), G(1, p, q, 1)); e(G(p, q, -1, 1), G(p, q, 1, 1), G(p, q, 1, 0), G(p, q, -1, 0));
      }
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const a = G(sx, sy, sz, 0), c = G(sx, sy, sz, 1), e = G(sx, sy, sz, 2); if (sx * sy * sz > 0) this.tri(a, c, e); else this.tri(a, e, c); }
    }
    return this;
  }
  /** Surface of revolution. Profile [r,y] runs from the bottom axis outward, up, and back to the axis; hollow cups go back down inside. Corners sharper than ~50° get a painted edge. */
  lathe(S: Surf, prof: P2[], x = 0, y = 0, z = 0, o: Opt & { ell?: number; inkY?: V2; inkA?: number; lobes?: number; lobe?: number; S2?: (u: number) => Surf; /** tone from bottom to top */ grad?: V2 } = {}): this {
    this.begin(S); const P = roundProfile(prof, o.b ? bevelled(o.b) : 0), n = P.length; let rm = 0, y0 = 1e9, y1 = -1e9; for (const p of P) { rm = Math.max(rm, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const seg = o.lobes || o.S2 ? (o.seg ?? 24) : sides(o.seg ?? (rm < 0.05 ? 5 : rm < 0.1 ? 7 : rm < 0.2 ? 10 : rm < 0.5 ? 16 : rm < 0.9 ? 22 : 28), rm), a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, ez = o.ell ?? 1, R = o.ink ? decalRect(o.ink) : null, iy = o.inkY ?? [y0, y1], ia = o.inkA ?? 1.2, E = o.edge !== false && rm > 0.05, gr = o.grad ?? [0.93, 1.05];
    const dir = (i: number): V2 => { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; }, len = (i: number): number => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    // rows: one per point, two where the surface breaks or an edge is drawn
    interface Row { r: number; y: number; nr: number; ny: number; b: number; B: number } const rows: Row[] = [], cut: boolean[] = [];
    const nOf = (i: number, side: -1 | 0 | 1): V2 => { let nr = 0, ny = 0; if (i > 0 && side <= 0) { const d = dir(i - 1), w = len(i - 1); nr += d[0] * w; ny += d[1] * w; } if (i < n - 1 && side >= 0) { const d = dir(i), w = len(i); nr += d[0] * w; ny += d[1] * w; } const l = Math.hypot(nr, ny) || 1; return [nr / l, ny / l]; };
    const kind: number[] = P.map((p, i) => { if (i === 0 || i === n - 1) return p[0] > 1e-4 ? 2 : 0; const a = dir(i - 1), b = dir(i); return a[0] * b[0] + a[1] * b[1] < 0.62 ? 2 : p[2] ? 1 : 0; }); // 2 = breaks, 1 = drawn edge on a soft corner
    for (let i = 0; i < n - 1; ) {
      let j = i + 1; while (j < n - 1 && !kind[j]) j++; let L = 0; for (let k = i; k < j; k++) L += len(k); const e0 = kind[i] > 0, e1 = kind[j] > 0, chamfer = P[i][2] === 2 && P[j][2] === 2 && j === i + 1; let s = 0;
      for (let k = i; k <= j; k++) { const nn = nOf(k, k === i && kind[i] === 2 ? 1 : k === j && kind[j] === 2 ? -1 : 0); let b = 0, B = FAR; if (E && chamfer) { b = 0; B = 0; } else if (E && L > 0.05 && (e0 || e1)) { if (e0 && e1) { B = L / 2; b = s - B; } else { B = L; b = e0 ? L - s : s; } } else b = s; rows.push({ r: P[k][0], y: P[k][1], nr: nn[0], ny: nn[1], b, B }); cut.push(k === j); if (k < j) s += len(k); }
      i = j;
    }
    const full = Math.abs(a1 - a0 - TAU) < 1e-4, W = seg + 1, H = y1 - y0 || 1;
    const strip = (k0: number, k1: number, Sf: Surf): void => {
      this.S = Sf; const base = this.out.count, w = k1 - k0 + 1;
      for (const q of rows) for (let k = k0; k <= k1; k++) {
        const a = a0 + ((a1 - a0) * (k % (full ? seg : W))) / seg, sn = Math.sin(a), cs = Math.cos(a); let r = q.r; const nr = q.nr; let lb = 0; if (o.lobes) { lb = o.lobe ?? 0.08; r *= 1 + lb * (Math.abs(Math.cos(a * o.lobes * 0.5)) - 0.6); }
        let u = 0, v = 0; if (R && nr > 0) { const aa = Math.atan2(sn, cs); if (cs > 0) { u = R[0] + Math.min(1, Math.max(0, 0.5 + aa / ia)) * R[2]; v = R[1] + Math.min(1, Math.max(0, (q.y - iy[0]) / (iy[1] - iy[0]))) * R[3]; } }
        let nx = nr * sn, nz = (nr * cs) / ez; if (lb) { const t = -lb * o.lobes! * 0.5 * Math.sin(a * o.lobes! * 0.5) * Math.sign(Math.cos(a * o.lobes! * 0.5)); nx -= t * cs * nr; nz += t * sn * nr; }
        this.edge((a > Math.PI + 1e-6 ? a - TAU : a) * Math.max(q.r, rm * 0.3), q.b, FAR, q.B); this.vtx(x + sn * r, y + q.y, z + cs * r * ez, nx, q.ny, nz, gr[0] + ((gr[1] - gr[0]) * (q.y - y0)) / H, u, v);
      }
      for (let i = 0; i < rows.length - 1; i++) { if (cut[i]) continue; for (let k = 0; k < w - 1; k++) { const a = base + i * w + k, b = a + 1, c = a + w, d = c + 1; if (rows[i].r > 1e-5) this.tri(a, b, d); if (rows[i + 1].r > 1e-5) this.tri(a, d, c); } }
    };
    if (o.S2) for (let k = 0; k < seg; k++) strip(k, k + 1, o.S2((k + 0.5) / seg)); else strip(0, seg, S); return this;
  }
  /** solid (tapered) cylinder, base at y */
  cyl(S: Surf, r0: number, r1: number, h: number, x = 0, y = 0, z = 0, o: Opt = {}): this { return this.lathe(S, r1 < 1e-3 ? [[0, 0], [r0, 0], [0, h]] : [[0, 0], [r0, 0], [r1, h], [0, h]], x, y, z, o); }
  /** open tube / ring with thickness t */
  pipe(S: Surf, r: number, t: number, h: number, x = 0, y = 0, z = 0, o: Opt = {}): this { return this.lathe(S, [[r - t, 0], [r, 0], [r, h], [r - t, h], [r - t, 0.001]], x, y, z, o); }
  /** ellipsoid, centre at x,y,z; yr = [from,to] vertical fraction 0..1 for domes */
  ball(S: Surf, r: number | V3, x = 0, y = 0, z = 0, o: Opt & { yr?: V2; inkA?: number; /** height of the picture's middle, -1..1 */ inkC?: number; /** for glass: hand the shader the direction from the centre */ unit?: boolean } = {}): this {
    this.begin(S); const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r, rm = Math.max(rx, ry, rz), seg = sides(o.seg ?? (rm < 0.06 ? 6 : rm < 0.14 ? 8 : rm < 0.35 ? 12 : rm < 0.7 ? 18 : 24), rm), yr = o.yr ?? [0, 1], rn = Math.max(yr[1] - yr[0] < 0.6 ? 2 : 3, Math.round((seg / 2) * (yr[1] - yr[0]))), base = this.out.count, W = seg + 1, R = o.ink ? decalRect(o.ink) : null, ia = o.inkA ?? 1.6;
    for (let i = 0; i <= rn; i++) { const t = yr[0] + ((yr[1] - yr[0]) * i) / rn, ph = Math.PI * (1 - t), yy = Math.cos(ph), rr = Math.sin(ph);
      for (let k = 0; k <= seg; k++) { const a = ((k % seg) / seg) * TAU, sn = Math.sin(a) * rr, cs = Math.cos(a) * rr; let u = 0, v = 0; if (R && cs > -0.05) { u = R[0] + Math.min(1, Math.max(0, 0.5 + Math.atan2(sn, Math.max(1e-3, cs)) / ia)) * R[2]; v = R[1] + Math.min(1, Math.max(0, 0.5 + (yy - (o.inkC ?? 0)) / 1.4)) * R[3]; }
        if (o.unit) this.edge(sn, yy, cs, 0); else this.edge((a > Math.PI + 1e-6 ? a - TAU : a) * rm * 0.7, ph * rm); this.vtx(x + sn * rx, y + yy * ry, z + cs * rz, sn / rx, yy / ry, cs / rz, 0.92 + 0.15 * t, u, v); } }
    for (let i = 0; i < rn; i++) for (let k = 0; k < seg; k++) { const a = base + i * W + k, b = a + 1, c = a + W, d = c + 1; if (i > 0 || yr[0] > 0) this.tri(a, b, d); if (i < rn - 1 || yr[1] < 1) this.tri(a, d, c); }
    return this;
  }
  /** ring in the XZ plane around +Y, centre at x,y,z; ry = half height if not round */
  torus(S: Surf, R: number, r: number, x = 0, y = 0, z = 0, o: Opt & { ry?: number } = {}): this {
    this.begin(S); const seg = sides(o.seg ?? (R < 0.15 ? 10 : R < 0.5 ? 16 : 26), R + r), rs = sides(r < 0.03 ? 4 : r < 0.08 ? 6 : 8, r), base = this.out.count, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, full = Math.abs(a1 - a0 - TAU) < 1e-4, W = rs + 1, ry = o.ry ?? r;
    for (let i = 0; i <= seg; i++) { const a = a0 + ((a1 - a0) * (full ? i % seg : i)) / seg, sn = Math.sin(a), cs = Math.cos(a); for (let k = 0; k <= rs; k++) { const b = ((k % rs) / rs) * TAU, cb = Math.cos(b), sb = Math.sin(b), q = R + cb * r; this.edge(b * r, a * R); this.vtx(x + sn * q, y + sb * ry, z + cs * q, sn * cb, sb * (r / ry), cs * cb); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < rs; k++) { const a = base + i * W + k, b = a + W; this.quad(a, b, b + 1, a + 1); }
    if (!full) for (const e of [0, 1]) { const a = e ? a1 : a0, sn = Math.sin(a), cs = Math.cos(a), nx = e ? cs : -cs, nz = e ? -sn : sn, c = this.vtx(x + sn * R, y, z + cs * R, nx, 0, nz), id: number[] = []; for (let k = 0; k <= rs; k++) { const b = (k / rs) * TAU, q = R + Math.cos(b) * r; id.push(this.vtx(x + sn * q, y + Math.sin(b) * ry, z + cs * q, nx, 0, nz)); } for (let k = 0; k < rs; k++) if (e) this.tri(c, id[k + 1], id[k]); else this.tri(c, id[k], id[k + 1]); }
    return this;
  }
  /** round rod from a to b */
  rod(S: Surf, r: number, a: V3, b: V3, o: Opt & { r2?: number } = {}): this { return this.span(a, b, (l) => { this.lathe(S, [[0, 0], [r, 0], [o.r2 ?? r, l], [0, l]], 0, 0, 0, o); }); }
  /** square stick from a to b */
  stick(S: Surf, w: number, a: V3, b: V3, o: Opt & { d?: number; roll?: number } = {}): this { return this.span(a, b, (l) => { this.box(S, w, l, o.d ?? w, 0, 0, 0, { grain: 'y', ...o }); }, o.roll ?? 0); }
  /** round tube through points (Catmull-Rom) */
  tube(S: Surf, r: number | ((t: number) => number), pts: V3[], o: Opt & { n?: number; closed?: boolean; raw?: boolean; flat?: number } = {}): this {
    this.begin(S); const rf = typeof r === 'number' ? () => r : r, C = o.raw ? null : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed, 'centripetal');
    const n = o.raw ? pts.length - 1 : (o.n ?? Math.max(4, (pts.length - 1) * 3)), rs = sides(o.seg ?? (rf(0.5) < 0.03 ? 4 : rf(0.5) < 0.08 ? 6 : 8), Math.max(rf(0), rf(0.5), rf(1))), W = rs + 1, base = this.out.count, Q: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) Q.push(o.raw ? new THREE.Vector3(...pts[i]) : C!.getPoint(o.closed ? (i % n) / n : i / n));
    const Kp = o.closed || this.flutter ? null : keepRows(n + 1, (a, k, b) => { const A = Q[a], l = _s.subVectors(Q[b], A), t = _n.subVectors(Q[k], A).dot(l) / (l.lengthSq() || 1e-9), ra = rf(a / n); return Math.max(_n.addScaledVector(l, -t).length(), Math.abs(rf(k / n) - ra - (rf(b / n) - ra) * t)); }), last = Kp ? Kp.length - 1 : n, on = Kp && last < n ? new Set(Kp) : null;
    const nor = new THREE.Vector3(), tan = new THREE.Vector3(), prev = new THREE.Vector3(), bin = new THREE.Vector3(), fl = o.flat ?? 1; let s = 0;
    for (let i = 0; i <= n; i++) {
      const a = Q[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = Q[o.closed ? (i + 1) % n : Math.min(n, i + 1)]; tan.subVectors(b, a).normalize();
      if (i === 0) nor.set(Math.abs(tan.y) < 0.9 ? 0 : 1, Math.abs(tan.y) < 0.9 ? 1 : 0, 0).cross(tan).normalize(); else { _q.setFromUnitVectors(prev, tan); nor.applyQuaternion(_q); s += Q[i].distanceTo(Q[i - 1]); }
      prev.copy(tan); if (on && !on.has(i)) continue; bin.crossVectors(tan, nor); const rr = rf(i / n);
      for (let k = 0; k <= rs; k++) { const t = ((k % rs) / rs) * TAU, cs = Math.cos(t), sn = Math.sin(t); this.edge(t * rr, s); this.vtx(Q[i].x + (nor.x * cs + bin.x * sn * fl) * rr, Q[i].y + (nor.y * cs + bin.y * sn * fl) * rr, Q[i].z + (nor.z * cs + bin.z * sn * fl) * rr, nor.x * cs + (bin.x * sn) / fl, nor.y * cs + (bin.y * sn) / fl, nor.z * cs + (bin.z * sn) / fl, 1, 0, 0, this.flutter * (i / n)); }
    }
    for (let i = 0; i < last; i++) for (let k = 0; k < rs; k++) { const a = base + i * W + k, b = a + W; this.quad(a, a + 1, b + 1, b); }
    if (!o.closed) for (const e of [0, 1]) { const q = Q[e ? n : 0], t = tan.copy(e ? Q[n] : Q[0]).sub(e ? Q[n - 1] : Q[1]).normalize(); if (rf(e) < 1e-3) continue; const c = this.vtx(q.x, q.y, q.z, t.x, t.y, t.z); for (let k = 0; k < rs; k++) { const a = base + (e ? last : 0) * W + k; if (e) this.tri(c, a, a + 1); else this.tri(c, a + 1, a); } }
    return this;
  }
  /** helix around +Y */
  coil(S: Surf, R: number | ((t: number) => number), r: number, turns: number, h: number, x = 0, y = 0, z = 0, o: Opt = {}): this { const n = Math.round(turns * (o.seg ?? 10)), pts: V3[] = [], f = typeof R === 'number' ? () => R : R; for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU; pts.push([x + Math.sin(a) * f(t), y + t * h, z + Math.cos(a) * f(t)]); } return this.tube(S, r, pts, { raw: true, seg: 5 }); }
  /** flat outline (x/y) extruded along Z (centred). The bevel `b` is a lighter painted rim. */
  ext(S: Surf, pts: V2[], depth: number, o: Opt & { holes?: V2[][]; inkBox?: [number, number, number, number]; back?: Surf } = {}): this {
    this.begin(S); if (area2(pts) < 0) pts = [...pts].reverse(); const holes = (o.holes ?? []).map((h) => (area2(h) > 0 ? [...h].reverse() : h)), b = Math.min(o.b ?? 0.035, depth * 0.45), hz = depth / 2, R = o.ink ? decalRect(o.ink) : null, ib = o.inkBox ?? bbox(pts), bb = bbox(pts), hh = bb[3] - bb[1] || 1;
    const loops = [pts, ...holes], inset = b > 0 ? loops.map((l) => offset(l, -b)) : loops, F = inset.flat(), T = (y: number): number => 0.93 + (0.12 * (y - bb[1])) / hh, swap = o.grain === 'x';
    const uvOf = (p: V2): V2 => (R ? [R[0] + Math.min(1, Math.max(0, (p[0] - ib[0]) / (ib[2] - ib[0]))) * R[2], R[1] + Math.min(1, Math.max(0, (p[1] - ib[1]) / (ib[3] - ib[1]))) * R[3]] : [0, 0]);
    const tris = THREE.ShapeUtils.triangulateShape(inset[0].map((p) => new THREE.Vector2(...p)), inset.slice(1).map((l) => l.map((p) => new THREE.Vector2(...p))));
    const fc = (z: number, nz: number, e: boolean): number[] => F.map((p) => { if (e) this.edge(0, 0, 0, 0); else this.edge(swap ? p[1] : p[0], swap ? p[0] : p[1]); const u = nz > 0 && !e ? uvOf(p) : [0, 0]; return this.vtx(p[0], p[1], z, 0, 0, nz, T(p[1]), u[0], u[1]); });
    const fi = fc(hz, 1, false), bi = fc(-hz, -1, false); for (const t of tris) { this.tri(fi[t[0]], fi[t[1]], fi[t[2]]); this.tri(bi[t[0]], bi[t[2]], bi[t[1]]); }
    const fe = b > 0 ? fc(hz, 1, true) : fi, be = b > 0 ? fc(-hz, -1, true) : bi; let off = 0;
    for (const l of loops) {
      const n = l.length, en: V2[] = l.map((p, i) => { const q = l[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], k = Math.hypot(dx, dy) || 1; return [dy / k, -dx / k]; }); let s = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, e = en[i], ep = en[(i - 1 + n) % n], nx = en[j], na = e[0] * ep[0] + e[1] * ep[1] > 0.55 ? norm2(e[0] + ep[0], e[1] + ep[1]) : e, nb = e[0] * nx[0] + e[1] * nx[1] > 0.55 ? norm2(e[0] + nx[0], e[1] + nx[1]) : e, A = l[i], B = l[j], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const mk = (p: V2, q: V2, z: number, t: number, ed: boolean): number => { if (ed) this.edge(0, 0, 0, 0); else this.edge(z, t); return this.vtx(p[0], p[1], z, q[0], q[1], 0, T(p[1])); };
        const a1 = mk(A, na, hz - b, s, false), b1 = mk(B, nb, hz - b, s + L, false), a2 = mk(A, na, -hz + b, s, false), b2 = mk(B, nb, -hz + b, s + L, false); this.quad(a1, a2, b2, b1); s += L; if (b <= 0) continue;
        const c1 = mk(A, na, hz - b, s, true), d1 = mk(B, nb, hz - b, s, true), c2 = mk(A, na, -hz + b, s, true), d2 = mk(B, nb, -hz + b, s, true); this.quad(fe[off + i], c1, d1, fe[off + j]); this.quad(c2, be[off + i], be[off + j], d2);
      }
      off += n;
    }
    return this;
  }
  /** Parametric sheet (cloth, paper, petals); two-sided. Position for u,v in 0..1; `fl` = flutter weight; `S2` = crisp per-column material; `len` = size in units for the strokes. */
  sheet(S: Surf, nu: number, nv: number, f: (u: number, v: number) => V3, o: { fl?: (u: number, v: number) => number; ink?: DecalName; two?: boolean; tone?: (u: number, v: number) => number; S2?: (u: number, v: number) => Surf; len?: V2; edge?: boolean } = {}): this {
    this.begin(S); this.phase = this.rng.next(); const R = o.ink ? decalRect(o.ink) : null, S0 = S, L = o.len ?? [1, 1], N: V3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, e = 0.01, a = f(Math.min(1, u + e), v), b = f(Math.max(0, u - e), v), c = f(u, Math.min(1, v + e)), d = f(u, Math.max(0, v - e)); _s.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); _n.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
      if (_s.lengthSq() < 1e-10) { const w = Math.min(0.97, Math.max(0.03, v)), a2 = f(Math.min(1, u + e), w), b2 = f(Math.max(0, u - e), w); _s.set(a2[0] - b2[0], a2[1] - b2[1], a2[2] - b2[2]); }
      if (_n.lengthSq() < 1e-10) { const w = Math.min(0.97, Math.max(0.03, u)), c2 = f(w, Math.min(1, v + e)), d2 = f(w, Math.max(0, v - e)); _n.set(c2[0] - d2[0], c2[1] - d2[1], c2[2] - d2[2]); }
      _s.cross(_n); if (_s.lengthSq() < 1e-20) _s.set(0, 1, 0); _s.normalize(); N.push([_s.x, _s.y, _s.z]);
    }
    for (const side of o.two === false ? [1] : [1, -1]) {
      const put = (i: number, j: number): number => { const u = i / nu, v = j / nv, p = f(u, v), n = N[j * (nu + 1) + i]; if (o.edge) this.edge((u - 0.5) * L[0], (v - 0.5) * L[1], L[0] / 2, L[1] / 2); else this.edge(u * L[0], v * L[1]); return this.vtx(p[0], p[1], p[2], n[0] * side, n[1] * side, n[2] * side, o.tone ? o.tone(u, v) : 1, R ? R[0] + (side > 0 ? u : 1 - u) * R[2] : 0, R ? R[1] + v * R[3] : 0, o.fl ? o.fl(u, v) : this.flutter); };
      const face = (a: number, b: number, c: number, d: number): void => { if (side > 0) { this.tri(a, b, d); this.tri(a, d, c); } else { this.tri(a, d, b); this.tri(a, c, d); } };
      if (o.S2) for (let i = 0; i < nu; i++) { this.S = o.S2((i + 0.5) / nu, 0.5); const base = this.out.count; for (let j = 0; j <= nv; j++) { put(i, j); put(i + 1, j); } for (let j = 0; j < nv; j++) { const a = base + j * 2; face(a, a + 1, a + 2, a + 3); } }
      else { const base = this.out.count, W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) put(i, j); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * W + i; face(a, a + 1, a + W, a + W + 1); } }
    }
    this.S = S0; this.phase = 0; return this;
  }
  /** flat shaded solid: rings of n corners [r,y,twist?] (cut glass, ice, gems, roofs). Every facet has painted edges. */
  facets(S: Surf, n: number, rings: [number, number, number?][], x = 0, y = 0, z = 0, jit = 0): this {
    this.begin(S); const g = this.rng, k: number[] = Array.from({ length: n }, () => 1 + g.range(-jit, jit)), H = rings[rings.length - 1][1] - rings[0][1] || 1;
    const P = rings.map(([r, h, tw]) => Array.from({ length: n }, (_, i): V3 => { const a = ((i + (tw ?? 0)) / n) * TAU; return [x + Math.sin(a) * r * k[i], y + h, z + Math.cos(a) * r * k[i]]; }));
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) {
      const e = (i + 1) % n, A = P[j][i], B = P[j][e], C = P[j + 1][e], D = P[j + 1][i]; const u = [B[0] - A[0] + C[0] - D[0], B[1] - A[1] + C[1] - D[1], B[2] - A[2] + C[2] - D[2]], v = [D[0] - A[0] + C[0] - B[0], D[1] - A[1] + C[1] - B[1], D[2] - A[2] + C[2] - B[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue;
      const w0 = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / 2, w1 = Math.hypot(C[0] - D[0], C[1] - D[1], C[2] - D[2]) / 2, h = Math.hypot(v[0], v[1], v[2]) / 4, put = (p: V3, a: number, b: number, w: number): number => { this.edge(a, b, w, h); return this.vtx(p[0], p[1], p[2], nx / l, ny / l, nz / l, 0.94 + (0.12 * (p[1] - y - rings[0][1])) / H); };
      this.quad(put(A, -w0, -h, w0), put(B, w0, -h, w0), put(C, w1, h, w1), put(D, -w1, h, w1));
    }
    return this;
  }
  /** picture facing +Z, centred at x,y,z */
  card(S: Surf, ink: DecalName, w: number, h: number, x = 0, y = 0, z = 0): this {
    this.begin(S); this.tone = 1; const R = decalRect(ink), id: number[] = []; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.edge((a - 0.5) * w, (b - 0.5) * h); id.push(this.vtx(x + (a - 0.5) * w, y + (b - 0.5) * h, z, 0, 0, 1, 1, R[0] + a * R[2], R[1] + b * R[3])); } this.quad(id[0], id[1], id[2], id[3]); return this;
  }
  /** snow in a globe: four-pointed flakes moved by the vertex shader; r = radius of the swarm around the current origin. mode 0 falls gently, 1 whirls. */
  flakes(S: Surf, n: number, r: number, size: number, mode: 0 | 1 = 0): this {
    const v = this.vary; this.vary = 0; const s0 = { ...S, kind: K.FLAKE, p: mode };
    for (let i = 0; i < n; i++) {
      this.begin(s0); const g = this.rng; let x = 0, y = 0, z = 0; do { x = g.range(-1, 1); y = g.range(-1, 1); z = g.range(-1, 1); } while (x * x + y * y + z * z > 1); x *= r; y *= r; z *= r; const q = size * g.range(0.7, 1.4); this.phase = g.next();
      const o: V3[] = [[q, 0, 0], [0, q, 0], [-q, 0, 0], [0, -q, 0], [0, 0, q], [0, 0, -q]], id = o.map((p) => { this.edge(x, y, z, 0); return this.vtx(x + p[0], y + p[1], z + p[2], p[0], p[1], p[2], 1, 0, 0, r); });
      for (let k = 0; k < 4; k++) { const a = id[k], b = id[(k + 1) % 4]; this.tri(id[4], a, b); this.tri(id[5], b, a); }
    }
    this.phase = 0; this.vary = v; return this;
  }

  // ---------------------------------------------------------------- finish
  private bake(s: Stream, solid: boolean, H: number): THREE.BufferGeometry | null {
    const n = s.count; if (!n) return null; const a = s.v.a;
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), srf = new Uint8Array(n * 4), edg = new Int16Array(n * 4), uv = new Uint16Array(n * 2), sk = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), fx = new Float32Array(n * 2), u8 = (x: number): number => Math.round(Math.min(1, Math.max(0, x)) * 255), i16 = (x: number): number => Math.round(Math.min(7.9, Math.max(-7.9, x)) * 4096);
    for (let i = 0; i < n; i++) {
      const o = i * ST, k = i * 4; for (let j = 0; j < 3; j++) { pos[i * 3 + j] = a[o + j]; nor[k + j] = Math.round(a[o + 3 + j] * 127); }
      // the whole thing is a little cooler and deeper toward the ground, warmer at the top: painted light, not lighting
      const g = solid ? Math.min(1, Math.max(0, a[o + 1] / H)) : 1, lo = (1 - g) * (1 - g); col[k] = u8(a[o + 6] * (1 - 0.1 * lo + 0.03 * g * +solid)); col[k + 1] = u8(a[o + 7] * (1 - 0.07 * lo + 0.015 * g * +solid)); col[k + 2] = u8(a[o + 8] * (1 - 0.01 * lo)); col[k + 3] = u8(a[o + 9]);
      srf[k] = a[o + 10]; srf[k + 1] = u8(a[o + 11]); srf[k + 2] = u8(a[o + 12]); srf[k + 3] = u8(a[o + 13]); for (let j = 0; j < 4; j++) edg[k + j] = i16(a[o + 14 + j]);
      uv[i * 2] = Math.round(a[o + 18] * 65535); uv[i * 2 + 1] = Math.round(a[o + 19] * 65535); sk[k] = a[o + 20]; sw[k] = 255; fx[i * 2] = a[o + 21]; fx[i * 2 + 1] = a[o + 22];
    }
    const g = new THREE.BufferGeometry(), set = (name: string, arr: THREE.TypedArray, k: number, norm = false): void => { g.setAttribute(name, new THREE.BufferAttribute(arr, k, norm)); };
    set('position', pos, 3); set('normal', nor, 4, true); set('aCol', col, 4, true); set('aSrf', srf, 4); set('aEdge', edg, 4); set('aInk', uv, 2, true); set('skinIndex', sk, 4); set('skinWeight', sw, 4, true); set('aFx', fx, 2);
    if (solid) { const A: number[] = [], F: number[] = []; for (let t = 0; t < s.idx.length; t += 3) (a[s.idx[t] * ST + 10] === K.FLAKE ? F : A).push(s.idx[t], s.idx[t + 1], s.idx[t + 2]); if (F.length) { s.idx = A.concat(F); g.userData.casts = A.length; } }
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(s.idx) : new Uint16Array(s.idx), 1)); return g;
  }
  /** on low quality there is no pass for glass, and it joins the rest: crystal becomes smooth and solid, a pane that shines by itself a light, and of anything blown only the contour and the window of light are left, so that one still sees what is inside */
  melt(): void {
    const G = this.glassy, D = this.solid, n = G.count, v0 = D.count; if (!n) return; D.v.need(n * ST); D.v.a.set(G.v.a.subarray(0, n * ST), D.v.n); D.v.n += n * ST; for (const i of G.idx) D.idx.push(v0 + i); const A = D.v.a;
    for (let i = v0; i < v0 + n; i++) {
      const o = i * ST, mode = A[o + 10], own = A[o + 13], shine = own > 0.6, blown = mode < 2 && !shine; for (let j = 6; j < 9; j++) A[o + j] = Math.min(1, A[o + j] * 0.86 + 0.1); A[o + 9] = 1;
      A[o + 10] = shine ? K.GLOW : blown ? K.SHELL : K.GLOSS; A[o + 11] = shine ? 0.34 : 0.85; A[o + 12] = 0; A[o + 13] = shine ? 0.8 : 0; if (mode !== 3) { A[o + 14] = A[o + 15] = 0; A[o + 16] = A[o + 17] = FAR; }
    }
    G.v.n = 0; G.idx.length = 0;
  }
  finish(): { solid: THREE.BufferGeometry; glass: THREE.BufferGeometry | null; tris: number; height: number } {
    occlusion(this.solid.v.a, this.solid.count, this.solid.idx); let h = 0; for (const s of [this.solid, this.glassy]) for (let i = 0; i < s.count; i++) h = Math.max(h, s.v.a[i * ST + 1]);
    return { solid: this.bake(this.solid, true, h || 1)!, glass: this.bake(this.glassy, false, h || 1), tris: (this.solid.idx.length + this.glassy.idx.length) / 3, height: h };
  }
}

// -------------------------------------------------------------------- helpers
/** round the corners of a profile; the new corner points carry flag 2 so that the chamfer between them is painted as an edge */
function roundProfile(p: P2[], b: number): P2[] {
  if (b <= 0 || p.length < 3) return p; const o: P2[] = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], c = p[i], d = p[i + 1], ax = a[0] - c[0], ay = a[1] - c[1], dx = d[0] - c[0], dy = d[1] - c[1], la = Math.hypot(ax, ay), ld = Math.hypot(dx, dy); if (la < 1e-6 || ld < 1e-6 || c[0] < 1e-6 || (ax * dx + ay * dy) / (la * ld) < -0.7) { o.push(c); continue; }
    const ka = Math.min(b, la * 0.42) / la, kd = Math.min(b, ld * 0.42) / ld; o.push([c[0] + ax * ka, c[1] + ay * ka, 2], [c[0] + dx * kd, c[1] + dy * kd, 2]);
  }
  o.push(p[p.length - 1]); return o;
}
/** smooth profile through control points */
export function turned(p: V2[], per = 3): P2[] { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], 0)), false, 'centripetal'), n = (p.length - 1) * per, o: P2[] = []; for (let i = 0; i <= n; i++) { const v = c.getPoint(i / n); o.push([Math.max(0, v.x), v.y]); } if (detail.thin) { const k = keepRows(o.length, (a, m, b) => { const A = o[a], B = o[b], M = o[m], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return Math.abs((M[0] - A[0]) * dy - (M[1] - A[1]) * dx) / l; }, detail.thin * 1.5); return k.map((i) => o[i]); } return o; }
const area2 = (p: V2[]): number => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const norm2 = (x: number, y: number): V2 => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const bbox = (p: V2[]): [number, number, number, number] => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
/** move an outline outward by d (CCW outer loops and CW holes both work) */
function offset(p: V2[], d: number): V2[] { const n = p.length; return p.map((c, i) => { const a = p[(i - 1 + n) % n], b = p[(i + 1) % n], e1 = norm2(c[1] - a[1], a[0] - c[0]), e2 = norm2(b[1] - c[1], c[0] - b[0]), m = norm2(e1[0] + e2[0], e1[1] + e2[1]), k = Math.max(0.35, m[0] * e1[0] + m[1] * e1[1]); return [c[0] + (m[0] * d) / k, c[1] + (m[1] * d) / k] as V2; }); }
/** outlines for `ext` */
export const circle = (r: number, n = 20, x = 0, y = 0, a0 = 0): V2[] => { const k = sides(n, r); return Array.from({ length: k }, (_, i) => { const a = a0 + (i / k) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as V2; }); };
export const star = (n: number, r: number, r2: number, a0 = Math.PI / 2): V2[] => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i / (n * 2)) * TAU, q = i % 2 ? r2 : r; return [Math.cos(a) * q, Math.sin(a) * q] as V2; });
export const rrect = (w: number, h: number, r: number, n = 2): V2[] => { const o: V2[] = []; for (const [cx, cy, a] of [[1, -1, -0.25], [1, 1, 0], [-1, 1, 0.25], [-1, -1, 0.5]]) for (let i = 0; i <= n; i++) { const t = (a + (i / n) * 0.25) * TAU; o.push([cx * (w / 2 - r) + Math.cos(t) * r, cy * (h / 2 - r) + Math.sin(t) * r]); } return o; };
export function spline2(p: V2[], closed = true, per = 4): V2[] { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], 0)), closed, 'centripetal'), n = p.length * per, o: V2[] = []; for (let i = 0; i < n; i++) { const v = c.getPoint(i / (closed ? n : n - 1)); o.push([v.x, v.y]); } return o; }
export const heart = (s: number): V2[] => spline2([[0, -1], [0.62, -0.42], [1, 0.2], [0.82, 0.7], [0.38, 0.78], [0, 0.42], [-0.38, 0.78], [-0.82, 0.7], [-1, 0.2], [-0.62, -0.42]].map(([x, y]) => [x * s, y * s] as V2), true, 3);

/** Painted-in occlusion: rasterise the triangles into a coarse grid, then probe it along each vertex normal. Written to the alpha of the colour. */
function occlusion(a: Float32Array, n: number, idx: number[]): void {
  const C = 0.13, X = 44, Y = 56, Z = 44, ox = (-X / 2) * C, oy = -0.26, oz = (-Z / 2) * C, g = new Float32Array(X * Y * Z);
  const put = (x: number, y: number, z: number): void => { const i = Math.floor((x - ox) / C), j = Math.floor((y - oy) / C), k = Math.floor((z - oz) / C); if (i >= 0 && j >= 0 && k >= 0 && i < X && j < Y && k < Z) g[i + X * (j + Y * k)] = 1; };
  for (let t = 0; t < idx.length; t += 3) {
    const A = idx[t] * ST, B = idx[t + 1] * ST, D = idx[t + 2] * ST; if (a[A + 10] === K.FLAKE) continue; const e = Math.max(Math.hypot(a[B] - a[A], a[B + 1] - a[A + 1], a[B + 2] - a[A + 2]), Math.hypot(a[D] - a[A], a[D + 1] - a[A + 1], a[D + 2] - a[A + 2]), Math.hypot(a[D] - a[B], a[D + 1] - a[B + 1], a[D + 2] - a[B + 2])), m = Math.min(24, Math.max(1, Math.ceil(e / (C * 0.8))));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v; put(a[A] * w + a[B] * u + a[D] * v, a[A + 1] * w + a[B + 1] * u + a[D + 1] * v, a[A + 2] * w + a[B + 2] * u + a[D + 2] * v); }
  }
  for (let k = 0; k < Z; k++) for (let i = 0; i < X; i++) { g[i + X * (Y * k)] = 1; g[i + X * (1 + Y * k)] = 1; }
  const blur = (s: Float32Array): Float32Array => { for (const [st, L2] of [[1, X], [X, Y], [X * Y, Z]] as const) { const d = new Float32Array(s.length); for (let q = 0; q < s.length; q++) { const c = Math.floor(q / st) % L2; d[q] = (s[q] * 2 + (c > 0 ? s[q - st] : 0) + (c < L2 - 1 ? s[q + st] : 0)) * 0.25; } s = d; } return s; }, g1 = blur(g), g2 = blur(g1);
  const smp = (f: Float32Array, x: number, y: number, z: number): number => { const fx = (x - ox) / C - 0.5, fy = (y - oy) / C - 0.5, fz = (z - oz) / C - 0.5, i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), u = fx - i, v = fy - j, w = fz - k; let s = 0; for (let q = 0; q < 8; q++) { const I = i + (q & 1), J = j + ((q >> 1) & 1), L = k + (q >> 2); if (I < 0 || J < 0 || L < 0 || I >= X || J >= Y || L >= Z) continue; s += f[I + X * (J + Y * L)] * (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w); } return s; };
  for (let i = 0; i < n; i++) { const q = i * ST, x = a[q], y = a[q + 1], z = a[q + 2], nx = a[q + 3], ny = a[q + 4], nz = a[q + 5], s1 = smp(g1, x + nx * 0.2, y + ny * 0.2, z + nz * 0.2), s2 = smp(g2, x + nx * 0.45, y + ny * 0.45, z + nz * 0.45); a[q + 9] = Math.min(1, Math.max(0, 1.08 - Math.max(0, s1 - 0.14) * 0.9 - Math.max(0, s2 - 0.1) * 1.0)); }
}
