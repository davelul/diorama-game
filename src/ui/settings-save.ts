/** The choices of an older release, made to fit this one. Called once for every save that is read, between cleaning it and moving the profile (store.ts). */
import type { Action, Binds } from '@/core/input';
import { settleBinds } from '@/core/input';
import type { Settings } from './store';

/** The version of the keys a save is written with from now on. Who stores keys stores this beside them. */
export const BINDS_V = 4;
/** What lay where before the four abilities came (round three). Saves hold the whole list, also what nobody ever touched: whoever still has these has not chosen them. */
const BEFORE: Partial<Record<Action, readonly string[]>> = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  interact: ['KeyE', 'Enter'], dash: ['Space', 'ShiftLeft'], q: ['KeyQ'], r: ['KeyR'], ready: ['KeyG'], next: ['Tab'], cancel: ['Escape'], pause: ['Escape', 'KeyP'],
  sell: ['KeyX'], ping: ['KeyT'], speed: ['KeyF'], camLeft: ['KeyZ'], camRight: ['KeyC'], zoomIn: ['Equal', 'NumpadAdd'], zoomOut: ['Minus', 'NumpadSubtract'],
  slot1: ['Digit1'], slot2: ['Digit2'], slot3: ['Digit3'], slot4: ['Digit4'], slot5: ['Digit5'], slot6: ['Digit6'], slot7: ['Digit7'], slot8: ['Digit8'], slot9: ['Digit9'], slot10: ['Digit0'],
};
const same = (a: unknown, b: readonly string[] | undefined): boolean => Array.isArray(a) && !!b && a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * `was` is the `bindsV` that stood in the save, 0 for none: the version of the keys it was written with.
 * Nobody loses a key they have chosen themselves: what is still as it came is let go of and takes the new one, and then every key gets one job (core/input.ts, settleBinds).
 */
export function mendSettings(s: Settings, was: number): Settings {
  const out = { ...s }; delete (out as { clickMove?: boolean }).clickMove;   // it was on for everybody without having been chosen; who wants to walk by clicking says so anew (clickWalk)
  const yes = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d), A = (s.autoAttack ?? {}) as Partial<Settings['autoAttack']>; out.autoAttack = { kbm: yes(A.kbm, false), pad: yes(A.pad, false), touch: yes(A.touch, true) };
  const solo = s.binds?.solo as Partial<Record<Action, unknown>> | undefined; out.bindsV = Math.max(BINDS_V, was); if (was >= BINDS_V || !solo || typeof solo !== 'object') return out;
  const own = Object.fromEntries(Object.entries(solo).filter(([k, v]) => k !== 'confirm' && !same(v, BEFORE[k as Action]))) as Partial<Record<Action, unknown>>;
  if (own.q !== undefined) { own.b ??= own.q; delete own.q; } out.binds = { ...s.binds, solo: settleBinds(own) as Binds }; return out;
}
