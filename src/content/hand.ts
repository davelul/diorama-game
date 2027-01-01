/** Which towers somebody takes along: the suggestion for an island, the hand of the day, and what the five words under a hand light up for (docs/round4/towers.md 3). The hand that counts in a run is handOf in sim/setup.ts; what a player has chosen is handNow in progress.ts. */
import { hashStr, Rng } from '@/core/rng';
import { TOWER_IDS, type ElementId, type EnemyId, type LevelId, type TowerId } from '@/sim/types';
import { ENEMIES } from './enemies';
import { CAMPAIGN, type CampaignEntry } from './rosters';
import { elementOf, TOWERS, towersBuilt } from './towers';

/** how many a hand holds … */
export const HAND = 8;
/** … and one more with the star The Ninth */
export const handSize = (perks: readonly string[]): number => (perks.includes('hammer4') ? HAND + 1 : HAND);
/** A hand as 24 bits in the order of TOWER_IDS (Hero.hand), and whether somebody has this one in it. */
export const bitsOf = (hand: readonly TowerId[]): number => hand.reduce((n, t) => n | (1 << TOWER_IDS.indexOf(t)), 0);
export const holds = (bits: number, t: TowerId): boolean => (bits & (1 << TOWER_IDS.indexOf(t))) !== 0;
/** What the suggestion knows of an island: [who, from which wave, how many of it], and the towers that suit it. */
export interface RosterInfo { waves: number; intro: readonly [EnemyId, number, number][]; suits: readonly TowerId[] }
/** Three towers every island is kind to. Shown nowhere; this is what keeps one and the same hand from being right everywhere. */
const SUITS: Record<Exclude<LevelId, 'testbed'>, readonly TowerId[]> = {
  cove: ['thimble', 'orrery', 'toybox'], mill: ['wind', 'runes', 'titan'], stave: ['hex', 'toybox', 'brazier'], aurora: ['souls', 'roost', 'musicbox'], garden: ['moonwell', 'pixie', 'globe'], temple: ['portal', 'thimble', 'lavender'],
  oasis: ['lens', 'titan', 'moneybox'], raincity: ['leyden', 'pylon', 'falcon'], forge: ['orrery', 'hex', 'runes'], aquarium: ['souls', 'toybox', 'leyden'], clouds: ['mortar', 'pixie', 'wind'], workshop: ['pylon', 'titan', 'musicbox'],
};
/** … out of the table of islands; null where nobody walks. */
export function rosterInfo(level: LevelId): RosterInfo | null {
  const c = (CAMPAIGN as Partial<Record<LevelId, CampaignEntry>>)[level]; return c ? { waves: c.waveCount, intro: c.roster.intro.map((i) => [i.enemy, i.wave, i.weight] as [EnemyId, number, number]), suits: (c.roster as { suits?: readonly TowerId[] }).suits ?? SUITS[level as keyof typeof SUITS] ?? [] } : null;
}

/** What kind of trouble somebody is, by who it is. */
export type Nuisance = 'air' | 'shell' | 'crowd' | 'under' | 'jam' | 'big' | 'front' | 'hidden';
const NUISANCE: Record<EnemyId, Nuisance> = {
  silverfish: 'crowd', beetle: 'crowd', dustbunny: 'crowd', dustling: 'crowd', ant: 'crowd', earwig: 'crowd', spiderling: 'crowd', sapper: 'crowd', moth: 'air', bats: 'air', hornet: 'air', balloon: 'air', wyvern: 'air', hawkmoth: 'air',
  pillbug: 'shell', larva: 'shell', stag: 'shell', woodworm: 'under', weevil: 'jam', mold: 'big', spider: 'big', centipede: 'big', mouse: 'big', dragon: 'big', knight: 'front', shade: 'hidden',
};
/** What meets it, best first, in the order of monsters.md 11. Every list ends with one that everybody has. */
const MEETS: Record<Nuisance, readonly TowerId[]> = {
  air: ['falcon', 'mortar', 'wind', 'pixie', 'leyden', 'lavender', 'roost', 'globe', 'lens', 'watch'], shell: ['titan', 'lavender', 'lens', 'hex', 'thimble'], crowd: ['brazier', 'orrery', 'runes', 'leyden', 'toybox', 'globe', 'thimble'], under: ['toybox', 'titan', 'globe', 'lavender', 'thimble'],
  jam: ['lens', 'toybox', 'moonwell', 'thimble'], big: ['titan', 'hex', 'lens', 'roost', 'globe', 'musicbox', 'thimble'], front: ['lavender', 'portal', 'titan', 'runes', 'pins', 'thimble'], hidden: ['lens', 'souls', 'brazier', 'titan', 'globe', 'thimble'],
};
/** What comes to an island, the most of it first, with who stands for it: for the line above the hand, and for the suggestion. `part` 0..1. */
export function troublesOf(roster: RosterInfo): { kind: Nuisance; part: number; who: EnemyId[] }[] {
  const of = new Map<Nuisance, { kind: Nuisance; part: number; who: EnemyId[] }>(); let all = 0;
  for (const [e, from, w] of roster.intro) { const v = (w * (roster.waves - from + 1)) / roster.waves, k = NUISANCE[e], x = of.get(k) ?? { kind: k, part: 0, who: [] }; x.part += v; x.who.push(e); all += v; of.set(k, x); }
  return [...of.values()].map((x) => ({ ...x, part: x.part / all })).sort((a, b) => b.part - a.part);
}

