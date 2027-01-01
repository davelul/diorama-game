/** Procedural effect textures, made once at boot: tileable noise and a sheet of small flat drawings (leaves, notes, flakes, splashes). Everything larger is drawn in the shaders, sharp at any size. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { FX } from './common';

// ---------------------------------------------------------------- tileable noise
function lattice(rng: Rng, n: number): Float32Array { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rng.next(); return a; }
const s5 = (t: number): number => t * t * (3 - 2 * t);
/** r = fbm, g = billow, b = cell edge distance, a = fine grain. 256², repeats. */
function makeNoise(rng: Rng): THREE.DataTexture {
  const n = 256, L = lattice(rng, 64), px = new Uint8Array(n * n * 4), cn = 12, cx = new Float32Array(cn * cn * 2); for (let i = 0; i < cx.length; i++) cx[i] = rng.range(0.12, 0.88);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let f = 0, b = 0, a = 0.5, fr = 4 / n;
    for (let o = 0; o < 5; o++) { const w = 4 << o, v = v2per(L, 64, x * fr, y * fr, w); f += a * v; b += a * Math.abs(v * 2 - 1); a *= 0.5; fr *= 2; }
    const u = x / n * cn, v = y / n * cn, ui = Math.floor(u), vi = Math.floor(v); let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = (((vi + j + cn) % cn) * cn + (ui + i + cn) % cn) * 2, dx = ui + i + cx[q] - u, dy = vi + j + cx[q + 1] - v, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const k = (y * n + x) * 4; px[k] = f / 0.97 * 255; px[k + 1] = b * 1.4 * 255; px[k + 2] = Math.min(1, (d2 - d1) * 1.4) * 255; px[k + 3] = rng.next() * 255;
  }
  const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function v2per(a: Float32Array, n: number, x: number, y: number, per: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = s5(x - i), v = s5(y - j), i0 = i % per, i1 = (i + 1) % per, j0 = (j % per) * n, j1 = ((j + 1) % per) * n;
  const p = a[j0 + i0], q = a[j0 + i1], r = a[j1 + i0], s = a[j1 + i1]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}

// ---------------------------------------------------------------- the sheet
export const FLAKE_COLS = 8, FLAKE_ROWS = 8;
/** Frames of the sheet. */
export const FL = {
  LINT: 0, LINT2: 1, FIBRE: 2, CURL: 3, SCALE: 4, SCALE2: 5, PETAL: 6, PETAL2: 7,
  BIRCH: 8, OAK: 9, WILLOW: 10, SNOW: 11, CLUMP: 12, ASH: 13, PAPER: 14, NOTE: 15,
  NOTES: 16, FOIL: 17, DOWN: 18, SHAVING: 19, GLINT: 20, NEEDLES: 21, DOT: 22, HALO: 23,
  FELT: 24, FELT2: 25, WEB: 26, SPORE: 27, FLAKE: 28, DROP: 29, PSTAR: 30, POWDER: 31,
  TRI: 32, CROWN: 33, CROWN2: 34, CROWN3: 35, HEXDOT: 36, CLEF: 37, BUBBLE: 38, SHOE: 39,
} as const;
/** the free cells behind them, for the looks of Wardens and towers (./looks) */
const FREE = Object.keys(FL).length, ROOM = FLAKE_COLS * FLAKE_ROWS - FREE, given: string[] = [];
/** The frame of a small drawing that a look hands in (`Look.cells`). Numbers are given out in the order they are first asked for. */
function frameOf(name: string): number { let i = given.indexOf(name); if (i < 0) i = given.push(name) - 1; return i < ROOM ? FREE + i : FL.DOT; }
export { frameOf as cell };
/** Two flat tones and a highlight, never a gradient. Canvas channels: r = tone (1 lit, 0 shade), g = mask of the second colour, b = white highlight. */
const C = (tone: number, m = 0, hi = 0): string => `rgb(${Math.round(tone * 255)},${Math.round(m * 255)},${Math.round(hi * 255)})`;
const LIT = C(1), SHADE = C(0), HI = C(1, 0, 1), LIT2 = C(1, 1), SHADE2 = C(0, 1);

