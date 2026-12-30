/**
 * Everything a plant is drawn with, painted with a broad brush (Canvas2D) into one texture array: leaf clusters, fronds, blossom, the leaf strokes inside a crown, and bark.
 * R = tone in flat steps (0.5 = the plant's own colour, below = shade side of the drawing, above = towards the sun), G = stems and flower eyes, A = cut-out.
 * Clusters, twigs and fronds enter at the bottom centre (v = 0) and fill the card. Shapes are few and large: a leaf is some four pixels long from the play camera.
 * `m…` (leaf strokes) and `bark…` tile in both directions and have no cut-out.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';

type Ctx = CanvasRenderingContext2D; type P2 = [number, number];
const H = Math.PI / 2, TAU = Math.PI * 2; const grey = (v: number): string => { const q = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${q},${q},${q})`; };
/** draws flat shapes into tone, mask and cut-out at once. Coordinates 0..1, y up. `tile` repeats every shape across the borders */
class Pen {
  readonly tone: Ctx; readonly mask: Ctx; readonly cut: Ctx; readonly rng: Rng;
  constructor(readonly S: number, seed: string, readonly tile = false) {
    this.rng = new Rng(seed); const mk = (bg: string): Ctx => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = bg; x.fillRect(0, 0, S, S); x.setTransform(S, 0, 0, -S, 0, S); x.lineCap = 'round'; x.lineJoin = 'round'; return x; };
    this.tone = mk('#808080'); this.mask = mk('#000'); this.cut = mk(tile ? '#fff' : '#000');
  }
  base(tone: number): void { this.tone.fillStyle = grey(tone); this.tone.fillRect(0, 0, 1, 1); }
  /** one flat shape */
  fill(path: (c: Ctx) => void, tone: number, mask = 0): void {
    const o: P2[] = this.tile ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] : [[0, 0]];
    for (const [dx, dy] of o) for (const [c, s] of [[this.tone, grey(tone)], [this.mask, grey(mask)], [this.cut, '#fff']] as [Ctx, string][]) { c.save(); c.translate(dx, dy); c.fillStyle = s; c.beginPath(); path(c); c.fill(); c.restore(); }
  }
  hole(path: (c: Ctx) => void): void { const c = this.cut; c.fillStyle = '#000'; c.beginPath(); path(c); c.fill(); }
  poly(pts: P2[], tone: number, mask = 0): void { this.fill((c) => { pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); }, tone, mask); }
  oval(x: number, y: number, rx: number, ry: number, tone: number, a = 0, mask = 0): void { this.fill((c) => c.ellipse(x, y, rx, ry, a, 0, 7), tone, mask); }
  /** pointed leaf: base at (x,y), angle a (rad, 0 = +x), length l, half width w; `m` 0..1 where it is widest, `curl` bends the tip sideways, `blunt` rounds it */
  leaf(x: number, y: number, a: number, l: number, w: number, o: { tone?: number; m?: number; curl?: number; mask?: number; blunt?: number } = {}): void {
    const ca = Math.cos(a), sa = Math.sin(a), k = o.curl ?? 0, m = o.m ?? 0.4, b = o.blunt ?? 0, P = (u: number, v: number): P2 => { const v2 = v + k * u * u * l; return [x + ca * u * l - sa * v2, y + sa * u * l + ca * v2]; }, s1 = m + (1 - m) * 0.55;
    this.fill((c) => { c.moveTo(...P(0, 0)); c.bezierCurveTo(...P(m * 0.2, w * 1.0), ...P(m * 0.7, w * 1.12), ...P(s1, w * (0.72 + 0.3 * b))); c.quadraticCurveTo(...P(0.88, w * (0.30 + 0.6 * b)), ...P(1, 0)); c.quadraticCurveTo(...P(0.88, -w * (0.30 + 0.6 * b)), ...P(s1, -w * (0.72 + 0.3 * b))); c.bezierCurveTo(...P(m * 0.7, -w * 1.12), ...P(m * 0.2, -w * 1.0), ...P(0, 0)); }, o.tone ?? 0.5, o.mask ?? 0);
  }
  /** leaf with rounded lobes (oak) */
  lobed(x: number, y: number, a: number, l: number, w: number, lobes: number, deep: number, tone: number): void {
    const ca = Math.cos(a), sa = Math.sin(a), n = 40, P = (u: number, v: number): P2 => [x + ca * u * l - sa * v, y + sa * u * l + ca * v], wid = (u: number): number => w * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.86)), 0.6) * (1 - deep * (0.5 + 0.5 * Math.cos(u * TAU * lobes))); const pts: P2[] = []; for (let i = 0; i <= n; i++) pts.push(P(i / n, wid(i / n))); for (let i = n; i >= 0; i--) pts.push(P(i / n, -wid(i / n))); this.poly(pts, tone);
  }
  /** tapered brush stroke: thick at the start, or in the middle */
  stroke(x: number, y: number, a: number, l: number, w: number, tone: number, o: { bend?: number; mid?: boolean; mask?: number } = {}): void {
    const n = 10, L: P2[] = [], R: P2[] = []; let px = x, py = y, b = a; for (let i = 0; i <= n; i++) { const t = i / n, h = w * (o.mid ? Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.04 + t * 0.95)), 0.7) : Math.pow(1 - t, 0.75) + 0.02); L.push([px - Math.sin(b) * h, py + Math.cos(b) * h]); R.push([px + Math.sin(b) * h, py - Math.cos(b) * h]); b += (o.bend ?? 0) / n; px += (Math.cos(b) * l) / n; py += (Math.sin(b) * l) / n; } this.poly([...L, ...R.reverse()], tone, o.mask ?? 0);
  }
  /** longest stroke from (x,y) along a that stays on the card */
  fit(x: number, y: number, a: number, l: number, m = 0.02): number { const c = Math.cos(a), s = Math.sin(a); return Math.max(0.02, Math.min(l, c > 0 ? (1 - m - x) / Math.max(c, 1e-3) : (x - m) / Math.max(-c, 1e-3), s > 0 ? (1 - m - y) / Math.max(s, 1e-3) : (y - m) / Math.max(-s, 1e-3))); }
}
type Painter = (p: Pen) => void;
const walk = (x: number, y: number, a: number, l: number, bend: number, n = 8): P2[] => { const o: P2[] = [[x, y]]; for (let i = 0; i < n; i++) { a += bend / n; x += (Math.cos(a) * l) / n; y += (Math.sin(a) * l) / n; o.push([x, y]); } return o; };

