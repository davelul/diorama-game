/**
 * Everything below tree height: bushes, hedges, ferns, flowers, mushrooms, water plants, desert plants, crops, climbers and litter. One spot = one clump, sized to sit in 0.35 u grass.
 * Same hand as the trees: few, large, simple shapes in two or three tones that still read from the play camera. A flower is one clear mark of colour, not a botanical model.
 */
import { lerp, smooth } from '@/core/math';
import { definePlants, type Brush } from './plant';
import { add, anyPerp, cross, mixV, norm, randDir, type Puff, type Sculpt, type V3 } from './sculpt';
import { limb, vine } from '../trees';
import type { SprayName } from './sprays';

const TAU = Math.PI * 2, GA = 2.39996; const pick = <T>(l: number, a: [T, T, T]): T => a[l];
const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k]; const polar = (a: number, q: number, y = 0): V3 => [Math.cos(a) * q, y, Math.sin(a) * q];
const plain = (s: Sculpt, rough = 0.8, trans = 0): void => { s.use(null); s.rough = rough; s.trans = trans; s.flutter = 0; s.branch = 0; s.sun = null; };
/** direction that leaves the axis at angle `a`, raised by `el`, and the matching up */
const rise = (a: number, el: number): [V3, V3] => { const d = polar(a, 1); return [norm([d[0] * Math.cos(el), Math.sin(el), d[2] * Math.cos(el)]), norm([-d[0] * Math.sin(el), Math.cos(el), -d[2] * Math.sin(el)])]; };

// ---------------------------------------------------------------- shrubs
interface ShrubOpts { h: [number, number]; w: [number, number]; n: [number, number, number]; size: number; spray: SprayName; leaf: string; leaf2: string; hang?: number; trans?: number; whole?: number; dense?: number }
/** one big mass off the middle, a few smaller ones leaning on it */
function shrub(b: Brush, o: ShrubOpts): { puffs: Puff[]; H: number; W: number } {
  const { s, r, lod } = b, H = r.range(...o.h), W = r.range(...o.w), n = pick(lod, o.n), leaf = b.col('leaf', o.leaf), sun = b.col('leaf2', o.leaf2), a0 = r.next() * TAU, puffs: Puff[] = []; s.swayTop = H; s.swayAmt = H * 0.03;
  for (let i = 0; i < n; i++) { const a = a0 + i * GA, q = i ? r.range(0.50, 0.68) * W : W * 0.12, k = i ? r.range(0.36, 0.52) : 0.66, h = i ? H * r.range(0.42, 0.72) : H; puffs.push({ c: polar(a, q, h * 0.46), r: [W * k, h * 0.54, W * k * r.range(0.9, 1.1)], leaf: mixV(leaf, sun, r.range(0, 0.18)), lump: 0.16, flat: 0.1 }); }
  s.crown(r, puffs, { spray: o.spray, mass: 'mLeaf', size: o.size * pick(lod, [0.88, 1, 1.25]), cells: pick(lod, [4, 3, 2]), dense: (o.dense ?? 0.62) * pick(lod, [1.1, 1, 0.8]), hang: o.hang ?? 0.35, centre: [0, H * 0.25, 0], radius: [W * 1.05, H * 0.85, W * 1.05], whole: o.whole ?? 0.4, leaf, sun, trans: o.trans, hub: [0, 0, 0], sway: 0.035, ground: -0.04, flutter: 0.04 });
  return { puffs, H, W };
}
/** points on the outside of a bush, golden spiral over its clumps */
function stud(b: Brush, puffs: Puff[], n: number, fn: (p: V3, d: V3, i: number) => void, out = 1): void {
  const { r } = b; for (let i = 0; i < n; i++) { const u = puffs[i % puffs.length], y = lerp(0.95, 0.0, (Math.floor(i / puffs.length) + 0.5) / Math.ceil(n / puffs.length)), a = i * GA + r.range(-0.3, 0.3), q = Math.sqrt(1 - y * y), d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], p: V3 = [u.c[0] + d[0] * u.r[0] * out, u.c[1] + d[1] * u.r[1] * out, u.c[2] + d[2] * u.r[2] * out]; if (puffs.some((k) => k !== u && Math.hypot((p[0] - k.c[0]) / k.r[0], (p[1] - k.c[1]) / k.r[1], (p[2] - k.c[2]) / k.r[2]) < 0.94)) continue; fn(p, norm([d[0] / u.r[0], d[1] / u.r[1], d[2] / u.r[2]]), i); }
}
/** clipped: a box with soft edges, a few leaves standing out along its ridges */
function hedge(b: Brush, L: number, H: number, W: number): void {
  const { s, r, lod } = b, leaf = b.col('leaf', '#498541'), sun = b.col('leaf2', '#79ad4c'); s.swayAmt = 0;
  s.crown(r, [{ c: [0, H * 0.5 - 0.06, 0], r: [L / 2 - 0.04, H * 0.5 + 0.03, W / 2 - 0.05], box: 0.8, lump: 0 }], { spray: 'laurel', mass: 'mLeaf', size: pick(lod, [0.24, 0.28, 0.36]), cells: pick(lod, [4, 3, 2]), dense: pick(lod, [0.62, 0.5, 0.4]), whole: 0.06, leaf, sun, sway: 0.005, flutter: 0.02, ground: -0.1, hang: 0.2, inner: 0.5 });
}

