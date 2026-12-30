/**
 * The Dunes: where everything stands. Pure numbers, shared by the rules (def.ts) and the picture (art.ts and friends).
 * In the middle a plain of hard sand with an old compass let into it. Around it, clockwise from the north: the drowned ruin, the bones, the waymark, the caravan, the anchor, the flags, the pool, the lone tree, the clockwork camel, and in the far corner the hourglass all of this ran out of.
 */
import { fbm2, smax, smooth } from '@/core/math';
import { gridHeight } from '@/levels/helpers';
import type { Collider, PathDef } from '@/levels/types';
import type { P2 } from '@/sim/path';
import { REPOSE, duneField, type Dune } from './dune';

export const HALF = 56, WATER_Y = -0.35;
/** the wind comes over the great dune, back left to front right */
export const WIND_DEG = 38, WIND: P2 = [Math.sin((WIND_DEG * Math.PI) / 180), Math.cos((WIND_DEG * Math.PI) / 180)];

export const COMPASS = { x: 0, z: -1, r: 5.4 }, SPAWN = { x: 0, z: 3 };
export const RUIN = { x: 5, z: -39.5, hx: 12.5, hz: 8.6, rot: 0.06, y: 1.15 };
export const GLASS = { x: -44.5, z: -45.5, r: 3.6 };
export const CAMEL = { x: -38.5, z: -14.5, rot: 0.92 };
export const TREE = { x: -48.6, z: 8.4 };
export const POOL = { x: -34, z: 30, rx: 11.6, rz: 9.2 };
export const STONE = { x: 45.6, z: -5.4 };
export const ANCHOR = { x: 21.6, z: 43.4 };
export const FIRE = { x: 40.6, z: 28.2 };
/** the snake that swam here: middle of the rib cage, heading of the spine from skull to tail */
export const BONES = { x: 41, z: -34.5, rot: -0.62, pairs: 5, gap: 4.1, half: 4.35 };
export const SKULL = { x: 27.4, z: -24.6, rot: -0.62 };
export const FACE = { x: -14.8, z: -35.4, rot: 0.42 };

/** the calm circle each shrine needs */
export const PLACES = { ruin: [5, -38.2], glass: [-21.8, -28.2], stone: [40.4, -1.6], tree: [-43.4, 13.4], anchor: [16.4, 38.4], bones: [41, -34.5], camel: [-29, -7.6], flags: [-3, 39.8], pool: [-17.2, 25.4], cistern: [24.4, -43.6], stall: [31.6, 21.4], secret: [-50.6, -35.4] } as const;

