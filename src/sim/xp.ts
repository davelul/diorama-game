/** What the team learns in a run: levels, and from them points for the abilities (growth.md 2). The level comes like a clock, the same for everybody: nothing that slips past is lost for it, it only comes when the wave is over. What is done well is paid in charge for the great ability instead. */
import { ENEMIES, type EnemyDef } from '@/content/enemies';
import { CUM, levelAt, LEVELS, mayRank, pointsOf, purse } from '@/content/growth';
import { maxCharges } from './cast';
import * as draft from './draft';
import { HERO_SIM } from './heroes';
import { memory } from './memory';
import { SLOTS, type AbilitySlot, type EnemyId, type Form } from './types';
import type { WavePlan } from './waves';
import type { HeroX, Mob, World } from './world';

/** Coins on the side that may be handed out in a wave, for the whole team. */
export const EXTRA = 25;
/** Charge for something well done, and how many crowned ones of a wave count. */
const BOON = { charge: 0.1, crowned: 2 };
/** Two sums of many small numbers never quite meet. */
const EPS = 1e-6, FULL = CUM[LEVELS - 1];
/** total: where the team stands when everything of the waves so far has been felled. lamp: damage to the Hearth when the wave began. rich: crowned ones that have counted. rung: the wave that was rung in early. plan: the wave that is running. name, big: who counts as its big name ('boss' = every boss by nature), and how many of them have not come out yet. */
const mem = memory(() => ({ total: 0, lamp: 0, rich: 0, rung: 0, plan: null as WavePlan | null, name: '', big: 0 }));
/** The calm in which somebody has taken the points back. Lost with the host: then once more. */
const back = memory(() => ({ wave: 0 }));
/** Born on the road: nobody learns from these, and they count half for a falling star. */
const strays = new WeakSet<Mob>();
export const stray = (m: Mob): boolean => strays.has(m);
/** The big ones, and out of which wave: the last of them has its chest, also when the next wave has been called on top of them. */
const chests = new WeakMap<Mob, number>();

/** What a monster weighs when the wave is shared out. */
const ENEMY = (id: EnemyId): EnemyDef => ENEMIES[id];
const weigh = (d: EnemyDef, crowned: boolean): number => (d.xp ?? (d.boss ? 12 : d.cost)) * (crowned ? 3 : 1);
const isBig = (name: string, d: EnemyDef): boolean => (name === 'boss' ? !!d.boss : d.id === name);
const carried = (w: World): number => { let n = 0; for (const m of w.mobs) if (!m.dead) n += m.xp; return n; };

/** A wave begins: what each of its monsters is worth. Those of the last wave that are still about keep what they have. */
export function waveStart(w: World, plan: WavePlan): void {
  const s = w.state, M = mem(w), W = w.def.waveCount; w.extraLeft = EXTRA; M.rich = 0; M.lamp = s.stats.lampDmg; M.plan = plan; M.big = 0; M.name = plan.groups.some((g) => ENEMY(g.enemy).boss) ? 'boss' : plan.boss ?? '';
  let sum = 0; for (const g of plan.groups) { const d = ENEMY(g.enemy), k = Math.min(g.count, g.elite ?? 0); sum += weigh(d, true) * k + weigh(d, false) * (g.count - k); if (isBig(M.name, ENEMY(g.enemy))) M.big += g.count; }
  const all = purse(Math.min(s.wave, W), W); w.per = sum > 0 ? all / sum : 0; M.total = s.xp + s.xpLost + carried(w) + (sum > 0 ? all : 0);
}
/** planned: it stood in the plan of the wave. */
export function born(w: World, m: Mob, planned: boolean): void {
  const M = mem(w), wave = w.state.wave; if (!planned) { strays.add(m); if (m.boss) chests.set(m, wave); return; }
  m.xp = weigh(m.d, m.elite) * w.per; if (isBig(M.name, m.d)) { M.big--; chests.set(m, wave); }
}
export function felled(w: World, m: Mob): void {
  const s = w.state; if (m.xp > 0) { s.xp += m.xp; m.xp = 0; rise(w); }
  if (lastBig(w, m)) draft.chest(w, m.e.x, m.e.z);
}
/** The last of the big names of a wave leaves a chest. Not the one everything was about: nobody would open it. Stags and hornets are no bosses by nature, but where they are the big name, the last of them counts. */
function lastBig(w: World, m: Mob): boolean {
  const s = w.state, wave = chests.get(m); if (wave === undefined || s.phase !== 'wave' || (wave === s.wave && mem(w).big > 0) || (s.mode !== 'endless' && s.wave % w.def.waveCount === 0)) return false;
  return !w.mobs.some((o) => o !== m && !o.dead && chests.get(o) === wave);
}
/** It has come to the Hearth, or got home with the loot. Whoever bites can still be felled; what is gone is only learned from later. */
export function lost(w: World, m: Mob): void { if (m.mode === 'lamp' && !m.dead) return; w.state.xpLost += m.xp; m.xp = 0; }
/** The wave is over. Whatever happened in it, the team now stands where everybody stands after it. */
export function waveDone(w: World): void {
  const s = w.state, M = mem(w); s.xp = Math.max(s.xp + s.xpLost, M.total - carried(w)); s.xpLost = 0; rise(w); if (M.plan && s.stats.lampDmg <= M.lamp + EPS) boon(w, 'clean');
}
/** As many levels as have come together: one event each, and a point for everybody. */
function rise(w: World): void {
  const s = w.state; s.xp = Math.min(s.xp, FULL); const to = levelAt(s.xp + EPS); while (s.level < to) {
    s.level++; w.emit({ e: 'levelup', level: s.level }); for (const x of w.heroes) { reckon(w, x); if (x.m.rising > 0 && x.h.state !== 'gone') x.h.rCharge = Math.min(x.m.rMax, x.h.rCharge + x.m.rising); }
  }
}
/** Worked out anew every time and never added to, so it cannot drift. */
export function reckon(w: World, x: HeroX): void { x.h.points = Math.max(0, pointsOf(w.state.level, x.m.points, x.h)); }
/** Charge for the great ability of everybody, for something well done. */
export function boon(w: World, why: 'clean' | 'rung' | 'crowned' | 'boss'): void {
  const M = mem(w), s = w.state; if (why === 'rung') { if (M.rung === s.wave) return; M.rung = s.wave; } else if (why !== 'clean' && M.rich++ >= BOON.crowned) return;
  let n = 0; for (const x of w.heroes) if (x.h.state !== 'gone' && x.h.rR > 0) { n++; x.h.rCharge = Math.min(x.m.rMax, x.h.rCharge + BOON.charge); } if (n) w.emit({ e: 'boon', why: why === 'clean' ? 2 : why === 'rung' ? 3 : 1 });
}

