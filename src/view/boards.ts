/**
 * Boards on the wall between those who know something and those who draw it, as `plotUi` is for the plots: one side writes, the other reads in its own frame, and neither has to know the other.
 * There is one screen and one game at a time, so there is one of each.
 */
import type { AimUi } from '@/game/aimer';
import type { SkyRoute } from '@/game/skynews';

/** nothing is being aimed */
const IDLE = (): AimUi => ({ slot: 0, l: null, spec: null, state: 'none', ready: 1, inside: [], n: 0, lock: 0, x: 0, z: 0, device: 'kbm' });
/** What is being aimed right now. The Aimer writes, the preview on the ground (view/aim.ts), the brackets round monsters and the cursor read. */
export const aimUi: AimUi = IDLE();
/** Hang up what the Aimer says, or with null take it down: page, photo, end of the run. */
export const showAim = (ui: AimUi | null): void => { Object.assign(aimUi, ui ?? IDLE()); };

/** Hit pause: these monsters stand still in the picture until `until` (on the clock of the picture, `engine.time`, in seconds), and with `hero` the own Warden as well. Only the picture waits, the rules go on. */
export const pauseUi: { ids: Set<number>; until: number; hero: boolean } = { ids: new Set(), until: 0, hero: false };

/** What is coming through the air (game/skynews.ts), for ribbon, card, arrow and horn; `filled` = the flyer the aim has settled on, 0 = none: the ring under it is filled. */
export const skyUi: { routes: SkyRoute[]; filled: number } = { routes: [], filled: 0 };
/** Whoever draws the aim asks for the filled ring here. */
export const skyRing = (id: number): void => { skyUi.filled = id; };
