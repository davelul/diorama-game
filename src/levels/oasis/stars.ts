/** The shapes that turn up everywhere since the star fell: stars, moons, and lanterns made like stars. */
import { ball, extrude, tube, type Batch, type V2, type V3 } from '@/kit';

export const LAPIS = '#2b4bb0', GOLD = '#f0c560', SKY = '#48b6d8', ROSE = '#e0567e';
const T = 6.2832;
/** a star with n points between two radii, in the XY plane */
export const star = (n: number, R: number, r: number, a0 = 0): V2[] => Array.from({ length: n * 2 }, (_, i): V2 => { const a = a0 + (i / (n * 2)) * T, q = i % 2 ? r : R; return [-Math.sin(a) * q, Math.cos(a) * q]; });
/** a new moon lying on its back, horns up */
export function crescent(b: Batch, s: number, at: V3, rot: V3 | number = 0): void { const o: V2[] = [], n = 14, A = 2.35; for (let i = 0; i <= n; i++) { const a = -A + (2 * A * i) / n; o.push([Math.sin(a) * s, -Math.cos(a) * s]); } for (let i = n; i >= 0; i--) { const a = -A + (2 * A * i) / n, k = Math.pow(Math.cos((a / A) * 1.5708), 0.8); o.push([Math.sin(a) * s * (1 - 0.34 * k) * 0.99, -Math.cos(a) * s * (1 - 0.34 * k) + 0.02 * s]); } b.add(extrude(o, s * 0.24, { bevel: s * 0.03 }), 'gold', { at: [at[0], at[1] + s, at[2]], rot, color: GOLD, jitter: 0 }); }
/** a lantern shaped like a star: eight points of glass in a gold frame, hung from y = 0 */
export function starLamp(b: Batch, s: number, at: V3, drop = 0.3): void { b.at(at, () => { b.add(tube([[0, 0, 0], [0, -drop, 0]], 0.012, { around: 4 }), 'rope'); const c = -drop - s; for (const q of [0, 1]) b.add(extrude(star(4, s, s * 0.34, q * 0.7854), q ? s * 0.34 : s * 0.5, { bevel: s * 0.14 }), ['glow', { emissive: 1.1, night: 0.9, flicker: 0.05 }], { at: [0, c, 0], scale: q ? 0.72 : 1, color: '#ffd98a', jitter: 0 }); b.add(ball(s * 0.12, 7), 'gold', { at: [0, c + s, 0] }); b.add(ball(s * 0.1, 7), 'gold', { at: [0, c - s, 0] }); }); }

