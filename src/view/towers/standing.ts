/** One standing tower: which body it has on, what that body is told every frame (`Frame` in rig.ts), its light, what holds it back or helps it along, and its two great hours: being woken, and the blow of an awakened one. */
import * as THREE from 'three';
import { DEG, clamp01 } from '@/core/math';
import { PLAYER_COLORS } from '@/core/palette';
import { inGold } from '@/content/towers/def';
import type { LogicalLight } from '@/render/lights';
import type { Enemy, JamKind, SimEvent, Tower, TowerId, Zone } from '@/sim/types';
import type { ViewCtx } from '../types';
import { vfxSettings } from '../fx/common';
import { nearest, soon } from './ahead';
import { Nest } from './flight';
import { Q, R, type TowerFx } from './fx';
import { BUILD_T, Rig, design, hasDesign, stillFrame, variantOf, type Frame, type Variant } from './rig';
import { plotUi, type PlotAct } from './ui';
import { BLOOM, SILENCE, bloom, gather, struck } from './wake';

/** top of the foundation above def.height (path plots have only a sill) */
export const BASE_STD = 0.06, BASE_PATH = 0.03;
/** heading of the object's face: toward the default camera, with a little disorder; barricades follow the road */
export function plotYaw(ctx: Pick<ViewCtx, 'def'>, i: number): number { const p = ctx.def.plots[i]; if (p.kind === 'path') return p.rot ?? 0; const h = Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453; return ctx.def.camera.yaw * DEG + (h - Math.floor(h) - 0.5) * 0.3; }

/** what a tower wants to know about the whole board, gathered once a frame by whoever drives them all */
export interface Board { enemies: ReadonlyMap<number, Enemy>; /** dragons in the air */ drakes: readonly Zone[]; /** towers whose champion is out on the road: 100 + id */ out: ReadonlySet<number>; /** everybody who stands, for lines between neighbours */ all: readonly Tower[]; /** where the top of a tower is, world */ top(id: number, v: THREE.Vector3): boolean }

const damp = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a: number): number => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const C = (h: string): THREE.Color => new THREE.Color(h);
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _c = new THREE.Vector3(), SILK = C('#f4f8ff'), GLUE = C('#ffb52e'), DUST = C('#e2cfa8'), STARS = C('#ffd84a'), VENOM = C('#c8f04a'), WARM = C('#ffd45a'), VOLT = C('#9fb0ff'), BURN = C('#ff8a30'), WHITE = C('#ffffff'), LAMP = C('#ffc46a'), OWNER = PLAYER_COLORS.map((c) => parseInt(c.slice(1), 16));
const JAM: Record<JamKind, number> = { '': 0, glue: 1, web: 2, sting: 3, dust: 4, knock: 5, rime: 3 };
/** seconds a tower holds its breath before it changes shape */
const HUSH = 0.13;
/** Whose `Tower.ramp` is not a warmth but a number somebody keeps there: it must not be smoothed, or it would count through everything in between. What of it glows: × this */
const TALLY: Partial<Record<TowerId, number>> = { orrery: 0, souls: 1 / 8, runes: 1 / 8, portal: 1, moneybox: 1 };
/** who gains nothing from a neighbour: pylons leave thorns and each other alone (sim/towers/pylon.ts), and these do not keep time with a bell (sim/towers/musicbox.ts) */
export const DEAF: Partial<Record<TowerId, ReadonlySet<TowerId>>> = { pylon: new Set<TowerId>(['pins', 'pylon']), musicbox: new Set<TowerId>(['pins', 'moneybox', 'musicbox', 'pylon', 'moonwell']) };
/** the colour of a tower's own light, strong and pale: that is what it wakes and strikes in */
const tints = new Map<string, [THREE.Color, THREE.Color]>();
const tintOf = (r: Rig): [THREE.Color, THREE.Color] => { const k = r.d.light?.color ?? ''; let t = tints.get(k); if (!t) { const c = k ? C(k) : LAMP.clone(); tints.set(k, (t = [c, c.clone().lerp(WHITE, 0.6)])); } return t; };

