/**
 * The dragons of a roost in play (towers.md, 6.13). The body of the tower (toys/roost.ts) has them sitting on their nests; from the moment the tower lets go they belong to this file, until they have landed again.
 * The game says where a dragon is: a zone `drake` that runs along a road or a flyway, half a second after the take-off. Before it: crouch, jump, and over there. After it: home in a bow. `Zone.p`: 0 the young one, 1 the mother, 2 the second sister.
 * The mother has no nest. She comes down from behind the Hearth while the tower winds up, flies the whole road and climbs away at the other end.
 */
import * as THREE from 'three';
import { TICK, type Enemy, type Tower, type Zone } from '@/sim/types';
import type { ViewCtx } from '../types';
import { Q, type TowerFx } from './fx';
import { Make } from './make';
import { Rig, finish, type Frame } from './rig';
import { clamp01, ease, kick } from './toys/common';
import { drake, poseDrake, type Drake } from './toys/drake';
import { LIGHT } from './toys/masonry';
import { COL } from './toys/play';

/** seconds: gathering itself · from the jump until it is exactly where the game has it · landing · given up when no road called it by then */
const CROUCH = 0.13, JOIN = 0.62, LAND = 0.45, LOST = 1.1;
/** how high over the road, and how much higher over the one who sits up there already */
const HIGH = 2.1, HER = { k: 2.6, high: 3.3, back: 15, up: 11, leave: 1.5 };
const wrap = (a: number): number => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const _s = new THREE.Vector3(), _u = new THREE.Vector3(), _z = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Vector3();

/** where the zone is at this moment of the picture, and which way it goes */
function where(c: ViewCtx, z: Zone, high: number, out: THREE.Vector3): THREE.Vector3 { const back = (1 - c.alpha) * TICK * Math.abs(z.v), x = z.x - Math.sin(z.dir) * back, q = z.z - Math.cos(z.dir) * back; return out.set(x, c.y(x, q) + high, q); }
/** light on the ground where the fire meets it, and sparks that jump up. The flame itself is part of the dragon */
function scorch(c: ViewCtx, fx: TowerFx, D: Drake, t: number, I: number, k: number): void {
  _b.copy(D.mouth).addScaledVector(D.ahead, 1.7 * k); const y = c.y(_b.x, _b.z) + 0.12; _b.y = y; for (let i = 0; i < 3; i++) { const g = (1.5 - i * 0.4) * k * I; fx.sprite(Q.GLOW, _b, g, i > 1 ? LIGHT.ember.pale : COL.hot, 0.16 + 0.2 * c.engine.night, 0, 0, g + 0.1 + i * 0.02); /* as far toward the eye as it is wide, or the ground cuts it off */ }
  for (let i = 0; i < 9; i++) { const q = t * 1.9 + i / 9, u = q % 1, a = i * 2.4 + Math.floor(q) * 1.3; _a.set(_b.x + Math.sin(a) * u * 1.1 * k, y + u * (1.5 - u) * 1.4 * k, _b.z + Math.cos(a) * u * 1.1 * k); fx.sprite(Q.GLOW, _a, 0.3 * k * (1 - u), i % 3 ? COL.hot : LIGHT.ember.pale, I, 0, 0, 0.4); }
}

