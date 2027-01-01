/** The elements at night. Only those with a name carry a mark: crowned ones, bosses, the golden thief. Two different ones on the same monster become a third thing. What is the same by day and by night has the same element. Rules: sim/marks.ts; the picture: view/fx/react.ts. */
import type { ElementId } from '@/sim/types';
import type { HeroId, WeaponId } from '../types';

/** 1 fire, 2 frost, 3 storm, 4 wild; 5 on a monster = it has just been through a reaction and takes none for a while */
export type Mark = 1 | 2 | 3 | 4;
export const MARK_OF: Record<ElementId, Mark> = { fire: 1, frost: 2, storm: 3, wild: 4 };
/** '' where there is none */ export const MARK_IDS: readonly (ElementId | '')[] = ['', 'fire', 'frost', 'storm', 'wild', ''];
export const RESTING = 5;
export const ELEMENT_OF: Partial<Record<WeaponId, Mark>> = { matches: 1, lantern: 1, mortar: 1, glo: 1, globe: 2, icespear: 2, leyden: 3, sledge: 3, top: 3, censer: 4, pins: 4 };
/** the one ability, and the great one */
export const CAST_EL: Partial<Record<HeroId, Mark>> = { linnea: 4, flint: 1, tora: 3, embla: 1, ylva: 2 };
export const ULT_EL: Partial<Record<HeroId, Mark>> = { linnea: 4, flint: 1, tora: 3, embla: 1, ylva: 2 };
/** how long a mark stays, how long a monster takes none after a reaction, what weak and tough are worth on those with a name, and how many reactions one step may hold: the rest waits for the next */
export const MARKS = { dur: 5, rest: 3, bossRest: 5, weak: 1.2, tough: 0.8, most: 3 };
/** in the order of the numbers on the line */
export const REACT_IDS = ['steam', 'blast', 'wildfire', 'shatter', 'iceroots', 'seeds'] as const;
/** which of them two different marks become; -1 = nothing (the same one, or none) */
export const reactionOf = (a: number, b: number): number => { const k = a < b ? a * 10 + b : b * 10 + a; return k === 12 ? 0 : k === 13 ? 1 : k === 14 ? 2 : k === 23 ? 3 : k === 24 ? 4 : k === 34 ? 5 : -1; };
/** What each is worth, in goblins' health. */
export const REACT = {
  steam: { self: 10, others: 3, r: 3, stun: 0.5 }, blast: { all: 6, r: 4, knock: 2 }, wildfire: { dps: 0.9, r: 4, dur: 4 }, shatter: { share: 0.08, boss: 0.02, most: 12, armour: 0.5, dur: 4, others: 3, r: 3 },
  iceroots: { all: 2, r: 4, freeze: 1.2, bossK: 0.75, bossT: 2.5 }, seeds: { n: 6, each: 3.5, r: 6 },
} as const;
