/** Everything that is always lying about on a workbench, few and large: thread, paint, brushes, pencils, coffee, a candle, a letter. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, lathe, prism, ring, sheet, tube, type V2, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { Sheet, label } from './labels';
import { PROPS, RODS, height } from './land';
import { SANS, SERIF, hand, put, type Ctx } from './print';

const TAU = Math.PI * 2, INK = '#3b4070', RED = '#e2503c', CREAM = '#fff2d6', CHINA = '#fdf6e6', BLUE = '#2f62c8';

// ------------------------------------------------------------------ thread
/** fat windings one can count from the seats */
function spool(b: Batch, s: Sheet, at: V3, r: number, h: number, color: string, text: string, yaw: number): void {
  const n = 9, y0 = 0.34, y1 = h - 0.34, p = (y1 - y0) / n, rw = r * 0.82, pf: V2[] = [[0.3, y0 - 0.02]]; for (let i = 0; i < n; i++) for (const k of [0.08, 0.3, 0.7, 0.92]) pf.push([rw - 0.075 * (k === 0.3 || k === 0.7 ? 0 : 1), y0 + (i + k) * p]); pf.push([0.3, y1 + 0.02]);
  b.at(at, yaw, () => {
    b.add(lathe(pf, 26, { bevel: 0, crease: 60 }).warp((q) => { if (Math.hypot(q[0], q[2]) > 0.35) q[1] += 0.10 * Math.sin(Math.atan2(q[0], q[2])); }).smooth(60), 'felt', { color, jitter: 0 });
    for (const y of [0, h - 0.34]) b.add(cyl(r, r, 0.34, 28, { bevel: 0.07 }), 'wood.light', { at: [0, y, 0], color: '#f0cf96' });
    b.add(tube([[rw * 0.7, h - 0.7, rw * 0.72], [r * 1.02, h - 0.2, r * 0.3], [r * 1.25, h - 0.9, r * 0.3], [r * 1.45, 0.3, r * 0.1], [r * 1.8, 0.07, -r * 0.3], [r * 2.4, 0.07, r * 0.1], [r * 2.7, 0.07, -r * 0.4]], 0.065, { around: 6, seg: 24 }), 'felt', { color, jitter: 0 });
  });
  const a = s.area(220, 220, (c, W) => { c.translate(W / 2, W / 2); c.fillStyle = CREAM; c.beginPath(); c.arc(0, 0, W * 0.485, 0, 7); c.fill(); c.strokeStyle = color; c.lineWidth = 17; c.beginPath(); c.arc(0, 0, W * 0.41, 0, 7); c.stroke(); put(c, text, 0, W * 0.33, { size: W * 0.17, align: 'center', weight: 800, color: INK }); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, W * 0.13, 0, 7); c.fill(); });
  s.lay(a, [at[0], at[1] + h + 0.012, at[2]], yaw * 0.2, r * 1.62, r * 1.62);
}

