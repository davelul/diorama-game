/**
 * The island under Ember Mountain: black basalt with fire in it. The crater fills its back half; the river of melt runs out over the front edge, two lesser streams break out of the rock beside it, and the nearest islets hang in chains because they once tried to leave.
 * Pure numbers and no renderer (see kit/island); `grow` puts the trees that burned, the fire crystals and the chains where the rock really is.
 */
import type { V3 } from '@/kit';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { LAVA_Y } from './land';
import { flank, perches } from './rock';
import { CRATER } from './volcano';
import type { Lip } from './lip';
import type { Foot } from './smoke';

/** the ring at the front left corner that the chains start from: its middle */
export const RING: V3 = [-27.5, 3.15, 23];
export const LAVA_TONES: [string, string, string] = ['#ffd02a', '#ff7f1e', '#c62e16'];
export const ISLE: IslandOpts = {
  look: { top: '#8f7ea0', mid: '#54456f', low: '#281f45', band: '#70384a', moss: '#3c2b4a', moss2: '#64405c' }, crystal: 'ember', turf: false, trees: 'snag', depth: 32, tones: LAVA_TONES,
  // the keel hangs under the left of the lake, a lesser one under the slag field; the roots behind belong to the mountain (volcano.ts)
  peaks: [{ x: -6, z: 4, h: 33, r: 18 }, { x: 16, z: 5, h: 21, r: 12 }, { x: -22, z: 2, h: 15, r: 9 }],
  outcrops: [
    // the front: one broad shelf beside the river, the rest small; none like its neighbour
    { x: -9.5, z: 26, w: 11, out: 6.2, drop: 1.3, crystal: 2.5, lean: -1 }, { x: 13, z: 26, w: 6, out: 2.6, drop: 0.9, tree: 2.3, lean: 1 }, { x: 23, z: 26, w: 9, out: 5.0, drop: 1.6, lantern: 1.6, lean: 1 }, { x: -27, z: 26, w: 6, out: 2.4, drop: 1.0, lean: 1 },
    { x: -30, z: 16, w: 10, out: 5.4, drop: 1.2, lean: 1 }, { x: 30, z: 15, w: 8, out: 3.4, drop: 0.8, tree: 2.7, lean: 1 }, { x: 30, z: -3.5, w: 6, out: 3.4, drop: 1.8, spire: 3.4, lean: -1 }, { x: -30, z: 3.5, w: 6, out: 2.8, drop: 1.6, lean: -1 },
  ],
  falls: [{ x: 3.6, z: 26, width: 5.2, flow: 0.5, speed: 0.4 }],
  veins: [[-8, 26], [20, 26], [30, 6], [-30, 4]],
  islets: [
    { x: 39, y: -3, z: -14, r: 3.4, crystal: true, chain: true, tree: 1 }, { x: -39.5, y: -5.5, z: 8, r: 3.1, kind: 'bare' }, { x: 37, y: 3, z: -41, r: 4.4, kind: 'bare' }, { x: -41, y: -3, z: -37, r: 4.6, bob: 0, tree: 1 },
    { x: -35, y: -12.5, z: 35, r: 3.3, tree: 1, fall: true }, { x: 29, y: -13, z: 38, r: 3.0, kind: 'arch' }, { x: 52, y: -9, z: 9, r: 5, kind: 'twin', lantern: true }, { x: -55, y: -10, z: -12, r: 5, bob: 0, fall: true },
    // and far off what else came loose from the mountain: needles with fire in them, and the smiths' beacons (grow) where other skies have lighthouses
    { x: -88, y: 4, z: -122, r: 13, far: true }, { x: 114, y: -8, z: -146, r: 17, kind: 'bare', far: true }, { x: 96, y: -6, z: 138, r: 12, far: true }, { x: -150, y: 8, z: 134, r: 15, kind: 'bare', far: true }, { x: 26, y: 15, z: -240, r: 20, far: true },
  ], far: 0,
  dress: grow,
};

/** where melt goes over an edge: what lip.ts and smoke.ts dress. Filled by `grow`, every time the island is put together */
export const FALLS: { lip: Lip; foot: Foot }[] = [];

