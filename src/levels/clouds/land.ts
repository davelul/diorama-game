/** 11 · Cloud Isles — the lie of the land: seven islands, their bridges, roads and plots. Pure data and maths, shared by the sim and the art. */
import type { Bounds, Collider, PathDef, PlotDef } from '../types';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, pathPlot, shapeGround } from '../helpers';
import { clamp, clamp01, fbm2, noise2, smooth } from '@/core/math';

export const R = 29;
export const BOUNDS: Bounds = { type: 'circle', r: R };

/** ---------- islands ---------- */
export interface Blob { x: number; z: number; rx: number; rz: number; rot?: number }
export interface Isle {
  id: 'dock' | 'sheep' | 'front' | 'hub' | 'falls' | 'balloon' | 'obs';
  /** top of the turf */
  y: number;
  /** how far the rock hangs down below the turf */
  drop: number;
  blobs: Blob[];
  /** centre used by the art (rods, roots) */
  c: P2;
}
export const ISLES: Isle[] = [
  { id: 'dock', y: 2.7, drop: 4.6, c: [-20.4, -5.4], blobs: [{ x: -20.2, z: -5.6, rx: 7.0, rz: 5.8 }, { x: -17.4, z: -7.2, rx: 4.6, rz: 3.6 }, { x: -23.2, z: -9.9, rx: 5.6, rz: 4.8 }] },
  { id: 'sheep', y: 1.5, drop: 3.7, c: [-15.6, 9.6], blobs: [{ x: -15.9, z: 9.7, rx: 7.2, rz: 6.2 }, { x: -20.0, z: 7.4, rx: 3.6, rz: 3.4 }] },
  { id: 'front', y: 0.7, drop: 3.4, c: [1.6, 18.0], blobs: [{ x: 1.6, z: 18.2, rx: 9.0, rz: 5.6 }, { x: -2.8, z: 16.8, rx: 3.9, rz: 4.3 }] },
  { id: 'hub', y: 2.8, drop: 4.8, c: [0.6, 1.3], blobs: [{ x: 0.8, z: 1.2, rx: 8.5, rz: 6.5 }, { x: -5.0, z: -0.8, rx: 4.6, rz: 4.4 }] },
  { id: 'falls', y: 1.8, drop: 4.0, c: [18.7, 7.8], blobs: [{ x: 18.8, z: 7.6, rx: 7.0, rz: 6.2 }, { x: 22.0, z: 8.6, rx: 4.0, rz: 4.6 }] },
  { id: 'balloon', y: 3.4, drop: 4.6, c: [20.6, -9.6], blobs: [{ x: 20.4, z: -9.4, rx: 7.0, rz: 5.7 }, { x: 22.6, z: -11.6, rx: 5.0, rz: 4.6 }] },
  { id: 'obs', y: 5.7, drop: 5.4, c: [-1.4, -17.2], blobs: [{ x: -1.4, z: -17.0, rx: 9.6, rz: 6.6 }, { x: 4.2, z: -15.6, rx: 4.4, rz: 4.2 }] },
];
export const isle = (id: Isle['id']): Isle => ISLES.find((i) => i.id === id)!;
/** islets nobody can walk on: [x, z, radius, turf height, drop] */
export const ISLETS: { x: number; z: number; r: number; y: number; drop: number; kind: 'pine' | 'post' | 'bench' | 'ram' | 'rock' }[] = [
  { x: -8.6, z: 23.6, r: 1.25, y: -0.35, drop: 2.1, kind: 'ram' },
  { x: 12.0, z: -1.6, r: 1.5, y: 2.1, drop: 3.2, kind: 'post' },
  { x: 13.8, z: 20.4, r: 1.7, y: 0.2, drop: 2.6, kind: 'bench' },
  { x: 12.4, z: -20.6, r: 1.9, y: 4.4, drop: 3.8, kind: 'pine' },
  { x: -13.6, z: -18.6, r: 1.7, y: 3.2, drop: 3.4, kind: 'pine' },
  { x: -26.2, z: 4.2, r: 1.0, y: 0.4, drop: 2.2, kind: 'rock' },
  { x: 26.8, z: -0.8, r: 1.1, y: 1.4, drop: 2.6, kind: 'rock' },
];

