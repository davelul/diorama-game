import type { L } from '@/core/i18n';
import type { Difficulty } from '@/sim/types';
import { l } from './text';

export interface DifficultyDef {
  id: Difficulty; name: L; desc: L;
  /** pest health, head-count, speed, damage; damage to the Lamp; gold; odds of a fine specimen per group; seconds of calm */
  hp: number; count: number; speed: number; bite: number; lamp: number; gold: number; elite: number; build: number;
  score: number;
  /** needs this many stars on the same diorama's previous difficulty */ needs: number;
}
export const DIFFICULTIES: Record<Difficulty, DifficultyDef> = {
  calm: { id: 'calm', name: l('Calm', 'Rolig'), desc: l('A quiet evening at the museum. Pests come singly and apologise.', 'En stille kveld på museet. Skadedyrene kommer én og én og beklager.'), hp: 0.68, count: 0.85, speed: 0.95, bite: 0.65, lamp: 0.55, gold: 1.12, elite: 0.05, build: 30, score: 0.6, needs: 0 },
  proper: { id: 'proper', name: l('Proper', 'Ordentlig'), desc: l('The way it was meant to be. Bring a plan.', 'Slik det var tenkt. Ta med en plan.'), hp: 1, count: 1, speed: 1, bite: 1, lamp: 1, gold: 1, elite: 0.12, build: 25, score: 1, needs: 0 },
  infestation: { id: 'infestation', name: l('Infestation', 'Full invasjon'), desc: l('They have told their friends. The conservator would like you to know it is not personal.', 'De har sagt det til vennene sine. Konservatoren vil at du skal vite at det ikke er personlig.'), hp: 1.38, count: 1.16, speed: 1.06, bite: 1.35, lamp: 1.3, gold: 1, elite: 0.22, build: 22, score: 1.75, needs: 1 },
};
export const DIFFICULTY_IDS: Difficulty[] = ['calm', 'proper', 'infestation'];
