/**
 * The Attic: outside the cabinet at last, and rather smaller than one had thought. Where everything stands; pure numbers, shared by the rules (def.ts) and the picture.
 * A carpet is the plain, with a toy train round it. Along the gable wall: the wardrobe, the trunk with the bear, the moonlight, the mouse, the doll's house. Then clockwise: gramophone, jack-in-the-box, books, marbles, a sewing table on its head, the leak, the chess game.
 */
import { clamp01, smooth } from '@/core/math';
import type { Collider } from '@/levels/types';
import type { P2 } from '@/sim/path';

export const HALF = 56, SPAWN = { x: 0, z: 6 };
export interface Pad { x: number; z: number; hx: number; hz: number; rot: number }
export const CARPET: Pad = { x: 0, z: 3, hx: 27, hz: 19, rot: 0.035 };
export const CHESS: Pad = { x: -46, z: -14, hx: 8.9, hz: 8.9, rot: 0.06 }, SQUARE = 2.05;
export const TABLE: Pad = { x: -42.6, z: 36.4, hx: 10.8, hz: 8.2, rot: 0.11 };
export const RUG = { x: 44.4, z: -6.2, r: 7.6 };
/** books one can walk on: middle, half size, turn, lower and upper face */
export interface Book extends Pad { y0: number; y1: number; look: number }
export const BOOKS: Book[] = [
  { x: 39.4, z: 35.4, hx: 10.2, hz: 7.2, rot: -0.10, y0: 0, y1: 1.05, look: 0 },                 // the atlas, open
  { x: 45.4, z: 41.6, hx: 7.4, hz: 5.6, rot: 0.14, y0: 1.05, y1: 2.35, look: 1 },
  { x: 46.4, z: 42.6, hx: 5.0, hz: 4.1, rot: -0.05, y0: 2.35, y1: 3.45, look: 2 },
  { x: 29.6, z: 46.4, hx: 4.6, hz: 3.4, rot: 0.42, y0: 0, y1: 0.95, look: 3 },                    // one that slid off
  { x: -20.6, z: -36.2, hx: 4.4, hz: 3.3, rot: -0.30, y0: 0, y1: 0.85, look: 4 },                 // the bear was read to
];
export const WARDROBE = { x: -40, z: -50.4, hx: 9.2, hz: 4.6 }, TRUNK = { x: -21.6, z: -50.6, hx: 5.6, hz: 3.7 }, BEAR = { x: -9.2, z: -52.4, r: 3.4 }, MOUSE = { x: 13, z: -56 }, DOLLS = { x: 36, z: -47.4, hx: 9.6, hz: 4.8 };
export const GRAMOPHONE = { x: 48.6, z: -14.6, r: 4.4 }, JACK = { x: 51, z: 16.4, h: 2.5, rot: -0.35 }, SHELF = { x: 53.7, z: -31, hx: 2.3, hz: 6.4 }, JAR = { x: -18.4, z: 52.3, hx: 5.2, hz: 3.1, rot: 0.06 }, LEAK = { x: -45.6, z: 8.2 };

export const PLACES = { wardrobe: [-36.4, -39.6], moon: [0, -37], mouse: [13.4, -49.8], dolls: [35.4, -35.6], gramophone: [43, -4.2], jack: [44.2, 17.2], books: [46.4, 42.6], stall: [18.6, 40.6], marbles: [-3.4, 41.4], table: [-42.6, 36.4], leak: [-45.6, 8.2], chess: [-46, -14] } as const;

/** the track: a loop with round corners, walked clockwise from the mouth of the tunnel */
export const TRACK = { x: 0, z: 3, hx: 33, hz: 25, r: 13, r1: 1.7 }, TUNNEL = { x: -1, z: -22, hx: 7.4, hz: 2.5 }, TRAIN = 14;
export const LOOP: P2[] = (() => {
  const { x, z, hx, hz, r } = TRACK, out: P2[] = [], x0 = TUNNEL.x + TUNNEL.hx, line = (a: P2, b: P2): void => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); };
  const bend = (cx: number, cz: number, a0: number): void => { const n = 20; for (let k = 0; k < n; k++) { const a = a0 + (k / n) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
  line([x0, z - hz], [x + hx - r, z - hz]); bend(x + hx - r, z - hz + r, -Math.PI / 2); line([x + hx, z - hz + r], [x + hx, z + hz - r]); bend(x + hx - r, z + hz - r, 0); line([x + hx - r, z + hz], [x - hx + r, z + hz]); bend(x - hx + r, z + hz - r, Math.PI / 2); line([x - hx, z + hz - r], [x - hx, z - hz + r]); bend(x - hx + r, z - hz + r, Math.PI); line([x - hx + r, z - hz], [x0, z - hz]); return out;
})();

