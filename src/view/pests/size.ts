/** How much larger than the sim's body each pest is drawn: small ones grow so that a face still reads at play distance. The sim (radii, ranges, hits) does not know about it. */
import type { EnemyId } from '@/sim/types';
const S: Partial<Record<EnemyId, number>> = { silverfish: 1.28, ant: 1.35, spiderling: 1.38, dustling: 1.35, beetle: 1.28, earwig: 1.28, larva: 1.25, woodworm: 1.25, weevil: 1.25, mold: 1.15, knight: 1.22, sapper: 1.28, moth: 1.35, bats: 1.5, hornet: 1.35, balloon: 1.15, wyvern: 1.30, pillbug: 1.22, stag: 1.08, spider: 1.12, shade: 1.25, centipede: 1.1, mouse: 1.12, hawkmoth: 1.12, dragon: 1.10 };
export const pestScale = (t: EnemyId): number => S[t] ?? 1.2;
