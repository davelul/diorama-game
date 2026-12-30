/**
 * LandField: everything the landscape kit knows about a diorama's ground, sampled once on a 1/8-unit grid and shared by terrain, grass, scatter and plinth.
 * `landOf(def)` is cached per level definition.
 */
import type { LevelDef } from '@/levels/types';
import { Path } from '@/sim/path';
import { clamp, clamp01, smooth } from '@/core/math';
import { boundsHalf, outlineSdf } from './outline';

export const CELL = 0.125;
export const PLOT_R = 1.45;
export interface FieldSample { x: number; z: number; h: number; /** rise over run: 0 flat, 1 = 45°, >1.5 cliff */ slope: number; /** signed distance to the road edge (negative on the road) */ road: number; /** arc length along the nearest road */ along: number; /** signed distance to the edge of the nearest plot pad */ plot: number; /** distance to the diorama's cut edge */ edge: number; /** height above still water (large when there is none) */ water: number; /** 0 = enclosed hollow, 1 = open */ ao: number; /** >0 ridge, <0 hollow */ curv: number }

export class LandField {
  readonly nx: number; readonly nz: number; readonly x0: number; readonly z0: number;
  readonly h: Float32Array; readonly gx: Float32Array; readonly gz: Float32Array; /** the same slopes with the small bumps ironed out of gentle ground, crisp on cliffs: what light and shade are drawn from */ readonly cx: Float32Array; readonly cz: Float32Array; readonly aoGrid: Float32Array; readonly curvGrid: Float32Array;
  /** signed lateral offset from the nearest road centre line, clamped to ±9 */
  readonly lat: Float32Array; readonly arc: Float32Array; readonly half: Float32Array;
  /** the same two for the paint: where roads share their way, the first one keeps its wheel tracks and the other joins at its edge, so that the drawing never jumps in the middle */
  readonly lane: Float32Array; readonly run: Float32Array;
  readonly plotD: Float32Array;
  /** 1 where a road runs inside its gate: kept clear like any road, but nothing is drawn there (the hill goes on above it) */ readonly within: Uint8Array;
  readonly paths: Path[];
  hMin = 1e9; hMax = -1e9;
  constructor(readonly def: LevelDef, readonly ground: (x: number, z: number) => number) {
    const [hx, hz] = boundsHalf(def.bounds); const pad = 4;
    this.nx = pad * 2 + Math.ceil((hx * 2) / CELL) + 1; this.nz = pad * 2 + Math.ceil((hz * 2) / CELL) + 1; this.x0 = -hx - pad * CELL; this.z0 = -hz - pad * CELL;
    const { nx, nz, x0, z0 } = this, N = nx * nz;
    const h = this.h = new Float32Array(N); this.gx = new Float32Array(N); this.gz = new Float32Array(N); this.aoGrid = new Float32Array(N).fill(1); this.curvGrid = new Float32Array(N);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const v = h[k] = ground(x0 + i * CELL, z0 + j * CELL); if (outlineSdf(def.bounds, x0 + i * CELL, z0 + j * CELL) <= 0) { if (v < this.hMin) this.hMin = v; if (v > this.hMax) this.hMax = v; } }
    const at = (i: number, j: number): number => h[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      this.gx[k] = (at(i + 1, j) - at(i - 1, j)) / (CELL * 2); this.gz[k] = (at(i, j + 1) - at(i, j - 1)) / (CELL * 2);
      this.curvGrid[k] = clamp((h[k] - (at(i + 4, j) + at(i - 4, j) + at(i, j + 4) + at(i, j - 4)) * 0.25) * 3, -1, 1);
    }
    this.cx = this.iron(this.gx); this.cz = this.iron(this.gz); for (let k = 0; k < N; k++) { const w = smooth(0.55, 1.0, Math.hypot(this.gx[k], this.gz[k])); this.cx[k] += (this.gx[k] - this.cx[k]) * w; this.cz[k] += (this.gz[k] - this.cz[k]) * w; }
    // horizon AO on a quarter grid, then bilinear
    const R = [2, 4, 8, 14, 22, 34], q = 4, qx = Math.ceil(nx / q) + 1, qz = Math.ceil(nz / q) + 1, lo = new Float32Array(qx * qz);
    for (let j = 0; j < qz; j++) for (let i = 0; i < qx; i++) {
      const ci = Math.min(nx - 1, i * q), cj = Math.min(nz - 1, j * q), c = h[cj * nx + ci]; let occ = 0;
      for (let a = 0; a < 10; a++) { const dx = Math.cos(a * 0.6283185), dz = Math.sin(a * 0.6283185); let m = 0; for (const r of R) { const ii = Math.round(ci + dx * r), jj = Math.round(cj + dz * r); if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) break; const t = (h[jj * nx + ii] - c) / (r * CELL); if (t > m) m = t; } occ += m / Math.sqrt(1 + m * m); }
      lo[j * qx + i] = Math.pow(1 - occ / 10, 1.35);
    }
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const u = i / q, v = j / q, iu = Math.floor(u), iv = Math.floor(v), f = u - iu, g = v - iv, o = iv * qx + iu; this.aoGrid[k] = (lo[o] * (1 - f) + lo[o + 1] * f) * (1 - g) + (lo[o + qx] * (1 - f) + lo[o + qx + 1] * f) * g; }
    // roads
    this.lat = new Float32Array(N).fill(9); this.arc = new Float32Array(N); this.half = new Float32Array(N).fill(1.5); this.within = new Uint8Array(N);
    this.paths = def.paths.map((p, i) => new Path(p.pts, p.width, i));
    const best = new Float32Array(N).fill(1e9), near = new Float32Array(N).fill(1e9), own = new Int8Array(N).fill(-1); this.lane = new Float32Array(N).fill(9); this.run = new Float32Array(N);
    for (const p of this.paths) {
      const mouth = (def.paths[p.id]?.gate?.s ?? -99) - 0.9, st = 0.25, n = Math.ceil(p.length / st), R2 = p.width / 2 + 5, o = { x: 0, z: 0, tx: 0, tz: 0 };
      const S: number[] = []; for (let s = 0; s <= n; s++) { const q2 = p.at(Math.min(p.length, s * st), 0, o); S.push(q2.x, q2.z); }
      // let the road run off the cut edge instead of stopping short of it
      const E = 24; if (outlineSdf(def.bounds, S[0], S[1]) > -6) { p.at(0.01, 0, o); const sx = S[0], sz = S[1]; for (let e = 1; e <= E; e++) S.unshift(sx - o.tx * st * e, sz - o.tz * st * e); }
      const off = S.length / 2 - 1 - n;
      for (let s = 0; s < n + off; s++) {
        const ax = S[s * 2], az = S[s * 2 + 1], bx = S[s * 2 + 2] - ax, bz = S[s * 2 + 3] - az, l2 = bx * bx + bz * bz || 1e-6, len = Math.sqrt(l2);
        // coarse stepping: every segment paints a disc; skip segments for far cells by painting far discs only every 4th
        const RR = s % 4 === 0 ? R2 : p.width / 2 + 1.2;
        const i0 = Math.max(0, Math.floor((ax - RR - x0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((ax + RR - x0) / CELL)), j0 = Math.max(0, Math.floor((az - RR - z0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((az + RR - z0) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const px = x0 + i * CELL - ax, pz = z0 + j * CELL - az; const t = clamp01((px * bx + pz * bz) / l2), dx = px - bx * t, dz = pz - bz * t, d = dx * dx + dz * dz, k = j * nx + i;
          if (d < best[k]) { best[k] = d; const dd = Math.sqrt(d); this.lat[k] = Math.min(9, dd) * (dx * -bz + dz * bx > 0 ? 1 : -1); this.arc[k] = (s - off) * st + t * len; this.within[k] = this.arc[k] < mouth ? 1 : 0; this.half[k] = p.width / 2; }
          if (d < near[k] && (own[k] === p.id || own[k] < 0 || Math.abs(this.lane[k]) > this.paths[own[k]].width / 2 + 0.05)) { near[k] = d; own[k] = p.id; this.lane[k] = Math.min(9, Math.sqrt(d)) * (dx * -bz + dz * bx > 0 ? 1 : -1); this.run[k] = (s - off) * st + t * len; }
        }
      }
    }
    this.plotD = new Float32Array(N).fill(9);
    for (const p of def.plots) { const rr = PLOT_R, R3 = rr + 4; const i0 = Math.max(0, Math.floor((p.x - R3 - x0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((p.x + R3 - x0) / CELL)), j0 = Math.max(0, Math.floor((p.z - R3 - z0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((p.z + R3 - z0) / CELL)); if (p.kind === 'path') continue; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(x0 + i * CELL - p.x, z0 + j * CELL - p.z) - rr, k = j * nx + i; if (d < this.plotD[k]) this.plotD[k] = d; } }
  }
  /** two passes of a running mean, about 1 unit wide */
  private iron(src: Float32Array): Float32Array {
    const { nx, nz } = this, R = 4; let a = src, b = new Float32Array(src.length);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < nz; j++) { const o = j * nx; let s = 0; for (let i = -R; i <= R; i++) s += a[o + clamp(i, 0, nx - 1)]; for (let i = 0; i < nx; i++) { b[o + i] = s / (2 * R + 1); s += a[o + Math.min(nx - 1, i + R + 1)] - a[o + Math.max(0, i - R)]; } }
      const c = new Float32Array(src.length); for (let i = 0; i < nx; i++) { let s = 0; for (let j = -R; j <= R; j++) s += b[clamp(j, 0, nz - 1) * nx + i]; for (let j = 0; j < nz; j++) { c[j * nx + i] = s / (2 * R + 1); s += b[Math.min(nz - 1, j + R + 1) * nx + i] - b[Math.max(0, j - R) * nx + i]; } }
      a = c; b = new Float32Array(src.length);
    } return a;
  }
  /** unit normal of the calm slopes (see cx, cz) */
  calm(x: number, z: number, out: [number, number, number] = [0, 1, 0]): [number, number, number] { const a = -this.grid(this.cx, x, z), b = -this.grid(this.cz, x, z), l = 1 / Math.sqrt(1 + a * a + b * b); out[0] = a * l; out[1] = l; out[2] = b * l; return out; }
  /** bilinear lookup in any of the grids */
  grid(a: Float32Array, x: number, z: number): number {
    const u = clamp((x - this.x0) / CELL, 0, this.nx - 1.001), v = clamp((z - this.z0) / CELL, 0, this.nz - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * this.nx + i;
    return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + this.nx] * (1 - f) + a[k + this.nx + 1] * f) * g;
  }
  height(x: number, z: number): number { return this.grid(this.h, x, z); }
  /** unit normal */
  normal(x: number, z: number, out: [number, number, number] = [0, 1, 0]): [number, number, number] { const a = -this.grid(this.gx, x, z), b = -this.grid(this.gz, x, z), l = 1 / Math.sqrt(1 + a * a + b * b); out[0] = a * l; out[1] = l; out[2] = b * l; return out; }
  slope(x: number, z: number): number { return Math.hypot(this.grid(this.gx, x, z), this.grid(this.gz, x, z)); }
  ao(x: number, z: number): number { return this.grid(this.aoGrid, x, z); }
  /** signed distance to the road edge (negative = on the road) */
  road(x: number, z: number): number { const k = this.idx(x, z); return Math.abs(this.lat[k]) - this.half[k]; }
  /** the same for paint: a road ends in the doorway of its gate */
  drawn(k: number): number { return this.within[k] ? 4 : Math.abs(this.lat[k]) - this.half[k]; }
  plot(x: number, z: number): number { return this.grid(this.plotD, x, z); }
  edge(x: number, z: number): number { return -outlineSdf(this.def.bounds, x, z); }
  /** true where the walkable height is a bridge, deck or roof rather than ground */
  deck(x: number, z: number): boolean { return Math.abs(this.def.height(x, z) - this.height(x, z)) > 0.25; }
  idx(x: number, z: number): number { return clamp(Math.round((z - this.z0) / CELL), 0, this.nz - 1) * this.nx + clamp(Math.round((x - this.x0) / CELL), 0, this.nx - 1); }
  sampleIdx(k: number, o: FieldSample): FieldSample {
    const i = k % this.nx, j = (k - i) / this.nx; o.x = this.x0 + i * CELL; o.z = this.z0 + j * CELL; o.h = this.h[k]; o.slope = Math.hypot(this.gx[k], this.gz[k]); o.road = Math.abs(this.lat[k]) - this.half[k]; o.along = this.arc[k]; o.plot = this.plotD[k]; o.ao = this.aoGrid[k]; o.curv = this.curvGrid[k];
    o.water = this.def.waterY === null ? 99 : o.h - this.def.waterY; o.edge = -outlineSdf(this.def.bounds, o.x, o.z); return o;
  }
  sample(x: number, z: number, o: FieldSample = newSample()): FieldSample { this.sampleIdx(this.idx(x, z), o); o.x = x; o.z = z; o.h = this.height(x, z); o.slope = this.slope(x, z); o.edge = this.edge(x, z); o.water = this.def.waterY === null ? 99 : o.h - this.def.waterY; return o; }
}
export const newSample = (): FieldSample => ({ x: 0, z: 0, h: 0, slope: 0, road: 9, along: 0, plot: 9, edge: 9, water: 99, ao: 1, curv: 0 });
const cache = new WeakMap<LevelDef, LandField>();
/** The shared ground field of a level. Pass `ground` once (or via buildTerrain) when `def.height` contains bridges or decks. */
export function landOf(def: LevelDef, ground?: (x: number, z: number) => number): LandField {
  let f = cache.get(def); if (!f || (ground && f.ground !== ground)) cache.set(def, f = new LandField(def, ground ?? def.height)); return f;
}
