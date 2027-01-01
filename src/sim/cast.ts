/**
 * Casting, the same for every ability of every Warden: may it, where does it land, who is meant, what does it cost, and how long is the rest. What it then does is in sim/heroes/<hero>.ts, and nothing in here knows.
 */
import { abilityOf, HEROES, type AbilityDef } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { nearElement } from '@/content/towers';
import { settle } from './aim';
import * as bless from './bless';
import { REACT } from './elements';
import { foesOf, friendsOf, groundOf, towersOf, within } from './foes';
import { HERO_SIM } from './heroes';
import { bowDamage } from './heroes/core';
import { landing, landing2, type Aim, type Landing, type Mark } from './landing';
import { castMove } from './move';
import { elCode, SLOTS, type AbilitySlot, type Command, type Form } from './types';
import { Q, TICK, type HeroX, type Mob, type TowerX, type World } from './world';

/** One cast, as the Warden's own file gets it. */
export interface Cast {
  slot: AbilitySlot; ab: AbilityDef; rank: number; /** '' or the id of the form */ form: string;
  l: Landing; l2: Landing | null; /** the point of the hand before it was pulled within reach */ at: Aim; mark: { mob?: Mob; tower?: TowerX; hero?: HeroX } | null;
  /** weapon damage at the cast, × mul */ B: number; /** 1; less for an echo, more for an opening */ mul: number; again: boolean; echo: boolean;
  /** a number of the ability at this rank */ n(key: string): number;
  /** a number of the chosen form, or `or` when it has none */ v(key: string, or?: number): number;
}
/** Nothing shortens a rest under this share of what the ability asks for … */
const LEAST = 0.6;
/** … and what lasts is never there for more than this share of the time. */
const STANDS = 0.75;
const at = (slot: AbilitySlot): number => SLOTS.indexOf(slot);
export const formOf = (x: HeroX, slot: AbilitySlot): Form => x.h[`${slot}F`] as Form;
/** How many can be in store at once. 1 = an ability that simply rests. */
export const maxCharges = (x: HeroX, slot: AbilitySlot): number => (slot === 'r' ? 1 : (abilityOf(x.h.hero, slot).charges ?? 1) + (slot === 'a' ? x.m.charges : 0));
export function ready(x: HeroX, slot: AbilitySlot): boolean { const h = x.h; return h[`${slot}R`] > 0 && (slot === 'r' ? h.rCharge >= 1 : maxCharges(x, slot) > 1 ? h[`${slot}N`] > 0 : h[`${slot}Cd`] <= 0); }

