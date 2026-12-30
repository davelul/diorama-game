/** Pool of real PointLights fed by any number of logical lights; the most important ones near the camera focus win. */
import * as THREE from 'three';
import { clamp01 } from '@/core/math';

export interface LogicalLight {
  pos: THREE.Vector3; color: THREE.Color; intensity: number; radius: number;
  /** 0 = always on, 1 = only at night (scaled by atmosphere night) */
  night: number;
  flicker: number;
  priority: number;
  enabled: boolean;
}
export class LightPool {
  private statics = new Set<LogicalLight>();
  private frame: LogicalLight[] = [];
  private pool: THREE.PointLight[] = [];
  constructor(readonly root: THREE.Object3D, count: number) {
    for (let i = 0; i < count; i++) { const p = new THREE.PointLight(0xffffff, 0, 1, 2); p.layers.enableAll(); this.pool.push(p); root.add(p); }
  }
  /** Register a persistent light (lanterns, windows, fires). Mutate the returned object to animate it. */
  add(o: { x: number; y: number; z: number; color: string | number; intensity: number; radius: number; night?: number; flicker?: number; priority?: number }): LogicalLight {
    const l: LogicalLight = { pos: new THREE.Vector3(o.x, o.y, o.z), color: new THREE.Color(o.color), intensity: o.intensity, radius: o.radius, night: o.night ?? 0, flicker: o.flicker ?? 0, priority: o.priority ?? 1, enabled: true };
    this.statics.add(l); return l;
  }
  remove(l: LogicalLight): void { this.statics.delete(l); }
  /** One-frame light (explosions, projectiles). Call every frame while alive. */
  flash(x: number, y: number, z: number, color: THREE.Color, intensity: number, radius: number, priority = 2): void {
    this.frame.push({ pos: new THREE.Vector3(x, y, z), color, intensity, radius, night: 0, flicker: 0, priority, enabled: true });
  }
  update(focus: THREE.Vector3, t: number, night: number): void {
    const c: { l: LogicalLight; i: number; w: number }[] = [];
    let k = 0;
    for (const l of [...this.statics, ...this.frame]) {
      k++;
      if (!l.enabled) continue;
      let i = l.intensity * (1 - l.night + l.night * clamp01(night));
      if (l.flicker) i *= 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 11 + k * 7.1) * Math.sin(t * 7.3 + k * 3.3));
      if (i < 0.01) continue;
      c.push({ l, i, w: (l.priority * i * l.radius) / (6 + l.pos.distanceTo(focus)) });
    }
    c.sort((a, b) => b.w - a.w);
    this.pool.forEach((p, n) => {
      const e = c[n];
      if (!e) { p.intensity = 0; return; }
      p.position.copy(e.l.pos); p.color.copy(e.l.color); p.intensity = e.i; p.distance = e.l.radius;
    });
    this.frame.length = 0;
  }
  clear(): void { this.statics.clear(); this.frame.length = 0; }
}
