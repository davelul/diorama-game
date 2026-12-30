/** Hard little walkers: silverfish, carpet beetle, ant, earwig the thief, and the weevil with its trumpet. */
import { lerp } from '@/core/math';
import { bite, chomp, ease, feel, flinch, fract, pulse, stand, walkPegs } from '../anim';
import type { Peg } from '../rig';
import { hex, mulc, PAT, prof, Sculpt, ss, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown, eyePair, feelers, INK, IVORY, mouth, pegPair, spine } from './parts';

/** One wing case, a quarter of an ellipsoid: u 0 seam → 1 rim, v 0 front → 1 tail. */
export function wingCase(s: Sculpt, d: number, c: V3, R: V3, skin: Skin, o: { nu?: number; nv?: number; front?: number; down?: number } = {}): void {
  const f0 = o.front ?? 0.10; s.film((u, v) => { const t = f0 + (1 - f0) * v, a = u * Math.PI * 0.5 * (o.down ?? 1.16), r = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.72); return [c[0] + d * (0.004 + R[0] * r * Math.sin(a)), c[1] + R[1] * Math.pow(r, 0.9) * Math.cos(a), c[2] + R[2] * Math.cos(Math.PI * t)]; }, o.nu ?? 6, o.nv ?? 10, skin, d < 0);
}
/** A cap: u once round (0 = behind), v 0 rim → 1 crown; `tip` lifts the rim over the face. */
export function dome(s: Sculpt, c: V3, R: V3, skin: Skin, o: { n?: number; m?: number; cut?: number; tip?: number } = {}): void {
  const cut = o.cut ?? 0, tip = o.tip ?? 0; s.film((u, v) => { const a = u * Math.PI * 2 + Math.PI, lo = cut + tip * (0.5 + 0.5 * Math.cos(a)), e = lerp(lo, Math.PI / 2, v); return [c[0] + Math.sin(a) * Math.cos(e) * R[0], c[1] + Math.sin(e) * R[1], c[2] + Math.cos(a) * Math.cos(e) * R[2]]; }, o.n ?? 14, o.m ?? 5, skin);
}