/** round water leaf with drawn sectors, veins and a lighter edge; `notch` = opening angle at the bottom */
const pad = (p: Pen, notch: number): void => { const N = 11, R = (a: number): number => 0.485 * (1 - 0.018 * (1 + Math.sin(a * 5 + 1))), at = (a: number, k: number): P2 => [0.5 + Math.cos(a) * R(a) * k, 0.5 + Math.sin(a) * R(a) * k], a0 = -H + notch / 2, da = TAU - notch, m: P2 = [0.5, notch ? 0.46 : 0.5], arc = (i0: number, i1: number, k: number): P2[] => Array.from({ length: 9 }, (_, i) => at(a0 + da * lerpN(i0, i1, i / 8), k)); for (let i = 0; i < N; i++) p.poly([m, ...arc(i / N - 0.002, (i + 1) / N + 0.002, 1)], 0.64); for (let i = 0; i < N; i++) p.poly([m, ...arc(i / N, (i + 1) / N, 0.925)], i % 2 ? 0.45 : 0.54); for (let i = 1; i < N; i++) { const a = a0 + (da * i) / N; p.stroke(m[0], m[1], a, R(a) * 0.86, 0.008, 0.72); } p.oval(m[0], m[1] + 0.01, 0.045, 0.04, 0.72); };
const lerpN = (a: number, b: number, t: number): number => a + (b - a) * t;
type LeafFn = (p: Pen, x: number, y: number, a: number, l: number, tone: number) => void; interface Row { n: number; fan: number; len: number; y: number; bx: number; tone: number }
/** half a rosette: rows of leaves fanning out of a solid heart at the bottom, long and dark behind, short and light in front. The edge of every crown is made of these */
const tuft = (p: Pen, rows: Row[], leaf: LeafFn, heart: [number, number, number] = [0.24, 0.17, 0.5]): void => {
  const r = p.rng; rows.forEach((q, ri) => { if (ri === 1) p.oval(0.5, 0.21, heart[0], heart[1], heart[2]); for (let k = 0; k < q.n; k++) { /* outside first, the middle leaf on top */ const i = k % 2 ? q.n - 1 - (k >> 1) : k >> 1, t = q.n > 1 ? (i / (q.n - 1)) * 2 - 1 : 0, a = H - t * q.fan + (r.next() - 0.5) * 0.16, x = 0.5 + t * q.bx, y = q.y - Math.abs(t) * 0.05; leaf(p, x, y, a, p.fit(x, y, a, q.len * (0.86 + 0.28 * r.next())), q.tone + (r.next() - 0.5) * 0.05); } });
};
const broadRows = (len = 1): Row[] => [{ n: 8, fan: 1.75, len: 0.62 * len, y: 0.27, bx: 0.14, tone: 0.42 }, { n: 6, fan: 1.45, len: 0.50 * len, y: 0.22, bx: 0.15, tone: 0.50 }, { n: 5, fan: 1.2, len: 0.36 * len, y: 0.13, bx: 0.14, tone: 0.58 }];
const star = (p: Pen, x: number, y: number, a: number, R: number, tone: number): void => { for (const [da, k] of [[-2.05, 0.55], [2.05, 0.55], [-1.15, 0.86], [1.15, 0.86], [-0.55, 0.62], [0.55, 0.62], [0, 1.1]] as const) p.leaf(x, y, a + da, R * k, R * 0.17, { tone, m: 0.45 }); p.oval(x, y, R * 0.24, R * 0.24, tone); };
const bloom = (p: Pen, x: number, y: number, R: number, tone: number): void => { const a0 = p.rng.next() * 7; for (let i = 0; i < 5; i++) { const a = a0 + (i * TAU) / 5; p.oval(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.50, R * 0.40, tone + (i % 2 ? 0.035 : -0.02), a); } p.oval(x, y, R * 0.17, R * 0.17, 0.44, 0, 0.32); };
/** flat bough seen from above: a solid blade with pointed fingers on both sides, each finger a bundle of needles */
const bough = (p: Pen, n: number, wide: number, jag: number): void => {
  const r = p.rng, prof = (t: number): number => wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + t * 0.87)), 0.62) * (1 - 0.35 * t); p.leaf(0.5, 0, H, 0.93, wide * 0.42, { tone: 0.44, m: 0.3 });
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 0.02 + t * 0.80; for (const s of [-1, 1]) { const a = H - s * (1.12 - 0.62 * t) + (r.next() - 0.5) * 0.08, L = p.fit(0.5, y, a, (prof(t) + 0.05) * (0.9 + 0.2 * r.next()) * 1.12), tn = 0.44 + 0.10 * t + (i % 2 ? 0.045 : -0.02); p.leaf(0.5, y, a, L, 0.050 + 0.012 * (1 - t), { tone: tn, m: 0.35 }); for (const e of [-1, 1]) for (const u of [0.45, 0.72]) { const bx = 0.5 + Math.cos(a) * L * u, by = y + Math.sin(a) * L * u, b = a + e * 0.55; p.leaf(bx, by, b, p.fit(bx, by, b, jag * (1.25 - u * 0.6)), 0.017, { tone: tn + 0.03 * e, m: 0.2 }); } } }
  p.leaf(0.5, 0.70, H, 0.28, 0.045, { tone: 0.60, m: 0.4 }); p.stroke(0.5, 0, H, 0.72, 0.014, 0.36);
};
const needles = (p: Pen, n: number, fan: number, len: number, w: number, bend = 0): void => { const r = p.rng; for (const [row, tone, k] of [[0, 0.40, 1], [1, 0.50, 0.84], [2, 0.60, 0.62]] as const) { const m = n - row * 2; for (let i = 0; i < m; i++) { const t = (i / (m - 1)) * 2 - 1, a = H - t * fan + (r.next() - 0.5) * 0.10, x = 0.5 + t * 0.10, y = 0.17 - row * 0.04; p.stroke(x, y, a, p.fit(x, y, a, len * k * (0.84 + 0.3 * r.next()) * (1 - 0.14 * t * t), 0.05), w, tone + (r.next() - 0.5) * 0.05, { bend: bend * t }); } if (!row) p.oval(0.5, 0.17, 0.17, 0.12, 0.46); } };
/** leaf strokes scattered in little families over a tile: where light meets shade they break the edge into leaves, elsewhere they stay quiet */
const strokes = (p: Pen, n: number, draw: (x: number, y: number, a: number, tone: number) => void): void => { const r = p.rng; p.base(0.5); const at: P2[] = []; for (let i = 0; i < n; i++) { let best: P2 = [0, 0], bd = -1; for (let k = 0; k < 12; k++) { const c: P2 = [r.next(), r.next()]; let m = 9; for (const q of at) { const dx = Math.abs(q[0] - c[0]), dy = Math.abs(q[1] - c[1]); m = Math.min(m, Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy))); } if (m > bd) { bd = m; best = c; } } at.push(best); draw(best[0], best[1], r.next() * TAU, i % 2 ? 0.80 : 0.22); } };

