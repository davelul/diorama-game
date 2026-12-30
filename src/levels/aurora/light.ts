/** The day: pale pink low sun → violet dusk → the long aurora night. */
import { atmo, PRESET } from '@/render/presets';
import type { AtmoKey } from '../types';
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.dawn, 0, { sunAz: 118, sunEl: 15, sunColor: '#ffc7a0', sunI: 3.6, skyTop: '#5f86bd', skyMid: '#b9a9cc', skyLow: '#f3b8a8', skyI: 1.05, bounce: '#aebbd2', fog: { color: '#ffd9cf', density: 0.007, y: 0, h: 4, g: 0.5, rays: 0.8, noise: 0.6 }, exposure: 1.12, night: 0.12, clouds: 0, aurora: 0, back: { top: '#3a3f55', low: '#8b6f78' } }),
  atmo(PRESET.dawn, 0.2, { sunAz: 100, sunEl: 19, sunColor: '#ffd9b8', sunI: 3.9, skyTop: '#5d8fd0', skyMid: '#aebfe4', skyLow: '#f0c8c0', skyI: 1.1, bounce: '#b8c6dc', fog: { color: '#f6e2e4', density: 0.005, y: 0, h: 4, g: 0.5, rays: 0.6, noise: 0.6 }, exposure: 1.06, night: 0, clouds: 0.12, aurora: 0, back: { top: '#46506a', low: '#94808a' } }),
  atmo(PRESET.dawn, 0.34, { sunAz: 76, sunEl: 10, sunColor: '#ff9f7c', sunI: 3.0, skyTop: '#4a5fae', skyMid: '#a884c0', skyLow: '#ff9d92', skyI: 1.0, bounce: '#9f9cc4', fog: { color: '#f7b6b8', density: 0.008, y: 0, h: 4, g: 0.5, rays: 1, noise: 0.7 }, exposure: 1.14, night: 0.35, clouds: 0, aurora: 0, back: { top: '#2c2a48', low: '#7a4f66' } }),
  atmo(PRESET.blue, 0.45, { sunAz: 200, sunEl: 36, sunColor: '#9fb0ff', sunI: 1.7, skyTop: '#27348a', skyMid: '#5b55b0', skyLow: '#a56fae', skyI: 1.05, bounce: '#5a5f9a', fog: { color: '#9a90d8', density: 0.008, y: 0, h: 4, g: 0.4, rays: 0.6, noise: 0.8 }, exposure: 1.34, night: 0.85, clouds: 0, aurora: 0.15, back: { top: '#15142c', low: '#3a2a48' } }),
  atmo(PRESET.aurora, 0.58, { sunAz: 205, sunEl: 46, sunColor: '#a3c4f6', sunI: 1.75, skyTop: '#1d3a80', skyMid: '#345399', skyLow: '#5360a4', skyI: 1.15, exposure: 1.36, bounce: '#3c4c7c', aurora: 0.22, back: { top: '#090a14', low: '#1c1a2c' } }),
  atmo(PRESET.aurora, 0.8, { sunAz: 212, sunEl: 50, sunColor: '#9ccaf2', sunI: 1.4, skyTop: '#10265a', skyMid: '#20407a', skyLow: '#37497e', skyI: 1.05, bounce: '#385074', aurora: 0.25, back: { top: '#07090f', low: '#171826' } }),
  atmo(PRESET.aurora, 1, { sunAz: 220, sunEl: 46, sunColor: '#a0b4f0', sunI: 1.05, skyTop: '#182860', skyMid: '#2f3f82', skyLow: '#54508c', skyI: 1.05, bounce: '#424e7c', aurora: 0.2, back: { top: '#0b0b18', low: '#241f34' } }),
];