const ellipse = (b: Blob, x: number, z: number): number => {
  let dx = x - b.x, dz = z - b.z; if (b.rot) { const c = Math.cos(b.rot), s = Math.sin(b.rot), u = dx * c - dz * s; dz = dx * s + dz * c; dx = u; }
  const ax = dx / b.rx, az = dz / b.rz, k0 = Math.hypot(ax, az); if (k0 < 1e-5) return -Math.min(b.rx, b.rz);
  return (k0 * (k0 - 1)) / Math.hypot(ax / b.rx, az / b.rz);
};
/** hand-broken outline: big bays, then chips */
const ragged = (x: number, z: number): number => fbm2(x * 0.17 + 3.3, z * 0.17 - 7.1, 2) * 1.15 + fbm2(x * 0.62, z * 0.62 + 4.4, 2) * 0.34;
/** headlands grown where something needs to stand: bridge ends, plots, trees. [x, z, radius] */
const heads = new Map<Isle['id'], [number, number, number][]>();
const sminK = (d: number, e: number, K: number): number => { const k = clamp01(0.5 + (0.5 * (d - e)) / K); return d + (e - d) * k - K * k * (1 - k); };
/** signed distance to one island's rim, negative inside */
export function sdRaw(i: Isle, x: number, z: number): number {
  let d = 1e9; for (const b of i.blobs) d = sminK(d, ellipse(b, x, z), 1.2);
  if (d > 7) return d; d += ragged(x, z); const H = heads.get(i.id); if (H) for (const [hx, hz, r] of H) { const e = Math.hypot(x - hx, z - hz) - r; if (e < d + 1) d = sminK(d, e, 0.9); }
  return Math.max(d, Math.hypot(x, z) - (R - 0.25));   // the rock ends before the piece does
}