export function silverfish(): PestModel {
  const s = new Sculpt(), legs: Peg[] = [], zs = [0.34, 0.12, -0.08, -0.28, -0.48]; // bones 1..5 spine, 6/7 feelers, 8..10 tail streamers, 11.. legs
  const ice = hex('#d6f1fb'), steel = hex('#4f86b8'), deep = hex('#2b4f86'), w = prof([[0, 0.10], [0.10, 0.215], [0.30, 0.235], [0.55, 0.18], [0.8, 0.10], [1, 0.035]]), bone = spine(zs, 1, 0.5);
  s.loft({ path: (t) => [0, 0.20 - 0.07 * t, 0.36 - 1.02 * t], sec: (t) => { const q = w(t); return [q, q * 0.80, q * 0.5]; }, n: 11, m: 12, ts: 'lin' }, { col: ice, col2: steel, a2: 0.34, pat: PAT.stripe, uv: (p) => [p.u, p.v * 5.2 + 0.34], gloss: 1, bone });
  for (let i = 0; i < 5; i++) for (const d of [1, -1]) { const t = 0.20 + i * 0.145, z = 0.36 - 1.02 * t, x = w(t) * 0.86; s.tuft([x * d, 0.16 - 0.05 * t, z + 0.03], [d * 0.85, -0.12, -0.75], 0.21 - 0.022 * i, 0.062, [d * 0.5, 0.8, 0], { col: steel, col2: deep, bone }, { flat: 0.35, sides: 3 }); }
  const C: V3 = [0, 0.235, 0.40], R: V3 = [0.235, 0.195, 0.21]; s.ball(C, R, { col: ice, gloss: 0.8, bone: 1 }, 12, 8);
  s.lens([0, 0.400, 0.36], [0.085, 0.13, 0.03], 0, 1.35, { col: steel, bone: 1 }, 8, 1); // a drawn blaze on the brow
  eyePair(s, C, R, { yaw: 0.66, pitch: 0.30, r: [0.120, 0.135], iris: hex('#18b4d8'), lid: deep, slant: 0.22, kind: PAT.bead, bone: 1, up: 0.52 });
  for (const d of [1, -1]) s.tube([[0.07 * d, 0.40, 0.46], [0.22 * d, 0.60, 0.42], [0.42 * d, 0.62, 0.14], [0.56 * d, 0.50, -0.16]], [0.026, 0.024, 0.018, 0.006], { col: steel, bone: d > 0 ? 6 : 7 }, 4, 6);
  for (const [i, x, l] of [[0, 0, 0.62], [1, 0.30, 0.50], [2, -0.30, 0.50]] as const) s.loft({ path: [[x * 0.1, 0.13, -0.60], [x * 0.55, 0.17, -0.60 - l * 0.4], [x * 1.0, 0.20, -0.60 - l * 0.75], [x * 1.35, 0.15, -0.62 - l]], sec: (t) => { const q = 0.028 + 0.030 * Math.sin(Math.PI * Math.min(1, t * 1.1)); return [q * (1 - t * 0.6), 0.012]; }, n: 5, m: 6, ts: 'lin' }, { col: steel, col2: hex('#7df0ff'), a2: 0.62, pat: PAT.trim, bone: 8 + i });
  let b = 11; for (const [z, f, ph] of [[0.26, 0.10, 0], [0.10, 0, 0.5], [-0.08, -0.12, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.13, 0.13, z], knee: [0.27, 0.16, z + f * 0.5], foot: [0.31, 0, z + f], r: [0.040, 0.032, 0.026], skin: { col: deep }, m: 4, n: 5 });
  crown(s, [0, 0.415, 0.40], 0.095, 1); s.paint(0.02, 0.22, 0.55);
  return {
    type: 'silverfish', bones: b, body: s.build(), top: 0.74, head: [1, 0, 0.42, 0.42], foot: [0.30, 0.62], dieDur: 0.24, dust: '#d6f1fb', dust2: '#4f86b8', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.18, bob: 0.03, stride: 0.62, steps: 2, waddle: 0.05, lunge: 0.14 });
      const p = v.walk / v.scale * 6.0, a = 0.07 + 0.22 * v.run; for (let i = 1; i < 5; i++) r.joint(1 + i, i, 0, 0.16, zs[i] + 0.1, -0.03, Math.sin(p - i * 1.05) * a * (0.5 + i * 0.16) + v.turn * 0.05 + Math.sin(v.clock * 1.6 + i) * 0.05, 0);
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.2); r.joint(d > 0 ? 6 : 7, 1, 0.07 * d, 0.40, 0.46, x * 0.8, y - v.turn * 0.04, 0); }
      for (let i = 0; i < 3; i++) r.joint(8 + i, 5, 0, 0.13, -0.60, 0.10 * Math.sin(v.clock * 3.1 + i * 2) - 0.10 * v.run, Math.sin(p - 6.2 - i * 0.4) * (0.10 + 0.26 * v.run) + Math.sin(v.clock * 2.2 + i * 2.1) * 0.10, 0);
      walkPegs(r, v, legs, { stride: 0.62, duty: 0.55, lift: 0.08 });
    },
  };
}

