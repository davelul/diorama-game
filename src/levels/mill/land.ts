/**
 * The lie of the land: knoll, brook, fields, bridge and where everything stands. Pure maths, no three.js.
 * def.ts (gameplay) and the art files both read from here, so what you see is what you walk on.
 */
import { clamp01, fbm2, noise2, smax, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, shapeGround } from '../helpers';
import type { Bounds, PathDef, PlotDef } from '../types';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
export const WATER_Y = 0;
/** the windmill: centre of the tower, height of the knoll's top, which way the sails look (rad, 0 = +Z) */
export const MILL = { x: 3.4, z: -9.7, y: 3.3, r: 3.05, face: 0.30 };
/** the Lamp hangs in the mill's open door */
export const DOOR = 0.80;
export const LAMP = { x: MILL.x + Math.sin(DOOR) * 3.25, y: MILL.y + 1.75, z: MILL.z + Math.cos(DOOR) * 3.25 };

// ---- roads: out of the old culvert in the birch hill, and out of a den in the bank beyond the brook; one bridge, a hairpin up the knoll
const M: P2 = [-12.8, -3.4], SHARED: P2[] = [M, [-7.0, -5.7], [-1.6, -4.2], [5.2, -2.9], [11.6, -2.7], [15.9, -5.6], [15.2, -10.4], [11.4, -11.3], [8.6, -9.0], [7.2, -7.7]];
export const ROAD_A: P2[] = [[-25.4, -25.3], [-24.75, -22.4], [-24.5, -21.2], [-22.4, -17.5], [-18.0, -15.6], [-16.7, -11.6], [-21.6, -8.0], [-23.8, -2.8], [-20.2, 1.5], [-15.6, 0.2], ...SHARED];
export const ROAD_B: P2[] = [[28.3, 8.6], [27.4, 11.5], [27.0, 12.7], [25.0, 16.1], [21.0, 17.5], [16.0, 17.0], [10.6, 15.5], [6.0, 12.5], [-1.0, 11.4], [-6.4, 13.4], [-11.2, 12.4], [-13.7, 8.6], [-12.9, 4.2], [-11.7, 0.6], ...SHARED];
/** how far along each road the arch stands */
const MOUTH = 3;
export const paths: PathDef[] = [{ pts: ROAD_A, width: 3, gate: { s: MOUTH, style: 'culvert', w: 2.9, h: 2.3, depth: 3.4 } }, { pts: ROAD_B, width: 3, gate: { s: MOUTH, style: 'burrow', w: 2.8, h: 2.2, depth: 3.6 } }];
export const P = paths.map((p) => new Path(p.pts, p.width));

// ---- the brook
export const BROOK: P2[] = [[-8.6, -31], [-8.3, -25], [-7.2, -19], [-7.9, -13], [-7.1, -6.5], [-4.4, -0.6], [1.5, 2.3], [8.5, 2.9], [15.5, 3.2], [20.0, 4.3], [22.2, 8.0], [21.0, 13.4], [19.0, 18.6], [19.2, 25], [19.8, 32]];
const brook = new Path(BROOK, 3.4);
/** distance to the middle of the brook, and how far down it that is */
export const brookAt = (x: number, z: number): { d: number; s: number } => brook.nearest(x, z);
export const brookPath = brook;
/** half width of the bed: narrow at the bridge, wide where the wheel turns and at the edge */
export const bedHalf = (s: number): number => { const n = noise2(s * 0.23, 4.4); return 1.2 + 0.45 * n + 0.25 * smooth(26, 36, s) + 0.55 * smooth(41, 47, s) * (1 - smooth(55, 61, s)) + 0.5 * smooth(66, 74, s); };

/** width of the slope between the bed and the field */
const bank = (s: number): number => 2.6 + 0.8 * smooth(24, 34, s);

