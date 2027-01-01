/**
 * How a run ends on the island itself, before the report: saved, its light runs out into the land; lost, it goes dark and sinks (docs/round4/world.md, 2.5 and 2.6). Nothing is written yet: it only waits a moment, as ever.
 * The game calls `start` once, in the first frame after victory or defeat; then `update` every frame, after the rest of the picture, until it says true; `skip` on any key, click or tap after a second and a half; `reset` when the island is handed on, run or menu: it stands there as if nothing had happened.
 */
import type { CameraRig } from './camera';
import type { ViewCtx } from './types';

export interface EndScene { start(won: boolean): void; update(dt: number): boolean /* true = show the report */; skip(): void; reset(): void }
/** `stage`: the camera, and the hour that is shown instead of the run's own (null = the run's own) */
export function createEndScene(_ctx: ViewCtx, _stage: { readonly cam: CameraRig; dayOverride: number | null }): EndScene {
  let left = 0;
  return { start(won) { left = won ? 4 : 3; }, update: (dt) => (left -= dt) < 0, skip() { /* there is nothing to miss yet */ }, reset() { /* nothing has moved */ } };
}
