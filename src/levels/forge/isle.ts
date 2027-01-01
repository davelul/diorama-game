/**
 * The island under Ember Mountain: black basalt with fire in it. The crater fills its back half; the river of melt runs out over the front edge, two lesser streams break out of the rock beside it, and the nearest islets hang in chains because they once tried to leave.
 * Pure numbers and no renderer (see kit/island); `grow` puts the trees that burned, the fire crystals and the chains where the rock really is.
 */
import type { V3 } from '@/kit';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { LAVA_Y } from './land';
import { flank, perches } from './rock';

/** the ring at the front left corner that the chains start from: its middle */
export const RING: V3 = [-27.5, 3.15, 23];
export const LAVA_TONES: [string, string, string] = ['#ffd02a', '#ff7f1e', '#c62e16'];
export const ISLE: IslandOpts = {
  look: { top: '#8f7ea0', mid: '#54456f', low: '#281f45', band: '#70384a', moss: '#3c2b4a', moss2: '#64405c' }, crystal: 'ember', turf: false, trees: 'snag', depth: 32, tones: LAVA_TONES,
  peaks: [{ x: -3, z: 1, h: 32, r: 20 }, { x: 17, z: 2, h: 25, r: 13 }, { x: -20, z: -8, h: 20, r: 11 }],
  outcrops: [
    // the front, low and bare: one with a lamp, one with a tree that burned
    { x: -13, z: 26, w: 9, out: 3.9, drop: 0.9, crystal: 1.9, lean: -1 }, { x: 14.5, z: 26, w: 10, out: 4.2, drop: 0.9, tree: 2.3, lean: 1 }, { x: 25, z: 26, w: 6, out: 2.8, drop: 1.1, lantern: 1.5, lean: -1 },
    { x: -30, z: 20, w: 7, out: 3.0, drop: 0.9, lean: 1 }, { x: 30, z: 17, w: 9, out: 4.4, drop: 0.8, tree: 2.7, lean: 1 }, { x: 30, z: -10, w: 9, out: 6.0, drop: 1.4, spire: 5.6, lean: -1 }, { x: -30, z: -12, w: 9, out: 5.6, drop: 1.4, spire: 4.8, lean: 1 },
    // behind the crater: needles that stand where the rest of the mountain stood
    { x: -19, z: -26, w: 11, out: 9.5, drop: 1.6, spire: 8.0, lean: 1 }, { x: 3, z: -26, w: 12, out: 8.5, drop: 1.8, crystal: 2.8, lean: -1 }, { x: 21, z: -26, w: 11, out: 9.5, drop: 1.6, spire: 9.0, lean: -1 },
  ],
  falls: [{ x: 3.6, z: 26, width: 5.2, flow: 0.5, speed: 0.4 }],
  veins: [[-8, 26], [20, 26], [30, 6], [-30, 4]],
  islets: [
    { x: 39, y: -3, z: -14, r: 3.4, crystal: true, chain: true, tree: 1 }, { x: -39.5, y: -5.5, z: 8, r: 3.1, kind: 'bare' }, { x: 15, y: 1, z: -42, r: 5, kind: 'bare' }, { x: -24, y: -3, z: -42, r: 4.8, tower: 5.4, roof: '#8a2c34', lantern: true },
    { x: -35, y: -12.5, z: 35, r: 3.3, tree: 1, fall: true }, { x: 29, y: -13, z: 38, r: 3.0, kind: 'arch' }, { x: 52, y: -9, z: 9, r: 5, kind: 'twin', lantern: true }, { x: -55, y: -10, z: -12, r: 5, tower: 6, roof: '#8a2c34', fall: true },
  ],
  dress: grow,
};

