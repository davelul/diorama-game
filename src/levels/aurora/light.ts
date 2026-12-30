/**
 * One polar day: a rinsed morning on blue snow, a low white-gold noon, a peach-coloured hour, violet dusk, the long night under the lights, a rose dawn.
 * The sun never climbs high here, but never lies so low (under 18°) that the flat ice itself falls into shade. The moon takes over on the side where the sun went down: no key swings more than 75°, so the light never dips in the middle of a wave.
 */
import { atmo, PRESET } from '@/render/presets';
import type { AtmoKey } from '../types';
const clear = { density: 0.003, y: 0, h: 4, g: 0.5, rays: 0.7, noise: 0.6 }, day = { sat: 1.05, contrast: 1.0, tint: '#fcfdff', vignette: 0.24 }, dark = { sat: 1.06, contrast: 1.0, tint: '#f6fbff', vignette: 0.34 };
export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { sunAz: 38, sunEl: 25, sunColor: '#fff0dc', sunI: 4.7, skyTop: '#4a90ea', skyMid: '#a6d2fa', skyLow: '#ffe0da', skyI: 1.2, bounce: '#b8cdec', fog: { ...clear, color: '#e6f0ff' }, exposure: 1.04, grade: day, clouds: 0.06, back: { top: '#6b86b4', low: '#b9c4dc' } }),
  atmo(PRESET.noon, 0.18, { sunAz: 54, sunEl: 32, sunColor: '#fff4e0', sunI: 4.9, skyTop: '#3f8af0', skyMid: '#9ccffc', skyLow: '#e8f2fa', skyI: 1.2, bounce: '#b8cdec', fog: { ...clear, color: '#e8f3ff', density: 0.002 }, exposure: 1.02, grade: day, clouds: 0.12, back: { top: '#6484b8', low: '#b4c6de' } }),
  atmo(PRESET.golden, 0.34, { sunAz: 72, sunEl: 20, sunColor: '#ffcba0', sunI: 5.6, skyTop: '#5a78d8', skyMid: '#b7a6e2', skyLow: '#ffb99e', skyI: 1.15, bounce: '#c0b4d8', fog: { ...clear, color: '#ffd9c8', density: 0.004, rays: 1.1 }, exposure: 1.06, grade: { ...day, vignette: 0.28 }, night: 0.15, clouds: 0, aurora: 0, back: { top: '#5a5688', low: '#c08a90' } }),
  atmo(PRESET.blue, 0.46, { sunAz: 92, sunEl: 34, sunColor: '#b4b4ff', sunI: 1.9, skyTop: '#3142a8', skyMid: '#6a62c8', skyLow: '#c884b8', skyI: 1.3, bounce: '#6a6ab0', fog: { ...clear, color: '#a89ae6', density: 0.005 }, exposure: 1.24, grade: dark, night: 0.8, clouds: 0, aurora: 0.3, back: { top: '#232250', low: '#6a4a7c' } }),
  atmo(PRESET.aurora, 0.6, { sunAz: 104, sunEl: 42, sunColor: '#b4ccff', sunI: 1.9, skyTop: '#1f3584', skyMid: '#3b5cae', skyLow: '#6a68b4', skyI: 1.3, bounce: '#4a5c98', fog: { ...clear, color: '#8fa4e6' }, exposure: 1.22, grade: dark, aurora: 0.6, back: { top: '#101634', low: '#2c2c56' } }),
  atmo(PRESET.aurora, 0.9, { sunAz: 112, sunEl: 44, sunColor: '#acc8ff', sunI: 1.8, skyTop: '#1a2f7a', skyMid: '#3454a4', skyLow: '#5e62ac', skyI: 1.3, bounce: '#465892', fog: { ...clear, color: '#8aa0e2' }, exposure: 1.22, grade: dark, aurora: 0.7, back: { top: '#0e1330', low: '#28284e' } }),
  atmo(PRESET.dawn, 1, { sunAz: 60, sunEl: 20, sunColor: '#ffd2b8', sunI: 4.8, skyTop: '#5a8ce4', skyMid: '#b4c0f4', skyLow: '#ffc6c4', skyI: 1.2, bounce: '#bcc4e4', fog: { ...clear, color: '#ffe2de', density: 0.004 }, exposure: 1.05, grade: day, night: 0.1, clouds: 0, aurora: 0, back: { top: '#7078ac', low: '#d8a4ac' } }),
];
