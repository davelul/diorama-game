/** The clothes moth, the hornet and the death's-head hawkmoth, who has a dressing room of her own. */
import { clamp01, lerp } from '@/core/math';
import { bite, chomp, ease, feel, flinch, popping, pulse } from '../anim';
import { Leg, type Rig } from '../rig';
import { hex, PAT, prof, Sculpt, ss, type Col, type Skin, type V3 } from '../sculpt';
import type { PestModel, PestView } from '../types';
import { crown, eyePair, feelers, GOLD, INK, IVORY, mouth, spine } from './parts';

interface WingShape { root: V3; len: number; lead: (u: number) => number; trail: (u: number) => number; bones: number[]; pat: number; col: Col; col2: Col; nu?: number; nv?: number; camber?: number; dihedral?: number }
/** Flat rest-pose wing pair in the XZ plane, drawn on both sides; `bones` lists inner→outer bones for the +X side, `other` for the -X side. */
function wingPair(w: Sculpt, o: WingShape, other: number[]): void {
  for (const d of [1, -1]) for (const under of [false, true]) {
    const B = d > 0 ? o.bones : other, n = B.length;
    w.film((u, v) => [o.root[0] * d + d * u * o.len, o.root[1] + (o.camber ?? 0.04) * o.len * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.05)) * (1 - u * 0.5), o.root[2] + lerp(o.lead(u), o.trail(u), v)], o.nu ?? 12, o.nv ?? 3,
      { col: o.col, col2: o.col2, pat: o.pat, shade: under ? 0.7 : 1, bone: (p) => { if (n === 1) return [B[0], 0, 0]; const f = clamp01(p.u) * (n - 1) * 1.15, i = Math.min(n - 1, Math.floor(f)); return [B[i], B[Math.min(n - 1, i + 1)], ss(0, 1, f - i)]; } }, (d < 0) !== under);
  }
}
/** Airborne body: bone 0 at flight height, bone 1 rests round the origin; hangs, banks, dives, tumbles when dead. */
function fly(r: Rig, v: PestView, o: { pitch: number; bob: number; wob: number; lift?: number; big?: boolean }): void {
  const born = ease(clamp01(v.age / 0.5)); let y = Math.sin(v.clock * 3.1 + v.seed * 9) * o.bob + Math.sin(v.clock * 5.7 + v.seed * 4) * o.bob * 0.4 + (o.lift ?? 0), p = o.pitch + v.run * 0.10 + Math.sin(v.clock * 2.3 + v.seed * 7) * o.wob, rl = v.roll + Math.sin(v.clock * 1.9 + v.seed * 5) * o.wob * 1.6, yw = Math.sin(v.clock * 1.3 + v.seed * 3) * o.wob * 1.4, sx = 1, sy = 1;
  if (v.attack > 0.01) { const s = chomp(v); y += (s < 0 ? -0.16 * s : -0.30 * s) * v.attack; p += (s < 0 ? 0.30 * s : 0.35 * s) * v.attack; }
  const f = flinch(v); if (f) { const k = o.big ? 0.35 : 1; p -= f * 0.40 * k; rl += f * 0.45 * v.deathDir * k; sy -= 0.22 * f * k; sx += 0.12 * f * k; }
  if (v.sleep > 0) { y -= 0.35 * v.sleep; p += 0.35 * v.sleep; } if (v.stun > 0) rl += Math.sin(v.clock * 7) * 0.4 * v.stun; if (v.confuse > 0) yw += Math.sin(v.clock * 3) * 0.6 * v.confuse;
  if (v.death >= 0 && !o.big) { const q = popping(v.death); sx = q.sx; sy = q.sy; rl += v.deathDir * 2.2 * ease(v.death / 0.24); y += q.y * 0.4; }
  r.root(0, v.x, v.y, v.z, v.yaw, 0, 0, v.scale * (0.5 + 0.5 * born)); r.joint(1, 0, 0, 0, 0, p, yw, rl, 0, y, 0, sx, sy, sx);
}

