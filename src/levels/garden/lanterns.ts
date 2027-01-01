/** Light that is alive: the round window behind the Hearth, and the paper lanterns that go up when somebody lights the big one. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { MARUMADO } from './teahouse';
import { LIFE, Paper, glowPaper } from './glowpaper';
import { HOUSE } from './land';

/** The round window upstairs: warm paper behind the Hearth. It dims when the star does */
export class RoundWindow {
  readonly mesh: THREE.Mesh; private u = { uHp: { value: 1 }, uHit: { value: 9 } }; private hp = 1; private age = 99;
  constructor() { this.mesh = new THREE.Mesh(new THREE.CircleGeometry(MARUMADO.r + 0.05, 48), glowPaper(Paper.Window, this.u)); this.mesh.position.set(HOUSE.x + MARUMADO.x, HOUSE.y - 0.04 + MARUMADO.y, HOUSE.z + MARUMADO.z - 0.1); this.mesh.name = 'roundwindow'; }
  health(hp: number, age: number): void { this.hp = hp; this.age = age; }
  update(dt: number): void { this.age += dt; this.u.uHp.value += (this.hp - this.u.uHp.value) * Math.min(1, dt * 4); this.u.uHit.value = this.age; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** Tōrō: folded paper lanterns with a flame in them. They leave the ground in a slow crowd and are gone above the frame. */
export class SkyLanterns {
  readonly mesh: THREE.Mesh; private u = { uAge: { value: LIFE - 0.02 } }; private lights: { l: ReturnType<Engine['lights']['add']>; p: THREE.Vector4 }[] = [];
  constructor(engine: Engine, places: [number, number, number][], count: number) {
    const g = new THREE.CylinderGeometry(0.19, 0.145, 0.46, 12, 5, true).toNonIndexed(); const cap = new THREE.SphereGeometry(0.19, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).translate(0, 0.23, 0).toNonIndexed(); const join = (n: string, k: number): THREE.Float32BufferAttribute => { const a = g.getAttribute(n).array, c = cap.getAttribute(n).array, o = new Float32Array(a.length + c.length); o.set(a); o.set(c, a.length); return new THREE.Float32BufferAttribute(o, k); };
    const q = new THREE.InstancedBufferGeometry(); q.instanceCount = count; q.setAttribute('position', join('position', 3)); q.setAttribute('normal', join('normal', 3)); const R = new Rng('toro'), at = new Float32Array(count * 4), ex = new Float32Array(count * 4); for (let i = 0; i < count; i++) { const [x, y, z] = places[i % places.length]; at.set([x + R.range(-1.3, 1.3), y, z + R.range(-1.0, 1.0), R.next()], i * 4); /* they go up as the wonder spreads: first those by the big lantern, the far ones last */ const [x0, , z0] = places[0]; ex.set([0.14 * Math.hypot(x - x0, z - z0) + R.range(0, 0.7), R.range(0.85, 1.35), R.range(0.8, 1.25), R.next() * 6.28], i * 4); } q.setAttribute('aT', new THREE.InstancedBufferAttribute(at, 4)); q.setAttribute('aX', new THREE.InstancedBufferAttribute(ex, 4)); g.dispose(); cap.dispose();
    const m = glowPaper(Paper.Lantern, this.u);
    this.mesh = new THREE.Mesh(q, m); this.mesh.frustumCulled = false; this.mesh.name = 'toro';   // seen (burnt out) for one frame, so that the first real flight does not have to wait for its shader
    for (let i = 0; i < 3; i++) { const p = new THREE.Vector4(at[i * 28], at[i * 28 + 1], at[i * 28 + 2], ex[i * 28 + 1]); this.lights.push({ p, l: engine.lights.add({ x: p.x, y: p.y, z: p.z, color: '#ff9c48', intensity: 0, radius: 7, night: 0, flicker: 0.1, priority: 3 }) }); }
  }
  fire(): void { this.u.uAge.value = 0; this.mesh.visible = true; }
  update(dt: number, night: number): void {
    if (!this.mesh.visible) return; const a = (this.u.uAge.value += dt); if (a > LIFE) { this.mesh.visible = false; for (const { l } of this.lights) l.intensity = 0; return; }
    for (const { l, p } of this.lights) { const up = Math.max(0, a - 1.2); l.pos.set(p.x, p.y + (0.62 * up + 0.055 * up * up) * p.w, p.z); l.intensity = 16 * smooth(0, 1.2, a) * clamp01(1 - (a - 6) / 5) * lerp(0.35, 1, night); }
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
