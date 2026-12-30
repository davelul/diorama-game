/** Toys: soldiers, spinning tops, scissors, marbles. */
import type { Helper, Shot } from '../../types';
import type { Arm, ArmStats, FoeX, HeroX, ShotSpec, SwarmWorld } from '../api';
import { TAU, blast, blow, fire, memory, ready, solo, spare, standing, toward, used } from './common';

// ---------- toy box ----------
interface Mate { h: Helper; cd: number; k: number; foe: FoeX | null; look: number }
const box = memory(() => ({ men: [] as Mate[], drummer: null as Helper | null, s: null as ArmStats | null, n: 0, worth: 1, evolved: false }));
/** walks to a place at a pace; true when there */
export function walk(w: SwarmWorld, h: Helper, x: number, z: number, pace: number, dt: number): boolean { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); if (d < 0.15) { h.moving = 0; return true; } const k = Math.min(d, pace * dt), p = w.free(h.x + dx / d * k, h.z + dz / d * k, 0.35); h.x = p.x; h.z = p.z; h.dir = Math.atan2(dx, dz); h.moving = Math.min(1, k / (4 * dt)); return false; }
export const toybox: Arm = {
  tick(w, me, o, s, dt) {
    const b = box(o), h = me.h, now = w.state.time; b.s = s; if (b.evolved !== o.evolved) { for (const q of b.men) q.h.ttl = 0; b.men.length = 0; b.evolved = o.evolved; }
    b.n = Math.min(solo(w, 6, 4), s.amount); b.worth = s.amount / Math.max(1, b.n); while (b.men.length > b.n) b.men.pop()!.h.ttl = 0;
    for (let i = 0; i < b.n; i++) { const q = b.men[i]; if (q && q.h.ttl > 0) { q.h.ttl = 0.6; continue; } b.men[i] = recruit(w, me, o.evolved, b, i); }
    if (s.v.drum > 0) { if (!b.drummer || b.drummer.ttl <= 0) b.drummer = w.helper('drummer', me.slot, h.x, h.z, 0.6, (d, t) => { const a = h.dir + Math.PI; walk(w, d, h.x + Math.sin(a) * 1.5, h.z + Math.cos(a) * 1.5, 9, t); }); else b.drummer.ttl = 0.6; for (const q of h.weapons) if (q.cd > 0) q.cd -= dt * s.v.drum; }
    // the box itself is only the sum of its men: the clock on the card follows the first of them
    const f = b.men[0]; o.cd = f ? Math.max(0, f.cd) : 0; o.cdMax = s.cd; void now;
  },
  drop(_w, _me, o) { const b = box(o); for (const q of b.men) q.h.ttl = 0; if (b.drummer) b.drummer.ttl = 0; },
};
function recruit(w: SwarmWorld, me: HeroX, cracker: boolean, b: ReturnType<typeof box>, i: number): Mate {
  const h = me.h, a0 = i / Math.max(1, b.n) * TAU, m: Mate = { h: null as unknown as Helper, cd: 0.2 + i * 0.13, k: i, foe: null, look: 0 };
  m.h = w.helper(cracker ? 'nutcracker' : 'tin', me.slot, h.x + Math.sin(a0), h.z + Math.cos(a0), 0.6, (q, dt) => {
    const s = b.s!, a = m.k / Math.max(1, b.n) * TAU + 0.4; if (m.cd > 0) m.cd -= dt; m.look -= dt;
    if (cracker) {
      // goes up to them by itself, but never further than its owner can call
      if (!m.foe || m.foe.dead || m.look <= 0) { m.look = 0.5; m.foe = w.nearest(q.x, q.z, 9, (f) => (f.f.x - h.x) ** 2 + (f.f.z - h.z) ** 2 > 110 || (!f.boss && !f.elite && b.men.some((e) => e !== m && e.foe === f))) ?? w.nearest(q.x, q.z, 9); }
      const f = m.foe; if (f && (f.f.x - h.x) ** 2 + (f.f.z - h.z) ** 2 < 150) { walk(w, q, f.f.x, f.f.z, 8.5, dt); q.dir = toward(q.x, q.z, f.f.x, f.f.z); if (m.cd <= 0 && (f.f.x - q.x) ** 2 + (f.f.z - q.z) ** 2 < (1.3 + f.r) ** 2) { m.cd = s.cd * 0.75; q.shotT = w.state.time; const o = blow(me, 'toybox', s); blast(w, q.x + Math.sin(q.dir), q.z + Math.cos(q.dir), s.v.crack, s.dmg * b.worth, o, true, (e) => w.ail(e, 'stun', 0.3)); } }
      else walk(w, q, h.x + Math.sin(a) * 2.2, h.z + Math.cos(a) * 2.2, 9, dt); return;
    }
    walk(w, q, h.x + Math.sin(a) * 1.9, h.z + Math.cos(a) * 1.9, 7.4, dt); if (m.cd > 0) { return; } const still = h.stillT > 0.35 ? 1 + s.v.still : 1, f = w.nearest(q.x, q.z, s.area); if (!f) return;
    m.cd = s.cd / still; q.dir = toward(q.x, q.z, f.f.x, f.f.z); q.shotT = w.state.time; w.shoot({ kind: 'soldierball', owner: me.slot, src: 'toybox', x: q.x + Math.sin(q.dir) * 0.4, z: q.z + Math.cos(q.dir) * 0.4, h: 0.8, dir: q.dir, speed: s.speed, r: 0.3, life: (s.area + 1.5) / s.speed, dmg: s.dmg * b.worth, pierce: s.pierce, knock: s.knock, crit: s.crit, critMul: s.critMul });
  }); return m;
}

