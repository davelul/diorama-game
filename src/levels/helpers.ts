/** Pure helpers for writing def.ts (no three.js). */
import { clamp, smooth } from '@/core/math';
import { Path } from '@/sim/path';
import type { PathDef, PlotDef } from './types';

/** Bake a height function into a lazily filled grid with bilinear lookup: makes any `height` ~0.05 µs. Use for the terrain; add decks/bridges on top with exact maths. */
export function gridHeight(f: (x: number, z: number) => number, hx: number, hz: number, step = 0.25): (x: number, z: number) => number {
  const nx = Math.ceil((2 * hx) / step) + 3, nz = Math.ceil((2 * hz) / step) + 3; const g = new Float32Array(nx * nz).fill(NaN);
  const at = (i: number, j: number): number => { const k = j * nx + i; let v = g[k]; if (v !== v) v = g[k] = f((i - 1) * step - hx, (j - 1) * step - hz); return v; };
  return (x, z) => {
    const u = clamp((x + hx) / step + 1, 0, nx - 1.001), v = clamp((z + hz) / step + 1, 0, nz - 1.001); const i = u | 0, j = v | 0, a = u - i, b = v - j;
    const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1), s = at(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
  };
}
/** Returns a height function where roads are flattened to a smoothed longitudinal profile and std plots to small level pads.
 *  `lift` raises/lowers the road relative to terrain; `profile(pathIndex, s, terrainHeight)` may override the road height (causeways, low roads). */
export function shapeGround(terrain: (x: number, z: number) => number, paths: PathDef[], plots: PlotDef[], o: { lift?: number; shoulder?: number; pad?: number; padFade?: number; profile?: (path: number, s: number, h: number) => number } = {}): (x: number, z: number) => number {
  const P = paths.map((p) => new Path(p.pts, p.width)); const sh = o.shoulder ?? 2.2;
  const prof = P.map((p, pi) => { const n = Math.ceil(p.length) + 1; const raw: number[] = []; for (let i = 0; i < n; i++) { const c = p.at(i); const h = terrain(c.x, c.z) + (o.lift ?? 0); raw.push(o.profile ? o.profile(pi, i, h) : h); } return raw.map((_, i) => { let s = 0, w = 0; for (let k = -4; k <= 4; k++) { const j = clamp(i + k, 0, n - 1), g = 5 - Math.abs(k); s += raw[j] * g; w += g; } return s / w; }); });
  const roadH = (pi: number, s: number): number => { const a = prof[pi], f = clamp(s, 0, a.length - 1.001), i = f | 0; return a[i] + (a[i + 1] - a[i]) * (f - i); };
  const ground = (x: number, z: number): number => {
    let h = terrain(x, z), W = 0, S = 0, K = 0;
    P.forEach((p, i) => { const q = p.nearest(x, z); const k = smooth(p.width / 2 + sh, p.width / 2 - 0.1, q.d); if (k > 0) { const w = k * k + 1e-6; W += w; S += roadH(i, q.s) * w; K = Math.max(K, k); } });
    if (W > 0) h += (S / W - h) * K;
    return h;
  };
  const pad = o.pad ?? 1.5, fade = o.padFade ?? 1.4; const std = plots.filter((p) => p.kind === 'std').map((p) => ({ x: p.x, z: p.z, h: ground(p.x, p.z) }));
  return (x, z) => { let h = ground(x, z); for (const p of std) { const d = Math.hypot(x - p.x, z - p.z); if (d < pad + fade) h += (p.h - h) * smooth(pad + fade, pad, d); } return h; };
}
/** A barricade plot on the centre line of road `path` at arc length `s`, rotated across the road. `rot` = road heading (0 = +Z). */
export function pathPlot(paths: PathDef[], path: number, s: number): PlotDef {
  const q = new Path(paths[path].pts, paths[path].width).at(s); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' };
}