// ------------------------------------------------------------------ paint
/** paint that ran, once, in one long drop */
function drip(b: Batch, R: number, a: number, y: number, len: number, color: string, r = 0.14): void { const p = (t: number): V3 => [Math.sin(a) * (R + 0.02), y - t * len, Math.cos(a) * (R + 0.02)]; b.add(tube([p(0), p(0.5), p(1)], (t) => r * (0.75 + 0.45 * t), { around: 7, seg: 5 }), 'lacquer', { color, jitter: 0 }); const e = p(1); b.add(ball(r * 1.3, 9, 1.2), 'lacquer', { at: e, color, jitter: 0 }); }
function jar(b: Batch, s: Sheet, at: V3, o: { r: number; h: number; color: string; name: string; yaw?: number }): void {
  const { r, h, color } = o, R = r * 0.93; b.at(at, o.yaw ?? 0, () => {
    b.add(lathe([[0, 0], [R * 0.92, 0], [R, 0.1], [R, h * 0.72], [R * 0.93, h * 0.82], [R * 0.8, h * 0.88]], 28, { bevel: 0.03 }), 'lacquer', { color, jitter: 0 }); b.add(cyl(R * 0.98, R * 0.95, h * 0.17, 28, { bevel: 0.06 }), 'tin', { at: [0, h * 0.85, 0], color: '#e2e0e6' });
    b.add(lathe([[0, 0], [R * 0.62, 0], [R * 0.5, 0.05], [0, 0.07]], 18, { shape: (a) => 1 + 0.16 * Math.sin(a * 3 + r * 9) }), 'lacquer', { at: [0, h * 1.02, 0], color, jitter: 0 }); drip(b, R, 1.35, h * 0.84, h * 0.42, color); drip(b, R, 1.75, h * 0.84, h * 0.2, color, 0.1);
  });
  const a = s.area(400, 210, (c, W, H) => { label(c, W, H, { cut: true, border: color, paper: CREAM }); put(c, o.name, W / 2, H * 0.68, { size: H * 0.46, align: 'center', weight: 800, fit: W * 0.72, color: INK }); }); s.wrap(a, [at[0], at[1] + h * 0.17, at[2]], R + 0.014, o.yaw ?? 0, h * 0.46, 1.6);
}
/** a brush: handle, ferrule, and hair that has kept its point */
function brush(b: Batch, from: V3, dir: V3, o: { len: number; r: number; handle: string; hair: string; tip: string; flat?: boolean; hl: number }): void {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()), L = o.len, r = o.r, k: V3 = o.flat ? [2.1, 1, 0.7] : [1, 1, 1]; b.within(new THREE.Matrix4().compose(new THREE.Vector3(...from), q, new THREE.Vector3(1, 1, 1)), () => {
    b.add(lathe([[0, 0], [r * 0.4, 0.05], [r * 0.62, L * 0.4], [r * 1.2, L * 0.76], [r * 0.95, L * 0.99], [0, L]], 14, { crease: 60 }), 'lacquer', { color: o.handle, jitter: 0 }); b.add(lathe([[r * 1.0, L * 0.96], [r * 1.06, L * 1.0], [r * 1.0, L * 1.16], [0, L * 1.16]], 16, { crease: 50 }), 'brass', { scale: [k[0] * 0.5 + 0.5, 1, k[2]] });
    const y = L * 1.14, hair: V2[] = o.flat ? [[r * 0.95, 0], [r * 1.1, o.hl * 0.6], [r * 1.02, o.hl], [0, o.hl * 1.02]] : [[r * 0.95, 0], [r * 1.45, o.hl * 0.36], [r * 1.0, o.hl * 0.72], [r * 0.3, o.hl * 0.96], [0, o.hl * 1.06]];
    const cut = o.hl * 0.52, lo = hair.filter((p) => p[1] <= cut), at = (yy: number): number => { for (let i = 1; i < hair.length; i++) if (hair[i][1] >= yy) { const [a0, b0] = hair[i - 1], [a1, b1] = hair[i]; return a0 + ((a1 - a0) * (yy - b0)) / (b1 - b0 || 1); } return 0; }; b.add(lathe([...lo, [at(cut), cut]], 16, { bevel: 0, crease: 180 }), 'felt', { at: [0, y, 0], scale: k, color: o.hair, jitter: 0 }); b.add(lathe([[at(cut), cut], ...hair.filter((p) => p[1] > cut)], 16, { bevel: 0, crease: 180 }), 'lacquer', { at: [0, y, 0], scale: k, color: o.tip, jitter: 0 });
  });
}
function brushMug(b: Batch, s: Sheet): void {
  const { x, z } = PROPS.mug, R = 2.25, H = 4.9; b.at([x, 0, z], 0.12, () => {
    b.add(lathe([[0, 0], [R * 0.9, 0], [R, 0.18], [R, H - 0.12], [R - 0.06, H], [R - 0.2, H], [R - 0.26, H - 0.12], [R - 0.28, 0.4], [0, 0.35]], 44, { bevel: 0.04 }), 'ceramic', { color: CHINA, jitter: 0 }); b.add(ring(R - 0.12, 0.14, 44, 8), 'enamel', { at: [0, H, 0], color: BLUE }); b.add(tube([[R * 0.95, H * 0.8, 0], [R + 1.1, H * 0.78, 0], [R + 1.35, H * 0.5, 0], [R + 0.9, H * 0.25, 0], [R * 0.95, H * 0.22, 0]], 0.3, { around: 10, seg: 18 }), 'ceramic', { color: CHINA, jitter: 0 }); b.add(cyl(R - 0.26, R - 0.26, 0.05, 28), 'lacquer', { at: [0, H * 0.66, 0], color: '#5a8fc8' });
    drip(b, R, -0.95, H - 0.05, 1.7, RED, 0.16); drip(b, R, -0.62, H - 0.05, 0.8, '#ffc23c', 0.13); drip(b, R, 1.02, H - 0.05, 1.2, BLUE, 0.16);
    const B: [number, number, number, number, string, string, string, boolean, number][] = [[-0.7, 0.3, 8.6, 0.32, RED, '#8a5a3c', BLUE, false, 2.0], [0.5, 0.34, 9.6, 0.28, BLUE, '#a8744a', '#ff8a5a', false, 2.1], [1.7, 0.36, 8.0, 0.4, '#ffc23c', '#f0d8a8', RED, true, 1.9], [3.0, 0.24, 10.0, 0.3, '#3fa08a', '#8a5a3c', CREAM, false, 1.8], [4.1, 0.32, 9.0, 0.36, '#f0a050', '#f0d8a8', '#4fa86a', true, 1.8], [5.2, 0.28, 10.6, 0.28, CREAM, '#6a4a3a', '#8a6ad0', false, 2.1]];
    for (const [a, lean, len, r, h, hair, tip, flat, hl] of B) { const k = lean * 0.9; brush(b, [-Math.sin(a) * 0.35, 0.5, -Math.cos(a) * 0.4], [Math.sin(a) * k, 1, Math.cos(a) * k * 0.8 - 0.05], { len, r, handle: h, hair, tip, flat, hl }); }
  });
  const a = s.area(620, 260, (c, W, H2) => { put(c, 'PENSELVANN', W / 2, H2 * 0.46, { size: H2 * 0.4, align: 'center', weight: 800, color: BLUE, fit: W * 0.96 }); put(c, 'IKKE KAFFE', W / 2, H2 * 0.88, { size: H2 * 0.34, align: 'center', weight: 700, color: BLUE, track: 6, fit: W * 0.8 }); }); s.wrap(a, [x, 1.35, z], R + 0.014, 0.12, 1.9, 1.95);
}

