/** What the team wins on the way, as it is seen on the island: the chest (GameState.chestX, chestZ), the new level, the ring of blessings (docs/round4/growth.md, 2 and 3). Nothing is drawn yet. */
import type { ViewCtx, ViewSystem } from './types';

export function createGrowth(_ctx: ViewCtx): ViewSystem { return { update() { /* nothing to show yet */ } }; }
