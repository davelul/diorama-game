/** The farm on the left bank: a house under blue tiles, a barn of honey-coloured timber, wishes on a line for the wind to read, bees. */
import { Batch, box, cyl, extrude, fence, gate, house, lathe, log, ring, sheet, stone, tube, type V2, type V3 } from '@/kit';
import { CART, FENCES, PLACES as Q, ground } from './land';
import { hayCart, sheaf, wagonWheel } from './fields';

export const WHITE = '#f3e6cc', HONEY = '#c48a4c', BEAM = '#8c5f49', BLUE = '#3f8a96', ROSE = '#c8484a', GOLDEN = '#e9b64e';
const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];

export function farm(b: Batch): void {
  const R = b.rng, H = Q.house, B = Q.barn;
  b.at(at(H.x, H.z), H.rot, () => house(b, {
    w: H.hx * 2 - 0.3, d: H.hz * 2 - 0.3, h: 2.45, kind: 'timber', color: WHITE, trim: BEAM, foundation: 0.42, footing: 0.7, roof: { cover: 'tile', color: '#3f86a0', accent: '#2f6a8c', rise: 2.25, overGable: 0.42, overEave: 0.42, curve: 0.3, lift: 0.12, barge: GOLDEN, timber: BEAM },
    window: { panes: [2, 3], frame: '#fff4dc', shutters: false, flowers: false, w: 0.78, h: 1.05 }, front: { door: { x: 0, color: ROSE, w: 0.95, h: 1.95, glass: true }, windows: [{ x: -1.75, y: 0.85, flowers: true }, { x: 1.75, y: 0.85, flowers: true }] }, left: { windows: 2, attic: true }, right: { windows: 1, attic: true }, back: { windows: 3 }, dormers: [{ x: 0, side: 1, w: 1.25, h: 1.0 }], chimney: { x: 0.9, z: 0, w: 0.62, d: 0.62, kind: 'stone', h: 2.95, color: '#a79fae' }, lights: 3 }));
  // a gilt spike on each end of the ridge
  b.at(at(H.x, H.z), H.rot, () => { for (const sx of [1, -1]) b.at([sx * (H.hx + 0.1), 0.42 + 2.45 + 2.3, 0], [0, 0, -sx * 0.16], () => spike(b, 0.75)); });
  b.at(at(B.x, B.z), B.rot, () => { house(b, {
    w: B.hx * 2 - 0.3, d: B.hz * 2 - 0.3, h: 2.7, kind: 'timber', color: '#e2b36a', trim: BEAM, foundation: 0.35, footing: 0.6, ridge: 'z', roof: { cover: 'slate', color: '#a04f68', accent: '#83415f', rise: 2.0, overGable: 0.34, overEave: 0.34, barge: GOLDEN, timber: BEAM },
    window: { panes: [2, 2], frame: WHITE, w: 0.62, h: 0.62, lit: 0.8 }, front: { door: { x: 0, w: 1.7, h: 2.1, style: 'double', color: BLUE, open: 0.85 }, windows: 0, attic: { w: 0.7, h: 0.75 } }, right: { windows: 3 }, left: { windows: 2 }, back: { windows: 1, attic: true }, chimney: false, lights: 1 });
    // a wheel leaning, hay poking out of the hatch
    wagonWheel(b, [1.72, 0.5, B.hz + 0.06], 0.48, -0.2); for (let k = 0; k < 5; k++) sheaf(b, [-1.75 + R.range(-0.25, 0.25), 0.16 + k * 0.13, B.hz + 0.35 + R.range(-0.1, 0.15)], [0, R.range(-0.3, 0.3) + 1.5, 0], 0.9);
    b.at([0, 5.15, 1.4], 0, () => vane(b));
  });
  wishes(b, at(-28.4, 14.3), at(-24.4, 13.9)); hives(b); hayCart(b, CART.x, CART.z, CART.rot);
  // garden fence and gate; skigard round the sheep and up toward the birches
  for (const f of FENCES) fence(b, f.pts, f.kind === 'picket' ? { kind: 'picket', h: 0.75, color: WHITE, ground } : { kind: 'skigard', ground }); gate(b, { at: at(-26.9, 0.72), w: 1.0, h: 0.8, color: WHITE, open: 0.7 });
  rest(b);
}
/** a point of gilded copper for the end of a ridge */
const spike = (b: Batch, h: number): void => { b.add(lathe([[0, -0.1], [0.09, -0.06], [0.07, 0.06], [0.13, 0.2], [0.05, 0.36], [0.03, 0.6], [0, 1]].map(([r, y]): V2 => [r * (0.5 + h * 0.5), y * h]), 10, { bevel: 0.006 }), 'gold'); };
/** a moon and a star that look into the wind */
function vane(b: Batch): void { b.add(tube([[0, -0.5, 0], [0, 0.85, 0]], 0.026, { around: 6 }), 'iron'); b.add(ring(0.1, 0.02, 14, 5), 'gold', { at: [0, 0.34, 0] }); b.node('vane', [0, 0.72, 0], 0, (q) => {
  const moon: V2[] = []; for (let i = 0; i <= 14; i++) { const a = -2.25 + (i / 14) * 4.5; moon.push([-0.12 - Math.cos(a) * 0.36, 0.36 + Math.sin(a) * 0.36]); } for (let i = 14; i >= 0; i--) { const a = -1.95 + (i / 14) * 3.9; moon.push([0.03 - Math.cos(a) * 0.3, 0.36 + Math.sin(a) * 0.3]); } q.add(extrude(moon, 0.05, { bevel: 0.012 }), 'gold');
  q.add(extrude(Array.from({ length: 8 }, (_, i): V2 => { const a = (i / 8) * 6.283, r = i % 2 ? 0.065 : 0.2; return [0.16 + Math.sin(a) * r, 0.37 + Math.cos(a) * r]; }), 0.05, { bevel: 0.012 }), 'gold'); q.add(box(1.0, 0.035, 0.025, { bevel: 0 }), 'gold'); q.add(lathe([[0, 0], [0.08, 0], [0, 0.18]], 4).rot(0, 0, -Math.PI / 2), 'gold', { at: [0.48, 0, 0] }); }, (o, t) => { o.rotation.y = 0.9 + 0.28 * Math.sin(t * 0.43) + 0.12 * Math.sin(t * 1.31); }); }