export function beetle(): PestModel {
  const s = new Sculpt(), legs: Peg[] = []; const red = hex('#e8432c'), navy = hex('#27336f'), cream = hex('#ffe9b8'), orange = hex('#ff9a2e'); // 1 body, 2 head, 3/4 wing cases, 5/6 feelers, 7.. legs
  const c: V3 = [0, 0.235, -0.12], R: V3 = [0.485, 0.43, 0.53]; s.ball([0, 0.25, -0.10], [0.42, 0.20, 0.46], { col: navy, bone: 1 }, 12, 6);
  for (const d of [1, -1]) wingCase(s, d, c, R, { col: red, col2: cream, pat: PAT.carpet, uv: (p) => [p.x / 0.485, (p.z + 0.12) / 0.53], gloss: 0.9, bone: d > 0 ? 3 : 4 }, { nu: 7, nv: 11 });
  for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10 - 0.5) * 3.5, x = Math.sin(a), z = Math.cos(a); s.tuft([c[0] + x * 0.455, 0.185, c[2] + z * 0.50], [x, -0.42, z], 0.17, 0.052, [x * 0.4, 0.9, z * 0.4], { col: orange, col2: cream, bone: x > 0 ? 3 : 4 }, { flat: 0.5 }); } // every rug has a fringe
  s.ball([0, 0.29, 0.27], [0.33, 0.26, 0.12], { col: cream, bone: 1 }, 12, 6);
  const C: V3 = [0, 0.325, 0.42], H: V3 = [0.275, 0.235, 0.225]; s.ball(C, H, { col: navy, gloss: 0.7, bone: 2 }, 12, 8);
  eyePair(s, C, H, { yaw: 0.56, pitch: 0.24, r: [0.145, 0.160], iris: orange, lid: navy, slant: 0.30, bone: 2, up: 0.48 }); mouth(s, C, H, { pitch: -0.42, r: [0.10, 0.075], skin: navy, fang: 0.5, bone: 2 });
  feelers(s, [[0.10, 0.50, 0.50], [0.19, 0.64, 0.58], [0.31, 0.69, 0.62]], [0.030, 0.024], 0.062, { col: navy }, { col: orange, gloss: 0.8 }, [5, 6]);
  let b = 7; for (const [z, kz, fz, ph] of [[0.20, 0.10, 0.20, 0], [-0.04, 0, -0.04, 0.5], [-0.28, -0.08, -0.32, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.28, 0.17, z], knee: [0.52, 0.21, z + kz], foot: [0.57, 0, z + fz], r: [0.070, 0.062, 0.052], skin: { col: navy }, sock: orange });
  crown(s, [0, 0.535, 0.38], 0.125, 2); s.paint(0.05, 0.42, 0.55);
  return {
    type: 'beetle', bones: b, body: s.build(), top: 0.98, head: [2, 0, 0.55, 0.45], foot: [0.55, 0.62], dieDur: 0.24, dust: '#ffb27a', dust2: '#e8432c', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.24, bob: 0.055, stride: 0.80 }); const s1 = chomp(v) * v.attack;
      r.joint(2, 1, 0, 0.27, 0.30, Math.sin(v.clock * 1.7 + v.seed * 6) * 0.07 + (s1 < 0 ? s1 * 0.25 : s1 * 0.30) + 0.35 * v.sleep, Math.sin(v.clock * 1.1 + v.seed * 4) * 0.16 * (1 - v.sleep) + v.turn * 0.05, 0, 0, 0, 0.05 * s1);
      const open = Math.max(0, flinch(v)) * 0.35 + v.heal * 0.10 + (v.death >= 0 ? 0.9 * ease(v.death / 0.09) : 0); for (const d of [1, -1]) r.joint(d > 0 ? 3 : 4, 1, 0.03 * d, 0.46, 0.30, -open * 0.45, d * open * 0.8, -d * open * 0.28);
      for (const d of [1, -1]) { const [x, y] = feel(v, d); r.joint(d > 0 ? 5 : 6, 2, 0.10 * d, 0.50, 0.50, x, y, 0); } walkPegs(r, v, legs, { stride: 0.80, duty: 0.56, lift: 0.13 });
    },
  };
}

