/** The farm on the left bank: white house, red barn, a privy with a view, washing on the line, bees. */
import { Batch, beam, box, cyl, fence, gate, house, lathe, log, mixc, ring, rope, sheet, stone, tube, type V3 } from '@/kit';
import { PLACES as Q, ground } from './land';
import { hayCart, sheaf, wagonWheel } from './fields';

export const WHITE = '#efe9dc', RED = '#a5321f', BLUE = '#5b83a6';
const at = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];

export function farm(b: Batch): void {
  const R = b.rng, H = Q.house, B = Q.barn;
  b.at(at(H.x, H.z), H.rot, () => house(b, {
    w: H.hx * 2 - 0.3, d: H.hz * 2 - 0.3, h: 2.45, kind: 'clap', color: WHITE, trim: '#f7f2e6', foundation: 0.42, footing: 0.7, roof: { cover: 'tile', color: '#a4553c', accent: '#8a4632', rise: 1.95, overGable: 0.34, overEave: 0.36 },
    window: { panes: [2, 3], frame: '#f7f2e6', shutters: false, flowers: false, w: 0.78, h: 1.05 }, front: { door: { x: 0, color: BLUE, w: 0.95, h: 1.95, glass: true }, windows: [{ x: -1.75, y: 0.85, flowers: true }, { x: 1.75, y: 0.85, flowers: true }] }, left: { windows: 2, attic: true }, right: { windows: 1, attic: true }, back: { windows: 3 }, dormers: [{ x: 0, side: 1, w: 1.25, h: 1.0 }], chimney: { x: 0.9, z: 0, w: 0.62, d: 0.62, kind: 'brick', h: 2.75 }, lights: 3 }));
  b.at(at(B.x, B.z), B.rot, () => { house(b, {
    w: B.hx * 2 - 0.3, d: B.hz * 2 - 0.3, h: 2.7, kind: 'plank', color: RED, trim: WHITE, foundation: 0.35, footing: 0.6, ridge: 'z', roof: { cover: 'slate', color: '#6d7278', accent: '#545a62', rise: 2.0, overGable: 0.3, overEave: 0.34 },
    window: { panes: [2, 2], frame: WHITE, w: 0.62, h: 0.62, lit: 0.8 }, front: { door: { x: 0, w: 1.7, h: 2.1, style: 'double', color: '#8e2b1b', open: 0.85 }, windows: 0, attic: { w: 0.7, h: 0.75 } }, right: { windows: 3 }, left: { windows: 2 }, back: { windows: 1, attic: true }, chimney: false, lights: 1 });
    // white X on the barn door side, a wheel leaning, hay poking out of the hatch
    wagonWheel(b, [1.72, 0.5, B.hz + 0.06], 0.48, -0.2); for (let k = 0; k < 5; k++) sheaf(b, [-1.75 + R.range(-0.25, 0.25), 0.16 + k * 0.13, B.hz + 0.35 + R.range(-0.1, 0.15)], [0, R.range(-0.3, 0.3) + 1.5, 0], 0.9);
    b.at([0, 5.15, 1.4], 0, () => vane(b));
  });
  privy(b); laundry(b, at(-28.3, 4.0), at(-24.3, 4.6)); hives(b); hayCart(b, -15.6, 20.6, 0.35);
  // the garden behind its fence, the path to the door
  const g: [number, number][] = [[-29.2, 0.7], [-25.7, 0.7], [-25.7, -3.1], [-29.2, -3.1]]; fence(b, [g[1], g[2], g[3]], { kind: 'picket', h: 0.75, color: WHITE, ground }); gate(b, { at: at(-26.9, 0.72), w: 1.0, h: 0.8, color: WHITE, open: 0.7 }); fence(b, [g[0], [-27.1, 0.7]], { kind: 'picket', h: 0.75, color: WHITE, ground });
  // skigard up toward the birches: old boundary between the brothers' halves, nobody remembers who built it
  fence(b, [[-19.6, -21.4], [-15.6, -20.9], [-11.6, -21.8], [-9.9, -23.6]], { kind: 'skigard', ground }); fence(b, [[20.0, -17.2], [24.2, -16.8], [29.2, -17.4]], { kind: 'skigard', ground });
  boots(b);
}
function vane(b: Batch): void { b.add(tube([[0, -0.5, 0], [0, 0.85, 0]], 0.022, { around: 6 }), 'iron'); b.add(tube([[-0.28, 0.32, 0], [0.28, 0.32, 0]], 0.014, { around: 5 }), 'iron'); b.add(tube([[0, 0.32, -0.28], [0, 0.32, 0.28]], 0.014, { around: 5 }), 'iron'); b.node('vane', [0, 0.72, 0], 0, (q) => { q.add(box(0.95, 0.03, 0.02, { bevel: 0 }), 'copper'); q.add(lathe([[0, 0], [0.07, 0], [0, 0.16]], 4).rot(0, 0, -Math.PI / 2), 'copper', { at: [0.46, 0, 0] }); // a sow, for good weather
  q.add(lathe([[0, -0.3], [0.09, -0.27], [0.15, -0.12], [0.155, 0.08], [0.1, 0.24], [0.05, 0.33], [0, 0.34]], 14, { bevel: 0 }).rot(0, 0, -Math.PI / 2), 'copper', { at: [-0.02, 0.24, 0], scale: [1, 1, 0.45] }); for (const x of [-0.2, -0.12, 0.1, 0.18]) q.add(box(0.035, 0.16, 0.03), 'copper', { at: [x, 0.09, 0] }); q.add(ring(0.045, 0.009, 10, 4).rot(Math.PI / 2, 0, 0), 'copper', { at: [-0.34, 0.28, 0] }); }, (o, t) => { o.rotation.y = 0.9 + 0.28 * Math.sin(t * 0.43) + 0.12 * Math.sin(t * 1.31); }); }
