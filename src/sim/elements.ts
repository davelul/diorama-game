/**
 * Elements: fire, frost, storm, wild. A hit leaves a mark, another element on top of it makes the two react (towers.md 1).
 * Nobody has to call anything for it: World.damage() marks with the element of whoever deals. Two kinds of blows do not pass there as blows, and say it themselves with touch():
 * what gnaws at a monster all the time (a cloud, the cold, a strip of fire: dot damage never marks) and what does no damage at all.
 */
import { elementOf } from '@/content/towers';
import * as bless from './bless';
import { weaponEl } from './heroes/core';
import { memory } from './memory';
import { root } from './states';
import { elCode, ELEMENTS, TICK } from './types';
import { Q, type Mob, type World } from './world';

export { elementOf, nearElement } from '@/content/towers';
export { elCode } from './types';

/** What is being dealt, beside the number. Whoever makes a shot, a zone, a soldier or an after() passes it on without thinking about it. */
export interface Deal {
  /** -1 = look it up from `by`, 0 = none, 1..4 = this one (ELEMENTS) */ el: number;
  /** one purse for everything an ability or a great act sets off, also seconds later: so many reactions are left in it */ great: { left: number } | null;
  /** Temper: a blow that goes on to the nearest other, in whose name, and how many times still */ jump: { by: number; left: number } | null;
}
/** seconds a mark lasts, and how that changes for the weak and the tough */
export const MARK = { dur: 4, weak: 1.5, tough: 0.5 } as const;
/** lock: no new mark after a reaction (bosses bossLock). own: a tower, or the weapon of a Warden, sets off one reaction in so many seconds. great: so many for one ability. large, boss: × on the one who reacts. pow: how the damage follows the health of the wave */
export const REACT = { lock: 6, bossLock: 4, own: 2.5, great: 12, large: 2, boss: 3, pow: 0.85 } as const;
/** The six, in the order of RunStats.react. hit: damage to the one who reacts; near: to others, within r, at most n of them; hold: seconds it is rooted; crack, crackFor: share of its armour that is gone, and for how long */
export const REACTIONS = [
  { id: 'steam', a: 'fire', b: 'frost', hit: 20, near: 0, r: 0, n: 0, hold: 0, crack: 0, crackFor: 0 },
  { id: 'blast', a: 'fire', b: 'storm', hit: 6, near: 6, r: 2.6, n: 99, hold: 0, crack: 0, crackFor: 0 },
  { id: 'wildfire', a: 'fire', b: 'wild', hit: 6, near: 6, r: 4, n: 3, hold: 0, crack: 0, crackFor: 0 },
  { id: 'shatter', a: 'frost', b: 'storm', hit: 14, near: 0, r: 0, n: 0, hold: 0, crack: 0.7, crackFor: 5 },
  { id: 'iceroots', a: 'frost', b: 'wild', hit: 7, near: 0, r: 0, n: 0, hold: 1.4, crack: 0, crackFor: 0 },
  { id: 'seeds', a: 'storm', b: 'wild', hit: 0, near: 7, r: 6, n: 3, hold: 0, crack: 0, crackFor: 0 },
] as const;
/** What is only said in words in towers.md 1.4. blast: armour it ignores, how far it throws them. wildfire: seconds it burns. shatter: seconds of standing still. iceroots: seconds until roots take the same one again, and what a boss gets instead. seeds: seconds in the air */
const HOW = { blastAp: 6, blastKnock: 0.5, burn: 3, shatterStun: 0.5, rootsAgain: 8, rootsBoss: { mul: 0.65, dur: 1.5 }, fly: 0.35 } as const;
/** One Thing Leads to Another: on to so many within so far, and how long the next reaction takes to come. Alchemy: coins in a wave, for the whole team. */
const CHAIN = { n: 2, r: 3, wait: 0.15 } as const, ALCHEMY = 14;
/** Weak and tough, after armour; bosses less of both. */
const BITE = { weak: 1.3, tough: 0.7, bossWeak: 1.2, bossTough: 0.8 } as const;
/** which reaction two elements make: PAIR[a × 5 + b], -1 = none */
const PAIR: readonly number[] = ((): number[] => { const p = new Array<number>(25).fill(-1); REACTIONS.forEach((r, k) => { const a = ELEMENTS.indexOf(r.a), b = ELEMENTS.indexOf(r.b); p[a * 5 + b] = p[b * 5 + a] = k; }); return p; })();
const WILD = 4, FIRE = 1, STORM = 3;

