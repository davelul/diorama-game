/** What is aimed: longbow, musket, buttons, paper planes. */
import type { Shot } from '../../types';
import type { Arm, ArmStats, FoeX, HeroX, ShotSpec, SwarmWorld } from '../api';
import { TAU, blast, blow, closest, few, fire, meant, memory, pose, ready, solo, spare, thick, thin, toward, used } from './common';

// ---------- longbow: the nearest first, every arrow another monster; with a hand on it the first goes where the hand points ----------
const bow = memory(() => ({ n: 0 })); const AHEAD = 50 / 180 * Math.PI, dirs: number[] = [];
export const longbow: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h, m = bow(o), volley = s.v.volley > 0 && (m.n + 1) % s.v.volley === 0, want = few(w, volley ? s.amount * 2 : s.amount), dmg = s.dmg * thin.times, hand = meant(w, me, o, s.area); dirs.length = 0;
    if (hand) { const first = hand.dir; dirs.push(first); for (const t of closest(w, h.x, h.z, s.area, want - 1, first, AHEAD, hand.m)) dirs.push(toward(h.x, h.z, t.f.x, t.f.z)); for (let k = 1; dirs.length < want; k++) dirs.push(first + Math.ceil(k / 2) * (k % 2 ? -1 : 1) * 0.1); }
    else { const l = closest(w, h.x, h.z, s.area, want); if (!l.length) return; for (let i = 0; i < want; i++) { const t = l[i % l.length], k = Math.floor(i / l.length); dirs.push(toward(h.x, h.z, t.f.x, t.f.z) + Math.ceil(k / 2) * (k % 2 ? -1 : 1) * 0.06); } }
    m.n++; used(o, s.cd); pose(w, me, o, dirs[0], s.cd); fire(w, me, o, dirs[0]); for (const dir of dirs) w.shoot(arrow(w, me, o.evolved, s, h.x, h.z, dir, dmg));
  },
};
function arrow(w: SwarmWorld, me: HeroX, evolved: boolean, s: ArmStats, x: number, z: number, dir: number, dmg: number): ShotSpec {
  const o: ShotSpec = { kind: 'arrow', owner: me.slot, src: 'longbow', x, z, h: 1, dir, speed: s.speed, r: 0.3, life: (s.area + 2) / s.speed, dmg, pierce: s.pierce, knock: s.knock, crit: s.crit, critMul: s.critMul, evolved };
  // it splits once, at the first pest it meets
  if (s.v.split > 0) { let split = false; o.onHit = (m: FoeX, q: Shot): void => { if (split) return; split = true; const n = few(w, s.v.split); for (let i = 0; i < n; i++) { const a = q.dir + (n > 1 ? (i / (n - 1) - 0.5) * 1.9 : 0), out = m.r + 0.45; w.shoot({ kind: 'splitarrow', owner: me.slot, src: 'longbow', x: m.f.x + Math.sin(a) * out, z: m.f.z + Math.cos(a) * out, h: 0.9, dir: a, speed: s.speed * 0.75, r: 0.35, life: 0.34, dmg: dmg * 0.5 * thin.times, pierce: s.pierce, crit: s.crit, critMul: s.critMul, evolved: true, again: 9, homing: 5, target: -1 }); } }; }
  return o;
}

// ---------- musket: a cone, close ----------
const gun = memory(() => ({ second: 0, dir: 0 }));
function volley(w: SwarmWorld, me: HeroX, s: ArmStats, dir: number): void {
  const h = me.h, round = s.v.round > 0, n = few(w, s.amount, 4), front = round ? Math.ceil(n * 0.42) : n, dmg = s.dmg * thin.times;
  for (let i = 0; i < n; i++) { const a = dir + (i >= front ? s.v.cone * 0.5 + (i - front + 0.5) / (n - front) * (TAU - s.v.cone) : (front > 1 ? i / (front - 1) - 0.5 : 0) * s.v.cone) + w.rng.range(-0.03, 0.03); w.shoot({ kind: 'ball', owner: me.slot, src: 'musket', x: h.x + Math.sin(a) * 0.5, z: h.z + Math.cos(a) * 0.5, h: 0.9, dir: a, speed: s.speed, r: 0.32, life: s.area / s.speed, dmg, pierce: s.pierce, knock: s.knock, crit: s.crit, critMul: s.critMul, evolved: round }); }
}
export const musket: Arm = {
  tick(w, me, o, s, dt) {
    const m = gun(o), arc = s.v.round > 0 ? TAU : s.v.cone; if (m.second > 0 && (m.second -= dt) <= 0) { fire(w, me, o, m.dir, s.area, arc, 1); volley(w, me, s, m.dir); }
    if (!ready(o, dt)) return; const h = me.h, hand = meant(w, me, o, s.area * 0.85), t = hand ? null : w.nearest(h.x, h.z, s.area * 0.85); if (!hand && !t) return;
    used(o, s.cd); m.dir = hand ? hand.dir : toward(h.x, h.z, t!.f.x, t!.f.z); pose(w, me, o, m.dir, s.cd); fire(w, me, o, m.dir, s.area, arc, 0); volley(w, me, s, m.dir); if (s.v.twice > 0) m.second = Math.min(0.18, s.cd * 0.3);
  },
  deal(_w, me, _o, s, m, dmg, h) { return h.src === 'musket' && s.v.near > 0 && (m.f.x - me.h.x) ** 2 + (m.f.z - me.h.z) ** 2 < 16 ? dmg * (1 + s.v.near) : dmg; },
};

