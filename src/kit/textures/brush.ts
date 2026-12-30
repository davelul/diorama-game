/**
 * The brushes behind the kit's painted textures. Everything is drawn with ordinary 2D canvas shapes: no shader has to be compiled for a texture,
 * a layer takes a few milliseconds, and every stroke is put where somebody wanted it.
 * Coordinates are 0..1 over the tile with v pointing up; shapes that cross the border come back on the other side.
 */
import { Rng } from '@/core/rng';

export type P2 = [number, number];
/** what a stroke leaves behind. t = lighter (+) or darker (−), w = warmer (+) or cooler (−), both −1..1; m = where a coat of paint stays (1) or chips off (0); a = opacity */
export interface Dab { t?: number; w?: number; m?: number; a?: number }
const by = (v: number): number => Math.round(Math.max(0, Math.min(1, v)) * 255);
const css = (d: Dab): string => `rgba(${by(0.5 + (d.t ?? 0) / 2)},${by(0.5 + (d.w ?? 0) / 2)},${by(d.m ?? 1)},${d.a ?? 1})`;

export class Painter {
  readonly R: Rng;
  /** paint: r = tone, g = warmth, b = coat. ink: how much of the drawn line covers the paint */
  constructor(readonly size: number, readonly paint: CanvasRenderingContext2D, readonly ink: CanvasRenderingContext2D, seed: string, /** width : height of the tile in world units */ readonly aspect: number) { this.R = new Rng(seed); }
  base(d: Dab, line = 0): void { const s = this.size; this.paint.fillStyle = css({ ...d, a: 1 }); this.paint.fillRect(0, 0, s, s); const l = by(line); this.ink.fillStyle = `rgb(${l},${l},${l})`; this.ink.fillRect(0, 0, s, s); }
  private round(c: CanvasRenderingContext2D, pts: P2[], fill: string): void {
    const s = this.size; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    c.fillStyle = fill; for (let i = -Math.ceil(x1 - 1); i <= -Math.floor(x0); i++) for (let j = -Math.ceil(y1 - 1); j <= -Math.floor(y0); j++) this.trace(c, pts, i, j, s);
  }
  private trace(c: CanvasRenderingContext2D, q: P2[], i: number, j: number, s: number): void {
    const n = q.length, X = (k: number): number => (q[(k + n) % n][0] + i) * s, Y = (k: number): number => (q[(k + n) % n][1] + j) * s; c.beginPath(); c.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let k = 1; k <= n; k++) c.quadraticCurveTo(X(k), Y(k), (X(k) + X(k + 1)) / 2, (Y(k) + Y(k + 1)) / 2); c.fill();
  }
  /** closed soft-cornered shape */
  shape(pts: P2[], d: Dab): void { this.round(this.paint, pts, css(d)); }
  /** the same into the line layer; v 1 = line, 0 = no line */
  inked(pts: P2[], v = 1, a = 1): void { const l = by(v); this.round(this.ink, pts, `rgba(${l},${l},${l},${a})`); }
  /** outline of a brush stroke along points, thickest in the middle. `ends` 0 = pointed … 1 = blunt */
  strokePts(pts: P2[], w: number, ends = 0): P2[] {
    const A = this.aspect, L: P2[] = [], M: P2[] = [], n = pts.length; for (let k = 0; k < n; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; let dx = (b[0] - a[0]) * A, dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const t = k / (n - 1), h = (w / 2) * (ends + (1 - ends) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.7)); L.push([pts[k][0] - (dy * h) / A, pts[k][1] + dx * h]); M.push([pts[k][0] + (dy * h) / A, pts[k][1] - dx * h]); }
    return [...L, ...M.reverse()];
  }
  /** wavy polyline from a point: length and direction in units of v */
  path(x: number, y: number, len: number, ang: number, bend = 0.1, n = 7): P2[] { const R = this.R, q = R.range(-1, 1) * bend, f = R.range(0, 6), out: P2[] = []; let px = x, py = y, a = ang - q * 0.5; for (let k = 0; k < n; k++) { out.push([px, py]); a += q / n + Math.sin(k * 1.7 + f) * bend * 0.12; px += (Math.cos(a) * len) / (n - 1) / this.aspect; py += (Math.sin(a) * len) / (n - 1); } return out; }
  brush(pts: P2[], w: number, d: Dab, ends = 0.35): void { this.shape(this.strokePts(pts, w, ends), d); }
  line(pts: P2[], w: number, v = 1): void { const s = 1.3 / this.size; this.inked(this.strokePts(pts, w + s * 2, 0), v, 0.45); this.inked(this.strokePts(pts, w, 0), v, 0.8); }
  /** irregular round patch */
  blob(x: number, y: number, rx: number, ry = rx, rough = 0.18, n = 9, rot = 0): P2[] { const R = this.R, A = this.aspect, c = Math.cos(rot), s = Math.sin(rot); return Array.from({ length: n }, (_, k): P2 => { const a = (k / n) * Math.PI * 2, q = 1 + R.range(-rough, rough), u = Math.cos(a) * rx * q, v = Math.sin(a) * ry * q; return [x + (u * c - v * s) / A, y + u * s + v * c]; }); }
  /** a cut stone: rounded, slightly crooked box between two corners */
  block(x0: number, y0: number, x1: number, y1: number, r: number, crook = 0): P2[] {
    const R = this.R, A = this.aspect, j = (): number => R.range(-crook, crook), q = Math.min(r, (y1 - y0) * 0.45, ((x1 - x0) * A) * 0.45), u = q / A; const c: P2[] = [[x0 + j() / A, y0 + j()], [x1 + j() / A, y0 + j()], [x1 + j() / A, y1 + j()], [x0 + j() / A, y1 + j()]];
    // two points close to each corner make the soft curve hug it
    return [[c[0][0], c[0][1] + q], [c[0][0] + u * 0.25, c[0][1] + q * 0.25], [c[0][0] + u, c[0][1]], [c[1][0] - u, c[1][1]], [c[1][0] - u * 0.25, c[1][1] + q * 0.25], [c[1][0], c[1][1] + q], [c[2][0], c[2][1] - q], [c[2][0] - u * 0.25, c[2][1] - q * 0.25], [c[2][0] - u, c[2][1]], [c[3][0] + u, c[3][1]], [c[3][0] + u * 0.25, c[3][1] - q * 0.25], [c[3][0], c[3][1] - q]];
  }
  /** paint inside a shape only */
  within(pts: P2[], fn: () => void): void {
    const c = this.paint, s = this.size; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    c.save(); c.beginPath(); const n = pts.length; for (let i = -Math.ceil(x1 - 1); i <= -Math.floor(x0); i++) for (let j = -Math.ceil(y1 - 1); j <= -Math.floor(y0); j++) { const X = (k: number): number => (pts[k % n][0] + i) * s, Y = (k: number): number => (pts[k % n][1] + j) * s; c.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let k = 1; k <= n; k++) c.quadraticCurveTo(X(k), Y(k), (X(k) + X(k + 1)) / 2, (Y(k) + Y(k + 1)) / 2); } c.clip(); fn(); c.restore();
  }
  /** a stone in a wall: flat colour, light upper lip, darker foot, sometimes one stroke across; takes the joint colour away underneath itself */
  laid(pts: P2[], d: Dab, o: { lip?: number; foot?: number; edge?: number; mark?: number } = {}): void {
    const R = this.R; let y0 = 9, y1 = -9, x0 = 9, x1 = -9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
    const e = o.edge ?? (y1 - y0) * 0.13, t = d.t ?? 0, w = d.w ?? 0; this.inked(pts, 0); this.shape(pts, d);
    this.within(pts, () => {
      const foot = this.path(x0 - 0.02, y0 + e * 0.35, (x1 - x0) * this.aspect + 0.04, 0, 0.05, 5), lip = this.path(x0 - 0.02, y1 - e * 0.2, (x1 - x0) * this.aspect + 0.04, 0, 0.04, 5);
      this.brush(foot, e * 2.1, { t: t - (o.foot ?? 0.22), w: w - 0.25, m: d.m }, 1); this.brush(lip, e * 1.1, { t: t + (o.lip ?? 0.26), w: w + 0.12, m: d.m }, 1);
      if (R.next() < (o.mark ?? 0.3)) this.brush(this.path(R.range(x0, x1), R.range(y0 + e, y1 - e), (x1 - x0) * this.aspect * 0.5, R.range(-0.5, 0.5), 0.3, 4), e * 0.9, { t: t + R.pick([-0.12, 0.1]), w, m: d.m, a: 0.8 });
    });
  }
}
