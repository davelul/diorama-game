/** One night over the sand. The heat goes quickly; then there is nothing between the ground and the stars. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';
import { smooth } from '@/core/math';

const D = PRESET.desert;
export const NIGHT: AtmoKey[] = [
  // the last ten minutes of sun: copper, long shadows from the left
  atmo(D, 0, { sunAz: -72, sunEl: 21, sunColor: '#ffd8b2', sunI: 4.8, skyTop: '#2f50b4', skyMid: '#8088dc', skyLow: '#ecc0b8', skyI: 1.45, bounce: '#6a607a', exposure: 1.0, night: 0.25, clouds: 0, fog: { color: '#ffdccc', density: 0.0038, y: 0, h: 4, g: 0.72, rays: 1.2, noise: 0.6 }, grade: { sat: 1.03, contrast: 1.02, tint: '#fffaf6', vignette: 0.3, bloom: 1.15 } }),
  // the sun is gone, the ridges have not noticed
  atmo(PRESET.blue, 0.13, { sunAz: -92, sunEl: 21, sunColor: '#ecc2cc', sunI: 2.4, skyTop: '#3252a8', skyMid: '#7488d8', skyLow: '#c4a4cc', skyI: 1.6, bounce: '#6a5678', exposure: 1.2, night: 0.72, clouds: 0, fog: { color: '#c4b4e8', density: 0.0042, y: 0, h: 4, noise: 0.5 }, grade: { sat: 1.05, contrast: 1.0, tint: '#fbf8ff', bloom: 1.3 } }),
  // blue hour
  atmo(PRESET.blue, 0.28, { sunAz: -112, sunEl: 32, sunColor: '#a8b4f4', sunI: 2.0, skyTop: '#2446a4', skyMid: '#5474cc', skyLow: '#9a92cc', skyI: 1.45, bounce: '#4a4a80', exposure: 1.24, night: 0.95, clouds: 0, fog: { color: '#a4b0ee', density: 0.0045, y: 0, h: 4, noise: 0.5 } }),
  // the moon over the ruin: every crest is a white line. As dark as it gets, and quite clear
  atmo(PRESET.moonlit, 0.5, { sunAz: 58, sunEl: 44, sunColor: '#b4ccff', sunI: 2.5, skyTop: '#183478', skyMid: '#3c62b8', skyLow: '#6a80c8', skyI: 1.28, bounce: '#36407c', exposure: 1.24, night: 1, clouds: 0, fog: { color: '#98b0ee', density: 0.004, y: 0, h: 4, noise: 0.5 } }),
  // cold: the hour when the caravan pulls its carpets closer
  atmo(PRESET.moonlit, 0.74, { sunAz: 40, sunEl: 36, sunColor: '#b8d2f8', sunI: 2.3, skyTop: '#20488e', skyMid: '#4f82c8', skyLow: '#94a4d6', skyI: 1.38, bounce: '#42528a', exposure: 1.25, night: 0.95, clouds: 0, fog: { color: '#a8c4ee', density: 0.005, y: 0, h: 3.6, noise: 0.6 } }),
  // rose over the bones
  atmo(PRESET.dawn, 0.89, { sunAz: 76, sunEl: 17, sunColor: '#f6b0b0', sunI: 3.2, skyTop: '#3c62b4', skyMid: '#96a0dc', skyLow: '#f6b8b4', skyI: 1.45, bounce: '#72607c', exposure: 1.14, night: 0.5, clouds: 0, fog: { color: '#f0d0dc', density: 0.0055, y: 0, h: 3.4 } }),
  // sunrise: apricot
  atmo(PRESET.dawn, 1, { sunAz: 78, sunEl: 21, sunColor: '#ffcc9e', sunI: 5.2, skyTop: '#4674c4', skyMid: '#a6b2e2', skyLow: '#ffd2b8', skyI: 1.2, bounce: '#8a6c5c', exposure: 1.0, night: 0.05, clouds: 0, fog: { color: '#ffeadc', density: 0.005, y: 0, h: 3.2, rays: 1 } }),
];
/** how strongly the ridges give back the heat of the day, 0..1 */
export const ember = (day: number): number => 0.4 * smooth(0.03, 0.12, day) * (1 - smooth(0.16, 0.3, day));
/** how much of the blue the sand takes on, 0..1: sand is a mirror for whatever is above it */
export const chill = (day: number): number => 0.35 * smooth(0.03, 0.12, day) + 0.65 * smooth(0.1, 0.28, day) - smooth(0.76, 0.93, day);
