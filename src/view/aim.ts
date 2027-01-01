/**
 * What the own hand aims, drawn on the ground: in paper white with dark ink round it, so that it is never taken for a danger (docs/round4/controls.md, 9). Reads `aimUi` (view/boards.ts), for both games. Nothing is drawn yet.
 * Whatever it needs must be made here and not when somebody begins to aim: the loading page is the only time for it.
 */
import type { SwarmCtx, SwarmSystem } from '@/swarm/view/types';
import type { ViewCtx, ViewSystem } from './types';

export function createAim(_ctx: ViewCtx): ViewSystem { return { update() { /* nothing is aimed yet */ } }; }
/** The same over the ground of the night. */
export function createNightAim(_ctx: SwarmCtx): SwarmSystem { return { update() { /* nothing is aimed yet */ } }; }
