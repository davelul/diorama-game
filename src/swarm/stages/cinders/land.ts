/**
 * The Cinders: where everything stands. Pure numbers, shared by the rules (def.ts) and the picture (art.ts and friends).
 * A plain of cold ash below a smithy that was built for someone much larger. North (−Z): the hill with the anvil and what is left of the forge. North-east: the crucible that tipped over. East: basalt columns and the weighing house.
 * South-east: the pond that never set. South: a chain that somebody dropped. South-west: where old tools are buried. West: the bellows and the quenching tub. North-west: the slag yard.
 * Two creeks of melt run down from the hill and out over the edge. They are no walls: one can wade, at a price, and there are bridges. The middle stays cold.
 */
import { clamp01, fbm2, smax, smooth } from '@/core/math';
import { blots, type Blot } from '../kit/blots';
import { gridHeight } from '@/levels/helpers';
import type { Collider } from '@/levels/types';

type P2 = [number, number];
export const HALF = 56, BOUNDS = { type: 'rect', hx: HALF, hz: HALF, r: 8 } as const;
export const HAMMER = { x: 0, z: -8, r: 1.7 }, SPAWN = { x: 0, z: 1 };
/** the picture's own places for the shrines */
export const PLACES = { anvil: [0, -38.5], slag: [-37.5, -33], chain: [4, 31.5], columns: [41, 14.5], bellows: [-42.5, -4], crucible: [41, -38.5], graves: [-46.5, 32], scales: [45, -20.5], quench: [-45.5, 15], trough: [21, 47.5], stall: [-14.5, 45.5], pond: [47, 45.5] } as const;
export const ANVIL = { x: 1, z: -46.6, rot: 0.12, hx: 3.6, hz: 1.4 }, FORGE = { x: -10.5, z: -50.4, rot: 0.18, hx: 3.4, hz: 2.4 };
export const CRUCIBLE = { x: 31.5, z: -45.4, r: 3.3 }, BELLOWS = { x: -49.6, z: -9.6, rot: 0.9, hx: 4.2, hz: 1.9 }, QUENCH = { x: -50.2, z: 19.4, r: 2.5 }, TROUGH = { x: 21, z: 52.2, hx: 3.0, hz: 0.9 }, WAGON = { x: -15, z: 50.6, rot: 0.1, hx: 2.0, hz: 1.1 }, HOUSE = { x: 49, z: -26, rot: -0.2, hx: 2.6, hz: 2.0 };
/** stacks of ingots that have not quite gone cold: x, z, turn, layers */
export const INGOTS: [number, number, number, number][] = [[-44.5, -39.5, 0.2, 4], [-37, -41.5, -0.1, 3], [-45.5, -31, 1.4, 3], [-30, -38.4, 0.5, 2], [-51.6, -47.5, 0.9, 4]];
/** slag heaps: x, z, radius, height */
export const HEAPS: [number, number, number, number][] = [[-30, -50.5, 3.2, 2.4], [-52.4, -23.6, 2.6, 1.8], [15.4, -52, 2.8, 2.0], [52.6, 30, 2.6, 1.9]];
/** tools set upright in the ash like headstones: x, z, turn, which (0 hammer, 1 file, 2 tongs, 3 spanner, 4 saw blade, 5 chisel) */
export const GRAVES: [number, number, number, number][] = [[-51.6, 27.6, 0.25, 0], [-52, 38, -0.15, 4], [-45.4, 40.2, 0.1, 1], [-39.6, 36.6, -0.3, 2], [-46, 47.8, 0.2, 3], [-38.6, 45.6, -0.1, 5], [-52.2, 47.2, 0.3, 1], [-39.4, 27.4, 0.35, 5], [-31.6, 50.8, -0.2, 0]];
/** links of the big chain that stick up out of the ash: x, z, heading, how far up 0..1 */
export const LINKS: [number, number, number, number][] = [[-7.6, 38, 1.2, 0.5], [-4.6, 39, 1.3, 0.9], [2.2, 39.6, 1.75, 0.4], [5.2, 38.8, 1.85, 1], [8.2, 37.6, 1.95, 0.55], [14.4, 33.8, 2.2, 0.8], [16.8, 32, 2.3, 0.45]];
/** columns of basalt: x, z, radius of the bundle, height */
export const COLUMNS: [number, number, number, number][] = [[48.8, 5.2, 3.0, 5.2], [52.4, 13.6, 2.6, 4.2], [47.6, 21.4, 2.6, 3.2], [40, 4.8, 1.7, 2.0], [36.4, 21, 1.5, 1.4], [30.2, 11.4, 1.3, 1.2], [53, -2.4, 2.2, 3.4]];
/** lone rocks */
export const ROCKS: [number, number, number, number][] = [[-14.6, -13, 1.0, 0.6], [17.6, -10.6, 0.9, 1.8], [-19.6, 13.6, 0.95, 2.6], [12.4, 27.6, 0.9, 0.3], [-10.6, 28, 1.05, 4.1], [-26.6, -28.8, 1.1, 5], [7.4, -30.6, 1.0, 1.1], [33.4, -28.6, 1.05, 2.9], [-40, 5.4, 0.9, 3.7], [10.4, 53.4, 1, 0.8], [-22.6, 53, 1.1, 2.2], [53, -12, 1, 5.2]];
/** where the ground breathes: twelve vents in a wide ring round the middle, in the order in which they go off */
export const VENTS: P2[] = [[1.5, -22.4], [12.6, -20.4], [23, -11.6], [25.6, 0.6], [23.4, 12], [16, 21], [4.4, 21.4], [-7.4, 23.4], [-17.6, 19.4], [-23, 7.6], [-21.6, -5], [-11, -17.4]];

