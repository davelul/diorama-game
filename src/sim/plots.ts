/** Orders for the plots and for the Hearth: who may build what, what it costs, the coins that run in, and what stands there afterwards. */
import { RULES } from '@/content/rules';
import { lampCost } from '@/content/lamp';
import { priceOf, sellValue, TOWERS } from '@/content/towers';
import { holds } from '@/content/hand';
import { clamp } from '@/core/math';
import { order } from './bless';
import { improveLamp } from './lamp';
import { memory } from './memory';
import { signOf } from './setup';
import { makeTower, refresh, removeTower } from './towers';
import { BRANCH_LEVEL, HF, TOP_LEVEL, type Branch, type GameState, type Tower, type TowerId, type TowerLevel } from './types';
import { TICK, type HeroX, type TowerX, type World } from './world';

/** Parts of a coin that are still in the air, per plot and for the Hearth. */
const mem = memory(() => ({ carry: [] as number[], lamp: 0 }));
type Why = 'gold' | 'cooldown' | 'locked' | 'hand';
/** Tells the player that it does not work, but not thirty times a second. */
export function deny(w: World, x: HeroX, why: Why): void { if (w.time < x.deniedT) return; x.deniedT = w.time + 0.6; w.emit({ e: 'denied', by: x.h.id, why }); }
export const towerAt = (w: World, plot: number): TowerX | undefined => w.towers.find((t) => t.t.plot === plot);
const over = (s: GameState): boolean => s.phase === 'victory' || s.phase === 'defeat';

/** May this player put that tower here? Says why not. Somebody else's hand is no help. */
export function allowed(w: World, slot: number, plot: number, t: TowerId): boolean {
  const p = w.def.plots[plot], T = TOWERS[t], x = w.heroes[slot]; if (!p || !T || !x) return false; if ((T.plot === 'path') !== (p.kind === 'path')) { deny(w, x, 'locked'); return false; } if (!holds(x.h.hand, t)) { deny(w, x, 'hand'); return false; } return true;
}
/** Can this player wake that tower? Pure, for the ring asks it too. `asleep`: they have not learned how; `taken`: they have one awake already. Until awakenings are built everybody sleeps. */
export function mayWake(_s: GameState, _slot: number, _t: Tower): 'ok' | 'asleep' | 'taken' { return 'asleep'; }

/** Everything on prices that holds for the whole team right now. */
export function reprice(w: World): void { const s = w.state, inf = 1 + w.mut.inflation * s.towers.length; s.prices.build = w.team.build * w.mut.towerCost * inf; s.prices.upgrade = w.team.upgrade * w.mut.towerCost * inf; s.prices.sell = clamp(w.team.sell + w.mut.sell, 0.1, 1); s.prices.lamp = w.team.lampCost * w.mut.towerCost; s.prices.early = w.team.early; s.lamp.cost = lampCost(s); }
/** Keep the displayed price and target of every plot current. */
export function plotCosts(w: World): void {
  const s = w.state; for (let i = 0; i < s.plots.length; i++) {
    const q = s.plots[i], t = towerAt(w, i); if (!t) { q.up = false; q.branch = ''; q.cost = q.want ? priceOf(s, q.by, q.want, 1, '') : 0; continue; } const v = t.t;
    if (v.level >= TOP_LEVEL || (v.level === BRANCH_LEVEL && (q.by < 0 || mayWake(s, q.by, v) !== 'ok'))) { q.want = ''; q.up = false; q.cost = 0; q.branch = ''; continue; }
    q.want = v.type; q.up = true; if (v.level === BRANCH_LEVEL) q.branch = v.branch; else if (v.level < BRANCH_LEVEL - 1) q.branch = ''; q.cost = v.level === BRANCH_LEVEL - 1 && !q.branch ? 0 : priceOf(s, q.by, v.type, (v.level + 1) as TowerLevel, q.branch);
  }
}
/** Work on a plot is over, or nobody is behind it any more. */
const free = (w: World, i: number): void => { w.state.plots[i].by = -1; };

