/** Shared motion for small walkers: ground frame, body frame (hit flinch, attack lunge, sleep, stun, death flip) and foot-planted gaits. */
import { clamp01, lerp } from '@/core/math';
import type { Rig } from './rig';
import { Leg } from './rig';
import type { PestView, PoseEnv } from './types';

export const fract = (x: number): number => x - Math.floor(x);
export const ease = (x: number): number => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const outBack = (x: number): number => { x = clamp01(x) - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; };
export const pulse = (x: number): number => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));

export interface BodyOpts { /** body pivot height */ h: number; /** height of the back above the pivot (lands on it when dying) */ back: number; /** bobs per cycle amplitude */ bob?: number; stride: number; hop?: number; lunge?: number }
/** Bones 0 (ground) and 1 (body). */
export function stand(r: Rig, v: PestView, o: BodyOpts): void {
  const born = clamp01(v.age / 0.55), rise = 1 - ease(born);
  r.root(0, v.x, v.y - rise * o.h * 2.2 * v.scale, v.z, v.yaw, v.pitch - rise * 1.0, v.roll, v.scale);
  const c = v.walk / (o.stride * v.scale), bob = (o.bob ?? 0.03) * v.run;
  let ty = Math.sin(c * Math.PI * 4) * bob - bob * 0.5, rx = Math.sin(c * Math.PI * 4 + 1.1) * bob * 0.8, ry = Math.sin(c * Math.PI * 2) * bob * 1.6, rz = Math.sin(c * Math.PI * 2 + 0.6) * bob * 1.8, tz = 0;
  const br = Math.sin(v.clock * 2.1 + v.seed * 9); ty += br * 0.006;
  // bite: rear back, then snap forward
  if (v.attack > 0.01) { const p = fract(v.clock * 1.9 + v.seed), s = p < 0.55 ? -ease(p / 0.55) * 0.35 : pulse((p - 0.55) / 0.45) * 1.0; tz += s * (o.lunge ?? 0.14) * v.attack; rx -= (p < 0.55 ? ease(p / 0.55) * 0.16 : -pulse((p - 0.55) / 0.45) * 0.10) * v.attack; }
  if (v.hit > 0) { const k = v.hit * v.hit; ty += k * 0.05; tz -= k * 0.06; rx -= k * 0.14; rz += k * 0.10 * (v.seed > 0.5 ? 1 : -1); }
  if (v.sleep > 0) { ty += -o.h * 0.34 * v.sleep + Math.sin(v.clock * 3.2) * 0.012 * v.sleep; rx += 0.06 * v.sleep; }
  if (v.stun > 0) { rz += Math.sin(v.clock * 9 + v.seed * 5) * 0.14 * v.stun; rx += Math.sin(v.clock * 7.3) * 0.08 * v.stun; }
  if (v.confuse > 0) { ry += Math.sin(v.clock * 3.1) * 0.35 * v.confuse; }
  let sq = 1 + v.hit * v.hit * 0.10;
  if (v.death >= 0) { // tossed onto its back
    const t = v.death, k = clamp01(t / 0.40), d = v.deathDir;
    ty = Math.sin(Math.PI * k) * 0.55 + lerp(0, o.back - o.h, ease(k)); rz = d * Math.PI * ease(k * 1.05); rx = Math.sin(k * Math.PI) * 0.35; ry = d * 0.5 * k; tz = -0.25 * k;
    if (t > 0.40) { const q = t - 0.40; rz += Math.sin(q * 17) * Math.exp(-q * 7) * 0.24; ty += Math.abs(Math.sin(q * 12)) * Math.exp(-q * 9) * 0.10; sq = 1 - pulse(q / 0.16) * 0.12; }
  }
  r.joint(1, 0, 0, o.h, 0, rx, ry, rz, 0, ty, tz, 1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
}
export interface Gait { stride: number; duty: number; lift: number }
/** Planted stepping. Feet live in the ground frame, so they do not slide; dead legs curl in the body frame. */
export function walkLegs(r: Rig, v: PestView, legs: Leg[], g: Gait, body = 1): void {
  const c = v.walk / (g.stride * v.scale), up = Math.min(1, v.run * 2.5);
  for (let i = 0; i < legs.length; i++) {
    const l = legs[i], F = l.d.foot, H = l.d.hip;
    if (v.death >= 0) { // folded over the belly, with a last little kick
      const k = ease(v.death / 0.45), w = Math.sin(v.death * 26 + i * 1.9) * 0.10 * Math.max(0, 1 - v.death / 0.75), q = 0.55 * k;
      r.pt(body, lerp(F[0], H[0] * 0.55, q), lerp(F[1], H[1] - Math.abs(F[0] - H[0]) * 0.55, k) + w, lerp(F[2], H[2] * 0.7, q) + w * 0.6); r.leg(l, body, r.px, r.py, r.pz, v.scale); continue;
    }
    const f = fract(c + l.d.ph); let z: number, y = 0;
    if (f < g.duty) z = (g.duty * 0.5 - f) * g.stride; else { const q = (f - g.duty) / (1 - g.duty); z = lerp(-g.duty * 0.5, g.duty * 0.5, ease(q)) * g.stride; y = Math.sin(Math.PI * q) * g.lift * up; }
    if (v.stun > 0) y += Math.max(0, Math.sin(v.clock * 11 + i * 2.1)) * 0.05 * v.stun;
    const spread = 1 + 0.12 * v.sleep;
    r.pt(0, F[0] * spread, F[1] + y, F[2] * spread + z * (0.35 + 0.65 * up)); r.leg(l, body, r.px, r.py, r.pz, v.scale);
  }
}
/** Feeler with idle searching motion; returns pitch and yaw for a joint. */
export function feel(v: PestView, side: number, amp = 1): [number, number] {
  const t = v.clock, s = v.seed * 20 + side * 1.7; const a = amp * (1 - 0.7 * v.sleep);
  F2[0] = (Math.sin(t * 3.7 + s) * 0.16 + Math.sin(t * 7.9 + s * 2.3) * 0.07) * a - v.run * 0.10 + 0.55 * v.sleep; F2[1] = side * ((Math.sin(t * 2.9 + s * 1.3) * 0.18 + Math.sin(t * 6.1 + s) * 0.07) * a + 0.1 * v.attack); return F2;
}
const F2: [number, number] = [0, 0];
/** mandible opening 0..1 */
export const bite = (v: PestView): number => { const idle = 0.12 + 0.10 * Math.sin(v.clock * 2.7 + v.seed * 8); const p = fract(v.clock * 1.9 + v.seed); return lerp(idle, p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.12), v.attack); };

