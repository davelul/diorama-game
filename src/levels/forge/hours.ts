/**
 * The hours of a mountain that has been sawn open: daylight falls in where the front is missing, and the forge answers it with its own heat.
 * Rock stays blue, the melt stays orange, the road stays the lightest thing on the ground at every hour.
 */
import type { AtmoKey } from '../types';
import { lerp } from '@/core/math';

const cave = (t: number, o: Partial<Omit<AtmoKey, 'fog' | 'grade'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] }): AtmoKey => ({
  t, sunAz: -46, sunEl: 44, sunColor: '#fff0da', sunI: 4.4, skyTop: '#4668b8', skyMid: '#8fa4d8', skyLow: '#d8c4c4', skyI: 0.98, bounce: '#a8623e', exposure: 1.0, night: 0.15, back: { top: '#14101a', low: '#3a2428' }, ...o,
  fog: { color: '#e2e2ee', density: 0.0035, y: -1, h: 5, g: 0.55, rays: 1.2, noise: 0.7, ...o.fog }, grade: { sat: 1.04, contrast: 1.0, tint: '#fffaf6', vignette: 0.36, bloom: 1.2, ...o.grade },
});
/** a cool morning over embers → noon and a roaring fire → the golden hour, white-hot → plum dusk → the moon and a red glow → rose dawn */
export const ATMOSPHERE: AtmoKey[] = [
  cave(0, {}),
  cave(0.2, { sunAz: -36, sunEl: 54, sunColor: '#fff2dc', sunI: 4.5, skyTop: '#4070c0', skyMid: '#90aee0' }),
  cave(0.42, { sunAz: -62, sunEl: 25, sunColor: '#ffbc84', sunI: 6.0, skyTop: '#4a50b4', skyMid: '#8f86d2', skyLow: '#ffb898', skyI: 1.15, night: 0.35, fog: { color: '#ffdcc8' } }),
  cave(0.55, { sunAz: -78, sunEl: 19, sunColor: '#ff9c8c', sunI: 2.0, skyTop: '#3f369a', skyMid: '#7a68c0', skyLow: '#ee8f86', skyI: 1.4, exposure: 1.1, night: 0.8, fog: { color: '#c8a0d0', density: 0.005 }, grade: { bloom: 1.4 } }),
  cave(0.68, { sunAz: 52, sunEl: 46, sunColor: '#aac2ff', sunI: 1.9, skyTop: '#1c2a6c', skyMid: '#3f569c', skyLow: '#9a6a8c', skyI: 1.25, bounce: '#7a4648', exposure: 1.2, night: 1, fog: { color: '#a0a8e0', density: 0.005 }, grade: { bloom: 1.6, vignette: 0.42 } }),
  cave(0.9, { sunAz: 60, sunEl: 42, sunColor: '#aac2ff', sunI: 1.8, skyTop: '#1a2866', skyMid: '#3c5296', skyLow: '#8a6694', skyI: 1.25, bounce: '#6a4250', exposure: 1.2, night: 1, fog: { color: '#a0a8e0', density: 0.005 }, grade: { bloom: 1.6, vignette: 0.42 } }),
  cave(1, { sunAz: 66, sunEl: 24, sunColor: '#ffc8ae', sunI: 4.8, skyTop: '#4f76c6', skyMid: '#c4aed8', skyLow: '#ffc8b0', night: 0.15, fog: { color: '#ffe6de' } }),
];
const HEAT: [number, number][] = [[0, 0.2], [0.2, 0.6], [0.45, 1], [0.7, 0.75], [0.9, 0.45], [1, 0.3]];
/** 0 embers … 1 white-hot */
export function heatAt(day: number): number { let i = 0; while (i < HEAT.length - 2 && HEAT[i + 1][0] < day) i++; const [a, u] = HEAT[i], [b, v] = HEAT[i + 1], k = Math.max(0, Math.min(1, (day - a) / (b - a))); return lerp(u, v, k * k * (3 - 2 * k)); }
