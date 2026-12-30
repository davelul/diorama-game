/** Earwig, weevil and the stag beetle. */
import { lerp } from '@/core/math';
import { bite, ease, feel, fract, pulse, stand, walkLegs } from '../anim';
import { Leg } from '../rig';
import { hex, mixc, PAT, prof, Sculpt, ss, type Skin } from '../sculpt';
import type { PestModel } from '../types';
import { elytron } from './crawlers';
import { eyes, legPair, spine } from './parts';

export function earwig(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const chest = hex('#4a1a0d'), dark = hex('#1c0b08'), tan = hex('#c47a2c'), straw = hex('#e3b35c'), amber = hex('#d9691a');
  // bones: 1 thorax, 2 head, 3/4 feelers, 5/6 feeler tips, 7 8 9 abdomen, 10/11 forceps, 12.. legs
  const zs = [-0.10, -0.32, -0.54]; const back = spine(zs, 7, 0.5);
  const aw = prof([[0, 0.12], [0.2, 0.185], [0.5, 0.215], [0.8, 0.19], [0.95, 0.14], [1, 0.06]]);
  s.loft({ path: (t) => [0, 0.20, -0.02 - 0.72 * t], sec: (t) => { const f = fract(t * 7.5), k = 1 + 0.10 * (f - 0.4); const w = aw(t) * k; return [w, w * 0.62, w * 0.5]; }, n: 16, m: 40, ts: 'lin' },
    { col: (p) => mixc(mixc(chest, hex('#7d2f10'), 0.6 * ss(0.10, 0.20, Math.abs(p.x))), dark, 0.75 * ss(0.72, 0.95, fract(p.v * 7.5))), rough: 0.22, pat: PAT.lacquer, bone: back });
  // short jacket: folded wing cases
  for (const d of [1, -1]) s.sheet((u, v) => { const a = u * 1.75; return [d * (0.008 + 0.185 * Math.sin(a) * (0.92 + 0.12 * v)), 0.205 + 0.145 * Math.cos(a), 0.16 - 0.37 * v - 0.04 * u * v]; }, 7, 6, 0.028, { col: (p) => mixc(tan, hex('#8a4517'), ss(0.35, 0.9, p.u)), rough: 0.4, pat: PAT.band, bone: 1 }, d < 0);
  s.loft({ path: (t) => [0, 0.235 - 0.03 * t, 0.13 + 0.20 * t], sec: (t) => { const q = Math.min(1, Math.min(t, 1 - t) * 9 + 0.55); return [lerp(0.215, 0.185, t) * q, 0.115 * q, 0.09 * q]; }, e: 2.9, n: 16, m: 9 }, { col: (p) => mixc(hex('#6a2a10'), straw, ss(0.135, 0.17, Math.abs(p.x))), rough: 0.3, pat: PAT.band, bone: 1 });
  s.loft({ path: (t) => [0, 0.235 - 0.045 * t, 0.31 + 0.27 * t], sec: (t) => { const r = prof([[0, 0.05], [0.2, 0.135], [0.5, 0.165], [0.8, 0.12], [1, 0.03]])(t); return [r, r * 0.68]; }, n: 14, m: 12 }, { col: hex('#9c3a14'), rough: 0.24, pat: PAT.lacquer, bone: 2 });
  eyes(s, [0.135, 0.265, 0.455], [0.040, 0.045, 0.052], 2);
  for (const d of [1, -1]) {
    const a = d > 0 ? 3 : 4; s.tube([[0.07 * d, 0.25, 0.54], [0.17 * d, 0.33, 0.67], [0.27 * d, 0.36, 0.82]], [0.019, 0.017, 0.016], { col: straw, rough: 0.45, bone: a }, 5, 6);
    s.tube([[0.27 * d, 0.36, 0.82], [0.37 * d, 0.35, 0.97], [0.45 * d, 0.28, 1.12]], [0.018, 0.016, 0.010], { col: tan, rough: 0.45, bone: a + 2 }, 5, 6);
    s.tube([[0.055 * d, 0.175, 0.55], [0.085 * d, 0.16, 0.62], [0.02 * d, 0.155, 0.66]], [0.032, 0.026, 0.008], { col: dark, rough: 0.2, pat: PAT.lacquer, bone: 2 }, 5, 5, 0.7);
    // the forceps
    const b = d > 0 ? 10 : 11; s.tube([[0.055 * d, 0.20, -0.71], [0.155 * d, 0.205, -0.80], [0.205 * d, 0.215, -0.95], [0.155 * d, 0.225, -1.10], [0.035 * d, 0.232, -1.18]], [0.070, 0.062, 0.048, 0.036, 0.010], { col: (p) => mixc(amber, hex('#3a0f08'), ss(0.55, 1, p.v)), rough: 0.16, pat: PAT.lacquer, bone: b }, 8, 18, 0.75);
    s.limb([0.135 * d, 0.21, -0.86], [0.075 * d, 0.21, -0.875], 0.028, 0.010, { col: hex('#7d2a0c'), rough: 0.2, pat: PAT.lacquer, bone: b }, { n: 5, m: 4 });
  }
  const F: Skin = { col: straw, rough: 0.38, pat: PAT.band }, T: Skin = { col: hex('#d39a44'), rough: 0.4 }; let b = 12;
  for (const [z, kz, fz, ph] of [[0.26, 0.12, 0.24, 0], [0.12, 0.0, -0.06, 0.5], [-0.02, -0.12, -0.32, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.12, 0.17, z], knee: [0.31, 0.27, z + kz], foot: [0.45, 0, z + fz], r: [0.046, 0.032, 0.022, 0.018], femur: F, tibia: T, claw: 0.05 });
  s.bakeAO(1);
  return {
    type: 'earwig', bones: b, body: s.build(), top: 0.85, foot: [0.40, 0.75], dieDur: 0.95, dust: '#a2521f', dust2: '#e3b35c', half: 0.6,
    pose(r, v) {
      stand(r, v, { h: 0.20, back: 0.14, bob: 0.025, stride: 0.85, lunge: 0.20 });
      const w = v.walk / v.scale * 5.4, live = v.death >= 0 ? Math.max(0, 1 - v.death * 2) : 1, rear = Math.max(v.attack, v.hit * 0.5) * live; const p = fract(v.clock * 1.9 + v.seed), snap = p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.12);
      r.joint(2, 1, 0, 0.22, 0.32, 0.05 + 0.3 * v.sleep, Math.sin(v.clock * 1.6 + v.seed * 5) * 0.16 + v.turn * 0.05, 0);
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.6); r.joint(d > 0 ? 3 : 4, 2, 0.07 * d, 0.25, 0.54, x, y, 0); r.joint(d > 0 ? 5 : 6, d > 0 ? 3 : 4, 0.27 * d, 0.36, 0.82, Math.sin(v.clock * 5.1 + d * 2 + v.seed * 9) * 0.22, Math.sin(v.clock * 4.3 + d) * 0.15, 0); }
      // tail sways, and lifts scorpion-wise to threaten
      const lift = 0.07 + 0.05 * Math.sin(v.clock * 1.9 + v.seed * 3) + 0.42 * rear; for (let i = 0; i < 3; i++) r.joint(7 + i, i ? 6 + i : 1, 0, 0.20, zs[i] + 0.06, lift * (i ? 1.0 : 0.45), Math.sin(w - 0.7 - i * 0.9) * 0.10 * v.run - v.turn * 0.05, 0);
      const open = 0.16 + 0.10 * Math.sin(v.clock * 2.6 + v.seed * 7) + rear * (0.55 * snap); for (const d of [1, -1]) r.joint(d > 0 ? 10 : 11, 9, 0.05 * d, 0.20, -0.71, 0, -d * open, 0);
      walkLegs(r, v, legs, { stride: 0.85, duty: 0.55, lift: 0.10 });
    },
  };
}

