/**
 * The plan of the drowned city: lagoon, causeways, platforms, temple, dam and cliffs. Pure maths, no three.js.
 * def.ts (gameplay) and art.ts (looks) both read from here, so what you see is what you walk on.
 */
import { clamp01, fbm2, noise2, ridge2, smax, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, pathPlot, shapeGround } from '../helpers';
import type { Bounds, Collider, PathDef, PlotDef } from '../types';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
export const WATER_Y = 0;
/** top of the causeways: a hand's breadth above the lagoon */
export const DECK_Y = 0.42;
/** what the builders used for a ruler: one step of any stair that goes down into water */
export const STEP = 0.42;

// ------------------------------------------------------------------ the temple and its own frame (front along local +z)
export const TEMPLE = { x: 3, z: -18.6, rot: 0.2 };
const TC = Math.cos(TEMPLE.rot), TS = Math.sin(TEMPLE.rot);
export const toWorld = (lx: number, lz: number): P2 => [TEMPLE.x + lx * TC + lz * TS, TEMPLE.z - lx * TS + lz * TC];
export const toLocal = (x: number, z: number): P2 => { const dx = x - TEMPLE.x, dz = z - TEMPLE.z; return [dx * TC - dz * TS, dx * TS + dz * TC]; };
export interface Tier { hx: number; hz: number; cz: number; y0: number; y1: number; r: number }
export const PLAZA = { hx: 9.4, z0: 5.4, z1: 12.1, y: 0.9 };
/** basins stacked on basins; the water used to climb down them */
export const TIERS: Tier[] = [
  { hx: 8.2, hz: 5.4, cz: 0, y0: 0.9, y1: 3.4, r: 1.5 },
  { hx: 6.5, hz: 3.65, cz: -1.25, y0: 3.4, y1: 6.0, r: 1.3 },
  { hx: 4.8, hz: 2.7, cz: -1.7, y0: 6.0, y1: 8.3, r: 1.1 },
  { hx: 3.1, hz: 1.9, cz: -2.0, y0: 8.3, y1: 10.6, r: 0.7 },
];
export const STAIR = { hw: 2.5, z0: 5.4, z1: 9.7, y0: 0.9, y1: 3.4, n: 11 };
const lampAt = toWorld(0, 3.55);
export const LAMP = { x: lampAt[0], y: 4.8, z: lampAt[1] };

// ------------------------------------------------------------------ the sluice: a dam across the head of the processional way
/** middle of the gate opening; `yaw` = the way the water leaves */
const DIAG: P2 = [-0.7809, -0.6247];                                 // direction of travel along the processional way, toward the gate
export const GATE = { x: -14.2, z: -6.35, yaw: Math.atan2(-DIAG[0], -DIAG[1]), w: 2.5, sill: 1.05, top: 3.65 };
const GC = Math.cos(GATE.yaw), GS = Math.sin(GATE.yaw);
/** dam frame: lx along the wall (+ toward the temple), lz downstream */
export const damWorld = (lx: number, lz: number): P2 => [GATE.x + lx * GC + lz * GS, GATE.z - lx * GS + lz * GC];
export const damLocal = (x: number, z: number): P2 => { const dx = x - GATE.x, dz = z - GATE.z; return [dx * GC - dz * GS, dx * GS + dz * GC]; };
export const DAM = { left: -5.6, right: 5.2, ht: 0.75, top: 3.65 };
export const RESERVOIR = { y: 3.05, x: -18.6, z: -10.3, rx: 4.9, rz: 5.1 };
const wheelAt = damWorld(3.35, 1.55), standAt = damWorld(3.1, 3.0);
/** the stone wheel, and where to stand when you turn it */
export const WHEEL = { x: wheelAt[0], z: wheelAt[1], sx: standAt[0], sz: standAt[1], r: 1.15 };
/** lips of the two falls: x, z, surface y, direction (compass degrees), width */
export const FALL_L = { x: -20.2, z: -16.9, y: 9.7, dir: 14, w: 2.7 };
export const FALL_R = { x: 21.2, z: -18.9, y: 7.4, dir: -8, w: 2.2 };

