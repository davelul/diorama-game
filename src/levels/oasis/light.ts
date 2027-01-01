/** A day in the desert, and what a sandstorm does to it. */
import * as THREE from 'three';
import type { AtmoKey } from '../types';
import type { Engine } from '@/render/engine';
import { PRESET, atmo } from '@/render/presets';
import { U } from '@/render/shared';
import { lerp, smooth } from '@/core/math';

const D = PRESET.desert, BACK = { top: '#241a15', low: '#4a3527' };
export const HOURS: AtmoKey[] = [
  // rose dawn: the sun just clears the dunes on the right, everything else is still blue
  atmo(D, 0, { sunAz: 80, sunEl: 18.5, sunColor: '#ffdcd2', sunI: 4.5, skyTop: '#3358c4', skyMid: '#a09cec', skyLow: '#ffc6c0', skyI: 1.3, bounce: '#7d6a74', exposure: 1.0, fog: { color: '#ffe6e2', density: 0.0025, y: 0, h: 3.4, g: 0.7, rays: 1.4, noise: 0.8 }, grade: { sat: 1.04, contrast: 1.0, tint: '#fff8f5', vignette: 0.33, bloom: 1.1 }, back: BACK }),
  // white noon: short shadows with hard edges
  atmo(D, 0.2, { sunAz: 62, sunEl: 38, sunColor: '#fff6e6', sunI: 4.9, skyTop: '#175cd8', skyMid: '#4ea4f6', skyLow: '#aedaf6', skyI: 1.12, bounce: '#8c7a68', exposure: 0.84, fog: { color: '#fff0d8', density: 0.0012, y: 0, h: 5, noise: 0.5 }, grade: { sat: 1.03, contrast: 1.02, tint: '#fffdf6', vignette: 0.28, bloom: 0.95 }, back: BACK }),
  // copper: long light from the left
  atmo(D, 0.42, { sunAz: -64, sunEl: 21, sunColor: '#ffd6aa', sunI: 5.3, skyTop: '#2450cc', skyMid: '#6f86ea', skyLow: '#e6b4d8', skyI: 1.32, bounce: '#77655c', exposure: 0.88, fog: { color: '#f4e0e6', density: 0.0017, y: 0, h: 4.5, g: 0.72, rays: 1.5, noise: 0.7 }, grade: { sat: 1.1, contrast: 1.06, tint: '#fffcf8', vignette: 0.33, bloom: 1.05 }, back: BACK }),
  // the last ten minutes
  atmo(D, 0.52, { sunAz: -84, sunEl: 15.5, sunColor: '#ffc896', sunI: 5.0, skyTop: '#2a3cb8', skyMid: '#6a62dc', skyLow: '#f096b4', skyI: 1.42, bounce: '#5f5468', exposure: 0.95, night: 0.18, fog: { color: '#ffdccc', density: 0.002, y: 0, h: 4, g: 0.75, rays: 1.6, noise: 0.8 }, grade: { sat: 1.1, contrast: 1.06, tint: '#fffaf6', vignette: 0.36, bloom: 1.2 }, back: { top: '#1a1414', low: '#37291f' } }),
  // the sun is gone, the sand has not noticed
  atmo(PRESET.blue, 0.61, { sunAz: -104, sunEl: 17, sunColor: '#f4b4a8', sunI: 1.7, skyTop: '#2742a8', skyMid: '#7276dc', skyLow: '#e89ab2', skyI: 1.5, bounce: '#6a5672', exposure: 1.2, night: 0.72, fog: { color: '#b8b2ea', density: 0.0025, y: 0, h: 4, noise: 0.7 }, grade: { sat: 1.05, contrast: 0.99, tint: '#faf8ff', bloom: 1.45 } }),
  atmo(PRESET.moonlit, 0.71, { sunAz: 52, sunEl: 40, sunColor: '#b0c6ff', sunI: 2.1, skyTop: '#0a1758', skyMid: '#22368c', skyLow: '#463f98', skyI: 1.0, bounce: '#2c3354', exposure: 1.1, fog: { color: '#a4b6ea', density: 0.002, y: 0, h: 4, noise: 0.7 } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 34, sunEl: 48, sunColor: '#b0c6ff', sunI: 2.1, skyTop: '#0c1b5e', skyMid: '#283c94', skyLow: '#544a9e', skyI: 1.05, bounce: '#323755', exposure: 1.12, fog: { color: '#a8b8ea', density: 0.002, y: 0, h: 4, noise: 0.7 } }),
  // victory: rose from the left this time would be a lie; the sun comes back over the dunes
  atmo(PRESET.dawn, 1, { sunAz: 80, sunEl: 18, sunColor: '#ffc3a2', sunI: 4.9, skyTop: '#4a6cba', skyMid: '#c0b0d8', skyLow: '#ffceae', bounce: '#94694f', fog: { color: '#ffe6da', density: 0.005, y: 0, h: 3.4 }, back: BACK }),
];
/** how strongly the sand gives back the heat of the day, 0..1 */
export const ember = (day: number, night: number): number => 0.62 * smooth(0.46, 0.60, day) * (1 - smooth(0.62, 0.74, day)) + 0.012 * night;