export function ant(): PestModel {
  const s = new Sculpt(), legs: Peg[] = []; const ink = hex('#333c78'), pale = hex('#7f8fe0'), coral = hex('#f04a3a'), gold = hex('#f7bb48'); // 1 thorax, 2 head, 3 gaster, 4/5 feelers, 6/7 jaws, 8..10 what it carries, 11.. legs
  s.ball([0, 0.34, 0.02], [0.155, 0.15, 0.20], { col: ink, gloss: 0.6, bone: 1 }, 9, 6); s.ball([0, 0.33, -0.17], [0.07, 0.10, 0.06], { col: coral, bone: 1 }, 7, 4);
  s.ball([0, 0.40, -0.43], [0.245, 0.225, 0.30], { col: ink, col2: pale, pat: PAT.stripe, a2: 0.26, uv: (p) => [p.u, p.v * 3.4 + 0.1], gloss: 1, bone: 3 }, 12, 9);
  const C: V3 = [0, 0.44, 0.36], R: V3 = [0.27, 0.245, 0.245]; s.ball(C, R, { col: ink, bone: 2 }, 12, 8);
  dome(s, [0, 0.455, 0.345], [0.305, 0.275, 0.285], { col: coral, col2: IVORY, pat: PAT.trim, uv: (p) => [p.u, 1 - p.v], a2: 0.80, gloss: 1, bone: 2 }, { cut: -0.35, tip: 0.72, n: 14, m: 5 });
  s.loft({ path: [[0, 0.60, 0.585], [0, 0.755, 0.44], [0, 0.765, 0.28], [0, 0.62, 0.075]], sec: (t) => { const q = Math.sin(Math.PI * (0.1 + 0.8 * t)); return [0.034, 0.030 + 0.045 * q]; }, n: 6, m: 7, ts: 'lin' }, { col: IVORY, bone: 2 }); // the crest of the helmet
  eyePair(s, C, R, { yaw: 0.52, pitch: 0.02, r: [0.120, 0.135], iris: hex('#c8e629'), lid: ink, slant: 0.34, bone: 2, up: 0.36 });
  for (const d of [1, -1]) {
    s.tube([[0.10 * d, 0.29, 0.52], [0.185 * d, 0.255, 0.64], [0.10 * d, 0.25, 0.745]], [0.055, 0.050, 0.012], { col: IVORY, bone: d > 0 ? 6 : 7 }, 5, 5, 0.7);
    s.tube([[0.13 * d, 0.66, 0.42], [0.25 * d, 0.86, 0.46], [0.27 * d, 0.84, 0.62], [0.25 * d, 0.74, 0.74]], [0.028, 0.026, 0.026, 0.036], { col: ink, bone: d > 0 ? 4 : 5 }, 5, 7);
  }
  // loot from the kitchen: a crumb, a lump of sugar, a bilberry
  s.ball([0, 0.84, -0.12], [0.27, 0.20, 0.25], { col: gold, col2: hex('#b96a1c'), pat: PAT.dots, a2: 0.24, uv: (p) => [p.x * 7, p.z * 7 + p.y * 4], bone: 8 }, 9, 7, (t, a) => 0.035 * Math.sin(a * 3 + t * 5) + 0.02 * Math.sin(a * 5 - t * 9));
  s.loft({ path: (t) => [0, 0.66 + 0.30 * t, -0.12], sec: (t) => { const k = Math.min(1, Math.min(t, 1 - t) * 14 + 0.80); return [0.175 * k, 0.165 * k]; }, e: 8, n: 12, m: 5, ts: 'lin' }, { col: hex('#fffaf2'), gloss: 0.4, bone: 9 });
  s.ball([0, 0.84, -0.12], [0.20, 0.20, 0.20], { col: hex('#6a4bd0'), gloss: 1, bone: 10 }, 10, 7); s.lens([0, 1.03, -0.12], [0.085, 0.085, 0.02], 0, 1.45, { col: hex('#3a2a90'), bone: 10 }, 6, 1);
  let b = 11; for (const [z, kx, kz, fx, fz, ph] of [[0.12, 0.34, 0.18, 0.44, 0.34, 0], [0.02, 0.38, 0.0, 0.50, -0.02, 0.5], [-0.08, 0.34, -0.16, 0.44, -0.40, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.10, 0.30, z], knee: [kx, 0.42, z + kz], foot: [fx, 0, fz], r: [0.050, 0.044, 0.040], skin: { col: ink }, sock: coral });
  crown(s, [0, 0.73, 0.34], 0.115, 2); s.paint(0.05, 0.40, 0.6);
  return {
    type: 'ant', bones: b, body: s.build(), top: 1.0, head: [2, 0, 0.72, 0.40], foot: [0.38, 0.60], dieDur: 0.24, dust: '#7f8fe0', dust2: '#f04a3a', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.30, bob: 0.05, stride: 0.95, waddle: 0.05 }); const c = v.walk / (0.95 * v.scale) * 6.283, carry = v.seed > 0.40 && v.death < 0, s1 = chomp(v) * v.attack; // most of them are hauling something
      r.joint(2, 1, 0, 0.36, 0.18, Math.sin(c * 2) * 0.05 * v.run + 0.35 * v.sleep + s1 * 0.2, Math.sin(v.clock * 1.4 + v.seed * 5) * 0.18 * (1 - v.sleep) + v.turn * 0.05, 0, 0, 0, 0.05 * s1);
      r.joint(3, 1, 0, 0.33, -0.20, 0.12 + Math.sin(c * 2 + 1) * 0.08 * v.run - 0.4 * v.attack, Math.sin(c) * 0.12 * v.run, 0);
      const m = bite(v); for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.3); r.joint(d > 0 ? 4 : 5, 2, 0.13 * d, 0.66, 0.42, x, y, 0); r.joint(d > 0 ? 6 : 7, 2, 0.10 * d, 0.29, 0.50, 0, d * m * 0.7, 0); }
      const what = Math.floor(v.seed * 97) % 3; for (let i = 0; i < 3; i++) { if (carry && what === i) r.joint(8 + i, 1, 0, 0.55, -0.12, Math.sin(c * 2 + 0.9) * 0.07 * v.run, 0, Math.sin(c + 0.5) * 0.11 * v.run + Math.sin(v.clock * 1.9 + v.seed * 7) * 0.03, 0, 0.025 * Math.abs(Math.sin(c)) * v.run); else r.hide(8 + i); }
      walkPegs(r, v, legs, { stride: 0.95, duty: 0.56, lift: 0.13 });
    },
  };
}

