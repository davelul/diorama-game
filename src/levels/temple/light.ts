/**
 * One day in the wet: a clear steaming morning → shafts straight through the crowns → copper on every face that turns to it → plum dusk → a night in which the water does the lighting → pink dawn.
 * The sun stays on one side all day, so carved faces keep a light and a shade cheek. Clear over the roads; what steam there is lies low.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const NIGHT = { sunAz: 38, sunEl: 44, sunColor: '#a9ccff', sunI: 1.8, skyTop: '#143060', skyMid: '#2e6088', skyLow: '#4f8a98', skyI: 1.25, bounce: '#1f4a4c', exposure: 1.24, fog: { color: '#86d2d4', density: 0.008, y: 0, h: 4.5, rays: 1.5 }, back: { top: '#0a1218', low: '#17302f' }, grade: { sat: 1.05, vignette: 0.34 } } as const;
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { sunAz: 66, sunEl: 21, sunColor: '#ffdcb0', sunI: 4.7, skyTop: '#3f86c4', skyMid: '#a0cfe6', skyLow: '#f6eed8', skyI: 1.2, bounce: '#6f8a5c', exposure: 1.02, clouds: 0.12, fog: { color: '#e2f4f0', density: 0.0105, y: 0, h: 2.6, rays: 2.2 }, grade: { sat: 1.03, vignette: 0.24 }, back: { top: '#1f332e', low: '#6f8c7c' } }),
  atmo(PRESET.noon, 0.2, { sunAz: 44, sunEl: 53, sunColor: '#fff3da', sunI: 4.7, skyTop: '#2f86c0', skyMid: '#93d2de', skyLow: '#e6f0da', skyI: 1.0, bounce: '#6f8a5c', exposure: 0.95, clouds: 0.16, fog: { color: '#e4f5ee', density: 0.0034, y: 0, h: 5, rays: 1.7 }, grade: { sat: 1.03, vignette: 0.22 }, back: { top: '#1d302b', low: '#54705f' } }),
  // copper on whatever faces the sun, and only there: the shade keeps the blue-green of the sky and the water stays jade
  atmo(PRESET.golden, 0.42, { sunAz: 66, sunEl: 27, sunColor: '#ffd3a0', sunI: 5.4, skyTop: '#2f74bc', skyMid: '#7fb4d0', skyLow: '#f0d8b8', skyI: 1.15, bounce: '#5f7a5c', exposure: 0.98, fog: { color: '#f4eeda', density: 0.004, y: 0, h: 4, rays: 1.8 }, grade: { sat: 1.03, vignette: 0.26 }, back: { top: '#1d2f33', low: '#6b6f5a' } }),
  atmo(PRESET.golden, 0.53, { sunAz: 74, sunEl: 19, sunColor: '#ffc592', sunI: 5.2, skyTop: '#3560b0', skyMid: '#7f9cd0', skyLow: '#f4c2a6', skyI: 1.2, bounce: '#5f6a62', exposure: 1.02, night: 0.18, fog: { color: '#fbe2cc', density: 0.0055, y: 0, h: 4, rays: 1.7 }, grade: { sat: 1.03, vignette: 0.28 }, back: { top: '#1a2230', low: '#5e5550' } }),
  atmo(PRESET.blue, 0.615, { sunAz: 84, sunEl: 16, sunColor: '#f0a8ac', sunI: 1.7, skyTop: '#34509c', skyMid: '#7486c8', skyLow: '#c795b4', skyI: 1.45, bounce: '#3f5a70', exposure: 1.24, fog: { color: '#c4b6e0', density: 0.008, y: 0, h: 4, rays: 1.2 }, back: { top: '#141826', low: '#3c3a50' } }),
  atmo(PRESET.moonlit, 0.69, NIGHT),
  atmo(PRESET.moonlit, 0.91, { ...NIGHT, sunAz: 60 }),
  atmo(PRESET.dawn, 1, { sunAz: 62, sunEl: 20, skyTop: '#4a86c0', skyMid: '#b9c6d8', skyLow: '#ffdcc0', bounce: '#7f8a66', skyI: 1.05, fog: { color: '#ffeadb', density: 0.0085, y: 0, h: 3.4, rays: 1.7 }, back: { top: '#3f4a4a', low: '#b8937f' } }),
];
