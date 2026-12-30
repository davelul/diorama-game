/** Lighting presets for level artists: copy, set `t`, adjust. `atmo(PRESET.golden, 0.55, { fog: {...} })` returns an AtmoKey. See docs/kit-render.md. */
import type { AtmoKey } from '@/levels/types';

type P = Omit<AtmoKey, 't'>;
export type PresetName = 'morning' | 'noon' | 'golden' | 'blue' | 'moonlit' | 'rainNight' | 'desert' | 'underwater' | 'forge' | 'aurora' | 'overcast' | 'dawn';
export const PRESET: Record<PresetName, P> = {
  /** Nordic morning: low clean sun from the right, pale blue shade, mist in the hollows with clear shafts */
  morning: { sunAz: 62, sunEl: 27, sunColor: '#ffdcae', sunI: 3.6, skyTop: '#4c86c6', skyMid: '#a9cbe6', skyLow: '#f3e3cd', skyI: 1.05, bounce: '#7d7455', fog: { color: '#e6eef2', density: 0.017, y: 0.4, h: 3.6, g: 0.66, rays: 1.25, noise: 0.75 }, exposure: 1.0, grade: { sat: 1.04, contrast: 1.0, tint: '#fffaf2', vignette: 0.32, bloom: 1 }, night: 0, clouds: 0.2, back: { top: '#251d17', low: '#4a382a' } },
  /** Noon: high crisp sun, saturated, small dark shadows softened by a bright sky */
  noon: { sunAz: 38, sunEl: 56, sunColor: '#fff1da', sunI: 4.0, skyTop: '#3f7fcb', skyMid: '#9cc7ea', skyLow: '#e8e6da', skyI: 1.15, bounce: '#7f7656', fog: { color: '#e4eef6', density: 0.0055, y: 0, h: 7, g: 0.6, rays: 1, noise: 0.5 }, exposure: 0.94, grade: { sat: 1.05, contrast: 1.02, vignette: 0.28, bloom: 0.9 }, night: 0, clouds: 0.3, back: { top: '#231c17', low: '#443528' } },
  /** Golden hour: long amber light from the left/back, violet-blue shade */
  golden: { sunAz: -72, sunEl: 15, sunColor: '#ffa65a', sunI: 4.3, skyTop: '#3f5f9e', skyMid: '#c99c93', skyLow: '#ffc27d', skyI: 0.85, bounce: '#80603f', fog: { color: '#ffdfba', density: 0.014, y: 0, h: 5, g: 0.7, rays: 1.35, noise: 0.6 }, exposure: 1.05, grade: { sat: 1.06, contrast: 1.02, tint: '#fff6ea', vignette: 0.38, bloom: 1.25 }, night: 0.12, clouds: 0.2, back: { top: '#20160f', low: '#4a301d' } },
  /** Blue hour: no hard key, a dim rose rim, windows just lit */
  blue: { sunAz: -98, sunEl: 13, sunColor: '#c98a9c', sunI: 1.0, skyTop: '#1d3569', skyMid: '#5d78ad', skyLow: '#d99a86', skyI: 1.05, bounce: '#3d4560', fog: { color: '#a9b8dc', density: 0.014, y: 0, h: 4.5, g: 0.55, rays: 0.9, noise: 0.65 }, exposure: 1.15, grade: { sat: 1.05, contrast: 1.0, tint: '#f6f6ff', lift: '#030409', vignette: 0.42, bloom: 1.5 }, night: 0.72, clouds: 0.15, back: { top: '#100f14', low: '#2a2226' } },
  /** Moonlit night: cool readable moon, warm lamps do the talking */
  moonlit: { sunAz: 48, sunEl: 44, sunColor: '#9db9ff', sunI: 1.25, skyTop: '#10204c', skyMid: '#2c4680', skyLow: '#4c6294', skyI: 0.95, bounce: '#27314c', fog: { color: '#8fa9e0', density: 0.012, y: 0, h: 4.5, g: 0.5, rays: 1.2, noise: 0.7 }, exposure: 1.2, grade: { sat: 1.08, contrast: 1.0, tint: '#f4f6ff', lift: '#020308', vignette: 0.45, bloom: 1.6 }, night: 1, clouds: 0.12, back: { top: '#0c0b10', low: '#241b18' } },
  /** Rain night: overcast teal murk so neon and lamps own the picture; pair with wetness 1 */
  rainNight: { sunAz: 30, sunEl: 58, sunColor: '#8fb2d6', sunI: 0.7, skyTop: '#16243a', skyMid: '#31485f', skyLow: '#5a5f73', skyI: 0.95, bounce: '#2a3038', fog: { color: '#93a9c4', density: 0.022, y: 0, h: 7, g: 0.45, rays: 0.8, noise: 0.8 }, exposure: 1.2, grade: { sat: 1.12, contrast: 1.04, tint: '#f2f8ff', lift: '#020407', vignette: 0.48, bloom: 1.9 }, night: 1, clouds: 0.5, back: { top: '#0b0b0f', low: '#211a19' } },
  /** Desert: bleached key, deep turquoise zenith, sand throws light everywhere */
  desert: { sunAz: 55, sunEl: 47, sunColor: '#ffe6bd', sunI: 4.4, skyTop: '#2f7fc0', skyMid: '#a8d0dc', skyLow: '#f7dcae', skyI: 1.05, bounce: '#b98a55', fog: { color: '#ffe6c2', density: 0.008, y: 0, h: 6, g: 0.65, rays: 1, noise: 0.5 }, exposure: 0.86, grade: { sat: 1.02, contrast: 1.0, tint: '#fff8ec', vignette: 0.3, bloom: 1 }, night: 0, clouds: 0, back: { top: '#2a1d14', low: '#553c26' } },
  /** Underwater: light falls from above in slabs, everything else dissolves in blue-green */
  underwater: { sunAz: 20, sunEl: 68, sunColor: '#b8f2e6', sunI: 3.0, skyTop: '#4fc3cf', skyMid: '#2b8fa8', skyLow: '#175a78', skyI: 1.0, bounce: '#2c5a52', fog: { color: '#7fd6d8', density: 0.03, y: 6, h: 14, g: 0.7, rays: 1.5, noise: 0.7 }, exposure: 1.05, grade: { sat: 1.08, contrast: 1.0, tint: '#f0fffb', lift: '#01060a', vignette: 0.42, bloom: 1.3 }, night: 0.15, clouds: 0.35, back: { top: '#0b1418', low: '#1a2a2c' } },
  /** Forge glow: a dim cool skylight, heat from below; let lava and embers light the set */
  forge: { sunAz: 150, sunEl: 52, sunColor: '#ffb98a', sunI: 1.1, skyTop: '#2a2430', skyMid: '#4a3434', skyLow: '#8a4526', skyI: 0.8, bounce: '#a8502a', fog: { color: '#ff9a62', density: 0.02, y: 0, h: 6, g: 0.5, rays: 1.3, noise: 0.85 }, exposure: 1.15, grade: { sat: 1.06, contrast: 1.05, tint: '#fff2e8', lift: '#050201', vignette: 0.46, bloom: 1.8 }, night: 0.85, clouds: 0, back: { top: '#0e0908', low: '#2c1810' } },
  /** Aurora: arctic night, green light from above on snow */
  aurora: { sunAz: 160, sunEl: 48, sunColor: '#9ad8d8', sunI: 1.0, skyTop: '#0c2148', skyMid: '#1f5a6a', skyLow: '#3c5f8c', skyI: 0.95, bounce: '#3c5068', fog: { color: '#93d8cf', density: 0.010, y: 0, h: 5, g: 0.5, rays: 1, noise: 0.7 }, exposure: 1.12, grade: { sat: 1.08, contrast: 1.0, tint: '#f2fffc', lift: '#010407', vignette: 0.45, bloom: 1.6 }, night: 1, clouds: 0, aurora: 1, back: { top: '#0a0b0f', low: '#1f1a1a' } },
  /** Overcast: soft top light, wet greens and stone, quiet colour */
  overcast: { sunAz: 30, sunEl: 62, sunColor: '#e6ecf2', sunI: 1.5, skyTop: '#93a6b8', skyMid: '#b9c5cf', skyLow: '#c9ccca', skyI: 1.5, bounce: '#666757', fog: { color: '#d5dde3', density: 0.014, y: 0, h: 6, g: 0.4, rays: 0.7, noise: 0.75 }, exposure: 1.02, grade: { sat: 1.05, contrast: 1.03, vignette: 0.35, bloom: 1 }, night: 0.1, clouds: 0.8, back: { top: '#1e1a18', low: '#3a302a' } },
  /** Victory dawn: rose and gold from the front right, mist burning off */
  dawn: { sunAz: 78, sunEl: 17, sunColor: '#ffc195', sunI: 3.4, skyTop: '#4f74b4', skyMid: '#d9b3bb', skyLow: '#ffd6a4', skyI: 1.05, bounce: '#7d6a55', fog: { color: '#ffe9da', density: 0.018, y: 0.3, h: 3.8, g: 0.7, rays: 1.4, noise: 0.75 }, exposure: 1.05, grade: { sat: 1.05, contrast: 1.0, tint: '#fff7f2', vignette: 0.34, bloom: 1.3 }, night: 0, clouds: 0.15, back: { top: '#231914', low: '#4c3527' } },
};
/** Build an AtmoKey from a preset; `o` overrides fields (fog and grade are merged). */
export const atmo = (p: P, t: number, o: Partial<P> = {}): AtmoKey => ({ ...p, ...o, fog: { ...p.fog, ...o.fog }, grade: { ...p.grade, ...o.grade }, back: { ...p.back, ...o.back }, t });
/** A sensible full day in one line: morning → noon → golden → blue → night → dawn */
export const DAY = (): AtmoKey[] => [atmo(PRESET.morning, 0), atmo(PRESET.noon, 0.2), atmo(PRESET.golden, 0.45), atmo(PRESET.blue, 0.58), atmo(PRESET.moonlit, 0.68), atmo(PRESET.moonlit, 0.92), atmo(PRESET.dawn, 1)];
