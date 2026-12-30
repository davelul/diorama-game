/** Clothes moth, hornet and the death's-head hawkmoth. */
import { clamp01, lerp, noise2 } from '@/core/math';
import { bite, ease, feel, fract, pulse } from '../anim';
import { Leg, type Rig } from '../rig';
import { FUR, FURMAX, WING } from '../shader';
import { hex, mixc, PAT, prof, Sculpt, ss, type Col, type Pt, type Skin, type V3 } from '../sculpt';
import type { PestModel, PestView } from '../types';
import { EYE, legPair, spine } from './parts';

interface WingShape { root: V3; len: number; lead: (u: number) => number; trail: (u: number) => number; bones: number[]; kind: number; col: Col; rough?: number; nu?: number; nv?: number; camber?: number }
/** Flat rest-pose wing pair in the XZ plane; `bones` lists inner→outer bones for the +X side, `other` for the -X side. */
function wingPair(w: Sculpt, o: WingShape, other: number[]): void {
  for (const d of [1, -1]) {
    const B = d > 0 ? o.bones : other, n = B.length;
    w.film((u, v) => [o.root[0] * d + d * u * o.len, o.root[1] + (o.camber ?? 0.05) * o.len * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.05)) * (1 - u * 0.5), o.root[2] + lerp(o.lead(u), o.trail(u), v)], o.nu ?? 14, o.nv ?? 7,
      { col: o.col, rough: o.rough ?? 0.6, pat: o.kind, bone: (p) => { if (n === 1) return [B[0], 0, 0]; const f = clamp01(p.u) * (n - 1) * 1.15, i = Math.min(n - 1, Math.floor(f)); return [B[i], B[Math.min(n - 1, i + 1)], ss(0, 1, f - i)]; } }, d < 0);
  }
}
const kindFur = (f: Sculpt, k: number): void => { for (let i = 3; i < f.bone.length; i += 4) f.bone[i] = k; };
/** airborne body: root at flight height, banking; falls and tumbles when dead */
function fly(r: Rig, v: PestView, o: { pitch: number; bob: number; wob: number; lift?: number }): void {
  const born = ease(clamp01(v.age / 0.5)); let y = Math.sin(v.clock * 3.1 + v.seed * 9) * o.bob + Math.sin(v.clock * 5.7 + v.seed * 4) * o.bob * 0.4 + (o.lift ?? 0), p = o.pitch + v.run * 0.10 + Math.sin(v.clock * 2.3 + v.seed * 7) * o.wob, rl = v.roll + Math.sin(v.clock * 1.9 + v.seed * 5) * o.wob * 1.6, yw = v.yaw + Math.sin(v.clock * 1.3 + v.seed * 3) * o.wob * 1.4;
  if (v.attack > 0) { const q = fract(v.clock * 1.9 + v.seed); y -= pulse(q) * 0.35 * v.attack; p += (q < 0.5 ? -0.25 : 0.5) * v.attack * pulse(q); }
  if (v.hit > 0) { p -= v.hit * 0.35; rl += v.hit * 0.4 * (v.seed > 0.5 ? 1 : -1); }
  if (v.sleep > 0) { y -= 0.35 * v.sleep; p += 0.35 * v.sleep; }
  if (v.stun > 0) rl += Math.sin(v.clock * 8) * 0.4 * v.stun;
  if (v.confuse > 0) yw += Math.sin(v.clock * 3) * 0.6 * v.confuse;
  if (v.death >= 0) { const k = clamp01(v.death / 0.55); rl += v.deathDir * Math.PI * ease(k); yw += v.deathDir * 3.4 * k; p = lerp(p, 0.1, k); y *= 1 - k; }
  const s = v.scale * (0.5 + 0.5 * born); r.root(0, v.x, v.y, v.z, v.yaw, 0, 0, s); r.root(1, v.x, v.y + y * v.scale, v.z, yw, p, rl, s); // bone 1 rests around the origin
}

