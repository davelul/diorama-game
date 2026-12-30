/** STAND-IN by the lead; owned by `hud`. */
import type { NightPages } from './api';
export const nightPages: NightPages = {
  pause(_ui, o) { queueMicrotask(() => o.onResume()); return { close() {} }; },
  report(_ui, o) { setTimeout(() => o.onHome(), 2000); return { close() {} }; },
};
