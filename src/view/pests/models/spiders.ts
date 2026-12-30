/** House spider (boss) and her many children. */
import { clamp01, lerp, noise2 } from '@/core/math';
import { bite, ease, fract, pulse, stand, stepFeet, walkLegs } from '../anim';
import { Leg } from '../rig';
import { FUR, FURMAX } from '../shader';
import { hex, mixc, PAT, prof, Sculpt, ss, type Col, type Pt, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { EYE, legPair } from './parts';

export function spiderling(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const honey = hex('#e9b25c'), cream = hex('#fbe6b4'), choc = hex('#5a2c14');
  // bones: 1 thorax, 2 abdomen, 3.. legs
  s.ball([0, 0.20, 0.06], [0.125, 0.10, 0.14], { col: (p) => mixc(honey, choc, ss(0.030, 0.050, Math.abs(p.x)) * (1 - ss(0.070, 0.085, Math.abs(p.x))) * 0.8), rough: 0.35, pat: PAT.band, bone: 1 }, 14, 9);
  s.ball([0, 0.245, -0.18], [0.165, 0.155, 0.195], { col: (p) => { const z = (p.z + 0.18) / 0.195, x = Math.abs(p.x) / 0.165; const chev = fract(z * 2.4 + x * 1.1); return mixc(mixc(choc, hex('#8a4a1e'), ss(0.30, 0.20, p.y)), cream, (1 - ss(0.17, 0.26, Math.abs(chev - 0.5))) * ss(0.23, 0.28, p.y) * (1 - ss(0.62, 0.78, x))); }, rough: 0.4, pat: PAT.band, bone: 2 }, 20, 14);
  for (const d of [1, -1]) { s.ball([0.052 * d, 0.235, 0.165], [0.050, 0.054, 0.042], { ...EYE, bone: 1 }, 11, 8); s.ball([0.098 * d, 0.258, 0.118], 0.024, { ...EYE, bone: 1 }, 7, 5); s.limb([0.035 * d, 0.17, 0.18], [0.035 * d, 0.10, 0.205], 0.030, 0.015, { col: choc, rough: 0.2, pat: PAT.lacquer, bone: 1 }, { n: 6, m: 5 }); s.tube([[0.07 * d, 0.17, 0.16], [0.085 * d, 0.20, 0.24], [0.07 * d, 0.12, 0.29]], [0.016, 0.017, 0.012], { col: honey, rough: 0.4, bone: 1 }, 5, 5); }
  const F: Skin = { col: (p) => mixc(honey, choc, ss(0.70, 0.8, p.v)), rough: 0.35, pat: PAT.band }, T: Skin = { col: (p) => mixc(mixc(cream, honey, p.v), choc, (1 - ss(0.05, 0.10, Math.abs(p.v - 0.55))) * 0.9), rough: 0.4, pat: PAT.band };
  let b = 3; const L: [V3, V3, V3, number][] = [[[0.08, 0.20, 0.13], [0.22, 0.42, 0.26], [0.33, 0, 0.44], 0], [[0.10, 0.20, 0.07], [0.29, 0.44, 0.11], [0.46, 0, 0.15], 0.5], [[0.10, 0.20, 0.02], [0.28, 0.42, -0.06], [0.45, 0, -0.16], 0], [[0.08, 0.20, -0.02], [0.23, 0.44, -0.20], [0.34, 0, -0.46], 0.5]];
  for (const [hip, knee, foot, ph] of L) b = legPair(s, legs, b, ph, { hip, knee, foot, r: [0.026, 0.022, 0.010, 0.008], femur: F, tibia: T, n: 5, m: 6, belly: 0.008 });
  s.bakeAO(0.9);
  return {
    type: 'spiderling', bones: b, body: s.build(), top: 0.5, foot: [0.40, 0.42], dieDur: 0.95, dust: '#e9b25c', dust2: '#fbe6b4', half: 0.28,
    pose(r, v) { stand(r, v, { h: 0.20, back: 0.18, stride: 0.40, bob: 0.03, lunge: 0.14 }); r.joint(2, 1, 0, 0.21, -0.05, 0.05 * Math.sin(v.clock * 5 + v.seed * 9) - 0.1 * v.run, 0.12 * Math.sin(v.walk * 8), 0, 0, 0, 0, 1 + 0.03 * Math.sin(v.clock * 4)); walkLegs(r, v, legs, { stride: 0.40, duty: 0.55, lift: 0.10 }); },
  };
}

export function spider(): PestModel {
  const s = new Sculpt(), f = new Sculpt(), legs: Leg[] = []; const tan = hex('#a88558'), sand = hex('#e3c793'), choc = hex('#2b1a12'), umber = hex('#6a4a30'), cream = hex('#f3deae');
  // bones: 1 carapace, 2 abdomen, 3 spinnerets, 4/5 chelicerae, 6 7 / 8 9 palps, 10.. legs (3 each)
  const cc = (p: Pt): Col => { const x = Math.abs(p.x), k = ss(0.12, 0.17, x) * (1 - ss(0.30, 0.38, x)); let c = mixc(tan, sand, 1 - ss(0.0, 0.11, x)); c = mixc(c, choc, k * 0.92); const ray = Math.abs(Math.sin(Math.atan2(p.x, p.z - 0.32) * 7)); c = mixc(c, umber, 0.4 * ss(0.75, 1, ray)); return mixc(c, sand, ss(0.50, 0.58, x) * 0.8); };
  s.ball([0, 1.12, 0.42], [0.62, 0.38, 0.72], { col: cc, rough: 0.45, bone: 1 }, 26, 16); f.ball([0, 1.12, 0.42], [0.62, 0.38, 0.72], { col: cc, bone: 1 }, 26, 16);
  s.ball([0, 1.22, 0.94], [0.36, 0.30, 0.34], { col: (p) => mixc(tan, choc, ss(1.34, 1.46, p.y) * 0.8), rough: 0.45, bone: 1 }, 20, 13); f.ball([0, 1.22, 0.93], [0.355, 0.295, 0.32], { col: tan, bone: 1 }, 18, 12);
  const as = prof([[0, 0.10], [0.10, 0.44], [0.35, 0.80], [0.62, 0.86], [0.86, 0.52], [1, 0.08]]), ap = (t: number): V3 => [0, 1.22 + 0.26 * Math.sin(t * 2.6), -0.16 - 1.86 * t];
  const ac = (p: Pt): Col => { const side = Math.abs(p.u - 0.5) * 2, t = p.v; let c = mixc(tan, umber, ss(0.35, 0.75, noise2(p.x * 7 + 3, p.z * 7)) * 0.35); c = mixc(c, choc, ss(0.42, 0.62, side) * 0.55); const back = 1 - ss(0.24, 0.32, side); const ch = fract(t * 5.0 + side * 2.6); const chev = (1 - ss(0.20, 0.27, Math.abs(ch - 0.5))) * back * ss(0.18, 0.26, t); c = mixc(c, choc, back * 0.8); c = mixc(c, cream, chev); const mid = (1 - ss(0.03, 0.06, side)) * (1 - ss(0.35, 0.45, t)); return mixc(c, cream, mid); };
  s.loft({ path: ap, sec: (t) => [as(t) * 0.97, as(t) * 0.91], n: 20, m: 15 }, { col: ac, rough: 0.8, bone: 2 }); f.loft({ path: ap, sec: (t) => [as(t), as(t) * 0.94], n: 36, m: 28 }, { col: ac, bone: 2 });
  for (const d of [1, -1]) {
    // eight eyes: two that look at you, six that keep watch
    s.ball([0.135 * d, 1.345, 1.225], [0.132, 0.142, 0.095], { ...EYE, bone: 1 }, 18, 13); s.ball([0.310 * d, 1.370, 1.095], [0.072, 0.078, 0.062], { ...EYE, bone: 1 }, 12, 9); s.ball([0.105 * d, 1.520, 1.040], [0.056, 0.056, 0.050], { ...EYE, bone: 1 }, 11, 8); s.ball([0.250 * d, 1.500, 0.965], [0.052, 0.052, 0.048], { ...EYE, bone: 1 }, 10, 7);
    const cb = d > 0 ? 4 : 5; s.limb([0.13 * d, 1.13, 1.17], [0.15 * d, 0.72, 1.33], 0.165, 0.120, { col: (p) => mixc(hex('#7a2f14'), choc, p.v), rough: 0.22, pat: PAT.lacquer, bone: cb }, { n: 14, m: 11, belly: 0.03 }); s.tube([[0.16 * d, 0.67, 1.38], [0.13 * d, 0.54, 1.43], [0.06 * d, 0.45, 1.35]], [0.058, 0.040, 0.006], { col: hex('#1a0c08'), rough: 0.08, pat: PAT.lacquer, bone: cb }, 8, 7);
    const pb = d > 0 ? 6 : 8; const P: Skin = { col: (p) => mixc(tan, choc, ss(0.6, 0.9, p.v) * 0.8), rough: 0.55, fuzz: 0.6, pat: PAT.band }; s.limb([0.30 * d, 1.04, 1.06], [0.44 * d, 1.22, 1.52], 0.085, 0.072, { ...P, bone: pb }, { n: 9, m: 7 }); s.limb([0.44 * d, 1.22, 1.52], [0.38 * d, 0.76, 1.86], 0.074, 0.105, { ...P, bone: pb + 1 }, { n: 9, m: 8 }); f.limb([0.44 * d, 1.20, 1.55], [0.38 * d, 0.76, 1.86], 0.074, 0.105, { col: umber, bone: pb + 1 }, { n: 9, m: 7 });
    for (const [x, z, l] of [[0.10, -1.98, 0.20], [0.18, -1.90, 0.15]] as const) s.limb([x * d, 1.28, z], [x * 1.3 * d, 1.26, z - l], 0.060, 0.030, { col: sand, rough: 0.5, pat: PAT.band, bone: 3 }, { n: 8, m: 5 });
  }
  const seg = (n: number, dark: Col, base: Col): ((p: Pt) => Col) => (p) => { const k = fract(p.v * n + 0.25); return mixc(base, dark, ss(0.50, 0.58, k) * (1 - ss(0.92, 1, k)) * 0.92); };
  const femur: Skin = { col: seg(2.6, choc, tan), rough: 0.5, fuzz: 0.7, pat: PAT.band }, tibia: Skin = { col: seg(2.2, umber, sand), rough: 0.5, fuzz: 0.7, pat: PAT.band };
  let b = 10; const L: { hip: V3; knee: V3; ankle: V3; foot: V3; ph: number }[] = [
    { hip: [0.40, 1.08, 0.88], knee: [0.98, 2.06, 1.62], ankle: [1.42, 0.92, 2.48], foot: [1.62, 0, 2.98], ph: 0 }, { hip: [0.54, 1.06, 0.58], knee: [1.50, 2.14, 0.92], ankle: [2.36, 0.90, 1.22], foot: [2.72, 0, 1.36], ph: 0.5 },
    { hip: [0.54, 1.06, 0.26], knee: [1.46, 1.98, 0.02], ankle: [2.24, 0.84, -0.26], foot: [2.56, 0, -0.40], ph: 0 }, { hip: [0.42, 1.08, -0.02], knee: [1.12, 2.16, -0.92], ankle: [1.66, 0.94, -2.02], foot: [1.88, 0, -2.58], ph: 0.5 }];
  for (const o of L) {
    b = legPair(s, legs, b, o.ph, { ...o, r: [0.125, 0.092, 0.058, 0.034], femur, tibia, n: 9, m: 11, belly: 0.03, claw: 0.05 });
    for (const d of [1, -1]) { // coxa plus stiff bristles
      const bn = d > 0 ? b - 6 : b - 3; s.ball([o.hip[0] * d, o.hip[1], o.hip[2]], [0.15, 0.13, 0.15], { col: umber, rough: 0.5, pat: PAT.band, bone: 1 }, 10, 7); f.limb([o.hip[0] * d, o.hip[1], o.hip[2]], [o.knee[0] * d, o.knee[1], o.knee[2]], 0.122, 0.090, { col: seg(2.6, choc, tan), bone: bn }, { n: 9, m: 8, belly: 0.03 });
      for (let i = 0; i < 9; i++) { const lo = i >= 4, A = lo ? o.knee : o.hip, B = lo ? o.ankle : o.knee, q = lo ? (i - 3.6) / 5.6 : 0.3 + i * 0.18, a = i * 2.4; const p: V3 = [lerp(A[0], B[0], q) * d, lerp(A[1], B[1], q), lerp(A[2], B[2], q)], l = 0.19; s.tube([p, [p[0] + Math.cos(a) * l * 0.8 * d, p[1] + l * 0.75, p[2] + Math.sin(a) * l * 0.8]], [0.013, 0.003], { col: choc, rough: 0.5, bone: bn + (lo ? 1 : 0) }, 3, 1); }
    }
  }
  s.bakeAO(0.95); for (let i = 3; i < f.bone.length; i += 4) f.bone[i] = FUR.hair;
  const fur = f.shells(12, FURMAX, (p, n) => { const face = p.z > 0.78 && Math.hypot(p.x, p.y - 1.22) < 0.5; if (face) return 0.07 * (1 - ss(1.12, 1.22, p.z)) + 0.012; if (p.z < -0.14 && Math.abs(p.x) < 0.95 && p.y > 0.3) return 0.15 * (0.7 + 0.3 * n[1]) * (1 - 0.6 * ss(-1.7, -2.0, p.z)); return 0.075; }, { curl: 0.75, density: (p) => (p.z < -0.14 && Math.abs(p.x) < 0.95 && p.y > 0.3 ? 0.375 : 0.625) });
  const mid = [0, 1, 1, 0, 0, 1, 1, 0]; const NF = 8 * 10;
  return {
    type: 'spider', bones: b, body: s.build(), fur, top: 2.6, foot: [1.5, 1.7], dieDur: 2.6, dust: '#8a5a2c', dust2: '#f3deae', half: 1.4,
    pose(r, v, env) {
      if (!v.mem) { v.mem = new Float32Array(NF + 4); }
      const born = ease(v.age / 0.9), rear = Math.max(v.act === 'roar' ? v.actW : 0, v.act === 'spit' ? v.actW * 0.55 * pulse(Math.min(1, v.actP * 1.05)) : 0, v.attack * 0.30), brood = v.act === 'summon' ? v.actW : 0, spit = v.act === 'spit' ? pulse(v.actP) * v.actW : 0;
      const dead = v.death >= 0, k = dead ? ease(v.death / 0.75) : 0, tw = dead ? Math.sin(v.death * 22) * 0.06 * Math.max(0, 1 - v.death / 1.4) : 0;
      r.root(0, v.x, v.y, v.z, v.yaw, v.pitch * 0.5, v.roll * 0.5, v.scale);
      const br = Math.sin(v.clock * 1.7 + v.seed * 6), step = v.walk * 1.9; let y = 0.035 * br + 0.05 * Math.sin(step * 2) * v.run - 0.42 * v.sleep - (1 - born) * 1.6 - 0.10 * brood + 0.12 * rear, p = -0.05 - 0.42 * rear + 0.10 * brood + 0.10 * v.hit, ro = Math.sin(step) * 0.045 * v.run + Math.sin(v.clock * 8) * 0.10 * v.stun, z = 0.10 * v.hit * -1 + 0.35 * spit; const yw = v.turn * 0.05 + Math.sin(step) * 0.04 * v.run + v.confuse * 0.4 * Math.sin(v.clock * 3) + 0.05 * Math.sin(v.clock * 23) * (v.act === 'roar' ? v.actW : 0);
      if (v.attack > 0.01) { const q = fract(v.clock * 1.4 + v.seed); z += (q < 0.6 ? -0.25 * ease(q / 0.6) : 0.55 * pulse((q - 0.6) / 0.4)) * v.attack; p += (q > 0.6 ? 0.25 * pulse((q - 0.6) / 0.4) : 0) * v.attack; }
      if (dead) { y = Math.sin(Math.PI * clamp01(v.death / 0.75)) * 0.7 - 0.42 * k; ro = v.deathDir * Math.PI * k; p = 0.1 * k; z = 0; }
      r.joint(1, 0, 0, 1.12, 0.40, p, yw, ro, 0, y, z);
      r.joint(2, 1, 0, 1.18, -0.16, 0.05 * br - 0.45 * brood + 0.25 * rear + 0.12 * Math.sin(step * 2 + 1) * v.run * 0.4 + 0.12 * k, -yw * 0.8 + 0.05 * Math.sin(v.clock * 1.1), Math.sin(step + 0.8) * 0.05 * v.run, 0, 0, 0, 1 + 0.018 * br + 0.07 * brood * Math.sin(v.clock * 13)); r.joint(3, 2, 0, 1.28, -1.92, 0.3 * Math.sin(v.clock * 3) + 0.6 * brood, 0.2 * Math.sin(v.clock * 2.3), 0);
      const gape = Math.max(bite(v) * 0.8, rear * 0.9, spit); for (const d of [1, -1]) { r.joint(d > 0 ? 4 : 5, 1, 0.13 * d, 1.13, 1.17, -0.45 * gape, d * (0.10 + 0.30 * gape), 0); const w = Math.sin(v.clock * 5.3 + d * 1.4) * 0.16 + Math.sin(v.clock * 2.1 + d) * 0.12; const pb = d > 0 ? 6 : 8; r.joint(pb, 1, 0.30 * d, 1.04, 1.06, w * 0.7 - 0.4 * rear, d * 0.1, 0); r.joint(pb + 1, pb, 0.44 * d, 1.22, 1.52, -w - 0.3 * rear, d * w * 0.5, 0); }
      stepFeet(r, v, env, legs, v.mem, { group: mid, reach: 0.62, dur: 0.26, lift: 0.55, lead: 0.26 }); const M = v.mem;
      for (let i = 0; i < legs.length; i++) {
        const l = legs[i], F = l.d.foot, H = l.d.hip, d = l.side; let x = M[i * 10], fy = M[i * 10 + 1], fz = M[i * 10 + 2];
        if (dead) { const c = ease((v.death - 0.05) / 0.7); r.pt(1, lerp(F[0], H[0] + d * 0.55, c), lerp(F[1], -0.10 + tw * (1 + (i % 3)), c), lerp(F[2], H[2] * 1.5 + 0.2, c)); x = lerp(x, r.px, c); fy = lerp(fy, r.py, c); fz = lerp(fz, r.pz, c); }
        else if (i < 2 && rear > 0.02) { const w = Math.sin(v.clock * 7 + i * 1.7) * 0.18; r.pt(1, d * 1.35, 2.35 + w, 2.55 - w * 0.5); const q = ease(Math.min(1, rear * 1.5)); x = lerp(x, r.px, q); fy = lerp(fy, r.py, q); fz = lerp(fz, r.pz, q); }
        else if (v.act === 'sweep') { fy += 0.5 * pulse(fract(v.actP * 2 + i * 0.2)) * v.actW; }
        r.leg(l, 1, x, fy, fz, v.scale, 0.0);
      }
    },
  };
}
