/** Little solid things that fly, bounce on the real terrain, roll, come to rest flat, and are swept away. CPU physics, ≤ 420 alive. */
import * as THREE from 'three';
import { lookQ, mulQ, Q, type Solids } from './solids';
import type { Ground } from './common';
import { rnd } from './common';

export interface DebrisDef { shape: number; rich?: boolean; size: readonly [number, number]; life?: readonly [number, number]; bounce?: number; drag?: number; gravity?: number; /** half thickness at size 1, to rest on the ground */ rest?: number; spin?: number; aspect?: readonly [number, number, number]; glow?: number; /** ignores wind-ish slowdown; sticks (long, along Z) settle along their length */ }
const N = 420;
/** A definition with every field in place. The loop below reads fourteen kinds of thing; with optional fields the engine kept throwing its compiled version away and making it again. */
class Kind {
  readonly shape: number; readonly rich: boolean; readonly bounce: number; readonly drag: number; readonly gravity: number; readonly rest: number; readonly glow: number; readonly ax: number; readonly ay: number; readonly az: number;
  constructor(d: DebrisDef) { this.shape = d.shape; this.rich = !!d.rich; this.bounce = d.bounce ?? 0.42; this.drag = d.drag ?? 0; this.gravity = d.gravity ?? 15; this.rest = d.rest ?? 0.1; this.glow = d.glow ?? 0; const a = d.aspect; this.ax = a ? a[0] : 1; this.ay = a ? a[1] : 1; this.az = a ? a[2] : 1; }
}
const kinds = new Map<DebrisDef, Kind>();
const kindOf = (d: DebrisDef): Kind => { let k = kinds.get(d); if (!k) kinds.set(d, k = new Kind(d)); return k; };
export class Debris {
  private px = new Float32Array(N); private py = new Float32Array(N); private pz = new Float32Array(N); private vx = new Float32Array(N); private vy = new Float32Array(N); private vz = new Float32Array(N);
  private qx = new Float32Array(N); private qy = new Float32Array(N); private qz = new Float32Array(N); private qw = new Float32Array(N); private wx = new Float32Array(N); private wy = new Float32Array(N); private wz = new Float32Array(N);
  private s = new Float32Array(N); private t = new Float32Array(N); private life = new Float32Array(N); private yaw = new Float32Array(N); private rest = new Uint8Array(N); private d: (Kind | null)[] = new Array(N).fill(null); private c1: THREE.Color[] = new Array(N); private c2: THREE.Color[] = new Array(N); private head = 0;
  /** optional magnet: rises toward a point near the end of life instead of shrinking (income coins) */
  private tx = new Float32Array(N); private ty = new Float32Array(N); private tz = new Float32Array(N); private mag = new Uint8Array(N);
  /** called when something drops into water */
  onSplash: (x: number, y: number, z: number, size: number) => void = () => {};
  alive = 0;
  constructor(private ground: Ground, private light: Solids, private rich: Solids) {}
  spawn(d: DebrisDef, x: number, y: number, z: number, vx: number, vy: number, vz: number, c1: THREE.Color, c2: THREE.Color = c1, size = 1, delay = 0): number {
    const i = this.head; this.head = (this.head + 1) % N; this.px[i] = x; this.py[i] = y; this.pz[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz; const a = rnd(0, 6.28), b = Math.random() * 2 - 1, e = Math.sqrt(1 - b * b), h = rnd(0, 3.1), sh = Math.sin(h); this.qx[i] = Math.cos(a) * e * sh; this.qy[i] = b * sh; this.qz[i] = Math.sin(a) * e * sh; this.qw[i] = Math.cos(h);
    const w = d.spin ?? 14; this.wx[i] = rnd(-w, w); this.wy[i] = rnd(-w, w); this.wz[i] = rnd(-w, w); this.s[i] = rnd(d.size[0], d.size[1]) * size; this.t[i] = -delay; const l = d.life; this.life[i] = l ? rnd(l[0], l[1]) : rnd(1.6, 3); this.yaw[i] = rnd(0, 6.28); this.rest[i] = 0; this.d[i] = kindOf(d); this.c1[i] = c1; this.c2[i] = c2; this.mag[i] = 0; return i;
  }
  /** after spawn(): stream to a point during the last half second */
  collect(i: number, x: number, y: number, z: number): void { this.tx[i] = x; this.ty[i] = y; this.tz[i] = z; this.mag[i] = 1; }
  update(dt: number): void {
    const g = this.ground; let n = 0; const sub = dt > 0.024 ? 2 : 1, h = dt / sub;
    for (let i = 0; i < N; i++) {
      const d = this.d[i]; if (!d) continue; this.t[i] += dt; const t = this.t[i]; if (t < 0) continue; if (t > this.life[i]) { this.d[i] = null; continue; } n++;
      const r = d.rest * this.s[i]; let left = this.life[i] - t;
      if (this.mag[i] && left < 0.5) { const k = 1 - Math.pow(1 - Math.min(1, dt / Math.max(dt, left)), 1.6); this.px[i] += (this.tx[i] - this.px[i]) * k; this.py[i] += (this.ty[i] - this.py[i]) * k + dt * 3 * left; this.pz[i] += (this.tz[i] - this.pz[i]) * k; this.wy[i] = 16; this.rest[i] = 0; this.spinQ(i, dt); }
      else if (!this.rest[i]) for (let u = 0; u < sub; u++) {
        const gr = d.gravity, dr = Math.exp(-(d.drag || 0.25) * h); this.vy[i] -= gr * h; this.vx[i] *= dr; this.vz[i] *= dr; if (d.drag) this.vy[i] *= dr;
        this.px[i] += this.vx[i] * h; this.py[i] += this.vy[i] * h; this.pz[i] += this.vz[i] * h; const x = this.px[i], z = this.pz[i];
        if (g.edge(x, z) < 0) { if (this.py[i] < -7) { this.d[i] = null; break; } this.spinQ(i, h); continue; } // over the edge of the cabinet shelf
        const gy = g.y(x, z), wa = g.def.waterY;
        if (wa !== null && gy < wa - 0.12 && this.py[i] < wa && this.vy[i] < 0) { this.onSplash(x, wa, z, this.s[i]); this.d[i] = null; break; }
        if (this.py[i] < gy + r) {
          const e = 0.35, nx = g.y(x - e, z) - g.y(x + e, z), nz = g.y(x, z - e) - g.y(x, z + e), l = Math.sqrt(nx * nx + (2 * e) * (2 * e) + nz * nz), ux = nx / l, uy = 2 * e / l, uz = nz / l; this.py[i] = gy + r; const vn = this.vx[i] * ux + this.vy[i] * uy + this.vz[i] * uz;
          if (vn < 0) { const b = d.bounce * (vn < -1.1 ? 1 : 0), f = 0.72; this.vx[i] = (this.vx[i] - vn * ux) * f - vn * b * ux; this.vy[i] = (this.vy[i] - vn * uy) * f - vn * b * uy; this.vz[i] = (this.vz[i] - vn * uz) * f - vn * b * uz; const k = 0.55; this.wx[i] = this.wx[i] * k + this.vz[i] * 2 * (1 - k) / Math.max(r, 0.08) * 0.4; this.wz[i] = this.wz[i] * k - this.vx[i] * 2 * (1 - k) / Math.max(r, 0.08) * 0.4; this.wy[i] *= k; }
          if (Math.sqrt(this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i] + this.vz[i] * this.vz[i]) < 0.7) { // lie down along the slope
            const s = 1 - Math.exp(-16 * h), pitch = Math.atan2(nz, 2 * e), roll = -Math.atan2(nx, 2 * e), cy = Math.cos(this.yaw[i] / 2), sy = Math.sin(this.yaw[i] / 2); const hx = Math.sin(pitch / 2), hw = Math.cos(pitch / 2), zz = Math.sin(roll / 2), zw = Math.cos(roll / 2); mulQ(hx * zw, hx * zz, hw * zz, hw * zw, 0, sy, 0, cy);
            const dot = this.qx[i] * Q.x + this.qy[i] * Q.y + this.qz[i] * Q.z + this.qw[i] * Q.w, sg = dot < 0 ? -1 : 1; this.qx[i] += (Q.x * sg - this.qx[i]) * s; this.qy[i] += (Q.y * sg - this.qy[i]) * s; this.qz[i] += (Q.z * sg - this.qz[i]) * s; this.qw[i] += (Q.w * sg - this.qw[i]) * s; this.norm(i); this.wx[i] *= 0.7; this.wy[i] *= 0.7; this.wz[i] *= 0.7; this.vx[i] *= 0.8; this.vz[i] *= 0.8; if (Math.abs(dot) > 0.9995) { this.rest[i] = 1; break; } continue;
          }
        }
        this.spinQ(i, h);
      }
      if (!this.d[i]) continue; left = this.life[i] - t; const k = this.mag[i] ? Math.min(1, left / 0.1) : Math.min(1, left / 0.35), s = this.s[i] * k * (t < 0.05 ? 0.4 + t * 12 : 1), b = d.rich ? this.rich : this.light;
      b.push(d.shape, this.px[i], this.py[i] - (this.mag[i] ? 0 : (1 - k) * r * 2), this.pz[i], this.qx[i], this.qy[i], this.qz[i], this.qw[i], s * d.ax, s * d.ay, s * d.az, this.c1[i], this.c2[i], d.glow * (1 - t / this.life[i]));
    }
    this.alive = n;
  }
  private spinQ(i: number, h: number): void { const x = this.wx[i] * h * 0.5, y = this.wy[i] * h * 0.5, z = this.wz[i] * h * 0.5, a = this.qx[i], b = this.qy[i], c = this.qz[i], w = this.qw[i]; this.qx[i] = a + x * w + y * c - z * b; this.qy[i] = b + y * w + z * a - x * c; this.qz[i] = c + z * w + x * b - y * a; this.qw[i] = w - x * a - y * b - z * c; this.norm(i); }
  private norm(i: number): void { const l = 1 / (Math.sqrt(this.qx[i] * this.qx[i] + this.qy[i] * this.qy[i] + this.qz[i] * this.qz[i] + this.qw[i] * this.qw[i]) || 1); this.qx[i] *= l; this.qy[i] *= l; this.qz[i] *= l; this.qw[i] *= l; }
  clear(): void { this.d.fill(null); }
}
void lookQ;