/** the creeks: middle line, half width */
const cat = (p: P2[], n = 7): P2[] => { const o: P2[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); o.push([f(0), f(1)]); } } o.push(p[p.length - 1]); return o; };
export const CREEKS: { pts: P2[]; half: number }[] = [
  { half: 1.35, pts: cat([[-9.6, -45.6], [-13.4, -40], [-16.6, -33.4], [-18.6, -26], [-26, -20], [-33, -12], [-32, -2.6], [-34.6, 6.4], [-38.6, 14], [-34.8, 22.6], [-29, 30], [-28.6, 39.4], [-34, 48], [-35, 56.4]]) },
  { half: 1.25, pts: cat([[28, -42.4], [23.6, -37], [22.4, -30.4], [27, -24], [34.4, -19], [36, -11], [42, -6.4], [49, -7.6], [56.4, -6]]) },
  { half: 1.1, pts: cat([[33, 38], [34.6, 44], [32, 50], [33.4, 56.4]]) },
];
export const POND = { x: 33.4, z: 34.4, rx: 6.2, rz: 5.0 };
const segD = (x: number, z: number, a: P2, b: P2): number => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/** positive in the melt (units from its edge), negative on dry ground */
export const meltD = gridHeight((x, z) => {
  let d = -9; for (const c of CREEKS) { const w = c.half * (1 + 0.18 * Math.sin(x * 0.31 + z * 0.37)); for (let i = 0; i < c.pts.length - 1; i++) { const q = w - segD(x, z, c.pts[i], c.pts[i + 1]); if (q > d) d = q; } }
  const u = Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz); return smax(d, (1 - u) * POND.rz, 1.2) + 0.25 * fbm2(x * 0.3, z * 0.3, 2);
}, HALF + 1, HALF + 1, 0.5);

/** bridges: middle, heading of the way across (0 = +Z), length, width, what it is made of */
export const BRIDGES: { x: number; z: number; yaw: number; len: number; w: number; kind: 'file' | 'stone' | 'spanner' | 'saw' }[] = [
  { x: -17.4, z: -30, yaw: 1.32, len: 7.2, w: 2.5, kind: 'file' }, { x: -32.2, z: -5.4, yaw: 1.62, len: 6.6, w: 3.0, kind: 'stone' }, { x: -37.2, z: 17.6, yaw: 1.95, len: 7.4, w: 2.4, kind: 'spanner' },
  { x: 22.6, z: -32.4, yaw: 1.42, len: 6.8, w: 2.6, kind: 'stone' }, { x: 38.8, z: -8.4, yaw: -0.62, len: 7.4, w: 2.6, kind: 'saw' }, { x: -28.6, z: 35.4, yaw: 1.5, len: 6.6, w: 2.4, kind: 'file' }, { x: 33.3, z: 47, yaw: 1.16, len: 6.4, w: 2.4, kind: 'saw' },
];
/** on which bridge, and where on it: u along, v across */
const across = (x: number, z: number, pad = 0): { b: (typeof BRIDGES)[number]; u: number; v: number } | null => { for (const b of BRIDGES) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), u = dx * s + dz * c, v = dx * c - dz * s; if (Math.abs(u) < b.len / 2 + pad && Math.abs(v) < b.w / 2 + pad) return { b, u, v }; } return null; };
/** for the rules: 0 or less = dry, 1 = deep in it */
export const creekAt = (x: number, z: number): number => { const d = meltD(x, z); return d <= 0 || across(x, z, 0.1) ? Math.min(d, 0) : clamp01(d / 0.8); };