export const SPRAYS = {
  broad: (p) => tuft(p, broadRows(), (q, x, y, a, l, t) => q.leaf(x, y, a, l, l * 0.21, { tone: t, m: 0.42 })),
  oak: (p) => tuft(p, broadRows(1.02), (q, x, y, a, l, t) => q.lobed(x, y, a, l, l * 0.27, 3, 0.34, t)),
  birch: (p) => tuft(p, [{ n: 7, fan: 1.5, len: 0.60, y: 0.30, bx: 0.16, tone: 0.42 }, { n: 6, fan: 1.2, len: 0.46, y: 0.22, bx: 0.16, tone: 0.52 }, { n: 4, fan: 0.9, len: 0.32, y: 0.12, bx: 0.12, tone: 0.62 }], (q, x, y, a, l, t) => { q.stroke(x, y, a, l * 0.62, 0.012, t - 0.06); q.leaf(x + Math.cos(a) * l * 0.42, y + Math.sin(a) * l * 0.42, a, l * 0.58, l * 0.20, { tone: t, m: 0.28 }); q.leaf(x + Math.cos(a) * l * 0.12, y + Math.sin(a) * l * 0.12, a + (q.rng.next() < 0.5 ? 0.6 : -0.6), l * 0.46, l * 0.16, { tone: t - 0.03, m: 0.28 }); }, [0.17, 0.12, 0.48]),
  laurel: (p) => tuft(p, broadRows(0.98), (q, x, y, a, l, t) => q.leaf(x, y, a, l, l * 0.155, { tone: t, m: 0.45 })),
  jungle: (p) => tuft(p, [{ n: 7, fan: 1.75, len: 0.68, y: 0.28, bx: 0.12, tone: 0.42 }, { n: 5, fan: 1.35, len: 0.56, y: 0.22, bx: 0.12, tone: 0.50 }, { n: 4, fan: 1.0, len: 0.40, y: 0.13, bx: 0.12, tone: 0.59 }], (q, x, y, a, l, t) => q.leaf(x, y, a, l, l * 0.17, { tone: t, m: 0.38, curl: a > H ? 0.14 : -0.14 })),
  maple: (p) => { const r = p.rng; p.oval(0.5, 0.26, 0.24, 0.17, 0.44); for (const [x, y, a, R, t] of [[0.20, 0.42, 2.5, 0.20, 0.42], [0.80, 0.42, 0.64, 0.20, 0.42], [0.36, 0.62, 1.95, 0.24, 0.46], [0.66, 0.64, 1.2, 0.24, 0.46], [0.18, 0.20, 2.9, 0.17, 0.50], [0.82, 0.20, 0.25, 0.17, 0.50], [0.50, 0.44, 1.6, 0.25, 0.54], [0.36, 0.22, 2.2, 0.19, 0.60], [0.66, 0.24, 1.0, 0.19, 0.60]] as const) star(p, x, y, a + (r.next() - 0.5) * 0.3, R, t); },
  blossom: (p) => { p.oval(0.5, 0.30, 0.30, 0.22, 0.46); for (const [x, y, R, t] of [[0.17, 0.42, 0.155, 0.43], [0.83, 0.42, 0.155, 0.43], [0.34, 0.66, 0.165, 0.45], [0.66, 0.68, 0.165, 0.45], [0.50, 0.80, 0.15, 0.48], [0.20, 0.20, 0.145, 0.50], [0.80, 0.20, 0.145, 0.50], [0.50, 0.50, 0.185, 0.54], [0.33, 0.33, 0.165, 0.58], [0.68, 0.32, 0.165, 0.58], [0.50, 0.17, 0.155, 0.62]] as const) bloom(p, x, y, R, t); },
  /** a bough seen from above; `fir` is denser, with shorter teeth */
  spruce: (p) => bough(p, 8, 0.44, 0.13),
  fir: (p) => bough(p, 10, 0.40, 0.10),
  /** hanging fringe of needles: the drawn edge of spruces */
  fringe: (p) => needles(p, 9, 0.95, 0.80, 0.036, 0.5),
  pine: (p) => needles(p, 13, 1.75, 0.80, 0.027, 0.15),
  cypress: (p) => { const r = p.rng; for (const [row, tone] of [[0, 0.41], [1, 0.50], [2, 0.60]] as const) { const m = 6 - row; if (row === 1) p.oval(0.5, 0.20, 0.24, 0.17, 0.48); for (let i = 0; i < m; i++) { const t = (i / (m - 1)) * 2 - 1, x = 0.5 + t * (0.22 - row * 0.05), y = 0.12 - row * 0.03 + 0.05 * (1 - t * t), a = H - t * 0.62; p.leaf(x, y, a, p.fit(x, y, H - t * 0.62, (0.84 - row * 0.2) * (1 - 0.30 * t * t) * (0.9 + 0.2 * r.next()), 0.03), 0.082, { tone: tone + (r.next() - 0.5) * 0.04, m: 0.35, curl: t * 0.16 }); } } },
  willow: (p) => { const r = p.rng; for (const [x0, k, t0] of [[0.12, 0.80, 0.40], [0.88, 0.86, 0.42], [0.34, 0.93, 0.46], [0.69, 0.97, 0.49], [0.50, 1, 0.55]] as const) { const c = walk(0.5 + (x0 - 0.5) * 0.62, 0, H - (x0 - 0.5) * 0.35, 0.95 * k, (x0 - 0.5) * 0.3, 10); c.forEach((q, i) => { if (i > 9) return; for (const s of [-1, 1]) { const a = H + s * (0.40 + 0.10 * r.next()), l = p.fit(q[0], q[1], a, 0.19 * (1 - 0.35 * (i / 10)), 0.01); p.leaf(q[0], q[1], a, l, 0.034, { tone: t0 + (s > 0 ? 0.05 : -0.03), m: 0.35 }); } }); p.stroke(c[0][0], c[0][1], H, 0.86 * k, 0.012, 0.38); } },
  palm: (p) => { const n = 15; p.leaf(0.5, 0, H, 0.97, 0.05, { tone: 0.5, m: 0.3 }); for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 0.045 + t * 0.85, a0 = 1.02 - 0.62 * t * t, L0 = 0.52 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.80 + 0.17)), 0.65) * (1 - 0.42 * t * t); for (const s of [-1, 1]) { const a = H - s * a0, L = p.fit(0.5, y, a, L0 * (i % 3 === 1 ? 1.05 : 0.95), 0.012); p.leaf(0.5, y, a, L, 0.033, { tone: (s > 0 ? 0.56 : 0.44) + (i % 2 ? 0.03 : -0.03), m: 0.3, curl: -s * 0.12 }); } } p.leaf(0.5, 0.80, H, 0.19, 0.03, { tone: 0.58 }); p.stroke(0.5, 0, H, 0.95, 0.017, 0.68); },
