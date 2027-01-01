/** Sends soldiers out to the nearest road: three of tin, one who cracks nuts, or a band with a drummer who hurries everybody near the box. */
import { clamp } from '@/core/math';
import { addSoldier } from '../soldiers';
import { TICK, type TowerX, type World } from '../world';
import type { TowerSim } from './index';

export const sim: TowerSim = {
  step: (w, x, { D }) => {
    const st = x.st, t = x.t, r = x.rally, nut = t.branch === 'a'; if (!r) return; x.soldiers = x.soldiers.filter((s) => s.s.hp > 0); if (x.respawn > 0) x.respawn -= TICK * x.rate;
    if (x.soldiers.length < st.count && x.respawn <= 0) {
      const i = [0, 1, 2, 3, 4, 5].find((k) => !x.soldiers.some((s) => s.slot === k)) ?? 0; const p = w.paths[r.path], drum = t.branch === 'b' && i === 0; const c = p.at(clamp(r.s + (drum ? 1.8 : i > 2 ? 1.1 : 0), 0, p.length), nut || drum ? 0 : (((i % 3) + (i > 2 ? 0.5 : 0)) - 1) * 1.05);
      const sx = addSoldier(w, nut ? 'nutcracker' : drum ? 'drummer' : 'tin', t.x, t.z, c.x, c.z, st.hp * w.team.barrier, { owner: 100 + t.id, by: 100 + t.id, dmg: st.dmg * D, period: st.period, cleave: nut ? st.radius : 0, ap: st.ap, src: x, slot: i }); x.soldiers.push(sx);
      if (x.muster > 0) x.muster--; x.respawn = x.muster > 0 || w.state.phase === 'build' ? 0.5 : nut ? 14 : 5; t.shotT = w.time;
    } else if (x.soldiers.length >= st.count) x.respawn = Math.max(x.respawn, nut ? 14 : 5);
  },
  /** the drummer, while he is on his feet */
  aid: (w, x) => { if (x.st.rate > 0 && x.soldiers.some((q) => q.s.hp > 0 && q.s.kind === 'drummer')) hear(w, x, 'drum', x.st.rate); },
  fresh: (w, x) => { for (const s of w.soldiers) if (s.src === x) s.s.hp = 0; x.soldiers = []; x.respawn = 0; x.muster = x.st.count; },
};
/** Whoever is within earshot: towers work faster, and Wardens attack faster by `bow`. Of several the strongest counts. */
export function hear(w: World, b: TowerX, kind: 'drum' | 'music', bow: number): void {
  const st = b.st, r2 = b.range * b.range; for (const x of w.towers) if (x !== b && (x.t.x - b.t.x) ** 2 + (x.t.z - b.t.z) ** 2 < r2) x[kind] = Math.max(x[kind], st.rate);
  for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - b.t.x) ** 2 + (h.h.z - b.t.z) ** 2 < r2) h.aura = Math.max(h.aura, bow);
}