/** what every flyer carries along: where it is, how it lies in the air */
class Wing {
  readonly p = new THREE.Vector3(); readonly v = new THREE.Vector3(0, 0, 1); private was = new THREE.Vector3(); flap = 0; yaw = 0; bank = 0; pitch = 0; fire = 0; fresh = true;
  /** call when `p` has been set for this frame */
  lie(dt: number, flaps: number, lit: boolean, yaw0: number, fly: number): void {
    if (this.fresh) { this.was.copy(this.p); this.fresh = false; this.yaw = yaw0; } if (dt > 1e-4) { _o.copy(this.p).sub(this.was).divideScalar(dt); if (_o.lengthSq() < 4e3) this.v.lerp(_o, 1 - Math.exp(-16 * dt)); this.was.copy(this.p); }
    const h = Math.hypot(this.v.x, this.v.z), to = h > 0.6 ? yaw0 + wrap(Math.atan2(this.v.x, this.v.z) - yaw0) * fly : yaw0, d = wrap(to - this.yaw) * (1 - Math.exp(-13 * dt)); this.yaw = wrap(this.yaw + d); const q = dt > 1e-4 ? d / dt : 0, ez = 1 - Math.exp(-9 * dt);
    this.bank += (Math.max(-0.95, Math.min(0.95, -q * 0.26)) * fly - this.bank) * ez; this.pitch += (Math.max(-0.5, Math.min(0.6, -this.v.y / Math.max(5, Math.hypot(h, this.v.y)))) * 0.7 * fly - this.pitch) * ez; this.flap += dt * flaps; this.fire += ((lit ? 1 : 0) - this.fire) * (1 - Math.exp(-(lit ? 20 : 8) * dt));
  }
}
const enum S { SIT, OUT, HOME }
class Young extends Wing {
  s: S = S.SIT; t0 = 0; /** seen over the road */ seen = false; readonly aim = new THREE.Vector3(); private from = new THREE.Vector3(); private go = new THREE.Vector3(); private len = 1; landed = -9; constructor(readonly n: 'd' | 'e') { super(); }
  /** seconds since it landed, for the body: that is how it knows that it has to catch itself */
  off(now: number, at: THREE.Vector3): void { this.s = S.OUT; this.t0 = now; this.seen = false; this.fresh = true; this.aim.copy(at); this.fire = 0; }
  update(c: ViewCtx, r: Rig, f: Frame, z: Zone | null, fx: TowerFx, air: boolean): void {
    if (this.s === S.SIT) return; const now = c.now, dt = f.dt; r.at(this.n + '0', _s); r.at(this.n + 'u', _u); r.at(this.n + 'z', _z); const seat = Math.atan2(_z.x - _s.x, _z.z - _s.z), k = Math.max(0.1, _u.distanceTo(_s)), size = (r.at(this.n + 'mouth', _a).y - _s.y) / 1.3; let fly = 1, crouch = 0, lit = false, flaps = 2.1; const s = now - this.t0;
    if (this.s === S.OUT) {
      if (z) { where(c, z, HIGH + (air ? 0.2 : 0), _a); if (!this.seen && this.aim.distanceToSquared(_a) > 36) this.aim.copy(_a); this.aim.lerp(_a, this.seen && s > 0.5 + 0.25 ? 1 : 1 - Math.exp(-22 * dt)); this.seen = true; lit = true; flaps = 1.3; }
      if ((this.seen && !z) || (!this.seen && s > LOST)) { this.s = S.HOME; this.t0 = now; this.from.copy(this.p); this.go.copy(this.v); const h = Math.hypot(this.go.x, this.go.z), d = this.p.distanceTo(_s); this.len = Math.max(0.9, Math.min(1.9, 0.55 + d / 9)); if (h > 9) this.go.multiplyScalar(9 / h); this.go.y = Math.max(this.go.y, 2.5); }
      else { // up from the nest like a stone from a sling, and across
        const j = clamp01((s - CROUCH) / 0.42), w = ease(clamp01((s - CROUCH) / JOIN)), a = Math.atan2(this.aim.x - _s.x, this.aim.z - _s.z), e = 1 - (1 - j) * (1 - j); crouch = s < CROUCH ? Math.sin((s / CROUCH) * Math.PI * 0.5) : 0; fly = clamp01((s - CROUCH) / 0.16); _b.set(_s.x + Math.sin(a) * 1.5 * e, _s.y + 1.9 * e, _s.z + Math.cos(a) * 1.5 * e); this.p.lerpVectors(_b, this.aim, w); this.p.y += Math.sin(w * Math.PI) * 0.7; if (s < 0.5) flaps = 2.9;
      }
    }
    if (this.s === S.HOME) { // a bow: out of the turn it is in, and down onto the nest from above
      const q = now - this.t0, u = clamp01(q / this.len), w = u * (1.55 - 0.55 * u), u2 = w * w, u3 = u2 * w, T = this.len * 0.9, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + w, h2 = -2 * u3 + 3 * u2, h3 = u3 - u2, sn = Math.sin(seat), cs = Math.cos(seat); this.p.set(h0 * this.from.x + h1 * this.go.x * T + h2 * _s.x + h3 * sn * 3.2, h0 * this.from.y + h1 * this.go.y * T + h2 * _s.y - h3 * 3.4, h0 * this.from.z + h1 * this.go.z * T + h2 * _s.z + h3 * cs * 3.2);
      fly = clamp01((1 - u) / 0.16); flaps = 1.7 + 1.6 * clamp01((u - 0.7) / 0.2); if (u >= 1) { const L = q - this.len; if (this.landed < this.t0) this.landed = now; this.p.copy(_s); crouch = kick(L, 0.05, 0.14); fly = 0; if (L > LAND) { this.s = S.SIT; return; } }
    }
    this.lie(dt, flaps, lit, seat, fly); const dx = this.p.x - _s.x, dz = this.p.z - _s.z, cs = Math.cos(seat), sn = Math.sin(seat);
    const D = poseDrake(r, this.n, { t: f.t, dt, seed: f.seed + (this.n === 'e' ? 2.3 : 0), fly, flap: this.flap, x: dx * cs - dz * sn, y: (this.p.y - _s.y) / k, z: dx * sn + dz * cs, yaw: wrap(this.yaw - seat), bank: this.bank, pitch: this.pitch + this.fire * 0.12, crouch, fire: this.fire, open: 0.55, nod: this.fire * 0.35 }); if (this.fire > 0.06) scorch(c, fx, D, f.t, this.fire, size);
  }
}

