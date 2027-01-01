/** The small flyer: an imp that was an ember once, until it learned to want more. Coal outside, fire inside, hair that never goes out. */
import { lerp } from '@/core/math';
import { chomp, flinch, pulse } from '../anim';
import { blaze, FIRE, flicker, type Tongue } from '../fire';
import { fade, horn, paw, SKY } from '../kit';
import { hex, PAT, prof, Sculpt, ss, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { flap, hover, wing, wingSkin } from '../wings';
import { crown, mouth } from './parts';

const HEAD = 2, TAIL = 3, TIP = 4, ARM = 5, LEG = 7, HAIR = 9, TORCH = HAIR + 5, WING = TORCH + 1;
/** five tongues, each clearly longer or shorter than the next, all blown back and to its left */
const MANE: Tongue[] = [
  { at: [0.005, 0.205, 0.030], h: 0.65, w: 0.112, bone: HAIR, blow: 0.60, n: 6, m: 7 }, { at: [0.070, 0.180, -0.005], h: 0.40, w: 0.082, bone: HAIR + 1, blow: 0.80 }, { at: [-0.070, 0.180, 0.000], h: 0.47, w: 0.086, bone: HAIR + 2, blow: 0.52 },
  { at: [0.005, 0.150, -0.070], h: 0.56, w: 0.110, bone: HAIR + 3, blow: 0.95, sweep: [0.25, -1] }, { at: [-0.025, 0.225, 0.105], h: 0.21, w: 0.056, bone: HAIR + 4, blow: 0.75, m: 4 },
], SWEEP: [number, number] = [0.72, -0.70], TAILFIRE: Tongue[] = [{ at: [0, -0.170, -0.440], h: 0.30, w: 0.062, bone: TORCH, blow: 0.55, m: 5 }, { at: [0.010, -0.165, -0.455], h: 0.17, w: 0.046, bone: TORCH, blow: 1.0, n: 4, m: 4 }];
export function moth(): PestModel {
  const s = new Sculpt(), coal = hex('#4a2a63'), dusk = hex('#2a1845'), plum = hex('#7a3f8c'), hot = hex('#ff8a1e'), ruby = hex('#d81e4e'), horned = SKY.bone, glow = hex('#ffa030');
  const W = wing({ root: [0.085, 0.00, -0.075], elbow: [0.270, 0.045, 0.060], wrist: [0.510, 0.060, 0.130], tips: [[1.020, 0.050, -0.030], [0.890, 0.040, -0.400], [0.590, 0.030, -0.540]], heel: [0.270, 0.015, -0.450], hip: [0.045, -0.060, -0.250], bow: 0.13 }, WING);
  // pear of a body, its fire shows through the belly
  s.loft({ path: [[0, 0.02, 0.0], [0, -0.14, 0.01], [0, -0.28, -0.03], [0, -0.35, -0.08]], up: [0, 0, 1], sec: (t) => { const q = prof([[0, 0.085], [0.3, 0.128], [0.6, 0.132], [0.88, 0.075], [1, 0.02]])(t); return [q, q * 0.94]; }, n: 9, m: 7 }, { col: fade(dusk, coal, -0.3, 0), col2: hot, pat: PAT.lit, a2: 0.44, uv: (p) => [0, Math.max(0, p.z * 5.2 + 0.25) * Math.sin(Math.PI * Math.min(1, p.v * 1.05)) ], bone: 1 });
  const C: V3 = [0, 0.115, 0.055], R: V3 = [0.215, 0.185, 0.185]; s.ball(C, R, { col: fade(coal, plum, 0.02, 0.28), bone: HEAD }, 12, 8, (_t, _a, p) => (p[1] < C[1] ? 0.018 * Math.abs(p[0]) / 0.2 : 0));
  // limbs are coal to the wrist, there the fire shows for a moment; hands and feet are small, dark and sharp
  const limb = (from: number) => ({ col: coal, col2: glow, pat: PAT.lit, a2: from, uv: (p: { v: number }): [number, number] => [0, p.v] }), dark = { col: dusk }, nail = { col: fade(horned, hex('#ffb07a'), -0.5, 0) };
  for (const d of [1, -1]) {
    const A = d > 0 ? ARM : ARM + 1, L = d > 0 ? LEG : LEG + 1;
    s.lens([0.098 * d, 0.140, 0.205], [0.074, 0.078, 0.034], 0.44 * d, 0.14, { col: hex('#ffe640'), col2: dusk, pat: PAT.slit, gloss: 0.62 * d, bone: HEAD }, 13, 2);
    s.tube([[0.022 * d, 0.166, 0.246], [0.100 * d, 0.216, 0.224], [0.180 * d, 0.234, 0.150]], [0.013, 0.019, 0.004], { col: hot, pat: PAT.glow, bone: HEAD }, 4, 3); // brows of embers
    horn(s, [[0.140 * d, 0.215, 0.060], [0.225 * d, 0.262, 0.055], [0.285 * d, 0.330, 0.020], [0.290 * d, 0.410, -0.030]], 0.042, { col: fade(horned, hex('#ffb07a'), 0.22, 0.40), bone: HEAD }, HEAD, { n: 6, m: 5 });
    horn(s, [[0.190 * d, 0.110, 0.010], [0.300 * d, 0.130, -0.040], [0.400 * d, 0.110, -0.120]], 0.058, { col: (p) => fade(plum, ruby, 0.2, 0.36, 0)({ ...p, x: Math.abs(p.x) }), bone: HEAD }, HEAD, { n: 5, m: 4, flat: 0.42, pow: 0.9 }); // ears
    s.tube([[0.085 * d, -0.070, 0.045], [0.160 * d, -0.120, 0.085], [0.165 * d, -0.142, 0.170]], [0.032, 0.027, 0.019], { ...limb(0.80), bone: A }, 5, 5); paw(s, [0.165 * d, -0.145, 0.178], [0.05 * d, -0.28, 1], 0.045, dark, nail, A);
    s.tube([[0.065 * d, -0.260, 0.000], [0.110 * d, -0.335, 0.045], [0.105 * d, -0.415, 0.000]], [0.046, 0.034, 0.019], { ...limb(0.80), bone: L }, 5, 5); paw(s, [0.105 * d, -0.425, 0.006], [0.06 * d, -0.45, 1], 0.045, dark, nail, L, { curl: 0.35, spread: 0.50 });
  }
  mouth(s, C, R, { pitch: -0.50, r: [0.125, 0.080], skin: coal, fang: 1, bone: HEAD, sink: 1.0 });
  blaze(s, MANE, { sweep: SWEEP });
  // tail with a light on it
  s.tube([[0, -0.300, -0.060], [0, -0.400, -0.180], [0, -0.380, -0.340], [0, -0.260, -0.440], [0, -0.160, -0.440]], [0.036, 0.028, 0.022, 0.019, 0.017], { col: coal, bone: (p) => [TAIL, TIP, ss(0.35, 0.85, p.v)] }, 5, 8); blaze(s, TAILFIRE, { sweep: [0.5, -0.85], hot: FIRE.hot });
  wingSkin(s, W, { r: [0.036, 0.028, 0.024, 0.017, 0.006], bone: { col: coal }, skin: { col: ruby, col2: hot, pat: PAT.membrane, a2: 0.75 }, body: 1, scallop: 0.20, sag: 0.10, nu: 3, nv: 3, claw: { col: horned }, n: 5 });
  crown(s, [0.06, 0.850, -0.06], 0.125, HEAD);
  return {
    type: 'moth', bones: WING + W.bones, body: s.build(), top: 0.78, head: [HEAD, 0, 0.34, 0.10], foot: [0.50, 0.40], dieDur: 0.24, dust: '#ffd24a', dust2: '#ff4a1e', half: 0.42, flying: true,
    pose(r, v) {
      const t = v.clock, sd = v.seed * 6.28318, w = t * 18.75 + sd, ph = w / 6.28318, s1 = chomp(v) * v.attack, f = Math.max(0, flinch(v)), cs = Math.cos(v.yaw), sn = Math.sin(v.yaw), wx = cs * v.swX - sn * v.swZ, wz = sn * v.swX + cs * v.swZ;
      hover(r, v, { pitch: 0.16, bob: 0.085, wob: 0.07, lift: W.lift(ph) * 0.040 * (1 - 0.5 * v.sleep), lean: 0.26 });
      r.joint(HEAD, 1, 0, 0.0, 0.01, -0.12 - 0.20 * v.run + Math.sin(t * 2.3 + sd) * 0.09 + 0.40 * v.sleep + 0.35 * s1, Math.sin(t * 1.3 + sd) * 0.26 * (1 - v.sleep), Math.sin(t * 1.9 + sd) * 0.10 - 0.4 * f * v.deathDir);
      flicker(r, v, MANE, HEAD, { fan: 0.30 * v.run + 0.3 * wz, side: -0.3 * wx, k: (1 + 0.22 * v.glow + 0.15 * v.attack) * (1 - 0.55 * v.sleep) * (1 - 0.35 * f) });
      r.joint(TAIL, 1, 0, -0.30, -0.06, 0.22 * v.run + 0.16 * Math.sin(w - 1.2) * 0.6 + 0.10 * Math.sin(t * 2.1 + sd), 0.30 * Math.sin(t * 2.7 + sd), 0); r.joint(TIP, TAIL, 0, -0.38, -0.34, 0.22 * Math.sin(t * 2.7 + sd - 0.9) - 0.15 * v.run, 0.45 * Math.sin(t * 2.7 + sd - 1.0), 0); flicker(r, v, TAILFIRE, TIP, { fan: 0.25 * v.run, k: 1 - 0.5 * v.sleep });
      for (const d of [1, -1]) { const grab = pulse((t * 0.5 + v.seed + d * 0.2) % 1) * 0.25; r.joint(d > 0 ? ARM : ARM + 1, 1, 0.085 * d, -0.07, 0.045, -0.30 * v.run - grab - 0.9 * Math.max(0, s1) + 0.5 * v.sleep + 0.10 * Math.sin(w - 0.8), d * (0.25 * Math.min(0, s1)), d * (0.18 + 0.12 * Math.sin(t * 3.1 + d + sd) + 0.8 * f + 0.5 * Math.max(0, -s1))); r.joint(d > 0 ? LEG : LEG + 1, 1, 0.065 * d, -0.26, 0, lerp(0.05, 0.55, v.run) + 0.16 * Math.sin(w - 1.4 - d * 0.3) + 0.12 * Math.sin(t * 2.9 + d * 2 + sd), 0, d * (0.10 + 0.5 * f)); }
      flap(r, W, 1, ph, { amp: (0.80 + 0.15 * v.attack) * (1 - 0.45 * v.sleep), rise: 0.14 + 0.25 * v.sleep, fold: 0.75, twist: 0.45, lag: 0.08, sweep: 0.5 * Math.max(0, s1), tilt: -v.turn * 0.05 });
    },
  };
}
