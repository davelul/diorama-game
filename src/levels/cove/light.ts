/**
 * One summer day on the outer coast: rinsed morning, high noon with towers of cloud over the sea, long gold, blue hour, beam-swept night, washed dawn.
 * Most waves are fought between t 0 and 0.4, so those keys stay clean and bright: hardly any fog over the ground, cool sky fill, a clear warm sun.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const seaSky = { skyTop: '#2a6fd6', skyMid: '#74b8f2', skyLow: '#c4e6f6', bounce: '#8f9a86' }, day = { sat: 1.06, contrast: 1.01, tint: '#fcfdff', vignette: 0.2 };
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { ...seaSky, sunAz: 56, sunEl: 34, sunColor: '#fff0d2', sunI: 5.0, skyI: 1.22, exposure: 1.02, clouds: 0.06, fog: { color: '#e4f0f8', density: 0.0022, y: 0, h: 4, g: 0.62, rays: 0.8, noise: 0.6 }, grade: day, back: { top: '#4d6375', low: '#a9bcc6' } }),
  atmo(PRESET.noon, 0.2, { ...seaSky, sunAz: 40, sunEl: 50, sunColor: '#fff7e8', sunI: 5.1, skyI: 1.25, exposure: 0.99, clouds: 0.08, fog: { color: '#e6f1f8', density: 0.0015, y: 0, h: 5, g: 0.6, rays: 0.6, noise: 0.5 }, grade: day, back: { top: '#42586b', low: '#8fa6b3' } }),
  // the long evening: honey on every west wall, violet lying the full length of the meadow
  atmo(PRESET.golden, 0.40, { sunAz: -56, sunEl: 25, sunColor: '#ffc98c', sunI: 6.0, skyTop: '#3a62c8', skyMid: '#a294e0', skyLow: '#ffc79a', skyI: 1.2, bounce: '#8a6c70', exposure: 1.04, clouds: 0.06, fog: { color: '#ffdcb8', density: 0.003, y: 0, h: 4, g: 0.72, rays: 1.1, noise: 0.5 }, grade: { sat: 1.06, contrast: 1.01, tint: '#ffeed8', vignette: 0.28 }, night: 0.1, back: { top: '#4a4152', low: '#b98a72' } }),
  // the sun on its way into the sea, everything rose
  atmo(PRESET.golden, 0.50, { sunAz: -64, sunEl: 18, sunColor: '#ffab80', sunI: 5.2, skyTop: '#3c4fb8', skyMid: '#a478d2', skyLow: '#ff9f8c', skyI: 1.2, bounce: '#7c5878', exposure: 1.05, clouds: 0.06, fog: { color: '#ffb9a6', density: 0.0042, y: 0, h: 4, g: 0.72, rays: 1.1, noise: 0.5 }, grade: { sat: 1.06, contrast: 1.01, tint: '#ffe2d2', vignette: 0.32 }, night: 0.4, back: { top: '#46365a', low: '#b8746e' } }),
  // blue hour: the light is still rose and it still falls, so the road stays the brightest line on the ground; the shade is a clear violet, never brown
  atmo(PRESET.blue, 0.60, { sunAz: -98, sunEl: 23, sunColor: '#ffb29c', sunI: 2.3, skyTop: '#2446b6', skyMid: '#7482ea', skyLow: '#f0a4b4', bounce: '#4c4c98', skyI: 1.32, grade: { sat: 1.2, tint: '#efeaff', vignette: 0.34 }, fog: { ...PRESET.blue.fog, color: '#a8b0f6', density: 0.003 }, night: 0.8, clouds: 0.06, back: { top: '#1b2338', low: '#4a4f74' } }),
  // moon over the skerries, and a warm circle at every door
  atmo(PRESET.moonlit, 0.70, { sunColor: '#9fbcff', sunI: 2.0, skyI: 1.05, exposure: 1.1, clouds: 0.05, fog: { color: '#7f9ce0', density: 0.0045, y: 0, h: 6, g: 0.5, rays: 1.0, noise: 0.5 }, grade: { sat: 1.04, tint: '#d6e0ff', vignette: 0.42 }, back: { top: '#0e1220', low: '#1f2a44' } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 30, sunColor: '#9fbcff', sunI: 2.0, skyI: 1.05, exposure: 1.1, clouds: 0.05, fog: { color: '#7f9ce0', density: 0.0045, y: 0, h: 6, g: 0.5, rays: 1.0, noise: 0.5 }, grade: { sat: 1.04, tint: '#d6e0ff', vignette: 0.42 }, back: { top: '#0e1220', low: '#1f2a44' } }),
  atmo(PRESET.dawn, 1, { skyI: 1.2, clouds: 0.08, fog: { ...PRESET.dawn.fog, density: 0.0028 }, back: { top: '#5d6480', low: '#d3ab9c' } }),
];
