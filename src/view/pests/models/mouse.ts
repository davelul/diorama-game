/** The Mouse. To scale. Implicit sculpture under a combed shell coat, real paws, and a tail with a mind of its own. */
import { clamp, clamp01, lerp, noise2 } from '@/core/math';
import { ease, fract, pulse } from '../anim';
import { Leg } from '../rig';
import { FUR, FURMAX } from '../shader';
import { hex, mixc, PAT, sd, Sculpt, ss, type Col, type Pt, type SdfPrim, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { EYE } from './parts';

const TN = 12, TL = 0.36; // tail joints
export function mouse(): PestModel {
  const s = new Sculpt(), f = new Sculpt(), legs: Leg[] = []; const agouti = hex('#8a6a4e'), dark = hex('#4d392b'), warm = hex('#b98a5c'), belly = hex('#eaddc6'), pink = hex('#e8a095'), rose = hex('#c9605c');
  // bones: 0 ground, 1 hips, 2 chest, 3 head, 4 snout, 5 jaw, 6/7 ears, 8/9 whisker pads, 10..21 tail, 22.. legs (3 each: front L R, hind L R)
  const coat = (p: Pt): Col => { const top = ss(0.55, 1.35, p.y - 0.12 * p.z); let c = mixc(warm, agouti, ss(0.2, 0.7, top)); c = mixc(c, dark, ss(1.75, 2.35, p.y) * 0.75 * (0.6 + 0.8 * noise2(p.x * 3, p.z * 3))); c = mixc(belly, c, ss(0.62, 0.92, p.y + 0.10 * Math.abs(p.x) + (p.z > 1.4 ? 0.02 - 0.20 * ss(1.4, 2.4, p.z) + 0.05 : 0))); const muz = ss(2.45, 2.95, p.z); return mixc(c, belly, muz * 0.55); };
  const B = (b: number): Skin => ({ col: coat, rough: 0.9, bone: b });
  const prims = (g: number): SdfPrim[] => [
    { d: sd.ell([0, 1.20, -1.05], [1.02 - g, 1.02 - g, 1.20 - g]), k: 0.45, skin: B(1) }, { d: sd.ell([0, 1.12, 0.35], [0.84 - g, 0.84 - g, 1.05 - g]), k: 0.45, skin: B(2) },
    { d: sd.ell([0, 1.42, 1.72], [0.66 - g, 0.60 - g, 0.74 - g], 0, 0.16), k: 0.30, skin: B(3) }, { d: sd.cone([0, 1.32, 2.12], [0, 1.10, 2.92], 0.45 - g, 0.185 - g), k: 0.22, skin: { ...B(3), bone: (p) => [3, 4, ss(2.3, 2.75, p.z)] } },
    { d: sd.mirror(sd.ball([0.34, 1.18, 2.08], 0.34 - g)), k: 0.18, skin: B(3) }, { d: sd.mirror(sd.ball([0.155, 1.05, 2.74], 0.175 - g)), k: 0.10, skin: B(4) }, { d: sd.cone([0, 0.98, 2.05], [0, 0.90, 2.62], 0.24 - g, 0.11 - g), k: 0.10, skin: B(5) },
    { d: sd.mirror(sd.ell([0.74, 0.92, -1.02], [0.46 - g, 0.74 - g, 0.82 - g])), k: 0.24, skin: { ...B(1), bone: (p) => [1, p.x > 0 ? 28 : 31, 0.45 * ss(0.55, 1.0, Math.abs(p.x)) * ss(1.1, 0.5, p.y)] } },
    { d: sd.mirror(sd.ell([0.60, 0.82, 0.78], [0.30 - g, 0.50 - g, 0.40 - g])), k: 0.22, skin: { ...B(2), bone: (p) => [2, p.x > 0 ? 22 : 25, 0.5 * ss(0.45, 0.75, Math.abs(p.x)) * ss(0.95, 0.45, p.y)] } },
    { d: sd.mirror(sd.ball([0.30, 1.56, 2.16], 0.17)), k: 0.06, skin: B(3), cut: true } ];
  s.sdf(prims(0.03), 0.17, [[-1.5, -0.2, -2.6], [1.5, 2.7, 3.4]]); const fv = f.count; f.sdf(prims(0), 0.185, [[-1.5, -0.2, -2.6], [1.5, 2.7, 3.4]]); void fv;
  // face
  s.ball([0, 1.135, 3.075], [0.125, 0.098, 0.092], { col: (p) => mixc(pink, rose, ss(1.13, 1.06, p.y)), rough: 0.10, pat: PAT.lacquer, bone: 4 }, 16, 11, (_t, _a, p) => -0.022 * Math.exp(-p[0] * p[0] * 900) - 0.03 * Math.exp(-((Math.abs(p[0]) - 0.075) ** 2 + (p[1] - 1.11) ** 2) * 1400));
  for (const d of [1, -1]) {
    s.ball([0.34 * d, 1.585, 2.215], [0.175, 0.195, 0.175], { ...EYE, bone: 3 }, 24, 17); s.ball([0.33 * d, 1.585, 2.195], [0.196, 0.214, 0.170], { col: hex('#3a261c'), rough: 0.5, bone: 3 }, 20, 13);
    // teeth, buttery and slightly crooked
    s.loft({ path: [[0.036 * d, 0.99, 2.83], [0.036 * d, 0.90, 2.875], [0.030 * d, 0.805, 2.865]], sec: (t) => [0.034, 0.022 * (1 - 0.5 * t)], n: 8, m: 5, e: 3 }, { col: (p) => mixc(hex('#e2b04c'), hex('#fff1cd'), p.v), rough: 0.18, pat: PAT.lacquer, bone: 4 });
    const e = d > 0 ? 6 : 7, c: V3 = [0.50 * d, 1.92, 1.44]; // ears: thin dishes of warm light
    s.sheet((u, v) => { const a = (u - 0.5) * 2 * Math.PI * 0.93, R = v, x = Math.sin(a) * R * 0.52, y = 0.54 + Math.cos(a) * R * 0.62 - 0.10 * R * (1 - Math.cos(a)) * 0.2; const dish = 0.20 * (1 - R * R) + 0.06 * Math.sin(a * 2) * R; return [c[0] + d * (0.18 + x * 0.86 + dish * 0.10), c[1] + y, c[2] - dish - 0.10 * x * d * d]; }, 26, 7, 0.030,
      { col: (p) => mixc(pink, rose, 0.75 * (1 - ss(0.0, 0.75, p.v)) + 0.25 * ss(0.62, 0.9, noise2(p.x * 9, p.y * 9))), rough: 0.55, fuzz: 0.3, pat: PAT.soft, bone: e }, d < 0, { col: (p) => mixc(rose, agouti, ss(0.15, 0.55, p.v)), rough: 0.75, fuzz: 1, pat: PAT.soft, bone: e });
    for (let i = 0; i < 9; i++) { const row = i % 3, q = (i / 8 - 0.45), z = 2.60 + 0.10 * row, y = 1.13 - 0.05 * row + 0.03 * (i % 2), len = 1.15 - 0.14 * row; const p0: V3 = [0.245 * d - 0.02 * row * d, y, z]; s.tube([p0, [p0[0] + d * len * 0.5, y + q * 0.42 + 0.06, z + 0.10 - 0.05 * row], [p0[0] + d * len, y + q * 1.05 - 0.05, z - 0.12 - 0.12 * row]], [0.011, 0.008, 0.002], { col: i % 4 === 0 ? dark : hex('#f6ecd9'), rough: 0.35, bone: d > 0 ? 8 : 9 }, 4, 8); }
  }
  // tail: pink, ringed, sparsely haired
  const tz = (i: number): number => -2.06 - i * TL; s.tube([[0, 1.02, -1.75], ...Array.from({ length: TN }, (_, i): V3 => [0, 1.02, tz(i)]), [0, 1.02, tz(TN) - 0.05]], [0.22, ...Array.from({ length: TN }, (_, i) => 0.155 * (1 - 0.72 * (i / TN))), 0.010], { col: (p) => mixc(mixc(agouti, pink, ss(-1.9, -2.4, p.z)), rose, 0.45 * (fract(p.z * 7) < 0.3 ? 1 : 0) + 0.2 * ss(0.2, 0.8, noise2(p.z * 2, 3))), rough: 0.55, fuzz: 0.6, pat: PAT.band, bone: (p) => { const q = clamp((-2.06 - p.z) / TL, -1, TN - 1), i = Math.floor(q); return i < 0 ? [1, 10, 0.5 * ss(-1, 0, q)] : [10 + i, 10 + Math.min(TN - 1, i + 1), i < TN - 1 ? ss(0.5, 1, q - i) * 0.5 : 0]; } }, 11, 70);
  // legs with proper paws
  const paw = (b: number, a: V3, t: V3, w: number, toes: number, l: number): void => {
    const P: Skin = { col: (p) => mixc(pink, rose, ss(0.10, 0.02, p.y) * 0.5), rough: 0.5, pat: PAT.soft, bone: b }; const dz = t[2] - a[2], dx = t[0] - a[0], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; s.limb([a[0], a[1], a[2]], [t[0], 0.065, t[2]], w * 0.62, w * 0.80, P, { n: 10, m: 7, flat: 0.72 });
    for (let i = 0; i < toes; i++) { const q = (i / (toes - 1) - 0.5) * 2, ang = q * 0.50, x = ux * Math.cos(ang) + uz * Math.sin(ang), z = uz * Math.cos(ang) - ux * Math.sin(ang), o: V3 = [t[0] + uz * q * w * 0.75, 0.060, t[2] - ux * q * w * 0.75], len = l * (1 - 0.18 * q * q); const e: V3 = [o[0] + x * len, 0.045, o[2] + z * len]; s.limb(o, e, 0.052, 0.042, P, { n: 7, m: 6, bow: [0, 0.035, 0] }); s.tube([[e[0] + x * 0.02, 0.055, e[2] + z * 0.02], [e[0] + x * 0.075, 0.055, e[2] + z * 0.075], [e[0] + x * 0.12, 0.012, e[2] + z * 0.12]], [0.022, 0.017, 0.003], { col: hex('#fff0dc'), rough: 0.25, pat: PAT.lacquer, bone: b }, 5, 4); }
  };
  let b = 22; const F: { hip: V3; knee: V3; ankle: V3; foot: V3; r: number[]; w: number; ph: number }[] = [
    { hip: [0.56, 0.86, 0.80], knee: [0.66, 0.46, 0.48], ankle: [0.60, 0.17, 0.92], foot: [0.60, 0.06, 1.14], r: [0.20, 0.135, 0.085], w: 0.13, ph: 0 }, { hip: [0.72, 0.98, -1.05], knee: [0.98, 0.62, -0.42], ankle: [0.92, 0.20, -1.32], foot: [0.96, 0.06, -0.52], r: [0.30, 0.20, 0.095], w: 0.16, ph: 0.5 }];
  F.forEach((o, i) => { for (const d of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * d, p[1], p[2]], hip = m(o.hip), knee = m(o.knee), ankle = m(o.ankle), foot = m(o.foot); const S: Skin = { col: (p) => mixc(coat({ ...p, y: p.y + 0.42 }), pink, ss(0.30, 0.18, p.y)), rough: 0.85, fuzz: 1, pat: PAT.felt };
    s.limb(hip, knee, o.r[0], o.r[1], { ...S, bone: b }, { n: 9, m: 7 }); s.limb(knee, ankle, o.r[1], o.r[2], { ...S, bone: b + 1 }, { n: 9, m: 7 }); f.limb(knee, ankle, o.r[1], o.r[2], { ...S, bone: b + 1 }, { n: 9, m: 7 }); paw(b + 2, ankle, foot, o.w, i ? 5 : 4, i ? 0.20 : 0.15);
    legs.push(new Leg({ hip, knee, ankle, foot, bone: b, ph: (o.ph + (d > 0 ? 0 : 0.5)) % 1 })); b += 3;
  } });
  s.bakeAO(0.8); for (let i = 3; i < f.bone.length; i += 4) f.bone[i] = FUR.hair;
  const fur = f.shells(12, FURMAX, (p, n) => {
    const eye = Math.hypot(Math.abs(p.x) - 0.34, p.y - 1.585, p.z - 2.215), nose = Math.hypot(p.x, p.y - 1.12, p.z - 3.07), ear = Math.hypot(Math.abs(p.x) - 0.58, p.y - 2.02, p.z - 1.44); if (eye < 0.17 || nose < 0.09) return 0;
    let l = 0.27; l = lerp(l, 0.11, ss(1.3, 2.1, p.z)); l = lerp(l, 0.05, ss(2.3, 2.9, p.z)); l *= 0.35 + 0.65 * ss(0.17, 0.36, eye); l *= 0.5 + 0.5 * ss(0.18, 0.4, ear); l *= lerp(0.8, 1, ss(-0.8, 0.2, n[1])); if (p.y < 0.42) l *= lerp(0.25, 1, ss(0.15, 0.42, p.y)); return l;
  }, { curl: 0.95, density: (p) => (p.z > 1.25 ? 0.5 : 0.25) });
  const NB = b, MT = TN * 6;
  return {
    type: 'mouse', bones: NB, body: s.build(), fur, top: 3.4, foot: [1.35, 2.3], dieDur: 2.9, dust: '#b98a5c', dust2: '#eaddc6', half: 1.7,
    pose(r, v, env) {
      const dead = v.death >= 0, S = v.scale; if (!v.mem) { v.mem = new Float32Array(MT + 2); v.mem[MT] = -1; } const M = v.mem;
      const chg = v.act === 'charge' ? v.actW : 0, wind = v.act === 'windup' ? v.actW : 0, eat = v.act === 'eat' ? v.actW : 0, roar = v.act === 'roar' ? v.actW : 0, sweep = v.act === 'sweep' ? v.actW : 0, steal = v.act === 'steal' ? v.actW : 0; const born = ease(v.age / 0.8);
      const stride = lerp(1.55, 2.7, chg), c = v.walk / (stride * S), run = v.run, t = v.clock, br = Math.sin(t * 2.6 + v.seed * 6), sn = Math.sin(t * 21) * (0.5 + 0.5 * Math.sin(t * 1.3 + v.seed * 5)) * (1 - v.sleep); const spin = sweep ? ease((v.actP - 0.12) / 0.75) * Math.PI * 2 : 0;
      r.root(0, v.x, v.y - (1 - born) * 2.2 * S, v.z, v.yaw + spin, v.pitch - (1 - born) * 0.5, v.roll, S);
      const gal = Math.sin(c * 6.283) * run, trot = Math.sin(c * 12.566) * run; const up = Math.max(roar, eat * 0.85, steal * 0.4), k = dead ? ease(v.death / 0.8) : 0;
      let y = 0.035 * trot * (1 - chg) + 0.20 * chg * gal - 0.16 * wind - 0.30 * v.sleep + 0.012 * br, pit = 0.05 * trot * (1 - chg) + 0.16 * chg * Math.cos(c * 6.283) - 0.62 * up + 0.10 * wind, z = -0.25 * wind + 0.04 * Math.sin(t * 34) * wind - 0.10 * v.hit; const rol = Math.sin(c * 6.283) * 0.045 * run * (1 - chg) + 0.12 * v.stun * Math.sin(t * 7) + v.deathDir * k * 1.62; if (dead) { y = 0.35 * Math.sin(Math.PI * clamp01(v.death / 0.8)) - 0.34 * k; pit = 0; z = 0; } y += 0.32 * up;
      if (v.attack > 0.01 && !eat) { const q = fract(t * 1.3 + v.seed); z += (q < 0.6 ? -0.2 * ease(q / 0.6) : 0.5 * pulse((q - 0.6) / 0.4)) * v.attack; }
      r.joint(1, 0, 0, 0.85, -1.05, pit, v.confuse * 0.3 * Math.sin(t * 3) - Math.sin(c * 6.283) * 0.05 * run, rol, 0, y, z);
      r.joint(2, 1, 0, 1.15, -0.30, -0.10 * chg * Math.cos(c * 6.283 + 0.6) - 0.16 * up + 0.10 * wind + 0.02 * br, clamp(v.turn * 0.14, -0.35, 0.35) + Math.sin(c * 6.283) * 0.08 * run * (1 - chg), 0, 0, 0, 0, 1 + 0.012 * br);
      const sniff = Math.max(0, Math.sin(t * 0.7 + v.seed * 4)) * (1 - run * 0.5) * (1 - v.sleep); const chew = eat * Math.sin(t * 26);
      r.joint(3, 2, 0, 1.30, 1.18, -0.10 * trot * (1 - chg) + 0.55 * up - 0.18 * sniff + 0.10 * eat + 0.30 * v.sleep + 0.05 * chew * 0.5 - 0.22 * v.hit + 0.15 * chg - 0.25 * roar, clamp(v.turn * 0.20, -0.5, 0.5) + 0.18 * Math.sin(t * 0.9 + v.seed * 3) * (1 - chg) * (1 - v.sleep), 0.08 * Math.sin(t * 1.1) + (dead ? -v.deathDir * 0.2 * k : 0));
      r.joint(4, 3, 0, 1.18, 2.35, 0.05 * sn - 0.03 * sniff, 0.035 * Math.sin(t * 17), 0, 0, 0.010 * sn, 0); const open = Math.max(roar * 0.55, eat * (0.16 + 0.16 * Math.sin(t * 26)), v.attack * 0.35 * pulse(fract(t * 1.3 + v.seed)), dead ? 0.15 * k : 0); r.joint(5, 3, 0, 1.08, 2.02, open, 0, 0);
      for (const d of [1, -1]) { const tw = Math.max(0, Math.sin(t * 1.9 + d * 2.1 + v.seed * 7) - 0.86) * 5 * Math.sin(t * 30); r.joint(d > 0 ? 6 : 7, 3, 0.50 * d, 1.94, 1.44, -0.12 - 0.55 * Math.max(chg, wind * 0.8) + 0.35 * v.sleep + 0.10 * tw + v.swZ * 0.0, d * (0.30 - 0.20 * sniff + 0.3 * Math.max(chg, wind)), d * (-0.10 - 0.15 * v.sleep) + 0.08 * tw); r.joint(d > 0 ? 8 : 9, 4, 0.245 * d, 1.12, 2.65, 0.07 * Math.sin(t * 19 + d), d * (0.10 * sn - 0.20 * sniff + 0.25 * chg), d * 0.06 * Math.sin(t * 13)); }
      // legs: diagonal trot, bounding when it charges
      for (let i = 0; i < 4; i++) {
        const l = legs[i], P = l.d.foot, front = i < 2, d = l.side;
        if (dead) { r.pt(front ? 2 : 1, P[0] + d * 0.05, P[1] + 0.34 * k + 0.05 * Math.sin(v.death * 20 + i * 2) * Math.max(0, 1 - v.death), P[2] + (front ? 0.1 : -0.1) * k); r.leg(l, front ? 2 : 1, r.px, r.py, r.pz, S); continue; }
        const ph = chg > 0.5 ? (front ? 0.5 : 0) + (d > 0 ? 0 : 0.07) : l.d.ph, du = chg > 0.5 ? 0.42 : 0.60, q = fract(c + ph); let dz: number, h = 0; if (q < du) dz = (du * 0.5 - q) * stride; else { const w = (q - du) / (1 - du); dz = lerp(-du * 0.5, du * 0.5, ease(w)) * stride; h = Math.sin(Math.PI * w) * lerp(0.24, 0.48, chg) * Math.min(1, run * 2); } dz *= run;
        r.pt(0, P[0], P[1], P[2] + dz); let x = r.px, fy = env.ground(r.px, r.pz) + (P[1] + h) * S - (1 - born) * 2.2 * S, z2 = r.pz; if (wind && !front) { fy += Math.max(0, Math.sin(t * 24 + d * 1.57)) * 0.12 * wind * S; }
        if (front && up > 0.02) { const w = eat ? 0.06 * chew : 0.10 * Math.sin(t * 9 + d); r.pt(2, d * lerp(0.42, 0.20, eat), 0.95 + w, 1.95 + 0.1 * eat); const g = ease(Math.min(1, up * 1.4)); x = lerp(x, r.px, g); fy = lerp(fy, r.py, g); z2 = lerp(z2, r.pz, g); }
        r.leg(l, front ? 2 : 1, x, fy, z2, S);
      }
      // tail: verlet rope pinned to the rump, held up a little by its own muscles
      r.pt(1, 0, 1.02, tz(0)); const x0 = r.px, y0 = r.py, z0 = r.pz; r.dir(1, 0, 0, -1); const dl = Math.hypot(r.px, r.py, r.pz) || 1, ux = r.px / dl, uy = r.py / dl, uz = r.pz / dl, seg = TL * S, stiff = Math.max(sweep, wind * 0.3), far = Math.hypot(x0 - M[0], y0 - M[1], z0 - M[2]) > 4;
      if (M[MT] < 0 || far) { for (let i = 0; i < TN; i++) { const a = i * 6; M[a] = M[a + 3] = x0 + ux * seg * i; M[a + 1] = M[a + 4] = Math.max(env.ground(x0, z0) + 0.1, y0 - 0.12 * i * S); M[a + 2] = M[a + 5] = z0 + uz * seg * i; } M[MT] = 0; }
      const n = Math.min(6, Math.max(1, Math.round((v.dt || 0) * 90))), h = Math.min(0.02, (v.dt || 0) / n);
      if (h > 1e-5) for (let it = 0; it < n; it++) {
        const T = t + it * h; for (let i = 1; i < TN; i++) { const a = i * 6, vx = (M[a] - M[a + 3]) * 0.965, vy = (M[a + 1] - M[a + 4]) * 0.965, vz = (M[a + 2] - M[a + 5]) * 0.965; M[a + 3] = M[a]; M[a + 4] = M[a + 1]; M[a + 5] = M[a + 2]; const w = Math.sin(T * 1.9 - i * 0.55 + v.seed * 6) * 5.0 * (1 - v.sleep) * (dead ? 0 : 1) + Math.sin(T * 11 - i * 0.8) * 12 * wind; const lift = dead ? 0 : (6.4 - i * 0.05) * (1 - stiff) + 9.6 * stiff + 3.0 * chg; M[a] += vx + (uz * w) * h * h; M[a + 1] += vy + (lift - 9.8) * h * h; M[a + 2] += vz + (-ux * w) * h * h; }
        M[0] = x0; M[1] = y0; M[2] = z0; const K = dead ? 0 : 0.012 + 0.22 * stiff; for (let i = 1; i < TN; i++) { const a = i * 6, q = K * (1 - i / (TN * 1.3)); M[a] += (x0 + ux * seg * i - M[a]) * q; M[a + 1] += (y0 + (uy * 0.6 - 0.05 * (1 - stiff)) * seg * i - M[a + 1]) * q; M[a + 2] += (z0 + uz * seg * i - M[a + 2]) * q; }
        for (let j = 0; j < 4; j++) for (let i = 1; i < TN; i++) { const a = i * 6, p = a - 6; const dx = M[a] - M[p], dy = M[a + 1] - M[p + 1], dz = M[a + 2] - M[p + 2], L = Math.hypot(dx, dy, dz) || 1e-4, e = (L - seg) / L; const wa = i === 1 ? 1 : 0.6, wp = i === 1 ? 0 : 0.4; M[a] -= dx * e * wa; M[a + 1] -= dy * e * wa; M[a + 2] -= dz * e * wa; M[p] += dx * e * wp; M[p + 1] += dy * e * wp; M[p + 2] += dz * e * wp; }
        for (let i = 1; i < TN; i++) { const a = i * 6, g = env.ground(M[a], M[a + 2]) + 0.155 * (1 - 0.72 * (i / TN)) * S; if (M[a + 1] < g) { M[a + 1] = g; M[a + 3] = lerp(M[a + 3], M[a], 0.25); M[a + 5] = lerp(M[a + 5], M[a + 2], 0.25); } }
      }
      for (let i = 0; i < TN; i++) { const a = i * 6, q = i < TN - 1 ? a + 6 : a, p = i < TN - 1 ? a : a - 6; const dx = M[p] - M[q], dy = M[p + 1] - M[q + 1], dz = M[p + 2] - M[q + 2]; r.root(10 + i, 0, 0, 0, Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz)), 0, S); r.pt(10 + i, 0, 1.02, tz(i)); const o = r.o + (10 + i) * 12; r.M[o + 3] = M[a] - r.px; r.M[o + 7] = M[a + 1] - r.py; r.M[o + 11] = M[a + 2] - r.pz; }
    },
  };
}