/** ---------- bridges ---------- */
export interface Bridge { id: string; a: P2; b: P2; /** full walking width */ w: number; /** how much it hangs */ sag: number; kind: 'road' | 'rope'; from: Isle['id']; to: Isle['id'] }
export const BRIDGES: Bridge[] = [
  { id: 'dock-sheep', a: [-18.9, -0.9], b: [-16.9, 4.8], w: 3.5, sag: 0.3, kind: 'road', from: 'dock', to: 'sheep' },
  { id: 'sheep-front', a: [-9.4, 12.9], b: [-5.0, 15.5], w: 3.5, sag: 0.24, kind: 'road', from: 'sheep', to: 'front' },
  { id: 'front-hub', a: [3.0, 13.6], b: [2.6, 6.7], w: 3.5, sag: 0.3, kind: 'road', from: 'front', to: 'hub' },
  { id: 'balloon-falls', a: [19.0, -4.8], b: [18.9, 2.1], w: 3.5, sag: 0.32, kind: 'road', from: 'balloon', to: 'falls' },
  { id: 'falls-front', a: [14.0, 12.0], b: [9.3, 15.4], w: 3.5, sag: 0.24, kind: 'road', from: 'falls', to: 'front' },
  { id: 'hub-obs', a: [2.7, -4.7], b: [1.9, -11.7], w: 3.5, sag: 0.22, kind: 'road', from: 'hub', to: 'obs' },
  // for people only: narrow, quick, and not for the nervous
  { id: 'sheep-hub', a: [-10.0, 6.8], b: [-6.4, 3.4], w: 2.3, sag: 0.34, kind: 'rope', from: 'sheep', to: 'hub' },
  { id: 'hub-falls', a: [7.9, 3.0], b: [12.9, 5.4], w: 2.3, sag: 0.36, kind: 'rope', from: 'hub', to: 'falls' },
  { id: 'dock-obs', a: [-15.0, -9.4], b: [-9.6, -14.6], w: 2.3, sag: 0.42, kind: 'rope', from: 'dock', to: 'obs' },
  { id: 'balloon-obs', a: [14.6, -11.4], b: [7.4, -14.5], w: 2.3, sag: 0.42, kind: 'rope', from: 'balloon', to: 'obs' },
];
/** ---------- roads ---------- */
const br = (id: string, rev = false): P2[] => { const q = BRIDGES.find((b) => b.id === id)!; const [a, b] = rev ? [q.b, q.a] : [q.a, q.b]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; return [[a[0] - ux * 1.1, a[1] - uz * 1.1], a, b, [b[0] + ux * 1.1, b[1] + uz * 1.1]]; };
const HOME: P2[] = [...br('front-hub'), [-0.4, 3.4], [-2.7, 0.7], [-0.5, -1.9], ...br('hub-obs'), [0.9, -13.7], [-1.0, -14.5]];
export const paths: PathDef[] = [
  // a rift in the air between two leaning stones, modelled in rift.ts. The kit has no style for it yet: 'pipe' has the same walls
  { width: 3, gate: { s: 3.2, style: 'pipe', w: 3.0, h: 2.5, depth: 3.5 }, pts: [[-26.1, -9.5], [-23.7, -7.3], [-21.0, -4.8], ...br('dock-sheep'), [-17.5, 8.9], [-15.2, 12.0], ...br('sheep-front'), [-1.0, 17.7], [2.2, 17.2], ...HOME] },
  // roots hang down on the far side of the balloon isle. Somebody has been climbing them
  { width: 3, gate: { s: 3.2, style: 'burrow', w: 3.0, h: 2.4, depth: 3.4 }, pts: [[24.7, -12.2], [22.7, -9.7], [20.6, -7.4], ...br('balloon-falls'), [20.6, 6.3], [18.6, 10.0], ...br('falls-front'), [6.0, 17.6], [3.7, 16.9], ...HOME] },
];
/** Both come out of a cloud with a hole in it, at the edge between two islands, and take the long way round the hub. */
export const airPaths: PathDef[] = [
  { width: 4, gate: { s: 2.6, style: 'cloud', w: 2.3, h: 1.9, y: 4.6, depth: 2.4 }, pts: [[-27.0, -1.0], [-24.7, 1.3], [-17.2, 5.4], [-8.6, 8.8], [-0.6, 7.2], [1.6, -0.6], [-1.6, -8.4], [-2.2, -15.6]] },
  { width: 4, gate: { s: 2.6, style: 'cloud', w: 2.3, h: 1.9, y: 5.0, depth: 2.4 }, pts: [[27.2, -3.7], [25.0, -1.3], [18.6, 4.8], [11.4, 9.4], [4.6, 7.6], [3.4, -0.6], [3.0, -8.4], [-2.2, -15.6]] },
];

/** ---------- plots ---------- */
export const plots: PlotDef[] = [
  { x: -23.6, z: -2.0, kind: 'std' }, { x: -16.4, z: -4.6, kind: 'std' }, { x: -17.6, z: -9.2, kind: 'std' },
  { x: -13.7, z: 8.2, kind: 'std' }, { x: -20.9, z: 9.0, kind: 'std' }, { x: -13.1, z: 4.9, kind: 'std' },
  { x: 2.2, z: 21.0, kind: 'std' }, { x: -1.6, z: 14.1, kind: 'std' }, { x: 6.9, z: 13.9, kind: 'std' },
  { x: 1.7, z: 0.9, kind: 'std' }, { x: 6.0, z: -1.2, kind: 'std' }, { x: -4.6, z: -2.9, kind: 'std', bonus: 'high' },
  { x: 15.7, z: 6.3, kind: 'std' }, { x: 23.8, z: 4.6, kind: 'std' },
  { x: 23.4, z: -5.0, kind: 'std' }, { x: 16.4, z: -8.5, kind: 'std' },
  { x: 5.4, z: -15.0, kind: 'std', bonus: 'high' },
  pathPlot(paths, 0, 28.5), pathPlot(paths, 1, 27.5), pathPlot(paths, 0, 51),
];