// ---------------------------------------------------------------- flowers
type Head = (b: Brush, p: V3, n: V3, k: number) => void;
const eye = (s: Sculpt, p: V3, n: V3, R: number, c: V3, h = 0.4): void => { const q = add(p, n, R * h); s.tint = c; s.dish(q, n, R, { seg: 6, depth: -R * h, ao: 1 }); };
const heads = {
  poppy: (b, p, n, k) => { const { s, r, lod } = b, c = b.col('flower', '#f0351f'), a0 = r.next() * TAU; plain(s, 0.8, 0.8); s.flutter = 0.02; s.tint = mul(c, 0.62); s.dish(p, n, 0.150 * k, { seg: pick(lod, [12, 8, 7]), depth: 0.055 * k, wave: 0.10, teeth: 4, a0, tip: c }); eye(s, add(p, n, 0.020 * k), n, 0.045 * k, [0.035, 0.02, 0.05]); },
  daisy: (b, p, n, k) => { const { s, r, lod } = b, c = b.col('flower', '#fffdf4'); plain(s, 0.8, 0.5); s.tint = mul(c, 0.88); s.bloom(r, p, n, { n: pick(lod, [9, 7, 6]), l: 0.130 * k, w: 0.082 * k, open: 0.10, blunt: 0.62, at: 0.66, tip: c }); eye(s, add(p, n, 0.010), n, 0.046 * k, b.col('flower2', '#ffb81f')); },
  buttercup: (b, p, n, k) => { const { s, r } = b, c = b.col('flower', '#ffcc1c'); plain(s, 0.7, 0.7); s.tint = mul(c, 0.80); s.bloom(r, p, n, { n: 5, l: 0.105 * k, w: 0.105 * k, open: 0.42, blunt: 0.6, at: 0.6, tip: c }); },
  cornflower: (b, p, n, k) => { const { s, r, lod } = b, c = b.col('flower', '#3f6cf0'); plain(s, 0.8, 0.6); s.tint = mul(c, 0.72); s.bloom(r, p, n, { n: pick(lod, [9, 7, 6]), l: 0.135 * k, w: 0.085 * k, open: 0.35, blunt: 0.95, at: 0.96, tip: mixV(c, [0.35, 0.55, 1], 0.25) }); eye(s, add(p, n, 0.02), n, 0.040 * k, [0.13, 0.03, 0.38], 1.0); },
  windflower: (b, p, n, k) => { const { s, r } = b, c = b.col('flower', '#fbf4ff'); plain(s, 0.8, 0.8); s.tint = mul(c, 0.86); s.bloom(r, p, n, { n: 6, l: 0.110 * k, w: 0.084 * k, open: 0.30, blunt: 0.4, at: 0.55, tip: c }); eye(s, add(p, n, 0.012), n, 0.028 * k, [0.85, 0.60, 0.08]); },
  /** a cup of six petals, the front ones lighter */
  tulip: (b, p, n, k) => { const { s, r } = b, c = b.col('flower', '#f0432e'), t = b.col('flower2', '#ffb443'), a0 = r.next() * TAU; plain(s, 0.75, 0.6); for (const [i, op, c1] of [[0, 1.30, 0.80], [1, 1.18, 1]] as const) { s.tint = mul(c, c1 * 0.85); s.bloom(r, add(p, n, -0.02 * k), n, { n: 3, a0: a0 + i * 1.047, l: 0.235 * k, w: 0.150 * k, open: op, at: 0.48, blunt: 0.10, tip: mixV(c, t, 0.40), jit: 0.05, off: 0.012 }); } },
  iris: (b, p, n, k) => { const { s, r, lod } = b, c = b.col('flower', '#6a4be0'), t = b.col('flower2', '#ffd257'), u = anyPerp(n), w = cross(n, u), a0 = r.next() * TAU; plain(s, 0.8, 0.6); for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094, e: V3 = add(mul(u, Math.cos(a)), w, Math.sin(a)); s.tint = t; s.petal(p, norm(add(e, n, 0.45)), norm(add(n, e, -0.45)), 0.185 * k, 0.135 * k, { cup: -0.10, bend: 1.7, segs: pick(lod, [3, 2, 2]), shape: 0.95, tipTint: c }); } s.tint = mixV(c, [0.62, 0.50, 1], 0.35); s.bloom(r, p, n, { n: 3, a0: a0 + 1.047, l: 0.185 * k, w: 0.115 * k, open: 1.12, blunt: 0.25, at: 0.62, tip: mixV(c, [0.75, 0.65, 1], 0.55), jit: 0.05 }); },
} satisfies Record<string, Head>;
interface PatchOpts { head: Head; n: [number, number, number]; h: [number, number]; R: number; k?: number; lean?: number; blade?: 'strap' | 'leafy' | 'basal' | 'none'; bud?: number; leaf?: string; tip?: string }
/** a handful of flowers on stalks with their leaves; heads look up and a little outwards so that they show from above */
function patch(b: Brush, o: PatchOpts): void {
  const { s, r, lod } = b, n = pick(lod, o.n), H = o.h[1]; s.swayTop = H; s.swayAmt = H * 0.16; const g = b.col('leaf', o.leaf ?? '#5f9a3f'), g2 = b.col('leaf2', o.tip ?? '#a9cf5a'); const ph = r.next() * TAU, ln = o.lean ?? 0.16;
  for (let i = 0; i < n; i++) {
    const a = i * GA + ph, q = Math.sqrt((i + 0.3) / n) * o.R, base = polar(a, q, -0.05), h = lerp(o.h[1], o.h[0], (i * 0.618 + r.next() * 0.3) % 1), top: V3 = [base[0] + Math.cos(a) * ln * h + r.range(-0.05, 0.05), h, base[2] + Math.sin(a) * ln * h + r.range(-0.05, 0.05)], mid: V3 = [lerp(base[0], top[0], 0.35), h * 0.55, lerp(base[2], top[2], 0.35)], out = polar(a, 1); s.phase = i * 2.1; plain(s, 0.85); s.tint = g;
    s.tube(lod ? [base, mid, top] : [base, mixV(base, mid, 0.5), mid, mixV(mid, top, 0.5), top], () => 0.011, { sides: 3, tintFn: (t) => mixV(mul(g, 0.8), g2, t * 0.6) }); const N = norm([out[0] * 0.30 + r.range(-0.25, 0.25), 1, out[2] * 0.30 + r.range(-0.25, 0.25)]), k = (o.k ?? 1) * r.range(0.86, 1.16);
    if (o.bud && i && r.next() < o.bud) { plain(s, 0.8); s.tint = mixV(g, b.col('flower', '#e03a22'), 0.35); s.blob(top, [0.032 * k, 0.055 * k, 0.032 * k], { seg: 5, rings: 3, tip: 0.4 }); } else o.head(b, top, N, k);
    if (o.blade === 'none') continue; plain(s, 0.85, 0.5); s.tint = mul(g, 0.85); s.sun = g2; const m = o.blade === 'strap' ? 2 : pick(lod, [3, 2, 1]);
    for (let j = 0; j < m; j++) { const c = a + j * 2.3 + r.next(), d = polar(c, 1); if (o.blade === 'strap') s.blade(base, norm([d[0] * 0.30, 1, d[2] * 0.30]), norm([-d[0], 0.3, -d[2]]), h * r.range(0.66, 0.92), 0.075, { bend: 0.8, segs: pick(lod, [4, 3, 2]), tipTint: g }); else s.bloom(r, o.blade === 'basal' ? base : mid, norm([0, 1, 0]), { n: 1, a0: c, l: h * r.range(0.34, 0.46), w: 0.10, open: o.blade === 'basal' ? 0.75 : 0.5, blunt: 0.2, at: 0.5, tip: g }); } s.sun = null;
  }
}
/** upright flower spikes (lupin, foxglove, delphinium): drawn, two triangles each, a skirt of leaves below */
function spire(b: Brush, o: { n: [number, number, number]; h: [number, number]; R: number; col: string; tip: string; w: number }): void {
  const { s, r, lod } = b, n = pick(lod, o.n); s.swayTop = o.h[1]; s.swayAmt = o.h[1] * 0.12; const g = b.col('leaf', '#5f9a45'), g2 = b.col('leaf2', '#a6cc62'), c = b.col('flower', o.col), t2 = b.col('flower2', o.tip);
  for (let i = 0; i < n; i++) { const a = i * GA + r.next(), base = polar(a, Math.sqrt(i / n) * o.R, -0.05), h = r.range(...o.h), out = polar(a, 1), top = add(base, [out[0] * 0.10, h * 0.40, out[2] * 0.10]); s.phase = i * 1.7; plain(s, 0.85); s.tint = g; s.tube([base, top], () => 0.017, { sides: 3 }); const k = r.range(0.9, 1.1); s.leaf(top, norm([out[0] * 0.12, 1, out[2] * 0.12]), 'spire', h * o.w * k, { n: norm([0, 0.55, 0.0]), leaf: mul(c, 0.92), tip: t2, sun: mixV(c, t2, 0.62), inner: 1, hang: 0, flutter: 0.03, phase: i * 1.7 });
    plain(s, 0.85, 0.5); s.tint = mul(g, 0.85); s.sun = g2; for (let j = 0; j < pick(lod, [7, 5, 3]); j++) s.bloom(r, add(base, [0, h * (0.10 + j * 0.05), 0]), [0, 1, 0], { n: 1, a0: a + j * GA, l: 0.27, w: 0.10, open: 0.55, blunt: 0.15, at: 0.55, tip: g }); s.sun = null; }
}
function sunflower(b: Brush): void {
  const { s, r, lod } = b, n = pick(lod, [3, 2, 2]); s.swayTop = 1.9; s.swayAmt = 0.14; const g = b.col('leaf', '#5c9a3a'), g2 = b.col('leaf2', '#a4cc55'), c = b.col('flower', '#ffbf1d'), face = 0.35;
  for (let i = 0; i < n; i++) { const a = i * 2.1 + r.next(), base = polar(a, i ? 0.26 : 0.04, -0.05), h = r.range(1.35, 1.95), yaw = r.range(-0.4, 0.4) + face, top = add(base, [r.range(-0.06, 0.06), h, 0.05]), f = polar(Math.PI / 2 - yaw, 1), nk = add(top, [f[0] * 0.10, -0.02, f[2] * 0.10]), N = norm([f[0], 0.62, f[2]]), R = r.range(0.20, 0.25); s.phase = i * 3; plain(s, 0.85); s.tint = g; s.tube([base, mixV(base, top, 0.5), top, nk], (t) => lerp(0.034, 0.022, t), { sides: pick(lod, [6, 4, 4]), tintFn: (t) => mixV(mul(g, 0.8), g2, t * 0.4) });
    plain(s, 0.8, 0.7); s.flutter = 0.01; const m = pick(lod, [13, 11, 9]), a0 = r.next() * TAU; for (const [q, op, d] of [[0, -0.02, 0.80], [1, 0.22, 1]] as const) { s.tint = mul(c, 0.70 * d); s.bloom(r, add(nk, N, 0.012 * q), N, { n: m, a0: a0 + (q * Math.PI) / m, l: R * (q ? 1.02 : 1.25), w: R * 0.55, open: op, blunt: 0.12, at: 0.5, tip: mul(c, d), jit: 0.16 }); }
    s.trans = 0; s.tint = [0.055, 0.022, 0.012]; const e = add(nk, N, 0.035); s.dish(add(e, N, R * 0.10), N, R * 0.58, { seg: pick(lod, [12, 9, 7]), depth: -R * 0.10, tip: [0.16, 0.065, 0.02] }); s.tint = [0.30, 0.13, 0.035]; s.dish(add(e, N, R * 0.115), N, R * 0.27, { seg: 7, depth: -0.004, tip: [0.22, 0.09, 0.025] }); s.tint = g; s.dish(add(nk, N, -0.02), mul(N, -1), R * 0.7, { seg: 6 });
    plain(s, 0.85, 0.5); s.flutter = 0.02; s.branch = 0.03; s.sun = g2; for (let j = 0; j < pick(lod, [6, 5, 3]); j++) { const y = lerp(0.22, 0.84, j / 5), l = lerp(0.50, 0.30, y), [d, u] = rise(j * GA + a, 0.45); s.tint = mul(g, 0.9); s.petal(mixV(base, top, y), d, u, l, l * 0.78, { cup: 0.18, bend: 1.0, segs: pick(lod, [3, 2, 2]), shape: 0.55, tipTint: g }); } s.sun = null; }
}

