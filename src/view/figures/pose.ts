/** Pose channels: a flat bag of floats, blended linearly. All yaws are relative to the figure root (which faces the hips). */
import { clamp01, lerp } from '@/core/math';

export class Pose {
  /** hips offset (figure space) and rotation */
  hx = 0; hy = 0; hz = 0; hp = 0; hyw = 0; hr = 0;
  /** chest, head: absolute pitch / yaw / roll in figure space */
  cp = 0; cy = 0; cr = 0; np = 0; ny = 0; nr = 0;
  /** ankles relative to their rest position; pitch (+ = toe down), yaw */
  flx = 0; fly = 0; flz = 0; flp = 0; flw = 0; frx = 0; fry = 0; frz = 0; frp = 0; frw = 0;
  /** upper frame: origin between the shoulders, yaw & pitch(up) */
  uy = 0; up = 0;
  /** free hand targets in the upper frame, units of arm length */
  lx = 0.55; ly = -0.85; lz = 0.1; rx = -0.55; ry = -0.85; rz = 0.1;
  /** hand-on-weapon weights */
  lb = 1; rn = 0;
  /** weapon grip in the upper frame (arm lengths) and rotation */
  bx = 0.6; by = -0.7; bz = 0.2; bp = 0; bw = 0; br = 0;
  /** string draw 0..1, arrow scale 0..1, elbow raise L/R */
  dr = 0; ar = 0; el = 0; er = 0;
  /** eyelids 0 open .. 1 shut */
  bl = 0;
  /** props: purse, hammer, special */
  pu = 0; hm = 0; sp = 0;
  /** purse tilt; whole-body yaw spin added to everything, body lift */
  pt = 0; spin = 0; lift = 0;
  /** 0 = upright … 1 = flat on its back */
  lay = 0;
  /** fingers, left and right: added to what the hand does by itself (it closes around whatever it holds, hangs half open otherwise). −1 = spread flat, +1 = a fist */
  gl = 0; gr = 0;
  /** two fingers stay straight while the rest close: pointing, 0..1 */
  pl = 0; pr = 0;
  /** wrists: bend toward the palm side (+) or back (−), radians */
  wl = 0; wr = 0;
  /** hero specific gauges */
  g0 = 0; g1 = 0;
  reset(): this { for (const k of KEYS) this[k] = ZERO[k]; return this; }
  copy(o: Pose): this { for (const k of KEYS) this[k] = o[k]; return this; }
  /** written out: a loop over names boxes every number, thirty times per hero and frame */
  mix(o: Pose, w: number): this {
    if (w <= 0) return this; if (w >= 1) return this.copy(o);
    this.hx += (o.hx - this.hx) * w; this.hy += (o.hy - this.hy) * w; this.hz += (o.hz - this.hz) * w; this.hp += (o.hp - this.hp) * w; this.hyw += (o.hyw - this.hyw) * w;
    this.hr += (o.hr - this.hr) * w; this.cp += (o.cp - this.cp) * w; this.cy += (o.cy - this.cy) * w; this.cr += (o.cr - this.cr) * w; this.np += (o.np - this.np) * w;
    this.ny += (o.ny - this.ny) * w; this.nr += (o.nr - this.nr) * w; this.flx += (o.flx - this.flx) * w; this.fly += (o.fly - this.fly) * w; this.flz += (o.flz - this.flz) * w;
    this.flp += (o.flp - this.flp) * w; this.flw += (o.flw - this.flw) * w; this.frx += (o.frx - this.frx) * w; this.fry += (o.fry - this.fry) * w; this.frz += (o.frz - this.frz) * w;
    this.frp += (o.frp - this.frp) * w; this.frw += (o.frw - this.frw) * w; this.uy += (o.uy - this.uy) * w; this.up += (o.up - this.up) * w; this.lx += (o.lx - this.lx) * w;
    this.ly += (o.ly - this.ly) * w; this.lz += (o.lz - this.lz) * w; this.rx += (o.rx - this.rx) * w; this.ry += (o.ry - this.ry) * w; this.rz += (o.rz - this.rz) * w;
    this.lb += (o.lb - this.lb) * w; this.rn += (o.rn - this.rn) * w; this.bx += (o.bx - this.bx) * w; this.by += (o.by - this.by) * w; this.bz += (o.bz - this.bz) * w;
    this.bp += (o.bp - this.bp) * w; this.bw += (o.bw - this.bw) * w; this.br += (o.br - this.br) * w; this.dr += (o.dr - this.dr) * w; this.ar += (o.ar - this.ar) * w;
    this.el += (o.el - this.el) * w; this.er += (o.er - this.er) * w; this.bl += (o.bl - this.bl) * w; this.pu += (o.pu - this.pu) * w; this.hm += (o.hm - this.hm) * w;
    this.sp += (o.sp - this.sp) * w; this.pt += (o.pt - this.pt) * w; this.spin += (o.spin - this.spin) * w; this.lift += (o.lift - this.lift) * w; this.g0 += (o.g0 - this.g0) * w;
    this.g1 += (o.g1 - this.g1) * w; this.lay += (o.lay - this.lay) * w;
    this.gl += (o.gl - this.gl) * w; this.gr += (o.gr - this.gr) * w; this.pl += (o.pl - this.pl) * w; this.pr += (o.pr - this.pr) * w; this.wl += (o.wl - this.wl) * w; this.wr += (o.wr - this.wr) * w;
    return this;
  }
}
type Num = { [K in keyof Pose]: Pose[K] extends number ? K : never }[keyof Pose];
const ZERO = new Pose(); const KEYS = Object.keys(ZERO) as Num[];

// ---- keyframes ----------------------------------------------------------------------------------------------
export const ease = {
  io: (t: number): number => t * t * (3 - 2 * t), out: (t: number): number => 1 - (1 - t) ** 3, in: (t: number): number => t * t * t,
  back: (t: number): number => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, lin: (t: number): number => t,
  snap: (t: number): number => 1 - Math.pow(2, -9 * t) * (1 - t * 0.2),
};
type Key = [t: number, v: number, e?: keyof typeof ease];
/** track([0,0],[.2,1,'back'],...) → f(t); easing belongs to the segment that ends at the key */
export function track(...k: Key[]): (t: number) => number {
  return (t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const a = k[i - 1], b = k[i]; return lerp(a[1], b[1], ease[b[2] ?? 'io']((t - a[0]) / (b[0] - a[0]))); } return k[k.length - 1][1]; };
}
/** 0→1→0 envelope */
export const env = (t: number, dur: number, a: number, r: number): number => ease.io(clamp01(t / a)) * ease.io(clamp01((dur - t) / r));
/** damped ring: starts at 1 */
export const ring = (t: number, freq: number, damp: number): number => (t < 0 ? 0 : Math.exp(-damp * t) * Math.cos(6.2832 * freq * t));
