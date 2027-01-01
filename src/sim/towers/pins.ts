/** Stands across the road and is bitten. Mends a little with the right card, slows those who come near it, or pricks them all. */
import { Q, TICK } from '../world';
import type { TowerSim } from './index';

export const sim: TowerSim = {
  step: (w, x, { range, D, by }) => {
    const t = x.t, st = x.st; if (w.team.mend > 0 && t.hp < t.maxHp) t.hp = Math.min(t.maxHp, t.hp + t.maxHp * w.team.mend * TICK);
    if (st.slow < 1) { for (const m of w.query(t.x, t.z, range, Q.towers)) if (!w.isAir(m)) m.aura = Math.min(m.aura, st.slow); if (!x.zone) x.zone = w.addZone('sticky', t.x, t.z, range, 1e6, by).z; }
    if (t.branch === 'a' && x.cd <= 0) { x.cd = st.period; w.blow(x, (k) => { let n = 0; for (const m of [...w.query(t.x, t.z, 1.7, Q.towers)]) if (!w.isAir(m)) { w.damage(m, st.dmg * 0.55 * D * k, 'thorn', by, 4); n++; } if (n) t.shotT = w.time; }); }
  },
  calm: (_w, x) => { x.t.hp = x.t.maxHp; },
};