/** dunes of ash, laid by a wind from the west: x, z, length, width, height, turn */
export const DUNES: [number, number, number, number, number, number][] = [[-24, 43.6, 13, 6, 0.95, 0.1], [-44, 23, 12, 5.4, 0.85, -0.1], [22, -22, 11, 5, 0.7, 0.2], [-22, -40, 12, 6, 0.9, 0], [10, 14.4, 11, 4.6, 0.5, 0.12], [38, 28, 12, 5.4, 0.8, 0.1], [-44, -18, 12, 6, 0.9, 0.1], [44, -48, 10, 6, 0.9, 0.2], [6, 46, 13, 5.4, 0.8, -0.1], [-26, 24, 9, 4.6, 0.7, 0.3], [28.6, 24, 9, 4, 0.55, 0.05], [-5, -31, 11, 4.6, 0.6, -0.12], [51, 38, 8, 5, 0.75, 0], [-10, 12.6, 10, 4.2, 0.42, 0]];
const dune = (x: number, z: number): number => { let h = 0; for (const [cx, cz, L, W, H, a] of DUNES) { const dx = x - cx, dz = z - cz; if (Math.abs(dx) > L + 2 || Math.abs(dz) > L + 2) continue; const c = Math.cos(a), s = Math.sin(a), u = (dx * c + dz * s) / L, v = (-dx * s + dz * c) / W; if (Math.abs(v) >= 1) continue; const brow = 0.26 + 0.34 * v * v, k = u < brow ? smooth(-0.62, brow, u) : smooth(brow + 0.2, brow, u); h = Math.max(h, H * k * (1 - smooth(0.35, 1, Math.abs(v)))); } return h; };
const hump = (x: number, z: number, cx: number, cz: number, r: number, h: number, flat = 0.22): number => h * smooth(r, r * flat, Math.hypot(x - cx, z - cz));
const lie = (x: number, z: number): number => 0.6 * smooth(13, 34, Math.hypot(x, z + 1)) * fbm2(x * 0.05 + 31, z * 0.05 + 8, 2) + hump(x, z, -3, -51, 27, 3.9, 0.36) + hump(x, z, 34, -50, 19, 2.2, 0.3) + hump(x, z, 51, 10, 17, 1.7) + hump(x, z, -49, 36, 18, 1.0) + hump(x, z, -48, -12, 15, 0.9) + hump(x, z, -43, -42, 17, 0.7);
const FLAT: [number, number, number, number][] = [[0, -3, 9, 6], [ANVIL.x, ANVIL.z, 4.6, 2.5], [FORGE.x, FORGE.z, 4, 2.5], [CRUCIBLE.x, CRUCIBLE.z, 3.6, 3], [BELLOWS.x, BELLOWS.z, 4, 3], [QUENCH.x, QUENCH.z, 2.8, 2.4], [TROUGH.x, TROUGH.z, 3.2, 2], [WAGON.x, WAGON.z, 2.6, 2], [HOUSE.x, HOUSE.z, 3.6, 3], ...VENTS.map(([x, z]): [number, number, number, number] => [x, z, 1.8, 2.2]), ...COLUMNS.map(([x, z, r]): [number, number, number, number] => [x, z, r, 2.4]), ...INGOTS.map(([x, z]): [number, number, number, number] => [x, z, 1.6, 2]), ...Object.values(PLACES).map(([x, z]): [number, number, number, number] => [x, z, 3.7, 3])];
const FLATS = FLAT.map(([x, z, r, f]) => ({ x, z, r, f, h: lie(x, z) }));
const dry = gridHeight((x, z) => { let h = lie(x, z), w = 1; for (const q of FLATS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + q.f) { const k = smooth(q.r + q.f, q.r, d); h += (q.h - h) * k; w = Math.min(w, 1 - k); } } return h + dune(x, z) * w * smooth(-1.2, -3.4, meltD(x, z)); }, HALF + 1, HALF + 1, 0.25);
/** the ground as it is seen: banks and beds of the creeks, without the bridges */
export const ground = gridHeight((x, z) => { const d = meltD(x, z); let h = dry(x, z); if (d > -2.6) h -= 0.62 * smooth(-1.9, 0.55, d) + 0.45 * smooth(0.2, 1.4, d); for (const [vx, vz] of VENTS) { const r = Math.hypot(x - vx, z - vz); if (r < 2.6) h += 0.26 * smooth(2.5, 1.15, r) - 0.5 * smooth(0.95, 0.55, r); } return h; }, HALF, HALF, 0.25);
/** height of the melt above the bed */
export const MELT = 0.57;
const ends = new Map(BRIDGES.map((b) => { const s = Math.sin(b.yaw) * b.len / 2, c = Math.cos(b.yaw) * b.len / 2; return [b, [dry(b.x - s, b.z - c), dry(b.x + s, b.z + c)]] as const; }));
export const deckY = (b: (typeof BRIDGES)[number], u: number): number => { const [p, q] = ends.get(b)!, t = clamp01(u / b.len + 0.5), rise = b.kind === 'stone' ? 0.5 : 0.10; return p + (q - p) * t + 0.12 + rise * (1 - (2 * t - 1) ** 2); };
/** what feet stand on: in the creeks one wades, ankle deep, on the crust */
export const height = (x: number, z: number): number => { const g = Math.max(ground(x, z), dry(x, z) - 0.6), o = across(x, z, 0.25); if (!o) return g; const k = smooth(o.b.w / 2 + 0.25, o.b.w / 2, Math.abs(o.v)) * smooth(o.b.len / 2 + 0.25, o.b.len / 2 - 0.35, Math.abs(o.u)); return Math.max(g, g + (deckY(o.b, o.u) - g) * k); };

