/** Lists of names both sides share; their order is part of the protocol (hashed into the handshake). Append only. */
import { ENEMY_IDS, HERO_IDS } from '@/sim/types';
import { RELIC_IDS } from '../content/relics';
import { PASSIVE_IDS, STAGE_IDS, WEAPON_IDS, type AreaKind, type DropKind, type EnemyId, type FoeAct, type HelperKind, type HurtSrc, type ShotKind } from '../types';

/** every name exactly once, or the compiler complains */ const all = <T extends string>() => <L extends readonly T[]>(l: L & ([T] extends [L[number]] ? unknown : { missing: Exclude<T, L[number]> })): readonly T[] => l;
export const SHOT_KINDS = all<ShotKind>()(['arrow', 'splitarrow', 'wave', 'ink', 'matches', 'needle', 'ball', 'shell', 'bead', 'pin', 'top', 'scissors', 'marble', 'plane', 'crane', 'button', 'note', 'iron', 'soldierball', 'spit', 'web', 'sting', 'spore', 'sledge', 'knife', 'icewind'] as const);
export const AREA_KINDS = all<AreaKind>()(['fire', 'smoke', 'mothball', 'frost', 'blizzard', 'lantern', 'lighthouse', 'lens', 'sunmirror', 'blot', 'seam', 'thread', 'notes', 'pinsring', 'glue', 'light', 'web', 'spores', 'dust', 'lava', 'ice', 'winter', 'inkline'] as const);
export const HELPER_KINDS = all<HelperKind>()(['tin', 'nutcracker', 'drummer', 'guard', 'stag', 'magpie', 'glo', 'grim', 'copy'] as const);
export const DROP_KINDS = all<DropKind>()(['glim1', 'glim2', 'glim3', 'coin', 'purse', 'chest', 'goldchest', 'jam', 'magnet', 'firework', 'bell', 'sugar', 'mushroom', 'cloak', 'lens2x', 'ward'] as const);
export const FOE_ACTS = all<FoeAct>()(['', 'windup', 'charge', 'spit', 'summon', 'sweep', 'gust', 'dive', 'curl', 'roar', 'burst', 'burrow'] as const);
export const SRCS: readonly HurtSrc[] = [...WEAPON_IDS, 'ult', 'relic', 'burn', 'poison', 'event', 'arena', 'cast', 'react'];
/** '' for "no particular one" */ export const ENEMIES: readonly (EnemyId | '')[] = ['', ...ENEMY_IDS];
export const PHASES = ['play', 'draft', 'chest', 'victory', 'defeat'] as const;
export const HERO_STATES = ['alive', 'down', 'gone'] as const;
export const nameSignature = (): string => [SHOT_KINDS, AREA_KINDS, HELPER_KINDS, DROP_KINDS, FOE_ACTS, SRCS, ENEMIES, HERO_IDS, PASSIVE_IDS, RELIC_IDS, STAGE_IDS].map((l) => l.join()).join(';');
