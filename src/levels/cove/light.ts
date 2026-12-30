/**
 * One day on the outer coast: rinsed morning with sea mist behind the mountain, crisp noon, long gold, blue hour, beam-swept night, washed dawn.
 * Most waves are fought between t 0 and 0.4, so those keys stay clean and bright: little fog over the ground, cool sky fill, warm sun.
 * The haze lives in the backdrop (`back`) and in the mist bank behind the set (air.ts), where it costs no contrast on the road.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const seaSky = { skyTop: '#3d86cf', skyMid: '#a6cfec', skyLow: '#e6edec', bounce: '#8b938a' }, day = { sat: 1.12, contrast: 1.03, tint: '#fbfdff', vignette: 0.2 };
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { ...seaSky, sunAz: 58, sunEl: 33, sunColor: '#fff0d6', sunI: 4.9, skyI: 1.25, exposure: 1.03, clouds: 0.08, fog: { color: '#e2eef6', density: 0.0045, y: 0, h: 3, g: 0.62, rays: 1.1, noise: 0.85 }, grade: day, back: { top: '#4d6375', low: '#a9bcc6' } }),
  atmo(PRESET.noon, 0.2, { ...seaSky, sunAz: 40, sunEl: 52, sunColor: '#fff6e6', sunI: 5.0, skyI: 1.25, exposure: 0.99, clouds: 0.12, fog: { color: '#e6f1f8', density: 0.002, y: 0, h: 5, g: 0.6, rays: 0.8, noise: 0.6 }, grade: day, back: { top: '#42586b', low: '#8fa6b3' } }),
  atmo(PRESET.golden, 0.44, { sunAz: -48, sunEl: 23, sunColor: '#ffd09a', sunI: 6.6, skyI: 1.45, exposure: 1.12, fog: { color: '#fbe6d6', density: 0.004, y: 0, h: 4, g: 0.72, rays: 1.5, noise: 0.75 }, grade: { sat: 1.08, vignette: 0.26 }, back: { top: '#4a4152', low: '#b98a72' } }),
  atmo(PRESET.blue, 0.58, { back: { top: '#1b2338', low: '#4a4f74' } }),
  atmo(PRESET.moonlit, 0.69, { sunI: 2.2, skyI: 1.35, fog: { color: '#8fa9e0', density: 0.012, y: 0, h: 6, g: 0.5, rays: 1.2, noise: 0.8 }, back: { top: '#0e1220', low: '#1f2a44' } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 30, sunI: 2.2, skyI: 1.35, fog: { color: '#8fa9e0', density: 0.012, y: 0, h: 6, g: 0.5, rays: 1.2, noise: 0.8 }, back: { top: '#0e1220', low: '#1f2a44' } }),
  atmo(PRESET.dawn, 1, { skyI: 1.15, fog: { ...PRESET.dawn.fog, density: 0.006 }, back: { top: '#5d6480', low: '#d3ab9c' } }),
];
