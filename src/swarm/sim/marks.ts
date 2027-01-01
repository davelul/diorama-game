/** Elements on those with a name (content/elements.ts). A hit that carries one leaves its mark; another one uses both up, and a third thing happens, for the most part to those who stand around. Everybody else burns and freezes as ever and carries nothing. */
import { ENEMIES } from '@/content/enemies';
import { CAST_EL, ELEMENT_OF, MARKS, MARK_IDS, REACT, RESTING, ULT_EL, reactionOf, type Mark } from '../content/elements';
import type { HeroId, HurtSrc, WeaponId } from '../types';
import type { FoeX } from './api';
import { blow, force, slowTo } from './arms/common';
import type { Mob, World } from './world';

export interface Reaction { k: number; m: Mob; by: number }
/** What this blow carries, 0 = nothing, and in `bend.times` what that is worth against this monster: weak and tough only count here, where one can see who it is. */
export const bend: { (m: FoeX, src: HurtSrc, hero: HeroId): Mark | 0; times: number } = Object.assign((m: FoeX, src: HurtSrc, hero: HeroId): Mark | 0 => {
  const el = (src === 'cast' ? CAST_EL[hero] : src === 'ult' ? ULT_EL[hero] : ELEMENT_OF[src as WeaponId]) ?? 0; bend.times = 1; if (el) { const d = ENEMIES[m.type], id = MARK_IDS[el]; if (d.weak === id) bend.times = MARKS.weak; else if (d.tough === id) bend.times = MARKS.tough; } return el;
}, { times: 1 });
/** it has been hit by something with an element, and still stands */
export function mark(w: World, m: Mob, el: Mark, by: number): void {
  const f = m.f, had = f.mark ?? 0; if (had === RESTING) return; if (had && had !== el) { f.mark = RESTING; m.markT = w.now + (m.boss ? MARKS.bossRest : MARKS.rest); w.reacts.push({ k: reactionOf(had, el), m, by }); return; }
  f.mark = el; m.markT = w.now + MARKS.dur;
}
/** a mark, or the rest from them, is over */
export const fades = (w: World, m: Mob): void => { if (w.now >= m.markT) m.f.mark = 0; };
/** So many a step; the others wait their turn. */
export function stepReactions(w: World): void { const l = w.reacts; for (let n = 0; l.length && n < MARKS.most; n++) react(w, l.shift()!); }
function react(w: World, r: Reaction): void {
  const me = w.heroes[r.by], m = r.m, x = m.f.x, z = m.f.z; if (!me || r.k < 0) return; w.src = 'react'; w.emit({ e: 'react', k: r.k, x, z, by: r.by });
  const B = (n: number): number => force(w, me, n), q = (knock = 0, pure = false): ReturnType<typeof blow> => blow(me, 'react', { crit: 0, critMul: 2, knock }, { x, z }, pure);
  /** everybody around, and itself when it is meant */ const all = (rr: number, dmg: number, self: boolean, knock: number, also?: (o: FoeX) => void): void => { const o = q(knock); for (const e of w.query(x, z, rr)) { if (e === m && !self) continue; if (dmg > 0 && w.hurt(e, dmg, o)) continue; also?.(e); } };
  switch (r.k) {
    case 0: { const R = REACT.steam; w.hurt(m, B(R.self), q(0, true)); all(R.r, B(R.others), false, 0, (e) => w.ail(e, 'stun', R.stun)); return; }
    case 1: all(REACT.blast.r, B(REACT.blast.all), true, REACT.blast.knock); return;
    case 2: { const R = REACT.wildfire, dps = B(R.dps); all(R.r, 0, true, 0, (e) => w.ail(e, 'burn', R.dur, dps, r.by)); return; }
    case 3: { const R = REACT.shatter; m.softT = w.now + R.dur; w.hurt(m, Math.min(m.f.maxHp * (m.boss ? R.boss : R.share), B(R.most)), q(0, true)); all(R.r, B(R.others), false, 0); return; }
    case 4: { const R = REACT.iceroots; all(R.r, B(R.all), true, 0, (e) => { if (e.boss) slowTo(w, e, R.bossK, R.bossT); else w.ail(e, 'freeze', R.freeze); }); return; }
    case 5: { const R = REACT.seeds, l: FoeX[] = []; for (const e of w.query(x, z, R.r)) { const d = (e.f.x - x) ** 2 + (e.f.z - z) ** 2; let i = l.length; if (i >= R.n && d >= (l[i - 1].f.x - x) ** 2 + (l[i - 1].f.z - z) ** 2) continue; if (i >= R.n) l.pop(); i = l.length; while (i > 0 && (l[i - 1].f.x - x) ** 2 + (l[i - 1].f.z - z) ** 2 > d) i--; l.splice(i, 0, e); } const o = q(); for (const e of l) w.hurt(e, B(R.each), o); return; }
  }
}