export function moth(): PestModel {
  const s = new Sculpt(); const butter = hex('#ffe3a3'), cream = hex('#fff6dc'), rose = hex('#f07f96'), wine = hex('#a8324e'); // 1 body, 2 head, 3/4 feelers, 5 6 / 7 8 forewings, 9 / 10 hindwings, 11 legs, 12 tail
  s.loft({ path: (t) => [0, 0, 0.14 - 0.76 * t], sec: (t) => { const a = prof([[0, 0.10], [0.25, 0.155], [0.6, 0.135], [0.9, 0.07], [1, 0.02]])(t); return [a, a]; }, n: 9, m: 9 }, { col: butter, col2: rose, pat: PAT.stripe, a2: 0.40, uv: (p) => [0, p.v * 4.5], bone: (p) => [1, 12, ss(0.0, -0.25, p.z)] });
  for (let row = 0; row < 2; row++) for (let i = 0; i < 11; i++) { const a = ((i + row * 0.5) / 11) * 6.283, x = Math.cos(a), y = Math.sin(a), q = row ? 0.115 : 0.13; if (row && y < -0.7) continue; s.tuft([x * q, 0.02 + y * q, row ? 0.24 : 0.13], [x * 1.0, y * 1.0 + 0.1, row ? 0.10 : -0.55], row ? 0.17 : 0.22, 0.078, [x * 0.7, y * 0.5 + 0.7, 0.2], { col: cream, col2: butter, bone: 1 }, { flat: 0.55 }); } // the collar
  const C: V3 = [0, 0.075, 0.345], R: V3 = [0.185, 0.170, 0.165]; s.ball(C, R, { col: cream, bone: 2 }, 11, 7);
  eyePair(s, C, R, { yaw: 0.62, pitch: 0.26, r: [0.112, 0.128], iris: wine, lid: rose, slant: 0.08, kind: PAT.bead, bone: 2, up: 0.50 }); mouth(s, C, R, { pitch: -0.36, r: [0.062, 0.050], skin: cream, fang: 0.5, bone: 2 });
  for (const d of [1, -1]) { const b = d > 0 ? 3 : 4; s.tube([[0.06 * d, 0.21, 0.38], [0.14 * d, 0.34, 0.46], [0.29 * d, 0.40, 0.56]], [0.022, 0.018, 0.012], { col: wine, bone: b }, 4, 4); s.loft({ path: [[0.085 * d, 0.25, 0.42], [0.18 * d, 0.36, 0.50], [0.34 * d, 0.41, 0.60]], sec: (t) => { const q = 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)); return [q, 0.012]; }, n: 5, m: 6, ts: 'lin' }, { col: rose, col2: wine, pat: PAT.stripe, a2: 0.35, uv: (p) => [0, p.v * 6], bone: b });
    for (const [z, l] of [[0.10, 0.17], [-0.04, 0.22]] as const) s.tube([[0.06 * d, -0.10, z], [0.13 * d, -0.19, z - 0.01], [0.11 * d, -0.19 - l * 0.6, z - 0.08]], [0.030, 0.026, 0.022], { col: wine, bone: 11 }, 4, 3); }
  const fl = (u: number): number => 0.14 + 0.16 * Math.sin(u * 2.3) - 0.20 * u * u, hl = (u: number): number => 0.03 - 0.12 * u, bitten = (u: number, a: number, w: number, k: number): number => k * Math.max(0, 1 - ((u - a) / w) ** 2);
  wingPair(s, { root: [0.08, 0.05, 0.06], len: 0.98, lead: fl, trail: (u) => fl(u) - lerp(0.24, 0.62, Math.sin(u * 1.9)) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 5))) + bitten(u, 0.62, 0.10, 0.13), bones: [5, 6], pat: PAT.wingArgyle, col: rose, col2: butter, nu: 13, nv: 3 }, [7, 8]);
  wingPair(s, { root: [0.08, 0.02, -0.08], len: 0.66, lead: hl, trail: (u) => hl(u) - lerp(0.22, 0.56, Math.sin(u * 1.9)) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 4))), bones: [9], pat: PAT.trim, col: butter, col2: rose, nu: 8, nv: 3 }, [10]);
  crown(s, [0, 0.225, 0.33], 0.085, 2);
  return {
    type: 'moth', bones: 13, body: s.build(), top: 0.52, head: [2, 0, 0.24, 0.32], foot: [0.55, 0.45], dieDur: 0.24, dust: '#fff6dc', dust2: '#f07f96', half: 0.42, flying: true,
    pose(r, v) {
      const ph = v.clock * 12.5 + v.seed * 6.28, amp = 1.0 - 0.45 * v.sleep; fly(r, v, { pitch: -0.34, bob: 0.10, wob: 0.07, lift: -Math.cos(ph - 0.3) * 0.045 });
      r.joint(2, 1, 0, 0.05, 0.24, 0.26 + Math.sin(v.clock * 2.7 + v.seed * 5) * 0.08 + 0.3 * v.sleep, Math.sin(v.clock * 1.6 + v.seed * 6) * 0.18, 0);
      for (const d of [1, -1]) {
        const [x, y] = feel(v, d, 1.1); r.joint(d > 0 ? 3 : 4, 2, 0.06 * d, 0.21, 0.38, x * 0.8, y, 0);
        const a = Math.sin(ph) * amp * 0.80 + 0.28, tw = Math.cos(ph) * 0.34 * amp; r.joint(d > 0 ? 5 : 7, 1, 0.08 * d, 0.05, 0.06, tw, -d * 0.14, d * a); r.joint(d > 0 ? 6 : 8, d > 0 ? 5 : 7, 0.54 * d, 0.05, 0.06, tw * 0.5, 0, d * Math.sin(ph - 1.0) * 0.42 * amp); r.joint(d > 0 ? 9 : 10, 1, 0.08 * d, 0.02, -0.08, tw * 0.6, 0, d * (Math.sin(ph - 0.5) * amp * 0.66 + 0.14));
      }
      r.joint(11, 1, 0, -0.10, 0.05, 0.25 + Math.sin(v.clock * 2.9 + v.seed * 5) * 0.15, 0, Math.sin(v.clock * 2.2) * 0.08); r.joint(12, 1, 0, 0, -0.08, 0.10 * Math.sin(ph + 1) * amp + 0.18, 0, 0);
    },
  };
}