function grow(k: IslandKit): void {
  FALLS.length = 0; const edge = (o: Omit<Lip, 'seed'>, bottom: number, w: number, sink = 2.1): void => { const ox = o.x + o.nx * 1.3, oz = o.z + o.nz * 1.3; FALLS.push({ lip: { ...o, seed: FALLS.length * 1.7 + 0.6 }, foot: { x: ox + o.nx * 0.9, y: bottom - sink, z: oz + o.nz * 0.9, w, h: w * 0.34, d: w * 0.62, turn: Math.atan2(-o.nx, o.nz), at: [ox, bottom + 0.3, oz], r: w * 0.52 } }); };
  // the river leaves over the edge at the height it runs at; the kit's own fall hangs just behind it and closes the gap to the bed. Three stones stand in the lip, none as wide as the next, and two blocks hold it in
  k.spill.fall({ x: 3.65, y: LAVA_Y - 0.12, z: 27.05, nx: 0, nz: 1, width: 5.6, bottomY: -15.6, speed: 0.62, flow: 0.75, lead: 0.5 }); const stones: [number, number, number][] = [[-1.05, -0.15, 0.62], [1.35, 0.35, 0.36], [0.35, -1.55, 0.26]];
  for (const [u, o, r] of stones) k.rocks.shard({ x: 3.65 + u, z: 27.05 + o, top: LAVA_Y + 0.2 + r * 0.75, r: r * 1.12, depth: 3.4 + r, lean: [u * 0.2, -0.5], waist: 0.5, girth: 0.85, sides: 6, tilt: 0.35, chisel: 1 });
  for (const s of [-1, 1]) { k.rocks.shard({ x: 3.7 + s * 3.5, z: 26.4, top: s > 0 ? 0.5 : 0.15, r: s > 0 ? 1.3 : 1.0, long: 1.3, turn: s * 0.5, depth: 7, lean: [-s * 0.5, 0.2], waist: 0.45, girth: 0.9, sides: 6, tilt: 0.25, chisel: 1 }); k.rocks.shard({ x: 3.7 + s * 4.6, z: 27.5, top: -1.0, r: 0.85, depth: 4.4, lean: [-s * 0.3, -0.5], waist: 0.4, girth: 0.85, sides: 5, tilt: 0.3, chisel: 1 }); }
  edge({ x: 3.65, y: LAVA_Y, z: 27.05, nx: 0, nz: 1, width: 5.9, lead: 3.9, drop: 5.2, stones }, -15.6, 9.5); k.air.halo(3.7, -4.5, 27.9, 7.5, '#ff7a2c', 0.55); k.air.halo(3.7, -14.6, 29.4, 6.5, '#ff6a24', 0.8);
  // two streams that break out of the rock itself, each from under a brow of stone, with one stone in the mouth
  const mouth = (x: number, y: number, z: number, nx: number, nz: number, w: number, bottom: number, su: number): void => { const tx = nz, tz = -nx, ex = x + nx * 0.7, ez = z + nz * 0.7; k.spill.fall({ x: ex, y: y - 0.14, z: ez, nx, nz, width: w, bottomY: bottom - 2.2, speed: 0.55, flow: 0.6, lead: 0.4 }); for (const s of [-1, 1]) k.rocks.shard({ x: ex + tx * s * (w * 0.5 + 0.7), z: ez + tz * s * (w * 0.5 + 0.7), top: y + (s > 0 ? 1.3 : 0.7), r: 0.95, depth: 5.2, lean: [nx * 0.3 - tx * s * 0.3, nz * 0.3 - tz * s * 0.3], waist: 0.5, girth: 0.9, sides: 6, tilt: 0.3, chisel: 1 }); k.rocks.shard({ x: x + nx * 0.5, z: z + nz * 0.5, top: y + 1.7, r: 1.1, long: (w + 2.2) / 2.2, turn: Math.atan2(tz, tx), depth: 1.5, lean: [0, 0], waist: 0.7, girth: 0.92, sides: 7, tilt: 0.15, chisel: 1, cut: 0.9 });
    const st: [number, number, number][] = [[su, 0.1, 0.34]]; k.rocks.shard({ x: ex + tx * su + nx * 0.1, z: ez + tz * su + nz * 0.1, top: y + 0.42, r: 0.38, depth: 2.6, lean: [-nx * 0.3, -nz * 0.3], waist: 0.5, girth: 0.85, sides: 5, tilt: 0.35, chisel: 1 }); edge({ x: ex, y, z: ez, nx, nz, width: w + 0.2, lead: 1.4, drop: 3.6, stones: st }, bottom, 5.2, 0.4); k.air.halo(x + nx * 1.4, y - 1.5, z + nz * 1.4, 4.2, '#ff7a2c', 0.55); k.air.halo(x + nx * 2.4, bottom + 0.8, z + nz * 2.4, 3.6, '#ff6a24', 0.8); };
  const front = k.rocks.touch([-19.5, -2.2, 40], [0, 0, -1], 30)?.[2] ?? 26.4, right = k.rocks.touch([46, -1.6, 4], [-1, 0, 0], 30)?.[0] ?? 31; mouth(-19.5, -1.7, front - 0.5, 0, 1, 3, -14, 0.5); mouth(right - 0.5, -1.2, 4, 1, 0, 3, -13, -0.4);
  for (let i = 0; i < 16; i++) k.air.mote(3.7 + Math.sin(i * 2.4) * 2.4, -9, 27.6 + Math.cos(i * 3.1) * 0.9, 12 + (i % 4), i % 3 ? '#ff9a3c' : '#ffe2a0', 0.09 + 0.02 * (i % 3));
  const F = flank();
  // the light over the crater; the smoke itself is smoke.ts
  k.air.halo(CRATER.x, CRATER.y + 3.5, CRATER.z + 1, 7.5, '#ff6a2c', 0.6);
  // the trees that burned stand on the crest and on the shoulders under it, apart from each other; none on the volcano
  const had: { x: number; z: number }[] = []; for (const p of perches()) { if (had.length > 7) break; if (had.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 5.5) || p.y < 5 || Math.hypot(p.x - CRATER.x, p.z - CRATER.z) < 9.5) continue; had.push(p); k.paint.snag([p.x, p.y - 0.25, p.z], k.rng.range(1.9, 3.0), { lean: [p.nx * 0.5, p.nz * 0.5] }); }
  // fire crystals on the back corner of the rim across from the volcano, as tall as three men
  for (const [x, z] of [[-25.8, -22]]) { let b = F[0], m = 1e9; for (const q of F) { const r = q.row[2], d = Math.hypot(q.x + q.nx * r.d - x, q.z + q.nz * r.d - z); if (d < m) { m = d; b = q; } } const r = b.row[2], at: V3 = [b.x + b.nx * r.d, r.y - 0.5, b.z + b.nz * r.d]; k.crystals.cluster({ at, dir: [b.nx * 0.25, 1, b.nz * 0.25], r: 0.72, len: 4.8, n: 8, spread: 0.62, glow: 1.5 }); k.air.halo(at[0], at[1] + 2.2, at[2], 5.2, k.glow, 0.9); }
  // on two islets the watch of the smiths: a great brazier that still burns, and a squat tower with a corner gone
  watch(k, -41, -37); tower(k, -55, -12); watch(k, -88, -122, 2.2); watch(k, 96, 138, 2.0); tower(k, 26, -240, 2.9);
  // the front right corner: three blocks that lean on each other, so that the ground does not end in a neat right angle
  for (const [x, z, top, r, lx, lz, turn] of [[29.5, 25.5, 1.45, 1.35, 0.5, 0.25, 0.4], [27.7, 26.7, 1.2, 1.0, 0.1, 0.55, -0.5], [30.4, 23.6, 1.1, 0.9, 0.6, -0.1, 1.1]] as const) k.rocks.shard({ x, z, top, r, long: 1.3, turn, depth: 4.5 + r * 2.4, lean: [lx, lz], waist: 0.5, girth: 0.92, sides: 6, tilt: 0.3, chisel: 1 });
  // chains: what is left of an attempt to keep the islets from drifting off
  k.paint.chain([RING[0] - 0.55, RING[1] - 0.72, RING[2] + 0.25], [-37.0, -5.2, 10.2], { sag: 2.2, link: 0.62, bobB: 0.25, color: '#8a7f96' }); k.paint.chain([RING[0] - 0.3, RING[1] - 0.78, RING[2] + 0.5], [-33.4, -12.2, 33.0], { sag: 1.6, link: 0.62, bobB: 0.25, color: '#8a7f96' });
}

