/** Which pages somebody has: they come one after the other, and none is ever taken back (docs/round4/growth.md 10.1). No page decides by itself whether it exists, and what is not open is not shown at all. */
import type { HeroId } from '@/sim/types';
import { masteryLevel } from './dust';
import { CABINET, clearedCount, unlockedTowers, type Profile } from './progress';

export type Page = 'armoury' | 'hand' | 'sky' | 'feats' | 'daily' | 'weekly';
/** in the order in which the result page speaks of them */
export const PAGES_IN_ORDER: readonly Page[] = ['armoury', 'hand', 'sky', 'daily', 'weekly', 'feats'];
export function opens(p: Profile): Record<Page, boolean> {
  const saved = clearedCount(p), has = (k: Page): boolean => p.kept.includes(k), one = p.runs >= 1;
  return { armoury: one || has('armoury'), /** with eight or fewer the hand is everything one has */ hand: unlockedTowers(p).length > 8 || has('hand'), sky: saved >= 2 || has('sky'), feats: one || has('feats'), daily: p.runs >= 3 || has('daily'), weekly: saved >= CABINET.length || has('weekly') };
}
/** Pages that were closed before this run and are open now, for one line on the result page. */
export const opened = (before: Profile, after: Profile): Page[] => { const a = opens(before), b = opens(after); return PAGES_IN_ORDER.filter((k) => b[k] && !a[k]); };
/** Talents and outfits of a Warden. */
export const talentsOpen = (p: Profile, h: HeroId): boolean => masteryLevel(p.heroXp[h] ?? 0) >= 4;
