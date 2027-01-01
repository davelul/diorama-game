/**
 * The island under the Stave Wood: where its edge runs out, where the tarn leaves it, what floats beside it. Numbers only, no renderer (see kit/island).
 * The composition: a tooth. One steep root under the church, deeper than the island is broad, and a second one under the deep forest; in front a dark shelf and the white water. Behind and to the left the forest has broken off in five great pieces that still keep together; on the right there is nothing but air.
 */
import { Spill, bob, islet, type Fall, type IslandKit, type IslandOpts, type Islet } from '@/kit/island';
import { smooth } from '@/core/math';
import type { V3 } from '@/kit';
import { seam } from '../mill/rim';
import { CRYSTAL, SPRING } from './places';
import { ground, roads as ROADS } from './land';

const TURF: [string, string] = ['#477c44', '#659450'], BLOOM = '#e8f0ff', NEEDLES: [string, string] = ['#24503a', '#4f8a4a'];
export const LAND = { hx: 30, hz: 26, r: 3 };
export const ISLE: IslandOpts = {
  look: 'slate', crystal: 'verdant', turf: TURF, bloom: BLOOM, trees: NEEDLES, depth: 42, far: 0,
  peaks: [{ x: -7, z: -5, h: 42, r: 19 }, { x: -22, z: -16, h: 27, r: 12 }, { x: 19, z: 6, h: 19, r: 11 }],
  outcrops: [
    // in front: a horn of bare slate on the left corner, a broad dark shelf with trees of its own, a step; beyond the fall a shelf that has sunk, with the stone lamp
    { x: -27.5, z: 26, w: 7, out: 3.4, drop: 1.2, turf: false, lean: 1 }, { x: -13, z: 26, w: 16, out: 6.2, drop: 1.1, lean: 1 }, { x: 0.5, z: 26, w: 6, out: 2.6, drop: 0.5, lean: -1 }, { x: 18.5, z: 26, w: 11, out: 5.6, drop: 1.7, lantern: 1.7, lean: -1 }, { x: 27.5, z: 26, w: 5, out: 2.4, drop: 0.4, turf: false, lean: 1 },
    // right, where the sky is: two bare steps and one great ledge under the granary
    { x: 30, z: 13, w: 7, out: 2.8, drop: 1.0, turf: false, lean: -1 }, { x: 30, z: -3.5, w: 15, out: 5.0, drop: 0.5, lean: -1 }, { x: 30, z: -20, w: 8, out: 4.4, drop: 1.4, crystal: 2.4, lean: 1 },
    // behind and left the forest goes on for as long as there is rock
    { x: 13, z: -26, w: 9, out: 3.6, drop: 0.9, spire: 5.0, lean: 1 }, { x: -3, z: -26, w: 15, out: 6.0, drop: 0.4, lean: -1 }, { x: -23, z: -26, w: 12, out: 6.4, drop: 0.8, lean: 1 },
    { x: -30, z: -17, w: 9, out: 4.0, drop: 1.0, arch: 3.6, lean: 1 }, { x: -30, z: -1, w: 16, out: 6.4, drop: 0.5, lean: -1 }, { x: -30, z: 17, w: 7, out: 3.0, drop: 0.9, crystal: 2.0, lean: 1 },
  ],
  /* the water that leaves is the water of the brook */ tones: ['#d6f7e4', '#7fd8c4', '#3fa9b4'],
  falls: [{ x: 8.25, z: 26, width: 3.2, flow: 1.1 }],
  veins: [[-20, 26], [30, 6], [-30, -10], [23, 26]],
  islets: [
    { x: -43.5, y: -2.8, z: -12, r: 6.4, chain: true, turn: 1.1, depth: 15, crystal: true, phase: 0.2, bob: 0.2 }, { x: -37, y: -7.5, z: -35, r: 7.2, kind: 'arch', turn: 0.5, depth: 17, phase: 0.35, bob: 0.2 }, { x: -13, y: -2.6, z: -41.5, r: 6.0, turn: 0.1, depth: 14, phase: 0.5, bob: 0.2 },
    { x: -41, y: -12, z: 9, r: 4.4, kind: 'bare', turn: 1.4, depth: 11, phase: 0.65, bob: 0.2 }, { x: -30, y: -18, z: 29, r: 3.4, turn: 0.6, depth: 9, lantern: true, phase: 0.8, bob: 0.2 },
  ],
};
/** the islets weak machines keep */
export const FEW = [0, 2];
/** pieces of the same wood far off in the haze: angle from due north, distance, height, size */
const FAR: [number, number, number, number][] = [[-0.55, 150, 2, 14], [-0.95, 195, -9, 17], [-2.2, 175, -6, 15], [0.5, 235, 10, 15], [2.5, 190, -14, 12]];
const free = (x: number, z: number): number => { let k = smooth(2.1, 3.1, Math.hypot(x - 8.25, z - 26)); for (const r of ROADS) { const q = r.at(0.5); k *= smooth(2.6, 3.8, Math.hypot(x - q.x, z - q.z)); } return ground(x, z) < 0.12 ? 0 : k; };

