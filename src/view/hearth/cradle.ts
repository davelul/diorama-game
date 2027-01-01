/**
 * What the star hangs over: carved moonstone with inlays of night-blue, gold along every edge that matters, and signs that glow. Built with the towers' own bench (view/towers/make.ts),
 * so it is one draw call in the material all towers already wear. Everything is drawn for a star of size 1 whose heart is at height `R` over the foot.
 *
 *   altar    stands on the ground or a terrace; the stem grows with R (R at least 3.1). Footprint radius 2.3
 *   crown    sits on a tower, a mast, a roof: a gold collar and four short claws, reaching 1.75 below the heart. Radius 1.8, collar 0.9
 *   crescent hangs on a wall or stands on a pole behind the star: a carved moon, open side up; it touches what is behind it 0.75 back. For clock towers, gables, the bow of a ship
 *   none     only the star: for a furnace, a hollow tree, the mouth of a cave
 * Rings of improvement (`r1`, `r2`, `r3`) are parts of their own round the heart and wait folded up until the star has earned them.
 * The stone language is for everyone: `claw` (a curved horn of stone with an inlay and gold edges), `slab` (an octagonal step), STONE, GOLD, INLAY.
 */
import { metal, paint, type Surf } from '../towers/paint';
import { Make, turned, type V2, type V3 } from '../towers/make';
import { finish, type Design } from '../towers/rig';
import { detail } from '@/core/detail';
import { GLYPHS, type Crystals } from './crystal';

export type CradleKind = 'altar' | 'crown' | 'crescent' | 'none';
const TAU = Math.PI * 2;
export const STONE = paint('#f1edf4'), STONE_LOW = paint('#c4c6e4'), INLAY = paint('#31408c', 0.25), /** the ONE trim gold of the world, highlight and shade. Always a thin edge, under a tenth of what one sees of a thing, never a solid tip. Mixed paler than it looks: the metal paint deepens it, and in daylight this comes out as #e9b64e */ GOLD = metal('#ecc678', 0.86), GOLD_LIGHT = metal('#ffe6a0', 0.9), GOLD_DEEP = metal('#b9783a', 0.8);

/** smooth path in the (radius, height) plane with its tangent */
function curve(P: V2[]): ((t: number) => { r: number; y: number; dr: number; dy: number }) & { len: number } {
  const n = P.length - 1, at = (i: number): V2 => P[Math.min(n, Math.max(0, i))]; const f = (t: number): V2 => { const x = Math.min(0.9999, Math.max(0, t)) * n, i = Math.floor(x), u = x - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), g = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u); return [g(0), g(1)]; };
  const N = 48, L = [0]; for (let i = 1; i <= N; i++) { const a = f((i - 1) / N), q = f(i / N); L.push(L[i - 1] + Math.hypot(q[0] - a[0], q[1] - a[1])); } const len = L[N], even = (t: number): number => { const w = Math.min(1, Math.max(0, t)) * len; let i = 1; while (i < N && L[i] < w) i++; return (i - 1 + (w - L[i - 1]) / (L[i] - L[i - 1] || 1)) / N; };   // t measured along the path, so that signs keep their shape
  const g = (t: number): { r: number; y: number; dr: number; dy: number } => { const u = even(t), p = f(u), a = f(u - 0.01), b = f(u + 0.01), dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return { r: p[0], y: p[1], dr: dr / l, dy: dy / l }; }; return Object.assign(g, { len });
}
export interface ClawOpt { /** width across and depth, along t */ w: (t: number) => number; d: (t: number) => number; rows?: number; /** where the gold cap begins, 1 = none */ cap?: number; /** signs on the back, from … to */ signs?: [number, number, number]; /** when the wave of light reaches it */ wave?: number; seed?: number }
/**
 * A horn of stone that follows a path in the (radius, height) plane, at angle `a` round Y: four carved sides, an inlay down the back with glowing signs, gold along both back edges, a gold cap.
 * `c` takes the signs (they glow with the star); leave it out for dead stone.
 */
