/**
 * One day in the wet: steamy dawn → shafted noon → copper dusk → a night where the water does the lighting → pink dawn.
 * Waves are fought mostly before t 0.5, so those keys are clear over the ground; steam lives low, at the edges and in the shafts.
 */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

const jungleSky = { skyTop: '#4f93b8', skyMid: '#b9dcd6', skyLow: '#e9efd8', bounce: '#6f7d55' };
const NIGHT = { sunAz: -42, sunEl: 44, sunColor: '#9fc6ff', sunI: 1.7, skyTop: '#16284e', skyMid: '#2c5674', skyLow: '#33665f', skyI: 1.25, bounce: '#1d3a35', exposure: 1.28, fog: { color: '#7fc4c4', density: 0.011, y: 0, h: 5, g: 0.5, rays: 1.2, noise: 0.85 }, back: { top: '#0b1418', low: '#17302f' }, grade: { sat: 1.1, vignette: 0.3 } } as const;
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { ...jungleSky, sunAz: 52, sunEl: 32, sunColor: '#ffe9c2', sunI: 5.0, skyI: 1.15, exposure: 1.08, clouds: 0.1, fog: { color: '#e6f0dc', density: 0.0062, y: 0, h: 3.4, g: 0.7, rays: 1.7, noise: 0.85 }, grade: { sat: 1.1, contrast: 1.03, vignette: 0.22 }, back: { top: '#33473f', low: '#8b9c80' } }),
  atmo(PRESET.noon, 0.2, { ...jungleSky, sunAz: 34, sunEl: 56, sunColor: '#fff4da', sunI: 5.4, skyI: 1.12, exposure: 1.02, clouds: 0.14, fog: { color: '#e2f2e2', density: 0.003, y: 0, h: 5, g: 0.65, rays: 1.5, noise: 0.7 }, grade: { sat: 1.12, contrast: 1.04, vignette: 0.2 }, back: { top: '#2f443c', low: '#74886f' } }),
  atmo(PRESET.golden, 0.43, { sunAz: -50, sunEl: 24, sunColor: '#ffb873', sunI: 6.6, skyTop: '#5a7fb0', skyMid: '#d9b9a4', skyLow: '#f2cda0', skyI: 1.2, bounce: '#7d6b4a', exposure: 1.04, fog: { color: '#ffdcb4', density: 0.0052, y: 0, h: 4, g: 0.74, rays: 1.9, noise: 0.75 }, grade: { sat: 1.08, vignette: 0.26 }, back: { top: '#3f3630', low: '#9a6d4c' } }),
  atmo(PRESET.blue, 0.57, { skyTop: '#24407a', skyMid: '#5f7fa4', skyLow: '#b98f8a', bounce: '#3a4a48', back: { top: '#17222c', low: '#3f4f5c' } }),
  atmo(PRESET.moonlit, 0.69, NIGHT),
  atmo(PRESET.moonlit, 0.91, { ...NIGHT, sunAz: 24 }),
  atmo(PRESET.dawn, 1, { skyMid: '#e9bfae', skyLow: '#ffdcb0', bounce: '#7f7d5c', sunAz: 50, skyI: 1.1, fog: { color: '#ffe3cf', density: 0.0075, y: 0, h: 3.4, g: 0.7, rays: 1.7, noise: 0.85 }, back: { top: '#4a4f4c', low: '#c39a82' } }),
];
