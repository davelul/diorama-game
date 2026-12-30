/**
 * Tiny procedural skeleton writer. Every bone is a 3x4 affine (row major, 12 floats = 3 texels) that maps REST model space straight to
 * the instance's parent space, so the vertex shader only blends two of them. No scene graph, no allocations.
 */
import { clamp } from '@/core/math';
import type { V3 } from './sculpt';

export interface LegDef { hip: V3; knee: V3; foot: V3; /** optional third segment: ankle */ ankle?: V3; /** first bone index; uses 2 (or 3 with ankle) */ bone: number; /** gait phase 0..1 */ ph: number }
/** Precomputed leg. */
export class Leg {
  readonly la: number; readonly lb: number; readonly Ef = new Float64Array(9); readonly Et = new Float64Array(9); readonly Es = new Float64Array(9);
  readonly end: V3; readonly nx: number; readonly ny: number; readonly nz: number; readonly side: number;
  // world-planting state lives in the view, not here
  constructor(readonly d: LegDef) {
    const e = this.end = d.ankle ?? d.foot, h = d.hip, k = d.knee; this.side = Math.sign(h[0]) || 1;
    const ax = k[0] - h[0], ay = k[1] - h[1], az = k[2] - h[2], bx = e[0] - k[0], by = e[1] - k[1], bz = e[2] - k[2];
    this.la = Math.sqrt(ax * ax + ay * ay + az * az); this.lb = Math.sqrt(bx * bx + by * by + bz * bz);
    let nx = (e[1] - h[1]) * az - (e[2] - h[2]) * ay, ny = (e[2] - h[2]) * ax - (e[0] - h[0]) * az, nz = (e[0] - h[0]) * ay - (e[1] - h[1]) * ax; const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    this.nx = nx; this.ny = ny; this.nz = nz; basis(this.Ef, ax / this.la, ay / this.la, az / this.la, nx, ny, nz); basis(this.Et, bx / this.lb, by / this.lb, bz / this.lb, nx, ny, nz);
    if (d.ankle) { const f = d.foot, l = Math.hypot(f[0] - e[0], f[1] - e[1], f[2] - e[2]) || 1; const x = (f[0] - e[0]) / l, y = (f[1] - e[1]) / l, z = (f[2] - e[2]) / l; const q = nx * x + ny * y + nz * z; let a = nx - x * q, b = ny - y * q, c = nz - z * q; const m = Math.sqrt(a * a + b * b + c * c) || 1; a /= m; b /= m; c /= m; basis(this.Es, x, y, z, a, b, c); }
  }
}
/** columns: e1, n x e1, n (stored as 9 floats e1,e2,n) */
function basis(E: Float64Array, x: number, y: number, z: number, nx: number, ny: number, nz: number): void { E[0] = x; E[1] = y; E[2] = z; E[3] = ny * z - nz * y; E[4] = nz * x - nx * z; E[5] = nx * y - ny * x; E[6] = nx; E[7] = ny; E[8] = nz; }

/** A short bowed leg made of one piece: hip to foot, knee pushed out towards `knee`. */
export interface PegDef { hip: V3; knee: V3; foot: V3; bone: number; ph: number }
export class Peg {
  readonly len: number; readonly E = new Float64Array(9); readonly side: number;
  constructor(readonly d: PegDef) {
    const h = d.hip, f = d.foot, k = d.knee; this.side = Math.sign(h[0]) || 1; const x = f[0] - h[0], y = f[1] - h[1], z = f[2] - h[2]; this.len = Math.sqrt(x * x + y * y + z * z);
    const px = k[0] - (h[0] + f[0]) / 2, py = k[1] - (h[1] + f[1]) / 2, pz = k[2] - (h[2] + f[2]) / 2; let nx = y * pz - z * py, ny = z * px - x * pz, nz = x * py - y * px; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; basis(this.E, x / this.len, y / this.len, z / this.len, nx, ny, nz);
  }
}

const T = new Float64Array(12), B = new Float64Array(9);
export class Rig {
  M!: Float32Array; o = 0;
  /** last transformed point */
  px = 0; py = 0; pz = 0;
  at(M: Float32Array, o: number): this { this.M = M; this.o = o; return this; }

