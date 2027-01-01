/** The ways through the air: ribbons from the gates in the sky to the Hearth, and the one who hangs up the news of what is coming on them (`skyUi` in view/boards.ts, from game/skynews.ts; docs/round4/monsters.md, 12). Nothing is drawn yet. */
import type { ViewCtx, ViewSystem } from './types';

export function createSkyways(_ctx: ViewCtx): ViewSystem { return { update() { /* no ways yet */ } }; }
