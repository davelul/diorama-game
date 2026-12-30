/** One day on the outer coast: sea-fog morning, crisp noon, long gold, blue hour, beam-swept night, washed dawn. */
import type { AtmoKey } from '../types';
import { PRESET, atmo } from '@/render/presets';

export const DAYLIGHT: AtmoKey[] = [
  atmo(PRESET.morning, 0, { sunAz: 74, sunEl: 21, fog: { color: '#e4ecf0', density: 0.026, y: 0.2, h: 3.4, g: 0.68, rays: 1.5, noise: 0.85 }, clouds: 0.1 }),
  atmo(PRESET.noon, 0.2, { sunAz: 48, sunEl: 50 }),
  atmo(PRESET.golden, 0.42, { sunAz: -64, sunEl: 17 }),
  atmo(PRESET.blue, 0.57),
  atmo(PRESET.moonlit, 0.68, { fog: { color: '#8fa9e0', density: 0.017, y: 0, h: 6, g: 0.5, rays: 1.2, noise: 0.8 } }),
  atmo(PRESET.moonlit, 0.92, { sunAz: 30, fog: { color: '#8fa9e0', density: 0.017, y: 0, h: 6, g: 0.5, rays: 1.2, noise: 0.8 } }),
  atmo(PRESET.dawn, 1),
];
