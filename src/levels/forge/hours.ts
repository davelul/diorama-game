/** The hours of a place without a sun: the heat of the forge, and one opening the moon has found. */
import type { AtmoKey } from '../types';
import { lerp } from '@/core/math';

const cave = (t: number, o: Partial<Omit<AtmoKey, 'fog' | 'grade'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] }): AtmoKey => ({
  t, sunAz: 206, sunEl: 29, sunColor: '#b4cbfa', sunI: 2.9, skyTop: '#5a6684', skyMid: '#757480', skyLow: '#8f6a58', skyI: 1.6, bounce: '#8f5638', exposure: 1.5, night: 0.8, back: { top: '#0c0a0d', low: '#241612' }, ...o,
  fog: { color: '#d8d2d2', density: 0.0055, y: -1, h: 5, g: 0.55, rays: 2.0, noise: 0.85, ...o.fog }, grade: { sat: 1.04, contrast: 1.0, tint: '#fdf8fb', lift: '#040206', vignette: 0.42, bloom: 1.5, ...o.grade },
});
/** embers → roaring → white-hot → cooling, moon → the small hours → dawn in the opening */
export const ATMOSPHERE: AtmoKey[] = [
  cave(0, {}),
  cave(0.25, { sunI: 2.7 }),
  cave(0.5, { sunI: 2.5, skyLow: '#9a6448', skyI: 1.65, exposure: 1.45 }),
  cave(0.72, { sunI: 3.6, exposure: 1.4 }),
  cave(0.9, { sunI: 4.4, exposure: 1.4, skyTop: '#2a3a6a', skyMid: '#3a4672' }),
  cave(1, { sunColor: '#ffd0b0', sunI: 4.6, skyTop: '#5a6a98', skyMid: '#a48a98', skyLow: '#b08070' }),
];
const HEAT: [number, number][] = [[0, 0.15], [0.25, 0.6], [0.5, 1], [0.72, 0.55], [0.9, 0.2], [1, 0.35]];
/** 0 embers … 1 white-hot */
export function heatAt(day: number): number { let i = 0; while (i < HEAT.length - 2 && HEAT[i + 1][0] < day) i++; const [a, u] = HEAT[i], [b, v] = HEAT[i + 1], k = Math.max(0, Math.min(1, (day - a) / (b - a))); return lerp(u, v, k * k * (3 - 2 * k)); }
