/** The village side: rorbuer on stilts, boardwalk, jetty, boathouse, and everything that gets left lying about in a harbour. All origins at y = 0 = still water unless noted. */
import { Batch, ball, beam, box, coil, cyl, extrude, hexa, lathe, log, ring, rope, sheet, stone, tube, type Geo, type V2, type V3 } from '@/kit';
import { gableRoof, tuft, type Cover } from '@/kit/build';
import { OILSKIN, RED, WHITE, door, lantern, sash } from './parts';

/** A post that has stood in the sea: pale and dry on top, black where it is wet, a green belt between, mussels below. */
export function pile(b: Batch, x: number, z: number, y0: number, y1: number, r = 0.13): void {
  const R = b.rng, ys = [y0, -0.7, -0.2, 0.08, 0.26, 0.42, 0.7, y1].filter((y, i, a) => i === 0 || (y > y0 + 0.05 && y < y1 - 0.05) || i === a.length - 1); const lx = R.range(-0.04, 0.04), lz = R.range(-0.04, 0.04);
  const g = lathe([[0, y0], ...ys.map((y): V2 => [r * (1 + 0.1 * (y1 - y) / (y1 - y0)), y]), [r * 0.55, y1 + 0.03], [0, y1 + 0.03]], 9, { bevel: 0.015 });
  g.warp((p) => { p[0] += lx * (p[1] - y1) + 0.012 * Math.sin(p[1] * 3 + x * 7); p[2] += lz * (p[1] - y1) + 0.012 * Math.cos(p[1] * 2.6 + z * 5); });
  g.paint((_x, y) => { const wet = 1 - Math.max(0, Math.min(1, (y - 0.3) / 0.35)), moss = Math.exp(-(((y - 0.16) / 0.2) ** 2)); return [1 - 0.56 * wet, 1 - 0.50 * wet + 0.12 * moss, 1 - 0.52 * wet]; });
  b.add(g, 'wood.old', { at: [x, 0, z], color: '#c2a887' });
}
/** Planks laid one by one across a w × l deck running along local Z, on stringers. y = walking height. */
export function planking(b: Batch, w: number, l: number, y: number, o: { along?: boolean; mend?: number } = {}): void {
  const R = b.rng, n = Math.round(l / 0.4); for (const x of [-w * 0.36, w * 0.36]) b.add(box(0.14, 0.18, l - 0.1), 'wood.old', { at: [x, y - 0.15, 0], color: '#7c6f60' });
  for (let i = 0; i < n; i++) { const z = ((i + 0.5) / n - 0.5) * l, fresh = R.chance(o.mend ?? 0.05); b.add(box(w + R.range(-0.09, 0.08), 0.06, l / n - 0.022, { wobble: 0.008, grain: 'x', rng: R }), fresh ? 'wood.light' : 'wood.old', { at: [R.range(-0.025, 0.025), y - 0.035 + R.range(-0.006, 0.006), z], rot: [R.range(-0.012, 0.012), R.range(-0.014, 0.014), 0], jitter: 0.07, color: fresh ? '#f0cf96' : '#cdb594' }); }
}
/** Board-and-batten wall of length w (along X) facing +Z; top(x) = height of the wall there. */
/** fresh paint once a year; the red cabins only when somebody remembers */
export const LIMEWASH = '#fffdf6';
function boards(b: Batch, w: number, top: (x: number) => number, color: string, y0 = 0): void {
  const R = b.rng, n = Math.max(3, Math.round(w / 0.44)), s = w / n;
  const slat = (x: number, sw: number, z: number, t: number): Geo => { const a = x - sw / 2, c = x + sw / 2, u = top(a), v = top(c), lo = y0 + R.range(-0.035, 0.015); return hexa([[a, lo, z + t], [c, lo, z + t], [c, v, z + t], [a, u, z + t], [a, lo, z], [c, lo, z], [c, v, z], [a, u, z]], { bevel: 0.01, grain: 'y' }); };
  for (let i = 0; i < n; i++) b.add(slat((i + 0.5) * s - w / 2, s - 0.008, 0, 0.045), color === LIMEWASH ? 'wood.paint.new' : 'wood.paint', { color, jitter: 0.03, wear: 0 });
  for (let i = 0; i <= n; i++) b.add(slat(Math.max(-w / 2 + 0.035, Math.min(w / 2 - 0.035, i * s - w / 2)), 0.07, 0.035, 0.035), color === LIMEWASH ? 'wood.paint.new' : 'wood.paint', { color, jitter: 0.02, wear: 0 });
}
export interface Rorbu { w?: number; d?: number; h?: number; rise?: number; floor?: number; color: string; cover: Cover; roof?: string; trim?: string; legs?: number; loft?: boolean; bareBack?: boolean; chimney?: number }
/** Fisherman's cabin on stilts. Front gable (door, hoist) toward +Z. */
export function rorbu(b: Batch, o: Rorbu): void {
  const w = o.w ?? 3.1, d = o.d ?? 4.3, h = o.h ?? 2.15, rise = o.rise ?? 1.5, f = o.floor ?? 1.0, trim = o.trim ?? WHITE, gable = (x: number): number => h + rise * (1 - Math.abs(x) / (w / 2)) - 0.02;
  if (o.legs !== 0) { const y0 = o.legs ?? -2.3; for (const x of [-1, 0, 1]) for (const z of [-1, -0.34, 0.34, 1]) pile(b, x * (w / 2 - 0.18), z * (d / 2 - 0.2), y0, f - 0.18, 0.12); for (const x of [-1, 1]) for (const z of [-0.67, 0, 0.67]) b.add(beam([x * (w / 2 - 0.14), 0.18, (z - 0.28) * (d / 2)], [x * (w / 2 - 0.14), f - 0.3, (z + 0.28) * (d / 2)], 0.06, 0.1), 'wood.old', { color: '#6d6152' }); }
  for (const x of [-1, 0, 1]) b.add(box(0.18, 0.2, d + 0.16), 'wood.old', { at: [x * (w / 2 - 0.18), f - 0.2, 0], color: '#75695a' }); b.add(box(w + 0.05, 0.12, d + 0.05), 'wood.old', { at: [0, f - 0.05, 0], color: '#8a7d6c' });
  b.at([0, f, 0], 0, () => {
    b.add(box(w - 0.06, h, d - 0.06, { bevel: 0.01, skip: ['-y'] }), 'wood.dark', { at: [0, h / 2, 0], color: '#3a2a20' }); for (const s of [-1, 1]) b.add(extrude([[-w / 2 + 0.03, h], [w / 2 - 0.03, h], [0, h + rise - 0.04]], 0.05, { bevel: 0.01 }), 'wood.dark', { at: [0, 0, s * (d / 2 - 0.055)] });
    b.at([0, 0, d / 2 - 0.04], 0, () => boards(b, w, gable, o.color)); b.at([0, 0, -d / 2 + 0.04], Math.PI, () => { if (o.bareBack) bare(b, w, gable); else boards(b, w, gable, o.color); });
    for (const s of [-1, 1]) b.at([s * (w / 2 - 0.04), 0, 0], (s * Math.PI) / 2, () => boards(b, d, () => h, o.color));
    for (const x of [-1, 1]) for (const z of [-1, 1]) { if (o.bareBack && z < 0) continue; b.add(box(0.14, h + 0.05, 0.14, { bevel: 0.02 }), 'wood.paint.new', { at: [x * (w / 2 - 0.02), h / 2, z * (d / 2 - 0.02)], color: trim }); }
    b.add(box(w + 0.1, 0.12, 0.06), 'wood.paint.new', { at: [0, 0.02, d / 2 + 0.05], color: trim });
    gableRoof(b, { at: [0, h, 0], rot: Math.PI / 2, w: d, d: w, rise, cover: o.cover, color: o.roof, overGable: 0.3, overEave: 0.32, barge: trim, sag: 0.07, wear: 0.35 });
    // front: door, window, loft hatch under a hoisting beam
    door(b, 0.8, 1.55, [-w * 0.2, 0.03, d / 2 + 0.01], { color: o.color === RED ? '#3a8a7c' : '#d63c2a', pane: true }); sash(b, 0.62, 0.72, [w * 0.24, 0.8, d / 2 + 0.03], { box: '#e4573d' });
    b.at([0, h + 0.18, d / 2 + 0.02], 0, () => { b.add(box(0.66, 0.74, 0.06), 'wood.paint.new', { at: [0, 0.34, 0.02], color: trim }); for (const x of [-0.14, 0.14]) b.add(box(0.26, 0.6, 0.05), 'wood.paint', { at: [x, 0.34, 0.05], color: '#3a8a7c' }); });
    const yb = h + rise - 0.42; b.add(box(0.13, 0.15, 1.3), 'wood.old', { at: [0, yb, d / 2 + 0.35] }); b.add(ring(0.09, 0.028, 12, 6), 'iron', { at: [0, yb - 0.17, d / 2 + 0.86], rot: [Math.PI / 2, 0, 0.0] }); b.add(rope([0.02, yb - 0.2, d / 2 + 0.86], [0.02, 1.15, d / 2 + 0.86], 0.018), 'rope'); b.add(tube([[0.02, 1.16, d / 2 + 0.86], [0.02, 1.02, d / 2 + 0.86], [0.08, 0.96, d / 2 + 0.86], [0.13, 1.03, d / 2 + 0.86]], 0.02, { around: 6 }), 'iron');
    // long walls: two windows each, and the clutter that hangs there
    for (const s of [-1, 1]) for (const z of [-0.27, 0.27]) sash(b, 0.66, 0.78, [s * (w / 2 + 0.03), 0.78, z * d], { rot: (s * Math.PI) / 2 });
    if (o.legs !== 0) b.at([-(w / 2 + 0.05), 0, 0], -Math.PI / 2, () => { b.add(ring(0.24, 0.07, 18, 8), 'enamel', { at: [0, 1.25, 0.06], rot: [Math.PI / 2, 0, 0], color: '#e9e2d2' }); for (let i = 0; i < 4; i++) b.add(ring(0.24, 0.078, 5, 8, 0.42).rot(0, (i * Math.PI) / 2 + 0.5, 0), 'enamel', { at: [0, 1.25, 0.06], rot: [Math.PI / 2, 0, 0], color: RED }); b.add(beam([-0.6, 0.05, 0.16], [-0.42, 1.95, 0.05], 0.05), 'wood.light'); b.add(beam([0.55, 0.05, 0.2], [0.4, 2.0, 0.05], 0.045), 'wood.light'); b.add(box(0.13, 0.5, 0.03), 'wood.light', { at: [0.41, 1.8, 0.07], rot: [-0.08, 0, 0.07] }); });
    if (o.chimney !== 0) { const cz = -d * (o.chimney ?? 0.2), y = h + rise - 0.25; b.add(box(0.44, 1.05, 0.44, { bevel: 0.03 }), 'wall.brick', { at: [0.28, y + 0.25, cz], tex: 0.55, color: '#9c5a44' }); b.add(box(0.56, 0.1, 0.56, { bevel: 0.03 }), 'stone', { at: [0.28, y + 0.8, cz] }); b.add(cyl(0.09, 0.1, 0.2, 8), 'terracotta', { at: [0.28, y + 0.84, cz] }); b.anchor('smoke', [0.28, y + 1.1, cz]); }
  });
}
/** The joke at the back of the first cabin: nobody was ever supposed to see this side, so the model maker left it in bare card with his pencil marks. */
function bare(b: Batch, w: number, top: (x: number) => number): void {
  b.add(extrude([[-w / 2, 0], [w / 2, 0], [w / 2, top(w / 2)], [0, top(0)], [-w / 2, top(w / 2)]], 0.05, { bevel: 0.01 }), 'cardboard', { at: [0, 0, 0.03], color: '#c39a68' }); const ink = '#4b4a50';
  const line = (x0: number, y0: number, x1: number, y1: number): void => { b.add(beam([x0, y0, 0.062], [x1, y1, 0.062], 0.012, 0.012, { bevel: 0.002 }), 'matte', { color: ink }); }; line(-w / 2, 0.8, w / 2, 0.8); line(0, 0.05, 0, top(0) - 0.1); line(-0.9, 0.9, -0.9, 1.6); line(-0.9, 1.6, -0.3, 1.6); line(-0.3, 1.6, -0.3, 0.9); line(-0.9, 0.9, -0.3, 1.6); line(-0.3, 0.9, -0.9, 1.6);
  b.add(box(0.9, 0.34, 0.012), 'paper', { at: [0.7, 1.5, 0.06], rot: [0, 0, -0.08], color: '#efe2a8' });
}
/** Boathouse with a turf roof and a doorway big enough for a færing. Origin on the ground, mouth toward +Z. */
export function naust(b: Batch, hx: number, hz: number): void {
  const w = hx * 2, d = hz * 2, h = 1.25, rise = 0.95, R = b.rng;
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) b.add(stone(d / 4 - 0.02, 0.3, 0.42, { rng: R, round: 0.2, rough: 0.06, detail: 2 }), 'rock', { at: [s * (hx - 0.1), -0.08 + j * 0.25, ((k + 0.5 + (j ? 0.2 : 0)) / 4 - 0.5) * d], rot: Math.PI / 2 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add(box(0.07, 0.19, d - 0.06, { wobble: 0.01, rng: R }), 'wood.old', { at: [s * (hx - 0.1), 0.48 + i * 0.165, 0], rot: [0, 0, s * 0.14], color: '#8b8175', jitter: 0.14 });
  b.at([0, 0.35, -hz + 0.08], Math.PI, () => boards(b, w - 0.1, (x) => h - 0.35 + rise * (1 - Math.abs(x) / hx), '#8b7f72')); b.add(box(w - 0.3, 0.06, d - 0.2), 'dirt', { at: [0, 0.02, 0], color: '#6d5a44' });
  for (const z of [-0.95, -0.3, 0.35, 0.97]) { for (const s of [-1, 1]) b.add(box(0.13, h, 0.13), 'wood.old', { at: [s * (hx - 0.16), h / 2, z * (hz - 0.05)], color: '#6f6354' }); b.add(beam([-hx + 0.1, h - 0.03, z * (hz - 0.05)], [hx - 0.1, h - 0.03, z * (hz - 0.05)], 0.1), 'wood.old', { color: '#6f6354' }); }
  gableRoof(b, { at: [0, h, 0], rot: Math.PI / 2, w: d, d: w, rise, cover: 'turf', overGable: 0.25, overEave: 0.28, sag: 0.1, color: '#7c8a4a' });
  for (let i = 0; i < 26; i++) tuft(b, [R.range(-0.25, 0.25), h + rise + 0.18, R.range(-hz, hz)], { h: R.range(0.2, 0.42), color: R.pick(['#b7a45c', '#8c9a4e', '#a8b060']) });
  for (const s of [-1, 1]) b.at([s * hx, 0.02, hz + 0.02], s * 1.9, () => { for (let i = 0; i < 4; i++) b.add(box(0.24, h - 0.02, 0.05, { wobble: 0.01 }), 'wood.paint.worn', { at: [-s * (i * 0.25 + 0.13), h / 2, 0], color: RED }); for (const y of [0.25, 0.95]) b.add(box(1.0, 0.09, 0.04), 'wood.old', { at: [-s * 0.5, y, 0.045] }); });
  lantern(b, [0, h + 0.3, hz + 0.3], { power: 8, radius: 5 }); b.add(beam([0, h + 0.32, hz - 0.1], [0, h + 0.32, hz + 0.36], 0.05), 'iron');
}

// ---------------------------------------------------------------- things
export const barrel = (b: Batch, at: V3, s = 1, color = '#a07448', open = false): void => { b.at(at, b.rng.range(0, 6), () => { b.add(lathe([[0, 0], [0.24, 0], [0.31, 0.2], [0.33, 0.38], [0.31, 0.56], [0.24, 0.76], open ? [0.2, 0.76] : [0.22, 0.73], open ? [0.21, 0.55] : [0, 0.73], [0, open ? 0.55 : 0.73]].map(([r, y]) => [r * s, y * s] as V2), 14, { shape: (a) => 1 + 0.012 * Math.cos(a * 14) }), 'wood', { color }); for (const y of [0.1, 0.26, 0.52, 0.67]) b.add(ring((0.33 - Math.abs(y - 0.38) * 0.2) * s, 0.014 * s, 16, 4), 'iron.rusty', { at: [0, y * s, 0] }); }); };
/** Fish box, optionally full of the morning's cod. */
export const crate = (b: Batch, at: V3, rot: number, o: { w?: number; d?: number; h?: number; color?: string; fish?: boolean } = {}): void => { const w = o.w ?? 0.8, d = o.d ?? 0.5, h = o.h ?? 0.34, c = o.color ?? '#b3936a', R = b.rng; b.at(at, rot, () => {
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { b.add(box(w, h / 2 - 0.02, 0.035), 'wood.rough', { at: [0, (i + 0.5) * (h / 2), s * d / 2], color: c }); b.add(box(0.035, h / 2 - 0.02, d), 'wood.rough', { at: [s * w / 2, (i + 0.5) * (h / 2), 0], color: c }); } } b.add(box(w, 0.03, d), 'wood.rough', { at: [0, 0.02, 0], color: c });
  if (o.fish) for (let i = 0; i < 9; i++) b.add(ball(0.07, 7).scale(0.75, 0.55, 2.6), 'lacquer', { at: [R.range(-0.3, 0.3) * w, h * 0.72 + R.range(0, 0.07), R.range(-0.18, 0.18) * d], rot: [R.range(-0.2, 0.2), 1.57 + R.range(-0.5, 0.5), R.range(-0.3, 0.3)], color: R.pick(['#8f9a94', '#a9b0a6', '#7d8a86']), jitter: 0.12 }); }); };
