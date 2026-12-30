/**
 * Contraptions. `createTowers` drives one rig per standing tower; `buildTowerModel` / `renderTowerIcon` hand the same models to menus.
 * Cost per tower: 1 opaque draw + 1 shadow draw + (glass towers) 1 refract draw. All beams, smoke, sparks, notes: 2 instanced draws in total.
 */
import * as THREE from 'three';
import { DEG, clamp01 } from '@/core/math';
import type { LogicalLight } from '@/render/lights';
import type { Branch, Enemy, Tower, TowerId } from '@/sim/types';
import { TOWER_IDS } from '@/sim/types';
import type { ViewCtx, ViewSystem } from '../types';
import { Rig, design, hasDesign, stillFrame, variantOf, type Frame, type Variant } from './rig';
import { R, Q, TowerFx } from './fx';
import { glassFov } from './glass';
import { plotUi } from './ui';
import { vfxSettings } from '../fx/common';

export { design, Rig, stillFrame, variantOf } from './rig';
export { renderTowerIcon } from './icon';
export { plotUi, setPlotPreview, type PlotPreview } from './ui';

/** top of the foundation above def.height (path plots have only a sill) */
export const BASE_STD = 0.14, BASE_PATH = 0.045;
/** heading of the object's face: toward the default camera, with a little disorder; barricades follow the road */
export function plotYaw(ctx: Pick<ViewCtx, 'def'>, i: number): number { const p = ctx.def.plots[i]; if (p.kind === 'path') return p.rot ?? 0; const h = Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453; return ctx.def.camera.yaw * DEG + (h - Math.floor(h) - 0.5) * 0.3; }

/** A posed, finished model for menus and showcases. Add it to any scene of the engine; it holds still. */
export function buildTowerModel(type: TowerId, level = 1, branch: Branch = ''): THREE.Object3D { const r = new Rig(design(type, variantOf(level, branch))); r.d.anim(r, stillFrame(), null); r.update(); r.root.userData.rig = r; return r.root; }

// ---------------------------------------------------------------- building ahead of time
const queue: [TowerId, Variant][] = []; let idle = false;
const later = (f: () => void): void => { const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 120); };
function pump(): void { let q = queue.shift(); while (q && hasDesign(q[0], q[1])) q = queue.shift(); if (!q) { idle = false; return; } design(q[0], q[1]); later(pump); }
/** Model designs in idle moments so that building one never hitches. Safe to call from the menu; everything is cached for the session. */
export function prewarmTowers(types: readonly TowerId[] = TOWER_IDS, upto: Variant = 5): void { for (let v = 1; v <= upto; v++) for (const t of types) if (!hasDesign(t, v as Variant)) queue.push([t, v as Variant]); if (!idle && queue.length) { idle = true; later(pump); } }

// ---------------------------------------------------------------- one standing tower
const damp = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a: number): number => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), LINT = new THREE.Color('#d9dee4'), VOLT = new THREE.Color('#9fb0ff'), BURN = new THREE.Color('#ff8a30'), ZAP = new THREE.Color('#ffe9a8');

