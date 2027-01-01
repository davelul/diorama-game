/** Somebody cut a camel out of the living rock, as large as a house and very pleased with itself. It knelt down when the last caravan did, and has waited since, with moss in its joints. */
import { Batch, ball, lathe, ring, tube, type V3 } from '@/kit';
import { noise2, smooth } from '@/core/math';
import { cap, egg, skin, smaxd, smin, type Sdf } from '@/levels/oasis/sdf';
import { script } from '../kit/runes';
import { CAMEL, height } from './land';

const STONE = '#dcb48c';
const camelF: Sdf = (x0, y, z) => {
  const x = Math.abs(x0); let d = egg(x, y, z, [0, 1.25, -0.5], [1.75, 1.55, 2.75]); d = smin(d, egg(x, y, z, [0, 3.05, -0.75], [0.95, 1.35, 1.15]), 0.9); d = smin(d, egg(x, y, z, [0, 1.35, 1.75], [1.2, 1.25, 1.2]), 0.7);          // barrel, hump, chest
  d = smin(d, cap(x, y, z, [0, 1.35, 2.3], [0, 1.15, 3.5], 0.80, 0.62), 0.5); d = smin(d, cap(x, y, z, [0, 1.15, 3.5], [0, 2.6, 4.25], 0.62, 0.50), 0.35); d = smin(d, cap(x, y, z, [0, 2.6, 4.25], [0, 4.05, 4.15], 0.50, 0.44), 0.35); // the neck: down, and up again
  d = smin(d, egg(x, y, z, [0, 4.35, 4.45], [0.56, 0.56, 0.76]), 0.3); d = smin(d, egg(x, y, z, [0, 4.12, 5.35], [0.40, 0.40, 0.72]), 0.3); d = smin(d, egg(x, y, z, [0, 3.90, 5.72], [0.40, 0.25, 0.32]), 0.14);                          // head, muzzle, lip
  d = smin(d, egg(x, y, z, [0.34, 4.64, 4.82], [0.20, 0.17, 0.30]), 0.12); d = smaxd(d, -egg(x, y, z, [0.17, 4.28, 5.98], [0.07, 0.05, 0.14]), 0.05); d = smaxd(d, -egg(x, y, z, [0, 3.99, 6.0], [0.34, 0.035, 0.32]), 0.04); d = smin(d, cap(x, y, z, [0.36, 4.72, 4.10], [0.62, 5.05, 3.88], 0.16, 0.07), 0.12);
  d = smin(d, cap(x, y, z, [1.15, 0.9, 1.5], [1.35, 0.45, 2.75], 0.58, 0.46), 0.3); d = smin(d, cap(x, y, z, [1.35, 0.32, 2.85], [1.2, 0.22, 1.35], 0.36, 0.30), 0.14);                                                                    // forelegs, folded under
  d = smin(d, egg(x, y, z, [1.45, 0.95, -1.75], [0.80, 1.10, 1.35]), 0.4); d = smin(d, cap(x, y, z, [1.75, 0.42, -0.9], [1.65, 0.26, -2.9], 0.42, 0.30), 0.18); d = smin(d, cap(x, y, z, [0, 1.6, -3.1], [0, 0.6, -3.6], 0.20, 0.16), 0.2);      // hind legs, tail
  return Math.max(d, -y - 0.5);
};
export function kneeling(b: Batch): void {
  const y = height(CAMEL.x, CAMEL.z), cut = (z: number, y1: number): number => Math.min(Math.abs(((z + 0.28 * y1 + 20) % 1.55) - 0.775), Math.abs(((y1 + 0.18 * z + 20) % 1.28) - 0.64) + 0.02);
  b.at([CAMEL.x, y - 0.12, CAMEL.z], [0.03, CAMEL.rot, -0.05], () => {
    b.add(skin(camelF, [-3.0, -0.45, -4.2], [3.0, 5.5, 6.4], 0.125).paint((x, y1, z) => {
      // courses of stone still show, and in every joint something green has found water
      const c = cut(z, y1), n = noise2(x * 1.3 + z * 0.7, y1 * 1.3 + 3), joint = smooth(0.10, 0.04, c), moss = joint * smooth(0.36, 0.56, n) + smooth(0.66, 0.74, noise2(x * 0.9 + 9, z * 0.9 + y1 * 0.3)) * smooth(0.2, 1.4, y1), d = 0.86 + 0.16 * smooth(0, 2.2, y1) + (n - 0.5) * 0.06 - 0.16 * joint, m = Math.min(1, moss); return [d * (1 - 0.46 * m), d * (1 + 0.02 * m), d * (1 - 0.34 * m)]; }), 'sandstone', { color: STONE, jitter: 0, top: 'none' });
    // the saddle was gilded once. The signs on it still are
    for (const z of [0.52, -1.95]) b.add(tube(Array.from({ length: 21 }, (_, k): V3 => { const a = -1.75 + (k / 20) * 3.5; let r = 4.5; for (let q = 0; q < 50; q++) { const e = camelF(Math.sin(a) * r, 1.2 + Math.cos(a) * r, z); if (e < 0.03) break; r -= Math.max(0.02, e * 0.7); } return [Math.sin(a) * r, 1.2 + Math.cos(a) * r, z]; }), 0.13, { around: 7, seg: 30 }), 'gold', { color: '#e8b352', top: 'none' });
    for (const s of [-1, 1]) b.at([s * 1.70, 1.75, -0.72], [0, s * 1.5708, 0], () => b.at([0, 0, 0], [-0.24, 0, 0], () => script(b, 3, 0.62, 0.72, s > 0 ? 1 : 4, { surface: 'glow.always', color: '#ffe08a', w: 0.16, deep: 0.16 })));
    b.add(ring(0.66, 0.12, 24, 7), 'gold', { at: [0, 2.72, 4.24], rot: [0.05, 0, 0], color: '#e8b352', top: 'none' }); b.add(lathe([[0, -0.34], [0.20, -0.26], [0.26, 0], [0.16, 0.22], [0, 0.26]], 10), 'gold', { at: [0, 2.28, 4.86], color: '#f0c05c', top: 'none' });
    for (const s of [-1, 1]) b.add(tube([[s * 0.50, 4.52, 4.86], [s * 0.53, 4.44, 5.02], [s * 0.44, 4.50, 5.20]], 0.045, { around: 5 }), 'lacquer', { color: '#5a3a34', top: 'none' });       // eyes shut: it is not asleep, it is enjoying itself
    // what the wind has laid against it, and two stones it has lost
    b.add(ball(1, 12, 0.42).scale(2.2, 0.55, 1.1), 'sand', { at: [-2.1, 0.05, 0.9], rot: [0, 0.5, 0], color: '#eac694', top: 'none' });
    b.light([1.9, 2.4, 1.8], { color: '#ffd45c', intensity: 15, radius: 10, night: 0.85, flicker: 0.05, priority: 1.4 });
  });
}
