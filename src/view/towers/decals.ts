/** Drawn pictures on the toys: faces, stars, letters, borders. One atlas of flat, bold shapes; nothing here is finer than a pixel from the play camera. */
import * as THREE from 'three';

const W = 1024, H = 768, C = 128;
/** column, row, width, height in cells; row 0 = top */
const CELLS = {
  A: [0, 0, 1, 1], B: [1, 0, 1, 1], C: [2, 0, 1, 1], one: [3, 0, 1, 1], star: [4, 0, 1, 1], heart: [5, 0, 1, 1], note: [6, 0, 1, 1], bolt: [7, 0, 1, 1],
  flake: [0, 1, 1, 1], coin: [1, 1, 1, 1], gauge: [2, 1, 1, 1], target: [3, 1, 1, 1], button: [4, 1, 1, 1], leaf: [5, 1, 1, 1], pct: [6, 1, 1, 1], moonphase: [7, 1, 1, 1],
  pig: [0, 2, 2, 2], moon: [2, 2, 2, 2], nut: [4, 2, 2, 2], sun: [6, 2, 2, 2],
  ruler: [0, 4, 4, 1], sleep: [4, 4, 2, 1], plate: [6, 4, 2, 1],
  zigzag: [0, 5, 4, 1], diamonds: [4, 5, 4, 1],
} as const;
export type DecalName = keyof typeof CELLS;
/** [u0, v0, du, dv] */
export function decalRect(n: DecalName): [number, number, number, number] { const [c, r, w, h] = CELLS[n], m = 3; return [(c * C + m) / W, 1 - (r * C + h * C - m) / H, (w * C - 2 * m) / W, (h * C - 2 * m) / H]; }