/** ---------- places ---------- */
export const PLACES = {
  /** observatory drum, and the glass porch in front of it where the Lamp burns */
  obs: { x: -3.0, z: -19.4, r: 3.5 }, porch: { x: -2.5, z: -15.95, r: 1.05 },
  cock: { x: -7.3, z: 1.6, r: 0.62 },
  office: { x: -21.4, z: -12.0, hx: 1.25, hz: 1.0, rot: 0.2 },
  mast: { x: -24.6, z: -12.6, r: 0.34 },
  shed: { x: -19.2, z: 13.4, hx: 1.2, hz: 0.95, rot: -0.55 },
  pond: { x: 22.6, z: 9.2, r: 1.75 }, lip: { x: 23.3, z: 12.7 },
  basket: { x: 18.4, z: -13.2, r: 0.85 },
  winch: { x: 20.6, z: -14.2, r: 0.5 },
};
export const LAMP = { x: PLACES.porch.x, z: PLACES.porch.z, y: 7.35 };
/** trees big enough to stop a hero: [x, z, trunk radius, scale] */
export const PINES: [number, number, number, number][] = [
  [-6.9, -3.9, 0.34, 1.0], [6.9, 5.0, 0.3, 0.8], [7.9, 1.0, 0.24, 0.62],
  [-26.3, -2.7, 0.26, 0.66], [-14.6, -7.4, 0.26, 0.66],
  [-22.4, 5.4, 0.3, 0.84], [-10.6, 10.0, 0.22, 0.56],
  [-6.3, 20.3, 0.28, 0.7], [9.4, 19.4, 0.26, 0.66],
  [13.4, 9.3, 0.24, 0.6], [23.7, 1.9, 0.28, 0.74],
  [15.2, -13.6, 0.3, 0.82], [26.7, -7.6, 0.24, 0.6],
  [-9.0, -18.6, 0.34, 0.96], [6.9, -18.8, 0.34, 1.0], [2.8, -21.6, 0.28, 0.74],
];
export const colliders: Collider[] = [
  { c: [3, -18.5], r: 0.9 }, { c: [5.5, 3], r: 0.5 },                                     // the tall crystals, and the stone that counts the thunder
  { c: [PLACES.obs.x, PLACES.obs.z], r: PLACES.obs.r }, { c: [PLACES.porch.x, PLACES.porch.z], r: PLACES.porch.r },
  { c: [PLACES.cock.x, PLACES.cock.z], r: PLACES.cock.r },
  { c: [PLACES.office.x, PLACES.office.z], h: [PLACES.office.hx, PLACES.office.hz], rot: PLACES.office.rot },
  { c: [PLACES.shed.x, PLACES.shed.z], h: [PLACES.shed.hx, PLACES.shed.hz], rot: PLACES.shed.rot },
  { c: [PLACES.mast.x, PLACES.mast.z], r: PLACES.mast.r }, { c: [PLACES.basket.x, PLACES.basket.z], r: PLACES.basket.r }, { c: [PLACES.winch.x, PLACES.winch.z], r: PLACES.winch.r },
  ...PINES.map(([x, z, r]): Collider => ({ c: [x, z], r })),
];

const head = (id: Isle['id'], x: number, z: number, r: number): void => { const l = heads.get(id); if (l) l.push([x, z, r]); else heads.set(id, [[x, z, r]]); };
const closest = (x: number, z: number): Isle => { let b = ISLES[0], d = 1e9; for (const i of ISLES) for (const q of i.blobs) { const e = ellipse(q, x, z); if (e < d) { d = e; b = i; } } return b; };
for (const q of BRIDGES) { const l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), ux = (q.b[0] - q.a[0]) / l, uz = (q.b[1] - q.a[1]) / l, r = q.w / 2 + 0.95; head(q.from, q.a[0] - ux * (r - 0.7), q.a[1] - uz * (r - 0.7), r); head(q.to, q.b[0] + ux * (r - 0.7), q.b[1] + uz * (r - 0.7), r); }
for (const p of plots) if (p.kind === 'std') head(closest(p.x, p.z).id, p.x, p.z, 2.45);
for (const [x, z] of PINES) head(closest(x, z).id, x, z, 1.15);

