/** The everyday foe: a goblin in a stolen hood, with a splinter of somebody's Hearth lashed to a stick. */
import { lerp } from '@/core/math';
import { blow, flinch, fract, pulse } from '../anim';
import { arms, B, belt, feet, folk, grip, hood, legs, patch, stride, tunic } from '../folk';
import { crystal, fade, SKIN, SKY } from '../kit';
import { hex, PAT, prof, Sculpt, ss, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { crown, mouth } from './parts';

const EAR_L = B.FREE, EAR_R = EAR_L + 1, TAIL = EAR_L + 2, FLAP = EAR_L + 3, BONES = EAR_L + 4;
export function beetle(): PestModel {
  const s = new Sculpt(), F = folk({ hip: [0.092, 0.295, 0], knee: [0.128, 0.180, 0.050], ankle: [0.128, 0.062, -0.01], shoulder: [0.160, 0.515, 0], elbow: [0.285, 0.410, -0.01], hand: [0.350, 0.290, 0.05], neck: [0, 0.545, 0.03] });
  const green = hex('#4fc07c'), lime = hex('#8be08a'), moss = hex('#1f7a62'), red = hex('#e2342c'), wine = hex('#9c1a34'), mustard = hex('#ffbe3c'), blue = hex('#3a67d6'), cream = hex('#ffeccb'), rose = hex('#ff8f8a'), tan = SKY.leather;
  const skin = { col: fade(green, lime, 0.60, 0.92) }, limb = { col: green };
  // head: wide cheeks, little chin
  const C: V3 = [0, 0.735, 0.065], R: V3 = [0.245, 0.205, 0.215]; s.ball(C, R, { ...skin, bone: B.HEAD }, 11, 7, (_t, _a, p) => { const y = (p[1] - C[1]) / R[1]; return y < 0 ? 0.035 * Math.sin(Math.PI * Math.min(1, -y * 1.25)) * Math.abs(p[0]) / 0.2 - 0.030 * Math.max(0, -y - 0.55) : 0; });
  s.loft({ path: [[0, 0.768, 0.245], [0, 0.752, 0.330], [0, 0.712, 0.405], [0, 0.664, 0.418]], sec: (t) => { const q = prof([[0, 0.056], [0.35, 0.050], [0.7, 0.043], [0.92, 0.026], [1, 0.003]])(t); return [q, q * 0.95]; }, n: 6, m: 5, ts: 'lin' }, { col: fade(rose, green, 0.67, 0.735), bone: B.HEAD }); // the nose comes round the corner first
  for (const d of [1, -1]) { // eyes that have seen something worth taking, under a drawn brow
    s.lens([0.108 * d, 0.775, 0.245], [0.078, 0.082, 0.036], 0.40 * d, 0.16, { col: hex('#ffd21e'), col2: moss, pat: PAT.slit, gloss: 0.72 * d, bone: B.HEAD }, 13, 2);
    s.tube([[0.030 * d, 0.792, 0.292], [0.105 * d, 0.850, 0.272], [0.190 * d, 0.872, 0.205]], [0.016, 0.021, 0.006], { col: hex('#12504a'), bone: B.HEAD }, 4, 3); // brow
    const b = d > 0 ? EAR_L : EAR_R, path: V3[] = [[0.19 * d, 0.755, 0.05], [0.36 * d, 0.815, 0.02], [0.53 * d, 0.870, -0.05], [0.70 * d, 0.885, -0.15]], w = prof([[0, 0.050], [0.28, 0.098], [0.6, 0.070], [1, 0.004]]);
    s.loft({ path, sec: (t) => { const q = w(t); return [q * 0.34, q]; }, n: 6, m: 7, ts: 'lin', up: [0, 1, 0] }, { col: fade(green, lime, 0.2, 0.62, 0), col2: rose, pat: PAT.trim, a2: 0.24, uv: (p) => { const e = p.u * 6.28318 - 1.5708; return [0, Math.cos(e) * d < 0 ? (1 - Math.abs(Math.sin(e))) * Math.min(1, 7 * p.v * (1 - p.v) * (1.25 - p.v)) : 0]; }, bone: (p) => [B.HEAD, b, ss(0.05, 0.30, p.v)] });
  }
  mouth(s, [0, 0.735, 0.065], [0.245, 0.205, 0.215], { pitch: -0.60, r: [0.150, 0.088], skin: green, fang: 1, bone: B.HEAD, sink: 1.01 });
  // the hood: too big, patched twice, and not his
  hood(s, { path: [[0, 0.755, 0.150], [0, 0.800, 0.010], [0, 0.865, -0.125], [0.01, 0.965, -0.255], [0.05, 1.000, -0.390], [0.11, 0.900, -0.490], [0.15, 0.760, -0.490]], w: prof([[0, 0.262], [0.12, 0.290], [0.30, 0.262], [0.48, 0.170], [0.66, 0.098], [0.84, 0.058], [1, 0.008]]), skin: { col: fade(wine, red, 0.50, 0.84), col2: hex('#ffb46a'), pat: PAT.hood, a2: 0.075, gloss: -1 }, hem: { col: SKY.gold, col2: SKY.goldDeep, pat: PAT.stripe, a2: 0.12, uv: (p) => [0, p.u * 9 + 0.5] }, hemR: 0.021, head: B.HEAD, tip: TAIL, flop: [0.42, 0.74], n: 11, m: 10 });
  patch(s, [0.205, 0.955, -0.035], 0.092, 0.85, 0.95, blue, cream, B.HEAD); patch(s, [-0.185, 0.895, -0.190], 0.075, -2.35, 0.45, mustard, wine, B.HEAD, 0.5); s.ball([0.155, 0.735, -0.485], 0.040, { ...SKIN.gold(), bone: TAIL }, 6, 5);
  // collar in rags over a leather shirt, a rope round the middle
  tunic(s, { rings: [[0.375, 0.262, 0.215, -0.02], [0.490, 0.215, 0.180, -0.01], [0.600, 0.120, 0.110, 0.02]], teeth: 8, cut: 0.085, skin: { col: fade(wine, red, 0.36, 0.55), col2: SKY.gold, pat: PAT.cloth, a2: 0.12, gloss: -1, uv: (p) => [p.u * 22, p.v] }, bone: B.CHEST });
  s.loft({ path: [[0, 0.245, 0], [0, 0.340, 0.012], [0, 0.460, 0.005], [0, 0.560, 0.01]], up: [0, 0, 1], sec: (t) => { const q = prof([[0, 0.120], [0.35, 0.162], [0.7, 0.140], [1, 0.080]])(t); return [q, q * 0.86]; }, n: 9, m: 5, ts: 'lin' }, { col: fade(SKY.leatherDeep, tan, 0.22, 0.46), bone: (p) => [B.HIPS, B.CHEST, ss(0.30, 0.42, p.y)] });
  tunic(s, { rings: [[0.150, 0.185, 0.160, 0], [0.235, 0.172, 0.148, 0.005], [0.320, 0.155, 0.135, 0.01]], teeth: 7, cut: 0.060, skin: { col: fade(SKY.leatherDeep, tan, 0.14, 0.32) }, bone: (p) => [B.HIPS, FLAP, p.z > 0 ? ss(0.27, 0.17, p.y) * 0.9 : ss(0.27, 0.17, p.y) * 0.5] });
  belt(s, [0, 0.318, 0.01], 0.160, 0.142, 0.025, { col: SKY.rope, col2: SKY.leather, pat: PAT.stripe, a2: 0.35, uv: (p) => [0, p.u * 12 + p.v * 1.5] }, B.HIPS);
  s.lens([0.02, 0.318, 0.168], [0.050, 0.046, 0.022], 0.1, 0, { ...SKIN.gold(), bone: B.HIPS }, 8, 1); s.ball([-0.155, 0.255, 0.060], [0.056, 0.066, 0.050], { col: mustard, col2: SKY.leather, pat: PAT.trim, uv: (p) => [0, (p.y - 0.19) / 0.13], a2: 0.72, bone: B.HIPS }, 7, 5);
  legs(s, F, { r: [0.068, 0.055, 0.046], skin: limb, n: 6 }); feet(s, F, { len: 0.155, w: 0.072, h: 0.105, skin: limb, nail: { col: cream } });
  arms(s, F, { r: [0.056, 0.050, 0.052], skin: limb, fore: { col: cream, col2: hex('#c9a06e'), pat: PAT.stripe, a2: 0.28, uv: (p) => [0, p.v * 4 + p.u] }, hand: limb, size: 0.078, n: 5 });
  // the club: a branch, some rope and the splinter
  const g = grip(F, 0.078), T = B.TOOL; s.loft({ path: [[g[0] + 0.01, g[1] + 0.012, g[2] - 0.17], [g[0], g[1], g[2] + 0.02], [g[0] - 0.012, g[1] + 0.015, g[2] + 0.22], [g[0] + 0.014, g[1] - 0.006, g[2] + 0.44]], sec: (t) => { const q = prof([[0, 0.030], [0.2, 0.024], [0.6, 0.032], [0.88, 0.052], [1, 0.030]])(t); return [q, q]; }, n: 6, m: 6, ts: 'lin' }, { col: SKY.wood, col2: SKY.woodDeep, pat: PAT.stripe, a2: 0.18, uv: (p) => [0, p.u * 3 + p.v * 2], bone: T });
  crystal(s, [g[0] + 0.012, g[1] + 0.03, g[2] + 0.33], [0.04, 0.20, 1], 0.50, 0.122, SKIN.star(1), T, { flat: 0.72, cut: 0.58, sides: 6 }); /* the mark of every goblin from any side: a lamp that burns */ crystal(s, [g[0] + 0.03, g[1] + 0.02, g[2] + 0.37], [0.45, 0.75, 0.55], 0.25, 0.060, SKIN.star(0.9), T); crystal(s, [g[0] - 0.01, g[1] - 0.02, g[2] + 0.36], [-0.5, -0.65, 0.6], 0.20, 0.052, SKIN.star(0.9), T);
  s.ring([g[0] + 0.010, g[1] + 0.004, g[2] + 0.345], 0.054, 0.030, { col: SKY.rope, col2: SKY.leather, pat: PAT.stripe, a2: 0.3, uv: (p) => [0, p.v * 3], bone: T }, 7, 4);
  crown(s, [0, 1.150, -0.02], 0.140, B.HEAD); s.paint(0.02, 0.42, 0.62);
  return {
    type: 'beetle', bones: BONES, body: s.build(), top: 1.10, head: [B.HEAD, 0, 0.98, 0.0], foot: [0.34, 0.34], dieDur: 0.24, dust: '#ffd9a0', dust2: '#e2342c', half: 0.42,
    pose(r, v) {
      const c = stride(r, v, F, { stride: 0.80, duty: 0.40, lean: 0.42, hunch: 0.14, bob: 0.060, lift: 0.130, kick: 1.3, swing: 0.95, bend: 1.15, twist: 0.34, sway: 0.11, tool: 'shoulder', wide: 1.12 }), w = c * 6.28318, t = v.clock, sd = v.seed * 9, f = Math.max(0, flinch(v)), s1 = blow(v) * v.attack;
      r.joint(B.TOOL, B.FORE_R, g[0], g[1], g[2], 0, -lerp(0.62, 0.30, v.run) * (1 - v.attack), 0);
      const jolt = Math.sin(2 * w + 0.9) * v.run; for (const d of [1, -1]) { const tw = pulse(fract(t * 0.37 + v.seed + d * 0.17) * 8) * 0.30 * (1 - v.run) * (1 - v.sleep); r.joint(d > 0 ? EAR_L : EAR_R, B.HEAD, 0.20 * d, 0.76, 0.05, 0, d * (0.34 * v.run + 0.14 * Math.sin(t * 1.9 + sd + d) * (1 - v.run) + 0.35 * f + 0.2 * Math.max(0, s1)), d * (0.16 * jolt - 0.10 * v.run - 0.55 * v.sleep + tw + 0.25 * f - 0.16 * s1 - 0.25 * v.stun)); }
      const cs = Math.cos(v.yaw), sn = Math.sin(v.yaw), wz = sn * v.swX + cs * v.swZ; r.joint(TAIL, B.HEAD, 0.0, 0.93, -0.22, -0.55 * v.run - 0.16 * Math.sin(2 * w + 0.2) * v.run - 0.35 * wz + 0.5 * Math.min(0, s1) + 0.10 * Math.sin(t * 1.6 + sd) * (1 - v.run), 0.30 * Math.sin(w - 0.5) * v.run + 0.14 * Math.sin(t * 1.2 + sd), 0);
      r.joint(FLAP, B.HIPS, 0, 0.285, 0, -0.16 * v.run + 0.22 * Math.sin(2 * w - 0.4) * v.run + 0.05 * Math.sin(t * 2.1 + sd), 0, 0.10 * Math.sin(w) * v.run);
    },
  };
}
