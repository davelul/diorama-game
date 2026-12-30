/** One day in the clearing: mist cut into planks by the sun, a green noon, fire between the trunks, and a church somebody left the candles on in. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

/* Two rules. The mist is always the complement of the sun, so beams are warm and shade is cool. And `g` stays low: the camera sees
   the beams from the side, where forward scattering has nothing to say. */
export const DAYLIGHT = (): AtmoKey[] => [
  // sun behind the giants on the right: every gap between trunks becomes a beam
  atmo(PRESET.morning, 0, { sunAz: 108, sunEl: 28, sunColor: '#ffe3b4', sunI: 6.6, skyTop: '#3d84b4', skyMid: '#8fc4da', skyLow: '#d2e4e4', skyI: 1.05, bounce: '#5c6b4e', fog: { color: '#d3e8f4', density: 0.0038, y: 0.6, h: 6.5, g: 0.42, rays: 4.6, noise: 0.85 }, exposure: 1.04, clouds: 0, grade: { sat: 1.08, tint: '#fbfeff', contrast: 1.04 }, back: { top: '#101c22', low: '#35525a' } }),
  atmo(PRESET.morning, 0.1, { sunAz: 90, sunEl: 44, sunColor: '#ffecca', sunI: 5.8, skyTop: '#3a7fb4', skyMid: '#92c6de', skyLow: '#dce8e2', skyI: 1.05, bounce: '#64734c', fog: { color: '#d8eaf4', density: 0.0038, y: 0.4, h: 6.5, g: 0.45, rays: 1.8, noise: 0.8 }, exposure: 1.02, clouds: 0.08, grade: { sat: 1.07, contrast: 1.02 }, back: { top: '#141d20', low: '#3a4e50' } }),
  atmo(PRESET.noon, 0.24, { sunAz: 52, sunEl: 57, sunColor: '#fff4de', sunI: 5.0, skyTop: '#357cbc', skyMid: '#8fc2dc', skyLow: '#e0e8dc', skyI: 1.05, bounce: '#69794a', fog: { color: '#e2f0ee', density: 0.0022, y: 0.2, h: 8, g: 0.5, rays: 1.3, noise: 0.7 }, exposure: 1.0, grade: { sat: 1.07, contrast: 1.02 }, back: { top: '#141c1c', low: '#32423e' } }),
  // evening: the sun swings round to the open side and lays long amber boards across the clearing, full in the face of the carvings. Moss stays green, shade stays blue.
  atmo(PRESET.golden, 0.44, { sunAz: -72, sunEl: 28, sunColor: '#ffce98', sunI: 6.8, skyTop: '#3a70b8', skyMid: '#86acd8', skyLow: '#dcd4cc', skyI: 1.15, bounce: '#6c6c48', fog: { color: '#cfe0fa', density: 0.0018, y: 0.3, h: 7, g: 0.45, rays: 2.6, noise: 0.8 }, exposure: 1.07, grade: { sat: 1.07, contrast: 1.03 }, back: { top: '#141d2a', low: '#34454e' } }),
  atmo(PRESET.golden, 0.53, { sunAz: -82, sunEl: 21, sunColor: '#ffbf86', sunI: 7.0, skyTop: '#3264ae', skyMid: '#7a9ace', skyLow: '#dab6ac', skyI: 1.25, bounce: '#64604a', fog: { color: '#e6dcd6', density: 0.0018, y: 0.3, h: 6.5, g: 0.5, rays: 2.2, noise: 0.8 }, exposure: 1.15, night: 0.3, grade: { sat: 1.06, contrast: 1.03 }, back: { top: '#101826', low: '#343c4a' } }),
  atmo(PRESET.blue, 0.61, { sunAz: -92, sunEl: 18, sunColor: '#e0a4b4', sunI: 1.7, skyTop: '#24508f', skyMid: '#5688c4', skyLow: '#a596b8', fog: { color: '#a4c0da', density: 0.0034, y: 0.4, h: 6, g: 0.5, rays: 1.4, noise: 0.85 }, night: 0.8, back: { top: '#0d1018', low: '#262632' } }),
  // moon behind the church; candlelight does the talking
  atmo(PRESET.moonlit, 0.7, { sunAz: 142, sunEl: 44, sunColor: '#a9c6ff', sunI: 2.7, skyTop: '#12295a', skyMid: '#2f5488', skyLow: '#56759c', skyI: 1.1, bounce: '#28384a', fog: { color: '#93b4dc', density: 0.0044, y: 0.4, h: 5.5, g: 0.45, rays: 1.5, noise: 0.9 }, exposure: 1.24, clouds: 0, back: { top: '#0a0c14', low: '#191d28' } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 154, sunEl: 38, sunColor: '#a9c6ff', sunI: 2.6, skyTop: '#142c5c', skyMid: '#35598c', skyLow: '#6680a2', skyI: 1.1, bounce: '#28384a', fog: { color: '#98b6dc', density: 0.0052, y: 0.4, h: 5.5, g: 0.45, rays: 1.6, noise: 0.9 }, exposure: 1.24, clouds: 0, back: { top: '#0a0c14', low: '#191d28' } }),
  atmo(PRESET.dawn, 1, { sunAz: 104, sunEl: 26, sunColor: '#ffd2a0', sunI: 6.4, skyTop: '#467cb8', skyMid: '#9cbcdc', skyLow: '#f0dcc4', skyI: 1.05, bounce: '#6a6848', fog: { color: '#dde8f6', density: 0.0058, y: 0.6, h: 6.5, g: 0.45, rays: 2.4, noise: 0.85 }, exposure: 1.04, grade: { sat: 1.06, contrast: 1.03 }, back: { top: '#151820', low: '#4a4648' } }),
];
