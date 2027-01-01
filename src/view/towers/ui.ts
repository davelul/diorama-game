/** What the HUD wants shown on the plots, and what the towers let the plots know. Lives here so towers and plots can both read it without importing each other. */
import type * as THREE from 'three';
import type { Branch, TowerId } from '@/sim/types';
export interface PlotPreview { plot: number; tower: TowerId; level?: number; branch?: Branch }
/** of a tower that is awake: how near its great moment is, 0..1; how far into the wind-up, 0..1; seconds since the blow (99 = none lately); the colour of its light */
export interface PlotAct { k: number; wind: number; hit: number; c: THREE.Color }
export const plotUi: { /** plot under the mouse, -1 = none */ hover: number; /** ghost + range ring of a tower being considered */ preview: PlotPreview | null; /** the same for the second player on the couch */ preview2: PlotPreview | null; /** by plot: written by the towers, drawn by the plots */ readonly act: Map<number, PlotAct> } = { hover: -1, preview: null, preview2: null, act: new Map() };
export function setPlotPreview(p: PlotPreview | null, who = 0): void { if (who) plotUi.preview2 = p; else plotUi.preview = p; if (!p && !who) plotUi.preview2 = null; }