// ---------------------------------------------------------------- foliage plants
/** fronds that rise, bow and fall: old ones low and dark, young ones upright and light */
function fronds(b: Brush, top: V3, n: number, o: { L: [number, number]; el: [number, number]; bend: [number, number]; w: number; c: V3; c2: V3; segs: number; sway: number; fold: number }): void {
  const { s, r } = b, ph = r.next() * TAU; s.use({ spray: 'fern' }); s.trans = 0.9; s.rough = 0.85; s.flutter = 0.012; s.sun = o.c2;
  for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), L = lerp(o.L[1], o.L[0], t * t) * r.range(0.88, 1.12), [d, u] = rise(i * GA + ph, lerp(o.el[0], o.el[1], t)), l = r.range(0.9, 1.1); s.phase = i * 1.3; s.branch = o.sway; s.card(add(top, mul(polar(i * GA + ph, 1), 0.03)), d, u, L * o.w, L, { segs: o.segs, bend: r.range(...o.bend), fold: o.fold, aoFn: (_p, q) => lerp(0.35, 1, smooth(0, 0.5, q)), tint: mul(o.c, l * lerp(0.85, 1.1, t)), tint1: mul(mixV(o.c, o.c2, 0.25 + 0.35 * t), l), branch0: 0 }); } s.sun = null;
}
function fern(b: Brush, tall = false): void { const { s, lod } = b; s.swayTop = 0.7; s.swayAmt = 0.05; fronds(b, [0, 0, 0], pick(lod, [13, 9, 6]), { L: tall ? [0.95, 1.45] : [0.62, 0.95], el: [0.70, 1.42], bend: [1.1, 1.6], w: 0.52, c: b.col('leaf', '#4b9146'), c2: b.col('leaf2', '#98c458'), segs: pick(lod, [6, 4, 3]), sway: 0.05, fold: 0.2 }); }
function treeFern(b: Brush): void {
  const { s, r, lod } = b, H = r.range(2.2, 3.2), top: V3 = [r.range(-0.4, 0.4), H, r.range(-0.4, 0.4)]; s.swayTop = H + 0.6; s.swayAmt = 0.08; s.use({ bark: 'barkPalm', size: 1 }); s.tint = b.col('bark', '#8a7264'); s.rough = 0.95; s.tube(limb(r, [0, -0.1, 0], top, 5, 0.06), (t) => lerp(0.17, 0.10, t), { sides: pick(lod, [10, 7, 5]), lump: 0.12, rng: r, aoFn: (t) => lerp(0.7, 1, t) * lerp(1, 0.4, smooth(0.8, 1, t)) });
  fronds(b, top, pick(lod, [17, 12, 9]), { L: [1.2, 2.0], el: [0.0, 1.2], bend: [1.2, 1.45], w: 0.50, c: b.col('leaf', '#3f8a48'), c2: b.col('leaf2', '#8cbd54'), segs: pick(lod, [6, 4, 3]), sway: 0.09, fold: 0.25 });
}
/** a few big drawn leaves on stalks, the youngest on top */
function bigLeaf(b: Brush, o: { n: [number, number, number]; h: [number, number]; l: number; w: number; bend: number; leaf: string; tip: string; erect: number; spray: SprayName }): void {
  const { s, r, lod } = b, n = pick(lod, o.n), a0 = r.next() * TAU; s.swayTop = o.h[1]; s.swayAmt = o.h[1] * 0.06; const c = b.col('leaf', o.leaf), t2 = b.col('leaf2', o.tip);
  for (let i = 0; i < n; i++) { const a = a0 + i * GA + r.range(-0.2, 0.2), d = polar(a, 1), t = i / n, h = lerp(o.h[1], o.h[0], t) * r.range(0.92, 1.06), q = h * lerp(0.12, o.erect, t), base = mul(d, 0.05), p = add(base, [d[0] * q, h, d[2] * q]), l = r.range(0.88, 1.12); s.phase = i * 1.9; plain(s, 0.85); s.branch = 0.05; s.tint = mixV(c, t2, 0.35); s.tube([add(base, [0, -0.05, 0]), add(mixV(base, p, 0.5), [0, h * 0.12, 0]), p], (u) => lerp(0.026, 0.015, u), { sides: pick(lod, [5, 3, 3]), aoFn: (u) => lerp(0.4, 0.95, u), branchFn: (u) => u });
    s.use({ spray: o.spray }); s.trans = 0.8; s.rough = 0.85; s.flutter = 0.01; s.sun = t2; s.card(p, norm([d[0], lerp(0.75, 0.15, t), d[2]]), norm([-d[0] * 0.5, 1, -d[2] * 0.5]), o.w * l, o.l * l, { segs: pick(lod, [4, 3, 2]), bend: o.bend, fold: lod < 2 ? 0.22 : 0, aoFn: (_v, u) => lerp(0.7, 1, u) * lerp(1, 0.75, t), tint: mul(c, l), tint1: mul(mixV(c, t2, 0.18), l) }); s.sun = null; }
}
function banana(b: Brush): void {
  const { s, r, lod } = b, H = r.range(1.3, 1.8), n = pick(lod, [9, 8, 6]), a0 = r.next() * TAU, c = b.col('leaf', '#4f9f45'), t2 = b.col('leaf2', '#b2d85c'), k = b.col('bark', '#a8a860'), top: V3 = [0.06, H, 0.02]; s.swayTop = 3; s.swayAmt = 0.2; plain(s, 0.85); s.tube([[0, -0.1, 0], [0.02, H * 0.5, 0], top], (t) => lerp(0.17, 0.085, t), { sides: pick(lod, [8, 6, 5]), tintFn: (t) => mixV(mul(k, 0.8), mixV(k, c, 0.5), t) });
  for (let i = 0; i < n; i++) { const t = i / (n - 1), L = r.range(1.45, 1.95), [d, u] = rise(a0 + i * GA, lerp(0.30, 1.35, t)); s.use({ spray: 'paddle' }); s.trans = 0.9; s.rough = 0.85; s.flutter = 0.02; s.branch = 0.10; s.phase = i * 2; s.sun = t2; const l = r.range(0.9, 1.1); s.card(top, d, u, L * 0.36, L, { segs: pick(lod, [6, 5, 3]), bend: lerp(1.35, 0.9, t), fold: 0.30, bendPow: 0, aoFn: (_v, q) => lerp(0.5, 1, smooth(0, 0.35, q)), tint: mul(c, l * lerp(0.88, 1.08, t)), tint1: mul(mixV(c, t2, 0.2), l), branch0: 0 }); s.sun = null; }
}
interface Ros { n: [number, number, number]; l: [number, number]; w: number; leaf: string; tip: string; bend: number; cup: number; el?: [number, number]; shape?: number; trans?: number }
function rosette(b: Brush, o: Ros): void {
  const { s, r, lod } = b, n = pick(lod, o.n), c = b.col('leaf', o.leaf), t2 = b.col('leaf2', o.tip), [e0, e1] = o.el ?? [1.35, 0.15]; s.swayTop = 1; s.swayAmt = 0; plain(s, 0.8, o.trans ?? 0.2); for (let i = 0; i < n; i++) { const t = i / (n - 1), l = lerp(o.l[0], o.l[1], Math.min(1, t * 1.5)) * r.range(0.9, 1.08), [d, u] = rise(i * GA, lerp(e0, e1, Math.pow(t, 0.8)) + r.range(-0.06, 0.06)); s.tint = mul(c, r.range(0.9, 1.08)); s.ao = lerp(0.72, 1, t); s.petal(add(polar(i * GA, 0.03 + t * 0.03), [0, 0.04 * (1 - t), 0]), d, u, l, o.w, { cup: o.cup, bend: o.bend, segs: pick(lod, [4, 2, 2]), shape: o.shape ?? 0.45, tipTint: mul(t2, r.range(0.94, 1.06)) }); } s.ao = 1;
}

