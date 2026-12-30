/**
 * The Meadow: where everything stands. Pure numbers, shared by the rules (def.ts) and the picture (art.ts and friends).
 * North (−Z) is up the hill: red barn, birches, dance floor. South (+Z) the sea. The brook comes down on the right. In the middle the maypole on mown grass, and nothing that could hide a beetle.
 */
import { clamp, fbm2, smooth } from '@/core/math';
import { gridHeight } from '@/levels/helpers';
import type { Collider, PathDef } from '@/levels/types';
import { Path } from '@/sim/path';
import type { P2 } from '@/sim/path';

export const HALF = 56, WATER_Y = 0;
/** a smooth curve through [at, value] pairs, sorted; flat beyond the ends */
const curve = (p: [number, number][]) => (t: number): number => {
  if (t <= p[0][0]) return p[0][1]; const n = p.length; if (t >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (p[i + 1][0] < t) i++;
  const a = p[i], b = p[i + 1], m = (k: number): number => (k <= 0 || k >= n - 1 ? 0 : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0])), h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * m(i + 1);
};
/** z of the waterline at x: a long beach, a bay on the right where the reeds are */
export const shoreZ = curve([[-62, 47], [-50, 45.6], [-38, 44.2], [-24, 46], [-9, 44], [5, 42.4], [18, 42], [30, 38], [39, 31.5], [47, 25], [56, 19.5], [62, 17]]);
/** x of the middle of the brook at z */
export const brookX = curve([[-62, 20], [-50, 20.8], [-40, 25], [-31, 25.6], [-22, 22.2], [-12, 24], [-2, 21.6], [8, 22], [17, 26], [26, 30], [36, 31.4], [46, 31.6]]);
export const BROOK_HALF = 1.35;
const inland = (x: number, z: number): number => { const e = 1, s = (shoreZ(x + e) - shoreZ(x - e)) / (2 * e); return (shoreZ(x) - z) / Math.sqrt(1 + s * s); };
const rise = curve([[-34, -3.5], [-14, -3.0], [-6, -1.35], [0, 0], [5, 0.62], [10, 1.05], [18, 1.42], [40, 2.0], [70, 3.1], [104, 4.7]]);
const hump = (x: number, z: number, cx: number, cz: number, r: number, h: number): number => h * smooth(r, r * 0.25, Math.hypot(x - cx, z - cz));

export const POLE = { x: 0, z: -5 }, SPAWN = { x: 0, z: 3 };
export const BARN = { x: -37, z: -47.4, hx: 6.6, hz: 4.6, rot: 0 }, DANCE = { x: 42, z: -37.5, r: 5.6, up: 0.3 }, STAGE = { x: 42, z: -46.4, hx: 3.2, hz: 1.7 }, MOUND = { x: 45, z: -4, r: 4.4, h: 1.5 };
export const FIRE = { x: 8, z: 36.6, r: 2.1 }, BOATHOUSE = { x: -49.6, z: 41.2, hx: 2.9, hz: 4.2 }, OAK = { x: 52.2, z: -16.5 }, JETTY = { x: -26.5, z: 44.6, len: 7.4 }, ROWBOAT = { x: 42.6, z: 31.6, yaw: 0.9 };
export const TABLES: [number, number, number][] = [[-9.6, -13.2, 0.55], [10.8, -11.6, -0.5]];
/** plank bridge on the way to the dance floor: along X */
export const BRIDGE = { x: 24.4, z: -26.6, half: 2.9, w: 2.9, rot: 0.12, up: 0.42 };
/** the picture's own places for the shrines and the calm circle each of them needs */
export const PLACES = { barn: [-30, -33], glade: [4, -41], dance: [42, -37.5], hay: [-38, 21], bay: [38.5, 17], mound: [45, -4], orchard: [-50, -29], scales: [-13, -37], well: [-44, -5], spring: [20.5, 30.5], stall: [-14, 36.5], reeds: [51.6, 12.6] } as const;
const FLAT: [number, number, number, number][] = [[POLE.x, POLE.z, 7.5, 5], [BARN.x, -45, 8.5, 5], [DANCE.x, DANCE.z, 6.6, 4], [STAGE.x, STAGE.z, 3.6, 3], [FIRE.x, FIRE.z, 3, 2.5], [BOATHOUSE.x, 39, 3.6, 3], ...Object.values(PLACES).filter((p) => p !== PLACES.dance && p !== PLACES.mound).map(([x, z]): [number, number, number, number] => [x, z, 3.7, 3])];

