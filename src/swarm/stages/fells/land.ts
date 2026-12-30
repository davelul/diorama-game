/**
 * The Fells: where everything stands. Pure numbers, shared by the rules (def.ts) and the picture (art.ts and friends).
 * A plain on top of the mountain, with one big cairn in the middle and birch sticks that lead from it to eight different places, each route with a ribbon colour of its own.
 * North (−Z): the summit. North-east: the glacier with the cave. East: the red cabin. South-east: the frozen lake, sawn through at the front of the slab. South-west: birches, drifts and the boulder nobody has explained.
 * West: the round-up fence. North-west: the camp. The wind comes from the west (+X) and has shaped every drift.
 */
import { clamp01, fbm2, smax, smooth } from '@/core/math';
import { blots, type Blot } from '../kit/blots';
import { gridHeight } from '@/levels/helpers';
import type { Collider } from '@/levels/types';

type P2 = [number, number];
export const HALF = 56, BOUNDS = { type: 'rect', hx: HALF, hz: HALF, r: 8 } as const;
/** top of the lake's ice, how thick it is, and the floor of the lake below it */
export const ICE_Y = -0.75, ICE_THICK = 0.55, LAKE_BED = -3.6;
export const VARDE = { x: 0, z: -7, r: 1.25 }, SPAWN = { x: 0, z: 2 };
/** the picture's own places for the shrines */
export const PLACES = { summit: [3, -40], camp: [-35.5, -31.5], ring: [-40, -3], birches: [-32.5, 27.5], boathouse: [4.5, 32], cave: [32.5, -34], boulder: [-46, 45.5], sign: [47.5, -21.5], spring: [-14.5, 41.5], snowhole: [49, 17], stall: [37.5, 1.2], rowboat: [30.5, 45] } as const;

export const SUMMIT = { x: 3, z: -48, r: 1.5 };
/** tents: x, z, yaw of the door, size */
export const LAVVOS: [number, number, number, number][] = [[-45.8, -40, 0.75, 1.1], [-32.2, -43.4, 0.1, 1.0], [-47.2, -25.2, 1.35, 0.9]];
export const CAMPFIRE = { x: -39.5, z: -34.8 };
export const CABIN = { x: 43.5, z: -6.2, rot: 0, hx: 3.6, hz: 2.6 }, PRIVY = { x: 52.2, z: -10.8, rot: -0.35 };
export const BOATHOUSE = { x: -2.8, z: 36.2, rot: 1.3, hx: 1.9, hz: 2.7 }, ROWBOAT = { x: 25.6, z: 47.6, yaw: 1.9 }, HOLE = { x: 33.4, z: 30.5 };
export const BOULDER = { x: -49.6, z: 39.2, r: 3.0 }, SPRING = { x: -14.5, z: 46.8, r: 1.9 }, SNOWHOLE = { x: 51, z: 11.2 }, SIGN = { x: 45, z: -17.6 };
/** the front of the glacier: a straight diagonal, the mouth of the cave in the middle of it */
export const GLACIER = { a: [17, -56] as P2, b: [56, -23.5] as P2, n: [-0.6402, 0.7682] as P2, cave: 24.6, wide: 3.1, deep: 4.2 };
/** distance in front of the glacier's wall (negative = in the ice) and way along it from `a` */
export const glacier = (x: number, z: number): [number, number] => { const dx = x - GLACIER.a[0], dz = z - GLACIER.a[1]; return [dx * GLACIER.n[0] + dz * GLACIER.n[1], dx * GLACIER.n[1] - dz * GLACIER.n[0]]; };
export const onGlacier = (s: number, d: number): P2 => [GLACIER.a[0] + s * GLACIER.n[1] + d * GLACIER.n[0], GLACIER.a[1] - s * GLACIER.n[0] + d * GLACIER.n[1]];

/** signed distance to the lake's shore, positive on the ice */
const LAKE: [number, number, number, number, number][] = [[29, 38, 21, 15.5, -0.12], [18, 50, 15, 13, 0.1], [40, 30, 11, 10, 0.4]];
export const lakeD = (x: number, z: number): number => {
  let d = -99; for (const [cx, cz, rx, rz, a] of LAKE) { const c = Math.cos(a), s = Math.sin(a), u = ((x - cx) * c + (z - cz) * s) / rx, v = (-(x - cx) * s + (z - cz) * c) / rz, l = Math.hypot(u, v); d = smax(d, (1 - l) * Math.min(rx, rz), 3); }
  return d + 1.5 * fbm2(x * 0.09 + 7, z * 0.09, 2);
};