export function earwig(): PestModel {
  const s = new Sculpt(), legs: Peg[] = [], zs = [0.02, -0.24, -0.48]; // 1 thorax, 2 head, 3/4 feelers, 5..7 abdomen, 8/9 pincers, 10/11 ends of the mask, 12 sack, 13.. legs
  const tan = hex('#e08a3c'), black = hex('#2a2233'), cream = hex('#fff0cf'), rust = hex('#b8431f');
  s.ball([0, 0.255, 0.16], [0.215, 0.165, 0.24], { col: rust, gloss: 0.5, bone: 1 }, 10, 6);
  s.loft({ path: (t) => [0, 0.255 - 0.05 * t, 0.06 - 0.80 * t], sec: (t) => { const q = prof([[0, 0.10], [0.12, 0.185], [0.45, 0.225], [0.8, 0.185], [1, 0.10]])(t); return [q, q * 0.72, q * 0.62]; }, n: 11, m: 13, ts: 'lin' }, { col: black, col2: cream, pat: PAT.stripe, a2: 0.48, uv: (p) => [p.u, p.v * 5 + 0.25], gloss: 0.5, bone: spine(zs, 5, 0.5) }); // the jersey every burglar owns
  const C: V3 = [0, 0.325, 0.44], R: V3 = [0.255, 0.225, 0.225]; s.ball(C, R, { col: tan, col2: black, pat: PAT.mask, uv: (p) => [(p.x / 0.255), (p.y - 0.345) / 0.225], gloss: 0.8, bone: 2 }, 13, 9);
  eyePair(s, C, R, { yaw: 0.50, pitch: 0.12, r: [0.118, 0.125], iris: hex('#f7c500'), lid: black, slant: 0.42, bone: 2, up: 0.40 }); mouth(s, C, R, { pitch: -0.60, r: [0.095, 0.070], skin: tan, fang: 0.5, bone: 2 });
  for (const d of [1, -1]) {
    s.loft({ path: [[0.05 * d, 0.37, 0.235], [0.14 * d, 0.40, 0.10], [0.20 * d, 0.36, -0.06], [0.27 * d, 0.38, -0.20]], sec: (t) => [0.030 + 0.030 * t, 0.014], n: 5, m: 5, ts: 'lin' }, { col: black, bone: d > 0 ? 10 : 11 });
    s.tube([[0.09 * d, 0.50, 0.52], [0.20 * d, 0.62, 0.66], [0.36 * d, 0.60, 0.80]], [0.026, 0.024, 0.030], { col: rust, bone: d > 0 ? 3 : 4 }, 5, 6);
    s.tube([[0.055 * d, 0.21, -0.70], [0.25 * d, 0.235, -0.80], [0.30 * d, 0.26, -1.00], [0.17 * d, 0.27, -1.18], [0.02 * d, 0.27, -1.22]], [0.070, 0.080, 0.070, 0.050, 0.010], { col: rust, col2: cream, a2: 0.80, pat: PAT.trim, gloss: 1, bone: d > 0 ? 8 : 9 }, 7, 12, 0.7);
  }
  // the sack, when there is something in it
  s.loft({ path: [[0, 0.36, -0.16], [0, 0.50, -0.16], [0, 0.72, -0.15], [0, 0.86, -0.12], [0, 0.98, -0.10]], sec: (t) => { const q = prof([[0, 0.12], [0.18, 0.26], [0.45, 0.285], [0.70, 0.12], [0.78, 0.085], [1, 0.135]])(t); return [q, q]; }, n: 11, m: 11, ts: 'lin' }, { col: cream, col2: rust, pat: PAT.stripe, a2: 0.09, uv: (p) => [p.u, p.v - 0.255], bone: 12 });
  for (const [a, e] of [[0.6, 0.55], [-2.2, 0.5]] as const) s.lens([Math.sin(a) * Math.cos(e) * 0.255, 0.60 + Math.sin(e) * 0.17, -0.15 + Math.cos(a) * Math.cos(e) * 0.255], [0.115, 0.115, 0.03], a, e, { col: hex('#f5a81c'), col2: hex('#ffe27a'), pat: PAT.coin, bone: 12 }, 9, 1);
  let b = 13; for (const [z, kz, fz, ph] of [[0.28, 0.10, 0.18, 0], [0.12, 0, -0.02, 0.5], [-0.04, -0.10, -0.26, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.14, 0.21, z], knee: [0.36, 0.25, z + kz], foot: [0.42, 0, z + fz], r: [0.052, 0.045, 0.040], skin: { col: tan }, sock: black });
  crown(s, [0, 0.525, 0.40], 0.115, 2); s.paint(0.04, 0.32, 0.6);
  return {
    type: 'earwig', bones: b, body: s.build(), top: 0.92, head: [2, 0, 0.54, 0.44], foot: [0.42, 0.85], dieDur: 0.24, dust: '#fff0cf', dust2: '#e08a3c', half: 0.55,
    pose(r, v) {
      const grab = v.act === 'steal' ? v.actW : 0, wind = v.act === 'windup' ? v.actW : 0; stand(r, v, { h: 0.20, bob: 0.045, stride: 0.88, waddle: 0.08 + 0.08 * v.loot, lunge: 0.26 });
      const w = v.walk / v.scale * 5.4, rear = Math.max(v.attack, wind, grab, 0.35 * v.loot), s1 = chomp(v) * v.attack, dead = v.death >= 0 ? 1 : 0;
      r.joint(2, 1, 0, 0.26, 0.30, 0.05 + 0.3 * v.sleep - 0.25 * wind + 0.45 * grab * pulse(v.actP), Math.sin(v.clock * 2.1 + v.seed * 5) * 0.26 * (1 - v.sleep) * (1 - rear) + v.turn * 0.06 + v.loot * 0.5 * Math.sin(v.clock * 2.7) * (v.run > 0.3 ? 0.5 : 1), 0, 0, 0, 0.08 * grab * pulse(v.actP)); // always looking over its shoulder
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.3); r.joint(d > 0 ? 3 : 4, 2, 0.09 * d, 0.50, 0.52, x, y, 0); r.joint(d > 0 ? 10 : 11, 2, 0.05 * d, 0.37, 0.235, -0.35 * v.run + 0.16 * Math.sin(v.clock * 7 + d) * (0.3 + v.run), d * 0.12 * Math.sin(v.clock * 5.3 + d * 2) - v.turn * 0.08, 0); }
      const lift = 0.10 + 0.05 * Math.sin(v.clock * 1.9 + v.seed * 3) + 0.40 * rear * (1 - 0.6 * v.loot); for (let i = 0; i < 3; i++) r.joint(5 + i, i ? 4 + i : 1, 0, 0.23, zs[i] + 0.06, lift * (i ? 0.9 : 0.35), Math.sin(w - 0.7 - i * 0.9) * 0.12 * v.run - v.turn * 0.06, 0);
      const open = 0.10 + 0.08 * Math.sin(v.clock * 2.6 + v.seed * 7) + (s1 < 0 ? -s1 * 0.6 : 0) + wind * 0.6 + grab * 0.6 * (v.actP < 0.5 ? 1 : 0) - 0.12 * v.loot; for (const d of [1, -1]) r.joint(d > 0 ? 8 : 9, 7, 0.055 * d, 0.21, -0.71, 0, -d * open, 0);
      if (v.loot > 0.02 && !dead) { const k = ease(v.loot), q = Math.sin(w * 1.1 + 0.6); r.joint(12, 1, 0, 0.36, -0.16, -0.16 + 0.10 * Math.sin(w * 2.2) * v.run, 0, 0.16 * q * v.run, 0, 0, 0, k * (1 + 0.05 * q * v.run), k * (1 - 0.06 * q * v.run), k); } else r.hide(12);
      walkPegs(r, v, legs, { stride: 0.88, duty: 0.54, lift: 0.12 });
    },
  };
}