/** the young ones of one tower */
export class Nest {
  private d = new Young('d'); private e = new Young('e'); private last: number; private next: 'd' | 'e' = 'e';
  constructor(t: Tower) { this.last = t.shotT; }
  /** before the body: since when one of them has been back, which is all it has to know */
  since(now: number): number { const q = now - this.d.landed; return q < LAND ? 4.2 + q : 99; }
  /** after the body. `blow`: seconds since the great moment, which is not a take-off of theirs */
  update(c: ViewCtx, r: Rig, f: Frame, t: Tower, zones: readonly Zone[], prey: Enemy | undefined, blow: number, fx: TowerFx): void {
    let zd: Zone | null = null, ze: Zone | null = null; for (const z of zones) if (z.owner === 100 + t.id) { if (z.p === 0) zd = z; else if (z.p === 2) ze = z; } const two = r.has('e');
    if (t.shotT > this.last) { const fresh = c.now - t.shotT < 0.5; this.last = t.shotT; if (fresh && blow > 0.12) { const g = two ? this.next : 'd', y = g === 'e' ? this.e : this.d, far = Math.min(9, t.range * 0.8); if (prey) _a.set(prey.x, c.y(prey.x, prey.z) + HIGH, prey.z); else { const x = t.x + Math.sin(t.aim) * far, z = t.z + Math.cos(t.aim) * far; _a.set(x, c.y(x, z) + HIGH, z); } y.off(Math.max(t.shotT, c.now - 0.1), _a); this.next = g === 'e' ? 'd' : 'e'; } }
    // the game knows better who it was
    if (zd && this.d.s !== S.OUT) { if (two && this.e.s === S.OUT && !this.e.seen) this.e.s = S.SIT; this.d.off(c.now - zd.t - 0.5, where(c, zd, HIGH, _a)); this.next = 'e'; } if (two && ze && this.e.s !== S.OUT) { if (this.d.s === S.OUT && !this.d.seen) this.d.s = S.SIT; this.e.off(c.now - ze.t - 0.5, where(c, ze, HIGH, _a)); this.next = 'd'; }
    const roads = c.def.paths?.length ?? 0; this.d.update(c, r, f, zd, fx, !!zd && zd.path >= roads); if (two) this.e.update(c, r, f, ze, fx, !!ze && ze.path >= roads);
  }
}