/** The rest this ability asks for now, and how much of it no help can take away. */
export function restOf(w: World, x: HeroX, slot: AbilitySlot): { rest: number; least: number } {
  const ab = abilityOf(x.h.hero, slot), i = Math.max(0, x.h[`${slot}R`] - 1), f = formOf(x, slot), v = f ? ab.forms[f - 1].v : {}, cd = ab.cd[i];
  const least = Math.max(LEAST * cd, ab.lasts ? (ab.n[ab.lasts]?.[i] ?? 0) * (v[ab.lasts] ?? 1) / STANDS : 0); return { rest: Math.max(cd * x.m.q * (slot === 'a' ? x.m.a : 1) * w.mut.cd * (v.cd ?? 1), least), least };
}
/** The rest begins. cast.ts does it by itself unless the Warden's file has answered 'later'. */
export function startCd(w: World, x: HeroX, slot: AbilitySlot): void { if (slot === 'r') return; const r = restOf(w, x, slot); setRest(x, slot, r.rest); x.least[at(slot)] = r.least; }
/** So many seconds of rest and not one more: for an ability whose own form has other times. */
export function setRest(x: HeroX, slot: AbilitySlot, sec: number): void { if (slot === 'r') return; x.h[`${slot}Cd`] = x.h[`${slot}CdMax`] = sec; x.least[at(slot)] = Math.min(x.least[at(slot)], sec); }
/** Somebody or something else shortens the rest: wells, cards, stars, a friend. Never under HeroX.least. */
export function hurry(x: HeroX, slot: AbilitySlot, sec: number): void { if (slot === 'r') return; const k = `${slot}Cd` as const; x.h[k] = Math.min(x.h[k], Math.max(x.least[at(slot)], x.h[k] - sec)); }
/** Only what the ability's own card, form or talent gives back: goes under the floor, and takes the floor down with it. */
export function refund(x: HeroX, slot: AbilitySlot, sec: number): void { if (slot === 'r') return; const k = `${slot}Cd` as const, i = at(slot); x.h[k] = Math.max(0, x.h[k] - sec); x.least[i] = Math.max(0, x.least[i] - sec); }
/** It may be pressed once more within so many seconds: for the hammer, the copy. */
export function window(x: HeroX, slot: AbilitySlot, sec: number, px: number, pz: number): void { const h = x.h; h.again = sec > 0 ? 1 + at(slot) : 0; h.againT = Math.max(0, sec); h.againX = px; h.againZ = pz; }
/** Every tick: the dials, the charges, the windows. */
export function tickCasts(w: World, x: HeroX): void {
  const h = x.h; for (let i = 0; i < 3; i++) {
    const slot = SLOTS[i] as 'a' | 'b' | 'c', k = `${slot}Cd` as const; if (x.least[i] > 0) x.least[i] = Math.max(0, x.least[i] - TICK); const was = h[k]; if (was > 0) h[k] = Math.max(0, was - TICK);
    const most = h[`${slot}R`] > 0 ? maxCharges(x, slot) : 1, n = `${slot}N` as const; if (most > 1) { if (h[n] < most && h[k] <= 0) { if (was > 0) h[n]++; if (h[n] < most) startCd(w, x, slot); } } else if (h[n]) h[n] = 0;
  }
  if (h.againT > 0) { h.againT = Math.max(0, h.againT - TICK); if (h.againT === 0) h.again = 0; }
  if (h.state === 'alive' && w.state.phase === 'wave') h.rCharge = Math.min(x.m.rMax, h.rCharge + (TICK / abilityOf(h.hero, 'r').cd[Math.max(0, h.rR - 1)]) * x.m.ult);
}

/** Where it goes when nobody has pointed: where the densest group within reach will be in a moment, her own target a little sooner than others, or straight ahead. Exactly the rule of round three; A1 puts autoAim in its place. */
const AUTO = 12;
function crowd(w: World, x: HeroX): Aim {
  const h = x.h, list = w.spot(h.x, h.z, AUTO, Q.heroes); let b: Mob | null = null, bs = -1; for (const m of list) { let v = m.boss ? 5 : m.elite ? 2 : 1; for (const o of list) if (o !== m && (o.e.x - m.e.x) ** 2 + (o.e.z - m.e.z) ** 2 < 10) v += 1; if (m.e.id === h.targetId) v += 0.5; if (v > bs) { bs = v; b = m; } }
  return b ? w.predict(b, 0.5) : { x: h.x + Math.sin(h.dir) * 6, z: h.z + Math.cos(h.dir) * 6 };
}
/** Whom it takes hold of: the one that was named, if it is where it was seen and within reach, else whoever stands at the point. */
function whom(w: World, x: HeroX, slot: AbilitySlot, p: Aim, id: number): Mark | null {
  const h = x.h, S = shapeOf(abilityOf(h.hero, slot).id, formOf(x, slot), h[`${slot}R`]); if (S.shape !== 'unit' && S.shape !== 'tower') return null;
  if (id > 0 && S.shape === 'unit') { const m = w.byId.get(id); if (m && !m.dead && !w.safe(m) && (m.e.x - p.x) ** 2 + (m.e.z - p.z) ** 2 < 16 && (m.e.x - h.x) ** 2 + (m.e.z - h.z) ** 2 < (S.reach + 2) ** 2) return { id, x: m.e.x, z: m.e.z }; }
  return settle(S, h, p, S.shape === 'unit' ? foesOf(w.state, w.def, 0) : [], S.shape === 'tower' ? towersOf(w.state) : [], S.ally ? friendsOf(w.state, h.id) : []);
}
const denied = (w: World, x: HeroX, why: 'cooldown' | 'target' | 'locked'): void => w.emit({ e: 'denied', by: x.h.id, why });

