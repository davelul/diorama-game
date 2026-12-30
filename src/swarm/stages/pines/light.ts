/** The night among the trunks: copper on the bark, then blue mist, then the moon in shafts, then a long grey hour that belongs to nobody, then gold through all of it at once. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';

export const NIGHT: AtmoKey[] = [
  // the sun goes down behind the charcoal burner
  atmo(PRESET.golden, 0, { sunAz: -86, sunEl: 26, sunColor: '#ffbe84', sunI: 5.0, skyTop: '#4a66b4', skyMid: '#a0a4d4', skyLow: '#f6c0a4', skyI: 1.3, bounce: '#5c6470', fog: { color: '#f2d2bc', density: 0.006, y: 0, h: 3.4, rays: 0.9 }, night: 0.5, clouds: 0.05, exposure: 1.08 }),
  // violet between the trunks
  atmo(PRESET.blue, 0.13, { sunAz: -100, sunEl: 24, sunColor: '#d8a0c0', sunI: 2.2, skyTop: '#3458b0', skyMid: '#7488dc', skyLow: '#c4a0cc', skyI: 1.6, bounce: '#48547c', fog: { color: '#a8b4e4', density: 0.0075, y: 0, h: 3 }, night: 0.85, exposure: 1.26, clouds: 0.05 }),
  // the mist gets up
  atmo(PRESET.moonlit, 0.32, { sunAz: -128, sunEl: 44, sunColor: '#a8c8f8', sunI: 2.3, skyTop: '#1f4a94', skyMid: '#4a80cc', skyLow: '#80a8d8', skyI: 1.5, bounce: '#34588c', fog: { color: '#94bce8', density: 0.009, y: 0, h: 3.2, rays: 0.4 }, night: 1, exposure: 1.3, clouds: 0.03 }),
  // moon high over the church: the darkest hour, and the clearest
  atmo(PRESET.moonlit, 0.5, { sunAz: -152, sunEl: 52, sunColor: '#a4c4ff', sunI: 2.6, skyTop: '#1c3c86', skyMid: '#3e6cc0', skyLow: '#6c94d0', skyI: 1.35, bounce: '#2f4f86', fog: { color: '#88b0e4', density: 0.0085, y: 0, h: 3, rays: 0.5 }, night: 1, exposure: 1.32, clouds: 0.03 }),
  // green-grey, thick; the thrush clears its throat
  atmo(PRESET.moonlit, 0.74, { sunAz: -168, sunEl: 44, sunColor: '#acd4e8', sunI: 2.2, skyTop: '#265494', skyMid: '#5c98c4', skyLow: '#a0c4cc', skyI: 1.55, bounce: '#44687c', fog: { color: '#a8ccd8', density: 0.011, y: 0, h: 3.6 }, night: 0.9, exposure: 1.3, clouds: 0.06 }),
  // the first gold finds the tops
  atmo(PRESET.dawn, 0.9, { sunAz: 96, sunEl: 21, sunColor: '#ffc09c', sunI: 3.4, skyTop: '#4474bc', skyMid: '#98b0dc', skyLow: '#f4c4b4', skyI: 1.45, bounce: '#66707c', fog: { color: '#eed6d0', density: 0.010, y: 0, h: 3.6, rays: 0.7 }, night: 0.5, exposure: 1.16, clouds: 0.06 }),
  // sunrise, straight through the mist
  atmo(PRESET.dawn, 1, { sunAz: 88, sunEl: 27, sunColor: '#ffd49c', sunI: 5.8, skyTop: '#4c88cc', skyMid: '#a8c4e4', skyLow: '#ffdcb8', skyI: 1.2, bounce: '#747c64', fog: { color: '#fff0d8', density: 0.0085, y: 0, h: 3.6, rays: 1 }, night: 0.05, exposure: 1.06, clouds: 0.06 }),
];