/** wind-carved drifts: x, z, length along the wind, width, height, turn. Long back toward the wind, a steep crisp front, horns that run ahead */
export const DRIFTS: [number, number, number, number, number, number][] = [
  [-25, 36, 17, 8.5, 1.25, 0.12], [-40, 16.4, 16, 8, 1.15, -0.1], [-50, 25.6, 10, 6, 0.9, 0.05], [-18.6, 22, 13, 5.6, 0.85, 0.16], [-7, 27, 12, 5, 0.75, 0.02], [-42, 34.5, 9, 5, 0.8, 0.2],
  [22, -41, 14, 6, 0.9, -0.15], [-17, -36.5, 16, 7, 1.05, 0.1], [-51, -13.4, 9, 6, 0.9, 0], [24.6, 5.2, 13, 5, 0.7, 0.12], [29, -17.6, 15, 6.4, 0.95, -0.1], [-26.6, -18.6, 13, 5.6, 0.75, 0.14], [52, -1, 6, 5, 0.7, 0.05], [-5, 50.5, 11, 5, 0.85, -0.06], [-14, -48.6, 13, 6, 0.95, 0.04], [47, 28, 9, 5, 0.65, 0.1], [2, -24.4, 13, 5, 0.65, -0.08], [-31, -8, 9, 4, 0.5, 0.1],
];
const drift = (x: number, z: number): number => {
  let h = 0; for (const [cx, cz, L, W, H, a] of DRIFTS) {
    const dx = x - cx, dz = z - cz; if (Math.abs(dx) > L + 2 || Math.abs(dz) > L + 2) continue; const c = Math.cos(a), s = Math.sin(a), u = (dx * c + dz * s) / L, v = (-dx * s + dz * c) / W; if (Math.abs(v) >= 1) continue;
    const brow = 0.26 + 0.34 * v * v, side = 1 - smooth(0.35, 1, Math.abs(v)), k = u < brow ? smooth(-0.62, brow, u) : smooth(brow + 0.2, brow, u); h = Math.max(h, H * k * side);
  } return h;
};
const hump = (x: number, z: number, cx: number, cz: number, r: number, h: number): number => h * smooth(r, r * 0.22, Math.hypot(x - cx, z - cz));
const lie = (x: number, z: number): number => {
  const far = Math.hypot(x - VARDE.x, z - 1), [gd] = glacier(x, z);
  return 0.55 * smooth(13, 34, far) * fbm2(x * 0.05 + 11, z * 0.05 + 4, 2) + hump(x, z, SUMMIT.x, SUMMIT.z, 23, 3.1) + hump(x, z, SUMMIT.x - 1, SUMMIT.z - 4, 10, 0.9) + hump(x, z, -41, -37, 20, 0.7) + hump(x, z, BOULDER.x, BOULDER.z, 15, 1.2) + hump(x, z, 52, -4, 16, 0.6) + 0.5 * smooth(4, -2, gd);
};
/** level ground: x, z, radius, how soft it ends */
const FLAT: [number, number, number, number][] = [[0, -3, 9, 6], [SUMMIT.x, SUMMIT.z, 3, 3], [CAMPFIRE.x, CAMPFIRE.z, 3, 3], ...LAVVOS.map(([x, z, , k]): [number, number, number, number] => [x, z, 3.1 * k, 2.5]), [CABIN.x, CABIN.z, 5.2, 4], [PRIVY.x, PRIVY.z, 1.6, 2], [BOATHOUSE.x, BOATHOUSE.z, 3.4, 2.4], [SPRING.x, SPRING.z - 1, 3, 2.4], [SNOWHOLE.x, SNOWHOLE.z, 2.6, 2.4], ...Object.entries(PLACES).filter(([k]) => k !== 'rowboat').map(([, [x, z]]): [number, number, number, number] => [x, z, 3.7, 3])];
const FLATS = FLAT.map(([x, z, r, f]) => ({ x, z, r, f, h: lie(x, z) }));
/** the ground as it is seen: snow and, under the ice, the floor of the lake */
export const ground = gridHeight((x, z) => {
  let h = lie(x, z), w = 1; for (const q of FLATS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + q.f) { const k = smooth(q.r + q.f, q.r, d); h += (q.h - h) * k; w = Math.min(w, 1 - k); } }
  h += drift(x, z) * w; const l = lakeD(x, z);
  if (l > -7) { const bank = ICE_Y + 0.1 + 0.055 * l * l * (l < 0 ? 1 : 0); if (l < 0) h = Math.min(h, bank + (h - bank) * smooth(0, -7, l)); else h = Math.max(LAKE_BED + 0.35 * fbm2(x * 0.12, z * 0.12, 2), ICE_Y + 0.1 - 0.2 * l - 0.11 * l * l); }
  { const d = Math.hypot(x - SPRING.x, z - SPRING.z); if (d < SPRING.r + 0.9) h -= 0.75 * smooth(SPRING.r + 0.7, SPRING.r - 0.7, d); }
  return h;
}, HALF, HALF, 0.25);
/** what feet stand on: the ice carries */
export const height = (x: number, z: number): number => Math.max(ground(x, z), lakeD(x, z) > -1 ? ICE_Y : -99);
export const SPRING_Y = ground(SPRING.x, SPRING.z + SPRING.r + 1) - 0.16;