/** the conservator's coffee, still warm */
function coffee(b: Batch, s: Sheet): V3 {
  const { x, z } = PROPS.saucer, R = 2.35, H = 3.1; b.at([x, 0, z], 0, () => {
    b.add(lathe([[0, 0.12], [1.7, 0.12], [1.8, 0], [2.0, 0], [2.1, 0.16], [3.2, 0.42], [3.95, 0.74], [4.06, 0.8], [4.0, 0.88], [3.2, 0.56], [2.2, 0.34], [0, 0.32]], 52, { bevel: 0.03, crease: 70 }), 'ceramic', { color: CHINA, jitter: 0 }); b.add(lathe([[3.32, 0.62], [3.72, 0.78], [3.72, 0.8], [3.32, 0.64]], 52, { bevel: 0 }), 'enamel', { color: BLUE });
    b.at([0, 0.3, 0], 0, () => { b.add(lathe([[0, 0], [1.35, 0], [1.42, 0.16], [1.9, 0.5], [2.2, 1.2], [R, 2.2], [R + 0.04, H - 0.1], [R, H], [R - 0.12, H], [R - 0.18, H - 0.1], [R - 0.2, 2.1], [2.0, 1.2], [0, 0.5]], 48, { bevel: 0.03, crease: 70 }), 'ceramic', { color: CHINA, jitter: 0 }); b.add(ring(R - 0.06, 0.11, 48, 8), 'enamel', { at: [0, H, 0], color: BLUE }); b.add(tube([[-2.1, 2.5, 0.5], [-3.1, 2.55, 1.0], [-3.55, 1.8, 1.15], [-2.95, 1.0, 0.95], [-1.95, 0.85, 0.5]], (t) => 0.24 + 0.05 * Math.abs(t - 0.5), { around: 10, seg: 20 }), 'ceramic', { color: CHINA, jitter: 0 }); });
    // half a biscuit
    b.at([-1.2, 0.66, 3.15], [0.12, 0.5, 0.05], () => { b.add(lathe([[0, 0], [1.25, 0], [1.32, 0.12], [1.22, 0.36], [0, 0.4]], 28, { shape: (a) => (1 + 0.03 * Math.sin(a * 14)) * (a > 0.5 && a < 1.9 ? 0.68 + 0.09 * Math.sin(a * 9) : 1), crease: 40 }), 'cork', { color: '#f0b25c', jitter: 0 }); for (const [u, v] of [[-0.5, 0.3], [0.1, -0.6], [-0.4, -0.5], [-0.05, 0.75], [-0.9, -0.1]]) b.add(ball(0.17, 9, 0.7), 'matte', { at: [u, 0.38, v], color: '#6a3a24' }); });
  });
  const a = s.area(560, 190, (c, W, Q) => { put(c, 'IKKE PENSELVANN', W / 2, Q * 0.68, { size: Q * 0.5, align: 'center', weight: 800, color: BLUE, fit: W * 0.97 }); }); s.patch(a, 14, 4, (u, v) => { const t = -0.35 + (u - 0.5) * 1.9, y = 1.25 + v * 0.72, k = y - 0.3, r = (k < 1.2 ? 1.9 + ((k - 0.5) / 0.7) * 0.3 : 2.2 + ((k - 1.2) / 1.0) * 0.15) + 0.03; return [x + Math.sin(t) * r, y + 0.35, z + Math.cos(t) * r]; }); return [x, H + 0.05, z];
}
function candle(b: Batch): V3 {
  const { x, z } = PROPS.candle, W = '#fff0cc'; b.at([x, 0, z], 0.5, () => {
    b.add(lathe([[0, 0], [1.5, 0], [1.6, 0.08], [1.82, 0.42], [1.76, 0.5], [1.5, 0.18], [0.74, 0.16], [0.7, 0.95], [0.8, 1.02], [0.64, 1.06]], 36, { bevel: 0.03 }), 'brass'); b.add(ring(0.44, 0.13, 22, 8), 'brass', { at: [2.15, 0.46, 0], rot: [Math.PI / 2, 0, 0] });
    b.add(lathe([[0, 0.6], [0.6, 0.6], [0.6, 3.1], [0.5, 3.3], [0.3, 3.22], [0, 3.16]], 20), 'bone', { color: W, jitter: 0 }); for (const [a, l, r] of [[0.4, 1.6, 0.15], [1.5, 0.8, 0.12], [2.9, 1.9, 0.16], [4.4, 1.0, 0.14], [5.5, 0.6, 0.12]]) { b.add(tube([[Math.sin(a) * 0.5, 3.22, Math.cos(a) * 0.5], [Math.sin(a) * 0.62, 3.2 - l * 0.5, Math.cos(a) * 0.62], [Math.sin(a) * 0.63, 3.2 - l, Math.cos(a) * 0.63]], (t) => r * (0.7 + 0.5 * t), { around: 7, seg: 6 }), 'bone', { color: W, jitter: 0 }); b.add(ball(r * 1.3, 9), 'bone', { at: [Math.sin(a) * 0.63, 3.2 - l, Math.cos(a) * 0.63], color: W, jitter: 0 }); } b.add(tube([[0, 3.15, 0], [0.03, 3.5, 0.02]], 0.055, { around: 6 }), 'coal');
  }); return [x + 0.03, 3.42, z];
}

