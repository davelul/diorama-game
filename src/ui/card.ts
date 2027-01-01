/** What one player shows and brings along: into a room, and into every run. */
import { benchStars, CABINET, craftOf, isCleared, TOWER_AFTER, unlockedTowers } from '@/content';
import { masteryLevel } from '@/content/dust';
import { player } from '@/sim/setup';
import type { PlayerSetup } from '@/sim/types';
import { kitOf } from '@/swarm/content/profile';
import { t } from './dom';
import type { LobbyProfile } from './lobby-api';
import type { Store } from './store';
import { S } from './strings';

/** The one place where a card is made from a save. `stars` is what the workbench counts with: the room mends the bench with it, and a star on account has been spent as well as any other.
 *  Until there is a page for it the hand is everything the player can build, the first ones first: a room takes eight. */
export function playerCard(store: Store): LobbyProfile {
  const d = store.data, p = d.profile, towers = unlockedTowers(p);
  return { name: d.name || t(S.common.player, { n: 1 }), hero: d.hero, color: d.color, perks: p.perks, stars: benchStars(p), towers, cleared: CABINET.filter((id) => isCleared(p, id)), kit: kitOf(d.swarm, d.hero),
    hand: [...towers].sort((a, b) => (TOWER_AFTER[a] ?? 99) - (TOWER_AFTER[b] ?? 99)), craft: craftOf(p), talents: [...(p.talents[d.hero] ?? [])], outfit: (p.outfit[d.hero] ?? 0) as 0 | 1 | 2, mastery: masteryLevel(p.heroXp[d.hero] ?? 0) };
}
/** … and the same as a seat in a run of one's own. */
export function playerSeat(store: Store): PlayerSetup {
  const c = playerCard(store); return player({ playerId: 'local0', name: store.data.name, hero: c.hero, color: c.color ?? 0, perks: [...(c.perks ?? [])], hand: c.hand, craft: c.craft, talents: c.talents, outfit: c.outfit, mastery: c.mastery });
}
