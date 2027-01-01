/**
 * One winter night in the open sky: the last peach-coloured light, blue hour, moonrise, the darkest hour under the northern lights, a clear cold hour, and a rose dawn.
 * `aurora` stays 0: it would redraw the reflections of the whole sky several times a second. Curtains, glow on the snow and the lights in the lake are drawn by the arena itself (uAur in art.ts).
 * The snow is never white after dusk: it lies in a deep blue middle tone, so that windows, pests and danger marks are the brightest things on it. The key swings slowly from the left (sun gone down in the west) over the moon in the back to the dawn on the right.
 */
import { atmo, PRESET } from '@/render/presets';
import type { AtmoKey } from '@/levels/types';
const clear = { density: 0.003, y: 0, h: 4, g: 0.5, rays: 0.7, noise: 0.6 }, dark = { sat: 1.0, contrast: 1.0, tint: '#f6fbff', vignette: 0.32 };
export const NIGHT: AtmoKey[] = [
  atmo(PRESET.golden, 0, { sunAz: 74, sunEl: 21, sunColor: '#ffc39c', sunI: 4.9, skyTop: '#5470d6', skyMid: '#b2a2e4', skyLow: '#ffb7a4', skyI: 1.15, bounce: '#b8b0dc', fog: { ...clear, color: '#ffd6cc', density: 0.004, rays: 1.1 }, exposure: 1.04, grade: { sat: 1.05, contrast: 1, tint: '#fcfdff', vignette: 0.26 }, night: 0.22, clouds: 0, aurora: 0, back: { top: '#565488', low: '#c08c94' } }),
  atmo(PRESET.blue, 0.13, { sunAz: 90, sunEl: 30, sunColor: '#ffc6e0', sunI: 2.9, skyTop: '#2f4cc0', skyMid: '#7f78e6', skyLow: '#ff9cc6', skyI: 1.3, bounce: '#7a78d4', fog: { ...clear, color: '#c0a8f4', density: 0.005 }, exposure: 1.2, grade: dark, night: 0.66, clouds: 0, aurora: 0, back: { top: '#232250', low: '#6a4a7c' } }),
  atmo(PRESET.aurora, 0.3, { sunAz: 104, sunEl: 42, sunColor: '#cfdcff', sunI: 2.2, skyTop: '#1f3a92', skyMid: '#4270c8', skyLow: '#8a86e0', skyI: 1.3, bounce: '#4a5c98', fog: { ...clear, color: '#8fa4e6' }, exposure: 1.2, grade: dark, aurora: 0, back: { top: '#101634', low: '#2c2c56' } }),
  atmo(PRESET.aurora, 0.5, { sunAz: 110, sunEl: 46, sunColor: '#c4dcff', sunI: 2.2, skyTop: '#1a3488', skyMid: '#3a6cc2', skyLow: '#62a0e0', skyI: 1.28, bounce: '#3e5694', fog: { ...clear, color: '#86a6e2' }, exposure: 1.22, grade: { ...dark, vignette: 0.38 }, aurora: 0, back: { top: '#0c1130', low: '#22284e' } }),
  atmo(PRESET.aurora, 0.76, { sunAz: 112, sunEl: 44, sunColor: '#d6e0ff', sunI: 2.2, skyTop: '#22409a', skyMid: '#4c74cc', skyLow: '#a08ee6', skyI: 1.3, bounce: '#4c5c9c', fog: { ...clear, color: '#94a8e8' }, exposure: 1.2, grade: dark, aurora: 0, back: { top: '#121838', low: '#34305c' } }),
  atmo(PRESET.dawn, 0.9, { sunAz: 88, sunEl: 26, sunColor: '#ffb4bc', sunI: 2.9, skyTop: '#4a62c4', skyMid: '#9a8ce0', skyLow: '#ffa8b4', skyI: 1.25, bounce: '#9a90cc', fog: { ...clear, color: '#e8b8dc', density: 0.005 }, exposure: 1.14, grade: dark, night: 0.62, clouds: 0, aurora: 0, back: { top: '#40427c', low: '#b07894' } }),
  atmo(PRESET.dawn, 1, { sunAz: 62, sunEl: 21, sunColor: '#ffd2b4', sunI: 4.7, skyTop: '#5a8ce4', skyMid: '#b4c0f4', skyLow: '#ffc6c4', skyI: 1.2, bounce: '#bcc4e4', fog: { ...clear, color: '#ffe2de', density: 0.004 }, exposure: 1.02, grade: { sat: 1.05, contrast: 1, tint: '#fcfdff', vignette: 0.24 }, night: 0.1, clouds: 0, aurora: 0, back: { top: '#7078ac', low: '#d8a4ac' } }),
];
