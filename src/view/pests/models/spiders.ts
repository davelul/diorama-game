/** The house spider, a grande dame of 1974, and her many children. */
import { clamp01, lerp } from '@/core/math';
import { bite, chomp, ease, feel, flinch, fract, pulse, stand, stepFeet, walkPegs } from '../anim';
import { Leg, type Peg } from '../rig';
import { hex, PAT, prof, Sculpt, ss, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown, eyePair, GOLD, IVORY, mouth, onHead, pegPair } from './parts';

export function spiderling(): PestModel {
  const s = new Sculpt(), legs: Peg[] = []; const rust = hex('#e8642a'), cream = hex('#ffdf9e'), choc = hex('#5a2030'); // 1 body, 2 abdomen, 3.. legs
  const C: V3 = [0, 0.255, 0.10], R: V3 = [0.205, 0.180, 0.185]; s.ball(C, R, { col: rust, bone: 1 }, 10, 7); s.ball([0, 0.285, -0.17], [0.185, 0.175, 0.20], { col: rust, col2: cream, pat: PAT.stripe, a2: 0.42, uv: (p) => [0, p.v * 3 + Math.abs(p.x) * 3.2], gloss: 0.6, bone: 2 }, 10, 7);
  for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.0; s.tuft([Math.sin(a) * 0.12, 0.40, 0.08 - 0.04 * Math.cos(a)], [Math.sin(a) * 0.9, 0.8, -0.8], 0.14, 0.050, [Math.sin(a), 0.9, 0], { col: choc, bone: 1 }); }
  eyePair(s, C, R, { yaw: 0.46, pitch: 0.20, r: [0.108, 0.122], iris: hex('#7be03c'), lid: choc, slant: 0.10, bone: 1, up: 0.42 }); for (const d of [1, -1]) { const h = onHead(C, R, 1.12 * d, 0.62); s.lens(h.p, [0.042, 0.042, 0.03], h.yaw, h.pitch, { col: hex('#7be03c'), col2: choc, gloss: 0.02 * d, pat: PAT.bead, bone: 1 }, 7, 1); } mouth(s, C, R, { pitch: -0.48, r: [0.066, 0.052], skin: rust, fang: 1, bone: 1 });
  let b = 3; for (const [z, kx, kz, fx, fz, ph] of [[0.14, 0.26, 0.30, 0.32, 0.42, 0], [0.07, 0.36, 0.12, 0.45, 0.15, 0.5], [0.0, 0.35, -0.10, 0.44, -0.18, 0], [-0.06, 0.26, -0.28, 0.32, -0.46, 0.5]] as const) b = pegPair(s, legs, b, ph, { hip: [0.10, 0.23, z], knee: [kx, 0.46, z * 0.4 + kz], foot: [fx, 0, fz], r: [0.036, 0.034, 0.026], skin: { col: choc }, sock: cream, n: 5, m: 5 });
  s.paint(0.03, 0.30, 0.6);
  return {
    type: 'spiderling', bones: b, body: s.build(), top: 0.58, head: [1, 0, 0.42, 0.12], foot: [0.36, 0.38], dieDur: 0.24, dust: '#ffdf9e', dust2: '#e8642a', half: 0.28,
    pose(r, v) { stand(r, v, { h: 0.22, stride: 0.55, bob: 0.05, lunge: 0.18, waddle: 0.05 }); r.joint(2, 1, 0, 0.26, -0.02, 0.08 * Math.sin(v.clock * 5 + v.seed * 9) - 0.12 * v.run, 0.16 * Math.sin((v.walk / v.scale) * 9), 0, 0, 0, 0, 1 + 0.03 * Math.sin(v.clock * 4)); walkPegs(r, v, legs, { stride: 0.55, duty: 0.52, lift: 0.13 }); },
  };
}

