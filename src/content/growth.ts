/** What a run teaches: experience, levels, points and blessings. Pure numbers, asked by the simulation, the HUD and the bots alike. */
import { elCode, SLOTS, TOWER_IDS, type AbilitySlot, type GameState, type Hero, type HeroId } from '@/sim/types';
import type { Profile } from './progress';
import { CRAFT0, elementOf } from './towers';

export const XP = { base: 80, per: 17, last: 0.6 };
/** from level n to n + 1 */
export const NEED = [30, 50, 80, 105, 130, 155, 180, 205, 230, 255, 280];
export const LEVELS = 12;
export const CUM = NEED.reduce<number[]>((a, n) => [...a, a[a.length - 1] + n], [0]);
const FULL = CUM[CUM.length - 1];
const raw = (w: number): number => XP.base + XP.per * w;
/** What wave w of an island with `waves` waves is worth in all: the whole of NEED is there shortly before the end of the last one. */
export function purse(w: number, waves: number): number {
  let s = XP.last * raw(waves - 1); for (let i = 1; i <= waves - 2; i++) s += raw(i);
  return Math.round((raw(Math.min(w, waves)) * FULL) / s);
}
export const levelAt = (xp: number): number => { let n = 1; while (n < LEVELS && xp >= CUM[n]) n++; return n; };
/** On the weapon and on every ability. Endless: after the last planned wave it follows the waves again. */
export const heroGrowth = (level: number, wave: number, waves: number): number => 1 + 0.055 * Math.min(39, level - 1 + Math.max(0, wave - waves));

/** The great ability, the third and the fourth rank wait for these levels. */
export const GATE = { r: 3, rank3: 5, rank4: 8 };
/** The first rank of a is the point of level 1. */
export const pointsOf = (level: number, extra: number, h: Pick<Hero, 'aR' | 'bR' | 'cR' | 'rR'>): number => level + extra - h.aR - h.bR - h.cR - h.rR;
export function mayRank(h: Hero, slot: AbilitySlot, level: number): 'ok' | 'points' | 'level' | 'full' {
  const r = h[`${slot}R`]; if (r >= 4) return 'full';
  if (level < Math.max(slot === 'r' ? GATE.r : 1, r === 2 ? GATE.rank3 : 1, r === 3 ? GATE.rank4 : 1)) return 'level';
  return h.points > 0 ? 'ok' : 'points';
}
/** In which order the points usually do most good: the plate that swells, "spend them for me", and the bots. */
export const ORDER: Record<HeroId, string> = {
  linnea: 'abrcbbabrrra', saga: 'abraabcabrrr', rune: 'abrbbcabrrar', tinn: 'acraabcarrrc', flint: 'abrabababcrr',
  naal: 'abrbbccbrrrc', tora: 'abrcaacacrrb', embla: 'abrbbccbrrrc', ylva: 'abraabcabrrr', ravn: 'acraabcarrrc',
};
/** The first letter whose count so far is more than the rank that slot has, and that may be raised now; anything out of step goes to the first of r b a c. */
export function suggest(h: Hero, level: number): AbilitySlot | null {
  const seen: Record<AbilitySlot, number> = { a: 0, b: 0, c: 0, r: 0 };
  for (const c of ORDER[h.hero] as Iterable<string>) { const k = c as AbilitySlot; if (++seen[k] > h[`${k}R`] && mayRank(h, k, level) === 'ok') return k; }
  return (['r', 'b', 'a', 'c'] as const).find((k) => mayRank(h, k, level) === 'ok') ?? null;
}

/** Is there a draft in the calm after wave w? One function for the simulation and for the row of waves on the screen. Today: after the first, and then after every `every`-th. */
export const draftAfter = (w: number, waves: number, every = 3): boolean => w >= 1 && w < waves && (w === 1 || w % every === 0);

/** The 24 signs of PlayerSetup.craft for what this player has done with their towers. Until the Armoury is there: nothing. */
export const craftOf = (_p: Profile): string => CRAFT0;

/** Which elements the team brings, by its towers and its Wardens' hands: bits 1 2 4 8 = fire frost storm wild. */
export function teamElements(s: GameState): number {
  let n = 0; const add = (c: number): void => { if (c) n |= 1 << (c - 1); };
  for (const t of s.towers) add(t.lent || elCode(elementOf(t)));
  for (const h of s.heroes) if (h.state !== 'gone') TOWER_IDS.forEach((t, i) => { if (h.hand & (1 << i)) add(elCode(elementOf(t))); });
  return n;
}
/** A Warden's ranks in the order of SLOTS. */
export const ranksOf = (h: Pick<Hero, 'aR' | 'bR' | 'cR' | 'rR'>): number[] => SLOTS.map((k) => h[`${k}R`]);