export function castCommand(w: World, x: HeroX, c: Command & { t: 'cast' }): void {
  const h = x.h, slot = c.slot, S = HERO_SIM[h.hero]; if (h.state !== 'alive') return; const again = h.again === 1 + at(slot) && !!S.again;
  if (h[`${slot}R`] <= 0 || !S.cast[slot]) { denied(w, x, 'locked'); return; } if (!again && !ready(x, slot)) { denied(w, x, 'cooldown'); return; }
  const p: Aim = c.x !== undefined && c.z !== undefined && Number.isFinite(c.x + c.z) ? { x: c.x, z: c.z } : crowd(w, x); if (!go(w, x, slot, p, c.id ?? 0, 1, again, false)) { denied(w, x, 'target'); return; }
  if (!again && x.m.echo > 0 && slot === HEROES[h.hero].echo) w.after(x.m.echoDelay, () => { if (h.state === 'alive' && go(w, x, slot, crowd(w, x), 0, x.m.echo, false, true)) w.emit({ e: 'charmfx', by: h.id, id: 'echo', x: h.x, z: h.z, r: 1.5 }); });
}
/** Lets it go off at p. false = nobody there to take it, and nothing is spent. */
function go(w: World, x: HeroX, slot: AbilitySlot, p: Aim, id: number, mul: number, again: boolean, echo: boolean): boolean {
  const h = x.h, S = HERO_SIM[h.hero], ab = abilityOf(h.hero, slot), rank = h[`${slot}R`], form = formOf(x, slot), F = form ? ab.forms[form - 1] : null, spec = shapeOf(ab.id, form, rank), mark = whom(w, x, slot, p, id); if (!mark && (spec.shape === 'unit' || spec.shape === 'tower')) return false;
  const l = landing(groundOf(w.def, w.state.towers), h, slot, form, rank, p, mark), el = F?.element ?? ab.element;
  if (!echo && !again) { if (slot === 'r') h.rCharge = Math.max(0, h.rCharge - 1); else { const n = `${slot}N` as const, many = maxCharges(x, slot) > 1; if (many) h[n]--; if (!many || h[`${slot}Cd`] <= 0) startCd(w, x, slot); h.rCharge = Math.min(x.m.rMax, h.rCharge + 0.02); } x.casts[at(slot)]++; }
  const cast: Cast = {
    slot, ab, rank, form: F?.id ?? '', l, l2: landing2(l, spec), at: p, mark: mark ? { mob: mark.id > 0 && spec.shape === 'unit' ? w.byId.get(mark.id) : undefined, tower: mark.id > 0 && spec.shape === 'tower' ? w.towers.find((t) => t.t.id === mark.id) : undefined, hero: mark.id < 0 ? w.heroes[-1 - mark.id] : undefined } : null,
    B: bowDamage(w, x) * mul, mul, again, echo, n: (k) => ab.n[k]?.[rank - 1] ?? 0, v: (k, or = 0) => F?.v[k] ?? or,
  };
  w.with({ el: el === 'near' ? nearElement(w.state, h.x, h.z) : el ? elCode(el) : 0, great: { left: REACT.great } }, () => {
    if (slot !== 'r') h.aim = l.dir; w.emit({ e: 'cast', by: h.id, hero: h.hero, slot, rank, form, x: h.x, z: h.z, tx: l.x, tz: l.z, dir: l.dir, again }); bless.cast(w, x, cast);
    // an echo still carries the two who leap, as it always has; A1 takes that out with the second press
    castMove(h, l, ab, rank, form); const met = within(w, l, spec).length > 0;
    if (again) { h.again = 0; h.againT = 0; S.again!(w, x, cast); } else if (S.cast[slot]!(w, x, cast) === 'later' && !echo) { if (slot !== 'r') setRest(x, slot, 0); }
    bless.castEnd(w, x, cast, met);
  }); return true;
}