export const DUNES: Dune[] = [
  { long: 3.3, crest: [[-59, -17, 3.6], [-52.5, -24.4, 5.6], [-43.6, -31.6, 7.4], [-33.6, -37.4, 7.0], [-24.6, -42.8, 5.4], [-15.6, -47.6, 3.8], [-6, -53, 2.6], [3, -59, 1.6]] },   // the great one
  { long: 3.4, crest: [[17, -58, 1.2], [26, -53, 2.9], [35.6, -51.2, 3.6], [45, -50.6, 3.2], [58, -47, 2.2]] },                                                                         // behind the bones
  { long: 3.4, crest: [[51.6, 15.4, 0], [50.2, 8.6, 1.9], [50.4, 1.4, 2.9], [52.2, -6.4, 2.6], [55, -13.4, 1.6], [58, -20, 0.8]] },                                                       // the waymark leans against it
  { long: 3.4, crest: [[-59, 2.4, 2.2], [-52.4, 1.2, 3.0], [-45.6, -0.6, 2.3], [-39.6, -0.4, 1.0], [-35, 1.4, 0]] },                                                                      // shelter for one tree
  { long: 3.4, crest: [[-15.6, 53, 0], [-9.4, 50.6, 1.4], [-1.6, 49.4, 2.0], [6.6, 50.2, 1.7], [13.4, 53.4, 0.5]] },                                                                      // at the front edge, cut open
  { long: 3.4, crest: [[37, 53, 0.6], [44.6, 48.4, 1.9], [51, 42.8, 2.4], [58, 39.6, 1.6]] },                                                                                             // at the caravan's back
  { long: 3.4, crest: [[-58, 44, 1.8], [-52, 45.4, 2.3], [-46, 48.6, 1.7], [-41, 53.6, 0.6]] },                                                                                           // south of the pool
  // long low ones around the plain, one between every two trails, so that there is always a clean line to look at
  { long: 3.4, crest: [[-12.6, -24, 0], [-9, -21.6, 1.0], [-4.2, -21.4, 1.1], [-0.6, -23.6, 0]] },
  { long: 3.4, crest: [[6.8, -22.6, 0], [11.2, -19.6, 1.15], [16.6, -19.2, 1.3], [21, -21.8, 0]] },
  { long: 3.4, crest: [[21.6, -10.4, 0], [26.2, -7.8, 1.2], [31.6, -7.4, 1.35], [36, -9.8, 0]] },
  { long: 3.4, crest: [[18.8, 5.4, 0], [23.2, 8.2, 1.1], [28.4, 8.4, 1.25], [32.8, 6, 0]] },
  { long: 3.4, crest: [[15.6, 24.2, 0], [18.8, 26.6, 0.9], [22.2, 26.4, 0.8], [24.6, 24.4, 0]] },
  { long: 3.4, crest: [[-3, 22, 0], [1.2, 24.8, 1.05], [6.4, 24.8, 1.1], [10, 22.2, 0]] },
  { long: 3.4, crest: [[-31.6, 13.2, 0], [-26.8, 15.6, 1.2], [-21.2, 15.2, 1.2], [-17.4, 12.4, 0]] },
  { long: 3.4, crest: [[-28.8, -1.8, 0], [-25, 0.2, 0.85], [-20.8, 0.1, 0.8], [-17.6, -2, 0]] },
  { long: 3.4, crest: [[-27, -16.6, 0], [-22.8, -14, 1.1], [-18.2, -14.4, 1.05], [-15.2, -17, 0]] },
];
const F = duneField(DUNES);
export const CRESTS = F.crests, lee = F.lee;

/** < 1 inside the pool; the shore wobbles a little */
export const pool = (x: number, z: number): number => { const dx = (x - POOL.x) / POOL.rx, dz = (z - POOL.z) / POOL.rz, r = Math.hypot(dx, dz); if (r > 2.4) return r; const a = Math.atan2(dz, dx); return r / (1 + 0.07 * Math.sin(a * 3 + 1.1) + 0.055 * Math.sin(a * 5 + 0.4) + 0.05 * fbm2(x * 0.3, z * 0.3, 2)); };
const bed = (x: number, z: number, h: number): number => { const q = pool(x, z); if (q > 1.4) return h; if (q >= 1) return WATER_Y + (h - WATER_Y) * smooth(1, 1.4, q); const deep = -2.7 + 0.3 * fbm2(x * 0.2 + 7, z * 0.2, 2); return Math.min(h, deep + (WATER_Y - deep) * smooth(0.36, 1.02, q)); };
/** signed distance to the edge of the tiled floor, and where one is on it */
export const onFloor = (x: number, z: number): { u: number; v: number; d: number } => { const c = Math.cos(RUIN.rot), s = Math.sin(RUIN.rot), dx = x - RUIN.x, dz = z - RUIN.z, u = dx * c - dz * s, v = dx * s + dz * c; return { u, v, d: Math.max(Math.abs(u) - RUIN.hx, Math.abs(v) - RUIN.hz) }; };
/** how high the sand lies over the tiles (below 0: they are bare). Tongues from the great dune's side, one corner still quite free */
const drift = (u: number, v: number): number => -0.34 + 0.9 * smooth(-3, -12.5, u + 0.35 * v) + 0.75 * smooth(4.5, 9, -v + 0.12 * u) + 0.5 * smooth(9.4, 12.6, u) * smooth(2, 7, v) + 0.62 * fbm2(u * 0.16 + 1.4, v * 0.2 + 4, 2);