let tex: THREE.CanvasTexture | null = null;
export function decalTexture(): THREE.Texture {
  if (tex) return tex; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; draw(cv.getContext('2d')!);
  tex = new THREE.CanvasTexture(cv); tex.premultiplyAlpha = true; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; return tex;
}
const INK = '#3a2540';
function draw(g: CanvasRenderingContext2D): void {
  const cell = (n: DecalName, f: (w: number, h: number) => void): void => { const [c, r, w, h] = CELLS[n]; g.save(); g.beginPath(); g.rect(c * C + 1, r * C + 1, w * C - 2, h * C - 2); g.clip(); g.translate(c * C, r * C); f(w * C, h * C); g.restore(); };
  const line = (w: number, c: string): void => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; };
  const dot = (x: number, y: number, r: number, c: string, ry = r, a = 0): void => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, a, 0, 7); g.fill(); };
  const poly = (p: number[], c: string): void => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const starAt = (x: number, y: number, r: number, r2: number, n: number, c: string): void => { const p: number[] = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i / (n * 2)) * 6.283185, q = i % 2 ? r2 : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } poly(p, c); };
  const curve = (w: number, c: string, f: () => void): void => { line(w, c); g.beginPath(); f(); g.stroke(); };
  // letters drawn as strokes, so no font is needed
  const letter = (n: DecalName, c: string, f: () => void): void => cell(n, () => curve(19, c, f));
  letter('A', '#e5383b', () => { g.moveTo(30, 102); g.lineTo(64, 24); g.lineTo(98, 102); g.moveTo(44, 76); g.lineTo(84, 76); });
  letter('B', '#2f6fe0', () => { g.moveTo(38, 26); g.lineTo(38, 102); g.moveTo(38, 26); g.bezierCurveTo(98, 20, 98, 62, 40, 62); g.bezierCurveTo(108, 60, 106, 106, 38, 102); });
  letter('C', '#3fae6a', () => { g.arc(68, 64, 36, 0.85, 5.43); });
  letter('one', '#ff8a3d', () => { g.moveTo(44, 42); g.lineTo(68, 26); g.lineTo(68, 102); });
  cell('star', () => starAt(64, 68, 54, 25, 5, '#ffd24a'));
  const heart = (x: number, y: number, s: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.55, y - s * 0.1, x - s * 0.85, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.85, y - s * 1.1, x + s * 1.55, y - s * 0.1, x, y + s); g.fill(); };
  cell('heart', () => heart(64, 66, 46, '#ff4a6e'));
  cell('note', () => { dot(44, 94, 21, '#fff0d2', 16, -0.4); g.fillStyle = '#fff0d2'; g.fillRect(56, 22, 10, 72); poly([56, 22, 66, 18, 104, 40, 96, 72, 90, 52, 66, 44], '#fff0d2'); });
  cell('bolt', () => poly([74, 8, 26, 72, 58, 72, 46, 120, 102, 50, 68, 50], '#fff27a'));
  cell('flake', () => { g.translate(64, 64); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); curve(10, '#ffffff', () => { g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(-15, -44); g.lineTo(0, -28); g.lineTo(15, -44); }); } });
  cell('coin', () => { line(8, '#c97a12'); g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); starAt(64, 67, 30, 13, 5, '#c97a12'); });
  cell('gauge', () => { dot(64, 64, 58, '#fff7e4'); line(12, '#e5383b'); g.beginPath(); g.arc(64, 64, 42, -0.7, 0.75); g.stroke(); line(8, INK); g.beginPath(); g.arc(64, 64, 42, 2.4, 5.5); g.stroke(); });
  cell('target', () => { dot(64, 64, 58, '#fff0d2'); dot(64, 64, 42, '#e5383b'); dot(64, 64, 24, '#fff0d2'); dot(64, 64, 10, '#e5383b'); });
  cell('button', () => { for (const [x, y] of [[44, 44], [84, 44], [44, 84], [84, 84]]) dot(x, y, 12, INK); });
  cell('leaf', () => { g.fillStyle = '#7ad67a'; g.beginPath(); g.moveTo(16, 112); g.quadraticCurveTo(10, 30, 112, 16); g.quadraticCurveTo(108, 116, 16, 112); g.fill(); curve(7, '#2f7d57', () => { g.moveTo(18, 110); g.quadraticCurveTo(60, 78, 92, 36); }); });
  cell('pct', () => { dot(40, 42, 20, '#fff0d2'); dot(40, 42, 8, '#2f7d57'); dot(88, 88, 20, '#fff0d2'); dot(88, 88, 8, '#2f7d57'); curve(13, '#fff0d2', () => { g.moveTo(92, 26); g.lineTo(36, 104); }); });
  cell('moonphase', () => { dot(64, 64, 52, '#ffe9a0'); dot(84, 52, 44, '#3a3f8f'); });
  // ---- faces: big eyes, few lines
  const eye = (x: number, y: number, rx: number, ry: number): void => { dot(x, y, rx, INK, ry); dot(x - rx * 0.28, y - ry * 0.38, rx * 0.42, '#ffffff', ry * 0.32); dot(x + rx * 0.3, y + ry * 0.42, rx * 0.22, '#ffffff', ry * 0.16); };
  const blush = (x: number, y: number, c = 'rgba(255,70,110,.55)'): void => dot(x, y, 22, c, 13);
  const shut = (x: number, y: number, r: number, c: string, up = false): void => { curve(8, c, () => { if (up) g.arc(x, y + r * 0.5, r, 3.5, 5.92); else g.arc(x, y - r * 0.4, r, 0.35, 2.79); }); for (const k of [-1, 0, 1]) curve(5, c, () => { const a = Math.PI / 2 + k * 0.62; g.moveTo(x + Math.cos(a) * r, y - r * 0.4 + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 9), y - r * 0.4 + Math.sin(a) * (r + 9)); }); };
  cell('pig', () => { eye(66, 104, 19, 27); eye(190, 104, 19, 27); blush(38, 150); blush(218, 150); curve(7, '#a83a5c', () => { g.moveTo(44, 62); g.quadraticCurveTo(62, 48, 84, 58); g.moveTo(212, 62); g.quadraticCurveTo(194, 48, 172, 58); }); curve(8, '#a83a5c', () => { g.moveTo(104, 212); g.quadraticCurveTo(128, 234, 152, 212); }); });
  cell('moon', () => { shut(76, 118, 27, '#6a4a8a'); shut(180, 118, 27, '#6a4a8a'); blush(48, 158); blush(208, 158); curve(8, '#c2557a', () => { g.arc(128, 158, 17, 0.4, 2.74); }); });
  cell('nut', () => { for (const x of [74, 182]) { dot(x, 92, 28, '#ffffff', 32); eye(x + (x < 128 ? 4 : -4), 96, 17, 23); } curve(15, INK, () => { g.moveTo(38, 48); g.quadraticCurveTo(72, 28, 104, 52); g.moveTo(218, 48); g.quadraticCurveTo(184, 28, 152, 52); }); blush(38, 150); blush(218, 150); g.fillStyle = '#fbf7ee'; g.fillRect(66, 204, 124, 44); line(6, INK); for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(66 + i * 24.8, 204); g.lineTo(66 + i * 24.8, 248); g.stroke(); } g.strokeRect(66, 204, 124, 44); });
  cell('sun', () => { eye(82, 112, 16, 24); eye(174, 112, 16, 24); blush(52, 154, 'rgba(255,90,40,.6)'); blush(204, 154, 'rgba(255,90,40,.6)'); g.fillStyle = '#b8341c'; g.beginPath(); g.moveTo(94, 160); g.quadraticCurveTo(128, 172, 162, 160); g.quadraticCurveTo(156, 204, 128, 204); g.quadraticCurveTo(100, 204, 94, 160); g.fill(); dot(128, 194, 14, '#ff9a7a', 8); curve(9, '#b8341c', () => { g.moveTo(58, 70); g.quadraticCurveTo(80, 54, 104, 70); g.moveTo(198, 70); g.quadraticCurveTo(176, 54, 152, 70); }); });
  cell('ruler', (w, h) => { g.fillStyle = INK; for (let i = 0; i <= 32; i++) { const l = i % 4 ? 26 : 56; g.fillRect((i / 32) * (w - 8), 0, i % 4 ? 5 : 8, l); } for (let i = 0; i < 8; i++) dot(((i + 0.5) / 8) * w, h * 0.78, 9, '#e5383b'); });
  cell('sleep', () => { shut(66, 58, 28, INK); shut(190, 58, 28, INK); blush(28, 88); blush(228, 88); curve(7, INK, () => { g.arc(128, 80, 11, 0.3, 2.84); }); });
  cell('plate', (w, h) => { g.fillStyle = '#ffd65c'; g.fillRect(8, 24, w - 16, h - 48); line(6, '#a8650f'); g.strokeRect(16, 32, w - 32, h - 64); starAt(w / 2, h / 2 + 2, 22, 10, 5, '#a8650f'); dot(64, 64, 8, '#a8650f'); dot(192, 64, 8, '#a8650f'); });
  cell('zigzag', (w, h) => { const p: number[] = [0, h]; for (let i = 0; i <= 8; i++) { p.push((i / 8) * w, h * 0.88); if (i < 8) p.push(((i + 0.5) / 8) * w, h * 0.16); } p.push(w, h); poly(p, '#fff0d2'); });
  cell('diamonds', (w, h) => { for (let i = 0; i < 8; i++) { const x = ((i + 0.5) / 8) * w; poly([x, h * 0.14, x + 25, h / 2, x, h * 0.86, x - 25, h / 2], i % 2 ? '#fff0d2' : '#ffc83a'); } });
}