/** where people go up here. The sticks (with a ribbon in the colour of where they lead) mark the way; only some of it is trodden, and the wind has taken pieces of that. Everything meets east and west of the middle, never in it. */
export const ROUTES: { to: string; color: string; pts: P2[] }[] = [
  { to: 'stall', color: '#e8452e', pts: [[11, 1], [17.6, -3.4], [25, -1], [30, -3], [34.6, 0.6]] },
  { to: 'summit', color: '#f2ece0', pts: [[11, 1], [14.4, -7.6], [9.6, -16], [11, -25.6], [6.4, -32], [3.6, -36.4]] },
  { to: 'cave', color: '#4fd8e0', pts: [[13, -22.6], [20, -22.4], [25.4, -28.6], [30, -31.4]] },
  { to: 'rowboat', color: '#6fa0ff', pts: [[11, 1], [15.4, 9.6], [14.2, 18], [20.6, 24.4], [21.6, 33.6], [27.4, 41]] },
  { to: 'boathouse', color: '#9adf6a', pts: [[-1.6, 7.8], [-3.4, 15], [2.4, 21.4], [4.2, 28.6]] },
  { to: 'ring', color: '#c88aff', pts: [[-12.6, 6], [-19.6, 2.8], [-24.6, -3.4], [-31, -1.6], [-36.4, -3.2]] },
  { to: 'camp', color: '#ff8fb0', pts: [[-19.6, 2.8], [-16.4, -7.6], [-21.4, -14.6], [-20, -22], [-27.4, -25], [-32.2, -29.6]] },
  { to: 'birches', color: '#ffb03a', pts: [[-12.6, 6], [-15.4, 13.4], [-22.6, 16.4], [-24.6, 22.4], [-29.4, 25.4]] },
];
/** what is trodden: one long wandering way from the cabin past the middle to the fence, two that leave it, and shorter ones between neighbours */
export const TRAILS: P2[][] = [
  [[37, 1.6], [30, -3], [25, -1], [17.6, -3.4], [11, 1], [5.4, 7.6], [-1.6, 7.8], [-7, 4.4], [-12.6, 6], [-19.6, 2.8], [-24.6, -3.4], [-31, -1.6], [-37, -3.2]],
  [[11, 1], [14.4, -7.6], [9.6, -16], [11, -25.6], [6.4, -32], [3.6, -37.4]], [[-12.6, 6], [-15.4, 13.4], [-22.6, 16.4], [-24.6, 22.4], [-30.4, 26]],
  [[37.5, 4.6], [41, 10], [46, 15.4]], [[41, -1], [47.6, -4], [51, -7.6]], [[44, -9.8], [45.4, -14], [47, -18.4]], [[-36, -27], [-37, -16], [-39.4, -7.4]], [[-33.4, 31.2], [-39, 38], [-43.6, 43]], [[1.2, 34], [-5, 39.6], [-11.4, 41.4]],
];
/** where the herd has gone: a broad stream of hooves from the fence round the south of the plain and up past the cabin */
export const HERD: P2[] = [[-31, 9], [-24, 13.4], [-12, 18.6], [-1, 17], [9, 20.6], [20, 14.6], [31, 17.6], [39, 25], [52, 24]];
/** ground the wind has swept bare, all heather, crowberry and pale lichen: x, z, length along the wind, width, turn */
export const BARE: Blot[] = [[-10, -30.6, 14, 4.6, 0.16], [-25, -24, 5.4, 2.2, 0.2], [6.4, -36.4, 4.4, 1.7, 0.1], [30, 12.4, 12, 4.4, -0.1], [41.6, 17.4, 4.6, 1.9, 0], [33, -12.6, 5.6, 2.1, 0.2], [-26, 34.6, 12, 5, 0.28], [-41.6, 28.4, 5.2, 2.1, 0.1], [-12.4, 45.4, 4.4, 1.8, 0.1], [-50, 9, 7.4, 6.4, 0], [-37.4, 16.6, 4.2, 1.7, 0.1], [-47, -51, 10, 4.6, 0.1], [16, -51.6, 7, 3.2, 0.1], [54, 2, 4.6, 6.4, 0], [-17.6, -8.4, 4.6, 1.7, 0.2]];
/** blue ice, where water ran and froze */
export const SHEETS: Blot[] = [[-35, -14, 8.4, 3.4, 0.35], [-27.6, -9.4, 3.6, 1.5, 0.3], [18.6, -32.6, 7.4, 4, 0.5], [-3.6, 34.4, 7, 2.9, 0.9], [-7.4, 28.6, 2.6, 1.3, 0.5], [9.4, 15.4, 4.4, 2.0, 0.3], [47, -4.6, 3.4, 5.4, 0.1], [-47, 40, 5.6, 2.6, -0.4]];
export const bare = blots(BARE, 3, { ragged: 0.85, along: 0.10, across: 0.32, gaps: 0.36 }), sheetIce = blots(SHEETS, 17, { ragged: 0.6, along: 0.18, across: 0.4 });
/** round the bare ground the snow lies thin, with heather through it */
export const thin = (x: number, z: number): number => bare(x, z) + 0.26 + 0.5 * fbm2(x * 0.3 + 9, z * 0.8 + 2, 2), heath = (x: number, z: number): boolean => { const b = bare(x, z); return b > 0 || (b > -0.26 && fbm2(x * 0.8 + 7, z * 1.9 + 3, 2) > 0.2); };
/** where lichen has the upper hand */
export const lichen = (x: number, z: number): number => Math.min(bare(x, z) - 0.24, 0.9 * fbm2(x * 0.13 + 31, z * 0.36 + 5, 2) + 0.12);