const lie = (x: number, z: number): number => {
  const d = inland(x, z), far = Math.hypot(x - POLE.x, z - POLE.z), k = smooth(3, 14, d);
  return rise(d) + hump(x, z, BARN.x, -46, 20, 0.9) + hump(x, z, 4, -52, 22, 1.1) + hump(x, z, -46, 16, 16, 0.5) + k * smooth(12, 34, far) * fbm2(x * 0.055 + 3, z * 0.055, 3) * 1.1 + (1 - k) * fbm2(x * 0.2, z * 0.2, 2) * 0.12 + smooth(0, -10, d) * hump(x, z, 21, 52, 3.4, 3.3);
};
const FLATS = FLAT.map(([x, z, r, f]) => ({ x, z, r, f, h: lie(x, z) }));
const bed = (z: number): number => { const x = brookX(z); return Math.min(lie(x, z), lie(x, z - 3), lie(x, z - 6)) - 0.62; };
const solid = gridHeight((x, z) => {
  let h = lie(x, z); for (const q of FLATS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + q.f) h += (q.h - h) * smooth(q.r + q.f, q.r, d); }
  { const d = Math.hypot(x - MOUND.x, z - MOUND.z), e = Math.max(d - MOUND.r, 0); if (e < 4.6) h = Math.max(h, lie(MOUND.x, MOUND.z) + MOUND.h - 0.5 * MOUND.h * (1 - Math.cos(Math.min(1, e / 4.6) * Math.PI))); }
  const s = (brookX(z + 0.5) - brookX(z - 0.5)), u = Math.abs(x - brookX(z)) / Math.sqrt(1 + s * s); if (u < BROOK_HALF + 2.2) { const b = bed(z); if (b < h) h += (b - h) * smooth(BROOK_HALF + 2.1, BROOK_HALF - 0.35, u); } return h;
}, HALF, HALF, 0.25);
/** the ground as it is seen: without bridge, deck and stepping stones */
export const ground = solid;
/** water of the brook at z */
export const brookY = (z: number): number => Math.max(bed(z) + 0.32, WATER_Y + 0.02);
export const STONES: [number, number, number][] = [-1.7, -0.55, 0.62, 1.75].map((o, i): [number, number, number] => [brookX(-0.4 + i * 0.25) + o, -0.4 + (i % 2 ? 0.35 : -0.25), 0.56 + (i % 3) * 0.06]);
const bridgeEnds = (): [number, number] => { const c = Math.cos(BRIDGE.rot), s = Math.sin(BRIDGE.rot); return [ground(BRIDGE.x - c * BRIDGE.half, BRIDGE.z + s * BRIDGE.half), ground(BRIDGE.x + c * BRIDGE.half, BRIDGE.z - s * BRIDGE.half)]; }; const [bl, br] = bridgeEnds();
export const BRIDGE_Y = (bl + br) / 2 + 0.06;
/** what feet stand on */
export function height(x: number, z: number): number {
  let h = ground(x, z);
  const dx = x - DANCE.x, dz = z - DANCE.z; if (Math.abs(dx) < 6 && Math.abs(dz) < 6) { const d = Math.max(Math.abs(dx), Math.abs(dz), (Math.abs(dx) + Math.abs(dz)) * 0.7071); h = Math.max(h, ground(DANCE.x, DANCE.z) + DANCE.up * smooth(DANCE.r + 0.35, DANCE.r - 0.1, d)); }
  const bx = x - BRIDGE.x, bz = z - BRIDGE.z; if (Math.abs(bx) < 4.5 && Math.abs(bz) < 3) { const c = Math.cos(BRIDGE.rot), s = Math.sin(BRIDGE.rot), u = bx * c - bz * s, v = bx * s + bz * c; if (Math.abs(v) < BRIDGE.w / 2 && Math.abs(u) < BRIDGE.half + 0.4) h = Math.max(h, BRIDGE_Y + BRIDGE.up * (1 - (u / BRIDGE.half) ** 2) * smooth(BRIDGE.half + 0.4, BRIDGE.half - 0.2, Math.abs(u))); }
  if (Math.abs(x - 21.7) < 3.6 && Math.abs(z + 0.4) < 1.6) for (const [sx, sz, r] of STONES) { const d = Math.hypot(x - sx, z - sz); if (d < r + 0.15) h = Math.max(h, brookY(sz) + 0.13 * smooth(r + 0.15, r - 0.1, d)); }
  return h;
}
/** wading is allowed, swimming is not */
export const blocked = (x: number, z: number): boolean => z > 14 && ground(x, z) < WATER_Y - 0.45;

