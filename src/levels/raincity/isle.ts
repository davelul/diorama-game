/**
 * The island under the rain city. It hangs low: the clouds begin a house's height under the lower town, and nobody has seen its root. What can be seen has been built on, a town under the town, on shelves of slate, with a stair down to it.
 * Pure numbers and no renderer (see kit/island). Where the homes ended up is told to under.ts by `grow`, which has felt its way to the rock.
 */
import type { V3 } from '@/kit';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { RAIL_N, RAIL_Z, UPPER } from './plan';

/** how low the sea of clouds lies under the streets */
export const SEA = -21;
export const ISLE: IslandOpts = {
  look: 'slate', crystal: 'dusk', turf: ['#4f8a68', '#8fbf7a'], bloom: '#ff8ad0', depth: 24, tones: ['#dff6ff', '#8fc8e8', '#4a86c0'],
  peaks: [{ x: 9, z: 3, h: 24, r: 20 }, { x: -17, z: 6, h: 21, r: 13 }, { x: 24, z: -12, h: 16, r: 9 }],
  outcrops: [
    // the front: three low steps of wet slate, one with a lamp for those who come home late, one with a tree that leans out to see
    { x: -21.5, z: 26, w: 13, out: 6.2, drop: 0.7, tree: 2.1, lean: -1 }, { x: 2.5, z: 26, w: 7, out: 3.2, drop: 0.8, lantern: 1.6, lean: 1 }, { x: 19, z: 26, w: 11, out: 4.6, drop: 1.0, lean: 1 },
    // left and right, clear of both gates
    { x: -30, z: 12, w: 8, out: 3.6, drop: 0.8, lantern: 1.7, lean: 1 }, { x: -30, z: -9.5, w: 7, out: 3.4, drop: 1.0, tree: 2.6, lean: -1 }, { x: 30, z: -3.5, w: 7, out: 3.2, drop: 0.9, tree: 2.6, lean: 1 }, { x: 30, z: -18, w: 14, out: 7.2, drop: 0.8, crystal: 2.8, tree: 2.6, lean: -1 },
    // behind, where the town turns its back: needles and old stone
    { x: 21, z: -26, w: 7, out: 3.4, drop: 0.6, spire: 4.4, turf: false, lean: 1 }, { x: 2, z: -26, w: 15, out: 7.6, drop: 0.8, tree: 3.2, lantern: 1.6, lean: -1 }, { x: -18, z: -26, w: 8, out: 3.6, drop: 0.9, crystal: 2.8, turf: false, lean: 1 },
  ],
  // the canal runs out over the edge at both its ends; the small one is where the gutters of the whole east side meet
  falls: [{ x: -9.5, z: 26, width: 5.6, flow: 1.15, bottomY: -12.4 }, { x: -30, z: -0.5, width: 5.6, flow: 1.05, bottomY: -12.6 }, { x: 30, z: 20, width: 3.4, flow: 1.0, bottomY: -12 }],
  veins: [[24, 26], [30, -13], [-30, 20], [-8, -26]],
  islets: [
    { x: 39, y: 1, z: -8, r: 3.4, tower: 4.2, roof: '#3f6fae', lantern: true, chain: true }, { x: -39.5, y: -3.5, z: 7, r: 3.2, tree: 1, lantern: true, chain: true, fall: true }, { x: 12, y: -3, z: -37, r: 5, tower: 5.2, roof: '#a8487a', tree: 1, fall: true }, { x: -21, y: -4.5, z: -37.5, r: 4.4, kind: 'twin', tower: 4.6, roof: '#3f6fae' },
    { x: 26, y: -12.5, z: 38, r: 3.2, kind: 'bare' }, { x: -24, y: -13, z: 37, r: 3.4, kind: 'arch' }, { x: 51, y: -11, z: 12, r: 5, tree: 2, lantern: true }, { x: -52, y: -12, z: -14, r: 5, kind: 'twin', tree: 1 },
  ],
  dress: grow,
};