/** birches: x, z, size. They are small up here and stand together */
export const BIRCHES: [number, number, number][] = [[-37.8, 22.4, 1.0], [-27.6, 32.8, 0.92], [-38.6, 29.4, 0.86], [-30.6, 20, 0.8], [-52.6, 28.6, 1.0], [-52.4, 12.2, 0.9], [-44.6, 26, 0.94], [-34.4, 50.6, 0.96], [-24.6, 48.4, 0.86], [-53, 51.4, 0.8], [-52.4, -46.6, 0.84], [-25, -50.6, 0.9], [-9, 53, 0.8], [53, 33.4, 0.9], [52.4, 44, 0.8]];
/** boulders: x, z, size, turn */
export const ROCKS: [number, number, number, number][] = [[-19.5, -9.8, 1.0, 0.4], [18.6, 4.4, 0.9, 1.3], [13.5, -30.5, 1.25, 2.2], [-10.8, -41.6, 1.4, 0.7], [-13, 16.6, 1.0, 3.1], [29.6, -10.4, 1.1, 2.4], [-19.6, -28, 0.9, 5.2], [-30.4, 14.2, 0.8, 1.9], [22, 18.4, 1.0, 0.2], [-52, -33.8, 1.3, 1.1], [54, 24.4, 1.2, 4], [-4.6, -31, 0.9, 5.6], [17.6, -47, 1.2, 1.6], [-20, 52.4, 1.1, 2.7], [35.5, 12.5, 1.15, 3.6]];
/** small cairns where a route bends */
export const CAIRNS: [number, number, number][] = [[-5.8, -21, 0.9], [16.6, -14.4, 0.85], [16.4, -6.2, 0.8], [6, 10.6, 0.85], [-12.6, 4.2, 0.85], [-12.4, -8.2, 0.8], [-11.6, -21, 0.85], [24, -28.4, 0.95], [-31.6, -20.6, 0.9]];
/** the round-up fence, straight pieces with gaps to run through: from, to */
export const FENCES: [number, number, number, number][] = [
  [-46.6, -11.2, -40.4, -13], [-36.4, -12.6, -31.6, -9.4], [-31.2, 2.6, -35.4, 6.2], [-39.4, 7.4, -45.8, 6], [-49.6, 2.8, -51, -3.4],
  [-27.4, -10.6, -21.6, -13.8], [-27.2, 3.6, -21.8, 7.6],
];
/** reindeer: x, z, yaw, 0 grazing 1 looking 2 lying */
export const DEER: [number, number, number, number][] = [[-46.4, -5.6, 0.9, 0], [-44, 0.6, 2.2, 1], [-34.4, -0.8, 4.2, 0], [-24.4, 10.8, 5.4, 0], [-28.6, -16.2, 1.1, 1], [-46.8, 11.4, 0.3, 2], [-52.4, -20.4, 1.9, 0]];

