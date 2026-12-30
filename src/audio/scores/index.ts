import type { LevelId } from '@/sim/types';
import { bossScore } from './bosses';
import type { BossId, SceneScore, Score, ScoreId } from './types';
import { NIGHTS } from './night';
import type { StageId } from '@/swarm/types';
import { MENU, WORKSHOP } from './theme';
import { AURORA, COVE, MILL, STAVE } from './norden';
import { GARDEN, OASIS, RAINCITY, TEMPLE } from './faraway';
import { AQUARIUM, CLOUDS, FORGE } from './impossible';

export const SCORES: Record<ScoreId, SceneScore> = { menu: MENU, cove: COVE, mill: MILL, stave: STAVE, aurora: AURORA, garden: GARDEN, temple: TEMPLE, oasis: OASIS, raincity: RAINCITY, forge: FORGE, aquarium: AQUARIUM, clouds: CLOUDS, workshop: WORKSHOP };
/** a shelf's diorama, the menu, or an arena of the second game */
export type SceneId = 'menu' | LevelId | `night-${StageId}`;
export const isNight = (id: string): id is `night-${StageId}` => id.startsWith('night-');
export const scoreFor = (id: SceneId): Score => (isNight(id) ? NIGHTS[id.slice(6) as StageId] ?? NIGHTS.meadow : SCORES[id === 'testbed' ? 'cove' : id]);
/** 'cove' or 'spider@cove' */
export function scoreById(id: string): Score { const [a, b] = id.split('@'); const at = (k: string): Score => (isNight(k) ? scoreFor(k) : SCORES[k as ScoreId]); return b ? bossScore(a as BossId, at(b)) : at(a); }
export { BOSSES, bossScore, isBoss } from './bosses';
export { DAWN, NIGHTS } from './night';
export { AFTER, DEFEAT, VICTORY } from './theme';
export type * from './types';
