/** How the Cinders hang in the sky: a mountain burnt out from within, upside down. One great tooth of basalt right of the middle, a lesser one before it, and between them the edge is almost bare. */
import type { IslandOpts, Peak } from '@/kit/island';
import { quiet, sculpt, under } from '../kit/isle';
import { CREEKS, HALF } from './land';

const PEAKS: Peak[] = [{ x: 15, z: 24, h: 47, r: 30 }, { x: -30, z: 27, h: 27, r: 18 }, { x: 34, z: -24, h: 24, r: 17 }, { x: -34, z: -30, h: 20, r: 14 }];
const VEINS: [number, number][] = [[20, HALF], [-27, HALF], [HALF, 12], [-HALF, -16]];
export const ROOT: IslandOpts = {
  base: -5.5, depth: 42, look: 'basalt', crystal: 'ember', turf: false, trees: 'snag', tones: ['#fff0a8', '#ff8a2c', '#c8301c'],
  falls: CREEKS.map((c) => { const [x, z] = c.pts[c.pts.length - 1]; return { x, z, width: c.half * 2.3, flow: 0.5, speed: 0.4 }; }),
  outcrops: [{ x: -8, z: HALF, w: 15, out: 5.6, drop: 0.4, spire: 5, lean: 1 }, { x: 12, z: HALF, w: 10, out: 4, drop: 0.5, crystal: 2.8 }, { x: -50, z: HALF, w: 9, out: 3.4, drop: 0.5, crystal: 2.2 }, { x: 48, z: HALF, w: 11, out: 4.6, drop: 0.3, arch: 5, lean: -1 }, { x: HALF, z: 30, w: 14, out: 5.6, drop: 0.4, spire: 6.4, lean: 1 }, { x: HALF, z: -28, w: 12, out: 4.8, drop: 0.4, crystal: 3.4 }, { x: HALF, z: -46, w: 9, out: 3.6, drop: 0.5, spire: 5 }, { x: 24, z: -HALF, w: 15, out: 6, drop: 0.4, spire: 8, lean: -1 }, { x: -2, z: -HALF, w: 12, out: 4.4, drop: 0.3, crystal: 4 }, { x: -30, z: -HALF, w: 14, out: 5.6, drop: 0.5, spire: 7, lean: 1 }, { x: -HALF, z: -38, w: 12, out: 4.8, drop: 0.4, crystal: 3 }, { x: -HALF, z: 6, w: 14, out: 5.6, drop: 0.4, spire: 5.6, lean: -1 }, { x: -HALF, z: 38, w: 10, out: 4, drop: 0.5, arch: 4.6 }],
  peaks: under(PEAKS, 'embers'), veins: VEINS,
  islets: [{ x: 74, y: -7, z: 44, r: 7, kind: 'bare', crystal: true }, { x: -74, y: -5, z: -12, r: 8, kind: 'arch', chain: true }, { x: -62, y: -13, z: 76, r: 5.4, kind: 'twin', crystal: true }],
  dress: (k) => { sculpt(k, 0.58, [{ x: 16, z: 54, r: 32, k: 1.85 }, { x: -28, z: 54, r: 17, k: 1.5 }, { x: 54, z: -20, r: 26, k: 1.5 }, { x: -54, z: -32, r: 20, k: 1.4 }, { x: 18, z: -54, r: 22, k: 1.5 }], VEINS); quiet(k, 0.74, 0.5); },
};
