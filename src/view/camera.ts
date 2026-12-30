/** Game camera: frames local heroes, leans toward the action, clamps to the diorama. Also free-orbit for photo mode. */
import * as THREE from 'three';
import { DEG, clamp, damp } from '@/core/math';
import type { ViewCtx } from './types';

/** Level cameras are authored for the overview; play a little closer so the figure in your hands matters. */
const FRAME = 0.85;

export class CameraRig {
  yaw = 0; pitch = 48; dist = 46; fov = 30;
  /** player adjustable offsets */
  yawOff = 0; zoom = 1;
  readonly target = new THREE.Vector3();
  free: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
  private init = false;
  private intro: { t: number; dur: number; pos: THREE.Vector3; look: THREE.Vector3; fov: number; aperture: number } | null = null;
  private look = new THREE.Vector3();
  /** Opening shot: start from the diorama's postcard angle and glide down to the table. */
  startIntro(s: { pos: readonly number[]; look: readonly number[]; fov: number; aperture?: number }, dur = 4.2): void {
    const l = new THREE.Vector3(s.look[0], s.look[1], s.look[2]), p = new THREE.Vector3(s.pos[0], s.pos[1], s.pos[2]); this.intro = { t: 0, dur, pos: p, look: l, fov: s.fov, aperture: s.aperture ?? 0.6 };
  }
  skipIntro(): void { if (this.intro) this.intro.t = Math.max(this.intro.t, this.intro.dur * 0.72); }
  get inIntro(): boolean { return !!this.intro; }
  private shakeT = 0;
  update(c: ViewCtx): void {
    const cam = c.engine.camera, d = c.def.camera;
    if (this.free) { cam.position.copy(this.free.pos); cam.lookAt(this.free.look); if (cam.fov !== this.free.fov) { cam.fov = this.free.fov; cam.updateProjectionMatrix(); } c.engine.focus.copy(this.free.look); return; }
    let x = 0, z = 0, n = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const s of c.localSlots) { const h = c.state.heroes[s]; if (!h || h.state === 'gone') continue; const hx = h.px + (h.x - h.px) * c.alpha, hz = h.pz + (h.z - h.pz) * c.alpha; x += hx; z += hz; n++; minX = Math.min(minX, hx); maxX = Math.max(maxX, hx); minZ = Math.min(minZ, hz); maxZ = Math.max(maxZ, hz); }
    if (n) { x /= n; z /= n; }
    const b = c.def.bounds, bx = b.type === 'rect' ? b.hx : b.r, bz = b.type === 'rect' ? b.hz : b.r;
    // lean toward the centre so the whole object stays readable
    const tx = clamp(x * 0.82, -bx * 0.62, bx * 0.62), tz = clamp(z * 0.82, -bz * 0.58, bz * 0.58), ty = c.y(x, z) * 0.6;
    const spread = n > 1 ? Math.max(maxX - minX, (maxZ - minZ) * 1.4) : 0;
    const dist = Math.max(d.dist * FRAME, spread * 1.5 + 18) * this.zoom;
    if (!this.init) { this.target.set(tx, ty, tz); this.dist = dist; this.init = true; }
    const k = 3.2; this.target.set(damp(this.target.x, tx, k, c.dt), damp(this.target.y, ty, k, c.dt), damp(this.target.z, tz, k, c.dt));
    this.dist = damp(this.dist, dist, 3, c.dt); this.yaw = d.yaw + this.yawOff;
    // closer = lower and more intimate, further = more of a plan
    this.pitch = d.pitch + clamp((this.zoom - 1) * 16, -11, 7);
    const yw = this.yaw * DEG, pt = this.pitch * DEG, cp = Math.cos(pt);
    cam.position.set(this.target.x + Math.sin(yw) * cp * this.dist, this.target.y + Math.sin(pt) * this.dist, this.target.z + Math.cos(yw) * cp * this.dist);
    this.shakeT += c.dt; const sh = c.vfx.shake * c.vfx.shake * 0.5;
    if (sh > 0) { cam.position.x += Math.sin(this.shakeT * 61) * sh; cam.position.y += Math.sin(this.shakeT * 73 + 1) * sh; }
    this.look.copy(this.target); let fov = d.fov ?? 30; c.engine.focus.set(x, c.y(x, z) + 0.8, z);
    const it = this.intro;
    if (it) {
      it.t += Math.min(c.dt, 0.05); const u = clamp(it.t / it.dur, 0, 1), k = u * u * u * (u * (u * 6 - 15) + 10), a = 1 - k;
      // swing round the target instead of cutting through the diorama
      const px = cam.position.x - this.target.x, pz = cam.position.z - this.target.z, qx = it.pos.x - this.target.x, qz = it.pos.z - this.target.z;
      const a0 = Math.atan2(qx, qz), a1 = Math.atan2(px, pz); let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const r = Math.hypot(qx, qz) * a + Math.hypot(px, pz) * k, an = a0 + da * k;
      cam.position.set(this.target.x + Math.sin(an) * r, it.pos.y * a + cam.position.y * k, this.target.z + Math.cos(an) * r);
      this.look.lerpVectors(it.look, this.target, k); fov = it.fov * a + fov * k; c.engine.focus.lerp(it.look, a); c.engine.dof.aperture = it.aperture * a + 0.25 * k; if (u >= 1) this.intro = null;
    }
    cam.lookAt(this.look); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