/** ---------- ground ---------- */
/** the pond's bowl and the little channel to the lip */
export const POND_Y = 1.62;
export function pondSd(x: number, z: number): number {
  const P = PLACES.pond, L = PLACES.lip; const d = Math.hypot((x - P.x) / 1.12, z - P.z) - P.r + (noise2(x * 0.8, z * 0.8) - 0.5) * 0.5;
  const bx = L.x - P.x, bz = L.z - P.z, t = clamp01(((x - P.x) * bx + (z - P.z) * bz) / (bx * bx + bz * bz)), c = Math.hypot(x - P.x - bx * t, z - P.z - bz * t) - 0.62;
  return Math.min(d, c);
}
function topOf(i: Isle, x: number, z: number): number {
  let h = i.y + fbm2(x * 0.13 + i.y, z * 0.13, 3) * 0.34 + fbm2(x * 0.5, z * 0.5 + i.y, 2) * 0.07;
  if (i.id === 'obs') h += smooth(3.5, 8, Math.hypot(x - 3, z + 12)) * 0.35;                       // rises toward the dome
  if (i.id === 'hub') h += 0.75 * smooth(3.4, 1.2, Math.hypot((x + 5.4) / 1.15, z + 3.0));             // the knoll with the view
  if (i.id === 'sheep') h += 0.5 * smooth(4.2, 1, Math.hypot(x + 21.4, z - 7.6));
  if (i.id === 'falls') h -= 0.95 * smooth(0.45, -0.75, pondSd(x, z));
  return h;
}
const W = new Float64Array(ISLES.length);
/** Turf height, continued smoothly across the open air so that arrows, shadows and flyers never meet a cliff in the numbers. */
function terrain(x: number, z: number): number {
  let sum = 0, h = 0;
  for (let k = 0; k < ISLES.length; k++) { const d = sdRaw(ISLES[k], x, z); if (d <= 0) return topOf(ISLES[k], x, z); W[k] = 1 / (d * d * d + 1e-6); sum += W[k]; }
  for (let k = 0; k < ISLES.length; k++) if (W[k] > sum * 1e-3) h += W[k] * topOf(ISLES[k], x, z);
  return h / sum;
}
export const isleAt = (x: number, z: number): Isle => { let b = ISLES[0], d = 1e9; for (const i of ISLES) { const e = sdRaw(i, x, z); if (e < d) { d = e; b = i; } } return b; };
/** The land without bridges: what the terrain mesh shows. */
const land_ = shapeGround(terrain, paths, plots, { shoulder: 1.8, pad: 1.55, padFade: 1.1, profile: (_p, _s, h) => h });
/** the rift opens on the level: the slope behind its mouth is dug away, or turf would grow through its floor */
const CASE = ((): { x: number; z: number; tx: number; tz: number; y: number } => { const q = new Path(paths[0].pts, 3).at(paths[0].gate!.s); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz, y: land_(q.x, q.z) }; })();
const levelled = (x: number, z: number): number => { const h = land_(x, z), dx = x - CASE.x, dz = z - CASE.z, u = -(dx * CASE.tx + dz * CASE.tz); if (u < 0.1 || u > 4.2) return h; const v = Math.abs(dx * CASE.tz - dz * CASE.tx), k = smooth(0.1, 0.5, u) * smooth(4.2, 3.7, u) * smooth(2.1, 1.7, v); return h + (Math.min(h, CASE.y - 0.16) - h) * k; };
export const ground = gridHeight(levelled, R + 1, R + 1);