/** a brazier on a stepped foot, as tall as two houses, with fire crystal in it */
function watch(k: IslandKit, x: number, z: number, q = 1): void {
  const y = (k.rocks.top(x, z) ?? -3) - 0.15 * q, slab = (h: number, a: number, b: number, yaw: number): void => { k.rocks.block({ at: [x, y + h * q, z], size: [a * q, b * q, a * q], yaw, moss: 0 }); }, bowl = (px: number, h: number, pz: number, r: [number, number, string][], n: number): void => { k.paint.turn([x + px * q, y + h * q, z + pz * q], r.map(([a, b, c]) => [a * q, b * q, c]), n); };
  slab(0.4, 1.5, 0.45, 0.5); slab(1.15, 1.05, 0.4, 0.5); for (let i = 0; i < 3; i++) slab(2.0 + i * 0.92, 0.62 - i * 0.05, 0.44, 0.5 + i * 0.04);
  bowl(0, 4.2, 0, [[0.5, 0, '#3a3050'], [0.7, 0.25, '#4a4166'], [1.5, 1.0, '#4a4166'], [1.62, 1.06, '#f0b64a'], [1.62, 1.28, '#f0b64a'], [1.4, 1.3, '#4a4166'], [1.1, 0.95, '#ff8a34'], [0, 0.9, '#ffb648']], 8); for (const s of [0, 1, 2, 3]) { const a = s * 1.5708 + 0.9; bowl(Math.cos(a) * 1.5, 5.2, Math.sin(a) * 1.5, [[0.16, 0, '#4a4166'], [0.13, 0.7, '#f0b64a'], [0, 1.1, '#f0b64a']], 5); }
  k.crystals.cluster({ at: [x, y + 5.1 * q, z], r: 0.55 * q, len: 2.7 * q, n: 7, spread: 0.55, glow: 1.6 }); k.air.halo(x, y + 6.4 * q, z, 5.0 * q, k.glow, 1); k.air.light(x, y + 6.2 * q, z, 2.4 * q, '#ffb04a', 1);
}
/** a dwarves' watchtower: thick, square, slits with light in them, and one corner fallen */
function tower(k: IslandKit, x: number, z: number, q = 1): void {
  const y = (k.rocks.top(x, z) ?? -10) - 0.2 * q, w = 1.5, yaw = 0.35, c = Math.cos(yaw), s = Math.sin(yaw), P = (u: number, v: number, h: number): V3 => [x + (c * u + s * v) * q, y + h * q, z + (c * v - s * u) * q], stone = (at: V3, a: number, h: number, b: number, more: { yaw?: number; lean?: [number, number]; moss?: number; tone?: number } = {}): void => { k.rocks.block({ at, size: [a * q, h * q, b * q], yaw, moss: 0, ...more }); };
  stone(P(0, 0, 0.5), w * 1.25, 0.6, w * 1.25, { moss: 0.2 });
  for (let i = 0; i < 4; i++) stone(P(0, 0, 1.75 + i * 1.28), w * (1.02 - i * 0.05), 0.63, w * (1.02 - i * 0.05), { yaw: yaw + (i % 2 ? 0.02 : -0.02), tone: i % 2 ? 0.3 : -0.2 }); stone(P(0, 0, 6.35), w * 1.18, 0.3, w * 1.18);
  for (const [u, v, h] of [[1, 1, 0.5], [-1, 1, 0.45], [1, -1, 0.5], [0, 1.05, 0.28], [1.05, 0, 0.28]]) stone(P(u * w * 0.92, v * w * 0.92, 6.6 + h), 0.36, h, 0.36); stone(P(-w * 1.5, -w * 1.2, 0.5), 0.4, 0.36, 0.5, { yaw: 1.1, lean: [0.3, 0.2], moss: 0.2 });
  for (const [u, v] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) for (const h of [2.9, 4.9]) { const n: V3 = [c * u + s * v, 0, -s * u + c * v]; k.paint.pane(P(u * w * 1.0, v * w * 1.0, h), n, 0.3 * q, 0.8 * q, '#ffb45a'); } k.air.light(x, y + 7.6 * q, z, 1.8 * q, '#ff9a3c', 0.9); k.crystals.cluster({ at: P(0, 0, 6.6), r: 0.3 * q, len: 1.3 * q, n: 5, spread: 0.5, glow: 1.6 });
}
