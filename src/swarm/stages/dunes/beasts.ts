/** Camels, modelled by hand (forward = +z). They were not asked whether they wanted to come. */
import { Batch, ball, box, lathe, log, ring, rope, sheet, tube, type V3 } from '@/kit';
import { lerp, noise2, smooth } from '@/core/math';
import { cap, egg, skin, smin, type Sdf } from '@/levels/oasis/sdf';
import { BEASTS, height } from './land';
import type { Carpets } from './cloth';
import { cushion } from './camp';

type Pose = 'sit' | 'stand';
const HAIR = ['#d8a86e', '#c08a54', '#e4c494', '#cc9860', '#b87e4c'], COL = ['#2f478c', '#b0423a', '#2f8a8a', '#d08038', '#8a2b3a', '#e6aa3e'];
function body(pose: Pose): { f: Sdf; yc: number } {
  const sit = pose === 'sit', yc = sit ? 0.50 : 1.36, L = (x: number, y: number, z: number, a: V3, m: V3, e: V3, r: number): number => Math.min(cap(x, y, z, a, m, r * 1.55, r), cap(x, y, z, m, e, r, r * 0.82)); const f: Sdf = (x0, y, z) => {
    const x = Math.abs(x0); let d = egg(x, y, z, [0, yc, 0], [0.37, 0.41, 0.84]); d = smin(d, egg(x, y, z, [0, yc - 0.02, 0.56], [0.29, 0.40, 0.36]), 0.18); d = smin(d, egg(x, y, z, [0, yc - 0.02, -0.60], [0.32, 0.36, 0.38]), 0.2); d = smin(d, cap(x, y, z, [0, yc + 0.28, -0.03], [0, yc + 0.66, -0.08], 0.30, 0.13), 0.36); d = smin(d, cap(x, y, z, [0, yc - 0.02, 0.74], [0, yc + 0.02, 0.98], 0.23, 0.18), 0.16);
    if (sit) { d = smin(d, L(x, y, z, [0.24, 0.42, 0.52], [0.27, 0.10, 0.86], [0.29, 0.07, 0.36], 0.078), 0.08); d = smin(d, egg(x, y, z, [0.29, 0.27, -0.46], [0.13, 0.25, 0.36]), 0.10); d = smin(d, cap(x, y, z, [0.31, 0.09, -0.78], [0.35, 0.07, -0.18], 0.075, 0.065), 0.06); }
    else { d = smin(d, L(x, y, z, [0.19, 1.16, 0.60], [0.18, 0.66, 0.64], [0.18, 0.12, 0.62], 0.075), 0.10); d = smin(d, egg(x, y, z, [0.18, 0.05, 0.67], [0.10, 0.07, 0.14]), 0.05); d = smin(d, egg(x, y, z, [0.18, 0.67, 0.65], [0.085, 0.09, 0.09]), 0.05); d = smin(d, L(x, y, z, [0.21, 1.12, -0.62], [0.20, 0.72, -0.54], [0.19, 0.12, -0.70], 0.078), 0.14); d = smin(d, egg(x, y, z, [0.19, 0.05, -0.66], [0.10, 0.07, 0.14]), 0.05); }
    d = smin(d, cap(x, y, z, [0, yc + 0.10, -0.92], [0, yc - (sit ? 0.22 : 0.42), -1.04], 0.045, 0.028), 0.08); return Math.max(d, -y - 0.02);
  }; return { f, yc };
}
const neck: Sdf = (x0, y, z) => { const x = Math.abs(x0); let d = cap(x, y, z, [0, 0.01, -0.10], [0, -0.09, 0.24], 0.165, 0.152); d = smin(d, cap(x, y, z, [0, -0.09, 0.24], [0, 0.12, 0.47], 0.152, 0.122), 0.10); d = smin(d, cap(x, y, z, [0, 0.12, 0.47], [0, 0.66, 0.56], 0.122, 0.098), 0.10); d = smin(d, egg(x, y, z, [0, 0.76, 0.63], [0.115, 0.115, 0.17]), 0.08); d = smin(d, cap(x, y, z, [0, 0.74, 0.72], [0, 0.66, 0.96], 0.088, 0.062), 0.07); d = smin(d, egg(x, y, z, [0, 0.655, 1.0], [0.068, 0.055, 0.07]), 0.03); d = smin(d, egg(x, y, z, [0.085, 0.80, 0.71], [0.035, 0.035, 0.045]), 0.03); d = smin(d, cap(x, y, z, [0.085, 0.85, 0.53], [0.125, 0.95, 0.48], 0.032, 0.014), 0.02); return smin(d, egg(x, y, z, [0, 0.87, 0.60], [0.06, 0.06, 0.09]), 0.06); };
export function beasts(b: Batch, rugs: Carpets): void {
  const B = { sit: body('sit'), stand: body('stand') }, shape = { sit: skin(B.sit.f, [-0.52, -0.06, -1.18], [0.52, B.sit.yc + 0.90, 1.26], 0.085), stand: skin(B.stand.f, [-0.52, -0.06, -1.18], [0.52, B.stand.yc + 0.90, 1.26], 0.085) }, heads = skin(neck, [-0.36, -0.36, -0.40], [0.36, 1.06, 1.14], 0.062);
  BEASTS.forEach((c, i) => {
    const calf = c.pose === 'calf', pose: Pose = c.pose === 'sit' ? 'sit' : 'stand', { f, yc } = B[pose], s = calf ? 0.8 : 1.42 + 0.06 * Math.sin(i * 4), y = height(c.x, c.z) - 0.02, hair = HAIR[i];
    b.at([c.x, y, c.z], c.rot, () => {
      b.add(shape[pose].clone().scale(s).paint((x, yy, z) => { const n = noise2((x / s) * 5 + i * 7, (yy / s) * 5 + (z / s) * 4) - 0.5, d = (yy / s > yc + 0.42 ? 0.80 : 1) * (1 + n * 0.14); return [d, d * 0.99, d * 0.97]; }), 'felt', { color: hair, jitter: 0 });
      if (!calf) {
        const drape = (a: number, z: number): V3 => { let t = 1.25; const sx = Math.sin(a), sy = Math.cos(a); for (let k = 0; k < 40; k++) { const d = f(sx * t, yc - 0.05 + sy * t, z); if (d < 0.03) break; t -= Math.max(0.006, d * 0.8); } return [sx * t, yc - 0.05 + sy * t, z]; }, cs = Math.cos(c.rot), sn = Math.sin(c.rot); rugs.add((i * 3) % 8, (u, v) => { const p = drape((v - 0.5) * 3.3, -0.05 + (u - 0.5) * 0.98), x = p[0] * s, z = p[2] * s; return [c.x + x * cs + z * sn, y + p[1] * s, c.z - x * sn + z * cs]; }, 8, 16);
        for (const z of [0.26, -0.34]) for (const q of [-1, 1]) b.add(tube([[q * 0.40 * s, (yc + 0.18) * s, z * s], [q * 0.10 * s, (yc + 0.70) * s, z * s], [-q * 0.12 * s, (yc + 0.98) * s, z * s * 1.05]], 0.03 * s, { around: 5 }), 'wood', { color: '#8a5f3c' }); cushion(b, 0.42 * s, 0.44 * s, 0.17 * s, [0, (yc + 0.66) * s, -0.04 * s], 0, COL[(i + 2) % 6]);
        for (const q of [-1, 1]) { b.add(box(0.19 * s, 0.44 * s, 0.50 * s, { bevel: 0.05 * s }), 'knit', { at: [q * 0.48 * s, (yc - 0.06) * s, -0.08 * s], rot: [0, 0, q * 0.10], color: COL[(i + 3) % 6] }); b.add(box(0.03 * s, 0.09 * s, 0.44 * s, { bevel: 0.01 }), 'knit', { at: [q * 0.585 * s, (yc + 0.02) * s, -0.08 * s], color: '#f0e2c0' }); } if (i % 2) b.add(log(0.9 * s, 0.11 * s, 0.11 * s, { rng: b.rng, around: 9 }).rot(0, Math.PI / 2, 0), 'knit', { at: [0, (yc + 0.86) * s, -0.1 * s], color: COL[i] });
      }
      const at: V3 = [0, (yc + 0.02) * s, 0.93 * s], fill = (v: Batch): void => { v.add(heads.clone().scale(s).paint((x, yy, z) => { const n = noise2(x * 6 + i, yy * 6) - 0.5, k = z > 0.92 * s ? 0.74 : yy > 0.82 * s && z < 0.62 * s ? 0.84 : 1; return [k * (1 + n * 0.12), k * (1 + n * 0.12), k * (1 + n * 0.12)]; }), 'felt', { color: hair, jitter: 0 });
        for (const q of [-1, 1]) { v.add(ball(0.03 * s, 7), 'lacquer', { at: [q * 0.106 * s, 0.795 * s, 0.735 * s], color: '#1a100b' }); v.add(sheet(4, 1, (u, w) => [q * (0.112 + 0.024 * w) * s, (0.824 + 0.004 * w) * s, (0.70 + 0.075 * u) * s]), 'felt', { color: '#3a2416', bucket: 'sheet' }); }
        const c2 = COL[i % 6]; v.add(ring(0.098 * s, 0.017 * s, 14, 5).rot(1.25, 0, 0), 'knit', { at: [0, 0.695 * s, 0.84 * s], color: c2 }); v.add(ring(0.132 * s, 0.017 * s, 14, 5).rot(0.45, 0, 0), 'knit', { at: [0, 0.755 * s, 0.60 * s], color: c2 }); if (!calf) { v.add(ring(0.165 * s, 0.022 * s, 16, 5).rot(0.85, 0, 0), 'knit', { at: [0, 0.10 * s, 0.44 * s], color: COL[(i + 4) % 6] }); v.add(ball(0.05 * s, 8, 1.1), 'brass.polished', { at: [0, -0.06 * s, 0.60 * s] }); for (const q of [-1, 0, 1]) v.add(lathe([[0, -0.2 * s], [0.045 * s, -0.2 * s], [0.02 * s, -0.02 * s], [0, 0]], 6), 'knit', { at: [q * 0.13 * s, 0.03 * s, (0.56 - 0.05 * Math.abs(q)) * s], color: COL[(i + q + 6) % 6] }); v.add(rope([0.06 * s, 0.66 * s, 0.93 * s], [0.17 * s, -0.05 * s, 0.35 * s], 0.012 * s, 0.10 * s), 'rope'); } };
      if (i === 1 || i === 2) b.at(at, [0.05, 0.3 * (i - 1.5), 0], () => fill(b)); else b.node('camel' + i, at, 0, fill, (o, t) => { const p = i * 2.7, look = glance(t * 0.12 + p); o.rotation.set(0.04 + 0.045 * Math.sin(t * 0.5 + p) + 0.016 * Math.sin(t * 4.2 + p) * smooth(0.3, 0.8, Math.sin(t * 0.21 + p)), 0.55 * look, 0.05 * look); });
    });
  });
}
/** rests on something, then looks at the next thing */
const glance = (t: number): number => { const i = Math.floor(t), f = smooth(0.72, 1, t - i), h = (k: number): number => Math.sin(k * 127.1 + 3.7) * 0.9; return lerp(h(i), h(i + 1), f); };
