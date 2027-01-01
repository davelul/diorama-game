/**
 * The bottom of the tank: where the sand lies, where the roads run and where the ornaments were put down in 1911.
 * Pure maths, no three.js. def.ts (gameplay) and the art files read from here, so what you see is what you walk on.
 */
import { fbm2, noise2, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, shapeGround } from '../helpers';
import type { Bounds, Collider, PathDef, PlotDef } from '../types';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 1.2 };
/** underside of the water surface, and the top of the brass frame above it */
export const SURFACE_Y = 17, FRAME_Y = 19;

// ---------------------------------------------------------------- roads
/** Out of the scallop grotto under the west reef, round the diver, up past the brain corals. */
const ROAD_A: P2[] = [[-28.24, 5.5], [-25.8, 7.7], [-24.8, 8.6], [-21.2, 13.2], [-17.2, 17.0], [-11, 18.6], [-4, 15.6], [-4.4, 9.2], [-11, 7.6], [-18, 5.6], [-20.6, -0.8], [-16, -6.4], [-9.4, -4.8], [-4.2, -5.4], [-0.6, -9.6], [0, -15.2]];
/** Out of the filter pipe in the back corner, round the treasure, down through the garden and back. */
const ROAD_B: P2[] = [[28.5, -17.5], [26.2, -15.3], [25.3, -14.4], [21.6, -11.4], [18.6, -7.2], [18.8, -1.2], [23.6, 4.4], [22.8, 12.2], [15.6, 16.6], [8.6, 14.4], [6.4, 8.8], [9.6, 2.8], [9.0, -3.2], [4.2, -6.2], [0.7, -9.8], [0, -15.2]];
export const ROAD_W = 3;
export const paths: PathDef[] = [
  { pts: ROAD_A, width: ROAD_W, gate: { s: 3.2, style: 'shell', w: 3.0, h: 2.5 } },
  { pts: ROAD_B, width: ROAD_W, gate: { s: 3.2, style: 'pipe', w: 3.1, h: 2.9 } },
];
export const roads = paths.map((p, i) => new Path(p.pts, p.width, i));

// ---------------------------------------------------------------- where things stand
export const PLACES = {
  castle: { x: 0, z: -20.6, hx: 6.6, hz: 3.9 },
  galleon: { x: -19.4, z: -17.6, rot: 0.36, hx: 6.6, hz: 2.2 },
  diver: { x: -12.6, z: 13.2 },
  chest: { x: 16.2, z: 10.2, rot: -0.5 },
  valve: { x: 3.7, z: 8.9 },
  arch: { x: 12.2, z: -20.4, rot: -0.18 },
  /** the hole in her side: middle of it, on the sand's level + dy */
  hole: { x: -20.55, z: -15.65, dy: 1.3, w: 2.2, h: 1.45 },
  /** the filter's other end: a cowl that blows the clean water back in */
  cowl: { x: 26.3, z: 6.2 },
  sign: { x: 2.2, z: 20.6 },
};
/** the airline: a flat arc of air stones right through the middle of the tank. Each road crosses it twice, where most of the fighting is */
export const CURTAIN = { x: 0, z: -21, r: 30, a: 0.80 };
export const LAMP = { x: 0, z: -16.4, y: 4.0 };
/** arc lengths at which each road crosses the airline */
export const crossing = roads.map((p) => { const o: number[] = []; let was = 0; for (let s = 6; s < p.length; s += 0.1) { const q = p.at(s), d = Math.hypot(q.x - CURTAIN.x, q.z - CURTAIN.z) - CURTAIN.r; if (was * d < 0 && Math.abs(Math.atan2(q.x - CURTAIN.x, q.z - CURTAIN.z)) < CURTAIN.a && !(o.length && s - o[o.length - 1] < 5)) o.push(s); was = d; } return o; });

/** raised beds: x, z, radius of the flat top, height, shoulder */
export const BEDS: [number, number, number, number, number][] = [[3.2, -0.6, 1.9, 1.9, 2.4], [-25.4, -5.6, 2.3, 2.2, 2.6], [16.4, 9.8, 2.6, 0.7, 2.0], [26.6, -2.0, 1.9, 1.6, 2.4], [-12, 12.6, 2.4, 0.5, 2.0]];

