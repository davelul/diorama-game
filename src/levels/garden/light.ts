/**
 * One day in the garden, and most of it is evening: a rinsed morning, a white noon, an hour of rose and peach, plum dusk while the paper moon is hoisted, then the blue night everything here is built for, and a pink dawn.
 * At night the light really comes from where the moon hangs (back left), so roofs, crowns and water have bright edges and the house front keeps to its own warm windows.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const clear = { density: 0.003, y: 0, h: 3.4, g: 0.6, rays: 1.1, noise: 0.6 }, day = { sat: 1.03, contrast: 1.0, tint: '#fffdfa', vignette: 0.24 }, dark = { sat: 1.06, contrast: 1.0, tint: '#f7f8ff', vignette: 0.32 };
const NIGHT = { sunAz: -138, sunEl: 47, sunColor: '#b4c8ff', sunI: 2.1, skyTop: '#1b2f82', skyMid: '#3656a8', skyLow: '#6d72bc', skyI: 1.35, bounce: '#3a4a86', exposure: 1.26, clouds: 0, fog: { ...clear, color: '#93a8ee', density: 0.004 }, grade: dark, back: { top: '#12163a', low: '#33305e' } } as const;
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { sunAz: 54, sunEl: 29, sunColor: '#ffeccb', sunI: 4.6, skyTop: '#4c96dc', skyMid: '#a8d6f2', skyLow: '#ffe6d8', skyI: 1.05, bounce: '#8a9a6c', exposure: 1.02, clouds: 0.1, fog: { ...clear, color: '#eaf4f2', density: 0.005, h: 1.8 }, grade: day, back: { top: '#7f8fae', low: '#cdbfb4' } }),
  atmo(PRESET.noon, 0.14, { sunAz: 36, sunEl: 52, sunColor: '#fff5df', sunI: 4.6, skyTop: '#3f90e0', skyMid: '#9cd0f4', skyLow: '#eaf2ea', skyI: 1.0, bounce: '#8a9a6c', exposure: 0.96, clouds: 0.16, fog: { ...clear, color: '#e8f4f6', density: 0.0022 }, grade: day, back: { top: '#7488a8', low: '#b8b4b0' } }),
  atmo(PRESET.golden, 0.28, { sunAz: -66, sunEl: 21, sunColor: '#ffc9a0', sunI: 5.6, skyTop: '#5a7cd6', skyMid: '#b6a4dc', skyLow: '#ffb8a6', skyI: 1.15, bounce: '#9a7c84', exposure: 1.02, clouds: 0, fog: { ...clear, color: '#ffdcd2', density: 0.0042, rays: 1.5 }, night: 0.15, grade: { ...day, vignette: 0.28 }, back: { top: '#5c5682', low: '#c88c8c' } }),
  atmo(PRESET.blue, 0.4, { sunAz: -122, sunEl: 36, sunColor: '#c4b4ff', sunI: 2.0, skyTop: '#3444a8', skyMid: '#7566c6', skyLow: '#d488b4', skyI: 1.35, bounce: '#6a5c9c', exposure: 1.26, clouds: 0, fog: { ...clear, color: '#b4a0e8', density: 0.005 }, night: 0.8, grade: dark, back: { top: '#272350', low: '#744a78' } }),
  atmo(PRESET.moonlit, 0.52, NIGHT),
  atmo(PRESET.moonlit, 0.92, { ...NIGHT, sunAz: -146 }),
  atmo(PRESET.dawn, 1, { sunAz: -72, sunEl: 21, sunColor: '#ffd4bc', sunI: 4.6, skyTop: '#5c8ce0', skyMid: '#b8c0f0', skyLow: '#ffcac4', skyI: 1.15, bounce: '#9a8c84', exposure: 1.04, clouds: 0, fog: { ...clear, color: '#ffe6e0', density: 0.0055, h: 2 }, night: 0.1, grade: day, back: { top: '#7078a4', low: '#d8a8a8' } }),
];