class TowerView {
  rig: Rig; f: Frame; light: LogicalLight | null = null; seen = 0; yaw: number; private v: Variant; private aim: number; private hp = 1; private chewT = -99; eventT = -99; private wealth = 0; earned = 0; private built: number; private zap = -9;
  constructor(private ctx: ViewCtx, private parent: THREE.Group, public t: Tower) {
    this.v = variantOf(t.level, t.branch); this.yaw = plotYaw(ctx, t.plot); this.rig = this.mount(); this.aim = wrap(t.aim - this.yaw); this.built = t.builtT; this.hp = t.hp / t.maxHp;
    this.f = stillFrame({ live: true, seed: (t.id * 1.618) % 7, targets: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }); this.f.spin = t.id * 3.7;
  }
  private mount(): Rig {
    const { t, ctx } = this, r = new Rig(design(t.type, this.v)); r.root.position.set(t.x, ctx.y(t.x, t.z) + (ctx.def.plots[t.plot].kind === 'path' ? BASE_PATH : BASE_STD), t.z); r.root.rotation.y = this.yaw; r.root.updateMatrixWorld(true); this.parent.add(r.root);
    if (this.light) ctx.engine.lights.remove(this.light); this.light = null; const L = r.d.light; if (L) { this.light = ctx.engine.lights.add({ x: t.x, y: r.root.position.y + 2, z: t.z, color: L.color, intensity: L.intensity, radius: L.radius, night: L.night, flicker: L.flicker, priority: 0.8 }); this.light.enabled = false; }
    return r;
  }
  /** returns the old rig when the design changed, so it can come apart while the new one is built */
  sync(t: Tower): Rig | null { this.t = t; const v = variantOf(t.level, t.branch); if (v === this.v) return null; const old = this.rig; this.v = v; this.rig = this.mount(); this.rig.upgrade = true; this.built = t.builtT; return old; }
  update(c: ViewCtx, fx: TowerFx, byId: Map<number, Enemy>, hover: number): void {
    const { t, rig: r, f } = this, dt = c.dt, now = c.now; this.seen = c.state.tick;
    const work = c.state.speed === 0 ? 0 : 1; f.t = c.engine.time; f.dt = dt; f.tower = t; f.night = c.engine.night; f.shot = Math.max(0, now - t.shotT); f.period = Math.max(0.05, t.period / Math.max(0.2, t.boost));
    f.dis = damp(f.dis, t.disabledT > 0 ? 1 : 0, t.disabledT > 0 ? 9 : 5, dt); if (f.dis < 0.002) f.dis = 0; f.boost = damp(f.boost, t.boost, 5, dt); f.ramp = damp(f.ramp, t.ramp, 10, dt); f.spin += dt * work * f.boost * (1 - f.dis);
    this.aim += wrap(t.aim - this.yaw - this.aim) * (1 - Math.exp(-16 * dt)); f.aim = wrap(this.aim); f.pitch = damp(f.pitch, t.pitch, 14, dt);
    const hp = t.hp / Math.max(1, t.maxHp); if (hp < this.hp - 1e-4 && now - this.chewT > 0.32) this.chewT = now; this.hp = hp; f.hp = damp(f.hp, hp, 12, dt); f.chew = now - this.chewT; f.event = now - this.eventT;
    this.wealth = 1 - Math.exp(-(t.invested * 0.6 + this.earned) / 320); f.wealth = damp(f.wealth, this.wealth, 2, dt);
    f.nt = 0; if (t.type === 'lens') for (const id of t.beams) { const e = byId.get(id); if (!e || f.nt >= 3) continue; const k = c.alpha, x = e.px + (e.x - e.px) * k, z = e.pz + (e.z - e.pz) * k; f.targets[f.nt++].set(x, c.y(x, z) + Math.max(0, e.alt) + 0.45 * e.scale, z); if (this.v === 5) break; }
    const age = now - this.built; r.age = age < 2.2 ? Math.max(0, age) : 99; const D = r.data; D.dis = f.dis; D.boost = clamp01((f.boost - 1) * 1.6); D.heat = f.ramp; D.swirl = f.spin; D.flash = damp(D.flash, 0, 7, dt); D.hurt = 0; D.charge = 0; D.hover = damp(D.hover, hover, 12, dt);
    r.resetPose(); r.d.anim(r, f, fx); r.update();
    const L = this.light; if (L) { L.enabled = r.age > 0.7; r.at(r.d.light!.anchor, L.pos); L.intensity = r.d.light!.intensity * (1 - 0.92 * f.dis) * (t.type === 'lens' ? 0.3 + f.ramp : 1); }
    if (r.age < 2) this.site(c, r); if (f.dis > 0.02) this.lint(fx, f, r);
    if (t.type === 'leyden' && t.shotT > this.zap) { this.zap = t.shotT; D.flash = 1; } if (t.type === 'leyden' && f.shot < 0.16) { r.at('ball', _p); c.engine.lights.flash(_p.x, _p.y, _p.z, VOLT, (vfxSettings.reduceFlashes ? 14 : 60) * (1 - f.shot / 0.16), 11); }
    if (t.type === 'lens' && f.nt && f.ramp > 0.05) { const q = f.targets[0]; c.engine.lights.flash(q.x, q.y + 0.4, q.z, BURN, 14 * f.ramp, 5, 1.2); }
  }
  /** dust from every part that lands, and from the last two hammer blows */
  private site(c: ViewCtx, r: Rig): void {
    const h = r.takeLanding(); if (h < 0) return; const p = r.root.position; c.vfx.burst({ x: p.x, y: p.y + Math.min(h, 1.2) * 0.6 + 0.1, z: p.z, count: h < 0.6 ? 12 : 5, speed: 2.2, up: 0.9, spread: 2, size: 0.8, life: 0.6, kind: 'dust' });
    if (h < 0.4 && !r.upgrade) c.vfx.burst({ x: p.x, y: p.y + 0.2, z: p.z, count: 5, speed: 2.6, up: 2.4, spread: 1.6, size: 0.7, kind: 'splinter' }); if (r.upgrade && h > 0.6) c.vfx.burst({ x: p.x, y: p.y + h * 0.7, z: p.z, count: 6, speed: 2.4, spread: 1.4, size: 0.8, life: 0.7, kind: 'star' });
  }
  /** a moth has been here: threads wound round the works, and the odd discouraged spark */
  private lint(fx: TowerFx, f: Frame, r: Rig): void {
    const o = r.root.position, h = r.d.height * 0.8, pin = this.t.type === 'pins', R0 = pin ? 1.5 : 1.0;
    for (let i = 0; i < 9; i++) { const s = f.seed + i * 2.4, a = s, b = s + 2.3 + 0.5 * Math.sin(i), y0 = 0.2 + h * ((i * 0.37) % 1), y1 = 0.2 + h * ((i * 0.37 + 0.45) % 1), sag = Math.sin(f.t * 1.2 + i) * 0.08, q = R0 * (0.95 - 0.35 * (y0 / h)), m = (a + b) / 2, w = R0 * 1.75; _p.set(o.x + Math.sin(a) * q, o.y + y0, o.z + Math.cos(a) * q); _q.set(o.x + Math.sin(b) * q, o.y + y1, o.z + Math.cos(b) * q); fx.ribbon(R.THREAD, _p, _q, { x: o.x + Math.sin(m) * w, y: o.y + (y0 + y1) / 2 - 0.25 + sag, z: o.z + Math.cos(m) * w }, 0.035, 0.035, LINT, 0.85 * f.dis, i, 0); }
    const u = (f.t * 1.7 + f.seed) % 1, k = Math.floor(f.t * 1.7 + f.seed); if (k % 3 === 0 && u < 0.4) for (let i = 0; i < 4; i++) { const a = i * 1.9 + k, q = u * 1.6; fx.sprite(Q.MOTE, { x: o.x + Math.sin(a) * q * 0.7, y: o.y + h * 0.62 + q * 0.7 - q * q * 1.6, z: o.z + Math.cos(a) * q * 0.7 }, 0.07, ZAP, (1 - u / 0.4) * 2 * f.dis, 0); }
  }
  dispose(): void { if (this.light) this.ctx.engine.lights.remove(this.light); this.light = null; }
}