/** the ways people took: from the hammer past everything, never straight */
export const TRAILS: P2[][] = [
  [[36.6, 12.6], [29, 6], [19.6, 6.4], [11, 2.4], [4.4, 5.6], [-4, 6.8], [-13, 2.6], [-20.6, 1.4], [-26.4, -4], [-32.2, -5.4], [-38, -4.4]], [[11, 2.4], [13.6, -7.4], [7.6, -14.6], [6, -25.6], [1.6, -34.6]], [[-4, 6.8], [-2.6, 15.6], [2, 25], [3.6, 28.4]],
  [[7.6, -14.6], [15.6, -25.6], [22.6, -32.4], [31, -34.6], [37.6, -37]], [[-13, 2.6], [-14.6, -9], [-13, -22.6], [-17.4, -30], [-26, -32.4], [-34, -33]], [[29, 6], [34, -1.6], [38.8, -8.4], [43, -17]], [[-20.6, 1.4], [-27.6, 12.6], [-37.2, 17.6], [-42.4, 16.4]], [[-2, 33], [-8, 41], [-12.4, 43]], [[-27.6, 12.6], [-24.4, 24], [-22, 33.6], [-28.6, 35.4], [-38, 33], [-43.6, 32]], [[7.6, 33.4], [14, 40.6], [19.4, 44.4]], [[24.6, 49.4], [30, 48.4], [36.6, 45.6], [43.6, 45.6]],
];
/** sulphur on the ground, wherever something breathes through it: grey-green, pale in the middle, and never red */
export const SULPHUR: Blot[] = [[-47.4, -13, 9, 7.6, 0.2], [-51.6, 2.4, 4, 4.4, 0], [-37.6, -21.4, 4.4, 2, 0.4], [42, -46, 13, 5, 0.12], [27.4, -52.6, 4.6, 2, 0], [3.6, 49.6, 14, 4.4, 0.04], [-11.6, 38.6, 5, 2, 0.2], [30, 5.4, 6, 2.6, 0.5], [22.6, -4.2, 2.6, 1.3, 0.3], [-14.6, 13.4, 5.4, 2.2, 0.2], [52, 34, 4.6, 6, 0]];
/** plates of cooled melt, smooth, dark as old iron */
export const PLATES: Blot[] = [[5.6, -27.6, 13, 4.6, 0.08], [-6.6, -36.6, 5, 2.2, 0.2], [29.6, -13.6, 5.4, 8, 0.5], [18.4, -13.4, 3.4, 1.7, 0.2], [-26.4, 10.4, 4.4, 8.4, -0.15], [-21, 30.6, 8.4, 4.4, 0.4], [-10.6, 19, 3.4, 1.6, 0.4], [42.6, 41.4, 9, 7, 0.3], [21.6, 33.6, 4, 6, 0.2], [-41, 48.6, 8, 4, 0.1], [-24, -47, 5.4, 6, 0.3], [48, -33.4, 5, 2.6, 0]];
/** soot, where the forge has breathed out for two hundred years: broad tongues, nearly black */
export const SOOTS: Blot[] = [[-6, -13.6, 15, 5.4, 0.42], [14, 12.6, 14, 5.2, -0.34], [-13, 26.4, 11, 4.6, 0.3], [40, -36, 12, 5.4, 0.3], [-46, 12.6, 9, 6.4, 0.5], [46, 27.4, 9, 5, -0.2], [-42, -46.6, 12, 6, 0.1], [8, 43.6, 15, 4.4, -0.16], [16.6, -45, 9, 5.4, 0.2], [-48, 33, 7, 9, 0.1], [-24, 48, 8, 4, 0.2]];
/** and the pale ash that came down last, drifted up against whatever was in its way */
export const GREYS: Blot[] = [[8.6, -6, 12, 3.8, 0.24], [-14.6, 7.4, 11, 3.8, 0.12], [20, 25.6, 11, 4.6, 0.16], [-7, 34.6, 10, 3.4, -0.1], [-46, -4.4, 6, 8, 0.2], [46, -20, 9, 5, 0.2], [-34, -31, 9, 4.6, 0.3], [47, 9.6, 8, 9, 0.2], [-45, 43, 9, 4.6, 0.1], [2.6, -46, 11, 4, 0.1], [20, 50, 9, 3.4, 0.1], [29, -4, 5, 7, 0.4]];
export const soot = blots(SOOTS, 41, { ragged: 0.85, along: 0.10, across: 0.30, gaps: 0.18 }), grey = blots(GREYS, 67, { ragged: 0.9, along: 0.09, across: 0.34, gaps: 0.22 });
export const sulphur = blots(SULPHUR, 5, { ragged: 0.8, along: 0.14, across: 0.42, gaps: 0.3 }), plate = blots(PLATES, 23, { ragged: 0.75, along: 0.2, across: 0.26 });

