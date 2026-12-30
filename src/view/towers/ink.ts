/** Printed matter: one 1024² atlas of hand-lettered labels, dials, block letters and folk ornament used by the uber material ("ink" UVs). */
import * as THREE from 'three';

const N = 8, PX = 1024, C = PX / N;
/** col,row,w,h in cells, row 0 = top */
const CELLS = {
  A: [0, 0, 1, 1], B: [1, 0, 1, 1], C: [2, 0, 1, 1], V: [3, 0, 1, 1], one: [4, 0, 1, 1], two: [5, 0, 1, 1], three: [6, 0, 1, 1], starInk: [7, 0, 1, 1],
  ruler: [0, 1, 8, 1],
  dial: [0, 2, 2, 2], sundial: [2, 2, 2, 2], rose: [4, 2, 2, 2], moon: [6, 2, 2, 2],
  plate: [0, 4, 2, 1], camphor: [2, 4, 2, 1], tension: [4, 4, 2, 1], poppy: [6, 4, 2, 1],
  staff: [0, 5, 4, 1], spine1: [4, 5, 2, 1], spine2: [6, 5, 2, 1],
  coin: [0, 6, 1, 1], gauge: [1, 6, 1, 1], heart: [2, 6, 1, 1], face: [3, 6, 1, 1], scroll: [4, 6, 4, 1],
  borderA: [0, 7, 4, 1], borderB: [4, 7, 4, 1],
} as const;
export type InkName = keyof typeof CELLS;
/** [u0, v0, du, dv] */
export function inkRect(n: InkName): [number, number, number, number] { const [c, r, w, h] = CELLS[n], m = 2.5; return [(c * C + m) / PX, 1 - (r * C + h * C - m) / PX, (w * C - 2 * m) / PX, (h * C - 2 * m) / PX]; }

