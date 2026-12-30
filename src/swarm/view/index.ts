/** Builds and drives everything visible in a night. STAND-IN by the lead (boxes, a plain camera); owned by `crowd` from here on: keep `SwarmView.create/warm/events/update/dispose` and the fields the glue uses. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import { DEG, damp } from '@/core/math';
import { U } from '@/render/shared';
import { breathe, disposeArt } from '@/view/gameview';
import { loadStageArt, type StageDef } from '../stages';
import type { SwarmEvent, SwarmState } from '../types';
import { FX } from './fx';
import type { MakeSystem, SwarmCtx, SwarmSystem } from './types';

const boxes: MakeSystem = (c) => {
  const foes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.6, 1.1).translate(0, 0.3, 0), new THREE.MeshLambertMaterial({ color: '#4a3a55' }), 600), heroes = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.45, 0.9).translate(0, 0.9, 0), new THREE.MeshLambertMaterial({ color: '#ffd27a' }), 4), shots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.9), new THREE.MeshBasicMaterial({ color: '#fff2c0' }), 600);
  const all = [foes, heroes, shots]; for (const m of all) { m.frustumCulled = false; m.count = 0; c.engine.scene.add(m); } const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, dir: number, k = 1): void => { m4.compose(p.set(x, y, z), q.setFromAxisAngle(up, dir), s.setScalar(k)); m.setMatrixAt(i, m4); };
  return { update(c) { const a = c.alpha, L = (u: number, v: number): number => u + (v - u) * a;
    c.state.foes.forEach((f, i) => { if (i < 600) { const x = L(f.px, f.x), z = L(f.pz, f.z); put(foes, i, x, c.y(x, z) + f.alt, z, f.dir, f.scale); } }); foes.count = Math.min(600, c.state.foes.length);
    c.state.heroes.forEach((h, i) => { const x = L(h.px, h.x), z = L(h.pz, h.z); put(heroes, i, x, c.y(x, z), z, h.dir); }); heroes.count = c.state.heroes.length;
    c.state.shots.forEach((h, i) => { if (i < 600) { const x = L(h.px, h.x), z = L(h.pz, h.z); put(shots, i, x, c.y(x, z) + h.h, z, h.dir); } }); shots.count = Math.min(600, c.state.shots.length); for (const m of all) m.instanceMatrix.needsUpdate = true; },
    dispose() { for (const m of all) { c.engine.scene.remove(m); m.geometry.dispose(); m.dispose(); } } };
};

export class SwarmView {
  /** override the time of the night 0..1 (photos) */ dayOverride: number | null = null; zoom = 1; yawOff = 0; private cx = 0; private cz = 0; private first = true;
  private constructor(readonly ctx: SwarmCtx, private readonly systems: SwarmSystem[]) {}
  static async create(engine: Engine, stage: StageDef, state: SwarmState, slot: number, progress: (p: number) => void = () => {}): Promise<SwarmView> {
    const build = await loadStageArt(stage.id); progress(0.1); await breathe();
    const art = await build({ def: stage.land, rng: new Rng(stage.id), engine, quality: engine.quality }); progress(0.6); await breathe();
    engine.scene.add(art.group); engine.setContent(art.group); engine.setAtmosphere(art.atmosphere); const b = stage.land.bounds; engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2;
    if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * DEG), Math.cos(art.wind.dir * DEG), art.wind.strength, art.wind.gust); U.uWaterY.value = stage.land.waterY ?? -1000;
    const ctx: SwarmCtx = { engine, stage, art, y: stage.land.height, state, alpha: 1, now: state.time, dt: 0, slot, seen: { x: 0, z: 0, hx: 24, hz: 18 } };
    const systems: SwarmSystem[] = []; for (const f of [boxes, ...FX]) { systems.push(f(ctx)); await breathe(); } progress(0.9); return new SwarmView(ctx, systems);
  }
  async warm(state: SwarmState): Promise<void> { this.update(state, 1, 0); await this.ctx.engine.warmup({ extra: this.systems.flatMap((s) => s.warm?.() ?? []), wet: false }); }
  events(ev: readonly SwarmEvent[]): void { for (const e of ev) for (const s of this.systems) s.onEvent?.(e, this.ctx); }
  update(state: SwarmState, alpha: number, dt: number): void {
    const c = this.ctx, e = c.engine; c.state = state; c.alpha = alpha; c.dt = dt; c.now = state.time - (1 - alpha) / 30; e.setDay(this.dayOverride ?? state.day); const w = c.art.wetness; U.uWetness.value = typeof w === 'function' ? w(e.day) : w ?? 0;
    const h = state.heroes[c.slot], hx = h.px + (h.x - h.px) * alpha, hz = h.pz + (h.z - h.pz) * alpha; this.cx = this.first ? hx : damp(this.cx, hx, 7, dt); this.cz = this.first ? hz : damp(this.cz, hz, 7, dt); this.first = false; c.seen.x = this.cx; c.seen.z = this.cz;
    const k = c.stage.camera ?? {}, yaw = ((k.yaw ?? 0) + this.yawOff) * DEG, pitch = (k.pitch ?? 56) * DEG, d = (k.dist ?? 48) * this.zoom, y = c.y(this.cx, this.cz) + 0.8;
    e.camera.fov = 30; e.camera.updateProjectionMatrix(); e.camera.position.set(this.cx + Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, this.cz + Math.cos(yaw) * Math.cos(pitch) * d); e.camera.lookAt(this.cx, y, this.cz); e.focus.set(this.cx, y, this.cz);
    for (const s of this.systems) s.update(c); c.art.update?.(dt, e.time + dt, e.day, e.night); e.update(dt);
  }
  dispose(): void { for (const s of this.systems) s.dispose?.(); disposeArt(this.ctx.engine, this.ctx.art); }
}
