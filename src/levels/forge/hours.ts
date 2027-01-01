/**
 * The hours over a mountain that burns: smoke in the air from morning on, so the light is never quite white, and a red edge under the clouds all night.
 * Rock stays violet, the melt stays orange, the road stays the lightest thing on the ground at every hour.
 */
import type { AtmoKey } from '../types';
import { lerp } from '@/core/math';

const cave = (t: number, o: Partial<Omit<AtmoKey, 'fog' | 'grade'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] }): AtmoKey => ({
  t, sunAz: -46, sunEl: 44, sunColor: '#fff0da', sunI: 4.4, skyTop: '#5a5a9c', skyMid: '#b08aa4', skyLow: '#ffc09a', skyI: 1.05, clouds: 0.3, bounce: '#a8623e', exposure: 1.0, night: 0.15, back: { top: '#14101a', low: '#3a2428' }, ...o,
  fog: { color: '#ead8dc', density: 0.0035, y: -1, h: 5, g: 0.55, rays: 1.2, noise: 0.7, ...o.fog }, grade: { sat: 1.04, contrast: 1.0, tint: '#fffaf6', vignette: 0.36, bloom: 1.2, ...o.grade },
});
/** a cool morning over embers → noon and a roaring fire → the golden hour, white-hot → plum dusk → the moon and a red glow → rose dawn */
export const ATMOSPHERE: AtmoKey[] = [
  cave(0, {}),
  cave(0.2, { sunAz: -36, sunEl: 54, sunColor: '#fff2dc', sunI: 4.6 }),
  cave(0.42, { sunAz: -62, sunEl: 25, sunColor: '#ffbc84', sunI: 6.0, skyTop: '#4a3f8c', skyMid: '#b06a90', skyLow: '#ffa070', skyI: 1.2, night: 0.35, fog: { color: '#ffdcc8' } }),
  cave(0.55, { sunAz: -78, sunEl: 19, sunColor: '#ff9c8c', sunI: 2.0, skyTop: '#2c2870', skyMid: '#7c4a8c', skyLow: '#ec6a5c', skyI: 1.45, exposure: 1.1, night: 0.8, fog: { color: '#c8a0d0', density: 0.005 }, grade: { bloom: 1.4 } }),
  cave(0.68, { sunAz: 52, sunEl: 46, sunColor: '#aac2ff', sunI: 1.9, skyTop: '#1c2260', skyMid: '#4a3f88', skyLow: '#b0506c', skyI: 1.3, bounce: '#7a4648', exposure: 1.2, night: 1, fog: { color: '#a0a8e0', density: 0.005 }, grade: { bloom: 1.6, vignette: 0.42 } }),
  cave(0.9, { sunAz: 60, sunEl: 42, sunColor: '#aac2ff', sunI: 1.8, skyTop: '#1c2260', skyMid: '#4a3f88', skyLow: '#b0506c', skyI: 1.3, bounce: '#6a4250', exposure: 1.2, night: 1, fog: { color: '#a0a8e0', density: 0.005 }, grade: { bloom: 1.6, vignette: 0.42 } }),
  cave(1, { sunAz: 66, sunEl: 24, sunColor: '#ffc8ae', sunI: 4.8, skyTop: '#5a5aa4', skyMid: '#c08eae', skyLow: '#ffb890', night: 0.15, fog: { color: '#ffe6de' } }),
];
const HEAT: [number, number][] = [[0, 0.2], [0.2, 0.6], [0.45, 1], [0.7, 0.75], [0.9, 0.45], [1, 0.3]];
/** 0 embers … 1 white-hot */
export function heatAt(day: number): number { let i = 0; while (i < HEAT.length - 2 && HEAT[i + 1][0] < day) i++; const [a, u] = HEAT[i], [b, v] = HEAT[i + 1], k = Math.max(0, Math.min(1, (day - a) / (b - a))); return lerp(u, v, k * k * (3 - 2 * k)); }
