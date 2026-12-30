/**
 * Pool of real PointLights fed by any number of logical lights; the most important ones near the camera focus win.
 * Lights keep their slot while they matter and fade in/out when they swap, so nothing pops as the camera moves. No per-frame allocations.
 */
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
interface Slot { p: THREE.PointLight; l: LogicalLight | null; fade: number; keep: boolean }
interface Cand { l: LogicalLight; i: number; w: number; flash: boolean }
const blank = (): LogicalLight => ({ pos: new THREE.Vector3(), color: new THREE.Color(), intensity: 0, radius: 1, night: 0, flicker: 0, priority: 1, enabled: true });

export class LightPool {
  private statics = new Set<LogicalLight>();
  private seeds = new Map<LogicalLight, number>();
  private flashes: LogicalLight[] = []; private nFlash = 0;
  private slots: Slot[] = [];
  private cands: Cand[] = []; private order: Cand[] = [];
  private settle = true;
  /** the real lights, for volumetric halos (intensity 0 = unused) */
  active: THREE.PointLight[] = [];
  constructor(readonly root: THREE.Object3D, count: number) { this.setCount(count); }
  /** Changes shader programs: only on quality changes. */
  setCount(n: number): void {
    while (this.slots.length > n) { const s = this.slots.pop()!; this.root.remove(s.p); s.p.dispose(); }
    while (this.slots.length < n) { const p = new THREE.PointLight(0xffffff, 0, 1, 2); p.layers.enableAll(); this.slots.push({ p, l: null, fade: 0, keep: false }); this.root.add(p); }
    this.active = this.slots.map((s) => s.p);
  }
  /** Register a persistent light (lanterns, windows, fires). Mutate the returned object to animate it. */
  add(o: { x: number; y: number; z: number; color: string | number; intensity: number; radius: number; night?: number; flicker?: number; priority?: number }): LogicalLight {
    const l: LogicalLight = { pos: new THREE.Vector3(o.x, o.y, o.z), color: new THREE.Color(o.color), intensity: o.intensity, radius: o.radius, night: o.night ?? 0, flicker: o.flicker ?? 0, priority: o.priority ?? 1, enabled: true };
    this.statics.add(l); this.seeds.set(l, (this.seeds.size * 7.13) % 50); return l;
  }
  remove(l: LogicalLight): void { this.statics.delete(l); this.seeds.delete(l); }
  /** Who is here now; `keepOnly` sends everybody home who came later. */
  mark(): ReadonlySet<LogicalLight> { return new Set(this.statics); }
  keepOnly(m: ReadonlySet<LogicalLight>): void { for (const l of [...this.statics]) if (!m.has(l)) this.remove(l); }
  /** One-frame light (explosions, projectiles). Call every frame while alive. */
  flash(x: number, y: number, z: number, color: THREE.Color, intensity: number, radius: number, priority = 2): void {
    const l = (this.flashes[this.nFlash] ??= blank()); this.nFlash++;
    l.pos.set(x, y, z); l.color.copy(color); l.intensity = intensity; l.radius = radius; l.priority = priority;
  }
  private push(l: LogicalLight, i: number, focus: THREE.Vector3, flash: boolean): void {
    const n = this.order.length, c = (this.cands[n] ??= { l, i, w: 0, flash }); c.l = l; c.i = i; c.flash = flash;
    c.w = (l.priority * Math.sqrt(i) * l.radius) / (6 + l.pos.distanceTo(focus)); this.order.push(c);
  }
  update(focus: THREE.Vector3, t: number, night: number, dt = 1 / 60): void {
    this.order.length = 0;
    for (const l of this.statics) {
      if (!l.enabled) continue;
      const k = this.seeds.get(l)!; let i = l.intensity * (1 - l.night + l.night * clamp01(night));
      if (l.flicker) i *= 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 11 + k * 7.1) * Math.sin(t * 7.3 + k * 3.3));
      if (i >= 0.01) this.push(l, i, focus, false);
    }
    for (let i = 0; i < this.nFlash; i++) if (this.flashes[i].intensity >= 0.01) this.push(this.flashes[i], this.flashes[i].intensity, focus, true);
    const N = this.slots.length, snap = this.settle || dt > 0.5; if (this.order.length) this.settle = false;
    for (const s of this.slots) if (s.l) for (const c of this.order) if (c.l === s.l) { c.w *= 1.3; break; }
    this.order.sort((a, b) => b.w - a.w); if (this.order.length > N) this.order.length = N;
    for (const s of this.slots) { s.keep = false; for (const c of this.order) if (c.l === s.l && !c.flash) { s.keep = true; s.p.intensity = c.i; break; } }
    for (const s of this.slots) if (s.l && !s.keep) { s.fade -= dt * 6; if (s.fade <= 0 || !this.statics.has(s.l) || snap) { s.l = null; s.fade = 0; } }
    for (const c of this.order) {
      let has = false; for (const s of this.slots) if (s.l === c.l && !c.flash) { has = true; break; } if (has) continue;
      let f: Slot | null = null; for (const s of this.slots) if (!s.l) { f = s; break; }
      if (!f && c.flash) { for (const s of this.slots) if (!s.keep && (!f || s.fade < f.fade)) f = s; }
      if (!f) continue; f.l = c.l; f.keep = true; f.fade = c.flash || snap ? 1 : 0; f.p.intensity = c.i;
    }
    for (const s of this.slots) {
      if (!s.l) { s.p.intensity = 0; continue; }
      if (s.keep) s.fade = Math.min(1, s.fade + dt * 6);
      s.p.position.copy(s.l.pos); s.p.color.copy(s.l.color); s.p.distance = s.l.radius; s.p.intensity = (s.keep ? s.p.intensity : s.l.intensity) * s.fade;
      if (!this.statics.has(s.l)) s.l = null; // flashes live one frame
    }
    this.nFlash = 0;
  }
  clear(): void { this.statics.clear(); this.seeds.clear(); this.nFlash = 0; this.settle = true; for (const s of this.slots) { s.l = null; s.fade = 0; s.p.intensity = 0; } }
}
