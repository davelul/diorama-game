/** The snow globe: a beat of cold around its owner. */
import type { Area } from '../../types';
import type { Arm, FoeX } from '../api';
import { aura, blow, fire, memory, ready, used } from './common';

const mem = memory(() => ({ a: null as Area | null, n: 0, echo: 0, t: 0 }));
export const globe: Arm = {
  tick(w, me, o, s, dt) {
    const m = mem(o), h = me.h; if (m.a && m.a.evolved !== o.evolved) { m.a.dur = 0; m.a = null; }
    m.a = aura(w, m.a, () => ({ kind: o.evolved ? 'blizzard' : 'frost', owner: me.slot, src: 'globe', x: h.x, z: h.z, to: me.slot, r: s.area, dur: 1e9, evolved: o.evolved })); m.a.r = s.area;
    // one more = an echo a moment later, a little wider and weaker
    const beat = (r: number, dmg: number, solid: boolean): void => { fire(w, me, o, 0, r, 0, solid ? 2 : 1); const q = blow(me, 'globe', s, h); for (const f of w.query(h.x, h.z, r)) { if (w.hurt(f, dmg, q)) continue; w.ail(f, 'slow', 1.4, 1 - s.v.slow); if (solid) w.ail(f, 'freeze', s.v.ice); } w.smash(h.x, h.z, r * 0.6, me.slot); };
    if (m.echo > 0 && (m.t -= dt) <= 0) { m.echo--; m.t = 0.2; beat(s.area * (1.12 + 0.1 * (s.amount - 1 - m.echo)), s.dmg * 0.55, false); }
    if (!ready(o, dt)) return; used(o, s.cd); m.n++; const solid = s.v.freeze > 0 && m.n % s.v.freeze === 0; beat(s.area, s.dmg, solid); m.echo = s.amount - 1; m.t = 0.22;
  },
  deal(_w, _me, _o, s, m: FoeX, dmg) { return s.v.brittle > 0 && (m.slowT > 0 || m.freezeT > 0) ? dmg * (1 + s.v.brittle) : dmg; },
  drop(_w, _me, o) { const m = mem(o); if (m.a) m.a.dur = 0; },
};
