/** Run-wide rules and economy constants, plus the small helpers the UI shares with the sim. */
import type { GameState } from '@/sim/types';

export const RULES = {
  /** seconds of calm before the first wave, and before every later one */ firstBuild: 20, build: 25,
  lampHp: 100,
  /** a wave called early pays this much gold per second saved */ earlyPerSec: 1.1,
  /** gold for clearing wave w: base + per·w; perfect waves add */ clearBase: 14, clearPer: 2.5, perfect: 10,
  /** refund share when selling */ sell: 0.75,
  /** charm drafts: after the first wave, then after every third; a felled mini-boss adds one more */ draftFirst: 1, draftEvery: 3, draftTime: 45, rerollCost: 20, rerollStep: 20, options: 3,
  /** share of the price one hero pours per second, and the floor in coins per second */ pourShare: 0.75, pourMin: 45,
  /** reach for plots and mechanisms */ plotReach: 2.7, mechReach: 2.2,
  /** extra hands: head-count and health per additional hero */ coopCount: 0.45, coopHp: 0.23, coopBoss: 0.75,
  /** share of a bounty that is banked at the kill; the rest falls as coins */ atOnce: 0.5,
  /** drops of lamp oil: health each, odds per unit of a pest's cost while the Lamp is hurt, seconds before it dries */ oil: 2, oilOdds: 0.008, oilT: 25,
  star2: 0.6,
} as const;

/** Multiplier on list prices for this team. */
export const costMul = (s: GameState, upgrade: boolean): number => (upgrade ? s.prices.upgrade : s.prices.build);
export const sellShare = (s: GameState): number => s.prices.sell;
/** Gold you get for starting the wave now. */
export const earlyBonus = (s: GameState): number => (s.phase === 'build' && s.buildT > 0.5 && !s.draft ? Math.round(s.buildT * RULES.earlyPerSec * (s.prices.early ?? 1)) : 0);
export const starsFor = (lampHp: number, lampMaxHp: number): number => (lampHp <= 0 ? 0 : lampHp >= lampMaxHp - 0.5 ? 3 : lampHp >= lampMaxHp * RULES.star2 ? 2 : 1);