export function createTowers(ctx: ViewCtx): ViewSystem {
  const group = new THREE.Group(); group.name = 'towers'; ctx.engine.scene.add(group); const fx = new TowerFx(); ctx.engine.scene.add(fx.group);
  const views = new Map<number, TowerView>(), falling: { r: Rig; t: number; k: number }[] = [], byId = new Map<number, Enemy>(), soldiers = new Set<number>(); let anyLens = false, first = true;
  const kit = ctx.state.unlocked?.length ? ctx.state.unlocked : TOWER_IDS; for (const t of kit) design(t, 1); for (const t of ctx.state.towers) design(t.type, variantOf(t.level, t.branch)); prewarmTowers(kit);
  const spare: Rig[] = [];   // one with glass wears every shader a tower can need
  const collapse = (r: Rig, k = 1): void => { r.fall = 0; r.age = 99; falling.push({ r, t: 0, k }); };
  const hoverOf = (c: ViewCtx, plot: number): number => { let h = plotUi.hover === plot || plotUi.preview?.plot === plot || plotUi.preview2?.plot === plot ? 1 : 0; for (const s of c.localSlots) if (c.state.heroes[s]?.nearPlot === plot) h = Math.max(h, 0.55); return h; };
  return {
    update(c) {
      glassFov(c.engine.camera); fx.begin(); if (anyLens) { byId.clear(); for (const e of c.state.enemies) byId.set(e.id, e); } anyLens = false;
      for (const s of c.state.soldiers) if (s.owner >= 100 && !soldiers.has(s.id)) { soldiers.add(s.id); const v = views.get(s.owner - 100); if (v && !first) v.eventT = c.now; } if (soldiers.size > 400) { soldiers.clear(); for (const s of c.state.soldiers) soldiers.add(s.id); }
      for (const t of c.state.towers) { let v = views.get(t.id); if (!v) views.set(t.id, (v = new TowerView(c, group, t))); else { const old = v.sync(t); if (old) collapse(old, 1.7); } if (t.type === 'lens') anyLens = true; v.update(c, fx, byId, hoverOf(c, t.plot)); }
      for (const [id, v] of views) if (v.seen !== c.state.tick) { views.delete(id); v.dispose(); collapse(v.rig); const p = v.rig.root.position; c.vfx.burst({ x: p.x, y: p.y + 0.5, z: p.z, count: 22, speed: 3, up: 1.6, spread: 2.2, kind: 'dust' }); if (v.t.hp <= 0) c.vfx.burst({ x: p.x, y: p.y + 0.6, z: p.z, count: 18, speed: 4, up: 3, spread: 2.4, kind: 'splinter' }); }
      for (let i = falling.length - 1; i >= 0; i--) { const q = falling[i]; q.t += c.dt * q.k; if (q.t > 0.68) { q.r.dispose(); falling.splice(i, 1); continue; } q.r.fall = q.t; q.r.resetPose(); q.r.update(); }
      fx.end(); first = false;
    },
    onEvent(e) { if (e.e === 'income') { const v = views.get(e.tower); if (v) { v.eventT = ctx.now; v.earned += e.value; v.rig.data.flash = 0.8; } } else if (e.e === 'upgrade') for (const v of views.values()) if (v.t.plot === e.plot) v.rig.data.flash = 1; },
    warm() { for (const t of [...kit, 'globe' as const]) { const d = design(t, 1); if (!d.glass) continue; const r = new Rig(d); r.update(); r.root.updateMatrixWorld(true); spare.push(r); break; } return spare.map((r) => r.root); },
    dispose() { for (const r of spare) r.dispose(); for (const v of views.values()) { v.dispose(); v.rig.dispose(); } for (const q of falling) q.r.dispose(); views.clear(); fx.dispose(); group.removeFromParent(); fx.group.removeFromParent(); queue.length = 0; },
  };
}