function privy(b: Batch): void { const P = Q.privy; b.at(at(P.x, P.z), P.rot, () => house(b, { w: 1.05, d: 1.05, h: 1.75, kind: 'plank', color: RED, trim: WHITE, foundation: 0.1, footing: 0.3, ridge: 'z', roof: { cover: 'shingle', rise: 0.55, overGable: 0.14, overEave: 0.14, rafters: false }, front: { door: { x: 0, w: 0.66, h: 1.5, color: WHITE, open: 0.25 }, windows: 0 }, left: { windows: 0 }, right: { windows: 0 }, back: { windows: 0 }, chimney: false, lights: 0 })); }
function laundry(b: Batch, p: V3, q: V3): void {
  const R = b.rng, h = 1.85; for (const s of [p, q]) { b.add(log(h + 0.45, 0.055, 0.045, { rng: R }), 'log.old', { at: [s[0], s[1] + h / 2, s[2]], rot: [0, 0, Math.PI / 2] }); b.add(box(0.08, 0.07, 0.7), 'wood.old', { at: [s[0], s[1] + h - 0.02, s[2]], rot: 0.15 }); }
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); b.at([p[0], p[1] + h, p[2]], yaw, () => {
    const dy = q[1] - p[1], line = (x: number): number => dy * (x / L) - 0.2 * 4 * (x / L) * (1 - x / L); for (const z of [-0.28, 0.28]) b.add(tube(Array.from({ length: 9 }, (_, i): V3 => [(i / 8) * L, line((i / 8) * L), z]), 0.011, { around: 4, rope: true, caps: false }), 'rope');
    const hang = (x: number, w: number, l: number, col: string, z: number, f?: (u: number, v: number) => number): void => { b.add(sheet(10, 9, (u, v) => { const X = x + u * w * (f ? 1 : 1); return [X + (f ? (u - 0.5) * f(u, v) : 0), line(X) - v * l - 0.02 * Math.sin(u * Math.PI * 4) * (1 - v), z + 0.05 * Math.sin(u * 9 + x) * v]; }, { thick: 0.01, sway: (_u, v) => [0.03, 0.03, 0.26, v * v] }), 'linen', { color: col }); for (const u of [0.04, 0.5, 0.96]) b.add(box(0.025, 0.09, 0.03, { bevel: 0.006 }), 'wood.light', { at: [x + u * w, line(x + u * w) + 0.02, z] }); };
    hang(0.35, 1.05, 1.15, '#f3eee2', 0.28); hang(1.55, 0.9, 1.05, '#e9e4d6', 0.28); hang(2.65, 0.8, 1.2, '#b9453a', 0.28); hang(0.5, 0.55, 0.65, BLUE, -0.28); hang(1.25, 0.42, 0.6, '#e8d9a8', -0.28);
    // long johns: two legs, one lifetime
    for (const s of [0, 0.3]) hang(2.0 + s, 0.27, 1.2, '#f1dfd0', -0.28); hang(2.0, 0.57, 0.42, '#f1dfd0', -0.275); for (const s of [2.85, 3.05]) hang(s, 0.13, 0.36, s > 3 ? '#d8d2c2' : '#c8443a', -0.28);
  });
}
/** Four hives in a row and one basket for sentimental reasons. */
function hives(b: Batch): void {
  const R = b.rng, P = Q.hives, C = ['#ecdfb8', BLUE, '#e8e3d5', '#c9963a']; b.at(at(P.x, P.z), 0.28, () => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.05; const y = ground(P.x + x * Math.cos(0.28), P.z - x * Math.sin(0.28)) - ground(P.x, P.z); b.at([x, y, R.range(-0.08, 0.08)], R.range(-0.08, 0.08), () => { for (const s of [1, -1]) b.add(box(0.1, 0.34, 0.56, { rng: R }), 'wood.old', { at: [s * 0.24, 0.12, 0] }); b.add(box(0.72, 0.05, 0.8, { rng: R }), 'wood.old', { at: [0, 0.31, 0.06] }); for (let k = 0; k < 2 + (i % 2); k++) b.add(box(0.62, 0.3, 0.6, { rng: R, bevel: 0.015 }), 'wood.paint.worn', { at: [0, 0.49 + k * 0.31, 0], color: C[i] }); const top = 0.49 + (1 + (i % 2)) * 0.31 + 0.15; b.add(box(0.3, 0.035, 0.02, { bevel: 0 }), 'coal', { at: [0, 0.37, 0.305] }); for (const s of [1, -1]) b.add(box(0.8, 0.035, 0.44, { rng: R }), 'tin', { at: [0, top + 0.1, s * 0.19], rot: [s * 0.42, 0, 0] }); b.add(stone(0.24, 0.13, 0.2, { rng: R, round: 0.6 }), 'stone', { at: [0.02, top + 0.24, 0] }); }); }
    b.at([2.95, 0, 0.25], 0, () => { b.add(cyl(0.34, 0.3, 0.42, 14), 'bark', { at: [0, -0.08, 0] }); for (let k = 0; k < 9; k++) { const t = k / 8; b.add(ring(0.3 * Math.sqrt(Math.max(0.02, 1 - t * t * 0.98)), 0.048, 18, 6), 'straw', { at: [0, 0.38 + k * 0.075, 0] }); } b.add(box(0.13, 0.07, 0.05), 'coal', { at: [0, 0.39, 0.32] }); }); }); b.anchor('bees', at(P.x, P.z, 0.7));
}
/** Behind the third pole someone has decided that the harvest is over for today. */
function boots(b: Batch): void {
  const x = -9.5, z = 21.4; b.at(at(x, z), 0.35, () => { for (let k = 0; k < 11; k++) sheaf(b, [b.rng.range(-0.55, 0.55), 0.12 + (k % 4) * 0.13, b.rng.range(-0.5, 0.2)], [0, b.rng.range(-0.6, 0.6), b.rng.range(-0.1, 0.1)], 1.0); for (const s of [1, -1]) b.at([s * 0.14, 0.13, 0.62], [0, s * 0.24, 0], () => { b.add(cyl(0.075, 0.085, 0.42, 10).rot(Math.PI / 2, 0, 0), 'linen', { at: [0, 0, -0.42], color: '#4d5a70' }); b.add(cyl(0.085, 0.08, 0.24, 10).rot(Math.PI / 2, 0, 0), 'leather', { at: [0, 0, -0.08], color: '#5a3c28' }); b.add(lathe([[0, 0], [0.075, 0], [0.085, 0.1], [0.075, 0.25], [0.045, 0.33], [0, 0.35]], 10, { bevel: 0 }), 'leather', { at: [0, -0.02, 0.2], rot: [-0.12, 0, 0], color: '#5a3c28' }); }); b.add(lathe([[0, 0], [0.13, 0], [0.14, 0.06], [0.1, 0.22], [0.07, 0.24], [0, 0.27]], 14), 'enamel', { at: [0.85, 0, 0.5], color: BLUE }); b.add(ring(0.07, 0.012, 12, 5, Math.PI * 1.2).rot(Math.PI / 2, 0, 0), 'enamel', { at: [0.97, 0.13, 0.5], color: BLUE }); });
  void beam; void rope; void mixc;
}
