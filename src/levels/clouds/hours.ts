/** One day above the weather: rose dawn, a noon as blue as it gets, honey in the evening, plum when the lamps come on, and a deep blue night with the stars underneath as well. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const CLEAR = { rays: 0 };
export const HOURS: AtmoKey[] = [
  // the sun has just cleared the cloud tops
  atmo(PRESET.dawn, 0, { exposure: 1.06, sunAz: 58, sunEl: 32, sunColor: '#ffe2c4', sunI: 5.0, skyTop: '#4a8fe0', skyMid: '#a8c8f0', skyLow: '#ffdcd0', skyI: 1.05, bounce: '#d9c4cc', fog: { color: '#d8e4fa', density: 0.0024, y: -4, h: 3, ...CLEAR }, clouds: 0.08, grade: { sat: 1.05, contrast: 1, lift: '#000000' }, back: { top: '#6b8cc4', low: '#d8b8b8' } }),
  atmo(PRESET.noon, 0.2, { exposure: 1, sunAz: 42, sunEl: 50, sunColor: '#fff4dc', sunI: 5.4, skyTop: '#2f86ea', skyMid: '#84c4fa', skyLow: '#dff0fc', skyI: 1.05, bounce: '#c0cce0', fog: { color: '#cfe6fb', density: 0.002, y: -4, h: 3, ...CLEAR }, clouds: 0.10, grade: { sat: 1.06, contrast: 1, lift: '#000000' }, back: { top: '#4a86c0', low: '#b8d0e4' } }),
  // long honey light, violet hollows
  atmo(PRESET.golden, 0.46, { exposure: 1.04, sunAz: -54, sunEl: 29, sunColor: '#ffc27c', sunI: 5.6, skyTop: '#5a86dc', skyMid: '#e8b4c4', skyLow: '#ffd49c', skyI: 1.05, bounce: '#d0a8b0', fog: { color: '#ffd8c0', density: 0.003, y: -4, h: 3, ...CLEAR }, clouds: 0.08, grade: { sat: 1.06, contrast: 1, lift: '#000000' }, back: { top: '#7068a8', low: '#e0a088' } }),
  atmo(PRESET.blue, 0.6, { exposure: 1.12, sunAz: -96, sunEl: 20, sunColor: '#f4a0b4', sunI: 1.9, skyTop: '#4450b8', skyMid: '#9a84d8', skyLow: '#f0a4b8', skyI: 1.25, bounce: '#7a6ca8', fog: { color: '#a894d8', density: 0.003, y: -4, h: 3, ...CLEAR }, clouds: 0, night: 0.55, grade: { sat: 1.05, contrast: 1, lift: '#02030a' }, back: { top: '#34306c', low: '#8a5c8c' } }),
  // the moon has the clouds to itself
  atmo(PRESET.moonlit, 0.72, { exposure: 1.18, sunAz: 46, sunEl: 44, sunColor: '#b4ccff', sunI: 2.0, skyTop: '#1a3a94', skyMid: '#3c66c0', skyLow: '#6c8cd8', skyI: 1.25, bounce: '#485c9c', fog: { color: '#4a68b4', density: 0.0026, y: -4, h: 3, ...CLEAR }, clouds: 0, grade: { sat: 1.05, contrast: 1, lift: '#02040a' }, back: { top: '#101a48', low: '#2c4080' } }),
  atmo(PRESET.moonlit, 0.92, { exposure: 1.18, sunAz: 56, sunEl: 38, sunColor: '#b4ccff', sunI: 1.95, skyTop: '#1e429c', skyMid: '#4a72c8', skyLow: '#8a9ee0', skyI: 1.25, bounce: '#505e9c', fog: { color: '#5672b8', density: 0.0026, y: -4, h: 3, ...CLEAR }, clouds: 0, grade: { sat: 1.05, contrast: 1, lift: '#02040a' }, back: { top: '#121c4c', low: '#344684' } }),
  atmo(PRESET.dawn, 1, { exposure: 1.08, sunAz: 68, sunEl: 22, sunColor: '#ffcdb0', sunI: 4.4, skyTop: '#5088d8', skyMid: '#c0b8e8', skyLow: '#ffcab8', skyI: 1.1, bounce: '#d8b8bc', fog: { color: '#f4d4dc', density: 0.003, y: -4, h: 3, ...CLEAR }, clouds: 0.04, grade: { sat: 1.05, contrast: 1, lift: '#000000' }, back: { top: '#6880b8', low: '#d8a8a8' } }),
];
