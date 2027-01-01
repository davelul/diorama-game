/**
 * The island under the reef: a plug of old coral that was torn out of a sea bed with its sea still on it. Pure numbers and no renderer (see kit/island).
 * The composition: the drop of water is the round thing, so the rock is all broken ledges round its foot; the keel hangs under the palace, a second point low on the left where the whale comes by. Three threads of water find their way over the edge, no more: this sea has decided to stay.
 */
import type { V3 } from '@/kit/geo';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { height } from './land';
import { roofY } from './dome';

export const ISLE: IslandOpts = {
  look: { top: '#ffd2bc', mid: '#d88a98', low: '#5c5aa6', band: '#b86a84', moss: '#e8788a', moss2: '#ffb39a' }, crystal: 'aether', bloom: '#ffe08a', depth: 36, tones: ['#c9fbff', '#62dcf0', '#2a9cd8'],
  peaks: [{ x: 6, z: -4, h: 36, r: 21 }, { x: -17, z: 5, h: 23, r: 13 }, { x: 21, z: 9, h: 15, r: 9 }],
  outcrops: [
    // in front, all low: two broken steps and between them nothing but the curve of the water
    { x: -15, z: 26, w: 13, out: 4.6, drop: 0.5, lean: 1, crystal: 1.5 }, { x: 1.5, z: 26, w: 7, out: 2.8, drop: 1.3, lean: -1, turf: false }, { x: 20, z: 26, w: 10, out: 4.2, drop: 0.7, lean: -1 },
    { x: 30, z: 17, w: 10, out: 5.2, drop: 0.5, crystal: 2.1, lean: 1 }, { x: 30, z: 3.5, w: 7, out: 3.2, drop: 0.9, lean: -1 }, { x: 30, z: -11, w: 9, out: 5.0, drop: 0.6, lean: 1, spire: 2.4, turf: false },
    { x: 20.5, z: -26, w: 11, out: 5.4, drop: 0.6, spire: 4.6, turf: false, lean: 1 }, { x: 2, z: -26, w: 12, out: 4.6, drop: 0.8, lean: -1 }, { x: -18, z: -26, w: 13, out: 5.6, drop: 0.4, spire: 5.4, turf: false, lean: 1 },
    { x: -30, z: -17, w: 10, out: 4.6, drop: 0.6, lean: -1, crystal: 2.4 }, { x: -30, z: -3, w: 11, out: 6.0, drop: 0.5, arch: 3.4, lean: 1 }, { x: -30, z: 20.5, w: 8, out: 3.6, drop: 0.7, lean: 1 },
  ],
  falls: [{ x: 30, z: -4, width: 1.6 }, { x: -30, z: 12.5, width: 1.6 }, { x: 10, z: 26, width: 2.4 }], veins: [[-20, 26], [24, 26], [30, 8], [-30, -10]],
  islets: [
    { x: -48, y: -5, z: 8, r: 4.6, depth: 9.5, crystal: true, fall: true }, { x: -41, y: 7.5, z: -21, r: 3.0, depth: 6.5, lantern: true, chain: true }, { x: 47, y: -8, z: 14, r: 5.0, depth: 10, kind: 'bare', crystal: true }, { x: 44, y: 6, z: -24, r: 3.8, depth: 8, kind: 'arch', chain: true }, { x: 15, y: -12, z: 43, r: 2.9, depth: 6, crystal: true },
  ],
};
/** what has come up through the sea floor */
export function grow(k: IslandKit): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6): void => { const y = height(x, z); k.crystals.cluster({ at: [x, y - 0.1, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 1.05, k.glow, roofY(x, z) > y ? 0.45 : 0.7); };
  up(19.5, 8, 1.3, [0.12, 1, 0.1], 6);   // a splinter of a star, still warm
  up(-6.9, -23.6, 2.6, [-0.3, 1, 0.2], 7); up(7.9, -23.9, 2.0, [0.35, 1, 0.1]); up(-27.4, -16.6, 1.9, [-0.2, 1, 0.3]); up(28.2, -9.6, 1.7, [0.3, 1, 0.2]); up(26.9, 23.4, 1.8, [0.3, 1, 0.2], 6); up(-26.8, 23.8, 1.5, [-0.3, 1, 0.2], 5);
}