/** What each of the eight places is for, best first: the cheap one, the road, something heavy, the crowd, the air, something that holds them, an element that reacts with what is there, the helper. A place takes the first one that is learned and free. */
const PLACE: readonly (readonly TowerId[])[] = [
  ['watch'], ['pins', 'portal', 'brazier'], ['thimble', 'titan', 'lens', 'souls'], ['brazier', 'leyden', 'runes', 'orrery', 'mortar'], ['falcon', 'mortar', 'pixie', 'wind', 'leyden'], ['globe', 'toybox', 'wind', 'hex'],
  ['lavender', 'leyden', 'hex', 'runes', 'pixie', 'orrery', 'roost', 'wind', 'mortar', 'globe', 'brazier'], ['moneybox', 'musicbox', 'moonwell', 'pylon', 'souls', 'roost', 'toybox', 'lens', 'titan'],
];
/** Places that may give way, first the one that is missed least. */
const YIELD = [2, 7, 3, 5, 6];
/** do no damage themselves */
const HELP: readonly TowerId[] = ['moneybox', 'musicbox', 'moonwell', 'pylon'];
const inAir = (t: TowerId): boolean => TOWERS[t].air, onRoad = (t: TowerId): boolean => TOWERS[t].plot !== 'std', cheap = (t: TowerId): boolean => TOWERS[t].levels[0].cost <= 85;
const elements = (hand: readonly TowerId[]): Set<string> => new Set(hand.map((t) => elementOf(t)).filter(Boolean));
/** A sound hand for this island out of what is learned; with no more learned than there is room for, all of it in the order it came. What the monsters there are weak or tough to, what suits the island, what friends already have (`mates`) and the newest one that was never tried (`fresh`, learned and not yet used, newest first) move the order; then the two commonest troubles get their best answer, and five checks follow: three that reach the air (four if a quarter flies), one for the road, two elements, at most two that do no damage, three that cost 85 or less.
 *  Without an island (somebody's card at the door) it is the same, for no one in particular. */