/** their mother. One for each roost that calls her; she is made once and waits off stage */
export class Mother {
  private rig: Rig; private w = new Wing(); private s: 0 | 1 | 2 | 3 = 0; private t0 = 0; private dur = 1; private from = new THREE.Vector3(); private to = new THREE.Vector3(); private go = new THREE.Vector3(); owner = -1;
  /** she hangs in the scene from the beginning, out of sight, and posed once, so that her shaders are made before she is needed */
  constructor(parent: THREE.Object3D) { const b = new Make('mother'); drake(b, 'd', HER.k, 'flame'); const r = (this.rig = new Rig(finish(b, 'mother', 'roost', 6, () => {}))); r.solid.visible = false; r.root.visible = false; r.root.name = 'mother'; parent.add(r.root); r.update(); poseDrake(r, 'd', { t: 0, fly: 1, fire: 1 }); }
  get free(): boolean { return this.s === 0; }
  call(c: ViewCtx, id: number, e: { t: number; x: number; z: number; x2: number; z2: number }): void {
    const a = Math.atan2(e.x2 - e.x, e.z2 - e.z); this.owner = id; this.s = 1; this.t0 = c.now; this.dur = Math.max(0.2, e.t); this.to.set(e.x, c.y(e.x, e.z) + HER.high, e.z); this.from.set(e.x - Math.sin(a) * HER.back, this.to.y + HER.up, e.z - Math.cos(a) * HER.back); this.w.fresh = true; this.w.v.set(Math.sin(a) * 9, -6, Math.cos(a) * 9); this.w.p.copy(this.from);
  }
  update(c: ViewCtx, zones: readonly Zone[], fx: TowerFx): void {
    if (!this.s) { this.rig.root.visible = false; return; } const w = this.w, r = this.rig, now = c.now, dt = c.dt, s = now - this.t0; let z: Zone | null = null, lit = false, flaps = 1.0; for (const q of zones) if (q.p === 1 && q.owner === 100 + this.owner) z = q;
    if (this.s === 1) { const u = clamp01(s / this.dur); w.p.lerpVectors(this.from, this.to, u); w.p.y = this.to.y + (this.from.y - this.to.y) * (1 - u) * (1 - u); if (z) { this.s = 2; this.t0 = now; } else if (s > this.dur + 0.4) { this.s = 3; this.t0 = now; this.go.copy(w.v); } }
    if (this.s === 2) { if (z) { where(c, z, HER.high, _a); const q = clamp01((now - this.t0) / 0.25); w.p.lerp(_a, q < 1 ? q : 1); lit = true; } else { this.s = 3; this.t0 = now; this.go.copy(w.v); } }
    if (this.s === 3) { const q = now - this.t0; w.p.addScaledVector(this.go, dt); this.go.y += 16 * dt; flaps = 1.8; if (q > HER.leave) { this.s = 0; r.root.visible = false; return; } }
    w.lie(dt, flaps, lit, Math.atan2(w.v.x, w.v.z), 1); r.root.visible = true; r.update(); const D = poseDrake(r, 'd', { t: now, dt, seed: 3, fly: 1, flap: w.flap, x: w.p.x, y: w.p.y, z: w.p.z, yaw: w.yaw, bank: w.bank, pitch: w.pitch + w.fire * 0.1, fire: w.fire, nod: w.fire * 0.4 });
    if (w.fire > 0.06) { scorch(c, fx, D, now, w.fire, HER.k * 0.8); c.engine.lights.flash(_b.x, _b.y + 1, _b.z, COL.hot, 34 * w.fire, 10); }
  }
  dispose(): void { this.rig.dispose(); }
}
