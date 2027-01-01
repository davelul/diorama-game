/**
 * The island under Windmill Hill: where its edge runs out, where the brook leaves it, what floats beside it. Numbers only, no renderer (see kit/island).
 * The composition: the mill stands right of the middle, so the keel hangs left of it, under the farm; the brook comes down out of the air behind the mill and goes over the edge in front on the right, one broad white line that leads down through the whole picture.
 */
import { CRYSTAL_HUES, Spill, type CrystalHue, type Fall, type IslandKit, type IslandOpts } from '@/kit/island';
import { bob, islet } from '@/kit/island';
import type { V3 } from '@/kit';
import { GIANT, HILL, KITES, SPRING } from './places';
import { ground } from './land';

/** sunlight that has gone hard: the crystal of the wheat islands */
const GOLD = { deep: '#b4581c', body: '#ffae2a', tip: '#fff6c4', glow: '#ffc23e' }; (CRYSTAL_HUES as Record<string, typeof GOLD>).gold ??= GOLD;
const TURF: [string, string] = ['#588a3e', '#8fab4a'], BLOOM = '#ffd24a';

export const ISLE: IslandOpts = {
  look: 'loam', crystal: 'gold' as CrystalHue, turf: TURF, bloom: BLOOM, depth: 36,
  peaks: [{ x: -9, z: 1, h: 36, r: 19 }, { x: 15, z: -8, h: 21, r: 12 }, { x: -23, z: -14, h: 15, r: 9 }],
  outcrops: [
    // in front, seen the whole time: a broad green tongue under the barn, a bare shelf, a heavy one beside the fall
    { x: -19, z: 26, w: 12, out: 5.2, drop: 0.5, lean: 1 }, { x: -3.5, z: 26, w: 7, out: 2.8, drop: 1.0, turf: false, lean: -1 }, { x: 9, z: 26, w: 11, out: 4.8, drop: 0.4, lantern: 1.7, lean: 1 }, { x: 26.4, z: 26, w: 7, out: 3.4, drop: 0.3, lean: 1 },
    // the side of the spring: a step below the flume, a horn of rock with crystal in it
    { x: 30, z: 17.5, w: 9, out: 4.4, drop: 0.5, tree: 2.6, lean: -1 }, { x: 30, z: -1.5, w: 11, out: 3.2, drop: 0.5, turf: true, lean: 1 }, { x: 30, z: -16, w: 9, out: 5.0, drop: 0.8, crystal: 2.4, lean: 1 },
    // behind: what is left of a gate on the birch hill, needles over the spring
    { x: 23, z: -26, w: 9, out: 4.8, drop: 0.6, spire: 5.0, lean: -1 }, { x: 6, z: -26, w: 13, out: 5.4, drop: 0.4, tree: 3.4, lean: 1 }, { x: -22, z: -26, w: 10, out: 4.2, drop: 1.2, tree: 3.0, lean: -1 },
    // the left side: the kite-flyers' ledge, and a long tongue under the house
    { x: -30, z: -12, w: 11, out: 5.0, drop: 0.3, turf: true, lean: 1 }, { x: -30, z: 4.5, w: 8, out: 3.0, drop: 0.7, lean: -1 }, { x: -30, z: 20, w: 9, out: 4.4, drop: 0.5, tree: 2.5, lean: 1 },
  ],
  falls: [{ x: 19.2, z: 26, width: 4.2, flow: 1.1 }, { x: -30, z: 12.4, width: 2.0, flow: 0.85 }],
  veins: [[-12, 26], [30, 9], [-30, -4], [14, 26]],
  islets: [
    { x: 41, y: -2.5, z: -15, r: 4.8, tree: 2, crystal: true, chain: true }, { x: -40.5, y: -4.5, z: 10, r: 3.8, tree: 1, lantern: true, chain: true }, { ...HILL, fall: true },
    { x: -31, y: -13, z: 37, r: 3.6, tree: 1, crystal: true }, { x: 24, y: -16, z: 39, r: 4.4, tree: 1, lantern: true }, { x: -26, y: -15, z: -44, r: 6, tree: 2, tower: 5.5, roof: '#c0504a' }, { x: 50, y: -18, z: 10, r: 5, tree: 2, crystal: true }, { x: -50, y: -19, z: -16, r: 5.4, tree: 1, lantern: true },
  ],
};

