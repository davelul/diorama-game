/** The ten Wardens. Nobody edits this list: a Warden in words and numbers is content/heroes/<hero>.ts, and everything here is made from those ten files. */
import { HERO_IDS, SLOTS, type AbilityId, type AbilitySlot, type HeroId } from '@/sim/types';
import type { AbilityDef, HeroDef, TalentDef } from './def';
import { dash12 } from './dash12';
import * as embla from './embla';
import * as flint from './flint';
import * as linnea from './linnea';
import * as naal from './naal';
import * as ravn from './ravn';
import * as rune from './rune';
import * as saga from './saga';
import * as tinn from './tinn';
import * as tora from './tora';
import * as ylva from './ylva';

export { abilityText, type AbilityDef, type FormDef, type HeroDef, type HeroUnlock, type R4, type TalentDef } from './def';
export { SHARDS_R, shardsReach, SWING, SWING_HIT } from './saga';
export { INK } from './rune';

interface Book { hero: HeroDef; abilities: readonly AbilityDef[]; talents: readonly TalentDef[] }
const BOOKS: Record<HeroId, Book> = { linnea, saga, rune, tinn, flint, naal, tora, embla, ylva, ravn };
const books = HERO_IDS.map((id) => BOOKS[id]);
export const HEROES = Object.fromEntries(books.map((b) => [b.hero.id, b.hero])) as Record<HeroId, HeroDef>;
export const ABILITIES = Object.fromEntries(books.flatMap((b) => b.abilities.map((a) => [a.id, a]))) as Record<AbilityId, AbilityDef>;
/** hero '' = everybody's */
export const TALENTS: Record<string, TalentDef & { hero: HeroId | '' }> = Object.fromEntries([...dash12.map((t) => [t.id, { ...t, hero: '' as const }] as const), ...books.flatMap((b) => b.talents.map((t) => [t.id, { ...t, hero: b.hero.id }] as const))]);

export const abilityOf = (hero: HeroId, slot: AbilitySlot): AbilityDef => ABILITIES[HEROES[hero].abilities[SLOTS.indexOf(slot)]];
/** Whoever can be played today. HERO_IDS is for bits and for tests of completeness, this one for everything that is offered or drawn by lot. */
export const heroesBuilt = (): readonly HeroId[] => HERO_IDS.filter((id) => !HEROES[id].soon);

/** Steady aim: stand still this long for this much more fire rate. */
export const STEADY = { t: 0.4, rate: 0.35 };
export const DASH = { dist: 4.4, time: 0.18, cd: 2.4 };
export const HERO_COMMON = { radius: 0.5, pickup: 3.2 };

/** Stars a Warden waits for; 0 when it is not stars. */
export const starsToOpen = (id: HeroId): number => { const u = HEROES[id].unlock; return u.kind === 'stars' ? u.n : 0; };
export const heroUnlocked = (id: HeroId, totalStars: number): boolean => { const u = HEROES[id].unlock; return !HEROES[id].soon && (u.kind === 'start' || (u.kind === 'stars' && totalStars >= u.n)); };
