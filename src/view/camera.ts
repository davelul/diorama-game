/** Game camera: frames local heroes, leans toward the action, clamps to the diorama. Also free-orbit for photo mode. */
import * as THREE from 'three';
import { DEG, clamp, damp } from '@/core/math';
import type { ViewCtx } from './types';

export class CameraRig {
  yaw = 0; pitch = 48; dist = 46; fov = 30;
  /** player adjustable offsets */
  yawOff = 0; zoom = 1;
  readonly target = new THREE.Vector3();
  free: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
  private init = false;
  private shakeT = 0;
  update(c: ViewCtx): void {
    const cam = c.engine.camera, d = c.def.camera;
    if (this.free) { cam.position.copy(this.free.pos); cam.lookAt(this.free.look); if (cam.fov !== this.free.fov) { cam.fov = this.free.fov; cam.updateProjectionMatrix(); } c.engine.focus.copy(this.free.look); return; }
    let x = 0, z = 0, n = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const s of c.localSlots) { const h = c.state.heroes[s]; if (!h || h.state === 'gone') continue; const hx = h.px + (h.x - h.px) * c.alpha, hz = h.pz + (h.z - h.pz) * c.alpha; x += hx; z += hz; n++; minX = Math.min(minX, hx); maxX = Math.max(maxX, hx); minZ = Math.min(minZ, hz); maxZ = Math.max(maxZ, hz); }
    if (n) { x /= n; z /= n; }
    const b = c.def.bounds, bx = b.type === 'rect' ? b.hx : b.r, bz = b.type === 'rect' ? b.hz : b.r;
    // lean toward the centre so the whole object stays readable
    const tx = clamp(x * 0.72, -bx * 0.55, bx * 0.55), tz = clamp(z * 0.72, -bz * 0.5, bz * 0.5), ty = c.y(x, z) * 0.6;
    const spread = n > 1 ? Math.max(maxX - minX, (maxZ - minZ) * 1.4) : 0;
    const dist = Math.max(d.dist, spread * 1.5 + 18) * this.zoom;
    if (!this.init) { this.target.set(tx, ty, tz); this.dist = dist; this.init = true; }
    const k = 3.2; this.target.set(damp(this.target.x, tx, k, c.dt), damp(this.target.y, ty, k, c.dt), damp(this.target.z, tz, k, c.dt));
    this.dist = damp(this.dist, dist, 3, c.dt); this.yaw = d.yaw + this.yawOff; this.pitch = d.pitch;
    const yw = this.yaw * DEG, pt = this.pitch * DEG, cp = Math.cos(pt);
    cam.position.set(this.target.x + Math.sin(yw) * cp * this.dist, this.target.y + Math.sin(pt) * this.dist, this.target.z + Math.cos(yw) * cp * this.dist);
    this.shakeT += c.dt; const sh = c.vfx.shake * c.vfx.shake * 0.5;
    if (sh > 0) { cam.position.x += Math.sin(this.shakeT * 61) * sh; cam.position.y += Math.sin(this.shakeT * 73 + 1) * sh; }
    cam.lookAt(this.target);
    const fov = d.fov ?? 30; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    c.engine.focus.set(x, c.y(x, z) + 0.8, z);
  }
}
