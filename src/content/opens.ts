/** Which pages somebody has. No page decides by itself whether it exists. */
import type { HeroId } from '@/sim/types';
import { masteryLevel } from './dust';
import type { Profile } from './progress';

export type Page = 'armoury' | 'hand' | 'sky' | 'feats' | 'daily' | 'weekly';
/** Until the new pages are there: those of today, for everybody. */
export const opens = (_p: Profile): Record<Page, boolean> => ({ armoury: false, hand: false, sky: true, feats: true, daily: true, weekly: false });
export const talentsOpen = (p: Profile, h: HeroId): boolean => masteryLevel(p.heroXp[h] ?? 0) >= 4;