const C = (s: string): THREE.Color => new THREE.Color(s);
const S = { sun: C('#ffc67a'), top: C('#3f4f96'), mid: C('#7f86bc'), low: C('#f0bb7c'), bounce: C('#9a744c'), fog: C('#f0c084'), tint: C('#fff6e8'), backTop: C('#2a1a10'), backLow: C('#5a3a20'), moon: C('#d8c0a4') };
/**
 * Amber light and cool blue shade, the sky dark above and burning at the edge. No veil: the storm is in the sky, in the light and on the ground, never between the player and the road (fog stays as thin as on a clear day).
 * Runs after engine.setDay(), so it only ever bends the hour it is given and lets go by itself.
 */
export function storm(e: Engine, k: number): void {
  if (k <= 0.001) return; const a = e.air, n = a.night, dim = 1 - 0.72 * n, c = k * 0.9;
  a.sunColor.lerp(n > 0.5 ? S.moon : S.sun, c); a.sunI *= lerp(1, 0.80 + 0.14 * n, k); a.skyI = lerp(a.skyI, 1.12 * dim + 0.25 * n, c);
  a.skyTop.lerp(S.top, c * dim); a.skyMid.lerp(S.mid, c * dim); a.skyLow.lerp(S.low, c * (1 - 0.5 * n)); a.bounce.lerp(S.bounce, c * dim);
  a.fogColor.lerp(S.fog, c); a.fogDensity = lerp(a.fogDensity, 0.0032, k); a.fogH = lerp(a.fogH, 9, k); a.fogNoise = lerp(a.fogNoise, 1, k); a.rays = lerp(a.rays, 1.2, k); a.fogG = lerp(a.fogG, 0.5, k);
  a.exposure *= lerp(1, 1.01, k); a.tint.lerp(S.tint, c); a.bloom = lerp(a.bloom, 1.2, k); a.vignette = lerp(a.vignette, 0.42, k); a.contrast = lerp(a.contrast, 1.03, k); a.backTop.lerp(S.backTop, c * dim); a.backLow.lerp(S.backLow, c * dim);
  a.night = Math.max(n, 0.34 * k); e.night = a.night; a.clouds = lerp(a.clouds, 0.3, k);                                      // people light their lamps
  U.uSunColor.value.copy(a.sunColor).multiplyScalar(a.sunI); U.uNight.value = a.night; U.uCloud.value = a.clouds; U.uSunSoft.value = 0.042 + 0.05 * a.clouds + 0.03 * n + 0.02 * k;
  U.uSkyTop.value.copy(a.skyTop).multiplyScalar(a.skyI); U.uSkyMid.value.copy(a.skyMid).multiplyScalar(a.skyI); U.uSkyLow.value.copy(a.skyLow).multiplyScalar(a.skyI); e.sun.color.copy(a.sunColor); e.sun.intensity = a.sunI;
}
