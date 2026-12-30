/** Where they come from: a row of books with a door (kit), a matchbox, a paper theatre that folds out of the atlas; a jar of cobalt, one mitten and the case with the empty pin. Positions are in land.ts. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, extrude, lathe, tube, type V2, type V3 } from '@/kit';
import { placeGates, type GateSet } from '@/kit/gates';
import { loft, outline } from '@/kit/gates/shapes';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { label, type Sheet } from './labels';
import { ATLAS, JAR, MATCHBOX, MITTEN, THEATRE, height, world } from './land';
import { SANS, SERIF, put, type Ctx } from './print';
import { cap, clay, ell, smin } from './sculpt';

const PI = Math.PI;
/** local frame of a gate → world */
const frame = (x: number, y: number, z: number, rot: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);

// ------------------------------------------------------------------ the matchbox: only the sleeve, somebody moved out with the drawer
function matchbox(b: Batch, s: Sheet): void {
  const { w, h } = MATCHBOX, T = 0.13, W = w / 2 + T, H = h + T, D = 3.35, m = frame(MATCHBOX.x, height(MATCHBOX.x, MATCHBOX.z), MATCHBOX.z, MATCHBOX.rot), blue = '#2f62c8';
  b.within(m, () => {
    for (const e of [-1, 1]) { b.add(box(T, H, D), 'cardboard', { at: [e * (W - T / 2), H / 2, -D / 2], color: blue }); b.add(box(0.03, H * 0.62, D - 0.35), 'matte', { at: [e * (W + 0.012), H * 0.5, -D / 2], color: '#7a3a30' }); }
    b.add(box(W * 2, T, D), 'cardboard', { at: [0, H, -D / 2], color: blue }); b.add(box(W * 2, 0.04, D), 'cardboard', { at: [0, 0.0, -D / 2], color: '#d9b98a' });
    // the cut edge of the card, light as a biscuit
    b.add(extrude([[-W, 0], [-W, H + T / 2], [W, H + T / 2], [W, 0], [W - T, 0], [W - T, H - T / 2], [-W + T, H - T / 2], [-W + T, 0]], 0.05, { bevel: 0 }), 'paper', { at: [0, 0, 0.01], color: '#f2dcb0' });
  });
  const flame = (c: Ctx, x: number, y: number, k: number): void => { c.save(); c.translate(x, y); c.scale(k, k); for (const [r, col] of [[1, '#e8462c'], [0.68, '#ffb733'], [0.36, '#fff1c4']] as const) { c.fillStyle = col; c.save(); c.translate(0, (1 - r) * 34); c.scale(r, r); c.beginPath(); c.moveTo(0, -78); c.bezierCurveTo(14, -40, 46, -22, 42, 14); c.bezierCurveTo(40, 44, 18, 54, 0, 54); c.bezierCurveTo(-24, 54, -44, 40, -40, 8); c.bezierCurveTo(-38, -14, -20, -18, -16, -38); c.bezierCurveTo(-8, -30, -6, -52, 0, -78); c.fill(); c.restore(); } c.restore(); };
  const top = s.area(620, 640, (c, w0, h0) => { c.fillStyle = '#f7ecd0'; c.fillRect(0, 0, w0, h0); c.fillStyle = '#d8402c'; c.fillRect(22, 22, w0 - 44, h0 - 44); c.fillStyle = '#f7ecd0'; c.fillRect(34, 34, w0 - 68, h0 - 68); c.fillStyle = '#ffd65a'; c.save(); c.translate(w0 / 2, 262); for (let i = 0; i < 16; i++) { c.rotate(PI / 8); c.beginPath(); c.moveTo(-16, -96); c.lineTo(16, -96); c.lineTo(34, -212); c.lineTo(-34, -212); c.fill(); } c.restore(); flame(c, w0 / 2, 276, 2.05); put(c, 'FLINT', w0 / 2, 528, { size: 176, weight: 800, align: 'center', color: '#1f3f9c', track: 10, fit: w0 - 100 }); put(c, 'sikkerhetsfyrstikker · ca. 40', w0 / 2, 584, { size: 34, weight: 700, font: SANS, align: 'center', color: '#1f3f9c' }); });
  s.patch(top, 1, 1, (u, v) => [(u - 0.5) * (w * 0.98), H + T / 2 + 0.012, -0.14 - v * (D - 0.35)], m);
  // what was in it
  const match = (x: number, z: number, yaw: number, y = 0.13): void => { b.at([x, height(x, z) + y, z], yaw, () => { b.add(box(4.6, 0.24, 0.24), 'wood.light', { color: '#f3d9a4' }); b.add(ball(0.24, 12), 'matte', { at: [2.35, 0, 0], scale: [1.5, 1, 1], color: '#d8402c' }); }); };
  match(26.6, 13.6, 0.9); match(27.6, 13.2, 1.35); match(26.9, 13.4, 1.08, 0.37);
}

