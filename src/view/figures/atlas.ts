/** Hand-painted decals (faces, labels, embroidery, engraving) in one 4×4 atlas, drawn with a wobbly virtual brush. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { detail } from '@/core/detail';

export const CELL = { linnea: 0, tinn: 1, flint: 2, naal: 3, label: 4, border: 5, apron: 6, coat: 7, nutcracker: 8, soldier: 9, drum: 10, tags: 11, shako: 12, tape: 13, shield: 14, sash: 15 } as const;
const S = 512; type G = CanvasRenderingContext2D;
let tex: THREE.CanvasTexture | null = null;

export function atlasTexture(): THREE.Texture {
  if (tex) return tex; const c = document.createElement('canvas'); const k = detail.name === 'low' ? 0.5 : 1; c.width = c.height = S * 4 * k; const g = c.getContext('2d')!; g.scale(k, k);
  const draw = (): void => { g.clearRect(0, 0, S * 4, S * 4); for (const k in PAINT) { const i = CELL[k as keyof typeof CELL]; g.save(); g.translate((i % 4) * S, Math.floor(i / 4) * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); g.lineCap = g.lineJoin = 'round'; PAINT[k as keyof typeof CELL](g, new Rng(k)); g.restore(); } };
  draw(); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  // lettering uses the UI's display face when it is available
  document.fonts?.load?.('700 40px "Besley Variable"').then((f) => { if (f.length) { draw(); tex!.needsUpdate = true; } }).catch(() => { /* fall back to a system serif */ });
  return tex;
}
const SERIF = '"Besley Variable", Besley, "Bookman Old Style", Georgia, serif';

