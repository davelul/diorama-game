/** The night among the trunks: copper on the bark, then blue mist, then the moon in shafts, then a long grey hour that belongs to nobody, then gold through all of it at once. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';

export const NIGHT: AtmoKey[] = [
  // the sun goes down behind the charcoal burner, and every trunk has a copper side
  atmo(PRESET.golden, 0, { sunAz: -86, sunEl: 28, sunColor: '#ffca90', sunI: 5.0, skyTop: '#3f74c4', skyMid: '#98b4e0', skyLow: '#ffcf9c', skyI: 1.3, bounce: '#6c7458', fog: { color: '#fbdcb4', density: 0.0055, y: 0, h: 3.4, rays: 0.9 }, night: 0.35, clouds: 0.05, exposure: 1.1 }),
  // lower, redder, longer shadows
  atmo(PRESET.golden, 0.11, { sunAz: -93, sunEl: 25, sunColor: '#ffae74', sunI: 4.6, skyTop: '#3c5cb8', skyMid: '#98a0d8', skyLow: '#fbb088', skyI: 1.38, bounce: '#646458', fog: { color: '#f2c4a8', density: 0.006, y: 0, h: 3.2, rays: 0.9 }, night: 0.52, clouds: 0.05, exposure: 1.12 }),
  // violet between the trunks
  atmo(PRESET.blue, 0.2, { sunAz: -104, sunEl: 24, sunColor: '#e094ac', sunI: 2.4, skyTop: '#2c4ca4', skyMid: '#6478d0', skyLow: '#c48cb8', skyI: 1.5, bounce: '#3c4874', fog: { color: '#98a4dc', density: 0.0075, y: 0, h: 3 }, night: 0.9, exposure: 1.22, clouds: 0.05 }),
  // night: the mist gets up, the moon looks in from behind the church
  atmo(PRESET.moonlit, 0.3, { sunAz: -148, sunEl: 40, sunColor: '#94bcfc', sunI: 2.3, skyTop: '#123470', skyMid: '#3064a8', skyLow: '#5c88b8', skyI: 1.3, bounce: '#24446c', fog: { color: '#5c90d0', density: 0.008, y: 0, h: 3.2, rays: 0.4 }, night: 1, exposure: 1.24, clouds: 0 }),
  // the moon high over the tower: the darkest hour, and the clearest
  atmo(PRESET.moonlit, 0.5, { sunAz: -156, sunEl: 48, sunColor: '#9cc4ff', sunI: 2.5, skyTop: '#102c68', skyMid: '#2c5ca4', skyLow: '#5480b8', skyI: 1.25, bounce: '#203c68', fog: { color: '#5488d0', density: 0.008, y: 0, h: 3, rays: 0.5 }, night: 1, exposure: 1.24, clouds: 0 }),
  // thick now, and a little green; the thrush clears its throat
  atmo(PRESET.moonlit, 0.79, { sunAz: -164, sunEl: 40, sunColor: '#9cd0f0', sunI: 2.2, skyTop: '#184878', skyMid: '#4080a8', skyLow: '#74a4b8', skyI: 1.4, bounce: '#2c5068', fog: { color: '#70a8cc', density: 0.0105, y: 0, h: 3.6 }, night: 0.97, exposure: 1.24, clouds: 0 }),
  // the first gold finds the tops
  atmo(PRESET.dawn, 0.87, { sunAz: 96, sunEl: 21, sunColor: '#ffb89c', sunI: 3.3, skyTop: '#4474bc', skyMid: '#98a8dc', skyLow: '#f4bcb4', skyI: 1.45, bounce: '#66687c', fog: { color: '#eed0d0', density: 0.010, y: 0, h: 3.6, rays: 0.7 }, night: 0.55, exposure: 1.16, clouds: 0.06 }),
  // sunrise, straight through the mist
  atmo(PRESET.dawn, 1, { sunAz: 88, sunEl: 27, sunColor: '#ffd49c', sunI: 5.8, skyTop: '#4c88cc', skyMid: '#a8c4e4', skyLow: '#ffdcb8', skyI: 1.2, bounce: '#747c64', fog: { color: '#fff0d8', density: 0.0085, y: 0, h: 3.6, rays: 1 }, night: 0.05, exposure: 1.06, clouds: 0.06 }),
];
