/** One day in the garden: mist on the pond, a soft noon, a pink hour, the blue one, and then the moon that everything here is built for. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const NIGHT = { sunAz: -160, sunEl: 48, sunColor: '#a9c2ff', sunI: 2.0, skyTop: '#152a63', skyMid: '#3a5796', skyLow: '#6d7fb4', skyI: 1.35, bounce: '#34435f', exposure: 1.36 };
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { sunAz: 64, sunEl: 25, sunColor: '#ffe6c8', skyLow: '#f3e4dc', bounce: '#7c7a58', sunI: 4.2, exposure: 1.12, fog: { color: '#eaf0f2', density: 0.009, y: 0, h: 1.6, g: 0.68, rays: 1.3, noise: 0.95 } }),
  atmo(PRESET.noon, 0.2, { sunAz: 36, sunEl: 52, sunI: 4.4, clouds: 0.42, bounce: '#7c7c58' }),
  atmo(PRESET.golden, 0.42, { sunAz: -70, sunEl: 18, sunColor: '#ffbfa0', skyMid: '#9c9ad8', skyLow: '#f6b9bc', bounce: '#7a6268', fog: { color: '#fbdfe0', density: 0.005, y: 0, h: 3, g: 0.72, rays: 1.5, noise: 0.75 } }),
  atmo(PRESET.blue, 0.57, { sunColor: '#f0a0b8', sunI: 1.9, skyMid: '#7b98e6', skyLow: '#d0a6cc', skyI: 1.65, exposure: 1.42 }),
  atmo(PRESET.moonlit, 0.68, { ...NIGHT, fog: { color: '#9db4ee', density: 0.011, y: 0, h: 3.2, g: 0.5, rays: 1.3, noise: 0.9 } }),
  atmo(PRESET.moonlit, 0.93, { ...NIGHT, sunAz: -166, fog: { color: '#9db4ee', density: 0.011, y: 0, h: 3.2, g: 0.5, rays: 1.3, noise: 0.9 } }),
  atmo(PRESET.dawn, 1),
];