// ---------------------------------------------------------------- mushrooms
function mushrooms(b: Brush, o: { n: [number, number, number]; h: [number, number]; cap: string; stem: string; spots?: boolean; flat?: number; R: number; w: number }): void {
  const { s, r, lod } = b, n = pick(lod, o.n), cc = b.col('flower', o.cap), sc = b.col('bark', o.stem); s.swayAmt = 0;
  for (let i = 0; i < n; i++) {
    const p = polar(i * GA + r.next(), i ? Math.sqrt(i / n) * o.R : 0, -0.03), h = r.range(...o.h) * (i ? r.range(0.45, 0.80) : 1), w = h * o.w * r.range(0.9, 1.15), top = add(p, [r.range(-0.06, 0.06), h, r.range(-0.06, 0.06)]), young = i > 1; plain(s, 0.85); s.tint = sc; s.tube([p, add(mixV(p, top, 0.45), randDir(r), h * 0.05), top], (t) => h * 0.095 * (1 + 0.8 * Math.pow(1 - t, 4)), { sides: pick(lod, [8, 6, 5]), aoFn: (t) => lerp(0.8, 1, smooth(0, 0.35, t)) * lerp(1, 0.5, smooth(0.7, 1, t)) });
    const cap = add(top, [0, -h * 0.06, 0]), rx = young ? w * 0.72 : w, ry = young ? w * 0.74 : w * (o.flat ?? 0.62), S = pick(lod, [14, 9, 7]); s.tint = cc; s.blob(cap, [rx, ry, rx], { seg: S, rings: pick(lod, [5, 3, 3]), y1: 0.5, tintFn: (q) => mul(cc, lerp(0.86, 1.06, smooth(0, 0.7, q[1]))) }); s.tint = mul(sc, 0.62); s.dish(add(cap, [0, ry * 0.14, 0]), [0, -1, 0], rx, { seg: S, depth: ry * 0.14, tip: mul(sc, 0.95) });
    if (o.spots) { s.tint = [0.93, 0.88, 0.80]; for (let k = 0; k < pick(lod, [11, 7, 5]); k++) { const el = lerp(1.45, 0.34, Math.sqrt((k + 0.25) / 11)), a = k * GA + i, d: V3 = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], N = norm([d[0] / rx, d[1] / ry, d[2] / rx]), q: V3 = [cap[0] + d[0] * rx * 1.03, cap[1] + d[1] * ry * 1.03, cap[2] + d[2] * rx * 1.03]; s.dish(q, N, rx * r.range(0.13, 0.21), { seg: 5, depth: -rx * 0.03, a0: k }); } if (!i) { s.tint = mul(sc, 1.02); s.tube([add(top, [0, -h * 0.30, 0]), add(top, [0, -h * 0.42, 0])], (t) => h * lerp(0.10, 0.20, t), { sides: pick(lod, [8, 6, 5]) }); } }
  }
}

// ---------------------------------------------------------------- water's edge
function lilyPads(b: Brush, flowers: number): void {
  const { s, r, lod } = b, n = pick(lod, [9, 7, 6]), c = b.col('leaf', '#4f9e58'), c2 = b.col('leaf2', '#a4d06a'); s.swayAmt = 0; const spots: [V3, number][] = []; for (let i = 0; i < n * 5 && spots.length < n; i++) { const R = r.range(0.22, 0.46), p = polar(i * GA, Math.sqrt(i / (n * 3)) * 1.35, 0.022 + (i % 3) * 0.006); if (spots.some(([q, z]) => Math.hypot(q[0] - p[0], q[2] - p[2]) < (z + R) * 0.88)) continue; spots.push([p, R]); }
  for (const [p, R] of spots) { const d = polar(r.next() * TAU, 1), k = r.range(0.92, 1.08); s.use({ spray: 'lily' }); s.trans = 0; s.rough = 0.7; s.flutter = 0; s.branch = 0; s.sun = mul(c2, k); const N = norm([r.range(-0.05, 0.05), 1, r.range(-0.05, 0.05)]); s.card(add(p, d, -R), d, [0, 1, 0], R * 2, R * 2, { nrm: () => N, tint: mul(mixV(c, c2, r.next() * 0.25), k) }); s.sun = null; }
  for (let i = 0; i < flowers && i < spots.length; i++) { const [p, R] = spots[i], a = r.next() * TAU; lotusHead(b, add(p, [Math.cos(a) * R * 0.72, 0.03, Math.sin(a) * R * 0.72]), [r.range(-0.15, 0.15), 1, r.range(-0.15, 0.15)], 1); }
}
/** three rings of pointed petals, light at the rim, a golden heart */
function lotusHead(b: Brush, p: V3, n0: V3, k: number): void { const { s, r, lod } = b, n = norm(n0), c = b.col('flower', '#ffb3cf'), t = b.col('flower2', '#f0649c'); plain(s, 0.75, 0.6); for (let i = 0; i < 3; i++) { s.tint = mixV(c, [1, 0.92, 0.92], 0.55 - i * 0.12); s.bloom(r, add(p, n, 0.014 * i), n, { n: pick(lod, [8, 7, 6]) - i, a0: i * 0.45, l: (0.25 - i * 0.045) * k, w: 0.130 * k, open: [0.26, 0.66, 1.05][i], at: 0.48, tip: mixV(c, t, 0.45), jit: 0.08, ao: 0.95 }); } eye(s, add(p, n, 0.03 * k), n, 0.055 * k, [0.95, 0.62, 0.08], 0.6); }
function lotus(b: Brush): void {
  const { s, r, lod } = b, n = pick(lod, [6, 5, 4]), c = b.col('leaf', '#4f9e68'), c2 = b.col('leaf2', '#a8d47c'); s.swayTop = 1; s.swayAmt = 0.05;
  for (let i = 0; i < n; i++) { const p = polar(i * GA, Math.sqrt(i / n) * 0.80, -0.3), h = lerp(0.85, 0.30, i / n) * r.range(0.9, 1.1), R = r.range(0.32, 0.48), top = add(p, [r.range(-0.08, 0.08), h + 0.3, r.range(-0.08, 0.08)]), N = norm([r.range(-0.32, 0.32), 1, r.range(-0.32, 0.32)]), u = anyPerp(N), w = cross(N, u), k = r.range(0.92, 1.08); s.phase = i * 2; plain(s, 0.85); s.tint = c; s.tube([p, top], () => 0.017, { sides: 3 }); s.use({ spray: 'shield' }); s.rough = 0.75; s.trans = 0.6; s.flutter = 0.004; s.sun = mul(c2, k); s.tint = mul(mixV(c, c2, r.next() * 0.2), k); const g: number[] = [];
    for (let y = 0; y <= 2; y++) for (let x = 0; x <= 2; x++) { const a = x - 1, e = y - 1, m = Math.hypot(a, e), q = add(add(add(top, u, a * R), w, e * R), N, R * 0.30 * Math.min(1, m)), nn = norm(add(add(N, u, -a * 0.45), w, -e * 0.45)); g.push(s.v(q[0], q[1], q[2], nn[0], nn[1], nn[2], x / 2, y / 2)); } for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const a = g[y * 3 + x], e = g[y * 3 + x + 1], f = g[y * 3 + x + 4], h1 = g[y * 3 + x + 3]; if ((x + y) % 2) { s.tri(a, e, h1); s.tri(e, f, h1); } else { s.tri(a, e, f); s.tri(a, f, h1); } } s.sun = null; }
  for (let i = 0; i < 2; i++) { const p = polar(i * 2.6 + 1, 0.42, -0.3), top = add(p, [0, r.range(1.0, 1.3), 0]); plain(s, 0.85); s.tint = c; s.tube([p, top], () => 0.017, { sides: 3 }); lotusHead(b, top, [r.range(-0.2, 0.2), 1, r.range(-0.1, 0.3)], i ? 0.85 : 1.25); }
}
/** reeds: broad arching blades in two tones, brown clubs standing clear above them */
function cattail(b: Brush): void {
  const { s, r, lod } = b, n = pick(lod, [16, 11, 7]), c = b.col('leaf', '#5f9a48'), c2 = b.col('leaf2', '#bcd268'); s.swayTop = 1.7; s.swayAmt = 0.22; plain(s, 0.85, 0.6); s.sun = c2;
  for (let i = 0; i < n; i++) { const a = i * GA, q = Math.sqrt(i / n), d = polar(a + r.range(-0.4, 0.4), 1), h = lerp(1.7, 1.05, q) * r.range(0.88, 1.1); s.phase = i * 1.3; s.tint = mul(c, r.range(0.78, 1)); s.blade(polar(a, q * 0.30, -0.1), norm([d[0] * lerp(0.05, 0.36, q), 1, d[2] * lerp(0.05, 0.36, q)]), norm([-d[0], 0.22, -d[2]]), h, 0.085, { bend: lerp(0.15, 1.35, q) * r.range(0.8, 1.2), segs: pick(lod, [5, 4, 3]), tipTint: mixV(c, c2, 0.35), wide: 0.3 }); } s.sun = null;
  for (let i = 0; i < pick(lod, [4, 3, 3]); i++) { const base = polar(i * 1.9, 0.14, -0.1), h = r.range(1.5, 1.95), top = add(base, [r.range(-0.16, 0.16), h, r.range(-0.16, 0.16)]), at = (t: number): V3 => mixV(base, top, t), k = b.col('flower', '#8a4a2c'); plain(s, 0.85); s.tint = mixV(c, c2, 0.4); s.tube([base, top], () => 0.013, { sides: 3 }); s.tint = k; s.tube([at(0.715), at(0.735), at(0.90), at(0.925)], (t) => (t < 0.1 || t > 0.9 ? 0.02 : 0.055), { sides: pick(lod, [7, 6, 5]), cap: true, tintFn: (t) => mul(k, lerp(0.8, 1.15, t)) }); }
}

