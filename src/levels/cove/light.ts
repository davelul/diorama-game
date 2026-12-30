/**
 * One summer day on the outer coast: rinsed morning, high noon with towers of cloud over the sea, long gold, blue hour, beam-swept night, washed dawn.
 * Most waves are fought between t 0 and 0.4, so those keys stay clean and bright: hardly any fog over the ground, cool sky fill, a clear warm sun.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const seaSky = { skyTop: '#3478d0', skyMid: '#8cc4f0', skyLow: '#e8f2f0', bounce: '#8f9a86' }, day = { sat: 1.06, contrast: 1.01, tint: '#fcfdff', vignette: 0.2 };
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { ...seaSky, sunAz: 56, sunEl: 34, sunColor: '#fff0d2', sunI: 5.0, skyI: 1.22, exposure: 1.02, clouds: 0.06, fog: { color: '#e4f0f8', density: 0.0022, y: 0, h: 4, g: 0.62, rays: 0.8, noise: 0.6 }, grade: day, back: { top: '#4d6375', low: '#a9bcc6' } }),
  atmo(PRESET.noon, 0.2, { ...seaSky, sunAz: 40, sunEl: 50, sunColor: '#fff7e8', sunI: 5.1, skyI: 1.25, exposure: 0.99, clouds: 0.08, fog: { color: '#e6f1f8', density: 0.0015, y: 0, h: 5, g: 0.6, rays: 0.6, noise: 0.5 }, grade: day, back: { top: '#42586b', low: '#8fa6b3' } }),
  atmo(PRESET.golden, 0.44, { sunAz: -52, sunEl: 24, sunColor: '#ffc88e', sunI: 6.4, skyTop: '#3a68c4', skyMid: '#a89fdc', skyLow: '#ffcaa0', skyI: 1.4, exposure: 1.08, clouds: 0.08, fog: { color: '#ffe2cc', density: 0.0026, y: 0, h: 4, g: 0.72, rays: 1.1, noise: 0.6 }, grade: { sat: 1.05, vignette: 0.26 }, back: { top: '#4a4152', low: '#b98a72' } }),
  atmo(PRESET.blue, 0.58, { skyI: 1.55, fog: { ...PRESET.blue.fog, density: 0.004 }, clouds: 0.1, back: { top: '#1b2338', low: '#4a4f74' } }),
  atmo(PRESET.moonlit, 0.69, { sunI: 2.2, skyI: 1.4, clouds: 0.08, fog: { color: '#8fa9e0', density: 0.005, y: 0, h: 6, g: 0.5, rays: 1.0, noise: 0.6 }, back: { top: '#0e1220', low: '#1f2a44' } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 30, sunI: 2.2, skyI: 1.4, clouds: 0.08, fog: { color: '#8fa9e0', density: 0.005, y: 0, h: 6, g: 0.5, rays: 1.0, noise: 0.6 }, back: { top: '#0e1220', low: '#1f2a44' } }),
  atmo(PRESET.dawn, 1, { skyI: 1.2, clouds: 0.08, fog: { ...PRESET.dawn.fog, density: 0.0028 }, back: { top: '#5d6480', low: '#d3ab9c' } }),
];
