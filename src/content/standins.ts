/** Tables that need a row for everybody, while some of the new ones are still being made: whoever has no row of their own borrows somebody else's. A row written into the table always wins, so making the real thing means adding one line there.
 *  Nobody sees a borrowed row in the game: what is `soon` is not offered. When nothing is `soon` any more, this file goes. */
import { ENEMY_IDS, HERO_IDS, TOWER_IDS, type EnemyId, type HeroId, type TowerId } from '@/sim/types';

/** the same build and the same place in a wave, as far as there is one */
const LIKE: Partial<Record<EnemyId, EnemyId>> = { bats: 'moth', balloon: 'hawkmoth', wyvern: 'hawkmoth', knight: 'stag', shade: 'dustling', sapper: 'beetle', dragon: 'hawkmoth' };
const fill = <K extends string, T>(ids: readonly K[], known: Partial<Record<K, T>>, other: (id: K) => K): Record<K, T> => Object.fromEntries(ids.map((id) => [id, id in known ? known[id] : known[other(id)]])) as Record<K, T>;
/** missing: Linnea's */
export const perHero = <T>(known: Partial<Record<HeroId, T>>): Record<HeroId, T> => fill(HERO_IDS, known, () => 'linnea');
/** missing: the Ballista's */
export const perTower = <T>(known: Partial<Record<TowerId, T>>): Record<TowerId, T> => fill(TOWER_IDS, known, () => 'watch');
/** missing: the one it is most like */
export const perPest = <T>(known: Partial<Record<EnemyId, T>>): Record<EnemyId, T> => fill(ENEMY_IDS, known, (id) => LIKE[id] ?? 'beetle');
