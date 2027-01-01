/** The mosaic in the middle of the ballroom: a sleeping moon, and round her the twelve steps she takes in a month. Drawn as one half and mirrored, for she goes out the way she came in. Quiet in colour: it is a plain and has four hundred guests to carry. */
import * as THREE from 'three';
import { shrink } from '@/core/detail';
import { GLYPHS } from '@/view/hearth';
import { CARPET } from './land';

const T = 6.2832, S = 50;                                                        // pixels to a unit
const DEEP = '#34418f', FIELD = '#4c5fbc', FIELD2 = '#566bca', FIELD3 = '#6379d6', WAVE = '#4657b2', GOLD = '#d8bd80', GOLD2 = '#b79a68', SILVER = '#e9eeff', PALE = '#c3cff6', DIM = '#8a9be0', NIGHT = '#2c3779';
type C = CanvasRenderingContext2D;
const disc = (c: C, x: number, y: number, r: number, f: string): void => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); };
const star = (c: C, x: number, y: number, n: number, r: number, q: number, f: string, a0 = 0): void => { c.fillStyle = f; c.beginPath(); for (let k = 0; k < n * 2; k++) { const a = a0 + (k / (n * 2)) * T, l = k % 2 ? q : r; c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); } c.closePath(); c.fill(); };
/** the moon as she looks with `p` of her lit, 1 = full, 0 = new; the light side towards the middle line */
function phase(c: C, x: number, y: number, r: number, p: number): void {
  disc(c, x, y, r * 1.26, GOLD2); disc(c, x, y, r * 1.16, GOLD); disc(c, x, y, r * 1.05, NIGHT); disc(c, x, y, r * 0.92, '#4a58a8'); c.save(); c.beginPath(); c.arc(x, y, r * 0.92, 0, T); c.clip(); const R = r * 0.92, k = 1 - 2 * p;                                        // edge of the light: an ellipse, bulging one way or the other
  if (p > 0.01) { c.fillStyle = SILVER; c.beginPath(); c.moveTo(x, y - R); c.bezierCurveTo(x - R * 1.34, y - R, x - R * 1.34, y + R, x, y + R); c.bezierCurveTo(x - R * 1.34 * k, y + R, x - R * 1.34 * k, y - R, x, y - R); c.fill(); c.globalCompositeOperation = 'source-atop'; }
  for (const [u, v, q] of [[-0.42, -0.30, 0.20], [-0.12, 0.36, 0.26], [-0.60, 0.22, 0.12], [0.30, -0.16, 0.22], [0.42, 0.40, 0.14], [0.02, -0.62, 0.12]]) { c.globalAlpha = 0.45; disc(c, x + u * r, y + v * r, q * r, DIM); } c.globalAlpha = 1; c.restore();
}
/** the half from the middle line to the east end, north at the top */
export function mosaic(): THREE.CanvasTexture {
  const W = CARPET.hx, H = CARPET.hz * 2, cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S); const c = cv.getContext('2d')!; c.scale(S, S); const M = H / 2;
  const oval = (rx: number, ry: number, f: string): void => { c.fillStyle = f; c.beginPath(); c.ellipse(0, M, rx, ry, 0, 0, T); c.fill(); };
  // border: gold, night with stars, silver
  c.fillStyle = GOLD; c.fillRect(0, 0, W, H); c.fillStyle = DEEP; c.fillRect(0, 0.34, W - 0.34, H - 0.68); c.fillStyle = PALE; c.fillRect(0, 2.0, W - 2.0, H - 4.0); c.fillStyle = FIELD; c.fillRect(0, 2.2, W - 2.2, H - 4.4);
  for (const y of [1.17, H - 1.17]) for (let i = 0; i < 14; i++) { const x = i * 1.94; if (x > W - 2) continue; if (i % 2) star(c, x, y, 4, 0.62, 0.20, GOLD); else { disc(c, x, y, 0.34, PALE); disc(c, x + 0.14, y - 0.05, 0.28, DEEP); } } for (let i = 0; i < 18; i++) { const y = 2.9 + i * ((H - 5.8) / 17), x = W - 1.17; if (i % 2) star(c, x, y, 4, 0.62, 0.20, GOLD); else { disc(c, x, y, 0.34, PALE); disc(c, x + 0.14, y - 0.05, 0.28, DEEP); } }
  // clouds in the corners: rings upon rings, as waves are drawn
  c.save(); c.beginPath(); c.rect(0, 2.2, W - 2.2, H - 4.4); c.clip(); for (const [cy, s] of [[2.2, 1], [H - 2.2, -1]] as const) for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) { const x = W - 2.2 - i * 2.1 - (j % 2) * 1.05, y = cy + s * (5.6 - j * 1.0); if ((W - 2.2 - x) / 15.5 + Math.abs(y - cy) / 6.4 > 1) continue; disc(c, x, y, 1.22, PALE); disc(c, x, y, 1.10, WAVE); disc(c, x, y, 0.80, DIM); disc(c, x, y, 0.68, WAVE); disc(c, x, y, 0.38, DIM); } c.restore();
  // the field gets lighter towards her, in steps
  oval(24.0, 16.0, GOLD); oval(23.84, 15.84, DEEP); oval(18.0, 10.2, GOLD); oval(17.84, 10.04, FIELD2); oval(13.6, 9.0, FIELD3);
  for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * Math.PI, k = i % 2; disc(c, Math.sin(a) * 23.1, M - Math.cos(a) * 15.1, k ? 0.13 : 0.2, k ? DIM : GOLD); disc(c, Math.sin(a) * 18.75, M - Math.cos(a) * 10.95, k ? 0.2 : 0.13, k ? GOLD : DIM); }
  for (let k = 0; k <= 6; k++) { const a = (k * Math.PI) / 6, x = Math.sin(a) * 20.9, y = M - Math.cos(a) * 13.0; phase(c, k % 6 ? x : 0, y, 1.9, 1 - k / 6); if (k < 6) { const q = a + Math.PI / 12; star(c, Math.sin(q) * 20.9, M - Math.cos(q) * 13.0, 4, 1.05, 0.30, GOLD); star(c, Math.sin(q) * 20.9, M - Math.cos(q) * 13.0, 4, 0.52, 0.2, SILVER, T / 8); } }
  // runes between her and the steps
  c.strokeStyle = PALE; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 0.13; for (let k = 0; k < 11; k++) { const a = ((k + 0.5) / 11) * Math.PI, x = Math.sin(a) * 12.9, y = M - Math.cos(a) * 8.4, g = GLYPHS[(k * 3 + 1) % GLYPHS.length]; c.save(); c.translate(x, y); for (const l of g) { c.beginPath(); l.forEach(([u, v], i) => { if (i) c.lineTo(u * 1.05, -v * 1.05); else c.moveTo(u * 1.05, -v * 1.05); }); c.stroke(); } c.restore(); }
  // she herself: rays, rim, and a face that is asleep
  for (let k = 0; k < 24; k++) { const a = (k / 24) * T, l = k % 2 ? 6.3 : 7.4, w = k % 2 ? 0.085 : 0.11; c.fillStyle = k % 2 ? PALE : GOLD; c.beginPath(); c.moveTo(Math.sin(a - w) * 4.7, M - Math.cos(a - w) * 4.7); c.lineTo(Math.sin(a) * l, M - Math.cos(a) * l); c.lineTo(Math.sin(a + w) * 4.7, M - Math.cos(a + w) * 4.7); c.fill(); c.fillStyle = k % 2 ? DIM : GOLD2; c.beginPath(); c.moveTo(Math.sin(a) * 4.7, M - Math.cos(a) * 4.7); c.lineTo(Math.sin(a) * l, M - Math.cos(a) * l); c.lineTo(Math.sin(a + w) * 4.7, M - Math.cos(a + w) * 4.7); c.fill(); }
  disc(c, 0, M, 4.75, GOLD2); disc(c, 0, M, 4.6, GOLD); disc(c, 0, M, 4.3, DEEP); disc(c, 0, M, 4.1, '#dbe3ff'); disc(c, 0, M - 0.35, 3.7, SILVER); for (const [x, y, r] of [[2.9, 1.7, 0.62], [1.9, 2.9, 0.34], [3.3, -1.0, 0.36]]) { c.globalAlpha = 0.6; disc(c, x, M + y, r, PALE); c.globalAlpha = 1; }
  c.strokeStyle = '#4a559c'; c.lineWidth = 0.17; const line = (...p: number[]): void => { c.beginPath(); c.moveTo(p[0], M + p[1]); c.quadraticCurveTo(p[2], M + p[3], p[4], M + p[5]); c.stroke(); }; line(0.75, -0.25, 1.5, 0.55, 2.35, -0.25); for (const x of [0.95, 1.5, 2.1]) line(x, 0.05 + 0.1 * Math.sin(x * 2), x + 0.06, 0.25, x + (x - 1.5) * 0.25, 0.42); line(0.85, -1.25, 1.55, -1.75, 2.35, -1.2); line(0, 0.55, 0.45, 1.05, 0, 1.12); line(0, 2.0, 0.55, 2.0, 0.85, 1.72); c.globalAlpha = 0.5; disc(c, 2.25, M + 1.0, 0.55, '#f2b8d8'); c.globalAlpha = 1; star(c, 0, M - 2.55, 4, 0.75, 0.22, GOLD);
  // little stones: every one a shade of its own, and the grout between them
  const n = 0.44; for (let j = 0; j * n < H; j++) for (let i = 0; i * n < W; i++) { const r = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1; c.fillStyle = r > 0.5 ? `rgba(255,255,255,${(r - 0.5) * 0.17})` : `rgba(16,18,80,${(0.5 - r) * 0.22})`; c.fillRect(i * n, j * n, n, n); } c.fillStyle = 'rgba(28,34,104,.20)'; for (let j = 1; j * n < H; j++) c.fillRect(0, j * n - 0.02, W, 0.045); for (let j = 0; j * n < H; j++) for (let i = 1; i * n < W; i++) c.fillRect(i * n + ((j % 2) - 0.5) * 0.12 - 0.02, j * n, 0.045, n);
  const t = new THREE.CanvasTexture(shrink(cv)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.anisotropy = 8; return t;
}
