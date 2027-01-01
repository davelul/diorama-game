/**
 * Contraptions. `createTowers` drives one rig per standing tower, and what the Lamp wears (lamp.ts); `buildTowerModel` hands the same models to menus.
 * Cost per tower: 1 opaque draw + 1 shadow draw + (glass towers) 1 refract draw. All beams, smoke, sparks, notes: 2 instanced draws in total.
 */
import * as THREE from 'three';
import { DEG, clamp01 } from '@/core/math';
import type { LogicalLight } from '@/render/lights';
import type { Branch, Enemy, JamKind, Tower, TowerId } from '@/sim/types';
import { towersBuilt } from '@/content/towers';
import type { ViewCtx, ViewSystem } from '../types';
import { BUILD_T, FOLD_T, Rig, WRECK_T, design, finish, hasDesign, stillFrame, variantOf, type Frame, type Variant } from './rig';
import { R, Q, TowerFx } from './fx';
import { glassFov, glassS } from './glass';
import { Make } from './make';
import { snow } from './paint';
import { LampView, lampDesign } from './lamp';
import { plotUi } from './ui';
import { vfxSettings } from '../fx/common';

export { design, Rig, stillFrame, variantOf } from './rig';
export { plotUi, setPlotPreview, type PlotPreview } from './ui';

/** top of the foundation above def.height (path plots have only a sill) */
export const BASE_STD = 0.06, BASE_PATH = 0.03;
/** heading of the object's face: toward the default camera, with a little disorder; barricades follow the road */
export function plotYaw(ctx: Pick<ViewCtx, 'def'>, i: number): number { const p = ctx.def.plots[i]; if (p.kind === 'path') return p.rot ?? 0; const h = Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453; return ctx.def.camera.yaw * DEG + (h - Math.floor(h) - 0.5) * 0.3; }

/** A posed, finished model for menus and showcases. Add it to any scene of the engine; it holds still. */
export function buildTowerModel(type: TowerId, level = 1, branch: Branch = ''): THREE.Object3D { const r = new Rig(design(type, variantOf(level, branch))); r.d.anim(r, stillFrame(), null); r.update(); r.root.userData.rig = r; return r.root; }

// ---------------------------------------------------------------- building ahead of time
const queue: [TowerId, Variant][] = []; let idle = false;
const later = (f: () => void): void => { const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 120); };
function pump(): void { let q = queue.shift(); while (q && hasDesign(q[0], q[1])) q = queue.shift(); if (!q) { idle = false; return; } design(q[0], q[1]); later(pump); }
/** Model designs in idle moments so that building one never hitches. Safe to call from the menu; everything is cached for the session. */
export function prewarmTowers(types: readonly TowerId[] = towersBuilt(), upto: Variant = 5): void { for (let v = 1; v <= upto; v++) for (const t of types) if (!hasDesign(t, v as Variant)) queue.push([t, v as Variant]); if (!idle && queue.length) { idle = true; later(pump); } }

// ---------------------------------------------------------------- one standing tower
const damp = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a: number): number => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _c = new THREE.Vector3(), SILK = new THREE.Color('#f4f8ff'), GLUE = new THREE.Color('#ffb52e'), DUST = new THREE.Color('#e2cfa8'), STARS = new THREE.Color('#ffd84a'), VENOM = new THREE.Color('#c8f04a'), WARM = new THREE.Color('#ffd45a'), VOLT = new THREE.Color('#9fb0ff'), BURN = new THREE.Color('#ff8a30');
const SNOW = snow(), PANE = glassS('#9fe8ff');
const JAM: Record<JamKind, number> = { '': 0, glue: 1, web: 2, sting: 3, dust: 4, knock: 5, rime: 3 };
/** seconds a tower holds its breath before it changes shape */
const HUSH = 0.13;

