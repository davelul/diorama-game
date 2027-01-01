/** One Midsummer night. The sun goes down behind the hay field, does not go far, and comes up again over the reeds. From minute four to twelve it is night all the same: blue ground, long shadows, and lamps that mean it. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';

export const NIGHT: AtmoKey[] = [
  // the last of the sun lies flat and gold over the grass; lanterns are being lit
  atmo(PRESET.golden, 0, { sunAz: -98, sunEl: 24, sunColor: '#ffcf96', sunI: 5.0, skyTop: '#3f6cd0', skyMid: '#8fb0ec', skyLow: '#ffd0a4', skyI: 1.35, bounce: '#7c7a60', fog: { color: '#ffe2c4', density: 0.0035, y: 0, h: 4, rays: 0.8 }, night: 0.3, clouds: 0.1, exposure: 1.08 }),
  // a minute and a half later it is redder, and no less
  atmo(PRESET.golden, 0.11, { sunAz: -103, sunEl: 21, sunColor: '#ffb87c', sunI: 4.7, skyTop: '#4058c4', skyMid: '#9a98e0', skyLow: '#ffb898', skyI: 1.4, bounce: '#74685c', fog: { color: '#f8ccb8', density: 0.004, y: 0, h: 4, rays: 0.8 }, night: 0.5, clouds: 0.08, exposure: 1.1 }),
  // blue hour, rose along the edges
  atmo(PRESET.blue, 0.2, { sunAz: -110, sunEl: 19, sunColor: '#f0a0a8', sunI: 2.5, skyTop: '#2c50b8', skyMid: '#6c86e4', skyLow: '#e4a4c0', skyI: 1.5, bounce: '#4c5084', fog: { color: '#a4acec', density: 0.0045, y: 0, h: 4 }, night: 0.85, exposure: 1.2, clouds: 0.06 }),
  // night. The moon has come up over the birches and lays their shadows down the hill
  atmo(PRESET.moonlit, 0.3, { sunAz: 152, sunEl: 34, sunColor: '#9cbcff', sunI: 2.2, skyTop: '#16327c', skyMid: '#3864c0', skyLow: '#6478c4', skyI: 1.3, bounce: '#2c3c7c', fog: { color: '#5c84e0', density: 0.0045, y: 0, h: 4 }, night: 1, exposure: 1.2, clouds: 0 }),
  // midnight, such as it is
  atmo(PRESET.moonlit, 0.5, { sunAz: 146, sunEl: 40, sunColor: '#a4c4ff', sunI: 2.3, skyTop: '#122c74', skyMid: '#3460bc', skyLow: '#5c74c4', skyI: 1.3, bounce: '#283a78', fog: { color: '#547ce0', density: 0.005, y: 0, h: 4 }, night: 1, exposure: 1.2, clouds: 0 }),
  // the birds have opinions, the light has not
  atmo(PRESET.moonlit, 0.79, { sunAz: 138, sunEl: 32, sunColor: '#a4ccff', sunI: 2.1, skyTop: '#1a4088', skyMid: '#4478c4', skyLow: '#7c94d4', skyI: 1.4, bounce: '#30487c', fog: { color: '#6c98e4', density: 0.006, y: 0, h: 3.6 }, night: 0.97, exposure: 1.22, clouds: 0 }),
  // first rose over the bay
  atmo(PRESET.dawn, 0.865, { sunAz: 88, sunEl: 17, sunColor: '#f8acb8', sunI: 3.0, skyTop: '#4064bc', skyMid: '#94a0e4', skyLow: '#f8b4c0', skyI: 1.5, bounce: '#68608c', fog: { color: '#ecccdc', density: 0.0065, y: 0, h: 3.2 }, night: 0.55, exposure: 1.18, clouds: 0.1 }),
  // sunrise
  atmo(PRESET.dawn, 1, { sunAz: 80, sunEl: 23, sunColor: '#ffc4a0', sunI: 4.8, skyTop: '#4a80cc', skyMid: '#a8bce8', skyLow: '#ffc8c0', skyI: 1.25, bounce: '#7c7466', fog: { color: '#fff0e4', density: 0.006, y: 0, h: 3, rays: 0.9 }, night: 0.05, exposure: 1.08, clouds: 0.12 }),
];