/** A loaded brush: overlapping dabs with varying width and a little dryness. */
function stroke(g: G, r: Rng, pts: [number, number][], w: number, col: string, o: { taper?: number; dry?: number; a?: number } = {}): void {
  const n = Math.max(12, Math.round(pts.length * 14)); g.fillStyle = col; const cr = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'), v = new THREE.Vector3(); const L = cr.getLength(), m = Math.max(n, Math.round(L / Math.max(1.2, w * 0.16)));
  for (let i = 0; i <= m; i++) { const t = i / m; cr.getPoint(t, v); const tp = o.taper ?? 0.7, k = 1 - tp + tp * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), 0.6); if (o.dry && r.chance(o.dry * t)) continue; g.globalAlpha = o.a ?? 1; g.beginPath(); g.ellipse(v.x + r.range(-0.03, 0.03) * w, v.y + r.range(-0.03, 0.03) * w, (w * k) / 2, (w * k * r.range(0.9, 1.05)) / 2, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function blob(g: G, x: number, y: number, rx: number, ry: number, col: string, a = 1): void { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
function blush(g: G, r: Rng, x: number, y: number, rad: number, col: string, a: number): void {
  const c = new THREE.Color(col), rgb = `${Math.round(c.clone().convertLinearToSRGB().r * 255)},${Math.round(c.clone().convertLinearToSRGB().g * 255)},${Math.round(c.clone().convertLinearToSRGB().b * 255)}`;
  const gr = g.createRadialGradient(x, y, rad * 0.1, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.72})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  for (let i = 0; i < 26; i++) { const an = r.range(0, 6.28), d = Math.sqrt(r.next()) * rad * 0.8; blob(g, x + Math.cos(an) * d, y + Math.sin(an) * d, r.range(2, 6), r.range(1, 3), `rgb(${rgb})`, a * 0.13); }
}
const PAINT: Record<keyof typeof CELL, (g: G, r: Rng) => void> = {
  /** all faces: canvas centre = between the eyes, a little below */
  linnea(g, r) {
    blush(g, r, 128, 318, 66, '#d8553f', 0.78); blush(g, r, 384, 318, 66, '#d8553f', 0.78); blush(g, r, 256, 292, 34, '#d8604a', 0.45);
    stroke(g, r, [[128, 172], [160, 150], [198, 160]], 13, '#5d3a22', { taper: 0.85 }); stroke(g, r, [[314, 160], [352, 148], [384, 168]], 13, '#5d3a22', { taper: 0.85 });
    // lashes: one confident flick each
    stroke(g, r, [[134, 238], [118, 228], [108, 214]], 8, '#33211a', { taper: 0.8 }); stroke(g, r, [[378, 238], [394, 228], [404, 214]], 8, '#33211a', { taper: 0.8 });
    stroke(g, r, [[214, 372], [236, 388], [262, 391], [290, 384], [306, 366]], 10, '#8e2f24', { taper: 0.75 }); stroke(g, r, [[240, 402], [258, 407], [276, 402]], 9, '#c8604e', { taper: 0.9, a: 0.6 });
    for (const [x, y] of [[196, 300], [212, 318], [184, 322], [318, 302], [300, 320], [330, 324]]) blob(g, x + r.range(-3, 3), y, 4.2, 3.6, '#9a5a34', 0.75);
  },
  tinn(g, r) {
    blush(g, r, 118, 322, 60, '#c8352c', 0.85); blush(g, r, 394, 322, 60, '#c8352c', 0.85);
    stroke(g, r, [[126, 170], [160, 142], [204, 156]], 19, '#2a1a14', { taper: 0.75 }); stroke(g, r, [[308, 156], [352, 142], [386, 170]], 19, '#2a1a14', { taper: 0.75 });
    stroke(g, r, [[232, 408], [258, 414], [282, 408]], 9, '#8a2a20', { taper: 0.6 });
    stroke(g, r, [[236, 458], [258, 464], [280, 458]], 6, '#a05a48', { taper: 0.8, a: 0.5 });
  },
  flint(g, r) {
    blush(g, r, 120, 330, 62, '#e06a3a', 0.6); blush(g, r, 392, 330, 62, '#e06a3a', 0.6);
    // smudge of soot on the nose bridge and cheek
    for (let i = 0; i < 60; i++) blob(g, 372 + r.gauss() * 26, 286 + r.gauss() * 10, r.range(2, 9), r.range(1, 4), '#2a201c', 0.10);
    stroke(g, r, [[122, 176], [150, 158], [190, 170]], 15, '#7a2417', { taper: 0.6 }); stroke(g, r, [[318, 158], [354, 140], [392, 152]], 15, '#7a2417', { taper: 0.6 });
    // lopsided grin with a gap tooth
    g.fillStyle = '#4a1a14'; g.beginPath(); g.moveTo(186, 366); g.quadraticCurveTo(262, 392, 338, 352); g.quadraticCurveTo(322, 432, 252, 432); g.quadraticCurveTo(200, 424, 186, 366); g.fill(); g.fillStyle = '#efe2c8'; g.beginPath(); g.moveTo(206, 374); g.quadraticCurveTo(262, 392, 322, 364); g.lineTo(314, 388); g.quadraticCurveTo(262, 408, 214, 394); g.fill(); g.fillStyle = '#4a1a14'; g.fillRect(262, 378, 11, 26); blob(g, 262, 420, 30, 12, '#b8493a', 0.9);
  },
  naal(g, r) {
    blush(g, r, 122, 326, 58, '#d86a70', 0.62); blush(g, r, 390, 326, 58, '#d86a70', 0.62);
    stroke(g, r, [[128, 168], [158, 144], [200, 150]], 8, '#3a2428', { taper: 0.9 }); stroke(g, r, [[312, 150], [354, 144], [384, 168]], 8, '#3a2428', { taper: 0.9 });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = 256 + s * (112 + k * 13), y = 226 + k * 9; stroke(g, r, [[x, y], [x + s * 10, y - 9], [x + s * 15, y - 20]], 5.5, '#2c1c20', { taper: 0.85 }); }
    // rosebud mouth
    blob(g, 243, 376, 17, 11, '#b32a35'); blob(g, 269, 376, 17, 11, '#b32a35'); blob(g, 256, 388, 20, 11, '#c23a43'); stroke(g, r, [[228, 378], [256, 383], [284, 378]], 4, '#701820', { taper: 0.7 }); blob(g, 250, 390, 6, 2.5, '#f0a0a0', 0.7);
  },
  /** Flint's waistcoat: a matchbox label, two-colour letterpress on yellowed paper */
  label(g, r) {
    g.fillStyle = '#e8c878'; g.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) blob(g, r.range(0, S), r.range(0, S), r.range(1, 4), r.range(1, 3), r.chance(0.5) ? '#c9a45a' : '#f4dc9a', 0.25);
    const red = '#a92a1c', ink = '#1f2c3a'; g.strokeStyle = red; g.lineWidth = 12; g.strokeRect(20, 20, 472, 472); g.lineWidth = 4; g.strokeRect(38, 38, 436, 436);
    // sun rays behind a striking hand/flame emblem
    g.save(); g.translate(256, 268); for (let i = 0; i < 32; i++) { g.rotate(Math.PI / 16); g.fillStyle = i % 2 ? red : '#d9782e'; g.beginPath(); g.moveTo(-6, -84); g.lineTo(6, -84); g.lineTo(12, -168); g.lineTo(-12, -168); g.fill(); } g.restore();
    blob(g, 256, 268, 84, 84, ink); g.strokeStyle = '#e8c878'; g.lineWidth = 5; g.beginPath(); g.arc(256, 268, 74, 0, 7); g.stroke();
    g.fillStyle = '#e8c878'; g.save(); g.translate(256, 290); g.rotate(0.35); g.fillRect(-6, -8, 12, 66); g.restore(); g.fillStyle = '#e2542a'; g.beginPath(); g.moveTo(262, 196); g.bezierCurveTo(308, 246, 296, 300, 260, 300); g.bezierCurveTo(222, 298, 214, 254, 262, 196); g.fill(); g.fillStyle = '#f6d23c'; g.beginPath(); g.moveTo(262, 236); g.bezierCurveTo(284, 264, 278, 292, 261, 292); g.bezierCurveTo(244, 290, 242, 266, 262, 236); g.fill();
    g.fillStyle = ink; g.textAlign = 'center'; g.font = `800 62px ${SERIF}`; g.fillText('FLINT', 256, 104); g.font = `700 25px ${SERIF}`; g.fillText('SIKKERHETS-', 256, 436); g.fillText('FYRSTIKKER', 256, 464);
    for (let i = 0; i < 260; i++) blob(g, r.range(0, S), r.range(0, S), r.range(1, 5), r.range(0.6, 2), '#f2e2b8', 0.5);
  },
  /** folk border, wraps horizontally: Linnea's hem */
  border(g, r) {
    const N = 8, w = S / N; for (let i = 0; i < N; i++) { const x = (i + 0.5) * w; stroke(g, r, [[x - w * 0.34, 330], [x - w * 0.12, 250], [x, 180]], 12, '#efe0bd', { taper: 0.8 }); stroke(g, r, [[x + w * 0.34, 330], [x + w * 0.12, 250], [x, 180]], 12, '#efe0bd', { taper: 0.8 }); blob(g, x, 150, 12, 17, '#c23b2a'); blob(g, x, 260, 9, 12, '#d9a23c'); blob(g, x - w * 0.5 + (i ? 0 : 0), 212, 7, 7, '#efe0bd'); blob(g, x + w * 0.5, 212, 7, 7, '#efe0bd'); }
    for (const y of [92, 392]) { g.fillStyle = '#efe0bd'; for (let x = 0; x < S; x += 4) g.fillRect(x, y + Math.sin(x * 0.0491) * 2 + r.range(-1.2, 1.2), 4.6, 15); }
    for (let i = 0; i < 16; i++) blob(g, (i + 0.5) * (S / 16), 440, 6.5, 6.5, '#d9a23c');
  },
  /** Nål's apron: cross-stitch */
  apron(g, r) {
    g.fillStyle = '#efe6d4'; g.fillRect(0, 0, S, S); const X = (x: number, y: number, c: string): void => { g.strokeStyle = c; g.lineWidth = 5; const q = 6.2; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.stroke(); }; const u = 16;
    const art = ['...R.....R...', '..RRR...RRR..', '.RRRRR.RRRRR.', '.RRRRRRRRRRR.', '..RRRRRRRRR..', '...RRRRRRR...', '....RRRRR....', '.....RRR.....', '......R......']; art.forEach((l, j) => [...l].forEach((c, i) => { if (c === 'R') X(256 + (i - 6) * u, 190 + j * u, '#b32a35'); }));
    for (let i = 0; i < 32; i++) for (const y of [56, 440]) { X(8 + i * u, y + (i % 4 < 2 ? 0 : 1) * u, i % 4 === 0 ? '#2d5a78' : '#b32a35'); X(8 + i * u, y - 2 * u, '#2d5a78'); } for (const [cx, cy] of [[110, 330], [402, 330], [110, 200], [402, 200]]) { X(cx, cy, '#2d5a78'); X(cx - u, cy, '#3f7a4a'); X(cx + u, cy, '#3f7a4a'); X(cx, cy - u, '#b32a35'); X(cx, cy + u, '#3f7a4a'); X(cx, cy + 2 * u, '#3f7a4a'); } void r;
  },
  /** Tinn's coat front: white cross belts, lapel piping */
  coat(g, r) {
    stroke(g, r, [[60, -10], [240, 230], [452, 520]], 58, '#efe9da', { taper: 0.02 }); stroke(g, r, [[452, -10], [272, 230], [60, 520]], 58, '#efe9da', { taper: 0.02 });
    g.strokeStyle = '#cfc6b2'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 172, -10); g.lineTo(256 - s * 170, 500); g.stroke(); }
  },
  nutcracker(g, r) {
    blush(g, r, 104, 306, 54, '#c8352c', 0.9); blush(g, r, 408, 306, 54, '#c8352c', 0.9);
    for (const s of [-1, 1]) { blob(g, 256 + s * 84, 214, 46, 52, '#f6f1e2'); blob(g, 256 + s * 80, 220, 25, 29, '#2a6a8a'); blob(g, 256 + s * 79, 222, 14, 16, '#14100e'); blob(g, 256 + s * 79 - 8, 210, 6, 7, '#ffffff'); stroke(g, r, [[256 + s * 134, 172], [256 + s * 92, 128], [256 + s * 38, 150]], 24, '#241610', { taper: 0.6 }); stroke(g, r, [[256 + s * 132, 200], [256 + s * 84, 164], [256 + s * 40, 196]], 7, '#241610', { taper: 0.4 }); }
    stroke(g, r, [[256, 330], [200, 312], [130, 344], [92, 312]], 30, '#241610', { taper: 0.8 }); stroke(g, r, [[256, 330], [312, 312], [382, 344], [420, 312]], 30, '#241610', { taper: 0.8 });
    g.fillStyle = '#f4ecd8'; g.fillRect(150, 378, 212, 74); g.strokeStyle = '#5a4030'; g.lineWidth = 5; for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(150 + i * 30.3, 380); g.lineTo(150 + i * 30.3, 450); g.stroke(); } g.lineWidth = 7; g.strokeRect(150, 378, 212, 74);
  },
  soldier(g, r) {
    blush(g, r, 120, 316, 62, '#c8352c', 0.95); blush(g, r, 392, 316, 62, '#c8352c', 0.95); blob(g, 176, 232, 24, 30, '#17110f'); blob(g, 336, 232, 24, 30, '#17110f'); blob(g, 168, 222, 7, 8, '#ffffff'); blob(g, 328, 222, 7, 8, '#ffffff');
    stroke(g, r, [[126, 172], [170, 152], [212, 170]], 16, '#2a1a14', { taper: 0.6 }); stroke(g, r, [[300, 170], [342, 152], [386, 172]], 16, '#2a1a14', { taper: 0.6 }); stroke(g, r, [[256, 356], [206, 350], [168, 372]], 18, '#2a1a14', { taper: 0.85 }); stroke(g, r, [[256, 356], [306, 350], [344, 372]], 18, '#2a1a14', { taper: 0.85 }); stroke(g, r, [[234, 402], [256, 408], [278, 402]], 9, '#9a2f26', { taper: 0.6 });
  },
  /** drum shell, wraps: ropes and a moth crossed out in gold */
  drum(g, r) { for (let i = 0; i < 8; i++) { const x = i * 64; stroke(g, r, [[x, 60], [x + 32, 452]], 9, '#f1e7cf', { taper: 0 }); stroke(g, r, [[x + 32, 452], [x + 64, 60]], 9, '#f1e7cf', { taper: 0 }); blob(g, x + 32, 300, 11, 16, '#7a4a28'); } },
  /** engraved brass name tags, four rows */
  tags(g) {
    const n = ['LINNEA', 'TINN', 'FLINT', 'NÅL']; g.textAlign = 'center'; g.textBaseline = 'middle'; n.forEach((t, i) => { const y = 64 + i * 128; g.strokeStyle = '#1c130a'; g.lineWidth = 4; g.strokeRect(22, y - 48, 468, 96); g.lineWidth = 1.5; g.strokeRect(31, y - 39, 450, 78); g.font = `700 60px ${SERIF}`; g.fillStyle = '#1c130a'; (g as unknown as { letterSpacing: string }).letterSpacing = '10px'; g.fillText(t, 261, y + 4); (g as unknown as { letterSpacing: string }).letterSpacing = '0px'; }); g.textBaseline = 'alphabetic';
  },
  shako(g) { g.save(); g.translate(256, 256); g.fillStyle = '#1a120a'; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-26, -60); g.lineTo(0, -200); g.lineTo(26, -60); g.fill(); } g.restore(); g.fillStyle = '#e2b25a'; g.beginPath(); g.arc(256, 256, 62, 0, 7); g.fill(); g.fillStyle = '#1a120a'; g.font = `800 92px ${SERIF}`; g.textAlign = 'center'; g.fillText('T', 256, 288); },
  /** measuring tape, runs along u */
  tape(g) { g.fillStyle = '#ecca5e'; g.fillRect(0, 0, S, S); g.fillStyle = '#c23b2a'; g.fillRect(0, 0, S, 14); g.fillStyle = '#2a1c12'; for (let i = 0; i < 24; i++) g.fillRect(i * (S / 24) + 4, 14, 7, i % 6 === 0 ? 210 : i % 3 === 0 ? 150 : 96); g.font = `800 215px ${SERIF}`; g.textAlign = 'center'; for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 128 + 68, 450); g.scale(0.62, 1); g.fillText(String(i + 4), 0, 0); g.restore(); } },
  shield(g, r) { g.fillStyle = '#22466e'; g.fillRect(0, 0, S, S); g.fillStyle = '#e9dfc6'; g.fillRect(226, 0, 60, S); g.fillRect(0, 196, S, 60); g.fillStyle = '#b8302a'; g.fillRect(240, 0, 32, S); g.fillRect(0, 210, S, 32); blob(g, 256, 226, 74, 74, '#d9a23c'); blob(g, 256, 226, 58, 58, '#22466e'); g.fillStyle = '#f0c65a'; g.beginPath(); g.moveTo(256, 176); g.bezierCurveTo(296, 222, 286, 268, 256, 268); g.bezierCurveTo(226, 268, 216, 222, 256, 176); g.fill(); void r; },
  sash(g, r) { for (let i = 0; i < 24; i++) stroke(g, r, [[r.range(0, S), r.range(0, S)], [r.range(0, S), r.range(0, S)]], 2, '#ffffff', { a: 0.05 }); },
};