/** trodden in the grass: they all begin at the maypole and end at something */
/** Three ways, none of them straight and none of them through the maypole: from the barn to the fire, over the bridge to the dance, over the stepping stones to the mound. The rest are what is left when feet turn off. */
export const TRAILS: PathDef[] = ([
  [[-34, -41], [-31, -36.5], [-25, -29], [-19.4, -22.6], [-16.2, -13], [-13.8, -3.4], [-10.4, 5], [-3.8, 12.4], [0.6, 21.4], [4.6, 32]],
  [[-18, -19.4], [-10.4, -21.2], [-1, -21.4], [8, -20.2], [15.6, -23.4], [21.4, -26.4], [27, -27], [38, -31.4]],
  [[-3.2, 13], [4.6, 12.6], [11.6, 7.2], [16.8, 1.4], [21.7, -0.4], [31, -1.2], [36.4, -2.4], [39.5, -3.5]],
  [[-12.4, 1], [-19.6, 4.2], [-26, 9.4], [-34, 17.5]],
  [[0.8, 22], [-4.6, 28], [-11, 33], [-22, 37.5], [-36, 38.2], [-46, 36.6]],
] as P2[][]).map((pts) => ({ pts, width: 1.7 }));
/** a lamp now and then, on the left hand or the right: trail, how far along, side */
const LAMPS: [number, number, 1 | -1][] = [[0, 15, 1], [0, 29, -1], [0, 47, -1], [0, 64, 1], [1, 20, -1], [1, 34, 1], [2, 11, 1], [2, 24, -1], [2, 38, 1], [3, 12, -1], [4, 12, 1], [4, 30, -1]];

/** hay field on the left, mown in stripes */
export const FIELD = { x: -38, z: 20, hx: 15.5, hz: 12.5, rot: 0.08 };
/** hay racks: x, z, length, yaw */
export const RACKS: [number, number, number, number][] = [[-31.5, 10.6, 6.4, 0.14], [-44.6, 11.4, 6.8, 0.04], [-28.6, 27.2, 5.6, 0.2], [-39.4, 30.4, 6.6, 0.1], [-50, 25.2, 5.4, 0.06]];
/** round bales waiting for somebody to lean on them: x, z, yaw of the axle */
export const BALES: [number, number, number][] = [[-52, 17.4, 0.4], [-25.4, 20.8, 1.2], [-11.6, -30.6, 0.05], [-9.2, -31.4, 0.12], [15.6, -32.6, -0.2], [32.5, -20.6, 0.3], [-24.4, -18.2, 0.8]];
/** dry-stone walls, straight pieces with gaps to walk through */
export const WALLS: [number, number, number, number][] = [
  [-21.4, -17, -20.4, -9.6], [-20.2, -6, -20.6, -3.4], [-20.6, 11.6, -19.2, 19.2], [-18.6, 23, -18.9, 28],
  [-20.5, -30.4, -15.4, -29.4], [-6.4, -27.6, 0, -28.4], [6.8, -28.4, 14.2, -27.4],
  [31.8, 4.6, 33.2, 12], [33.4, -10.6, 32.6, -16.8],
];
export interface Birch { x: number; z: number; s: number }
/** where birches stand: the glade in the north, a row by the east rim, pairs that show the way */
export const BIRCHES: Birch[] = ([
  [-14.5, -52.6, 1.05], [-10, -48.6, 1.0], [-5.8, -52.2, 1.12], [-0.8, -49.2, 0.98], [3.6, -53, 1.15], [8.4, -49.4, 1.02], [12.6, -52.8, 1.1], [15.4, -47.6, 0.96], [-18.4, -47.2, 0.92], [-22.4, -52.2, 1.08],
  [28.6, -52, 1.05], [33.2, -48, 0.95], [50.2, -51.4, 1.1], [53.4, -44, 1.0], [53.6, -34, 1.08], [53, -26, 0.94],
  [13.4, 21.6, 0.95], [16.2, 24.6, 1.04], [-9.2, 19.6, 0.94], [-54, 3.4, 1.05], [-53.4, -14, 1.0], [-54, -39.6, 1.06], [-26, -41.4, 0.9], [34.6, 26, 0.9],
] as [number, number, number][]).map(([x, z, s]) => ({ x, z, s }));
export const APPLES: Birch[] = ([[-52.6, -20.6, 1.0], [-46.4, -18.4, 0.92], [-49.4, -12.6, 1.04], [-44, -24.6, 0.95]] as [number, number, number][]).map(([x, z, s]) => ({ x, z, s }));
/** old stones around the top of the mound: angle, height */
export const RUNES: [number, number][] = [[0.55, 1.5], [1.6, 2.1], [2.7, 1.7], [3.85, 2.3], [5.0, 1.6]];
export const runeAt = (a: number): [number, number] => [MOUND.x + Math.sin(a) * (MOUND.r + 0.9), MOUND.z + Math.cos(a) * (MOUND.r + 0.9)];

