/** The upper left: red barn, a yard with hens in it, a wagon that was going to be unloaded, apple trees and bees. The hay field below, and the walls that say whose it is. */
import { Batch, barrel, box, bucket, cart, cyl, fence, firewood, gate, house, lantern, lathe, stoneWall, tool, wanderers, wheel } from '@/kit';
import { BALES, BARN, RACKS, WALLS, ground } from './land';
import { RED, WHITE, at, bale, heap, rack } from './props';

export type Quarter = (x: number, z: number) => Batch;
export function farm(q: Quarter): void {
  const B = BARN, b = q(B.x, B.z), R = b.rng;
  b.at(at(B.x, B.z), B.rot, () => {
    house(b, { w: B.hx * 2 - 0.4, d: B.hz * 2 - 0.4, h: 3.3, kind: 'plank', color: RED, trim: WHITE, foundation: 0.4, footing: 0.7, roof: { cover: 'slate', color: '#7a7f8c', accent: '#626876', rise: 2.9, overGable: 0.4, overEave: 0.45, sag: 0.12 }, window: { panes: [2, 2], frame: WHITE, w: 0.8, h: 0.8, lit: 0.9 },
      front: { door: { x: 0, w: 2.4, h: 2.6, style: 'double', color: '#8c2c1c', open: 1.0 }, windows: [{ x: -4.2, y: 1.2 }, { x: 4.2, y: 1.2 }] }, left: { windows: 1, attic: true }, right: { windows: 1, attic: true }, back: { windows: 0 }, dormers: [{ x: 0, side: 1, w: 1.7, h: 1.4 }], chimney: false, lights: 0 });
    b.light([0, 1.9, B.hz + 0.9], { color: '#ffb45e', intensity: 42, radius: 14, priority: 2.6 }); b.add(box(2.1, 0.05, 1.5), 'wood.old', { at: [0, 0.2, B.hz + 0.55], rot: [0.16, 0, 0] });
    b.at([1.9, 0, B.hz + 0.9], 0.4, () => heap(b, 0.8, 0.7)); wheel(b, { at: [-1.85, 0.62, B.hz + 0.12], r: 0.6 }); for (const [x, k] of [[2.9, 'fork'], [3.25, 'rake']] as const) tool(b, { at: [x, 0.05, B.hz + 0.25], kind: k, len: 1.9, lean: 0.2 }); lantern(b, { at: [-1.6, 2.5, B.hz - 0.12], kind: 'wall', light: 0.8 }); lantern(b, { at: [1.6, 2.5, B.hz - 0.12], kind: 'wall', light: 0 });
    firewood(b, { at: [-5, 0, B.hz + 0.5], w: 2.4, h: 1.2, d: 0.6, roof: 'shingle' }); barrel(b, { at: [5.9, 0, B.hz + 0.6], h: 1.1, r: 0.42, open: true, fill: 'water' });
  });
  cart(b, { at: at(-43.6, -34.6), rot: 0.5, load: 'hay', w: 2.6 });
  wanderers(b, { at: at(-38.6, -36.6), kind: 'hen', n: 6, r: 2.6, ground }); wanderers(b, { at: at(-51.5, -45), kind: 'sheep', n: 4, r: 2.6, ground });
  fence(b, [[-55, -40.6], [-47.6, -40.4], [-44.8, -42.4]], { kind: 'skigard', ground }); fence(b, [[-29.6, -44.6], [-26.8, -46.8], [-25.8, -54.6]], { kind: 'skigard', ground }); gate(b, { at: at(-43.4, -42.8), w: 1.6, h: 0.9, color: WHITE, open: 0.9 });
  // bees
  const h = q(-53, -25), hive = (x: number, z: number, c: string): Batch => h.at(at(x, z), Math.PI / 2 + R.range(-0.1, 0.1), () => { h.add(box(1.0, 0.12, 0.8), 'wood.old', { at: [0, 0.35, 0] }); for (const s of [-0.4, 0.4]) h.add(box(0.1, 0.3, 0.7), 'wood.old', { at: [s, 0.15, 0] }); for (const [y, k] of [[0.62, 1], [1.02, 0.97]]) h.add(box(0.88 * k, 0.38, 0.72 * k), 'wood.paint', { at: [0, y, 0], color: c }); h.add(box(1.06, 0.1, 0.92), 'tin', { at: [0, 1.27, 0], rot: [0.05, 0, 0] }); h.add(box(0.36, 0.05, 0.04), 'coal', { at: [0, 0.48, 0.36] }); });
  hive(-54, -26.6, '#e6dcc2'); hive(-54.2, -24.6, '#7fa3b8'); hive(-54, -22.8, '#d9a65a');
}
export function fields(q: Quarter, low: boolean): void {
  for (const [x, z, l, r] of RACKS) rack(q(x, z), x, z, l, r);
  for (const [x, z, r] of BALES) { const b = q(x, z); b.at(at(x, z, 1.02), r, () => { bale(b); }); b.at(at(x, z), r, () => { b.add(box(0.5, 0.26, 0.3), 'wood.old', { at: [0.3, 0.1, 1.12], rot: [0.4, 0.1, 0] }); }); }
  for (const [ax, az, bx, bz] of WALLS) { const b = q((ax + bx) / 2, (az + bz) / 2); stoneWall(b, [[ax, az], [bx, bz]], { h: 0.95, t: 0.8, size: low ? 0.56 : 0.46, ground, ruin: 0.18, color: '#a9aab4' }); }
  // a few heaps that never made it to a rack; the fork still stands in one of them
  for (const [x, z, k] of [[-34.6, 15.6, 1], [-41.4, 26, 0.8], [-30, 19.4, 0.7], [-47.6, 20.4, 0.9]] as const) { const b = q(x, z); b.at(at(x, z), x, () => heap(b, 0.95 * k, 0.75 * k)); } tool(q(-41, 26), { at: at(-41.6, 26.4), kind: 'fork', len: 2, lean: -0.15 });
  const b = q(-27, 8); b.at(at(-27.2, 8.2), 0.4, () => { bucket(b, { at: [0.6, 0, 0.3], kind: 'tin', h: 0.5 }); b.add(cyl(0.3, 0.26, 0.7, 12), 'tin', { at: [0, 0, 0] }); b.add(lathe([[0.26, 0], [0.15, 0.2], [0.17, 0.32], [0, 0.34]], 12), 'tin', { at: [0, 0.7, 0] }); });
}