export function weevil(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const teal = hex('#17a6a0'), blue = hex('#1668b8'), ink = hex('#0b1420'), gold = hex('#f0b63a');
  // bones: 1 body, 2 head+rostrum, 3/4 scape, 5/6 club, 7/8 elytra, 9.. legs
  s.loft({ path: (t) => [0, 0.36, 0.20 - 0.78 * t], sec: (t) => { const r = 0.30 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.03)), 0.6); return [r, r * 0.6, r * 0.8]; }, n: 14, m: 10 }, { col: ink, rough: 0.4, bone: 1 });
  const ep = prof([[0, 0.62], [0.12, 0.82], [0.35, 1], [0.6, 0.93], [0.82, 0.62], [0.95, 0.28], [1, 0.02]]);
  const skin: Skin = { col: (p) => { const w = 0.012 * Math.sin(p.u * 11); const d1 = Math.abs(p.v + w - 0.22), d2 = Math.abs(p.v - w * 1.4 - 0.52), d3 = Math.abs(p.v - 0.79); const band = Math.max(1 - ss(0.045, 0.065, d1), 1 - ss(0.05, 0.07, d2), 1 - ss(0.04, 0.055, d3)); const base = mixc(teal, blue, ss(0.35, 1.0, p.u) * 0.75); const spot = Math.min(Math.hypot((p.u - 0.42) * 1.0, (p.v - 0.36) * 1.5), Math.hypot((p.u - 0.45), (p.v - 0.665) * 1.5), Math.hypot(p.u - 0.18, (p.v - 0.665) * 1.5)); return mixc(mixc(base, ink, band), gold, 1 - ss(0.06, 0.085, spot)); }, rough: 0.3, metal: 0.72, irid: 0.38, pat: PAT.jewel };
  for (const d of [1, -1]) elytron(s, d, { c: [0, 0.34, -0.18], r: [0.375, 0.415, 0.45], cut: 0.14, bone: d > 0 ? 7 : 8, skin, inner: { col: ink, rough: 0.6 }, th: 0.04, nu: 16, nv: 28, prof: ep });
  s.loft({ path: (t) => [0, 0.41 - 0.05 * t, 0.17 + 0.26 * t], sec: (t) => { const q = Math.min(1, Math.min(t, 1 - t) * 7 + 0.5); const r = lerp(0.265, 0.165, t) * q; return [r, r * 1.02]; }, n: 18, m: 10 }, { col: (p) => mixc(mixc(teal, blue, ss(0.05, 0.22, Math.abs(p.x))), ink, 1 - ss(0.025, 0.05, Math.abs(Math.abs(p.x) - 0.10))), rough: 0.32, metal: 0.7, irid: 0.38, pat: PAT.jewel, bone: 1 });
  s.ball([0, 0.375, 0.47], [0.145, 0.14, 0.14], { col: mixc(teal, blue, 0.4), rough: 0.32, metal: 0.65, irid: 0.35, pat: PAT.jewel, bone: 2 }, 14, 9);
  eyes(s, [0.118, 0.43, 0.515], [0.055, 0.062, 0.058], 2);
  // the nose
  s.tube([[0, 0.37, 0.54], [0, 0.365, 0.68], [0, 0.29, 0.83], [0, 0.17, 0.92], [0, 0.085, 0.945]], [0.082, 0.056, 0.047, 0.050, 0.060], { col: (p) => mixc(blue, ink, ss(0.15, 0.6, p.v)), rough: 0.24, metal: 0.35, irid: 0.3, pat: PAT.lacquer, bone: 2 }, 10, 18);
  s.ball([0, 0.078, 0.948], [0.052, 0.036, 0.046], { col: hex('#e8742a'), rough: 0.25, pat: PAT.lacquer, bone: 2 }, 8, 6);
  for (const d of [1, -1]) {
    const a = d > 0 ? 3 : 4; s.tube([[0.035 * d, 0.33, 0.77], [0.15 * d, 0.42, 0.73], [0.255 * d, 0.49, 0.72]], [0.017, 0.014, 0.016], { col: ink, rough: 0.3, bone: a }, 5, 5);
    s.tube([[0.255 * d, 0.49, 0.72], [0.31 * d, 0.45, 0.82], [0.335 * d, 0.385, 0.90]], [0.016, 0.015, 0.018], { col: ink, rough: 0.3, bone: a + 2 }, 5, 4); s.limb([0.335 * d, 0.385, 0.90], [0.345 * d, 0.335, 0.955], 0.028, 0.034, { col: gold, rough: 0.5, bone: a + 2 }, { n: 7, m: 5 });
  }
  const F: Skin = { col: teal, rough: 0.32, metal: 0.65, irid: 0.35, pat: PAT.jewel }, T: Skin = { col: ink, rough: 0.3 }; let b = 9;
  for (const [z, kz, fz, ph] of [[0.22, 0.12, 0.20, 0], [-0.02, 0.02, -0.02, 0.5], [-0.24, -0.10, -0.26, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.20, 0.27, z], knee: [0.43, 0.36, z + kz], foot: [0.52, 0, z + fz], r: [0.050, 0.068, 0.028, 0.026], belly: 0.012, femur: F, tibia: T, claw: 0.065 });
  s.bakeAO(1);
  return {
    type: 'weevil', bones: b, body: s.build(), top: 1.05, foot: [0.45, 0.58], dieDur: 0.95, dust: '#1c9a96', dust2: '#f0b63a', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.34, back: 0.42, bob: 0.03, stride: 0.75 });
      const spit = v.act === 'jam' || v.act === 'spit' ? v.actW : 0, p = v.actP; // draws the nose back, then fires
      const aim = spit * (p < 0.6 ? 0.55 * ease(p / 0.6) : 0.55 - 1.15 * pulse((p - 0.6) / 0.35)); const sniff = Math.sin(v.clock * 4.4 + v.seed * 8) * 0.07 * (1 - spit);
      r.joint(2, 1, 0, 0.38, 0.42, sniff - 0.75 * spit + aim - 0.25 * v.attack + 0.30 * v.sleep, Math.sin(v.clock * 1.3 + v.seed * 5) * 0.22 * (1 - spit), 0, 0, 0, -0.05 * aim);
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.2); r.joint(d > 0 ? 3 : 4, 2, 0.035 * d, 0.33, 0.77, x * 0.6, y, x * d); r.joint(d > 0 ? 5 : 6, d > 0 ? 3 : 4, 0.255 * d, 0.49, 0.72, Math.sin(v.clock * 5.7 + d + v.seed * 7) * 0.25, 0, 0); }
      const open = v.death >= 0 ? 0.55 * ease(v.death / 0.35) : v.hit * v.hit * 0.18; for (const d of [1, -1]) r.joint(d > 0 ? 7 : 8, 1, 0.03 * d, 0.62, 0.18, -open * 0.45, d * open * 0.7, -d * open * 0.25);
      walkLegs(r, v, legs, { stride: 0.75, duty: 0.58, lift: 0.11 });
    },
  };
}

