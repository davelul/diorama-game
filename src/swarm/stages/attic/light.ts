/** One night in the palace. It is open to the sky now: the last sun comes in over the western columns, and then the moon stands in the north, near and low, and does not move until morning. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';

const M = PRESET.moonlit, G = { sat: 1.05, contrast: 1.02, tint: '#fbf9ff', vignette: 0.34, bloom: 1.25 };
export const NIGHT: AtmoKey[] = [
  // the last sun: peach over lilac, long shadows of columns
  atmo(PRESET.golden, 0, { sunAz: -112, sunEl: 32, sunColor: '#ffc4a4', sunI: 4.0, skyTop: '#3e56c4', skyMid: '#a88ae0', skyLow: '#ffb49c', skyI: 1.3, bounce: '#8a78b8', exposure: 1.02, night: 0.35, clouds: 0, fog: { color: '#f4c8d8', density: 0.0026, y: 0, h: 14, noise: 0.4 }, grade: G }),
  atmo(PRESET.blue, 0.14, { sunAz: -132, sunEl: 42, sunColor: '#e0b8ec', sunI: 2.5, skyTop: '#2c46b4', skyMid: '#7068d0', skyLow: '#d898d0', skyI: 1.42, bounce: '#6660b0', exposure: 1.16, night: 0.8, clouds: 0, fog: { color: '#b4a0e4', density: 0.0026, y: 0, h: 14, noise: 0.4 }, grade: G }),
  atmo(PRESET.blue, 0.3, { sunAz: -158, sunEl: 48, sunColor: '#c0c4ff', sunI: 2.4, skyTop: '#16286c', skyMid: '#3c58ac', skyLow: '#8a78c4', skyI: 1.44, bounce: '#565aa8', exposure: 1.24, night: 1, clouds: 0, fog: { color: '#8c94dc', density: 0.0026, y: 0, h: 14, noise: 0.4 }, grade: G }),
  // the moon stands over the great ring
  atmo(M, 0.5, { sunAz: 176, sunEl: 52, sunColor: '#c2d4ff', sunI: 2.6, skyTop: '#16286c', skyMid: '#3c58ac', skyLow: '#8a78c4', skyI: 1.40, bounce: '#5058a4', exposure: 1.26, night: 1, clouds: 0, fog: { color: '#8a9ce4', density: 0.0026, y: 0, h: 14, noise: 0.4 }, grade: G }),
  atmo(M, 0.74, { sunAz: 160, sunEl: 48, sunColor: '#c8dcff', sunI: 2.2, skyTop: '#16286c', skyMid: '#3c58ac', skyLow: '#8a78c4', skyI: 1.34, bounce: '#5a62aa', exposure: 1.26, night: 0.95, clouds: 0, fog: { color: '#98a8e8', density: 0.0026, y: 0, h: 14, noise: 0.4 }, grade: G }),
  // grey, then rose
  atmo(PRESET.dawn, 0.89, { sunAz: 130, sunEl: 36, sunColor: '#ffbcc8', sunI: 3.1, skyTop: '#3c5cc0', skyMid: '#9a94e0', skyLow: '#ffb4c4', skyI: 1.36, bounce: '#8078b4', exposure: 1.12, night: 0.5, clouds: 0, fog: { color: '#e8c4e0', density: 0.0026, y: 0, h: 14, noise: 0.4 }, grade: G }),
  // morning
  atmo(PRESET.dawn, 1, { sunAz: 116, sunEl: 34, sunColor: '#ffdcb4', sunI: 4.6, skyTop: '#4a80d8', skyMid: '#b0b8f0', skyLow: '#ffdcc4', skyI: 1.2, bounce: '#a094b8', exposure: 0.98, night: 0.05, clouds: 0, fog: { color: '#ffe8dc', density: 0.0024, y: 0, h: 14, noise: 0.4 }, grade: G }),
];
