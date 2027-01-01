import type { LevelId } from '@/sim/types';
import { bossScore } from './bosses';
import type { BossId, SceneScore, Score, ScoreId } from './types';
import { NIGHTS } from './night';
import type { StageId } from '@/swarm/types';
import { MENU, WORKSHOP } from './theme';
import { AURORA, COVE, MILL, STAVE } from './norden';
import { GARDEN, OASIS, RAINCITY, TEMPLE } from './faraway';
import { AQUARIUM, CLOUDS, FORGE } from './impossible';
import { wings } from './wings';

export const SCORES: Record<ScoreId, SceneScore> = {
  // the number after the instrument: measured, so that wings lie nine or ten LU under everything else, whichever instrument has them
  menu: MENU, cove: wings(COVE, 'flute', 0.58), mill: wings(MILL, 'flute', 0.53), stave: wings(STAVE, 'flute', 1.2), aurora: wings(AURORA, 'celesta', 0.47), garden: wings(GARDEN, 'flute', 0.69), temple: wings(TEMPLE, 'ocarina', 0.82), oasis: wings(OASIS, 'flute', 0.67), raincity: wings(RAINCITY, 'clar', 0.56),
  forge: wings(FORGE, 'violin', 1.15), aquarium: wings(AQUARIUM, 'vibes', 0.51), clouds: wings(CLOUDS, 'whistle', 0.69), workshop: wings(WORKSHOP, 'crystal', 0.29),
};
/** an island, the menu, or an arena of the second game */
export type SceneId = 'menu' | LevelId | `night-${StageId}`;
export const isNight = (id: string): id is `night-${StageId}` => id.startsWith('night-');
export const scoreFor = (id: SceneId): Score => (isNight(id) ? NIGHTS[id.slice(6) as StageId] ?? NIGHTS.meadow : SCORES[id === 'testbed' ? 'cove' : id]);
/** 'cove' or 'spider@cove' */
export function scoreById(id: string): Score { const [a, b] = id.split('@'); const at = (k: string): Score => (isNight(k) ? scoreFor(k) : SCORES[k as ScoreId]); return b ? bossScore(a as BossId, at(b)) : at(a); }
export { BOSSES, bossScore, isBoss } from './bosses';
export { DAWN, NIGHTS } from './night';
export { AFTER, DEFEAT, VICTORY } from './theme';
export type * from './types';
