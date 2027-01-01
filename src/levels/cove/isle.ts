/**
 * The island under the cove: where its edge runs out, where the sea falls off it, what floats beside it. Pure numbers and no renderer, so that the form can be looked at by itself (see kit/island).
 * The composition: the lighthouse stands high on the right, so the keel hangs low on the left of the middle; three falls of different width in front, a ruined gate on the sea side, a land tongue with a windbent tree on the left that the play camera sees all the time.
 */
import type { V3 } from '@/kit';
import { type IslandKit, type IslandOpts } from '@/kit/island';
import { smooth } from '@/core/math';
import { WATER_Y, ground, sandy } from './land';

export const ISLE: IslandOpts = {
  look: 'loam', crystal: 'aether', bloom: '#f2a0c8', depth: 38, tones: ['#c9fbea', '#62dce0', '#2a9cd8'],
  grown: (x, z) => (1 - sandy(x, z)) * smooth(5.4, 4.2, ground(x, z)),
  peaks: [{ x: -17, z: 3, h: 38, r: 19 }, { x: 13, z: 6, h: 20, r: 12 }, { x: 22, z: -11, h: 14, r: 9 }],
  // the sea side has been bitten into: a horseshoe in front where most of the water goes over, every corner taken off
  bays: [{ x: 4, z: 30.4, r: 7.6 }, { x: 32.5, z: 28.5, r: 10.5 }, { x: -33, z: 29.5, r: 8 }, { x: 34, z: -2, r: 6.6 }, { x: 33.5, z: -29.5, r: 9 }, { x: 13, z: -30.5, r: 7.4 }, { x: -33.5, z: -30, r: 7.4 }],
  outcrops: [
    // the front, toward the player: a broad skerry at the harbour mouth, a heavy one on the other side of the horseshoe
    { x: -10.5, z: 26, w: 12, out: 4.8, drop: -0.35, lantern: 1.7, lean: 1 }, { x: 14.5, z: 26, w: 8, out: 3.8, drop: -0.5, lean: -1, crystal: 1.5 },
    // the open sea: what is left of a gate
    { x: 30, z: 10.5, w: 10, out: 5.2, drop: -0.4, arch: 4.6, lean: 1 }, { x: 30, z: -13, w: 9.5, out: 3.4, drop: -0.5, lean: -1 },
    // behind: needles by the gully, a green tongue behind the house, the mountain going down in steps
    { x: 20.5, z: -26, w: 7.5, out: 4.8, drop: -0.3, spire: 4.2, lean: 1 }, { x: 2, z: -26, w: 12, out: 5.6, drop: 0.5, tree: 3.0, turf: true, lean: -1 }, { x: -10.5, z: -26, w: 7, out: 2.6, drop: 3.0, turf: false }, { x: -21, z: -26, w: 12, out: 5.2, drop: 2.6, spire: 5.2, turf: false, lean: 1 },
    // the left side, always in the picture: a long tongue with a tree, a low step, a second tongue behind the cabins
    { x: -30, z: -19, w: 7, out: 2.6, drop: 0.7, turf: true, lean: -1 }, { x: -30, z: -5.5, w: 15, out: 6.2, drop: 0.4, tree: 2.9, lean: 1 }, { x: -30, z: 5.4, w: 5, out: 1.9, drop: 0.8 }, { x: -30, z: 15, w: 10, out: 4.2, drop: 0.3, turf: true, lean: -1 },
  ],
  falls: [{ x: -25.5, z: 24.5, width: 3.2 }, { x: 4, z: 23, width: 7.0, flow: 1.15 }, { x: 25, z: 21, width: 4.8 }, { x: 28, z: -2, width: 3.2 }, { x: 13, z: -23, width: 4.2 }, { x: 27, z: -23.4, width: 2.8 }],
  veins: [[-16, 26], [30, 16], [-30, 9], [10, 24]],
};
/** What the island has grown through the land of the cove. The old light has been here longer than the islands: crystal has come up through the rock, and a hoop of gold keeps the tower where it is. */
export function grow(k: IslandKit): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6): void => { const y = ground(x, z); k.crystals.cluster({ at: [x, y, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, Math.max(y, WATER_Y) + len * 0.45, z, len * 1.05, k.glow, 0.7); };
  up(-10.2, -22.4, 3.0, [0.25, 1, 0.35], 7); up(-18.6, -22.6, 2.1, [-0.2, 1, 0.4]); up(26.3, -17.6, 2.2, [0.35, 1, 0.1], 7); up(10.9, 6.3, 1.0, [0.3, 1, 0.3], 4); up(27.6, 9.0, 3.0, [0.2, 1, -0.1], 7); up(13.5, -23.2, 2.1, [0.1, 1, 0.3], 6); up(-19.4, -6.4, 1.5, [0.15, 1, 0.2], 6); up(2.0, -5.3, 1.3, [-0.2, 1, 0.15], 5); up(23.7, -6.9, 1.6, [0.25, 1, 0.25], 6);
}
