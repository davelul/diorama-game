/** The Mouse. To scale. He runs this house, and he would like a word about the cheese. */
import { clamp, clamp01, lerp } from '@/core/math';
import { chomp, ease, flinch, fract, pulse } from '../anim';
import { Leg } from '../rig';
import { hex, PAT, sd, Sculpt, ss, type SdfPrim, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown, eyePair, GOLD, IVORY, onHead } from './parts';

const TN = 12, TL = 0.36; // tail joints
export function mouse(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const mauve = hex('#8f84b0'), dark = hex('#574c7c'), cream = hex('#fff0da'), pink = hex('#ff9fae'), rose = hex('#e2566e'), red = hex('#d92b38'), ink = hex('#241a36');
  // bones: 0 ground, 1 hips, 2 chest, 3 head, 4 snout, 5 jaw, 6/7 ears, 8/9 whiskers, 10..21 tail, 22..33 legs (3 each: front L R, hind L R), 34/35 cheeks, 36 patch, 37/38 scarf ends, 39 loot
  const B = (b: number): Skin => ({ col: mauve, bone: b }), prims: SdfPrim[] = [
    { d: sd.ell([0, 1.26, -1.00], [1.16, 1.14, 1.24]), k: 0.40, skin: B(1) }, { d: sd.ell([0, 1.16, 0.45], [0.88, 0.88, 0.98]), k: 0.40, skin: B(2) },
    { d: sd.mirror(sd.ell([0.80, 0.90, -1.00], [0.52, 0.80, 0.86])), k: 0.18, skin: { ...B(1), bone: (p) => [1, p.x > 0 ? 28 : 31, 0.45 * ss(0.60, 1.05, Math.abs(p.x)) * ss(1.1, 0.5, p.y)] } }, { d: sd.mirror(sd.ell([0.62, 0.84, 0.86], [0.34, 0.52, 0.42])), k: 0.16, skin: { ...B(2), bone: (p) => [2, p.x > 0 ? 22 : 25, 0.5 * ss(0.45, 0.75, Math.abs(p.x)) * ss(0.95, 0.45, p.y)] } }];
  s.sdf(prims, 0.235, [[-1.8, -0.2, -2.7], [1.8, 2.8, 1.8]]);
  s.ball([0, 0.94, 0.60], [0.66, 0.70, 0.90], { col: cream, bone: 2 }, 12, 8); // shirt front
  const C: V3 = [0, 1.58, 1.72], R: V3 = [0.86, 0.76, 0.80]; s.ball(C, R, { col: mauve, bone: 3 }, 18, 12); s.loft({ path: [[0, 1.42, 2.02], [0, 1.34, 2.44], [0, 1.28, 2.82], [0, 1.26, 3.00]], sec: (t) => { const q = lerp(0.60, 0.26, t) * (t > 0.9 ? 0.72 : 1); return [q, q * 0.80]; }, n: 14, m: 8 }, { col: cream, bone: (p) => [3, 4, ss(2.1, 2.6, p.z)] });
  s.ball([0, 1.44, 3.02], [0.165, 0.125, 0.125], { col: rose, gloss: 1, bone: 4 }, 11, 7); s.loft({ path: [[0, 1.10, 2.06], [0, 1.02, 2.40], [0, 1.03, 2.68]], sec: (t) => [lerp(0.42, 0.20, t), lerp(0.18, 0.10, t)], n: 10, m: 5 }, { col: cream, bone: 5 }); s.loft({ path: [[0, 1.17, 2.10], [0, 1.12, 2.44], [0, 1.13, 2.66]], sec: (t) => [lerp(0.36, 0.17, t), 0.05], n: 8, m: 3 }, { col: hex('#7a0f24'), bone: 5 });
  for (const d of [1, -1]) s.loft({ path: [[0.082 * d, 1.13, 2.86], [0.082 * d, 0.98, 2.91], [0.076 * d, 0.80, 2.89]], sec: () => [0.076, 0.034], n: 8, m: 3, e: 4, ts: 'lin' }, { col: hex('#ffe9a8'), col2: GOLD, pat: PAT.trim, a2: d > 0 ? 0.0 : 1.0, gloss: 0.8, bone: 4 }); // one of them is gold
  eyePair(s, C, R, { yaw: 0.50, pitch: 0.20, r: [0.275, 0.305], iris: red, lid: dark, slant: 0.62, bone: 3, up: 0.34, n: 18 });
  { const h = onHead(C, R, 0.50, 0.20, 1.03); s.lens(h.p, [0.345, 0.345, 0.085], 0.62, 0.34, { col: ink, col2: hex('#4b3d72'), pat: PAT.button, gloss: 0.9, bone: 36 }, 16, 2); for (const [a0, a1] of [[0.62, 2.75], [-0.62, -1.25]]) s.film((u, v) => { const a = lerp(a0, a1, v), t = [0.55, 0.80, -0.24], q = (u - 0.5) * 0.15, n = [0.40 * Math.cos(a) - 0.66 * Math.sin(a), 0.16 * Math.cos(a) + 0.74 * Math.sin(a), 0.90 * Math.cos(a) + 0.05 * Math.sin(a)], k = 1.03 / Math.hypot(n[0], n[1], n[2]); return [C[0] + (n[0] * k + t[0] * q) * R[0], C[1] + (n[1] * k + t[1] * q) * R[1], C[2] + (n[2] * k + t[2] * q) * R[2]]; }, 1, a0 > 0 ? 10 : 4, { col: ink, bone: 36 }, a0 > 0); } // an eye patch from somebody's coat
  for (const d of [1, -1]) {
    s.ball([0.56 * d, 1.28, 2.06], [0.34, 0.31, 0.36], { col: cream, bone: d > 0 ? 34 : 35 }, 10, 7); s.tuft([0.14 * d, 2.28, 1.72], [d * 0.25, 1, 0.1], 0.36, 0.12, [0, 1, 0], { col: dark, bone: 3 }, { bend: [d * 0.2, 0, -0.5] });
    const e = d > 0 ? 6 : 7, c: V3 = [0.66 * d, 2.02, 1.40]; for (const side of [false, true]) s.film((u, v) => { const a = (u - 0.5) * 2 * Math.PI, notch = d < 0 ? 1 - 0.24 * Math.max(0, 1 - Math.abs(a - 0.85) / 0.30) : 1, q = Math.min(v, notch), dish = 0.20 * (1 - q * q); return [c[0] + d * (0.26 + Math.sin(a) * q * 0.68), c[1] + 0.52 + Math.cos(a) * q * 0.70, c[2] - dish - 0.12 * Math.sin(a) * q]; }, 18, 3, side ? { col: mauve, bone: e } : { col: pink, col2: mauve, pat: PAT.trim, a2: 0.80, bone: e }, (d < 0) !== side);
    for (let i = 0; i < 3; i++) { const p0: V3 = [0.22 * d, 1.34 - 0.07 * i, 2.70]; s.tube([p0, [p0[0] + d * 0.55, p0[1] + 0.16 - i * 0.14, 2.74], [p0[0] + d * 1.10, p0[1] + 0.10 - i * 0.30, 2.50]], [0.024, 0.022, 0.008], { col: ink, bone: d > 0 ? 8 : 9 }, 4, 5); }
    s.loft({ path: [[0.08 * d, 1.98, 0.84], [0.26 * d, 2.26, 0.56], [0.48 * d, 2.34, 0.16], [0.70 * d, 2.24, -0.22]], sec: (t) => [0.12 + 0.13 * t, 0.034], n: 6, m: 6, ts: 'lin' }, { col: red, col2: cream, pat: PAT.dots, a2: 0.24, uv: (p) => [p.u * 7, p.v * 6], bone: d > 0 ? 37 : 38 });
  }
  { const v0 = s.count; s.ring([0, 0, 0], 0.80, 0.165, { col: red, col2: cream, pat: PAT.dots, a2: 0.24, uv: (p) => [p.u * 22, p.v * 3.5], bone: 2 }, 18, 6); for (let i = v0; i < s.count; i++) { const y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], a = -0.35; s.pos[i * 3 + 1] = 1.22 + y * Math.cos(a) - z * Math.sin(a); s.pos[i * 3 + 2] = 1.12 + z * Math.cos(a) + y * Math.sin(a); const ny = s.nrm[i * 3 + 1], nz = s.nrm[i * 3 + 2]; s.nrm[i * 3 + 1] = ny * Math.cos(a) - nz * Math.sin(a); s.nrm[i * 3 + 2] = nz * Math.cos(a) + ny * Math.sin(a); } }
  for (let i = 0; i < 4; i++) s.lens([[0.34, 0.92, 1.44], [-0.40, 0.86, 1.36], [0.02, 0.76, 1.52], [-0.14, 1.02, 1.54]][i] as V3, [0.20, 0.20, 0.06], [0.3, -0.5, 0.1, -0.2][i], [-0.1, -0.2, -0.4, 0.1][i], { col: GOLD, col2: hex('#fff0a0'), pat: PAT.coin, gloss: 1, bone: 39 }, 11, 1); // your coins, worn
  const tz = (i: number): number => -2.10 - i * TL; s.tube([[0, 1.02, -1.75], ...Array.from({ length: TN }, (_, i): V3 => [0, 1.02, tz(i)]), [0, 1.02, tz(TN) - 0.05]], [0.24, ...Array.from({ length: TN }, (_, i) => 0.175 * (1 - 0.62 * (i / TN))), 0.012], { col: pink, col2: rose, pat: PAT.stripe, a2: 0.34, uv: (p) => [0, p.z * 3.2], bone: (p) => { const q = clamp((-2.10 - p.z) / TL, -1, TN - 1), i = Math.floor(q); return i < 0 ? [1, 10, 0.5 * ss(-1, 0, q)] : [10 + i, 10 + Math.min(TN - 1, i + 1), i < TN - 1 ? ss(0.5, 1, q - i) * 0.5 : 0]; } }, 8, 36);
  let b = 22; const F: { hip: V3; knee: V3; ankle: V3; foot: V3; r: number[]; w: number; ph: number }[] = [
    { hip: [0.60, 0.86, 0.88], knee: [0.72, 0.46, 0.54], ankle: [0.66, 0.19, 0.98], foot: [0.66, 0.08, 1.20], r: [0.25, 0.18, 0.13], w: 0.21, ph: 0 }, { hip: [0.80, 0.98, -1.00], knee: [1.06, 0.62, -0.38], ankle: [1.00, 0.22, -1.22], foot: [1.06, 0.08, -0.46], r: [0.36, 0.25, 0.14], w: 0.26, ph: 0.5 }];
  F.forEach((o, i) => { for (const d of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * d, p[1], p[2]], hip = m(o.hip), knee = m(o.knee), ankle = m(o.ankle), foot = m(o.foot); s.limb(hip, knee, o.r[0], o.r[1], { ...B(b) }, { n: 8, m: 5 }); s.limb(knee, ankle, o.r[1], o.r[2], { col: mauve, col2: pink, pat: PAT.trim, a2: 0.62, bone: b + 1 }, { n: 8, m: 5 });
    const len = i ? 0.44 : 0.34; s.limb(ankle, [foot[0], 0.10, foot[2] + len * 0.4], o.r[2], o.w * 0.92, { col: pink, bone: b + 2 }, { n: 9, m: 5, flat: 0.60 }); for (const q of [-1, 0, 1]) s.limb([foot[0] + q * o.w * 0.62, 0.085, foot[2] + len * 0.35], [foot[0] + q * o.w * 0.86, 0.075, foot[2] + len], 0.090, 0.072, { col: pink, col2: ink, pat: PAT.trim, a2: 0.82, bone: b + 2 }, { n: 6, m: 4 });
    legs.push(new Leg({ hip, knee, ankle, foot, bone: b, ph: (o.ph + (d > 0 ? 0 : 0.5)) % 1 })); b += 3;
  } });
  crown(s, [0, 2.28, 1.66], 0.34, 3); s.paint(0.1, 1.1, 0.6); const MT = TN * 6;
  return {
    type: 'mouse', bones: 40, body: s.build(), top: 3.5, head: [3, 0, 2.35, 1.9], foot: [1.35, 2.3], dieDur: 2.6, dust: '#fff0da', dust2: '#8f84b0', half: 1.7,
    pose(r, v, env) {
      const dead = v.death >= 0, S = v.scale; if (!v.mem) { v.mem = new Float32Array(MT + 2); v.mem[MT] = -1; } const M = v.mem;
      const chg = v.act === 'charge' ? v.actW : 0, wind = v.act === 'windup' ? v.actW : 0, eat = v.act === 'eat' ? v.actW : 0, roar = v.act === 'roar' ? v.actW : 0, sweep = v.act === 'sweep' ? v.actW : 0, steal = v.act === 'steal' ? v.actW : 0; const born = ease(v.age / 0.8);
      const stride = lerp(1.55, 2.7, chg), c = v.walk / (stride * S), run = v.run, t = v.clock, br = Math.sin(t * 2.6 + v.seed * 6), sn = Math.sin(t * 21) * (0.5 + 0.5 * Math.sin(t * 1.3 + v.seed * 5)) * (1 - v.sleep); const spin = sweep ? ease((v.actP - 0.12) / 0.75) * Math.PI * 2 : 0;
      r.root(0, v.x, v.y - (1 - born) * 2.2 * S, v.z, v.yaw + spin, v.pitch - (1 - born) * 0.5, v.roll, S);
      const gal = Math.sin(c * 6.283) * run, trot = Math.sin(c * 12.566) * run; const up = Math.max(roar, eat * 0.85, steal * 0.4), k = dead ? ease(v.death / 0.8) : 0;
      let y = 0.035 * trot * (1 - chg) + 0.20 * chg * gal - 0.16 * wind - 0.30 * v.sleep + 0.012 * br, pit = 0.05 * trot * (1 - chg) + 0.16 * chg * Math.cos(c * 6.283) - 0.62 * up + 0.10 * wind, z = -0.25 * wind + 0.04 * Math.sin(t * 34) * wind - 0.10 * 0.5 * Math.max(0, flinch(v)); const rol = Math.sin(c * 6.283) * 0.045 * run * (1 - chg) + 0.12 * v.stun * Math.sin(t * 7) + v.deathDir * k * 1.62; if (dead) { y = 0.35 * Math.sin(Math.PI * clamp01(v.death / 0.8)) - 0.34 * k; pit = 0; z = 0; } y += 0.32 * up;
      if (v.attack > 0.01 && !eat) { const q = fract(t * 1.3 + v.seed); z += (q < 0.6 ? -0.2 * ease(q / 0.6) : 0.5 * pulse((q - 0.6) / 0.4)) * v.attack; }
      r.joint(1, 0, 0, 0.85, -1.05, pit, v.confuse * 0.3 * Math.sin(t * 3) - Math.sin(c * 6.283) * 0.05 * run, rol, 0, y, z);
      r.joint(2, 1, 0, 1.15, -0.30, -0.10 * chg * Math.cos(c * 6.283 + 0.6) - 0.16 * up + 0.10 * wind + 0.02 * br, clamp(v.turn * 0.14, -0.35, 0.35) + Math.sin(c * 6.283) * 0.08 * run * (1 - chg), 0, 0, 0, 0, 1 + 0.012 * br);
      const sniff = Math.max(0, Math.sin(t * 0.7 + v.seed * 4)) * (1 - run * 0.5) * (1 - v.sleep); const chew = eat * Math.sin(t * 26);
      r.joint(3, 2, 0, 1.38, 1.12, -0.10 * trot * (1 - chg) + 0.55 * up - 0.18 * sniff + 0.10 * eat + 0.30 * v.sleep + 0.05 * chew * 0.5 - 0.22 * 0.5 * Math.max(0, flinch(v)) + 0.15 * chg - 0.25 * roar, clamp(v.turn * 0.20, -0.5, 0.5) + 0.18 * Math.sin(t * 0.9 + v.seed * 3) * (1 - chg) * (1 - v.sleep), 0.08 * Math.sin(t * 1.1) + (dead ? -v.deathDir * 0.2 * k : 0));
      r.joint(4, 3, 0, 1.30, 2.35, 0.05 * sn - 0.03 * sniff, 0.035 * Math.sin(t * 17), 0, 0, 0.010 * sn, 0); const open = Math.max(roar * 0.55, eat * (0.16 + 0.16 * Math.sin(t * 26)), v.attack * 0.35 * pulse(fract(t * 1.3 + v.seed)), dead ? 0.15 * k : 0); r.joint(5, 3, 0, 1.16, 2.04, open, 0, 0);
      for (const d of [1, -1]) { const tw = Math.max(0, Math.sin(t * 1.9 + d * 2.1 + v.seed * 7) - 0.86) * 5 * Math.sin(t * 30); r.joint(d > 0 ? 6 : 7, 3, 0.66 * d, 2.02, 1.40, -0.12 - 0.55 * Math.max(chg, wind * 0.8) + 0.35 * v.sleep + 0.10 * tw + v.swZ * 0.0, d * (0.30 - 0.20 * sniff + 0.3 * Math.max(chg, wind)), d * (-0.10 - 0.15 * v.sleep) + 0.08 * tw); r.joint(d > 0 ? 8 : 9, 4, 0.22 * d, 1.30, 2.68, 0.07 * Math.sin(t * 19 + d), d * (0.10 * sn - 0.20 * sniff + 0.25 * chg), d * 0.06 * Math.sin(t * 13)); }
      const cheeky = Math.max(v.loot, eat * 0.6, steal), hop = Math.sin(c * 12.566 - 0.9) * run; for (const d of [1, -1]) { const k = 1 + 0.42 * cheeky + 0.05 * Math.sin(t * 26) * eat; r.joint(d > 0 ? 34 : 35, 3, 0.45 * d, 1.30, 1.98, 0, 0, d * 0.05 * hop, 0, 0.02 * hop, 0, k); r.joint(d > 0 ? 37 : 38, 2, 0.08 * d, 1.98, 0.84, 0.10 + 0.10 * Math.sin(t * 5.1 + d) - 0.10 * run - 0.35 * chg, d * 0.12 * Math.sin(t * 3.7 + d * 2) - v.turn * 0.06, 0); }
      // the patch: sewn on for show. In the last act it flies off and the other eye is the angry one
      const M2 = MT + 1; if (v.phase > 0.9 && !v.fresh) M[M2] = Math.min(9, M[M2] + v.dt); else if (v.phase < 0.6) M[M2] = 0; const pt = M[M2]; if (pt <= 0) r.joint(36, 3, 0, 1.7, 2.2, 0, 0, 0); else if (pt < 1.1) r.joint(36, 3, 0.42, 1.74, 2.36, pt * 9, pt * 5, pt * 3, 0.9 * pt, 2.6 * pt - 3.6 * pt * pt, 1.2 * pt, 1 - 0.3 * pt); else r.hide(36);
      if (v.loot > 0.05) r.joint(39, 2, 0, 1.2, 0.9, 0.12 * hop, 0, 0.06 * Math.sin(t * 3), 0, 0, 0, ease(v.loot)); else r.hide(39); v.mouth = Math.max(v.mouth, open);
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
void IVORY; void chomp; void flinch;