function grow(k: IslandKit): void {
  // the river leaves over the edge at the height it runs at; the kit's own fall hangs just behind it and closes the gap to the bed
  k.spill.fall({ x: 3.65, y: LAVA_Y + 0.04, z: 27.05, nx: 0, nz: 1, width: 5.6, bottomY: -15.6, speed: 0.4, flow: 0.7, lead: 2.5 }); for (const s of [-1, 1]) { k.rocks.shard({ x: 3.7 + s * 3.5, z: 26.4, top: 0.35, r: 1.15, long: 1.3, turn: s * 0.5, depth: 7, lean: [-s * 0.5, 0.2], waist: 0.45, girth: 0.9, sides: 6, tilt: 0.25, chisel: 1 }); k.rocks.shard({ x: 3.7 + s * 4.6, z: 27.5, top: -1.0, r: 0.85, depth: 4.4, lean: [-s * 0.3, -0.5], waist: 0.4, girth: 0.85, sides: 5, tilt: 0.3, chisel: 1 }); } k.air.halo(3.7, -4.5, 27.6, 7.5, '#ff7a2c', 0.55);
  // two streams that break out of the rock itself, each from under a brow of stone
  const mouth = (x: number, y: number, z: number, nx: number, nz: number, w: number, bottom: number): void => { const tx = nz, tz = -nx; k.spill.fall({ x: x + nx * 0.7, y, z: z + nz * 0.7, nx, nz, width: w, bottomY: bottom, speed: 0.4, flow: 0.5, lead: 1.1 }); for (const s of [-1, 1]) k.rocks.shard({ x: x + nx * 0.7 + tx * s * (w * 0.5 + 0.7), z: z + nz * 0.7 + tz * s * (w * 0.5 + 0.7), top: y + 1.0, r: 0.95, depth: 5.2, lean: [nx * 0.3 - tx * s * 0.3, nz * 0.3 - tz * s * 0.3], waist: 0.5, girth: 0.9, sides: 6, tilt: 0.3, chisel: 1 }); k.rocks.shard({ x: x + nx * 0.5, z: z + nz * 0.5, top: y + 1.5, r: 1.1, long: (w + 2.2) / 2.2, turn: Math.atan2(tz, tx), depth: 1.5, lean: [0, 0], waist: 0.7, girth: 0.92, sides: 7, tilt: 0.15, chisel: 1, cut: 0.9 }); k.air.halo(x + nx * 1.4, y - 1.5, z + nz * 1.4, 4.2, '#ff7a2c', 0.55); for (let i = 0; i < 3; i++) k.air.mist(x + nx * 2.2 + tx * (i - 1) * 0.9, bottom + 1.2, z + nz * 2.2 + tz * (i - 1) * 0.9, 2.3, 0.7); };
  const front = k.rocks.touch([-19.5, -2.2, 40], [0, 0, -1], 30)?.[2] ?? 26.4, right = k.rocks.touch([46, -1.6, 4], [-1, 0, 0], 30)?.[0] ?? 31; mouth(-19.5, -1.7, front - 0.5, 0, 1, 3, -14); mouth(right - 0.5, -1.2, 4, 1, 0, 3, -13);
  for (let i = 0; i < 16; i++) k.air.mote(3.7 + Math.sin(i * 2.4) * 2.4, -9, 27.6 + Math.cos(i * 3.1) * 0.9, 12 + (i % 4), i % 3 ? '#ff9a3c' : '#ffe2a0', 0.09 + 0.02 * (i % 3));
  // buttresses against the flank behind: the broken skirt of the mountain
  const F = flank(); let last = -9; for (const q of F) { const H = q.row[2].y; if (H < 5 || q.s - last < 5.2) continue; last = q.s; const e = q.row[4].d + 0.6, R = k.rng; k.rocks.shard({ x: q.x + q.nx * e, z: q.z + q.nz * e, top: q.row[4].y * R.range(0.55, 0.95), r: R.range(1.6, 2.5), long: R.range(1, 1.5), turn: Math.atan2(q.nz, q.nx) + 1.57, depth: R.range(10, 14), lean: [-q.nx * 2.6, -q.nz * 2.6], waist: 0.4, girth: 0.9, sides: 6, tilt: 0.3, chisel: 0.9 }); }
  // what it breathes: smoke from the highest tooth, leaning with the wind, red underneath
  const top = perches()[0]; if (top) { for (let i = 0; i < 11; i++) { const t = i / 10; k.air.mist(top.x + 1.0 + 15 * t * t + Math.sin(i * 2.1) * 0.9, top.y - 0.6 + 15 * Math.pow(t, 0.8), top.z - 2.5 - 3 * t, 2.0 + 5.6 * t, 0.95 - 0.35 * t, 0.2 + 0.3 * t); } k.air.halo(top.x + 0.5, top.y + 1.5, top.z - 1.5, 6.5, '#ff6a2c', 0.9); }
  // the trees that burned stand on the crest and on the shoulders under it, apart from each other
  const had: { x: number; z: number }[] = []; for (const p of perches()) { if (had.length > 8) break; if (had.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 5.5) || p.y < 5) continue; had.push(p); k.paint.snag([p.x, p.y - 0.25, p.z], k.rng.range(1.9, 3.0), { lean: [p.nx * 0.5, p.nz * 0.5] }); }
  // fire crystals on both back corners of the rim, as tall as three men
  for (const [x, z] of [[-25.8, -22], [26, -22.3]]) { let b = F[0], m = 1e9; for (const q of F) { const r = q.row[2], d = Math.hypot(q.x + q.nx * r.d - x, q.z + q.nz * r.d - z); if (d < m) { m = d; b = q; } } const r = b.row[2], at: V3 = [b.x + b.nx * r.d, r.y - 0.5, b.z + b.nz * r.d]; k.crystals.cluster({ at, dir: [b.nx * 0.25, 1, b.nz * 0.25], r: 0.72, len: 4.8, n: 8, spread: 0.62, glow: 1.5 }); k.air.halo(at[0], at[1] + 2.2, at[2], 5.2, k.glow, 0.9); }
  // chains: what is left of an attempt to keep the islets from drifting off
  k.paint.chain([RING[0] - 0.55, RING[1] - 0.72, RING[2] + 0.25], [-37.0, -5.2, 10.2], { sag: 2.2, link: 0.62, bobB: 0.25, color: '#8a7f96' }); k.paint.chain([RING[0] - 0.3, RING[1] - 0.78, RING[2] + 0.5], [-33.4, -12.2, 33.0], { sag: 1.6, link: 0.62, bobB: 0.25, color: '#8a7f96' });
}
