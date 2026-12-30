/** The stag beetle: a knight, and very much aware of it. */
import { lerp } from '@/core/math';
import { chomp, ease, flinch, pulse, stand, walkLegs } from '../anim';
import { Leg } from '../rig';
import { hex, PAT, Sculpt, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown, GOLD, onHead } from './parts';
import { dome, wingCase } from './crawlers';

export function stag(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const wine = hex('#8e1f45'), night = hex('#3a2350'), steel = hex('#6d5a96'), gold = hex('#ffbe3a'), bone_ = hex('#ffe9bd'); // 1 body, 2 shoulders, 3 helmet, 4/5 antlers, 6/7 wing cases, 8 plume, 9.. legs (2 each)
  s.ball([0, 0.46, -0.34], [0.52, 0.27, 0.78], { col: night, bone: 1 }, 12, 7);
  for (const d of [1, -1]) wingCase(s, d, [0, 0.46, -0.48], [0.64, 0.50, 0.84], { col: wine, col2: gold, pat: PAT.trim, uv: (p) => [p.u, Math.max(p.u, 1 - p.u * 9 + 0.10, p.v < 0.10 ? 1 : 0)], a2: 0.86, gloss: 1, bone: d > 0 ? 6 : 7 }, { nu: 8, nv: 12, front: 0.12 });
  s.loft({ path: (t) => [0, 0.55 - 0.02 * t, 0.10 + 0.46 * t], sec: (t) => { const q = Math.min(1, Math.min(t, 1 - t) * 5 + 0.55); return [lerp(0.66, 0.54, t) * q, lerp(0.42, 0.33, t) * q, 0.26 * q]; }, e: 2.3, n: 16, m: 8 }, { col: wine, col2: gold, pat: PAT.trim, a2: 0.80, gloss: 1, bone: 2 });
  for (const d of [1, -1]) { dome(s, [0.56 * d, 0.55, 0.30], [0.27, 0.25, 0.30], { col: steel, col2: gold, pat: PAT.trim, uv: (p) => [p.u, 1 - p.v], a2: 0.76, gloss: 1, bone: 2 }, { cut: -0.5, n: 10, m: 4 }); s.tuft([0.70 * d, 0.70, 0.30], [d * 0.8, 0.8, -0.2], 0.26, 0.085, [d * 0.6, 0.7, 0], { col: gold, col2: bone_, bone: 2 }, { flat: 0.9, sides: 4 }); }
  // helmet with a slit, and something burning behind it
  const C: V3 = [0, 0.62, 0.80], R: V3 = [0.42, 0.34, 0.36]; s.ball(C, R, { col: steel, gloss: 1, bone: 3 }, 16, 10);
  s.loft({ path: [[0, 0.66, 1.17], [0, 0.90, 1.02], [0, 1.02, 0.78], [0, 0.92, 0.50]], sec: (t) => [0.052, 0.05 + 0.055 * Math.sin(Math.PI * t)], n: 6, m: 8, ts: 'lin' }, { col: gold, gloss: 0.8, bone: 3 });
  for (const d of [1, -1]) { const h = onHead(C, R, 0.50 * d, 0.40); s.lens(h.p, [0.205, 0.165, 0.045], h.yaw, 0.55, { col: hex('#ffb01e'), col2: night, gloss: 0.42 * d, pat: PAT.lamp, bone: 3 }, 14, 2); const g = onHead(C, R, 0.30 * d, -0.50); s.lens(g.p, [0.035, 0.11, 0.02], g.yaw, g.pitch, { col: night, bone: 3 }, 6, 1); }
  for (const d of [1, -1]) { // antlers for a coat of arms
    const H: Skin = { col: gold, col2: bone_, pat: PAT.trim, a2: 0.66, gloss: 1, bone: d > 0 ? 4 : 5 };
    s.tube([[0.22 * d, 0.47, 1.04], [0.54 * d, 0.50, 1.24], [0.70 * d, 0.66, 1.55], [0.60 * d, 0.86, 1.88], [0.34 * d, 1.00, 2.12]], [0.135, 0.135, 0.120, 0.095, 0.020], H, 8, 16, 0.80);
    s.tube([[0.62 * d, 0.70, 1.46], [0.42 * d, 0.70, 1.58], [0.22 * d, 0.74, 1.62]], [0.095, 0.070, 0.014], H, 6, 5, 0.8); s.tube([[0.62 * d, 0.84, 1.72], [0.80 * d, 1.02, 1.86], [0.84 * d, 1.20, 1.98]], [0.085, 0.062, 0.014], H, 6, 5, 0.8); s.tube([[0.50 * d, 0.94, 1.96], [0.62 * d, 1.10, 2.14], [0.60 * d, 1.22, 2.24]], [0.070, 0.050, 0.012], H, 6, 4, 0.8);
  }
  for (const [x, l, e] of [[0, 0.62, 0.9], [0.10, 0.52, 0.75], [-0.10, 0.52, 0.75], [0, 0.44, 0.5]] as const) s.tuft([x, 0.90, 0.56], [x * 2.2, e, -1], l, 0.11, [x, 1, -0.3], { col: hex('#e8432c'), col2: hex('#ff8a4a'), bone: 8 }, { bend: [0, -0.55, 0], flat: 0.7, sides: 4 });
  const F: Skin = { col: steel, gloss: 0.8 }, T: Skin = { col: night }; let b = 9;
  for (const [z, x, kx, kz, fx, fz, ph] of [[0.36, 0.40, 0.86, 0.20, 1.00, 0.46, 0], [-0.04, 0.44, 0.94, 0.0, 1.12, -0.06, 0.5], [-0.46, 0.40, 0.86, -0.20, 1.00, -0.62, 0]] as const) for (const d of [1, -1]) {
    const h: V3 = [x * d, 0.38, z], k: V3 = [kx * d, 0.52, z + kz], f: V3 = [fx * d, 0, z + fz]; s.limb(h, k, 0.12, 0.105, { ...F, bone: b }, { n: 7, m: 5 }); s.ball(k, 0.125, { col: gold, gloss: 0.6, bone: b + 1 }, 7, 5); s.limb(k, [f[0], 0.07, f[2]], 0.095, 0.075, { ...T, bone: b + 1 }, { n: 7, m: 5 });
    legs.push(new Leg({ hip: h, knee: k, foot: f, bone: b, ph: (ph + (d > 0 ? 0 : 0.5)) % 1 })); b += 2;
  }
  crown(s, [0, 0.99, 0.74], 0.20, 3); s.paint(0.08, 0.75, 0.55); void GOLD;
  return {
    type: 'stag', bones: b, body: s.build(), top: 1.55, head: [3, 0, 1.05, 0.8], foot: [1.0, 1.45], dieDur: 0.55, dust: '#ffbe3a', dust2: '#8e1f45', half: 0.95,
    pose(r, v) {
      stand(r, v, { h: 0.46, bob: 0.07, stride: 1.40, waddle: 0.05, lunge: 0.34 }); const wind = v.act === 'windup' ? v.actW : 0, chg = v.act === 'charge' ? v.actW : 0, w = v.walk / v.scale * 4.5, s1 = chomp(v) * v.attack, scrape = wind * Math.sin(v.clock * 15) * 0.05;
      r.joint(2, 1, 0, 0.50, 0.15, -0.05 - 0.16 * wind + 0.12 * chg + 0.02 * Math.sin(w * 2) * v.run, Math.sin(w) * 0.05 * v.run + v.turn * 0.05, 0, 0, 0.02 * Math.sin(v.clock * 1.8 + v.seed * 5), -0.10 * wind + scrape);
      r.joint(3, 2, 0, 0.58, 0.56, 0.02 + 0.28 * wind + 0.30 * chg - 0.36 * (s1 > 0 ? s1 : s1 * 0.6) + 0.35 * v.sleep, Math.sin(v.clock * 0.9 + v.seed * 4) * 0.14 * (1 - wind) * (1 - chg) + v.turn * 0.07, 0.05 * Math.sin(v.clock * 1.1)); // lowers the lance before it runs
      const m = -0.06 + 0.10 * Math.sin(v.clock * 1.7 + v.seed * 3) + 0.30 * wind - 0.05 * chg + (s1 < 0 ? -s1 * 0.35 : -s1 * 0.15); for (const d of [1, -1]) r.joint(d > 0 ? 4 : 5, 3, 0.24 * d, 0.48, 1.00, 0, d * m, 0);
      r.joint(8, 3, 0, 0.90, 0.56, 0.12 * Math.sin(v.clock * 3 + v.seed * 5) - 0.35 * v.run - 0.4 * chg, -v.turn * 0.12 + 0.10 * Math.sin(v.clock * 2.3), 0);
      const open = Math.max(0, flinch(v)) * 0.14 + wind * 0.22 + (v.death >= 0 ? 0.8 * ease(v.death / 0.2) : 0); for (const d of [1, -1]) r.joint(d > 0 ? 6 : 7, 1, 0.05 * d, 0.80, 0.24, -open * 0.5, d * open * 0.8, -d * open * 0.3);
      walkLegs(r, v, legs, { stride: 1.40, duty: 0.62, lift: 0.20 }); void pulse;
    },
  };
}
