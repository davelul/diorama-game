/** One night under the roof. All light comes in by one round window, or from things that are switched on when nobody looks. */
import type { AtmoKey } from '@/levels/types';
import { PRESET, atmo } from '@/render/presets';
import { lerp, smooth } from '@/core/math';

const M = PRESET.moonlit, BACK = { top: '#141026', low: '#1c1830' };
export const NIGHT: AtmoKey[] = [
  // the last sun finds the window: orange, dust, the smell of warm wood
  atmo(PRESET.golden, 0, { sunAz: -148, sunEl: 40, sunColor: '#ffbe88', sunI: 3.9, skyTop: '#5a54a0', skyMid: '#a08cc0', skyLow: '#e8b0a0', skyI: 1.35, bounce: '#8a6458', exposure: 1.04, night: 0.4, clouds: 0, fog: { color: '#f0c0a8', density: 0.0016, y: 0, h: 14, noise: 0.4 }, grade: { sat: 1.04, contrast: 1.02, tint: '#fffaf4', vignette: 0.42, bloom: 1.15 }, back: BACK }),
  // lamps
  atmo(PRESET.blue, 0.14, { sunAz: -152, sunEl: 44, sunColor: '#e4a8b0', sunI: 2.1, skyTop: '#4450a4', skyMid: '#7c7cc8', skyLow: '#c49cb4', skyI: 1.45, bounce: '#6a5270', exposure: 1.2, night: 0.85, clouds: 0, fog: { color: '#a898d0', density: 0.0018, y: 0, h: 14, noise: 0.4 }, grade: { sat: 1.04, contrast: 1.0, tint: '#fcf8ff', vignette: 0.42, bloom: 1.25 }, back: BACK }),
  atmo(PRESET.blue, 0.3, { sunAz: -160, sunEl: 48, sunColor: '#a8b0f0', sunI: 1.9, skyTop: '#2c4694', skyMid: '#5870bc', skyLow: '#9088b8', skyI: 1.38, bounce: '#54486e', exposure: 1.24, night: 1, clouds: 0, fog: { color: '#8c98d8', density: 0.0018, y: 0, h: 14, noise: 0.4 }, back: BACK }),
  // the moon stands in the window
  atmo(M, 0.5, { sunAz: 178, sunEl: 52, sunColor: '#b0c8ff', sunI: 2.05, skyTop: '#22408a', skyMid: '#4a68b4', skyLow: '#7480b4', skyI: 1.26, bounce: '#443e68', exposure: 1.26, night: 1, clouds: 0, fog: { color: '#88a0e4', density: 0.0018, y: 0, h: 14, noise: 0.4 }, back: BACK }),
  atmo(M, 0.74, { sunAz: 164, sunEl: 48, sunColor: '#b4d0f8', sunI: 1.6, skyTop: '#2a5096', skyMid: '#5a84c0', skyLow: '#94a0c4', skyI: 1.14, bounce: '#504c74', exposure: 1.26, night: 0.95, clouds: 0, fog: { color: '#98b4e4', density: 0.0018, y: 0, h: 14, noise: 0.4 }, back: BACK }),
  // grey, then rose
  atmo(PRESET.dawn, 0.89, { sunAz: 154, sunEl: 36, sunColor: '#f4b0b4', sunI: 2.9, skyTop: '#4a68b0', skyMid: '#98a0d4', skyLow: '#ecb8b8', skyI: 1.4, bounce: '#786478', exposure: 1.16, night: 0.5, clouds: 0, fog: { color: '#e4c4d4', density: 0.0018, y: 0, h: 14, noise: 0.4 }, back: BACK }),
  // morning, straight in: bars of gold across the floor
  atmo(PRESET.dawn, 1, { sunAz: 148, sunEl: 34, sunColor: '#ffd2a0', sunI: 4.8, skyTop: '#5478b8', skyMid: '#aeb4dc', skyLow: '#ffd4b8', skyI: 1.22, bounce: '#96765e', exposure: 1.0, night: 0.05, clouds: 0, fog: { color: '#ffe4cc', density: 0.0018, y: 0, h: 14, noise: 0.4 }, back: { top: '#2a2030', low: '#3a2c38' } }),
];
export const WINDOW = { x: 0, y: 29, z: -59.4, r: 8 };
/** where the light of the window lies on the floor: middle x, z; and what colour and how strong it is */
export function patch(day: number): { x: number; z: number; r: number; g: number; b: number; k: number } {
  const night = smooth(0.12, 0.3, day) * (1 - smooth(0.8, 0.94, day)), dusk = 1 - smooth(0.04, 0.16, day), dawn = smooth(0.86, 0.98, day), t = smooth(0.2, 0.8, day);
  const x = lerp(lerp(-7, 7, t), dusk > 0 ? lerp(-7, 9, dusk) : -10, dusk > 0 ? dusk : dawn), z = lerp(-37, dusk > 0 ? -28 : -26, Math.max(dusk, dawn)); const w = dusk + dawn, k = 0.12 + 1.0 * night + 0.72 * dusk + 1.25 * dawn;
  return { x, z, r: lerp(0.62, 1.0, w), g: lerp(0.80, dawn > dusk ? 0.80 : 0.72, w), b: lerp(1.25, dawn > dusk ? 0.52 : 0.46, w), k };
}
