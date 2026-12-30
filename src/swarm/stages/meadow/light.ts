/** One Midsummer night. The sun goes down behind the hay field, does not go far, and comes up again over the reeds. From minute four to twelve it is night all the same: blue ground, long shadows, and lamps that mean it. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';

export const NIGHT: AtmoKey[] = [
  // the last of the sun, pink on the birches; lanterns are being lit
  atmo(PRESET.golden, 0, { sunAz: -98, sunEl: 21, sunColor: '#ffc4a4', sunI: 4.6, skyTop: '#4a5cc4', skyMid: '#9a9ce4', skyLow: '#f4b8b8', skyI: 1.4, bounce: '#6a6488', fog: { color: '#f0d4dc', density: 0.004, y: 0, h: 4, rays: 0.8 }, night: 0.45, clouds: 0.1, exposure: 1.06 }),
  // blue hour, rose along the edges
  atmo(PRESET.blue, 0.12, { sunAz: -108, sunEl: 19, sunColor: '#e89cc0', sunI: 2.2, skyTop: '#2c50b8', skyMid: '#6c86e4', skyLow: '#dca4c8', skyI: 1.5, bounce: '#444c8c', fog: { color: '#9cacec', density: 0.0045, y: 0, h: 4 }, night: 0.85, exposure: 1.2, clouds: 0.06 }),
  // night. The moon has come up over the birches and lays their shadows down the hill
  atmo(PRESET.moonlit, 0.26, { sunAz: 152, sunEl: 34, sunColor: '#9cbcff', sunI: 2.2, skyTop: '#16327c', skyMid: '#3864c0', skyLow: '#6478c4', skyI: 1.3, bounce: '#2c3c7c', fog: { color: '#5c84e0', density: 0.0045, y: 0, h: 4 }, night: 1, exposure: 1.2, clouds: 0.05 }),
  // midnight, such as it is
  atmo(PRESET.moonlit, 0.5, { sunAz: 146, sunEl: 40, sunColor: '#a4c4ff', sunI: 2.3, skyTop: '#122c74', skyMid: '#3460bc', skyLow: '#5c74c4', skyI: 1.3, bounce: '#283a78', fog: { color: '#547ce0', density: 0.005, y: 0, h: 4 }, night: 1, exposure: 1.2, clouds: 0.04 }),
  // the birds have opinions, the light has not
  atmo(PRESET.moonlit, 0.79, { sunAz: 138, sunEl: 32, sunColor: '#a4ccff', sunI: 2.1, skyTop: '#1a4088', skyMid: '#4478c4', skyLow: '#7c94d4', skyI: 1.4, bounce: '#30487c', fog: { color: '#6c98e4', density: 0.006, y: 0, h: 3.6 }, night: 0.97, exposure: 1.22, clouds: 0.06 }),
  // first rose over the bay
  atmo(PRESET.dawn, 0.865, { sunAz: 88, sunEl: 17, sunColor: '#f8acb8', sunI: 3.0, skyTop: '#4064bc', skyMid: '#94a0e4', skyLow: '#f8b4c0', skyI: 1.5, bounce: '#68608c', fog: { color: '#ecccdc', density: 0.0065, y: 0, h: 3.2 }, night: 0.55, exposure: 1.18, clouds: 0.1 }),
  // sunrise
  atmo(PRESET.dawn, 1, { sunAz: 80, sunEl: 23, sunColor: '#ffcfa4', sunI: 5.4, skyTop: '#4a80cc', skyMid: '#a8bce8', skyLow: '#ffd4c0', skyI: 1.2, bounce: '#7c7466', fog: { color: '#fff0e4', density: 0.006, y: 0, h: 3, rays: 0.9 }, night: 0.05, exposure: 1.08, clouds: 0.12 }),
];