export function stag(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const body = hex('#2c1322'), rich = hex('#5a1c1c'), horn = hex('#7a1d0c'), dark = hex('#160a0c');
  // bones: 1 body, 2 pronotum, 3 head, 4/5 mandibles, 6/7 scape, 8/9 comb, 10/11 elytra, 12.. legs (3 bones each)
  s.loft({ path: (t) => [0, 0.40, 0.25 - 1.32 * t], sec: (t) => { const r = 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.025)), 0.5); return [r, r * 0.45, r * 0.42]; }, n: 16, m: 12 }, { col: dark, rough: 0.35, pat: PAT.band, bone: 1 });
  const ep = prof([[0, 0.80], [0.1, 0.94], [0.35, 1], [0.6, 0.95], [0.82, 0.68], [0.95, 0.32], [1, 0.02]]);
  const shell: Skin = { col: (p) => mixc(mixc(hex('#4a1638'), hex('#174a4a'), ss(0.20, 0.90, p.u)), hex('#0c0709'), (1 - ss(0.0, 0.05, p.u)) * 0.8 + 0.7 * ss(0.93, 1, p.u)), rough: 0.26, metal: 0.5, irid: 0.62, pat: PAT.elytra };
  for (const d of [1, -1]) elytron(s, d, { c: [0, 0.40, -0.45], r: [0.535, 0.36, 0.72], cut: 0.10, bone: d > 0 ? 10 : 11, skin: shell, inner: { col: hex('#4a2012'), rough: 0.6 }, th: 0.06, nu: 14, nv: 22, prof: ep });
  // pronotum: a broad polished yoke with a rim
  s.loft({ path: (t) => [0, 0.44, 0.16 + 0.44 * t], sec: (t) => { const q = Math.min(1, Math.min(t, 1 - t) * 8 + 0.55), rim = 1 + 0.05 * (Math.exp(-Math.pow((t - 0.06) * 24, 2)) + Math.exp(-Math.pow((t - 0.94) * 24, 2))); const w = prof([[0, 0.52], [0.35, 0.57], [0.75, 0.55], [1, 0.45]])(t); return [w * q * rim, lerp(0.32, 0.26, t) * q * rim, 0.22 * q]; }, e: 2.5, n: 24, m: 18 }, { col: (p) => mixc(body, rich, ss(0.36, 0.5, Math.abs(p.x)) * 0.8), rough: 0.2, metal: 0.4, irid: 0.5, pat: PAT.lacquer, bone: 2 });
  // square head with brow ridges
  s.loft({ path: (t) => [0, 0.42 - 0.02 * t, 0.56 + 0.40 * t], sec: (t) => { const q = Math.min(1, Math.min(t, 1 - t) * 8 + 0.55); return [prof([[0, 0.36], [0.3, 0.46], [0.65, 0.44], [1, 0.30]])(t) * q, 0.215 * q, 0.17 * q]; }, e: 3, n: 20, m: 14, disp: (t, a) => 0.05 * Math.exp(-Math.pow((Math.abs(Math.cos(a)) - 0.72) * 6, 2)) * Math.max(0, Math.sin(a)) * ss(0.1, 0.4, t) * ss(1, 0.8, t) }, { col: (p) => mixc(body, rich, 0.5), rough: 0.22, metal: 0.35, irid: 0.42, pat: PAT.lacquer, bone: 3 });
  eyes(s, [0.405, 0.455, 0.845], [0.062, 0.074, 0.088], 3, 12, 9);
  for (const d of [1, -1]) {
    const b = d > 0 ? 4 : 5; const H: Skin = { col: (p) => mixc(mixc(horn, hex('#b23a12'), ss(0.15, 0.55, p.v)), hex('#2a0a08'), ss(0.72, 1, p.v)), rough: 0.16, metal: 0.1, irid: 0.18, pat: PAT.lacquer, bone: b };
    s.tube([[0.24 * d, 0.40, 0.90], [0.43 * d, 0.44, 1.08], [0.545 * d, 0.52, 1.36], [0.505 * d, 0.60, 1.66], [0.33 * d, 0.66, 1.90], [0.20 * d, 0.68, 1.99]], [0.135, 0.115, 0.098, 0.082, 0.050, 0.016], H, 12, 34, 0.72);
    const tooth: Skin = { ...H, col: hex('#7a200c') };
    s.tube([[0.52 * d, 0.535, 1.44], [0.40 * d, 0.55, 1.53], [0.26 * d, 0.575, 1.55]], [0.075, 0.052, 0.012], tooth, 8, 7, 0.72);
    s.tube([[0.44 * d, 0.62, 1.76], [0.45 * d, 0.68, 1.92], [0.40 * d, 0.73, 2.05]], [0.055, 0.042, 0.012], tooth, 8, 7, 0.72);
    for (const [q, l] of [[1.60, 0.055], [1.70, 0.05]] as const) s.limb([0.47 * d, 0.59, q], [(0.47 - 0.09 - l) * d, 0.59, q + 0.02], 0.035, 0.014, tooth, { n: 5, m: 4 });
    s.tube([[0.36 * d, 0.40, 0.95], [0.52 * d, 0.46, 1.02], [0.70 * d, 0.50, 1.00]], [0.030, 0.024, 0.028], { col: dark, rough: 0.25, pat: PAT.lacquer, bone: d > 0 ? 6 : 7 }, 6, 6);
    const c = d > 0 ? 8 : 9; s.tube([[0.70 * d, 0.50, 1.00], [0.80 * d, 0.47, 1.10], [0.86 * d, 0.43, 1.20]], [0.025, 0.022, 0.026], { col: dark, rough: 0.3, bone: c }, 6, 6); for (let i = 0; i < 4; i++) s.limb([(0.79 + i * 0.025) * d, 0.475 - i * 0.012, 1.09 + i * 0.038], [(0.71 + i * 0.03) * d, 0.445 - i * 0.012, 1.15 + i * 0.045], 0.018, 0.026, { col: hex('#c06a24'), rough: 0.5, bone: c }, { n: 5, m: 4 });
    s.limb([0.09 * d, 0.32, 0.95], [0.10 * d, 0.27, 1.05], 0.035, 0.02, { col: hex('#d08a2c'), rough: 0.5, bone: 3 }, { n: 6, m: 4 });
  }
  s.sheet((u, v) => [(u - 0.5) * lerp(0.34, 0.2, v), 0.44 + 0.03 * Math.sin(u * 3.14), 0.92 + 0.11 * v], 6, 4, 0.05, { col: horn, rough: 0.25, pat: PAT.lacquer, bone: 3 });
  const F: Skin = { col: hex('#3a1016'), rough: 0.22, irid: 0.25, pat: PAT.lacquer }, T: Skin = { col: dark, rough: 0.25, pat: PAT.lacquer }; let b = 12;
  for (const [z, x, kx, kz, ax, az, fx, fz, ph] of [[0.40, 0.36, 0.78, 0.22, 0.98, 0.42, 1.08, 0.60, 0], [0.02, 0.38, 0.86, 0.02, 1.10, -0.04, 1.24, -0.08, 0.5], [-0.38, 0.36, 0.78, -0.24, 0.98, -0.52, 1.08, -0.74, 0]] as const) b = legPair(s, legs, b, ph, { hip: [x, 0.33, z], knee: [kx, 0.50, z + kz], ankle: [ax, 0.12, z + az], foot: [fx, 0, z + fz], r: [0.105, 0.080, 0.045, 0.034], femur: F, tibia: T, claw: 0.10, spur: 0.09, n: 8, m: 8 });
  s.bakeAO(1);
  return {
    type: 'stag', bones: b, body: s.build(), top: 1.35, foot: [0.95, 1.35], dieDur: 1.35, dust: '#5a2338', dust2: '#b23a12', half: 0.95,
    pose(r, v) {
      stand(r, v, { h: 0.40, back: 0.40, bob: 0.028, stride: 1.25, lunge: 0.34 });
      const ch = (v.act === 'windup' ? 1 : v.act === 'charge' ? -0.6 : 0) * v.actW, w = v.walk / v.scale * 5.03;
      r.joint(2, 1, 0, 0.42, 0.20, -0.04 - 0.10 * v.attack - 0.12 * ch, Math.sin(w) * 0.03 * v.run + v.turn * 0.05, 0);
      const toss = v.attack * Math.sin(v.clock * 1.9 * 6.283 + v.seed * 6.283 + 2.4); r.joint(3, 2, 0, 0.42, 0.58, 0.04 + Math.sin(v.clock * 1.2 + v.seed * 6) * 0.05 - 0.22 * toss - 0.2 * ch + 0.25 * v.sleep, Math.sin(v.clock * 0.9 + v.seed * 4) * 0.10 + v.turn * 0.07, 0);
      const m = -0.10 + 0.34 * bite(v) + 0.2 * Math.abs(ch); for (const d of [1, -1]) { r.joint(d > 0 ? 4 : 5, 3, 0.24 * d, 0.42, 0.90, 0, d * m, 0); const [x, y] = feel(v, d); r.joint(d > 0 ? 6 : 7, 3, 0.36 * d, 0.40, 0.95, x, y, 0); r.joint(d > 0 ? 8 : 9, d > 0 ? 6 : 7, 0.70 * d, 0.50, 1.0, Math.sin(v.clock * 4.7 + d + v.seed * 7) * 0.22, 0, 0); }
      const open = v.death >= 0 ? 0.5 * ease(v.death / 0.35) : v.hit * v.hit * 0.10 + Math.max(0, ch) * 0.10; for (const d of [1, -1]) r.joint(d > 0 ? 10 : 11, 1, 0.05 * d, 0.62, 0.2, -open * 0.5, d * open * 0.7, -d * open * 0.3);
      walkLegs(r, v, legs, { stride: 1.25, duty: 0.6, lift: 0.17 });
    },
  };
}