/** Wildfire on somebody: so much a second, for so long still, in whose name. */
interface Flame { m: Mob; dps: number; left: number; by: number }
/** What is on fire right now, and what Alchemy has paid in this wave. Lost with the host; four seconds later nobody knows. */
const mem = memory(() => ({ fires: [] as Flame[], wave: -1, paid: 0 }));
/** until when roots do not take this one again */
const rooted = memory(() => ({ until: -1 }));

// ---------- whose, and what ----------
/** The clock of rule 3 belongs to one tower, or to the weapon of one Warden. */
const owner = (w: World, by: number): { reactT: number; quick: number } | undefined => (by < 0 ? undefined : by < 100 ? w.heroes[by] : w.towerOf(by));
/** What the blows of this one carry when nobody has said otherwise. */
function carried(w: World, by: number): number { if (by < 0) return 0; if (by < 100) { const h = w.heroes[by]; return h ? weaponEl(w, h) : 0; } const t = w.towerOf(by); return t ? t.el || elCode(elementOf(t.t)) : 0; }
const life = (w: World, m: Mob, el: number): number => MARK.dur * w.mut.markT * (m.d.weak === ELEMENTS[el] ? MARK.weak : m.d.tough === ELEMENTS[el] ? MARK.tough : 1);
/** Does it wear a mark that still holds? */
const worn = (w: World, m: Mob): boolean => m.e.mark > 0 && m.markT > w.time;
function put(w: World, m: Mob, el: number, by: number): void { m.e.mark = el; m.markT = w.time + life(w, m, el); m.markBy = by; m.last = el; }
/** The mark is used up by another element; says which reaction that makes. */
function use(w: World, m: Mob, el: number): number { const k = PAIR[m.e.mark * 5 + el]; m.last = el; m.e.mark = 0; m.markT = -1; m.reactT = w.time + (m.boss ? REACT.bossLock : REACT.lock); return k; }