const FLAT: [number, number, number, number][] = [[COMPASS.x, COMPASS.z, 12, 12], [FIRE.x, FIRE.z, 7, 5], [BONES.x, BONES.z, 8, 5], [CAMEL.x, CAMEL.z, 4, 4], ...Object.entries(PLACES).filter(([k]) => k !== 'ruin' && k !== 'bones').map(([, [x, z]]): [number, number, number, number] => [x, z, 3.8, x < -50 ? 6 : 3.4])];
const lie = (x: number, z: number): number => {
  const far = Math.hypot(x, z); let h = 0.45 + (0.32 * fbm2(x * 0.045 + 2, z * 0.045, 3) + 0.10 * fbm2(x * 0.17, z * 0.17 + 5, 2)) * smooth(9, 24, far) + 0.5 * smooth(-18, -50, z);
  h = smax(h, h + F.height(x, z) - 0.05, 0.12); return h;
};
/** with the heap the hourglass has made */
const heaped = (x: number, z: number): number => { const h = lie(x, z), d = Math.hypot(x - GLASS.x, z - GLASS.z); return d < 13 ? smax(h, 6.4 - 0.5 * Math.max(0, d - 1.5), 0.3) : h; };
const FLATS = FLAT.map(([x, z, r, f]) => ({ x, z, r, f, h: heaped(x, z) }));
/** exact ground, crests as sharp as they come */
export function sand(x: number, z: number): number {
  let h = heaped(x, z); for (const q of FLATS) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.r + q.f || Math.abs(dz) > q.r + q.f) continue; const d = Math.hypot(dx, dz); if (d < q.r + q.f) h += (q.h - h) * smooth(q.r + q.f, q.r, d); }
  const { u, v, d } = onFloor(x, z); if (d < 5) { const y = RUIN.y + drift(u, v); h += (y - h) * smooth(5, 0.2, d); }
  return bed(x, z, h);
}
/** what the terrain shows: under bare tiles it keeps out of the way */
export const ground = (x: number, z: number): number => { const h = sand(x, z), { d } = onFloor(x, z); return d < 0 && h < RUIN.y ? Math.min(h, RUIN.y - 0.05) : h; };
/** what feet stand on */
const solid = gridHeight((x, z) => { const h = sand(x, z), { d } = onFloor(x, z); return d < 0.5 ? Math.max(h, RUIN.y * smooth(0.5, 0, d) + h * (1 - smooth(0.5, 0, d))) : h; }, HALF, HALF, 0.25);
export const height = solid;
/** wading is allowed, swimming is not */
export const blocked = (x: number, z: number): boolean => x < -20 && z > 18 && pool(x, z) < 0.86 && height(x, z) < WATER_Y - 0.55;

/** where the caravans have walked. One road in from the west, past the camel and round below the plain to the tents; one that leaves it for the hall; one that a single animal took to the bones and did not take back. None of them asks the compass */
export const TRAILS: PathDef[] = ([
  [[-55, -8.4], [-46, -7.2], [-36.6, -6.6], [-29.6, -2.6], [-23.4, 4.6], [-16.4, 9.8], [-8.4, 10.6], [0.4, 13.2], [8.6, 17.4], [17.4, 17.8], [25, 15.6], [32.6, 17.2]],
  [[8.6, 17.4], [13.4, 9.4], [16.8, 0.4], [15.2, -8.8], [9.6, -16.6], [6.2, -23.4], [5.4, -29.6]],
  [[16.8, 0.4], [23.6, -4.4], [28.2, -12.2], [30.4, -19.6], [35.6, -25.8]],
] as P2[][]).map((pts) => ({ pts, width: 1.5 }));