type P = [number, number]; const T = Math.PI * 2;
/** What a drawing of the sheet is made with. The cell reaches from -1 to 1 each way, y down; keep a little off the edge. Colours are tones, not colours: the particle brings its own two (LIT and SHADE are the two tones of the first, LIT2 and SHADE2 of the second, HI is white). */
export interface Pen {
  /** the canvas itself, for what the helpers cannot do */ g: CanvasRenderingContext2D;
  path(p: readonly P[], close?: boolean): void; poly(p: readonly P[], c: string): void; line(p: readonly P[], w: number, c: string): void; dot(x: number, y: number, r: number, c: string): void;
  /** closed soft outline through points */ blob(p: readonly P[], c: string): void;
  /** n points, from the inner to the outer radius */ star(n: number, r0: number, r1: number, rot?: number): P[];
  /** tapered brush stroke through points: thin, thick, thin */ brush(p: readonly P[], w: number, c: string, end?: number): void;
  /** the points of a curve, t = 0..1 */ curve(f: (t: number) => P, n?: number): P[];
  LIT: string; SHADE: string; HI: string; LIT2: string; SHADE2: string; /** any other mix: tone, share of the second colour, white */ C(tone: number, m?: number, hi?: number): string;
}
function penFor(g: CanvasRenderingContext2D): Pen {
  const path = (p: readonly P[], close = true): void => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
  const poly = (p: readonly P[], c: string): void => { path(p); g.fillStyle = c; g.fill(); };
  const line = (p: readonly P[], w: number, c: string): void => { path(p, false); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const dot = (x: number, y: number, r: number, c: string): void => { g.beginPath(); g.arc(x, y, r, 0, T); g.fillStyle = c; g.fill(); };
  const blob = (p: readonly P[], c: string): void => { const n = p.length, m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.beginPath(); const s = m(p[n - 1], p[0]); g.moveTo(...s); for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % n])); g.fillStyle = c; g.fill(); };
  const star = (n: number, r0: number, r1: number, rot = -Math.PI / 2): P[] => Array.from({ length: n * 2 }, (_, i): P => { const a = rot + i / (n * 2) * T, r = i % 2 ? r0 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const brush = (p: readonly P[], w: number, c: string, end = 0.1): void => { const L: P[] = [], R: P[] = [], n = p.length; p.forEach(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w * (end + (1 - end) * Math.sin(Math.PI * i / (n - 1))), nx = -(b[1] - a[1]) / l * k, ny = (b[0] - a[0]) / l * k; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }); poly([...L, ...R], c); };
  const curve = (f: (t: number) => P, n = 24): P[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  return { g, path, poly, line, dot, blob, star, brush, curve, LIT, SHADE, HI, LIT2, SHADE2, C };
}

function drawSheet(rng: Rng, more: readonly [string, (g: Pen) => void][]): THREE.DataTexture {
  const S = 128, cv = document.createElement('canvas'); cv.width = S * FLAKE_COLS; cv.height = S * FLAKE_ROWS; const g = cv.getContext('2d', { willReadFrequently: true })!;
  const cell = (i: number, f: () => void): void => { const x = (i % FLAKE_COLS) * S, y = Math.floor(i / FLAKE_COLS) * S; g.save(); g.beginPath(); g.rect(x + 2, y + 2, S - 4, S - 4); g.clip(); g.translate(x + S / 2, y + S / 2); g.scale(S / 2, S / 2); g.lineCap = 'round'; g.lineJoin = 'round'; f(); g.restore(); };
  const pen = penFor(g), { path, poly, line, dot, blob, star, brush, curve } = pen;

  // tufts of fluff: a scalloped ball with a shade side, two drawings
  for (const id of [FL.LINT, FL.LINT2]) cell(id, () => { const n = id === FL.LINT ? 6 : 7, o = id * 0.4, sq = id === FL.LINT ? 0.78 : 1; for (const [dx, dy, c] of [[0, 0, SHADE], [-0.09, -0.12, LIT]] as [number, number, string][]) { g.save(); g.beginPath(); dot(0, 0, 0.5, c); for (let i = 0; i < n; i++) { const a = o + i / n * T; dot(Math.cos(a) * 0.46 + dx, (Math.sin(a) * 0.46) * sq + dy, 0.3, c); } dot(dx, dy, 0.5, c); g.restore(); } line(curve((t) => [-0.25 + 0.4 * t, 0.12 - 0.22 * Math.sin(t * 3)], 8), 0.06, SHADE); });
  cell(FL.FIBRE, () => { const f = (t: number): P => [-0.85 + 1.7 * t, 0.42 * Math.sin(t * 5.2 + 0.4)]; brush(curve(f), 0.13, SHADE, 0.2); brush(curve((t) => { const p = f(t); return [p[0], p[1] - 0.045]; }), 0.08, LIT, 0.2); });
  cell(FL.CURL, () => { const f = (t: number): P => { const a = t * 9.4, r = 0.14 + t * 0.7; return [Math.cos(a) * r, Math.sin(a) * r * 0.88]; }; brush(curve(f, 60), 0.12, SHADE, 0.15); brush(curve((t) => { const p = f(t); return [p[0] - 0.02, p[1] - 0.04]; }, 60), 0.075, LIT, 0.15); });
  // wing scales: a shield, half in shade, second colour at the tip
  for (const id of [FL.SCALE, FL.SCALE2]) cell(id, () => { const w = id === FL.SCALE ? 0.44 : 0.6, sh = (): void => { g.beginPath(); g.moveTo(0, 0.92); g.bezierCurveTo(-w * 0.8, 0.6, -w * 1.2, 0, -w, -0.6); g.quadraticCurveTo(-w * 0.5, -1.05, 0, -0.6); g.quadraticCurveTo(w * 0.5, -1.05, w, -0.6); g.bezierCurveTo(w * 1.2, 0, w * 0.8, 0.6, 0, 0.92); g.closePath(); }; sh(); g.fillStyle = LIT; g.fill(); g.clip(); g.fillStyle = SHADE; g.fillRect(0.05, -1, 1, 2); g.fillStyle = LIT2; g.fillRect(-1, -1, 1.05, 0.72); g.fillStyle = SHADE2; g.fillRect(0.05, -1, 1, 0.72); });
  // petals: lit face, one shade stroke at the root, a notch
  cell(FL.PETAL, () => { g.beginPath(); g.moveTo(0, 0.9); g.bezierCurveTo(-1.05, 0.3, -0.78, -0.8, -0.24, -0.88); g.lineTo(0, -0.56); g.lineTo(0.24, -0.88); g.bezierCurveTo(0.78, -0.8, 1.05, 0.3, 0, 0.9); g.fillStyle = LIT; g.fill(); g.clip(); g.fillStyle = LIT2; g.beginPath(); g.ellipse(0, 1, 0.42, 0.72, 0, 0, T); g.fill(); g.fillStyle = SHADE; g.beginPath(); g.ellipse(0.95, 0.1, 0.42, 1.1, 0.25, 0, T); g.fill(); });
  cell(FL.PETAL2, () => { g.beginPath(); g.moveTo(0, 0.9); g.bezierCurveTo(-0.85, 0.5, -0.85, -0.75, 0.05, -0.9); g.bezierCurveTo(0.8, -0.72, 0.78, 0.5, 0, 0.9); g.fillStyle = LIT; g.fill(); g.clip(); g.fillStyle = LIT2; g.beginPath(); g.ellipse(-0.05, 1, 0.36, 0.6, 0, 0, T); g.fill(); g.fillStyle = SHADE; g.beginPath(); g.ellipse(0.86, 0.05, 0.42, 1.1, 0.2, 0, T); g.fill(); });
  // leaves: two halves, one in shade, a pale rib
  const leaf = (w: number, lobes: number, depth: number): void => { const N = 48, side = (s: number): P[] => Array.from({ length: N + 1 }, (_, i): P => { const t = i / N, b = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.74)), 0.85) * w * (1 - depth * Math.pow(Math.abs(((t * lobes + (s > 0 ? 0.5 : 0)) % 1) * 2 - 1), 1.6)); return [s * b, 0.7 - t * 1.6]; }); poly([...side(-1), [0, -0.92], [0, 0.72]], LIT); poly([...side(1), [0, -0.92], [0, 0.72]], C(0, 0.7)); line([[0.02, 0.96], [0, -0.7]], 0.075, C(1, 0, 0.6)); };
  cell(FL.BIRCH, () => leaf(0.66, 5, 0.12)); cell(FL.OAK, () => leaf(0.78, 3.4, 0.5)); cell(FL.WILLOW, () => leaf(0.28, 1, 0));
  // snow: three sizes of the same idea, a star that opens up the bigger it is
  cell(FL.SNOW, () => { for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * T / 6); line([[0, 0], [0, -0.84]], 0.15, LIT); line([[-0.24, -0.72], [0, -0.46], [0.24, -0.72]], 0.12, LIT); g.restore(); } poly(star(6, 0.2, 0.34), LIT); });
  cell(FL.FLAKE, () => { poly(star(6, 0.34, 0.88), LIT); poly(star(6, 0.12, 0.34, 0), SHADE); });
  cell(FL.HEXDOT, () => { poly(Array.from({ length: 6 }, (_, i): P => [Math.cos(i * T / 6) * 0.8, Math.sin(i * T / 6) * 0.8]), LIT); });
  cell(FL.CLUMP, () => { for (const [x, y, r] of [[-0.3, 0.1, 0.44], [0.26, 0.2, 0.46], [0.02, -0.28, 0.5]]) dot(x, y + 0.06, r, SHADE); for (const [x, y, r] of [[-0.34, 0.0, 0.38], [0.16, 0.06, 0.4], [-0.04, -0.34, 0.42]]) dot(x, y, r, LIT); });
  const shard = (n: number, r0: number, r1: number): P[] => Array.from({ length: n }, (_, i): P => { const a = i / n * T + rng.range(-0.2, 0.2), r = rng.range(r0, r1); return [Math.cos(a) * r, Math.sin(a) * r * 0.86]; });
  cell(FL.ASH, () => { const p = shard(9, 0.55, 0.9); poly(p, SHADE); g.save(); path(p); g.clip(); poly([[-1, -1], [0.55, -1], [-0.35, 1], [-1, 1]], LIT); g.restore(); });
  cell(FL.PAPER, () => { const p: P[] = [[-0.66, -0.52], [0.46, -0.72], [0.74, 0.46], [-0.46, 0.68]]; poly(p, LIT); g.save(); path(p); g.clip(); poly([[0.46, -0.72], [0.74, 0.46], [-0.1, 0.62], [0.24, -0.1]], SHADE); g.restore(); for (let i = 0; i < 3; i++) line([[-0.36, -0.2 + i * 0.26], [0.1 - i * 0.06, -0.29 + i * 0.26]], 0.07, SHADE2); });
  // music
  const head = (x: number, y: number, s: number, c: string): void => { g.beginPath(); g.ellipse(x, y, 0.25 * s, 0.18 * s, -0.42, 0, T); g.fillStyle = c; g.fill(); };
  const note = (c: string, o: number): void => { head(-0.2 + o, 0.58 + o, 1.25, c); line([[0.07 + o, 0.48 + o], [0.07 + o, -0.72 + o]], 0.13, c); g.beginPath(); g.moveTo(0.01 + o, -0.8 + o); g.bezierCurveTo(0.1 + o, -0.42 + o, 0.8 + o, -0.3 + o, 0.5 + o, 0.3 + o); g.bezierCurveTo(0.5 + o, -0.08 + o, 0.24 + o, -0.18 + o, 0.02 + o, -0.26 + o); g.fillStyle = c; g.fill(); };
  const notes = (c: string, o: number): void => { head(-0.52 + o, 0.62 + o, 1.05, c); head(0.38 + o, 0.46 + o, 1.05, c); line([[-0.3 + o, 0.54 + o], [-0.3 + o, -0.5 + o]], 0.12, c); line([[0.6 + o, 0.38 + o], [0.6 + o, -0.66 + o]], 0.12, c); poly([[-0.36 + o, -0.56 + o], [0.66 + o, -0.74 + o], [0.66 + o, -0.4 + o], [-0.36 + o, -0.22 + o]], c); };
  cell(FL.NOTE, () => { note(SHADE, 0.05); note(LIT, -0.03); }); cell(FL.NOTES, () => { notes(SHADE, 0.05); notes(LIT, -0.03); });
  cell(FL.CLEF, () => { const f = (t: number): P => { const a = t * 11 - 1.4, r = 0.09 + 0.36 * Math.min(1, t * 1.7); return t < 0.62 ? [Math.cos(a) * r, 0.3 + Math.sin(a) * r * 0.9] : [0.36 * Math.sin((t - 0.62) * 9.5) * 0.7, 0.3 - (t - 0.62) * 3.1]; }; brush(curve(f, 60), 0.1, LIT, 0.4); line([[0.02, -0.8], [0.06, 0.84]], 0.09, LIT); dot(-0.06, 0.8, 0.12, LIT); });
  // bits that catch the light
  cell(FL.FOIL, () => { const p: P[] = [[-0.2, -0.86], [0.66, -0.3], [0.36, 0.76], [-0.62, 0.42]]; poly(p, SHADE); poly([p[0], p[1], p[3]], LIT); poly([[-0.2, -0.86], [0.1, -0.66], [-0.5, 0.26], [-0.62, 0.42]], HI); });
  cell(FL.TRI, () => { poly([[0, -0.94], [0.52, 0.62], [-0.46, 0.8]], LIT); poly([[0, -0.94], [0.52, 0.62], [0.02, 0.72]], SHADE); });
  cell(FL.DOWN, () => { const s = (k: number): P[] => curve((t) => [k * 0.44 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.8) + 0.12 * Math.sin(t * 3), 0.72 - t * 1.6], 26); poly([...s(-1), ...s(0).reverse()], LIT); poly([...s(1), ...s(0).reverse()], SHADE); line([[0.02, 0.96], ...s(0).slice(0, 22)], 0.06, HI); });
  cell(FL.SHAVING, () => { for (let i = 0; i < 40; i++) { const a = i / 40 * 8.4, r = 0.24 + i * 0.0135, q = a + 0.24; line([[Math.cos(a) * r, Math.sin(a) * r * 0.62], [Math.cos(q) * (r + 0.0135), Math.sin(q) * (r + 0.0135) * 0.62]], 0.23, Math.sin(a) > 0.1 ? LIT : SHADE); } });
  const cross = (l: number, s: number, w: number, c: string): void => poly([[0, -l], [w, -w], [s, 0], [w, w], [0, l], [-w, w], [-s, 0], [-w, -w]], c);
  cell(FL.GLINT, () => { cross(0.96, 0.62, 0.13, LIT); cross(0.6, 0.36, 0.08, HI); });
  cell(FL.NEEDLES, () => { poly(star(7, 0.2, 0.94, 0.3), LIT); poly(star(7, 0.13, 0.5, 0.3), HI); });
  cell(FL.DOT, () => { dot(0, 0, 0.8, LIT); dot(-0.12, -0.12, 0.42, HI); }); cell(FL.HALO, () => { g.lineWidth = 0.13; g.strokeStyle = LIT; g.beginPath(); g.arc(0, 0, 0.82, 0, T); g.stroke(); });
  // felt patches: scalloped edge, running stitch, two cloths
  for (const id of [FL.FELT, FL.FELT2]) cell(id, () => { const p: P[] = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) { const t = i / 6 * 1.6 - 0.8, z = i % 2 ? 0.9 : 0.78; p.push(s === 0 ? [t, -z] : s === 1 ? [z, t] : s === 2 ? [-t, z] : [-z, -t]); } blob(p, LIT); g.save(); g.beginPath(); g.rect(-0.8, -0.8, 1.6, 1.6); g.clip(); if (id === FL.FELT) { g.fillStyle = LIT2; for (let i = -1; i <= 1; i++) { g.fillRect(i * 0.5 - 0.11, -1, 0.22, 2); } } else for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) dot(i * 0.48 + (j & 1) * 0.12, j * 0.48, 0.13, LIT2); g.restore(); g.setLineDash([0.15, 0.13]); g.lineWidth = 0.07; g.strokeStyle = HI; g.strokeRect(-0.66, -0.66, 1.32, 1.32); g.setLineDash([]); });
  cell(FL.WEB, () => { const n = 8, an = Array.from({ length: n }, (_, i) => i / n * T + rng.range(-0.14, 0.14)); for (const a of an) line([[0, 0], [Math.cos(a) * 0.94, Math.sin(a) * 0.94]], 0.05, LIT); for (const r of [0.28, 0.54, 0.8]) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = an[i % n], b = an[(i + n - 1) % n], m = (a + b) / 2 + (i % n === 0 ? Math.PI : 0); if (!i) g.moveTo(Math.cos(a) * r, Math.sin(a) * r); else g.quadraticCurveTo(Math.cos(m) * r * 0.74, Math.sin(m) * r * 0.74, Math.cos(a) * r, Math.sin(a) * r); } g.lineWidth = 0.045; g.strokeStyle = LIT; g.stroke(); } });
  cell(FL.SPORE, () => { for (let i = 0; i < 8; i++) { const a = i / 8 * T; dot(Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0.12, LIT2); } dot(0, 0, 0.5, SHADE); dot(-0.06, -0.08, 0.42, LIT); });
  // a splash in three drawings: up, open, falling apart
  const tongue = (x0: number, x1: number, h: number, w: number): void => { g.beginPath(); g.moveTo(x0 - w, 0.8); g.quadraticCurveTo(x0, 0.8 - h * 0.5, x1, 0.8 - h); g.quadraticCurveTo(x0 + w * 1.4, 0.8 - h * 0.35, x0 + w, 0.8); g.fillStyle = LIT; g.fill(); };
  cell(FL.CROWN, () => { for (const [a, b, h] of [[-0.24, -0.4, 0.8], [0, 0.02, 1.15], [0.24, 0.42, 0.72]]) tongue(a, b, h, 0.17); g.beginPath(); g.ellipse(0, 0.8, 0.42, 0.13, 0, 0, T); g.fillStyle = LIT; g.fill(); });
  cell(FL.CROWN2, () => { for (const [a, b, h] of [[-0.44, -0.82, 0.86], [-0.2, -0.36, 1.2], [0.08, 0.12, 1.02], [0.3, 0.5, 1.26], [0.5, 0.88, 0.74]]) { tongue(a, b, h, 0.13); dot(b, 0.72 - h, 0.085, LIT); } g.beginPath(); g.ellipse(0, 0.8, 0.66, 0.14, 0, 0, T); g.fillStyle = LIT; g.fill(); });
  cell(FL.CROWN3, () => { for (const [x, y, r] of [[-0.84, 0.1, 0.1], [-0.4, -0.42, 0.12], [0.14, -0.2, 0.09], [0.56, -0.5, 0.11], [0.86, 0.22, 0.08], [-0.1, 0.1, 0.07]]) dot(x, y, r, LIT); g.lineWidth = 0.09; g.strokeStyle = LIT; g.beginPath(); g.ellipse(0, 0.76, 0.84, 0.15, 0, Math.PI * 0.95, Math.PI * 2.05); g.stroke(); });
  cell(FL.DROP, () => { g.beginPath(); g.moveTo(0, -0.92); g.bezierCurveTo(0.2, -0.4, 0.6, 0, 0.56, 0.34); g.arc(0, 0.34, 0.56, 0, Math.PI); g.bezierCurveTo(-0.6, 0, -0.2, -0.4, 0, -0.92); g.fillStyle = LIT; g.fill(); g.clip(); g.beginPath(); g.ellipse(0.42, 0.5, 0.44, 0.7, 0.5, 0, T); g.fillStyle = SHADE; g.fill(); g.beginPath(); g.ellipse(-0.22, 0.2, 0.11, 0.2, 0.2, 0, T); g.fillStyle = HI; g.fill(); });
  cell(FL.PSTAR, () => { const p = star(5, 0.42, 0.94); poly(p, LIT); for (let i = 0; i < 10; i += 2) poly([[0, 0], p[i], p[(i + 1) % 10]], SHADE); });
  cell(FL.POWDER, () => { for (const [x, y, r] of [[-0.3, -0.2, 0.34], [0.34, -0.36, 0.24], [0.2, 0.3, 0.36], [-0.44, 0.44, 0.22], [0.7, 0.1, 0.14], [-0.74, 0.06, 0.12]]) { dot(x, y, r, SHADE); dot(x - r * 0.16, y - r * 0.2, r * 0.76, LIT); } });
  cell(FL.BUBBLE, () => { g.lineWidth = 0.13; g.strokeStyle = LIT; g.beginPath(); g.arc(0, 0, 0.8, 0, T); g.stroke(); line(curve((t) => [Math.cos(3.4 + t * 1.2) * 0.54, Math.sin(3.4 + t * 1.2) * 0.54], 10), 0.15, HI); dot(0.36, 0.38, 0.1, HI); });
  cell(FL.SHOE, () => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(0.08, 0.8); g.bezierCurveTo(0.6, 0.7, 0.66, -0.4, 0.14, -0.9); g.bezierCurveTo(0.12, -0.3, 0.1, 0.2, 0.08, 0.8); g.fillStyle = LIT; g.fill(); g.restore(); } });

  // what the looks have handed in comes last: the drawings above take their chance from `rng` and must stay as they are
  for (const [name, draw] of more) { const i = frameOf(name); if (i >= FREE) cell(i, () => draw(pen)); else console.warn('the sheet is full:', name); }

  const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data; // premultiply so mips and bilinear stay clean
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; d[i] *= a; d[i + 1] *= a; d[i + 2] *= a; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), cv.width, cv.height); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

let done = false;
/** Idempotent. `more`: the small drawings of the looks. */
export function initAtlas(more: readonly [string, (g: Pen) => void][] = []): void {
  if (done) return; done = true; const rng = new Rng('vitrine-fx');
  FX.tFxN.value = makeNoise(rng); FX.tFlake.value = drawSheet(rng, more);
}