export function weevil(): PestModel {
  const s = new Sculpt(), legs: Peg[] = []; const lime = hex('#a9dc35'), leaf = hex('#3f8f2a'), dark = hex('#1f5a3a'), brass = hex('#f5ab22'), wine = hex('#7a2340'); // 1 body, 2 head, 3/4 trumpet, 5/6 feelers, 7.. legs
  s.loft({ path: (t) => [0, 0.40 + 0.02 * Math.sin(t * 3), 0.28 - 0.86 * t], sec: (t) => { const q = prof([[0, 0.16], [0.10, 0.27], [0.45, 0.415], [0.75, 0.37], [0.93, 0.19], [1, 0.05]])(t); return [q, q * 0.98, q * 0.72]; }, n: 13, m: 11 }, { col: lime, col2: leaf, pat: PAT.dots, a2: 0.27, uv: (p) => [p.x * 4.2, p.z * 4.2 + 0.5], gloss: 1, bone: 1 });
  s.lens([0, 0.775, -0.12], [0.022, 0.40, 0.06], 0, 1.52, { col: dark, bone: 1 }, 8, 1); // the seam down its back
  const C: V3 = [0, 0.46, 0.34], R: V3 = [0.235, 0.22, 0.215]; s.ball(C, R, { col: lime, gloss: 0.7, bone: 2 }, 12, 8);
  eyePair(s, C, R, { yaw: 0.70, pitch: 0.46, r: [0.128, 0.140], iris: hex('#d8357c'), lid: leaf, slant: 0.10, bone: 2, up: 0.55 });
  const N: V3[] = [[0, 0.44, 0.50], [0, 0.45, 0.66], [0, 0.36, 0.84], [0, 0.29, 0.98], [0, 0.33, 1.12], [0, 0.40, 1.20]]; const nb = (p: { z: number }): [number, number, number] => (p.z < 0.62 ? [2, 3, ss(0.52, 0.62, p.z) * 0.5] : p.z < 0.78 ? [3, 2, 0.5 - 0.5 * ss(0.62, 0.74, p.z)] : p.z < 0.92 ? [3, 4, ss(0.80, 0.92, p.z) * 0.5] : [4, 3, 0.5 - 0.5 * ss(0.92, 1.0, p.z)]);
  s.tube(N, [0.100, 0.078, 0.066, 0.066, 0.092, 0.150], { col: brass, col2: hex('#ffe07a'), pat: PAT.stripe, a2: 0.18, uv: (p) => [p.u, p.v * 3.5 + 0.2], gloss: 1, bone: nb }, 9, 14); // it is not a trunk
  s.lens([0, 0.402, 1.204], [0.118, 0.118, 0.012], 0, 0.72, { col: wine, bone: 4 }, 9, 1);
  feelers(s, [[0.06, 0.48, 0.62], [0.20, 0.62, 0.66], [0.30, 0.60, 0.80]], [0.024, 0.022], 0.050, { col: dark }, { col: brass, gloss: 0.6 }, [5, 6]);
  let b = 7; for (const [z, kz, fz, ph] of [[0.16, 0.10, 0.20, 0], [-0.08, 0, -0.06, 0.5], [-0.32, -0.08, -0.32, 0]] as const) b = pegPair(s, legs, b, ph, { hip: [0.24, 0.26, z], knee: [0.47, 0.30, z + kz], foot: [0.50, 0, z + fz], r: [0.072, 0.064, 0.056], skin: { col: leaf }, sock: wine });
  crown(s, [0, 0.665, 0.32], 0.115, 2); s.paint(0.05, 0.50, 0.55);
  return {
    type: 'weevil', bones: b, body: s.build(), top: 1.10, head: [2, 0, 0.68, 0.38], foot: [0.50, 0.62], dieDur: 0.24, dust: '#d6f08a', dust2: '#f5ab22', half: 0.45,
    pose(r, v) {
      stand(r, v, { h: 0.34, bob: 0.05, stride: 0.80, waddle: 0.10 }); const spit = v.act === 'jam' || v.act === 'spit' ? v.actW : 0, p = v.actP, load = spit * (p < 0.55 ? ease(p / 0.55) : 0), shot = spit * pulse((p - 0.55) / 0.40); // breathes in, cheeks out, then a blast
      const sniff = Math.sin(v.clock * 3.4 + v.seed * 8) * 0.10 * (1 - spit) * (1 - v.sleep), puff = 1 + 0.30 * load - 0.10 * shot;
      r.joint(2, 1, 0, 0.42, 0.22, sniff * 0.5 - 0.55 * load - 0.25 * shot + 0.3 * v.sleep + chomp(v) * 0.2 * v.attack, Math.sin(v.clock * 1.3 + v.seed * 5) * 0.24 * (1 - spit) * (1 - v.sleep) + v.turn * 0.05, 0, 0, 0, -0.08 * load + 0.10 * shot, puff);
      r.joint(3, 2, 0, 0.45, 0.62, sniff - 0.45 * load + 0.15 * shot + 0.10 * v.run * Math.sin(v.walk * 5.5 / v.scale), sniff * 0.6, 0); r.joint(4, 3, 0, 0.33, 0.90, sniff * 1.3 - 0.35 * load + 0.25 * shot, 0, 0, 0, 0, 0, 1 / puff * (1 + 0.45 * shot));
      for (const d of [1, -1]) { const [x, y] = feel(v, d, 1.2); r.joint(d > 0 ? 5 : 6, 3, 0.06 * d, 0.48, 0.62, x, y, 0); } walkPegs(r, v, legs, { stride: 0.80, duty: 0.58, lift: 0.12 });
    },
  };
}
void mulc; void fract; void INK;