// ------------------------------------------------------------------ drawing things
/** Hexagonal pencil from a (point) to b (blunt end) */
function pencil(b: Batch, [ax, az, bx, bz, r]: [number, number, number, number, number], color: string): void {
  const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), hex: V2[] = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + Math.PI / 6; hex.push([Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12]); }
  b.at([ax, r, az], yaw, () => {
    b.add(prism(hex, L - 2.1, { bevel: 0.03 }).rot(0, 0, -Math.PI / 2), 'lacquer', { at: [1.3, 0, 0], color, jitter: 0 }); b.add(lathe([[0, 0], [r * 1.02, -1.3], [0, -1.35]], 12, { bevel: 0 }).rot(0, 0, Math.PI / 2).move(0.02, 0, 0), 'wood.light', { color: '#f6d9a4' }); b.add(lathe([[0, 0], [r * 0.36, -0.46], [0, -0.46]], 10, { bevel: 0 }).rot(0, 0, Math.PI / 2).move(-0.02, 0, 0), 'matte', { color });
    b.add(cyl(r * 1.14, r * 1.14, 0.5, 16).rot(0, 0, -Math.PI / 2), 'brass', { at: [L - 0.82, 0, 0] }); b.add(lathe([[0, 0], [r * 1.05, 0], [r * 1.05, 0.34], [r * 0.7, 0.5], [0, 0.52]], 16, { bevel: 0.03 }).rot(0, 0, -Math.PI / 2), 'matte', { at: [L - 0.34, 0, 0], color: '#f0988e' });
  });
}
/** one long curl from the sharpener */
function shaving(q: Batch, color: string, turns: number): void {
  const at = (u: number, v: number): V3 => { const a = u * turns * TAU, r = (0.2 + 0.5 * v) * (1 + 0.2 * u); return [Math.sin(a) * r, 0.05 + 0.4 * (1 - v) + u * 0.26 * turns, Math.cos(a) * r]; }, n = Math.round(turns * 18);
  q.add(sheet(n, 2, (u, v) => at(u, v * 0.86), { thick: 0.03 }), 'wood.light', { color: '#f6d9a4', jitter: 0 }); q.add(sheet(n, 1, (u, v) => at(u, 0.86 + 0.16 * v), { thick: 0.04 }), 'lacquer', { color, jitter: 0 });
}
function button(b: Batch, at: V3, r: number, color: string, yaw: number): void { b.at(at, yaw, () => { b.add(lathe([[0, 0], [r * 0.9, 0], [r, 0.08], [r, 0.18], [r * 0.9, 0.26], [r * 0.74, 0.26], [r * 0.66, 0.17], [0, 0.16]], 26, { bevel: 0.02 }), 'ceramic', { color, jitter: 0 }); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.78; b.add(cyl(r * 0.13, r * 0.13, 0.02, 9), 'matte', { at: [Math.sin(a) * r * 0.29, 0.16, Math.cos(a) * r * 0.29], color: '#4a3a4c' }); } }); }
/** a thimble with a sprig in it: somebody has begun to feel at home */
function thimble(b: Batch, at: V3): void { b.at(at, 0.4, () => { b.add(lathe([[0, 0], [0.55, 0], [0.62, 0.2], [0.7, 1.1], [0.82, 1.18], [0.82, 1.36], [0.7, 1.4], [0.6, 1.2], [0, 1.1]], 30, { bevel: 0.03 }), 'tin', { color: '#dfe0ea' }); for (let j = 0; j < 3; j++) for (let k = 0; k < 12; k++) { const y = 0.34 + j * 0.24, a = ((k + (j % 2) * 0.5) / 12) * TAU, r = 0.625 + (y - 0.2) * 0.088; b.add(ball(0.07, 6), 'matte', { at: [Math.sin(a) * r, y, Math.cos(a) * r], scale: [1, 1, 0.3], rot: a, color: '#9aa0ba' }); } for (const [a, l, h] of [[0, 0.3, 1.9], [2.1, 0.5, 1.5], [4.2, 0.45, 1.65]]) { const e: V3 = [Math.sin(a) * l, 1.1 + h, Math.cos(a) * l]; b.add(tube([[0, 1.0, 0], [e[0] * 0.4, 1.0 + h * 0.6, e[2] * 0.4], e], 0.05, { around: 5, seg: 6 }), 'moss', { color: '#5fa05a' }); for (let k = 0; k < 5; k++) { const q = (k / 5) * TAU; b.add(ball(0.17, 8, 0.5), 'matte', { at: [e[0] + Math.sin(q) * 0.2, e[1], e[2] + Math.cos(q) * 0.2], color: '#ffffff' }); } b.add(ball(0.13, 8), 'matte', { at: [e[0], e[1] + 0.07, e[2]], color: '#ffc23c' }); } }); }