// ---------- marks ----------
/** Called first in World.damage(), before armour. */
export function mark(w: World, m: Mob, el: number, by: number, great: Deal['great']): void {
  if (!(el > 0) || m.dead || m.burrow > 0 || w.safe(m)) return; const t = w.time; if (m.reactT > t) return;   // has just reacted: nothing sticks
  if (!worn(w, m) || m.e.mark === el) { put(w, m, el, by); return; }
  // another element on top. Not now? Then the old mark stays as it is
  if (great) { if (great.left <= 0) return; great.left--; }
  else if (by >= 0) { const o = owner(w, by); if (!o || o.reactT > t) return; o.reactT = t + REACT.own * (1 - o.quick); }
  react(w, m, use(w, m, el), by);
}
/** For whoever works on a monster without a blow: marks it with what is being dealt right now (World.deal), or with what `by` carries. */
export function touch(w: World, m: Mob, by: number): void { const D = w.deal; mark(w, m, D.el >= 0 ? D.el : carried(w, by), by, D.great); }
/** Takes the mark away without a reaction and without the pause. True if there was one. */
export function spend(m: Mob): boolean { if (!(m.e.mark > 0)) return false; m.e.mark = 0; m.markT = -1; m.ripe = 0; return true; }
/** The mark begins anew, and what it sets off is so much harder (star bow5). Without a mark nothing happens. */
export function renew(m: Mob, harder = 0.25): void { if (m.e.mark > 0) { m.markT = Infinity; m.ripe = harder; } }   // how long that is, tickElements works out: it knows the time
/** Weak and tough. 1 when el is 0. */
export function elementMul(w: World, m: Mob, el: number): number {
  if (!(el > 0)) return 1; const e = ELEMENTS[el]; return m.d.weak === e ? (m.boss ? BITE.bossWeak : BITE.weak) + w.team.weak : m.d.tough === e ? (m.boss ? BITE.bossTough : BITE.tough) : 1;
}
/** In which order an area hit goes through its list, so that the clock of `by` is not spent on the smallest: whoever of those with another mark has most health comes first, everybody else keeps their place. Called in blast(), in sim/zones.ts and in within(), and by nobody else. el -1 = what `by` carries. */
export function order(w: World, list: Mob[], el: number, by: number): Mob[] {
  if (el < 0) el = carried(w, by); if (el <= 0 || list.length < 2 || w.deal.great) return list; const o = owner(w, by), t = w.time; if (!o || o.reactT > t) return list;
  let b = -1, bh = -1; for (let i = 0; i < list.length; i++) { const m = list[i]; if (m.dead || m.e.mark === el || m.reactT > t || !worn(w, m)) continue; const h = m.e.hp + m.e.shield; if (h > bh) { bh = h; b = i; } }
  if (b > 0) { const m = list[b]; for (let i = b; i > 0; i--) list[i] = list[i - 1]; list[0] = m; } return list;
}
/** Every step, before the towers: marks run out, and what has caught wildfire burns. */
export function tickElements(w: World): void {
  const t = w.time; for (const m of w.mobs) if (m.e.mark > 0) { if (m.markT === Infinity) m.markT = t + life(w, m, m.e.mark); else if (m.markT <= t) { m.e.mark = 0; m.ripe = 0; } }
  const M = mem(w); if (!M.fires.length) return; let out = false;
  bare(w, () => { for (const f of M.fires) {
    const m = f.m; if (m.dead) { out = true; continue; } const d = Math.min(TICK, f.left); f.left -= TICK; if (f.left <= 1e-6) out = true;
    if (m.burnT <= t) { m.burn = m.burnN = 0; m.burnT = t + TICK * 1.5; }   // it is seen to burn, and whatever else burns on it goes its own way
    w.state.stats.reactDmg += w.damage(m, f.dps * d, 'react', f.by, 0, false, true);
  } }); if (out) M.fires = M.fires.filter((f) => !f.m.dead && f.left > 1e-6);
}