/** signed distance to a turned rectangle, and where one is on it */
export const on = (p: Pad, x: number, z: number): { u: number; v: number; d: number } => { const c = Math.cos(p.rot), s = Math.sin(p.rot), dx = x - p.x, dz = z - p.z, u = dx * c - dz * s, v = dx * s + dz * c, a = Math.abs(u) - p.hx, b = Math.abs(v) - p.hz; return { u, v, d: Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) }; };
export const at = (p: { x: number; z: number; rot: number }, u: number, v: number): P2 => { const c = Math.cos(p.rot), s = Math.sin(p.rot); return [p.x + u * c + v * s, p.z - u * s + v * c]; };
const PADS: [Pad, number, number][] = [[CARPET, 0.24, 0.5], [CHESS, 0.6, 0.6], [TABLE, 0.95, 0.7]];
/** the thick things that lie on the floor, with a short slope where feet go up: small figures climb it without noticing */
export function height(x: number, z: number): number {
  let h = 0; for (const [p, y, w] of PADS) { if (Math.abs(x - p.x) > 32 || Math.abs(z - p.z) > 24) continue; const { d } = on(p, x, z); if (d < w * 0.6) h = Math.max(h, y * clamp01(0.6 - d / w)); }
  { const d = Math.hypot(x - RUG.x, z - RUG.z) - RUG.r; if (d < 0.3) h = Math.max(h, 0.18 * clamp01(0.6 - d / 0.5)); }
  if (x > 22 && z > 24 || z < -28) for (const b of BOOKS) { if (Math.abs(x - b.x) > 14 || Math.abs(z - b.z) > 14) continue; const { d } = on(b, x, z); if (d < 0.6) h = Math.max(h, b.y0 + (b.y1 - b.y0) * clamp01(0.6 - d / 1.0)); }
  return h;
}
/** the flat floor itself: what the ground mesh shows */
export const floor = (x: number, z: number): number => { const { d } = on(CARPET, x, z), r = Math.hypot(x - RUG.x, z - RUG.z) - RUG.r; return Math.max(0.24 * smooth(0.16, -0.10, d), 0.18 * smooth(0.16, -0.1, r)); };

// ---------------------------------------------------------------- things
/** chess pieces: square (column, row from the back), kind, white, lying */
export const PIECES: { c: number; r: number; kind: 'king' | 'queen' | 'knight' | 'rook' | 'bishop' | 'pawn'; white: boolean; down?: boolean }[] = [
  { c: 1, r: 0, kind: 'rook', white: false }, { c: 4, r: 0, kind: 'king', white: false }, { c: 7, r: 1, kind: 'pawn', white: false }, { c: 1, r: 3, kind: 'pawn', white: false }, { c: 0, r: 6, kind: 'knight', white: true }, { c: 6, r: 7, kind: 'queen', white: true }, { c: 7, r: 4, kind: 'pawn', white: true }, { c: 3, r: 7, kind: 'bishop', white: true },
];
export const pieceAt = (p: { c: number; r: number }): P2 => at(CHESS, (p.c - 3.5) * SQUARE, (p.r - 3.5) * SQUARE);
export const LEGS: P2[] = ([[-9.2, -6.6], [9.2, -6.6], [-9.2, 6.6], [9.2, 6.6]] as P2[]).map(([u, v]) => at(TABLE, u, v));
export const MARBLES: [number, number, number, number][] = [[-7.0, 50.6, 1.7, 0], [-1.4, 48.0, 1.35, 1], [3.6, 51.2, 1.9, 2], [6.2, 44.2, 1.25, 3], [-10.4, 44.2, 1.45, 4], [10.4, 48.4, 1.5, 5], [-22.0, 43.0, 1.3, 2], [12.6, 36.0, 1.1, 1]];
export const BLOCKS: { x: number; z: number; y: number; s: number; rot: number; n: number }[] = [{ x: 25.6, z: 21.4, y: 0, s: 2.5, rot: 0.3, n: 0 }, { x: -25.4, z: 20.4, y: 0, s: 2.5, rot: -0.24, n: 1 }, { x: -27.0, z: -15.8, y: 0, s: 2.5, rot: 0.5, n: 2 }, { x: 27.4, z: -36.4, y: 0, s: 2.4, rot: 0.2, n: 3 }];
export const SPOOLS: [number, number, number, number, boolean][] = [[-28.6, 46.4, 1.5, 0, false], [-24.0, 35.4, 1.3, 1, true], [-51.4, 23.6, 1.6, 2, false], [-37.8, 22.8, 1.2, 3, true]];     // x, z, radius, colour, lying
export const TOP = { x: 24.8, z: -14.4, r: 1.2 };
const spot = (p: readonly [number, number], r: number): Collider => ({ c: [p[0], p[1]], r }), box = (q: { x: number; z: number; hx: number; hz: number; rot?: number }): Collider => ({ c: [q.x, q.z], h: [q.hx, q.hz], rot: q.rot ?? 0 });
export const COLLIDERS: Collider[] = [
  box(TUNNEL), box(WARDROBE), box(TRUNK), spot([BEAR.x, BEAR.z], BEAR.r), box(DOLLS), box(SHELF), spot([GRAMOPHONE.x, GRAMOPHONE.z], GRAMOPHONE.r), box({ x: JACK.x, z: JACK.z, hx: JACK.h, hz: JACK.h, rot: JACK.rot }), box(JAR),
  ...PIECES.map((p) => spot(pieceAt(p), p.kind === 'pawn' ? 0.72 : 0.9)), ...LEGS.map((p) => spot(p, 1.0)), ...MARBLES.map(([x, z, r]) => spot([x, z], r * 0.9)), ...BLOCKS.map((b) => box({ x: b.x, z: b.z, hx: b.s / 2, hz: b.s / 2, rot: b.rot })), ...SPOOLS.map(([x, z, r]) => spot([x, z], r)), spot([TOP.x, TOP.z], TOP.r),
];
export const at3 = (x: number, z: number, y = 0): [number, number, number] => [x, height(x, z) + y, z];
