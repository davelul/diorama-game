/**
 * Rain City's day: a rinsed morning with sun on every puddle, a white noon between two showers, a coral evening, plum dusk when the signs come on one by one,
 * a long teal night of rain, and a pink morning that has been washed. The rain is a drawing in the air, never a grey veil: colours stay clean all day.
 */
import { PRESET, atmo } from '@/render/presets';
import { lerp, smooth } from '@/core/math';
export const DAYLIGHT = [
  atmo(PRESET.morning, 0, { sunAz: -52, sunEl: 38, sunColor: '#fff0d4', sunI: 4.7, skyTop: '#4a7fa6', skyMid: '#93b4c4', skyLow: '#d6dcd4', skyI: 1.0, clouds: 0.55, bounce: '#6f7f80', fog: { density: 0.004, color: '#dff0f2' } as never }),
  atmo(PRESET.noon, 0.2, { sunAz: -42, sunEl: 54, sunColor: '#fff4e0', sunI: 4.6, skyTop: '#4a7fa6', skyMid: '#93b4c4', skyLow: '#d6dcd4', skyI: 1.0, clouds: 0.55, bounce: '#6f7f80', fog: { density: 0.003, color: '#e2f0f4' } as never }),
  atmo(PRESET.golden, 0.37, { sunAz: -64, sunEl: 22, sunColor: '#ffb682', sunI: 6.0, skyTop: '#3a4c9a', skyMid: '#8a7cc0', skyLow: '#e8a0a8', skyI: 1.15, clouds: 0.45, night: 0.3, fog: { density: 0.005, color: '#ffe2d2' } as never }),
  atmo(PRESET.blue, 0.49, { sunAz: -80, sunEl: 18, sunColor: '#ff9ea4', sunI: 1.9, skyTop: '#3a4c9a', skyMid: '#8a7cc0', skyLow: '#e8a0a8', skyI: 1.45, clouds: 0.45, night: 0.78, fog: { density: 0.006, color: '#c0a4dc' } as never }),
  atmo(PRESET.rainNight, 0.62, { sunAz: 60, sunEl: 48, sunColor: '#a2dcf0', sunI: 1.9, skyTop: '#0f3a62', skyMid: '#2b7090', skyLow: '#6c8aa8', skyI: 1.35, exposure: 1.22, fog: { density: 0.006, color: '#7fbcd0' } as never }),
  atmo(PRESET.rainNight, 0.87, { sunAz: 66, sunEl: 46, sunColor: '#a2d6f4', sunI: 1.8, skyTop: '#123462', skyMid: '#2f6492', skyLow: '#7284b0', skyI: 1.35, exposure: 1.22, fog: { density: 0.006, color: '#84b0d4' } as never }),
  atmo(PRESET.dawn, 1, { sunAz: 66, sunEl: 24, sunColor: '#ffc4ac', sunI: 4.8, skyTop: '#4a80cc', skyMid: '#d2b4d6', skyLow: '#ffcdb8', skyI: 1.0, night: 0.12, fog: { density: 0.005, color: '#ffe8e4' } as never }),
];
export const wetness = (d: number): number => (d < 0.4 ? lerp(0.62, 0.9, smooth(0, 1, d / 0.4)) : d < 0.9 ? lerp(0.9, 1, smooth(0.4, 0.55, d)) : lerp(1, 0.75, smooth(0.9, 1, d)));
export const rain = (d: number): number => (d < 0.32 ? lerp(0.12, 0.3, d / 0.32) : d < 0.86 ? lerp(0.3, 0.85, smooth(0.32, 0.56, d)) : lerp(0.85, 0, smooth(0.86, 0.97, d)));