export function suggestHand(learned: readonly TowerId[], roster?: RosterInfo | null, mates: readonly TowerId[] = [], fresh: readonly TowerId[] = [], n = HAND): TowerId[] {
  const built = towersBuilt(), know = new Set(learned.filter((t) => built.includes(t))); if (know.size <= n) return [...know];
  const bites: Partial<Record<ElementId, number>> = {}, troubles = roster ? troublesOf(roster) : [], novel = fresh.find((t) => know.has(t)); let all = 0;
  for (const [e, from, w] of roster?.intro ?? []) { const v = (w * (roster!.waves - from + 1)) / roster!.waves, { weak, tough } = ENEMIES[e]; all += v; bites[weak] = (bites[weak] ?? 0) + v; if (tough) bites[tough] = (bites[tough] ?? 0) - v; }
  const air = troubles.find((x) => x.kind === 'air')?.part ?? 0, bite = (t: TowerId): number => { const e = elementOf(t); return e && all ? (bites[e] ?? 0) / all : 0; };
  // place in the list, moved by the element (up to about five places), by the island (up), by friends (down) and by the one that was never tried (up)
  const late = (list: readonly TowerId[], el = 9): TowerId[] => list.map((t, i) => [t, i - el * bite(t) + (t !== 'watch' && mates.includes(t) ? 2.5 : 0) - (roster?.suits.includes(t) ? 6 : 0) - (t === novel ? 20 : 0)] as const).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  const hand: (TowerId | undefined)[] = [], held = (): TowerId[] => hand.filter((t): t is TowerId => !!t), has = (t: TowerId): boolean => hand.includes(t);
  PLACE.forEach((list, p) => { const free = late(list, p === 1 ? 0 : 9).filter((t) => know.has(t) && !has(t)), have = elements(held()); hand[p] = (p === 6 ? free.find((t) => elementOf(t) && !have.has(elementOf(t))) : undefined) ?? free[0]; });
  // the two troubles there is most of; crowds are seen to already
  const keep = new Set<TowerId>(novel ? [novel] : []); if (novel && !has(novel)) hand[7] = novel;
  for (const { kind } of troubles.filter((x) => x.kind !== 'crowd').slice(0, 2)) { const t = late(MEETS[kind]).find((x) => know.has(x)); if (!t) continue; if (!has(t)) { const p = YIELD.find((q) => !keep.has(hand[q]!) && !(kind !== 'air' && q === 4)); if (p !== undefined) hand[p] = t; } keep.add(t); }
  // gaps, then the checks
  const rest = (): TowerId[] => late([...new Set([...PLACE.flat(), ...know])]).filter((t) => know.has(t) && !has(t));
  for (let p = 0; p < n; p++) hand[p] ??= rest()[0];
  const swap = (bad: () => boolean, good: (t: TowerId) => boolean): void => { for (let k = 0; k < 4 && bad(); k++) { const t = rest().find(good), p = YIELD.find((q) => !keep.has(hand[q]!) && !good(hand[q]!)); if (!t || p === undefined) return; hand[p] = t; keep.add(t); } };
  swap(() => held().filter(inAir).length < (air > 0.25 ? 4 : 3), inAir); swap(() => !held().some(onRoad), onRoad); swap(() => elements(held()).size < 2, (t) => !!elementOf(t) && !elements(held()).has(elementOf(t)));
  swap(() => held().filter((t) => HELP.includes(t)).length > 2, (t) => !HELP.includes(t)); swap(() => held().filter(cheap).length < 3, cheap);
  return held().slice(0, n);
}

/** The eight places of the hand of the day. The last is the gold mine or anything still at home, half and half. */
const DAY: readonly (readonly TowerId[])[] = [['watch'], ['falcon', 'pixie', 'mortar', 'wind'], ['pins', 'pins', 'portal'], ['brazier', 'roost', 'globe', 'orrery'], ['leyden', 'runes', 'lavender', 'hex'], ['thimble', 'lens', 'titan', 'souls'], ['toybox', 'musicbox', 'moonwell', 'pylon']];
/** The island of the day: everybody the same hand, learned or not. Two that reach the air, two elements that react, something for the road and something that hits hard, every day. */
export function dailyHand(day: string): TowerId[] {
  const r = new Rng(hashStr(`hand:${day}`)), built = towersBuilt(), out: TowerId[] = [], left = (l: readonly TowerId[]): TowerId[] => l.filter((t) => built.includes(t) && !out.includes(t));
  for (const place of DAY) { const k = r.next(), from = left(place), any = from.length ? from : left(TOWER_IDS); if (any.length) out.push(any[Math.floor(k * any.length)]); }
  const mine = r.chance(0.5), k = r.next(), home = left(TOWER_IDS), t = mine && home.includes('moneybox') ? 'moneybox' : home[Math.floor(k * home.length)]; if (t) out.push(t); return out;
}

/** What the five words under a hand light up for (the first is a count: two are enough), and whether anything in it can stand by the road. */
export function checks(hand: readonly TowerId[], _roster?: RosterInfo | null): { air: number; crowd: boolean; shell: boolean; hold: boolean; react: boolean; road: boolean } {
  const any = (...t: TowerId[]): boolean => t.some((x) => hand.includes(x));
  return { air: hand.filter(inAir).length, crowd: any('brazier', 'orrery', 'runes', 'leyden', 'thimble', 'mortar', 'titan', 'lavender'), shell: any('titan', 'lavender', 'lens', 'hex', 'thimble'), hold: any('globe', 'toybox', 'pins', 'wind', 'portal', 'hex'), react: elements(hand).size > 1, road: hand.some(onRoad) };
}
