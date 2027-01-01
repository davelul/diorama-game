/**
 * The island under the oasis. Pure numbers and no renderer, like land.ts (see kit/island).
 * The composition: the carved mountain stands at the back left and its root goes straight down under it; the well leaves over a bite in the front edge, and where the dunes reach the edge they leave too, in threads of sand.
 * Behind the mountain lies the islet where the sky caravans tie up.
 */
import type { V3 } from '@/kit';
import { CRYSTAL_HUES, type CrystalHue } from '@/kit/island/crystal';
import type { IslandKit, IslandOpts } from '@/kit/island';
import { ROCK_LOOKS } from '@/kit/island/rock';
import type { Fall } from '@/kit/island/spill';
import { noise2, smooth } from '@/core/math';
import { seam } from '../temple/seam';
import { MOUTHS, ground, pool, roads, rock } from './land';

export const TURF: [string, string] = ['#b0935a', '#eec98a'], BLOOM = '#ff8a7a';
/** the islet the gangway points at: middle, height of its top, radius */
export const QUAY = { x: -24.5, y: 14, z: -34, r: 3.4 };
/** rose quartz. If the kit has no rose, the dusk of the same family */
export const QUARTZ = ('rose' in CRYSTAL_HUES ? 'rose' : 'dusk') as CrystalHue;
export const ISLE: IslandOpts = {
  look: { ...ROCK_LOOKS.sand, moss: '#c2935a', moss2: '#e9c284' }, crystal: QUARTZ, turf: TURF, bloom: BLOOM, depth: 36, tones: ['#d6fff0', '#62e0cf', '#22adc2'],
  grown: (x, z) => smooth(7.5, 5.5, ground(x, z)) * smooth(0.40, 0.60, noise2(x * 0.16 + 4, z * 0.16 + 9) + (z > 10 && x < 0 ? 0.25 : 0)),
  peaks: [{ x: -11, z: -4, h: 36, r: 20 }, { x: 13, z: 3, h: 24, r: 14 }, { x: 21, z: -13, h: 16, r: 10 }, { x: -20, z: 12, h: 17, r: 9 }],
  bays: [{ x: -12.2, z: 31.6, r: 7.0 }, { x: -35.2, z: -31.2, r: 11.2 }, { x: -24.0, z: -31.8, r: 6.8 }, { x: -13.5, z: -31.4, r: 6.6 }, { x: -35.4, z: -18.6, r: 6.2 }],
  outcrops: [
    // the front: a broad shelf on either side of the fall, and the long tongue of the dunes
    { x: -24.6, z: 26, w: 10.5, out: 5.6, drop: 0.3, turf: true, lean: 1, lantern: 1.5 }, { x: -2.4, z: 26, w: 8.5, out: 4.4, drop: 0.5, turf: true, lean: -1 }, { x: 8.6, z: 26, w: 11, out: 6.6, drop: 0.35, turf: false, lean: 1, depth: 4.6 }, { x: 19.5, z: 26, w: 8, out: 3.2, drop: 0.9, turf: true }, { x: 27, z: 26, w: 9, out: 5.0, drop: 0.5, turf: true, lean: -1 },
    // the right: where the caravans look out
    { x: 30, z: 18.5, w: 9, out: 5.4, drop: 0.5, turf: true, lean: 1, tree: 2.8 }, { x: 30, z: 8.8, w: 9, out: 6.8, drop: 0.4, turf: false, lean: -1, arch: 4.6, depth: 4.2 }, { x: 30, z: -1.5, w: 8, out: 3.0, drop: 1.2, lean: 1 }, { x: 30, z: -11.5, w: 9, out: 5.8, drop: 0.6, turf: true, spire: 4.2 }, { x: 30, z: -21, w: 8, out: 4.0, drop: 0.5, lean: -1, crystal: 2.6 },
    // the left: garden terraces
    { x: -30, z: 18, w: 10, out: 5.6, drop: 0.4, turf: true, lean: 1, tree: 2.8 }, { x: -30, z: 7.5, w: 9, out: 4.4, drop: 0.9, turf: true, lean: -1 }, { x: -30, z: -2.5, w: 9, out: 5.8, drop: 0.5, turf: true, crystal: 2.2 }, { x: -30, z: -11, w: 6, out: 3.0, drop: 1.4, spire: 3.4, turf: false },
    // behind: the gate the first of them came through
    { x: -3, z: -26, w: 8, out: 4.4, drop: 0.5, turf: true, tree: 2.6 }, { x: 7.5, z: -26, w: 11, out: 6.4, drop: 0.3, turf: false, arch: 5.6, lean: 1 }, { x: 19, z: -26, w: 9, out: 4.6, drop: 0.5, spire: 4.8, turf: false }, { x: 28, z: -26, w: 7, out: 4.2, drop: 0.4, turf: true },
  ],
  falls: [{ x: -12.0, z: 24.5, width: 6.6, flow: 1.1 }, { x: -6.6, z: 25.5, width: 1.1 }],
  veins: [[-30, 3], [30, 5], [12, 26], [-18, 26]],
  islets: [
    { x: QUAY.x, y: QUAY.y, z: QUAY.z, r: QUAY.r, lantern: true, bob: 0.05, depth: 6.4, tree: 1 }, { x: 42, y: -3, z: -8, r: 4.6, kind: 'twin', tree: 2, crystal: true, lantern: true }, { x: -41, y: -4.5, z: 3, r: 4.2, tree: 1, crystal: true, chain: true }, { x: 13, y: 3.5, z: -46, r: 6, kind: 'arch', crystal: true },
    { x: 20, y: -13, z: 39, r: 3.6, kind: 'arch' }, { x: -24, y: -15, z: 39, r: 3.4, kind: 'bare' }, { x: 53, y: -16, z: 15, r: 5.0, tree: 1, lantern: true }, { x: -53, y: -17, z: -18, r: 5.4, tree: 2, kind: 'twin' },
  ],
};
/** sand that runs over the edge: the same falling sheet as the water, in the colours of the dunes (its own `Spill`) */
export const SANDFALLS: Fall[] = ([[15.0, 26, 0, 1, 2.6, 12], [3.4, 26, 0, 1, 1.5, 9], [30, -4.2, 1, 0, 2.2, 11], [30, 14.2, 1, 0, 1.6, 9], [14.4, -26, 0, -1, 3.0, 12], [-30, 12.6, -1, 0, 1.7, 9]] as const).map(([x, z, nx, nz, width, drop]) => { const y = ground(x - nx * 0.5, z - nz * 0.5) + 0.03; return { x: x + nx * 0.35, y, z: z + nz * 0.35, nx, nz, width, bottomY: y - drop, speed: 0.7, flow: 0.95, lead: 1.1 }; });

