/** One day above the weather: rose dawn, clean noon, apricot evening, and a deep blue night with the stars underneath. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

export const HOURS: AtmoKey[] = [
  // dawn: pink light just clears the cloud tops
  atmo(PRESET.dawn, 0, { exposure: 1.12, sunAz: 62, sunEl: 25, sunColor: '#ffd2b8', sunI: 5.0, skyTop: '#5f8fd0', skyMid: '#c3b8dc', skyLow: '#ffd3c2', skyI: 1.1, bounce: '#d9b8b0', fog: { color: '#ffe6e2', density: 0.004, y: -2.5, h: 3 }, back: { top: '#6b7aa4', low: '#cfa9a2' } }),
  atmo(PRESET.noon, 0.2, { sunAz: 46, sunEl: 47, sunColor: '#fff1dc', sunI: 4.8, skyTop: '#3d84d4', skyMid: '#95c6ee', skyLow: '#e8eef0', skyI: 1.05, bounce: '#b9bcc0', fog: { color: '#eef5fa', density: 0.0025, y: -2.5, h: 4 }, clouds: 0.12, back: { top: '#48708f', low: '#a9c0cc' } }),
  // apricot: long light, violet hollows
  atmo(PRESET.golden, 0.46, { exposure: 1.1, sunAz: -56, sunEl: 27, sunColor: '#ffc088', sunI: 6.2, skyTop: '#5f7ec8', skyMid: '#c3a6d2', skyLow: '#ffc6a4', skyI: 1.05, bounce: '#c79a8c', fog: { color: '#ffe2d0', density: 0.005, y: -2.5, h: 3 }, clouds: 0.1, back: { top: '#55557f', low: '#c08c78' } }),
  atmo(PRESET.blue, 0.6, { sunAz: -104, sunEl: 15, sunColor: '#e8a0b8', sunI: 1.5, skyTop: '#2a55b4', skyMid: '#6a86dc', skyLow: '#c298c0', skyI: 1.4, bounce: '#5a6496', fog: { color: '#b4c0f0', density: 0.004, y: -2.5, h: 3 }, night: 0.72, back: { top: '#1c2350', low: '#51487a' } }),
  // night: the moon has the clouds to itself
  atmo(PRESET.moonlit, 0.72, { sunAz: 52, sunEl: 40, sunColor: '#a9c2ff', sunI: 1.75, skyTop: '#132a63', skyMid: '#2f4f94', skyLow: '#4b66a4', skyI: 1.05, bounce: '#3a4a78', fog: { color: '#9cb2ea', density: 0.0032, y: -2.5, h: 3 }, back: { top: '#0b1130', low: '#2a3768' } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 60, sunEl: 34, sunColor: '#a9c2ff', sunI: 1.7, skyTop: '#152d66', skyMid: '#35559a', skyLow: '#5a70a8', skyI: 1.1, bounce: '#3a4a78', fog: { color: '#9cb2ea', density: 0.0032, y: -2.5, h: 3 }, back: { top: '#0b1130', low: '#2a3768' } }),
  atmo(PRESET.dawn, 1, { sunAz: 74, sunEl: 17, sunColor: '#ffc6b0', sunI: 4.4, skyTop: '#5a80c8', skyMid: '#cbb0d8', skyLow: '#ffc8b4', skyI: 1.1, bounce: '#d9b0a8', fog: { color: '#ffe0dc', density: 0.006, y: -2.5, h: 3 }, back: { top: '#66739c', low: '#c7a09c' } }),
];
