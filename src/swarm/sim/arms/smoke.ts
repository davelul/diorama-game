/** The lavender censer: smoke in one's footsteps, mothballs later. */
import type { Area } from '../../types';
import type { Arm, ArmStats, AreaSpec, HeroX, SwarmWorld } from '../api';
import { blast, blow, fire, memory, used } from './common';

const mem = memory(() => ({ x: 1e9, z: 1e9, t: -9, ball: 0, live: [] as Area[] }));
function puff(w: SwarmWorld, me: HeroX, live: Area[], s: ArmStats, x: number, z: number, r: number, dur: number, evolved: boolean): void {
  const now = w.state.time; while (live.length && (live[0].dur <= 0 || now - live[0].bornT >= live[0].dur)) live.shift(); if (live.length >= (w.heroes.length > 2 ? 22 : 40)) { const a = live.shift()!; a.dur = Math.min(a.dur, now - a.bornT + 0.2); }
  live.push(w.area({ kind: 'smoke', owner: me.slot, src: 'censer', x, z, r, dur, beat: 0.4, evolved, onBeat: (m) => { w.ail(m, 'poison', s.v.poison, s.dmg * (evolved && m.flying ? 2 : 1), me.slot); if (s.v.slow > 0) w.ail(m, 'slow', 0.6, 1 - s.v.slow); } }));
}
export const censer: Arm = {
  tick(w, me, o, s, dt) {
    const m = mem(o), h = me.h, now = w.state.time, balls = s.v.balls > 0; if (o.cd > 0) { o.cd -= dt; return; }
    // a new puff where there is none yet: walkers draw a long trail, those who stand still keep one cloud
    const d = Math.hypot(h.x - m.x, h.z - m.z); if (d < s.area * (balls ? 1.3 : 1) && now - m.t < s.dur * 0.7) return; used(o, balls ? s.cd * 1.4 : s.cd); m.x = h.x; m.z = h.z; m.t = now; const back = h.dir + Math.PI, n = s.amount;
    fire(w, me, o, back);
    for (let i = 0; i < n; i++) {
      const side = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * s.area * 1.35, x = h.x + Math.sin(back) * 0.5 + Math.cos(back) * side, z = h.z + Math.cos(back) * 0.5 - Math.sin(back) * side;
      if (!balls) { puff(w, me, m.live, s, x, z, s.area, s.dur, false); continue; }
      const dir = back + w.rng.range(-0.7, 0.7), spec: AreaSpec = { kind: 'mothball', owner: me.slot, src: 'censer', x, z, r: 0.45, dir, dur: 0.75, evolved: true, step: (A, q) => { const k = 5 * (1 - (w.state.time - A.bornT) / 0.75); A.x += Math.sin(dir) * k * q; A.z += Math.cos(dir) * k * q; }, onEnd: (A) => {
        const b = blow(me, 'censer', { crit: s.crit, critMul: s.critMul, knock: 0.4 }, undefined, true); blast(w, A.x, A.z, s.area * 1.25, s.dmg * 1.6, b, true, (f) => { if (f.flying) w.hurt(f, s.dmg * 1.6, b); }); puff(w, me, m.live, s, A.x, A.z, s.area, s.dur, true);
      } }; w.area(spec);
    }
  },
  kill(w, me, o, s, m) { if (s.v.linger > 0 && m.poisonT > 0 && w.rng.chance(s.v.linger)) puff(w, me, mem(o).live, s, m.f.x, m.f.z, s.area * 0.75, s.dur * 0.6, o.evolved); },
};