// ---------------------------------------------------------------- dry places
/** ribbed column with a round top: every rib is one light and one dark face */
function column(b: Brush, path: V3[], R: number, ribs: number, c: V3, c2: V3): void { const { s } = b; s.tube(path, (t) => R * (t > 0.84 ? Math.sqrt(Math.max(0.0, 1 - Math.pow((t - 0.84) / 0.162, 2))) : 1) * lerp(0.86, 1, smooth(0, 0.3, t)), { sides: ribs * 2, lobes: ribs, lobeAmt: () => 0.20, tintFn: (t, a) => mixV(mul(c, 0.86), c2, Math.pow(0.5 + 0.5 * Math.cos(a * ribs), 2) * 0.65 + 0.1 * t), aoFn: (t, a) => lerp(0.62, 1, 0.5 + 0.5 * Math.cos(a * ribs)) * lerp(0.75, 1, smooth(0, 0.12, t)) }); }
function crownlet(b: Brush, p: V3, n: V3, R: number, col: string, tip: string): void { const { s, r } = b; plain(s, 0.8, 0.6); s.tint = b.col('flower', col); for (let i = 0; i < 2; i++) s.bloom(r, add(p, n, i * 0.01), n, { n: 6 - i, a0: i * 0.5, l: R * (1 - i * 0.25), w: R * 0.62, open: 0.45 + i * 0.4, blunt: 0.2, at: 0.55, tip: b.col('flower2', tip) }); }
function saguaro(b: Brush): void {
  const { s, r, lod } = b, H = r.range(2.0, 3.2), c = b.col('leaf', '#5a9a5c'), c2 = b.col('leaf2', '#a5c86c'), ribs = pick(lod, [9, 8, 6]), tip: V3 = [r.range(-0.12, 0.12), H, r.range(-0.12, 0.12)]; s.swayAmt = 0; plain(s, 0.85); const K = pick(lod, [9, 7, 6]); column(b, Array.from({ length: K + 1 }, (_, i) => mixV([0, -0.1, 0], tip, i < K - 2 ? (i / (K - 2)) * 0.86 : 0.86 + (0.14 * (i - K + 2)) / 2)), 0.26, ribs, c, c2);
  const arms = r.int(1, 3); for (let i = 0; i < arms; i++) { const a = i * 2.3 + r.next(), y = H * r.range(0.34, 0.52), d = polar(a, 1), L = r.range(0.42, 0.60), hh = H * r.range(0.26, 0.42), m = pick(lod, [9, 7, 6]), p: V3[] = []; for (let k = 0; k <= m; k++) { const t = k / m, u = Math.min(1, t / 0.45) * 1.571; p.push(t < 0.45 ? [d[0] * L * Math.sin(u), y + 0.24 * (1 - Math.cos(u)), d[2] * L * Math.sin(u)] : [d[0] * L, y + 0.24 + hh * ((t - 0.45) / 0.55), d[2] * L]); } plain(s, 0.85); column(b, p, 0.155, Math.max(5, ribs - 2), c, c2); if (lod < 2) crownlet(b, add(p[m], [0, -0.02, 0]), [0, 1, 0], 0.10, '#fff0cf', '#ffd98a'); }
  if (lod < 2) for (let i = 0; i < 3; i++) crownlet(b, add(tip, polar(i * 2.1, 0.10, -0.03)), norm(polar(i * 2.1, 0.6, 1)), 0.12, '#fff0cf', '#ffd98a');
}
function barrel(b: Brush): void { const { s, r, lod } = b, c = b.col('leaf', '#5f9f58'), c2 = b.col('leaf2', '#c3cc6c'); s.swayAmt = 0; for (let i = 0; i < 3; i++) { const R = [0.30, 0.20, 0.15][i] * r.range(0.9, 1.1), p = polar(i * 2.2 + r.next(), i ? 0.40 : 0, R * 0.70), N = pick(lod, [10, 8, 7]) - (i ? 1 : 0); plain(s, 0.85); s.blob(p, [R, R * 0.96, R], { seg: N * 2, rings: pick(lod, [7, 5, 4]), ribs: N, ribAmt: 0.26, tintFn: (n) => mixV(mul(c, 0.85), c2, Math.pow(0.5 - 0.5 * Math.cos(Math.atan2(n[2], n[0]) * N), 2) * 0.7) }); crownlet(b, add(p, [0, R * 0.90, 0]), [0, 1, 0], R * 0.55, '#ff4f8b', '#ffb0cc'); } }
function prickly(b: Brush): void {
  const { s, r, lod } = b, c = b.col('leaf', '#5f9f5c'), c2 = b.col('leaf2', '#b0cc70'); s.swayAmt = 0;
  const pad = (p: V3, d: V3, R: number, dep: number): void => {
    plain(s, 0.85); const u = norm(cross(d, polar(r.next() * TAU, 1))), w = cross(u, d), S = pick(lod, [14, 10, 8]), o = add(p, d, R * 0.95), tn = mul(mixV(c, c2, r.next() * 0.35), r.range(0.94, 1.06)); s.tint = tn; let a = -1, e = -1; const ring: [V3, V3][] = []; for (let k = 0; k <= S; k++) { const t = (k / S) * TAU, q = add(mul(u, Math.cos(t) * R * 0.78 * (1 + 0.10 * Math.sin(t))), d, Math.sin(t) * R); ring.push([add(o, q), norm(q)]); }
    // a thick disc: two faces that take light and shade, a narrow lit rim between them
    for (const sg of [1, -1]) { const c0 = s.v(...add(o, w, sg * R * 0.17), ...mul(w, sg)); a = -1; for (const [q, n] of ring) { const v = s.v(...add(add(o, add(q, o, -1), 0.93), w, sg * R * 0.11), ...norm(add(mul(w, sg), n, 0.4))); if (a >= 0) { if (sg > 0) s.tri(c0, a, v); else s.tri(c0, v, a); } a = v; } }
    a = e = -1; for (const [q, n] of ring) { const x = s.v(...add(add(o, add(q, o, -1), 0.93), w, R * 0.11), ...n, 0, 0, 1, mixV(tn, c2, 0.5)), y = s.v(...add(add(o, add(q, o, -1), 0.93), w, -R * 0.11), ...n, 0, 0, 1, mixV(tn, c2, 0.5)); if (a >= 0) s.quad(a, x, y, e); a = x; e = y; }
    if (dep < 2) { const m = dep === 0 ? 2 : r.int(1, 2); for (let i = 0; i < m; i++) { const q = (i - (m - 1) / 2) * 1.1 + r.range(-0.25, 0.25), f = norm(add(mul(d, Math.cos(q)), u, Math.sin(q))); pad(add(add(p, d, R * (0.95 + Math.cos(q) * 0.88)), u, Math.sin(q) * R * 0.72), norm(add(f, [0, 0.35, 0])), R * r.range(0.70, 0.86), dep + 1); } }
    else for (let i = 0; i < pick(lod, [3, 2, 1]); i++) { const q = (i - 1) * 0.6; crownlet(b, add(add(p, d, R * (0.93 + Math.cos(q))), u, Math.sin(q) * R * 0.8), norm(add(mul(d, Math.cos(q)), u, Math.sin(q))), R * 0.42, '#ff4a6e', '#ffc04a'); } };
  for (let i = 0; i < 2; i++) pad(polar(i * 2.5, i * 0.30, -0.08), norm([r.range(-0.3, 0.3), 1, r.range(-0.3, 0.3)]), r.range(0.27, 0.34), i);
}
/** sun-bleached grass: a few drawn sheaves */
function dryTuft(b: Brush): void { const { s, r, lod } = b, c = b.col('leaf', '#b39a55'), c2 = b.col('leaf2', '#f0dc92'), n = pick(lod, [9, 7, 5]), a0 = r.next() * TAU; s.swayTop = 0.6; s.swayAmt = 0.07; s.use({ spray: 'straw' }); s.trans = 0.8; s.rough = 0.9; s.flutter = 0.012; s.branch = 0; s.sun = c2; for (let i = 0; i < n; i++) { const t = i / (n - 1), [d, u] = rise(a0 + i * GA, lerp(1.45, 0.78, t)), L = r.range(0.54, 0.76), k = r.range(0.92, 1.08); s.phase = i; s.card(polar(a0 + i * GA, 0.03, -0.03), d, u, L * 0.62, L, { segs: 2, bend: lerp(0.15, 0.7, t), aoFn: (_p, q) => lerp(0.5, 1, smooth(0, 0.5, q)), tint: mul(c, k), tint1: mul(mixV(c, c2, 0.35), k) }); } s.sun = null; }

