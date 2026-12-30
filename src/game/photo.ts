/** Free camera for photo mode: orbit, glide, dolly, focus and time of day. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { GameView } from '@/view/gameview';
import { DEG, clamp, damp } from '@/core/math';

export interface PhotoParams { day?: number; aperture?: number; focus?: number; fov?: number; pitch?: number }
export class PhotoRig {
  yaw: number; pitch: number; dist: number; fov: number; aperture = 0.6;
  /** 0..1: near … far around the subject */ focus = 0.5;
  private look: THREE.Vector3; private pos = new THREE.Vector3(); private saved: Engine['dof']; private goal: { yaw: number; pitch: number; dist: number };
  constructor(readonly engine: Engine, readonly view: GameView, readonly def: LevelDef) {
    const c = view.cam; this.yaw = c.yaw; this.pitch = c.pitch; this.dist = c.dist * 0.8; this.fov = engine.camera.fov; this.look = c.target.clone(); this.look.y += 1; this.saved = { ...engine.dof }; this.goal = { yaw: this.yaw, pitch: this.pitch, dist: this.dist };
  }
  set(p: PhotoParams): void { if (p.day !== undefined) this.view.dayOverride = p.day; if (p.aperture !== undefined) this.aperture = p.aperture; if (p.focus !== undefined) this.focus = p.focus; if (p.fov !== undefined) this.fov = p.fov; if (p.pitch !== undefined) this.goal.pitch = p.pitch; }
  /** Focus on a point in the world; returns the slider value it corresponds to. */
  focusOn(x: number, y: number, z: number): number { const cam = this.engine.camera, d = Math.max(1, cam.getWorldDirection(this.dir).dot(this.pt.set(x, y, z).sub(cam.position))); return (this.focus = clamp(0.5 + Math.log(d / this.dist) / (2 * Math.log(2.6)), 0, 1)); }
  private dir = new THREE.Vector3(); private pt = new THREE.Vector3();
  /** `px`, `py`: the picture is dragged this many CSS pixels */
  update(dt: number, cam: { yaw: number; zoom: number; pitch?: number; px?: number; py?: number }, move: { mx: number; mz: number }): void {
    const g = this.goal; g.yaw += cam.yaw; g.pitch = clamp(g.pitch + (cam.pitch ?? 0), 4, 86); g.dist = clamp(g.dist * cam.zoom, 5, 120);
    this.yaw = damp(this.yaw, g.yaw, 9, dt); this.pitch = damp(this.pitch, g.pitch, 9, dt); this.dist = damp(this.dist, g.dist, 8, dt);
    const sp = (4 + this.dist * 0.35) * dt, b = this.def.bounds, lim = (b.type === 'rect' ? Math.max(b.hx, b.hz) : b.r) + 4; const k = (2 * Math.tan((this.fov * DEG) / 2) * this.dist) / this.engine.container.clientHeight, a = this.yaw * DEG, dx = -(cam.px ?? 0) * k, dz = ((cam.py ?? 0) * k) / Math.max(0.35, Math.sin(this.pitch * DEG));
    this.look.x = clamp(this.look.x + move.mx * sp + dx * Math.cos(a) - dz * Math.sin(a), -lim, lim); this.look.z = clamp(this.look.z + move.mz * sp - dx * Math.sin(a) - dz * Math.cos(a), -lim, lim);
    this.look.y = damp(this.look.y, this.def.height(this.look.x, this.look.z) + 1.2, 4, dt);
    const y = this.yaw * DEG, p = this.pitch * DEG; this.pos.set(this.look.x + Math.sin(y) * Math.cos(p) * this.dist, this.look.y + Math.sin(p) * this.dist, this.look.z + Math.cos(y) * Math.cos(p) * this.dist);
    this.pos.y = Math.max(this.pos.y, this.def.height(this.pos.x, this.pos.z) + 0.5); this.view.cam.free = { pos: this.pos, look: this.look, fov: this.fov };
    this.engine.dof.enabled = true; this.engine.dof.aperture = this.aperture; this.engine.dof.focusDistance = this.dist * Math.pow(2.6, (this.focus - 0.5) * 2);
  }
  end(): void { this.view.cam.free = null; this.view.dayOverride = null; Object.assign(this.engine.dof, this.saved); }
}
