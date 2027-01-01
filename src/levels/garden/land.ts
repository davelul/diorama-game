/**
 * The plan of the garden: pond, hills, courts, roads, decks and where everything stands. Pure maths, no three.js.
 * def.ts (gameplay) and art.ts (looks) both read from here, so what you see is what you walk on.
 */
import { clamp01, fbm2, smax, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, pathPlot, shapeGround } from '../helpers';
import type { Bounds, Collider, PathDef, PlotDef } from '../types';

/** The slab is a full moon. */
export const R = 29;
export const BOUNDS: Bounds = { type: 'circle', r: R };
export const WATER_Y = 0;
/** level of the lawns above the water */
const LAWN = 0.62;

/** In through the moon gate, over the vermilion bridge, once round the moon court, up to the shoe-stone. */
const ROAD_A: P2[] = [[-21.35, -18.75], [-19.75, -14.0], [-20.3, -7.6], [-17.4, -1.7], [-13.4, -1], [-9.5, -1], [-5.6, -1], [-1, -1.2], [4.9, 1.4], [7, 7.6], [11.4, 11.7], [17.1, 11.5], [21.4, 7.1], [21.3, 0.9], [17.2, -3.4], [13.4, -6.4], [12.7, -11.7]];
/** Under the garden wall with the brook, down the west side, over the zigzag bridge, along the azaleas, and into the ring round the court. */
const ROAD_B: P2[] = [[-27.4, 1.0], [-25.8, 4.0], [-24.2, 8.2], [-22.0, 12.2], [-19.0, 13.9], [-15.8, 13.3], [-11.8, 13.1], [-7.8, 13.3], [-3.6, 15], [0.2, 18.9], [6.4, 20.2], [11.4, 18], [14.4, 13.6], [18.6, 10.7], [21.4, 7.1], [21.3, 0.9], [17.2, -3.4], [13.4, -6.4], [12.7, -11.7]];
/** arc length of every mouth: the first metres of each way lie in the dark */
export const MOUTH = 3.2;
/** Road 0: the round hole of the moon gate itself. Road 1: the culvert under the garden wall. */
export const paths: PathDef[] = [{ pts: ROAD_A, width: 3, gate: { s: MOUTH, style: 'pipe', w: 4.5, h: 3.72 } }, { pts: ROAD_B, width: 3, gate: { s: MOUTH, style: 'culvert', w: 2.9, h: 2.3, depth: 4.4 } }];
/** Out of the torn festival lantern on the hill, down the falls and the pond, round over the lawn. And out of the hollow plum tree behind the tea house, along the bamboo and round the court. */
export const airPaths: PathDef[] = [
  { pts: [[-3.4, -21.2], [-3.6, -17.6], [-6.6, -10], [-8.4, -2.6], [-4.8, 4.4], [2.2, 4.2], [7.4, -1.6], [10, -8], [12.9, -14.2]], width: 4, gate: { s: MOUTH, style: 'lantern', w: 1.6, h: 1.7 } },
  { pts: [[25, -14.6], [23, -12.1], [19.6, -7.6], [17.4, -1.6], [16.2, 4], [11.4, 6.4], [7, 3], [7, -3], [10, -9], [12.9, -14.2]], width: 4, gate: { s: MOUTH, style: 'hollow', w: 1.6, h: 1.7 } },
];
export const roadA = new Path(ROAD_A, 3), roadB = new Path(ROAD_B, 3);

/** The vermilion bridge, along X. */
export const BRIDGE = { x: -9.5, z: -1, len: 12.4, w: 3.7, rise: 1.75, y: 0.72 };
export const bridgeDeck = (x: number): number => { const t = (2 * (x - BRIDGE.x)) / BRIDGE.len; return BRIDGE.y + BRIDGE.rise * Math.max(0, 1 - t * t); };
/** The eight-plank bridge over the irises: straight for the feet, zigzag for the eye. */
export const YATSU = { x0: -16.2, x1: -7.3, z: 13.15, w: 3.5, y: 0.46, n: 6, jog: 0.42 };
/** Stepping stones out to the tortoise island. */
export const SAWATARI: P2[] = [[-10.6, 10.95], [-11.1, 10.25]];

