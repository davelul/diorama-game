/** Small stories on the pavements. Everything here is off the road and off the plots. */
import { ball, bird, cart, clutter, crate, cyl, flock, sack, tube, type Batch, type V3 } from '@/kit';
import {  pavement } from './plan';
import { umbrella } from './parts';

const g = (x: number, z: number, y = 0): V3 => [x, pavement(x, z) + y, z];
export function life(b: Batch): void {
  // a young fox that has been told to wait, and has made arrangements
  b.at(g(13.4, 9.7), -0.7, () => { const c = '#ff9a4a', w = '#fff1dc'; b.add(ball(0.17, 12, 0.92).warp((p) => { p[2] *= 1.7; p[1] += p[2] < 0 ? 0 : p[2] * 0.12; }).smooth(), 'felt', { at: [0, 0.34, 0], color: c }); b.add(ball(0.12, 10, 1.1), 'felt', { at: [0, 0.4, 0.25], color: w });
    b.at([0, 0.62, 0.34], 0, () => { b.add(ball(0.155, 12, 0.88).warp((p) => { if (p[2] > 0) { const t = p[2] / 0.155; p[0] *= 1 - 0.3 * t * t; p[1] = p[1] * (1 - 0.45 * t * t) - 0.03 * t; p[2] *= 1 + 0.5 * t; } }).smooth(60), 'felt', { color: c }); b.add(ball(0.026, 7), 'lacquer', { at: [0, -0.03, 0.235], color: '#2a1c34' }); for (const s of [-1, 1]) { b.add(cyl(0.065, 0.004, 0.2, 5).scale(1, 1, 0.5), 'felt', { at: [s * 0.09, 0.09, -0.02], rot: [0, 0, -s * 0.22], color: c }); b.add(cyl(0.035, 0.003, 0.12, 5).scale(1, 1, 0.5), 'felt', { at: [s * 0.09, 0.11, 0.012], rot: [0, 0, -s * 0.22], color: '#5a2c4a' }); b.add(ball(0.022, 6, 1.4), 'lacquer', { at: [s * 0.068, 0.02, 0.135], color: '#2a1c34' }); b.add(ball(0.06, 7, 0.7), 'felt', { at: [s * 0.075, -0.05, 0.1], color: w }); } });
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) b.add(cyl(0.042, 0.036, 0.24, 7), 'felt', { at: [s * 0.09, 0, z], color: '#5a2c4a' }); for (const s of [-1, 1]) b.add(tube([[s * 0.04, 0.38, -0.26], [s * 0.2, 0.46, -0.5], [s * 0.26, 0.72, -0.58], [s * 0.2, 0.9, -0.5]], (t) => 0.03 + 0.085 * Math.sin(Math.pow(t, 0.85) * 3.0), { around: 8, seg: 12 }), 'felt', { color: c }); for (const s of [-1, 1]) b.add(ball(0.05, 7, 1.3), 'felt', { at: [s * 0.2, 0.9, -0.5], color: w }); b.add(tube([[-0.11, 0.5, 0.3], [0, 0.47, 0.38], [0.11, 0.5, 0.3]], 0.025, { around: 5, seg: 6 }), 'silk', { color: '#3f8fe0' }); b.at([0.02, 0.5, 0.55], [0.12, 0, -0.18], () => umbrella(b, '#3f8fe0', { r: 0.5, h: 0.62, drip: true })); });
  // work that has been put off until it clears up
  cart(b, { at: g(24.4, -17.6), rot: 0.5, load: 'barrels' }); crate(b, { at: g(-6.7, -5.4), rot: 0.2, fill: 'fish', open: true }); crate(b, { at: g(-6.0, -5.7), rot: -0.3 }); crate(b, { at: g(16.6, -5.9), rot: 0.15, fill: 'cabbage', open: true }); crate(b, { at: g(15.9, -5.95), rot: 0.4 }); sack(b, { at: g(15.2, -5.8), rot: 0.8 }); clutter(b, { at: g(-15.4, 4.2), kind: 'quay', r: 0.7 }); clutter(b, { at: g(26.2, 11.4), kind: 'quay', r: 0.8 });
  // birds that have seen worse
  for (const [x, z, y, k] of [[-3.98, 11.82, 1.43, 'gull'], [-15.02, 16.18, 1.43, 'gull'], [25.0, 10.0, 0.0, 'pigeon'], [24.5, 10.6, 0, 'pigeon'], [25.5, 10.7, 0, 'pigeon']] as [number, number, number, 'gull' | 'pigeon'][]) bird(b, { at: g(x, z, y), rot: x * 7, kind: k, look: z }); flock(b, { at: [-11, 7.6, 1], kind: 'gull', n: 4, r: 6.5, dy: 0.9, speed: 0.8, scale: 0.75 });
}
