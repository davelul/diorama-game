/**
 * The island under the fjord. A glacier that broke off a mountain and never came down: the keel hangs under the ship, the open water in front on the right runs over the edge and has frozen half way, and frost crystal has grown wherever the ice was ever wounded.
 * Numbers, and what the kit's own meshes are dressed with; no renderer.
 */
import type { V3 } from '@/kit';
import { type Bay, type IslandKit, type IslandOpts, type RockLook } from '@/kit/island';
import { WATER_Y, surface } from './land';

/** bites out of the edge, only where nobody can walk: open water, glacier, the cliff behind the hamlet */
export const BAYS: Bay[] = [{ x: 34.5, z: 30.5, r: 12.5 }, { x: 9.5, z: -31.5, r: 8.2 }, { x: 35.5, z: -24, r: 7.6 }, { x: -35, z: -31, r: 9 }, { x: -9.5, z: -31, r: 7 }];
/** rock that has been ice for so long that it has forgotten the difference: deep blue below, so that the snow on top is seen against the white clouds */
const GLACIER: RockLook = { top: '#c6daf4', mid: '#6a8fd4', low: '#2f449e', band: '#5676c0', moss: '#f2f8ff', moss2: '#ffffff' };
export const ISLE: IslandOpts = {
  look: GLACIER, crystal: 'frost', depth: 36, tones: ['#f2fdff', '#a9e6f6', '#5db4e2'], turf: false, trees: ['#5f8fc4', '#f6fbff'],
  peaks: [{ x: 7, z: -5, h: 36, r: 20 }, { x: -17, z: 3, h: 21, r: 13 }, { x: 21, z: 8, h: 14, r: 9 }], bays: BAYS,
  outcrops: [
    // in front, low, so that the whole road is seen over them
    { x: -23, z: 26, w: 9, out: 3.4, drop: 0.7, lean: 1 }, { x: -9.5, z: 26, w: 12, out: 4.6, drop: 0.5, lean: -1 }, { x: 5.5, z: 26, w: 7.5, out: 3.0, drop: 0.9, lean: 1 },
    // the open water side: bare blades of stone that the ice has polished
    { x: 30, z: 9, w: 9, out: 4.4, drop: 0.2, crystal: 2.4, lean: -1 }, { x: 30, z: -4, w: 10, out: 4.0, drop: 0.3, lean: 1 },
    // behind: needles at the glacier, a broad shoulder behind the hamlet
    { x: 21, z: -26, w: 9, out: 4.8, drop: 0.6, spire: 5.0, lean: 1 }, { x: 0, z: -26, w: 8, out: 4.2, drop: 1.6, spire: 3.6, lean: -1 }, { x: -20, z: -26, w: 12, out: 5.4, drop: 1.0, tree: 3.2, lean: 1 },
    // the left side, in the picture all the time
    { x: -30, z: -16, w: 9, out: 3.8, drop: 0.8, crystal: 1.8, lean: -1 }, { x: -30, z: -3, w: 11, out: 5.4, drop: 0.5, lean: 1 }, { x: -30, z: 7, w: 5, out: 2.2, drop: 0.8 }, { x: -30, z: 17, w: 10, out: 4.6, drop: 0.5, lantern: 1.5, lean: -1 },
  ],
  falls: [{ x: 23.5, z: 21.0, width: 6, flow: 0.5, speed: 0.5 }, { x: 15.5, z: 25.6, width: 3.4, flow: 0.45, speed: 0.5 }],
  veins: [[-16, 26], [30, 4], [-30, 10], [2, -24]],
  islets: [
    { x: -45, y: -5, z: -9, r: 4.6, tree: 2, crystal: true, lantern: true, chain: true, bob: 0.25 }, { x: 46, y: -3.5, z: -13, r: 5.4, kind: 'bare', bob: 0.2 }, { x: 43, y: -9, z: 20, r: 3.0, kind: 'bare', bob: 0.3 }, { x: -42, y: -10, z: 21, r: 3.4, kind: 'arch', crystal: true, bob: 0.3 },
    { x: -25, y: -6.5, z: -46, r: 6, tree: 2, crystal: true, tower: 6.2, roof: '#3a66b8', bob: 0.15 }, { x: 19, y: -12, z: 41, r: 2.3, kind: 'bare', bob: 0.3 },
  ],
};
/** the two stands of ice behind the ship, and what the frost has grown elsewhere: [x, z, length of the leader, lean, how many] */
export const SPIRES: [number, number, number, V3, number][] = [
  [11.5, -20.2, 6.5, [-0.10, 1, 0.16], 11], [19, -21.3, 4.2, [0.18, 1, 0.14], 8], [-28.6, -10.6, 2.2, [-0.2, 1, 0.3], 6], [3.8, -20.6, 2.0, [-0.25, 1, 0.3], 6], [27.8, 9.6, 2.0, [0.3, 1, 0.1], 6], [-27.9, 16.2, 1.5, [-0.35, 1, 0.15], 5], [29.0, -7.6, 2.4, [0.3, 1, 0.2], 6], [7.9, 4.1, 0.9, [0.3, 1, -0.2], 4],
];
export function grow(k: IslandKit): void {
  for (const [x, z, len, lean, n] of SPIRES) { const y = surface(x, z); k.crystals.cluster({ at: [x, y - 0.2, z], dir: lean, r: len * (len > 4 ? 0.125 : 0.15), len, n, spread: len > 4 ? 0.62 : 0.6 }); k.air.halo(x, y + len * 0.42, z, len * 0.95, k.glow, len > 4 ? 0.55 : 0.6); }
  // where the lights come down and stand among the stones at night
  { const x = -5, z = 21.3, y = surface(x, z); k.air.halo(x, y + 0.5, z, 2.8, '#58ffb0', 1.1); k.air.halo(x - 0.3, y + 2.2, z, 2.1, '#58ffc8', 0.9); k.air.halo(x + 0.4, y + 3.9, z - 0.3, 1.7, '#9a7bff', 0.8); for (let i = 0; i < 16; i++) { const a = i * 2.39996, r = 1.5 * Math.sqrt((i + 0.5) / 16); k.air.mote(x + Math.cos(a) * r, y + 0.2 + k.rng.range(0, 1.2), z + Math.sin(a) * r, k.rng.range(2.5, 5), i % 3 ? '#8affc8' : '#b79bff', k.rng.range(0.06, 0.11)); } }
  // frozen falls: curtains of icicles wherever water ever ran over the edge, longest in the middle
  const R = k.rng, hang = (x0: number, z0: number, x1: number, z1: number, n: number, long: number, out: [number, number]): void => { for (let i = 0; i < n; i++) { const t = (i + R.range(0.2, 0.8)) / n, e = Math.sin(t * Math.PI), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, l = long * (0.30 + 0.70 * e) * R.range(0.55, 1.1), y = Math.max(WATER_Y, Math.min(surface(x, z), 0.2)) - 0.35; k.crystals.one([x + out[0] * R.range(0.15, 0.9), y, z + out[1] * R.range(0.15, 0.9)], [out[0] * 0.10, -1, out[1] * 0.10], 0.10 + l * 0.085, l, 0, 0.55); } };
  hang(20.2, 23.6, 27.6, 18.0, 15, 4.6, [0.66, 0.75]); hang(12.4, 26, 18.6, 25.4, 9, 3.2, [0.1, 1]); hang(-14.5, 26.2, -4.5, 26.2, 10, 1.9, [0, 1]); hang(-27, 26, -19.5, 26.2, 8, 1.7, [-0.1, 1]); hang(1.5, 26.2, 9, 26.2, 8, 2.0, [0, 1]); hang(30.2, 4.5, 30.2, 13.2, 9, 2.2, [1, 0]); hang(-30.2, 11, -30.2, 1.5, 9, 2.2, [-1, 0]);
}
