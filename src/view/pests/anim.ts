/** Shared motion: ground frame, body frame (bounce with weight, anticipation, stagger, sleep, stun, the squash before the puff) and planted gaits. */
import { clamp01, lerp } from '@/core/math';
import type { Leg, Peg, Rig } from './rig';
import type { PestView, PoseEnv } from './types';

export const fract = (x: number): number => x - Math.floor(x);
export const ease = (x: number): number => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const outBack = (x: number): number => { x = clamp01(x) - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; };
export const pulse = (x: number): number => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
/** A curve that goes round: [phase 0..1, value] keys, smooth through all of them and over the seam. What an animator would draw for a hop, a step, a wing beat. */
export function cycle(keys: [number, number][]): (c: number) => number {
  const n = keys.length; return (c) => {
    c -= Math.floor(c); let i = n - 1; for (let k = 0; k < n; k++) if (keys[k][0] <= c) i = k; else break; if (c < keys[0][0]) i = n - 1;
    const at = (k: number): [number, number] => { const w = Math.floor(k / n), q = keys[k - w * n]; return [q[0] + w, q[1]]; }; if (c < keys[0][0]) c += 1;
    const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), h = d[0] - b[0], f = (c - b[0]) / h, m0 = ((d[1] - a[1]) / (d[0] - a[0])) * h, m1 = ((e[1] - b[1]) / (e[0] - b[0])) * h, f2 = f * f, f3 = f2 * f;
    return (2 * f3 - 3 * f2 + 1) * b[1] + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * d[1] + (f3 - f2) * m1;
  };
}
/** bite rhythm: draw back (0…-1), snap (…1), rest */
export const chomp = (v: PestView): number => { const p = fract(v.clock * 1.9 + v.seed); return p < 0.52 ? -ease(p / 0.52) : pulse((p - 0.52) / 0.40); };
/** the same rhythm for a weapon: raised slowly (…-1), held, down in a twentieth of a second (1), and back. No jump anywhere */
const BLOW = cycle([[0.02, 0], [0.16, -0.55], [0.34, -1], [0.45, -1.04], [0.545, 1], [0.66, 0.94], [0.86, 0.12]]);
export const blow = (v: PestView): number => BLOW(v.clock * 1.9 + v.seed);
/** the stagger after a hit: a quick squash that springs back once */
export const flinch = (v: PestView): number => (v.hurt > 0 ? Math.cos((1 - v.hurt) * 7.5) * v.hurt * v.hurt : 0);

