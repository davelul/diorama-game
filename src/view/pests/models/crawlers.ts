/** Hard little walkers: the silverfish, and the shells it shares with others. */
import { lerp } from '@/core/math';
import { feel, stand, walkPegs } from '../anim';
import type { Peg } from '../rig';
import { hex, PAT, prof, Sculpt, type Skin, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown, eyePair, pegPair, spine } from './parts';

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
