/** One long day at the end of August. The sun rises over the brother with the brook and goes down behind the brother with the wind. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

export const HOURS: AtmoKey[] = [
  // dew: pale gold from the right, mist lying in the brook
  atmo(PRESET.morning, 0, { sunAz: 74, sunEl: 21, sunColor: '#ffddb0', sunI: 4.6, skyTop: '#4a86c8', skyMid: '#a9cbe6', skyLow: '#f6e3cb', bounce: '#8a7748', fog: { color: '#f3efe6', density: 0.016, y: 0.4, h: 2.6, rays: 1.5 } as never, clouds: 0.12 }),
  // the dew is gone, laundry weather
  atmo(PRESET.morning, 0.13, { sunAz: 52, sunEl: 40, sunColor: '#fff0d2', sunI: 4.5, skyTop: '#3a7cc8', skyMid: '#93c0e8', skyLow: '#e9e8dc', bounce: '#8c7a4a', fog: { color: '#e9f0f4', density: 0.005, y: 0.2, h: 5, rays: 1 } as never, exposure: 0.94, clouds: 0.3 }),
  // high noon, cloud shadows wander over the fields
  atmo(PRESET.noon, 0.27, { sunAz: 12, sunEl: 58, sunI: 4.5, skyTop: '#2f72c6', skyMid: '#86b8e8', bounce: '#90794a', clouds: 0.62, exposure: 0.9 }),
  // the light starts to lean
  atmo(PRESET.golden, 0.41, { sunAz: -64, sunEl: 38, sunColor: '#ffe2ae', sunI: 5.2, skyTop: '#3a74c4', skyMid: '#8fb2e0', skyLow: '#f3dfc0', skyI: 1.05, bounce: '#8e7446', night: 0, clouds: 0.35, exposure: 0.92, grade: { bloom: 1 } as never }),
  // golden hour: behind the sails, through every ear of wheat
  atmo(PRESET.golden, 0.52, { sunAz: -140, sunEl: 23, sunColor: '#ffc27a', sunI: 7.2, skyTop: '#3f68b8', skyMid: '#8fa2d2', skyLow: '#ffcf9a', skyI: 1.15, bounce: '#8a6a44', fog: { color: '#ffdcae', density: 0.0085, y: 0.5, h: 5, g: 0.76, rays: 1.8 } as never, night: 0.08, clouds: 0.1, exposure: 0.98 }),
  // it does not want to end
  atmo(PRESET.golden, 0.65, { sunAz: -148, sunEl: 15, sunColor: '#ff9f58', sunI: 7.0, skyTop: '#3a559e', skyMid: '#8f8cc4', skyLow: '#ffb27c', skyI: 1.2, bounce: '#7c5a4a', fog: { color: '#ffc796', density: 0.012, y: 0.5, h: 4.5, g: 0.78, rays: 1.9 } as never, night: 0.3, clouds: 0.08, exposure: 1.02 }),
  // the lamps win
  atmo(PRESET.blue, 0.74, { sunAz: -152, sunEl: 13, sunColor: '#f09a92', sunI: 1.7, skyTop: '#2b4ea6', skyMid: '#6f86d4', skyLow: '#d9a3a8', bounce: '#4a4a6e', night: 0.74 }),
  // harvest moon, big and a little warm, over the spring
  atmo(PRESET.moonlit, 0.83, { sunAz: 138, sunEl: 30, sunColor: '#ffdcae', sunI: 1.75, skyTop: '#152a62', skyMid: '#38559a', skyLow: '#6d7cae', skyI: 1.12, bounce: '#3a3a4e', fog: { color: '#b6bede', density: 0.011, y: 0.4, h: 3.2, rays: 1.5 } as never }),
  atmo(PRESET.moonlit, 0.94, { sunAz: 112, sunEl: 38, sunColor: '#f2dcc0', sunI: 1.7, skyTop: '#152a62', skyMid: '#3a589c', skyLow: '#7684b4', skyI: 1.12, bounce: '#3a3c52', fog: { color: '#b6bede', density: 0.013, y: 0.4, h: 2.8, rays: 1.4 } as never }),
  atmo(PRESET.dawn, 1, { sunAz: 84, sunEl: 15, fog: { density: 0.016, h: 2.6 } as never }),
];