// ---------- buttons: one's own coins ----------
/** coins a night that come back beyond what was thrown away */ const TIP = 40;
const till = memory(() => ({ n: 0, felled: 0, thrown: 0, back: 0 }));
export const buttons: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h, m = till(o), pig = s.v.pig > 0 && (m.n + 1) % 3 === 0, purse = !pig && s.v.purse > 0 && (m.n + 1) % s.v.purse === 0, rich = 1 + s.v.rich * Math.sqrt(Math.min(1600, Math.max(0, h.gold))), dmg = s.dmg * rich;
    if (pig || purse) {
      const spot = thick(w, h.x, h.z, s.area, 2.4, 1)[0]; if (!spot) return; m.n++; used(o, s.cd); const dir = toward(h.x, h.z, spot.x, spot.z), d = Math.hypot(spot.x - h.x, spot.z - h.z); fire(w, me, o, dir, 0, 0, 1); const r = pig ? s.v.pig : 1.9, big = blow(me, 'buttons', { crit: s.crit, critMul: s.critMul, knock: 1 });
      w.shoot({ kind: 'button', owner: me.slot, src: 'buttons', x: h.x, z: h.z, h: 1, dir, speed: d / 0.55, r: pig ? 0.7 : 0.5, life: 0.55, dmg: 0, lob: true, evolved: pig, onEnd: (x, z) => {
        blast(w, x, z, r, dmg * (pig ? 3.2 : 2.6), big, pig); const n = pig ? few(w, 6, 3) : 0; for (let i = 0; i < n; i++) w.shoot({ kind: 'button', owner: me.slot, src: 'buttons', x, z, h: 0.7, dir: i / n * TAU + 0.3, speed: 15, r: 0.32, life: 0.45, dmg: dmg * 0.8 * thin.times, pierce: 2, crit: s.crit, critMul: s.critMul, evolved: true });
      } }); return;
    }
    const n = few(w, s.amount), l = closest(w, h.x, h.z, s.area, n); if (!l.length) return; m.n++; used(o, s.cd); if (!o.evolved && m.n % 5 === 0 && h.gold >= 1) { h.gold -= 1; m.thrown++; } const first = toward(h.x, h.z, l[0].f.x, l[0].f.z); fire(w, me, o, first);
    for (let i = 0; i < n; i++) { const t = l[i % l.length], k = Math.floor(i / l.length), dir = toward(h.x, h.z, t.f.x, t.f.z) + Math.ceil(k / 2) * (k % 2 ? -1 : 1) * 0.06; w.shoot({ kind: 'button', owner: me.slot, src: 'buttons', x: h.x, z: h.z, h: 0.9, dir, speed: s.speed, r: 0.32, life: s.area * 1.1 / s.speed, dmg: dmg * thin.times, pierce: s.pierce, crit: s.crit, critMul: s.critMul, evolved: o.evolved }); }
  },
  kill(w, me, o, s, m, h) { if (h.src !== 'buttons' || !(s.v.coin > 0)) return; const k = till(o); if (k.back >= k.thrown + TIP) return; if (++k.felled >= s.v.coin * (o.evolved ? 0.8 : 1)) { k.felled = 0; k.back += Math.max(1, me.h.stats.greed); w.drop('coin', m.f.x, m.f.z, 1); } },
};

// ---------- planes: one pest after another ----------
const hangar = memory(() => ({ out: [] as Shot[], got: 0, turn: 0 }));
function plane(w: SwarmWorld, me: HeroX, s: ArmStats, x: number, z: number, dir: number, crane: boolean, dmg: number): Shot {
  return w.shoot({ kind: crane ? 'crane' : 'plane', owner: me.slot, src: 'planes', x, z, h: crane ? 1.5 : 1.2, dir, speed: s.speed * (crane ? 1.15 : 1), r: Math.min(0.5, s.area), life: s.dur, dmg, pierce: s.pierce, homing: 7.5, crit: s.crit, critMul: s.critMul, evolved: crane });
}
export const planes: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h; if (!w.nearest(h.x, h.z, 15)) return; const k = hangar(o), { n, worth } = spare(w, k.out, s.amount, solo(w, 16, 9), s, Math.min(s.dur, 0.5 * (s.pierce + 1)), 0.5); if (!n) return; used(o, s.cd); k.turn += 0.7; fire(w, me, o, h.dir);
    for (let i = 0; i < n; i++) k.out.push(plane(w, me, s, h.x, h.z, k.turn + i / n * TAU, o.evolved, s.dmg * worth));
  },
  pickup(w, me, o, s, kind) { if (!(s.v.crane > 0) || (kind !== 'glim1' && kind !== 'glim2' && kind !== 'glim3')) return; const k = hangar(o); if (++k.got >= s.v.crane) { k.got = 0; if (few(w, 2) === 2) plane(w, me, s, me.h.x, me.h.z, w.rng.range(0, TAU), true, s.dmg); } },
};