// ------------------------------------------------------------------ roads
const A0: P2 = [8.4, 10.9];
const along = (t: number): P2 => [A0[0] + DIAG[0] * t, A0[1] + DIAG[1] * t];
/** mouths of the two roads: the overgrown tunnel in the slope on the left, and the head that yawns on the right. `at` = the threshold, `out` = the way out */
const mouth = (at: P2, deg: number, s: number, on: number): { at: P2; out: P2; s: number; pts: P2[] } => { const a = (deg * Math.PI) / 180, out: P2 = [Math.sin(a), Math.cos(a)]; return { at, out, s, pts: [[at[0] - out[0] * s, at[1] - out[1] * s], [at[0] + out[0] * on, at[1] + out[1] * on]] }; };
export const MOUTHS = [mouth([-27.0, 4.0], 22, 3.4, 1.4), mouth([27.5, 14.4], -44, 3.6, 1.2)];
/** Out of the hill on the left, along the front of the lagoon, then up the processional way toward the sluice, and across the plaza to the stair. */
const ROAD_A: P2[] = [...MOUTHS[0].pts, [-24.0, 10.6], [-18, 15.2], [-10.6, 18.3], [-3, 19.4], [4.4, 18.9], [9.6, 16.6], [10.7, 13.4], A0, along(6), along(12), along(18), along(22.4), [-10.9, -6.4], toWorld(-10.2, 8.4), toWorld(-5.4, 9.0), toWorld(-1.3, 10.2), toWorld(0, 7.9), toWorld(0, 4.95)];
/** Out of the yawning head on the right, once round the drowned court, under the second fall and into the plaza from the side. */
const ROAD_B: P2[] = [...MOUTHS[1].pts, [22.8, 18.2], [18, 16.9], [16.6, 11.8], [20.0, 7.6], [25, 4.6], [27, -1.6], [23.8, -7.6], [18, -10], toWorld(9.4, 9.2), toWorld(5, 9.6), toWorld(1.5, 10.3), toWorld(0, 7.9), toWorld(0, 4.95)];
export const paths: PathDef[] = [{ pts: ROAD_A, width: 3, gate: { s: MOUTHS[0].s, style: 'tunnel', w: 2.9, h: 2.4 } }, { pts: ROAD_B, width: 3, gate: { s: MOUTHS[1].s, style: 'idol', w: 2.9, h: 2.3 } }];
export const roadA = new Path(ROAD_A, 3), roadB = new Path(ROAD_B, 3), roads = [roadA, roadB];
const sNear = (p: Path, q: P2): number => p.nearest(q[0], q[1]).s;
/** the straight: from the turn (S0) to the foot of the sluice (S1) */
export const WAY = { s0: sNear(roadA, along(1)), s1: sNear(roadA, along(22.2)) };
/** where the flood goes when the first road turns away under it: straight on over the lagoon and across the other causeway */
export const SWEPT = { path: 1, from: sNear(roadB, [18.6, 17.3]), to: sNear(roadB, [17.6, 9.6]) };
/** two mouths in the air: the hollow kapok on the right bank, the nest over the basin. y = middle of the opening */
export const AIR = [{ ...mouth([27.5, -9.4], -24, 3, 1), y: 4.9 }, { ...mouth([-26.0, -7.6], 32, 3, 1), y: 6.4 }];
/** where each road leaves its bank and stands in the lagoon */
const WADE = [sNear(roadA, [-21.2, 12.9]), sNear(roadB, [23.6, 17.7])];
/** height of the paving by arc length; level inside the gates */
const PROFILE: P2[][] = [
  [[0, 1.35], [MOUTHS[0].s + 0.8, 1.35], [WADE[0] - 2.4, 0.55], [WADE[0], DECK_Y], [WAY.s0, DECK_Y], [WAY.s1 - 2, 0.62], [WAY.s1 + 3, 0.7], [sNear(roadA, toWorld(-10.2, 8.4)), PLAZA.y], [200, PLAZA.y]],
  [[0, 1.05], [MOUTHS[1].s + 0.6, 1.05], [WADE[1] - 0.4, 0.5], [WADE[1] + 1.8, DECK_Y], [sNear(roadB, [22, 6.4]), DECK_Y], [sNear(roadB, [25.6, 3]), 0.85], [sNear(roadB, [24.6, -6]), 0.85], [sNear(roadB, [21, -9]), 0.55], [sNear(roadB, [16, -10.6]), 0.55], [sNear(roadB, toWorld(9.6, 9.2)), PLAZA.y], [200, PLAZA.y]],
];
export const roadY = (i: number, s: number): number => { const P = PROFILE[i]; let k = 0; while (k < P.length - 2 && P[k + 1][0] < s) k++; const [a, u] = P[k], [b, v] = P[k + 1]; return u + (v - u) * clamp01((s - a) / (b - a)); };
/** where the road becomes the plaza: stops the causeway builder */
export const PLAZA_S = [sNear(roadA, toWorld(-9.4, 8.45)), sNear(roadB, toWorld(9.4, 9.2))];
/** low arches where the lagoon slips under the road: path, arc length, half width of the opening */
export const CULVERTS: { i: number; s: number; hw: number }[] = [
  { i: 0, s: sNear(roadA, [-16.2, 16.1]), hw: 0.75 }, { i: 0, s: sNear(roadA, [-0.4, 19.4]), hw: 0.75 }, { i: 0, s: WAY.s0 + 4.2, hw: 0.75 }, { i: 0, s: WAY.s0 + 14.6, hw: 0.75 },
  { i: 1, s: sNear(roadB, [17, 13.6]), hw: 0.75 }, { i: 1, s: sNear(roadB, [18.6, 9]), hw: 0.75 }, { i: 1, s: sNear(roadB, [18.4, -9.7]), hw: 0.95 },
];

