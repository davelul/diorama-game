/**
 * What the town writes with: the star script (view/hearth GLYPHS) and a handful of small pictures, as plain lines. The same lines are painted on boards (signs.ts) and bent out of light (neon.ts).
 *   PICS.fish            lines in a box of 1 by 1, middle at 0, y up          glyph(3)   the same for a sign of the star script
 *   runeBoard(['fish', 2, 5], ground, ink)     a painted board with a row of them: what a shop sells, for people who cannot read
 */
import type { V2 } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import type { Draw } from './signs';

export type Lines = V2[][];
export type Mark = number | keyof typeof PICS;
export const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number, n = 12): V2[] => Array.from({ length: n + 1 }, (_, k): V2 => { const t = ((a + ((b - a) * k) / n) * Math.PI) / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const star = (r: number, q: number, n = 4, x = 0, y = 0): V2[] => Array.from({ length: n * 2 + 1 }, (_, k): V2 => { const a = (k / (n * 2)) * Math.PI * 2, s = k % 2 ? r * q : r; return [x + Math.sin(a) * s, y + Math.cos(a) * s]; });
export const PICS = {
  fish: [[...arc(0.08, 0, 0.36, 0.22, 158, -158, 16), [-0.5, -0.24], [-0.42, 0], [-0.5, 0.24], [-0.254, 0.08]], arc(0.26, 0.05, 0.03, 0.03, 0, 360, 6), arc(0.06, 0, 0.08, 0.14, 60, -60, 5)],
  bowl: [[[-0.44, 0.02], [0.44, 0.02]], arc(0, 0.02, 0.38, 0.40, 180, 360, 12), [[-0.16, -0.42], [0.16, -0.42]], ...[-0.18, 0, 0.18].map((x): V2[] => Array.from({ length: 7 }, (_, k): V2 => [x + 0.05 * Math.sin(k * 1.05), 0.13 + k * 0.055]))],
  key: [arc(0, 0.27, 0.19, 0.19, 0, 360, 14), [[0, 0.08], [0, -0.46]], [[0, -0.44], [0.19, -0.44]], [[0, -0.26], [0.15, -0.26]]],
  book: [[[0, -0.26], [0, 0.26]], [[0, 0.26], [-0.18, 0.34], [-0.44, 0.28], [-0.44, -0.26], [-0.18, -0.20], [0, -0.28], [0.18, -0.20], [0.44, -0.26], [0.44, 0.28], [0.18, 0.34], [0, 0.26]]],
  star: [star(0.5, 0.34)],
  moon: [[...arc(0, 0, 0.42, 0.42, 60, 300, 16), ...arc(0.13, 0, 0.36, 0.33, 285, 75, 12)]],
  drop: [[[0, 0.5], [0.12, 0.2], ...arc(0, -0.14, 0.29, 0.29, 30, -210, 12), [-0.12, 0.2], [0, 0.5]]],
  flask: [[[-0.1, 0.46], [0.1, 0.46]], [[-0.07, 0.44], [-0.07, 0.14], ...arc(0, -0.16, 0.32, 0.30, 105, 435, 16), [0.07, 0.14], [0.07, 0.44]], [[-0.27, -0.10], [-0.09, -0.16], [0.09, -0.06], [0.28, -0.12]]],
  cloud: [[...arc(-0.24, -0.06, 0.2, 0.2, 270, 110, 8), ...arc(0.02, 0.08, 0.24, 0.24, 155, 25, 8), ...arc(0.28, -0.06, 0.2, 0.2, 70, -90, 8), [-0.24, -0.26]]],
  brolly: [[...arc(0, 0.02, 0.48, 0.34, 0, 180, 14), [-0.24, 0.10], [0, 0.02], [0.24, 0.10], [0.48, 0.02]], [[0, 0.46], [0, -0.36], ...arc(-0.08, -0.36, 0.08, 0.09, 0, -180, 6)]],
  bun: [[...arc(0, -0.12, 0.42, 0.42, 200, -20, 14), [-0.39, -0.26]], arc(-0.14, 0.02, 0.05, 0.08, 0, 180, 5), arc(0.14, 0.02, 0.05, 0.08, 0, 180, 5)],
} satisfies Record<string, V2[][]>;
export const glyph = (n: number): Lines => GLYPHS[n % GLYPHS.length] as Lines;
export const lines = (m: Mark): Lines => (typeof m === 'number' ? glyph(m) : PICS[m] as Lines);

/** one mark with a brush: middle x, y and size in pixels */
export function ink(g: CanvasRenderingContext2D, m: Mark, x: number, y: number, s: number, w = 0.085): void {
  g.lineWidth = s * w; g.lineCap = g.lineJoin = 'round'; for (const l of lines(m)) { g.beginPath(); l.forEach(([u, v], i) => (i ? g.lineTo(x + u * s, y - v * s) : g.moveTo(x + u * s, y - v * s))); g.stroke(); }
}
/** a lacquered board with a gold line and a row of marks */
export const runeBoard = (m: Mark[], bg: string, fg: string, line = true): Draw => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(-4, -4, w + 8, h + 8); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); g.strokeStyle = fg;
  if (line) { g.lineWidth = Math.max(2, h * 0.04); g.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8); } const n = m.length, s = Math.min(h * 0.62, (w - h * 0.5) / n / 0.92), step = Math.min((w - h * 0.5) / n, s * 1.7); m.forEach((k, i) => ink(g, k, w / 2 + (i - (n - 1) / 2) * step, h * 0.5, s, 0.11));
};
/** a paper charm: a large picture over a line of script. Ends ragged, like everything that hangs in the rain */
export const charm = (pic: Mark, row: number[], bg: string, fg: string): Draw => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(-4, -4, w + 8, h + 8); g.strokeStyle = fg; g.lineWidth = w * 0.03; g.strokeRect(w * 0.07, w * 0.07, w * 0.86, h - w * 0.14); ink(g, pic, w / 2, h * 0.36, w * 0.62, 0.1); row.forEach((k, i) => ink(g, k, w * (0.5 + (i - (row.length - 1) / 2) * (0.72 / row.length)), h * 0.78, w * 0.2, 0.15));
};
/** round: a medallion with one mark */
export const medal = (m: Mark, bg: string, fg: string): Draw => (g, w, h) => { g.clearRect(-4, -4, w + 8, h + 8); g.fillStyle = bg; g.beginPath(); g.arc(w / 2, h / 2, w * 0.49, 0, 7); g.fill(); g.strokeStyle = fg; g.lineWidth = w * 0.06; g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, 0, 7); g.stroke(); ink(g, m, w / 2, h / 2, w * 0.5, 0.13); };
