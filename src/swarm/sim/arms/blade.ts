/** The mended blade: a chain of strokes, in front, behind, in front … The blade lands a moment after the stroke has begun, as in the tower game. With a hand on it the first one goes where the hand points, and it swings though nobody is near. */
import { SWING_HIT } from '@/content/heroes';
import type { Arm, HeroX, ArmStats, SwarmWorld } from '../api';
import type { OwnedWeapon } from '../../types';
import { TAU, blow, fire, meant, memory, pose, ready, toward, used } from './common';

const mem = memory(() => ({ left: 0, t: 0, land: 0, dir: 0, step: 1, k: 0, moving: 0 }));
function stroke(w: SwarmWorld, me: HeroX, o: OwnedWeapon, s: ArmStats): void {
  const m = mem(o), h = me.h, behind = m.k % 2 === 1; if (!behind) { const hand = meant(w, me, o, s.area + 1.5), t = hand ? null : w.nearest(h.x, h.z, s.area + 1.5); m.dir = hand ? hand.dir : t ? toward(h.x, h.z, t.f.x, t.f.z) : h.dir; }
  const n = s.amount, gap = Math.min(0.3, s.cd / (n + 0.8)); m.step = m.k % 3 + 1; m.k++; m.left--; m.t = gap; m.land = Math.min(SWING_HIT[m.step], gap * 0.9); m.moving = gap + 0.25;
  const dir = behind ? m.dir + Math.PI : m.dir, heavy = m.step === 3; if (m.k === 1) h.combo = Math.ceil(h.combo / 3) * 3; pose(w, me, o, dir, m.left > 0 ? gap : Math.max(gap, o.cd)); fire(w, me, o, dir, s.area * (heavy ? 1.15 : 1), heavy ? 1.9 : s.v.arc, m.step);
}
function cut(w: SwarmWorld, me: HeroX, o: OwnedWeapon, s: ArmStats): void {
  const m = mem(o), h = me.h, heavy = m.step === 3, dir = (m.k - 1) % 2 === 1 ? m.dir + Math.PI : m.dir, r = s.area * (heavy ? 1.15 : 1), arc = heavy ? 1.9 : s.v.arc, q = { ...blow(me, 'opener', s, h), way: true }, dmg = s.dmg * (heavy ? s.v.chop : 1); let n = 0; if (heavy) q.knock! += 0.8;
  for (const f of w.arc(h.x, h.z, dir, r, Math.min(TAU, arc))) { n++; if (!w.hurt(f, dmg, q) && heavy) w.ail(f, 'stun', 0.45); } w.smash(h.x + Math.sin(dir) * r * 0.5, h.z + Math.cos(dir) * r * 0.5, r * 0.6, me.slot);
  if (n && s.v.mend > 0) w.heal(me.slot, Math.min(2, n * s.v.mend));
  if (s.v.wave > 0) w.shoot({ kind: 'wave', owner: me.slot, src: 'opener', x: h.x + Math.sin(dir), z: h.z + Math.cos(dir), h: 0.8, dir, speed: s.speed, r: Math.min(1.5, 1.35 * (s.area / 4.5)), life: 0.62, dmg: dmg * 0.6, pierce: 99, knock: 0.3, crit: s.crit, critMul: s.critMul, evolved: true });
}
export const opener: Arm = {
  tick(w, me, o, s, dt) {
    const m = mem(o), go = ready(o, dt); if (m.moving > 0) m.moving -= dt; if (m.land > 0 && (m.land -= dt) <= 0) cut(w, me, o, s);
    if (m.left > 0) { if ((m.t -= dt) <= 0) stroke(w, me, o, s); return; }
    if (go && (me.point !== null && meant(w, me, o, 0) || w.nearest(me.h.x, me.h.z, s.area + 0.6))) { used(o, s.cd); m.left = s.amount; m.k = 0; stroke(w, me, o, s); }
  },
  hurt(_w, _me, o, s, dmg) { return s.v.guard > 0 && mem(o).moving > 0 ? dmg * (1 - s.v.guard) : dmg; },
};
