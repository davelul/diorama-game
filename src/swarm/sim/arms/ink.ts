/** The ink staff: drops that find their way, ink that stays, and the last word. */
import type { Arm, ShotSpec } from '../api';
import { blast, blow, closest, few, fire, meant, memory, pose, ready, thin, toward, used } from './common';

const mem = memory(() => ({ t: 0, n: 0 })); const AHEAD = Math.PI / 3, LIFE = 1.5;
export const quill: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h, n = few(w, s.amount), dmg = s.dmg * thin.times, hand = meant(w, me, o, 13), dir = hand ? hand.dir : 0, who = hand ? hand.m : null, l = hand ? closest(w, h.x, h.z, 13, n, dir, AHEAD) : closest(w, h.x, h.z, 13, n); if (!hand && !l.length) return;
    // with a hand on it they all leave that way and look for somebody there; with nobody there they fly on, and look around from half way
    used(o, s.cd); const first = hand ? dir : toward(h.x, h.z, l[0].f.x, l[0].f.z); pose(w, me, o, first, s.cd); fire(w, me, o, first);
    for (let i = 0; i < n; i++) {
      const t = !l.length ? null : i === 0 && who ? who : l[i % l.length], a = first + (n > 1 ? (i / (n - 1) - 0.5) * (hand ? 0.9 : 1.7) : 0), q = blow(me, 'quill', s, undefined, true);
      const spec: ShotSpec = { kind: 'ink', owner: me.slot, src: 'quill', x: h.x, z: h.z, h: 1.4, dir: a, speed: s.speed, r: 0.35, life: LIFE, dmg: 0, homing: t ? 9 : 0, target: t ? t.f.id : -1, evolved: o.evolved, onEnd: (x, z) => { blast(w, x, z, s.area, dmg, q, o.evolved, (m) => w.ail(m, 'ink', s.dur)); } }; w.shoot(spec); if (!t) w.after(LIFE / 2, () => { spec.homing = 9; });
    }
  },
  deal(_w, _me, _o, s, m, dmg) { return m.inkT > 0 ? dmg * (1 + s.v.more) : dmg; },
  kill(w, me, o, s, m) {
    if (!(m.inkT > 0) || !(s.v.spill > 0)) return; const k = mem(o); const t = w.state.time; k.n = Math.min(6, k.n + (t - k.t) * 13); k.t = t; if (k.n < 1) return; k.n--;   // a hundred last words in one breath are one word too many
    const x = m.f.x, z = m.f.z, next = s.v.next > 0; w.after(0.1, () => { blast(w, x, z, s.area * (next ? 1.25 : 1.05), s.dmg * s.v.spill, blow(me, 'quill', { crit: 0, critMul: 2, knock: 0 }, undefined, true), next, next ? (q) => w.ail(q, 'ink', s.dur) : undefined); });
  },
};
