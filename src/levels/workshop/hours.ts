/** One evening at the desk: low sun through the window, the lamp that somebody lit without anybody noticing, blue night with one warm circle in it, and a pink window. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

/** where the key light stands: the window behind on the left, and the lamp behind on the right */
const WINDOW = -128, LAMP = 137, air = { y: 0, h: 9, g: 0.7, rays: 0.4, noise: 0.5 };
export const HOURS: AtmoKey[] = [
  // late afternoon: the whole desk in honey, cool shade
  atmo(PRESET.golden, 0, { sunAz: WINDOW, sunEl: 40, sunColor: '#ffe6bc', sunI: 5.2, skyTop: '#4a7fd0', skyMid: '#9cc0ea', skyLow: '#ffe2bc', skyI: 1.2, bounce: '#a07a5c', fog: { ...air, color: '#fff0da', density: 0.0012 }, exposure: 1.0, grade: { sat: 1.04, contrast: 1.0, vignette: 0.3 }, night: 0, clouds: 0.02 }),
  // the sun looks in under the clouds
  atmo(PRESET.golden, 0.26, { sunAz: WINDOW - 6, sunEl: 29, sunColor: '#ffcf96', sunI: 5.8, skyTop: '#4666c4', skyMid: '#a99cdc', skyLow: '#ffbf98', skyI: 1.2, bounce: '#9a6c58', fog: { ...air, color: '#ffdcb8', density: 0.0016 }, exposure: 1.0, grade: { sat: 1.05, contrast: 1.0, tint: '#ffeed6', vignette: 0.32 }, night: 0.12, clouds: 0.02 }),
  atmo(PRESET.golden, 0.40, { sunAz: WINDOW - 8, sunEl: 25, sunColor: '#ffb884', sunI: 5.0, skyTop: '#3f55b8', skyMid: '#a184d0', skyLow: '#ffa884', skyI: 1.25, bounce: '#8a5c5c', fog: { ...air, color: '#ffc8a8', density: 0.0018 }, exposure: 1.04, grade: { sat: 1.05, contrast: 1.0, tint: '#ffdfcc', vignette: 0.34 }, night: 0.28, clouds: 0.02 }),
  // the window goes blue, the lamp is on
  atmo(PRESET.blue, 0.54, { sunAz: LAMP, sunEl: 42, sunColor: '#ffcf90', sunI: 3.0, skyTop: '#2f55b8', skyMid: '#6a7fdc', skyLow: '#b08ac8', skyI: 1.5, bounce: '#6a5484', fog: { ...air, color: '#c8b8ee', density: 0.0018 }, exposure: 1.12, grade: { sat: 1.05, contrast: 0.99, tint: '#f6f0ff', vignette: 0.36 }, night: 0.74, clouds: 0.02 }),
  // forty watts against the whole night
  atmo(PRESET.moonlit, 0.74, { sunAz: LAMP, sunEl: 40, sunColor: '#ffc27a', sunI: 2.7, skyTop: '#1c3478', skyMid: '#3f58a8', skyLow: '#6f66a8', skyI: 1.4, bounce: '#564878', fog: { ...air, color: '#b8a8e0', density: 0.0018 }, exposure: 1.16, grade: { sat: 1.05, contrast: 0.99, tint: '#fffaf4', vignette: 0.4 }, night: 1, clouds: 0.02 }),
  atmo(PRESET.moonlit, 0.92, { sunAz: LAMP, sunEl: 40, sunColor: '#ffbe74', sunI: 2.6, skyTop: '#1f3a80', skyMid: '#4560ac', skyLow: '#7a6cac', skyI: 1.4, bounce: '#5a4a78', fog: { ...air, color: '#b8a8e0', density: 0.0018 }, exposure: 1.16, grade: { sat: 1.05, contrast: 0.99, tint: '#fffaf4', vignette: 0.4 }, night: 1, clouds: 0.02 }),
  // the window again, pink this time
  atmo(PRESET.dawn, 1, { sunAz: WINDOW + 4, sunEl: 32, sunColor: '#ffd6bc', sunI: 5.0, skyTop: '#5a86d4', skyMid: '#c4b0e4', skyLow: '#ffc8b8', skyI: 1.25, bounce: '#a07a70', fog: { ...air, color: '#ffe4dc', density: 0.0014 }, exposure: 1.02, grade: { sat: 1.04, contrast: 1.0, vignette: 0.3 }, night: 0.05, clouds: 0.02 }),
];
