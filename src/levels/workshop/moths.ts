/** Moths on paper: painted wings for the specimen drawer, grey tone drawings for the engraver. One half is drawn, the other is its mirror. */
import { Rng } from '@/core/rng';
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
export const LATIN: Record<MothId, string> = { atropos: 'Acherontia atropos', caja: 'Arctia caja', pavonia: 'Saturnia pavonia', elpenor: 'Deilephila elpenor', fraxini: 'Catocala fraxini' };

/** One half-wing pair painted into (0,0)-(100k,70k). grey = values only, for engraving. */
export function paintWings(c: Ctx, id: MothId, k: number, grey: boolean, rng = new Rng('wing' + id)): void {
  const sh = SHAPES[id], fore = new Path2D(sh.fore), hind = new Path2D(sh.hind); const P: Record<MothId, [string, string, string, string, string]> = { atropos: ['#33231a', '#7a5b3a', '#c59a5c', '#d59a2e', '#231710'], caja: ['#5a3524', '#f1e4cc', '#7a4a30', '#d9562b', '#1b2240'], pavonia: ['#8d837c', '#d9cfc4', '#a8584f', '#b3a49b', '#2c2426'], elpenor: ['#7d7a3e', '#c95f7c', '#9b9450', '#d0607f', '#2a1c20'], fraxini: ['#9b9a98', '#d8d5cf', '#6a6766', '#2b2628', '#7f9ed8'] };
  const G: [string, string, string, string, string] = ['#4a4a4a', '#c8c8c8', '#8a8a8a', '#b8b8b8', '#1c1c1c'], [A, L, M, H, D] = grey ? G : P[id]; c.save(); c.scale(k, k); c.lineCap = 'round';
  // hind wing
  c.save(); c.clip(hind); c.fillStyle = H; c.fillRect(0, 0, 100, 70); let g = c.createRadialGradient(4, 38, 2, 4, 38, 40); g.addColorStop(0, D); g.addColorStop(0.45, 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 70);
  c.strokeStyle = D; if (id === 'atropos') { for (const [w, r] of [[3.4, 36], [6.0, 47]]) { c.lineWidth = w; c.beginPath(); c.arc(4, 30, r, 0, 1.7); c.stroke(); } } else if (id === 'caja') { c.fillStyle = D; for (const [x, y, r] of [[30, 42, 4.5], [46, 45, 4], [36, 55, 4.6], [22, 58, 3.6], [52, 52, 2.4]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0.4, 0, 7); c.fill(); } } else if (id === 'fraxini') { c.lineWidth = 11; c.beginPath(); c.arc(4, 32, 38, -0.1, 1.7); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = L; c.beginPath(); c.arc(4, 30, 60, 0, 1.6); c.stroke(); } else if (id === 'elpenor') { g = c.createLinearGradient(4, 36, 34, 56); g.addColorStop(0, D); g.addColorStop(0.5, D); g.addColorStop(0.62, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 70); }
  if (id === 'pavonia') eye(c, 36, 47, 5.2, grey); veins(c, 5, 38, 60, 0.05, 1.25, 7, grey ? 'rgba(0,0,0,0.5)' : 'rgba(40,20,10,0.35)'); c.restore();
  // fore wing
  c.save(); c.clip(fore); c.fillStyle = A; c.fillRect(0, 0, 100, 70); for (let i = 0; i < 260; i++) { c.fillStyle = rng.chance(0.5) ? M : D; c.globalAlpha = 0.10 + 0.16 * rng.next(); const x = rng.range(2, 98), y = rng.range(0, 46); c.beginPath(); c.ellipse(x, y, rng.range(0.6, 3.6), rng.range(0.4, 1.6), rng.range(-0.6, 0.3), 0, 7); c.fill(); } c.globalAlpha = 1;
  const band = (t: number, w: number, col: string, amp: number, n: number): void => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 24; i++) { const v = i / 24, y = 2 + v * 40, x = 4 + (96 - v * 36) * t + Math.sin(v * n) * amp; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); };
  if (id === 'caja') { c.strokeStyle = L; c.lineWidth = 3.1; c.beginPath(); for (const [a, b, x, y] of [[12, 12, 30, 40], [30, 6, 22, 24], [36, 4, 48, 40], [60, 2, 38, 22], [62, 2, 70, 38], [82, 8, 54, 20], [52, 24, 80, 26], [22, 24, 6, 34]]) { c.moveTo(a, b); c.quadraticCurveTo((a + x) / 2 + 3, (b + y) / 2 - 2, x, y); } c.stroke(); }
  else if (id === 'elpenor') { g = c.createLinearGradient(0, 8, 0, 42); g.addColorStop(0, L); g.addColorStop(0.18, A); g.addColorStop(0.7, M); g.addColorStop(1, L); c.fillStyle = g; c.globalAlpha = 0.8; c.fillRect(0, 0, 100, 70); c.globalAlpha = 1; c.strokeStyle = L; c.lineWidth = 2.4; c.beginPath(); c.moveTo(8, 36); c.lineTo(88, 4); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(20, 38); c.lineTo(86, 10); c.stroke(); }
  else { band(0.30, 2.2, L, 2, 9); band(0.36, 1.2, D, 2, 9); band(0.66, 2.4, L, 2.4, 11); band(0.72, 1.4, D, 2.4, 11); band(0.86, 1.4, M, 1.8, 14); if (id === 'atropos') { c.fillStyle = L; c.beginPath(); c.arc(42, 18, 1.3, 0, 7); c.fill(); } }
  if (id === 'pavonia') eye(c, 45, 21, 6.4, grey); veins(c, 5, 28, 92, -0.42, 0.42, 9, grey ? 'rgba(0,0,0,0.55)' : 'rgba(30,16,8,0.4)'); g = c.createRadialGradient(4, 28, 0, 4, 28, 26); g.addColorStop(0, D); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 40, 60); c.restore();
  c.strokeStyle = grey ? '#111' : 'rgba(30,18,10,0.75)'; c.lineWidth = grey ? 0.9 : 0.5; c.stroke(hind); c.stroke(fore); c.restore();
}
function eye(c: Ctx, x: number, y: number, r: number, grey: boolean): void { for (const [q, col] of [[1.35, grey ? '#eee' : '#efe3d2'], [1.05, grey ? '#333' : '#7a2f3c'], [0.85, grey ? '#999' : '#c9a24e'], [0.62, '#17131a']] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r * q, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.25, r * 0.16, 0, 7); c.fill(); }
function veins(c: Ctx, x: number, y: number, l: number, a0: number, a1: number, n: number, col: string): void { c.strokeStyle = col; c.lineWidth = 0.42; for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (n - 1); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a * 0.5) * l * 0.5, y + Math.sin(a * 0.35) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }

