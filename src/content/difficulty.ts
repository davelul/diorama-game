import type { L } from '@/core/i18n';
import type { Difficulty } from '@/sim/types';
import { l } from './text';

export interface DifficultyDef {
  id: Difficulty; name: L; desc: L;
  /** health of monsters, head-count, speed, damage; damage to the Hearth; gold; odds of a crowned one per group; seconds of calm */
  hp: number; count: number; speed: number; bite: number; lamp: number; gold: number; elite: number; build: number;
  score: number;
  /** needs this many stars on the same island on Proper */ needs: number;
}
export const DIFFICULTIES: Record<Difficulty, DifficultyDef> = {
  calm: { id: 'calm', name: l('Calm', 'Rolig'), desc: l('They come a few at a time and seem a little unsure.', 'De kommer noen få om gangen og virker litt usikre.'), hp: 0.94, count: 0.92, speed: 0.96, bite: 0.75, lamp: 0.7, gold: 1.06, elite: 0.05, build: 30, score: 0.6, needs: 0 },
  proper: { id: 'proper', name: l('Proper', 'Ordentlig'), desc: l('The way it is meant to be. Bring a plan.', 'Slik det er ment å være. Ta med en plan.'), hp: 1, count: 1, speed: 1, bite: 1, lamp: 1, gold: 1, elite: 0.12, build: 25, score: 1, needs: 0 },
  infestation: { id: 'infestation', name: l('Full Invasion', 'Full invasjon'), desc: l('They have told everyone they know. Bring friends, or a very good plan.', 'De har sagt det til alle de kjenner. Ta med venner, eller en svært god plan.'), hp: 1.25, count: 1.13, speed: 1.06, bite: 1.35, lamp: 1.3, gold: 1, elite: 0.22, build: 22, score: 1.75, needs: 1 },
};
export const DIFFICULTY_IDS: Difficulty[] = ['calm', 'proper', 'infestation'];
