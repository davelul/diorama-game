/** Rain City's day: grey drizzle, blue hour, a long night of rain, and a pink morning that has been washed. */
import { PRESET, atmo } from '@/render/presets';
import { lerp, smooth } from '@/core/math';
/** Most waves are played between 0 and 0.6: those hours are bright and clear at street level, with the weather kept in the backdrop. */
export const DAYLIGHT = [
  atmo(PRESET.overcast, 0, { sunAz: -38, sunEl: 50, sunColor: '#fff2e2', sunI: 3.0, skyTop: '#8fa6c0', skyMid: '#bccad8', skyLow: '#d8d8d2', skyI: 1.7, night: 0.2, fog: { density: 0.006, color: '#d6e0e8' } as never, exposure: 1.18 }),
  atmo(PRESET.overcast, 0.2, { sunAz: -52, sunEl: 38, sunColor: '#ffe0b8', sunI: 3.3, skyTop: '#7c96ba', skyMid: '#aabfd6', skyLow: '#dccdbc', skyI: 1.65, night: 0.34, fog: { density: 0.006, color: '#cad8e6' } as never, exposure: 1.18 }),
  atmo(PRESET.blue, 0.4, { sunAz: -86, sunEl: 20, sunColor: '#ffb49a', sunI: 2.2, skyI: 1.8, night: 0.78, fog: { density: 0.006 } as never, exposure: 1.34 }),
  atmo(PRESET.rainNight, 0.58, { sunAz: 34, sunEl: 54, sunI: 1.9, skyI: 1.75, fog: { density: 0.007 } as never, exposure: 1.45 }),
  atmo(PRESET.rainNight, 0.86, { sunAz: 44, sunEl: 50, sunI: 1.6, skyI: 1.5, fog: { density: 0.009 } as never, exposure: 1.42 }),
  atmo(PRESET.dawn, 1, { sunAz: 74, sunEl: 21, sunColor: '#ffc0a4', sunI: 4.2, skyTop: '#5a78b4', skyMid: '#c3b0cc', skyLow: '#ffcdb8', skyI: 1.25, night: 0.3, fog: { density: 0.008 } as never }),
];
export const wetness = (d: number): number => (d < 0.35 ? lerp(0.78, 0.95, d / 0.35) : d < 0.9 ? 1 : lerp(1, 0.8, smooth(0.9, 1, d)));
export const rain = (d: number): number => (d < 0.3 ? lerp(0.3, 0.45, d / 0.3) : d < 0.86 ? lerp(0.45, 1, smooth(0.3, 0.55, d)) : lerp(1, 0, smooth(0.86, 0.97, d)));
