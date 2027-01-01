/** What is coming through the air, and who could do something about it. Pure: the same picture of the world gives the same news, on every machine. The warning itself is not written yet (docs/round4/monsters.md, 12): until then there is never any news. */
import { HEROES } from '@/content/heroes';
import { reachesAir } from '@/content/towers';
import type { EnemyId, GameState } from '@/sim/types';

export interface SkyRoute {
  /** the way through the air */ k: number; /** its gate: roads + k */ gate: number; kinds: { enemy: EnemyId; n: number }[]; n: number; boss: boolean;
  /** seconds of play until the next one is in the light, in real time; -1 = none */ eta: number; /** of this way, alive in the light */ out: number; /** id of the one nearest the Hearth, 0 = none */ lead: number;
  state: 'none' | 'coming' | 'soon' | 'here'; /** the large warning or the plain one */ full: boolean;
}
export function skyNews(_s: GameState, _roads: number, _routes: number): SkyRoute[] { return []; }
/** Who reaches them: towers that stand and can, and whether a Warden's ordinary attack does. */
export function airCover(s: GameState): { towers: number; heroes: boolean; ok: boolean } {
  const towers = s.towers.filter((t) => reachesAir(t)).length, heroes = s.heroes.some((h) => h.state !== 'gone' && HEROES[h.hero].air); return { towers, heroes, ok: towers > 0 || heroes };
}