// ---------- ranks ----------
/** The first ability, once; the rest has to be learned. And what the stars say that the guests' rings ask too: prices, and the first tower. */
export function startRanks(w: World, x: HeroX): void { x.h.buy = x.m.buy; x.h.free0 = x.m.freeFirst; begin(w, x); }
function begin(w: World, x: HeroX): void {
  const S = HERO_SIM[x.h.hero].cast, first = SLOTS.find((k) => k !== 'r' && S[k]); for (const k of SLOTS) { x.h[`${k}R`] = k === first ? 1 : 0; x.h[`${k}F`] = 0; if (k !== 'r') x.h[`${k}N`] = 0; }   // the first one is `a` for everybody whose book is complete
  if (first) fillUp(x, first, 0, 1); reckon(w, x);
}
/** A charge that is new is full; those that are resting go on resting. */
function fillUp(x: HeroX, slot: AbilitySlot, rank: number, before: number): void {
  if (slot === 'r') return; const after = maxCharges(x, slot), n = `${slot}N` as const; if (after <= 1) return; const had = rank === 0 ? 0 : before > 1 ? x.h[n] : x.h[`${slot}Cd`] <= 0 ? 1 : 0; x.h[n] = Math.min(after, rank === 0 ? after : had + after - before);
}
export function addRank(w: World, x: HeroX, slot: AbilitySlot, form?: Form): void {
  const h = x.h, r = `${slot}R` as const; if (h.state === 'gone' || !SLOTS.includes(slot) || !HERO_SIM[h.hero].cast[slot]) return; reckon(w, x); if (mayRank(h, slot, w.state.level) !== 'ok') return; const was = h[r]; if (was === 2 && form !== 1 && form !== 2) return;
  const before = maxCharges(x, slot); h[r]++; if (h[r] === 3) h[`${slot}F`] = form!; fillUp(x, slot, was, before); reckon(w, x); w.emit({ e: 'rank', by: h.id, slot, rank: h[r], form: h[`${slot}F`] as Form });
}
/** All points back (star crown4): in the calm, once each time. What is resting goes on resting. */
export function takeBack(w: World, x: HeroX): void {
  const s = w.state, B = back(x); if (!x.perks.includes('crown4') || s.phase !== 'build' || B.wave === s.wave || x.h.state === 'gone') return; B.wave = s.wave; const h = x.h, n = h.aN; begin(w, x); if (h.aR > 0 && maxCharges(x, 'a') > 1) h.aN = Math.min(maxCharges(x, 'a'), n); w.emit({ e: 'rank', by: h.id, slot: 'a', rank: h.aR, form: 0 });
}