class TowerView {
  rig: Rig; f: Frame; light: LogicalLight | null = null; seen = 0; yaw: number; private v: Variant; private aim: number; private hp = 1; private chewT = -99; eventT = -99; private wealth = 0; earned = 0; private built: number; private zap = -9; private jam: JamKind = ''; private lean = 0; private next: Variant | null = null; private hush = 0; private sun = 0;
  constructor(private ctx: ViewCtx, private parent: THREE.Group, public t: Tower) {
    this.v = variantOf(t.level, t.branch); this.yaw = plotYaw(ctx, t.plot); this.rig = this.mount(); this.aim = wrap(t.aim - this.yaw); this.built = t.builtT; this.hp = t.hp / t.maxHp;
    this.f = stillFrame({ live: true, seed: (t.id * 1.618) % 7, targets: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }); this.f.spin = t.id * 3.7;
  }
  private mount(): Rig {
    const { t, ctx } = this, r = new Rig(design(t.type, this.v)); r.root.position.set(t.x, ctx.y(t.x, t.z) + (ctx.def.plots[t.plot].kind === 'path' ? BASE_PATH : BASE_STD), t.z); r.root.rotation.y = this.yaw; r.root.updateMatrixWorld(true); this.parent.add(r.root);
    if (this.light) ctx.engine.lights.remove(this.light); this.light = null; const L = r.d.light; if (L) { this.light = ctx.engine.lights.add({ x: t.x, y: r.root.position.y + 2, z: t.z, color: L.color, intensity: L.intensity, radius: L.radius, night: L.night, flicker: L.flicker, priority: 0.8 }); this.light.enabled = false; }
    return r;
  }
  /** a new shape is due: crouch first, then burst out of the old one */
  sync(t: Tower, dt: number): void {
    this.t = t; const v = variantOf(t.level, t.branch); if (v !== this.v && this.next !== v) { this.next = v; this.hush = 0; } if (this.next === null) return; this.hush += dt; if (this.hush < HUSH && dt > 0) { this.rig.crouch = this.hush / HUSH; return; }
    this.rig.dispose(); this.v = this.next; this.next = null; this.rig = this.mount(); this.rig.upgrade = true; this.rig.data.flash = 1; this.built = this.ctx.now;
  }
  update(c: ViewCtx, fx: TowerFx, byId: Map<number, Enemy>, hover: number): void {
    const { t, rig: r, f } = this, dt = c.dt, now = c.now, D = r.data; this.seen = c.state.tick;
    const work = c.state.speed === 0 ? 0 : 1; f.t = c.engine.time; f.dt = dt; f.tower = t; f.night = c.engine.night; f.shot = Math.max(0, now - t.shotT); f.period = Math.max(0.05, t.period / Math.max(0.2, t.boost));
    if (t.jam) this.jam = t.jam; const stuck = t.disabledT > 0; f.dis = damp(f.dis, stuck ? 1 : 0, stuck ? 14 : 9, dt); if (f.dis < 0.002) f.dis = 0; f.boost = damp(f.boost, t.boost, 5, dt); f.ramp = damp(f.ramp, t.ramp, 10, dt); f.spin += dt * work * f.boost * (1 - f.dis); f.heat += dt * work * f.ramp; if (f.shot < 1.6) f.whirl += dt * work * 5 * Math.exp(-5 * f.shot); if (now - this.eventT < 1.6) f.whirl += dt * work * 5 * Math.exp(-5 * (now - this.eventT));
    // the breath before the shot: only with somebody to shoot at, and never longer than a third of the pause
    { const lead = Math.min(0.24, f.period * 0.34), u = f.period - f.shot, a = t.period > 0.05 && t.targetId && !stuck && f.shot < f.period + 0.4 ? clamp01(1 - u / lead) : 0; f.ant = a > f.ant ? a : damp(f.ant, a, f.shot < 0.05 ? 60 : 12, dt); }
    this.aim += wrap(t.aim - this.yaw - this.aim) * (1 - Math.exp(-16 * dt)); f.aim = wrap(this.aim); f.pitch = damp(f.pitch, t.pitch, 14, dt);
    const hp = t.hp / Math.max(1, t.maxHp); if (hp < this.hp - 1e-4 && now - this.chewT > 0.32) this.chewT = now; this.hp = hp; f.hp = damp(f.hp, hp, 12, dt); f.chew = now - this.chewT; f.event = now - this.eventT;
    this.wealth = 1 - Math.exp(-(t.invested * 0.6 + this.earned) / 320); f.wealth = damp(f.wealth, this.wealth, 2, dt);
    f.nt = 0; if (t.type === 'lens') for (const id of t.beams) { const e = byId.get(id); if (!e || f.nt >= 3) continue; const k = c.alpha, x = e.px + (e.x - e.px) * k, z = e.pz + (e.z - e.pz) * k; f.targets[f.nt++].set(x, c.y(x, z) + Math.max(0, e.alt) + 0.45 * e.scale, z); if (this.v === 5) break; }
    // a burning glass within reach of an improved Lamp drinks its light at any hour: a wheel of rays stands behind the eye
    if (t.type === 'lens') { const L = c.state.lamp, l = c.def.lamp, lit = !!L && L.r > 0 && Math.hypot(t.x - l.x, t.z - l.z) <= L.r; this.sun = damp(this.sun, lit ? 1 : 0, 4, dt); if (lit) f.night *= 1 - this.sun; if (this.sun > 0.02 && r.age > 0.8) { r.at('eye', _p); fx.sprite(Q.HALO, _p, 1.7 * this.sun, WARM, 0.55 * (1 - f.dis), 12, f.t * 0.2, -0.9); } }
    const age = now - this.built; r.age = age < BUILD_T + 0.1 ? Math.max(0, age) : 99; D.dis = f.dis; D.kind = JAM[this.jam]; D.boost = clamp01((f.boost - 1) * 1.6); D.heat = f.ramp; D.swirl = f.spin; D.flash = damp(D.flash, 0, 9, dt); D.charge = t.type === 'leyden' ? (f.shot < 0.25 ? 1 - f.shot * 2 : clamp01(f.shot / f.period) * 0.55 + f.ant * 0.45) * (1 - f.dis) : 0; D.hover = damp(D.hover, hover, 12, dt);
    this.lean = damp(this.lean, stuck && this.jam === 'knock' ? 0.24 : 0, stuck ? 18 : 7, dt); r.lean = this.lean < 0.002 ? 0 : this.lean * (1 + 0.1 * Math.sin(f.t * 2.6)); r.leanDir = f.seed * 2.4 - this.yaw; r.shake = f.dis > 0.02 && this.jam === 'glue' ? 0.035 * Math.sin(f.t * 23) * Math.max(0, Math.sin(f.t * 1.9)) * f.dis : 0;
    r.resetPose(); r.d.anim(r, f, fx); r.update();
    const L = this.light; if (L) { L.enabled = r.age > 0.7; r.at(r.d.light!.anchor, L.pos); L.intensity = r.d.light!.intensity * (1 - 0.92 * f.dis) * (t.type === 'lens' ? 0.3 + f.ramp : 1); }
    if (r.age < BUILD_T) this.site(c, r); if (f.dis > 0.02) this.held(fx, f, r); if (D.boost > 0.05 && f.dis < 0.5) this.lifted(fx, f, r, D.boost);
    if (t.type === 'leyden' && t.shotT > this.zap) { this.zap = t.shotT; D.flash = 0.7; } if (t.type === 'leyden' && f.shot < 0.16) { r.at('ball', _p); c.engine.lights.flash(_p.x, _p.y, _p.z, VOLT, (vfxSettings.reduceFlashes ? 14 : 60) * (1 - f.shot / 0.16), 11); }
    if (t.type === 'lens' && f.nt && f.ramp > 0.05) { const q = f.targets[0]; c.engine.lights.flash(q.x, q.y + 0.4, q.z, BURN, 14 * f.ramp, 5, 1.2); }
  }
  /** dust under every part that lands */
  private site(c: ViewCtx, r: Rig): void { const h = r.takeLanding(); if (h < 0 || h > 1.6) return; const p = r.root.position; c.vfx.burst({ x: p.x, y: p.y + 0.1, z: p.z, count: r.upgrade ? 16 : 7, speed: r.upgrade ? 3.4 : 2.2, up: 0.6, spread: 2.4, size: 0.75, life: 0.5, kind: 'dust' }); }
  /** out of action: what holds it is drawn on it for as long as it lasts, each kind in its own shape and colour */
  private held(fx: TowerFx, f: Frame, r: Rig): void {
    const o = r.root.position, h = r.d.height, pin = this.t.type === 'pins', W = pin ? 1.5 : 1.05, d = f.dis, tk = Math.floor(f.t * 8);
    const ring = (a: number, q: number, y: number, v: THREE.Vector3): THREE.Vector3 => v.set(o.x + Math.sin(a) * q, o.y + y, o.z + Math.cos(a) * q);
    if (this.jam === 'web' || this.jam === '') { for (let i = 0; i < 8; i++) { const a = f.seed + i * 2.4, b = a + 2.1 + 0.5 * Math.sin(i), y0 = 0.15 + h * 0.8 * ((i * 0.37) % 1), y1 = 0.15 + h * 0.8 * ((i * 0.37 + 0.45) % 1), m = (a + b) / 2; ring(a, W, y0, _p); ring(b, W, y1, _q); ring(m, W * 1.75, (y0 + y1) / 2 - 0.2 + Math.sin(f.t * 1.2 + i) * 0.05, _c); fx.ribbon(R.THREAD, _p, _q, _c, 0.045, 0.045, SILK, 0.95 * d, i, 0); } for (let i = 0; i < 3; i++) { ring(f.seed + i * 2.1, W * 0.9, h * (0.25 + i * 0.22), _p); fx.sprite(Q.WEB, _p, 0.86 * d, SILK, 1, i * 0.3, 0, 0.6); } }
    else if (this.jam === 'glue') { for (let i = 0; i < 7; i++) { const a = f.seed + i * 0.9, y = h * (0.35 + 0.3 * ((i * 0.618) % 1)), q = W * 0.92, dr = 0.5 + 0.35 * ((i * 0.37) % 1), u = (f.t * 0.35 + i * 0.29) % 1; ring(a, q, y, _p); ring(a + 0.1, q * 1.12, y - dr * d, _q); fx.ribbon(R.THREAD, _p, _q, null, 0.17, 0.05, GLUE, d, i, 0); ring(a + 0.1, q * 1.12, y - dr * d - Math.max(0, u - 0.6) * 1.8, _q); fx.sprite(Q.MOTE, _q, 0.12 * d, GLUE, 1, 0, 0, 0.1); } ring(0, 0, 0.06, _p); fx.sprite(Q.BLOB, _p, (W + 0.65) * d, GLUE, 0.95, f.seed, f.seed); }
    else if (this.jam === 'dust') { for (let i = 0; i < 6; i++) { const u = (f.t * 0.32 + i / 6) % 1, a = f.seed + i * 1.05 + u * 0.7; ring(a, W * (0.75 + u * 0.5), h * 0.15 + u * h * 0.55, _p); fx.sprite(Q.PUFF, _p, (0.34 + 0.4 * u) * d, DUST, (1 - u) * 1.1, i * 0.17, a, 0.3); } }
    if (this.jam === 'sting' || this.jam === 'knock') { const venom = this.jam === 'sting'; for (let i = 0; i < 4; i++) { const a = f.t * 3.4 + (i / 4) * 6.283; ring(a, 0.75, h + 0.35 + 0.1 * Math.sin(a * 2), _p); fx.sprite(Q.STAR, _p, 0.24 * d, i % 2 || !venom ? STARS : VENOM, 1, 0, a * 0.7, 0.3); } if (venom) { ring(0, 0, h * 0.62, _p); fx.sprite(Q.SWIRL, _p, 0.62 * d, VENOM, 0.95, 0, 0, 1.3); } }
    // strain: little marks of effort, more of them the longer it lasts
    if (tk % 3 === 0) for (let i = 0; i < 2; i++) { ring(tk * 1.7 + i * 2.6, W * 0.9, h * 0.75, _p); fx.sprite(Q.SPARK, _p, 0.26 * d, STARS, 0.9, 0, tk, 0.6); }
  }
  /** helped along: warm arrows of light run up both sides */
  private lifted(fx: TowerFx, f: Frame, r: Rig, k: number): void { const o = r.root.position, h = r.d.height, n = 3; for (let i = 0; i < n; i++) { const u = (f.t * 0.7 + i / n + f.seed) % 1, a = f.seed + i * 2.1 + Math.floor(f.t * 0.7 + i / n + f.seed) * 1.7, s = Math.sin(u * Math.PI); _p.set(o.x + Math.sin(a) * 1.15, o.y + 0.3 + u * h * 0.9, o.z + Math.cos(a) * 1.15); _q.copy(_p); _q.y += 0.55; fx.ribbon(R.BEAM, _p, _q, null, 0.055 * s, 0.012, WARM, 0.9, i); } }
  dispose(): void { if (this.light) this.ctx.engine.lights.remove(this.light); this.light = null; }
}

