/** The music box: rings of notes that clear the floor, and a lullaby. */
import { FF } from '../../types';
import type { Arm, ArmStats, HeroX, SwarmWorld } from '../api';
import type { OwnedWeapon } from '../../types';
import { fire, memory, ready, used } from './common';

const mem = memory(() => ({ n: 0, left: 0, t: 0 }));
function ring(w: SwarmWorld, me: HeroX, o: OwnedWeapon, s: ArmStats, loud: boolean): void {
  const h = me.h, v = s.speed, R = s.area; fire(w, me, o, 0, R, 0, loud ? 2 : 1);
  w.area({ kind: 'notes', owner: me.slot, src: 'musicbox', x: h.x, z: h.z, to: me.slot, r: 0.6, len: 0, v: R, dur: (R - 0.6) / v, dmg: s.dmg, knock: s.knock, crit: s.crit, critMul: s.critMul, evolved: o.evolved, step: (A, dt) => { A.r = Math.min(R, A.r + v * dt); }, onBeat: (m) => { if (s.v.sleep > 0) w.ail(m, 'sleep', s.v.sleep); else if (loud) w.ail(m, 'stun', s.v.stun); } });
}
export const musicbox: Arm = {
  tick(w, me, o, s, dt) {
    const m = mem(o); if (m.left > 0 && (m.t -= dt) <= 0) { m.left--; m.t = 0.28; ring(w, me, o, s, s.v.stun > 0 && m.n % s.v.beat === 0); }
    if (!ready(o, dt) || !w.nearest(me.h.x, me.h.z, s.area)) return; used(o, s.cd); m.n++; ring(w, me, o, s, s.v.stun > 0 && m.n % s.v.beat === 0); m.left = s.amount - 1; m.t = 0.28;
  },
  // the first blow on somebody asleep counts threefold, and wakes them; what merely smoulders does not
  deal(_w, _me, _o, s, m, dmg, h) { if (!(s.v.sleep > 0) || !(m.sleepT > 0) || h.src === 'burn' || h.src === 'poison' || h.src === 'censer') return dmg; m.sleepT = 0; m.f.flags &= ~FF.ASLEEP; return dmg * 3; },
};