/** a spruce: skirts of needles one over the other, no two turned the same way */
function fir(k: IslandKit, at: V3, h: number, light = 0): void {
  const p = k.paint, R = k.rng, n = 5, C = ['#1f4634', '#28553b', '#336443', '#417449', '#54864e'], lx = R.range(-0.05, 0.05), lz = R.range(-0.05, 0.05); p.turn([at[0], at[1] - 0.3, at[2]], [[h * 0.045, 0, '#5d4334'], [h * 0.03, h * 0.3]], 5);
  for (let i = 0; i < n; i++) { const t = i / n, r = h * (0.27 - 0.20 * t) * R.range(0.9, 1.1), y = h * (0.13 + 0.165 * i), x = at[0] + lx * y, z = at[2] + lz * y, c = C[Math.min(4, i + light)], e = C[Math.min(4, i + 1 + light)]; p.turn([x, at[1] + y, z], [[r * 0.3, h * 0.03, '#183a2e'], [r, 0, c], [r * 0.55, h * 0.10, e], [i === n - 1 ? 0.005 : r * 0.16, h * (i === n - 1 ? 0.25 : 0.24)]], 7, { stuff: 0, yaw: R.next() * 6.28 }); }
}
/** a handful of spruces on a top: `top` gives the ground, null where there is none */
function grove(k: IslandKit, x: number, z: number, r: number, n: number, h: [number, number], top: (x: number, z: number) => number | null): void { const a0 = k.rng.next() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i * 2.39996, d = r * Math.sqrt((i + 0.4) / n), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = top(px, pz); if (y !== null) fir(k, [px, y, pz], k.rng.range(h[0], h[1]) * (1 - 0.25 * (i / n)), i % 3 === 0 ? 1 : 0); } }
/** what is left of a watch tower that stood here before the church: dark stone, open to the sky, and something green that still burns in it */
function ruin(k: IslandKit, at: V3, h: number, b: number): void {
  const p = k.paint, r = h * 0.17; p.turn(at, [[r * 1.5, -0.4, '#39354a'], [r * 1.36, h * 0.10, '#4a465e'], [r * 1.08, h * 0.16, '#433f57'], [r * 0.98, h * 0.42, '#5a5570'], [r * 1.06, h * 0.45, '#46425a'], [r * 0.92, h * 0.66, '#2c2940'], [r * 0.66, h * 0.66, '#211e33'], [r * 0.66, h * 0.50]], 8);
  k.rocks.mass(at[1] + h, h + 12, b); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, u = h * (0.66 + [0.30, 0.22, 0.10, 0.02, 0, 0.04, 0.0, 0.14, 0.26][i]), n = Math.max(1, Math.round((u - h * 0.62) / (h * 0.1))); for (let j = 0; j < n; j++) k.rocks.block({ at: [at[0] + Math.cos(a) * r * 0.82, at[1] + h * (0.69 + 0.1 * j), at[2] + Math.sin(a) * r * 0.82], size: [h * 0.095, h * 0.098, h * 0.065], yaw: -a + 1.57 + k.rng.range(-0.08, 0.08), moss: j === n - 1 ? 0.5 : 0 }); }
  for (const [a, d, s] of [[0.6, 1.9, 0.11], [1.5, 2.3, 0.08], [2.6, 1.8, 0.09]]) k.rocks.block({ at: [at[0] + Math.cos(a) * r * d, at[1] + h * 0.03, at[2] + Math.sin(a) * r * d], size: [h * s, h * s * 0.8, h * s], yaw: a * 3, lean: [0.2, 0.3], moss: 0.5 });
  for (const a of [1.25, 2.3]) p.pane([at[0] + Math.cos(a) * r * 1.0, at[1] + h * 0.27, at[2] + Math.sin(a) * r * 1.0], [Math.cos(a), 0, Math.sin(a)], h * 0.028, h * 0.10, '#8affc4'); k.air.halo(at[0], at[1] + h * 0.34, at[2] + r, h * 0.5, k.glow, 0.8, b);
}

