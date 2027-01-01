/** Stardust: what a run pays and what it buys. Until the Armoury is there nothing pays and nothing costs. */
import type { TowerId } from '@/sim/types';
import type { RunSummary } from './progress';

export const DUST = { v0: 0, v1: 0, win: 0, star: 0, mini: 0, final: 0, far: 0, daily: 0, weekly: 0, page: 0, level: 0, diff: { calm: 1, proper: 1, infestation: 1 }, first: { calm: 0, proper: 0, infestation: 0 }, least: 0 };
/** what a finished run pays this player */
export const dustOf = (_r: RunSummary): number => 0;
/** to learn a tower */
export const towerPrice = (_t: TowerId): number => 0;
/** for step 1..5 in one that is learned */
export const stepPrice = (_t: TowerId, _step: number): number => 0;
/** which to learn next, first the one that helps most */
export const SUGGEST: readonly TowerId[] = [];

/** From level n of a Warden's mastery to n + 1, n = 1..19. */
export const masteryNeed = (n: number): number => 60 + 35 * n;
export const masteryLevel = (xp: number): number => { let n = 1, left = xp; while (n < 20 && left >= masteryNeed(n)) left -= masteryNeed(n++); return n; };
/** how many of the five choices of a talent are open */
export const talentsFor = (level: number): number => Math.min(5, Math.floor(level / 4));