// ------------------------------------------------------------------ the paper theatre: five sheets on accordion folds, every one a diorama one has been through
const mixed = (p: V2[], q: V2[]): V2[] => [...p, ...q];
function theatre(b: Batch, s: Sheet): void {
  const [x, z] = world(ATLAS, THEATRE.u, THEATRE.v), y = height(x, z) - 0.03, m = frame(x, y, z, ATLAS.rot), hole = outline('arch', 2.9, 2.4, { n: 22 });
  /** a card with the arch cut out: `sky` runs over the top from the left foot to the right foot */
  const card = (sky: V2[], at: number, color: string, grow = 0): void => { const inner = [...hole].reverse().map(([a, c]): V2 => [a * (1 + grow), c * (1 + grow * 0.6)]); b.within(m, () => b.add(extrude([...sky, ...inner], 0.07, { bevel: 0, smooth: 30 }), 'paper', { at: [0, 0, at], color, jitter: 0 })); };
  const arcTo = (x0: number, x1: number, y0: number, h: number, n = 8): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const t = i / n; return [x0 + (x1 - x0) * t, y0 + Math.sin(t * PI) * h]; });
  // the proscenium, scalloped
  const scallop: V2[] = [[-3.1, 0], [-3.1, 2.5]]; for (let i = 0; i < 5; i++) scallop.push(...arcTo(-3.1 + i * 1.24, -3.1 + (i + 1) * 1.24, 2.5 + 0.75 * Math.sin(((i + 0.5) / 5) * PI), 0.42, 6)); scallop.push([3.1, 2.5], [3.1, 0]); card(scallop, -0.05, '#e2543c');
  { const rim = outline('arch', 3.3, 2.62, { n: 22 }); b.within(m, () => b.add(extrude([...rim, ...[...hole].reverse()], 0.05, { bevel: 0, smooth: 30 }), 'paper', { at: [0, 0, 0.02], color: '#ffe2a0' })); }
  // green country: a lighthouse on the left, a windmill on the right
  card(mixed(mixed([[-3.8, 0], [-3.8, 1.9], [-3.3, 2.2], [-2.75, 2.35], [-2.62, 4.15], [-2.85, 4.15], [-2.85, 4.35], [-2.55, 4.35], [-2.55, 4.85], [-2.3, 5.2], [-2.05, 4.85], [-2.05, 4.35], [-1.75, 4.35], [-1.75, 4.15], [-1.98, 4.15], [-1.85, 2.5]], arcTo(-1.4, 1.2, 2.65, 0.35, 6)), [[1.95, 2.5], [2.15, 3.75], [2.5, 4.25], [2.85, 3.75], [3.05, 2.4], [3.5, 2.2], [3.9, 1.8], [3.9, 0]]), -0.85, '#4f9a62');
  // woods, and a stave church standing in them
  const fir = (cx: number, y0: number, h: number, w: number): V2[] => [[cx - w, y0], [cx - w * 0.45, y0 + h * 0.4], [cx - w * 0.7, y0 + h * 0.4], [cx, y0 + h], [cx + w * 0.7, y0 + h * 0.4], [cx + w * 0.45, y0 + h * 0.4], [cx + w, y0]];
  card([[-4.2, 0], [-4.2, 2.3], ...fir(-3.65, 2.5, 1.5, 0.45), ...fir(-0.95, 3.1, 1.3, 0.4), [-0.3, 3.2], [-0.1, 3.9], [0.05, 3.9], [0.25, 4.7], [0.38, 4.7], [0.6, 5.9], [0.82, 4.7], [0.95, 4.7], [1.15, 3.9], [1.3, 3.9], [1.5, 3.2], ...fir(3.65, 2.6, 1.7, 0.5), [4.3, 2.3], [4.3, 0]], -1.7, '#2f7f8c', 0.02);
  // blue mountains, and a pagoda that had room
  card([[-4.7, 0], [-4.7, 2.7], [-4.0, 3.5], [-3.55, 3.1], [-1.55, 3.6], [-1.75, 4.0], [-1.2, 4.05], [-1.35, 4.6], [-0.9, 4.65], [-1.0, 5.2], [-0.6, 5.3], [-0.45, 6.1], [-0.3, 5.3], [0.1, 5.2], [0, 4.65], [0.45, 4.6], [0.3, 4.05], [0.85, 4.0], [0.65, 3.6], [1.7, 4.1], [2.7, 5.3], [3.2, 4.7], [3.6, 5.0], [4.8, 3.2], [4.8, 0]], -2.55, '#5a7fc4', 0.04);
  { const sun: V2[] = [[-3.9, 0]]; for (let i = 0; i <= 28; i++) { const a = PI - (PI * i) / 28; sun.push([Math.cos(a) * 3.9, 2.6 + Math.sin(a) * 3.9]); } sun.push([3.9, 0]); card(sun, -3.35, '#ffd873', 0.06); }
  // accordion folds hold the sheets apart
  b.within(m, () => {
    for (const e of [-1, 1]) for (let k = 0; k < 4; k++) { const z0 = -0.1 - k * 0.83, x0 = e * (2.6 + 0.2 * k), out = x0 + e * 0.42; for (const [p, q] of [[[x0, z0], [out, z0 - 0.4]], [[out, z0 - 0.4], [x0 + e * 0.2, z0 - 0.8]]] as [V2, V2][]) { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); b.add(box(l, 1.7, 0.05), 'paper', { at: [(p[0] + q[0]) / 2, 0.85, (p[1] + q[1]) / 2], rot: Math.atan2(-dz, dx), color: k % 2 ? '#fff3d6' : '#f6dcae' }); } }
  // lamp glass of the lighthouse, door of the mill, eye of the storm
    b.add(box(0.5, 0.42, 0.03), 'glow.paper', { at: [-2.3, 4.6, -0.8], color: '#ffd970' }); b.add(box(0.26, 0.5, 0.03), 'paper', { at: [2.5, 2.95, -0.8], color: '#1f5a48' }); for (const yy of [2.9, 3.5]) b.add(box(0.72, 0.24, 0.03), 'paper', { at: [-2.3, yy, -0.8], rot: [0, 0, 0.06], color: '#f7f0da' });
  });
  // an arrow for those who cannot read, a line for those who can
  const ban = s.area(860, 190, (c, w, h) => { c.fillStyle = '#fff3d6'; c.beginPath(); c.moveTo(0, 30); c.lineTo(110, 30); c.lineTo(110, 6); c.lineTo(w - 110, 6); c.lineTo(w - 110, 30); c.lineTo(w, 30); c.lineTo(w - 46, 104); c.lineTo(w, 180); c.lineTo(w - 130, 180); c.lineTo(w - 130, 156); c.lineTo(130, 156); c.lineTo(130, 180); c.lineTo(0, 180); c.lineTo(46, 104); c.closePath(); c.fill(); put(c, 'HIC SVNT MVRES', w / 2, 116, { size: 96, weight: 800, font: SERIF, align: 'center', color: '#b8321f', track: 4, fit: w - 260 }); void h; });
  s.patch(ban, 10, 1, (u, v) => { const t = (u - 0.5) * 2; return [t * 2.25, 2.62 + v * 0.98 + 0.34 * (1 - t * t), 0.1 + 0.06 * (1 - t * t)]; }, m);
}
/** sails of the paper windmill, on a pin, turning in the draught from the window */
function sails(b: Batch): void {
  const [x, z] = world(ATLAS, THEATRE.u, THEATRE.v), y = height(x, z), c = Math.cos(ATLAS.rot), n = Math.sin(ATLAS.rot), lx = 2.5, lz = -0.74; let a = 0.4;
  b.node('sails', [x + lx * c + lz * n, y + 3.95, z - lx * n + lz * c], ATLAS.rot, (q) => { for (let k = 0; k < 4; k++) q.at([0, 0, 0], [0, 0, (k * PI) / 2], () => { q.add(box(0.09, 1.25, 0.04), 'paper', { at: [0, 0.62, 0], color: '#fff3d6' }); q.add(box(0.3, 0.86, 0.03), 'paper', { at: [0.17, 0.8, 0], color: '#fff3d6' }); }); q.add(cyl(0.1, 0.1, 0.08, 12), 'brass', { rot: [PI / 2, 0, 0] }); }, (o, _t, dt) => { a += dt * 0.55; o.rotation.set(0, ATLAS.rot, a); });
}

