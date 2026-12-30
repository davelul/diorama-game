import type { LevelId } from '@/sim/types';
import { bossScore } from './bosses';
import type { BossId, SceneScore, Score, ScoreId } from './types';
import { MENU, WORKSHOP } from './theme';
import { AURORA, COVE, MILL, STAVE } from './norden';
import { GARDEN, OASIS, RAINCITY, TEMPLE } from './faraway';
import { AQUARIUM, CLOUDS, FORGE } from './impossible';

export const SCORES: Record<ScoreId, SceneScore> = { menu: MENU, cove: COVE, mill: MILL, stave: STAVE, aurora: AURORA, garden: GARDEN, temple: TEMPLE, oasis: OASIS, raincity: RAINCITY, forge: FORGE, aquarium: AQUARIUM, clouds: CLOUDS, workshop: WORKSHOP };
export const scoreFor = (id: LevelId | 'menu'): SceneScore => SCORES[id === 'testbed' ? 'cove' : id];
/** 'cove' or 'spider@cove' */
export function scoreById(id: string): Score { const [a, b] = id.split('@'); return b ? bossScore(a as BossId, SCORES[b as ScoreId]) : SCORES[a as ScoreId]; }
export { BOSSES, bossScore, isBoss } from './bosses';
export { AFTER, DEFEAT, VICTORY } from './theme';
export type * from './types';
