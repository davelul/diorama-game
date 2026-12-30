/** What the HUD wants shown on the plots. Lives here so towers and plots can both read it without importing each other. */
import type { Branch, TowerId } from '@/sim/types';
export interface PlotPreview { plot: number; tower: TowerId; level?: number; branch?: Branch }
export const plotUi: { /** plot under the mouse, -1 = none */ hover: number; /** ghost + range ring of a tower being considered */ preview: PlotPreview | null; /** the same for the second player on the couch */ preview2: PlotPreview | null } = { hover: -1, preview: null, preview2: null };
export function setPlotPreview(p: PlotPreview | null, who = 0): void { if (who) plotUi.preview2 = p; else plotUi.preview = p; if (!p && !who) plotUi.preview2 = null; }
