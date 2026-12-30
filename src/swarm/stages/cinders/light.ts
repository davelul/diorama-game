/**
 * The night after the fire: a smoky rose dusk, plum, a moon that shows the ash its blue, the darkest hour when only the melt and the lamps answer, a cold grey-violet hour, and a rose dawn on wet-looking stone.
 * The rock stays blue at every hour and the melt stays orange; no key light is ever red, or danger would drown in it.
 */
import type { AtmoKey } from '@/levels/types';
const key = (t: number, o: Partial<Omit<AtmoKey, 'fog' | 'grade'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] }): AtmoKey => ({
  t, sunAz: 52, sunEl: 46, sunColor: '#ccc8ee', sunI: 1.95, skyTop: '#2a2a5e', skyMid: '#52528c', skyLow: '#8a6080', skyI: 1.2, bounce: '#5c4660', exposure: 1.18, night: 1, clouds: 0, back: { top: '#110e1c', low: '#33202a' }, ...o,
  fog: { color: '#9c9cd4', density: 0.0045, y: -1, h: 5, g: 0.55, rays: 1.0, noise: 0.7, ...o.fog }, grade: { sat: 1.02, contrast: 1.0, tint: '#f8f8ff', vignette: 0.36, bloom: 1.35, ...o.grade },
});
export const NIGHT: AtmoKey[] = [
  key(0, { sunAz: -66, sunEl: 24, sunColor: '#ffb394', sunI: 4.7, skyTop: '#4a50b0', skyMid: '#8a80c8', skyLow: '#ffae9a', skyI: 1.12, bounce: '#84606c', exposure: 1.02, night: 0.3, fog: { color: '#f4c4c0', density: 0.004 }, back: { top: '#2a2030', low: '#6a4048' } }),
  key(0.13, { sunAz: -50, sunEl: 32, sunColor: '#e0a0c4', sunI: 2.1, skyTop: '#3c3a98', skyMid: '#7064b4', skyLow: '#d8849a', skyI: 1.32, bounce: '#6c4a68', exposure: 1.16, night: 0.8, fog: { color: '#b898d0' } }),
  key(0.3, { sunAz: -34, sunEl: 44 }),
  key(0.5, { sunAz: -26, sunEl: 50, sunColor: '#c2c2ec', sunI: 2.0, skyTop: '#242654', skyMid: '#50508a', skyLow: '#785880', skyI: 1.25, exposure: 1.24, fog: { color: '#908cc4' }, grade: { vignette: 0.42, bloom: 1.5 } }),
  key(0.76, { sunAz: -36, sunEl: 44, sunColor: '#c8d0f0', sunI: 1.95, skyTop: '#2a3470', skyMid: '#55629c', skyLow: '#8c7098' }),
  key(0.9, { sunAz: -54, sunEl: 30, sunColor: '#f0b4c4', sunI: 2.9, skyTop: '#4652a8', skyMid: '#8a80c4', skyLow: '#f0a0a8', exposure: 1.1, night: 0.62, fog: { color: '#d4a8c8' }, back: { top: '#2a2438', low: '#6c4a58' } }),
  key(1, { sunAz: -68, sunEl: 24, sunColor: '#ffd0b4', sunI: 4.7, skyTop: '#5076c4', skyMid: '#b8aedc', skyLow: '#ffc8b4', skyI: 1.1, bounce: '#8c7480', exposure: 1.0, night: 0.12, fog: { color: '#ffe0d8', density: 0.004 }, back: { top: '#4a4058', low: '#a07478' } }),
];