// ------------------------------------------------------------------ paper
const card = (c: Ctx, w: number, h: number, col = '#fff6e0'): void => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
function papers(b: Batch, s: Sheet, rng: Rng): void {
  const lay = (a: Parameters<Sheet['lay']>[0], x: number, z: number, y: number, yaw: number, w: number, d: number): void => { b.add(box(w, 0.04, d, { bevel: 0.004 }), 'paper', { at: [x, y + 0.02, z], rot: yaw, color: '#fff1d2', top: 'none' }); s.lay(a, [x, y + 0.046, z], yaw, w, d); };
  // the to-do list
  const todo = s.area(640, 440, (c, w, h) => { card(c, w, h); c.fillStyle = '#ffd65a'; c.fillRect(0, 0, w, 84); hand(c, 'Å gjøre', 40, 64, 48, rng, { width: 8, color: INK }); const L: [string, boolean][] = [['tak på nr. 13', false], ['kjøpe blå', true], ['finne den blå', false], ['mate katten', true]]; L.forEach(([t, d], i) => hand(c, `${i + 1}. ${t}`, 40, 162 + i * 78, 46, rng, { width: 6.5, color: INK, strike: d })); }); lay(todo, -16.6, -4.6, 0.2, 0.13, 5.2, 3.56);
  // the letter and its envelope
  const P = PROPS.letter; b.add(box(7.4, 0.06, 5.0, { bevel: 0.01 }), 'paper', { at: [P.x + 5.6, 0.04, P.z + 1.6], rot: -0.16, color: '#e8b98c', top: 'none' }); for (const e of [-1, 1]) b.add(box(4.35, 0.03, 0.09), 'paper', { at: [P.x + 5.6 + e * 1.78 * Math.cos(0.16) - 0.12, 0.085, P.z + 0.42 + e * 0.29], rot: -0.16 - e * 0.55, color: '#c08a62', top: 'none' });
  const letter = s.area(760, 860, (c, w, h) => { card(c, w, h, '#fff8e8'); let y = 118; const l = (t: string, z = 46, x = 50): void => { hand(c, t, x, y, z, rng, { color: '#3a55b4', width: z * 0.13 }); y += z * 2.0; }; l('Til den som', 58); l('passer lampen', 58); y += 14; for (const t of ['Du er mindre enn jeg', 'hadde tenkt. Det er', 'alle som har fått til', 'noe her.', 'Kaffen er min.']) l(t); l('Å.', 70, 560); }); lay(letter, P.x - 0.4, P.z + 0.6, 0.0, 0.2, 6.2, 7.0);
  // sealing wax on the envelope, and the seal standing where it was put down
  b.at([P.x + 5.6, 0.07, P.z + 1.5], 0.4, () => { b.add(lathe([[0, 0], [0.86, 0], [0.92, 0.1], [0.72, 0.2], [0.6, 0.13], [0, 0.13]], 30, { shape: (a) => 1 + 0.08 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7), crease: 60 }), 'lacquer', { color: '#c8322c' }); });
  b.at([-28.0, 0, 13.0], 0.3, () => { b.add(lathe([[0, 0], [0.8, 0], [0.84, 0.1], [0.84, 0.36], [0.5, 0.55], [0.4, 1.0]], 26), 'brass'); b.add(lathe([[0.4, 0.95], [0.5, 1.05], [0.38, 1.35], [0.62, 1.95], [0.74, 2.45], [0.56, 2.9], [0, 3.05]], 24, { crease: 80 }), 'lacquer', { color: '#a83a32' }); });
}

