/** The great moments of awakened towers: keeps the clock, asks the tower when it is worth it, winds up, strikes. What happens then is in the tower's own file (TowerSim.act); who may wake what is in plots.ts. */
import { hasSig, wakeOf } from '@/content/towers';
import { REACT } from '../elements';
import { memory } from '../memory';
import { TOP_LEVEL } from '../types';
import { TICK, type TowerX, type World } from '../world';
import { benchOf, type Bench } from './core';
import { TOWER_SIM, type ActSim } from './index';

/** It has just been paid for: so long until it is up, and so long again until one sees what has been bought. */
export const FIRST = { up: 0.9, act: 3 } as const;
/** No card and no star brings it sooner than this share of its time. */
const SOONEST = 0.5;
/** The bow is being drawn right now, and nobody asks again until it is over. */
const mem = memory(() => ({ drawn: false }));

export const actOf = (x: TowerX): ActSim | undefined => { const A = TOWER_SIM[x.t.type].act; return !A || 'ready' in A ? A : A[x.t.branch === 'b' ? 'b' : 'a']; };
const everyOf = (x: TowerX): number => wakeOf(x.t.type, x.t.branch).every;
/** How much faster than written the clock of this one runs (oldmagic of the one it belongs to). The clock itself is kept in seconds as they are written, so a change of host and a new card do no harm to it. */
const pace = (w: World, x: TowerX): number => 1 / Math.max(SOONEST, w.heroes[x.t.by]?.m.act ?? 1);

/** Each step of an awakened tower that is not stuck. */
export function wakeStep(w: World, x: TowerX, b: Bench): void {
  const t = x.t, A = actOf(x); if (!A) { t.act = 0; return; } const every = everyOf(x), M = mem(x);
  if (w.state.phase === 'wave' && x.actCd > 0) { x.actCd -= TICK * pace(w, x); if (x.actCd <= 1e-6) { x.actCd = 0; t.act = 1; } }
  if (!M.drawn && w.state.tick % 15 === 0) t.act = 1 - Math.min(1, x.actCd / every);   // the ring round its foot, twice a second
  if (x.actCd > 0 || M.drawn || w.state.phase !== 'wave' || x.tick % 3) return;
  const g = A.ready(w, x, b); if (!g) return; M.drawn = true; x.actCd = every; t.act = 1;
  w.emit({ e: 'wake', id: t.id, t: A.warn, x: g.x, z: g.z, x2: g.x2, z2: g.z2, r: g.r });
  w.after(A.warn, () => {
    M.drawn = false; t.act = 1 - Math.min(1, x.actCd / every); if (!w.towers.includes(x) || t.level < TOP_LEVEL) return;
    // one purse for all it sets off, also seconds later; and it comes from nowhere in particular, so that no door helps
    w.with({ el: -1, great: { left: REACT.great }, jump: null }, () => w.mute(() => { const q = benchOf(w, x); A.go(w, x, q, g); if (A.sig && hasSig(t.craft)) A.sig(w, x, q, g); }));
  });
}
/** It wakes: the first great moment comes soon. */
export function awaken(x: TowerX): void { const every = everyOf(x); mem(x).drawn = false; x.actCd = Math.min(every, FIRST.up + FIRST.act); x.t.act = 1 - x.actCd / every; }
/** After a change of host only Tower.act has come along: the seconds that are left are reckoned from it. */
export function resumeAct(x: TowerX): void { const t = x.t; x.actCd = t.level >= TOP_LEVEL ? everyOf(x) * (1 - t.act) : 0; }
