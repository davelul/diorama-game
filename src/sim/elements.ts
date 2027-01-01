/**
 * Elements: fire, frost, storm, wild. A hit leaves a mark, another element on top of it makes the two react.
 * The numbers are here; the rules come with towers.md 1. Until then nothing marks, nothing reacts and nobody is weak or tough, so that everything fights as before.
 */
import type { Mob, World } from './world';

export { elementOf, nearElement } from '@/content/towers';
export { elCode } from './types';

/** What is being dealt, beside the number. Whoever makes a shot, a zone, a soldier or an after() passes it on without thinking about it. */
export interface Deal {
  /** -1 = look it up from `by`, 0 = none, 1..4 = this one (ELEMENTS) */ el: number;
  /** one purse for everything an ability or a great act sets off, also seconds later: so many reactions are left in it */ great: { left: number } | null;
  /** Temper: a blow that goes on to the nearest other, in whose name, and how many times still */ jump: { by: number; left: number } | null;
}
/** seconds a mark lasts, and how that changes for the weak and the tough */
export const MARK = { dur: 4, weak: 1.5, tough: 0.5 } as const;
/** lock: no new mark after a reaction (bosses bossLock). own: a tower, or the weapon of a Warden, sets off one reaction in so many seconds. great: so many for one ability. large, boss: × on the one who reacts. pow: how the damage follows the health of the wave */
export const REACT = { lock: 6, bossLock: 4, own: 2.5, great: 12, large: 2, boss: 3, pow: 0.85 } as const;
/** The six, in the order of RunStats.react. hit: damage to the one who reacts; near: to others, within r, at most n of them; hold: seconds it is rooted; crack, crackFor: share of its armour that is gone, and for how long */
export const REACTIONS = [
  { id: 'steam', a: 'fire', b: 'frost', hit: 20, near: 0, r: 0, n: 0, hold: 0, crack: 0, crackFor: 0 },
  { id: 'blast', a: 'fire', b: 'storm', hit: 6, near: 6, r: 2.6, n: 99, hold: 0, crack: 0, crackFor: 0 },
  { id: 'wildfire', a: 'fire', b: 'wild', hit: 6, near: 6, r: 4, n: 3, hold: 0, crack: 0, crackFor: 0 },
  { id: 'shatter', a: 'frost', b: 'storm', hit: 14, near: 0, r: 0, n: 0, hold: 0, crack: 0.7, crackFor: 5 },
  { id: 'iceroots', a: 'frost', b: 'wild', hit: 7, near: 0, r: 0, n: 0, hold: 1.4, crack: 0, crackFor: 0 },
  { id: 'seeds', a: 'storm', b: 'wild', hit: 0, near: 7, r: 6, n: 3, hold: 0, crack: 0, crackFor: 0 },
] as const;

/** Called first in World.damage(), before armour. */
export function mark(_w: World, _m: Mob, _el: number, _by: number, _great: Deal['great']): void { /* towers.md 1.3 */ }
/** k = which of the six. The blow itself falls one tick later (w.after(0)), so that the hit that caused it is over. */
export function react(_w: World, _m: Mob, _k: number, _by: number): void { /* towers.md 1.4 */ }
/** Takes the mark away without a reaction and without the pause. True if there was one. */
export function spend(_m: Mob): boolean { return false; }
/** Weak and tough. 1 when el is 0. */
export function elementMul(_w: World, _m: Mob, _el: number): number { return 1; }
/** In which order an area hit goes through its list, so that the clock of `by` is not spent on the smallest. Called in blast(), in sim/zones.ts and in within(), and by nobody else. */
export function order(_w: World, list: Mob[], _el: number, _by: number): Mob[] { return list; }
/** The mark begins anew (star bow5). */
export function renew(_m: Mob): void { /* towers.md 1.4 */ }
