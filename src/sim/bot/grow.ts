/** What a stand-in player learns in a run: which card it takes, and where its points go (growth.md 2.8, 3.11). */
import { CHARMS, charmCount, reactionOf, type CharmDef } from '@/content/charms';
import { countBits, mayRank, suggest, teamElements } from '@/content/growth';
import { priceOf } from '@/content/towers';
import type { Bot } from '../bot';
import { HERO_SIM } from '../heroes';
import { memory } from '../memory';
import { elCode, SLOTS, type AbilitySlot, type Command, type GameState, type Hero } from '../types';

/** Ticks it reads a hand, and thinks about a level. */
const READ = 90, THINK = 12;
/** below this it is a middling player: any card, any point, and points only when it is calm */
const GOOD = 0.8;
/** hand: what lay on the table when it began to read. hurt: damage to the Hearth when each wave was first heard of. had, at: points it knows of, and when it will have thought about them. */
const mem = memory(() => ({ hand: '', hurt: [] as number[], had: 0, at: 0 }));
function note(b: Bot, s: GameState): void { mem(b).hurt[s.wave] ??= s.stats.lampDmg; }
/** No scratch on the Hearth in the last n waves, and there have been that many. */
const clean = (b: Bot, s: GameState, n: number): boolean => s.wave > n && s.stats.lampDmg - (mem(b).hurt[s.wave - n] ?? 0) <= 1e-6;

/** How well it suits this moment, 1 = as well as anywhere. */
function fit(b: Bot, s: GameState, c: CharmDef): number {
  const h = s.heroes[b.slot], hearth = s.lampHp / Math.max(1, s.lampMaxHp);
  switch (c.id) {
    case 'lasthope': return hearth < 0.6 ? 1.5 : 0.6;
    case 'glasshearth': return clean(b, s, 3) ? 1.2 : 0;
    case 'comeandgetit': return hearth >= 0.9 && clean(b, s, 2) ? 1 : 0;
    case 'collector': return 0;   // it spends what it has
    case 'combo': return 0.7;
    case 'oldmagic': { const soon = s.gold + (2 * s.goldEarned) / Math.max(1, s.wave - 1); return s.towers.some((t) => t.level === 4 && soon >= priceOf(s, h.id, t.type, 5, t.branch)) ? 1.4 : 1; }
  }
  if (c.mark) { const has = teamElements(s); if (c.mark === 'all') return has === 15 ? 1 : 1.5; const el = elCode(c.mark); if (!(has & (1 << (el - 1)))) for (let e = 1; e <= 4; e++) if (has & (1 << (e - 1)) && reactionOf(e, el) >= 0) return 1.5; return countBits(has | (1 << (el - 1))) < 2 ? 0.6 : 1; }
  if (c.kind === 'coin' && s.wave > s.waves * 0.5) return 0.5; return c.tags.includes('steady') && b.skill.dodge > 0.5 ? 0.85 : 1;
}
/** Reads for three seconds, then takes the card that suits it best; and again, when another hand is laid out. */
export function cards(b: Bot, s: GameState, out: Command[]): void {
  note(b, s); const d = s.draft!, hand = d.options[b.slot], M = mem(b); if (d.picked[b.slot] !== null || !hand?.length) return; const key = `${d.round}:${hand.join()}`; if (M.hand !== key) { M.hand = key; b.draftAt = d.round; b.readT = s.tick + READ; } if (s.tick < b.readT) return;
  const h = s.heroes[b.slot]; let best = '', bv = -1; for (const id of hand) { const c = CHARMS[id]; if (!c || (b.avoid.includes(id) && best)) continue; const v = b.skill.build < GOOD ? b.r.next() : c.worth * fit(b, s, c) * (1 + 0.12 * charmCount(h.charms, id)) + b.r.range(0, 1.2); if (v > bv || (best && b.avoid.includes(best))) { bv = v; best = id; } }
  if (best) out.push({ t: 'charm', id: best });
}

/** Nobody can learn what nobody can do yet: for Wardens whose book is still being written. */
const able = (h: Hero, k: AbilitySlot, level: number): boolean => !!HERO_SIM[h.hero].cast[k] && mayRank(h, k, level) === 'ok';
/** A point to spend: where the book says it does most good, a moment after the level. The middling one waits for the calm, and then anywhere will do. */
export function points(b: Bot, s: GameState, out: Command[]): void {
  note(b, s); const h = s.heroes[b.slot], M = mem(b); if (h.points > M.had) M.at = s.tick + THINK; M.had = h.points; if (h.points <= 0 || s.tick < M.at) return; const good = b.skill.build >= GOOD; if (!good && s.phase !== 'build') return;
  let slot: AbilitySlot | null | undefined; if (good) { slot = suggest(h, s.level); if (slot && !able(h, slot, s.level)) slot = (['r', 'b', 'a', 'c'] as const).find((k) => able(h, k, s.level)); } else { const may = SLOTS.filter((k) => able(h, k, s.level)); if (may.length) slot = b.r.pick(may); }
  if (!slot) return; out.push({ t: 'rank', slot, ...(h[`${slot}R`] === 2 ? { form: (1 + ((s.seed + SLOTS.indexOf(slot)) % 2)) as 1 | 2 } : {}) });
}