// ------------------------------------------------------------------ cobalt: the jar lies on its side, mouth toward the room
function jar(b: Batch, s: Sheet): void {
  const r = JAR.w / 2, m = frame(JAR.x, JAR.y, JAR.z, JAR.rot), P: V2[] = [[r - 0.06, -1.5], [r - 0.02, -0.16], [r + 0.02, 0.05], [r + 0.13, 0.1], [r + 0.2, 0.0], [r + 0.18, -0.24], [r + 0.02, -0.38], [r + 0.05, -0.55], [1.1, -0.78], [1.12, -1.4], [1.12, -2.5], [0.98, -2.72], [0, -2.74]];
  b.within(m, () => { b.add(lathe(P, 44, { bevel: 0, crease: 50 }).rot(PI / 2, 0, 0), 'ceramic', { color: '#f1ead8' }); b.add(lathe([[1.13, -0.98], [1.15, -0.96], [1.15, -0.84], [1.12, -0.8]], 44, { bevel: 0 }).rot(PI / 2, 0, 0), 'ceramic', { color: '#2450c8' }); b.add(lathe([[1.13, -2.42], [1.15, -2.4], [1.15, -2.28], [1.13, -2.26]], 44, { bevel: 0 }).rot(PI / 2, 0, 0), 'ceramic', { color: '#2450c8' }); });
  const a = s.area(560, 330, (c, W, H) => { label(c, W, H, { cut: true, border: '#2450c8', paper: '#fbf2da' }); put(c, 'KOBOLT', W / 2, H * 0.56, { size: H * 0.36, align: 'center', weight: 800, color: '#2450c8', fit: W * 0.82 }); put(c, 'smitter', W / 2, H * 0.8, { size: H * 0.18, align: 'center', italic: true, weight: 600 }); });
  s.patch(a, 4, 12, (u, v) => { const l = -2.2 + u * 1.16, t = 0.95 - v * 1.25; void l; const R = 1.135; return [Math.sin(-t + 0.35) * R, Math.cos(-t + 0.35) * R, -1.02 - (1 - u) * 1.2]; }, m);
  b.at([-25.7, 0, -20.9], 0.5, () => { b.add(cyl(1.02, 0.9, 0.55, 30, { bevel: 0.05 }), 'cork', { color: '#d9a566' }); });
}

