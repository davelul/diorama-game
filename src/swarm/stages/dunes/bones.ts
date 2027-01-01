/** The wyrm that lay down here when the stars were still hung low, and what is left of it: ribs to walk between, a horned skull with a light in it that nobody has dared to put out. */
import { Batch, ball, lathe, stone, tube, type V3 } from '@/kit';
import { noise2, smooth } from '@/core/math';
import { cap, egg, skin, smaxd, smin, type Sdf } from '@/levels/oasis/sdf';
import { BONES, SKULL, height, ribAt, spine } from './land';

const BONE = '#f4e6c8', OLD = '#d9bf98';
export function skeleton(b: Batch): void {
  const R = b.rng;
  for (let i = 0; i < BONES.pairs; i++) for (const s of [-1, 1]) {
    const [x, z] = ribAt(i, s), [mx, mz] = spine((i - (BONES.pairs - 1) / 2) * BONES.gap, 0), y = height(x, z), k = Math.abs(i - 1.6) / 3, H = (5.1 - 2.1 * k) * (i === 3 && s > 0 ? 0.52 : 1), broken = i === 3 && s > 0, dx = (mx - x) / Math.hypot(mx - x, mz - z), dz = (mz - z) / Math.hypot(mx - x, mz - z), lean = 0.35 * (i - 2) * 0.4;
    // out of the sand, outwards, then over: the tips nearly meet
    const P = (t: number): V3 => { const q = broken ? t * 0.55 : t, inn = -0.55 * Math.sin(q * Math.PI * 0.9) * (1 - q) * 1.4 + 3.0 * q * q * q * (1 - 0.2 * k); return [x + dx * inn + Math.cos(BONES.rot) * lean * q, y - 0.5 + (H + 0.5) * Math.sin(q * Math.PI * 0.5) ** 0.85 + (broken ? -0.2 : 0), z + dz * inn + Math.sin(BONES.rot) * lean * q]; };
    b.add(tube(Array.from({ length: 9 }, (_, q) => P(q / 8)), (t) => (0.36 - 0.24 * t * (broken ? 0.4 : 1)) * (1 + 0.14 * Math.sin(t * 9 + i)), { around: 8, seg: 18 }).paint((_x, yy) => { const d = smooth(y + 0.1, y + 1.6, yy); return [0.86 + 0.14 * d, 0.80 + 0.20 * d, 0.72 + 0.28 * d]; }), 'bone', { color: BONE, jitter: 0.04 });
    if (broken) { const e = P(1); b.add(ball(0.17, 7), 'bone', { at: e, color: OLD }); const px = x + dx * 2.2 + 1.2, pz = z + dz * 1.1 - 3.4; void px; void pz; }
  }
  // the spine: under the sand where one walks, out of it at both ends
  const vert = (s: number, up: number, k: number): void => { const [x, z] = spine(s), [x2, z2] = spine(s + 0.1), a = Math.atan2(x2 - x, z2 - z); b.at([x, height(x, z) + up, z], [R.range(-0.08, 0.08), a, R.range(-0.10, 0.10)], () => { b.add(lathe([[0, -0.55 * k], [0.52 * k, -0.52 * k], [0.36 * k, 0], [0.52 * k, 0.52 * k], [0, 0.55 * k]], 12, { bevel: 0.05 }).rot(Math.PI / 2, 0, 0), 'bone', { color: BONE, jitter: 0.05 }); b.add(tube([[0, 0.25 * k, 0], [0, 0.85 * k, -0.18 * k], [0, 1.25 * k, -0.42 * k]], (t) => (0.24 - 0.14 * t) * k, { around: 6 }), 'bone', { color: BONE }); for (const q of [-1, 1]) b.add(tube([[q * 0.3 * k, 0.05 * k, 0], [q * 0.95 * k, -0.02 * k, -0.12 * k]], (t) => (0.18 - 0.09 * t) * k, { around: 6 }), 'bone', { color: BONE }); }); };
  for (let k = 0; k < 7; k++) vert(11.2 + k * 1.28 * (1 - 0.03 * k), 0.10 - 0.05 * Math.abs(k - 2), 0.98 - 0.105 * k); for (let k = 0; k < 3; k++) vert(-11.4 - k * 1.3, -0.16 - 0.05 * k, 0.95);
  // the skull: long, flat, amused
  const f: Sdf = (x0, y, z) => { const x = Math.abs(x0); let d = egg(x, y, z, [0, 1.15, -0.9], [1.36, 1.02, 1.32]); d = smin(d, egg(x, y, z, [0, 0.98, 1.2], [0.98, 0.62, 1.95]), 0.6); d = smin(d, egg(x, y, z, [0, 0.95, 2.7], [0.66, 0.50, 0.75]), 0.4);
    d = smin(d, cap(x, y, z, [0.62, 1.72, 0.55], [1.18, 1.42, -0.9], 0.24, 0.30), 0.25); d = smaxd(d, -egg(x, y, z, [0.98, 1.36, 0.42], [0.58, 0.46, 0.56]), 0.12); d = smaxd(d, -egg(x, y, z, [0.24, 1.42, 3.05], [0.15, 0.20, 0.30]), 0.08); d = smaxd(d, -egg(x, y, z, [1.12, 1.0, -1.35], [0.34, 0.42, 0.40]), 0.10);
    d = smin(d, cap(x, y, z, [1.10, 0.50, -1.35], [0.72, 0.20, 2.2], 0.24, 0.17), 0.10); d = smaxd(d, -egg(x, y, z, [0, 0.42, 0.9], [0.72, 0.36, 2.2]), 0.10); return d; };
  b.at([SKULL.x, height(SKULL.x, SKULL.z) - 0.18, SKULL.z], [-0.12, SKULL.rot - Math.PI / 2 + 0.55, 0.08], () => {
    b.add(skin(f, [-1.7, -0.3, -2.4], [1.7, 2.3, 3.6], 0.125).paint((x, y, z) => { const n = noise2(x * 1.4 + 5, z * 1.4) - 0.5, d = smooth(0.1, 1.1, y); return [0.86 + 0.14 * d + n * 0.05, 0.79 + 0.21 * d + n * 0.05, 0.70 + 0.30 * d]; }), 'bone', { color: BONE, jitter: 0 });
    for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) { const t = k / 6, z = 0.7 + t * 2.4, w = 0.92 - 0.42 * t * t; b.add(tube([[s * w, 0.62, z], [s * (w + 0.03), 0.36, z + 0.04], [s * (w - 0.05), 0.05 - 0.10 * (k % 2), z + 0.02]], (q) => 0.105 * (1 - 0.8 * q), { around: 6 }), 'bone', { color: '#fff6e2' }); } b.add(tube([[s * 0.42, 0.7, 3.2], [s * 0.46, 0.2, 3.42], [s * 0.42, -0.5, 3.36]], (q) => 0.17 * (1 - 0.75 * q), { around: 7 }), 'bone', { color: '#fff6e2' }); }
    // horns that go back and up, a row of spikes behind them, one on the nose
    for (const s of [-1, 1]) { b.add(tube([[s * 0.85, 1.75, -1.2], [s * 1.55, 2.35, -2.2], [s * 2.15, 3.15, -2.9], [s * 2.25, 4.25, -2.75]], (q) => 0.34 * (1 - 0.86 * q) * (1 + 0.09 * Math.sin(q * 26)), { around: 9, seg: 18 }), 'bone', { color: '#b98f66' }); b.add(tube([[s * 1.15, 1.35, -1.35], [s * 1.95, 1.45, -2.2], [s * 2.55, 1.85, -2.7]], (q) => 0.20 * (1 - 0.85 * q), { around: 7 }), 'bone', { color: '#b98f66' }); b.add(tube([[s * 0.92, 1.72, 0.30], [s * 1.18, 2.15, -0.15], [s * 1.30, 2.45, -0.75]], (q) => 0.17 * (1 - 0.8 * q), { around: 6 }), 'bone', { color: '#c9a274' }); }
    b.add(tube([[0, 1.28, 2.75], [0, 1.75, 2.72], [0, 2.20, 2.45]], (q) => 0.24 * (1 - 0.9 * q), { around: 8 }), 'bone', { color: '#b98f66' }); for (let k = 0; k < 4; k++) b.add(tube([[0, 2.05 - 0.05 * k, -0.5 - 0.5 * k], [0, 2.55 - 0.05 * k, -0.8 - 0.5 * k]], (q) => 0.15 * (1 - 0.9 * q), { around: 6 }), 'bone', { color: '#c9a274' });
    // what still burns behind its eyes
    for (const s of [-1, 1]) b.add(ball(0.30, 10), 'glow.always', { at: [s * 0.74, 1.36, 0.50], color: '#d2aaff', top: 'none' }); b.light([0, 1.5, 1.4], { color: '#b884ff', intensity: 20, radius: 11, night: 1, flicker: 0.2, priority: 1.6 });
  });
  for (let k = 0; k < 9; k++) { const [x, z] = spine(R.range(-9, 15), R.range(-1, 1) * 8.4), q = R.range(0.3, 0.6); if (Math.hypot(x - BONES.x, z - BONES.z) < 5) continue; b.add(stone(q, q * 0.5, q * 0.6, { rng: R, round: 0.35, cuts: 4 }), 'bone', { at: [x, height(x, z) + 0.02, z], rot: [R.range(-0.3, 0.3), R.next() * 6, R.range(-0.3, 0.3)], color: OLD }); }
}