/** a sprig: slim leaves that hang from a twig in two layers, never a full fan */
  bamboo: (p) => { const r = p.rng; p.stroke(0.5, 0, H, 0.42, 0.013, 0.36); for (const [t, y0, l, tone] of [[-0.98, 0.10, 0.62, 0.41], [0.92, 0.06, 0.66, 0.42], [-0.55, 0.20, 0.70, 0.46], [0.50, 0.24, 0.68, 0.47], [-0.14, 0.26, 0.74, 0.52], [0.22, 0.10, 0.62, 0.58], [-0.34, 0.03, 0.56, 0.61]] as const) { const x = 0.5 + t * 0.02, y = y0, a = H - t; p.leaf(x, y, a, p.fit(x, y, a, l * (0.95 + 0.1 * r.next())), 0.047, { tone, m: 0.26, curl: t * 0.16 }); } },
  fern: (p) => { const n = 13; p.stroke(0.5, 0, H, 0.97, 0.016, 0.40); for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 0.10 + 0.80 * Math.pow(t, 0.92), L = 0.47 * Math.pow(1 - t, 0.75) * Math.min(1, 0.62 + t * 3) + 0.03; for (const s of [-1, 1]) { const a = H - s * (1.28 - 0.50 * t), l = p.fit(0.5, y, a, L, 0.012), tn = (s > 0 ? 0.54 : 0.45) + (i % 2 ? 0.035 : -0.02); p.leaf(0.5, y, a, l, 0.040 * (1 - 0.35 * t), { tone: tn, m: 0.22, curl: s * 0.10 }); for (const u of [0.25, 0.45, 0.65]) for (const e of [-1, 1]) { const bx = 0.5 + Math.cos(a) * l * u, by = y + Math.sin(a) * l * u; p.leaf(bx, by, a + e * 0.8, p.fit(bx, by, a + e * 0.8, l * 0.17), l * 0.040, { tone: tn, m: 0.4, blunt: 0.6 }); } } } p.leaf(0.5, 0.86, H, 0.13, 0.03, { tone: 0.56 }); },
  ivy: (p) => { const r = p.rng, at: [number, number, number][] = [[0.22, 0.80, 0.43], [0.52, 0.86, 0.43], [0.80, 0.78, 0.45], [0.14, 0.52, 0.45], [0.40, 0.64, 0.48], [0.68, 0.58, 0.48], [0.88, 0.48, 0.45], [0.26, 0.32, 0.52], [0.54, 0.38, 0.55], [0.80, 0.26, 0.52], [0.38, 0.15, 0.60], [0.64, 0.14, 0.60]]; for (const [x, y, t] of at) { const a = -H + (r.next() - 0.5) * 0.9, R = 0.20 + 0.03 * r.next(), bx = x - Math.cos(a) * R * 0.35, by = y - Math.sin(a) * R * 0.35; for (const [da, k, w] of [[-1.35, 0.62, 0.26], [1.35, 0.62, 0.26], [-0.62, 0.72, 0.28], [0.62, 0.72, 0.28], [0, 1.0, 0.30]] as const) p.leaf(bx, by, a + da, p.fit(bx, by, a + da, R * k), R * w, { tone: t, m: 0.35 }); } },
  /** flat rosette ground cover seen from above, stem in the middle */
  clover: (p) => { const r = p.rng; for (let i = 0; i < 15; i++) { const a = i * 2.4, d = Math.sqrt((15 - i) / 15) * 0.33, x = 0.5 + Math.cos(a) * d, y = 0.5 + Math.sin(a) * d, R = 0.13, b = r.next() * 7, t = 0.42 + 0.20 * (i / 15); for (let k = 0; k < 3; k++) p.oval(x + Math.cos(b + k * 2.0944) * R * 0.55, y + Math.sin(b + k * 2.0944) * R * 0.55, R * 0.52, R * 0.44, t, b + k * 2.0944); } },
  kelp: (p) => { p.stroke(0.5, 0, H, 0.99, 0.030, 0.40, { mid: true }); for (let i = 0; i < 9; i++) { const t = i / 9, s = i % 2 ? 1 : -1, y = 0.02 + t * 0.76, a = H - s * (0.96 - 0.40 * t), x = 0.5 + s * 0.012; p.leaf(x, y, a, p.fit(x, y, a, 0.50), 0.060, { tone: 0.44 + 0.03 * (i % 4), m: 0.4, curl: s * 0.22 }); p.oval(0.5 + s * 0.030, 0.035 + t * 0.76, 0.022, 0.028, 0.70); } },
  /** sea fan: a net of forking branches */
  fan: (p) => { const r = p.rng; const go = (x: number, y: number, a: number, w: number, d: number): void => { const l = 0.062 + 0.03 * r.next(), x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; if (x2 < 0.03 || x2 > 0.97 || y2 > 0.97 || Math.hypot(x2 - 0.5, y2 - 0.45) > 0.52) return; p.stroke(x, y, a, l * 1.18, w, 0.44 + d * 0.012, { mid: true }); if (d > 10) return; const f = 0.34 + 0.2 * r.next(); go(x2, y2, a + f * (r.next() < 0.5 ? 1 : 0.6) + (H - a) * 0.04, w * 0.90, d + 1); go(x2, y2, a - f * (r.next() < 0.5 ? 1 : 0.6) + (H - a) * 0.04, w * 0.90, d + (r.next() < 0.35 ? 3 : 1)); }; go(0.5, 0, H, 0.026, 0); go(0.5, 0.02, H + 0.5, 0.022, 1); go(0.5, 0.02, H - 0.5, 0.022, 1); },
  /** one big leaf with windows in it */
  monstera: (p) => { p.fill((c) => { c.moveTo(0.5, 0.10); c.bezierCurveTo(0.30, -0.04, 0.02, 0.08, 0.03, 0.42); c.bezierCurveTo(0.05, 0.74, 0.34, 0.90, 0.5, 0.99); c.bezierCurveTo(0.66, 0.90, 0.95, 0.74, 0.97, 0.42); c.bezierCurveTo(0.98, 0.08, 0.70, -0.04, 0.5, 0.10); }, 0.46); p.fill((c) => { c.moveTo(0.5, 0.10); c.bezierCurveTo(0.70, -0.04, 0.98, 0.08, 0.97, 0.42); c.bezierCurveTo(0.95, 0.74, 0.66, 0.90, 0.5, 0.99); c.closePath(); }, 0.56); p.stroke(0.5, 0.08, H, 0.86, 0.013, 0.72); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const y = 0.20 + i * 0.165, a = H - s * (1.42 - i * 0.24); p.stroke(0.5, y + 0.05, a, 0.36 - i * 0.05, 0.007, 0.68); const x0 = 0.5 + s * 0.20, y0 = y + 0.13; p.hole((c) => { const ca = Math.cos(a - s * 0.06), sa = Math.sin(a - s * 0.06), w = 0.020, L = 0.5; c.moveTo(x0, y0 - 0.004); c.lineTo(x0 + ca * L - sa * w * 1.7, y0 + sa * L + ca * w * 1.7); c.lineTo(x0 + ca * L + sa * w * 1.7, y0 + sa * L - ca * w * 1.7); c.closePath(); }); } },
  /** floating leaf seen from above, with its notch; `shield` = the lotus leaf, whole */
  lily: (p) => pad(p, 0.42),
  shield: (p) => pad(p, 0),
  /** one heart-shaped leaf on a stalk */
  heart: (p) => { const half = (s: number, t: number): void => p.fill((c) => { c.moveTo(0.5, 0.17); c.bezierCurveTo(0.5 + s * 0.10, 0.02, 0.5 + s * 0.46, -0.02, 0.5 + s * 0.47, 0.30); c.bezierCurveTo(0.5 + s * 0.47, 0.62, 0.5 + s * 0.16, 0.80, 0.5, 0.99); c.closePath(); }, t); half(-1, 0.44); half(1, 0.57); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.stroke(0.5, 0.20 + i * 0.16, H - s * (1.30 - i * 0.24), 0.40 - i * 0.065, 0.009, s > 0 ? 0.70 : 0.58, { bend: s * 0.3 }); p.stroke(0.5, 0.10, H, 0.84, 0.014, 0.76); },
  /** one long leaf with a strong midrib and a few tears */
  paddle: (p) => { const r = p.rng, half = (s: number, t: number): void => p.fill((c) => { c.moveTo(0.5, 0); c.bezierCurveTo(0.5 + s * 0.42, 0.06, 0.5 + s * 0.50, 0.40, 0.5 + s * 0.46, 0.60); c.bezierCurveTo(0.5 + s * 0.40, 0.84, 0.5 + s * 0.16, 0.94, 0.5, 0.995); c.closePath(); }, t); half(-1, 0.44); half(1, 0.57); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) p.stroke(0.5 + s * 0.02, 0.06 + i * 0.095, H - s * 1.12, 0.36, 0.012, (s > 0 ? 0.64 : 0.52) + (r.next() - 0.5) * 0.05, { bend: s * 0.35, mid: true }); p.stroke(0.5, 0, H, 0.97, 0.022, 0.78); for (const [s, y, l] of [[-1, 0.42, 0.22], [1, 0.30, 0.19], [1, 0.62, 0.24], [-1, 0.70, 0.18]] as const) p.hole((c) => { const a = H - s * 0.95, x = 0.5 + s * 0.5, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(x + ca * 0.05, y + sa * 0.05 + 0.032); c.lineTo(x - ca * l, y - sa * l); c.lineTo(x + ca * 0.05, y + sa * 0.05 - 0.030); c.closePath(); }); },
  /** a spike of little flowers: lupin, foxglove, delphinium */
  spire: (p) => { const r = p.rng; p.leaf(0.5, 0, H, 0.985, 0.045, { tone: 0.44, m: 0.2 }); for (let i = 0; i < 12; i++) { const t = i / 12, y = 0.04 + t * 0.87, w = 0.135 * Math.pow(1 - t, 0.62) + 0.012, z = 0.052 * (1 - 0.55 * t), o = (r.next() - 0.5) * 0.02; for (const [k, dy, tn] of [[-1, 0, 0.42], [1, 0.012, 0.46], [-0.36, 0.034, 0.54], [0.44, 0.040, 0.62]] as const) { const x = 0.5 + k * w + o, q = y + dy * (1 - 0.4 * t), a = -k * 0.55; p.oval(x, q, z * 1.05, z * 0.78, tn, a); if (tn > 0.5) p.oval(x + 0.010, q + z * 0.24, z * 0.48, z * 0.28, 0.74, a); } } },
  straw: (p) => { const r = p.rng; for (let i = 0; i < 26; i++) { const t = (i / 25) * 2 - 1, a = H - t * 0.62 + (r.next() - 0.5) * 0.12; p.stroke(0.5 + t * 0.12, 0, a, p.fit(0.5, 0, a, 0.62 + 0.36 * r.next()), 0.022, i % 3 === 0 ? 0.62 : i % 3 === 1 ? 0.5 : 0.42); } },

  // ---- the inside of a crown
  mLeaf: (p) => strokes(p, 34, (x, y, a, t) => { for (const e of [-0.65, 0, 0.65]) if (p.rng.next() < 0.75) p.leaf(x, y, a + e, 0.115 * (e ? 0.85 : 1.1), 0.024, { tone: t, m: 0.42 }); }),
  mNeedle: (p) => strokes(p, 40, (x, y, a, t) => { for (const e of [-0.4, 0, 0.4]) p.stroke(x, y, H + (a - Math.PI) * 0.16 + e, 0.13, 0.012, t); }),
  mPetal: (p) => strokes(p, 38, (x, y, a, t) => { const m = t > 0.5 ? 4 : 3; for (let k = 0; k < m; k++) p.oval(x + Math.cos(a + k * 1.5) * 0.030, y + Math.sin(a + k * 1.5) * 0.030, 0.029, 0.023, t, a + k * 1.5); }),

  // ---- bark: three tones and a few strokes
  barkOak: (p) => { const r = p.rng; p.base(0.52); for (let i = 0; i < 13; i++) p.stroke((i + 0.7 * r.next()) / 13, r.next(), H + (r.next() - 0.5) * 0.35, 0.30 + 0.34 * r.next(), 0.022 + 0.012 * r.next(), i % 3 ? 0.27 : 0.18, { mid: true, bend: (r.next() - 0.5) * 0.7 }); for (let i = 0; i < 9; i++) p.stroke((i + 0.3 + 0.5 * r.next()) / 9, r.next(), H + (r.next() - 0.5) * 0.3, 0.18 + 0.22 * r.next(), 0.015, 0.76, { mid: true, bend: (r.next() - 0.5) * 0.5 }); },
  barkPine: (p) => { const r = p.rng; p.base(0.26); for (let c = 0; c < 5; c++) for (let k = 0; k < 4; k++) { const x = (c + 0.5) / 5 + (r.next() - 0.5) * 0.03, y = (k + (c % 2) * 0.5 + (r.next() - 0.5) * 0.2) / 4, w = 0.078 + 0.012 * r.next(), h = 0.105 + 0.02 * r.next(), t = 0.46 + 0.11 * r.next(); p.poly([[x - w, y - h * 0.6], [x - w * 0.3, y - h], [x + w * 0.7, y - h * 0.85], [x + w, y + h * 0.3], [x + w * 0.4, y + h], [x - w * 0.75, y + h * 0.8]], t); if (r.next() < 0.6) p.poly([[x - w * 0.8, y + h * 0.15], [x - w * 0.6, y + h * 0.68], [x + w * 0.3, y + h * 0.84], [x + w * 0.1, y + h * 0.52]], 0.74); } },
  barkBirch: (p) => { const r = p.rng; p.base(0.58); for (let i = 0; i < 5; i++) p.stroke(r.next(), r.next(), H + (r.next() - 0.5) * 0.2, 0.4, 0.05, 0.46, { mid: true }); for (let i = 0; i < 15; i++) { const x = r.next(), y = (i + r.next() * 0.6) / 15, l = i % 3 ? 0.12 + 0.12 * r.next() : 0.30 + 0.16 * r.next(); p.stroke(x, y, (r.next() - 0.5) * 0.18, l, i % 3 ? 0.009 : 0.021, 0.02, { mid: true, bend: (r.next() - 0.5) * 0.3 }); } p.poly([[0.20, 0.40], [0.34, 0.52], [0.48, 0.42], [0.34, 0.31]], 0.03); p.poly([[0.70, 0.90], [0.80, 0.97], [0.90, 0.89], [0.80, 0.84]], 0.03); },
  barkPalm: (p) => { const r = p.rng, n = 6, band = (y: number, y0: number, y1: number, i: number, t: number): void => p.fill((c) => { for (let k = 0; k <= 16; k++) c[k ? 'lineTo' : 'moveTo'](k / 16, y + y0 + 0.012 * Math.sin((k / 16) * TAU * 2 + i * 2)); for (let k = 16; k >= 0; k--) c.lineTo(k / 16, y + y1 + 0.015 * Math.sin((k / 16) * TAU * 3 + i)); c.closePath(); }, t); p.base(0.50); for (let i = 0; i < n; i++) { const y = i / n; band(y, 0, 0.050, i, 0.24); band(y, -0.034, 0, i, 0.72); for (let k = 0; k < 3; k++) p.stroke(r.next(), y + 0.07, H, 0.07, 0.010, 0.34, { mid: true }); } },
  barkSmooth: (p) => { const r = p.rng; p.base(0.52); for (let i = 0; i < 6; i++) p.stroke((i + r.next() * 0.6) / 6, r.next(), H + (r.next() - 0.5) * 0.25, 0.34 + 0.4 * r.next(), 0.017, 0.33, { mid: true, bend: (r.next() - 0.5) * 0.6 }); for (let i = 0; i < 5; i++) p.stroke((i + 0.3 + r.next() * 0.5) / 5, r.next(), H + (r.next() - 0.5) * 0.3, 0.22 + 0.3 * r.next(), 0.024, 0.68, { mid: true, bend: (r.next() - 0.5) * 0.4 }); for (let i = 0; i < 4; i++) p.stroke(r.next(), r.next(), (r.next() - 0.5) * 0.4, 0.13, 0.010, 0.28, { mid: true }); },
  /** polyps: for corals and anything else that is neither wood nor leaf */
  barkCoral: (p) => { const r = p.rng; p.base(0.47); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = Math.sqrt(i / 46) * 0.7; p.oval((1.5 + Math.cos(a) * d) % 1, (1.5 + Math.sin(a) * d) % 1, 0.034 + 0.012 * r.next(), 0.034, 0.70); } },
} satisfies Record<string, Painter>;
export type SprayName = keyof typeof SPRAYS;
/** colour (sRGB) each bark is multiplied with; the plant's own bark tint is laid over it, a middling tint (0.75 grey) leaves it as it is */
export const BARK_COLOR: Partial<Record<SprayName, [number, number, number]>> = { barkOak: [0.80, 0.64, 0.50], barkPine: [0.92, 0.60, 0.42], barkBirch: [1.18, 1.15, 1.10], barkPalm: [0.92, 0.72, 0.50], barkSmooth: [0.80, 0.68, 0.58], barkCoral: [1.15, 1.15, 1.15] };
/** any surface name → one of the drawn barks */
export const barkOf = (n: string): SprayName => (n in BARK_COLOR ? (n as SprayName) : 'barkCoral');

