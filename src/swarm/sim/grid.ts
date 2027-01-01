/** Where things are and how to get there: a spatial hash for the crowd, the solid parts of the arena, and one field of ways per figure so that a crowd flows around walls. Nothing here allocates while the night runs. */
import type { Collider } from '@/levels/types';
import type { StageDef } from '../stages/types';
import { clamp } from '@/core/math';

const HC = 2 /* side of a hash cell */, NC = 1.5 /* side of a way cell */, FAR = 65535;
export class Grid {
  readonly hx: number; readonly hz: number; private readonly round: number; private readonly circle: boolean;
  // hash
  readonly w: number; readonly d: number; readonly head: Int32Array; readonly next = new Int32Array(2048); private readonly x0: number; private readonly z0: number;
  // ways
  readonly nw: number; readonly nd: number; readonly solid: Uint8Array; private readonly near: (Collider[] | null)[]; private readonly field: Uint16Array[]; private readonly queue: Int32Array; private readonly at = [-1, -1, -1, -1]; private readonly plain: boolean;
  constructor(readonly stage: StageDef, slots = 4) {
    const b = stage.land.bounds; this.circle = b.type === 'circle'; this.hx = b.type === 'circle' ? b.r : b.hx; this.hz = b.type === 'circle' ? b.r : b.hz; this.round = b.r;
    this.x0 = -this.hx - 4; this.z0 = -this.hz - 4; this.w = Math.ceil((this.hx * 2 + 8) / HC); this.d = Math.ceil((this.hz * 2 + 8) / HC); this.head = new Int32Array(this.w * this.d);
    this.nw = Math.ceil((this.hx * 2 + 8) / NC); this.nd = Math.ceil((this.hz * 2 + 8) / NC); const n = this.nw * this.nd; this.solid = new Uint8Array(n); this.near = new Array(n).fill(null); this.queue = new Int32Array(n); this.field = Array.from({ length: slots }, () => new Uint16Array(n).fill(FAR));
    const cs = stage.land.colliders; let any = false;
    for (let j = 0; j < this.nd; j++) for (let i = 0; i < this.nw; i++) {
      const x = this.x0 + (i + 0.5) * NC, z = this.z0 + (j + 0.5) * NC, k = j * this.nw + i; let list: Collider[] | null = null;
      for (const c of cs) { const q = gap(c, x, z); if (q < 2.4) (list ??= []).push(c); if (q < 0.45) this.solid[k] = 1; }
      this.near[k] = list; if (stage.land.blocked?.(x, z)) this.solid[k] = 1; if (this.solid[k]) any = true; if (!this.inside(x, z, -0.7)) this.solid[k] = 1;
    }
    this.plain = !any;
  }
  inside(x: number, z: number, r: number): boolean {
    if (this.circle) return x * x + z * z <= (this.round - r) ** 2; const ax = Math.abs(x), az = Math.abs(z); if (ax > this.hx - r || az > this.hz - r) return false;
    const cx = ax - (this.hx - this.round), cz = az - (this.hz - this.round), cr = Math.max(0, this.round - r); return !(cx > 0 && cz > 0 && cx * cx + cz * cz > cr * cr);
  }
  /** back over the rim */
  clampIn(p: { x: number; z: number }, r: number): void {
    if (this.circle) { const d = Math.hypot(p.x, p.z), m = this.round - r; if (d > m) { p.x *= m / d; p.z *= m / d; } return; }
    p.x = clamp(p.x, r - this.hx, this.hx - r); p.z = clamp(p.z, r - this.hz, this.hz - r); const ex = this.hx - this.round, ez = this.hz - this.round, cx = Math.abs(p.x) - ex, cz = Math.abs(p.z) - ez;
    if (cx > 0 && cz > 0) { const d = Math.hypot(cx, cz), m = Math.max(0.01, this.round - r); if (d > m) { p.x = Math.sign(p.x) * (ex + cx * m / d); p.z = Math.sign(p.z) * (ez + cz * m / d); } }
  }
  cell(x: number, z: number): number { return this.cj(z) * this.w + this.ci(x); }
  ci(x: number): number { const i = ((x - this.x0) / HC) | 0; return i < 0 ? 0 : i >= this.w ? this.w - 1 : i; }
  cj(z: number): number { const j = ((z - this.z0) / HC) | 0; return j < 0 ? 0 : j >= this.d ? this.d - 1 : j; }
  private nk(x: number, z: number): number { const i = clamp(((x - this.x0) / NC) | 0, 0, this.nw - 1), j = clamp(((z - this.z0) / NC) | 0, 0, this.nd - 1); return j * this.nw + i; }
  isSolid(x: number, z: number): boolean { return this.solid[this.nk(x, z)] === 1; }
  /** out of colliders; true when it had to move */
  pushOut(p: { x: number; z: number }, r: number): boolean {
    const l = this.near[this.nk(p.x, p.z)]; if (!l) return false; let hit = false;
    for (const c of l) {
      const dx = p.x - c.c[0], dz = p.z - c.c[1];
      if ('r' in c) { const m = c.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2); /* right in the middle every way is as good: this one */ p.x = c.c[0] + (d > 1e-6 ? dx / d : 1) * m; p.z = c.c[1] + (d > 1e-6 ? dz / d : 0) * m; hit = true; } continue; }
      const co = Math.cos(c.rot), sn = Math.sin(c.rot), lx = dx * co - dz * sn, lz = dx * sn + dz * co, qx = clamp(lx, -c.h[0], c.h[0]), qz = clamp(lz, -c.h[1], c.h[1]), ox = lx - qx, oz = lz - qz, d2 = ox * ox + oz * oz; if (d2 >= r * r) continue; let nx: number, nz: number;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + ox / d * r; nz = qz + oz / d * r; } else if (c.h[0] - Math.abs(lx) < c.h[1] - Math.abs(lz)) { nx = Math.sign(lx || 1) * (c.h[0] + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (c.h[1] + r); }
      p.x = c.c[0] + nx * co + nz * sn; p.z = c.c[1] - nx * sn + nz * co; hit = true;
    }
    return hit;
  }
  /** nothing solid on the straight line between two places */
  clear(x: number, z: number, tx: number, tz: number): boolean {
    if (this.plain) return true; const dx = tx - x, dz = tz - z, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 1.2); if (n > 40) return true;
    for (let i = 1; i < n; i++) if (this.solid[this.nk(x + dx * i / n, z + dz * i / n)]) return false; return true;
  }
  /** Field of ways toward (x,z), breadth first over at most `reach` cells. Done again when the goal has moved to another cell. */
  way(slot: number, x: number, z: number, reach = 30): void {
    if (this.plain) return; const k0 = this.nk(x, z), f = this.field[slot]; if (!f || this.at[slot] === k0) return; this.at[slot] = k0; f.fill(FAR);
    const q = this.queue, w = this.nw, s = this.solid; let a = 0, b = 0; q[b++] = k0; f[k0] = 0;
    while (a < b) {
      const k = q[a++], v = f[k] + 1; if (v > reach) break; const i = k % w;
      if (i > 0 && f[k - 1] === FAR && !s[k - 1]) { f[k - 1] = v; q[b++] = k - 1; } if (i < w - 1 && f[k + 1] === FAR && !s[k + 1]) { f[k + 1] = v; q[b++] = k + 1; }
      if (k >= w && f[k - w] === FAR && !s[k - w]) { f[k - w] = v; q[b++] = k - w; } if (k + w < f.length && f[k + w] === FAR && !s[k + w]) { f[k + w] = v; q[b++] = k + w; }
    }
  }
  /** where to walk next on the way to that figure, a few cells ahead; false = no way known */
  follow(slot: number, x: number, z: number, out: { x: number; z: number }): boolean {
    const f = this.field[slot]; if (!f || this.plain) return false; let k = this.nk(x, z), v = f[k]; const w = this.nw;
    out.x = this.x0 + (k % w + 0.5) * NC; out.z = this.z0 + (((k / w) | 0) + 0.5) * NC;
    if (v === FAR) { let b = k; for (let o = 0; o < 8; o++) { const q = k + DI[o] + DJ[o] * w; if (q >= 0 && q < f.length && f[q] < v) { v = f[q]; b = q; } } if (b === k) return false; out.x = this.x0 + (b % w + 0.5) * NC; out.z = this.z0 + (((b / w) | 0) + 0.5) * NC; return true; /* half inside a wall: out of it first */ }
    for (let n = 0; n < 3; n++) { let b = k, bv = v; for (let o = 0; o < 8; o++) { const q = k + DI[o] + DJ[o] * w; if (q < 0 || q >= f.length || f[q] >= bv) continue; if (o > 3 && (this.solid[k + DI[o]] || this.solid[k + DJ[o] * w])) continue; b = q; bv = f[q]; } if (b === k) break; k = b; v = bv; if (n && !this.clear(x, z, this.x0 + (k % w + 0.5) * NC, this.z0 + (((k / w) | 0) + 0.5) * NC)) break; out.x = this.x0 + (k % w + 0.5) * NC; out.z = this.z0 + (((k / w) | 0) + 0.5) * NC; }
    return true;
  }
}
const DI = [-1, 1, 0, 0, -1, 1, -1, 1], DJ = [0, 0, -1, 1, -1, -1, 1, 1];
/** distance from a place to the edge of a collider, negative inside */
function gap(c: Collider, x: number, z: number): number {
  const dx = x - c.c[0], dz = z - c.c[1]; if ('r' in c) return Math.hypot(dx, dz) - c.r; const co = Math.cos(c.rot), sn = Math.sin(c.rot), lx = Math.abs(dx * co - dz * sn) - c.h[0], lz = Math.abs(dx * sn + dz * co) - c.h[1]; return Math.hypot(Math.max(0, lx), Math.max(0, lz)) + Math.min(0, Math.max(lx, lz));
}