// ------------------------------------------------------------------ plots
export const plots: PlotDef[] = [
  // between the great head and the turn of the first road; and where the jungle ends
  { x: 2.7, z: 14.9, kind: 'std' }, { x: -21.2, z: 18.6, kind: 'std' },
  // the drowned court between the two arms of the first road
  { x: -17.2, z: 11, kind: 'std' }, { x: -10.6, z: 14.3, kind: 'std' }, { x: -1.9, z: 7.4, kind: 'std' }, { x: -10, z: 1.9, kind: 'std' },
  // between road and temple
  { x: 3.6, z: 1.7, kind: 'std' }, { x: -4.0, z: -3.3, kind: 'std' }, { x: -7.2, z: -12.4, kind: 'std', bonus: 'high' },
  // the right-hand court
  { x: 13.7, z: 13.6, kind: 'std' }, { x: 20.2, z: 12.3, kind: 'std' }, { x: 15.4, z: 6.9, kind: 'std' }, { x: 21.9, z: -1.9, kind: 'std', bonus: 'high' },
  // under the right flank
  { x: 14.4, z: -5.6, kind: 'std' }, { x: 15.4, z: -14.9, kind: 'std', bonus: 'high' },
  pathPlot(paths, 0, sNear(roadA, [-5.6, 19.2])), pathPlot(paths, 0, WAY.s0 + 9.4), pathPlot(paths, 1, sNear(roadB, [26.2, 0.4])),
];
/** masonry daises for the plots that stand in the water */
export interface Dais { x: number; z: number; r: number; y: number; sides: number; /** where the link to the road starts */ to: P2 }
const daisTo = (x: number, z: number): P2 => { let b: P2 = [x, z], d = 1e9; for (const p of roads) { const q = p.nearest(x, z); if (q.d < d) { d = q.d; const c = p.at(q.s); b = [c.x, c.z]; } } return b; };
export const DAISES: Dais[] = [[-17.2, 11, 8], [-10.6, 14.3, 0], [-1.9, 7.4, 0], [-10, 1.9, 8], [3.6, 1.7, 0], [-4.0, -3.3, 8], [13.7, 13.6, 0], [20.2, 12.3, 8], [2.7, 14.9, 0], [15.4, 6.9, 0], [14.4, -5.6, 8]].map(([x, z, sides]) => ({ x, z, sides, r: 2.0, y: DECK_Y - 0.07, to: daisTo(x, z) }));
/** the ruined terrace right of the temple */
export const RUIN = { x: 15.4, z: -14.9, r: 2.1, y: 2.0, stair: { x: 15.6, z: -10.4 } };

