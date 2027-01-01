/**
 * The island under the Moon Garden: a full moon of moss whose root is pleated like a folded skirt. The pond leaves over the front edge in one broad fall, rose crystal has grown in the clefts, and far behind the hill stands a mountain with snow on it that the garden has always borrowed.
 * Numbers, and what the kit's own meshes are dressed with; no renderer.
 */
import type { V3 } from '@/kit';
import { CRYSTAL_HUES, type Bay, type CrystalHue, type IslandKit, type IslandOpts } from '@/kit/island';
import { ground } from './land';
import { GATES5 } from './places';

/** the kit may have a rose of its own by now; if not, it learns this one */
const hues = CRYSTAL_HUES as Record<string, (typeof CRYSTAL_HUES)[CrystalHue]>; hues.rose ??= { deep: '#a02a6a', body: '#f47ab4', tip: '#ffe6f2', glow: '#ff8ac0' } as (typeof CRYSTAL_HUES)[CrystalHue];
export const TURF: [string, string] = ['#4f8a5a', '#a8cf68'];
/** only where nobody can walk: behind the bamboo, behind the hill */
export const BAYS: Bay[] = [{ x: 33.6, z: -4, r: 5.9 }, { x: -24.5, z: -26.5, r: 7.4 }, { x: 24.5, z: -25.5, r: 7.0 }];
export const ISLE: IslandOpts = {
  look: 'slate', crystal: 'rose' as CrystalHue, turf: TURF, bloom: '#ffc0d8', trees: ['#e07fae', '#ffd3e4'], depth: 35, tones: ['#eafff6', '#8fe4d6', '#3fa8bc'], bays: BAYS,
  peaks: [{ x: -4, z: -4, h: 35, r: 19 }, { x: 14, z: 7, h: 22, r: 13 }, { x: -19, z: 8, h: 15, r: 9 }],
  outcrops: [
    // in front: a low step on either side of the fall, a longer tongue on the right with a lantern for boats that fly
    { x: -19, z: 22, w: 9, out: 4.4, drop: 0.3, lean: 1 }, { x: 2, z: 29, w: 9, out: 3.8, drop: 0.5, lean: -1 }, { x: 15, z: 25, w: 11, out: 5.6, drop: 0.3, lantern: 1.6, lean: 1 },
    // right and left
    { x: 26.5, z: 12, w: 8, out: 3.4, drop: 0.9, lean: -1 }, { x: 28.9, z: 3, w: 6, out: 2.4, drop: 1.0 }, { x: 27, z: -12, w: 9, out: 4.6, drop: 0.5, crystal: 1.9, lean: 1 },
    { x: -28.5, z: 7.5, w: 9, out: 4.4, drop: 0.4, lean: -1 }, { x: -27.6, z: -8.5, w: 11, out: 5.4, drop: 0.5, tree: 3.0, lean: 1 },
    // behind the hill: needles of slate, and a shoulder for the post that holds the moon
    { x: -12, z: -26.5, w: 9, out: 3.6, drop: 0.8, spire: 4.4, lean: 1 }, { x: 1, z: -29, w: 12, out: 5.2, drop: 1.4, tree: 2.6, lean: -1 }, { x: 13.5, z: -25.8, w: 8, out: 4.4, drop: 0.8, spire: 3.4, lean: 1 },
  ],
  falls: [{ x: -9.3, z: 27.5, width: 8.0, flow: 1.0, speed: 0.9 }, { x: -13.2, z: 26.1, width: 2.2, flow: 0.8 }],
  veins: [[-20, 21], [14, 25], [28, -8], [-27, -9]],
  islets: [
    { x: -45, y: -4.5, z: -6, r: 5.0, tree: 2, lantern: true, chain: true, bob: 0.25 }, { x: 46, y: -6, z: -15, r: 5.6, kind: 'twin', tree: 1, crystal: true, bob: 0.25 }, { x: 44, y: -9, z: 17, r: 3.2, tree: 1, bob: 0.3 }, { x: -41, y: -10, z: 24, r: 3.4, kind: 'arch', bob: 0.3 },
    { x: 27, y: -5, z: -52, r: 6, tree: 2, tower: 7, roof: '#4a56a8', fall: true, bob: 0.15 }, { x: 17, y: -12, z: 43, r: 2.2, tree: 1, bob: 0.3 },
  ],
};
/** x, z, length of the leader, lean, how many */
const ROSE: [number, number, number, V3, number][] = [[-7.6, -22.4, 2.6, [-0.15, 1, 0.3], 9], [-5.6, -21.4, 1.3, [0.3, 1, 0.3], 4], [-26.7, 5.4, 1.5, [-0.3, 1, 0.2], 5], [27.1, 6.6, 1.5, [0.3, 1, 0.1], 5], [7.6, 26.6, 1.2, [0.1, 1, 0.3], 5], [19.6, -22.2, 2.0, [0.2, 1, 0.25], 6], [-16.2, -23.4, 1.7, [-0.1, 1, 0.3], 5]];
export function grow(k: IslandKit): void {
  for (const [x, z, len, lean, n] of ROSE) { const y = ground(x, z); k.crystals.cluster({ at: [x, y - 0.12, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 1.0, k.glow, 0.62); }
  // the borrowed mountain: real now, and a long way off. A cone with a soft waist, snow to the shoulders, one lower neighbour
  const M: V3 = [-27, -17, -92]; k.rocks.mass(-4, 34, 0); for (const [dx, dz, r, t] of [[0, 0, 15, -6], [-9, 3, 9, -8], [9, 2, 10, -7.5], [2, 7, 9, -9]] as const) k.rocks.shard({ x: M[0] + dx, z: M[2] + dz, top: M[1] + 9 + (t + 6) * 0.5, r, depth: 26 + t, courses: 1, moss: 0.2, waist: 0.35, girth: 0.7, sides: 8 }); k.rocks.mass(2.5, 38, 0);
  const at: V3 = [M[0], M[1] + 8, M[2]]; k.paint.turn(at, [[19, -1.5, '#5f74b4'], [13.4, 4.2, '#6b82c0'], [9.0, 10.2, '#7a92cc'], [5.4, 17.0, '#f4f7ff'], [3.2, 22.6, '#ffffff'], [2.3, 25.6, '#dfe8fb'], [1.2, 24.8]], 11, { yaw: 0.2 }); k.paint.turn([at[0] + 15, at[1] - 1, at[2] + 4], [[12, -1.5, '#566ba8'], [7.6, 4.0, '#6379b6'], [3.6, 9.0, '#eef3ff'], [0.4, 13.4, '#ffffff'], [0.01, 13.5]], 9, { yaw: 0.5 });
  // tongues of snow down the ridges
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832 + k.rng.range(-0.08, 0.08), l = (i % 2 ? 0.5 : 1) * k.rng.range(3.4, 6.2), r0 = 5.45, y0 = 16.9, sl = (9.0 - 5.4) / 6.8, p = (t: number): V3 => [at[0] + Math.cos(a) * (r0 + sl * l * t), at[1] + y0 - l * t, at[2] + Math.sin(a) * (r0 + sl * l * t)]; k.paint.tube([p(-0.15), p(0.35), p(1)], 0.95, 0.05, '#f4f7ff', { sides: 5 }); }
  // blossom light: petals that rise round the spirit cherry, and its own soft glow
  const T: V3 = [9, ground(9, -24.2), -24.2]; k.air.halo(T[0], T[1] + 6.2, T[2], 7.0, '#dfe6ff', 0.55); k.air.halo(T[0] - 0.6, T[1] + 4.6, T[2] + 0.8, 4.4, '#ffe6f4', 0.45); for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = 0.9 + 2.8 * Math.sqrt((i + 0.5) / 26); k.air.mote(T[0] + Math.cos(a) * r, T[1] + k.rng.range(0.6, 4.2), T[2] + Math.sin(a) * r, k.rng.range(3.5, 6.5), i % 3 ? '#ffffff' : '#ffc9e0', k.rng.range(0.07, 0.13)); }
  // the gates up the hill carry a little warmth between them
  for (const g of GATES5) k.air.light(g.x, g.y + g.h * 0.34, g.z, g.h * 0.5, '#ffb76a', 0.45);
}