export function hornet(): PestModel {
  const s = new Sculpt(); const yel = hex('#ffc81e'), black = hex('#241c30'), red = hex('#e8322e'), glass = hex('#a8e4ff'); // 1 thorax, 2 head, 3/4 feelers, 5 6 abdomen, 7/8 forewings, 9/10 hindwings, 11/12 legs, 13/14 jaws, 15/16 scarf
  s.ball([0, 0.03, 0.05], [0.200, 0.185, 0.215], { col: black, gloss: 0.7, bone: 1 }, 10, 6); s.lens([0, 0.205, 0.04], [0.10, 0.13, 0.03], 0, 1.5, { col: yel, bone: 1 }, 5, 1);
  s.loft({ path: (t) => [0, -0.02 - 0.15 * t * t, -0.16 - 0.80 * t], sec: (t) => { const r = prof([[0, 0.05], [0.10, 0.17], [0.30, 0.245], [0.55, 0.225], [0.85, 0.095], [1, 0.03]])(t); return [r, r * 0.93]; }, n: 11, m: 13, ts: 'lin' }, { col: yel, col2: black, pat: PAT.stripe, a2: 0.46, uv: (p) => [0, p.v * 4.2 + 0.05], gloss: 1, bone: (p) => [5, 6, ss(-0.40, -0.68, p.z)] });
  s.tube([[0, -0.165, -0.92], [0, -0.20, -1.08], [0, -0.26, -1.30]], [0.052, 0.036, 0.003], { col: hex('#c9d4e6'), col2: red, pat: PAT.trim, a2: 0.78, gloss: 1, bone: 6 }, 6, 6); // the lance
  const C: V3 = [0, 0.05, 0.345], R: V3 = [0.215, 0.180, 0.165]; s.ball(C, R, { col: yel, col2: black, pat: PAT.trim, uv: (p) => [0, (p.y + 0.13) / 0.36], a2: 0.80, gloss: 0.8, bone: 2 }, 12, 8);
  eyePair(s, C, R, { yaw: 0.62, pitch: 0.22, r: [0.135, 0.120], iris: hex('#ff4a2a'), lid: black, slant: 0.72, bone: 2, up: 0.48 });
  for (const d of [1, -1]) {
    s.tube([[0.06 * d, 0.20, 0.40], [0.16 * d, 0.36, 0.42], [0.24 * d, 0.34, 0.60]], [0.026, 0.024, 0.018], { col: black, bone: d > 0 ? 3 : 4 }, 5, 6); s.tube([[0.09 * d, -0.08, 0.45], [0.13 * d, -0.14, 0.54], [0.03 * d, -0.15, 0.60]], [0.045, 0.038, 0.008], { col: black, gloss: 0.6, bone: d > 0 ? 13 : 14 }, 5, 4, 0.7);
    for (const [z, x, l] of [[0.14, 0.22, 0.24], [0.02, 0.27, 0.32], [-0.10, 0.24, 0.40]] as const) s.tube([[0.10 * d, -0.10, z], [x * d, -0.18, z - 0.02], [(x + 0.03) * d, -0.18 - l * 0.55, z - 0.11], [(x - 0.02) * d, -0.18 - l, z - 0.16]], [0.044, 0.040, 0.034, 0.022], { col: yel, col2: black, pat: PAT.trim, a2: 0.55, bone: d > 0 ? 11 : 12 }, 5, 5);
    s.loft({ path: [[0.02 * d, 0.14, 0.17], [0.07 * d, 0.22, -0.03], [0.12 * d, 0.24, -0.24], [0.15 * d, 0.22, -0.46]], sec: (t) => [0.050 + 0.030 * t, 0.012], n: 5, m: 5, ts: 'lin' }, { col: red, col2: IVORY, pat: PAT.trim, a2: 0.80, bone: d > 0 ? 15 : 16 });
  }
  s.ring([0, 0.035, 0.205], 0.150, 0.052, { col: red, bone: 1 }, 11, 5);
  const fl = (u: number): number => 0.05 + 0.06 * Math.sin(u * 2.8) - 0.24 * u, hl = (u: number): number => 0.02 - 0.20 * u; const tip = (u: number): number => Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.7);
  wingPair(s, { root: [0.12, 0.14, 0.10], len: 1.06, lead: fl, trail: (u) => fl(u) - lerp(0.12, 0.34, Math.sin(u * 2.1)) * tip(u), bones: [7], pat: PAT.wingGlass, col: glass, col2: hex('#e8fbff'), nu: 9, nv: 2, camber: 0.03 }, [8]); wingPair(s, { root: [0.12, 0.11, -0.02], len: 0.70, lead: hl, trail: (u) => hl(u) - lerp(0.10, 0.25, Math.sin(u * 2.1)) * tip(u), bones: [9], pat: PAT.wingGlass, col: glass, col2: hex('#e8fbff'), nu: 7, nv: 2, camber: 0.03 }, [10]);
  crown(s, [0, 0.205, 0.33], 0.090, 2);
  return {
    type: 'hornet', bones: 17, body: s.build(), top: 0.58, head: [2, 0, 0.22, 0.34], foot: [0.6, 0.65], dieDur: 0.24, dust: '#ffe07a', dust2: '#241c30', half: 0.55, flying: true,
    pose(r, v) {
      const jam = v.act === 'jam' ? v.actW : 0, stab = jam * pulse((v.clock * 1.5 + v.seed) % 1), wind = v.act === 'windup' ? v.actW : 0, s1 = chomp(v) * v.attack; fly(r, v, { pitch: -0.24 - 0.55 * jam - 0.4 * wind, bob: 0.06, wob: 0.04, lift: -0.16 * stab + 0.10 * jam }); const ph = v.clock * 46 + v.seed * 6.28, amp = 0.72 - 0.3 * v.sleep;
      r.joint(2, 1, 0, 0.02, 0.26, 0.20 + Math.sin(v.clock * 2.9 + v.seed * 5) * 0.06 + 0.35 * jam, Math.sin(v.clock * 1.8 + v.seed * 6) * 0.25 * (1 - jam), 0); for (const d of [1, -1]) { const [x, y] = feel(v, d, 0.9); r.joint(d > 0 ? 3 : 4, 2, 0.06 * d, 0.20, 0.40, x * 0.8, y, 0); r.joint(d > 0 ? 13 : 14, 2, 0.09 * d, -0.08, 0.45, 0, d * bite(v) * 0.6, 0); }
      const st = Math.max(0, s1) + wind * 0.7 + 0.75 * jam + 0.5 * stab; r.joint(5, 1, 0, 0, -0.15, 0.14 + Math.sin(v.clock * 3.3 + v.seed * 4) * 0.06 + 0.75 * st, 0, 0); r.joint(6, 5, 0, -0.08, -0.56, 0.10 + 0.55 * st, 0, 0);
      for (const d of [1, -1]) { const a = Math.sin(ph) * amp + 0.26, tw = Math.cos(ph) * 0.38 * amp; r.joint(d > 0 ? 7 : 8, 1, 0.12 * d, 0.14, 0.10, tw, d * 0.12, d * a); r.joint(d > 0 ? 9 : 10, 1, 0.12 * d, 0.11, -0.02, tw * 0.8, d * 0.05, d * (Math.sin(ph - 0.35) * amp * 0.9 + 0.18)); r.joint(d > 0 ? 11 : 12, 1, 0.10 * d, -0.10, 0.02, 0.22 + v.run * 0.20 + Math.sin(v.clock * 2.7 + d + v.seed * 6) * 0.10 - 0.8 * jam, 0, d * (0.05 + 0.25 * jam)); r.joint(d > 0 ? 15 : 16, 1, 0.02 * d, 0.14, 0.17, 0.10 + 0.22 * Math.sin(v.clock * 8 + d * 1.1) + 0.25 * (1 - v.run) - 0.35 * jam, d * 0.18 * Math.sin(v.clock * 6.1 + d) - v.turn * 0.10, 0); }
    },
  };
}

