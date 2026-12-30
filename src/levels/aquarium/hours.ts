/** The hours of a tank in a north-facing room: hood lamp, noon, sunset through the glass, and the night the coral has been waiting for. */
import type { AtmoKey } from '../types';

type K = Partial<Omit<AtmoKey, 'fog' | 'grade' | 't'>> & { fog?: Partial<AtmoKey['fog']>; grade?: AtmoKey['grade'] };
const key = (t: number, o: K): AtmoKey => ({
  t, sunAz: 28, sunEl: 62, sunColor: '#fff6e8', sunI: 4.4, skyTop: '#74c4dc', skyMid: '#58aac8', skyLow: '#5f8a9c', skyI: 1.0, bounce: '#d8a888', exposure: 1.0, night: 0, clouds: 0, back: { top: '#17130f', low: '#33271d' }, ...o,
  fog: { color: '#56c8d0', density: 0.0012, y: 4, h: 14, g: 0.6, rays: 1, noise: 0.4, ...o.fog }, grade: { sat: 1.12, contrast: 1.08, tint: '#fffdfb', lift: '#000103', vignette: 0.36, bloom: 0.8, ...o.grade },
});
export const ATMOSPHERE: AtmoKey[] = [
  key(0, { sunAz: 40, sunEl: 56, sunColor: '#ffe9bc', sunI: 4.0, skyTop: '#78c0cc', skyMid: '#5a9fb4', skyLow: '#6a8490', skyI: 0.95, fog: { color: '#74d0c4' } }),                                       // the hood lamp comes on
  key(0.2, { sunEl: 66, sunColor: '#fff6ea', sunI: 4.6, fog: { rays: 1.4 } }),                                                                                                                            // noon: shafts
  key(0.42, { sunAz: -44, sunEl: 44, sunColor: '#ffe2a4', sunI: 4.8, skyTop: '#68b4c8', skyMid: '#4f97b0', skyLow: '#78868a', fog: { color: '#78cfc0', rays: 1.3 } }),                                     // late, green-gold
  key(0.56, { sunAz: -74, sunEl: 27, sunColor: '#ffa468', sunI: 5.0, skyTop: '#3f7cc0', skyMid: '#3a6cae', skyLow: '#6a5f96', skyI: 0.95, bounce: '#7a5a5c', night: 0.25, fog: { color: '#8fb0d8', rays: 1.2 }, grade: { tint: '#fff8f4', bloom: 1.3 } }), // sunset comes in through the side
  key(0.63, { sunAz: -30, sunEl: 46, sunColor: '#e6a4c0', sunI: 2.9, skyTop: '#3a66b8', skyMid: '#3858a4', skyLow: '#4e548e', skyI: 1.05, bounce: '#5a4a62', exposure: 1.14, night: 0.68, fog: { color: '#88a8e0', rays: 1.4 }, grade: { tint: '#f8f6fc', bloom: 1.4 } }),   // the last of it, and the first coral already on
  key(0.7, { sunAz: 34, sunEl: 58, sunColor: '#8fb4ff', sunI: 1.9, skyTop: '#1c4a9c', skyMid: '#1d3c86', skyLow: '#233a78', skyI: 1.0, bounce: '#24406a', exposure: 1.25, night: 1, back: { top: '#0a0a0e', low: '#1c1714' }, fog: { color: '#7fb0ea', rays: 1.6 }, grade: { sat: 1.06, tint: '#f4f8ff', lift: '#010208', bloom: 1.7, vignette: 0.42 } }),
  key(0.9, { sunAz: 20, sunEl: 62, sunColor: '#93b8ff', sunI: 2.0, skyTop: '#1b4696', skyMid: '#1c3a82', skyLow: '#243c7a', skyI: 1.0, bounce: '#24406a', exposure: 1.25, night: 1, back: { top: '#0a0a0e', low: '#1c1714' }, fog: { color: '#7fb0ea', rays: 1.6 }, grade: { sat: 1.06, tint: '#f4f8ff', lift: '#010208', bloom: 1.7, vignette: 0.42 } }),
  key(1, { sunAz: 66, sunEl: 34, sunColor: '#ffcfae', sunI: 4.8, skyTop: '#6cb4cc', skyMid: '#6a9fc0', skyLow: '#c29a9a', skyI: 1.0, night: 0.05, fog: { color: '#cfe0dc', rays: 1.5 }, grade: { tint: '#fffaf6', bloom: 1.3 } }),       // somebody opens the curtains
];
