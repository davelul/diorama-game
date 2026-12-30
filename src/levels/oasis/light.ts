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
  atmo(D, 0, { sunAz: 80, sunEl: 18.5, sunColor: '#ffdcd2', sunI: 4.5, skyTop: '#3c62b8', skyMid: '#a7a6e0', skyLow: '#ffd0cc', skyI: 1.3, bounce: '#7d6a74', exposure: 1.0, fog: { color: '#ffe6e2', density: 0.009, y: 0, h: 3.4, g: 0.7, rays: 1.4, noise: 0.8 }, grade: { sat: 1.04, contrast: 1.0, tint: '#fff8f5', vignette: 0.33, bloom: 1.1 }, back: BACK }),
  // white noon: short shadows with hard edges
  atmo(D, 0.2, { sunAz: 60, sunEl: 45, sunColor: '#fff6e6', sunI: 4.9, skyTop: '#2668cc', skyMid: '#8fc0ee', skyLow: '#e8e6de', skyI: 1.12, bounce: '#8c7a68', exposure: 0.84, fog: { color: '#fff0d8', density: 0.0045, y: 0, h: 6, noise: 0.5 }, grade: { sat: 1.03, contrast: 1.02, tint: '#fffdf6', vignette: 0.28, bloom: 0.95 }, back: BACK }),
  // copper: long light from the left
  atmo(D, 0.42, { sunAz: -64, sunEl: 21, sunColor: '#ffd6aa', sunI: 5.3, skyTop: '#2a5cc4', skyMid: '#7d9fe4', skyLow: '#f4d2b4', skyI: 1.3, bounce: '#77655c', exposure: 0.93, fog: { color: '#fff0de', density: 0.006, y: 0, h: 4.5, g: 0.72, rays: 1.5, noise: 0.7 }, grade: { sat: 1.03, contrast: 1.02, tint: '#fffcf8', vignette: 0.33, bloom: 1.15 }, back: BACK }),
  // the last ten minutes
  atmo(D, 0.52, { sunAz: -84, sunEl: 15.5, sunColor: '#ffc896', sunI: 5.0, skyTop: '#2a4aaa', skyMid: '#7480da', skyLow: '#eeaaa0', skyI: 1.42, bounce: '#5f5468', exposure: 1.02, night: 0.18, fog: { color: '#ffdccc', density: 0.0075, y: 0, h: 4, g: 0.75, rays: 1.6, noise: 0.8 }, grade: { sat: 1.03, contrast: 1.02, tint: '#fffaf6', vignette: 0.36, bloom: 1.3 }, back: { top: '#1a1414', low: '#37291f' } }),
  // the sun is gone, the sand has not noticed
  atmo(PRESET.blue, 0.61, { sunAz: -104, sunEl: 15, sunColor: '#f0a8a4', sunI: 1.25, skyTop: '#28469e', skyMid: '#5c78d2', skyLow: '#c08cae', skyI: 1.35, bounce: '#54426a', exposure: 1.18, night: 0.72, fog: { color: '#b8b2ea', density: 0.008, y: 0, h: 4, noise: 0.7 }, grade: { sat: 1.05, contrast: 0.99, tint: '#faf8ff', bloom: 1.45 } }),
  atmo(PRESET.moonlit, 0.71, { sunAz: 52, sunEl: 40, sunColor: '#aec4ff', sunI: 1.75, skyTop: '#13265e', skyMid: '#33508f', skyLow: '#66749f', skyI: 1.1, bounce: '#3b3d58', exposure: 1.22, fog: { color: '#a4b6ea', density: 0.0055, y: 0, h: 4, noise: 0.7 } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 34, sunEl: 48, sunColor: '#b2c6ff', sunI: 1.75, skyTop: '#152a64', skyMid: '#3a5698', skyLow: '#7a7aa4', skyI: 1.12, bounce: '#403f58', exposure: 1.22, fog: { color: '#a8b8ea', density: 0.0055, y: 0, h: 4, noise: 0.7 } }),
  // victory: rose from the left this time would be a lie; the sun comes back over the dunes
  atmo(PRESET.dawn, 1, { sunAz: 80, sunEl: 18, sunColor: '#ffc3a2', sunI: 4.9, skyTop: '#4a6cba', skyMid: '#c0b0d8', skyLow: '#ffceae', bounce: '#94694f', fog: { color: '#ffe6da', density: 0.009, y: 0, h: 3.4 }, back: BACK }),
];
/** how strongly the sand gives back the heat of the day, 0..1 */
export const ember = (day: number, night: number): number => 0.62 * smooth(0.46, 0.60, day) * (1 - smooth(0.62, 0.74, day)) + 0.06 * night;

const C = (s: string): THREE.Color => new THREE.Color(s);
const S = { sun: C('#ffa35c'), top: C('#86604a'), mid: C('#d29a64'), low: C('#eeb679'), bounce: C('#a0622f'), fog: C('#e99c58'), tint: C('#fff1e0'), backTop: C('#2a1a10'), backLow: C('#5a3a20'), moon: C('#c79a86') };
/** Turn the whole scene copper. Runs after engine.setDay(), so it only ever bends the hour it is given and lets go by itself. */
export function storm(e: Engine, k: number): void {
  if (k <= 0.001) return; const a = e.air, n = a.night, dim = 1 - 0.72 * n, c = k * 0.94;
  a.sunColor.lerp(n > 0.5 ? S.moon : S.sun, c); a.sunI *= lerp(1, 0.44 + 0.26 * n, k); a.skyI = lerp(a.skyI, 1.12 * dim + 0.25 * n, c);
  a.skyTop.lerp(S.top, c); a.skyMid.lerp(S.mid, c); a.skyLow.lerp(S.low, c); a.bounce.lerp(S.bounce, c * dim);
  a.fogColor.lerp(S.fog, c); a.fogDensity = lerp(a.fogDensity, 0.026 - 0.008 * n, k); a.fogH = lerp(a.fogH, 9, k); a.fogNoise = lerp(a.fogNoise, 1, k); a.rays = lerp(a.rays, 1.9, k); a.fogG = lerp(a.fogG, 0.5, k);
  a.exposure *= lerp(1, 1.24, k); a.tint.lerp(S.tint, c); a.bloom = lerp(a.bloom, 1.4, k); a.vignette = lerp(a.vignette, 0.46, k); a.contrast = lerp(a.contrast, 0.98, k); a.backTop.lerp(S.backTop, c * dim); a.backLow.lerp(S.backLow, c * dim);
  a.night = Math.max(n, 0.42 * k); e.night = a.night; a.clouds = lerp(a.clouds, 0.55, k);                                      // people light their lamps
  U.uSunColor.value.copy(a.sunColor).multiplyScalar(a.sunI); U.uNight.value = a.night; U.uCloud.value = a.clouds; U.uSunSoft.value = 0.042 + 0.05 * a.clouds + 0.03 * n + 0.05 * k;
  U.uSkyTop.value.copy(a.skyTop).multiplyScalar(a.skyI); U.uSkyMid.value.copy(a.skyMid).multiplyScalar(a.skyI); U.uSkyLow.value.copy(a.skyLow).multiplyScalar(a.skyI); e.sun.color.copy(a.sunColor); e.sun.intensity = a.sunI;
}
