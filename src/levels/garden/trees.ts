/** Trees and shrubs that have had a gardener all their lives. Each is a few big, clean masses; the cherries on the lawn come from the kit. */
import { definePlants, type Brush } from '@/kit/flora';
import { limb } from '@/kit/trees';
import { add, mixV, norm, type Puff, type V3 } from '@/kit/flora/sculpt';
import { lerp, smooth } from '@/core/math';

const TAU = Math.PI * 2, GA = 2.39996; const pick = <T>(l: number, a: [T, T, T]): T => a[l]; const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** Weeping cherry: a dark leaning trunk, limbs thrown out like an umbrella, a cloud of blossom on top and blossom falling from it in strings. Leans toward local −X */
function shidare(b: Brush): void {
  const { s, r, lod } = b, H = 5.4; s.swayTop = H; s.swayAmt = 0.10; const leaf = b.col('leaf', '#f08fb2'), leaf2 = b.col('leaf2', '#fcc6d8'), bark = b.col('bark', '#8a6f78');
  s.use({ bark: 'barkSmooth', size: 1.2 }); s.tint = bark; s.rough = 0.9; s.branch = 0; const fk: V3 = [-0.55, 2.35, 0.12]; const tr: V3[] = [[0, -0.2, 0], [-0.04, 0.45, 0.05], [-0.32, 1.0, 0.0], [-0.35, 1.65, 0.14], fk];
  s.tube(tr, (t) => lerp(0.32, 0.22, t) + 0.26 * Math.exp(-t * 9), { sides: pick(lod, [12, 9, 6]), lump: 0.08, rng: r, lobes: 5, lobeAmt: (t) => 0.15 + 0.4 * Math.exp(-t * 6), aoFn: (t) => lerp(0.7, 1, smooth(0, 0.2, t)) });
  const N = pick(lod, [8, 7, 6]), tips: { p: V3; o: V3; L: number }[] = [], puffs: Puff[] = [{ c: [-0.75, H * 0.90, 0.1], r: [1.35, 0.72, 1.25], flat: 0.5, lump: 0.15, leaf }]; const C: V3 = [-0.8, 3.1, 0.1], RR: V3 = [3.3, 2.3, 3.0];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + r.range(-0.2, 0.2), reach = r.range(1.85, 2.5) * (Math.cos(a) < 0 ? 1.18 : 0.92), top = H * r.range(0.80, 0.94), o: V3 = [Math.cos(a), 0, Math.sin(a)]; const P: V3[] = []; for (let k = 0; k <= 7; k++) { const t = k / 7, h = fk[1] + (top - fk[1]) * Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) - Math.max(0, t - 0.62) ** 1.6 * 3.4; P.push([fk[0] + o[0] * reach * t, h, fk[2] + o[2] * reach * t]); }
    s.use({ bark: 'barkSmooth', size: 1.1 }); s.tint = bark; s.trans = 0; s.flutter = 0; s.phase = i; s.branch = 0.02; s.tube(P, (t) => lerp(0.13, 0.03, Math.pow(t, 0.75)), { sides: pick(lod, [6, 5, 4]), aoFn: (t) => lerp(0.85, 0.6, t), branchFn: (t) => t });
    puffs.push({ c: add(P[4], [0, 0.02, 0]), r: [r.range(0.78, 0.98), 0.52, r.range(0.78, 0.98)], flat: 0.4, lump: 0.16, leaf: mixV(leaf, leaf2, r.range(0, 0.3)) }); if (i % 2) puffs.push({ c: add(P[6], [0, 0.05, 0]), r: [0.52, 0.36, 0.52], flat: 0.3, lump: 0.16, leaf: mixV(leaf, leaf2, r.range(0, 0.3)) });
    const m = pick(lod, [9, 7, 5]); for (let q = 0; q < m; q++) { const t = lerp(0.42, 1, (q + r.next() * 0.8) / m), f = Math.min(6.99, t * 7), i0 = Math.floor(f), pt = mixV(P[i0], P[i0 + 1], f - i0), sd = r.range(-1, 1) * 0.6 * t; const p: V3 = [pt[0] - o[2] * sd, pt[1] - Math.abs(sd) * 0.25, pt[2] + o[0] * sd]; tips.push({ p, o: norm([o[0] - o[2] * sd * 0.6, 0, o[2] + o[0] * sd * 0.6]), L: Math.min(p[1] - r.range(0.6, 1.5), r.range(1.1, 2.7) * lerp(0.6, 1, t)) }); }
  }
  s.crown(r, puffs, { spray: 'blossom', mass: 'mPetal', size: pick(lod, [0.46, 0.54, 0.76]), cells: pick(lod, [4, 3, 2]), dense: pick(lod, [0.75, 0.65, 0.5]), centre: [-0.7, H * 0.72, 0.1], radius: [3.1, 1.6, 3.0], whole: 0.4, hang: -0.4, leaf, sun: leaf2, trans: 0.7, hub: fk, sway: 0.05 });
  const st = pick(lod, [0.26, 0.33, 0.48]), cw = pick(lod, [0.36, 0.44, 0.62]);
  tips.forEach((q, i) => { if (q.L < 0.4) return; s.phase = i * 0.61; const n = Math.max(2, Math.round(q.L / st)), out = 0.42 * Math.sqrt(q.L), at = (t: number): V3 => [q.p[0] + q.o[0] * out * (1 - (1 - t) ** 2.4), q.p[1] - q.L * Math.pow(t, 1.25), q.p[2] + q.o[2] * out * (1 - (1 - t) ** 2.4)];
    s.use({ spray: 'blossom' }); s.trans = 0.75; s.flutter = 0.02; s.rough = 0.85; s.branch = 0.13 * q.L / 2.4; const c0 = mixV(leaf, leaf2, r.next() * 0.7);
    for (let k = 0; k < n; k++) { const t = (k + 0.3) / n, p = at(t), e = at(Math.min(1, t + 0.1)); const dir = norm([e[0] - p[0], e[1] - p[1] - 0.05, e[2] - p[2]]), a = i * 1.3 + k * 1.9, w = cw * r.range(0.85, 1.1) * lerp(1, 0.5, t); s.card(p, dir, norm([q.o[0] + Math.cos(a) * 0.5, 0.25, q.o[2] + Math.sin(a) * 0.5]), w, st * 1.8, { nrm: (v) => norm([(v[0] - C[0]) / RR[0], 0.32 + (v[1] - C[1]) * 0.12, (v[2] - C[2]) / RR[2]]), aoFn: () => lerp(0.86, 1, t), tint: mixV(c0, leaf2, t * 0.5), branch0: t }); }
  });
}
/** Garden pine, cloud-pruned: a trunk that has been told where to go, and pads of needles like plates on a waiter's arm */
function niwaki(b: Brush): void {
  const { s, r, lod } = b, H = 2.9; s.swayTop = H; s.swayAmt = 0.02; const lo = b.col('bark', '#a8877e'), hi: V3 = [0.62, 0.34, 0.22], leaf = b.col('leaf', '#2f7f5a'), sun = b.col('leaf2', '#8ec46a'); s.use({ bark: 'barkPine', size: 0.8 }); s.rough = 0.9; s.tint = lo;
  const T: V3[] = [[0, -0.15, 0], [0.05, 0.3, 0.02], [0.42, 0.72, 0.1], [0.5, 1.05, 0.02], [0.12, 1.45, -0.12], [-0.12, 1.8, -0.08], [0.02, 2.2, 0.02], [0.12, 2.42, 0.03]]; s.tube(T, (t) => lerp(0.17, 0.05, t) + 0.10 * Math.exp(-t * 12), { sides: pick(lod, [10, 8, 6]), lump: 0.06, rng: r, tintFn: (t) => mixV(lo, hi, smooth(0.3, 0.9, t)), aoFn: (t) => lerp(0.75, 0.95, smooth(0, 0.15, t)) });
  const pads: [number, V3, number][] = [[2.6, [1.35, 0.98, 0.35], 0.74], [2.9, [0.0, 1.02, 0.82], 0.58], [3.7, [-0.92, 1.5, 0.05], 0.74], [4.2, [0.82, 1.78, -0.35], 0.60], [5.3, [-0.62, 2.16, -0.3], 0.54], [7, [0.14, 2.62, 0.05], 0.68]]; const puffs: Puff[] = [];
  for (const [i, c, k] of pads) { const p = mixV(T[Math.floor(i)], T[Math.min(7, Math.floor(i) + 1)], i % 1); s.tint = mixV(lo, hi, 0.5); s.branch = 0.01; s.tube(limb(r, p, add(c, [0, -0.12, 0]), 5, 0.12, 0.08), (t) => lerp(0.07, 0.03, t), { sides: 5, aoFn: () => 0.7 }); puffs.push({ c, r: [k, k * 0.42, k * 0.94], flat: 0.8, lump: 0.10, leaf: mixV(leaf, sun, r.range(0, 0.12)) }); if (lod < 2) { const a = i * 2.3; puffs.push({ c: [c[0] + Math.cos(a) * k * 0.7, c[1] - 0.07, c[2] + Math.sin(a) * k * 0.7], r: [k * 0.5, k * 0.27, k * 0.5], flat: 0.8, lump: 0.10, leaf }); } }
  s.crown(r, puffs, { spray: 'pine', mass: 'mNeedle', size: pick(lod, [0.32, 0.38, 0.5]), cells: pick(lod, [3, 3, 2]), dense: pick(lod, [0.8, 0.7, 0.55]), whole: 0.1, hang: 0.85, leaf, sun, trans: 0.35, flutter: 0.012, inner: 0.7 });
}
/** Clipped azalea: a green cushion, tight as a hedge, flowering here and there against orders */
function karikomi(b: Brush): void {
  const { s, r, lod } = b, W = 0.84 * r.range(0.9, 1.1), D = 0.84 * r.range(0.86, 1.05), H = 0.70, leaf = b.col('leaf', '#3f8a55'), sun = b.col('leaf2', '#97c763'); s.swayTop = H; s.swayAmt = 0.004;
  s.crown(r, [{ c: [0, H * 0.18, 0], r: [W, H * 0.86, D], flat: 0.35, lump: 0.05, leaf }], { spray: 'laurel', mass: 'mLeaf', size: pick(lod, [0.26, 0.30, 0.40]), cells: pick(lod, [4, 3, 3]), dense: pick(lod, [0.6, 0.5, 0.42]), whole: 0.1, hang: 0.25, leaf, sun, trans: 0.4, flutter: 0.01, ground: -0.08, inner: 0.6 });
  const m = pick(lod, [16, 11, 7]), c = b.col('flower', '#ea5a98'), c2 = b.col('flower2', '#ffb9d2'), ph = r.next() * 6; s.trans = 0.7; for (let i = 0; i < m; i++) { const y = 0.95 - (i / m) * 0.75, a = ph + i * GA, q = Math.sqrt(1 - y * y), d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], p: V3 = [d[0] * W * 0.98, H * 0.18 + d[1] * H * 0.86, d[2] * D * 0.98]; if (Math.sin(p[0] * 4 + ph) + Math.sin(p[2] * 5 + ph * 2) < 0.1) continue; s.leaf(p, norm([d[0] / W, d[1] / H, d[2] / D]), 'blossom', r.range(0.24, 0.34), { n: norm(add(d, [0, 0.35, 0])), leaf: c, sun: c2, inner: 0.95, hang: 0, flutter: 0.02, phase: i }); }
}
/** Young-leaved maple in flat layers, like a hand of cards */
function momiji(b: Brush): void {
  const { s, r, lod } = b, H = 3.8 * r.range(0.92, 1.08); s.swayTop = H; s.swayAmt = 0.09; const bark = b.col('bark', '#8a7476'), leaf = b.col('leaf', '#6da844'), sun = b.col('leaf2', '#c4dc6c'); s.use({ bark: 'barkSmooth', size: 1.2 }); s.tint = bark; s.rough = 0.9; const lean = r.range(0, TAU), fk: V3 = [Math.cos(lean) * 0.25, 0.8, Math.sin(lean) * 0.25];
  s.tube(limb(r, [0, -0.15, 0], fk, 5, 0.1), (t) => lerp(0.17, 0.12, t) + 0.10 * Math.exp(-t * 7), { sides: pick(lod, [10, 7, 5]), lump: 0.06, rng: r, aoFn: (t) => lerp(0.75, 1, smooth(0, 0.2, t)) }); const puffs: Puff[] = [], n = pick(lod, [10, 8, 6]);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lean + i * GA, y = lerp(H * 0.44, H * 0.95, Math.pow(t, 0.85)), q = lerp(1.45, 0.12, Math.pow(t, 1.5)) * r.range(0.85, 1.1), k = lerp(1.0, 0.72, t) * r.range(0.9, 1.1), c: V3 = [fk[0] + Math.cos(a) * q, y - 0.12 * q, fk[2] + Math.sin(a) * q]; puffs.push({ c, r: [k, k * 0.36, k], flat: 0.7, lump: 0.16, leaf: mixV(leaf, sun, r.range(0, 0.2)) }); s.use({ bark: 'barkSmooth', size: 1.2 }); s.tint = bark; s.trans = 0; s.flutter = 0; s.phase = i; s.branch = 0.025; s.tube(limb(r, add(fk, [0, -0.05, 0]), add(c, [0, -0.06, 0]), pick(lod, [6, 5, 3]), 0.1, -0.06), (u) => lerp(0.085, 0.025, Math.pow(u, 0.7)), { sides: pick(lod, [6, 5, 4]), aoFn: (u) => lerp(0.9, 0.6, u), branchFn: (u) => u }); }
  s.crown(r, puffs, { spray: 'maple', size: pick(lod, [0.44, 0.52, 0.72]), cells: pick(lod, [3, 3, 2]), dense: pick(lod, [0.95, 0.8, 0.65]), centre: [fk[0], H * 0.62, fk[2]], radius: [2.2, H * 0.5, 2.2], whole: 0.25, hang: -0.25, leaf, sun, trans: 0.9, flutter: 0.05, hub: fk, sway: 0.05 });
}
definePlants({
  shidare: { variants: 1, h: 5.4, shade: [2.3, 0.4], vary: 0.0, build: shidare },
  niwaki: { variants: 2, h: 2.9, shade: [1.2, 0.45], floor: ['needles', 0.6], vary: 0.05, build: niwaki },
  karikomi: { variants: 4, h: 0.75, shade: [0.95, 0.55], vary: 0.07, shadow: true, build: karikomi },
  momiji: { variants: 3, h: 3.8, shade: [1.6, 0.4], vary: 0.06, build: momiji },
});
export const GARDEN_PLANTS = ['shidare', 'niwaki', 'karikomi', 'momiji'] as const;
