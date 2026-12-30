/** One evening at the desk: sun through a wet window until well past supper, the blue half hour, and then forty watts until morning. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const AZ = -138, LAMP_AZ = 137;
export const HOURS: AtmoKey[] = [
  // afternoon between two showers: bright, long shadows, a clean board
  atmo(PRESET.golden, 0, { sunAz: AZ, sunEl: 44, sunColor: '#fff0d8', sunI: 5.2, skyTop: '#86a4cc', skyMid: '#b4c0cc', skyLow: '#e4d2b4', skyI: 1.35, bounce: '#7d5c40', fog: { color: '#fff3e0', density: 0.0003, y: 0, h: 9, g: 0.7, rays: 0.5, noise: 0.6 }, exposure: 1.02, grade: { sat: 1.08, contrast: 1.07 }, night: 0, clouds: 0, back: { top: '#1d1612', low: '#3b2b20' } }),
  atmo(PRESET.golden, 0.28, { sunAz: AZ - 3, sunEl: 36, sunColor: '#ffdcae', sunI: 5.8, skyTop: '#6f90c6', skyMid: '#a3aecb', skyLow: '#ecc6a0', skyI: 1.32, bounce: '#7a543a', fog: { color: '#ffe8cc', density: 0.0004, y: 0, h: 9, g: 0.72, rays: 0.55, noise: 0.7 }, exposure: 1.02, grade: { sat: 1.08, contrast: 1.07 }, night: 0.04, clouds: 0, back: { top: '#1b1411', low: '#39281e' } }),
  atmo(PRESET.golden, 0.5, { sunAz: AZ - 5, sunEl: 28, sunColor: '#ffc088', sunI: 6.2, skyTop: '#5b7ec2', skyMid: '#8f9fd0', skyLow: '#e8ae92', skyI: 1.4, bounce: '#74503c', fog: { color: '#ffdcb8', density: 0.0006, y: 0, h: 9, g: 0.72, rays: 0.6, noise: 0.7 }, exposure: 1.06, grade: { sat: 1.08, contrast: 1.07 }, night: 0.16, clouds: 0, back: { top: '#171210', low: '#33231b' } }),
  // the window goes blue; the lamp is on, nobody noticed when
  atmo(PRESET.blue, 0.63, { sunAz: AZ, sunEl: 44, sunColor: '#a8c0f6', sunI: 2.2, skyTop: '#3560b4', skyMid: '#6a90d8', skyLow: '#a096b8', skyI: 1.45, bounce: '#54464e', fog: { color: '#b6c6ee', density: 0.0011, y: 0, h: 9, g: 0.6, rays: 0.6, noise: 0.8 }, exposure: 1.26, night: 0.62, clouds: 0, back: { top: '#0e0f15', low: '#24201f' } }),
  // forty watts
  atmo(PRESET.moonlit, 0.75, { sunAz: LAMP_AZ, sunEl: 38, sunColor: '#ffbd74', sunI: 3.6, skyTop: '#22366c', skyMid: '#3c5284', skyLow: '#6a6070', skyI: 1.12, bounce: '#5f4030', fog: { color: '#ffd9ae', density: 0.0013, y: 0, h: 10, g: 0.6, rays: 0.7, noise: 0.8 }, exposure: 1.2, grade: { tint: '#fffaf2' }, night: 1, clouds: 0, back: { top: '#0b0a0d', low: '#21170f' } }),
  atmo(PRESET.moonlit, 0.94, { sunAz: LAMP_AZ, sunEl: 38, sunColor: '#ffb868', sunI: 3.6, skyTop: '#1c2f62', skyMid: '#34497a', skyLow: '#5e5668', skyI: 1.12, bounce: '#5f4030', fog: { color: '#ffd9ae', density: 0.0014, y: 0, h: 10, g: 0.6, rays: 0.7, noise: 0.8 }, exposure: 1.2, grade: { tint: '#fffaf2' }, night: 1, clouds: 0, back: { top: '#09090c', low: '#1d140e' } }),
  // the window again, pink this time
  atmo(PRESET.dawn, 1, { sunAz: AZ + 6, sunEl: 30, sunColor: '#ffcdae', sunI: 5.2, skyTop: '#7a94cc', skyMid: '#bdb8d6', skyLow: '#ffd8bc', skyI: 1.3, bounce: '#7a5a48', fog: { color: '#fff0e6', density: 0.0006, y: 0, h: 9, g: 0.7, rays: 0.6, noise: 0.7 }, exposure: 1.02, grade: { sat: 1.08, contrast: 1.07 }, night: 0.05, clouds: 0, back: { top: '#1e1714', low: '#45312a' } }),
];
