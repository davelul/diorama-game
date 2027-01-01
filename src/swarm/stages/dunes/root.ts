/** How the Singing Sands hang in the sky: like the lower half of an hourglass that has nearly run out. Wide and shallow all round, and in the middle one long thin foot; the sand runs over the edge in three places and never runs out. */
import type { IslandOpts } from '@/kit/island';
import { GOLD, quiet, sculpt, under } from '../kit/isle';
import { HALF } from './land';

const VEINS: [number, number][] = [[30, 60], [-46, 60], [60, 24], [-60, 14]];
export const ROOT: IslandOpts = {
  base: -5.5, depth: 44, look: 'sand', crystal: GOLD, turf: ['#9aa84e', '#e4cf74'], bloom: '#ff8a7a', tones: ['#f8e2b6', '#ecca92', '#d8a878'], falls: [{ x: -8, z: 60, width: 6.5, flow: 0.7, speed: 0.9 }, { x: 60, z: -17, width: 5, flow: 0.6, speed: 0.9 }, { x: -60, z: -24, width: 4.5, flow: 0.6, speed: 0.9 }],
  outcrops: [{ x: -34, z: 60, w: 16, out: 6.4, drop: 0.2, tree: 3.4, lean: 1 }, { x: 14, z: 60, w: 10, out: 4, drop: 0.5, lean: -1, lantern: 1.8 }, { x: 40, z: 60, w: 14, out: 5.6, drop: 0.2, arch: 5.4, lean: -1 }, { x: 60, z: 36, w: 9, out: 3.2, drop: 0.6 }, { x: 60, z: 12, w: 14, out: 5.6, drop: 0.4, crystal: 3.2, lean: 1 }, { x: 60, z: -38, w: 11, out: 4.4, drop: 0.4, spire: 5.4, lean: -1 }, { x: 34, z: -60, w: 14, out: 5.4, drop: 0.5, spire: 7, lean: 1 }, { x: 4, z: -60, w: 11, out: 4, drop: 0.4, crystal: 3.6 }, { x: -24, z: -60, w: 13, out: 5.6, drop: 0.4, arch: 6, lean: -1 }, { x: -60, z: -44, w: 10, out: 4.2, drop: 0.5, spire: 6 }, { x: -60, z: 0, w: 15, out: 6, drop: 0.4, lean: 1, tree: 3 }, { x: -60, z: 26, w: 9, out: 3.4, drop: 0.4, crystal: 2.4 }],
  peaks: under([{ x: -4, z: 21, h: 50, r: 27 }, { x: 15, z: 26, h: 29, r: 17 }, { x: -25, z: 20, h: 26, r: 16 }, { x: 4, z: -22, h: 24, r: 19 }], 'sand'), veins: VEINS,
  islets: [{ x: HALF + 11, y: -4, z: -30, r: 5.4, tower: 5, roof: '#3f86b4', chain: true }, { x: -HALF - 11, y: -5, z: 30, r: 4.6, tree: 2, lantern: true, chain: true }, { x: 22, y: -14, z: HALF + 13, r: 4.6, kind: 'arch' }, { x: -HALF - 23, y: -14, z: -20, r: 6.6, kind: 'twin', tower: 5.5, roof: '#c8643c' }, { x: -4, y: -6, z: -HALF - 15, r: 6, tower: 7, roof: '#3f86b4', fall: true }, { x: HALF + 23, y: -17, z: 30, r: 5.4, crystal: true, tree: 1 }],
  dress: (k) => { sculpt(k, 0.52, [{ x: -4, z: 54, r: 34, k: 1.15 }, { x: -4, z: 54, r: 19, k: 1.9 }, { x: 54, z: -6, r: 18, k: 0.9 }, { x: -54, z: -10, r: 20, k: 0.95 }, { x: 4, z: -54, r: 20, k: 1.3 }], VEINS); quiet(k, 0.74, 0.55); },
};
