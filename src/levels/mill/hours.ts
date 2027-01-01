/** One long day at the end of August. The sun rises over the brother with the brook and goes down behind the brother with the wind. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

export const HOURS: AtmoKey[] = [
  // dew: pale gold from the right, mist lying in the brook
  atmo(PRESET.morning, 0, { sunAz: 74, sunEl: 21, sunColor: '#ffddb0', sunI: 5.4, skyTop: '#4688d2', skyMid: '#a4ccec', skyLow: '#f4e4d0', skyI: 1.25, bounce: '#8a7748', fog: { color: '#f3efe6', density: 0.009, y: 0.3, h: 2.2, rays: 0.8 } as never, exposure: 1.12, clouds: 0.12 }),
  // the dew is gone, laundry weather
  atmo(PRESET.morning, 0.12, { sunAz: 52, sunEl: 40, sunColor: '#fff0d2', sunI: 5, skyTop: '#3a7cc8', skyMid: '#93c0e8', skyLow: '#e9e8dc', bounce: '#8c7a4a', fog: { color: '#e9f0f4', density: 0.005, y: 0.2, h: 5, rays: 0.8 } as never, exposure: 1.1, clouds: 0.28 }),
  // high noon, cloud shadows wander over the fields
  atmo(PRESET.noon, 0.24, { sunAz: 12, sunEl: 58, sunI: 5, skyTop: '#2f72c6', skyMid: '#86b8e8', bounce: '#90794a', clouds: 0.36, exposure: 1.1 }),
  // the light starts to lean
  atmo(PRESET.golden, 0.36, { sunAz: -94, sunEl: 41, sunColor: '#ffe2ae', sunI: 5.6, skyTop: '#3f6cca', skyMid: '#98a8ea', skyLow: '#ecdfca', skyI: 1.25, bounce: '#8e7446', fog: { density: 0.003, rays: 0.7 } as never, night: 0, clouds: 0.3, exposure: 1.02, grade: { bloom: 1 } as never }),
  // from here the sky leans to violet: shade takes its hue from it, and blue shade on ripe wheat is olive, violet shade is umber
  // golden hour: the sun stands behind the mill, so the sails sweep their shadows over the home field and every ear of wheat is lit from within
  atmo(PRESET.golden, 0.46, { sunAz: -164, sunEl: 30, sunColor: '#ffd49c', sunI: 7.6, skyTop: '#4a5cc6', skyMid: '#a898e4', skyLow: '#e6d2c4', skyI: 1.95, bounce: '#8e7c66', fog: { color: '#ffecd8', density: 0.002, y: 0, h: 3.6, g: 0.74, rays: 0.55 } as never, night: 0.06, clouds: 0.1, exposure: 1.12 }),
  // it does not want to end
  atmo(PRESET.golden, 0.56, { sunAz: -156, sunEl: 22, sunColor: '#ffc088', sunI: 7.8, skyTop: '#4c58c4', skyMid: '#ac94de', skyLow: '#ecc0ac', skyI: 2.0, bounce: '#7e6c6c', fog: { color: '#ffe0cc', density: 0.0024, y: 0, h: 3.6, g: 0.76, rays: 0.6 } as never, night: 0.2, clouds: 0.08, exposure: 1.24 }),
  // the last beam, straight through the sails: the picture on the poster
  atmo(PRESET.golden, 0.62, { sunAz: -133, sunEl: 20, sunColor: '#ffbf80', sunI: 7.8, skyTop: '#4c58bc', skyMid: '#ac90d4', skyLow: '#fbbf9c', skyI: 1.65, bounce: '#7a6462', fog: { color: '#ffdabc', density: 0.0034, y: 0.2, h: 3.6, g: 0.76, rays: 1.0 } as never, night: 0.28, clouds: 0.08, exposure: 1.12, back: { top: '#2c1b12', low: '#6b4428' } }),
  // the lamps win
  atmo(PRESET.blue, 0.69, { sunAz: -140, sunEl: 16, sunColor: '#d9a4c0', sunI: 2.0, skyTop: '#3c54b6', skyMid: '#9088da', skyLow: '#dcaab4', skyI: 1.7, exposure: 1.24, bounce: '#545482', fog: { density: 0.006, rays: 0.8 } as never, night: 0.74 }),
  // harvest moon over the spring: blue light, gold only where a lamp burns
  atmo(PRESET.moonlit, 0.78, { sunAz: 126, sunEl: 34, sunColor: '#a8bcfa', sunI: 1.9, skyTop: '#1b3478', skyMid: '#4264b4', skyLow: '#7c8cc4', skyI: 1.25, exposure: 1.2, bounce: '#44486a', fog: { color: '#b6bede', density: 0.011, y: 0.4, h: 3.2, rays: 1.5 } as never }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 106, sunEl: 40, sunColor: '#a6bcff', sunI: 1.9, skyTop: '#1b3478', skyMid: '#4466b6', skyLow: '#8494ca', skyI: 1.25, exposure: 1.2, bounce: '#444a6c', fog: { color: '#b6bede', density: 0.013, y: 0.4, h: 2.8, rays: 1.4 } as never }),
  atmo(PRESET.dawn, 1, { sunAz: 84, sunEl: 19, sunI: 5, skyI: 1.2, exposure: 1.12, fog: { density: 0.008, h: 2.4, rays: 0.9 } as never }),
];
