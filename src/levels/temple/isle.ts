/**
 * The island under the drowned temple. Pure numbers and no renderer, like land.ts (see kit/island).
 * The composition: the temple stands heavy at the back, so the keel hangs under the lagoon in front of it; two springs float behind the cliffs and pour into the brooks; the lagoon leaves over two bites in the front edge,
 * and between those, under a shelf of its own, the eldest of the faces looks out over the clouds. It is the only one that ever wept.
 */
import type { V3 } from '@/kit';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { smooth } from '@/core/math';
import { WATER_Y, basinD, ground } from './land';

export const TURF: [string, string] = ['#3f8a48', '#97c650'];
/** the face in the flank: middle of the brow's shelf, how wide it is from the middle to the cheek, height of the chin */
export const ELDER = { x: 6.3, z: 25.3, s: 4.3, y: -14.2 };
/** where the two springs float, and where their water comes down on the cliff */
const SPRINGS: { x: number; y: number; z: number; r: number; to: V3; w: number }[] = [
  { x: -22.6, y: 14.6, z: -30.6, r: 3.5, to: [-21.8, 10.2, -23.2], w: 1.9 },
  { x: 22.6, y: 12.0, z: -30.6, r: 3.3, to: [21.8, 7.9, -23.4], w: 1.7 },
];
export const ISLE: IslandOpts = {
  look: 'jungle', crystal: 'aether', turf: TURF, bloom: '#ff9a5a', depth: 37, tones: ['#d2fbe9', '#63dccd', '#25a5c0'],
  grown: (x, z) => smooth(7.5, 5.5, ground(x, z)) * (basinD(x, z) > -1 ? 0.3 : 1),
  peaks: [{ x: -6, z: 3, h: 37, r: 20 }, { x: 15, z: -6, h: 23, r: 13 }, { x: -19, z: -12, h: 16, r: 10 }],
  // the lagoon has eaten two bites out of the front; behind, the cliffs have come down where nobody climbs
  bays: [{ x: -3.4, z: 31.4, r: 7.0 }, { x: 15.2, z: 31.2, r: 5.8 }, { x: -35, z: -31, r: 11.2 }, { x: -12.6, z: -31.6, r: 6.6 }, { x: -35, z: -18, r: 6.3 }, { x: 34.8, z: -30.6, r: 10.6 }, { x: 35, z: -19.5, r: 5.9 }, { x: 16.8, z: -31, r: 5.4 }],
  outcrops: [
    // the front: the elder's brow in the middle, a low shelf at each end
    { x: ELDER.x, z: 26, w: 8.6, out: 5.4, drop: -0.35, lean: 1, turf: true, depth: 3.4 }, { x: -13.5, z: 26, w: 8, out: 3.6, drop: -0.3, lean: -1, turf: true }, { x: -24.5, z: 26, w: 11, out: 5.4, drop: 0.4, turf: true, lean: 1, lantern: 1.6 }, { x: 25, z: 26, w: 10.5, out: 4.8, drop: 0.5, turf: true, lean: -1 },
    // the right side: a step under the yawning head, a green tongue with a tree, a broken stair of stone below the cliff
    { x: 30, z: 20, w: 7, out: 3.0, drop: 0.9, turf: true, lean: 1 }, { x: 30, z: 7.5, w: 9, out: 5.8, drop: 0.7, turf: true, lean: -1, tree: 3.4 }, { x: 30, z: -4, w: 8, out: 3.0, drop: 1.6, lean: 1 }, { x: 30, z: -12.5, w: 7, out: 5.0, drop: 0.4, spire: 4.6, turf: false },
    // the left side, always in the picture
    { x: -30, z: 17.5, w: 10, out: 5.6, drop: 0.5, turf: true, lean: 1, tree: 3.0 }, { x: -30, z: 7.5, w: 6, out: 2.4, drop: 1.6, turf: true }, { x: -30, z: -2.5, w: 9, out: 4.6, drop: 2.6, turf: true, crystal: 2.4, lean: -1 }, { x: -30, z: -11, w: 7, out: 3.4, drop: 1.0, turf: true },
    // behind: needles by the left spring, the gate the builders came through
    { x: -6, z: -26, w: 8, out: 4.4, drop: 0.5, turf: true, tree: 3.2 }, { x: 4.5, z: -26, w: 10, out: 6.0, drop: 0.3, turf: true, arch: 5.4, lean: 1 }, { x: 28, z: -24, w: 5, out: 3, drop: 2, spire: 3.4, turf: false },
  ],
  falls: [{ x: -3.4, z: 24.4, width: 7.4, flow: 1.1 }, { x: 15.2, z: 25.4, width: 3.0 }],
  veins: [[-22, 26], [30, 1], [-30, 11], [22, 26]],
  islets: [
    ...SPRINGS.map(({ x, y, z, r }, i) => ({ x, y, z, r, tree: 2 - i, crystal: true, depth: r * 1.7, bob: 0.06 })),
    { x: 41, y: -3.5, z: -7, r: 4.6, kind: 'twin' as const, tower: 5.4, roof: '#2f8f84' }, { x: -40, y: -4.5, z: 4, r: 4.0, tree: 1, lantern: true, chain: true }, { x: 7, y: 3.5, z: -45, r: 6, kind: 'arch' as const, fall: true },
    { x: -17, y: -13, z: 38, r: 3.6, kind: 'arch' as const }, { x: 27, y: -15, z: 40, r: 3.4, kind: 'bare' as const }, { x: 53, y: -16, z: 14, r: 5.2, tree: 2, fall: true }, { x: -52, y: -17, z: -18, r: 5.4, tree: 1, kind: 'twin' as const },
  ],
};
/** what hangs, grows and runs besides: the springs, the elder's tears, crystal in the cliffs, lilies that open in stone */
export function grow(k: IslandKit): void {
  const up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, thick = 0.16): void => { const y = ground(x, z) - 0.25; k.crystals.cluster({ at: [x, y, z], dir: lean, r: len * thick, len, n, spread: 0.55 }); k.air.halo(x, Math.max(y, WATER_Y) + len * 0.45, z, len * 1.1, k.glow, 0.7); };
  up(24.3, -21.9, 4.6, [0.12, 1, 0.3], 8); up(18.0, -21.6, 2.3, [-0.25, 1, 0.3], 5); up(-16.2, -18.6, 3.0, [0.3, 1, 0.3], 7); up(-25.4, -18.9, 2.4, [-0.2, 1, 0.35], 6); up(-26.9, -12.2, 2.0, [0.2, 1, 0.3], 6); up(-11.3, -17.0, 1.8, [0.2, 1, 0.3], 5); up(28.4, 8.0, 1.7, [-0.15, 1, 0.2], 5); up(-13.4, -2.0, 1.2, [0.1, 1, 0.3], 4);
  // stone lilies on the lagoon: seven blades laid open round a tall one
  for (const [x, z, s] of [[-19.1, 4.2, 1.0], [-17.4, 2.6, 0.66], [-20.0, 6.5, 0.55], [12.4, -2.9, 0.6], [6.6, 3.9, 0.5]] as const) { for (let i = 0; i < 7; i++) { const a = i * 0.8976 + x, c = Math.cos(a), q = Math.sin(a); k.crystals.one([x + c * 0.18 * s, WATER_Y - 0.10, z + q * 0.18 * s], [c, 0.42 + 0.2 * (i % 2), q], 0.20 * s, (1.05 + 0.2 * (i % 2)) * s, 0, 0.75); } k.crystals.one([x, WATER_Y - 0.1, z], [0.05, 1, 0.08], 0.15 * s, 0.95 * s, 0, 1); k.air.halo(x, WATER_Y + 0.35 * s, z, 1.9 * s, k.glow, 0.75); }
  // the springs: a pool on each islet, and a jet that reaches the cliff
  for (const s of SPRINGS) { const dx = s.to[0] - s.x, dz = s.to[2] - s.z, l = Math.hypot(dx, dz), nx = dx / l, nz = dz / l, e = s.r * 0.94, x = s.x + nx * e, z = s.z + nz * e, y = s.y + 0.22, t = Math.sqrt((2 * (y - s.to[1])) / 6.5); k.spill.fall({ x, y, z, nx, nz, width: s.w, bottomY: s.to[1] - 0.3, speed: (l - e) / t, flow: 1.1, lead: e * 0.6 }); k.paint.cap({ at: [s.x + nx * e * 0.45, y - 0.07, s.z + nz * e * 0.45], r: s.w * 0.86, colors: ['#2f9fd0', '#58d2e0'], rise: 0.02, hang: 0.01, seg: 14, hem: () => 0 }); for (let i = 0; i < 4; i++) k.air.mist(s.to[0] + (i - 1.5) * 0.7, s.to[1] + 0.3 + (i % 2) * 0.4, s.to[2] + 0.3, 1.5, 0.7); }
  // the serpent in the lagoon has never run dry (its mouth: wonders.ts)
  k.spill.fall({ x: 15.24, y: 3.02, z: 1.73, nx: -0.479, nz: 0.878, width: 0.34, bottomY: WATER_Y - 0.1, speed: 1.15, flow: 1.1, lead: 0.5 }); k.air.mist(15.02, WATER_Y + 0.08, 2.05, 0.42, 0.5);
  // the elder weeps: two thin threads from under closed lids
  { const { x, z, s, y } = ELDER; for (const q of [-1, 1]) k.spill.fall({ x: x + q * 0.46 * s, y: y + 1.13 * s, z: z + 1.06 * s, nx: q * 0.10, nz: 0.995, width: 0.62, bottomY: y - 11, speed: 0.55, flow: 0.9, lead: 0.5 });
    // the rock has grown round it, and things have grown on the rock
    for (const [q, r, top, zz] of [[-1.22, 2.3, -5.2, 24.3], [1.24, 2.6, -4.4, 24.0], [-1.10, 1.5, -9.6, 23.6], [1.12, 1.7, -10.2, 23.4], [0.1, 2.8, -13.6, 21.6]] as const) k.rocks.mass(top, r * 3.2, 0).shard({ x: x + q * s, z: zz, top, r, depth: r * 3.2, sides: 7, courses: 2, moss: 0.5 });
    for (let i = 0; i < 13; i++) { const q = -1 + i / 6; if (Math.abs(Math.abs(q) - 0.46) < 0.1) continue; k.paint.vine([x + q * s * 1.04, y + 2.24 * s, z + 0.78 * s], [q * 0.3, 1], k.rng.range(1.0, 3.6), TURF, i % 3 ? undefined : '#ff9a5a'); }
    for (let i = 0; i < 3; i++) k.air.mist(x + (i - 1) * 2.4, y - 8 - i, z + s * 1.5, 2.2, 0.6); }
  // lanterns the gardeners hang out: they still come, at night, whoever they are
  for (const [x, z, h] of [[-28.2, 20.6, 1.3], [27.4, 22.6, 1.3]] as const) { const y = ground(x, z); k.paint.lantern([x, y, z], h); k.air.light(x, y + h * 0.7, z, h * 1.3, '#ffbe62', 0.8); }
}