/** Glass float in a net of rope. */
export const float = (b: Batch, at: V3, r: number, color = '#5fae93'): void => { b.at(at, b.rng.range(0, 6), () => { b.add(ball(r, 16), 'glow', { bucket: 'glass', color, data: [0, 1, 0, 200] }); b.add(ball(r * 0.86, 12), 'lacquer', { color, tex: 0.4 }); for (let i = 0; i < 3; i++) b.add(ring(r * 1.02, r * 0.06, 16, 4), 'rope.dark', { rot: [Math.PI / 2, (i * Math.PI) / 3, 0], at: [0, 0, 0] }); b.add(ring(r * 0.95, r * 0.06, 14, 4), 'rope.dark', { at: [0, r * 0.35, 0] }); b.add(ring(r * 0.95, r * 0.06, 14, 4), 'rope.dark', { at: [0, -r * 0.35, 0] }); }); };
/** Lobster pot. */
export const pot = (b: Batch, at: V3, rot: number): void => { b.at(at, rot, () => { b.add(box(0.8, 0.05, 0.5), 'wood.old', { at: [0, 0.03, 0] }); for (const x of [-0.38, 0, 0.38]) b.add(tube([0, 1, 2, 3, 4, 5, 6].map((k): V3 => [x, 0.05 + Math.sin((k / 6) * Math.PI) * 0.4, -Math.cos((k / 6) * Math.PI) * 0.24]), 0.017, { around: 5 }), 'wood.dark'); for (let k = 1; k < 9; k++) { const a = (k / 9) * Math.PI; b.add(rope([-0.4, 0.05 + Math.sin(a) * 0.41, -Math.cos(a) * 0.245], [0.4, 0.05 + Math.sin(a) * 0.41, -Math.cos(a) * 0.245], 0.008, 0, { around: 4 }), 'rope.dark'); } for (let k = 0; k < 7; k++) { const x = (k / 6 - 0.5) * 0.76; b.add(tube([0, 1, 2, 3, 4].map((q): V3 => [x, 0.05 + Math.sin((q / 4) * Math.PI) * 0.41, -Math.cos((q / 4) * Math.PI) * 0.245]), 0.006, { around: 3, caps: false }), 'rope.dark'); } }); };
export const bollard = (b: Batch, at: V3): void => { b.at(at, 0, () => { b.add(lathe([[0, 0], [0.15, 0], [0.16, 0.05], [0.09, 0.1], [0.09, 0.28], [0.15, 0.32], [0.15, 0.38], [0.09, 0.42], [0, 0.42]], 12), 'iron'); for (let i = 0; i < 3; i++) b.add(ring(0.115, 0.024, 12, 5), 'rope', { at: [0, 0.14 + i * 0.045, 0], rot: [0.05 * i, i, 0] }); }); };
/** Heap of net with cork and glass floats along the rope. */
export function netHeap(b: Batch, at: V3, r: number, color = '#5d7f78'): void {
  const R = b.rng, s = R.range(0, 9); b.at(at, 0, () => {
    b.add(sheet(16, 10, (u, v) => { const a = u * 6.283, q = v ** 0.8; const rr = r * q * (1 + 0.14 * Math.sin(a * 3 + s) + 0.07 * Math.sin(a * 7 + s)); return [Math.sin(a) * rr, r * 0.42 * (1 - q * q) * (1 + 0.24 * Math.sin(a * 4 + s + q * 5)) + 0.025 * Math.sin(a * 11 + q * 19), Math.cos(a) * rr]; }), 'knit', { color, tex: 0.7, bucket: 'sheet' });
    for (let i = 0; i < 9; i++) { const a = R.range(0, 6.28), q = R.range(0.4, 0.95); b.add(ball(0.075, 8, 0.8), 'cork', { at: [Math.sin(a) * r * q, r * 0.42 * (1 - q * q) + 0.06, Math.cos(a) * r * q], color: '#c98f52' }); } b.add(tube(Array.from({ length: 12 }, (_, i): V3 => { const a = i * 1.1 + s, q = 0.3 + 0.06 * i; return [Math.sin(a) * r * q, r * 0.42 * (1 - q * q) + 0.045, Math.cos(a) * r * q]; }), 0.022, { rope: true, around: 6 }), 'rope');
  });
}
/** Lamp post for quays: tarred pole, iron arm, brass lantern. */
export function lampPost(b: Batch, at: V3, rot: number, h = 2.1): void { b.at(at, rot, () => { b.add(log(h, 0.065, 0.05), 'wood.tar', { at: [0, h / 2, 0], rot: [0, 0, Math.PI / 2] }); b.add(tube([[0, h - 0.12, 0], [0, h + 0.02, 0.2], [0, h - 0.02, 0.42]], 0.02, { around: 6 }), 'iron'); lantern(b, [0, h - 0.02, 0.42], { power: 11, radius: 6.5, priority: 2 }); }); }
/** The washing: sheets, a striped jersey, oilskins, long johns. It fills with wind. */
export function washing(b: Batch, a: V3, c: V3): void {
  const L = Math.hypot(c[0] - a[0], c[2] - a[2]), yaw = Math.atan2(-(c[2] - a[2]), c[0] - a[0]); for (const p of [a, c]) { b.add(log(p[1] + 0.5, 0.075, 0.06), 'wood.old', { at: [p[0], p[1] / 2 - 0.15, p[2]], rot: [0, 0, Math.PI / 2], color: '#c2a887' }); b.add(box(0.7, 0.09, 0.09), 'wood.old', { at: [p[0], p[1] - 0.02, p[2]], rot: yaw + Math.PI / 2, color: '#c2a887' }); } b.add(rope(a, c, 0.022, 0.12), 'rope');
  const slope = (c[1] - a[1]) / L; const cloth = (x: number, w: number, h: number, color: string, shape: (v: number) => number, stripe?: string): void => { const n = stripe ? 5 : 1; for (let k = 0; k < n; k++) b.add(sheet(7, Math.max(2, Math.round(8 / n)), (u, q) => { const v = (k + q) / n; return [x + (u - 0.5) * w * shape(v), slope * x - 0.03 - v * h, 0.05 * Math.sin(u * 7 + x) * (0.3 + v)]; }, { sway: (_u, q) => [0, 0, 0.32, (k + q) / n] }), 'linen', { at: [a[0], a[1] - 0.08, a[2]], rot: yaw, color: k % 2 && stripe ? stripe : color, jitter: 0 }); };
  const sheetOf = (): number => 1, shirt = (v: number): number => (v < 0.36 ? 1.5 : 0.92), items: [number, number, string, (v: number) => number, string?][] = [[1.15, 1.25, '#ffffff', sheetOf], [0.62, 0.95, OILSKIN, shirt], [1.0, 1.15, '#8fd0ee', sheetOf], [0.58, 0.9, '#ffffff', shirt, '#d63c2a'], [0.5, 1.0, '#ffd9c8', sheetOf]]; let x = 0.3; for (const [w, h, col, sh, st] of items) { const o = sh === shirt ? w * 0.25 : 0; if (x + w + o * 2 > L - 0.1) break; cloth(x + o + w / 2, w, h, col, sh, st); x += w + o * 2 + 0.13; }
}
export const deckClutter = (b: Batch, at: V3): void => { b.add(coil(0.2, 0.03, 3, 2), 'rope', { at, rot: b.rng.range(0, 6) }); };