// ------------------------------------------------------------------ the lagoon
/** Waterline, clockwise from the foot of the dam. Leaves the slab at the front, where it is cut. */
const SHORE: P2[] = [
  [-10.4, -5.0], [-6.4, -4.6], [0, -5], [6, -5.2], [12, -7.2], [15.8, -9.4], [18.4, -12.6], [18.6, -16.6], [21.6, -17.9], [25, -16.2], [25.6, -13], [23.6, -10.8],           // plaza steps, pool under the right fall
  [20, -8.2], [18.1, -5], [18.0, -1.2], [19.4, 2.4], [22.0, 5.4], [25.2, 6.6], [27.3, 9.4], [27.6, 13.6], [27, 17.2], [24.6, 20.2], [21.8, 22], [20.2, 24.6], [19.8, 33],      // knoll, right bank, front right corner
  [-17.6, 33], [-17.2, 25], [-18.4, 21.8], [-18.6, 18.4], [-20.8, 15.6], [-21.8, 12.6], [-21.0, 8.8], [-21.6, 4.6], [-20.4, 0.8], [-17.6, -1.4], [-14.2, -3.2],                 // front left corner, left bank, foot of the dam
];
const smoothLoop = (p: P2[]): P2[] => { const o: P2[] = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let k = 0; k < 5; k++) { const t = k / 5, u = t * t, v = u * t; o.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)) as P2); } } return o; };
export const SHORELINE = smoothLoop(SHORE);
export const segD = (x: number, z: number, a: P2, b: P2): number => { const bx = b[0] - a[0], bz = b[1] - a[1], t = clamp01(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1e-6)); return Math.hypot(x - a[0] - bx * t, z - a[1] - bz * t); };
/** green islets: x, z, radius, height, stretch along x */
export const ISLES: [number, number, number, number, number][] = [[-14.4, 6.6, 2.5, 0.85, 1.25], [9.2, 5.0, 1.5, 0.55, 1.1], [-6.8, 22.8, 1.5, 0.45, 1.5], [8.4, -1.6, 1.3, 0.5, 1.2]];
/** signed distance to the waterline, + on land (islets not included) */
export function inland(x: number, z: number): number { let d = 1e9, s = 1; const c = SHORELINE, n = c.length; for (let i = 0, j = n - 1; i < n; j = i++) { d = Math.min(d, segD(x, z, c[j], c[i])); if (c[i][1] > z !== c[j][1] > z && x < ((c[j][0] - c[i][0]) * (z - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) s = -s; } return d * s; }
/** the drowned court: a mosaic of rings on the lagoon floor */
export const COURT = { x: -7.2, z: 8.2, r: 3.7, y: -1.12 };

const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz = rx): number => Math.exp(-1.6 * (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
/** signed distance to the basin behind the dam, + inside the water */
export const basinD = (x: number, z: number): number => { const [lx, lz] = damLocal(x, z); const e = 1 - Math.hypot((x - RESERVOIR.x) / RESERVOIR.rx, (z - RESERVOIR.z) / RESERVOIR.rz) + (noise2(x * 0.5, z * 0.5) - 0.5) * 0.14; const wide = Math.min(4.2 - Math.abs(lx + 0.4), 3.4 + lz, -lz); return Math.max(e * 4.6, Math.min(wide, 2.5)); };
function terrain(x: number, z: number): number {
  const d = inland(x, z) + (noise2(x * 0.8, z * 0.8) - 0.5) * 0.9, n = fbm2(x * 0.11 + 3, z * 0.11, 4), n2 = fbm2(x * 0.45, z * 0.45 + 7, 2);
  // lagoon floor: coral sand, shelving fast from the banks, deepest where the front cut shows it
  const deep = 1.6 + 0.4 * smooth(12, 25, z) * smooth(19, 8, Math.abs(x)) + 0.35 * n;
  let h = d > 0 ? 0.95 * (1 - Math.exp(-d * 0.95)) + 0.045 * Math.min(d, 8) : -deep * (1 - Math.exp(d * 0.62)) + n2 * 0.16 * smooth(0, -2, d);
  const land = smooth(0.2, 4.5, d);
  h += land * (n * 0.5 + 0.3);
  // left: jungle slope up to the big cliff
  h += land * (2.6 * smooth(-21.5, -29, x) * smooth(9.5, -3, z) + 1.0 * bump(x, z, -28.5, 1, 6, 8));
  h += 0.8 * bump(x, z, -29, 24, 6, 5) * land + 0.7 * bump(x, z, 29, 23.5, 5, 5) * land;
  h += 2.3 * bump(x, z, -29.2, -0.4, 4.2, 4.6) + 1.5 * bump(x, z, 30.6, 11.0, 2.6, 3.0);   // what the tunnel runs into, and what the yawning head leans on
  // right: a rise behind the road, the knoll inside its bend
  h += land * (2.3 * smooth(26.6, 30, x) * smooth(9, -2, z)); h = smax(h, 1.95 - 3.6 * smooth(1.8, 5.2, Math.hypot(x - 21.9, z + 1.9)), 0.2);
  // back: two cliffs of old reef rock with a saddle behind the temple
  const lip = noise2(x * 0.33, 4.2) * 2.4 + noise2(x * 0.9, 8.1) * 0.9;
  const left = smooth(-15.2, -18.6, z + lip - 1.2 - 2.4 * smooth(-25, -30, x)) * smooth(-9.4, -13.6, x + noise2(z * 0.4, 2) * 1.6), right = smooth(-17.2, -20.4, z + lip - 1.4 - 3 * smooth(26, 30, x)) * smooth(14.4, 18, x + noise2(z * 0.4, 5) * 1.4);
  const crown = 0.72 + 0.42 * ridge2(x * 0.13 + 1.3, z * 0.13, 3);
  h += left * (8.8 * crown + 1.0 * bump(x, z, -26, -22, 5) - h * 0.55) + right * (7.0 * crown + 0.8 * bump(x, z, 26.5, -22, 4) - h * 0.55);
  h += 1.4 * smooth(-22.4, -25.6, z) * smooth(-9, -5, x) * smooth(15, 11, x);
  // the streams that feed the falls lie in notches; the rock under each lip is cut back so the sheet hangs free
  for (const f of [FALL_L, FALL_R]) { const a = (f.dir * Math.PI) / 180, dx = x - f.x, dz = z - f.z, lz = dx * Math.sin(a) + dz * Math.cos(a), lx = dx * Math.cos(a) - dz * Math.sin(a), w = f.w / 2; const bed = f.y - 0.32 + 0.12 * Math.max(0, -lz) + 0.5 * smooth(w * 0.7, w + 0.5, Math.abs(lx)); if (lz < 0.15) h += (bed - h) * smooth(w + 1.5, w + 0.5, Math.abs(lx)) * smooth(-9, -7, lz); else h = Math.min(h, f.y - 0.4 - 9 * smooth(0.1, 0.95, lz) * smooth(w + 1.7, w + 0.6, Math.abs(lx)) * 1.2 + 40 * smooth(w + 0.5, w + 1.9, Math.abs(lx)) + 30 * smooth(1.0, 2.6, lz)); }
  // shoulder that the dam leans on, and the mound beside the temple
  h = smax(h, 2.05 - 4 * smooth(1.8, 5.4, Math.hypot(x + 7.2, z + 12.4)), 0.25);
  // the basin: a bowl of rock behind the dam, its rim always above the water
  const b = basinD(x, z), [ddx, ddz] = damLocal(x, z); const rim = smooth(-6.4, -0.4, b) * smooth(0.6, -0.6, ddz) * smooth(DAM.left - 6.5, DAM.left + 0.4, ddx) * smooth(DAM.right + 3.2, DAM.right - 0.2, ddx);
  if (ddz < 0.4) { h = Math.max(h, (RESERVOIR.y + 0.55 + 0.35 * n2) * rim - 2 * (1 - rim)); h += (RESERVOIR.y - 1.5 + 0.3 * n2 - h) * smooth(-0.1, 1.3, b); }
  // nothing grows in the mouth
  if (Math.abs(ddx) < 1.5 && ddz > -0.9 && ddz < 2.6) h = Math.min(h, 0.3);
  // islets
  for (const [ix, iz, r, top, k] of ISLES) { const q = Math.hypot((x - ix) / k, z - iz) + (noise2(x * 1.1 + 5, z * 1.1) - 0.5) * 0.9; if (q < r + 3) h = smax(h, top - (top + 2.6) * smooth(r * 0.55, r + 2.2, q), 0.2); }
  // floor of the court, swept level by someone, once
  h += (COURT.y - 0.05 - h) * smooth(COURT.r + 1.3, COURT.r, Math.hypot(x - COURT.x, z - COURT.z));
  return h;
}
// ground under and around the temple is built up level; the pads must not lift the seabed under the daises
const landPlots = plots.filter((p) => p.kind === 'std' && !DAISES.some((q) => q.x === p.x && q.z === p.z) && p.x !== RUIN.x);
const levelled = (x: number, z: number): number => { let h = terrain(x, z); const [lx, lz] = toLocal(x, z); const q = Math.max(Math.abs(lx) - 9.2, Math.abs(lz - 2.8) - 8.6); if (q < 1.6) h += (0.62 - h) * smooth(1.6, 0.1, q) * smooth(13.2, 11.2, lz); if (lz > 10.8 && lz < 17) h = Math.min(h, 0.6 - 1.75 * smooth(11.0, 12.6, lz) + 6 * Math.max(smooth(9.3, 11.2, Math.abs(lx)), smooth(15, 16.5, lz))); return h; };
/** the stretches of road that lie on land; elsewhere the paving stands on its own feet */
const cut = (p: Path, s0: number, s1: number): PathDef => { const n = Math.max(2, Math.round((s1 - s0) / 2.2)); return { pts: Array.from({ length: n + 1 }, (_, i): P2 => { const q = p.at(s0 + ((s1 - s0) * i) / n); return [q.x, q.z]; }), width: 3 }; };
const LAND_STRETCH: [number, number, number][] = [[0, MOUTHS[0].s - 0.8, WADE[0]], [0, WAY.s1 - 0.5, PLAZA_S[0]], [1, MOUTHS[1].s - 0.8, WADE[1]], [1, sNear(roadB, [23, 5.4]), sNear(roadB, [21.6, -8.8])]];
const shaped = shapeGround(levelled, LAND_STRETCH.map(([i, a, b]) => cut(roads[i], a, b)), landPlots, { shoulder: 1.7, pad: 1.7, padFade: 1.5, profile: (k, s) => { const [i, a] = LAND_STRETCH[k]; return roadY(i, a + s) - 0.1; } });
/** no turf on the paving: earth stops a hand below it and may only climb outside the kerb */
const cap = (x: number, z: number, h: number): number => { roads.forEach((p, i) => { const q = p.nearest(x, z); if (q.d < 3.4 && q.s > MOUTHS[i].s - 0.8 && q.s < PLAZA_S[i] + 0.5) h = Math.min(h, roadY(i, q.s) - 0.12 + 1.6 * Math.max(0, q.d - 1.8)); }); const [lx, lz] = toLocal(x, z), e = Math.max(Math.abs(lx) - PLAZA.hx, PLAZA.z0 - lz, lz - PLAZA.z1); return e < 1.6 && lz > PLAZA.z0 - 0.5 ? Math.min(h, PLAZA.y - 0.14 + 1.8 * Math.max(0, e)) : h; };
/** the ground without masonry: what the terrain mesh shows */
export const ground = gridHeight((x, z) => cap(x, z, shaped(x, z)), 34, 30, 0.25);

/** signed distance to a rounded box, − inside */
export const rbox = (x: number, z: number, hx: number, hz: number, r: number): number => { const qx = Math.abs(x) - hx + r, qz = Math.abs(z) - hz + r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; };
/** a walkway with one drowned ledge along each side; d = distance from the edge of the paving */
export const LEDGE = 0.62;
const steps = (y: number, d: number): number => (d <= 0 ? y : d <= LEDGE ? y - 2 * STEP : -99);
export const HALF = 1.72;
/** everything people built, as heights to walk on */
export function masonry(x: number, z: number): number {
  let h = -99;
  roads.forEach((p, i) => { const q = p.nearest(x, z); if (q.d < HALF + 1.25 && q.s < PLAZA_S[i] + 0.5) { const y = roadY(i, q.s); h = Math.max(h, y > 0.7 ? (q.d < HALF ? y : -99) : steps(y, q.d - HALF)); } });
  for (const k of DAISES) { const d = Math.hypot(x - k.x, z - k.z); if (d < k.r + 1.2) h = Math.max(h, steps(k.y, d - k.r)); if (d < 5 && segD(x, z, [k.x, k.z], k.to) < 1.0) h = Math.max(h, k.y); }
  const [lx, lz] = toLocal(x, z);
  if (Math.abs(lx) < 11 && lz > -7 && lz < 15.5) {
    const px = Math.abs(lx) - PLAZA.hx, pz = lz - PLAZA.z1; if (lz > PLAZA.z0 - 1) { if (px < 0 && pz < 0) h = Math.max(h, PLAZA.y); else if (px < 0) h = Math.max(h, pz < 2.8 ? PLAZA.y - 0.36 * Math.ceil(pz / 0.7) : -99); else if (px < 1.2 && pz < 0) h = Math.max(h, PLAZA.y - 0.3 * Math.ceil(px / 0.6)); }
    if (Math.abs(lx) < STAIR.hw && lz > STAIR.z0 - 0.1 && lz < STAIR.z1) h = Math.max(h, STAIR.y0 + (STAIR.y1 - STAIR.y0) * clamp01((STAIR.z1 - lz) / (STAIR.z1 - STAIR.z0)));
    for (const t of TIERS) if (rbox(lx, lz - t.cz, t.hx, t.hz, t.r) < 0) h = Math.max(h, t.y1);
  }
  const [gx, gz] = damLocal(x, z); if (gx > DAM.left && gx < DAM.right && Math.abs(gz) < DAM.ht) h = Math.max(h, Math.abs(gx) < GATE.w / 2 ? GATE.sill : DAM.top);
  const rd = Math.hypot(x - RUIN.x, z - RUIN.z); if (rd < RUIN.r) h = Math.max(h, RUIN.y); else if (z > RUIN.z && z < RUIN.stair.z && Math.abs(x - RUIN.stair.x) < 0.95) h = Math.max(h, 0.6 + (RUIN.y - 0.6) * clamp01((RUIN.stair.z - z) / (RUIN.stair.z - RUIN.z - RUIN.r + 0.1)));
  return h;
}
const solid = gridHeight((x, z) => Math.max(ground(x, z), masonry(x, z)), 34, 30, 0.2);
/** inside the gates the floor stays level, whatever the hill above does */
const within = (x: number, z: number): number => { for (let i = 0; i < 2; i++) { const { at: [mx, mz], out: [ox, oz] } = MOUTHS[i], d = (x - mx) * ox + (z - mz) * oz; if (d < 0.05 && d > -5 && Math.abs((x - mx) * oz - (z - mz) * ox) < 1.75) return i; } return -1; };
/** the land as the terrain shows it: hollow where a gate runs into it, so that no turf stands in the dark. Under the gate's own mass, never outside it */
export function bored(x: number, z: number): number { let h = ground(x, z); for (let i = 0; i < MOUTHS.length; i++) { const { at: [mx, mz], out: [ox, oz] } = MOUTHS[i], d = (x - mx) * ox + (z - mz) * oz; if (d > 0.3 || d < -3.85) continue; const v = Math.abs((x - mx) * oz - (z - mz) * ox), k = smooth(0.3, 0.05, d) * smooth(-3.85, -3.45, d) * smooth(1.95, 1.62, v) * smooth(0.12, 0.3, 30 - Math.abs(x)); if (k > 0) h += (Math.min(h, roadY(i, MOUTHS[i].s) - 0.16) - h) * k; } return h; }
export function height(x: number, z: number): number { const i = Math.abs(x) > 24 ? within(x, z) : -1; return i < 0 ? solid(x, z) : roadY(i, MOUTHS[i].s); }
/** where the lagoon can run: the same, minus the culverts under the road. (Those on the processional way are blind: the solver has one floor per spot, and there the flood needs the upper one) */
export function wet(x: number, z: number): number { for (const c of CULVERTS) { const q = roads[c.i].at(c.s), dx = x - q.x, dz = z - q.z; const side = Math.abs(dx * q.tz - dz * q.tx), flood = c.i === 0 && c.s > WAY.s0; if (Math.abs(dx * q.tx + dz * q.tz) < c.hw && side < HALF + 1.6 && !(flood && side < HALF - 0.15)) return Math.min(ground(x, z), -1.1); } return height(x, z); }

/** half-sunken faces: x, z, yaw, size, y of the chin, lean */
export const HEADS: { x: number; z: number; yaw: number; s: number; y: number; tilt: [number, number] }[] = [
  { x: -3.3, z: 13.6, yaw: -0.3, s: 2.0, y: -1.75, tilt: [-0.78, 0.1] },     // the great one, on its back in the middle of the lagoon, lips just clear of the water
  { x: 10.4, z: 1.6, yaw: -0.3, s: 1.2, y: -1.35, tilt: [-0.42, -0.16] },        // between the roads
  { x: 24.4, z: 8.4, yaw: -0.8, s: 0.95, y: -0.7, tilt: [-0.4, 0.1] },       // on the right bank, up to its lip
  { x: -25.4, z: 17.0, yaw: 0.8, s: 1.0, y: 0.35, tilt: [-0.3, -0.07] },       // on guard where the road comes out of the jungle
];
/** and one who did not make it: on the lagoon floor, seen through the cut */
export const SUNKEN = { x: 5.4, z: 24.5, yaw: 0.55, s: 0.95, tilt: [-0.62, 0.35] as [number, number] };
const wall = (lx: number, lz: number, hx: number, hz: number): Collider => { const [x, z] = toWorld(lx, lz); return { c: [x, z], h: [hx, hz], rot: TEMPLE.rot }; };
const damWall = (x0: number, x1: number): Collider => { const [x, z] = damWorld((x0 + x1) / 2, 0); return { c: [x, z], h: [(x1 - x0) / 2, DAM.ht], rot: GATE.yaw }; };
export const colliders: Collider[] = [
  wall(0, TIERS[1].cz, TIERS[1].hx, TIERS[1].hz), { c: [LAMP.x, LAMP.z], r: 0.75 },
  damWall(DAM.left, DAM.right), { c: [WHEEL.x, WHEEL.z], r: 0.95 },
  ...HEADS.map((k): Collider => ({ c: [k.x, k.z], r: 0.95 * k.s })),
  // what stands in wonders.ts: two star pillars, the nest, the shrine of the drop, the tide stone
  ...([[14, -21.4, 1.0], [-9.5, -20.4, 1.0], [-26, 22, 1.6], [-22.5, -3.3, 1.2], [10, 6, 0.5]] as const).map(([x, z, r]): Collider => ({ c: [x, z], r })),
];
/** deep water, the basin, walls and cliffs */
export function blocked(x: number, z: number): boolean {
  if (Math.abs(x) > 29.3 || Math.abs(z) > 25.3) return true;
  const h = height(x, z); if (h < WATER_Y - 0.6) return true; if (h < 1.0 && ground(x, z) < 1.0) return false;
  if (basinD(x, z) > -0.8 && damLocal(x, z)[1] < 0) return true;
  const e = 0.35; return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e) > 1.15;
}