// ---------- spinning top ----------
const string = memory(() => ({ out: [] as Shot[], ride: [] as Shot[], spec: null as ShotSpec | null, dir: 0 }));
export const top: Arm = {
  tick(w, me, o, s, dt) {
    const h = me.h, m = string(o), now = w.state.time;
    if (s.v.ride > 0) {
      // the carousel: they ride for as long as there is somebody to ride around
      const n = Math.min(solo(w, 4, 3), s.amount), r = Math.min(1.1, s.area); o.cd = 0; o.cdMax = 1; m.dir += s.speed / s.v.ride * dt * 0.95; while (m.ride.length > n) m.ride.pop()!.life = 0;
      if (!m.spec) m.spec = { kind: 'top', owner: me.slot, src: 'top', x: h.x, z: h.z, h: 0.4, dir: 0, speed: s.speed, r: s.area, life: 0.5, dmg: s.dmg, pierce: 1e9, again: 0.42, evolved: true };
      m.spec.dmg = s.dmg * 1.5 * h.stats.haste * s.amount / n * s.area / r; m.spec.knock = s.knock; m.spec.crit = s.crit; m.spec.critMul = s.critMul;
      for (let i = 0; i < n; i++) { let q = m.ride[i]; if (!q || q.life <= 0) { const k = i, own: ShotSpec = Object.create(m.spec) as ShotSpec; own.x = h.x; own.z = h.z; own.step = (p) => { const N = m.ride.length || 1, a = m.dir + k / N * TAU, R = s.v.ride * (0.6 + 0.4 * Math.sin(w.state.time * 1.3 + k * 2.1)); p.x = h.x + Math.sin(a) * R; p.z = h.z + Math.cos(a) * R; p.dir = a + Math.PI / 2; if (!standing(me)) p.life = 0; }; q = m.ride[i] = w.shoot(own); q.bornT = now; } q.life = now - q.bornT + 0.5; q.r = r; }
      return;
    }
    if (!ready(o, dt)) return; const t = w.nearest(h.x, h.z, 12); if (!t) return; const { n, r, worth } = spare(w, m.out, s.amount, solo(w, 6, 4), s, Math.min(s.dur, s.bounce * 0.2), 0.85), dmg = s.dmg * worth; if (!n) return; used(o, s.cd); const first = toward(h.x, h.z, t.f.x, t.f.z); fire(w, me, o, first);
    for (let i = 0; i < n; i++) {
      let left = s.bounce, last = -1; const spec: ShotSpec = { kind: 'top', owner: me.slot, src: 'top', x: h.x, z: h.z, h: 0.4, dir: first + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.6, speed: s.speed, r, life: s.dur, dmg, pierce: 1e9, again: 0.3, knock: s.knock, crit: s.crit, critMul: s.critMul,
        onHit: (m, q) => { if (m.f.id === last && q.life < s.dur) return; last = m.f.id; if (left-- <= 0) { q.life = 0; return; } spec.dmg += dmg * s.v.wind; const x = w.nearest(q.x + Math.sin(q.dir) * 1.5, q.z + Math.cos(q.dir) * 1.5, 7, (f) => f === m); if (x) q.dir = toward(q.x, q.z, x.f.x, x.f.z); else { q.dir += Math.PI + w.rng.range(-0.8, 0.8); left -= 2; } } }; m.out.push(w.shoot(spec));
    }
  },
  drop(_w, _me, o) { for (const q of string(o).ride) q.life = 0; },
};