/** What people here wish for, they paint on silk and give to the wind: two gilt poles, two lines, and the wind has been reading since the morning */
function wishes(b: Batch, p: V3, q: V3): void {
  const R = b.rng, h = 2.3, COL = [BLUE, '#fff0cc', ROSE, '#f2c456', '#4b57a6', '#fff0cc', '#8fbf5a']; for (const s of [p, q]) { b.add(log(h + 0.6, 0.075, 0.055, { rng: R }), 'wood.paint', { at: [s[0], s[1] + h / 2, s[2]], rot: [0, 0, Math.PI / 2], color: '#a8433a' }); b.at([s[0], s[1] + h + 0.24, s[2]], 0, () => spike(b, 0.5)); b.add(ring(0.085, 0.02, 12, 5), 'gold', { at: [s[0], s[1] + h * 0.72, s[2]] }); }
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); b.at([p[0], p[1] + h, p[2]], yaw, () => { const dy = q[1] - p[1]; for (const [y0, sag, n, k] of [[0, 0.34, 9, 1], [-0.62, 0.22, 11, 0.8]] as const) {
    const line = (x: number): number => y0 + dy * (x / L) - sag * 4 * (x / L) * (1 - x / L); b.add(tube(Array.from({ length: 9 }, (_, i): V3 => [(i / 8) * L, line((i / 8) * L), 0]), 0.013, { around: 4, rope: true, caps: false }), 'rope');
    for (let i = 0; i < n; i++) { const w = 0.3 * k, x = ((i + 0.5) / n) * L, l = (i % 3 ? 0.44 : 0.56) * k, c = COL[(i * 3 + (y0 ? 2 : 0)) % COL.length]; b.add(sheet(3, 5, (u, v) => { const t = v * l, tail = i % 2 ? Math.abs(u - 0.5) * 0.24 * v * k : 0; return [x + (u - 0.5) * w, line(x + (u - 0.5) * w) - t + tail * (v > 0.8 ? 1 : 0), 0.05 * Math.sin(u * 5 + i) * v]; }, { thick: 0.008, sway: (_u, v) => [0.02, 0.03, 0.22, v] }), 'silk', { color: c }); } } });
}
/** Three hives in a row and one basket for sentimental reasons. */
function hives(b: Batch): void {
  const R = b.rng, P = Q.hives, C = ['#ecdfb8', BLUE, '#e8e3d5', '#c9963a']; b.at(at(P.x, P.z), 0.28, () => { for (let i = 0; i < 3; i++) { const x = (i - 1.5) * 1.05; const y = ground(P.x + x * Math.cos(0.28), P.z - x * Math.sin(0.28)) - ground(P.x, P.z); b.at([x, y, R.range(-0.08, 0.08)], R.range(-0.08, 0.08), () => { for (const s of [1, -1]) b.add(box(0.1, 0.34, 0.56, { rng: R }), 'wood.old', { at: [s * 0.24, 0.12, 0] }); b.add(box(0.72, 0.05, 0.8, { rng: R }), 'wood.old', { at: [0, 0.31, 0.06] }); for (let k = 0; k < 2 + (i % 2); k++) b.add(box(0.62, 0.3, 0.6, { rng: R, bevel: 0.015 }), 'wood.paint.worn', { at: [0, 0.49 + k * 0.31, 0], color: C[i] }); const top = 0.49 + (1 + (i % 2)) * 0.31 + 0.15; b.add(box(0.3, 0.035, 0.02, { bevel: 0 }), 'coal', { at: [0, 0.37, 0.305] }); for (const s of [1, -1]) b.add(box(0.8, 0.035, 0.44, { rng: R }), 'tin', { at: [0, top + 0.1, s * 0.19], rot: [s * 0.42, 0, 0] }); b.add(stone(0.24, 0.13, 0.2, { rng: R, round: 0.6 }), 'stone', { at: [0.02, top + 0.24, 0] }); }); }
    b.at([-2.5, 0.1, 0.35], 0, () => { b.add(cyl(0.34, 0.3, 0.42, 14), 'bark', { at: [0, -0.08, 0] }); for (let k = 0; k < 9; k++) { const t = k / 8; b.add(ring(0.3 * Math.sqrt(Math.max(0.02, 1 - t * t * 0.98)), 0.048, 18, 6), 'straw', { at: [0, 0.38 + k * 0.075, 0] }); } b.add(box(0.13, 0.07, 0.05), 'coal', { at: [0, 0.39, 0.32] }); }); }); b.anchor('bees', at(P.x, P.z, 0.7));
}
/** Behind the third pole the sheaves have been pulled together into a bed. Whoever slept there has left a flower crown */
function rest(b: Batch): void {
  const x = -9.5, z = 21.4; b.at(at(x, z), 0.35, () => { for (let k = 0; k < 11; k++) sheaf(b, [b.rng.range(-0.55, 0.55), 0.12 + (k % 4) * 0.13, b.rng.range(-0.5, 0.2)], [0, b.rng.range(-0.6, 0.6), b.rng.range(-0.1, 0.1)], 1.0); b.at([0.1, 0.62, 0.2], [0.5, 0, 0.1], () => { b.add(ring(0.2, 0.03, 18, 5), 'moss', { color: '#8fae48' }); for (let k = 0; k < 9; k++) { const a = k * 0.698; b.add(lathe([[0, 0], [0.055, 0.02], [0, 0.045]], 6, { bevel: 0 }), 'enamel', { at: [Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2], color: ['#fff6e0', '#f2c456', '#e88aa0'][k % 3] }); } }); });
}
