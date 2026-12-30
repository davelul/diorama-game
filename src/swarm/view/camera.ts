/**
 * The eye over the night: follows the figure softly and leans ahead of it, about 42 x 28 u of ground in the picture whatever the window's shape, stops short of the rim of the arena,
 * comes closer for a moment when something is worth it (a level, an evolution, a boss), climbs into the sunrise at the end or sinks into the dark.
 */
import * as THREE from 'three';
import { clamp, damp, DEG, smooth } from '@/core/math';
import { Follow, Swing } from '@/view/camera';
import { vfxSettings } from '@/view/fx/common';
import type { SwarmEvent } from '../types';
import type { SwarmCtx } from './types';

const FOV = 30, /** what must fit, units at the figure's feet */ WIDE = 42, TALL = 28;
export class SwarmCamera {
  /** set by the page and by photo tools */ zoom = 1; yawOff = 0; yaw = 0; dist = 48; pitch = 56;
  private fx = new Follow(7.5); private fz = new Follow(7.5); private fy = new Follow(3.2); private fd = new Follow(6); private lx = 0; private lz = 0; private up = new Swing(38, 0.26, 0.30); private side = new Swing(31, 0.3, 0.12); private lr = 1; private jolt = 0; private first = true;
  private push = 0; private want = 0; private hold = 0; private peek = { x: 0, z: 0, t: 9, dur: 0 }; private end = 0; private dark = 0; private hx = 0; private hz = 0; private far = 1; readonly target = new THREE.Vector3();
  /** a knock of 0..1 */ shake(a: number): void { this.jolt = Math.max(this.jolt, a * vfxSettings.shake); }
  /** closer for `s` seconds, `k` = share of the way (0.1 is a nod, 0.25 a stare) */ lean(k: number, s: number): void { if (k >= this.want || this.hold <= 0) { this.want = k; this.hold = s; } }
  /** look towards something and back; the figure stays in the picture */ glance(x: number, z: number, dur: number): void { this.peek = { x, z, t: 0, dur }; }
  /** 0..1 how far the light has gone out (defeat) */ get gloom(): number { return this.dark; }
  onEvent(e: SwarmEvent, c: SwarmCtx): void {
    switch (e.e) {
      case 'level': this.lean(0.07, 0.5); break; case 'evolve': this.lean(0.22, 1.5); break; case 'chest': if (e.by === c.slot) this.lean(0.16, 1.2); break;
      case 'boss': this.glance(e.x, e.z, 2.6); this.lean(0.10, 2.2); this.shake(0.5); break; case 'bossdown': this.lean(0.18, 1.6); this.shake(0.9); break;
      case 'down': if (e.by === c.slot) this.lean(0.20, 1.6); break; case 'hurt': if (e.by === c.slot) this.shake(clamp(0.12 + e.dmg * 0.012, 0, 0.45)); break; case 'burst': if (Math.hypot(e.x - this.hx, e.z - this.hz) < 14) this.shake(0.3); break;
    }
  }
  /** `beat` = how much the shows on the ground want the picture to tremble, 0..1, already times the setting */
  update(c: SwarmCtx, beat = 0): void {
    const e = c.engine, cam = e.camera, k = c.stage.camera ?? {}, dt = c.dt, s = c.state; let h = s.heroes[c.slot]; if (!h || h.state === 'gone') h = s.heroes.find((q) => q.state === 'alive') ?? h; // out of the game: look on over a friend's shoulder
    if (h) { this.hx = h.px + (h.x - h.px) * c.alpha; this.hz = h.pz + (h.z - h.pz) * c.alpha; } const x = this.hx, z = this.hz, far = !this.first && Math.hypot(x - this.target.x, z - this.target.z) > 40; if (far) this.first = true;
    // ahead of the walk, slowly, so that turning on the spot does not rock the picture
    const mv = h && s.phase === 'play' && h.state === 'alive' ? h.moving : 0, ax = h ? Math.sin(h.dir) * mv * 2.6 : 0, az = h ? Math.cos(h.dir) * mv * 2.6 : 0; this.lx = this.first ? 0 : damp(this.lx, ax, 1.7, dt); this.lz = this.first ? 0 : damp(this.lz, az, 1.7, dt);
    // the shape of the window decides the distance: a wide one fits the height, an upright one the width (a little less of it, or the figure would be a dot)
    const asp = Math.max(0.3, cam.aspect), base = k.dist ?? 48, t = Math.tan(FOV * DEG / 2), fit = asp >= 1 ? Math.max(1, (WIDE / (2 * t * base)) / asp) : clamp((WIDE * 0.62 / (2 * t * base)) / asp, 1, 1.35);
    this.hold -= dt; this.push = damp(this.push, this.hold > 0 ? this.want : 0, this.hold > 0 ? 5 : 2.4, dt); this.end = s.phase === 'victory' ? this.end + dt : damp(this.end, 0, 3, dt); this.dark = damp(this.dark, s.phase === 'defeat' ? 1 : 0, s.phase === 'defeat' ? 0.9 : 5, dt);
    const rise = smooth(0.4, 6.5, this.end), dist = base * fit * this.zoom * (1 - this.push) * (1 - 0.12 * smooth(0, 1, this.dark)) * (1 - 0.18 * rise); this.dist = this.first ? dist : this.fd.to(dist, dt); if (this.first) this.fd.set(dist);
    this.yaw = (k.yaw ?? 0) + this.yawOff + rise * 16; this.pitch = clamp((k.pitch ?? 56) + clamp((this.zoom - 1) * 16, -10, 6) - this.push * 14 - rise * 30, 20, 80);
    // the rim: the picture stops where little more than air would come into it
    const b = c.stage.land.bounds, bx = b.type === 'rect' ? b.hx : b.r, bz = b.type === 'rect' ? b.hz : b.r, yw = this.yaw * DEG, pt = this.pitch * DEG, vh = this.dist * t, hw = vh * asp, hh = vh / Math.sin(pt), cy = Math.abs(Math.cos(yw)), sy = Math.abs(Math.sin(yw)), mx = Math.max(0, bx + 3 - (hw * cy + hh * sy) * 0.72), mz = Math.max(0, bz + 3 - (hh * cy + hw * sy) * 0.72);
    const g = this.peek, look = g.t < g.dur ? smooth(0.1, 0.8, (g.t += dt)) * (1 - smooth(g.dur - 0.9, g.dur, g.t)) : 0; let tx = clamp(x + this.lx, -mx, mx) + clamp((g.x - x) * 0.5, -9, 9) * look, tz = clamp(z + this.lz, -mz, mz) + clamp((g.z - z) * 0.5, -8, 6) * look;
    // … but never so far that the figure leaves its middle part
    this.keep(tx - x, tz - z, 0.62, 0.56, asp); tx = x + this.kx; tz = z + this.kz; const ty = c.y(clamp(x, -bx, bx), clamp(z, -bz, bz)) + 0.8 + rise * 3;
    if (this.first) { this.fx.set(tx); this.fz.set(tz); this.fy.set(ty); this.first = false; } this.fx.to(tx, dt); this.fz.to(tz, dt);
    // a dash while the eye looks at something else: it lets go in time (softly, a leap of the figure is no cut)
    this.keep(this.fx.x - x, this.fz.x - z, 0.72, 0.68, asp); const pull = 1 - Math.exp(-30 * dt); this.fx.x += (x + this.kx - this.fx.x) * pull; this.fz.x += (z + this.kz - this.fz.x) * pull; this.target.set(this.fx.x, this.fy.to(ty, dt), this.fz.x);
    const kick = Math.max(this.jolt, beat); this.jolt = 0; if (kick > 0.03) { this.lr = -this.lr; this.up.push(-0.30 * Math.pow(kick, 1.25)); this.side.push(this.lr * 0.12 * Math.pow(kick, 1.25)); } const u = this.up.step(dt), sd = this.side.step(dt), cp = Math.cos(pt); this.target.x += Math.cos(yw) * sd; this.target.z -= Math.sin(yw) * sd; this.target.y += u;
    const T = this.target; cam.position.set(T.x + Math.sin(yw) * cp * this.dist, T.y + Math.sin(pt) * this.dist, T.z + Math.cos(yw) * cp * this.dist); cam.lookAt(T); if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); e.focus.set(x, c.y(x, z) + 0.8, z); this.see(c);
  }
  private kx = 0; private kz = 0;
  /** the way from the figure to the middle of the picture (dx, dz), cut so that the figure stands within `ax` of the half width and `ay` of the half height; the answer in kx, kz */
  private keep(dx: number, dz: number, ax: number, ay: number, asp: number): void {
    const yw = this.yaw * DEG, pt = this.pitch * DEG, sn = Math.sin(yw), cs = Math.cos(yw), t = Math.tan(FOV * DEG / 2), sp = Math.sin(pt), cp = Math.cos(pt), D = this.dist;
    const near = clamp(-(dx * sn + dz * cs), -D * ay * t / (sp - ay * t * cp), D * ay * t / (sp + ay * t * cp)), w = (D - near * cp) * t * asp * ax, side = clamp(dx * cs - dz * sn, -w, w); this.kx = side * cs - near * sn; this.kz = -side * sn - near * cs;
  }
  /** the ground the picture shows, as a box along the axes: the four corners of the view cast down */
  private see(c: SwarmCtx): void {
    const cam = c.engine.camera, y = c.engine.focus.y - 0.8, o = cam.position, m = cam.matrixWorld.elements, t = Math.tan((cam.fov * DEG) / 2), a = cam.aspect; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; this.far = this.dist * 1.9;
    for (let i = 0; i < 4; i++) { const u = (i & 1 ? 1 : -1) * t * a, v = (i & 2 ? 1 : -1) * t, dx = m[0] * u + m[4] * v - m[8], dy = m[1] * u + m[5] * v - m[9], dz = m[2] * u + m[6] * v - m[10], s = dy < -1e-3 ? Math.min((y - o.y) / dy, this.far) : this.far, x = o.x + dx * s, z = o.z + dz * s; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const S = c.seen; S.x = (x0 + x1) / 2; S.z = (z0 + z1) / 2; S.hx = (x1 - x0) / 2; S.hz = (z1 - z0) / 2;
  }
  /** somebody else holds the camera (photo tools): only say what it sees */ look(c: SwarmCtx): void { this.see(c); }
}
