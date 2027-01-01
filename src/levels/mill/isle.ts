/**
 * The island under Windmill Hill: where its edge runs out, where the brook leaves it, what floats beside it. Numbers only, no renderer (see kit/island).
 * The composition: broad and shallow as a loaf, a prow of turf in front on the left, and on the right a stair of small islands that climbs round the corner to the brother's mill; the brook comes down out of the air behind the mill and goes over the edge in front on the right.
 */
import { CRYSTAL_HUES, Spill, type CrystalHue, type Fall, type IslandKit, type IslandOpts } from '@/kit/island';
import { bob, islet } from '@/kit/island';
import type { V3 } from '@/kit';
import { smooth } from '@/core/math';
import { HILL, KITES, SPRING } from './places';
import { P as ROADS, ground } from './land';
import { seam } from './rim';

/** sunlight that has gone hard: the crystal of the wheat islands */
const GOLD = { deep: '#b4581c', body: '#ffae2a', tip: '#fff6c4', glow: '#ffc23e' }; (CRYSTAL_HUES as Record<string, typeof GOLD>).gold ??= GOLD;
const TURF: [string, string] = ['#6b9142', '#97ac50'], BLOOM = '#ffd24a', WHEAT: [string, string] = ['#c98a2a', '#f3d05a'];
export const LAND = { hx: 30, hz: 26, r: 3 };

export const ISLE: IslandOpts = {
  look: 'loam', crystal: 'gold' as CrystalHue, turf: TURF, bloom: BLOOM, trees: WHEAT, depth: 31, far: 0,
  // broad and shallow, like a loaf: one keel under the road and the fields, two shoulders at the far corners
  peaks: [{ x: 5, z: 5, h: 31, r: 23 }, { x: -21, z: 9, h: 18, r: 12 }, { x: 22, z: -13, h: 23, r: 13 }],
  outcrops: [
    // in front, seen the whole time: the prow under the barn, long and low; a bare step; a verge as wide as the wheat; a shoulder beyond the fall
    { x: -23.5, z: 26, w: 14, out: 6.6, drop: 1.0, lean: -1 }, { x: -9.5, z: 26, w: 6, out: 2.4, drop: 1.6, turf: false, lean: 1 }, { x: 5.5, z: 26, w: 15, out: 4.2, drop: 0.35, lantern: 1.7, lean: 1 }, { x: 27, z: 26, w: 7, out: 5.0, drop: 0.2, lean: -1 },
    // the side of the spring, where the little islands come up from below
    { x: 30, z: 12, w: 13, out: 5.8, drop: 0.5, tree: 3.0, lean: 1 }, { x: 30, z: -3, w: 6, out: 2.2, drop: 1.4, turf: false, lean: -1 }, { x: 30, z: -18, w: 12, out: 6.2, drop: 0.6, crystal: 2.6, lean: -1 },
    // behind: open ground towards the islet with the little mill
    { x: 16, z: -26, w: 8, out: 3.2, drop: 1.0, lean: 1 }, { x: 1.5, z: -26, w: 9, out: 5.4, drop: 0.5, tree: 3.6, lean: -1 }, { x: -25, z: -26, w: 11, out: 5.2, drop: 0.7, spire: 4.6, lean: 1 },
    // the left side: the kite-flyers' ledge under what is left of a gate, and the kitchen garden's back wall
    { x: -30, z: -15, w: 8, out: 4.6, drop: 0.6, arch: 3.3, turf: true, lean: -1 }, { x: -30, z: 1.5, w: 15, out: 4.0, drop: 0.4, lean: 1 }, { x: -30, z: 19.5, w: 6, out: 2.8, drop: 0.8, tree: 2.3, lean: 1 },
  ],
  /* the water that leaves is the water of the brook */ tones: ['#c9fbea', '#6fdccf', '#2fa3c4'],
  falls: [{ x: 19.4, z: 26, width: 4.8, flow: 1.1 }, { x: -30, z: 12.4, width: 2.0, flow: 0.85 }],
  veins: [[-16, 26], [30, 3], [-30, -8], [12, 26]],
  // a stair in the air: from low in front on the right, round the corner and up to the brother's mill. On the other side only one that has been left behind
  islets: [
    { x: 33.5, y: -14, z: 31, r: 2.2, tree: 1, phase: 0.1, bob: 0.3 }, { x: 40.5, y: -10, z: 19.5, r: 2.8, crystal: true, lantern: true, phase: 0.25, bob: 0.3 }, { x: 43, y: -6, z: 3.5, r: 3.3, kind: 'twin', turn: -1.25, tree: 1, phase: 0.4, bob: 0.3 },
    { x: 42.5, y: -2.2, z: -12.5, r: 3.2, tree: 2, phase: 0.55, bob: 0.3, chain: true }, { x: 35, y: 0.8, z: -28, r: 2.6, tree: 1, lantern: true, phase: 0.7, bob: 0.3 }, { ...HILL, fall: true },
    { x: -42, y: -11, z: -6, r: 4.4, tree: 2, crystal: true },
  ],
};
/** the islets weak machines keep */
export const FEW = [2, 3, 5];
/** the cousins' islands in the haze: angle from due north, distance, height, size, which way their sails look */
const FAR: [number, number, number, number, number][] = [[-0.64, 150, 3, 12, 0.5], [0.72, 185, -7, 15, -0.5], [2.5, 170, -4, 12, 2.6], [-2.2, 200, 9, 15, -2.3], [-0.27, 245, 14, 17, 0.2]];
/** nothing creeps in where water leaves, where the brook runs, or in the mouths of the two roads */
const free = (x: number, z: number): number => { let k = smooth(2.9, 3.8, Math.hypot(x - 19.4, z - 26)) * smooth(1.5, 2.3, Math.hypot(x + 30, z - 12.4)); k *= smooth(2.6, 3.8, Math.hypot(x + 8.4, z + 26)); for (const r of ROADS) { const q = r.at(0.5); k *= smooth(2.6, 3.8, Math.hypot(x - q.x, z - q.z)); } return ground(x, z) < 0.12 ? 0 : k; };

