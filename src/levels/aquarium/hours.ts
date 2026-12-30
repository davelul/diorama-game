/**
 * The hours of a tank by a window. `fog.color` is the colour of the water itself: luminous turquoise by day, jade under a low sun, plum at dusk, clear deep blue at night with the coral switched on.
 */
import type { AtmoKey } from '../types';

type K = Partial<Omit<AtmoKey, 'fog' | 'grade' | 't'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] };
const key = (t: number, water: string, o: K): AtmoKey => ({
  t, sunAz: 28, sunEl: 62, sunColor: '#fff4dc', sunI: 4.8, skyTop: '#5cc6dc', skyMid: '#7fd8dc', skyLow: '#a6e6dc', skyI: 1.0, bounce: '#e0b48c', exposure: 1.04, night: 0, clouds: 0, back: { top: '#3f7f96', low: '#7fb4b0' }, ...o,
  fog: { density: 0.0004, y: 4, h: 14, g: 0.6, rays: 0, noise: 0, ...o.fog, color: water }, grade: { sat: 1.05, contrast: 1.0, tint: '#ffffff', lift: '#00060a', vignette: 0.22, bloom: 0.8, ...o.grade },
});
const night: K = { sunAz: 30, sunEl: 58, sunColor: '#a8c8ff', sunI: 1.9, skyTop: '#2456b0', skyMid: '#2a62b4', skyLow: '#3a78b8', skyI: 1.3, bounce: '#2c5a80', exposure: 1.22, night: 1, back: { top: '#0c1430', low: '#22304e' }, grade: { sat: 1.06, contrast: 1.0, lift: '#02040a', vignette: 0.30, bloom: 1.3 } };
export const ATMOSPHERE: AtmoKey[] = [
  key(0, '#4fd2c6', { sunAz: 42, sunEl: 46, sunColor: '#ffeab8', sunI: 4.6, skyTop: '#58c2d8', skyLow: '#c2ecd2' }),                                                       // morning: fresh, a little green, long nets of light
  key(0.2, '#43c4cc', { sunEl: 64, sunColor: '#fff8e8', sunI: 4.9 }),                                                                                                          // noon: white-gold on turquoise
  key(0.40, '#48c8b8', { sunAz: -40, sunEl: 44, sunColor: '#ffe2a0', sunI: 5.2, skyTop: '#54b4cc', skyMid: '#7cccc4', skyLow: '#f0dca0', back: { top: '#4f7f8a', low: '#c0b088' } }),    // late: jade water, honey sand
  key(0.54, '#4aa4b8', { sunAz: -64, sunEl: 28, sunColor: '#ffb066', sunI: 5.0, skyTop: '#4a86c4', skyMid: '#7f9ac4', skyLow: '#f2b48c', bounce: '#c08a78', night: 0.15, back: { top: '#4f5a8a', low: '#d08a78' }, grade: { bloom: 1.0 } }),     // golden hour through the side pane
  key(0.62, '#6a78c8', { sunAz: -40, sunEl: 36, sunColor: '#e8a4d0', sunI: 3.0, skyTop: '#3f52a8', skyMid: '#6a64b4', skyLow: '#c284b4', skyI: 1.15, bounce: '#7a5a8a', exposure: 1.14, night: 0.62, back: { top: '#2c2c60', low: '#7a5088' }, grade: { lift: '#04020c', bloom: 1.1 } }),   // plum, and the first coral already on
  key(0.70, '#2f7ad0', night), key(0.90, '#2f7ad0', { ...night, sunAz: 22, sunEl: 60 }),
  key(1, '#5cc4c4', { sunAz: 62, sunEl: 30, sunColor: '#ffc8a0', sunI: 4.4, skyTop: '#62a8d0', skyMid: '#98c4d0', skyLow: '#ffd0b0', night: 0.08, back: { top: '#5a7aa0', low: '#d8a898' } }),       // somebody opens the curtains
];
