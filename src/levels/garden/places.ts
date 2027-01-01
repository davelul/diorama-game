/** Where the newer things of the garden stand. Plain numbers, read by the builders, by the planting (which keeps off) and by the island (which puts light on them). */
import { ground } from './land';

/** five red gates up the hill, each smaller than the one before, .7 apart. yaw: the row climbs to the right, so that from in front one sees all five */
export const GATE_ROW = { x: 2, z: -21.8, yaw: -0.72 };
export const GATES5 = Array.from({ length: 5 }, (_, i) => { const d = 1.5 - i * 0.78, x = GATE_ROW.x + Math.sin(GATE_ROW.yaw) * d, z = GATE_ROW.z + Math.cos(GATE_ROW.yaw) * d, k = 1 - i * 0.115; return { x, z, y: ground(x, z), h: 3.4 * k, w: 2.3 * k }; });
export const FOXES = { x: 24.3, z: -5.5 }, SPIRIT = { x: 9, z: -24.2 }, HARE = { x: 18, z: 17.6 }, LOTUS = { x: -9, z: 20.5 }, STAR = { x: 26, z: 0.4 }, BELLPINE = { x: -0.5, z: -13.6 }, SLEEPER = { x: -2, z: 24.8 };
/** by the pond, with nothing in front of it */
export const BENCH = { x: -3.5, z: 19.5, yaw: -1.35 };
/** the foot of the borrowed mountain, far behind the hill */
export const PEAKS: [number, number, number] = [-27, -9.5, -92];
/** nothing may grow here: x, z, radius */
export const CLEAR: [number, number, number][] = [[2, -21.8, 2.5], [0.4, -19.9, 1.7], [9, -24.2, 1.4], [18, 17.6, 1.9], [-0.5, -13.6, 1.6], [-2, 24.8, 2.1], [-2.0, 26.4, 1.4], [-7.6, -22.4, 1.6], [BENCH.x, BENCH.z, 1.7], [-4.6, 20.1, 1.4],
  // two glades in the bamboo, both open to the lower left, because that is where you stand: the foxes at the back of one, the star in the other
  [24.2, -5.4, 2.0], [23.4, -3.9, 2.1], [22.6, -2.4, 2.1], [22.0, -1.0, 1.9], [26, 0.4, 1.35], [25.2, 1.8, 1.6], [24.5, 3.2, 1.6], [23.9, 4.4, 1.4]];
export const open = (x: number, z: number, pad = 0): boolean => CLEAR.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + pad);