// ---------- scissors ----------
const rack = memory(() => ({ out: [] as Shot[] }));
export const scissors: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h, far = s.speed * s.dur * 0.5, t = w.nearest(h.x, h.z, far + 1); if (!t) return; const live = rack(o).out, { n, r, worth } = spare(w, live, s.amount, solo(w, 6, 4), s, s.dur, 1), dmg = s.dmg * worth; if (!n) return; used(o, s.cd); const first = toward(h.x, h.z, t.f.x, t.f.z); fire(w, me, o, first);
    for (let i = 0; i < n; i++) {
      const spec: ShotSpec = { kind: 'scissors', owner: me.slot, src: 'scissors', x: h.x, z: h.z, h: 0.9, dir: first + i / n * TAU, speed: s.speed, r, life: s.dur, returns: 0.5, dmg, pierce: 1e9, crit: s.crit, critMul: s.critMul, knock: s.knock, evolved: o.evolved };
      if (s.v.home > 0) w.after(s.dur * 0.5, () => { spec.dmg = dmg * (1 + s.v.home); });
      if (s.v.weak > 0) spec.onHit = (m): void => { if (!m.dead && !m.boss && m.f.hp < m.f.maxHp * s.v.weak * (m.elite ? 0.4 : 1)) w.hurt(m, m.f.hp + 1, { by: me.slot, src: 'scissors', pure: true }); };
      live.push(w.shoot(spec));
    }
  },
};

// ---------- marbles ----------
const bag = memory(() => ({ out: [] as Shot[], king: null as Shot | null, spec: null as ShotSpec | null, look: 0 }));
const EDGE = 2.5;
export const marbles: Arm = {
  tick(w, me, o, s, dt) {
    const h = me.h, m = bag(o), now = w.state.time;
    if (s.v.king > 0) {
      const k = m.king; if (!k || k.life <= 0) { m.spec = { kind: 'marble', owner: me.slot, src: 'marbles', x: h.x, z: h.z, h: 0.9, dir: h.dir, speed: 8, r: 1.7, life: 0.5, dmg: 1, pierce: 1e9, wall: true, again: 0.5, evolved: true }; m.king = w.shoot(m.spec); }
      else { k.life = now - k.bornT + 0.5; k.r = Math.min(2.7, s.v.king * Math.sqrt(s.area / 0.65)); k.speed = s.speed * 0.72; m.spec!.dmg = s.dmg * 2.4; m.spec!.knock = 2.2 * h.stats.knock; m.spec!.crit = s.crit; m.spec!.critMul = s.critMul;
        // brings the glimmers home
        if ((m.look -= dt) <= 0) { m.look = 0.15; const r2 = (k.r + 0.6) ** 2; for (const d of w.state.drops) if (d.to < 0 && d.kind.startsWith('glim') && (d.x - k.x) ** 2 + (d.z - k.z) ** 2 < r2) d.to = me.slot; } }
    }
    if (!ready(o, dt)) return; const t = w.nearest(h.x, h.z, 14); if (!t) return; const { n, r, worth } = spare(w, m.out, s.amount, s.v.king > 0 ? solo(w, 4, 3) : solo(w, 6, 4), s, s.dur, 0.6), dmg = s.dmg * worth; if (!n) return; used(o, s.cd); const first = toward(h.x, h.z, t.f.x, t.f.z); fire(w, me, o, first);
    for (let i = 0; i < n; i++) {
      const dir = first + (i ? i / n * TAU + w.rng.range(-0.4, 0.4) : 0); let was = dir; const spec: ShotSpec = { kind: 'marble', owner: me.slot, src: 'marbles', x: h.x, z: h.z, h: 0.3, dir, speed: s.speed, r, life: s.dur, dmg, pierce: 1e9, wall: true, again: 0.6, knock: s.knock, crit: s.crit, critMul: s.critMul };
      if (s.v.edge > 0) spec.step = (q, k): void => { if (q.dir !== was) { was = q.dir; spec.dmg = Math.min(dmg * EDGE, spec.dmg + dmg * s.v.edge); } q.x += Math.sin(q.dir) * q.speed * k; q.z += Math.cos(q.dir) * q.speed * k; };
      m.out.push(w.shoot(spec));
    }
  },
  drop(_w, _me, o) { const m = bag(o); if (m.king) m.king.life = 0; },
};