export class TowerView {
  rig: Rig; f: Frame; light: LogicalLight | null = null; seen = 0; readonly yaw: number; private v: Variant; private aim: number; private hp = 1; private chewT = -99; eventT = -99; private wealth = 0; earned = 0; private built: number; private zap = -9; private jam: JamKind = ''; private lean = 0; private next: Variant | null = null; private hush = 0; private sun = 0;
  /** the great moment: when the wind-up began and how long it takes; when the last awakening was seen */ private windT = -99; private windFor = 0; private upT = -99; private act: PlotAct | null = null; private nest: Nest | null = null; /** portal: where it has put somebody down, and when */ private put = new THREE.Vector3(); private putT = -99; private links: THREE.Vector3[] = []; private linked: number[] = []; private linkN = -1; private road: number | null = null;
  constructor(private ctx: ViewCtx, private parent: THREE.Group, public t: Tower) {
    this.v = variantOf(t.level, t.branch); if (!hasDesign(t.type, this.v)) this.v = nearest(t.type, this.v) ?? this.v; this.yaw = plotYaw(ctx, t.plot); this.rig = this.mount(); this.aim = wrap(t.aim - this.yaw); this.built = t.builtT; this.hp = t.hp / t.maxHp;
    this.f = stillFrame({ live: true, seed: (t.id * 1.618) % 7, targets: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }); this.f.spin = t.id * 3.7; if (t.type === 'roost') this.nest = new Nest(t);
  }
  private mount(): Rig {
    const { t, ctx } = this, r = new Rig(design(t.type, this.v)); r.root.position.set(t.x, ctx.y(t.x, t.z) + (ctx.def.plots[t.plot].kind === 'path' ? BASE_PATH : BASE_STD), t.z); r.root.rotation.y = this.yaw; r.root.updateMatrixWorld(true); this.parent.add(r.root);
    if (this.light) ctx.engine.lights.remove(this.light); this.light = null; const L = r.d.light; if (L) { this.light = ctx.engine.lights.add({ x: t.x, y: r.root.position.y + 2, z: t.z, color: L.color, intensity: L.intensity, radius: L.radius, night: L.night, flicker: L.flicker, priority: 0.8 }); this.light.enabled = false; }
    return r;
  }
  /** a new shape is due: crouch first, then burst out of the old one. One that wakes holds its breath for longer, and everything round it too */
  sync(t: Tower, dt: number): void {
    this.t = t; const v = variantOf(t.level, t.branch); if (v === this.v) { this.next = null; this.rig.crouch = this.rig.data.hush = 0; return; } if (this.next !== v) { this.next = v; this.hush = 0; }
    const great = v > 5, there = soon(t.type, v), long = great ? SILENCE : HUSH; if (!great && !there) return; this.hush += dt; if (dt > 0 && (this.hush < long || !there)) { const u = Math.min(1, this.hush / long); this.rig.crouch = great ? 0.55 * clamp01((u - 0.82) / 0.18) : u; this.rig.data.hush = great ? clamp01(u * 3) : 0; return; }
    if (!there) return; this.rig.dispose(); this.v = v; this.next = null; this.rig = this.mount(); this.rig.upgrade = true; this.rig.data.flash = 1; this.built = this.ctx.now; if (great) this.upT = this.ctx.now;
  }
  /** something happened to it */
  told(e: SimEvent, now: number): void {
    if (e.e === 'wake') { this.windT = now; this.windFor = Math.max(0.05, e.t); } else if (e.e === 'income') { this.eventT = now; this.earned += e.value; this.rig.data.flash = 0.6; } else if (e.e === 'free') this.rig.data.flash = 0.8; else if (e.e === 'tower' && e.k === 'port') { this.put.set(e.x2, this.ctx.y(e.x2, e.z2) + 0.4, e.z2); this.putT = now; }
  }
  update(c: ViewCtx, fx: TowerFx, B: Board, hover: number): void {
    const { t, rig: r, f } = this, dt = c.dt, now = c.now, D = r.data, tally = TALLY[t.type]; this.seen = c.state.tick;
    const work = c.state.speed === 0 ? 0 : 1; f.t = c.engine.time; f.dt = dt; f.tower = t; f.night = c.engine.night; f.shot = Math.max(0, now - t.shotT); f.period = Math.max(0.05, t.period / Math.max(0.2, t.boost));
    if (t.jam) this.jam = t.jam; const stuck = t.disabledT > 0; f.dis = damp(f.dis, stuck ? 1 : 0, stuck ? 14 : 9, dt); if (f.dis < 0.002) f.dis = 0; f.boost = damp(f.boost, t.boost, 5, dt); f.ramp = tally === undefined ? damp(f.ramp, t.ramp, 10, dt) : t.ramp; const heat = tally === undefined ? f.ramp : clamp01(f.ramp * tally); f.spin += dt * work * f.boost * (1 - f.dis); f.heat += dt * work * heat; if (f.shot < 1.6) f.whirl += dt * work * 5 * Math.exp(-5 * f.shot); if (now - this.eventT < 1.6) f.whirl += dt * work * 5 * Math.exp(-5 * (now - this.eventT));
    // the breath before the shot: only with somebody to shoot at, and never longer than a third of the pause
    { const lead = Math.min(0.24, f.period * 0.34), u = f.period - f.shot, a = t.period > 0.05 && t.targetId && !stuck && f.shot < f.period + 0.4 ? clamp01(1 - u / lead) : 0; f.ant = a > f.ant ? a : damp(f.ant, a, f.shot < 0.05 ? 60 : 12, dt); }
    this.aim += wrap(t.aim - this.yaw - this.aim) * (1 - Math.exp(-16 * dt)); f.aim = wrap(this.aim); f.pitch = damp(f.pitch, t.pitch, 14, dt);
    const hp = t.hp / Math.max(1, t.maxHp); if (hp < this.hp - 1e-4 && now - this.chewT > 0.32) this.chewT = now; this.hp = hp; f.hp = damp(f.hp, hp, 12, dt); f.chew = now - this.chewT; f.event = now - this.eventT;
    this.wealth = 1 - Math.exp(-(t.invested * 0.6 + this.earned) / 320); f.wealth = damp(f.wealth, this.wealth, 2, dt);
    // whose it is, how far they have come in this kind, and what it is set to
    const who = t.by >= 0 ? c.state.heroes[t.by] : undefined, own = who ? OWNER[(who.color ?? 0) % OWNER.length] : 0; f.gold = inGold(t.craft ?? 0); if (own) f.color = own; D.owner = own; D.gold = damp(D.gold, f.gold ? 1 : 0, 4, dt); f.lent = D.lent = t.lent ?? 0; f.mode = t.mode ?? 0;
    // the great moment: everything in the body runs by these three, and the ring on the plot too (plots.ts)
    const g = now - this.windT - this.windFor, great = t.level >= 5; f.waking = g < 0 ? Math.min(1, -g / this.windFor) : 0; f.woke = f.acted = g < 0 ? 99 : Math.min(99, g); f.act = g < 0 ? 1 : clamp01(t.act ?? 0); const [tint, pale] = tintOf(r);
    if (great) { const A = (this.act ??= { k: 0, wind: 0, hit: 99, c: tint }); A.k = f.act; A.wind = g < 0 ? 1 + g / this.windFor : 0; A.hit = f.woke; A.c = tint; plotUi.act.set(t.plot, A); } else if (this.act) { plotUi.act.delete(t.plot); this.act = null; }
    if (g >= 0 && g - dt < 0 && dt > 0) D.flash = Math.max(D.flash, 0.75);
    this.aims(c, B); if (t.type === 'toybox') { f.road = this.road ??= wrap(roadFrom(c.def, t.x, t.z, this.yaw) - this.yaw); f.home = B.out.has(100 + t.id) ? 0 : 1; }
    // a burning glass within reach of an improved Lamp drinks its light at any hour: a wheel of rays stands behind the eye
    if (t.type === 'lens') { const L = c.state.lamp, l = c.def.lamp, lit = !!L && L.r > 0 && Math.hypot(t.x - l.x, t.z - l.z) <= L.r; this.sun = damp(this.sun, lit ? 1 : 0, 4, dt); if (lit) f.night *= 1 - this.sun; if (this.sun > 0.02 && r.age > 0.8) { r.at('eye', _p); fx.sprite(Q.HALO, _p, 1.7 * this.sun, WARM, 0.55 * (1 - f.dis), 12, f.t * 0.2, -0.9); } }
    const age = now - this.built; r.age = age < BUILD_T + 0.1 ? Math.max(0, age) : 99; D.dis = f.dis; D.kind = JAM[this.jam]; D.boost = clamp01((f.boost - 1) * 1.6); D.heat = heat; D.swirl = f.spin; D.flash = damp(D.flash, 0, 9, dt); D.charge = t.type === 'leyden' ? (f.shot < 0.25 ? 1 - f.shot * 2 : clamp01(f.shot / f.period) * 0.55 + f.ant * 0.45) * (1 - f.dis) : 0; D.hover = damp(D.hover, hover, 12, dt);
    this.lean = damp(this.lean, stuck && this.jam === 'knock' ? 0.24 : 0, stuck ? 18 : 7, dt); r.lean = this.lean < 0.002 ? 0 : this.lean * (1 + 0.1 * Math.sin(f.t * 2.6)); r.leanDir = f.seed * 2.4 - this.yaw; r.shake = f.dis > 0.02 && this.jam === 'glue' ? 0.035 * Math.sin(f.t * 23) * Math.max(0, Math.sin(f.t * 1.9)) * f.dis : 0;
    const shot = f.shot; if (this.nest) f.shot = this.nest.since(now); r.resetPose(); r.d.anim(r, f, fx); r.update(); if (this.nest && r.age > BUILD_T) this.nest.update(c, r, f, t, B.drakes, B.enemies.get(t.targetId), g, fx); f.shot = shot;
    const L = this.light; if (L) { L.enabled = r.age > 0.7; r.at(r.d.light!.anchor, L.pos); L.intensity = r.d.light!.intensity * (1 - 0.92 * f.dis) * (1 - 0.9 * D.hush) * (t.type === 'lens' ? 0.3 + f.ramp : 1); }
    if (this.next && this.next > 5 && dt > 0) gather(fx, r.root.position, r.d.height, Math.min(1, this.hush / SILENCE), tint, pale, f.t); if (now - this.upT < BLOOM) bloom(fx, c.engine.lights, r.root.position, r.d.height, now - this.upT, tint, pale); if (great && g >= 0 && g < 0.5) { r.at(r.d.anchors.star ? 'star' : r.d.light?.anchor ?? '', _p); struck(fx, c.engine.lights, r.root.position, _p, g, tint, pale); }
    if (r.age < BUILD_T) this.site(c, r); if (f.dis > 0.02) this.held(fx, f, r); if (D.boost > 0.05 && f.dis < 0.5) this.lifted(fx, f, r, D.boost);
    if (t.type === 'leyden' && t.shotT > this.zap) { this.zap = t.shotT; D.flash = 0.7; } if (t.type === 'leyden' && f.shot < 0.16) { r.at('ball', _p); c.engine.lights.flash(_p.x, _p.y, _p.z, VOLT, (vfxSettings.reduceFlashes ? 14 : 60) * (1 - f.shot / 0.16), 11); }
    if (t.type === 'lens' && f.nt && f.ramp > 0.05) { const q = f.targets[0]; c.engine.lights.flash(q.x, q.y + 0.4, q.z, BURN, 14 * f.ramp, 5, 1.2); if (this.v === 7 && t.beams.length > 1 && f.acted < 6) this.noon(c, fx, B, r); }
  }
  /** one more place for the body to look at */
  private aimAt(x: number, y: number, z: number): void { const f = this.f; (f.targets[f.nt] ??= new THREE.Vector3()).set(x, y, z); f.nt++; }
  private bodyOf(c: ViewCtx, e: Enemy, v: THREE.Vector3): THREE.Vector3 { const k = c.alpha, x = e.px + (e.x - e.px) * k, z = e.pz + (e.z - e.pz) * k; return v.set(x, c.y(x, z) + Math.max(0, e.alt) + 0.45 * e.scale, z); }
  /** `Frame.targets` and `Frame.links`, for those that have any */
  private aims(c: ViewCtx, B: Board): void {
    const { t, f } = this; f.nt = 0;
    if (t.type === 'lens') {
      if (t.branch !== 'b') { for (const id of t.beams) { const e = B.enemies.get(id); if (e) { this.bodyOf(c, e, _p); this.aimAt(_p.x, _p.y, _p.z); } } return; }
      // one wide ray, that goes where the mirror looks and as far as the last one it touches
      let far = 0, y = 0; for (const id of t.beams) { const e = B.enemies.get(id); if (!e) continue; this.bodyOf(c, e, _p); const d = Math.hypot(_p.x - t.x, _p.z - t.z); if (Math.abs(wrap(Math.atan2(_p.x - t.x, _p.z - t.z) - t.aim)) < 0.2 + 0.7 / Math.max(1, d) && d > far) { far = d; y = _p.y; } } if (far > 0) { const a = this.yaw + this.aim; this.aimAt(t.x + Math.sin(a) * far, y, t.z + Math.cos(a) * far); }
    } else if (t.type === 'portal') { if (c.now - this.putT < 1) this.aimAt(this.put.x, this.put.y, this.put.z); }
    else if (DEAF[t.type]) {
      const skip = DEAF[t.type]!, r2 = t.range * t.range; if (this.linkN < 0 || c.state.tick >= this.linkN) { this.linkN = c.state.tick + 10; this.linked = B.all.filter((o) => o !== t && o.id !== t.id && !skip.has(o.type) && (o.x - t.x) ** 2 + (o.z - t.z) ** 2 < r2).map((o) => o.id); }
      if (t.type === 'pylon') { for (const id of this.linked) if (B.top(id, _p)) this.aimAt(_p.x, _p.y, _p.z); } else { let n = 0; for (const id of this.linked) if (B.top(id, (this.links[n] ??= new THREE.Vector3()))) n++; this.links.length = n; f.links = this.links; }
    }
  }
  /** High Noon: the sun over it looks at everybody, not only at who stands in the wide ray */
  private noon(c: ViewCtx, fx: TowerFx, B: Board, r: Rig): void { r.at('star', _p); let i = 0; for (const id of this.t.beams) { const e = B.enemies.get(id); if (!e || i > 11) continue; this.bodyOf(c, e, _q); if (_q.distanceToSquared(this.f.targets[0]) < 0.5) continue; i++; fx.ribbon(R.WIDEBEAM, _p, _q, null, 0.26, 0.2, WARM, 1, i * 0.37); fx.sprite(Q.BURST, _q, 0.75, WARM, 1, i * 0.21, 0, 0.5); } }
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
  /** it is no longer there. Its body stays for as long as it takes to fold up */
  dispose(): void { if (this.light) this.ctx.engine.lights.remove(this.light); this.light = null; if (this.act && plotUi.act.get(this.t.plot) === this.act) plotUi.act.delete(this.t.plot); this.act = null; }
}

/** The way to the nearest road from a place: world angle, 0 = +Z, + toward +X. `other` when there is none */
export function roadFrom(def: Pick<ViewCtx['def'], 'paths'>, x: number, z: number, other = 0): number {
  let best = Infinity, a = other; for (const p of def.paths ?? []) for (let i = 1; i < p.pts.length; i++) { const [x0, z0] = p.pts[i - 1], [x1, z1] = p.pts[i], dx = x1 - x0, dz = z1 - z0, u = clamp01(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)), ex = x0 + dx * u - x, ez = z0 + dz * u - z, d = ex * ex + ez * ez; if (d < best) { best = d; a = Math.atan2(ex, ez); } } return a;
}
