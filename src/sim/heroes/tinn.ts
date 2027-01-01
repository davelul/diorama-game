/** Tinn's rules: one enormous bolt, and guards who stand in the road. */
import { CHARMS } from '@/content/charms';
import { HEROES } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import type { Cast } from '../cast';
import { addSoldier } from '../soldiers';
import type { HeroX, World } from '../world';
import type { HeroSim } from './index';

function punch(w: World, x: HeroX, c: Cast): void {
  const h = x.h, dir = c.l.dir, y = w.ground(h.x, h.z) + 1.1, N = CHARMS.naileddown.v, D = CHARMS.doubleload.v, nail = x.m.qe === 'naileddown', S = shapeOf('punchbolt', 0, c.rank);
  const bolt = (k: number): void => { const s = w.fire('bolt', h.id, h.x + Math.sin(dir) * 0.6, y, h.z + Math.cos(dir) * 0.6, null, 30, c.B * c.n('mul') * k, 'bolt', { dir, reach: S.reach, pierce: 99, knock: nail ? 0 : c.n('knock'), w: S.r, ap: 12, hero: x, crit: true }); if (nail) { s.stun = N.stun; s.crack = N.brittle; s.crackT = N.brittleT; } };
  bolt(1); if (x.m.qe === 'doubleload') w.after(D.delay, () => { if (h.state === 'alive') { h.shotT = w.time; bolt(D.mul); } });
}
function holdTheLine(w: World, x: HeroX, c: Cast): void {
  const h = x.h; let b = 0, bs = 0, bd = 1e9; w.paths.forEach((p, i) => { const q = p.nearest(c.at.x, c.at.z); if (q.d < bd) { bd = q.d; b = i; bs = q.s; } });
  const p = w.paths[b], more = x.m.re === 'reserves', keg = x.m.re === 'powderkegs', n = more ? CHARMS.reserves.v.n : c.n('guards'); for (let i = 0; i < n; i++) { const row = i >> 2, q = p.at(bs + 0.4 + row * 1.1, ((i % 4) - (n - row * 4 > 3 ? 1.5 : 0.5)) * 0.85); addSoldier(w, 'guard', h.x + ((i % 4) - 1.5) * 0.5, h.z, q.x, q.z, c.n('guardHp') * w.team.barrier * (1 + 0.09 * (w.state.wave - 1)), { owner: h.id, by: h.id, dmg: c.n('guardDmg') * (c.B / HEROES.tinn.dmg), period: 0.8, ttl: c.n('dur') * (more ? 1 + CHARMS.reserves.v.dur : 1), src: x, slot: i, keg: keg ? CHARMS.powderkegs.v.r : 0, kegDmg: c.B * CHARMS.powderkegs.v.mul }); }
  for (const t of w.towers) if (t.t.type === 'pins') t.t.hp = t.t.maxHp; for (const q of w.state.soldiers) if (q.kind !== 'stag') q.hp = q.maxHp;
}
export const sim: HeroSim = { cast: { a: punch, r: holdTheLine } };
