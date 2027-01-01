/** Which towers somebody takes along. The hand that counts in a run is handOf in sim/setup.ts. */
import { hashStr, Rng } from '@/core/rng';
import { TOWER_IDS, type EnemyId, type TowerId } from '@/sim/types';
import { elementOf, TOWERS, towersBuilt } from './towers';

/** the most a hand holds; one more with the star hammer4 */
export const HAND = 9;
/** A hand as 24 bits in the order of TOWER_IDS (Hero.hand), and whether somebody has this one in it. */
export const bitsOf = (hand: readonly TowerId[]): number => hand.reduce((n, t) => n | (1 << TOWER_IDS.indexOf(t)), 0);
export const holds = (bits: number, t: TowerId): boolean => (bits & (1 << TOWER_IDS.indexOf(t))) !== 0;
/** What the suggestion knows of an island: [who, from which wave, how many of it], and the towers that suit it. */
export interface RosterInfo { waves: number; intro: readonly [EnemyId, number, number][]; suits: readonly TowerId[] }
/** A sound hand for this island. Until the page for it is there: the first that are learned. */
export const suggestHand = (learned: readonly TowerId[], _roster?: RosterInfo | null, _mates: readonly TowerId[] = [], _fresh: readonly TowerId[] = [], n = HAND): TowerId[] => { const built = towersBuilt(); return [...new Set(learned)].filter((t) => built.includes(t)).slice(0, n); };
/** The island of the day: everybody the same hand, learned or not. */
export function dailyHand(day: string): TowerId[] { const r = new Rng(hashStr(`hand:${day}`)), left = [...towersBuilt()].filter((t) => t !== 'watch'), out: TowerId[] = ['watch']; while (out.length < 8 && left.length) out.push(...left.splice(Math.floor(r.next() * left.length), 1)); return out; }
/** What the five words under a hand light up for: how many reach the air, and whether there is something for crowds, shells, holding and the road, and two elements that react. */
export function checks(hand: readonly TowerId[], _roster?: RosterInfo | null): { air: number; crowd: boolean; shell: boolean; hold: boolean; react: boolean; road: boolean } {
  const any = (...t: TowerId[]): boolean => t.some((x) => hand.includes(x)), els = new Set(hand.map((t) => elementOf(t)).filter(Boolean));
  return { air: hand.filter((t) => TOWERS[t].air).length, crowd: any('globe', 'leyden', 'brazier', 'runes', 'orrery', 'mortar', 'thimble'), shell: any('thimble', 'lens', 'titan', 'souls'), hold: any('globe', 'lavender', 'toybox', 'wind', 'hex', 'pins'), react: els.size > 1, road: hand.some((t) => TOWERS[t].plot !== 'std') };
}
