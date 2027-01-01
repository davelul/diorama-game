/** Everybody near it works to its beat; one branch sings monsters to sleep. */
import { pulse } from './core';
import { hear } from './toybox';
import type { TowerSim } from './index';

export const sim: TowerSim = {
  step: (w, x, b) => {
    const t0 = w.time, st = x.st; if (st.stun > 0 && x.cd <= 0) { const l = b.list().filter((m) => m.sleepT < t0 && !m.boss).sort((a, c) => w.remaining(a) - w.remaining(c)).slice(0, st.count); if (l.length) { x.cd = st.period; pulse(w, x, b.range); for (const m of l) w.stun(m, st.stun, 'sleep'); } else x.cd = 0.2; }
    else if (st.stun === 0 && x.tick % 60 === 0 && w.state.phase === 'wave') pulse(w, x, b.range);
  },
  aid: (w, x) => { if (x.st.rate > 0) hear(w, x, 'music', x.st.bow); },
};
