/** Scenes for the kit lab. Each fills the batch and returns a default camera [yaw, pitch, dist, x, y, z, fov]. */
import { balcony, house, tower, porch, fence, gate, stairs, deck, stilts, jetty, ladder, plankBridge, stoneBridge, ropeBridge, cobbles, stoneWall, lantern, bunting, pillar, railing, type FenceKind, type LanternKind, wall, window, door, chimney, type WallKind, gableRoof, hipRoof, coneRoof, type Cover, Batch, box, lathe, log, rope, chain, stone, extrude, hexa, coil, ring, prism, tube, beam, sheet, type V2 } from '@/kit';
import * as P from '@/kit/props';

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
SHOWS.houses = (b) => {
  slab(b, 34, 24);
  house(b, { at: [-10.5, 0, 5], w: 5, d: 4, h: 2.4, kind: 'plank', color: '#943a2c', stilts: 1.1, roof: { cover: 'slate' }, front: { door: { x: 1.4, glass: true, color: '#2f5a55', step: false }, windows: [{ x: -1.3, flowers: true }] }, chimney: { kind: 'brick' }, dormers: [{ x: -1 }] });
  house(b, { at: [-2.5, 0, 5], rot: 0.1, w: 5.4, d: 4.2, h: 2.2, kind: 'stone', roof: { cover: 'turf', rise: 1.9 }, front: { door: { arch: true, color: '#4a6d7c' }, windows: 2 }, chimney: { x: 1.9 } });
  house(b, { at: [5.6, 0, 5], rot: -0.1, w: 4.4, d: 4, h: 2.4, kind: 'plaster', color: '#e6d6b8', upper: { kind: 'timber', h: 2.2 }, ridge: 'z', roof: { cover: 'tile', rise: 2.9 }, window: { shutters: '#4f6b58' }, chimney: { kind: 'brick', pots: 2, w: 0.9 } });
  tower(b, { at: [12, 0, 4.6], r: 1.7, h: 6.4 });
  house(b, { at: [-10.5, 0, -5], w: 5.4, d: 4.4, h: 2.5, kind: 'log', roof: { cover: 'thatch', rise: 2.8, curve: 0.15 }, trim: '#6b4e35' });
  house(b, { at: [-2.4, 0, -5], w: 6, d: 4.4, h: 2.7, kind: 'clap', color: '#dfe3da', roof: { cover: 'shingle', rise: 2.4 }, front: { door: { style: 'panel', color: '#8a3b32' }, windows: 2 }, dormers: [{ x: -1.6 }, { x: 1.6 }], foundation: 0.4 }); porch(b, { at: [-2.4, 0, -2.75], w: 5.6, y: 0.4, cover: 'shingle', top: 3 });
  house(b, { at: [5.8, 0, -5], w: 5, d: 5, h: 2.6, kind: 'brick', roof: { hip: true, cover: 'slate', rise: 2.3, ridgeLen: 1.4 }, front: { door: true, windows: 2 } }); tower(b, { at: [12.6, 0, -5], r: 1.8, h: 5, battlements: true, roof: false, size: 0.5 });
  return [0, 32, 36, 0, 1.6, 0, 34];
};
SHOWS.props = (b) => {
  slab(b, 24, 18); let i = 0; const at = (sp = 0): [number, number, number] => { const c = i % 9, r = Math.floor(i / 9); i += 1 + sp; return [-10 + c * 2.5, 0, 7 - r * 2.7]; };
  P.barrel(b, { at: at() }); P.barrel(b, { at: at(), open: true, fill: 'apples' }); P.crate(b, { at: at() }); P.crate(b, { at: at(), open: true, fill: 'cabbage' }); P.crate(b, { at: at(), open: true, fill: 'bottles' }); P.sack(b, { at: at() }); P.sack(b, { at: at(), open: 'grain' }); P.bucket(b, { at: at() }); P.pot(b, { at: at(), plant: '#d8443c' });
  P.firewood(b, { at: at(), roof: 'shingle' }); P.choppingBlock(b, { at: at() }); P.wheel(b, { at: [at()[0], 0.45, 4.3] }); P.cart(b, { at: at(1), load: 'hay' }); P.well(b, { at: at() }); P.bench(b, { at: at() }); P.table(b, { at: at(), cloth: '#e8dcc4' }); P.stool(b, { at: at() });
  P.stall(b, { at: at(), goods: 'fruit' }); P.stall(b, { at: at(), goods: 'cloth', color: '#3f6f7a' }); P.haystack(b, { at: at() }); P.sign(b, { at: at(), kind: 'post', icon: 'mug' }); P.sign(b, { at: at(), kind: 'arrow' }); P.bell(b, { at: at(), kind: 'frame', ring: true }); P.anchor(b, { at: at(), chain: true }); P.net(b, { at: at(), heap: 0.55 }); P.trap(b, { at: at() });
  P.rowboat(b, { at: [-8.6, 0.12, -1.1], rot: 0.3 }); i += 2; P.rowboat(b, { at: [-5, 0, -1.1], upturned: true, color: '#3f6b78', rot: -0.3 }); P.net(b, { at: [-2.4, 0, -1.1] }); i += 1; P.laundry(b, [0, 1.6, -1.1], [3.6, 1.6, -1.1], { poles: true }); P.flag(b, { at: [5, 0, -1.1], pattern: 'cross' }); P.flag(b, { at: [7.4, 0, -1.1], kind: 'pennant', color: '#d9a441' }); P.flag(b, { at: [9.6, 1.8, -1.1], kind: 'banner', icon: 'star', color: '#35506e' });
  P.statue(b, { at: [-10, 0, -4], kind: 'toad' }); P.statue(b, { at: [-7.6, 0, -4], kind: 'cat' }); P.statue(b, { at: [-5.2, 0, -4], kind: 'bear' }); P.statue(b, { at: [-2.8, 0, -4], kind: 'obelisk' }); (['spade', 'rake', 'broom', 'fork', 'oar', 'pick'] as const).forEach((k, q) => P.tool(b, { at: [-1.2 + q * 0.5, 0, -4], kind: k })); P.vane(b, { at: [3, 0.6, -4], s: 0.9 }); P.shrub(b, { at: [4.4, 0, -4], r: 0.45, blossom: '#e8b23a' }); P.clutter(b, { at: [6.6, 0, -4] }); P.clutter(b, { at: [9.4, 0, -4], kind: 'farm' });
  P.cart(b, { at: [-8, 0, -6.6], load: 'cabbage', canopy: '#4f7f86', wheelColor: '#a8483a' }); P.pot(b, { at: [-4.6, 0, -6.6], kind: 'urn', h: 0.8 }); P.pot(b, { at: [-3.4, 0, -6.6], kind: 'jar', surface: 'terracotta.glazed', color: '#3f7f83', h: 0.7 }); P.bench(b, { at: [-1.2, 0, -6.6], kind: 'stone' }); P.bench(b, { at: [1, 0, -6.6], kind: 'log' }); P.table(b, { at: [3.2, 0, -6.6], round: true, w: 1 }); P.clutter(b, { at: [6, 0, -6.6], kind: 'market' });
  return [0, 36, 30, 0, 0.5, 0, 34];
};
SHOWS.critters = (b) => {
  slab(b, 16, 10); (['gull', 'crow', 'pigeon', 'swallow', 'crane', 'parrot'] as const).forEach((k, i) => P.bird(b, { at: [-6 + i * 1.1, 0, 3], kind: k })); P.cat(b, { at: [1, 0, 3], color: '#c9803e' }); P.cat(b, { at: [2, 0, 3], pose: 'sleep', color: '#8d8780' }); (['snail', 'frog', 'hedgehog'] as const).forEach((k, i) => P.smallfry(b, { at: [3.2 + i * 0.7, 0, 3], kind: k }));
  P.wanderers(b, { at: [-4.5, 0, 0], kind: 'hen' }); P.wanderers(b, { at: [0, 0, 0], kind: 'sheep', n: 3 }); P.wanderers(b, { at: [4.5, 0, 0], kind: 'duck' }); P.shoal(b, { at: [-4, 1, -3], r: 1.4 }); P.butterflies(b, { at: [0, 0.7, 2.2] }); P.flock(b, { at: [2, 3.6, -2.5], r: 3.5, dy: 1.2 }); P.flock(b, { at: [-3, 3.6, -3], r: 2.5, kind: 'crow', n: 3 });
  return [0, 22, 18, 0, 1, 0, 34];
};
SHOWS.misc = (b) => {
  slab(b, 24, 10); wall(b, { at: [-7, 0, 0], w: 7, h: 4.4, kind: 'plaster', color: '#d9c9a8', openings: [{ x: -2, y: 0.7, w: 1.9, h: 1.5 }, { x: 0.4, y: 0, w: 1.4, h: 2.1, arch: true }, { x: 2.3, y: 1, w: 0.9, h: 1.6, arch: true }] }); window(b, { at: [-9, 0.7, 0], w: 1.9, h: 1.5, panes: [4, 2], style: 'shop', light: true }); door(b, { at: [-6.6, 0, 0], w: 1.4, h: 2.1, arch: true, style: 'double' }); window(b, { at: [-4.7, 1, 0], w: 0.9, h: 1.6, arch: true, style: 'church' });
  balcony(b, { at: [-6.6, 3, 0], w: 2.4, color: '#ece6d8' }); P.sign(b, { at: [-7.8, 2.6, 0], icon: 'bread' }); lantern(b, { at: [-5.6, 2.2, 0], kind: 'wall' }); P.awning(b, { at: [-9, 2.75, 0], w: 2.3, d: 1 }); P.bottle(b, { at: [-2.4, 0, 1], h: 0.8 }); P.bottle(b, { at: [-1.9, 0, 1.2], h: 0.7, color: '#8a4a22' }); b.add(lathe([[0.3, 0], [0.42, 0.1], [0.42, 0.7], [0.3, 0.85]], 24), 'matte', { bucket: 'glass', color: '#bfe0d8', at: [-1, 0, 1] }); P.cabbage(b, { at: [-1, 0.05, 1], r: 0.2 });
  P.laundry(b, [0.6, 1.6, 0], [4.6, 1.6, 0], { poles: true }); P.rowboat(b, { at: [2.4, 0.05, 2.6], rot: 0.2 }); P.cat(b, { at: [5.4, 0, 1.6], scale: 1.6 }); P.cat(b, { at: [6.6, 0, 1.6], scale: 1.6, pose: 'sleep' }); P.bird(b, { at: [7.6, 0, 1.6], scale: 1.5 }); P.wanderers(b, { at: [8.6, 0, 2], kind: 'sheep', n: 1, r: 0.6 });
  hipRoof(b, { at: [8, 1.6, -2], w: 4, d: 4, rise: 1.8, curve: 0.7, lift: 0.5, cover: 'barrel', color: '#4f5d58', finial: 'ball', snow: 0.5 }); return [0, 20, 20, 0, 1, 0, 34];
};