/** the whole animal in grey, wings spread, for the copper plate */
export function mothTone(c: Ctx, id: MothId, w: number, h: number): void {
  const k = Math.min(w / 206, h / 78); c.save(); c.translate(w / 2, h * 0.5 - 34 * k); for (const s of [1, -1]) { c.save(); c.scale(s, 1); paintWings(c, id, k, true); c.restore(); }
  c.scale(k, k); let g = c.createLinearGradient(-9, 0, 9, 0); g.addColorStop(0, '#1a1a1a'); g.addColorStop(0.45, '#9a9a9a'); g.addColorStop(1, '#141414'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 28, 8.5, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 50, 6.6, 19, 0, 0, 7); c.fill(); c.beginPath(); c.arc(0, 15, 5.2, 0, 7); c.fill(); c.strokeStyle = '#111'; for (let i = 0; i < 7; i++) { c.lineWidth = 1.3; c.beginPath(); c.moveTo(-6.4 + i * 0.4, 38 + i * 4.4); c.quadraticCurveTo(0, 41 + i * 4.4, 6.4 - i * 0.4, 38 + i * 4.4); c.stroke(); }
  if (id === 'atropos') { c.fillStyle = '#efefef'; c.beginPath(); c.ellipse(0, 25, 4.3, 4.6, 0, 0, 7); c.fill(); c.fillRect(-2.2, 28, 4.4, 3.4); c.fillStyle = '#111'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 1.7, 25.4, 1.15, 0, 7); c.fill(); } c.fillRect(-0.4, 27, 0.8, 1.2); }
  c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 2, 12); c.quadraticCurveTo(s * 8, 2, s * 19, -2); c.stroke(); } g = c.createLinearGradient(0, 0, 0, 1); void g; c.restore();
}
