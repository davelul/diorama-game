/** Painted wings for the specimen case: flat shapes, a drawn edge. One half is drawn, the other is its mirror. */
import type { Ctx } from './print';

export type MothId = 'atropos' | 'caja' | 'pavonia' | 'elpenor' | 'fraxini';
interface Wing { fore: string; hind: string; }
/** outlines in a 100 × 70 box, body axis at x = 0, head up (y down) */
const SHAPES: Record<MothId, Wing> = {
  atropos: { fore: 'M4 22 C18 10 52 1 96 2 C92 14 80 28 66 36 C52 43 28 44 5 38 Z', hind: 'M5 35 C22 34 46 36 56 42 C54 54 38 64 22 64 C12 60 6 50 4 42 Z' },
  caja: { fore: 'M4 20 C20 9 48 2 78 4 C84 12 80 28 68 36 C50 42 26 42 5 36 Z', hind: 'M5 33 C22 31 50 33 62 42 C62 56 46 66 26 66 C14 62 6 50 4 40 Z' },
  pavonia: { fore: 'M4 20 C22 6 52 0 80 6 C82 18 80 32 72 40 C52 42 26 42 5 36 Z', hind: 'M5 33 C24 30 54 34 66 42 C66 58 50 68 28 67 C14 62 6 50 4 40 Z' },
  elpenor: { fore: 'M4 22 C20 13 50 5 88 4 C84 16 72 28 58 35 C44 41 24 42 5 37 Z', hind: 'M5 34 C20 33 40 34 48 40 C46 50 34 58 20 59 C11 56 6 48 4 41 Z' },
  fraxini: { fore: 'M4 20 C20 8 50 1 84 4 C88 14 84 32 72 38 C52 43 26 43 5 36 Z', hind: 'M5 33 C24 31 54 33 66 41 C67 56 50 68 28 68 C14 64 6 50 4 40 Z' },
};

/** One half-wing pair painted into (0,0)-(100k,70k). */
export function paintWings(c: Ctx, id: MothId, k: number): void {
  const sh = SHAPES[id], fore = new Path2D(sh.fore), hind = new Path2D(sh.hind); // fore, bands, hind, dark
  const P: Record<MothId, [string, string, string, string]> = { atropos: ['#6a4a38', '#f0c478', '#f6b43c', '#3a2a44'], caja: ['#8a4a36', '#fff0d6', '#ff6a3a', '#2f3a6a'], pavonia: ['#b8a8a0', '#fff0e6', '#e8b48c', '#4a3a48'], elpenor: ['#b0b45a', '#f08ab0', '#f49abc', '#4a3448'], fraxini: ['#b8c0d0', '#eef2fa', '#4a4864', '#8fb4ff'] }; const [A, L, H, D] = P[id];
  c.save(); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
  c.save(); c.clip(hind); c.fillStyle = H; c.fillRect(0, 0, 100, 70); c.strokeStyle = D; c.fillStyle = D;
  if (id === 'caja') for (const [x, y, r] of [[30, 43, 5.5], [48, 46, 4.6], [35, 57, 5]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0.4, 0, 7); c.fill(); } else if (id === 'elpenor') { c.beginPath(); c.ellipse(8, 40, 24, 14, 0.4, 0, 7); c.fill(); } else { c.lineWidth = id === 'fraxini' ? 11 : 5; c.beginPath(); c.arc(4, 32, 38, -0.1, 1.7); c.stroke(); } if (id === 'pavonia') eye(c, 36, 47, 5.2); c.restore();
  c.save(); c.clip(fore); c.fillStyle = A; c.fillRect(0, 0, 100, 70); c.strokeStyle = L;
  if (id === 'caja') { c.lineWidth = 4.4; c.beginPath(); for (const [a, b, x, y] of [[12, 12, 30, 40], [36, 4, 50, 40], [62, 2, 72, 38], [30, 24, 58, 18], [52, 26, 82, 24]]) { c.moveTo(a, b); c.quadraticCurveTo((a + x) / 2 + 3, (b + y) / 2 - 2, x, y); } c.stroke(); }
  else if (id === 'elpenor') { c.lineWidth = 5.5; c.beginPath(); c.moveTo(6, 38); c.lineTo(92, 3); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(4, 20); c.lineTo(88, 1); c.stroke(); }
  else for (const [t, w, col] of [[0.32, 5, L], [0.68, 6, L], [0.8, 2.5, D]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 12; i++) { const v = i / 12, y = 2 + v * 40, x = 4 + (96 - v * 36) * t + Math.sin(v * 9) * 2.4; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  if (id === 'pavonia') eye(c, 45, 21, 6.4); c.restore();
  c.strokeStyle = 'rgba(48,40,74,0.9)'; c.lineWidth = 1.5; c.stroke(hind); c.stroke(fore); c.restore();
}
function eye(c: Ctx, x: number, y: number, r: number): void { for (const [q, col] of [[1.35, '#fff0e0'], [1.05, '#a83a4a'], [0.85, '#ffc84e'], [0.6, '#2a2440']] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r * q, 0, 7); c.fill(); } }