/** Shoreline of the pond, clockwise from the foot of the waterfall. It leaves the slab at the front, where it is cut. */
const POND: P2[] = [
  [-9.4, -12.0], [-6.9, -10.3], [-5.4, -7], [-5.7, -3.6], [-5.0, 0.2], [-4.9, 3.4], [-3.0, 6.4], [-3.1, 9.2], [-6, 11.1], [-7.2, 13.4], [-6.6, 17], [-5.4, 21], [-4.6, 25], [-4.4, 33],
  [-15.6, 33], [-14.0, 25], [-14.3, 20.5], [-15.6, 16.4], [-16.2, 13], [-17.0, 9], [-16.9, 4.8], [-15.2, 1.7], [-14.1, -1.2], [-14.0, -4], [-13.2, -7.4], [-11.9, -10.6],
];
/** the tortoise island */
export const ISLE = { x: -12.2, z: 7.4, rx: 3.0, rz: 2.55 };
/** the moon court: raked gravel, perfectly round */
export const COURT = { x: 14.2, z: 4.3, r: 5.35, y: 0.6 };
/** the tea house, front along +Z; hx/hz = the ground floor */
export const HOUSE = { x: 14.4, z: -16.7, rot: 0, hx: 4.3, hz: 2.9, y: 1.32, veranda: 1.35 };
/** the flame stands behind the round window upstairs (see MARUMADO in teahouse.ts) */
export const LAMP = { x: 13.1, y: 6.64, z: -14.5 };
/** The moon gate, square across the road. */
export const GATE = (() => { const q = roadA.at(MOUTH); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), r: 2.25 }; })();
/** The spring on the hill and its two falls. */
export const FALLS = { top: { x: -8.2, y: 3.75, z: -17.2 }, mid: { x: -8.8, y: 2.05, z: -14.4 }, foot: { x: -9.4, y: 0, z: -11.4 } };
export const LANTERN = { x: 3.9, z: -3.3 };

