/** Scenes for the kit lab. Each fills the batch and returns a default camera [yaw, pitch, dist, x, y, z, fov]. */
import { fence, gate, stairs, deck, stilts, jetty, ladder, plankBridge, stoneBridge, ropeBridge, cobbles, stoneWall, lantern, bunting, pillar, railing, type FenceKind, type LanternKind, wall, window, door, chimney, type WallKind, gableRoof, hipRoof, coneRoof, type Cover, Batch, box, lathe, log, rope, chain, stone, extrude, hexa, coil, ring, prism, tube, beam, sheet, type V2 } from '@/kit';

type Cam = [number, number, number, number?, number?, number?, number?];
export const SHOWS: Record<string, (b: Batch) => Cam> = {
  geo(b) {
    b.add(box(16, 0.3, 12, { bevel: 0.1 }), 'plaster', { at: [0, -0.15, 0], color: '#8d877c' });
    b.add(box(3, 0.12, 0.4, { wobble: 0.03 }), 'wood.paint', { at: [-5, 0.1, 3] }); b.add(box(3, 0.5, 0.5), 'wood', { at: [-5, 0.3, 1.8] }); b.add(log(3, 0.28), 'bark', { at: [-5, 0.3, 0.6] }); b.add(log(3, 0.26), 'log', { at: [-5, 0.3, -0.4] }); b.add(log(3, 0.2), 'birch', { at: [-5, 0.3, -1.4] });
    for (let k = 0; k < 8; k++) b.add(stone(0.9, 0.6, 0.6, { rng: b.rng, round: k / 7, detail: 2 + (k % 2) }), 'stone', { at: [-3.5 + k, 0.3, 4.6] });
    b.add(rope([-2, 2, 2], [1, 2, 2], 0.05, 0.6), 'rope'); b.add(chain([1.4, 2, 2], [4, 2, 2], { sag: 0.6 }), 'iron'); b.add(coil(), 'rope', { at: [0, 0, 3] });
    const st: V2[] = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.35 : 0.8; st.push([Math.cos(a) * r, Math.sin(a) * r]); } b.add(extrude(st, 0.3, { bevel: 0.05 }), 'gold', { at: [0, 0.8, 0] });
    b.add(hexa([[-0.5, 0, 0.3], [0.5, 0, 0.3], [0.3, 1.5, 0.3], [-0.3, 1.5, 0.3], [-0.5, 0, -0.3], [0.5, 0, -0.3], [0.3, 1.5, -0.3], [-0.3, 1.5, -0.3]].map((p) => p as [number, number, number]), { bevel: 0.06 }), 'sandstone', { at: [2, 0, 0] });
    b.add(prism([[0.5, 0], [0.25, 0.43], [-0.25, 0.43], [-0.5, 0], [-0.25, -0.43], [0.25, -0.43]], 1.8, { bevel: 0.05 }), 'basalt', { at: [3.6, 0, 0] }); b.add(ring(0.5, 0.1), 'brass', { at: [5, 0.1, 0] }); b.add(tube([[4, 0, 3], [4.5, 1, 3], [5.5, 1, 3.4], [6, 0.2, 3]], (t) => 0.18 * (1 - t * 0.7)), 'copper'); b.add(beam([-6, 0, -3], [-3, 2.4, -3], 0.3), 'wood.old');
    b.add(lathe([[0, 0], [0.5, 0], [0.6, 0.5], [0.3, 0.9], [0.35, 1.2], [0, 1.2]], 20), 'ceramic', { at: [0, 0, -3], color: '#4d7fa8' });
    b.add(sheet(10, 6, (u, v) => [u * 2, 2.6 - v * 1.3, -3], { sway: (u) => [0.12, 0, 0, u] }), 'linen', { at: [2.5, 0, 0], color: '#c9483a' }); b.add(box(0.12, 3, 0.12), 'wood', { at: [2.45, 1.5, -3] });
    return [15, 32, 26, 0, 0.8, 0, 30];
  },
};
const slab = (b: Batch, w: number, d: number): void => { b.add(box(w, 0.3, d, { bevel: 0.1 }), 'plaster', { at: [0, -0.15, 0], color: '#8d877c' }); };
SHOWS.roofs = (b) => {
  slab(b, 34, 22); const C: Cover[] = ['shingle', 'slate', 'scale', 'tile', 'barrel', 'thatch', 'turf', 'plank', 'metal'];
  C.forEach((c, i) => gableRoof(b, { at: [((i % 5) - 2) * 6.4, 1, i < 5 ? 4.5 : -2], w: 4, d: 3.4, rise: 1.9, cover: c, sag: 0.08, finial: i === 2 ? 'dragon' : i % 2 ? 'cross' : 'none', barge: i % 3 === 0 ? '#e8e0d0' : undefined }));
  gableRoof(b, { at: [12.8, 1, -2], w: 4, d: 3.4, rise: 1.9, cover: 'shingle', snow: 0.9 });
  coneRoof(b, { at: [-12, 0.6, -8], r: 1.4, h: 3.2 }); coneRoof(b, { at: [-7, 0.6, -8], r: 1.4, h: 3.6, sides: 8, cover: 'scale', finial: 'spear' }); coneRoof(b, { at: [-2, 0.6, -8], r: 1.4, h: 2.4, cover: 'metal', profile: [[1.7, -0.1], [2.0, 0.6], [1.5, 1.4], [0.5, 1.9], [0.15, 2.5], [0.03, 3.2]], sides: 12 });
  hipRoof(b, { at: [4, 0.8, -8], w: 4, d: 4, rise: 2, cover: 'tile', curve: 0.8, lift: 0.5, finial: 'ball', color: '#55625f' }); hipRoof(b, { at: [11, 0.8, -8], w: 4.5, d: 3, rise: 1.7, cover: 'slate' });
  return [0, 38, 44, 0, 0.5, -1.5, 30];
};
SHOWS.walls = (b) => {
  slab(b, 30, 16); const K: WallKind[] = ['plank', 'clap', 'log', 'timber', 'plaster', 'stone', 'brick', 'ashlar'];
  K.forEach((k, i) => b.at([((i % 4) - 1.5) * 6.4, 0, i < 4 ? 3.5 : -2.5], 0, () => {
    const os = [{ x: -1.1, y: 0.95, w: 0.9, h: 1.05, arch: k === 'stone' }, { x: 1, y: 0, w: 1, h: 1.95, arch: k === 'stone' || k === 'brick' }]; const masonry = ['stone', 'brick', 'ashlar'].includes(k);
    wall(b, { w: 4.6, h: 2.6, kind: k, gable: 1.7, openings: os }); window(b, { at: [-1.1, 0.95, 0], w: 0.9, h: 1.05, arch: os[0].arch, shutters: k === 'plaster' || k === 'timber' ? '#4f7a6a' : false, flowers: k === 'timber' || k === 'brick', surround: !masonry, light: i % 2 === 0, frame: k === 'plank' ? '#f1ece0' : undefined });
    door(b, { at: [1, 0, 0], w: 1, h: 1.95, arch: os[1].arch, glass: k === 'clap', style: k === 'clap' ? 'panel' : 'plank', surround: !masonry }); window(b, { at: [0, 2.95, k === 'log' ? 0 : 0.0], w: 0.55, h: 0.55, surround: true, round: k === 'plaster' });
  }));
  chimney(b, { at: [13, 0, 2], kind: 'stone' }); chimney(b, { at: [13, 0, 0], kind: 'brick', pots: 2, w: 0.9 }); chimney(b, { at: [13, 0, -2], kind: 'plaster' });
  return [0, 22, 30, 0, 1.6, 0, 32];
};
SHOWS.structures = (b) => {
  slab(b, 34, 22); const F: FenceKind[] = ['picket', 'rail', 'plank', 'wattle', 'skigard', 'rope', 'iron'];
  F.forEach((k, i) => fence(b, [[-15 + i * 4.4, 9.5], [-13 + i * 4.4, 9.2], [-11.4 + i * 4.4, 9.6]], { kind: k })); gate(b, { at: [14.6, 0, 6.5] });
  b.at([-11, 0.9, 4.5], 0, () => plankBridge(b, { len: 7, rise: 0.8 })); b.at([-2, 1.4, 4], 0, () => stoneBridge(b, { len: 7.5, w: 3, rise: 0.8, drop: 1.4 })); b.at([7, 1.6, 4.5], 0, () => ropeBridge(b, { len: 7 }));
  b.at([-11, 0.9, 0.2], 0, () => plankBridge(b, { len: 6, rise: 0.7, color: '#b5402c', w: 2 }));
  b.at([13, 1.2, -1], 0, () => jetty(b, { len: 6, depth: 1.2, water: -0.7, lantern: true }));
  const L: LanternKind[] = ['post', 'street', 'stone', 'candle']; L.forEach((k, i) => lantern(b, { at: [-4 + i * 1.6, 0, -0.6], kind: k })); lantern(b, { at: [3, 2.4, -0.6], kind: 'paper' }); lantern(b, { at: [4, 2.2, -0.6], kind: 'hang' });
  stairs(b, { at: [6, 0, 0.5], rise: 1.2, kind: 'stone', rail: false }); stairs(b, { at: [8.4, 0, 0.5], rise: 1.4, kind: 'wood', rail: true, railColor: '#ece6d8' }); railing(b, [5, 0, -3], [9, 0, -3], { kind: 'cross', color: '#ece6d8' });
  b.at([-12, 1.1, -4], 0, () => { deck(b, { w: 4, d: 3 }); stilts(b, { at: [0, -0.2, 0], w: 3.6, d: 2.6, depth: 0.9, waterline: -0.6 }); }); ladder(b, { at: [-9.4, 0, -3], lean: 0.2 });
  cobbles(b, [[-8, -4], [-4, -5], [0, -4]], { w: 2.6, edge: true }); stoneWall(b, [[-8, -7], [-3, -7.6], [1, -7]], { cap: true }); stoneWall(b, [[2, -7], [7, -7.6]], { ruin: 0.9, h: 1 });
  pillar(b, { at: [10, 0, -6], kind: 'fluted' }); pillar(b, { at: [12, 0, -6], broken: 0.6 }); pillar(b, { at: [14, 0, -6], kind: 'square' }); bunting(b, [9.9, 3, -5.6], [14, 3, -5.6]); bunting(b, [-4, 2.6, -2], [2, 2.6, -2], { kind: 'lanterns' });
  return [0, 30, 34, 0, 1, 0, 34];
};