/** small pests: seconds from the fatal hit to the puff */
export const POP = 0.24;
const D = { sx: 1, sy: 1, y: 0 };
/** squash flat, spring up, gone. Returns scale and lift for a body that is dying. */
export function popping(t: number): typeof D {
  if (t < 0.09) { const k = ease(t / 0.09); D.sx = 1 + 0.36 * k; D.sy = 1 - 0.52 * k; D.y = 0; } else if (t < 0.19) { const k = ease((t - 0.09) / 0.10); D.sx = lerp(1.36, 0.82, k); D.sy = lerp(0.48, 1.34, k); D.y = 0.30 * k; } else { const k = clamp01((t - 0.19) / (POP - 0.19)); D.sx = lerp(0.82, 1.2, k); D.sy = lerp(1.34, 0.9, k); D.y = 0.30 + 0.08 * k; }
  return D;
}
export interface BodyOpts { /** body pivot height */ h: number; /** height of a step's bounce */ bob?: number; stride: number; /** steps per cycle */ steps?: number; lunge?: number; /** side to side roll while walking */ waddle?: number }
/** Bones 0 (ground) and 1 (body). */
export function stand(r: Rig, v: PestView, o: BodyOpts): void {
  const born = v.age < 0.36 ? 0.35 + 0.65 * outBack(v.age / 0.36) : 1; r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale * born);
  const c = v.walk / (o.stride * v.scale) * (o.steps ?? 2), step = fract(c), up = step < 0.78 ? Math.sin((step / 0.78) * Math.PI) : 0, land = step >= 0.78 ? pulse((step - 0.78) / 0.22) : 0, run = v.run, bob = o.bob ?? 0.05;
  let ty = up * bob * run, sy = 1 + (0.045 * up - 0.10 * land) * run, rx = (0.05 * up - 0.05 * land) * run, ry = Math.sin(c * Math.PI) * 0.05 * run, rz = Math.sin(c * Math.PI) * (o.waddle ?? 0.07) * run, tz = 0;
  sy += Math.sin(v.clock * 2.3 + v.seed * 9) * 0.018 * (1 - run);
  if (v.attack > 0.01) { const s = chomp(v); tz += (s < 0 ? s * 0.55 : s * 1.3) * (o.lunge ?? 0.18) * v.attack; rx += (s < 0 ? s * 0.22 : s * 0.12) * v.attack; sy += (s < 0 ? 0.10 * s : 0.06 * s) * v.attack; }
  const f = flinch(v); if (f) { sy -= 0.26 * f; tz -= 0.10 * f; rx -= 0.16 * f; rz += 0.10 * f * v.deathDir; }
  if (v.sleep > 0) { sy *= 1 - (0.20 - 0.05 * Math.sin(v.clock * 3.0)) * v.sleep; rx += 0.05 * v.sleep; }
  if (v.stun > 0) { rz += Math.sin(v.clock * 6 + v.seed * 5) * 0.16 * v.stun; rx += Math.cos(v.clock * 6 + v.seed * 5) * 0.10 * v.stun; }
  if (v.confuse > 0) { ry += Math.sin(v.clock * 3.1) * 0.40 * v.confuse; rz += Math.sin(v.clock * 6.2) * 0.08 * v.confuse; }
  let sx = 1 + (1 - sy) * 0.55;
  if (v.death >= 0) { const p = popping(v.death); sx = p.sx; sy = p.sy; ty = p.y; rx = -0.12; rz = 0.18 * v.deathDir * clamp01(v.death / 0.15); tz = 0; }
  // scale about the ground, so a squash sits down instead of shrinking
  r.joint(1, 0, 0, o.h, 0, rx, ry, rz, 0, ty + o.h * (sy - 1), tz, sx, sy, sx);
}
export interface Gait { stride: number; duty: number; lift: number }
/** Planted stepping for one-piece legs. Feet live in the ground frame, so they do not slide. */
export function walkPegs(r: Rig, v: PestView, legs: Peg[], g: Gait, body = 1): void {
  const c = v.walk / (g.stride * v.scale), up = Math.min(1, v.run * 2.5), dead = v.death >= 0, air = dead ? popping(v.death).y : 0;
  for (let i = 0; i < legs.length; i++) {
    const l = legs[i], F = l.d.foot, f = fract(c + l.d.ph); let z: number, y = 0;
    if (dead) { r.pt(body, F[0] * 1.15, F[1] + 0.05, F[2] * 1.1); r.peg(l, body, r.px, r.py, r.pz, v.scale); void air; continue; }
    if (f < g.duty) z = (g.duty * 0.5 - f) * g.stride; else { const q = (f - g.duty) / (1 - g.duty); z = lerp(-g.duty * 0.5, g.duty * 0.5, ease(q)) * g.stride; y = Math.sin(Math.PI * q) * g.lift * up; }
    if (v.stun > 0) y += Math.max(0, Math.sin(v.clock * 9 + i * 2.1)) * 0.05 * v.stun; const spread = 1 + 0.14 * v.sleep + 0.10 * Math.max(0, flinch(v));
    r.pt(0, F[0] * spread, F[1] + y, F[2] * spread + z * (0.3 + 0.7 * up)); r.peg(l, body, r.px, r.py, r.pz, v.scale);
  }
}
/** The same for jointed legs. */
export function walkLegs(r: Rig, v: PestView, legs: Leg[], g: Gait, body = 1): void {
  const c = v.walk / (g.stride * v.scale), up = Math.min(1, v.run * 2.5);
  for (let i = 0; i < legs.length; i++) {
    const l = legs[i], F = l.d.foot, f = fract(c + l.d.ph); let z: number, y = 0; if (v.death >= 0) { r.pt(body, F[0] * 1.1, F[1] + 0.1, F[2] * 1.1); r.leg(l, body, r.px, r.py, r.pz, v.scale); continue; }
    if (f < g.duty) z = (g.duty * 0.5 - f) * g.stride; else { const q = (f - g.duty) / (1 - g.duty); z = lerp(-g.duty * 0.5, g.duty * 0.5, ease(q)) * g.stride; y = Math.sin(Math.PI * q) * g.lift * up; }
    r.pt(0, F[0] * (1 + 0.1 * v.sleep), F[1] + y, F[2] + z * (0.3 + 0.7 * up)); r.leg(l, body, r.px, r.py, r.pz, v.scale);
  }
}
/** Feeler: idle searching, streams back while running, droops asleep. Pitch and yaw for a joint. */
export function feel(v: PestView, side: number, amp = 1): [number, number] {
  const t = v.clock, s = v.seed * 20 + side * 1.7, a = amp * (1 - 0.7 * v.sleep);
  F2[0] = (Math.sin(t * 3.1 + s) * 0.16 + Math.sin(t * 6.3 + s * 2.3) * 0.05) * a - v.run * 0.16 + 0.55 * v.sleep - 0.35 * Math.max(0, flinch(v)); F2[1] = side * ((Math.sin(t * 2.4 + s * 1.3) * 0.18) * a + 0.1 * v.attack); return F2;
}
const F2: [number, number] = [0, 0];
/** mandible opening 0..1 */
export const bite = (v: PestView): number => { const idle = 0.12 + 0.10 * Math.sin(v.clock * 2.7 + v.seed * 8), s = chomp(v); return lerp(idle, s < 0 ? -s : 1 - clamp01(s * 3), v.attack); };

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