/** the rose quartz: [x, z, length, lean, how many, how thick]. It stands behind the star tower; the seam it belongs to shows in the mountain and comes out again among the bones */
export const QUARTZES: [number, number, number, V3, number, number?][] = [
  [11, -22.8, 3.3, [0.05, 1, 0.28], 9, 0.2], [-13.6, -19.6, 3.4, [0.2, 1, 0.35], 7], [-19.4, -19.0, 2.2, [-0.25, 1, 0.35], 5], [-28.2, -13.6, 2.6, [-0.1, 1, 0.3], 6], [-9.2, -17.6, 1.5, [0.5, 1, 0.5], 5], [28.4, -23.8, 2.2, [-0.15, 1, 0.3], 6], [28.9, -12.4, 1.5, [-0.25, 1, 0.2], 5], [-3.1, -23.6, 1.3, [0.3, 1, 0.2], 5], [-28.9, -0.6, 1.3, [0.25, 1, 0.2], 4],
];
/** `top` = how high the rock or sand that is really drawn stands at a place (art.ts asks the meshes): the mountain is carved, and `ground` only knows its idea of it */
export function grow(k: IslandKit, top: (x: number, z: number) => number): void {
  const R = k.rng.fork('roots'), up = (x: number, z: number, len: number, lean: V3 = [0, 1, 0], n = 6, thick = 0.17): void => {
    // the foot: as low as the lowest point under it, and then a good deal further in, so that no facet ever shows its underside
    const r = len * thick, y = Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => top(x + a * 0.9, z + b * 0.9))), sink = Math.min(0.8, 0.42 + len * 0.1); k.crystals.cluster({ at: [x, y - sink, z], dir: lean, r, len: len + sink * 0.8, n, spread: 0.55 }); k.air.halo(x, y + len * 0.45, z, len * 1.1, k.glow, 0.7);
    // it broke the ground when it grew: shards standing round it, dark at the foot
    const m = 5 + Math.round(len * 1.6); for (let i = 0; i < m; i++) { const a = (i / m) * 6.2832 + R.range(-0.3, 0.3), q = r * R.range(1.15, 1.9) + 0.12, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q, Y = top(X, Z); if (Math.abs(Y - y) > 1.1) continue; const s = R.range(0.17, 0.34) * (0.6 + 0.2 * len); k.rocks.spire({ x: X, z: Z, foot: Y - s * 0.5, r: s * 0.8, h: s * R.range(1.7, 2.9), lean: [Math.sin(a) * s * 0.7, Math.cos(a) * s * 0.7], moss: 0, sides: 5 }); }
  };
  for (const q of QUARTZES) up(...q);
  // the desert does not stop at the edge either: drifts of sand lie over it, with dry grass in their lee, and the bare shelves crack
  seam(k, { hx: 30, hz: 26, ground, free: (x, z) => pool(x, z) > 1.12 && rock(x, z) < -0.6 && ground(x, z) < 4 && !roads.some((r) => r.nearest(x, z).d < 2) && !MOUTHS.some((m) => Math.hypot(m.at[0] - x, m.at[1] - z) < 4.2), pads: [['#d79c5c', '#f6d298'], ['#cf9458', '#eec184'], ['#dda766', '#fbdfae']], short: ['#9a8444', '#e2c774'], long: ['#8f8a4a', '#d9cd80'], puff: 1.5, grass: 0.55, outcrops: ISLE.outcrops!, on: (_x, z) => z > -22, crack: '#8a4f40' });
  for (const [x, z, h] of [[-28.3, 21.0, 1.3], [28.6, 10.6, 1.25]] as const) { const y = ground(x, z); k.paint.lantern([x, y, z], h); k.air.light(x, y + h * 0.7, z, h * 1.3, '#ffbe62', 0.8); }
}