const line = ([ax, az, bx, bz]: [number, number, number, number], t: number): Collider => ({ c: [(ax + bx) / 2, (az + bz) / 2], h: [Math.hypot(bx - ax, bz - az) / 2 + 0.1, t], rot: Math.atan2(-(bz - az), bx - ax) });
export const COLLIDERS: Collider[] = [
  { c: [VARDE.x, VARDE.z], r: VARDE.r }, { c: [SUMMIT.x, SUMMIT.z], r: SUMMIT.r + 0.2 }, ...LAVVOS.map(([x, z, , k]): Collider => ({ c: [x, z], r: 2.55 * k })), { c: [CAMPFIRE.x, CAMPFIRE.z], r: 1.0 },
  { c: [CABIN.x, CABIN.z], h: [CABIN.hx, CABIN.hz], rot: CABIN.rot }, { c: [PRIVY.x, PRIVY.z], r: 1.0 }, { c: [BOATHOUSE.x, BOATHOUSE.z], h: [BOATHOUSE.hx, BOATHOUSE.hz], rot: BOATHOUSE.rot }, { c: [ROWBOAT.x, ROWBOAT.z], h: [0.8, 1.9], rot: ROWBOAT.yaw }, { c: [BOULDER.x, BOULDER.z], r: BOULDER.r }, { c: [SPRING.x, SPRING.z], r: SPRING.r }, { c: [SNOWHOLE.x, SNOWHOLE.z], r: 2.4 }, { c: [SIGN.x, SIGN.z], r: 0.35 },
  (() => { const [x, z] = onGlacier(25.4, -10); return { c: [x, z], h: [31, 10], rot: Math.atan2(-GLACIER.n[0], GLACIER.n[1]) * -1 } as Collider; })(),
  ...FENCES.map((f) => line(f, 0.28)), ...BIRCHES.map(([x, z, k]): Collider => ({ c: [x, z], r: 0.42 * k })), ...ROCKS.map(([x, z, k]): Collider => ({ c: [x, z], r: 1.0 * k })), ...CAIRNS.map(([x, z, k]): Collider => ({ c: [x, z], r: 0.62 * k })), ...DEER.map(([x, z]): Collider => ({ c: [x, z], r: 0.6 })),
];
/** 0..1 how much wind-packed, how much bare: used by the paint */
export const calm = (x: number, z: number): number => 1 - smooth(14, 26, Math.hypot(x, z + 2));
export const at3 = (x: number, z: number, y = 0): [number, number, number] => [x, height(x, z) + y, z];
export const deep = (x: number, z: number): number => clamp01((ICE_Y - ground(x, z)) / 2.6);