export function claw(b: Make, c: Crystals | null, a: number, path: V2[], o: ClawOpt): void {
  const P = curve(path), n = o.rows ?? 9, cap = o.cap ?? 0.93;
  // place: along t, across (-1..1 of the half width), out of the back by `out` beyond the surface
  const pt = (t: number, q: number, depth: number, out = 0): V3 => { const p = P(t), d = o.d(t) * 0.5 * depth + out; return [q * o.w(t) * 0.5, p.y - p.dr * d, p.r + p.dy * d]; };
  const side = (S: Surf, t0: number, t1: number, k: number, grow = 0): void => {
    const T = (v: number): number => t0 + (t1 - t0) * v, L: V2 = [0.5, 2.6 * (t1 - t0)], m = Math.max(2, Math.round(k * (t1 - t0)));
    b.sheet(S, 1, m, (u, v) => { const p = pt(T(v), u * 2 - 1, 1, grow); p[0] *= 1 + grow * 3; return p; }, { two: false, edge: true, len: L }); b.sheet(S, 1, m, (u, v) => { const p = pt(T(v), 1 - u * 2, -1, -grow); p[0] *= 1 + grow * 3; return p; }, { two: false, edge: true, len: L });
    for (const s of [1, -1]) b.sheet(S, 1, m, (u, v) => { const e = s > 0 ? 1 - u * 2 : u * 2 - 1, p = pt(T(v), s, e, e * grow); p[0] *= 1 + grow * 3; return p; }, { two: false, edge: true, len: L });
  };
  b.at([0, 0, 0], () => {
    side(STONE, 0, cap, n); if (cap < 1) { side(GOLD, cap, 0.999, n * 2, 0.014); side(GOLD_LIGHT, cap - 0.012, cap + 0.006, n * 9, 0.03); side(GOLD_DEEP, cap - 0.045, cap - 0.033, n * 9, 0.008); } // a thin cap: pale collar, and a line engraved under it
    b.sheet(INLAY, 1, n, (u, v) => pt(0.07 + (cap - 0.13) * v, (u * 2 - 1) * 0.58, 1, 0.012), { two: false });   // the inlay, a finger's breadth inside the edges
    for (const s of [1, -1]) b.tube(GOLD, (t) => 0.030 * (1 - 0.35 * t), Array.from({ length: n + 1 }, (_, i) => pt((i / n) * cap, s * 0.98, 0.98)), { raw: true, seg: 5 });
  }, [0, a, 0]);
  if (c && o.signs) { const [t0, t1, k] = o.signs; c.at([0, 0, 0], () => { for (let i = 0; i < k; i++) { const t = t0 + ((t1 - t0) * i) / Math.max(1, k - 1), s = o.w(t) * 0.5, l = s / P.len; c.stroke(GLYPHS[(i * 3 + (o.seed ?? 0) * 7) % GLYPHS.length], 1, 0.15, (x, y) => pt(t + y * l, (x * s) / (o.w(t) * 0.5), 1, 0.026), (o.wave ?? 0) + t * 0.45, ((i * 0.37 + (o.seed ?? 0) * 0.23) % 1)); } }, [0, a, 0]); }
}
/** an octagonal (or n-sided) step with a bevelled edge */
export const slab = (b: Make, S: Surf, r: number, h: number, y: number, o: { n?: number; bevel?: number; taper?: number } = {}): void => { const v = o.bevel ?? 0.07; b.at([0, y, 0], () => b.facets(S, o.n ?? 8, [[r * (o.taper ?? 1), 0, 0.5], [r, h - v, 0.5], [r - v, h, 0.5], [0, h, 0.5]])); };
/** signs round an n-sided step, `per` on each side, standing up */
export function band(c: Crystals, r: number, y: number, s: number, n = 8, per = 2, wave = 0): void {
  const ap = r * Math.cos(Math.PI / n), w = 2 * r * Math.sin(Math.PI / n); for (let i = 0; i < n; i++) c.at([0, 0, 0], () => { for (let k = 0; k < per; k++) { const x0 = ((k + 0.5) / per - 0.5) * w * 0.84; c.stroke(GLYPHS[(i * per + k * 3 + 1) % GLYPHS.length], s, s * 0.15, (x, q) => [x0 + x, y + q, ap + 0.014], wave, (i * 0.31 + k * 0.17) % 1); } }, [0, ((i + 0.5) / n) * TAU + Math.PI / n, 0]);
}

