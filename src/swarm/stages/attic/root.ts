/** How the Night Palace hangs in the sky: as if somebody had built that side too. One long point straight under the middle, four lesser ones in measured places round it, like a chandelier; white marble, with starlight running over the edge. */
import type { IslandOpts } from '@/kit/island';
import { quiet, sculpt, under } from '../kit/isle';
import { HALF } from './land';
import { COLS } from './palace';
import { takeFalls } from './starfall';

/** white marble, violet where the sun does not get to */
const LOOK = { top: '#eeeaf6', mid: '#a49cc8', low: '#4c4690', band: '#8a80b4', moss: '#cfc4e8', moss2: '#ffe9b0' };
const VEINS: [number, number][] = [[-35, HALF], [24, HALF], [HALF, 6], [-HALF, 6]];
export const ROOT: IslandOpts = {
  base: -5.5, depth: 42, look: LOOK, crystal: 'dusk', turf: false, tones: ['#fffef0', '#ffe28a', '#e8a8ff'], falls: [{ x: -14, z: HALF, width: 5, flow: 0.5, speed: 0.4 }, { x: HALF, z: 36, width: 4, flow: 0.5, speed: 0.4 }],
  outcrops: [...COLS.map(([s, z, left], i) => ({ x: s * HALF, z, w: left > 0.7 ? 8.5 : 7, out: left > 0.7 ? 4.8 : 4, drop: 0.25, lean: i % 2 ? 1 : -1 })), { x: -50, z: -HALF, w: 15, out: 11, drop: 0.3, lean: -1 }, { x: 49, z: -HALF, w: 14, out: 10.5, drop: 0.3, lean: 1 }, { x: 0, z: -HALF, w: 21, out: 6.4, drop: 0.3 }, { x: -26, z: -HALF, w: 16, out: 5.6, drop: 0.3, lean: 1 }, { x: 26, z: -HALF, w: 16, out: 5.6, drop: 0.3, lean: -1 }, { x: -42, z: HALF, w: 12, out: 4.4, drop: 0.4, crystal: 2.6, lean: 1 }, { x: 13, z: HALF, w: 10, out: 4, drop: 0.5, crystal: 2 }, { x: 37, z: HALF, w: 11, out: 4.6, drop: 0.4, crystal: 3, lean: -1 }],
  peaks: under([{ x: 0, z: 20, h: 47, r: 25 }, { x: -30, z: 26, h: 29, r: 15 }, { x: 30, z: 26, h: 29, r: 15 }, { x: -28, z: -24, h: 25, r: 15 }, { x: 28, z: -24, h: 25, r: 15 }], 'marble'), veins: VEINS,
  islets: [{ x: 76, y: -4, z: -30, r: 7.5, kind: 'arch', lantern: true }, { x: -77, y: -6, z: 6, r: 6.5, tower: 6, roof: '#4a62d6', lantern: true }, { x: 66, y: -11, z: 74, r: 5.2, kind: 'twin' }, { x: -58, y: -9, z: 78, r: 6, kind: 'bare', crystal: true }],
  dress: (k) => { takeFalls(k); sculpt(k, 0.55, [{ x: 0, z: 54, r: 21, k: 1.9 }, { x: -30, z: 54, r: 12, k: 1.5 }, { x: 30, z: 54, r: 12, k: 1.5 }, { x: 54, z: 0, r: 20, k: 1.5 }, { x: -54, z: 0, r: 20, k: 1.5 }, { x: 0, z: -54, r: 20, k: 1.5 }, { x: 54, z: 54, r: 17, k: 0.42 }, { x: -54, z: 54, r: 17, k: 0.42 }], VEINS); quiet(k); },
};