// ------------------------------------------------------------------ the mitten (left)
function mitten(b: Batch, s: Sheet): void {
  const w = MITTEN.w / 2, h = MITTEN.h / 2, m = frame(MITTEN.x, MITTEN.y, MITTEN.z, MITTEN.rot), red = '#d83a2e', cream = '#fff0d4';
  b.within(m, () => {
    // cuff: turned over, ribbed, white with two red stripes
    const n = 60, ov = (rx: number, ry: number, z: number, rib = 0): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const a = PI * 1.5 - ((i % n) / n) * PI * 2, k = 1 + rib * (Math.cos(a * 15) > 0 ? 1 : -0.4); return [Math.cos(a) * rx * k, Math.max(-MITTEN.y + 0.02, Math.sin(a) * ry * k), z]; });
    const band = (z0: number, z1: number, g0: number, g1: number, col: string): void => { b.add(loft([ov(w + g0, h + g0, z0, 0.05), ov(w + g1, h + g1, z1, 0.05)], { crease: 32 }), 'knit', { color: col }); };
    b.add(loft([ov(w - 0.02, h - 0.02, -0.7), ov(w, h, -0.02), ov(w + 0.1, h + 0.1, 0.1, 0.02), ov(w + 0.24, h + 0.24, 0.02, 0.05), ov(w + 0.27, h + 0.27, -0.12, 0.05)], { crease: 60 }), 'knit', { color: cream });
    band(-0.12, -0.4, 0.27, 0.27, cream); band(-0.4, -0.62, 0.27, 0.26, red); band(-0.62, -0.8, 0.26, 0.25, cream); band(-0.8, -1.02, 0.25, 0.22, red); band(-1.02, -1.4, 0.22, 0.05, cream);
    // the hand, asleep on its side, thumb out
    const y0 = -MITTEN.y; const f = (x: number, y: number, z: number): number => { let d = cap(x * 0.62, y * 1.0, z, [0, -0.12, -1.6], [0.05, -0.16, -3.5], 0.66, 0.7); d = smin(d, cap(x, y, z, [0.75, -0.25, -2.0], [1.75, -0.38, -2.75], 0.42, 0.44), 0.35); d = smin(d, ell(x, y, z, [0, -0.1, -1.5], [w + 0.06, h + 0.05, 0.6]), 0.3); return Math.max(d, y0 - y); };
    b.add(clay(f, [-1.7, y0 - 0.05, -4.5], [2.5, 1.0, -0.85], 0.17), 'knit', { color: red });
  });
  // an eight-petalled star on the back of the hand
  const star = s.area(420, 420, (c, W, H) => { c.translate(W / 2, H / 2); c.fillStyle = '#fff0d4'; const q = 25; const P = [[0, -1], [0, -2], [1, -3], [1, -4], [2, -5], [2, -6], [3, -7], [3, -4], [2, -3], [1, -2]]; for (let r = 0; r < 4; r++) for (const mx of [1, -1]) { c.save(); c.rotate((r * PI) / 2); c.scale(mx, 1); for (const [i, j] of P) for (let k = 0; k <= Math.min(3, i); k++) c.fillRect((i - k) * q + 3, j * q + 3, q - 5, q - 5); c.restore(); } });
  s.patch(star, 8, 8, (u, v) => { const x = -0.05 + (u - 0.5) * 1.55, z = -1.75 - v * 1.7, k = 1 - Math.min(0.96, ((x * 0.62) / 0.69) ** 2); return [x, -0.14 + 0.69 * Math.sqrt(k) + 0.03, z]; }, m);
  // the thread it hung by, bitten through
  b.within(m, () => { b.add(tube([[w * 0.7, -0.5, -0.1], [w + 0.6, -0.85, 0.5], [w + 1.6, -0.93, 0.3], [w + 2.3, -0.93, 1.1], [w + 2.0, -0.93, 1.9]], 0.06, { around: 6, seg: 26 }), 'rope', { color: cream }); });
}

/** All six. `sheet` takes what is printed on them. */
export function gateObjects(b: Batch, sheet: Sheet): void { matchbox(b, sheet); theatre(b, sheet); sails(b); jar(b, sheet); mitten(b, sheet); }
export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { own: [1, 2, 3, 4, 5], all: { lamp: true }, looks: [
  { accent: '#d8402c', sign: 1, signAt: [0.2, 0, 0.4] },
  { tone: '#3a4a86', dark: '#1a1a44', wood: '#c08a52', accent: '#d8402c', sign: -1, signAt: [-0.4, 0, 0.6] },
  { tone: '#8a4a5a', dark: '#34184a', wood: '#c08a52', accent: '#e2543c', sign: 1, signAt: [1.6, 0, 0.9] },
  { tone: '#2f55c8', dark: '#101c66', signAt: [0.4, 4.0, -0.6] },
  { tone: '#a83a3a', dark: '#4a1430', signAt: [0, 3.6, -0.6] },
  { tone: '#7a4a2e', dark: '#2c1420', signAt: [0, 3.9, -0.4] },
] });