/** gold that comes with improvement, all centred on the heart */
function rings(b: Make, R: number): void {
  b.at([0, R, 0], () => {
    // 1: a hoop, aslant, with cut studs
    b.part('r1', [0, 0, 0], () => { b.pipe(GOLD, 2.02, 0.05, 0.15, 0, -0.075, 0, { seg: 56 }); b.pipe(STONE, 2.045, 0.03, 0.07, 0, -0.035, 0, { seg: 56 }); b.ring(6, 2.0, (i) => b.facets(i % 2 ? STONE : INLAY, 4, [[0, -0.24], [0.16, 0], [0, 0.24]])); });
    // 2: a sun of blades lying flat
    b.part('r2', [0, 0, 0], () => { b.pipe(GOLD, 2.34, 0.08, 0.1, 0, -0.05, 0, { seg: 56 }); b.ring(12, 2.32, (i) => b.at([0, 0, 0], () => { const k = i % 3 ? 0.62 : 1, P = (g: number): V2[] => [[-0.25 * k - g, 0], [0.25 * k + g, 0], [0.15 * k + g, 0.42 * k], [0, 1.1 * k + g * 3], [-0.15 * k - g, 0.42 * k]]; b.ext(GOLD, P(0), 0.05, { b: 0.01 }); b.at([0, 0.03, 0], () => b.ext(STONE, P(-0.05), 0.09, { b: 0.02 })); }, [Math.PI / 2, 0, 0])); });
    // 3: a small gold halo over it all, for the spare star
    b.part('r3', [0, 3.5, 0], () => { b.pipe(GOLD, 0.66, 0.06, 0.07, 0, -0.035, 0, { seg: 28 }); b.ring(4, 0.64, () => b.at([0, 0, 0], () => b.ext(GOLD, [[-0.12, 0], [0.12, 0], [0, 0.42]], 0.06, { b: 0.015 }), [Math.PI / 2, 0, 0])); });
  });
}
function altar(b: Make, c: Crystals, R: number): void {
  const lip = R - 1.95, w = (lip + 0.62) * 0.5;   // height of the bowl's lip
  b.at([0, 0, 0], () => b.facets(STONE_LOW, 8, [[1.5, -1.9, 0.5], [2.12, -0.7, 0.5], [2.27, 0.02, 0.5]])); // the foundation goes down into the ground, so a slope never leaves it hanging
  slab(b, STONE_LOW, 2.34, 0.26, 0, { taper: 0.97 }); slab(b, GOLD, 1.965, 0.05, 0.255, { bevel: 0.02 }); slab(b, STONE, 1.92, 0.4, 0.3, { bevel: 0.09 }); b.at([0, 0, 0], () => b.facets(INLAY, 8, [[1.935, 0.36, 0.5], [1.935, 0.58, 0.5]])); band(c, 1.935, 0.47, 0.19, 8, 3, 0.05);
  // stem and bowl, turned from one block
  b.lathe(STONE, turned([[1.05, 0.66], [0.74, 0.82], [0.5, w], [0.56, lip - 0.5], [0.86, lip - 0.2], [1.12, lip - 0.04]], 3), 0, 0, 0, { seg: 26 }); b.torus(GOLD, 0.56, 0.075, 0, w, 0, { seg: 20 });
  b.lathe(STONE, [[1.04, lip - 0.12], [1.17, lip - 0.10], [1.20, lip + 0.02], [1.04, lip + 0.02]], 0, 0, 0, { seg: 32 }); b.lathe(GOLD, [[1.13, lip + 0.015], [1.21, lip + 0.015], [1.20, lip + 0.07], [1.05, lip + 0.07], [1.0, lip - 0.03]], 0, 0, 0, { seg: 32 }); b.lathe(INLAY, [[1.02, lip - 0.02], [0.8, lip - 0.14], [0, lip - 0.2]], 0, 0, 0, { seg: 26 });
  // a flower of stone holds the bowl, every petal hemmed with gold
  for (const [n, r0, r1, y0, y1, wd, S, off] of [[8, 0.56, 1.52, lip - 0.72, lip + 0.13, 0.50, STONE, 0]] as [number, number, number, number, number, number, Surf, number][]) b.ring(n, 0, () => { const f = (u: number, v: number): V3 => { const x = u * 2 - 1, k = Math.pow(Math.max(0, Math.sin(Math.min(1, 0.24 + v * 0.76) * Math.PI)), 0.6); return [x * wd * k, y0 + (y1 - y0) * (0.55 * v + 0.45 * v * v) + 0.04 * x * x * k, r0 + (r1 - r0) * Math.sin(v * 1.45) - 0.2 * x * x * k]; }; b.sheet(S, 4, 6, f, { edge: true, len: [0.8, 1], tone: (_u, v) => 0.8 + 0.28 * v }); b.tube(GOLD, (t) => 0.034 * Math.sin(0.15 + t * 2.84), [0.62, 0.78, 0.9, 0.97, 1].map((v) => f(0, v)).concat([0.97, 0.9, 0.78, 0.62].map((v) => f(1, v))), { raw: true, seg: 4 }); }, (off * TAU) / n);
  const H: V2[] = [[1.46, 0.5], [2.06, lip * 0.5 + 0.42], [2.36, lip + 0.2], [2.2, R - 1.05], [1.74, R - 0.4]]; for (let i = 0; i < 4; i++) claw(b, c, (i + 0.5) * (TAU / 4), H, { w: (t) => 0.74 - 0.18 * t - 0.5 * t * t * t, d: (t) => 0.58 - 0.16 * t - 0.37 * t * t * t, signs: [0.2, 0.62, 4], wave: 0.1, seed: i });
  // crystals have grown out of the foot since it fell
  for (let i = 0; i < 4; i++) c.at([Math.sin(i * TAU / 4 + 0.12) * 1.86, 0.24, Math.cos(i * TAU / 4 + 0.12) * 1.86], () => c.lives(0.14 + 0.2 * i, () => c.cluster(4, [0.95, 0.7, 1.15, 0.8][i], 0.15, 0.6, i + 1)), [0, i * TAU / 4, 0]);
  wheel(c, -1.5); glow(c, lip - 0.05, 1.0);
  tips(c, R + 0.02, 1.62);
}
function crown(b: Make, c: Crystals, R: number): void {
  const y = R - 1.75; b.lathe(STONE_LOW, [[0.86, 0], [0.98, 0], [0.98, 0.14], [0.86, 0.2]], 0, y, 0, { seg: 28 }); b.torus(GOLD, 0.975, 0.032, 0, y + 0.14, 0, { seg: 28 }); b.lathe(STONE, turned([[0.84, 0.14], [0.8, 0.26], [1.05, 0.42], [1.28, 0.52]], 3), 0, y, 0, { seg: 28 }); b.lathe(STONE, [[1.22, 0.44], [1.34, 0.46], [1.36, 0.56], [1.2, 0.56]], 0, y, 0, { seg: 32 }); b.lathe(GOLD, [[1.28, 0.555], [1.365, 0.555], [1.355, 0.61], [1.2, 0.61], [1.16, 0.52]], 0, y, 0, { seg: 32 }); b.lathe(INLAY, [[1.18, 0.54], [0.8, 0.42], [0, 0.36]], 0, y, 0, { seg: 26 });
  const H: V2[] = [[0.94, y + 0.1], [1.5, y + 0.3], [1.78, y + 0.78], [1.6, y + 1.32]]; for (let i = 0; i < 4; i++) claw(b, c, (i + 0.5) * (TAU / 4), H, { w: (t) => 0.5 - 0.1 * t - 0.33 * t * t * t, d: (t) => 0.4 - 0.1 * t - 0.25 * t * t * t, rows: 7, signs: [0.28, 0.58, 2], wave: 0.1, seed: i });
  wheel(c, -1.05); glow(c, y + 0.56, 1.14); tips(c, R - 0.1, 1.5);
}
function crescent(b: Make, c: Crystals, R: number): void {
  const A = 2.35, n = 26, out: V2[] = [], inn: V2[] = []; for (let i = 0; i <= n; i++) { const a = -A + (2 * A * i) / n, k = Math.pow(Math.cos((a / A) * (Math.PI / 2)), 0.8); out.push([Math.sin(a) * 2.05, -Math.cos(a) * 2.05]); inn.push([Math.sin(a) * (2.03 - 0.72 * k), -Math.cos(a) * (2.03 - 0.72 * k) + 0.06 * k]); }
  const moon = (s: number, off: number): V2[] => { const q = [...out.map((p): V2 => [p[0] * s, p[1] * s + off]), ...inn.reverse().map((p): V2 => p)]; inn.reverse(); return q; };
  const tip = (r: number, lo: number, hi: number): void => { b.facets(STONE, 4, [[0, lo], [r, 0], [0, hi]]); b.facets(GOLD, 4, [[r * 0.84, -0.06], [r + 0.028, -0.022], [r + 0.028, 0.022], [r * 0.84, 0.06]]); };   // white stone in a thin band of gold
  b.at([0, R, -0.42], () => { b.ext(STONE, moon(1, 0), 0.42, { b: 0.05 }); const M = (k0: number, k1: number): V2[] => { const o1: V2[] = [], o2: V2[] = []; for (let i = 3; i <= n - 3; i++) { const p = out[i], q = inn[i]; o1.push([p[0] + (q[0] - p[0]) * k0, p[1] + (q[1] - p[1]) * k0]); o2.push([p[0] + (q[0] - p[0]) * k1, p[1] + (q[1] - p[1]) * k1]); } return [...o1, ...o2.reverse()]; }; b.at([0, 0, 0.215], () => b.ext(INLAY, M(0.2, 0.8), 0.03, { b: 0 }));
    for (const P of [out, inn]) b.tube(GOLD, (t) => 0.022 + 0.05 * Math.sin(t * Math.PI), P.map((p): V3 => [p[0], p[1], 0.2]), { raw: true, seg: 5 }); for (const s of [1, -1]) b.at([Math.sin(A) * 2.04 * s, -Math.cos(A) * 2.04, 0], () => tip(0.2, -0.34, 0.5), [0, 0, -s * 0.5]);
    b.at([0, -2.05, 0], () => tip(0.28, -0.55, 0.34)); });
  c.at([0, R, -0.42], () => { for (let i = -3; i <= 3; i++) { const a = i * 0.42, r = 1.69 + 0.012 * i * i; c.at([Math.sin(a) * r, -Math.cos(a) * r, 0.236], () => c.stroke(GLYPHS[(i * 3 + 10) % GLYPHS.length], 0.36 - 0.02 * i * i, 0.055, (x, y) => [x, y, 0], 0.1 + Math.abs(i) * 0.08, (i * 0.37 + 2) % 1), [0, 0, a]); } });
}
/** the wheel of signs that turns flat under the star and carries it */
function wheel(c: Crystals, y: number): void {
  c.wheel(-0.22, () => { c.ring(1.5, 0.075, y, { deep: 0.25 }); c.ring(1.1, 0.03, y, { deep: 0.25 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; c.at([Math.sin(a) * 1.27, y, Math.cos(a) * 1.27], () => c.stroke(GLYPHS[i], 0.27, 0.05, (x, q) => [x, 0, -q], 0, (i * 0.37) % 1, 0), [0, a + Math.PI, 0]); } });
  c.wheel(0.31, () => { const p: V2[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 0.34 : 1.02; p.push([Math.sin(a) * r, Math.cos(a) * r]); } c.stroke([p], 1, 0.04, (x, q) => [x, y + 0.02, -q], 0, 0.4, 0.1); c.ring(0.62, 0.028, y + 0.02, { gaps: 5, deep: 0.25 }); });
}
/** light standing in the bowl like water, and the star's own picture in it */
const glow = (c: Crystals, y: number, r: number): void => { c.ring(r, r, y, { seg: 26, t: 0.06, deep: 0.72 }); c.ring(r * 0.74, r * 0.74, y + 0.006, { seg: 24, t: 0.04, deep: 0.5 }); for (const [n, q, w, d] of [[4, 0.66, 0.2, 0.25], [4, 0.44, 0.13, 0]] as const) for (let i = 0; i < n; i++) c.at([0, y + 0.012 + 0.006 * (d === 0 ? 1 : 0), 0], () => c.fill([[[0, r * q], [w * r, 0], [-w * r, 0]]], (x, p) => [x, 0, -p], 0.02, d), [0, (i * TAU) / n + (d === 0 ? TAU / 8 : 0), 0]); };
/** four small lights over the claws: the star's health, a quarter each */
const tips = (c: Crystals, y: number, r: number): void => { for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4); c.lives(0.12 + 0.24 * i, () => c.at([Math.sin(a) * r, y, Math.cos(a) * r], () => c.gem({ up: 0.3, down: 0.2, r: 0.11, n: 4 }), [0, a, 0])); } };

const cache = new Map<string, Design>();
/** The cradle and its rings. Signs and crystals go into `c`, which the star wears too. */
export function cradle(kind: CradleKind, R: number, c: Crystals): Design {
  const key = `hearth-${kind}-${R.toFixed(2)}-${detail.name}`, b = new Make(key); if (kind === 'altar') altar(b, c, R); else if (kind === 'crown') crown(b, c, R); else if (kind === 'crescent') crescent(b, c, R); rings(b, R);
  let d = cache.get(key); if (!d) cache.set(key, (d = finish(b, key, 'lens', 1, () => { /* posed by Hearth */ }))); return d;
}