export function createTowers(ctx: ViewCtx): ViewSystem {
  const group = new THREE.Group(); group.name = 'towers'; ctx.engine.scene.add(group); const fx = new TowerFx(), lamp = new LampView(group); ctx.engine.scene.add(fx.group);
  const views = new Map<number, TowerView>(), leaving: Rig[] = [], byId = new Map<number, Enemy>(), soldiers = new Set<number>(); let anyLens = false, first = true;
  const kit = ctx.state.unlocked?.length ? ctx.state.unlocked : towersBuilt(); for (const t of kit) design(t, 1); for (const t of ctx.state.towers) design(t.type, variantOf(t.level, t.branch)); prewarmTowers(kit); for (let i = 1; i < 4; i++) lampDesign(i);
  const spare: Rig[] = [];   // one with glass wears every shader a tower can need
  const hoverOf = (c: ViewCtx, plot: number): number => { let h = plotUi.hover === plot || plotUi.preview?.plot === plot || plotUi.preview2?.plot === plot ? 1 : 0; for (const s of c.localSlots) if (c.state.heroes[s]?.nearPlot === plot) h = Math.max(h, 0.55); return h; };
  return {
    update(c) {
      glassFov(c.engine.camera); fx.begin(); if (anyLens) { byId.clear(); for (const e of c.state.enemies) byId.set(e.id, e); } anyLens = false;
      for (const s of c.state.soldiers) if (s.owner >= 100 && !soldiers.has(s.id)) { soldiers.add(s.id); const v = views.get(s.owner - 100); if (v && !first) v.eventT = c.now; } if (soldiers.size > 400) { soldiers.clear(); for (const s of c.state.soldiers) soldiers.add(s.id); }
      for (const t of c.state.towers) { let v = views.get(t.id); if (!v) views.set(t.id, (v = new TowerView(c, group, t))); else v.sync(t, c.dt); if (t.type === 'lens') anyLens = true; v.update(c, fx, byId, hoverOf(c, t.plot)); }
      // gone: sold ones fold themselves up, chewed ones fly apart
      for (const [id, v] of views) if (v.seen !== c.state.tick) { views.delete(id); v.dispose(); const r = v.rig; r.gone = 0; r.wreck = v.t.hp <= 0; r.age = 99; r.crouch = 0; leaving.push(r); }
      for (let i = leaving.length - 1; i >= 0; i--) { const r = leaving[i]; r.gone += c.dt; if (r.gone > (r.wreck ? WRECK_T : FOLD_T)) { r.dispose(); leaving.splice(i, 1); continue; } r.resetPose(); r.update(); }
      lamp.update(c, fx); fx.end(); first = false;
    },
    onEvent(e) { if (e.e === 'income') { const v = views.get(e.tower); if (v) { v.eventT = ctx.now; v.earned += e.value; v.rig.data.flash = 0.6; } } else if (e.e === 'free') { const v = views.get(e.tower); if (v) v.rig.data.flash = 0.8; } else if (e.e === 'lampup') lamp.lampup(); else if (e.e === 'flare') lamp.flared(); },
    // the Hearth's gold, and a pebble with a skinned piece of glass: Glass Ice may be built in the middle of a fight, and its shader must not be born there
    warm() { const b = new Make('warm'); b.ball(SNOW, 0.1); b.part('g', [0, 0.2, 0], () => b.glass(() => b.ball(PANE, 0.1))); return [lampDesign(3), finish(b, 'warm', 'globe', 5, () => {})].map((d) => { const r = new Rig(d, false); r.update(); r.root.updateMatrixWorld(true); spare.push(r); return r.root; }); },
    dispose() { for (const r of spare) r.dispose(); for (const v of views.values()) { v.dispose(); v.rig.dispose(); } for (const r of leaving) r.dispose(); views.clear(); lamp.dispose(); fx.dispose(); group.removeFromParent(); fx.group.removeFromParent(); queue.length = 0; },
  };
}