export function hawkmoth(): PestModel {
  const s = new Sculpt(), legs: Leg[] = []; const night = hex('#33235f'), plum = hex('#5c3596'), lil = hex('#c8a8ff'), saff = hex('#ffae1e'), black = hex('#1a1130'), magenta = hex('#ff3f86');
  // 1 thorax, 2 head, 3 4 5 abdomen, 6/7 feelers, 8/9 feeler tips, 10 11 12 / 13 14 15 forewings, 16 17 / 18 19 hindwings, 20 tongue, 21 ruff, 22.. legs
  const z = [-0.25, -1.0, -1.75]; const asec = prof([[0, 0.40], [0.12, 0.56], [0.35, 0.59], [0.65, 0.46], [0.88, 0.24], [1, 0.04]]);
  s.loft({ path: (t) => [0, -0.05 - 0.10 * t, -0.15 - 2.35 * t], sec: (t) => { const q = asec(t); return [q, q * 0.92]; }, n: 14, m: 18 }, { col: saff, col2: black, pat: PAT.stripe, a2: 0.44, uv: (p) => [0, p.v * 6.6 + 0.2], gloss: 0.4, bone: spine(z, 3, 0.5) });
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; s.tuft([Math.sin(a) * 0.10, -0.12, -2.36], [Math.sin(a) * 0.8, 0.1, -1], 0.46, 0.10, [0, 1, 0], { col: night, col2: saff, bone: 5 }, { flat: 0.6 }); }
  s.ball([0, 0.05, 0.50], [0.78, 0.64, 0.90], { col: night, bone: 1 }, 16, 10); s.lens([0, 0.40, 0.34], [0.60, 0.62, 0.36], 0, 1.16, { col: night, col2: hex('#ffe9c4'), pat: PAT.skull, bone: 1 }, 20, 4); // she wears it on her back and expects to be asked about it
  for (const d of [1, -1]) for (let i = 0; i < 7; i++) { const a = 0.15 + i * 0.42; s.tuft([Math.sin(a) * 0.70 * d, 0.10 + Math.cos(a) * 0.46, 0.10 - 0.05 * i], [Math.sin(a) * d, Math.cos(a) * 0.45 - 0.2, -1.0], 0.52, 0.20, [Math.sin(a) * d, Math.cos(a) + 0.3, -0.2], { col: night, col2: plum, bone: 1 }, { flat: 0.45, bend: [0, -0.2, -0.1] }); }
  for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 4.3, x = Math.sin(a), y = Math.cos(a), l = 1.0 - 0.32 * Math.abs(i / 14 - 0.5) * 2; s.loft({ path: [[x * 0.42, 0.06 + y * 0.40, 1.10], [x * 0.78 * l, 0.10 + y * 0.74 * l, 1.16], [x * 1.16 * l, 0.14 + y * 1.10 * l, 1.02]], sec: (t) => [0.155 * Math.sin(Math.PI * (0.22 + 0.76 * t)), 0.03], n: 5, m: 4, ts: 'lin', up: [0, 0, 1] }, { col: plum, col2: saff, pat: PAT.trim, a2: 0.68, bone: 21 }); } // a stage collar
  const C: V3 = [0, 0.06, 1.46], R: V3 = [0.50, 0.44, 0.42]; s.ball(C, R, { col: plum, bone: 2 }, 15, 10);
  eyePair(s, C, R, { yaw: 0.58, pitch: 0.18, r: [0.285, 0.300], iris: magenta, lid: night, slant: 0.55, bone: 2, up: 0.42, n: 18 }); mouth(s, C, R, { pitch: -0.42, r: [0.185, 0.130], skin: plum, fang: 1, bone: 2 }); s.lens([0, 0.42, 1.68], [0.075, 0.105, 0.04], 0, 0.8, { col: magenta, gloss: 1, bone: 2 }, 4, 1);
  for (const d of [1, -1]) {
    for (const [x, y, k] of [[0.46, 0.33, 0.9], [0.52, 0.24, 1.0], [0.53, 0.14, 0.85]] as const) s.tuft([x * d, y, 1.66], [d * 1.0, 0.75 * k, 0.25], 0.24, 0.045, [0, 0.4, 1], { col: black, bone: 2 }, { flat: 0.5 }); // lashes
    const b = d > 0 ? 6 : 7; s.tube([[0.20 * d, 0.42, 1.52], [0.44 * d, 0.92, 1.62], [0.86 * d, 1.20, 1.80]], [0.060, 0.070, 0.075], { col: saff, bone: b }, 6, 7); s.tube([[0.86 * d, 1.20, 1.80], [1.22 * d, 1.22, 2.00], [1.36 * d, 1.00, 2.14]], [0.075, 0.070, 0.090], { col: saff, col2: magenta, a2: 0.70, pat: PAT.trim, bone: b + 2 }, 6, 6);
  }
  s.tube([[0, -0.20, 1.84], [0, -0.36, 2.00], [0, -0.48, 1.90], [0, -0.42, 1.78], [0, -0.34, 1.85]], [0.045, 0.042, 0.038, 0.032, 0.020], { col: magenta, bone: 20 }, 5, 12);
  const l1 = (u: number): number => 0.46 + 0.44 * Math.sin(u * 1.9) - 1.00 * u * u, l2 = (u: number): number => 0.10 - 0.55 * u, scal = (u: number, n: number): number => 0.075 * Math.abs(Math.sin(u * n)) * Math.min(1, u * 3);
  wingPair(s, { root: [0.42, 0.22, 0.62], len: 3.65, lead: l1, trail: (u) => l1(u) - lerp(0.72, 1.95, Math.sin(u * 1.75)) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.6)), 0.6) - scal(u, 17), bones: [10, 11, 12], pat: PAT.hawkFore, col: night, col2: saff, nu: 30, nv: 5 }, [13, 14, 15]);
  wingPair(s, { root: [0.40, 0.10, 0.02], len: 2.35, lead: l2, trail: (u) => l2(u) - lerp(0.70, 1.70, Math.sin(u * 1.9)) * Math.pow(Math.max(0, 1 - Math.pow(u, 3)), 0.6) - scal(u, 13), bones: [16, 17], pat: PAT.hawkHind, col: saff, col2: IVORY, nu: 20, nv: 5 }, [18, 19]);
  let b = 22; for (const [zz, fz, ph] of [[0.92, 0.45, 0], [0.55, 0.05, 0.5], [0.18, -0.5, 0]] as const) for (const d of [1, -1]) { const h: V3 = [0.42 * d, -0.36, zz], k: V3 = [0.86 * d, -0.55, zz + fz * 0.6], f: V3 = [0.80 * d, -1.18, zz + fz]; s.limb(h, k, 0.10, 0.085, { col: plum, bone: b }, { n: 6, m: 4 }); s.tube([k, [(k[0] + f[0]) / 2 + 0.04 * d, (k[1] + f[1]) / 2, (k[2] + f[2]) / 2], f], [0.080, 0.070, 0.035], { col: plum, col2: black, pat: PAT.trim, a2: 0.45, bone: b + 1 }, 6, 4); legs.push(new Leg({ hip: h, knee: k, foot: f, bone: b, ph: (ph + (d > 0 ? 0 : 0.5)) % 1 })); b += 2; }
  crown(s, [0, 0.47, 1.40], 0.22, 2); void lil; void GOLD;
  return {
    type: 'hawkmoth', bones: b, body: s.build(), top: 1.5, head: [2, 0, 0.62, 1.45], foot: [2.2, 1.8], dieDur: 2.4, dust: '#ffd27a', dust2: '#5c3596', half: 1.8, flying: true,
    pose(r, v) {
      const gust = v.act === 'gust' ? v.actW : 0, dive = v.act === 'dive' ? v.actW : 0, dim = v.act === 'dim' ? v.actW : 0, roar = v.act === 'roar' || v.act === 'summon' ? v.actW : 0, dead = v.death >= 0; if (!v.mem) v.mem = new Float32Array([v.seed * 6]);
      const coil = gust * (1 - ease(v.actP / 0.45)); // draws the wings right back before the blow
      v.mem[0] = (v.mem[0] + v.dt * (dead ? 9 : lerp(5.4 + 1.2 * v.phase, 11, gust * (1 - coil)) * (1 - 0.55 * dive) * (1 - 0.6 * roar) * (1 - 0.8 * coil))) % 628.318; const ph = v.mem[0];
      const amp = dead ? 0.7 * Math.max(0.12, 1 - v.death * 0.7) : lerp(0.66, 1.0, gust) * (1 - 0.75 * dive) * (1 - 0.5 * v.sleep) * (1 - 0.6 * roar) * (1 - 0.7 * coil), mid = 0.16 + 0.50 * dim + 0.55 * dive + 0.70 * coil + 0.34 * roar;
      fly(r, v, { pitch: -0.16 - 0.60 * coil + 0.10 * gust + 0.45 * dive - 0.35 * dim - 0.62 * roar, bob: 0.16, wob: 0.03, lift: -Math.cos(ph) * 0.14 * amp + 0.35 * roar, big: true }); // the heavy body rises on the downstroke; for a bow she stands up in the air
      if (dead) { const t = clamp01(v.death / 1.0), g = -v.alt * ease(t) + 0.4 * ease(t); r.joint(1, 0, 0, 0, 0, 0.35 * Math.sin(v.death * 5) * (1 - t), v.deathDir * 2.6 * t, v.deathDir * 0.35 * Math.sin(v.death * 7) * (1 - t), Math.sin(v.death * 4) * 0.5 * (1 - t), v.y > -50 ? g / v.scale : 0, 0); }
      r.joint(2, 1, 0, 0, 1.18, 0.16 + Math.sin(v.clock * 1.9) * 0.05 + 0.3 * coil + 0.45 * roar - 0.1 * Math.max(0, flinch(v)), Math.sin(v.clock * 1.1 + v.seed * 6) * 0.20 * (1 - roar), 0.10 * Math.sin(v.clock * 0.8) * (1 - roar)); const fan = 1 + 0.05 * Math.sin(v.clock * 1.9) + 0.22 * roar + 0.12 * v.phase; r.joint(21, 1, 0, 0.08, 1.12, -0.10 + 0.05 * Math.sin(v.clock * 1.9 + 1) - 0.15 * roar, 0, 0, 0, 0, 0, fan);
      for (let i = 0; i < 3; i++) r.joint(3 + i, i ? 2 + i : 1, 0, -0.05, z[i] + 0.12, 0.09 + Math.sin(ph - 0.9 - i * 0.7) * 0.08 * amp + 0.30 * coil * (i ? 1 : 0.5) + 0.22 * roar, v.turn * -0.05 + Math.sin(v.clock * 1.3 - i) * 0.05, 0);
      for (const d of [1, -1]) {
        const [x, y] = feel(v, d, 0.7); r.joint(d > 0 ? 6 : 7, 2, 0.20 * d, 0.42, 1.52, x * 0.7, y * 0.8, 0); r.joint(d > 0 ? 8 : 9, d > 0 ? 6 : 7, 0.86 * d, 1.20, 1.80, Math.sin(v.clock * 4 + d) * 0.16, 0, 0);
        const F = d > 0 ? 10 : 13, tw = Math.cos(ph) * 0.28 * amp; r.joint(F, 1, 0.42 * d, 0.22, 0.62, tw, d * (-0.10 - 0.40 * dive + 0.15 * gust), d * (Math.sin(ph) * amp + mid)); r.joint(F + 1, F, 1.7 * d, 0.22, 0.62, tw * 0.5, 0, d * (Math.sin(ph - 0.75) * 0.32 * amp - 0.10 * dim)); r.joint(F + 2, F + 1, 2.9 * d, 0.22, 0.5, tw * 0.5, 0, d * Math.sin(ph - 1.4) * 0.38 * amp);
        const H = d > 0 ? 16 : 18; r.joint(H, 1, 0.40 * d, 0.10, 0.02, tw * 0.6, d * -0.30 * dive, d * (Math.sin(ph - 0.40) * amp * 0.80 + mid * 0.55)); r.joint(H + 1, H, 1.45 * d, 0.10, -0.2, tw * 0.4, 0, d * Math.sin(ph - 1.2) * 0.32 * amp);
      }
      r.joint(20, 2, 0, -0.20, 1.84, -0.9 * v.attack + Math.sin(v.clock * 1.7) * 0.06, 0, 0);
      for (let i = 0; i < legs.length; i++) { const l = legs[i], F = l.d.foot, q = Math.sin(v.clock * 2.1 + i * 1.3) * 0.08, sx = 1 / v.scale; void sx; r.pt(1, F[0] * (1 - 0.15 * v.run + 0.25 * roar), F[1] + q + 0.25 * v.run + 0.35 * dive, F[2] - 0.20 * v.run + q); r.leg(l, 1, r.px, r.py, r.pz, v.scale); }
      v.glow = Math.max(v.glow, dim, roar); v.mouth = Math.max(v.mouth, 0.7 * coil);
    },
  };
}
void INK; void feelers; void ({} as Skin);
