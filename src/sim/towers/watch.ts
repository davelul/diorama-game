/** The Ballista: one bolt after another at whoever has come furthest; then one long bolt for the strongest, or a fan. */
import { followed } from '../bless';
import { face, pick } from './pick';
import type { TowerSim } from './index';

export const sim: TowerSim = { step: (w, x, b) => {
  if (x.cd > 0.12 && x.tick % 3) return; const t = x.t, st = x.st, strong = t.branch === 'a', list = b.list(), f = followed(w, list), D = b.D * (f ? 1 + f.k : 1); const m = pick(w, x, list, strong ? (q) => q.e.hp + q.e.shield + (q.boss ? 1e4 : 0) : undefined); t.targetId = m ? m.e.id : 0; if (!m) return;
  face(t, m, b.y, 0.55); if (x.cd > 0) return; x.cd += st.period; if (x.cd < 0) x.cd = 0; t.shotT = w.time; const y = b.y, a0 = Math.atan2(m.e.x - t.x, m.e.z - t.z), sx = t.x + Math.sin(a0) * b.out, sz = t.z + Math.cos(a0) * b.out;
  w.blow(x, (k) => {
    if (t.branch === 'b') for (let i = 0; i < st.count; i++) w.fire('pin', b.by, sx, y, sz, m, 30, st.dmg * D * k, 'arrow', { ap: st.ap, spread: (i - (st.count - 1) / 2) * 0.13, reach: b.range + 1.5, pierce: 1, quiet: i > 0 });
    else if (strong) w.fire('longshot', b.by, sx, y, sz, m, 58, st.dmg * D * k, 'bolt', { ap: st.ap, pierce: 1, reach: b.range + 3 }); else w.fire('pin', b.by, sx, y, sz, m, 34, st.dmg * D * k, 'arrow', { ap: st.ap });
  });
} };