/** Chooses what the coins poured here will become, or which way a tower goes. */
export function select(w: World, x: HeroX, i: number, tower: TowerId, branch?: Branch): void {
  const s = w.state, q = s.plots[i]; if (!q || over(s)) return; const t = towerAt(w, i);
  if (t) { if (t.t.level === BRANCH_LEVEL - 1 && (branch === 'a' || branch === 'b')) { q.branch = branch; q.by = x.h.id; } } else if (allowed(w, x.h.id, i, tower)) { q.want = tower; q.by = x.h.id; x.latch = false; } plotCosts(w);
}
/** One tick of coins running in. */
export function pour(w: World, x: HeroX, i: number): void {
  const s = w.state, q = s.plots[i], M = mem(w); if (over(s)) return; const t = towerAt(w, i);
  if (q.by < 0 && (q.want || t)) { if (t && t.t.level === BRANCH_LEVEL) { if (mayWake(s, x.h.id, t.t) !== 'ok') return; } q.by = x.h.id; plotCosts(w); }
  if (!q.want || (q.cost <= 0 && q.up)) { if (q.up) deny(w, x, 'locked'); return; }
  const left = q.cost - q.poured; if (left > 0 && s.gold <= 0) { deny(w, x, 'gold'); return; }
  const c = M.carry[i] ?? 0; x.h.flags |= HF.POURING; M.carry[i] = c + Math.max(RULES.pourMin, q.cost * RULES.pourShare) * TICK; const n = Math.min(Math.floor(M.carry[i]), left, s.gold);
  if (n > 0) { M.carry[i] = Math.min(1, M.carry[i] - n); q.poured += n; s.gold -= n; s.stats.spent += n; coin(w, x, n, i, q.cost); }
  if (q.poured >= q.cost) { complete(w, i, x); for (const o of w.heroes) if (o.h.nearPlot === i) o.latch = true; }
}
/** A coin for the eye and the ear, every sixteenth of the price. */
function coin(w: World, x: HeroX, n: number, plot: number, cost: number): void { x.pourEv += n; if (x.pourEv >= Math.max(2, cost / 16)) { x.pourEv = 0; w.emit({ e: 'pour', plot, by: x.h.id }); } }
function complete(w: World, i: number, x: HeroX): void {
  const s = w.state, q = s.plots[i], cost = q.cost, owner = w.heroes[q.by] ?? x; q.poured = Math.max(0, q.poured - cost); const t = towerAt(w, i);
  if (q.up && t) {
    const v = t.t; if (v.level >= TOP_LEVEL) return; const br: Branch = v.level >= BRANCH_LEVEL - 1 ? q.branch || 'a' : ''; v.level = (v.level + 1) as TowerLevel; v.branch = br; if (v.level >= TOP_LEVEL) { v.by = owner.h.id; v.craft = signOf(owner.h.craft, v.type); } v.invested += cost; v.builtT = s.time; q.branch = '';
    refresh(w, t, true); w.emit({ e: 'upgrade', plot: i, tower: v.type, level: v.level, branch: br, by: x.h.id });
  } else if (!t && q.want) { const level = order(w, owner, q.want); makeTower(w, i, q.want, cost, owner.h.id, signOf(owner.h.craft, q.want), level); x.h.built++; s.stats.built++; w.emit({ e: 'build', plot: i, tower: q.want, by: x.h.id }); }
  free(w, i); reprice(w); plotCosts(w);
}
/** The whole rest of the price at once. */
function pay(w: World, x: HeroX, i: number): void { const s = w.state, q = s.plots[i]; const left = Math.max(0, q.cost - q.poured); if (s.gold < left) { deny(w, x, 'gold'); return; } s.gold -= left; s.stats.spent += left; q.poured = q.cost; complete(w, i, x); }
/** Builds, or raises what stands there, in one go. */
export function instant(w: World, x: HeroX, i: number, o: { tower?: TowerId; branch?: Branch }): void {
  const s = w.state, q = s.plots[i], t = towerAt(w, i); if (!q || over(s)) return;
  if (o.tower) { if (t || !allowed(w, x.h.id, i, o.tower)) return; q.want = o.tower; }
  else {
    if (!t || t.t.level >= TOP_LEVEL) return; if (t.t.level === BRANCH_LEVEL && mayWake(s, x.h.id, t.t) !== 'ok') { deny(w, x, 'locked'); return; }
    if (t.t.level === BRANCH_LEVEL - 1) { if (o.branch === 'a' || o.branch === 'b') q.branch = o.branch; if (!q.branch) { deny(w, x, 'locked'); return; } }
  } q.by = x.h.id; plotCosts(w); pay(w, x, i);
}
/** Gives back what the tower is worth, or what has been poured into the site. */
export function sell(w: World, x: HeroX, i: number): void {
  const s = w.state, q = s.plots[i], t = towerAt(w, i), by = x.h.id; if (!q || over(s)) return;
  if (t) { const v = sellValue(s, t.t) + q.poured; removeTower(w, t); s.gold += v; s.stats.sold++; w.emit({ e: 'sell', plot: i, gold: v, by }); } else if (q.poured > 0) { s.gold += q.poured; w.emit({ e: 'sell', plot: i, gold: q.poured, by }); }
  q.poured = 0; q.want = ''; free(w, i); reprice(w); plotCosts(w);
}
/** What this tower aims at from now on. */
export function setMode(w: World, x: HeroX, i: number, mode: number): void { const t = towerAt(w, i); if (!t || over(w.state)) return; if (!TOWERS[t.t.type].modes?.includes(mode)) { deny(w, x, 'locked'); return; } t.t.mode = mode; }
/** Somebody has left: what they ordered belongs to nobody now. */
export function leave(w: World, slot: number): void { w.state.plots.forEach((q, i) => { if (q.by === slot) free(w, i); }); plotCosts(w); }

// ---------- the Hearth ----------
/** One tick of coins running into its next step. */
export function pourLamp(w: World, x: HeroX): void {
  const s = w.state, l = s.lamp, M = mem(w); if (over(s) || l.cost <= 0) return; const left = l.cost - l.poured; if (left > 0 && s.gold <= 0) { deny(w, x, 'gold'); return; }
  x.h.flags |= HF.POURING; M.lamp += Math.max(RULES.pourMin, l.cost * RULES.pourShare) * TICK; const n = Math.min(Math.floor(M.lamp), left, s.gold);
  if (n > 0) { M.lamp = Math.min(1, M.lamp - n); l.poured += n; s.gold -= n; s.stats.spent += n; coin(w, x, n, -1, l.cost); }
  if (l.poured >= l.cost) { improveLamp(w, x.h.id); reprice(w); for (const o of w.heroes) if (o.h.nearLamp) o.latch = true; }
}
export function buyLamp(w: World, x: HeroX, near: boolean): void {
  const s = w.state, l = s.lamp; if (over(s) || x.h.state !== 'alive') return; if (l.cost <= 0 || !near) { deny(w, x, 'locked'); return; } const left = Math.max(0, l.cost - l.poured); if (s.gold < left) { deny(w, x, 'gold'); return; } s.gold -= left; s.stats.spent += left; improveLamp(w, x.h.id); reprice(w);
}