/** What the kit puts on the land itself, in its own meshes: the spring that hangs in the air and the green crystal by the brook */
export function grow(k: IslandKit, lite = false): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, h = 0.7): void => { const y = ground(x, z); k.crystals.cluster({ at: [x, y, z], dir: lean, r: len * 0.15, len, n, spread: 0.6 }); k.air.halo(x, y + len * 0.45, z, len * 1.05, k.glow, h); };
  up(CRYSTAL.x, CRYSTAL.z, 2.7, [-0.22, 1, 0.3], 8); up(CRYSTAL.x + 1.5, CRYSTAL.z + 1.35, 1.1, [0.3, 1, 0.4], 4, 0.5); up(15.3, -17.1, 1.1, [-0.3, 1, 0.3], 4, 0.5); up(-27.9, -18.4, 1.5, [0.2, 1, 0.4], 6, 0.6); up(-19.4, -14.2, 0.9, [0.2, 1, 0.3], 4, 0.5); up(28.2, -4.6, 0.9, [0.2, 1, 0.3], 4, 0.4);
  // the spring: an islet whose water falls into the head of the brook
  islet(k.rng.fork('spring'), k, { ...SPRING, crystal: true, bob: 0 }, { turf: TURF, glow: k.glow, lite, bloom: BLOOM });
  const f: Fall = { x: SPRING.x + 0.1, y: SPRING.y + 0.10, z: SPRING.z + SPRING.r * 0.96, nx: 0, nz: 1, width: 1.6, bottomY: ground(19.1, -25.2) + 0.1, speed: 2.6, flow: 1.1, lead: SPRING.r * 0.7 }; k.spill.fall(f); const p = Spill.foot(f, 1); for (let i = 0; i < 3; i++) k.air.mist(p[0] + (i - 1) * 0.7, p[1] + 0.3, p[2] + 0.2, 0.85, 0.5);
  // the wood that broke off: it stands on every piece, thickest at home, and on the ledges that still hold
  const I = ISLE.islets!, over = (y: number) => (x: number, z: number): number | null => { const t = k.rocks.top(x, z); return t !== null && t > y - 1.3 ? t - 0.05 : null; }, few = (n: number): number => (lite ? Math.ceil(n * 0.5) : n);
  const wood = (i: Islet, x: number, z: number, r: number, n: number, h: [number, number]): void => { k.paint.bob = bob(i.bob!, i.phase!); grove(k, i.x + x, i.z + z, r, few(n), h, over(i.y)); };
  wood(I[0], -1.2, -1.0, 4.0, 11, [3.6, 6.4]); wood(I[1], -3.4, -1.0, 2.6, 6, [3.4, 5.6]); wood(I[1], 3.6, 1.2, 1.8, 4, [2.6, 4.0]); wood(I[2], 2.6, 0.2, 2.6, 7, [3.2, 5.2]); wood(I[4], 0.3, 0, 1.6, 4, [2.0, 3.0]);
  { const i = I[2], x = i.x - 2.3, z = i.z + 0.9, b = bob(i.bob!, i.phase!); k.paint.bob = b; ruin(k, [x, (over(i.y)(x, z) ?? i.y) + 0.1, z], 5.8, b); k.rocks.mass(3, 8); }
  k.paint.bob = 0; for (const [x, z, r, n, a, b] of [[-15, 28.6, 2.2, 3, 1.9, 2.8], [32, -5, 2.6, 4, 2.6, 4.0], [-4, -28.6, 3.4, 6, 3.6, 5.6], [-23.5, -28.8, 2.8, 6, 3.6, 6.0], [-32.8, -2.5, 3.4, 7, 2.8, 4.6], [-18, 28.4, 1.0, 1, 2.0, 2.4]]) grove(k, x, z, r, few(n), [a, b], over(0));
  for (const [a, d, y, r] of lite ? FAR.slice(0, 1) : FAR) { const x = Math.sin(a) * d, z = -Math.cos(a) * d; islet(k.rng.fork(`wood ${a}`), k, { x, y, z, r, depth: r * 2.2, far: true, crystal: true }, { turf: TURF, glow: k.glow, lite, trees: NEEDLES }); k.paint.bob = 0; grove(k, x, z, r * 0.62, few(9), [r * 0.55, r * 0.95], over(y)); }
  k.paint.bob = 0; grove(k, SPRING.x - 0.5, SPRING.z - 0.9, 1.2, 2, [1.9, 2.6], over(SPRING.y));
  seam(k, { ...LAND, ground, colors: TURF, tall: ['#3d6d3c', '#7ba257'], bloom: ['#ffffff', '#cfe0ff'], free, lite, gap: 4 });
}