export function spider(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const aub = hex('#6b2f56'), plum = hex('#8d3f6c'), beige = hex('#f4d9a2'), sand = hex('#e8b860'), hair = hex('#3a1c38'), orange = hex('#ff7a1f'), web = hex('#fbf6ff'), must = hex('#ffc93a');
  // 1 thorax, 2 abdomen, 3 spinnerets, 4/5 fangs, 6 7 / 8 9 arms, 10 head, 11 bun, 12.. legs (3 each)
  s.ball([0, 1.14, 0.30], [0.66, 0.46, 0.66], { col: aub, bone: 1 }, 14, 9);
  const as = prof([[0, 0.10], [0.10, 0.60], [0.35, 1.02], [0.62, 1.10], [0.86, 0.70], [1, 0.08]]), ap = (t: number): V3 => [0, 1.42 + 0.34 * Math.sin(t * 2.6), -0.10 - 2.10 * t];
  s.loft({ path: ap, sec: (t) => [as(t), as(t) * 0.97], n: 20, m: 15 }, { col: beige, col2: sand, pat: PAT.wallpaper, uv: (p) => [p.u * 8, p.v * 5.0 + 0.2], gloss: 0.8, bone: 2 }); // four seams of wallpaper, well hung
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; s.tuft([Math.sin(a) * 0.16, 1.42 + Math.cos(a) * 0.16, -2.12], [Math.sin(a) * 0.5, Math.cos(a) * 0.5, -1], 0.42, 0.12, [Math.sin(a), Math.cos(a), -0.2], { col: hair, col2: orange, bone: 3 }, { flat: 0.7 }); }
  // the ruff, tatted by herself
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, x = Math.sin(a), y = Math.cos(a), w = i % 2 ? 0.05 : -0.05; s.loft({ path: [[x * 0.34, 1.26 + y * 0.30, 0.72], [x * 0.62, 1.28 + y * 0.56, 0.78 + w], [x * 0.86, 1.30 + y * 0.78, 0.72 + w]], sec: (t) => [0.155 * Math.sin(Math.PI * (0.25 + 0.70 * t)) + 0.02, 0.028], n: 5, m: 3, ts: 'lin', up: [0, 0, 1] }, { col: web, col2: hex('#cdb4ee'), pat: PAT.stripe, a2: 0.22, uv: (p) => [0, p.v * 3 + 0.1], bone: 1 }); }
  const C: V3 = [0, 1.40, 1.12], R: V3 = [0.56, 0.50, 0.46]; s.ball(C, R, { col: plum, bone: 10 }, 16, 11);
  eyePair(s, C, R, { yaw: 0.52, pitch: 0.06, r: [0.250, 0.270], iris: hex('#3ee07a'), lid: hex('#c9a2ff'), slant: 0.34, bone: 10, up: 0.24, n: 18 }); mouth(s, C, R, { pitch: -0.52, r: [0.185, 0.130], skin: plum, fang: 1, bone: 10 });
  for (const d of [1, -1]) {
    for (const [ya, pi, q] of [[0.30, 0.58, 0.085], [0.88, 0.50, 0.080], [1.16, 0.14, 0.070]] as const) { const h = onHead(C, R, ya * d, pi); s.lens(h.p, [q, q, q * 0.6], h.yaw, h.pitch, { col: hex('#3ee07a'), col2: hair, gloss: 0.3 * d, pat: PAT.bead, bone: 10 }, 9, 1); } // six more that keep watch
    for (const [ya, pi, k] of [[0.94, 0.30, 0.9], [0.88, 0.42, 1.0], [0.76, 0.52, 0.9]] as const) { const h = onHead(C, R, ya * d, pi, 1.02); s.tuft(h.p, [d * 1.0, 0.65 * k, 0.45], 0.25, 0.042, [0, 0.4, 1], { col: hair, bone: 10 }, { flat: 0.5 }); }
    const cb = d > 0 ? 4 : 5; s.tube([[0.15 * d, 1.08, 1.42], [0.20 * d, 0.90, 1.52], [0.16 * d, 0.74, 1.50], [0.08 * d, 0.62, 1.42]], [0.110, 0.105, 0.070, 0.006], { col: hair, col2: orange, pat: PAT.trim, a2: 0.62, gloss: 0.9, bone: cb }, 8, 8);
    s.ball([0.55 * d, 1.22, 1.14], 0.075, { col: GOLD, gloss: 1, bone: 10 }, 7, 5); s.ball([0.57 * d, 1.08, 1.14], [0.060, 0.080, 0.060], { col: orange, gloss: 1, bone: 10 }, 7, 5); // earrings, though she has no ears
    const pb = d > 0 ? 6 : 8; s.limb([0.36 * d, 1.02, 0.98], [0.62 * d, 0.98, 1.48], 0.10, 0.085, { col: aub, bone: pb }, { n: 7, m: 5 }); s.limb([0.62 * d, 0.98, 1.48], [0.50 * d, 0.92, 1.92], 0.090, 0.120, { col: web, bone: pb + 1 }, { n: 7, m: 5 }); // gloves
  }
  const H = (y: number, q: number): void => { s.ball([0, y, 0.98 - (y - 1.7) * 0.14], [q, 0.185, q * 0.94], { col: hair, col2: hex('#6a3a70'), pat: PAT.stripe, a2: 0.24, uv: (p) => [0, p.u * 9 + p.v * 3], bone: 11 }, 11, 7); }; H(1.80, 0.46); H(2.04, 0.40); H(2.26, 0.30); H(2.44, 0.18);
  s.tube([[0.52, 2.30, 1.02], [-0.02, 2.10, 1.10], [-0.56, 1.90, 1.18]], 0.030, { col: hex('#d8dfec'), gloss: 1, bone: 11 }, 5, 2); s.ball([0.60, 2.33, 1.01], 0.105, { col: orange, gloss: 1, bone: 11 }, 9, 6);
  let b = 12; const L: { hip: V3; knee: V3; ankle: V3; foot: V3; ph: number }[] = [
    { hip: [0.42, 1.06, 0.72], knee: [1.00, 2.10, 1.62], ankle: [1.42, 0.92, 2.42], foot: [1.62, 0, 2.90], ph: 0 }, { hip: [0.56, 1.06, 0.48], knee: [1.52, 2.20, 0.92], ankle: [2.34, 0.90, 1.22], foot: [2.70, 0, 1.36], ph: 0.5 },
    { hip: [0.56, 1.06, 0.18], knee: [1.50, 2.06, 0.02], ankle: [2.24, 0.84, -0.26], foot: [2.56, 0, -0.40], ph: 0 }, { hip: [0.44, 1.08, -0.10], knee: [1.16, 2.22, -0.92], ankle: [1.70, 0.94, -2.02], foot: [1.92, 0, -2.58], ph: 0.5 }];
  const stock = (k: number, o = 0): Skin => ({ col: aub, col2: must, pat: PAT.stripe, a2: 0.46, uv: (p) => [0, p.v * k + o] });
  for (const o of L) for (const d of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * d, p[1], p[2]], hip = m(o.hip), knee = m(o.knee), ankle = m(o.ankle), foot = m(o.foot);
    s.limb(hip, knee, 0.165, 0.125, { col: aub, gloss: 0.5, bone: b }, { n: 9, m: 7, belly: 0.05 }); s.ball(knee, 0.145, { col: must, gloss: 0.7, bone: b + 1 }, 8, 5); s.limb(knee, ankle, 0.115, 0.078, { ...stock(5, 0.3), bone: b + 1 }, { n: 8, m: 7 }); s.tube([ankle, [(ankle[0] + foot[0]) / 2, (ankle[1] + foot[1]) / 2, (ankle[2] + foot[2]) / 2], [foot[0], 0.05, foot[2]]], [0.078, 0.062, 0.050], { col: hair, bone: b + 2 }, 7, 4); s.ball([foot[0], 0.07, foot[2]], [0.105, 0.075, 0.125], { col: hair, gloss: 0.9, bone: b + 2 }, 7, 5);
    legs.push(new Leg({ hip, knee, ankle, foot, bone: b, ph: o.ph + (d > 0 ? 0 : 0.5) })); b += 3;
  }
  crown(s, [0, 2.52, 0.88], 0.24, 11); s.paint(0.15, 1.0, 0.6); const mid = [0, 1, 1, 0, 0, 1, 1, 0], NF = 80;
  return {
    type: 'spider', bones: b, body: s.build(), top: 3.0, head: [10, 0, 2.6, 1.0], foot: [1.5, 1.7], dieDur: 2.4, dust: '#f4d9a2', dust2: '#8d3f6c', half: 1.4,
    pose(r, v, env) {
      if (!v.mem) v.mem = new Float32Array(NF + 4); const dead = v.death >= 0, rear = Math.max(v.act === 'roar' ? v.actW : 0, v.act === 'spit' ? v.actW * 0.6 * ease(v.actP / 0.4) * (1 - ease((v.actP - 0.85) / 0.15)) : 0, v.attack * 0.25), brood = v.act === 'summon' ? v.actW : 0, spit = v.act === 'spit' ? pulse((v.actP - 0.45) / 0.5) * v.actW : 0;
      const k = dead ? ease(v.death / 0.75) : 0, tw = dead ? Math.sin(v.death * 22) * 0.06 * Math.max(0, 1 - v.death / 1.4) : 0; r.root(0, v.x, v.y, v.z, v.yaw, v.pitch * 0.5, v.roll * 0.5, v.scale);
      const br = Math.sin(v.clock * 1.7 + v.seed * 6), step = (v.walk / v.scale) * 1.9, f = flinch(v); let y = 0.045 * br + 0.07 * Math.sin(step * 2) * v.run - 0.42 * v.sleep - 0.16 * brood + 0.22 * rear, p = -0.05 - 0.40 * rear + 0.16 * brood - 0.05 * f, ro = Math.sin(step) * 0.055 * v.run + Math.sin(v.clock * 6) * 0.10 * v.stun, z = 0.45 * spit - 0.06 * f; const yw = v.turn * 0.05 + Math.sin(step) * 0.05 * v.run + v.confuse * 0.4 * Math.sin(v.clock * 3) + 0.06 * Math.sin(v.clock * 14) * (v.act === 'roar' ? v.actW : 0);
      if (v.attack > 0.01) { const q = chomp(v); z += (q < 0 ? q * 0.25 : q * 0.55) * v.attack; p += (q > 0 ? 0.25 * q : 0) * v.attack; } if (dead) { y = Math.sin(Math.PI * clamp01(v.death / 0.75)) * 0.7 - 0.30 * k; ro = v.deathDir * Math.PI * k; p = 0.1 * k; z = 0; }
      r.joint(1, 0, 0, 1.12, 0.30, p, yw, ro, 0, y, z);
      r.joint(2, 1, 0, 1.22, -0.10, 0.06 * br - 0.50 * brood + 0.28 * rear + 0.06 * Math.sin(step * 2 + 1) * v.run + 0.12 * k, -yw * 0.8 + 0.07 * Math.sin(v.clock * 1.1), Math.sin(step + 0.8) * 0.08 * v.run, 0, 0, 0, 1 + 0.018 * br + 0.09 * brood * Math.sin(v.clock * 11) + 0.10 * (v.act === 'spit' ? v.actW * (1 - spit) * ease(v.actP / 0.4) : 0)); r.joint(3, 2, 0, 1.42, -2.10, 0.3 * Math.sin(v.clock * 3) + 0.6 * brood, 0.2 * Math.sin(v.clock * 2.3), 0);
      r.joint(10, 1, 0, 1.22, 0.76, 0.06 * Math.sin(v.clock * 1.3) + 0.30 * rear + 0.35 * v.sleep - 0.25 * spit, 0.20 * Math.sin(v.clock * 0.8 + v.seed * 5) * (1 - rear) * (1 - v.sleep), 0.10 * Math.sin(v.clock * 0.6) + (dead ? 0 : 0.05 * Math.sin(step) * v.run)); r.joint(11, 10, 0, 1.68, 0.98, -0.05 * Math.sin(step * 2 - 0.8) * v.run - 0.12 * f - 0.10 * rear, 0, 0.07 * Math.sin(step - 0.9) * v.run + 0.03 * Math.sin(v.clock * 1.6));
      const gape = Math.max(bite(v) * 0.8, rear, spit); for (const d of [1, -1]) { r.joint(d > 0 ? 4 : 5, 10, 0.15 * d, 1.08, 1.42, -0.45 * gape, d * (0.05 + 0.30 * gape), 0); const w = Math.sin(v.clock * 3.3 + d * 1.4) * 0.16 + Math.sin(v.clock * 2.1 + d) * 0.12, pb = d > 0 ? 6 : 8; r.joint(pb, 1, 0.36 * d, 1.02, 0.98, w * 0.7 - 0.8 * rear, d * (0.1 + 0.3 * rear), 0); r.joint(pb + 1, pb, 0.62 * d, 0.98, 1.48, -w - 0.6 * rear, d * (w * 0.5 - 0.3), 0); }
      stepFeet(r, v, env, legs, v.mem, { group: mid, reach: 0.66, dur: 0.24, lift: 0.60, lead: 0.26 }); const M = v.mem;
      for (let i = 0; i < legs.length; i++) {
        const l = legs[i], F = l.d.foot, H2 = l.d.hip, d = l.side; let x = M[i * 10], fy = M[i * 10 + 1], fz = M[i * 10 + 2];
        if (dead) { const c = ease((v.death - 0.05) / 0.7); r.pt(1, lerp(F[0], H2[0] + d * 0.55, c), lerp(F[1], -0.10 + tw * (1 + (i % 3)), c), lerp(F[2], H2[2] * 1.5 + 0.2, c)); x = lerp(x, r.px, c); fy = lerp(fy, r.py, c); fz = lerp(fz, r.pz, c); }
        else if (i < 2 && rear > 0.02) { const w = Math.sin(v.clock * 7 + i * 1.7) * 0.18; r.pt(1, d * 1.45, 2.55 + w, 2.35 - w * 0.5); const q = ease(Math.min(1, rear * 1.5)); x = lerp(x, r.px, q); fy = lerp(fy, r.py, q); fz = lerp(fz, r.pz, q); } else if (v.act === 'sweep') fy += 0.5 * pulse(fract(v.actP * 2 + i * 0.2)) * v.actW;
        r.leg(l, 1, x, fy, fz, v.scale, 0.0);
      }
      if (!dead && !v.act && v.attack < 0.1) v.blink = Math.max(v.blink, 0.30 * (1 - v.phase)); // heavy lidded, until she is not
    },
  };
}
void ss; void feel; void IVORY;
