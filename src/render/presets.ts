/** Lighting presets for level artists: copy, set `t`, adjust. `atmo(PRESET.golden, 0.55, { fog: {...} })` returns an AtmoKey. See docs/kit-render.md. */
import type { AtmoKey } from '@/levels/types';

type P = Omit<AtmoKey, 't'>;
export type PresetName = 'morning' | 'noon' | 'golden' | 'blue' | 'moonlit' | 'rainNight' | 'desert' | 'underwater' | 'forge' | 'aurora' | 'overcast' | 'dawn';
export const PRESET: Record<PresetName, P> = {
  /** Nordic morning: low clean sun from the right, pale blue shade, mist in the hollows with clear shafts */
  morning: { sunAz: 62, sunEl: 27, sunColor: '#ffe0b8', sunI: 4.2, skyTop: '#3f78bd', skyMid: '#9cc2e2', skyLow: '#efe2d0', skyI: 0.95, bounce: '#7d7455', fog: { color: '#e6eef2', density: 0.011, y: 0.2, h: 3.4, g: 0.66, rays: 1.3, noise: 0.85 }, exposure: 1.0, grade: { sat: 1.03, contrast: 1.0, tint: '#fffaf2', vignette: 0.32, bloom: 1 }, night: 0, clouds: 0.2, back: { top: '#251d17', low: '#4a382a' } },
  /** Noon: high crisp sun, saturated, small dark shadows softened by a bright sky */
  noon: { sunAz: 38, sunEl: 56, sunColor: '#fff0da', sunI: 4.4, skyTop: '#3575c4', skyMid: '#8fbfe8', skyLow: '#e4e6de', skyI: 0.98, bounce: '#7f7656', fog: { color: '#e4eef6', density: 0.0035, y: 0, h: 7, g: 0.6, rays: 1, noise: 0.6 }, exposure: 0.92, grade: { sat: 1.03, contrast: 1.0, vignette: 0.28, bloom: 0.9 }, night: 0, clouds: 0.3, back: { top: '#231c17', low: '#443528' } },
  /** Golden hour: long amber light from the left/back, violet-blue shade */
  golden: { sunAz: -72, sunEl: 19, sunColor: '#ffc68c', sunI: 6.2, skyTop: '#3560b8', skyMid: '#7d95d6', skyLow: '#f2c4ac', skyI: 1.2, bounce: '#6f6260', fog: { color: '#fbeae0', density: 0.0065, y: 0, h: 4.5, g: 0.72, rays: 1.5, noise: 0.75 }, exposure: 0.98, grade: { sat: 1.02, contrast: 1.02, tint: '#fffcfa', vignette: 0.34, bloom: 1.2 }, night: 0.12, clouds: 0.2, back: { top: '#1c1614', low: '#3a2b22' } },
  /** Blue hour: no hard key, a dim rose rim, windows just lit */
  blue: { sunAz: -98, sunEl: 16, sunColor: '#e6a8b4', sunI: 1.3, skyTop: '#2c58b4', skyMid: '#6590e0', skyLow: '#b59ac0', skyI: 1.45, bounce: '#3c4c7a', fog: { color: '#a8c0f2', density: 0.010, y: 0, h: 4.5, g: 0.6, rays: 1.2, noise: 0.75 }, exposure: 1.22, grade: { sat: 1.05, contrast: 0.98, tint: '#f3f6ff', lift: '#02040a', vignette: 0.4, bloom: 1.5 }, night: 0.72, clouds: 0.15, back: { top: '#0f1016', low: '#262228' } },
  /** Moonlit night: cool readable moon, warm lamps do the talking */
  moonlit: { sunAz: 48, sunEl: 44, sunColor: '#a6c0ff', sunI: 1.7, skyTop: '#14285c', skyMid: '#34528f', skyLow: '#5a72a8', skyI: 1.1, bounce: '#2b3654', fog: { color: '#9cb4ea', density: 0.009, y: 0, h: 4.5, g: 0.55, rays: 1.4, noise: 0.8 }, exposure: 1.2, grade: { sat: 1.04, contrast: 0.98, tint: '#f6f8ff', lift: '#020308', vignette: 0.42, bloom: 1.6 }, night: 1, clouds: 0.12, back: { top: '#0c0b10', low: '#241b18' } },
  /** Rain night: overcast teal murk so neon and lamps own the picture; pair with wetness 1 */
  rainNight: { sunAz: 30, sunEl: 58, sunColor: '#a4c4ea', sunI: 1.3, skyTop: '#223a5c', skyMid: '#48698c', skyLow: '#7d8398', skyI: 1.5, bounce: '#38424e', fog: { color: '#a4b8d2', density: 0.013, y: 0, h: 7, g: 0.5, rays: 1, noise: 0.85 }, exposure: 1.35, grade: { sat: 1.08, contrast: 1.0, tint: '#f4f9ff', lift: '#020407', vignette: 0.44, bloom: 1.8 }, night: 1, clouds: 0.35, back: { top: '#0b0b0f', low: '#211a19' } },
  /** Desert: bleached key, deep turquoise zenith, sand throws light everywhere */
  desert: { sunAz: 55, sunEl: 47, sunColor: '#ffe6bd', sunI: 4.4, skyTop: '#2f7fc0', skyMid: '#a8d0dc', skyLow: '#f7dcae', skyI: 1.05, bounce: '#b98a55', fog: { color: '#ffe6c2', density: 0.008, y: 0, h: 6, g: 0.65, rays: 1, noise: 0.5 }, exposure: 0.86, grade: { sat: 1.02, contrast: 1.0, tint: '#fff8ec', vignette: 0.3, bloom: 1 }, night: 0, clouds: 0, back: { top: '#2a1d14', low: '#553c26' } },
  /** Underwater: light falls from above in slabs, everything else dissolves in blue-green */
  underwater: { sunAz: 20, sunEl: 68, sunColor: '#b8f2e6', sunI: 3.0, skyTop: '#4fc3cf', skyMid: '#2b8fa8', skyLow: '#175a78', skyI: 1.0, bounce: '#2c5a52', fog: { color: '#7fd6d8', density: 0.03, y: 6, h: 14, g: 0.7, rays: 1.5, noise: 0.7 }, exposure: 1.05, grade: { sat: 1.08, contrast: 1.0, tint: '#f0fffb', lift: '#01060a', vignette: 0.42, bloom: 1.3 }, night: 0.15, clouds: 0.35, back: { top: '#0b1418', low: '#1a2a2c' } },
  /** Forge glow: a dim cool skylight, heat from below; let lava and embers light the set */
  forge: { sunAz: 150, sunEl: 52, sunColor: '#ffc9a4', sunI: 1.6, skyTop: '#3a3442', skyMid: '#5c4444', skyLow: '#9a5534', skyI: 1.25, bounce: '#a8502a', fog: { color: '#ffb283', density: 0.013, y: 0, h: 6, g: 0.5, rays: 1.4, noise: 0.9 }, exposure: 1.25, grade: { sat: 1.03, contrast: 1.0, tint: '#fff5ee', lift: '#050201', vignette: 0.44, bloom: 1.8 }, night: 0.85, clouds: 0, back: { top: '#0e0908', low: '#2c1810' } },
  /** Aurora: arctic night, green light from above on snow */
  aurora: { sunAz: 160, sunEl: 48, sunColor: '#a6e6dc', sunI: 1.4, skyTop: '#12305e', skyMid: '#2a7482', skyLow: '#4a72a2', skyI: 1.2, bounce: '#48607a', fog: { color: '#a2e2d8', density: 0.008, y: 0, h: 5, g: 0.55, rays: 1.2, noise: 0.8 }, exposure: 1.18, grade: { sat: 1.05, contrast: 0.98, tint: '#f4fffc', lift: '#010407', vignette: 0.42, bloom: 1.6 }, night: 1, clouds: 0, aurora: 1, back: { top: '#0a0b0f', low: '#1f1a1a' } },
  /** Overcast: soft top light, wet greens and stone, quiet colour */
  overcast: { sunAz: 30, sunEl: 62, sunColor: '#e6ecf2', sunI: 1.5, skyTop: '#93a6b8', skyMid: '#b9c5cf', skyLow: '#c9ccca', skyI: 1.5, bounce: '#666757', fog: { color: '#d5dde3', density: 0.014, y: 0, h: 6, g: 0.4, rays: 0.7, noise: 0.75 }, exposure: 1.02, grade: { sat: 1.05, contrast: 1.03, vignette: 0.35, bloom: 1 }, night: 0.1, clouds: 0.8, back: { top: '#1e1a18', low: '#3a302a' } },
  /** Victory dawn: rose and gold from the front right, mist burning off */
  dawn: { sunAz: 78, sunEl: 18, sunColor: '#ffd0ac', sunI: 4.4, skyTop: '#4a72b8', skyMid: '#b9b3d2', skyLow: '#ffd9b4', skyI: 0.95, bounce: '#7d6a55', fog: { color: '#fff0e6', density: 0.012, y: 0.2, h: 3.6, g: 0.7, rays: 1.5, noise: 0.8 }, exposure: 1.0, grade: { sat: 1.03, contrast: 1.0, tint: '#fff9f6', vignette: 0.34, bloom: 1.3 }, night: 0, clouds: 0.15, back: { top: '#231914', low: '#4c3527' } },
};
/** Build an AtmoKey from a preset; `o` overrides fields (fog and grade are merged). */
export const atmo = (p: P, t: number, o: Partial<P> = {}): AtmoKey => ({ ...p, ...o, fog: { ...p.fog, ...o.fog }, grade: { ...p.grade, ...o.grade }, back: { ...p.back, ...o.back }, t });
/** A sensible full day in one line: morning → noon → golden → blue → night → dawn */
export const DAY = (): AtmoKey[] => [atmo(PRESET.morning, 0), atmo(PRESET.noon, 0.2), atmo(PRESET.golden, 0.45), atmo(PRESET.blue, 0.58), atmo(PRESET.moonlit, 0.68), atmo(PRESET.moonlit, 0.92), atmo(PRESET.dawn, 1)];
