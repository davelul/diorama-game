import type { LevelId } from '@/sim/types';
import type { SceneScore, ScoreId } from './types';
import { MENU, WORKSHOP } from './theme';
import { AURORA, COVE, MILL, STAVE } from './norden';
import { GARDEN, OASIS, RAINCITY, TEMPLE } from './faraway';
import { AQUARIUM, CLOUDS, FORGE } from './impossible';

export const SCORES: Record<ScoreId, SceneScore> = { menu: MENU, cove: COVE, mill: MILL, stave: STAVE, aurora: AURORA, garden: GARDEN, temple: TEMPLE, oasis: OASIS, raincity: RAINCITY, forge: FORGE, aquarium: AQUARIUM, clouds: CLOUDS, workshop: WORKSHOP };
export const scoreFor = (id: LevelId | 'menu'): SceneScore => SCORES[id === 'testbed' ? 'cove' : id];
export { DEFEAT, VICTORY } from './theme';
export type * from './types';
