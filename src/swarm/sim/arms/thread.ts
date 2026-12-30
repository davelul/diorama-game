/** Needle and thread: it leaps, and what it leaps over is sewn. */
import type { Area, Shot } from '../../types';
import type { Arm, AreaSpec, FoeX, SwarmWorld } from '../api';
import { blow, closest, few, fire, memory, pose, ready, thin, toward, used } from './common';

const mem = memory(() => ({ hang: [] as Area[] }));
const over = (w: SwarmWorld, a: Area): boolean => a.dur <= 0 || w.state.time - a.bornT >= a.dur;
export const needle: Arm = {
  tick(w, me, o, s, dt) {
    if (!ready(o, dt)) return; const h = me.h, n = few(w, s.amount), l = closest(w, h.x, h.z, 11, n); if (!l.length) return; const dmg = s.dmg * thin.times, m = mem(o); used(o, s.cd); const first = toward(h.x, h.z, l[0].f.x, l[0].f.z); pose(w, me, o, first, s.cd); fire(w, me, o, first);
    // more thread than the air has room for: fewer, thicker ones
    const most = w.heroes.length > 2 ? 16 : 36, thick = Math.max(1, n * s.bounce * (s.v.web > 0 ? 2 : 1) * s.dur / s.cd / most), hung = (x0: number, z0: number, x1: number, z1: number): void => {
      const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.6 || len > 12) return; while (m.hang.length && over(w, m.hang[0])) m.hang.shift(); if (m.hang.length >= most) { const a = m.hang.shift()!; a.dur = Math.min(a.dur, w.state.time - a.bornT + 0.15); }
      const spec: AreaSpec = { kind: 'thread', owner: me.slot, src: 'needle', x: x0, z: z0, dir: toward(x0, z0, x1, z1), len, r: 0.28, dur: s.dur, dmg: dmg * s.v.cut * thick, beat: 0.35, evolved: o.evolved }; if (s.v.slow > 0) spec.onBeat = (q): void => w.ail(q, 'slow', 0.5, 1 - s.v.slow); m.hang.push(w.area(spec));
    };
    for (let i = 0; i < n; i++) {
      const t = l[i % l.length], px: number[] = [], pz: number[] = []; let last: FoeX | null = null;
      w.shoot({ kind: 'needle', owner: me.slot, src: 'needle', x: h.x, z: h.z, h: 1, dir: toward(h.x, h.z, t.f.x, t.f.z) + (i < l.length ? 0 : 0.25 * i), speed: s.speed, r: 0.34, life: 2.4, dmg, bounce: s.bounce, crit: s.crit, critMul: s.critMul, evolved: o.evolved, onHit: (q: FoeX, _s: Shot) => {
        const x = q.f.x, z = q.f.z, k = px.length; if (k) hung(px[k - 1], pz[k - 1], x, z); if (s.v.web > 0 && k > 1) hung(px[k - 2], pz[k - 2], x, z); px.push(x); pz.push(z); last = q;
      }, onEnd: () => {
        // nobody else to leap to: it sews the same one, stitch upon stitch
        const f = last, left = Math.min(6, s.bounce + 1 - px.length); if (!f || left <= 0) return; for (let k = 1; k <= left; k++) w.after(k * 0.11, () => { if (!f.dead) w.hurt(f, dmg * 0.6, blow(me, 'needle', s)); });
      } });
    }
  },
};
