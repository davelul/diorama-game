/** One Midsummer night. The sun goes down behind the hay field, does not go far, and comes up again over the reeds. It is never quite dark: that is the whole point of the evening. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';

export const NIGHT: AtmoKey[] = [
  // the last of the sun, pink on the birches; lanterns are being lit
  atmo(PRESET.golden, 0, { sunAz: -98, sunEl: 21, sunColor: '#ffc4a4', sunI: 4.6, skyTop: '#4a5cc4', skyMid: '#9a9ce4', skyLow: '#f4b8b8', skyI: 1.4, bounce: '#6a6488', fog: { color: '#f0d4dc', density: 0.004, y: 0, h: 4, rays: 0.8 }, night: 0.45, clouds: 0.1, exposure: 1.06 }),
  // blue hour, rose along the edges
  atmo(PRESET.blue, 0.13, { sunAz: -108, sunEl: 20, sunColor: '#e8aac4', sunI: 2.3, skyTop: '#3460c8', skyMid: '#7c98ee', skyLow: '#dcaac8', skyI: 1.6, bounce: '#4c5490', fog: { color: '#b4c2f0', density: 0.0045, y: 0, h: 4 }, night: 0.8, exposure: 1.24, clouds: 0.08 }),
  // the long blue
  atmo(PRESET.blue, 0.3, { sunAz: -118, sunEl: 27, sunColor: '#b8b8f4', sunI: 2.0, skyTop: '#2854b8', skyMid: '#5c86e2', skyLow: '#9c9cd8', skyI: 1.55, bounce: '#3e4e8c', fog: { color: '#a4bcf2', density: 0.005, y: 0, h: 4 }, night: 0.95, exposure: 1.28, clouds: 0.06 }),
  // the moon stands over the dance floor; as dark as it gets
  atmo(PRESET.moonlit, 0.5, { sunAz: 142, sunEl: 48, sunColor: '#b0caff', sunI: 2.3, skyTop: '#20408e', skyMid: '#4a74cc', skyLow: '#7a90d4', skyI: 1.4, bounce: '#38488a', fog: { color: '#9cb8f0', density: 0.005, y: 0, h: 4 }, night: 1, exposure: 1.3, clouds: 0.05 }),
  // greyer, greener: the birds have opinions
  atmo(PRESET.moonlit, 0.74, { sunAz: 150, sunEl: 40, sunColor: '#b8d4f8', sunI: 2.1, skyTop: '#2a58a8', skyMid: '#629cd6', skyLow: '#a8b4dc', skyI: 1.5, bounce: '#46608c', fog: { color: '#b0ccec', density: 0.006, y: 0, h: 3.6 }, night: 0.9, exposure: 1.3, clouds: 0.08 }),
  // first rose over the bay
  atmo(PRESET.dawn, 0.89, { sunAz: 88, sunEl: 17, sunColor: '#f8b4bc', sunI: 3.2, skyTop: '#4068bc', skyMid: '#96a8e4', skyLow: '#f8bcc0', skyI: 1.5, bounce: '#68648c', fog: { color: '#ecd0dc', density: 0.0065, y: 0, h: 3.2 }, night: 0.5, exposure: 1.18, clouds: 0.1 }),
  // sunrise
  atmo(PRESET.dawn, 1, { sunAz: 80, sunEl: 23, sunColor: '#ffcfa4', sunI: 5.4, skyTop: '#4a80cc', skyMid: '#a8bce8', skyLow: '#ffd4c0', skyI: 1.2, bounce: '#7c7466', fog: { color: '#fff0e4', density: 0.006, y: 0, h: 3, rays: 0.9 }, night: 0.05, exposure: 1.08, clouds: 0.12 }),
];