/** What the kit puts on the land itself, in its own meshes: the spring that hangs in the air, crystal in the spring hill, grass and flowers on the sleeper's back, hoops round the floating stones */
export function grow(k: IslandKit): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, h = 0.7): void => { const y = ground(x, z); k.crystals.cluster({ at: [x, y, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 1.05, k.glow, h); };
  up(24.1, -21.9, 2.5, [-0.28, 1, 0.3], 7); up(27.2, -22.6, 1.7, [0.3, 1, 0.3], 5); up(-10.9, -19.9, 1.0, [0.2, 1, 0.3], 4, 0.5); up(1.6, -23.9, 1.2, [0.1, 1, 0.3], 5, 0.5); up(-28.4, -19.3, 1.5, [-0.2, 1, 0.3], 6, 0.6); up(28.8, -4.9, 1.0, [0.3, 1, 0.2], 4, 0.5);
  // the spring: an islet whose water falls into the head of the brook. Before the sky, this is where the brook came from as well
  islet(k.rng.fork('spring'), k, { ...SPRING, tree: 1, crystal: true, bob: 0 }, { turf: TURF, glow: k.glow, lite: false, bloom: BLOOM });
  const f: Fall = { x: SPRING.x + 0.25, y: SPRING.y + 0.10, z: SPRING.z + SPRING.r * 0.96, nx: 0.04, nz: 1, width: 1.9, bottomY: 0.12, speed: 2.9, flow: 1.1, lead: SPRING.r * 0.7 }; k.spill.fall(f); const p = Spill.foot(f, 1); for (let i = 0; i < 4; i++) k.air.mist(p[0] + (i - 1.5) * 0.7, 0.45, p[2] + 0.2, 0.95, 0.55);
  // the brother with the wind has built himself a little one over there
  mill(k, [HILL.x + 0.6, HILL.y + 0.25, HILL.z + 0.5], 4.6);
  for (const q of KITES) { k.air.mote(q[0], q[1] - 1, q[2], 3, '#ffe2a0', 0.1); }
  // the sleeper: grass and flowers wherever his back is up
  k.paint.bob = 0; const sod: V3[] = [], leafy: V3[] = []; for (const [x, y, z, r, h, w] of GIANT.back) for (let i = 0; i < 15; i++) { const a = i * 2.39996, d = 0.9 * Math.sqrt((i + 0.4) / 15), px = x + Math.cos(a) * d * r, pz = z + Math.sin(a) * d * w; (i % 3 ? sod : leafy).push([px, y + h * Math.sqrt(1 - d * d) - 0.04, pz]); }
  k.paint.tufts(sod, 0.34, TURF, ['#ffffff', '#ffe08a', '#f6a8b8']); k.paint.tufts(leafy, 0.5, ['#5a8436', '#a2b84e']);
}
/** a small mill on a far islet: cap, and four sails that have caught a wind we cannot feel */
function mill(k: IslandKit, at: V3, h: number): void {
  const p = k.paint, w = h * 0.16; p.bob = bob(0.25, 0.3); p.turn(at, [[w * 1.45, -0.4, '#a79bb6'], [w * 1.35, h * 0.14, '#efe6e0'], [w * 0.9, h * 0.66, '#e9b64e'], [w * 1.05, h * 0.68, '#a5503c'], [w * 0.9, h * 0.82, '#a5503c'], [0.01, h * 0.96]], 8);
  for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.5708, c = Math.cos(a), s = Math.sin(a), R = h * 0.46, y = at[1] + h * 0.72, z = at[2] + w * 1.5, q = (r: number, o: number): V3 => [at[0] + c * r - s * o, y + s * r + c * o, z + o * 0.15]; p.tube([[at[0], y, z], q(R, 0)], 0.05, 0.035, '#6a4636', { sides: 4 }); for (let j = 0; j < 4; j++) p.tube([q(R * (0.28 + j * 0.2), 0.02), q(R * (0.28 + j * 0.2), h * 0.10)], h * 0.036, h * 0.036, j % 2 ? '#fff4dc' : '#f0dcb4', { sides: 4 }); }
  for (const a of [0.9, 2.2]) p.pane([at[0] + Math.cos(a) * w * 1.18, at[1] + h * 0.3, at[2] + Math.sin(a) * w * 1.18], [Math.cos(a), 0, Math.sin(a)], 0.12, 0.34); p.bob = 0;
}