/** ---------- walking ---------- */
const DECK_UP = 0.07;
export interface Deck { x: number; z: number; /** unit direction a→b */ ux: number; uz: number; half: number; w: number; ya: number; yb: number; sag: number; bridge?: Bridge; }
/** where the planks meet the turf: walk from the middle of the gap until there is firm ground */
const landing = (q: { a: P2; b: P2 }, i: Isle, dir: 1 | -1): P2 => { const l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), ux = ((q.b[0] - q.a[0]) / l) * dir, uz = ((q.b[1] - q.a[1]) / l) * dir, mx = (q.a[0] + q.b[0]) / 2, mz = (q.a[1] + q.b[1]) / 2; let t = 0; while (t < l && sdRaw(i, mx + ux * t, mz + uz * t) > -0.6) t += 0.05; return [mx + ux * t, mz + uz * t]; };
const deckOf = (a: P2, b: P2, w: number, sag: number, ya: number, yb: number): Deck => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, half: l / 2, w, ya, yb, sag }; };
export const DECKS: Deck[] = [
  ...BRIDGES.map((q): Deck => { const a = landing(q, isle(q.from), -1), b = landing(q, isle(q.to), 1); return { ...deckOf(a, b, q.w, q.sag, ground(...a) + DECK_UP, ground(...b) + DECK_UP), bridge: q }; }),
];
/** t 0..1 along the deck → height of the planks */
export const deckY = (k: Deck, t: number): number => k.ya + (k.yb - k.ya) * t - 4 * k.sag * t * (1 - t);
/** which decks can matter in each 2-unit square, so that open turf costs nothing */
const NEAR: Deck[][] = Array.from({ length: 32 * 32 }, (_, i) => { const x = (i % 32) * 2 - 31, z = Math.floor(i / 32) * 2 - 31; return DECKS.filter((k) => { const dx = x - k.x, dz = z - k.z; return Math.abs(dx * k.ux + dz * k.uz) < k.half + 2.4 && Math.abs(dx * k.uz - dz * k.ux) < k.w / 2 + 2.4; }); }), NONE: Deck[] = [];
const near = (x: number, z: number): Deck[] => { const i = Math.round((x + 31) / 2), j = Math.round((z + 31) / 2); return i >= 0 && j >= 0 && i < 32 && j < 32 ? NEAR[j * 32 + i] : NONE; };
const deckAt = (x: number, z: number, side: number, end: number): number => {
  let y = -1e9; for (const k of near(x, z)) { const dx = x - k.x, dz = z - k.z, u = dx * k.ux + dz * k.uz; if (u > k.half + end || u < -k.half - end) continue; const v = dx * k.uz - dz * k.ux; if (v > k.w / 2 + side || v < -k.w / 2 - side) continue; y = Math.max(y, deckY(k, clamp(u / (2 * k.half) + 0.5, 0, 1))); } return y;
};
/** the turf under a bridge is dug away so that it never comes up between the planks */
export const dug = (x: number, z: number, y: number): number => { for (const k of DECKS) { const dx = x - k.x, dz = z - k.z, u = dx * k.ux + dz * k.uz, v = Math.abs(dx * k.uz - dz * k.ux) - k.w / 2; if (Math.abs(u) > k.half + 0.1 || v > 0.5) continue; const t = clamp(u / (2 * k.half) + 0.5, 0, 1), e = (1 - Math.abs(2 * t - 1)) * k.half; y = Math.min(y, deckY(k, t) - 0.09 - 0.16 * smooth(0, 0.5, e) + Math.max(0, v) * 0.9); } return y; };
export function height(x: number, z: number): number { const d = deckAt(x, z, 0.1, 0); return d > -1e8 ? d : ground(x, z); }
/** signed distance to the nearest shore of walkable turf (negative on an island) */
export const shore = gridHeight((x, z) => { let d = 1e9; for (const i of ISLES) d = Math.min(d, sdRaw(i, x, z)); return d; }, R + 2, R + 2);
/** distance kept from the drop, so nobody can fall off */
export const VERGE = 0.62;
export function blocked(x: number, z: number): boolean {
  if (x * x + z * z > (R - 0.1) * (R - 0.1)) return true;
  if (shore(x, z) < -VERGE) return pondSd(x, z) < 0.1;
  return deckAt(x, z, -0.42, 0.5) < -1e8;
}