export interface Placed { steam: V3; flame: V3 }
export function props(b: Batch, s: Sheet, rng: Rng): Placed {
  const C: [string, string, number][] = [[BLUE, '40', 2.75], [RED, '30', 2.35], ['#ffc23c', '50', 2.6], ['#fff0d4', '60', 2.3], ['#4fae88', '40', 2.6], ['#a05ab0', '24', 2.3]]; PROPS.spools.forEach((p, i) => spool(b, s, [p.x, height(p.x, p.z) > 0.5 ? 0 : height(p.x, p.z), p.z], p.r, C[i][2], C[i][0], C[i][1], i * 1.7 + 0.4));
  const J: [string, string, number][] = [['#7fd0d8', 'HAV', 2.9], ['#d8763a', 'RUST', 3.3], ['#8f82d0', 'KVELD', 2.8], ['#d0402f', 'FALURØD', 3.3], ['#ffffff', 'SNØ', 2.5]]; PROPS.jars.forEach((p, i) => jar(b, s, [p.x, p.x > 20 ? height(p.x, p.z) : 0, p.z], { r: p.r, yaw: [0.3, -0.15, 0.1, 0.25, -0.35][i], color: J[i][0], name: J[i][1], h: J[i][2] }));
  brushMug(b, s); const steam = coffee(b, s), flame = candle(b); papers(b, s, rng.fork('paper')); pencil(b, RODS[0], BLUE); pencil(b, RODS[1], RED);
  // the sharpener and what it has done
  const [tx, tz] = PROPS.small[0], [ex, ez] = PROPS.small[1], [sx, sz] = PROPS.small[2]; b.at([sx, 0, sz], -0.5, () => { b.add(box(1.5, 0.95, 1.1, { bevel: 0.08 }), 'lacquer', { at: [0, 0.48, 0], color: '#ffc23c' }); b.add(box(1.4, 0.07, 0.6, { bevel: 0.01 }), 'steel', { at: [0, 0.99, -0.1], rot: [0, 0.12, 0] }); b.add(cyl(0.2, 0.2, 0.1, 12), 'brass.polished', { at: [0.1, 1.0, -0.08] }); b.add(cyl(0.32, 0.32, 0.03, 16).rot(0, 0, Math.PI / 2), 'matte', { at: [-0.755, 0.48, 0], color: '#4a3a4c' }); });
  b.at([19.2, height(19.2, 24.6) + 0.02, 24.75], 0.8, () => shaving(b, BLUE, 1.5)); b.at([8.0, 0.02, 24.5], 2.4, () => shaving(b, BLUE, 1.15)); b.at([-21.4, 0.02, 23.6], 4.0, () => shaving(b, RED, 1.4));
  for (const [x, z, r, c] of [[0.6, 24.0, 0.85, RED], [1.9, 24.4, 0.66, '#4fae88'], [22.6, -11.3, 0.8, '#ffc23c'], [-25.0, 1.9, 0.7, BLUE]] as const) button(b, [x, height(x, z), z], r, c, x);
  thimble(b, [tx, height(tx, tz), tz]);
  b.at([ex, 0, ez], 0.25, () => { b.add(box(1.5, 0.9, 1.7, { bevel: 0.16 }), 'matte', { at: [0, 0.46, 0.75], color: '#f0988e' }); b.add(box(1.5, 0.9, 1.5, { bevel: 0.16 }), 'matte', { at: [0, 0.46, -0.75], color: '#7a9ad0' }); b.add(box(1.56, 0.93, 1.4), 'cardboard', { at: [0, 0.465, 0.0], color: CREAM }); }); { const a = s.area(260, 220, (c, w, h) => put(c, 'VISK', w / 2, h * 0.68, { size: h * 0.5, weight: 800, font: SANS, align: 'center', color: BLUE, fit: w * 0.92 })); s.lay(a, [ex, 0.945, ez], 0.25, 1.4, 1.18); } void SERIF; void Rng;
  return { steam, flame };
}