/** reef heads: x, z, radius, height, palette (0 hot, 1 cool, 2 lemon). Rock you cannot walk through, with a garden on top. */
export const MOUNDS: [number, number, number, number, 0 | 1 | 2][] = [
  [-21.8, -10.2, 2.3, 1.7, 0], [-27.7, 0.6, 1.9, 1.3, 0], [-6.0, 2.4, 1.7, 0.9, 0], [-13.8, -12.2, 2.1, 1.5, 0], [-28.0, 13.0, 1.5, 0.9, 0], [-10.2, -21.8, 1.7, 1.2, 0], [-20.6, 22.6, 1.5, 0.6, 0], [-11.6, 3.0, 1.2, 0.6, 2],
  [16.4, -17.4, 2.8, 2.0, 1], [12.2, -8.6, 2.0, 1.4, 1], [22.6, -4.3, 1.4, 0.9, 1], [14.0, 2.4, 1.4, 0.9, 2], [27.4, 3.6, 1.5, 0.9, 1], [26.4, 21.4, 1.6, 0.6, 1], [14.6, 22.8, 1.2, 0.5, 2],
  [-2.3, -0.7, 1.4, 0.8, 2], [3.7, 3.8, 1.3, 0.6, 1], [-26.0, -21.6, 2.0, 1.2, 0], [22.0, -21.6, 2.1, 1.3, 2], [6.6, -21.8, 1.2, 0.9, 1],
];
const pathPlot = (p: number, s: number): PlotDef => { const q = roads[p].at(s); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' }; };
export const plots: PlotDef[] = [
  // by the pipe and round the diver
  { x: -21.6, z: 19.4, kind: 'std' }, { x: -18.4, z: 12.2, kind: 'std' }, { x: -7.4, z: 12.2, kind: 'std' }, { x: -8.6, z: 22.4, kind: 'std' },
  // the west garden
  { x: -23.6, z: 1.4, kind: 'std' }, { x: -15.2, z: 0.6, kind: 'std' }, { x: -25.4, z: -5.6, kind: 'std', bonus: 'high' }, { x: -10.2, z: -1.0, kind: 'std' },
  // the middle: one hill that sees everything
  { x: 3.2, z: -0.6, kind: 'std', bonus: 'high' }, { x: 1.0, z: 11.4, kind: 'std' }, { x: -0.6, z: 4.2, kind: 'std' },
  // the east loop
  { x: 26.6, z: -2.0, kind: 'std', bonus: 'high' }, { x: 13.7, z: -2.4, kind: 'std' }, { x: 17.6, z: 4.2, kind: 'std' }, { x: 11.4, z: 9.6, kind: 'std' }, { x: 26.2, z: 15.6, kind: 'std' }, { x: 11.2, z: 19.6, kind: 'std' },
  // under the castle wall
  { x: 5.0, z: -11.8, kind: 'std' }, { x: -4.9, z: -13.0, kind: 'std' },
  pathPlot(0, 24), pathPlot(0, 62), pathPlot(1, 42),
];

/** the mouths, and how high and wide the bank behind each is */
export const MOUTHS = paths.map((p, i) => roads[i].at(p.gate!.s));
const BANKS: [ReturnType<Path['at']>, number, number][] = [[MOUTHS[0], 1.9, 2.4], [MOUTHS[1], 0.9, 1.8]];
const flat = (x: number, z: number, cx: number, cz: number, r: number, soft: number): number => 1 - smooth(r, r + soft, Math.hypot(x - cx, z - cz));
/** sand as the last owner raked it: low at the front glass, banked up toward the back */
function sand(x: number, z: number): number {
  let h = 0.5 + 1.15 * smooth(20, -24, z) + fbm2(x * 0.075 + 3, z * 0.075, 3) * 0.55;
  h += 1.3 * smooth(-14, -26, z) * (0.35 + 0.65 * smooth(6, 20, Math.abs(x)));                          // banked against the back pane
  h += 1.0 * smooth(22, 30, Math.abs(x)) * smooth(14, -6, z) * (0.5 + noise2(x * 0.2, z * 0.2));        // and into the corners
  h += 0.55 * flat(x, z, 0, -19.5, 7.5, 4);                                                             // the castle mound
  for (const [cx, cz, r, k, s] of BEDS) h += k * flat(x, z, cx, cz, r, s);
  for (const [cx, cz, r, k] of MOUNDS) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.3) h += k * 0.62 * smooth(1.3, 0.25, d); }
  h -= 0.35 * smooth(23.5, 26, z);
  // the sand has drifted up over the backs of both gates
  for (const [g, up, w] of BANKS) { const dx = x - g.x, dz = z - g.z, d = dx * g.tx + dz * g.tz, l = Math.abs(dx * g.tz - dz * g.tx); h += up * smooth(0.2, -2.4, d) * smooth(w + 3.4, w, l); }
  return h;
}
/** only the part of each road that lies in the open shapes the sand: inside a gate the floor is level with its threshold */
const open = paths.map((p, i): PathDef => { const m = roads[i], g = p.gate!.s, pts: P2[] = []; for (let s = g - 0.4; s < m.length; s += 1.5) { const q = m.at(s); pts.push([q.x, q.z]); } const e = m.at(m.length); pts.push([e.x, e.z]); return { pts, width: p.width }; });
const ground = gridHeight(shapeGround(sand, open, plots, { shoulder: 1.9, lift: -0.06, pad: 1.5, padFade: 1.5 }), 32, 28);
const sill = MOUTHS.map((q) => ground(q.x + q.tx * 0.3, q.z + q.tz * 0.3));
export function height(x: number, z: number): number {
  if (x < -24 || x > 24) for (let i = 0; i < 2; i++) { const q = MOUTHS[i], dx = x - q.x, dz = z - q.z, d = dx * q.tx + dz * q.tz; if (d < 0.1 && d > -8 && Math.abs(dx * q.tz - dz * q.tx) < 1.75) return sill[i]; }
  return ground(x, z);
}