// ---------------------------------------------------------------- crops and litter
function pumpkin(b: Brush): void { const { s, r, lod } = b, R = r.range(0.26, 0.38), c = b.col('flower', '#f5821f'), N = 8; s.swayAmt = 0; plain(s, 0.62); s.tint = c; s.blob([0, R * 0.68, 0], [R, R * 0.74, R], { seg: N * pick(lod, [3, 2, 2]), rings: pick(lod, [7, 5, 4]), ribs: N, ribAmt: 0.24, tintFn: (n) => mul(c, lerp(0.66, 1.06, Math.pow(Math.abs(Math.sin((Math.atan2(n[2], n[0]) * N) / 2)), 0.6))), aoFn: (n) => lerp(0.5, 1, smooth(-1, 0.1, n[1])) }); plain(s, 0.85); s.tint = [0.24, 0.30, 0.08]; s.tube([[0, R * 1.25, 0], [0.01, R * 1.5, 0.01], [0.08, R * 1.75, 0.03]], (t) => lerp(0.055, 0.032, t), { sides: 5, cap: true }); const g = b.col('leaf', '#5a9a3e'); plain(s, 0.85, 0.5); s.sun = b.col('leaf2', '#a8cf58'); for (let i = 0; i < pick(lod, [6, 4, 3]); i++) { const [d, u] = rise(i * GA + 1, 0.6); s.tint = mul(g, r.range(0.9, 1.05)); s.petal(polar(i * GA + 1, R * 0.7), d, u, 0.48, 0.46, { cup: 0.15, bend: 1.2, segs: 2, shape: 0.7, tipTint: g }); } s.sun = null; }
function corn(b: Brush): void {
  const { s, r, lod } = b, H = r.range(1.7, 2.2), c = b.col('leaf', '#5a9c40'), c2 = b.col('leaf2', '#b4d65e'); s.swayTop = H; s.swayAmt = 0.16; plain(s, 0.85); s.tint = c; s.tube([[0, -0.1, 0], [0, H * 0.5, 0], [0, H, 0]], (t) => lerp(0.04, 0.014, t), { sides: 4, aoFn: (t) => lerp(0.6, 1, t) }); const m = pick(lod, [10, 8, 6]);
  plain(s, 0.85, 0.7); s.flutter = 0.015; s.branch = 0.05; s.sun = c2; for (let i = 0; i < m; i++) { const t = i / (m - 1), [d, u] = rise(i * 2.8 + r.range(-0.3, 0.3), 1.0); s.phase = i; s.tint = mul(c, r.range(0.85, 1)); s.petal([0, lerp(0.12, 0.88, t) * H, 0], d, u, lerp(0.95, 0.50, t), 0.15, { cup: 0.35, bend: 1.9, segs: pick(lod, [5, 3, 3]), shape: 0.42, tipTint: mixV(c, c2, 0.3) }); } s.sun = null;
  s.use({ spray: 'straw' }); s.trans = 0.5; s.flutter = 0.01; const top = b.col('flower', '#e8c46a'); for (let i = 0; i < 2; i++) s.card([0, H * 0.95, 0], [0, 1, 0], polar(i * 1.57, 1), 0.30, 0.34, { tint: top }); plain(s, 0.8); s.tint = b.col('flower2', '#e6d873'); s.blob([0.08, H * 0.52, 0.03], [0.06, 0.19, 0.06], { seg: 6, rings: 4, tip: 0.4 });
}
/** leaves or petals lying on the ground; one spot covers ~0.7 u. Two triangles a piece, folded along the middle */
function litter(b: Brush, o: { n: [number, number, number]; l: number; w: number; cols: string[]; R?: number; blunt?: number }): void { const { s, r, lod } = b, n = pick(lod, o.n), cs = [b.col('leaf', o.cols[0]), b.col('leaf2', o.cols[1])]; s.swayAmt = 0; plain(s, 0.9); s.snow = 0.2; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + r.next()) / n) * (o.R ?? 0.72), p = polar(i * GA + r.range(-0.5, 0.5), q, 0.050 + r.next() * 0.03), l = o.l * r.range(0.8, 1.25); s.tint = mixV(cs[0], cs[1], r.next()); s.bloom(r, p, norm([r.range(-0.3, 0.3), 1, r.range(-0.3, 0.3)]), { n: 1, a0: r.next() * TAU, l, w: l * o.w, open: r.range(0, 0.25), blunt: o.blunt ?? 0, at: 0.36, ao: 1 }); } s.snow = 1; }
function twigs(b: Brush): void { const { s, r, lod } = b; s.swayAmt = 0; s.use({ bark: 'barkSmooth', size: 0.8 }); s.tint = b.col('bark', '#a8948c'); s.trans = 0; s.rough = 0.9; for (let i = 0; i < pick(lod, [7, 5, 4]); i++) { const p = polar(i * GA, r.next() * 0.5, 0.05), a = r.next() * TAU, L = r.range(0.32, 0.7), e = add(p, polar(a, L, r.range(0, 0.06))); s.tube(limb(r, p, e, 2, 0.12), (t) => lerp(0.026, 0.010, t), { sides: 3 }); if (i % 2) s.tube([mixV(p, e, 0.5), add(mixV(p, e, 0.5), polar(a + 0.8, L * 0.4, 0.05))], (t) => lerp(0.016, 0.006, t), { sides: 3 }); } }
/** pine cones: rings of scales, dark below, light at the rim */
function cones(b: Brush): void { const { s, r, lod } = b, c = b.col('bark', '#a8704a'), m = pick(lod, [6, 5, 4]); s.swayAmt = 0; for (let i = 0; i < pick(lod, [5, 4, 3]); i++) { const p = polar(i * GA, r.next() * 0.55, 0.07), d = norm([r.range(-1, 1), r.range(0.0, 0.3), r.range(-1, 1)]), l = r.range(0.13, 0.19), path: V3[] = []; plain(s, 0.9); for (let k = 0; k <= m * 2; k++) path.push(add(p, d, lerp(-l, l, k / (m * 2)))); s.tube(path, (t) => { const k = Math.round(t * m * 2); return 0.105 * Math.pow(Math.sin(Math.PI * lerp(0.12, 0.93, t)), 0.8) * (k % 2 ? 1 : 0.58); }, { sides: 6, tintFn: (t) => (Math.round(t * m * 2) % 2 ? mul(c, 1.25) : mul(c, 0.42)) }); } }

