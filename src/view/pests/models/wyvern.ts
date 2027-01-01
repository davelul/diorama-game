/** WYVERN: somebody put armour on it once and it has kept it. Heavy wings, long neck, a cold light in the throat. Not wired into the waves yet: see EXTRA in ../index.ts. */
import { clamp01, lerp } from '@/core/math';
import { belly, chain } from '../chain';
import { backRow, dragonHead } from '../dragon';
import { cycle, ease, flinch, pulse } from '../anim';
import { collar, crystal, horn, SKIN, SKY } from '../kit';
import { far, hex, mixc, PAT, prof, Sculpt, ss, type Pt, type V3 } from '../sculpt';
import type { PestModel } from '../types';
import { flap, wing, wingSkin } from '../wings';
import { crown } from './parts';

const BODY = 1, HIPS = 2, NECK = 3, HEAD = 7, JAW = 8, TAIL = 9, LEG = 14, WING = 18;
const REAR = cycle([[0.02, 0], [0.22, 0.75], [0.44, 1], [0.52, -1], [0.72, -0.9], [0.90, -0.1]]); // neck drawn back, strike, breath, recover
export function wyvern(): PestModel {
  const s = new Sculpt(), night = hex('#1a1f5c'), blue = hex('#2a4aa8'), pale = hex('#c9f2ff'), line = hex('#5fa6dc'), violet = hex('#3d2490'), rose = hex('#ff5a8c'), ivory = hex('#fff3dc'), gold = SKY.gold, under = hex('#5a4a94');
  const W = wing({ root: [0.25, 0.20, 0.20], elbow: [0.72, 0.30, -0.10], wrist: [1.30, 0.33, 0.30], tips: [[2.50, 0.22, -0.12], [2.10, 0.16, -0.98], [1.38, 0.10, -1.36]], heel: [0.70, 0.08, -1.16], hip: [0.13, 0.03, -0.66], bow: 0.12 }, WING);
  const hide = (y0: number, y1: number) => (p: Pt): V3 => mixc(night, blue, ss(y0, y1, p.y));
  // barrel of a chest, thin waist
  const tp = (t: number): V3 => [0, 0.03 + 0.03 * Math.sin(t * 3), lerp(0.56, -0.74, t)], ts = (t: number): [number, number, number] => { const q = prof([[0, 0.13], [0.10, 0.275], [0.30, 0.350], [0.58, 0.245], [0.80, 0.190], [1, 0.12]])(t); return [q, q * 0.92, q * prof([[0, 1.0], [0.3, 1.30], [0.65, 0.95], [1, 0.95]])(t)]; };
  const tb = (p: { z: number }): [number, number, number] => [BODY, HIPS, ss(-0.05, -0.45, p.z)];
  s.loft({ path: tp, sec: ts, n: 10, m: 8, ts: 'lin' }, { col: hide(-0.28, 0.16), bone: tb }); belly(s, tp, ts, { from: 0.06, to: 0.92, wide: 0.95, bands: 6, col: pale, line, bone: (p) => tb(p), nv: 7, nu: 4 });
  // neck: a swan that bites
  const N = chain([[0, 0.06, 0.32], [0, 0.22, 0.68], [0, 0.46, 0.84], [0, 0.66, 0.98], [0, 0.69, 1.24]], NECK, 4, BODY), ns = (t: number): [number, number, number] => { const q = prof([[0, 0.275], [0.20, 0.220], [0.50, 0.152], [0.82, 0.126], [1, 0.145]])(t); return [q, q * 1.05, q * 1.05]; };
  s.loft({ path: N.path, sec: ns, n: 8, m: 9, ts: 'lin' }, { col: hide(0.0, 0.9), bone: N.bone });
  collar(s, [0, 0.060, 0.405], [0, 0.30, 1], 0.292, 0.318, 0.022, SKIN.gold(), NECK, { n: 13, tall: 1.5 });
  belly(s, N.path, ns, { from: 0.06, to: 0.97, wide: 0.95, bands: 8, col: pale, line, bone: N.bone as never, nv: 10, nu: 4, skin: { pat: PAT.lit, col: pale, col2: SKY.ice, a2: 0.60, uv: (p) => [p.v * 8, (1 - Math.abs(p.u - 0.5) * 1.5) * ss(1, 0.86, p.v)] } }); // the windows go out before they reach the jaw
  const Q: V3 = [0, 0.69, 1.22], H = dragonHead(s, { at: Q, k: 1.52, head: HEAD, jaw: JAW, lo: night, hi: blue, pale, ivory, frill: violet, frill2: rose, eye: hex('#8ffaff'), light: SKY.ice, rim: gold, under });
  // tail, and then ONE row of armour from the neck to the end of it: every plate lies over the next
  const T = chain([[0, 0.055, -0.62], [0, 0.050, -1.00], [0, -0.060, -1.45], [0, -0.060, -1.95], [0, 0.090, -2.42]], TAIL, 5, HIPS), tsec = (t: number): [number, number, number] => { const q = prof([[0, 0.175], [0.3, 0.118], [0.65, 0.068], [0.92, 0.030], [1, 0.010]])(t); return [q, q * 1.05, q * 1.05]; };
  s.loft({ path: T.path, sec: tsec, n: 6, m: 10, ts: 'lin' }, { col: (p) => mixc(hide(-0.12, 0.12)(p), violet, ss(-1.2, -2.3, p.z)), bone: T.bone }); belly(s, T.path, tsec, { from: 0.02, to: 0.75, wide: 0.9, bands: 9, col: pale, line, bone: T.bone as never, nv: 7, nu: 2 });
  const coat = { col: ivory, rim: gold, under };
  backRow(s, N.path, ns, [[0.93, 0.34, 0.118], [0.73, 0.38, 0.140], [0.51, 0.44, 0.180], [0.27, 0.30, 0.240]], { ...coat, bone: N.bone as never, back: -1 });
  backRow(s, tp, ts, [[0.23, 0.48, 0.285], [0.45, 0.44, 0.260], [0.66, 0.42, 0.222]], { ...coat, bone: (p) => tb(p) }); backRow(s, T.path, tsec, [[0.02, 0.48, 0.180], [0.18, 0.46, 0.145], [0.35, 0.44, 0.112], [0.51, 0.40, 0.084], [0.66, 0.34, 0.062], [0.79, 0.26, 0.044]], { ...coat, bone: T.bone as never });
  // the light it carries: in the throat, and one blade at the end of the tail. Nowhere else
  const e = T.path(0.97); crystal(s, [e[0], e[1], e[2] + 0.06], [0, 0.30, -1], 0.50, 0.095, SKIN.ice(0.7), T.last, { flat: 0.38, cut: 0.45, sides: 6 }); for (const d of [1, -1]) crystal(s, [e[0], e[1], e[2] + 0.10], [0.75 * d, 0.25, -0.8], 0.28, 0.055, SKIN.ice(0.7), T.last, { flat: 0.5 });
  for (const d of [1, -1]) {
    const L = LEG + (d > 0 ? 0 : 2); s.limb([0.135 * d, -0.030, -0.42], [0.235 * d, -0.330, -0.24], 0.185, 0.085, { col: hide(-0.4, 0.05), bone: (p) => [HIPS, L, ss(0.0, 0.25, p.v)] }, { n: 7, m: 5, belly: 0.03 }); s.limb([0.235 * d, -0.330, -0.24], [0.225 * d, -0.480, -0.52], 0.070, 0.038, { col: blue, bone: L + 1 }, { n: 6, m: 4 }); s.limb([0.225 * d, -0.480, -0.52], [0.225 * d, -0.620, -0.45], 0.040, 0.044, { col: night, bone: L + 1 }, { n: 5, m: 3 });
    for (const [x, z, l] of [[-0.05, 0.10, 0.13], [0, 0.13, 0.15], [0.05, 0.10, 0.13], [0, -0.07, 0.10]] as const) horn(s, [[0.225 * d + x * 0.5, -0.610, -0.45 + z * 0.15], [0.225 * d + x * 1.2, -0.640, -0.45 + z * 0.8], [0.225 * d + x * 1.5, -0.640 - l * 0.75, -0.45 + z * 1.15]], 0.030, { col: ivory, bone: L + 1 }, L + 1, far() ? { n: -3, m: -1, pow: 0.6 } : { n: -3, m: -2, pow: 0.6 });
  }
  wingSkin(s, W, { r: [0.125, 0.082, 0.068, 0.038, 0.011], bone: { col: (p) => mixc(blue, violet, ss(0.4, 1.9, Math.abs(p.x))) }, skin: { col: violet, col2: rose, pat: PAT.membrane, a2: 0.85 }, body: HIPS, scallop: 0.17, sag: 0.10, nu: 4, nv: 4, claw: { col: ivory }, n: 6 });
  crown(s, [0, H.top[1] + 0.10, H.top[2] - 0.05], 0.20, HEAD); const jaw = H.hinge;
  return {
    type: 'wyvern' as never, bones: WING + W.bones, body: s.build(), top: 1.75, head: [HEAD, 0, 1.15, 1.45], foot: [1.5, 1.2], dieDur: 1.1, dust: '#bff4ff', dust2: '#7a5cff', half: 1.6, flying: true,
    pose(r, v) {
      const t = v.clock, sd = v.seed, TAU = 6.28318, run = v.run, ph = t * (0.78 + 0.10 * run) + sd, born = ease(clamp01(v.age / 0.6)), f = Math.max(0, flinch(v)), dead = v.death >= 0 ? ease(clamp01(v.death / 0.9)) : 0, a = REAR(t * 0.55 + sd) * v.attack, back = Math.max(0, a), hit = Math.max(0, -a), lift = W.lift(ph), sl = v.sleep;
      // the wings carry it: every beat throws the body up, and it sinks between them
      const y = lift * 0.17 * (1 - 0.6 * sl) + Math.sin(t * 0.9 + sd * 9) * 0.05 + 0.22 * back - 0.16 * hit - 1.5 * dead * dead, pitch = lerp(-0.34, -0.05, run) - 0.16 * back + 0.10 * hit - lift * 0.05 - 0.18 * f + 0.5 * dead, roll = v.roll - v.turn * 0.18 + Math.sin(t * 0.7 + sd * 5) * 0.05 + 0.16 * f * v.deathDir + Math.sin(t * 6) * 0.10 * v.stun + 1.1 * dead * v.deathDir, yaw = Math.sin(t * 0.6 + sd * 3) * 0.06 + Math.sin(t * 3) * 0.3 * v.confuse;
      r.root(0, v.x, v.y, v.z, v.yaw, 0, 0, v.scale * (0.5 + 0.5 * born)); r.joint(BODY, 0, 0, 0, 0, pitch, yaw, roll, 0, y, -0.14 * back + 0.20 * hit); r.joint(HIPS, BODY, 0, 0.03, -0.18, 0.12 + 0.20 * (1 - run) + lift * 0.07 - 0.12 * back, -0.05 * v.turn, 0);
      // the head stays where it is while the body heaves: the neck takes it up
      const look = Math.sin(t * 0.53 + sd * 7) * (1 - v.attack), nod = lift * 0.10; N.bend(r, (_i, k) => [(-0.30 * back + 0.34 * hit) * (1 - k * 0.5) + (k < 0.5 ? 1 : -1) * nod + 0.06 * run + 0.30 * dead - (k < 0.5 ? 0.16 : -0.10) * f + 0.14 * sl, look * 0.13 + v.turn * 0.05 + Math.sin(t * 0.8 + k * 2 + sd) * 0.03, 0]);
      const roar = Math.max(hit, 0.25 * back, 0.6 * f) + 0.06 * (1 + Math.sin(t * 1.3 + sd * 4)) * 0.5; r.joint(HEAD, N.last, 0, Q[1], Q[2], -pitch * 0.9 + 0.55 * back - 0.62 * hit - nod * 0.3 - 0.06 * run + 0.25 * sl + 0.3 * Math.sin(t * 6) * 0.3 * v.stun, look * 0.16, -roll * 0.55 + look * 0.10); r.joint(JAW, HEAD, jaw[0], jaw[1], jaw[2], 0.66 * roar + 0.02, 0, 0);
      T.bend(r, (_i, k) => { const q = t * 1.15 - k * 1.9 + sd * TAU; return [-(W.lift(ph - 0.10 - k * 0.22)) * 0.085 + 0.05 * (1 - run) - 0.03 - 0.10 * back + 0.16 * dead, Math.sin(q) * (0.07 + 0.09 * k) * (1 + 0.6 * back) - v.turn * 0.07, 0]; });
      for (const d of [1, -1]) { const L = LEG + (d > 0 ? 0 : 2), g = pulse((t * 0.31 + sd + d * 0.13) % 1) * 0.22; r.joint(L, HIPS, 0.135 * d, -0.03, -0.42, lerp(0.10, 0.62, run) - lift * 0.09 - 0.55 * hit - g, 0, d * (0.05 + 0.2 * f + 0.4 * dead)); r.joint(L + 1, L, 0.235 * d, -0.33, -0.24, lerp(-0.10, 0.45, run) + lift * 0.10 - 0.3 * hit + g * 1.4, 0, 0); }
      flap(r, W, BODY, ph, { amp: (0.66 - 0.10 * run + 0.10 * v.attack) * (1 - 0.35 * sl), rise: 0.13 + 0.10 * back, fold: 0.58, twist: 0.35, lag: 0.085, tilt: -v.turn * 0.05, sweep: 0.15 * hit, shut: 0.55 * dead });
    },
  };
}
