/**
 * The island under the Stave Wood: where its edge runs out, where the tarn leaves it, what floats beside it. Numbers only, no renderer (see kit/island).
 * The composition: a heavy keel right under the church, like a root to all those roofs; the water goes over the edge in front on the right, and the deep forest runs out on ledges behind.
 */
import { Spill, islet, type Fall, type IslandKit, type IslandOpts } from '@/kit/island';
import type { V3 } from '@/kit';
import { CRYSTAL, SPRING } from './places';
import { ground } from './land';

const TURF: [string, string] = ['#3d7a45', '#76a84f'], BLOOM = '#e8f0ff';
export const ISLE: IslandOpts = {
  look: 'slate', crystal: 'verdant', turf: TURF, bloom: BLOOM, depth: 38,
  peaks: [{ x: 4, z: -2, h: 38, r: 19 }, { x: -18, z: -10, h: 22, r: 12 }, { x: 23, z: 12, h: 15, r: 9 }],
  outcrops: [
    // in front: a bare shelf, a broad mossy one with a stone lamp, the lip beside the fall
    { x: -20, z: 26, w: 11, out: 4.8, drop: 0.5, lean: 1 }, { x: -6, z: 26, w: 8, out: 3.0, drop: 1.0, turf: false, lean: -1 }, { x: 16.5, z: 26, w: 10, out: 5.0, drop: 0.5, lantern: 1.7, lean: 1 }, { x: 27, z: 26, w: 6, out: 2.8, drop: 0.3, lean: -1 },
    // right: pines over the edge, and a horn of slate with crystal in it
    { x: 30, z: 17, w: 9, out: 4.0, drop: 0.5, tree: 2.6, lean: -1 }, { x: 30, z: 3.5, w: 10, out: 3.4, drop: 0.5, turf: true, lean: 1 }, { x: 30, z: -15, w: 9, out: 5.2, drop: 0.7, crystal: 2.4, lean: 1 },
    // behind: what is left of a tower that stood here before the church
    { x: 6, z: -26, w: 12, out: 5.4, drop: 0.4, spire: 5.4, lean: 1 }, { x: -12, z: -26, w: 11, out: 4.6, drop: 0.5, tree: 3.4, lean: -1 }, { x: -26, z: -26, w: 9, out: 5.0, drop: 0.9, crystal: 2.2, lean: 1 },
    // left: the forest goes on for as long as there is rock
    { x: -30, z: -13, w: 11, out: 5.0, drop: 0.3, tree: 3.2, lean: 1 }, { x: -30, z: 3, w: 8, out: 3.0, drop: 0.7, lean: -1 }, { x: -30, z: 19, w: 9, out: 4.4, drop: 0.5, tree: 2.5, lean: 1 },
  ],
  falls: [{ x: 8.4, z: 26, width: 5.0, flow: 1.1 }],
  veins: [[-13, 26], [30, 10], [-30, -5], [20, 26]],
  islets: [
    { x: 41, y: -2.5, z: -10, r: 4.6, tree: 2, crystal: true, chain: true }, { x: -41, y: -4.5, z: 8, r: 4.0, tree: 2, lantern: true, chain: true }, { x: -17, y: -3.0, z: -39, r: 5.0, tree: 2, tower: 5.2, roof: '#3a4a7c' },
    { x: -30, y: -13, z: 37, r: 3.6, tree: 1, crystal: true }, { x: 25, y: -16, z: 39, r: 4.2, tree: 2, lantern: true }, { x: 27, y: -14, z: -46, r: 6, tree: 2, crystal: true }, { x: 50, y: -18, z: 12, r: 5, tree: 2, crystal: true }, { x: -50, y: -19, z: -18, r: 5.4, tree: 2, lantern: true },
  ],
};

/** What the kit puts on the land itself, in its own meshes: the spring that hangs in the air and the green crystal by the brook */
export function grow(k: IslandKit): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, h = 0.7): void => { const y = ground(x, z); k.crystals.cluster({ at: [x, y, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 1.05, k.glow, h); };
  up(CRYSTAL.x, CRYSTAL.z, 2.7, [-0.22, 1, 0.3], 8); up(CRYSTAL.x + 1.5, CRYSTAL.z + 1.35, 1.1, [0.3, 1, 0.4], 4, 0.5); up(15.3, -17.1, 1.1, [-0.3, 1, 0.3], 4, 0.5); up(-27.9, -18.4, 1.5, [0.2, 1, 0.4], 6, 0.6); up(-19.4, -14.2, 0.9, [0.2, 1, 0.3], 4, 0.5); up(28.2, -4.6, 0.9, [0.2, 1, 0.3], 4, 0.4);
  // the spring: an islet whose water falls into the head of the brook
  islet(k.rng.fork('spring'), k, { ...SPRING, tree: 1, crystal: true, bob: 0 }, { turf: TURF, glow: k.glow, lite: false, bloom: BLOOM });
  const f: Fall = { x: SPRING.x + 0.1, y: SPRING.y + 0.10, z: SPRING.z + SPRING.r * 0.96, nx: 0, nz: 1, width: 1.6, bottomY: ground(19.1, -25.2) + 0.1, speed: 2.6, flow: 1.1, lead: SPRING.r * 0.7 }; k.spill.fall(f); const p = Spill.foot(f, 1); for (let i = 0; i < 3; i++) k.air.mist(p[0] + (i - 1) * 0.7, p[1] + 0.3, p[2] + 0.2, 0.85, 0.5);
}
