/** The hours of a tank in a north-facing room: hood lamp, noon, sunset through the glass, and the night the coral has been waiting for. */
import type { AtmoKey } from '../types';

type K = Partial<Omit<AtmoKey, 'fog' | 'grade' | 't'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] };
const key = (t: number, o: K): AtmoKey => ({
  t, sunAz: 28, sunEl: 62, sunColor: '#d6fff0', sunI: 4.2, skyTop: '#58c6d4', skyMid: '#3a9fb8', skyLow: '#2a6f8c', skyI: 1.0, bounce: '#8a8a6a', exposure: 1.0, night: 0, clouds: 0, back: { top: '#17130f', low: '#33271d' }, ...o,
  fog: { color: '#78d4dc', density: 0.0012, y: 4, h: 14, g: 0.6, rays: 1, noise: 0.4, ...o.fog }, grade: { sat: 1.05, contrast: 1.0, tint: '#fbfffb', lift: '#000304', vignette: 0.36, bloom: 1.1, ...o.grade },
});
export const ATMOSPHERE: AtmoKey[] = [
  key(0, { sunAz: 40, sunEl: 56, sunColor: '#fff0c4', sunI: 3.8, skyTop: '#5fbfc6', skyMid: '#3c98a8', skyLow: '#46788a', skyI: 0.95, fog: { color: '#a2e6d8' } }),                                       // the hood lamp comes on
  key(0.2, { sunEl: 66, sunColor: '#e8fff4', sunI: 5.0, fog: { rays: 1.4 } }),                                                                                                                            // noon: shafts
  key(0.42, { sunAz: -44, sunEl: 44, sunColor: '#ffe9a8', sunI: 4.8, skyTop: '#4fb6c0', skyMid: '#338f9f', skyLow: '#4f7d80', fog: { color: '#a6e4cc', rays: 1.3 } }),                                     // late, green-gold
  key(0.56, { sunAz: -74, sunEl: 27, sunColor: '#ffa468', sunI: 5.0, skyTop: '#3f7cc0', skyMid: '#3a6cae', skyLow: '#6a5f96', skyI: 0.95, bounce: '#7a5a5c', night: 0.25, fog: { color: '#8fb0d8', rays: 1.2 }, grade: { tint: '#fff8f4', bloom: 1.3 } }), // sunset comes in through the side
  key(0.7, { sunAz: 34, sunEl: 58, sunColor: '#8fb4ff', sunI: 1.9, skyTop: '#1c4a9c', skyMid: '#1d3c86', skyLow: '#233a78', skyI: 1.0, bounce: '#24406a', exposure: 1.25, night: 1, back: { top: '#0a0a0e', low: '#1c1714' }, fog: { color: '#7fb0ea', rays: 1.6 }, grade: { sat: 1.06, tint: '#f4f8ff', lift: '#010208', bloom: 1.7, vignette: 0.42 } }),
  key(0.9, { sunAz: 20, sunEl: 62, sunColor: '#93b8ff', sunI: 2.0, skyTop: '#1b4696', skyMid: '#1c3a82', skyLow: '#243c7a', skyI: 1.0, bounce: '#24406a', exposure: 1.25, night: 1, back: { top: '#0a0a0e', low: '#1c1714' }, fog: { color: '#7fb0ea', rays: 1.6 }, grade: { sat: 1.06, tint: '#f4f8ff', lift: '#010208', bloom: 1.7, vignette: 0.42 } }),
  key(1, { sunAz: 66, sunEl: 34, sunColor: '#ffcfae', sunI: 4.8, skyTop: '#6cb4cc', skyMid: '#6a9fc0', skyLow: '#c29a9a', skyI: 1.0, night: 0.05, fog: { color: '#cfe0dc', rays: 1.5 }, grade: { tint: '#fffaf6', bloom: 1.3 } }),       // somebody opens the curtains
];