// ---------------------------------------------------------------- things
const local = (o: { x: number; z: number; rot: number }, u: number, v: number): P2 => { const c = Math.cos(o.rot), s = Math.sin(o.rot); return [o.x + u * c + v * s, o.z - u * s + v * c]; };
/** columns of the ruin: place on the floor, height, how broken 0..1 */
export const COLUMNS: [number, number, number, number][] = [[-7.7, -7.2, 5.6, 0], [7.7, -7.2, 5.6, 0], [-11.2, -3.4, 3.2, 0.5], [11.2, -3.4, 5.0, 0.12], [-11.2, 1.4, 2.2, 0.7], [11.2, 1.4, 4.2, 0.3], [-11.2, 6.2, 1.4, 0.9], [11.2, 6.2, 1.9, 0.8]];
export const columnAt = (i: number): P2 => local(RUIN, COLUMNS[i][0], COLUMNS[i][1]);
/** two pillars and an arch: the way in, or what is left of the way in */
export const GATE = { u: 0, v: -7.4, half: 2.7 };
export const FALLEN: [number, number, number][] = [[-5.4, 10.6, 0.32]];                                   // u, v on the floor, turn: the column that has lain down
export const fallenAt = (i: number): { x: number; z: number; rot: number } => { const [x, z] = local(RUIN, FALLEN[i][0], FALLEN[i][1]); return { x, z, rot: RUIN.rot + FALLEN[i][2] }; };
/** along the spine: s from the middle toward the tail (+), a across */
export const spine = (s: number, a = 0): P2 => { const c = Math.cos(BONES.rot), n = Math.sin(BONES.rot), bend = -0.014 * s * s; return [BONES.x + s * c + (a + bend) * n, BONES.z + s * n - (a + bend) * c]; };
export const ribAt = (i: number, side: number): P2 => spine((i - (BONES.pairs - 1) / 2) * BONES.gap, side * BONES.half * (1 - 0.05 * Math.abs(i - 2)));
export interface Beast { x: number; z: number; rot: number; pose: 'sit' | 'stand' | 'calf' }
export const BEASTS: Beast[] = [{ x: 46.6, z: 26, rot: -1.9, pose: 'sit' }, { x: 46.2, z: 31.2, rot: -2.4, pose: 'sit' }, { x: 33.4, z: 33.6, rot: 0.9, pose: 'sit' }, { x: 27, z: 28.4, rot: 2.3, pose: 'stand' }, { x: 23.6, z: 32.4, rot: 1.7, pose: 'calf' }];
/** tents: middle, radius of what blocks the way, yaw of the entrance */
export const TENTS = [{ x: 49.2, z: 38.4, r: 3.5, rot: -0.75 }, { x: 40, z: 41, r: 2.7, rot: -0.1 }, { x: 50.6, z: 18.8, r: 2.7, rot: -1.4 }] as const;
/** poles that carry the lanterns; the strings run between them in this order */
export const POLES: P2[] = [[27.6, 17.6], [35.4, 16.2], [43.4, 19.6], [51.4, 28.6], [38, 35.2], [24.6, 23.2]];
export const FLAGS: [number, number, number][] = [[-11.4, 36.8, 0], [-9, 44.6, 1], [3.2, 44.8, 2], [5.2, 36.6, 3]];
/** palms: x, z, lean direction, size */
export const PALMS: [number, number, number, number][] = [
  [-46.6, 24.6, 1.5, 1.1], [-43.4, 20.6, 0.9, 1.0], [-38.4, 18.8, 0.3, 1.18], [-48, 32.4, 1.7, 0.96], [-32.4, 19.4, -0.2, 0.94], [-26.4, 20.4, -0.6, 1.08], [-46.4, 38.4, 2.0, 1.04], [-21.4, 35.4, -1.4, 1.0], [-28.6, 41.6, 3.0, 0.9],
];
const spot = (p: P2, r: number): Collider => ({ c: p, r });
export const COLLIDERS: Collider[] = [
  ...COLUMNS.map((_, i) => spot(columnAt(i), 0.85)), spot(local(RUIN, GATE.u - GATE.half, GATE.v), 0.95), spot(local(RUIN, GATE.u + GATE.half, GATE.v), 0.95), ...FALLEN.map((_, i): Collider => { const f = fallenAt(i); return { c: [f.x, f.z], h: [3.2, 0.7], rot: f.rot }; }),
  spot([GLASS.x, GLASS.z], GLASS.r), spot([FACE.x, FACE.z], 2.3), spot([CAMEL.x, CAMEL.z], 3.0), spot(local(CAMEL, 0, 3.6), 1.7), spot([TREE.x, TREE.z], 0.6), spot([STONE.x, STONE.z], 1.15), spot([ANCHOR.x, ANCHOR.z], 1.2), spot([SKULL.x, SKULL.z], 2.3),
  ...Array.from({ length: BONES.pairs * 2 }, (_, k) => spot(ribAt(k >> 1, k & 1 ? 1 : -1), 0.45)),
  ...BEASTS.map((c) => spot([c.x, c.z], c.pose === 'calf' ? 0.6 : 1.0)), ...TENTS.map((t) => spot([t.x, t.z], t.r)), spot([FIRE.x, FIRE.z], 0.8), ...POLES.map((p) => spot(p, 0.28)), ...FLAGS.map(([x, z]) => spot([x, z], 0.3)), ...PALMS.map(([x, z]) => spot([x, z], 0.42)),
];
export const at3 = (x: number, z: number, y = 0): [number, number, number] => [x, height(x, z) + y, z];
export { REPOSE, local };
