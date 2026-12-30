/** Rain City's day: grey drizzle, blue hour, a long night of rain, and a pink morning that has been washed. */
import { PRESET, atmo } from '@/render/presets';
import { lerp, smooth } from '@/core/math';
/** Most waves are played between 0 and 0.6: those hours are bright and clear at street level, with the weather kept in the backdrop. */
export const DAYLIGHT = [
  atmo(PRESET.overcast, 0, { sunAz: -44, sunEl: 44, sunColor: '#ffeccf', sunI: 7.2, skyTop: '#8fa6c0', skyMid: '#bccad8', skyLow: '#d8d8d2', skyI: 1.75, night: 0.16, clouds: 0.45, fog: { density: 0.006, color: '#d6e0e8' } as never, exposure: 1.4 }),
  atmo(PRESET.overcast, 0.2, { sunAz: -56, sunEl: 34, sunColor: '#ffd29c', sunI: 7.6, skyTop: '#7c96ba', skyMid: '#aabfd6', skyLow: '#dccdbc', skyI: 1.6, night: 0.3, clouds: 0.45, fog: { density: 0.006, color: '#cad8e6' } as never, exposure: 1.4 }),
  atmo(PRESET.blue, 0.4, { sunAz: -86, sunEl: 20, sunColor: '#ffb49a', sunI: 2.9, skyTop: '#3f68ae', skyMid: '#7f9ccc', skyLow: '#c6adb4', skyI: 2.3, night: 0.75, fog: { density: 0.006, color: '#b4c6e6' } as never, exposure: 1.62 }),
  atmo(PRESET.rainNight, 0.58, { sunAz: 82, sunEl: 50, sunI: 3.1, skyI: 2.25, fog: { density: 0.007 } as never, exposure: 1.58 }),
  atmo(PRESET.rainNight, 0.86, { sunAz: 88, sunEl: 48, sunI: 2.7, skyI: 2.05, fog: { density: 0.008 } as never, exposure: 1.55 }),
  atmo(PRESET.dawn, 1, { sunAz: 66, sunEl: 27, sunColor: '#ffb9a6', sunI: 9.5, clouds: 0.1, skyTop: '#6f93d0', skyMid: '#dcb9cf', skyLow: '#ffc4b4', skyI: 1.05, bounce: '#8a6a6a', night: 0.22, fog: { density: 0.008, color: '#ffe4e2' } as never, exposure: 1.3 }),
];
export const wetness = (d: number): number => (d < 0.35 ? lerp(0.6, 0.95, smooth(0, 1, d / 0.38)) : d < 0.9 ? 1 : lerp(1, 0.8, smooth(0.9, 1, d)));
export const rain = (d: number): number => (d < 0.3 ? lerp(0.3, 0.45, d / 0.3) : d < 0.86 ? lerp(0.45, 1, smooth(0.3, 0.55, d)) : lerp(1, 0, smooth(0.86, 0.97, d)));
