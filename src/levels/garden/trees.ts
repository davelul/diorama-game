/** Trees and shrubs that have had a gardener all their lives. */
import { definePlants, type Brush } from '@/kit/flora';
import { foliage, limb, type Clump } from '@/kit/trees';
import { add, mixV, norm, randDir, type V3 } from '@/kit/flora/sculpt';
import { lerp, smooth } from '@/core/math';

const TAU = Math.PI * 2, GA = 2.39996; const pick = <T>(l: number, a: [T, T, T]): T => a[l]; const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** Weeping cherry: a dark leaning trunk, limbs thrown out like an umbrella, and blossom falling from them in strings. Leans toward local −X */
function shidare(b: Brush): void {
  const { s, r, lod } = b, H = 5.2; s.swayTop = H; s.swayAmt = 0.10; const leaf = b.col('leaf', '#eba3ba'), leaf2 = b.col('leaf2', '#f7d3dd'), bark = b.col('bark', '#94847e');
  s.use({ bark: 'barkOak', size: 1.3 }); s.tint = bark; s.rough = 0.88; s.branch = 0; const fk: V3 = [-0.55, 2.35, 0.12]; const tr: V3[] = [[0, -0.2, 0], [-0.04, 0.45, 0.05], [-0.32, 1.0, 0.0], [-0.35, 1.65, 0.14], fk];
  s.tube(tr, (t) => lerp(0.30, 0.21, t) + 0.24 * Math.exp(-t * 9), { sides: pick(lod, [16, 11, 8]), lump: 0.14, rng: r, lobes: 6, lobeAmt: (t) => 0.2 + 0.5 * Math.exp(-t * 6), aoFn: (t) => lerp(0.55, 1, smooth(0, 0.2, t)) });
  const N = pick(lod, [9, 8, 7]), tips: { p: V3; o: V3; L: number }[] = [], cl: Clump[] = []; const C: V3 = [-0.8, 3.1, 0.1], RR: V3 = [3.3, 2.3, 3.0];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + r.range(-0.2, 0.2), reach = r.range(1.75, 2.5) * (Math.cos(a) < 0 ? 1.18 : 0.92), top = H * r.range(0.80, 0.97), o: V3 = [Math.cos(a), 0, Math.sin(a)]; const P: V3[] = []; for (let k = 0; k <= 8; k++) { const t = k / 8, h = fk[1] + (top - fk[1]) * Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) - Math.max(0, t - 0.62) ** 1.6 * 3.4; P.push([fk[0] + o[0] * reach * t + Math.sin(k * 1.9 + i) * 0.07, h, fk[2] + o[2] * reach * t + Math.cos(k * 2.3 + i) * 0.07]); }
    s.use({ bark: 'barkOak', size: 1.1 }); s.tint = bark; s.phase = i; s.branch = 0.02; s.tube(P, (t) => lerp(0.115, 0.018, Math.pow(t, 0.75)), { sides: pick(lod, [8, 6, 5]), lump: 0.08, rng: r, aoFn: (t) => lerp(0.85, 0.55, t), branchFn: (t) => t });
    const m = pick(lod, [15, 11, 8]); for (let q = 0; q < m; q++) { const t = lerp(0.3, 1, (q + r.next() * 0.8) / m), f = Math.min(7.99, t * 8), i0 = Math.floor(f), pt = mixV(P[i0], P[i0 + 1], f - i0), sd = r.range(-1, 1) * 0.55 * t; const p: V3 = [pt[0] - o[2] * sd, pt[1] - Math.abs(sd) * 0.25, pt[2] + o[0] * sd]; tips.push({ p, o: norm([o[0] - o[2] * sd * 0.6, 0, o[2] + o[0] * sd * 0.6]), L: Math.min(p[1] - r.range(0.5, 1.5), r.range(0.9, 2.7) * lerp(0.6, 1, t)) }); }
    cl.push({ c: add(P[4], [0, 0.06, 0]), r: [0.72, 0.36, 0.72] }, { c: add(P[2], [0, 0.12, 0]), r: [0.55, 0.32, 0.55] });
  }
  // a cap of blossom along the limbs, then the strings
  foliage(s, r, cl, { spray: 'blossom', cards: pick(lod, [760, 400, 150]), size: pick(lod, [0.32, 0.44, 0.76]), centre: C, radius: RR, leaf, leaf2, upright: 0.15, droop: 0.2, fold: pick(lod, [0.25, 0, 0]), shell: 0.8, soft: 0.5, trans: 0.8, ragged: 0.5, flutter: 0.05, under: 0.5 });
  const st = pick(lod, [0.17, 0.24, 0.40]), cw = pick(lod, [0.22, 0.30, 0.50]);
  tips.forEach((q, i) => { if (q.L < 0.4) return; s.phase = i * 0.61; const n = Math.max(2, Math.round(q.L / st)), out = 0.42 * Math.sqrt(q.L), at = (t: number): V3 => [q.p[0] + q.o[0] * out * (1 - (1 - t) ** 2.4), q.p[1] - q.L * Math.pow(t, 1.25), q.p[2] + q.o[2] * out * (1 - (1 - t) ** 2.4)];
    if (lod < 2) { s.use({ bark: 'barkSmooth', size: 1 }); s.tint = mul(bark, 1.1); s.trans = 0; s.flutter = 0; s.branch = 0.13 * q.L / 2.4; s.tube([at(0), at(0.33), at(0.66), at(1)], (t) => lerp(0.013, 0.005, t), { sides: 3, aoFn: () => 0.6, branchFn: (t) => t }); }
    s.use({ spray: 'blossom' }); s.trans = 0.85; s.flutter = 0.03; s.rough = 0.62; s.branch = 0.13 * q.L / 2.4; const tone = r.range(0.88, 1.12), c0 = mixV(leaf, leaf2, r.next());
    for (let k = 0; k < n; k++) { const t = (k + 0.3) / n, p = at(t), e = at(Math.min(1, t + 0.1)); const dir = norm([e[0] - p[0] + r.range(-0.1, 0.1), e[1] - p[1] - 0.05, e[2] - p[2] + r.range(-0.1, 0.1)]), a = r.next() * TAU, w = cw * r.range(0.75, 1.15) * lerp(1, 0.62, t); s.card(p, dir, norm([q.o[0] + Math.cos(a) * 0.7, 0.25, q.o[2] + Math.sin(a) * 0.7]), w, st * 1.75, { nrm: (v) => norm([(v[0] - C[0]) / RR[0] + Math.cos(a) * 0.3, 0.32 + (v[1] - C[1]) * 0.12, (v[2] - C[2]) / RR[2] + Math.sin(a) * 0.3]), aoFn: () => lerp(0.72, 1, t) * tone, tint: mul(mixV(c0, leaf2, t * 0.5), tone), branch0: t }); }
  });
}
/** Yoshino cherry on a dark, forked trunk: flat drifts of small pale blossom with sky between them */
function sakura(b: Brush): void {
  const { s, r, lod } = b, H = 4.7 * r.range(0.95, 1.06), W = H * 0.56; s.swayTop = H; s.swayAmt = 0.11; const bark = b.col('bark', '#8a7a75'), a0 = r.next() * TAU, fk: V3 = [Math.cos(a0) * 0.3, H * 0.27, Math.sin(a0) * 0.3]; s.use({ bark: 'barkOak', size: 1.3 }); s.tint = bark; s.rough = 0.85; s.branch = 0;
  s.tube(limb(r, [0, -0.15, 0], fk, 6, 0.1), (t) => lerp(0.24, 0.19, t) + 0.17 * Math.exp(-t * 8), { sides: pick(lod, [14, 10, 7]), lump: 0.11, rng: r, lobes: 5, lobeAmt: (t) => 0.15 + 0.4 * Math.exp(-t * 5), aoFn: (t) => lerp(0.55, 1, smooth(0, 0.2, t)) });
  const n = pick(lod, [17, 14, 9]), cl: Clump[] = [], ends: V3[][] = [], main = 5; for (let i = 0; i < main; i++) { const a = a0 + (i / main) * TAU + r.range(-0.3, 0.3), q = W * r.range(0.55, 0.72), p = limb(r, add(fk, [0, -0.1, 0]), [fk[0] + Math.cos(a) * q, H * r.range(0.58, 0.8), fk[2] + Math.sin(a) * q], 8, 0.15, -0.06); ends.push(p); s.phase = i; s.branch = 0.02; s.tube(p, (t) => lerp(0.145, 0.04, Math.pow(t, 0.8)), { sides: pick(lod, [9, 7, 5]), lump: 0.09, rng: r, aoFn: (t) => lerp(0.9, 0.55, t), branchFn: (t) => t }); }
  for (let i = 0; i < n; i++) { const a = a0 + i * GA, q = Math.sqrt((i + 0.35) / n) * W, y = H * 0.9 - (q / W) ** 2 * H * 0.30 + r.range(-0.28, 0.22), k = W * r.range(0.23, 0.36) * lerp(1.1, 0.85, q / W); cl.push({ c: [Math.cos(a) * q, y, Math.sin(a) * q], r: [k * 1.12, k * 0.52, k * 1.12] }); }
  for (const k of cl) { let best = ends[0][4], bd = 1e9; for (const p of ends) for (let i = 2; i < p.length; i++) { const d = Math.hypot(p[i][0] - k.c[0], p[i][1] - k.c[1], p[i][2] - k.c[2]); if (d < bd) { bd = d; best = p[i]; } } s.phase = k.c[0] * 2; s.branch = 0.03; s.tube(limb(r, best, add(k.c, [0, 0.05, 0]), 5, 0.12), (t) => lerp(0.045, 0.01, t), { sides: 5, aoFn: () => 0.6, branchFn: (t) => t }); }
  foliage(s, r, cl, { spray: 'blossom', cards: pick(lod, [1500, 720, 260]), size: pick(lod, [0.36, 0.52, 0.88]), centre: [0, H * 0.6, 0], radius: [W * 1.15, H * 0.42, W * 1.15], leaf: b.col('leaf', '#eeb0c2'), leaf2: b.col('leaf2', '#fbe3e9'), upright: 0.3, fold: pick(lod, [0.25, 0, 0]), shell: 0.8, soft: 0.6, trans: 0.8, ragged: 0.55, flutter: 0.05, under: 0.3 });
}
/** Garden pine, cloud-pruned: a trunk that has been told where to go, and pads of needles like plates on a waiter's arm */
function niwaki(b: Brush): void {
  const { s, r, lod } = b, H = 2.7; s.swayTop = H; s.swayAmt = 0.02; const lo = b.col('bark', '#a8948a'), hi: V3 = [0.42, 0.25, 0.16]; s.use({ bark: 'barkPine', size: 0.7 }); s.rough = 0.9; s.tint = lo;
  const T: V3[] = [[0, -0.15, 0], [0.05, 0.3, 0.02], [0.42, 0.72, 0.1], [0.5, 1.05, 0.02], [0.12, 1.45, -0.12], [-0.12, 1.8, -0.08], [0.02, 2.2, 0.02], [0.12, 2.42, 0.03]]; s.tube(T, (t) => lerp(0.15, 0.04, t) + 0.09 * Math.exp(-t * 12), { sides: pick(lod, [12, 9, 7]), lump: 0.1, rng: r, lobes: 5, lobeAmt: (t) => 0.35 * Math.exp(-t * 9), tintFn: (t) => mixV(lo, hi, smooth(0.3, 0.9, t)), aoFn: (t) => lerp(0.6, 0.9, smooth(0, 0.15, t)) });
  const pads: [number, V3, number][] = [[2.6, [1.35, 0.98, 0.35], 0.62], [2.9, [0.0, 1.02, 0.82], 0.5], [3.7, [-0.85, 1.5, 0.05], 0.62], [4.2, [0.78, 1.72, -0.35], 0.5], [4.6, [-0.35, 1.72, 0.62], 0.42], [5.3, [-0.62, 2.12, -0.3], 0.45], [7, [0.14, 2.58, 0.05], 0.56]]; const cl: Clump[] = [];
  for (const [i, c, k] of pads) { const p = mixV(T[Math.floor(i)], T[Math.min(7, Math.floor(i) + 1)], i % 1); s.use({ bark: 'barkPine', size: 0.6 }); s.tint = mixV(lo, hi, 0.5); s.branch = 0.01; s.tube(limb(r, p, add(c, [0, -0.1, 0]), 6, 0.12, 0.08), (t) => lerp(0.06, 0.018, t), { sides: 6, aoFn: () => 0.62 }); const n = pick(lod, [4, 3, 2]); cl.push({ c, r: [k, k * 0.34, k * 0.92] }); for (let j = 0; j < n; j++) { const a = j * (TAU / n) + i, q = k * 0.55; cl.push({ c: [c[0] + Math.cos(a) * q, c[1] - 0.05, c[2] + Math.sin(a) * q], r: [k * 0.52, k * 0.25, k * 0.52] }); } }
  foliage(s, r, cl, { spray: 'pine', cards: pick(lod, [760, 480, 240]), size: pick(lod, [0.27, 0.34, 0.46]), centre: [0.1, 1.5, 0.1], radius: [1.8, 1.5, 1.5], leaf: b.col('leaf', '#4a6e44'), leaf2: b.col('leaf2', '#7f9c5c'), upright: 1.1, fold: 0, shell: 0.8, soft: 0.9, trans: 0.35, ragged: 0.22, flutter: 0.012, under: -0.6 });
}
/** Clipped azalea: a green cushion, tight as a hedge, flowering here and there against orders */
function karikomi(b: Brush): void {
  const { s, r, lod } = b, W = 0.8 * r.range(0.9, 1.1), D = 0.8 * r.range(0.85, 1.05), H = 0.62; s.swayTop = H; s.swayAmt = 0.004; s.use(null); s.rough = 0.9; s.tint = mul(b.col('leaf', '#4f6d38'), 0.42); s.trans = 0; s.blob([0, 0.02, 0], [W * 0.93, H * 0.93, D * 0.93], { seg: 14, rings: 7, y0: -0.05 });
  const l0 = b.col('leaf', '#4f6d38'), l1 = b.col('leaf2', '#86a054'), n = pick(lod, [520, 300, 150]), sz = pick(lod, [0.17, 0.22, 0.31]); s.use({ spray: 'laurel' }); s.trans = 0.5; s.flutter = 0.006;
  const onDome = (i: number, m: number): { p: V3; d: V3 } => { const y = 1 - ((i + 0.5) / m) * 1.02, a = i * GA, q = Math.sqrt(Math.max(0, 1 - y * y)), d: V3 = [Math.cos(a) * q, Math.max(0.0, y), Math.sin(a) * q]; const e = Math.pow(Math.max(0.0, y), 0.8); return { p: [d[0] * W, e * H + 0.02, d[2] * D], d: norm([d[0] / W, d[1] / H, d[2] / D]) }; };
  for (let i = 0; i < n; i++) { const { p, d } = onDome(i, n), g = randDir(r), t = norm(add(g, d, 0.55 - (g[0] * d[0] + g[1] * d[1] + g[2] * d[2]))); s.phase = i; s.card(add(p, d, -0.05), t, norm(add(d, randDir(r), 0.25)), sz, sz, { nrm: () => norm(add(d, [0, 0.25, 0])), aoFn: () => lerp(0.55, 1, smooth(0, 0.45, p[1] / H)) * r.range(0.82, 1.08), tint: mul(mixV(l0, l1, r.next() * lerp(0.4, 1, d[1])), r.range(0.85, 1.12)) }); }
  const m = pick(lod, [46, 28, 14]), c = b.col('flower', '#d6578c'), c2 = b.col('flower2', '#f2b4c8'); s.use({ spray: 'blossom' }); s.trans = 0.8; const ph = r.next() * 6; for (let i = 0; i < m; i++) { const { p, d } = onDome((i * 7 + 3) % (m * 1.3), m * 1.3); if (Math.sin(p[0] * 5 + ph) + Math.sin(p[2] * 6 + ph * 2) < -0.2) continue; s.card(add(p, d, -0.01), norm(add(randDir(r), d, 0.3)), d, 0.2, 0.2, { nrm: () => norm(add(d, [0, 0.4, 0])), tint: mul(mixV(c, c2, r.next()), r.range(0.9, 1.1)) }); }
}
/** Young-leaved maple in flat layers, seven storeys of lace */
function momiji(b: Brush): void {
  const { s, r, lod } = b, H = 3.7 * r.range(0.92, 1.08); s.swayTop = H; s.swayAmt = 0.09; const bark = b.col('bark', '#8c7f76'); s.use({ bark: 'barkSmooth', size: 1.2 }); s.tint = bark; s.rough = 0.8; const lean = r.range(0, TAU), fk: V3 = [Math.cos(lean) * 0.25, 0.8, Math.sin(lean) * 0.25];
  s.tube(limb(r, [0, -0.15, 0], fk, 5, 0.1), (t) => lerp(0.15, 0.11, t) + 0.09 * Math.exp(-t * 7), { sides: pick(lod, [11, 8, 6]), lump: 0.08, rng: r, lobes: 5, lobeAmt: (t) => 0.35 * Math.exp(-t * 5), aoFn: (t) => lerp(0.6, 1, smooth(0, 0.2, t)) }); const cl: Clump[] = [], n = pick(lod, [13, 11, 8]);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lean + i * GA, y = lerp(H * 0.42, H, Math.pow(t, 0.85)), q = lerp(1.65, 0.12, Math.pow(t, 1.5)) * r.range(0.75, 1.1), k = lerp(0.82, 0.55, t) * r.range(0.9, 1.1), c: V3 = [fk[0] + Math.cos(a) * q, y - 0.12 * q, fk[2] + Math.sin(a) * q]; cl.push({ c, r: [k, k * 0.26, k] }); s.use({ bark: 'barkSmooth', size: 1.2 }); s.tint = bark; s.phase = i; s.branch = 0.025; s.tube(limb(r, add(fk, [0, -0.05, 0]), add(c, [0, -0.06, 0]), 7, 0.1, -0.06), (u) => lerp(0.075, 0.014, Math.pow(u, 0.7)), { sides: pick(lod, [6, 5, 4]), aoFn: (u) => lerp(0.9, 0.6, u), branchFn: (u) => u }); }
  foliage(s, r, cl, { spray: 'maple', cards: pick(lod, [900, 460, 200]), size: pick(lod, [0.32, 0.45, 0.70]), centre: [fk[0], H * 0.62, fk[2]], radius: [2.2, H * 0.5, 2.2], leaf: b.col('leaf', '#5f8438'), leaf2: b.col('leaf2', '#9fb552'), upright: 0.0, droop: 0.12, fold: pick(lod, [0.2, 0, 0]), shell: 0.85, soft: 0.35, trans: 1.15, ragged: 0.6, flutter: 0.06, under: 0.4 });
}
definePlants({
  shidare: { variants: 1, h: 5.2, shade: [2.3, 0.4], vary: 0.0, build: shidare },
  sakura: { variants: 3, h: 4.7, shade: [2.0, 0.4], vary: 0.04, build: sakura },
  niwaki: { variants: 2, h: 2.7, shade: [1.2, 0.45], floor: ['needles', 0.9], vary: 0.06, build: niwaki },
  karikomi: { variants: 4, h: 0.62, shade: [0.95, 0.55], vary: 0.10, shadow: true, build: karikomi },
  momiji: { variants: 3, h: 3.7, shade: [1.6, 0.4], vary: 0.10, build: momiji },
});
export const GARDEN_PLANTS = ['shidare', 'sakura', 'niwaki', 'karikomi', 'momiji'] as const;
