/** What the frozen player and the frozen runs call by its old name. The only file here that may follow the rules when they change shape. */
import { HEROES } from '@/content/heroes';
import { priceOf } from '@/content/towers';
import { player } from '@/sim/setup';
import type { AbilitySlot, Branch, Command, GameState, Hero, HeroId, PlayerSetup, Tower, TowerId, TowerLevel } from '@/sim/types';

/** the towers of round three */
export const TEN: TowerId[] = ['watch', 'thimble', 'globe', 'lens', 'leyden', 'lavender', 'toybox', 'musicbox', 'moneybox', 'pins'];
/** the slot that the one ability each of the six had beside the great one went to */
const Q = (h: Hero): AbilitySlot => HEROES[h.hero].echo;
export const qCd = (h: Hero): number => h[`${Q(h)}Cd` as 'aCd' | 'bCd' | 'cCd'];
export const castQ = (h: Hero): Command => ({ t: 'cast', slot: Q(h) });
export const castR = (): Command => ({ t: 'cast', slot: 'r' });
/** nobody has learned anything: every price and every number as it was */
export const seat = (hero: HeroId): PlayerSetup => player({ hero, craft: '0'.repeat(24) });
export const towerCost = (s: GameState, type: TowerId): number => priceOf(s, -1, type, 1, '');
export const upgradeCost = (s: GameState, t: Pick<Tower, 'type' | 'level'>, branch: Branch = ''): number => priceOf(s, -1, t.type, (t.level + 1) as TowerLevel, branch);