export function moth(): PestModel {
  const s = new Sculpt(), w = new Sculpt(), f = new Sculpt(); const gold = hex('#d9b26a'), ginger = hex('#c9702a'), straw = hex('#f0d9a4');
  // bones: 1 body, 2 head, 3/4 feelers, 5 6 / 7 8 forewings, 9 / 10 hindwings, 11 legs, 12 tail
  const body: Skin = { col: (p) => mixc(gold, hex('#a87a3c'), 0.6 * ss(0.4, 0.9, fract(p.v * 6))), rough: 0.7, bone: (p) => [1, 12, ss(-0.05, -0.30, p.z)] };
  const sr = prof([[0, 0.06], [0.12, 0.135], [0.32, 0.155], [0.6, 0.12], [0.9, 0.06], [1, 0.015]]);
  s.loft({ path: (t) => [0, 0, 0.26 - 0.82 * t], sec: (t) => { const a = sr(t) * 0.9; return [a, a]; }, n: 10, m: 12 }, body); f.loft({ path: (t) => [0, 0, 0.26 - 0.82 * t], sec: (t) => { const a = sr(t); return [a, a]; }, n: 14, m: 16 }, body);
  f.ball([0, 0.035, 0.30], [0.125, 0.12, 0.11], { col: ginger, bone: 2 }, 12, 9); s.ball([0, 0.035, 0.30], [0.115, 0.11, 0.10], { col: hex('#7a3f16'), rough: 0.8, bone: 2 }, 10, 7);
  for (const d of [1, -1]) {
    s.ball([0.095 * d, 0.03, 0.355], [0.062, 0.070, 0.060], { ...EYE, bone: 2 }, 11, 8);
    const b = d > 0 ? 3 : 4, A: V3[] = [[0.045 * d, 0.10, 0.37], [0.12 * d, 0.20, 0.52], [0.24 * d, 0.24, 0.66], [0.38 * d, 0.21, 0.76]]; s.tube(A, [0.013, 0.012, 0.010, 0.006], { col: hex('#8a5a26'), rough: 0.5, bone: b }, 4, 9);
    for (let i = 1; i < 9; i++) { const t = i / 9, k = t * 3, j = Math.min(2, Math.floor(k)), u = k - j, P = A[j].map((q, a) => lerp(q, A[j + 1][a], u)) as V3; const l = 0.055 * Math.sin(Math.PI * Math.min(1, t + 0.15)); s.tube([P, [P[0] + d * l * 0.9, P[1] + 0.01, P[2] - l * 0.5]], [0.007, 0.002], { col: ginger, rough: 0.6, bone: b }, 3, 1); s.tube([P, [P[0] - d * l * 0.4, P[1] + 0.01, P[2] + l]], [0.007, 0.002], { col: ginger, rough: 0.6, bone: b }, 3, 1); }
    s.tube([[0.03 * d, -0.03, 0.39], [0.035 * d, 0.0, 0.47], [0.03 * d, 0.05, 0.50]], [0.020, 0.018, 0.010], { col: ginger, rough: 0.8, bone: 2 }, 5, 4);
    for (const [z, l] of [[0.14, 0.20], [0.06, 0.26], [-0.02, 0.32]] as const) s.tube([[0.05 * d, -0.10, z], [0.13 * d, -0.20, z - 0.02], [0.11 * d, -0.20 - l * 0.6, z - 0.12]], [0.018, 0.014, 0.006], { col: hex('#b98a48'), rough: 0.6, bone: 11 }, 4, 5);
  }
  const fl = (u: number): number => 0.08 + 0.10 * Math.sin(u * 2.4) - 0.16 * u * u, hl = (u: number): number => 0.04 - 0.10 * u;
  wingPair(w, { root: [0.07, 0.07, 0.10], len: 0.98, lead: fl, trail: (u) => fl(u) - lerp(0.18, 0.40, Math.sin(u * 2.0)) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 5))), bones: [5, 6], kind: WING.clothes, col: hex('#e8bf72'), rough: 0.45, nu: 14, nv: 6 }, [7, 8]);
  wingPair(w, { root: [0.07, 0.045, -0.04], len: 0.70, lead: hl, trail: (u) => hl(u) - lerp(0.18, 0.44, Math.sin(u * 1.9)) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 4))), bones: [9], kind: WING.clothesHind, col: straw, rough: 0.55, nu: 9, nv: 5 }, [10]);
  f.loft({ path: (t) => [0, 0.01, 0.24 - 0.10 * t], sec: (t) => { const q = Math.sin(Math.PI * t) ** 0.5; return [0.165 * q, 0.16 * q]; }, n: 14, m: 6 }, { col: hex('#f3dca6'), bone: 1 }); // the ruff
  s.bakeAO(0.7, false); kindFur(f, FUR.hair); const fur = f.shells(10, FURMAX, (p, n) => (p.z > 0.2 ? 0.075 + 0.05 * Math.max(0, n[1]) * ss(0.36, 0.24, p.z) : 0.060) * (p.z > 0.33 && Math.abs(p.x) > 0.05 ? 0.35 : 1), { curl: 0.35, density: 0.55 });
  return {
    type: 'moth', bones: 13, body: s.build(), wing: w.build(), fur, top: 0.55, foot: [0.55, 0.45], dieDur: 1.15, dust: '#e8bf72', dust2: '#f3dca6', half: 0.42, flying: true,
    pose(r, v) {
      fly(r, v, { pitch: -0.42, bob: 0.11, wob: 0.07 }); const ph = v.clock * (v.death >= 0 ? 26 : 15.5) + v.seed * 6.28, amp = v.death >= 0 ? 0.9 * Math.max(0.1, 1 - v.death * 1.6) : 1.0 - 0.45 * v.sleep;
      r.joint(2, 1, 0, 0.03, 0.22, 0.32 + Math.sin(v.clock * 2.7 + v.seed * 5) * 0.08, Math.sin(v.clock * 1.6 + v.seed * 6) * 0.18, 0);
      for (const d of [1, -1]) {
        const [x, y] = feel(v, d, 1.1); r.joint(d > 0 ? 3 : 4, 2, 0.045 * d, 0.10, 0.37, x - 0.15, y, 0);
        const a = Math.sin(ph) * amp * 0.95 + 0.30, tw = Math.cos(ph) * 0.38 * amp; r.joint(d > 0 ? 5 : 7, 1, 0.07 * d, 0.07, 0.10, tw, -d * 0.12, d * a); r.joint(d > 0 ? 6 : 8, d > 0 ? 5 : 7, 0.52 * d, 0.07, 0.10, tw * 0.5, 0, d * Math.sin(ph - 1.0) * 0.42 * amp);
        r.joint(d > 0 ? 9 : 10, 1, 0.07 * d, 0.045, -0.04, tw * 0.6, 0, d * (Math.sin(ph - 0.5) * amp * 0.80 + 0.18));
      }
      r.joint(11, 1, 0, -0.10, 0.08, 0.25 + Math.sin(v.clock * 2.9 + v.seed * 5) * 0.15, 0, Math.sin(v.clock * 2.2) * 0.08); r.joint(12, 1, 0, 0, -0.08, 0.10 * Math.sin(ph + 1) * amp + 0.18, 0, 0);
    },
  };
}