/** a home of the lower town: on which shelf, how wide and high, how many windows, its colours */
export interface Home { x: number; y: number; z: number; w: number; h: number; d: number; panes: number; wall: string; roof: string; floors: number }
const PLAN: Omit<Home, 'z'>[] = [
  { x: 8.6, y: -6.3, w: 3.5, h: 2.1, d: 2.2, panes: 3, wall: '#d8a04e', roof: '#3f6fae', floors: 1 }, { x: -4.2, y: -7.6, w: 2.5, h: 3.3, d: 2.0, panes: 4, wall: '#b84a5e', roof: '#2f8f92', floors: 2 }, { x: -19.0, y: -7.0, w: 3.2, h: 2.1, d: 2.2, panes: 2, wall: '#6a78c8', roof: '#a8487a', floors: 1 }, { x: 21.6, y: -7.6, w: 2.3, h: 2.0, d: 2.0, panes: 2, wall: '#4aa890', roof: '#7a58b4', floors: 1 },
];
export const HOMES: Home[] = [];
/** the stair from the street: corners, each a landing */
export const STAIR: V3[] = [];
export function grow(k: IslandKit): void {
  HOMES.length = STAIR.length = 0; const face = (x: number, y: number): number => k.rocks.touch([x, y, 42], [0, 0, -1], 30)?.[2] ?? 24.5;
  // the back of a home stands in the rock and its front before everything that hangs over it
  const front = (x: number, y0: number, y1: number, w: number): number => { let z = 24.5; for (let i = -2; i <= 2; i++) for (let y = y0; y <= y1; y += 0.6) z = Math.max(z, face(x + i * w * 0.25, y)); return z; };
  for (const h of PLAN) { const z = Math.min(31.5, front(h.x, h.y + 0.3, h.y + h.h + 1.3, h.w + 0.6) - h.d * 0.55); HOMES.push({ ...h, z: z + 0.2 }); k.rocks.ledge({ x: h.x, z: z + 0.5, top: h.y, r: 2.0, h: 1.7, long: (h.w * 0.5 + 1.0) / 2.0, turn: 0, moss: 1 }); k.rocks.shard({ x: h.x + 0.5, z: z - 0.6, top: h.y - 1.3, r: 1.5, depth: 4.5, lean: [0.2, -1.6], waist: 0.3, girth: 0.7, moss: 0.3, sides: 6 });
    k.air.halo(h.x, h.y + h.h * 0.5, z + h.d + 0.6, 3.0, '#ffa54e', 0.55); k.paint.vine([h.x - h.w * 0.62, h.y - 0.1, z + 2.3], [0, 1], 2.6, ['#4f8a68', '#8fbf7a'], '#ff8ad0'); k.paint.vine([h.x + h.w * 0.5, h.y - 0.1, z + 2.2], [0, 1], 1.6, ['#4f8a68', '#8fbf7a']); k.paint.lantern([h.x + h.w * 0.5 + 0.55, h.y, z + 1.9], 1.15, h.panes > 2 ? '#ff9ad0' : '#8fdcff'); k.air.halo(h.x + h.w * 0.5 + 0.55, h.y + 0.85, z + 1.9, 1.3, h.panes > 2 ? '#ff7ac0' : '#58c8ff', 0.8); }
  // the stair: from the street in front of the corner of the square, down in two turns to the widest shelf, and on to the next
  const A = HOMES[0], B = HOMES[1]; for (const [x, y] of [[13.6, 0.0], [13.4, -2.6], [10.9, -4.4], [A.x + A.w / 2 + 0.5, A.y]] as [number, number][]) STAIR.push([x, y, y > -0.1 ? 26.1 : Math.min(29.4, Math.max(face(x, y + 0.2), face(x, y + 1.2)) + 0.75)]); // past the step that hangs out between them: two bridges of rope with a landing on its foremost edge
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2; STAIR.push([A.x - A.w / 2 - 0.4, A.y, A.z + A.d - 0.1], [mx, my, front(mx, my - 0.2, my + 1.4, A.x - B.x - 3) + 0.7], [B.x + B.w / 2 + 0.6, B.y, B.z + B.d - 0.1]);
  for (const f of k.spill.falls) if (f.width > 3) f.lead = 1.9; // the sheet begins well inside the edge, so that its torn beginning is not seen as a row of teeth on the lip
  // wet stones in the lip of both arms of the canal: the water bends over them and comes down in three strands, no two as wide
  for (const [x, z, r, t] of [[-11.9, 26.1, 0.75, 0.16], [-8.3, 26.3, 0.5, 0.1], [-6.9, 25.9, 0.7, 0.22], [-30.1, -2.9, 0.7, 0.16], [-30.3, 0.4, 0.46, 0.08], [-30.0, 2.0, 0.66, 0.2]]) k.rocks.shard({ x, z, top: -1.12 + t, r, depth: 2.4, waist: 0.5, girth: 0.8, tilt: 0.25, chisel: 0.5, moss: 0.25, sides: 6 });
  // a hoop of gold round the keel, and crystals where the gates stand: they are what holds the clouds together that the rails lie on
  for (const [x, y, z, s] of [[30.6, -0.9, RAIL_Z, 1], [-30.6, UPPER - 0.9, RAIL_N, -1]] as [number, number, number, number][]) for (const e of [-1, 1]) { k.crystals.cluster({ at: [x + s * 0.3, y, z + e * 2.7], dir: [s * 0.7, 0.6, e * 0.35], r: 0.3, len: 1.9, n: 5, spread: 0.5, on: k.rocks }); k.air.halo(x + s * 0.9, y + 0.8, z + e * 2.9, 2.2, k.glow, 0.7); }
}