// ---- the things that were built. rot = yaw, front along local +Z
export const PLACES = {
  /** the brother's water mill, wheel on its south wall */
  kvern: { x: 18.4, z: -0.35, rot: 0, hx: 1.75, hz: 1.35 },
  wheel: { x: 18.6, y: 1.42, z: 1.95, r: 1.82, w: 0.95 },
  house: { x: -25.7, z: 9.2, rot: 0.12, hx: 3.05, hz: 1.95 },
  barn: { x: -25.6, z: 19.6, rot: -0.35, hx: 2.5, hz: 3.1 },
  privy: { x: -28.4, z: 4.9, rot: 0.9, hx: 0.55, hz: 0.55 },
  hives: { x: -9.6, z: -17.6 },
  /** the wooden flume from the spring in the hill to the wheel; y = water level */
  flume: [[25.8, 5.15, -18.2], [25.9, 4.85, -12.5], [25.2, 4.5, -6.6], [24.2, 4.15, -1.2], [23.0, 3.95, 1.0], [21.2, 3.8, 1.95], [19.0, 3.7, 1.95]] as [number, number, number][],
  spring: { x: 25.7, z: -20.6 },
  /** the hollow willow by the brook: middle of the knothole on the ground plane, and the dormer on the barn's roof */
  willow: { x: 27.3, z: 3.6 },
  scarecrow: { x: 3.4, z: 8.4 },
  brake: { x: -1.3, z: -11.9 },
};
/** where the scythe stopped last night: west of this line it is stubble */
export const cutX = (z: number): number => -5.4 + (26 - z) * 0.2 + 0.35 * Math.sin(z * 0.9);
export const CART = { x: -15.6, z: 20.6, rot: 0.35 };
/** name, x, z, scale, yaw, trunk radius */
export const TREES: [string, number, number, number, number, number][] = [
  ['spruce', -28.9, -23.4, 1.0, 0.3, 0.4], ['spruce', -27.6, -25.0, 1.2, 1.9, 0.4], ['spruce', -20.6, -24.9, 0.98, 4.1, 0.4], ['spruce', -22.9, -25.2, 0.8, 2.2, 0.35], ['spruce', 18.6, -24.6, 0.95, 5.2, 0.4], ['spruce', 21.8, -24.9, 1.12, 0.8, 0.4], ['spruce', 28.4, -24.2, 1.0, 3.2, 0.4], ['spruce', 28.6, -19.6, 0.82, 1.2, 0.35],
  ['birchClump', -17.8, -23.6, 0.95, 0.4, 0.5], ['birchClump', 15.6, -24.3, 0.85, 2.3, 0.5], ['birch', -28.4, -14.2, 0.85, 3, 0.25], ['birch', 28.2, -13.2, 0.9, 5, 0.25], ['oak', -12.6, -23.0, 0.95, 0.7, 0.45], ['apple', -23.4, 3.3, 0.85, 0.5, 0.25], ['apple', -19.6, 9.9, 0.64, 2.4, 0.22], ['willow', 27.2, 24.0, 0.72, 1.2, 0.4],
];
/** sheaf-poles in the stubble, three ragged rows */
export const STAURS: P2[] = (() => { const o: P2[] = [], w = (x: number, z: number): number => (noise2(x * 0.35 + 9, z * 0.35) - 0.5) * 0.5; for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = -20.2 + i * 2.35 + (j % 2) * 1.1 + w(i * 7, j * 5), z = 19.9 + j * 2.35 + w(i * 3, j * 9); if (x < cutX(z) - 1 && Math.hypot(x - CART.x, z - CART.z) > 2.6) o.push([x, z]); } return o; })();
/** fences as polylines; the hero has to go round them, the sheep do not */
export const FENCES: { kind: 'picket' | 'skigard'; pts: P2[] }[] = [
  { kind: 'picket', pts: [[-25.7, 0.7], [-25.7, -3.1], [-29.2, -3.1]] }, { kind: 'picket', pts: [[-29.2, 0.7], [-27.1, 0.7]] },
  { kind: 'skigard', pts: [[-19.6, -21.4], [-15.6, -20.9], [-11.6, -21.4]] }, { kind: 'skigard', pts: [[14.3, -25.2], [14.5, -17.6]] }, { kind: 'skigard', pts: [[16.2, -17.2], [20.4, -16.9], [24.4, -17.0], [29.2, -17.4]] },
];
export const plots: PlotDef[] = [
  // the back road
  { x: -21.6, z: -13.6, kind: 'std' }, { x: -13.2, z: -14.2, kind: 'std', bonus: 'high' }, { x: -27.3, z: -5.6, kind: 'std' }, { x: -18.9, z: -3.6, kind: 'std', bonus: 'high' }, { x: -21.4, z: 5.2, kind: 'std' },
  // the south road
  { x: -17.4, z: 11.2, kind: 'std' }, { x: -8.6, z: 9.2, kind: 'std' }, { x: -2.4, z: 15.6, kind: 'std' }, { x: 0.6, z: 7.8, kind: 'std' }, { x: 11.8, z: 11.8, kind: 'std' }, { x: -8.4, z: 4.4, kind: 'std' },
  // the knoll
  { x: -1.2, z: -8.0, kind: 'std', bonus: 'high' }, { x: 9.2, z: -15.2, kind: 'std', bonus: 'high' }, { x: 11.6, z: -7.0, kind: 'std' }, { x: 19.7, z: -7.2, kind: 'std' }, { x: 17.8, z: -13.8, kind: 'std' },
];
/** road lanterns [x, z, yaw]: asked for roughly, set down 0.4 beyond the verge, arm out over the road */
export const LANTERNS: [number, number, number][] = ([[0, -21.9, -17.4], [0, -19.8, -11.3], [0, -18.0, 3.2], [1, -15.4, 9.6], [1, -7.4, 15.4], [1, 2.9, 13.6], [1, 13.0, 18.4], [1, 24.6, 13.6], [0, 12.6, -0.4], [0, 17.6, -10.4], [0, 8.8, -6.8]] as const).map(([i, x, z]) => {
  const q = P[i].at(P[i].nearest(x, z).s), k = Math.sign((x - q.x) * -q.tz + (z - q.z) * q.tx) || 1, nx = -q.tz * k, nz = q.tx * k, o = P[i].width / 2 + 0.42; return [q.x + nx * o, q.z + nz * o, Math.atan2(nz, -nx)]; });