  root(i: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, s: number, sy = s): void {
    const M = this.M, o = this.o + i * 12; rot(yaw, pitch, roll);
    M[o] = T[0] * s; M[o + 1] = T[1] * sy; M[o + 2] = T[2] * s; M[o + 3] = x; M[o + 4] = T[4] * s; M[o + 5] = T[5] * sy; M[o + 6] = T[6] * s; M[o + 7] = y; M[o + 8] = T[8] * s; M[o + 9] = T[9] * sy; M[o + 10] = T[10] * s; M[o + 11] = z;
  }
  /** child bone: rotates (yaw ry, pitch rx, roll rz) and scales about a rest-space pivot, then shifts by (tx,ty,tz) in parent space */
  joint(i: number, p: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, tx = 0, ty = 0, tz = 0, sx = 1, sy = sx, sz = sx): void {
    const M = this.M, a = this.o + p * 12, o = this.o + i * 12; rot(ry, rx, rz);
    const m0 = T[0] * sx, m1 = T[1] * sy, m2 = T[2] * sz, m4 = T[4] * sx, m5 = T[5] * sy, m6 = T[6] * sz, m8 = T[8] * sx, m9 = T[9] * sy, m10 = T[10] * sz;
    const x = cx + tx - (m0 * cx + m1 * cy + m2 * cz), y = cy + ty - (m4 * cx + m5 * cy + m6 * cz), z = cz + tz - (m8 * cx + m9 * cy + m10 * cz);
    for (let r = 0; r < 12; r += 4) {
      const A = M[a + r], Bb = M[a + r + 1], C = M[a + r + 2], D = M[a + r + 3];
      M[o + r] = A * m0 + Bb * m4 + C * m8; M[o + r + 1] = A * m1 + Bb * m5 + C * m9; M[o + r + 2] = A * m2 + Bb * m6 + C * m10; M[o + r + 3] = A * x + Bb * y + C * z + D;
    }
  }
  copy(i: number, p: number): void { const M = this.M, a = this.o + p * 12, o = this.o + i * 12; for (let k = 0; k < 12; k++) M[o + k] = M[a + k]; }
  hide(i: number): void { this.M.fill(0, this.o + i * 12, this.o + i * 12 + 12); }
  /** transform a rest point by bone i into px,py,pz */
  pt(i: number, x: number, y: number, z: number): this { const M = this.M, o = this.o + i * 12; this.px = M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]; this.py = M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]; this.pz = M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]; return this; }
  dir(i: number, x: number, y: number, z: number): this { const M = this.M, o = this.o + i * 12; this.px = M[o] * x + M[o + 1] * y + M[o + 2] * z; this.py = M[o + 4] * x + M[o + 5] * y + M[o + 6] * z; this.pz = M[o + 8] * x + M[o + 9] * y + M[o + 10] * z; return this; }

  /** One-piece leg from body bone `b` to the foot (fx,fy,fz) in parent space; stretches a little when it must. */
  peg(l: Peg, b: number, fx: number, fy: number, fz: number, s: number): void {
    const d = l.d, h = d.hip, k = d.knee, f = d.foot; this.dir(b, k[0] - (h[0] + f[0]) / 2, k[1] - (h[1] + f[1]) / 2, k[2] - (h[2] + f[2]) / 2); const kx = this.px, ky = this.py, kz = this.pz;
    this.pt(b, h[0], h[1], h[2]); const hx = this.px, hy = this.py, hz = this.pz, ax = fx - hx, ay = fy - hy, az = fz - hz; let nx = ay * kz - az * ky, ny = az * kx - ax * kz, nz = ax * ky - ay * kx; const n = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= n; ny /= n; nz /= n;
    this.seg(d.bone, l.E, h, hx, hy, hz, ax, ay, az, nx, ny, nz, l.len, s);
  }
  /** Two (or three) segment IK. Body bone `b` carries the hip; the foot tip goes to (fx,fy,fz) in parent space. s = world scale. */
  leg(l: Leg, b: number, fx: number, fy: number, fz: number, s: number, lean = 0): void {
    const d = l.d; this.pt(b, d.hip[0], d.hip[1], d.hip[2]); const hx = this.px, hy = this.py, hz = this.pz;
    // pole: rest knee direction carried by the body
    this.dir(b, d.knee[0] - (d.hip[0] + l.end[0]) * 0.5, d.knee[1] - (d.hip[1] + l.end[1]) * 0.5 + 0.02, d.knee[2] - (d.hip[2] + l.end[2]) * 0.5); const kx = this.px, ky = this.py, kz = this.pz;
    let ex = fx, ey = fy, ez = fz;
    if (d.ankle) { this.dir(b, d.ankle[0] - d.foot[0], 0, d.ankle[2] - d.foot[2]); const f = d.ankle[1] - d.foot[1]; ex += this.px + 0; ey += f * s; ez += this.pz; if (lean) { ex += (hx - fx) * lean; ez += (hz - fz) * lean; } }
    let dx = ex - hx, dy = ey - hy, dz = ez - hz; const la = l.la * s, lb = l.lb * s; let L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5; dx /= L; dy /= L; dz /= L;
    const Lc = clamp(L, Math.abs(la - lb) * 1.02 + 1e-4, (la + lb) * 0.995);
    // when over-reached, let the tip stretch rather than detach
    const str = L > Lc ? L / Lc : 1; L = Lc;
    const q = kx * dx + ky * dy + kz * dz; let ox = kx - dx * q, oy = ky - dy * q, oz = kz - dz * q; const ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1e-5; ox /= ol; oy /= ol; oz /= ol;
    const u = (la * la - lb * lb + L * L) / (2 * L), v = Math.sqrt(Math.max(0, la * la - u * u));
    const Kx = hx + (dx * u + ox * v) * str, Ky = hy + (dy * u + oy * v) * str, Kz = hz + (dz * u + oz * v) * str;
    const Ex = hx + dx * L * str, Ey = hy + dy * L * str, Ez = hz + dz * L * str;
    // plane normal = dir x pole (same handedness as rest)
    const nx = dy * oz - dz * oy, ny = dz * ox - dx * oz, nz = dx * oy - dy * ox;
    this.seg(d.bone, l.Ef, d.hip, hx, hy, hz, Kx - hx, Ky - hy, Kz - hz, nx, ny, nz, l.la, s);
    this.seg(d.bone + 1, l.Et, d.knee, Kx, Ky, Kz, Ex - Kx, Ey - Ky, Ez - Kz, nx, ny, nz, l.lb, s);
    if (d.ankle) { let tx = fx - Ex, ty = fy - Ey, tz = fz - Ez; const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1e-5; tx /= tl; ty /= tl; tz /= tl; const k = nx * tx + ny * ty + nz * tz; let a = nx - tx * k, b2 = ny - ty * k, c = nz - tz * k; const m = Math.sqrt(a * a + b2 * b2 + c * c) || 1; a /= m; b2 /= m; c /= m; this.seg(d.bone + 2, l.Es, d.ankle, Ex, Ey, Ez, tx * tl, ty * tl, tz * tl, a, b2, c, Math.hypot(d.foot[0] - d.ankle[0], d.foot[1] - d.ankle[1], d.foot[2] - d.ankle[2]), s); }
  }
  /** Orient a rest segment (basis E, origin c, length l0) along (ax,ay,az) with plane normal n. Stretches along its axis. */
  seg(i: number, E: Float64Array, c: V3, x: number, y: number, z: number, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, l0: number, s: number): void {
    const l = Math.sqrt(ax * ax + ay * ay + az * az) || 1e-5; basis(B, ax / l, ay / l, az / l, nx, ny, nz); const k = l / l0, M = this.M, o = this.o + i * 12;
    for (let r = 0; r < 3; r++) {
      const a = B[r] * k, b = B[3 + r] * s, n = B[6 + r] * s, q = o + r * 4;
      M[q] = a * E[0] + b * E[3] + n * E[6]; M[q + 1] = a * E[1] + b * E[4] + n * E[7]; M[q + 2] = a * E[2] + b * E[5] + n * E[8];
      M[q + 3] = (r === 0 ? x : r === 1 ? y : z) - (M[q] * c[0] + M[q + 1] * c[1] + M[q + 2] * c[2]);
    }
  }
}
/** R = Ry * Rx * Rz into T (row major 3x4 without translation) */
function rot(y: number, x: number, z: number): void {
  const cy = y ? Math.cos(y) : 1, sy = y ? Math.sin(y) : 0, cx = x ? Math.cos(x) : 1, sx = x ? Math.sin(x) : 0, cz = z ? Math.cos(z) : 1, sz = z ? Math.sin(z) : 0;
  T[0] = cy * cz + sy * sx * sz; T[1] = -cy * sz + sy * sx * cz; T[2] = sy * cx; T[4] = cx * sz; T[5] = cx * cz; T[6] = -sx; T[8] = -sy * cz + cy * sx * sz; T[9] = sy * sz + cy * sx * cz; T[10] = cy * cx;
}