export function hornet(): PestModel {
  const s = new Sculpt(), w = new Sculpt(), f = new Sculpt(); const yel = hex('#f2a516'), ink = hex('#17100c'), rust = hex('#8a2f10');
  // bones: 1 thorax, 2 head, 3/4 feelers, 5 6 abdomen, 7/8 forewings, 9/10 hindwings, 11/12 legs L/R, 13/14 mandibles
  s.ball([0, 0.02, 0.06], [0.185, 0.185, 0.225], { col: (p) => mixc(hex('#2a120a'), rust, ss(0.05, 0.16, Math.abs(p.x)) * 0.8), rough: 0.4, pat: PAT.lacquer, bone: 1 }, 14, 10); f.ball([0, 0.02, 0.06], [0.19, 0.19, 0.23], { col: (p) => mixc(hex('#4a1c0c'), hex('#d98a2a'), ss(0.13, 0.22, p.z)), bone: 1 }, 14, 10);
  s.ball([0, 0.0, -0.17], [0.05, 0.05, 0.06], { col: ink, rough: 0.3, bone: 1 }, 8, 5);
  const gp = prof([[0, 0.03], [0.07, 0.15], [0.25, 0.235], [0.5, 0.245], [0.75, 0.17], [0.93, 0.06], [1, 0.012]]);
  s.loft({ path: (t) => [0, -0.03 - 0.13 * t * t, -0.19 - 0.80 * t], sec: (t) => { const r = gp(t) * (1 + 0.045 * (fract(t * 5.6) - 0.5)); return [r, r * 0.93]; }, n: 20, m: 44, ts: 'lin' }, {
    col: (p) => { const t = p.v * 5.6, a = fract(t), side = Math.abs(p.u - 0.5) * 2; if (t < 1) return mixc(rust, ink, ss(0.4, 0.8, a)); const wave = 0.34 + 0.14 * Math.cos(side * 9) + 0.20 * Math.exp(-Math.pow(side * 6, 2)); const c = mixc(ink, yel, ss(wave - 0.03, wave + 0.03, a)); return mixc(c, ink, 1 - ss(0.13, 0.18, Math.hypot((side - 0.30) * 3.2, a - 0.62))); }, rough: 0.24, pat: PAT.lacquer, bone: (p) => [5, 6, ss(-0.45, -0.75, p.z)] });
  s.tube([[0, -0.155, -0.98], [0, -0.20, -1.10], [0, -0.265, -1.17]], [0.026, 0.017, 0.003], { col: ink, rough: 0.12, pat: PAT.lacquer, bone: 6 }, 6, 6);
  s.ball([0, -0.01, 0.37], [0.175, 0.165, 0.125], { col: (p) => mixc(yel, hex('#c8500f'), ss(0.0, 0.12, p.y)), rough: 0.28, pat: PAT.lacquer, bone: 2 }, 16, 11);
  for (const d of [1, -1]) {
    s.ball([0.135 * d, 0.045, 0.405], [0.070, 0.108, 0.078], { col: hex('#3a0f08'), rough: 0.08, pat: PAT.eye, bone: 2 }, 12, 9);
    s.tube([[0.045 * d, 0.06, 0.48], [0.11 * d, 0.15, 0.56], [0.19 * d, 0.13, 0.70], [0.23 * d, 0.05, 0.80]], [0.022, 0.020, 0.022, 0.012], { col: (p) => mixc(yel, rust, ss(0.2, 0.5, p.v)), rough: 0.4, bone: d > 0 ? 3 : 4 }, 6, 9);
    s.tube([[0.08 * d, -0.10, 0.44], [0.10 * d, -0.15, 0.50], [0.015 * d, -0.165, 0.535]], [0.044, 0.036, 0.010], { col: hex('#7a2408'), rough: 0.2, pat: PAT.lacquer, bone: d > 0 ? 13 : 14 }, 7, 6, 0.7);
    for (const [z, x, l] of [[0.18, 0.20, 0.26], [0.05, 0.24, 0.34], [-0.06, 0.22, 0.44]] as const) {
      const B = d > 0 ? 11 : 12; s.limb([0.10 * d, -0.12, z], [x * d, -0.20, z - 0.03], 0.040, 0.030, { col: rust, rough: 0.3, pat: PAT.band, bone: B }, { n: 6, m: 5 }); s.limb([x * d, -0.20, z - 0.03], [(x + 0.03) * d, -0.20 - l * 0.55, z - 0.12], 0.028, 0.019, { col: yel, rough: 0.35, pat: PAT.band, bone: B }, { n: 6, m: 5 }); s.tube([[(x + 0.03) * d, -0.20 - l * 0.55, z - 0.12], [(x - 0.02) * d, -0.20 - l, z - 0.16]], [0.017, 0.008], { col: rust, rough: 0.4, bone: B }, 5, 3);
    }
  }
  const fl = (u: number): number => 0.04 + 0.07 * Math.sin(u * 2.8) - 0.10 * u, hl = (u: number): number => 0.02 - 0.12 * u; const tip = (u: number): number => Math.sqrt(Math.max(0, 1 - Math.pow(u, 6)));
  wingPair(w, { root: [0.12, 0.13, 0.12], len: 1.02, lead: fl, trail: (u) => fl(u) - lerp(0.10, 0.31, Math.sin(u * 2.1)) * tip(u), bones: [7], kind: WING.membrane, col: hex('#c98a3a'), rough: 0.15, nu: 12, nv: 5, camber: 0.03 }, [8]);
  wingPair(w, { root: [0.12, 0.11, 0.0], len: 0.68, lead: hl, trail: (u) => hl(u) - lerp(0.08, 0.23, Math.sin(u * 2.1)) * tip(u), bones: [9], kind: WING.membrane, col: hex('#c98a3a'), rough: 0.15, nu: 8, nv: 4, camber: 0.03 }, [10]);
  s.bakeAO(0.8, false); kindFur(f, FUR.hair); const fur = f.shells(8, FURMAX, (_p, n) => 0.045 * (0.6 + 0.4 * n[1]), { curl: 0.2, density: 0.62 });
  return {
    type: 'hornet', bones: 15, body: s.build(), wing: w.build(), fur, top: 0.6, foot: [0.6, 0.65], dieDur: 1.2, dust: '#f2a516', dust2: '#3a1c10', half: 0.55, flying: true,
    pose(r, v) {
      const lunge = v.act === 'windup' ? v.actW : 0; fly(r, v, { pitch: -0.22 - 0.4 * lunge, bob: 0.06, wob: 0.04 }); const ph = v.clock * (v.death >= 0 ? 40 : 58) + v.seed * 6.28, amp = v.death >= 0 ? 0.7 * Math.max(0.05, 1 - v.death * 1.8) : 0.85 - 0.3 * v.sleep;
      r.joint(2, 1, 0, 0, 0.27, 0.22 + Math.sin(v.clock * 2.9 + v.seed * 5) * 0.06, Math.sin(v.clock * 1.8 + v.seed * 6) * 0.25, 0); for (const d of [1, -1]) { const [x, y] = feel(v, d, 0.9); r.joint(d > 0 ? 3 : 4, 2, 0.045 * d, 0.06, 0.48, x, y, 0); r.joint(d > 0 ? 13 : 14, 2, 0.08 * d, -0.10, 0.44, 0, d * bite(v) * 0.6, 0); }
      const st = v.attack * pulse(fract(v.clock * 1.9 + v.seed)) + lunge * 0.7; r.joint(5, 1, 0, 0, -0.17, 0.16 + Math.sin(v.clock * 3.3 + v.seed * 4) * 0.06 + 0.75 * st, 0, 0); r.joint(6, 5, 0, -0.08, -0.60, 0.10 + 0.55 * st, 0, 0);
      for (const d of [1, -1]) { const a = Math.sin(ph) * amp + 0.22, tw = Math.cos(ph) * 0.45 * amp; r.joint(d > 0 ? 7 : 8, 1, 0.12 * d, 0.13, 0.12, tw, d * 0.18, d * a); r.joint(d > 0 ? 9 : 10, 1, 0.12 * d, 0.11, 0.0, tw * 0.8, d * 0.1, d * (Math.sin(ph - 0.35) * amp * 0.9 + 0.15)); r.joint(d > 0 ? 11 : 12, 1, 0.10 * d, -0.12, 0.05, 0.22 + v.run * 0.18 + Math.sin(v.clock * 2.7 + d + v.seed * 6) * 0.10 - 0.8 * st, 0, d * 0.05); }
    },
  };
}