const line = ([ax, az, bx, bz]: [number, number, number, number], t: number): Collider => ({ c: [(ax + bx) / 2, (az + bz) / 2], h: [Math.hypot(bx - ax, bz - az) / 2 + 0.1, t], rot: Math.atan2(-(bz - az), bx - ax) });
/** poles that carry the lights over the dancing: x, z */
export const LIGHTPOLES: [number, number][] = [[-13.6, -9.4], [-6.4, -17], [6.4, -16.6], [14.6, -8]];
export const COLLIDERS: Collider[] = [
  ...LIGHTPOLES.map((c): Collider => ({ c, r: 0.25 })),
  { c: [POLE.x, POLE.z], r: 0.55 }, { c: [BARN.x, BARN.z - 1.5], h: [BARN.hx + 0.2, BARN.hz + 1.7], rot: 0 }, { c: [STAGE.x, STAGE.z - 1], h: [STAGE.hx, STAGE.hz + 1.2], rot: 0 }, { c: [FIRE.x, FIRE.z], r: FIRE.r }, { c: [BOATHOUSE.x, BOATHOUSE.z], h: [BOATHOUSE.hx, BOATHOUSE.hz], rot: 0 }, { c: [OAK.x, OAK.z], r: 1.1 },
  { c: [JETTY.x, JETTY.z + 2.2], h: [0.95, 2.6], rot: 0 },
  ...TABLES.map(([x, z, rot]): Collider => ({ c: [x, z], h: [2.5, 0.95], rot })), ...RACKS.map(([x, z, l, rot]): Collider => ({ c: [x, z], h: [l / 2, 0.55], rot })), ...BALES.map(([x, z]): Collider => ({ c: [x, z], r: 1.05 })), ...WALLS.map((w) => line(w, 0.45)),
  ...BIRCHES.map((b): Collider => ({ c: [b.x, b.z], r: 0.42 * b.s })), ...APPLES.map((b): Collider => ({ c: [b.x, b.z], r: 0.4 })), ...RUNES.map(([a]): Collider => ({ c: runeAt(a), r: 0.5 })),
];
/** and those that stand on their own, so that no place is without a warm light in sight */
const STRAY: P2[] = [[-46, -22], [-47.6, -10.4], [-18.4, -33.2], [12.2, -36.4], [36.4, -13], [51, -12.6], [47.6, 8.8], [33, 20.6], [-51.6, 8], [-31.8, 25.6], [-46.4, 32], [-27, 33.4], [25.2, 26], [52, -21]];
export const lampPosts: [number, number, number][] = LAMPS.map(([i, at, side]): [number, number, number] => { const o = new Path(TRAILS[i].pts, TRAILS[i].width, i).at(at, side * 1.9); return [o.x, o.z, Math.atan2(o.tx, o.tz)]; }).concat(STRAY.map(([x, z], i): [number, number, number] => [x, z, i * 1.9]));
export const at3 = (x: number, z: number, y = 0): [number, number, number] => [x, ground(x, z) + y, z];
export const wet = (x: number, z: number): number => clamp(WATER_Y - ground(x, z), 0, 9);