/** What the kit puts on the land itself, in its own meshes: the spring that hangs in the air, crystal in the spring hill, grass and flowers on the sleeper's back, hoops round the floating stones */
export function grow(k: IslandKit, lite = false): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, h = 0.7): void => { const y = ground(x, z); k.crystals.cluster({ at: [x, y, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 1.05, k.glow, h); };
  up(24.1, -21.9, 2.5, [-0.28, 1, 0.3], 7); up(27.2, -22.6, 1.7, [0.3, 1, 0.3], 5); up(-10.9, -19.9, 1.0, [0.2, 1, 0.3], 4, 0.5); up(1.6, -23.9, 1.2, [0.1, 1, 0.3], 5, 0.5); up(-28.4, -19.3, 1.5, [-0.2, 1, 0.3], 6, 0.6); up(28.8, -4.9, 1.0, [0.3, 1, 0.2], 4, 0.5);
  // the spring: an islet whose water falls into the head of the brook. Before the sky, this is where the brook came from as well
  islet(k.rng.fork('spring'), k, { ...SPRING, tree: 1, crystal: true, bob: 0 }, { turf: TURF, glow: k.glow, lite, bloom: BLOOM, trees: WHEAT });
  const f: Fall = { x: SPRING.x + 0.25, y: SPRING.y + 0.10, z: SPRING.z + SPRING.r * 0.96, nx: 0.04, nz: 1, width: 1.9, bottomY: 0.12, speed: 2.9, flow: 1.1, lead: SPRING.r * 0.7 }; k.spill.fall(f); const p = Spill.foot(f, 1); for (let i = 0; i < 4; i++) k.air.mist(p[0] + (i - 1.5) * 0.7, 0.45, p[2] + 0.2, 0.95, 0.55);
  // the brother with the wind has built himself a little one over there, and so has every cousin as far as one can see
  mill(k, [HILL.x + 0.6, HILL.y + 0.25, HILL.z + 0.5], 4.6);
  for (const [a, d, y, r, yaw] of lite ? FAR.slice(0, 1) : FAR) { const x = Math.sin(a) * d, z = -Math.cos(a) * d; islet(k.rng.fork(`cousin ${a}`), k, { x, y, z, r, depth: r * 1.7, far: true, tree: lite ? 1 : 3 }, { turf: TURF, glow: k.glow, lite, trees: WHEAT }); mill(k, [x + r * 0.1, y + r * 0.1, z], r * 1.15, yaw); k.air.light(x, y + r * 0.5, z + r * 0.15, r * 0.9, '#ffb451', 1, 0); }
  for (const q of KITES) { k.air.mote(q[0], q[1] - 1, q[2], 3, '#ffe2a0', 0.1); }
  seam(k, { ...LAND, ground, colors: TURF, tall: ['#7c9040', '#d2c662'], bloom: ['#ffffff', '#e0452e', '#6f86e0', '#ffd24a'], free, lite });
}
/** a small mill on a far islet: cap, and four sails that have caught a wind we cannot feel */
function mill(k: IslandKit, at: V3, h: number, yaw?: number): void {
  const p = k.paint, w = h * 0.16, far = yaw !== undefined, fx = Math.sin(yaw ?? 0), fz = Math.cos(yaw ?? 0); p.bob = far ? 0 : bob(0.25, 0.3); p.turn(at, [[w * 1.45, -0.08 * h, '#a79bb6'], [w * 1.35, h * 0.14, '#efe6e0'], [w * 0.9, h * 0.66, '#e9b64e'], [w * 1.05, h * 0.68, '#a5503c'], [w * 0.9, h * 0.82, '#a5503c'], [0.01, h * 0.96]], 8);
  const P = (x: number, y: number, z: number): V3 => [at[0] + fz * x + fx * z, at[1] + y, at[2] - fx * x + fz * z], t = h / 4.6;
  for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.5708, c = Math.cos(a), s = Math.sin(a), R = h * 0.46, q = (r: number, o: number): V3 => P(c * r - s * o, h * 0.72 + s * r + c * o, w * 1.5 + o * 0.15); p.tube([P(0, h * 0.72, w * 1.5), q(R, 0)], 0.05 * t, 0.035 * t, '#6a4636', { sides: 4 }); for (let j = 0; j < 4; j++) p.tube([q(R * (0.28 + j * 0.2), 0.02), q(R * (0.28 + j * 0.2), h * 0.10)], h * 0.036, h * 0.036, j % 2 ? '#fff4dc' : '#f0dcb4', { sides: 4 }); }
  for (const a of [0.9, 2.2]) p.pane(P(Math.cos(a) * w * 1.18, h * 0.3, Math.sin(a) * w * 1.18), [fz * Math.cos(a) + fx * Math.sin(a), 0, -fx * Math.cos(a) + fz * Math.sin(a)], 0.026 * h, 0.074 * h); p.bob = 0;
}
