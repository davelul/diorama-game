/**
 * One day in the wet: steamy dawn → shafted noon → copper dusk → a night where the water does the lighting → pink dawn.
 * Waves are fought mostly before t 0.5, so those keys are clear over the ground; steam lives low, at the edges and in the shafts.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const jungleSky = { skyTop: '#4f93b8', skyMid: '#b9dcd6', skyLow: '#e9efd8', bounce: '#6f7d55' };
const NIGHT = { sunAz: -42, sunEl: 44, sunColor: '#9fc6ff', sunI: 1.7, skyTop: '#16284e', skyMid: '#2c5674', skyLow: '#33665f', skyI: 1.25, bounce: '#1d3a35', exposure: 1.28, fog: { color: '#7fc4c4', density: 0.011, y: 0, h: 5, g: 0.5, rays: 1.2, noise: 0.85 }, back: { top: '#0b1418', low: '#17302f' }, grade: { sat: 1.1, vignette: 0.3 } } as const;
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { ...jungleSky, sunAz: 52, sunEl: 32, sunColor: '#ffe9c2', sunI: 5.0, skyI: 1.15, exposure: 1.08, clouds: 0.1, fog: { color: '#e2efe6', density: 0.004, y: 0, h: 3.2, g: 0.7, rays: 1.6, noise: 0.9 }, grade: { sat: 1.12, contrast: 1.06, vignette: 0.22 }, back: { top: '#22352f', low: '#7d9684' } }),
  atmo(PRESET.noon, 0.2, { ...jungleSky, sunAz: 34, sunEl: 56, sunColor: '#fff4da', sunI: 6.1, skyI: 0.98, exposure: 1.02, clouds: 0.14, fog: { color: '#e2f2e2', density: 0.0022, y: 0, h: 5, g: 0.65, rays: 1.5, noise: 0.7 }, grade: { sat: 1.12, contrast: 1.04, vignette: 0.2 }, back: { top: '#20332d', low: '#576d5f' } }),
  // copper on whatever faces the sun, and only there: the shade keeps the blue-green of the sky and the water stays jade
  atmo(PRESET.golden, 0.43, { sunAz: 66, sunEl: 25, sunColor: '#ffc48e', sunI: 5.4, skyTop: '#2f7fc4', skyMid: '#86bfc6', skyLow: '#d9d3b4', skyI: 1.5, bounce: '#4a6f58', exposure: 1.04, fog: { color: '#d5dccb', density: 0.0022, y: 0, h: 4, g: 0.74, rays: 1.3, noise: 0.75 }, grade: { sat: 1.16, contrast: 1.04, vignette: 0.24 }, back: { top: '#1d3336', low: '#5f6f60' } }),
  atmo(PRESET.golden, 0.53, { sunAz: 74, sunEl: 20, sunColor: '#ffbd8a', sunI: 4.9, skyTop: '#2f6fb8', skyMid: '#7fb2c8', skyLow: '#e2c4a8', skyI: 1.6, bounce: '#4a6f58', exposure: 1.12, night: 0.2, fog: { color: '#d5dccb', density: 0.0022, y: 0, h: 4, g: 0.74, rays: 1.3, noise: 0.75 }, grade: { sat: 1.16, contrast: 1.04, vignette: 0.24 }, back: { top: '#1d3336', low: '#5f6f60' } }),
  atmo(PRESET.blue, 0.615, { sunAz: 88, sunEl: 15, sunColor: '#e8a89a', sunI: 1.7, skyTop: '#2a4c92', skyMid: '#6590b4', skyLow: '#b98f8a', skyI: 1.65, bounce: '#3a5a50', exposure: 1.4, back: { top: '#17222c', low: '#3f4f5c' } }),
  atmo(PRESET.moonlit, 0.69, NIGHT),
  atmo(PRESET.moonlit, 0.91, { ...NIGHT, sunAz: 24 }),
  atmo(PRESET.dawn, 1, { skyMid: '#e9bfae', skyLow: '#ffdcb0', bounce: '#7f7d5c', sunAz: 50, skyI: 1.1, fog: { color: '#ffe3cf', density: 0.0075, y: 0, h: 3.4, g: 0.7, rays: 1.7, noise: 0.85 }, back: { top: '#4a4f4c', low: '#c39a82' } }),
];