/** World-planted feet for the big ones: a foot stays put until the body has moved far enough, then swings to where it is needed next.
 *  mem: 10 floats per foot = planted xyz, from xyz, to xyz, swing t (-1 = planted). */
export function stepFeet(r: Rig, v: PestView, env: PoseEnv, legs: Leg[], mem: Float32Array, o: { group: number[]; reach: number; dur: number; lift: number; lead: number }): void {
  const s = v.scale, n = legs.length, sp = v.run * v.speed; const fx = Math.sin(v.yaw) * sp * o.lead, fz = Math.cos(v.yaw) * sp * o.lead; let busy = 0;
  if (v.fresh || mem[9] === 0) { for (let i = 0; i < n; i++) { const F = legs[i].d.foot, k = i * 10; r.pt(0, F[0], 0, F[2]); mem[k] = r.px; mem[k + 1] = env.ground(r.px, r.pz); mem[k + 2] = r.pz; mem[k + 9] = -1; } }
  for (let i = 0; i < n; i++) if (mem[i * 10 + 9] >= 0) busy |= 1 << o.group[i];
  const dur = Math.min(o.dur, (o.reach * s) / Math.max(0.4, sp) * 0.55);
  for (let i = 0; i < n; i++) {
    const F = legs[i].d.foot, k = i * 10; r.pt(0, F[0], 0, F[2]); const ix = r.px + fx, iz = r.pz + fz, d = Math.hypot(ix - mem[k], iz - mem[k + 2]) / s;
    if (mem[k + 9] < 0) { if (d > o.reach * 2.2 || (d > o.reach && (busy & ~(1 << o.group[i])) === 0)) { busy |= 1 << o.group[i]; mem[k + 3] = mem[k]; mem[k + 4] = mem[k + 1]; mem[k + 5] = mem[k + 2]; mem[k + 9] = 0; } if (d > 6) { mem[k] = ix; mem[k + 2] = iz; mem[k + 1] = env.ground(ix, iz); mem[k + 9] = -1; } }
    if (mem[k + 9] >= 0) { mem[k + 6] = ix; mem[k + 7] = env.ground(ix, iz); mem[k + 8] = iz; const t = (mem[k + 9] += v.dt / dur), e = ease(t); if (t >= 1) { mem[k] = ix; mem[k + 1] = mem[k + 7]; mem[k + 2] = iz; mem[k + 9] = -1; } else { mem[k] = lerp(mem[k + 3], ix, e); mem[k + 1] = lerp(mem[k + 4], mem[k + 7], e) + Math.sin(Math.PI * t) * o.lift * s; mem[k + 2] = lerp(mem[k + 5], iz, e); } }
  }
}