// ---------------------------------------------------------------- climbers (local +Z faces away from the wall, wall plane at z = 0, base at y = 0)
function ivy(b: Brush, W: number, H: number, hang = false): void {
  const { s, r, lod } = b, c = b.col('leaf', '#438a48'), c2 = b.col('leaf2', '#9cc956'), n = Math.round(W * H * pick(lod, [15, 10, 6])), sz = pick(lod, [0.52, 0.62, 0.82]); s.swayTop = 1e6; const edge = (x: number, y: number): boolean => { const u = x / (W / 2), t = hang ? 1 - y / H : y / H; return Math.abs(u) + 0.22 * Math.sin(y * 3.1 + x * 2) < lerp(1.05, 0.28, Math.pow(t, 1.4)) + 0.25 * Math.sin(x * 4.3 + 1.7) * t; };
  s.use({ bark: 'barkSmooth', size: 0.8 }); s.tint = b.col('bark', '#8f7a6c'); s.trans = 0; s.flutter = 0; s.branch = 0; for (let i = 0; i < pick(lod, [5, 3, 2]); i++) { const x0 = r.range(-0.3, 0.3) * W; s.tube(limb(r, [x0 * 0.5, hang ? H : -0.05, 0.03], [x0 * 1.3, hang ? H * 0.25 : H * r.range(0.55, 0.85), 0.03], 4, 0.10).map((p) => [p[0], p[1], Math.max(0.02, Math.abs(p[2]))] as V3), (t) => lerp(0.032, 0.012, t), { sides: 3, aoFn: () => 0.7 }); }
  // from the wall outwards: what lies on top is lighter
  const at: V3[] = []; for (let i = 0; at.length < n && i < n * 6; i++) { const x = r.range(-0.62, 0.62) * W, y = r.next() * H; if (edge(x, y)) at.push([x, y, 0.05 + r.next() * 0.15]); } at.sort((p, q) => q[2] - p[2]); s.use({ spray: 'ivy' }); s.trans = 0.5; s.rough = 0.85; s.flutter = 0.02; s.branch = 0.015; s.sun = c2;
  for (const [x, y, z] of at) { const k = (z - 0.05) / 0.15, l = r.range(0.92, 1.08), N = norm([r.range(-0.35, 0.35), 0.42 + 0.35 * k, 1]), q = sz * r.range(0.85, 1.15); s.phase = x * 3 + y * 2; s.card([x, y + sz * 0.5, z], norm([Math.sin(r.range(-0.5, 0.5)), -1, r.range(0.05, 0.40)]), [0, 0.25, 1], q, q, { nrm: () => N, aoFn: () => lerp(0.62, 1, k), tint: mul(mixV(c, c2, 0.22 * k), l) }); } s.sun = null;
}
function lianas(b: Brush, L: number): void { const { s, r, lod } = b; s.swayTop = 1e6; const c = b.col('leaf', '#4a9448'), k = b.col('bark', '#7d6850'); for (let i = 0; i < pick(lod, [6, 4, 3]); i++) vine(s, r, [r.range(-0.7, 0.7), 0, r.range(-0.25, 0.25)], L * r.range(0.45, 1.05), k, c, i % 3 !== 2); }
/** moss: soft low domes, light on top, a violet foot */
function cushion(b: Brush): void { const { s, r, lod } = b, leaf = b.col('leaf', '#5f8f3c'), sun = b.col('leaf2', '#8eb347'), n = pick(lod, [6, 4, 3]), a0 = r.next() * TAU, puffs: Puff[] = []; s.swayAmt = 0; for (let i = 0; i < n; i++) { const R = (i ? r.range(0.15, 0.26) : 0.32) * r.range(0.9, 1.1); puffs.push({ c: polar(a0 + i * GA, i ? 0.24 + 0.05 * i : 0.04, 0), r: [R, R * 0.62, R * r.range(0.85, 1.1)], leaf: mixV(leaf, sun, r.next() * 0.25), lump: 0.10, flat: 0 }); } s.crown(r, puffs, { spray: 'clover', mass: 'mPetal', size: 0.2, dense: 0, cells: pick(lod, [4, 3, 2]), whole: 0.12, leaf, sun, sway: 0, ground: -0.03, grain: 0.8, trans: 0 }); }