const barricade = (path: number, s: number): PlotDef => { const q = P[path].at(s); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' }; };
plots.push(barricade(0, P[0].nearest(-23.7, -4).s), barricade(1, P[1].nearest(-4.2, 12.5).s), barricade(0, P[0].length - 30));

// ---- ground
const bump = (x: number, z: number, cx: number, cz: number, r: number): number => Math.exp((-1.6 * ((x - cx) ** 2 + (z - cz) ** 2)) / (r * r));
function terrain(x: number, z: number): number {
  const n = fbm2(x * 0.09 + 3, z * 0.09, 4);
  let h = 1.45 + n * 0.55 + 0.35 * smooth(6, -10, z) + 0.022 * Math.max(0, -x - 8);
  // hills in the back corners: birches on the left one, the spring in the right one
  h += 3.9 * bump(x, z, -25.6, -27, 7.2) + 1.5 * bump(x, z, -14.5, -26, 6) + 4.0 * bump(x, z, 26, -23, 7.2) + 1.7 * bump(x, z, 15.5, -24.5, 7);
  // the bank beyond the brook, where something has been digging
  h += 2.5 * bump(x, z, 29.0, 7.6, 4.6);
  // two gentle rises with a view
  h += 0.9 * bump(x, z, -18.9, -3.6, 3.6) + 0.7 * bump(x, z, -13.4, -14.4, 3.6);
  // the knoll
  const r = Math.hypot(x - MILL.x, z - MILL.z) + (noise2(x * 0.4, z * 0.4) - 0.5) * 0.9;
  h = smax(h, MILL.y - 0.012 * r - 2.7 * smooth(5.2, 11.0, r), 0.5);
  return h;
}
/** road height along the shared stretch, measured back from the mill door */
const CLIMB: P2[] = [[0, 3.27], [3, 3.24], [8.5, 3.0], [14, 2.7], [20, 2.42], [27, 2.2], [33, 2.0], [40, 1.75]];
const climb = (e: number): number => { let i = 0; while (i < CLIMB.length - 2 && CLIMB[i + 1][0] < e) i++; const [a, u] = CLIMB[i], [b, v] = CLIMB[i + 1]; return u + (v - u) * clamp01((e - a) / (b - a)); };
/** only the part of a road that sees daylight is cut into the hill */
const FROM = MOUTH - 0.8, SILL = [2.75, 1.75], daylight = P.map((p, i): PathDef => ({ width: paths[i].width, pts: Array.from({ length: Math.ceil((p.length - FROM) / 2) + 1 }, (_, k): P2 => { const q = p.at(Math.min(p.length, FROM + k * 2)); return [q.x, q.z]; }) }));
const dry = shapeGround(terrain, daylight, plots, { shoulder: 1.9, profile: (p, s, h) => { const e = P[p].length - s - FROM; h += (SILL[p] - h) * smooth(11, 5, s); return h + (climb(e) - h) * smooth(46, 40, e); } });
const MOUTHS = P.map((p) => p.at(MOUTH));
/** the hill is hollow where a tunnel runs: under the gate's own mound the ground lies below its floor, so that no turf looks in */
const hollow = (x: number, z: number, h: number): number => { for (let i = 0; i < 2; i++) { const m = MOUTHS[i], g = paths[i].gate!, dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz, D = Math.min(g.depth! + 0.15, 3.8), W = g.w! / 2; if (d > 0 || d < -D) continue; const k = smooth(-0.1, -0.4, d) * smooth(-D, -D + 0.4, d) * smooth(W + 0.3, W - 0.05, Math.abs(dx * m.tz - dz * m.tx)); if (k > 0) h += (Math.min(h, SILL[i] - 0.14) - h) * k; } return h; };
/** the ground without the bridge: what the terrain mesh and the brook's bed show */
export const ground = gridHeight((x, z) => {
  let h = hollow(x, z, dry(x, z)); const { d, s } = brookAt(x, z), w = bedHalf(s); if (d > w + 4) return h;
  const j = (noise2(x * 0.8, z * 0.8) - 0.5) * 0.7, k = smooth(w + bank(s), w - 0.5, d + j); const pool = 0.55 * Math.exp(-(((x - 18.2) / 2.6) ** 2 + ((z - 2.4) / 1.4) ** 2));
  const bed = -0.46 - 0.12 * noise2(x * 0.5, z * 0.5) - pool; h += (bed - h) * k; return h;
}, 34, 30);

// ---- the bridges: stone and humped where both roads cross, three planks and a prayer where only the pests do
export interface Deck { s: number; x: number; z: number; tx: number; tz: number; rot: number; half: number; w: number; y0: number; rise: number }
const crossing = (p: Path, s0: number, s1: number, o: Pick<Deck, 'half' | 'w' | 'y0' | 'rise'>): Deck => { let bs = s0, bd = 1e9; for (let s = s0; s < s1; s += 0.25) { const q = p.at(s), d = brookAt(q.x, q.z).d; if (d < bd) { bd = d; bs = s; } } const q = p.at(bs); return { s: bs, x: q.x, z: q.z, tx: q.tx, tz: q.tz, rot: Math.atan2(q.tx, q.tz), ...o }; };
export const BRIDGE = crossing(P[0], 40, P[0].length - 25, { half: 3.9, w: 1.75, y0: 1.78, rise: 0.78 });
export const PLANKS = crossing(P[1], 6, 24, { half: 3.7, w: 1.6, y0: 1.5, rise: 0.4 });
const DECKS = [BRIDGE, PLANKS];
/** local coordinates on a bridge: u along the road, v across it */
export const onBridge = (x: number, z: number, B: Deck = BRIDGE): { u: number; v: number } => { const dx = x - B.x, dz = z - B.z; return { u: dx * B.tx + dz * B.tz, v: dx * B.tz - dz * B.tx }; };
export const deckY = (u: number, B: Deck = BRIDGE): number => { const t = Math.min(1, Math.abs(u) / B.half); return B.y0 + B.rise * (1 - t * t); };
/** inside a gate the floor is flat, whatever the hill above it does */
const sill = (x: number, z: number): number => { for (let i = 0; i < 2; i++) { const m = MOUTHS[i], dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz; if (d < 0.05 && d > -4.4 && Math.abs(dx * m.tz - dz * m.tx) < 1.7) return SILL[i]; } return NaN; };
export function height(x: number, z: number): number {
  const f = sill(x, z); if (f === f) return f; let h = ground(x, z);
  for (const B of DECKS) { const dx = x - B.x, dz = z - B.z; if (dx * dx + dz * dz > 30) continue; const { u, v } = onBridge(x, z, B), a = Math.abs(u); if (a > B.half + 0.6 || Math.abs(v) > B.w) continue; const y = deckY(u, B); h = a <= B.half ? Math.max(h, y) : Math.max(h, h + (y - h) * smooth(B.half + 0.6, B.half, a)); }
  return h;
}
/** the hayloft's dormer: middle of the opening, 1.95 out from the ridge on the barn's right side, and which way it looks */
export const LOFT = (() => { const q = PLACES.barn, ox = Math.cos(q.rot), oz = -Math.sin(q.rot); return { x: q.x + ox * 1.95, z: q.z + oz * 1.95, y: ground(q.x, q.z) + 4.2, ox, oz }; })();
/** the wheel pool is the only place out of your depth */
export function blocked(x: number, z: number): boolean { return Math.abs(x) > 29.3 || Math.abs(z) > 25.3 || height(x, z) < WATER_Y - 0.72; }
