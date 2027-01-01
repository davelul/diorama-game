/**
 * The island under the Moon Garden: a full moon of moss whose root is pleated like a folded skirt. The pond leaves over the front edge in one broad fall, rose crystal has grown in the clefts, and far behind the hill stands a mountain with snow on it that the garden has always borrowed.
 * Numbers, and what the kit's own meshes are dressed with; no renderer.
 */
import type * as THREE from 'three';
import type { V3 } from '@/kit';
import { lerp } from '@/core/math';
import { CRYSTAL_HUES, type Bay, type CrystalHue, type IslandKit, type IslandOpts } from '@/kit/island';
import { R, ground } from './land';
import { LIP_FALLS } from './lip';
import { mountains } from './mountain';
import { GATES5, PEAKS } from './places';

/** the kit may have a rose of its own by now; if not, it learns this one */
const hues = CRYSTAL_HUES as Record<string, (typeof CRYSTAL_HUES)[CrystalHue]>; hues.rose ??= { deep: '#a02a6a', body: '#f47ab4', tip: '#ffe6f2', glow: '#ff8ac0' } as (typeof CRYSTAL_HUES)[CrystalHue];
export const TURF: [string, string] = ['#50894a', '#7fb062'];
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
  falls: LIP_FALLS,
  veins: [[-20, 21], [14, 25], [28, -8], [-27, -9]],
  islets: [
    { x: -45, y: -4.5, z: -6, r: 5.0, tree: 2, lantern: true, chain: true, bob: 0.25 }, { x: 46, y: -6, z: -15, r: 5.6, kind: 'twin', tree: 1, crystal: true, bob: 0.25 }, { x: 44, y: -9, z: 17, r: 3.2, tree: 1, bob: 0.3 }, { x: -41, y: -10, z: 24, r: 3.4, kind: 'arch', bob: 0.3 },
    { x: 27, y: -5, z: -52, r: 6, tree: 2, tower: 7, roof: '#4a56a8', fall: true, bob: 0.15 }, { x: 17, y: -12, z: 43, r: 2.2, tree: 1, bob: 0.3 },
  ],
};
/** the two steps of falling water inside the garden: lip, and how far down. They go the way the brook goes */
const STEPS: [number, number, number, number, number, number][] = [[-8.24, 3.84, -17.05, 1.82, 1.55, 0.85], [-8.80, 1.99, -14.15, 1.97, 1.8, 0.95]], WAY = [Math.sin(-0.204), Math.cos(-0.204)];
export const FOOT = { x: -8.8 + WAY[0] * 0.75, z: -14.15 + WAY[1] * 0.75 };
/** x, z, length of the leader, lean, how many */
const ROSE: [number, number, number, V3, number][] = [[-7.6, -22.4, 2.6, [-0.15, 1, 0.3], 9], [-5.6, -21.4, 1.3, [0.3, 1, 0.3], 4], [-26.7, 5.4, 1.5, [-0.3, 1, 0.2], 5], [27.1, 6.6, 1.5, [0.3, 1, 0.1], 5], [7.6, 26.6, 1.2, [0.1, 1, 0.3], 5], [19.6, -22.2, 2.0, [0.2, 1, 0.25], 6], [-16.2, -23.4, 1.7, [-0.1, 1, 0.3], 5]];
export const grow = (into: THREE.Group) => (k: IslandKit): void => {
  for (const [x, z, len, lean, n] of ROSE) { const y = ground(x, z); k.crystals.cluster({ at: [x, y - 0.12, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 0.8, k.glow, 0.40); }
  // a fall of this kind is mist before it ends: this one is allowed to believe that it goes on, through the floor of its basin
  for (const [x, y, z, down, width, speed] of STEPS) { k.spill.fall({ x, y, z, nx: WAY[0], nz: WAY[1], width, bottomY: y - down * 2.7, speed, flow: 1.15, lead: 0.35 }); const r = speed * Math.sqrt((2 * down) / 6.5); for (const u of [-0.45, 0.1, 0.5]) k.air.mist(x + WAY[0] * (r + 0.1) + u * width, y - down + 0.18, z + WAY[1] * (r + 0.1) + 0.1 * u, 0.42 + 0.14 * (u > 0 ? 1 : 0), 0.7); }
  // the rock the borrowed mountain stands on (mountain.ts): a broad keel, and stones round the foot that stand higher than the foot does, so that it nowhere ends in an edge
  const [mx, my, mz] = PEAKS; k.rocks.mass(-2, 36, 0); for (const [dx, dz, r, t, dep] of [[0, -1, 15.5, -1.6, 27], [-8, 4, 9, -2.4, 18], [14.5, 4, 10.5, -2.2, 17], [5, 7, 9, -2.8, 20]] as const) k.rocks.shard({ x: mx + dx, z: mz + dz, top: my + t, r, depth: dep, courses: 1, moss: 0.25, waist: 0.35, girth: 0.72, sides: 8 });
  for (const [dx, dz, r, t, dep] of [[-15.5, 5.5, 4.2, 1.8, 9], [-11, 11.5, 5.2, 0.7, 12], [-3.5, 14.5, 4.6, 2.3, 10], [3.5, 13.5, 3.4, 0.5, 8], [9.5, 13.0, 5.0, 1.5, 11], [18.5, 12.5, 3.8, 2.0, 8], [24.5, 7.0, 4.6, 0.6, 9], [-18.5, -1.5, 4.8, 0.6, 10]] as const) { k.rocks.shard({ x: mx + dx, z: mz + dz, top: my + t, r, depth: dep, courses: 1, moss: 0.5, waist: 0.35, girth: 0.6, sides: 7, long: 1.15, turn: dx }); if (r > 4.1) for (const [u, v, h] of [[-0.25, 0.1, 2.9], [0.22, 0.28, 2.1]] as const) k.paint.tree([mx + dx + u * r, (k.rocks.top(mx + dx + u * r, mz + dz + v * r) ?? my + t) - 0.1, mz + dz + v * r], h, ['#3d6f86', '#86b4b0'], { bark: '#5a5f8c' }); } k.rocks.mass(2.5, 38, 0);
  // blossom light: petals that rise round the spirit cherry, and its own soft glow
  const T: V3 = [9, ground(9, -24.2), -24.2]; k.air.halo(T[0], T[1] + 6.2, T[2], 7.0, '#dfe6ff', 0.55); k.air.halo(T[0] - 0.6, T[1] + 4.6, T[2] + 0.8, 4.4, '#ffe6f4', 0.45); for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = 0.9 + 2.8 * Math.sqrt((i + 0.5) / 26); k.air.mote(T[0] + Math.cos(a) * r, T[1] + k.rng.range(0.6, 4.2), T[2] + Math.sin(a) * r, k.rng.range(3.5, 6.5), i % 3 ? '#ffffff' : '#ffc9e0', k.rng.range(0.07, 0.13)); }
  // the gates up the hill carry a little warmth between them
  for (const g of GATES5) k.air.light(g.x, g.y + g.h * 0.34, g.z, g.h * 0.5, '#ffb76a', 0.45);
  into.add(mountains((x, z) => k.rocks.top(x, z))); // after its stones: it stands on them
  // along the front, where the lawn becomes the broken turf on the stones: grass and clover over every seam
  const seam: V3[] = []; for (let i = 0; i < 420; i++) { const a = lerp(-1.25, 1.35, k.rng.next()), r = R + k.rng.range(-0.9, 1.5), x = Math.sin(a) * r, z = Math.cos(a) * r; if (x < -3.4 && x > -15.6 && z > 20) continue; const g = r < R - 0.1 ? ground(x, z) : -9, t = k.rocks.top(x, z), y = Math.max(g, t ?? -9); if (y > -1.2 && (t === null || Math.abs(y - g) < 0.9 || r > R)) seam.push([x, y - 0.03, z]); } k.paint.tufts(seam.filter((_, i) => i % 5), 0.40, TURF); k.paint.tufts(seam.filter((_, i) => i % 5 === 0), 0.36, TURF, ['#ffffff', '#ffe08a', '#ffc0d8']);
};
