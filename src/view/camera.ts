/** Game camera: follows the hero in your hands, leans toward the action, clamps to the diorama. Also free-orbit for photo mode. */
import * as THREE from 'three';
import { len2 } from './fx/common';
import { DEG, clamp, damp, smooth } from '@/core/math';
import type { ViewCtx } from './types';

/** Level cameras are authored for the overview; play a little closer so the figure in your hands matters. */
const FRAME = 0.85;
/** the camera climbs toward the light of the Hearth: all of it this near, none of it this far off, units */ const NEAR = [5, 10.5] as const;

/** x follows a goal that moves; w = how eager (rad/s). Lag behind a steady walk = 2 / w seconds. */
export class Follow {
  x = 0; private v = 0; private g = 0;
  constructor(private w: number) {}
  set(x: number): void { this.x = this.g = x; this.v = 0; }
  to(goal: number, dt: number): number {
    if (dt <= 0) return this.x; const w = this.w, r = (goal - this.g) / dt, c = 2 * r / w, a = this.x - this.g + c, b = this.v - r + w * a, e = Math.exp(-w * dt);
    this.x = goal - c + (a + b * dt) * e; this.v = r + (b - w * (a + b * dt)) * e; this.g = goal; return this.x;
  }
}
/** A weight on a soft spring: a push makes it swing, a few times, less each time. */
export class Swing {
  x = 0; private v = 0; private readonly wd: number;
  constructor(private w: number, private z: number, private max: number) { this.wd = w * Math.sqrt(1 - z * z); }
  /** a = how far the first swing goes, with its sign. Pushes on a swing already running never pile up beyond `max`. */
  push(a: number): void { const s = this.v !== 0 && Math.abs(this.x) < 0.3 * Math.abs(a) && this.v * a < 0 ? -1 : 1; this.v += s * a * this.w * 1.45; const e = len2(this.x, this.v / this.w), m = this.max * 1.45; if (e > m) { this.v *= m / e; this.x *= m / e; } }
  step(dt: number): number {
    if (this.v === 0 && this.x === 0) return 0; const k = this.z * this.w, e = Math.exp(-k * dt), c = Math.cos(this.wd * dt), s = Math.sin(this.wd * dt), b = (this.v + k * this.x) / this.wd, x = e * (this.x * c + b * s);
    this.v = e * (this.v * c - (this.w * this.w * this.x + k * this.v) / this.wd * s); this.x = x; if (len2(x, this.v / this.w) < 0.0015) this.x = this.v = 0; return this.x;
  }
}

/** What the eye leans by: how the hand points, and with what. */
export interface LeanBy {
  device: 'kbm' | 'pad' | 'touch';
  /** the pointer on the picture, from the middle, -1..1 each way, y down. On the picture and never on the ground: the ground moves with the camera, and the two would chase each other */ sx: number; sy: number;
  /** where the hand points in the world, and that a stick is pushed or an ability held */ aim: number; pushed: boolean;
  /** how far the ability in the hand goes, 0 = none */ reach: number;
  /** degrees */ yaw: number; /** how much of it, 0..1: half between the waves, nothing while a page is up */ k: number; /** units across at the edge of the picture: 2.2, by night 1.4 */ far?: number;
}
const LEAN = { x: 2.2, y: 1.6, pad: 1.8, dead: 0.15, reach: 8, far: 1.35, past: 1.2 } as const;
const beyond = (v: number): number => { const a = Math.min(1, Math.abs(v)); return a <= LEAN.dead ? 0 : Math.sign(v) * (a - LEAN.dead) / (1 - LEAN.dead); };
/** Toward what one aims at, so that it comes further into the picture. Both games. */
export function leanBy(o: LeanBy, out = { x: 0, z: 0 }): { x: number; z: number } {
  out.x = out.z = 0; if (o.k <= 0 || o.device === 'touch') return out; const s = ((o.far ?? LEAN.x) / LEAN.x) * o.k * (o.reach > LEAN.reach ? LEAN.far : 1);
  if (o.device === 'pad') { if (o.pushed) { out.x = Math.sin(o.aim) * LEAN.pad * s; out.z = Math.cos(o.aim) * LEAN.pad * s; } return out; }
  const r = beyond(o.sx) * LEAN.x * s, d = beyond(o.sy) * LEAN.y * s, a = o.yaw * DEG, sn = Math.sin(a), cs = Math.cos(a); out.x = r * cs + d * sn; out.z = -r * sn + d * cs; return out;
}

