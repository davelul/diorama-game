/** After a defeat: what broke through, and what could answer it. Belongs to the rules; the report page prints the lines as they come. */
import type { L } from '@/core/i18n';
import type { EnemyId, GameState, HeroId, TowerId } from '@/sim/types';
import type { Profile } from './progress';

/** `tower`, `enemy` or `hero`: the picture beside the line. */
export interface Advice { text: L; tower?: TowerId; enemy?: EnemyId; hero?: HeroId; plot?: number }
/** At most three, the most useful first. `profile` already has this run in it. */
export function advise(_state: GameState, _profile: Profile): Advice[] { return []; }
