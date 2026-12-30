/** How much larger than the sim's body each pest is drawn. The sim (radii, ranges, hits) does not know about it. */
import type { EnemyId } from '@/sim/types';
const BOSS: Partial<Record<EnemyId, number>> = { spider: 1, centipede: 1, mouse: 1, hawkmoth: 1 };
export const pestScale = (t: EnemyId): number => BOSS[t] ?? 1.2;
