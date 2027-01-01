/** Pins in a ring. One question to the world per step, whatever their number. */
import type { Area } from '../../types';
import type { Arm } from '../api';
import { TAU, aura, blow, memory } from './common';

const mem = memory(() => ({ a: null as Area | null, hit: new Map<number, number>(), out: 0, t: 0, dir: 0, r: 2.5, tidy: 0 }));
/** seconds it takes the hedgehog to shoot its pins out and have them back */ const TRIP = 0.95;
export const pins: Arm = {
  tick(w, me, o, s, dt) {
    const m = mem(o), h = me.h, now = w.state.time, hedgehog = s.v.out > 0; o.cd = hedgehog ? Math.max(0, m.t) : 0; o.cdMax = hedgehog ? s.v.out : 1;
    if (hedgehog) { if (m.out > 0) m.out -= dt; else if ((m.t -= dt * h.stats.haste) <= 0 && w.nearest(h.x, h.z, s.area * 3.2)) { m.t = s.v.out; m.out = TRIP; w.emit({ e: 'fire', by: me.slot, weapon: 'pins', evolved: true, x: h.x, z: h.z, dir: m.dir, r: s.area * 3.4, arc: TAU, step: 1 }); } }
    const out = m.out > 0 ? Math.sin((1 - m.out / TRIP) * Math.PI) : 0; m.r = s.area * (1 + 2.4 * out); m.dir += s.speed * dt * (1 - 0.7 * out);
    m.a = aura(w, m.a, () => ({ kind: 'pinsring', owner: me.slot, src: 'pins', x: h.x, z: h.z, to: me.slot, r: s.area, dir: m.dir, dur: 1e9, v: s.amount, evolved: o.evolved, step: (A) => { A.dir = m.dir; A.r = m.r; } })); m.a.v = s.amount; m.a.evolved = o.evolved;
    const n = s.amount, R = m.r, q = { ...blow(me, 'pins', s, h), way: true }, dmg = s.dmg * (out > 0.1 ? 1.4 : 1), each = TAU / n, wait = s.cd;
    for (const f of w.query(h.x, h.z, R + 0.35)) {
      const dx = f.f.x - h.x, dz = f.f.z - h.z, d = Math.sqrt(dx * dx + dz * dz); if (d + f.r < R - 1) continue; const a = Math.atan2(dx, dz) - m.dir, k = a - Math.round(a / each) * each; if (Math.abs(k) * Math.max(d, 0.5) > 0.17 * s.area + f.r) continue;
      const t = m.hit.get(f.f.id); if (t !== undefined && now - t < wait) continue; m.hit.set(f.f.id, now); w.hurt(f, dmg, q);
    }
    w.smash(h.x + Math.sin(m.dir) * R, h.z + Math.cos(m.dir) * R, 0.5, me.slot);
    if (s.v.catch > 0) for (const p of w.state.shots) if (p.owner < 0 && p.life > 0 && (p.x - h.x) ** 2 + (p.z - h.z) ** 2 < (R + 0.3) ** 2) p.life = 0;
    if ((m.tidy -= dt) <= 0) { m.tidy = 3; for (const [id, t] of m.hit) if (now - t > 2) m.hit.delete(id); }
  },
  drop(_w, _me, o) { const m = mem(o); if (m.a) m.a.dur = 0; },
};