const box = (o: { x: number; z: number; rot: number; hx: number; hz: number }): Collider => ({ c: [o.x, o.z], h: [o.hx, o.hz], rot: o.rot });
export const COLLIDERS: Collider[] = [
  { c: [HAMMER.x, HAMMER.z], r: HAMMER.r }, box(ANVIL), box(FORGE), { c: [CRUCIBLE.x, CRUCIBLE.z], r: CRUCIBLE.r }, box(BELLOWS), { c: [QUENCH.x, QUENCH.z], r: QUENCH.r }, box({ ...TROUGH, rot: 0 }), box(WAGON), box(HOUSE),
  ...INGOTS.map(([x, z, rot]): Collider => ({ c: [x, z], h: [1.35, 0.95], rot })), ...HEAPS.map(([x, z, r]): Collider => ({ c: [x, z], r: r * 0.8 })), ...GRAVES.map(([x, z]): Collider => ({ c: [x, z], r: 0.8 })), ...LINKS.filter((l) => l[3] > 0.6).map(([x, z]): Collider => ({ c: [x, z], r: 1.0 })), ...COLUMNS.map(([x, z, r]): Collider => ({ c: [x, z], r })), ...ROCKS.map(([x, z, k]): Collider => ({ c: [x, z], r: k })),
];
export const at3 = (x: number, z: number, y = 0): [number, number, number] => [x, height(x, z) + y, z];