export class CameraRig {
  yaw = 0; pitch = 48; dist = 46; fov = 30;
  /** player adjustable offsets */
  yawOff = 0; zoom = 1;
  readonly target = new THREE.Vector3();
  free: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
  private init = false; /** where the hero was seen last */ private hx = 0; private hz = 0;
  private intro: { t: number; dur: number; pos: THREE.Vector3; look: THREE.Vector3; fov: number; aperture: number } | null = null;
  private look = new THREE.Vector3();
  /** Opening shot: start from the diorama's postcard angle and glide down to the table. */
  startIntro(s: { pos: readonly number[]; look: readonly number[]; fov: number; aperture?: number }, dur = 4.2): void {
    const l = new THREE.Vector3(s.look[0], s.look[1], s.look[2]), p = new THREE.Vector3(s.pos[0], s.pos[1], s.pos[2]); this.intro = { t: 0, dur, pos: p, look: l, fov: s.fov, aperture: s.aperture ?? 0.6 };
  }
  private peek = { x: 0, z: 0, t: 9, dur: 0 };
  /** Lean toward something worth seeing (a boss in its gate) and back again; the hero stays in the picture. */
  glance(x: number, z: number, dur: number): void { this.peek = { x, z, t: 0, dur }; }
  private end: { x: number; z: number; t: number } | null = null;
  /** It is over, one way or the other: glide to the Lamp and stay there. */
  finale(x: number, z: number): void { this.end ??= { x, z, t: 0 }; }
  get glancing(): boolean { return this.peek.t < this.peek.dur; }
  /** Toward the hand, units: said anew every frame by whoever knows where it points, see leanBy(). It glides there by itself, and back again when nobody says anything. */
  lean(x: number, z: number): void { this.lx = x; this.lz = z; } private lx = 0; private lz = 0; private flx = new Follow(2.6); private flz = new Follow(2.6);
  skipIntro(): void { if (this.intro) this.intro.t = Math.max(this.intro.t, this.intro.dur * 0.72); }
  get inIntro(): boolean { return !!this.intro; }
  private fx = new Follow(6.4); private fy = new Follow(3); private fz = new Follow(6.4); private fd = new Follow(6); private fyaw = new Follow(14); private fzoom = new Follow(8); private flamp = new Follow(4);
  private up = new Swing(38, 0.26, 0.34); private side = new Swing(31, 0.3, 0.13); private lr = 1;
  update(c: ViewCtx): void {
    const cam = c.engine.camera, d = c.def.camera;
    if (this.free) { c.vfx.takeKick(); cam.position.copy(this.free.pos); cam.lookAt(this.free.look); if (cam.fov !== this.free.fov) { cam.fov = this.free.fov; cam.updateProjectionMatrix(); } c.engine.focus.copy(this.free.look); return; }
    const h = c.state.heroes[c.localSlots[0]]; if (h && h.state !== 'gone') { this.hx = h.px + (h.x - h.px) * c.alpha; this.hz = h.pz + (h.z - h.pz) * c.alpha; } const x = this.hx, z = this.hz;
    const b = c.def.bounds, bx = b.type === 'rect' ? b.hx : b.r, bz = b.type === 'rect' ? b.hz : b.r, limX = bx * 0.62, limZ = bz * 0.58;
    const g = this.peek, look = g.t < g.dur ? smooth(0.2, 1.1, (g.t += c.dt)) * (1 - smooth(g.dur - 1.1, g.dur, g.t)) : 0;
    // lean toward the centre so the whole object stays readable
    const n = this.end, last = n ? smooth(0.5, 2.6, (n.t += c.dt)) : 0, to = (a: number, b: number): number => a + (b - a) * last;
    const tx = clamp(x * 0.82, -limX, limX) + clamp((g.x - x) * 0.45, -8, 8) * look, tz = clamp(z * 0.82, -limZ, limZ) + clamp((g.z - z) * 0.45, -6, 5) * look, ty = c.y(x, z) * 0.6;
    const dist = Math.max(d.dist * FRAME, 18) * this.zoom;
    const yawT = d.yaw + this.yawOff; if (!this.init) { this.fx.set(tx); this.fy.set(ty); this.fz.set(tz); this.fd.set(dist); this.fyaw.set(yawT); this.fzoom.set(this.zoom); this.init = true; }
    this.target.set(this.fx.to(n ? to(tx, n.x) : tx, c.dt), this.fy.to(n ? to(ty, Math.max(c.y(n.x, n.z) + 1.6, c.y(n.x, n.z) * 0.4 + c.def.lamp.y * 0.6)) : ty, c.dt), this.fz.to(n ? to(tz, n.z) : tz, c.dt)); this.dist = this.fd.to(dist * (1 - 0.14 * last), c.dt); this.yaw = this.fyaw.to(yawT, c.dt);
    // the lean comes on top of it and may look a step past the edge, never further
    const still = n || look > 0, px = this.target.x, pz = this.target.z, past = (v: number, at: number, lim: number): number => clamp(v, Math.min(0, -lim - LEAN.past - at), Math.max(0, lim + LEAN.past - at)), ox = past(this.flx.to(still ? 0 : this.lx, c.dt), px, limX), oz = past(this.flz.to(still ? 0 : this.lz, c.dt), pz, limZ); this.target.x = px + ox; this.target.z = pz + oz; this.lx = this.lz = 0;
    // closer = lower and more intimate, further = more of a plan
    this.pitch = d.pitch + clamp((this.fzoom.to(this.zoom, c.dt) - 1) * 16, -11, 7);
    const kick = c.vfx.takeKick(); if (kick > 0.03) { this.lr = -this.lr; this.up.push(-0.34 * Math.pow(kick, 1.25)); this.side.push(this.lr * 0.12 * Math.pow(kick, 1.25)); }
    const yw = this.yaw * DEG, pt = this.pitch * DEG, cp = Math.cos(pt), up = this.up.step(c.dt), sd = this.side.step(c.dt);
    // on the way to the Hearth the picture climbs until its light is clear of the upper edge, as far as the figure stays in it. It begins well before one stands there, or the star would lose its head on the way
    const fl = c.def.lamp, by = h && h.state === 'alive' && !this.end ? 1 - smooth(NEAR[0], NEAR[1], len2(x - fl.x, z - fl.z)) : 0; let climb = 0; if (by > 0) {
      const l = fl, t = Math.tan((d.fov ?? 30) * DEG * 0.5), sp = Math.sin(pt), need = (px: number, py: number, pz: number, k: number): number => { const away = (tx + ox - px) * Math.sin(yw) + (tz + oz - pz) * Math.cos(yw), dy = py - ty; return (dy * cp + away * sp - k * t * (dist + away * cp - dy * sp)) / (cp + k * t * sp); };
      climb = by * Math.max(0, Math.min(need(l.x, l.y + 1, l.z, 0.52), need(x, c.y(x, z), z, -0.66)));
    }
    this.target.y += this.flamp.to(climb, c.dt);
    // the picture swings as a whole: eye and look-at move together, nothing turns
    this.target.x += Math.cos(yw) * sd; this.target.z -= Math.sin(yw) * sd; this.target.y += up;
    cam.position.set(this.target.x + Math.sin(yw) * cp * this.dist, this.target.y + Math.sin(pt) * this.dist, this.target.z + Math.cos(yw) * cp * this.dist);
    this.look.copy(this.target); let fov = d.fov ?? 30; c.engine.focus.set(n ? to(x, n.x) : x, c.y(x, z) + 0.8, n ? to(z, n.z) : z);
    const it = this.intro;
    if (it) {
      it.t += Math.min(c.dt, 0.05); const u = clamp(it.t / it.dur, 0, 1), k = u * u * u * (u * (u * 6 - 15) + 10), a = 1 - k;
      // swing round the target instead of cutting through the diorama
      const px = cam.position.x - this.target.x, pz = cam.position.z - this.target.z, qx = it.pos.x - this.target.x, qz = it.pos.z - this.target.z;
      const a0 = Math.atan2(qx, qz), a1 = Math.atan2(px, pz); let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const r = len2(qx, qz) * a + len2(px, pz) * k, an = a0 + da * k;
      cam.position.set(this.target.x + Math.sin(an) * r, it.pos.y * a + cam.position.y * k, this.target.z + Math.cos(an) * r);
      this.look.lerpVectors(it.look, this.target, k); fov = it.fov * a + fov * k; c.engine.focus.lerp(it.look, a); c.engine.dof.aperture = it.aperture * a + 0.25 * k; if (u >= 1) this.intro = null;
    }
    cam.lookAt(this.look); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
