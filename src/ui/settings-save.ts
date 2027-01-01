/** The choices of an older release, made to fit this one. Called once for every save that is read, between cleaning it and moving the profile (store.ts). */
import type { Settings } from './store';

/** `was` is the `bindsV` that stood in the save, 0 for none: the version of the keys it was written with. Until the keys change there is nothing to mend. */
export const mendSettings = (s: Settings, _was: number): Settings => s;