const smoothLoop = (p: P2[]): P2[] => { const o: P2[] = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let k = 0; k < 6; k++) { const t = k / 6, u = t * t, v = u * t; o.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)) as P2); } } return o; };
export const SHORELINE = smoothLoop(POND);
const segD = (x: number, z: number, a: P2, b: P2): number => { const bx = b[0] - a[0], bz = b[1] - a[1], t = clamp01(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1e-6)); return Math.hypot(x - a[0] - bx * t, z - a[1] - bz * t); };
/** the isle, as a pebble seen from above with a head and a tail */
const isleD = (x: number, z: number): number => { const dx = x - ISLE.x, dz = z - ISLE.z, a = Math.atan2(dz, dx), w = 1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2); return (Math.hypot(dx / ISLE.rx, dz / ISLE.rz) - w) * -Math.min(ISLE.rx, ISLE.rz); };
/** signed distance to the water's edge, + on land */
export function inland(x: number, z: number): number {
  let d = 1e9, s = 1; const c = SHORELINE, n = c.length;
  for (let i = 0, j = n - 1; i < n; j = i++) { d = Math.min(d, segD(x, z, c[j], c[i])); if (c[i][1] > z !== c[j][1] > z && x < ((c[j][0] - c[i][0]) * (z - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) s = -s; }
  return Math.max(d * s, isleD(x, z));
}

export const plots: PlotDef[] = [
  // west garden: behind the moon gate, before the bridge
  { x: -15.3, z: -10.1, kind: 'std', bonus: 'high' }, { x: -16.3, z: -5.9, kind: 'std' }, { x: -24.6, z: -8.2, kind: 'std' }, { x: -19.5, z: 9.4, kind: 'std' },
  // the irises
  { x: -18.4, z: 18.1, kind: 'std' }, { x: -12.1, z: 8.2, kind: 'std', bonus: 'high' },
  // bridge foot
  { x: -1.7, z: 2.9, kind: 'std' }, { x: 0.4, z: -5.2, kind: 'std' },
  // between the two roads
  { x: 2.8, z: 9.0, kind: 'std' }, { x: 2.6, z: 14.6, kind: 'std' }, { x: 8.7, z: 15.2, kind: 'std' },
  // the moon court and its ring
  { x: 12.5, z: 8.0, kind: 'std' }, { x: 17.3, z: 2.2, kind: 'std' }, { x: 8.9, z: -1.5, kind: 'std' }, { x: 21.7, z: 12.6, kind: 'std', bonus: 'high' },
  // under the tea house
  { x: 17.8, z: -7.8, kind: 'std' }, { x: 8.4, z: -8.8, kind: 'std', bonus: 'high' },
  pathPlot(paths, 0, 14.9), pathPlot(paths, 1, 41.7), pathPlot(paths, 0, 70.4),
];

const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz = rx): number => Math.exp(-1.6 * (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
/** distance to the tea house terrace edge, + inside */
export const terraceD = (x: number, z: number): number => { const dx = Math.abs(x - 14.3) - 6.6, dz = Math.abs(z + 16.4) - 5.3, r = 1.2, qx = dx + r, qz = dz + r; return -(Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r); };
function terrain(x: number, z: number): number {
  const d = inland(x, z), n = fbm2(x * 0.12 + 5, z * 0.12, 3), n2 = fbm2(x * 0.5, z * 0.5 + 9, 2);
  // the pond: a clay bowl, shallow under the irises, deeper where the koi are
  const shallow = smooth(5.5, 1.5, Math.hypot((x + 11.6) * 0.62, z - 13.6)) , deep = 1.75 - 0.95 * shallow;
  let h = d > 0 ? LAWN * (1 - Math.exp(-d * 1.9)) + 0.05 + 0.02 * Math.min(d, 6) : -deep * (1 - Math.exp(d * 0.85)) + n2 * 0.1 * smooth(0, -1.5, d) + 0.05 * Math.exp(d * 6);
  const land = smooth(0.4, 3.5, d);
  h += land * (n * 0.28 + 0.06);
  // the hill at the back left, with the spring; a lower one that hands it over to the house
  const hill = 4.1 * bump(x, z, -6.6, -20.2, 6.2, 5.6) + 2.4 * bump(x, z, 1.6, -21.5, 5.2, 5) + 1.9 * bump(x, z, -13.5, -22, 5, 5) + 0.9 * bump(x, z, -1.5, -15.5, 5, 3.6);
  h += hill * smooth(-0.2, 2.6, d) * (1 + 0.10 * n2);
  // the bed of the spring: a notch, a ledge, a drop
  const f = FALLS, sx = x - (f.foot.x + ((z - f.foot.z) / (f.top.z - f.foot.z)) * (f.top.x - f.foot.x)), notch = smooth(2.6, 0.9, Math.abs(sx)) * smooth(-19.6, -18, z) * smooth(-11.2, -12, z);
  const step = z < f.mid.z - 0.9 ? f.top.y - 0.28 * smooth(f.top.z - 0.6, f.top.z + 0.4, z) - (f.top.y - f.mid.y) * smooth(f.top.z, f.top.z + 0.9, z) : f.mid.y - 0.2 - (f.mid.y + 0.9) * smooth(f.mid.z, f.mid.z + 1.0, z);
  h += (step - h) * notch;
  // mounds under the plots with a view
  h += (1.95 - h) * smooth(3.6, 1.5, Math.hypot(x + 15.3, z + 10.1)) * smooth(0, 1.4, d) + (1.95 - h) * smooth(3.8, 1.5, Math.hypot(x - 8.4, z + 8.8));
  h += (1.8 - h) * smooth(4.0, 1.5, Math.hypot(x - 21.7, z - 12.6));
  h = smax(h, 0.95 * smooth(-0.1, 1.5, isleD(x, z)) - 3 * (isleD(x, z) < -0.1 ? 1 : 0), 0.05);
  // low roll along the back and right rim, for the bamboo to stand on
  h += 0.9 * smooth(20.5, 27, Math.hypot(x, z)) * smooth(-0.15, 0.55, Math.sin(Math.atan2(x, -z) - 0.55)) * land;
  // terrace and court are level: someone brought a string and stakes
  h += (HOUSE.y - 0.04 - h) * smooth(-0.5, 0.15, terraceD(x, z));
  h += (COURT.y - h) * smooth(COURT.r + 1.5, COURT.r + 0.3, Math.hypot(x - COURT.x, z - COURT.z));
  return h;
}
/** the stretches of road that lie on the ground (the rest is bridge) */
const stretch = (p: Path, s0: number, s1: number): PathDef => { const n = Math.max(2, Math.round((s1 - s0) / 2.2)); return { pts: Array.from({ length: n + 1 }, (_, i): P2 => { const q = p.at(s0 + ((s1 - s0) * i) / n); return [q.x, q.z]; }), width: 3 }; };
const sAt = (p: Path, x: number, z: number): number => p.nearest(x, z).s;
/** arc lengths where the decks begin and end */
export const DECK_S = { a0: sAt(roadA, BRIDGE.x - BRIDGE.len / 2, BRIDGE.z), a1: sAt(roadA, BRIDGE.x + BRIDGE.len / 2, BRIDGE.z), b0: sAt(roadB, YATSU.x0, YATSU.z), b1: sAt(roadB, YATSU.x1, YATSU.z) };
const landRoads = [stretch(roadA, 0, DECK_S.a0 - 0.6), stretch(roadA, DECK_S.a1 + 0.6, roadA.length), stretch(roadB, 0, DECK_S.b0 - 0.6), stretch(roadB, DECK_S.b1 + 0.6, roadB.length)];
/** the ground without decks: what the terrain mesh and the pond bed show */
export const ground = gridHeight(shapeGround(terrain, landRoads, plots, { shoulder: 1.5, profile: (_i, _s, h) => Math.max(h, 0.66) }), 32, 32);

export const onBridge = (x: number, z: number): boolean => Math.abs(x - BRIDGE.x) <= BRIDGE.len / 2 && Math.abs(z - BRIDGE.z) <= BRIDGE.w / 2;
export const yatsuZ = (i: number): number => YATSU.z + (i % 2 ? 1 : -1) * YATSU.jog;
export const onYatsu = (x: number, z: number): boolean => { const t = (x - YATSU.x0) / (YATSU.x1 - YATSU.x0); return t >= 0 && t <= 1 && Math.abs(z - yatsuZ(Math.min(YATSU.n - 1, Math.floor(t * YATSU.n)))) <= YATSU.w / 2; };
export function height(x: number, z: number): number {
  let h = ground(x, z);
  if (onBridge(x, z)) h = Math.max(h, bridgeDeck(x)); else if (onYatsu(x, z)) h = Math.max(h, YATSU.y);
  else for (const s of SAWATARI) if (Math.hypot(x - s[0], z - s[1]) < 0.75) h = Math.max(h, 0.3);
  const v = verandaY(x, z); return v > h ? v : h;
}
/** the floor in front of the house and the shoe-stone that leads up to it */
export const verandaY = (_x: number, _z: number): number => -99;
/** deep water, the steep of the falls, the rim */
export function blocked(x: number, z: number): boolean {
  if (x * x + z * z > 28.2 * 28.2 || inGrove(x, z)) return true;
  const h = height(x, z); if (h < WATER_Y - 0.6) return true; if (h < 1.6) return false;
  const e = 0.4; return Math.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e) > 1.2;
}

/** The rocks of the moon court: [x, z, radius, height]. The big one, its companion, and one that is mostly under ground. */
export const COURT_ROCKS: [number, number, number, number][] = [[15.6, 6.6, 0.85, 1.25], [16.75, 6.2, 0.5, 0.55], [15.0, 7.7, 0.42, 0.32], [11.0, 3.3, 0.7, 0.5], [10.75, 4.35, 0.36, 0.7]];
/** the moon-viewing cone of sand */
export const KOGETSU = { x: 14.0, z: 3.4, r: 1.15, top: 0.5, h: 1.05 };

const wallBox = (x0: number, x1: number): Collider => { const c = Math.cos(GATE.rot), s = Math.sin(GATE.rot), m = (x0 + x1) / 2; return { c: [GATE.x + c * m, GATE.z - s * m], h: [(x1 - x0) / 2, 0.45], rot: GATE.rot }; };
export const WALL = { left: -5.7, right: 6.6 };
/** The garden wall goes on from the left end of the gate along the rim, and stops where the road comes out under it. */
export const RIM_WALL: P2[] = (() => { const x = GATE.x + Math.cos(GATE.rot) * WALL.left, z = GATE.z - Math.sin(GATE.rot) * WALL.left, a0 = Math.atan2(z, x), a1 = a0 < 0 ? -Math.PI + 0.035 : Math.PI, o: P2[] = [[x, z]]; for (let i = 1; i <= 5; i++) { const a = a0 + ((a1 - a0) * i) / 5; o.push([Math.cos(a) * 28.35, Math.sin(a) * 28.35]); } return o; })();
/** the roots of the four cherries; petals lie thick below them */
export const CHERRIES: { x: number; z: number; s: number; rot: number }[] = [
  { x: -2.9, z: -8.7, s: 1.12, rot: 0.25 }, { x: -21.4, z: -0.2, s: 1.05, rot: 2.2 }, { x: -3.3, z: 11.0, s: 0.72, rot: 1.1 }, { x: 4.6, z: -13.4, s: 0.95, rot: 4.0 },
];
/** the other trees with a trunk to walk round: [x, z, scale, turn] */
export const NIWAKI: [number, number, number, number][] = [[-14.0, 6.1, 1.0, 2.4], [8.2, -13.9, 1.12, 0.4], [-25.7, -3.4, 0.9, 1.2]];
export const MOMIJI: [number, number, number, number][] = [[-12.9, -15.6, 1.05, 0.4], [-12.2, -20.2, 1.12, 2.1], [2.6, -17.6, 0.95, 4.2], [-16.4, -20.6, 0.95, 5.3], [6.2, -20.2, 0.9, 1]];
export const PINES: [number, number, number, number][] = [[-10.4, -24.4, 0.86, 0.3], [-4.6, -25.2, 1.0, 1.9], [-1.2, -24.0, 0.78, 4.4], [5.0, -24.6, 0.82, 2.7]];
/** the fence in front of the bamboo; nobody goes in */
export const FENCE: [number, number][] = [[21.4, -9.6], [22.1, -6.4], [23.3, -3.2], [23.9, 0.2], [23.7, 3.4]];
const inGrove = (x: number, z: number): boolean => { if (x < 21.3 || z < -9.7 || z > 3.5) return false; for (let i = 1; i < FENCE.length; i++) { const [ax, az] = FENCE[i - 1], [bx, bz] = FENCE[i]; if (z <= bz || i === FENCE.length - 1) return x > ax + ((bx - ax) * (z - az)) / (bz - az) - 0.25; } return false; };

export const colliders: Collider[] = [
  { c: [HOUSE.x - 0.67, HOUSE.z + 0.7], h: [4.98, 3.62], rot: HOUSE.rot },
  wallBox(WALL.left, -GATE.r), wallBox(GATE.r, WALL.right),
  { c: [LANTERN.x, LANTERN.z], r: 0.55 },
  { c: [KOGETSU.x, KOGETSU.z], r: KOGETSU.r },
  ...COURT_ROCKS.filter((r) => r[3] > 0.45).map((r): Collider => ({ c: [r[0], r[1]], r: r[2] })),
  ...CHERRIES.map((c): Collider => ({ c: [c.x, c.z], r: 0.42 * c.s })), ...[...NIWAKI, ...MOMIJI, ...PINES].map(([x, z, s]): Collider => ({ c: [x, z], r: 0.3 * s })),
  // five gates up the hill, the spirit cherry, the bronze hare, the pine with bells, the dragon of stone
  { c: [2, -21.8], r: 2.2 }, { c: [9, -24.2], r: 1.2 }, { c: [18, 17.6], r: 1.0 }, { c: [-0.5, -13.6], r: 0.9 }, { c: [-2, 24.8], r: 1.5 },
];