// ---------- the six ----------
/** A reaction carries no element, sets nothing else off and comes from nowhere in particular. */
const bare = (w: World, f: () => void): void => w.with({ el: 0, great: null, jump: null }, () => w.mute(f));
/** Everybody else within r, the nearest first. */
const others = (w: World, m: Mob, r: number): Mob[] => { const x = m.e.x, z = m.e.z, d = (o: Mob): number => (o.e.x - x) ** 2 + (o.e.z - z) ** 2; return w.query(x, z, r, Q.elements).filter((o) => o !== m).sort((a, b) => d(a) - d(b) || a.e.id - b.e.id); };
/** How hard: as the health of the wave grows, like the mechanisms of the islands. */
const size = (w: World): number => Math.max(1, w.hpMul ** REACT.pow) * w.mut.react;
const weight = (m: Mob): number => (m.boss ? REACT.boss : m.elite || m.d.cost >= 8 ? REACT.large : 1);
/** k = which of the six. The blow itself falls one tick later (w.after(0)), so that the hit that caused it is over. */
export function react(w: World, m: Mob, k: number, by: number): void { set(w, m, k, by, { left: w.team.react.chain }, 0); }
function set(w: World, m: Mob, k: number, by: number, chain: { left: number }, wait: number): void {
  const R = w.state.stats, ripe = 1 + m.ripe; m.ripe = 0; R.reactions++; R.reactKinds |= 1 << k; R.react[k]++; w.after(wait, () => burst(w, m, k, by, ripe, chain));
}
function burst(w: World, m: Mob, k: number, by: number, ripe: number, chain: { left: number }): void {
  const R = REACTIONS[k], C = w.team.react, t = w.time, S = size(w) * ripe, K = S * weight(m), stats = w.state.stats, x = m.e.x, z = m.e.z, y = m.y; let n = 0;
  const hurt = (o: Mob, dmg: number, ap = 0): void => { stats.reactDmg += w.damage(o, dmg, 'react', by, ap); }, hold = (o: Mob, share: number): void => { const M = rooted(o); if (o.dead || (!o.boss && M.until > t)) return; M.until = t + HOW.rootsAgain; root(w, o, (R.hold + C.holdT) * share, { mul: HOW.rootsBoss.mul, dur: (HOW.rootsBoss.dur + C.holdT) * share }); };
  bare(w, () => {
    if (R.id === 'steam') { hurt(m, R.hit * K, 99); if (C.steamR > 0) for (const o of others(w, m, C.steamR)) { n++; hurt(o, R.hit * S * C.steamMul, 99); } }
    else if (R.id === 'blast') {
      const near = others(w, m, R.r * C.blastR); if (!m.boss) w.knock(m, HOW.blastKnock); hurt(m, R.hit * K * C.blastDmg, HOW.blastAp);
      for (const o of near) { n++; if (!o.boss) w.knock(o, HOW.blastKnock); hurt(o, R.near * S * C.blastDmg, HOW.blastAp); }
    } else if (R.id === 'wildfire') {
      kindle(w, m, (R.hit * K) / HOW.burn, HOW.burn * C.fireT, by);
      for (const o of others(w, m, R.r)) { if (n >= R.n + C.fireN) break; n++; kindle(w, o, (R.near * S) / HOW.burn, HOW.burn * C.fireT, by); if (!worn(w, o) && o.reactT <= t) put(w, o, FIRE, by); }
    } else if (R.id === 'shatter') { m.crackT = Math.max(m.crackT, t + R.crackFor); hurt(m, R.hit * K); if (!m.boss) w.stun(m, HOW.shatterStun, 'stun'); }
    else if (R.id === 'iceroots') { const near = C.holdNext > 0 ? others(w, m, C.holdNext)[0] : undefined; hurt(m, R.hit * K); hold(m, 1); if (near) { n++; hold(near, 0.5); } }
    else { const all = R.n + C.seedN; for (const o of others(w, m, R.r)) { if (n >= all) break; n++; seed(w, x, y, z, o, R.near * S, by); } if (n < all && !m.dead) seed(w, x, y, z, m, R.near * K, by); }
  });
  w.emit({ e: 'react', k, id: m.e.id, x, y, z, by, n });
  if (C.coins > 0) { const M = mem(w), wave = w.state.wave; if (M.wave !== wave) { M.wave = wave; M.paid = 0; } const c = Math.min(C.coins, ALCHEMY - M.paid); if (c > 0) { M.paid += c; w.extra(c, x, z); } }
  w.with({ el: 0, great: null, jump: null }, () => bless.reaction(w, k, m, by)); if (chain.left > 0) pass(w, m, by, chain);
}
/** Two fires on the same one burn off together: nothing of either is lost. */
function kindle(w: World, m: Mob, dps: number, dur: number, by: number): void {
  if (m.dead) return; const F = mem(w).fires, f = F.find((q) => q.m === m && q.left > 0); if (!f) { F.push({ m, dps, left: dur, by }); return; } const sum = f.dps * f.left + dps * dur; f.left = Math.max(f.left, dur); f.dps = sum / f.left; f.by = by;
}
/** It flies for a moment and does not miss. */
function seed(w: World, x: number, y: number, z: number, o: Mob, dmg: number, by: number): void {
  const p = w.predict(o, HOW.fly), marks = w.team.react.seedMark;
  w.lob('seed', by, x, y, z, p.x, p.z, HOW.fly, 0, 0, 'react', { ty: o.y, quiet: true, onLand: () => { bare(w, () => { w.state.stats.reactDmg += w.damage(o, dmg, 'react', by); }); if (marks && !(worn(w, o) && o.e.mark === STORM)) mark(w, o, WILD, by, null); } });   // seeds never come from seeds
}
/** One Thing Leads to Another: the last mark goes on to those beside it, outside everybody's clock. */
function pass(w: World, m: Mob, by: number, chain: { left: number }): void {
  const el = m.last; let n = 0; for (const o of others(w, m, CHAIN.r)) { if (n >= CHAIN.n || chain.left <= 0) return; if (o.dead || o.reactT > w.time) continue; n++; if (!worn(w, o) || o.e.mark === el) put(w, o, el, by); else { chain.left--; set(w, o, use(w, o, el), by, chain, CHAIN.wait); } }
}