export const colliders: Collider[] = [
  { c: [PLACES.valve.x, PLACES.valve.z], r: 0.55 },
  { c: [PLACES.castle.x, PLACES.castle.z], h: [PLACES.castle.hx, PLACES.castle.hz], rot: 0 },
  { c: [PLACES.galleon.x, PLACES.galleon.z], h: [PLACES.galleon.hx, PLACES.galleon.hz], rot: PLACES.galleon.rot },
  { c: [PLACES.diver.x, PLACES.diver.z], r: 0.9 },
  { c: [PLACES.chest.x, PLACES.chest.z], h: [1.25, 0.85], rot: PLACES.chest.rot },
  ...MOUNDS.map(([x, z, r]): Collider => ({ c: [x, z], r: r * 0.72 })),
  ...[-1, 1].map((k): Collider => ({ c: [PLACES.arch.x + k * 2.1 * Math.cos(PLACES.arch.rot), PLACES.arch.z - k * 2.1 * Math.sin(PLACES.arch.rot)], r: 0.9 })),
  // round four: what has been put up on open ground since (props.ts LONE)
  { c: [-9.6, -13.4], r: 0.9 }, { c: [10.6, -13.2], r: 0.9 }, { c: [27, -8], r: 1.2 }, { c: [-9, -10], r: 0.4 }, { c: [-26.5, 20], r: 1.4 }, { c: [20.8, 21.6], r: 1.1 }, { c: [19.5, 8], r: 0.6 }, { c: [-4, 23], r: 0.6 },
];
export const blocked = (x: number, z: number): boolean => Math.abs(x) > 29.0 || Math.abs(z) > 25.0;

const hx = Math.sin(PLACES.galleon.rot), hz = Math.cos(PLACES.galleon.rot);
export const airPaths: PathDef[] = [
  // out through the hole in VASA II, over the west garden and in under the castle's nose
  { width: 4, pts: [[PLACES.hole.x - hx * 3, PLACES.hole.z - hz * 3], [PLACES.hole.x, PLACES.hole.z], [PLACES.hole.x + hx * 1.2, PLACES.hole.z + hz * 1.2], [-20.4, -7.4], [-16.4, 2.4], [-8.2, 7.6], [0.4, 3.6], [2.8, -5.4], [LAMP.x, LAMP.z + 1]], gate: { s: 3, style: 'wreck', w: PLACES.hole.w, h: PLACES.hole.h, y: height(PLACES.galleon.x, PLACES.galleon.z) + PLACES.hole.dy } },
  // out of the filter's cowl in the east, over the treasure
  { width: 4, pts: [[PLACES.cowl.x + 2.3, PLACES.cowl.z - 1.93], [PLACES.cowl.x, PLACES.cowl.z], [PLACES.cowl.x - 1.0, PLACES.cowl.z + 0.84], [19.4, 12.6], [11.6, 13.2], [6.8, 6.6], [10.4, -2.4], [6.8, -10.2], [LAMP.x, LAMP.z + 1]], gate: { s: 3, style: 'vent', w: 1.7, h: 1.6, y: height(PLACES.cowl.x, PLACES.cowl.z) + 2.5 } },
];
