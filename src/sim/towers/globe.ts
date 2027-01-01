/** The Frost Spire: cold for everybody in range, and with one branch a ring of ice now and then. */
import { Q, TICK } from '../world';
import { pulse } from './core';
import type { TowerSim } from './index';

export const sim: TowerSim = { step: (w, x, b) => {
  const t = x.t, st = x.st, t0 = w.time, { range, D, by } = b, list = b.list(); for (const m of list) { m.aura = Math.min(m.aura, st.slow); m.coldT = t0 + 0.3; if (st.brittle > 0) { m.brittle = Math.max(m.brittleT > t0 ? m.brittle : 0, st.brittle); m.brittleT = Math.max(m.brittleT, t0 + 0.3); } }
  if (x.tick % 6 === 0) w.blow(x, (k) => { for (const m of [...list]) w.damage(m, st.dps * D * TICK * 6 * x.rate * k, 'frost', by, 0, false, true); });
  t.targetId = list.length ? list[0].e.id : 0;
  if (st.stun > 0 && x.cd <= 0 && list.some((m) => !m.dead)) { x.cd = st.period; pulse(w, x, range); w.addZone('frost', t.x, t.z, range, 0.9, by); w.blow(x, (k) => { for (const m of [...w.query(t.x, t.z, range, Q.towers)]) { w.stun(m, st.stun, 'freeze'); w.damage(m, st.dmg * D * k, 'frost', by, 0); } }); }
  else if (st.stun === 0 && x.cd <= 0 && list.length) { x.cd = 2.4; pulse(w, x, range); }
} };