let tex: THREE.CanvasTexture | null = null;
export function inkTexture(): THREE.Texture {
  if (tex) return tex;
  const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d')!; draw(g);
  tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.premultiplyAlpha = false;
  const t = tex; void document.fonts?.load?.("600 40px 'Besley Variable'").then((f) => { if (f.length) { draw(g); t.needsUpdate = true; } }).catch(() => {});
  return tex;
}
function draw(g: CanvasRenderingContext2D): void {
  g.clearRect(0, 0, PX, PX);
  // transparent texels carry dark ink colour so mip/linear filtering never fringes white
  const cell = (n: InkName, f: (w: number, h: number) => void): void => { const [c, r, w, h] = CELLS[n]; g.save(); g.beginPath(); g.rect(c * C + 1, r * C + 1, w * C - 2, h * C - 2); g.clip(); g.translate(c * C, r * C); f(w * C, h * C); g.restore(); };
  const font = (s: number, w = 700): void => { g.font = `${w} ${s}px 'Besley Variable','Besley',Georgia,'Times New Roman',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; };
  const line = (w: number, c: string): void => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; };
  // --- alphabet blocks
  const blk = (n: InkName, s: string, c: string): void => cell(n, (w, h) => { line(5, c); g.strokeRect(12, 12, w - 24, h - 24); line(1.5, c); g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = c; font(82, 800); g.fillText(s, w / 2, h / 2 + 5); });
  blk('A', 'A', '#b3271f'); blk('B', 'B', '#1f4f8f'); blk('C', 'C', '#2f7a43'); blk('V', 'V', '#b3271f'); blk('one', '1', '#c98a12'); blk('two', '2', '#1f4f8f'); blk('three', '3', '#b3271f');
  cell('starInk', (w, h) => { g.fillStyle = '#c98a12'; starPath(g, w / 2, h / 2, 48, 20, 5); g.fill(); line(3, '#7a4c08'); g.stroke(); });
  // --- tape measure
  cell('ruler', (w, h) => { for (let i = 0; i <= 64; i++) { const x = (i / 64) * w; line(i % 4 ? 1.6 : 3, '#201810'); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, i % 4 ? (i % 2 ? h * 0.22 : h * 0.32) : h * 0.46); g.stroke(); } g.fillStyle = '#201810'; font(44, 700); for (let i = 0; i < 16; i++) g.fillText(String(i + 1), ((i + 0.5) / 16) * w, h * 0.72); line(3, '#b3271f'); g.beginPath(); g.moveTo(0, h - 8); g.lineTo(w, h - 8); g.stroke(); });
  // --- dials
  cell('dial', (w, h) => { const c = w / 2; line(6, '#2a1d10'); g.beginPath(); g.arc(c, c, c - 14, 0, 7); g.stroke(); line(2, '#2a1d10'); g.beginPath(); g.arc(c, c, c - 26, 0, 7); g.stroke(); g.fillStyle = '#2a1d10'; font(30, 700); const r = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.save(); g.translate(c + Math.sin(a) * (c - 46), c - Math.cos(a) * (c - 46)); g.rotate(a); g.fillText(r[i], 0, 0); g.restore(); } for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283; line(i % 5 ? 1.5 : 4, '#2a1d10'); g.beginPath(); g.moveTo(c + Math.sin(a) * (c - 26), c - Math.cos(a) * (c - 26)); g.lineTo(c + Math.sin(a) * (c - 16), c - Math.cos(a) * (c - 16)); g.stroke(); } });
  cell('sundial', (w, h) => { const c = w / 2; for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.283; line(i % 2 ? 2 : 4, '#4a2c0c'); g.beginPath(); g.moveTo(c + Math.sin(a) * 44, c - Math.cos(a) * 44); g.lineTo(c + Math.sin(a) * (i % 2 ? 78 : 88), c - Math.cos(a) * (i % 2 ? 78 : 88)); g.stroke(); } line(4, '#4a2c0c'); for (const r of [38, 94, 122]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } g.fillStyle = '#4a2c0c'; font(20, 700); const r = 'VI VII VIII IX X XI XII I II III IIII V'.split(' '); r.forEach((s, i) => { const a = ((i - 6) / 12) * 6.283; g.save(); g.translate(c + Math.sin(a) * 108, c - Math.cos(a) * 108); g.rotate(a); g.fillText(s, 0, 1); g.restore(); }); g.beginPath(); g.arc(c, c, 24, 0, 7); g.fill(); });
  // --- rosemaling
  cell('rose', (w, h) => { const c = w / 2; g.translate(c, c); const pet = (n: number, r0: number, r1: number, wd: number, col: string, off = 0): void => { for (let i = 0; i < n; i++) { g.save(); g.rotate(((i + off) / n) * 6.283); g.fillStyle = col; g.beginPath(); g.moveTo(0, -r0); g.bezierCurveTo(wd, -r0 - 6, wd, -r1, 0, -r1); g.bezierCurveTo(-wd, -r1, -wd, -r0 - 6, 0, -r0); g.fill(); g.restore(); } }; for (const s of [1, -1]) { g.save(); g.scale(s, 1); line(7, '#2f6f5a'); g.beginPath(); g.moveTo(26, 20); g.bezierCurveTo(86, 40, 112, 0, 84, -34); g.bezierCurveTo(70, -52, 48, -34, 62, -20); g.stroke(); line(5, '#d59a2a'); g.beginPath(); g.moveTo(20, 40); g.bezierCurveTo(40, 100, 100, 96, 96, 60); g.stroke(); for (const [x, y, r, k] of [[94, 26, 9, '#2f6f5a'], [70, 84, 8, '#2f6f5a'], [100, -44, 8, '#d59a2a'], [44, 104, 7, '#2a5a9a']] as const) { g.fillStyle = k; g.beginPath(); g.ellipse(x, y, r * 1.6, r * 0.8, 0.8, 0, 7); g.fill(); } g.restore(); } pet(8, 10, 54, 20, '#2a5a9a'); pet(8, 8, 38, 13, '#e9e2d0', 0.5); pet(8, 4, 22, 9, '#b8322a'); g.fillStyle = '#e0a52e'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); });
  // --- sleeping moon face
  cell('moon', (w, h) => { line(6, '#5a4a6a'); for (const x of [92, 160]) { g.beginPath(); g.arc(x, 108, 20, 0.3, 2.84); g.stroke(); for (let k = 0; k < 4; k++) { const a = 0.6 + k * 0.6; g.beginPath(); g.moveTo(x + Math.cos(a) * 20, 108 + Math.sin(a) * 20); g.lineTo(x + Math.cos(a) * 29, 108 + Math.sin(a) * 29); g.stroke(); } } line(5, '#a0485a'); g.beginPath(); g.arc(126, 150, 20, 0.5, 2.64); g.stroke(); g.fillStyle = 'rgba(214,110,120,.55)'; for (const x of [76, 178]) { g.beginPath(); g.arc(x, 146, 17, 0, 7); g.fill(); } });
  // --- labels
  const label = (n: InkName, a: string, b: string, c: string, bg?: string): void => cell(n, (w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } line(4, c); g.strokeRect(10, 10, w - 20, h - 20); line(1.5, c); g.strokeRect(17, 17, w - 34, h - 34); g.fillStyle = c; let s = 46; font(s, 800); while (g.measureText(a).width > w - 56) font(--s, 800); g.fillText(a, w / 2, b ? h * 0.42 : h / 2); font(21, 600); g.fillText(b, w / 2, h * 0.73); });
  label('plate', 'VITRINE', 'No. 7 · 1887', '#33210c'); label('camphor', 'MØLLKULER', 'camphor · 200 g', '#1f3a5f', '#efe6d0'); label('tension', 'HØYSPENT', 'do not lick', '#8f1f16', '#f0e2b8'); label('poppy', 'VALMUE', 'sleep well', '#7a1f2a', '#efe2cc');
  cell('staff', (w, h) => { line(2.2, '#2b1a12'); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(8, 34 + i * 15); g.lineTo(w - 8, 34 + i * 15); g.stroke(); } g.fillStyle = '#2b1a12'; const y = [80, 64, 50, 57, 42, 34, 50, 72, 64, 50, 42, 57, 80, 64]; y.forEach((q, i) => { const x = 40 + i * 33; g.beginPath(); g.ellipse(x, q, 9, 7, -0.4, 0, 7); g.fill(); line(3, '#2b1a12'); g.beginPath(); g.moveTo(x + 8, q); g.lineTo(x + 8, q - 34); g.stroke(); }); });
  const spine = (n: InkName, t: string, c: string): void => cell(n, (w, h) => { line(5, c); for (const x of [14, 26, w - 26, w - 14]) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x, h - 4); g.stroke(); } g.fillStyle = c; let s = 54; font(s, 800); while (g.measureText(t).width > w - 74) font(--s, 800); g.fillText(t, w / 2, h / 2 + 3); });
  spine('spine1', 'KASSABOK', '#e6b84a'); spine('spine2', 'INSECTA', '#e6b84a');
  cell('coin', (w) => { const c = w / 2; line(4, '#5a3a08'); g.beginPath(); g.arc(c, c, 50, 0, 7); g.stroke(); g.fillStyle = '#5a3a08'; font(56, 800); g.fillText('5', c, c + 3); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; g.beginPath(); g.arc(c + Math.cos(a) * 42, c + Math.sin(a) * 42, 2.4, 0, 7); g.fill(); } });
  cell('gauge', (w) => { const c = w / 2; line(4, '#1c1712'); g.beginPath(); g.arc(c, c, 52, 0, 7); g.stroke(); for (let i = 0; i <= 10; i++) { const a = -2.3 + i * 0.46; line(i % 5 ? 2 : 5, i > 7 ? '#b3271f' : '#1c1712'); g.beginPath(); g.moveTo(c + Math.sin(a) * 44, c - Math.cos(a) * 44); g.lineTo(c + Math.sin(a) * 32, c - Math.cos(a) * 32); g.stroke(); } g.fillStyle = '#1c1712'; font(20, 700); g.fillText('kV', c, c + 28); });
  cell('heart', (w) => { const c = w / 2; g.fillStyle = '#b8322a'; g.beginPath(); g.moveTo(c, 104); g.bezierCurveTo(6, 60, 26, 14, c, 42); g.bezierCurveTo(w - 26, 14, w - 6, 60, c, 104); g.fill(); });
  cell('face', (w) => { const c = w / 2; g.fillStyle = '#1b1410'; for (const x of [44, 84]) { g.beginPath(); g.ellipse(x, 52, 6, 8, 0, 0, 7); g.fill(); } line(4, '#1b1410'); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(c + s * 11, 38); g.quadraticCurveTo(c + s * 22, 30, c + s * 32, 38); g.stroke(); } line(4, '#b3271f'); g.beginPath(); g.arc(c, 74, 12, 0.3, 2.84); g.stroke(); g.fillStyle = 'rgba(200,60,50,.45)'; for (const x of [32, 96]) { g.beginPath(); g.arc(x, 74, 11, 0, 7); g.fill(); } });
  cell('scroll', (w, h) => { for (let i = 0; i < 4; i++) { g.save(); g.translate((i + 0.5) * (w / 4), h / 2); for (const s of [1, -1]) { g.save(); g.scale(s, 1); line(6, '#6a4410'); g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(30, 40, 62, 10, 44, -16); g.bezierCurveTo(34, -30, 16, -18, 24, -4); g.stroke(); line(4, '#6a4410'); g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(10, 0, 0, -40); g.stroke(); g.restore(); } g.fillStyle = '#6a4410'; g.beginPath(); g.arc(0, 34, 7, 0, 7); g.fill(); g.restore(); } });
  cell('borderA', (w, h) => { for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (w / 16); g.fillStyle = i % 2 ? '#e9dcc0' : '#d9a02c'; g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 13, 64); g.lineTo(x, 94); g.lineTo(x - 13, 64); g.fill(); } line(5, '#d9a02c'); for (const y of [16, 112]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  cell('borderB', (w, h) => { for (let i = 0; i < 8; i++) { const x = (i + 0.5) * (w / 8); g.fillStyle = '#e9dcc0'; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * 15, 64 + Math.sin(a) * 15, 10, 7, a, 0, 7); g.fill(); } g.fillStyle = '#d9a02c'; g.beginPath(); g.arc(x, 64, 7, 0, 7); g.fill(); line(4, '#6fae7a'); g.beginPath(); g.moveTo(x + 26, 64); g.quadraticCurveTo(x + 32, 44, x + 38, 64); g.stroke(); } line(4, '#e9dcc0'); for (const y of [20, 108]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
}
function starPath(g: CanvasRenderingContext2D, x: number, y: number, r: number, r2: number, n: number): void { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i / (n * 2)) * 6.283185, q = i % 2 ? r2 : r; if (i) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
