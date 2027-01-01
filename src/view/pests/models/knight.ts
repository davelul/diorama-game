/**
 * stag: the Golem. Shoulders wider than it is tall, two tiny legs, ram horns curled round a face that is only two slits of light, and a garden on its back with one small flower.
 * It walks on its knuckles: one fist to the ground every step, and everything else follows. (The name of the file is older than the monster.)
 */
import { clamp01, lerp } from '@/core/math';
import { blow, ease, flinch, fract, pulse } from '../anim';
import { fade, SKY } from '../kit';
import { Leg, Peg } from '../rig';
import { curve, far, hex, PAT, prof, Sculpt, ss, vec, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown } from './parts';
import { block, crack, glowing, moss, rock, STONE } from './stone';

const BODY = 1, CHEST = 2, HEAD = 3, ARM = 4 /* 4 5 left, 6 7 right */, LEG = 8, FLOWER = 10, L_HORN = 11, L_CHEST = 12, EYES = 13, L_ARM = 14 /* left forearm, right forearm, right shoulder */, NB = 17, TAU = 6.28318;
/** ram's horn: a spiral beside the cheek that comes forward and drifts outward. 0 = skull, 1 = point */
const ram = (d: number) => (t: number): V3 => { const a = lerp(2.35, 2.35 + 5.9, t), R = lerp(0.30, 0.115, Math.pow(t, 0.9)); return [d * (0.14 + 0.27 * ss(0, 0.30, t) + 0.20 * t), 0.900 + Math.sin(a) * R - 0.03 * t, 0.60 + Math.cos(a) * R * 1.05 + 0.10 * t]; };
/** the underside of the arms: one sees it when they are raised, and it must not be a hole then */
const ARMLO = hex('#4f5cb4');
export function stag(): PestModel {
  const s = new Sculpt(), arms: Leg[] = [], legs: Peg[] = [];
  // belly, chest and the hump behind it: three stones, no two alike
  rock(s, [0, 0.455, -0.14], [0.315, 0.235, 0.275], { seed: 4, n: 13, bone: BODY, rough: 0.45, hi: STONE.mid, rim: 0.016 });
  const chest = rock(s, [0, 0.900, -0.03], [0.500, 0.385, 0.415], { seed: 9, n: 22, bone: CHEST, rough: 0.42, rot: [0.20, 0, 0], cut: [[[0, 0.15, 1], 0.86], [[0, 0.95, -0.35], 0.95]] });
  moss(s, chest, { bone: CHEST, toward: [-0.10, 1, -0.52], reach: 1.02, seed: 3, thick: 0.045, n: 15, m: 4, tufts: 9, len: 0.20 });
  // the light in its chest: one great crack with two side branches
  crack(s, chest, [[-0.50, 0.55, 0.62], [-0.24, 0.16, 0.90], [-0.16, -0.12, 0.90], [0.10, -0.40, 0.86], [0.12, -0.72, 0.62]], 0.060, { bone: L_CHEST, k: 2, lift: 0.014 }); crack(s, chest, [[0.62, 0.52, 0.42], [0.34, 0.80, 0.36], [0.10, 0.86, 0.50], [-0.16, 0.92, 0.26], [-0.42, 0.90, 0.10]], 0.050, { bone: L_CHEST, lift: 0.014 }); crack(s, chest, [[-0.20, -0.02, 0.90], [0.14, -0.06, 0.95], [0.40, -0.26, 0.80]], 0.034, { bone: L_CHEST, mid: 0.15, lift: 0.012 }); crack(s, chest, [[0.10, -0.38, 0.86], [-0.20, -0.52, 0.74], [-0.42, -0.50, 0.60]], 0.028, { bone: L_CHEST, mid: 0.15, lift: 0.012 });
  for (const d of [1, -1]) {
    const A = d > 0 ? ARM : ARM + 2, S: V3 = [0.600 * d, 0.985, 0.02], E: V3 = [0.800 * d, 0.560, 0.070], K: V3 = [0.790 * d, 0.0, 0.300];
    const sh = rock(s, S, [0.315, 0.290, 0.300], { seed: d > 0 ? 14 : 27, n: 16, bone: A, lo: ARMLO, rough: 0.5, rot: [0, 0.3 * d, -0.25 * d] });
    if (d > 0) moss(s, sh, { bone: A, toward: [0.25, 1, -0.3], reach: 0.72, seed: 8, n: 10, m: 3, tufts: 4, len: 0.15 }); else crack(s, sh, [[-0.2, 0.9, 0.35], [-0.5, 0.62, 0.55], [-0.45, 0.2, 0.85]], 0.040, { bone: L_ARM + 2 });
    rock(s, [0.740 * d, 0.690, 0.045], [0.155, 0.190, 0.160], { seed: d > 0 ? 6 : 16, n: 9, bone: A, rough: 0.5, hi: STONE.mid, mid: STONE.lo });
    s.ball(E, [0.115, 0.115, 0.115], { ...glowing(0.02), uv: () => [0, 0.9], bone: L_ARM + (d > 0 ? 0 : 1) }, 7, 4); // light where the stones do not touch
    const fore = rock(s, [0.800 * d, 0.345, 0.150], [0.225, 0.255, 0.225], { seed: d > 0 ? 31 : 12, n: 14, bone: A + 1, lo: ARMLO, rough: 0.45, rot: [0.45, 0, 0] }); if (d > 0) crack(s, fore, [[0.2, 0.7, 0.7], [0.5, 0.15, 0.75], [0.35, -0.3, 0.8]], 0.034, { bone: L_ARM });
    rock(s, [0.790 * d, 0.150, 0.270], [0.235, 0.160, 0.195], { seed: d > 0 ? 7 : 19, n: 12, bone: A + 1, lo: ARMLO, rough: 0.4, rim: 0.016 }); for (let i = 0; i < 3; i++) block(s, [(0.790 + (i - 1) * 0.155) * d, 0.120 - 0.010 * i, 0.430 - 0.030 * Math.abs(i - 1)], [0.072, 0.116 - 0.010 * i, 0.100], { seed: 40 + i + (d > 0 ? 0 : 5), bone: A + 1, lo: ARMLO, worn: 0.45, rim: 0.014, rot: [0.10 * (i - 1), 0.12 * (i - 1) * d, 0] });
    arms.push(new Leg({ hip: [S[0], S[1] - 0.06, S[2]], knee: E, foot: K, bone: A, ph: d > 0 ? 0 : 0.5 }));
    // legs: short, and the feet of a much smaller golem
    const H: V3 = [0.190 * d, 0.360, -0.170], F: V3 = [0.235 * d, 0, -0.150]; s.limb(H, [F[0], 0.09, F[2]], 0.110, 0.090, { col: STONE.lo, bone: LEG + (d > 0 ? 0 : 1) }, { n: 6, m: 2 }); rock(s, [F[0], 0.085, F[2] + 0.050], [0.145, 0.090, 0.185], { seed: d > 0 ? 51 : 57, n: 9, bone: LEG + (d > 0 ? 0 : 1), rough: 0.35, rim: 0.014 }); legs.push(new Peg({ hip: H, knee: [0.27 * d, 0.2, -0.02], foot: F, bone: LEG + (d > 0 ? 0 : 1), ph: d > 0 ? 0.5 : 0 }));
  }
  // the face: nothing but an overhanging brow and two slits of light in the dark under it
  rock(s, [0, 0.845, 0.475], [0.225, 0.215, 0.185], { seed: 23, n: 13, bone: HEAD, rough: 0.35, cut: [[[0, 0.62, 1], 0.74]], hi: STONE.mid, rim: 0.016 }); rock(s, [0, 1.035, 0.440], [0.260, 0.090, 0.160], { seed: 33, n: 11, bone: HEAD, rough: 0.35, rot: [0.10, 0, 0], rim: 0.018 }); rock(s, [0, 0.690, 0.580], [0.150, 0.075, 0.105], { seed: 35, n: 9, bone: HEAD, rough: 0.4, rot: [-0.2, 0, 0], rim: 0.014 });
  for (const d of [1, -1]) { s.lens([0.104 * d, 0.922, 0.600], [0.120, 0.100, 0.024], 0.14 * d, 0.55, { col: SKY.star, col2: STONE.deep, pat: PAT.lamp, gloss: 0.55 * d, bone: EYES }, 12, 1); }
  // horns: ivory, ringed, and the last turn still burns
  for (const d of [1, -1]) {
    const f = ram(d), c = curve(Array.from({ length: 15 }, (_, i) => f(i / 14))), w = prof([[0, 0.120], [0.25, 0.128], [0.55, 0.098], [0.82, 0.062], [1, 0.010]]), cut = 0.70; const ring = (q: number): number => (1 + 0.055 * Math.sin(q * 62)) * w(q);
    s.loft({ path: (t) => c(t * cut), up: [d, 0, 0], sec: (t) => { const q = ring(t * cut); return [q, q * 0.86]; }, n: 7, m: 17, ts: 'lin' }, { col: fade(SKY.boneDeep, SKY.bone, 0.66, 1.10), col2: hex('#a8683e'), pat: PAT.stripe, a2: 0.20, uv: (p) => [0, p.v * 7], bone: HEAD });
    s.loft({ path: (t) => c(cut - 0.01 + (1 - cut) * t), up: [d, 0, 0], sec: (t) => { const q = w(cut + (1 - cut) * t) * 1.04; return [q, q * 0.9]; }, n: 6, m: 8, ts: 'lin' }, { col: STONE.crack, col2: hex('#fff0b0'), pat: PAT.glow, bone: L_HORN });
  }
  // one small flower
  { const g: V3 = chest.at([0.16, 1, -0.36], 0.03), top: V3 = [g[0] + 0.03, g[1] + 0.290, g[2] - 0.02], k = { bone: FLOWER }; s.tube([g, [g[0] - 0.02, g[1] + 0.15, g[2]], top], [0.022, 0.018, 0.016], { col: STONE.mossLo, ...k }, 4, 3); s.tuft([g[0], g[1] + 0.06, g[2]], [0.9, 0.6, 0.3], 0.16, 0.05, [0, 1, 0], { col: STONE.mossMid, col2: STONE.moss, ...k }); const n = far() ? 5 : 6, U = vec.norm([0.1, 1, 0.45]), X = vec.norm(vec.cross([0, 0, 1], U)), Y = vec.cross(U, X), at = (a: number, r: number, h: number): V3 => [0, 1, 2].map((i) => top[i] + (X[i] * Math.cos(a) + Y[i] * Math.sin(a)) * r + U[i] * h) as V3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = 0.42; const P: V3[] = [at(a, 0.03, 0.012), at(a - w, 0.100, 0.034), at(a - w * 0.55, 0.158, 0.030), at(a + w * 0.55, 0.158, 0.030), at(a + w, 0.100, 0.034)]; for (const o of [[0, 4, 3, 2, 1], [0, 1, 2, 3, 4]]) s.facets(P, [o], [0, 0.5, 1, 1, 0.5], { col: hex('#fff6fb'), col2: hex('#ffb3d6'), pat: PAT.trim, a2: 2, ...k }); } s.ball(at(0, 0, 0.030), [0.050, 0.034, 0.050], { col: hex('#ffc23a'), ...k }, 6, 3); }
  crown(s, [0, 1.120, 0.500], 0.200, HEAD); s.paint(0.02, 0.80, 0.52);
  return {
    type: 'stag', bones: NB, body: s.build(), top: 1.52, head: [HEAD, 0, 1.10, 0.52], foot: [0.98, 1.05], dieDur: 0.40, dust: '#b6b2a6', dust2: '#ffb648', half: 0.8,
    pose(r, v) {
      const sc = v.scale, run = v.run, wind = v.act === 'windup' ? ease(v.actW) : 0, chg = v.act === 'charge' ? ease(v.actW) : 0, c = v.walk / (1.40 * sc), f = flinch(v), s1 = blow(v) * v.attack, up = Math.max(0, -s1), hit = Math.max(0, s1), calm = (1 - run) * (1 - v.sleep), dead = v.death >= 0 ? clamp01(v.death / 0.24) : 0, go = run * (1 - chg);
      const born = v.age < 0.36 ? 0.35 + 0.65 * ease(v.age / 0.36) : 1; r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, sc * born);
      // weight: it falls onto one fist, then onto the other. c = 0 and .5 are the moments a fist lands
      const drop = (q: number): number => { const p = fract(q); return p < 0.14 ? ease(p / 0.14) : 1 - ease((p - 0.14) / 0.86); }, d2 = drop(c * 2 + 0.02), side = Math.cos(c * TAU - 0.5), gal = Math.sin(c * 2 * TAU), br = Math.sin(v.clock * 1.7 + v.seed * 9), sit = ease((dead - 0.25) / 0.6);
      let ty = (0.055 - 0.10 * d2) * go + 0.06 * Math.max(0, gal) * chg - 0.16 * v.sleep - 0.06 * wind - 0.05 * hit + 0.05 * up - 0.24 * sit - 0.04 * Math.max(0, f), tz = 0.02 * Math.sin(c * 2 * TAU) * go + 0.20 * hit - 0.12 * up - 0.16 * wind + 0.10 * chg - 0.12 * Math.max(0, f); if (v.stun > 0) ty -= 0.05 * v.stun;
      const shiver = (wind * 0.5 + 0.5 * (dead > 0 && dead < 0.35 ? 1 : 0)) * 0.014 * Math.sin(v.clock * 61);
      r.joint(BODY, 0, 0, 0.40, -0.14, 0.05 * d2 * go - 0.10 * up + 0.10 * hit, 0.09 * side * go + 0.35 * Math.sin(v.clock * 2.9) * v.confuse, 0.07 * side * go + 0.10 * Math.sin(v.clock * 5.5 + v.seed * 5) * v.stun, shiver, ty, tz, 1, 1 - 0.05 * d2 * go - 0.10 * Math.max(0, f), 1);
      r.joint(CHEST, BODY, 0, 0.58, -0.10, 0.07 * d2 * go + 0.38 * wind + 0.34 * chg + 0.10 * gal * chg - 0.34 * up + 0.52 * hit + 0.18 * v.sleep - 0.22 * f + 0.20 * sit, 0.14 * side * go + 0.10 * v.turn, 0.05 * side * go - 0.20 * f * v.deathDir + 0.16 * sit * (v.deathDir || 1), 0, 0.012 * br * calm - 0.06 * sit, 0, 1 + 0.008 * br, 1 + 0.014 * br * (1 - dead), 1);
      r.joint(HEAD, CHEST, 0, 0.84, 0.36, -0.06 * d2 * go + 0.30 * wind + 0.16 * chg + 0.28 * up - 0.42 * hit + 0.42 * v.sleep - 0.20 * f + 0.45 * sit + 0.03 * br * calm, -0.12 * side * go + (Math.sin(v.clock * 0.8 + v.seed * 4) * 0.22 * calm + 0.14 * v.turn) * (1 - wind) * (1 - chg), 0.05 * Math.sin(v.clock * 1.1 + v.seed) * calm + 0.14 * Math.sin(v.clock * 7) * v.stun, 0, -0.03 * d2 * go - 0.06 * wind, 0.05 * wind + 0.06 * hit);
      // lights go out from the points of the horns inward; the eyes are last
      const lamp = (b: number, p: number, from: number, x: number, y: number, z: number): void => { const k = 1 - ease((dead - from) / 0.10); if (k > 0.01) r.joint(b, p, x, y, z, 0, 0, 0, 0, 0, 0, b === L_HORN ? 1 : k); else r.hide(b); }; lamp(L_HORN, HEAD, 0.10, 0, 0.95, 0.44); lamp(L_CHEST, CHEST, 0.34, 0, 0.80, 0.30); lamp(EYES, HEAD, 0.72, 0, 0.87, 0.60);
      { const sway = Math.sin(v.clock * 2.1 + v.seed * 8); r.joint(FLOWER, CHEST, 0.08, 1.27, -0.20, -0.35 * go * (1 - 2 * d2) * 0.5 - 0.5 * chg + 0.3 * up - 0.25 * hit + 0.06 * sway - 0.16 * wind, 0, 0.10 * sway + 0.18 * side * go - 0.20 * sit); }
      // fists are planted in the ground frame; the arm is only what reaches them
      for (let i = 0; i < 2; i++) {
        const l = arms[i], d = i ? -1 : 1, F = l.d.foot, ph = fract(c + l.d.ph * (1 - chg) + (i ? 0.07 : 0) * chg), duty = lerp(0.60, 0.40, chg); let x = F[0], y = 0, z = F[2]; if (ph < duty) z += (duty * 0.5 - ph) * 1.40 * run; else { const q = (ph - duty) / (1 - duty), e = ease(q); z += lerp(-duty * 0.5, duty * 0.5, e) * 1.40 * run; y = Math.sin(Math.PI * Math.pow(q, 0.8)) * 0.34 * run; x += 0.12 * d * Math.sin(Math.PI * q) * run; }
        z += 0.10 * chg; if (wind) { const dig = i === 0 ? fract(v.clock * 1.7) : 0; x += 0.10 * d * wind; z += wind * (i === 0 ? 0.20 - 0.40 * ease(dig) : 0.14); y += wind * (i === 0 ? 0.16 * pulse(dig) : 0); }
        if (v.attack > 0.01) { const a = v.attack; x = lerp(x, lerp(F[0], 0.36 * d, Math.max(up, hit)), a); z = lerp(z, lerp(lerp(F[2], 0.22, up), 0.80, hit), a); y = lerp(y, 1.62 * ease(up) + 0.02, a); }
        if (v.sleep > 0) { x = lerp(x, 0.50 * d, v.sleep); z = lerp(z, 0.42, v.sleep); } if (v.stun > 0) y += Math.max(0, Math.sin(v.clock * 7 + i * 3)) * 0.10 * v.stun; if (f > 0) { x += 0.12 * d * f; z += 0.10 * f; }
        if (dead > 0) { const k = ease((dead - 0.22 - 0.10 * i) / 0.30); r.pt(0, F[0], 0, F[2]); r.leg(l, CHEST, r.px, r.py, r.pz, sc); if (k > 0) { // the arm comes off at the shoulder and lies where it falls
          const A = l.d.bone; r.joint(A, 0, l.d.hip[0], l.d.hip[1], l.d.hip[2], 0.2 * k, 0, -0.50 * d * k, 0.20 * d * k, -0.64 * k, 0.06 * k); r.joint(A + 1, 0, l.d.knee[0], l.d.knee[1], l.d.knee[2], -0.9 * k, 0.3 * d * k, -0.3 * d * k, 0.26 * d * k, -0.36 * k, 0.12 * k); } continue; }
        r.pt(0, x, y, z); r.leg(l, CHEST, r.px, r.py, r.pz, sc);
      }
      for (let i = 0; i < 3; i++) if (dead < 0.42 + 0.06 * i) r.copy(L_ARM + i, [ARM + 1, ARM + 3, ARM + 2][i]); else r.hide(L_ARM + i);
      for (const l of legs) { const F = l.d.foot, ph = fract(c + l.d.ph * (1 - chg) + 0.5 * chg); let y = 0, z: number; if (ph < 0.56) z = (0.28 - ph) * 0.95; else { const q = (ph - 0.56) / 0.44; z = lerp(-0.28, 0.28, ease(q)) * 0.95; y = Math.sin(Math.PI * q) * 0.12 * run; } if (wind && l.side > 0) { const q = fract(v.clock * 2.4); z += -0.14 * ease(q); y += 0.07 * pulse(q); } r.pt(0, F[0] * (1 + 0.15 * v.sleep + 0.3 * sit), F[1] + y, F[2] + z * run + 0.10 * hit - 0.10 * wind + 0.12 * sit); r.peg(l, BODY, r.px, r.py, r.pz, sc); }
    },
  };
}
