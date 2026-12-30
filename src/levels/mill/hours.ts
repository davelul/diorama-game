/** One long day at the end of August. The sun rises over the brother with the brook and goes down behind the brother with the wind. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

export const HOURS: AtmoKey[] = [
  // dew: pale gold from the right, mist lying in the brook
  atmo(PRESET.morning, 0, { sunAz: 74, sunEl: 21, sunColor: '#ffddb0', sunI: 4.6, skyTop: '#4a86c8', skyMid: '#a9cbe6', skyLow: '#f6e3cb', bounce: '#8a7748', fog: { color: '#f3efe6', density: 0.009, y: 0.3, h: 2.2, rays: 1.3 } as never, exposure: 1.06, clouds: 0.12 }),
  // the dew is gone, laundry weather
  atmo(PRESET.morning, 0.13, { sunAz: 52, sunEl: 40, sunColor: '#fff0d2', sunI: 4.5, skyTop: '#3a7cc8', skyMid: '#93c0e8', skyLow: '#e9e8dc', bounce: '#8c7a4a', fog: { color: '#e9f0f4', density: 0.005, y: 0.2, h: 5, rays: 1 } as never, exposure: 1.02, clouds: 0.28 }),
  // high noon, cloud shadows wander over the fields
  atmo(PRESET.noon, 0.27, { sunAz: 12, sunEl: 58, sunI: 4.5, skyTop: '#2f72c6', skyMid: '#86b8e8', bounce: '#90794a', clouds: 0.48, exposure: 1.02 }),
  // the light starts to lean
  atmo(PRESET.golden, 0.41, { sunAz: -60, sunEl: 36, sunColor: '#ffe2ae', sunI: 5.2, skyTop: '#3a74c4', skyMid: '#8fb2e0', skyLow: '#f3dfc0', skyI: 1.05, bounce: '#8e7446', night: 0, clouds: 0.3, exposure: 1.02, grade: { bloom: 1 } as never }),
  // golden hour: behind the sails, through every ear of wheat
  atmo(PRESET.golden, 0.52, { sunAz: -132, sunEl: 23, sunColor: '#ffcd8e', sunI: 7.4, skyTop: '#3c6cc6', skyMid: '#86a4e0', skyLow: '#f6d3b0', skyI: 1.5, bounce: '#9a7c56', fog: { color: '#ffe9d0', density: 0.0036, y: 0.2, h: 3.4, g: 0.74, rays: 1.5 } as never, night: 0.06, clouds: 0.1, exposure: 1.1 }),
  // it does not want to end
  atmo(PRESET.golden, 0.65, { sunAz: -148, sunEl: 15, sunColor: '#ffab68', sunI: 7.4, skyTop: '#3758b0', skyMid: '#868ed2', skyLow: '#ffbd94', skyI: 1.35, bounce: '#7c6058', fog: { color: '#ffd6b4', density: 0.0048, y: 0.2, h: 3.4, g: 0.76, rays: 1.6 } as never, night: 0.3, clouds: 0.08, exposure: 1.14 }),
  // the lamps win
  atmo(PRESET.blue, 0.74, { sunAz: -152, sunEl: 13, sunColor: '#f09a92', sunI: 1.7, skyTop: '#2b4ea6', skyMid: '#6f86d4', skyLow: '#d9a3a8', bounce: '#4a4a6e', night: 0.74 }),
  // harvest moon, big and a little warm, over the spring
  atmo(PRESET.moonlit, 0.83, { sunAz: 126, sunEl: 32, sunColor: '#d9d0dc', sunI: 2.5, skyTop: '#1b3478', skyMid: '#4264b4', skyLow: '#7c8cc4', skyI: 1.55, exposure: 1.32, bounce: '#44486a', fog: { color: '#b6bede', density: 0.011, y: 0.4, h: 3.2, rays: 1.5 } as never }),
  atmo(PRESET.moonlit, 0.94, { sunAz: 106, sunEl: 38, sunColor: '#b6c8fb', sunI: 2.5, skyTop: '#1b3478', skyMid: '#4466b6', skyLow: '#8494ca', skyI: 1.55, exposure: 1.32, bounce: '#444a6c', fog: { color: '#b6bede', density: 0.013, y: 0.4, h: 2.8, rays: 1.4 } as never }),
  atmo(PRESET.dawn, 1, { sunAz: 84, sunEl: 17, fog: { density: 0.009, h: 2.4 } as never }),
];
