/** Arc-length parameterised Catmull-Rom path. Shared by the sim (enemy walking) and art (drawing the road). */
import { clamp } from '@/core/math';

export type P2 = [number, number];
/** Where the opening of a road's or route's gate is, in arc length. Pests are born at s = 0 and are EF.INSIDE until their body has passed it. */
export const gateS = (p: { gate?: { s: number } }): number => p.gate?.s ?? 3;
/** Beyond the opening pests are EF.FRESH for this many units: everybody can see them, nobody shoots yet. */
export const GATE_GRACE = 4;
export interface PathSample { x: number; z: number; tx: number; tz: number }

export class Path {
  readonly length: number;
  /** dense samples: x,z,tx,tz per entry at uniform arc length `step` */
  private data: Float32Array;
  private n: number;
  readonly step = 0.25; /** see GateDef.brisk */ brisk: { to: number; mul: number } | null = null;
  constructor(readonly points: P2[], readonly width: number, readonly id = 0, readonly air = false, /** arc length of the gate's mouth, and its width */ readonly gate = 3, readonly gateW = width) {
    const fine: P2[] = [];
    const p = points;
    const at = (i: number): P2 => p[clamp(i, 0, p.length - 1)];
    for (let i = 0; i < p.length - 1; i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      const seg = Math.max(8, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 8));
      for (let k = 0; k < seg; k++) fine.push(centripetal(a, b, c, d, k / seg));
    }
    fine.push([...p[p.length - 1]] as P2);
    const cum = [0];
    for (let i = 1; i < fine.length; i++) cum.push(cum[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    this.length = cum[cum.length - 1];
    this.n = Math.max(2, Math.floor(this.length / this.step) + 1);
    this.data = new Float32Array(this.n * 4);
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      const s = Math.min(this.length, i * this.step);
      while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const f = clamp((s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]), 0, 1);
      this.data[i * 4] = fine[j][0] + (fine[j + 1][0] - fine[j][0]) * f;
      this.data[i * 4 + 1] = fine[j][1] + (fine[j + 1][1] - fine[j][1]) * f;
    }
    for (let i = 0; i < this.n; i++) {
      const a = Math.max(0, i - 1) * 4, b = Math.min(this.n - 1, i + 1) * 4;
      let dx = this.data[b] - this.data[a], dz = this.data[b + 1] - this.data[a + 1];
      const l = Math.hypot(dx, dz) || 1;
      this.data[i * 4 + 2] = dx / l; this.data[i * 4 + 3] = dz / l;
    }
  }
  /** Position and unit tangent at arc length s; `lane` is a signed offset to the right of travel, in units. */
  at(s: number, lane = 0, out: PathSample = { x: 0, z: 0, tx: 0, tz: 0 }): PathSample {
    const f = clamp(s / this.step, 0, this.n - 1.0001);
    const i = Math.floor(f), k = f - i, a = i * 4, b = Math.min(this.n - 1, i + 1) * 4, d = this.data;
    out.tx = d[a + 2] + (d[b + 2] - d[a + 2]) * k;
    out.tz = d[a + 3] + (d[b + 3] - d[a + 3]) * k;
    out.x = d[a] + (d[b] - d[a]) * k - out.tz * lane;
    out.z = d[a + 1] + (d[b + 1] - d[a + 1]) * k + out.tx * lane;
    return out;
  }
  /** Closest point: returns distance to centre line and arc length there. */
  nearest(x: number, z: number): { d: number; s: number } {
    // Neighbours are at most one step apart: from a sample k steps further away than some known distance, the next k cannot be the nearest.
    // A coarse walk gives that distance; the fine one then leaps over most of the road and still finds the first nearest sample.
    const D = this.data, n = this.n, inv = 1 / this.step; let cap = 1e18; for (let i = 0; i < n; i += 12) { const dx = D[i * 4] - x, dz = D[i * 4 + 1] - z, q = dx * dx + dz * dz; if (q < cap) cap = q; } cap = Math.sqrt(cap);
    let best = 1e9, bi = 0;
    for (let i = 0; i < n;) { const dx = D[i * 4] - x, dz = D[i * 4 + 1] - z, q = dx * dx + dz * dz; if (q < best) { best = q; bi = i; } const k = ((Math.sqrt(q) - cap) * inv) | 0; i += k > 1 ? k : 1; }
    return { d: Math.sqrt(best), s: bi * this.step };
  }
}
function centripetal(p0: P2, p1: P2, p2: P2, p3: P2, t: number): P2 {
  const e = 0.5;
  const d = (a: P2, b: P2): number => Math.max(1e-4, Math.pow(Math.hypot(a[0] - b[0], a[1] - b[1]), e));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a: P2, b: P2, ta: number, tb: number): P2 => { const w = tb - ta < 1e-6 ? 0 : (u - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; };
  const a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2), b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}
