/** Clinker boats, built strake by strake. Bow toward +Z, still waterline at y = 0. */
import { Batch, ball, beam, box, coil, cyl, lathe, log, ring, rope, sheet, tube, type V2, type V3 } from '@/kit';
import { OILSKIN, RED, lantern, pane } from './parts';
import { crate, float } from './harbour';

export interface Hull { L: number; B: number; /** below the waterline */ draft: number; /** gunwale amidships */ free: number; /** extra height at bow and stern */ bow: number; stern: number; strakes?: number; colors: string[]; /** flat stern of this relative width; omit for a double-ender */ transom?: number; full?: number }
/** the hull as a function: s −1 stern … 1 bow, v 0 keel … 1 gunwale */
function shape(h: Hull): { half: (s: number) => number; sheer: (s: number) => number; keel: (s: number) => number; at: (s: number, v: number, side: number, out?: number) => V3 } {
  const p = h.full ?? 2.5, half = (s: number): number => { const f = (1 - Math.abs(s) ** p) ** 0.72; return (h.B / 2) * (h.transom !== undefined && s < 0 ? h.transom + (1 - h.transom) * (1 - (-s) ** 2.6) : Math.max(0.0, f)); };
  const sheer = (s: number): number => h.free + (s > 0 ? h.bow : h.stern) * Math.abs(s) ** 2.5, keel = (s: number): number => { const t = Math.max(0, (Math.abs(s) - 0.62) / 0.38); return -h.draft + (h.transom !== undefined && s < 0 ? 0.1 * t : (sheer(s) + h.draft) * t ** 2.6); };
  return { half, sheer, keel, at: (s, v, side, out = 0) => { const a = keel(s), b = sheer(s); return [side * (half(s) * v ** 0.52 + out), a + (b - a) * v ** 1.2, (s * h.L) / 2]; } };
}
/** strakes, stems, rubbing rail, ribs */
export function hull(b: Batch, h: Hull): ReturnType<typeof shape> {
  const S = shape(h), n = h.strakes ?? 5, nu = 16; const at = (u: number): number => { const s = u * 2 - 1; return Math.sign(s) * Math.abs(s) ** 0.85; };
  for (const side of [-1, 1]) for (let k = 0; k < n; k++) { const v0 = k / n, v1 = (k + 1) / n; b.add(sheet(nu, 2, (u, v) => S.at(at(side > 0 ? 1 - u : u), v0 + (v1 - v0) * v + (v > 0.9 ? 0.02 : 0), side, 0.028 * (1 - v)), { thick: 0.032 }), 'wood.paint', { color: h.colors[k % h.colors.length], jitter: 0.05, wear: 0.05 }); }
  const rail = (side: number): V3[] => Array.from({ length: 13 }, (_, i) => { const p = S.at(at(i / 12), 1, side, 0.015); return [p[0], p[1] + 0.015, p[2]]; }); for (const side of [-1, 1]) b.add(tube(rail(side), 0.034, { around: 6 }), 'wood', { color: '#8a5f38' });
  const stem = (e: number, up: number): V3[] => [0.55, 0.7, 0.82, 0.92, 1].map((q): V3 => [0, S.keel(e * q) - 0.02, (e * q * h.L) / 2 + e * 0.02]).concat([[0, S.sheer(e) + up, (e * h.L) / 2 + e * 0.07]]); b.add(tube(stem(1, 0.16), 0.045, { around: 6 }), 'wood', { color: '#7a5130' }); if (h.transom === undefined) b.add(tube(stem(-1, 0.16), 0.045, { around: 6 }), 'wood', { color: '#7a5130' });
  else { const s = -1, pts: V2[] = []; for (let i = 0; i <= 8; i++) { const p = S.at(s, i / 8, 1); pts.push([p[0], p[1]]); } b.add(sheet(8, 8, (u, v) => { const p = S.at(s, v, 1); return [p[0] * (1 - u * 2), p[1], p[2]]; }, { thick: 0.05, map: 'tri' }), 'wood.paint', { color: h.colors[h.colors.length - 1] }); }
  b.add(beam([0, -h.draft - 0.03, -h.L * 0.32], [0, -h.draft - 0.03, h.L * 0.32], 0.07, 0.08), 'wood', { color: '#6b4a2e' });
  return S;
}
/** Oar: loom, shaft, blade along Z */
const oar = (b: Batch, at: V3, rot: V3, L = 2.3): void => { b.at(at, rot, () => { b.add(log(L, 0.026, 0.022), 'wood.light', { rot: Math.PI / 2 }); b.add(box(0.13, 0.022, 0.62, { bevel: 0.01, taper: 0.8 }), 'wood.light', { at: [0, 0, L / 2 + 0.18] }); b.add(ring(0.035, 0.014, 8, 5), 'leather', { at: [0, 0, -0.3], rot: [Math.PI / 2, 0, 0] }); }); };
const inside = (b: Batch, S: ReturnType<typeof shape>, h: Hull, thwarts: number[]): void => {
  for (const q of [-0.62, -0.3, 0.02, 0.34, 0.64]) for (const side of [-1, 1]) b.add(tube([0.12, 0.3, 0.55, 0.8, 0.98].map((v) => S.at(q, v, side, -0.05)), 0.022, { around: 5 }), 'wood', { color: '#8b6540' });
  for (let i = -2; i <= 2; i++) b.add(sheet(8, 1, (u, v) => { const s = (u * 2 - 1) * 0.72, w = Math.min(0.1, S.half(s) * 0.135); return [i * w * 1.9 + (v - 0.5) * -w * 1.8, 0.07 + 0.09 * Math.abs(s) ** 3, (s * h.L) / 2]; }, { thick: 0.03 }), 'wood.old', { color: '#9a8468' });
  for (const s of thwarts) { const y = S.sheer(s) - 0.1; b.add(box(S.half(s) * 1.9, 0.045, 0.24, { wobble: 0.006 }), 'wood', { at: [0, y, (s * h.L) / 2], color: '#a97f52' }); }
};
/** Nordland rowing boat. */
export function faering(b: Batch, colors: string[], o: { oars?: boolean; load?: boolean } = {}): void {
  const h: Hull = { L: 4.1, B: 1.32, draft: 0.16, free: 0.36, bow: 0.52, stern: 0.44, strakes: 4, colors }; const S = hull(b, h); inside(b, S, h, [-0.42, 0.1, 0.5]);
  if (o.oars !== false) { oar(b, [-0.3, 0.44, -0.15], [0.03, 0.08, 0]); oar(b, [0.32, 0.43, 0.1], [-0.02, Math.PI + 0.1, 0]); }
  if (o.load) { crate(b, [0, 0.1, 0.62], 0.1, { w: 0.62, d: 0.42, h: 0.28, fish: true }); b.add(coil(0.18, 0.026, 3, 2), 'rope', { at: [0, 0.12, -1.25] }); float(b, [0.16, 0.24, 1.25], 0.12); }
}
/** The colours of the light-keepers: deep blue with a white stripe, gold at the staff. Staff at u = 0. */
export function flag(b: Batch, at: V3, rot: number, w: number): void {
  const X = [0, 6, 7, 9, 10, 22], Y = [0, 6, 7, 9, 10, 16], s = w / 22, col = (i: number, j: number): string => (i === 0 ? '#f0c458' : j === 2 ? '#ffffff' : '#2f5fc4');
  b.at(at, rot, () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const p = (u: number, v: number): [number, number] => [(X[i] + (X[i + 1] - X[i]) * u) * s, -(Y[j] + (Y[j + 1] - Y[j]) * v) * s]; b.add(sheet(i === 4 ? 6 : i === 0 ? 3 : 1, j % 4 ? 1 : 3, (u, v) => { const [x, y] = p(u, v); return [x, y - x * 0.14, 0.05 * Math.sin(x * 7)]; }, { sway: (u, v) => [0, 0, 0.3, Math.min(1, p(u, v)[0] / w)] }), 'silk', { color: col(i, j), jitter: 0, aligned: true }); } });
}
/** The village's one motor smack. */
export function smack(b: Batch): void {
  const h: Hull = { L: 5.6, B: 2.0, draft: 0.34, free: 0.55, bow: 0.62, stern: 0.12, strakes: 5, colors: ['#c23a2a', '#c23a2a', '#fdf5e6', '#fdf5e6', '#3a8a7c'], transom: 0.72, full: 2.9 }; const S = hull(b, h);
  // deck, bulwark cap, hatch
  b.add(sheet(16, 6, (u, v) => { const s = (u * 2 - 1) * 0.97, w = Math.max(0, S.half(s) - 0.05); return [(0.5 - v) * 2 * w, S.sheer(s) - 0.2, (s * h.L) / 2]; }, { map: 'tri' }), 'wood.old', { color: '#a08c70' });
  b.add(box(0.8, 0.16, 0.8, { bevel: 0.03 }), 'wood.paint', { at: [0, 0.46, 0.5], color: '#7f8f86' }); b.add(box(0.88, 0.05, 0.88), 'wood.old', { at: [0, 0.55, 0.5] });
  // wheelhouse
  b.at([0, 0.38, -1.35], 0, () => {
    b.add(box(1.1, 1.16, 1.15, { bevel: 0.04 }), 'wood.paint', { at: [0, 0.58, 0], color: '#fdf5e6' }); b.add(box(1.34, 0.09, 1.46, { bevel: 0.035 }), 'wood.paint', { at: [0, 1.2, 0.05], color: '#3a8a7c' }); b.add(box(1.14, 0.16, 1.19, { bevel: 0.02 }), 'wood.paint', { at: [0, 0.1, 0], color: '#3a8a7c' });
    for (const x of [-0.33, 0, 0.33]) { pane(b, 0.25, 0.36, [x, 0.66, 0.585], { style: 1, light: 0.8 }); b.add(box(0.035, 0.42, 0.04), 'wood.varnish', { at: [x - 0.165, 0.84, 0.585] }); } b.add(box(0.035, 0.42, 0.04), 'wood.varnish', { at: [0.495, 0.84, 0.585] }); for (const y of [0.64, 1.04]) b.add(box(1.04, 0.04, 0.05), 'wood.varnish', { at: [0, y, 0.585] });
    for (const s of [-1, 1]) { pane(b, 0.4, 0.36, [s * 0.555, 0.66, 0.12], { rot: (s * Math.PI) / 2, style: 1, light: 0.8 }); b.add(box(0.05, 0.05, 0.5), 'wood.varnish', { at: [s * 0.56, 0.64, 0.12] }); b.add(box(0.05, 0.05, 0.5), 'wood.varnish', { at: [s * 0.56, 1.04, 0.12] }); b.add(box(0.1, 0.14, 0.2), 'wood.paint', { at: [s * 0.6, 1.0, 0.5], color: '#222' }); b.add(ball(0.055, 8), 'glow', { at: [s * 0.64, 1.0, 0.56], color: s > 0 ? '#38e07a' : '#ff4030' }); }
    b.add(cyl(0.09, 0.08, 0.62, 10), 'enamel.worn', { at: [0.25, 1.22, -0.35], color: '#2c2a2c' }); b.add(ring(0.085, 0.02, 12, 5), 'enamel', { at: [0.25, 1.7, -0.35], color: RED }); b.anchor('exhaust', [0.25, 1.9, -0.35]);
    b.add(ring(0.17, 0.05, 16, 7), 'enamel', { at: [-0.25, 1.32, 0.1], color: '#e4552f' });
  });
  // mast, boom, rigging
  b.add(log(3.2, 0.065, 0.04), 'wood.varnish', { at: [0, 1.95, 1.1], rot: [0, 0, Math.PI / 2] }); b.add(beam([0, 0.95, 1.05], [0.25, 1.5, -0.55], 0.06), 'wood.varnish'); const top: V3 = [0, 3.4, 1.1]; for (const e of [[0, S.sheer(0.98) + 0.05, 2.72], [0.86, S.sheer(0.3), 0.8], [-0.86, S.sheer(0.3), 0.8], [0, 1.62, -1.9], [0.25, 1.5, -0.55]] as V3[]) b.add(rope(top, e, 0.012, 0.02, { around: 4 }), 'rope.dark');
  lantern(b, [0, 2.6, 1.22], { s: 0.9, power: 12, radius: 6.5, priority: 2 });
  // working gear: winch, boxes, floats, fenders, flag
  b.at([0.55, 0.36, 1.2], 0, () => { b.add(cyl(0.12, 0.12, 0.4, 12), 'iron.rusty', { at: [0, 0.2, 0], rot: [0, 0, Math.PI / 2] }); for (const x of [-0.42, 0.02]) b.add(cyl(0.2, 0.2, 0.05, 14), 'iron', { at: [x, 0.2, 0], rot: [0, 0, Math.PI / 2] }); }); crate(b, [-0.48, 0.36, 1.25], 1.4, { fish: true, w: 0.7, d: 0.42 }); crate(b, [-0.5, 0.36, -0.2], 1.5, { w: 0.6, d: 0.4, color: '#4f7d84' }); b.add(coil(0.2, 0.03, 3, 2), 'rope', { at: [0.55, 0.37, -0.3] });
  for (const [x, y, z] of [[0.7, 0.55, -2.35], [0.45, 0.6, -2.4], [0.6, 0.78, -2.3]] as V3[]) float(b, [x, y, z], 0.15, '#6fb79a');
  for (const [s, z] of [[1, 1.3], [1, -0.4], [-1, 0.9], [-1, -1.2]]) { const q = z / (h.L / 2), x = s * (S.half(q) + 0.1); b.add(ball(0.12, 10, 1.7), 'matte', { at: [x, 0.3, z], color: '#d9d2c0' }); b.add(rope([x, 0.45, z], [x - s * 0.08, S.sheer(q), z], 0.012, 0), 'rope'); }
  b.add(log(1.2, 0.025, 0.018), 'wood.varnish', { at: [-0.5, 1.05, -2.72], rot: [0.25, 0, Math.PI / 2 ] }); flag(b, [-0.5, 1.6, -2.86], Math.PI / 2 + 0.7, 0.72);
}
/** Out like a light: sou'wester over his face, line still in the water. Lies along the boat. */
export function sleeper(b: Batch): void {
  const skin = '#d9a27c'; b.at([0, 0.2, -0.35], [0, 0, 0], () => {
    b.node('belly', [0, 0.16, 0], 0, (q) => { q.add(ball(0.24, 14, 0.82).scale(1, 1, 1.35), 'matte', { color: OILSKIN }); for (let i = 0; i < 3; i++) q.add(ball(0.022, 6), 'brass', { at: [0, 0.195 - 0.012 * i * i, 0.12 - i * 0.12] }); }, (o, t) => { const k = Math.sin(t * 1.35); o.scale.set(1 + 0.015 * k, 1 + 0.07 * k, 1); });
    for (const s of [-1, 1]) { b.add(tube([[s * 0.1, 0.12, 0.26], [s * 0.13, 0.26, 0.5], [s * 0.13, 0.3, 0.74]], (t) => 0.095 - 0.02 * t, { around: 9 }), 'matte', { color: '#d9a01a' }); b.add(ball(0.085, 9).scale(0.85, 0.8, 1.2), 'leather', { at: [s * 0.13, 0.3, 0.83], color: '#2a231e' }); b.add(cyl(0.08, 0.075, 0.17, 9), 'leather', { at: [s * 0.13, 0.38, 0.86], rot: [0.5, 0, s * -0.2], color: '#2a231e' }); }
    b.add(tube([[0.24, 0.2, -0.16], [0.33, 0.14, 0.02], [0.12, 0.33, 0.1]], 0.062, { around: 8 }), 'matte', { color: OILSKIN }); b.add(tube([[-0.24, 0.2, -0.18], [-0.35, 0.3, -0.3], [-0.12, 0.28, -0.5]], 0.062, { around: 8 }), 'matte', { color: OILSKIN }); b.add(ball(0.055, 8), 'matte', { at: [0.1, 0.35, 0.11], color: skin });
    b.add(ball(0.14, 12), 'matte', { at: [0, 0.23, -0.45], color: skin }); b.add(ball(0.12, 10).scale(1, 0.75, 1.0), 'knit', { at: [0, 0.2, -0.36], color: '#e8e2d6', tex: 0.4 });
    b.add(lathe([[0, 0.15], [0.09, 0.13], [0.145, 0.05], [0.15, 0], [0.24, -0.05], [0.25, -0.035], [0.16, 0.02]], 16, { shape: (a, t) => (t < 0.35 ? 1 + 0.18 * Math.max(0, Math.cos(a)) : 1) }), 'matte', { at: [0, 0.375, -0.44], rot: [0.12, 0, 0.1], color: OILSKIN });
  });
  // the rod, wedged under the thwart; something small has been at the bait for an hour
  b.node('rod', [0.42, 0.42, 0.3], 0, (q) => { q.add(tube([[0, 0, -0.5], [0.55, 0.3, 0.05], [1.25, 0.62, 0.55], [1.7, 0.7, 0.86]], (t) => 0.022 - 0.014 * t, { around: 6 }), 'wood.varnish'); q.add(rope([1.7, 0.7, 0.86], [1.78, -0.5, 0.95], 0.005, 0, { around: 3 }), 'linen'); q.add(ball(0.055, 8), 'enamel', { at: [1.78, -0.34, 0.95], color: RED }); }, (o, t) => { const n = Math.max(0, Math.sin(t * 0.7) - 0.72) * 3; o.rotation.set(0.05 * n * Math.sin(t * 17), 0, -0.05 * n + 0.012 * Math.sin(t * 1.1)); });
}
