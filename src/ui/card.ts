/** What one player shows and brings along: into a room, and into every run. */
import { benchStars, CABINET, craftOf, handNow, isCleared, unlockedTowers } from '@/content';
import { isWeek, masteryLevel } from '@/content/dust';
import { player } from '@/sim/setup';
import type { HeroId, PlayerSetup, RunSetup } from '@/sim/types';
import { kitOf } from '@/swarm/content/profile';
import { t } from './dom';
import type { RunRequest } from './flow';
import type { LobbyProfile } from './lobby-api';
import type { Store } from './store';
import { S } from './strings';

/** The one place where a card is made from a save. `stars` is what the workbench counts with: the room mends the bench with it, and a star on account has been spent as well as any other.
 *  `hero`: another Warden than the chosen one, with what that one has learned and wears. */
export function playerCard(store: Store, hero: HeroId = store.data.hero): LobbyProfile {
  const d = store.data, p = d.profile, towers = unlockedTowers(p);
  return { name: d.name || t(S.common.player, { n: 1 }), hero, color: d.color, perks: p.perks, stars: benchStars(p), towers, cleared: CABINET.filter((id) => isCleared(p, id)), kit: kitOf(d.swarm, hero),
    hand: handNow(p), craft: craftOf(p), talents: [...(p.talents[hero] ?? [])], outfit: (p.outfit[hero] ?? 0) as 0 | 1 | 2, mastery: masteryLevel(p.heroXp[hero] ?? 0) };
}
/** … and the same as a seat in a run of one's own. */
export function playerSeat(store: Store, hero?: HeroId): PlayerSetup {
  const c = playerCard(store, hero); return player({ playerId: 'local0', name: store.data.name, hero: c.hero, color: c.color ?? 0, perks: [...(c.perks ?? [])], hand: c.hand, craft: c.craft, talents: c.talents, outfit: c.outfit, mastery: c.mastery });
}
/** The same run once more, with what has been won since. The island of the day and that of the week stay the same island; but the day gives everybody the same seat, and to the week one brings what one has. */
export function playAgain(req: RunRequest, store: Store): RunRequest {
  const fixed = req.setup.mode === 'daily', day = fixed && !isWeek(req.date ?? ''), setup: RunSetup = { ...req.setup, players: req.setup.players.map((p, i) => (i === req.localSlots[0] && !day ? { ...playerSeat(store), playerId: p.playerId, name: p.name } : p)), seed: fixed ? req.setup.seed : (req.setup.seed * 48271 + 11) >>> 0 }; return { ...req, setup };
}
