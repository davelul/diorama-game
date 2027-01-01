/** The magpie who keeps the stall: a green eyeshade, a small backpack with a bedroll on it, and an eye for whatever glitters. Built and posed like a pest (src/view/pests), so it shares their one material and draw. */
import { clamp01 } from '@/core/math';
import { ease, fract, pulse } from '@/view/pests/anim';
import { eyePair, onHead } from '@/view/pests/models/parts';
import { hex, PAT, prof, Sculpt, ss, type V3 } from '@/view/pests/sculpt';
import type { EnemyId } from '@/sim/types';
import type { PestModel } from '@/view/pests/types';

let made: PestModel | null = null;
/** about 1.5 high, facing +Z. `v.run` = hopping, `v.attack` = busy with a customer (nods, looks at the goods) */
export function magpie(): PestModel {
  if (made) return made; const s = new Sculpt(), ink = hex('#1c2030'), white = hex('#fbf4e4'), sheen = hex('#1f6f86'), teal = hex('#2fa38c'), beak = hex('#33303c'), leg = hex('#4a4250'), leather = hex('#a8622c'), brass = hex('#f2b632'), shade = hex('#2f9a4e'), red = hex('#d23a34');
  // 1 body, 2 head, 3 lower beak, 4/5 wings, 6 tail, 7 tail tip, 8/9 legs, 10 backpack
  const w = prof([[0, 0.05], [0.18, 0.27], [0.45, 0.36], [0.75, 0.27], [1, 0.08]]);
  s.loft({ path: (t) => [0, 0.92 - 0.46 * t + 0.06 * Math.sin(t * 3.14), 0.30 - 0.78 * t], sec: (t) => [w(t), w(t) * 1.02], n: 16, m: 12, ts: 'lin' }, { col: (p) => (p.y < 0.70 + 0.10 * Math.sin(p.x * 14) * 0.3 && p.z < 0.42 ? white : ink), bone: 1, gloss: 0.4 });
  s.ball([0, 0.60, 0.13], [0.285, 0.27, 0.25], { col: white, bone: 1 }, 14, 9); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.3; s.tuft([Math.sin(a) * 0.23, 0.80, 0.18 + Math.cos(a) * 0.14], [Math.sin(a) * 0.5, -0.9, 0.5], 0.17, 0.10, [Math.sin(a), 0.2, 0.8], { col: ink, bone: 1 }, { flat: 0.5 }); }
  const C: V3 = [0, 1.12, 0.30], R: V3 = [0.265, 0.245, 0.255]; s.ball(C, R, { col: ink, gloss: 0.5, bone: 2 }, 16, 11); s.tube([[0, 0.86, 0.20], [0, 0.98, 0.25], [0, 1.08, 0.28]], [0.235, 0.215, 0.20], { col: ink, bone: 2 }, 12, 4);
  s.loft({ path: (t) => [0, 1.105 - 0.055 * t * t, 0.50 + 0.30 * t], sec: (t) => { const q = 0.082 * Math.pow(Math.max(0, 1 - t), 0.7) + 0.006; return [q, q * 0.95, q * 0.25]; }, n: 9, m: 7, ts: 'lin' }, { col: beak, gloss: 0.9, bone: 2 }); s.loft({ path: (t) => [0, 1.080 - 0.030 * t * t, 0.49 + 0.25 * t], sec: (t) => { const q = 0.066 * Math.pow(Math.max(0, 1 - t), 0.7) + 0.005; return [q, q * 0.25, q * 0.75]; }, n: 9, m: 6, ts: 'lin' }, { col: beak, gloss: 0.6, bone: 3 });
  eyePair(s, C, R, { yaw: 0.78, pitch: 0.12, r: [0.092, 0.104], iris: hex('#ffb020'), lid: ink, slant: 0.16, bone: 2, up: 0.24 });
  // the eyeshade: a band and a green peak that glows a little where the lamp shines through it
  s.ring([0, 1.235, 0.285], 0.215, 0.030, { col: leather, bone: 2 }, 18, 5); { const v0 = s.count; s.sheet((u, v) => { const a = (u - 0.5) * 2.5, r = 0.225 + 0.21 * v * Math.cos(a * 0.72); return [Math.sin(a) * r, 1.255 - 0.075 * v, 0.285 + Math.cos(a) * r]; }, 14, 3, 0.018, { col: shade, col2: brass, pat: PAT.trim, a2: 0.86, uv: (p) => [0, p.v], gloss: 0.8, bone: 2 }); void v0; } for (const d of [1, -1]) { const h = onHead(C, R, 1.35 * d, 0.30); s.ball(h.p, 0.030, { col: brass, gloss: 1, bone: 2 }, 6, 5); }
  // wings folded along the sides, white shoulders, blue-green sheen on the flight feathers
  for (const d of [1, -1]) { const b = d > 0 ? 4 : 5; s.loft({ path: (t) => [d * (0.30 + 0.05 * Math.sin(t * 3.14)), 0.86 - 0.30 * t, 0.22 - 0.86 * t], sec: (t) => { const q = prof([[0, 0.05], [0.25, 0.20], [0.6, 0.17], [1, 0.02]])(t); return [0.055 * Math.sqrt(Math.max(0.02, Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.03)))), q]; }, n: 10, m: 10, ts: 'lin' }, { col: (p) => (p.v < 0.30 ? white : ink), col2: sheen, pat: PAT.stripe, a2: 0.34, uv: (p) => [0, p.v < 0.42 ? 0.02 : p.y * 11 + p.z * 5], gloss: 0.6, bone: b }); }
  // the long tail, cut like a stair
  for (let i = -2; i <= 2; i++) { const l = 1.02 - Math.abs(i) * 0.17; s.loft({ path: (t) => [i * 0.052 * (1 + 0.6 * t), 0.50 - 0.16 * t + 0.02 * (2 - Math.abs(i)), -0.40 - l * t], sec: (t) => [0.062 * (1 - 0.35 * t) * Math.sqrt(Math.max(0.03, Math.min(1, (1 - t) * 6))), 0.014], n: 6, m: 8, ts: 'lin' }, { col: i % 2 ? sheen : ink, col2: teal, pat: PAT.trim, a2: 0.70, uv: (p) => [0, p.v], gloss: 0.9, bone: (p) => [6, 7, ss(-0.75, -1.05, p.z)] }); }
  for (const d of [1, -1]) { const b = d > 0 ? 8 : 9, x = 0.13 * d; s.ball([x, 0.36, -0.02], [0.095, 0.13, 0.11], { col: ink, bone: b }, 8, 6); s.tube([[x, 0.32, -0.02], [x, 0.18, -0.05], [x, 0.04, 0]], [0.034, 0.026, 0.028], { col: leg, col2: ink, pat: PAT.stripe, a2: 0.25, uv: (p) => [0, p.v * 9], bone: b }, 6, 6); for (const q of [-0.5, 0, 0.5, 3.14]) s.tube([[x, 0.035, 0], [x + Math.sin(q) * 0.10, 0.030, Math.cos(q) * (q > 1 ? 0.10 : 0.16)], [x + Math.sin(q) * 0.14, 0.012, Math.cos(q) * (q > 1 ? 0.14 : 0.22)]], [0.026, 0.021, 0.008], { col: leg, bone: b }, 5, 3); }
  // scarf and pack, where the money goes
  s.ring([0, 0.905, 0.235], 0.215, 0.052, { col: red, col2: white, pat: PAT.stripe, a2: 0.30, uv: (p) => [0, p.u * 14], bone: 1 }, 18, 6); for (const d of [1, -1]) s.tube([[0.15 * d, 1.00, 0.02], [0.235 * d, 0.90, 0.24], [0.265 * d, 0.70, 0.28], [0.23 * d, 0.56, 0.10]], 0.026, { col: leather, bone: 1 }, 5, 8);
  { // the pack sits high between the wings: a round bag with a flap, a bedroll strapped under it, a golden clasp and a cup that dangles
    const dark = hex('#6d3a18'), roll = hex('#3f5cb0'), pale = hex('#dfe8ff'); s.ball([0, 1.00, -0.23], [0.215, 0.215, 0.165], { col: leather, col2: dark, pat: PAT.trim, uv: (p) => [0, (p.y - 0.80) / 0.42], a2: 0.45, gloss: 0.3, bone: 10 }, 12, 9); s.ball([0, 1.085, -0.245], [0.228, 0.145, 0.185], { col: dark, bone: 10 }, 12, 6);
    s.tube([[-0.27, 0.80, -0.35], [0, 0.80, -0.37], [0.27, 0.80, -0.35]], 0.078, { col: roll, col2: pale, pat: PAT.stripe, a2: 0.3, uv: (p) => [0, p.v * 7], bone: 10 }, 9, 6); for (const d of [1, -1]) s.ball([0.275 * d, 0.80, -0.35], [0.014, 0.060, 0.060], { col: pale, bone: 10 }, 8, 4); s.lens([0, 0.985, -0.405], [0.045, 0.045, 0.022], Math.PI, 0, { col: brass, col2: hex('#b9790f'), pat: PAT.coin, gloss: 1, bone: 10 }, 9, 1); s.ball([0.235, 0.90, -0.28], [0.045, 0.052, 0.045], { col: brass, gloss: 1, bone: 10 }, 7, 5);
  }
  s.paint(0.04, 0.6, 0.62);
  return (made = {
    type: 'magpie' as EnemyId /* no pest, but the herd files its draws under this name */, bones: 11, body: s.build(), top: 1.5, head: [2, 0, 1.4, 0.35], foot: [0.36, 0.48], dieDur: 0.3, dust: '#fbf4e4', dust2: '#1f6f86', half: 0.6,
    pose(r, v) {
      const t = v.clock, hop = v.run > 0.05 ? pulse(fract(t * 2.6)) * v.run : 0, look = fract(t * 0.21), side = Math.floor(t * 0.42) % 3 - 1, turn = side * 0.55 * ease(Math.min(1, fract(t * 0.42) * 7)), nod = v.attack * Math.max(0, Math.sin(t * 5)) * 0.25, born = v.age < 0.4 ? 0.3 + 0.7 * ease(v.age / 0.4) : 1;
      r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale * born); r.joint(1, 0, 0, 0.36, 0, -0.10 * hop + 0.02 * Math.sin(t * 1.9), 0, 0.02 * Math.sin(t * 1.1), 0, 0.30 * hop, 0, 1, 1 + 0.018 * Math.sin(t * 2.4) + 0.08 * hop, 1);
      const peck = look > 0.86 && v.run < 0.1 ? pulse((look - 0.86) / 0.14) : 0; r.joint(2, 1, 0, 0.92, 0.22, 0.10 * peck + nod + 0.06 * Math.sin(t * 0.9), turn * (1 - v.run), 0.22 * side * ease(Math.min(1, fract(t * 0.42) * 7)) * (1 - v.run)); r.joint(3, 2, 0, 1.08, 0.50, 0.20 * v.attack * Math.max(0, Math.sin(t * 13)) + 0.10 * peck, 0, 0);
      const flap = v.alt > 0.1 ? 0.9 + 0.7 * Math.sin(t * 22) : 0.30 * hop + 0.5 * pulse(clamp01((fract(t * 0.13) - 0.93) / 0.07)) * Math.abs(Math.sin(t * 24)); for (const d of [1, -1]) r.joint(d > 0 ? 4 : 5, 1, 0.27 * d, 0.90, 0.16, 0, d * 0.10 * flap, d * flap);
      const wag = Math.sin(t * 7.5) * 0.16 * Math.exp(-3 * fract(t * 0.55)) + 0.10 * hop; r.joint(6, 1, 0, 0.50, -0.42, wag, 0.05 * Math.sin(t * 1.3), 0); r.joint(7, 6, 0, 0.42, -0.85, wag * 0.7, 0.04 * Math.sin(t * 1.3 - 0.7), 0); for (const d of [1, -1]) r.joint(d > 0 ? 8 : 9, 0, 0.13 * d, 0.40, 0, -0.35 * hop, 0, 0, 0, 0.26 * hop, 0); r.joint(10, 1, 0, 0.82, -0.12, 0.02 * Math.sin(t * 1.9 - 0.6) - 0.16 * hop, 0, 0.03 * Math.sin(t * 1.1), 0, 0.05 * hop, 0);
    },
  });
}