export function hawkmoth(): PestModel {
  const s = new Sculpt(), w = new Sculpt(), f = new Sculpt(), legs: Leg[] = []; const cocoa = hex('#3a241c'), slate = hex('#4a5368'), saff = hex('#f0a01e'), ink = hex('#1a100e');
  // bones: 1 thorax, 2 head, 3 4 5 abdomen, 6/7 feelers, 8/9 feeler tips, 10 11 12 / 13 14 15 forewings, 16 17 / 18 19 hindwings, 20 tongue, 21.. legs
  const z = [-0.25, -1.0, -1.75]; const ab = spine(z, 3, 0.5);
  const acol = (p: Pt): Col => { const a = fract(p.v * 7.2), side = Math.abs(p.u - 0.5) * 2; const back = 1 - ss(0.10, 0.20, side); let c = mixc(ink, saff, ss(0.30, 0.42, a) * (1 - ss(0.94, 1, a))); c = mixc(c, mixc(slate, hex('#8a93a8'), ss(0.2, 0.9, a)), back); return p.v < 0.06 ? cocoa : c; };
  const asec = prof([[0, 0.42], [0.12, 0.56], [0.35, 0.58], [0.65, 0.46], [0.88, 0.24], [1, 0.04]]); const apath = (t: number): V3 => [0, -0.05 - 0.10 * t, -0.15 - 2.35 * t];
  s.loft({ path: apath, sec: (t) => { const r = asec(t) * 0.95; return [r, r * 0.92]; }, n: 16, m: 26 }, { col: ink, rough: 0.8, bone: ab }); f.loft({ path: apath, sec: (t) => { const r = asec(t) * (1 + 0.05 * Math.sin(t * 7.2 * 6.283)); return [r, r * 0.92]; }, n: 28, m: 58, ts: 'lin' }, { col: acol, bone: ab });
  const v1 = f.count; f.ball([0, 0.05, 0.58], [0.80, 0.66, 0.92], { col: (p) => mixc(mixc(cocoa, slate, 0.55 * noise2(p.x * 5, p.z * 5)), hex('#6a4326'), ss(0.45, 0.7, Math.abs(p.x)) * 0.6), bone: 1 }, 34, 26); const v2 = f.count;
  s.ball([0, 0.05, 0.58], [0.77, 0.63, 0.89], { col: ink, rough: 0.9, bone: 1 }, 18, 12);
  f.ball([0, 0.0, 1.50], [0.44, 0.42, 0.42], { col: (p) => mixc(cocoa, hex('#7a5232'), ss(0.0, 0.35, p.y)), bone: 2 }, 20, 14); s.ball([0, 0.0, 1.50], [0.42, 0.40, 0.40], { col: ink, rough: 0.9, bone: 2 }, 14, 10);
  for (const d of [1, -1]) {
    s.ball([0.36 * d, 0.02, 1.66], [0.20, 0.225, 0.20], { ...EYE, col: hex('#2a0a08'), bone: 2 }, 18, 13);
    const b = d > 0 ? 6 : 7; s.tube([[0.20 * d, 0.30, 1.72], [0.46 * d, 0.55, 2.05], [0.78 * d, 0.62, 2.38]], [0.050, 0.055, 0.058], { col: hex('#2a1a14'), rough: 0.5, bone: b }, 7, 9); s.tube([[0.78 * d, 0.62, 2.38], [1.02 * d, 0.55, 2.62], [1.12 * d, 0.40, 2.74]], [0.058, 0.042, 0.010], { col: (p) => mixc(hex('#2a1a14'), hex('#f3dcae'), ss(2.52, 2.66, p.z)), rough: 0.5, bone: b + 2 }, 7, 8);
    f.limb([0.13 * d, -0.22, 1.78], [0.11 * d, 0.02, 2.02], 0.12, 0.07, { col: hex('#6a4326'), bone: 2 }, { n: 10, m: 8 });
  }
  s.tube([[0, -0.20, 1.88], [0, -0.33, 2.02], [0, -0.45, 1.94], [0, -0.40, 1.84], [0, -0.33, 1.90]], [0.035, 0.032, 0.028, 0.024, 0.016], { col: hex('#8a5a26'), rough: 0.3, pat: PAT.band, bone: 20 }, 6, 16);
  const l1 = (u: number): number => 0.36 + 0.34 * Math.sin(u * 1.9) - 0.95 * u * u, l2 = (u: number): number => 0.10 - 0.55 * u;
  wingPair(w, { root: [0.42, 0.22, 0.72], len: 3.65, lead: l1, trail: (u) => l1(u) - lerp(0.62, 1.55, Math.sin(u * 1.75)) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.4)), 0.62) - 0.05 * Math.sin(u * 40) * u * (1 - u), bones: [10, 11, 12], kind: WING.hawkFore, col: hex('#5a3a26'), rough: 0.75, nu: 40, nv: 14 }, [13, 14, 15]);
  wingPair(w, { root: [0.40, 0.12, 0.12], len: 2.25, lead: l2, trail: (u) => l2(u) - lerp(0.60, 1.45, Math.sin(u * 1.9)) * Math.pow(Math.max(0, 1 - Math.pow(u, 3)), 0.6) - 0.05 * Math.sin(u * 30) * u * (1 - u), bones: [16, 17], kind: WING.hawkHind, col: saff, rough: 0.7, nu: 24, nv: 12 }, [18, 19]);
  let b = 21; const L: Skin = { col: hex('#4a2e20'), rough: 0.7, fuzz: 0.5 }; for (const [zz, fz, ph] of [[1.0, 0.45, 0], [0.62, 0.05, 0.5], [0.25, -0.5, 0]] as const) b = legPair(s, legs, b, ph, { hip: [0.42, -0.40, zz], knee: [0.85, -0.55, zz + fz * 0.6], foot: [0.80, -1.15, zz + fz], r: [0.085, 0.065, 0.045, 0.030], femur: L, tibia: L, claw: 0.07, spur: 0.08, n: 7, m: 7 });
  s.bakeAO(0.8, false); kindFur(f, FUR.hair); for (let i = v1; i < v2; i++) f.bone[i * 4 + 3] = FUR.skull;
  const fur = f.shells(16, FURMAX, (p, n) => { if (p.z > 1.3 && Math.hypot(p.x, p.y) < 0.6) return 0.13 * (0.3 + 0.7 * ss(0.18, 0.36, Math.hypot(Math.abs(p.x) - 0.36, p.y - 0.02, p.z - 1.66))); if (p.z > -0.35) return 0.15 + 0.03 * n[1] + 0.12 * ss(0.95, 1.3, p.z); return 0.115 * (0.45 + 0.55 * ss(-2.4, -1.9, p.z)); }, { curl: 0.30, density: 0.24 });
  return {
    type: 'hawkmoth', bones: b, body: s.build(), wing: w.build(), fur, top: 1.4, foot: [2.2, 1.8], dieDur: 2.6, dust: '#f0a01e', dust2: '#5a3a26', half: 1.8, flying: true,
    pose(r, v) {
      const gust = v.act === 'gust' ? v.actW : 0, dive = v.act === 'dive' ? v.actW : 0, dim = v.act === 'dim' || v.act === 'roar' ? v.actW : 0; if (!v.mem) v.mem = new Float32Array([v.seed * 6]);
      v.mem[0] = (v.mem[0] + v.dt * (v.death >= 0 ? 13 : lerp(6.6, 12.5, gust) * (1 - 0.55 * dive))) % 628.318; const ph = v.mem[0];
      const amp = v.death >= 0 ? 0.8 * Math.max(0.12, 1 - v.death * 0.8) : lerp(0.72, 1.0, gust) * (1 - 0.75 * dive) * (1 - 0.5 * v.sleep), mid = 0.16 + 0.35 * dim + 0.55 * dive - 0.1 * gust;
      fly(r, v, { pitch: -0.20 - 0.55 * gust + 0.45 * dive - 0.25 * dim, bob: 0.16, wob: 0.03, lift: -Math.cos(ph) * 0.12 * amp }); // the heavy body rises on the downstroke
      r.joint(2, 1, 0, 0, 1.25, 0.18 + Math.sin(v.clock * 1.9) * 0.05 + 0.25 * gust, Math.sin(v.clock * 1.1 + v.seed * 6) * 0.20, 0);
      for (let i = 0; i < 3; i++) r.joint(3 + i, i ? 2 + i : 1, 0, -0.05, z[i] + 0.12, 0.07 + Math.sin(ph - 0.9 - i * 0.7) * 0.07 * amp + 0.22 * gust * (i ? 1 : 0.5), v.turn * -0.05 + Math.sin(v.clock * 1.3 - i) * 0.04, 0);
      for (const d of [1, -1]) {
        const [x, y] = feel(v, d, 0.7); r.joint(d > 0 ? 6 : 7, 2, 0.20 * d, 0.30, 1.72, x, y * 0.8, 0); r.joint(d > 0 ? 8 : 9, d > 0 ? 6 : 7, 0.78 * d, 0.62, 2.38, Math.sin(v.clock * 4 + d) * 0.16, 0, 0);
        const F = d > 0 ? 10 : 13, tw = Math.cos(ph) * 0.30 * amp; r.joint(F, 1, 0.42 * d, 0.22, 0.72, tw, d * (-0.10 - 0.35 * dive + 0.15 * gust), d * (Math.sin(ph) * amp + mid)); r.joint(F + 1, F, 1.7 * d, 0.22, 0.72, tw * 0.5, 0, d * Math.sin(ph - 0.75) * 0.34 * amp); r.joint(F + 2, F + 1, 2.9 * d, 0.22, 0.5, tw * 0.5, 0, d * Math.sin(ph - 1.4) * 0.40 * amp);
        const H = d > 0 ? 16 : 18; r.joint(H, 1, 0.40 * d, 0.12, 0.12, tw * 0.6, d * -0.30 * dive, d * (Math.sin(ph - 0.40) * amp * 0.85 + mid * 0.7)); r.joint(H + 1, H, 1.45 * d, 0.12, -0.2, tw * 0.4, 0, d * Math.sin(ph - 1.2) * 0.34 * amp);
      }
      r.joint(20, 2, 0, -0.20, 1.88, -0.9 * v.attack + Math.sin(v.clock * 1.7) * 0.06, 0, 0);
      for (let i = 0; i < legs.length; i++) { const l = legs[i], F = l.d.foot, q = Math.sin(v.clock * 2.1 + i * 1.3) * 0.08; r.pt(1, F[0] * (1 - 0.15 * v.run), F[1] + q + 0.25 * v.run + 0.35 * dive, F[2] - 0.20 * v.run + q); r.leg(l, 1, r.px, r.py, r.pz, v.scale); }
      v.glow = dim;
    },
  };
}