const CAP = 40, TILED = /^(m[A-Z]|bark)/;
export const COV_LEVELS = 8;
/** GLSL: alpha multiplier that keeps the drawn coverage at every mip, so that a far crown neither thins out nor swells. Needs `uniform vec4 uCov[N]` (see SprayBank.cov). */
export const COV_GLSL = /* glsl */`uniform vec4 uCov[${CAP * 2}]; float sprayK(float ly, vec2 fx, vec2 fy, float px){ float m = clamp(0.5*log2(max(1e-12, max(dot(fx, fx), dot(fy, fy)))*px*px), 0.0, 6.99); int b = int(ly)*2; float i = floor(m); int k = int(i); vec4 a = uCov[b], c = uCov[b+1]; float v0 = k < 4 ? a[k] : c[k-4], v1 = k < 3 ? a[k+1] : c[k-3]; return mix(v0, v1, m - i); }`;
export class SprayBank {
  readonly u: THREE.IUniform<THREE.DataArrayTexture>; readonly cov: THREE.IUniform<THREE.Vector4[]> = { value: Array.from({ length: CAP * 2 }, () => new THREE.Vector4(1, 1, 1, 1)) };
  private names: SprayName[] = []; private data: Uint8Array;
  constructor(readonly size: number, aniso: number) {
    this.data = new Uint8Array(size * size * 4 * CAP); const t = new THREE.DataArrayTexture(this.data as Uint8Array<ArrayBuffer>, size, size, CAP); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; this.u = { value: t };
  }
  layer(n: SprayName): number {
    const i = this.names.indexOf(n); if (i >= 0) return i; const slot = this.names.length; if (slot >= CAP) { console.warn('sprays: array full'); return 0; } this.names.push(n);
    // drawn at twice the size and brought down softly: the cut-out edge becomes a slope that stays crisp at every distance
    const S = this.size, tiled = TILED.test(n), p = new Pen(S * 2, 'spray:' + n, tiled); (SPRAYS[n] as Painter)(p); const small = (c: Ctx): Uint8ClampedArray => { const q = document.createElement('canvas'); q.width = q.height = S; const x = q.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(c.canvas, 0, 0, S, S); return x.getImageData(0, 0, S, S).data; };
    const T = small(p.tone), M = small(p.mask), C = small(p.cut), o = this.data, off = slot * S * S * 4;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const s = (y * S + x) * 4, d = off + ((S - 1 - y) * S + x) * 4; o[d] = T[s]; o[d + 1] = M[s]; o[d + 2] = 0; o[d + 3] = C[s]; }
    if (!tiled) { // coverage per mip
      let al = new Float32Array(S * S), w = S, base = 0; for (let k = 0; k < S * S; k++) { al[k] = C[k * 4] / 255; if (al[k] >= 0.5) base++; } base /= S * S; const cv = this.cov.value; cv[slot * 2].x = 1;
      for (let m = 1; m < COV_LEVELS && w > 4; m++) { const h = w >> 1, n2 = new Float32Array(h * h), hist = new Uint32Array(256); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const v = 0.25 * (al[2 * y * w + 2 * x] + al[2 * y * w + 2 * x + 1] + al[(2 * y + 1) * w + 2 * x] + al[(2 * y + 1) * w + 2 * x + 1]); n2[y * h + x] = v; hist[Math.min(255, Math.round(v * 255))]++; } let want = h * h * base * 1.03, th = 255; while (th > 1 && want > 0) want -= hist[th--]; cv[slot * 2 + (m >> 2)].setComponent(m & 3, 0.5 / Math.max(0.12, Math.min(0.9, th / 255))); al = n2; w = h; }
    }
    this.u.value.needsUpdate = true; return slot;
  }
}
const banks = new WeakMap<THREE.WebGLRenderer, SprayBank>();
export function sprayBank(engine: Engine): SprayBank { let b = banks.get(engine.renderer); if (!b) banks.set(engine.renderer, b = new SprayBank(256, engine.quality.name === 'low' ? 1 : 4)); return b; }