const F = (head: Head, o: Partial<PatchOpts> & Pick<PatchOpts, 'h'>): ((b: Brush) => void) => (b) => patch(b, { head, n: [7, 5, 4], R: 0.36, blade: 'leafy', ...o });
const flower = (h: number, build: (b: Brush) => void) => ({ variants: 3, h, shadow: true, bend: true, vary: 0.06, sink: 0, build });
export const SMALL = definePlants({
  // shrubs
  bush: { variants: 4, h: 1.0, shade: [0.9, 0.5], vary: 0.10, build: (b) => void shrub(b, { h: [0.8, 1.2], w: [0.7, 1.0], n: [6, 5, 3], size: 0.44, spray: 'broad', leaf: '#549544', leaf2: '#98c257' }) },
  laurel: { variants: 4, h: 1.2, shade: [0.95, 0.5], vary: 0.09, build: (b) => void shrub(b, { h: [0.95, 1.45], w: [0.7, 0.95], n: [6, 5, 3], size: 0.42, spray: 'laurel', leaf: '#3d824a', leaf2: '#7fb455', trans: 0.45 }) },
  /** flowering azalea dome */
  azalea: { variants: 4, h: 0.9, shade: [0.9, 0.5], vary: 0.06, build: (b) => { const { puffs } = shrub(b, { h: [0.7, 1.0], w: [0.7, 0.95], n: [6, 5, 3], size: 0.36, spray: 'laurel', leaf: '#478c48', leaf2: '#8abb58', dense: 0.4 }); const { s, r, lod } = b, c = b.col('flower', '#f0569a'), c2 = b.col('flower2', '#ffb6d2'); s.branch = 0.03; stud(b, puffs, pick(lod, [76, 54, 30]), (p, d, i) => s.leaf(p, d, 'blossom', r.range(0.28, 0.42) * pick(lod, [0.9, 1, 1.25]), { n: norm(add(d, [0, 0.35, 0])), leaf: mul(c, r.range(0.92, 1.05)), sun: c2, inner: 0.95, hang: 0, flutter: 0.03, phase: i }), 1.0); } },
  /** berries in little bunches: rowan-red by default */
  berryBush: { variants: 3, h: 1.0, shade: [0.9, 0.5], vary: 0.10, build: (b) => { const { puffs } = shrub(b, { h: [0.8, 1.1], w: [0.65, 0.9], n: [5, 4, 3], size: 0.40, spray: 'birch', leaf: '#62963f', leaf2: '#a3c25a' }); const { s, r, lod } = b, c = b.col('flower', '#e8302a'); plain(s, 0.5); s.branch = 0.03; stud(b, puffs, pick(lod, [20, 12, 7]), (p, d) => { const u = anyPerp(d), w = cross(d, u), a0 = r.next() * TAU; for (let k = 0; k < 3; k++) { const a = a0 + k * 2.09, q = add(add(p, u, Math.cos(a) * 0.05), w, Math.sin(a) * 0.05); s.tint = mul(c, r.range(0.85, 1.1)); s.blob(q, [0.048, 0.048, 0.048], { seg: 5, rings: lod ? 3 : 4 }); } }, 1.04); } },
  /** clipped hedge, 2 u long along X, 0.85 high */
  hedge: { variants: 2, h: 0.85, shade: [1.1, 0.4], vary: 0.04, sink: 0, build: (b) => hedge(b, 2, 0.85, 0.6) },
  hedgeLow: { variants: 2, h: 0.45, shade: [1.0, 0.3], vary: 0.04, sink: 0, build: (b) => hedge(b, 2, 0.45, 0.4) },
  // foliage
  fern: { variants: 4, h: 0.6, shade: [0.5, 0.4], bend: true, vary: 0.10, build: (b) => fern(b) },
  fernTall: { variants: 3, h: 0.95, shade: [0.7, 0.4], bend: true, vary: 0.10, build: (b) => fern(b, true) },
  treeFern: { variants: 4, h: 3.0, shade: [1.1, 0.4], vary: 0.09, tilt: 0.06, build: treeFern },
  monstera: { variants: 3, h: 1.0, shade: [0.8, 0.45], vary: 0.09, build: (b) => bigLeaf(b, { n: [12, 9, 6], h: [0.26, 1.0], l: 0.72, w: 0.72, bend: 0.9, leaf: '#3a8f4e', tip: '#92cc56', spray: 'monstera', erect: 0.62 }) },
  elephantEar: { variants: 3, h: 1.3, shade: [0.8, 0.45], vary: 0.08, build: (b) => bigLeaf(b, { n: [9, 7, 5], h: [0.40, 1.25], l: 0.92, w: 0.76, bend: 0.9, leaf: '#459a54', tip: '#a8d660', spray: 'heart', erect: 0.55 }) },
  banana: { variants: 3, h: 2.6, shade: [1.0, 0.45], vary: 0.07, tilt: 0.06, build: banana },
  bromeliad: { variants: 3, h: 0.45, vary: 0.07, build: (b) => { rosette(b, { n: [16, 11, 8], l: [0.26, 0.52], w: 0.11, leaf: '#46984e', tip: '#a2cc58', bend: 0.9, cup: 0.35, trans: 0.4 }); const { s, r } = b; plain(s, 0.8, 0.5); for (let i = 0; i < 2; i++) { s.tint = b.col('flower', '#f03a3c'); s.bloom(r, [0, 0.05 + i * 0.05, 0], [0, 1, 0], { n: 6 - i, a0: i * 0.5, l: 0.30 - i * 0.05, w: 0.12, open: 0.75 + i * 0.4, at: 0.4, tip: b.col('flower2', '#ff9a3a') }); } } },
  // flowers: one spot is a piece of a drift, about 0.7 u across
  poppy: flower(0.55, F(heads.poppy, { h: [0.40, 0.64], bud: 0.16 })),
  daisy: flower(0.45, F(heads.daisy, { h: [0.30, 0.50], n: [8, 6, 4], blade: 'basal' })),
  buttercup: flower(0.42, F(heads.buttercup, { h: [0.28, 0.48], n: [9, 7, 5] })),
  cornflower: flower(0.55, F(heads.cornflower, { h: [0.38, 0.60], leaf: '#6aa070', tip: '#a8cf98' })),
  windflower: flower(0.3, F(heads.windflower, { h: [0.20, 0.32], n: [9, 7, 5], R: 0.4 })),
  tulip: flower(0.55, F(heads.tulip, { h: [0.38, 0.56], n: [6, 5, 4], blade: 'strap', R: 0.30, lean: 0.05, leaf: '#5aa06a', tip: '#a4d08c' })),
  iris: flower(0.75, F(heads.iris, { h: [0.52, 0.80], n: [5, 4, 3], blade: 'strap', R: 0.28, k: 1.1, leaf: '#57a064', tip: '#a8d484' })),
  lupin: flower(0.95, (b) => spire(b, { n: [6, 5, 4], h: [0.75, 1.1], R: 0.36, col: '#7a4fe0', tip: '#f0c4ff', w: 0.80 })),
  foxglove: flower(1.15, (b) => spire(b, { n: [5, 4, 3], h: [0.95, 1.4], R: 0.32, col: '#e0489e', tip: '#ffd0e6', w: 0.78 })),
  sunflower: { variants: 4, h: 1.7, shade: [0.4, 0.3], vary: 0.05, sink: 0, build: sunflower },
  // mushrooms
  amanita: { variants: 3, h: 0.4, shade: [0.3, 0.4], vary: 0.04, build: (b) => mushrooms(b, { n: [4, 3, 2], h: [0.32, 0.50], cap: '#e8301f', stem: '#f7ecd8', spots: true, R: 0.30, w: 0.52 }) },
  mushroom: { variants: 3, h: 0.25, shade: [0.3, 0.4], vary: 0.07, build: (b) => mushrooms(b, { n: [6, 5, 4], h: [0.17, 0.32], cap: '#c98148', stem: '#f0dfc2', R: 0.30, w: 0.56, flat: 0.5 }) },
  // water's edge. Place lily pads at y = waterY
  lilyPads: { variants: 4, h: 0.1, vary: 0.06, sink: 0, shadow: false, build: (b) => lilyPads(b, 0) },
  waterLily: { variants: 3, h: 0.25, vary: 0.04, sink: 0, build: (b) => lilyPads(b, 2) },
  lotus: { variants: 3, h: 1.1, vary: 0.05, sink: 0, build: lotus },
  cattail: { variants: 4, h: 1.6, shade: [0.4, 0.3], vary: 0.08, build: cattail },
  // dry places
  agave: { variants: 3, h: 0.7, shade: [0.6, 0.4], vary: 0.06, build: (b) => rosette(b, { n: [26, 18, 12], l: [0.42, 0.80], w: 0.17, leaf: '#5f9c94', tip: '#a9cfa8', bend: -0.25, cup: 0.45 }) },
  aloe: { variants: 3, h: 0.4, shade: [0.4, 0.4], vary: 0.06, build: (b) => rosette(b, { n: [16, 11, 8], l: [0.28, 0.50], w: 0.105, leaf: '#5fa568', tip: '#c9c878', bend: 0.35, cup: 0.45 }) },
  dryTuft: { variants: 3, h: 0.5, vary: 0.09, build: dryTuft },
  saguaro: { variants: 3, h: 3, shade: [0.5, 0.4], vary: 0.05, build: saguaro },
  barrelCactus: { variants: 3, h: 0.5, shade: [0.5, 0.4], vary: 0.05, build: barrel },
  pricklyPear: { variants: 3, h: 1.1, shade: [0.6, 0.4], vary: 0.05, build: prickly },
  // crops
  cabbage: { variants: 2, h: 0.3, shade: [0.35, 0.4], vary: 0.06, build: (b) => rosette(b, { n: [14, 10, 8], l: [0.17, 0.38], w: 0.36, leaf: '#5c9f62', tip: '#b9d88c', bend: -0.75, cup: 0.35, el: [1.2, 0.25], shape: 0.85, trans: 0.5 }) },
  pumpkin: { variants: 3, h: 0.45, shade: [0.4, 0.45], vary: 0.05, build: pumpkin },
  corn: { variants: 3, h: 2.0, shade: [0.35, 0.35], vary: 0.06, build: corn },
  // ground dressing
  mossCushion: { variants: 3, h: 0.15, vary: 0.10, lean: 0.9, shadow: false, build: cushion },
  leafLitter: { variants: 3, h: 0.05, vary: 0.06, lean: 1, shadow: false, sink: 0, build: (b) => litter(b, { n: [24, 17, 11], l: 0.17, w: 0.62, cols: ['#d8743a', '#f2bd4c'] }) },
  petals: { variants: 3, h: 0.04, vary: 0.04, lean: 1, shadow: false, sink: 0, build: (b) => litter(b, { n: [34, 26, 18], l: 0.085, w: 0.85, cols: ['#ffc2d6', '#ffe9ef'], blunt: 0.35 }) },
  twigs: { variants: 3, h: 0.1, vary: 0.08, lean: 1, shadow: false, sink: 0, build: twigs },
  cones: { variants: 3, h: 0.1, vary: 0.08, lean: 1, sink: 0, build: cones },
  // climbers: local +Z faces away from the wall (rot = atan2(nx, nz)), y = 0 at the foot, or the top edge for `ivyHang`/`lianas`
  ivy: { variants: 3, h: 2.4, vary: 0.06, sink: 0, build: (b) => ivy(b, 2.2, 2.4) },
  ivyHang: { variants: 3, h: 0, vary: 0.06, sink: 0, build: (b) => { const f = b.s.count; ivy(b, 2.0, 1.6, true); b.s.move(f, (p) => [p[0], p[1] - 1.6, p[2]]); } },
  lianas: { variants: 3, h: 0, vary: 0.06, sink: 0, build: (b) => lianas(b, 2.6) },
});
