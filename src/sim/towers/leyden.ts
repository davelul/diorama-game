/** The jar with a small thunderstorm in it: lightning that jumps from one to the next, or a field that holds everybody. */
import { clamp } from '@/core/math';
import { chain, pulse } from './core';
import { best } from './pick';
import type { TowerSim } from './index';

export const sim: TowerSim = { step: (w, x, b) => {
  const t = x.t, st = x.st, { range, D, by } = b; t.ramp = clamp(1 - x.cd / st.period, 0, 1); if (x.cd > 0) return; const list = b.list(); if (!list.length) { x.cd = 0.1; return; }
  if (st.stun > 0) { x.cd = st.period; pulse(w, x, range); w.addZone('static', t.x, t.z, range, 0.6, by); w.blow(x, (k) => { for (const m of [...list]) { w.stun(m, st.stun, 'stun'); w.damage(m, st.dmg * D * k, 'spark', by, 4); } }); return; }
  const m = best(w, x, list); if (!m) return; x.cd = st.period; t.shotT = w.time; t.targetId = m.e.id; w.blow(x, (k) => chain(w, by, t.id, [t.x, b.y, t.z], m, st.count, st.dmg * D * k, 4.8));
} };
