/** Smoke that poisons whoever walks through it; a ball that bursts in the air; or fumes that make them forget which way they were going. */
import { best } from './pick';
import type { TowerSim } from './index';

export const sim: TowerSim = {
  step: (w, x, b) => {
    if (x.cd > 0) return; const t = x.t, st = x.st, t0 = w.time, { D, by } = b, list = b.list(); if (t.branch === 'a') {
      const m = best(w, x, list, (q) => (w.isAir(q) ? 40 : 0) - w.remaining(q) * 0.3 + (q.boss ? 10 : 0)); if (!m) { x.cd = 0.15; return; } x.cd = st.period; t.shotT = t0; t.targetId = m.e.id; const d = Math.hypot(m.e.x - t.x, m.e.z - t.z), tt = 0.45 + d * 0.035, p = w.predict(m, tt); t.aim = Math.atan2(p.x - t.x, p.z - t.z);
      w.blow(x, (k) => w.lob('mothball', by, t.x + Math.sin(t.aim) * b.out, b.y, t.z + Math.cos(t.aim) * b.out, p.x, p.z, tt, st.dmg * D * k, st.radius, 'blast', { ty: w.ground(p.x, p.z) + m.e.alt + m.h * 0.4, airMul: 1 + st.bonus, ap: 6, poison: st.dps * D * k, tower: x })); return;
    }
    const m = best(w, x, list, (q) => -w.remaining(q) * 0.4 - (q.poisonT > t0 + 1 ? 30 : 0) + (q.boss ? 6 : 0) + Math.min(12, q.e.hp / (st.dps * 6)) + (q.mode === 'raid' ? -20 : 0)); if (!m) { x.cd = 0.15; return; } x.cd = st.period; t.shotT = t0; t.targetId = m.e.id; const p = w.predict(m, 0.9);
    w.blow(x, (k) => w.addZone(t.branch === 'b' ? 'drowsy' : 'smoke', p.x, p.z, st.radius, 4.2, by, { dps: st.dps * D * k, src: 'smoke', mul: st.stun })); w.emit({ e: 'pulse', tower: t.id, type: t.type, x: p.x, z: p.z, r: st.radius });
  },
  zones: {
    smoke: { beat: 0.2, hit: (w, x, m) => w.poison(m, x.dps, 1.6, x.by) },
    drowsy: { beat: 0.2, hit: (w, x, m) => { w.poison(m, x.dps, 1.6, x.by); m.expose += 0.2; if (m.boss) w.slow(m, 0.6, 0.5); else if (m.expose > 0.7 && w.confuse(m, x.mul)) m.expose = 0; } },
  },
};
