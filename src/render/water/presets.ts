/** Named looks. Level artists start from one of these and override single fields. Distances are world units (1 u = 1 mini-metre). */
import type { Paint } from './shading';
export type WaterKind = 'sea' | 'lake' | 'pond' | 'canal' | 'lagoon' | 'fjord' | 'murky';
export interface SwellOptions { /** compass degrees the waves travel TOWARD (0 = +Z, 90 = +X) */ dir: number; amp: number; /** seconds between crests */ period: number; /** 0 = metronome, 1 = pronounced sets and lulls */ sets: number }
export interface WaterLook extends Paint {
  /** rms slope of wind ripples (0.02 glassy … 0.2 choppy) */
  ripple: number;
  /** foam production multiplier */
  foam: number; foamLife: number;
  /** caustic contrast: 0 off, 1 physical, 2 showpiece */
  caustics: number;
  swell: SwellOptions | null;
  /** wave gravity: lower = slower, heavier looking water */
  gravity: number; friction: number;
  /** ripple directionality: 0 wind-driven … 1 confused, isotropic */
  spread: number;
  /** largest solver cell in units; still water can be coarser */
  cell: number;
  spray: number;
}
export const WATER_PRESETS: Record<WaterKind, WaterLook> = {
  sea:    { tones: ['#8fe8d4', '#3fc6cf', '#2595c6', '#1e6fa8'], steps: [0.55, 1.5, 3.0], clear: 1.15, crest: '#8ff0d8', ripple: 0.088, foam: 1, foamLife: 6, caustics: 2.0, swell: { dir: 0, amp: 0.24, period: 4.1, sets: 0.7 }, gravity: 7.5, friction: 0.022, spread: 0.45, cell: 0.20, spray: 1 },
  lake:   { tones: ['#a4dfbe', '#58bca6', '#2f8f96', '#23657f'], steps: [0.45, 1.2, 2.4], clear: 1.3, crest: '#b4ecc4', ripple: 0.06, foam: 0.7, foamLife: 4, caustics: 1.8, swell: { dir: 0, amp: 0.05, period: 2.4, sets: 0.8 }, gravity: 7.5, friction: 0.03, spread: 0.7, cell: 0.22, spray: 0.7 },
  pond:   { tones: ['#b4dcaa', '#79c09a', '#469688', '#317175'], steps: [0.32, 0.8, 1.5], clear: 1.2, crest: '#c8eab4', ripple: 0.032, foam: 0.45, foamLife: 3, caustics: 1.7, swell: null, gravity: 7, friction: 0.04, spread: 1, cell: 0.16, spray: 0.6 },
  canal:  { tones: ['#96ccb4', '#5ca89c', '#3a8289', '#2a5f72'], steps: [0.4, 1.0, 1.8], clear: 0.9, crest: '#a8dcc0', ripple: 0.05, foam: 0.6, foamLife: 4, caustics: 1.2, swell: null, gravity: 7, friction: 0.03, spread: 0.8, cell: 0.16, spray: 0.7 },
  lagoon: { tones: ['#aef6de', '#54dfd2', '#24b4d0', '#1d80b8'], steps: [0.6, 1.6, 3.0], clear: 2.0, crest: '#b0fbe4', ripple: 0.075, foam: 0.9, foamLife: 6, caustics: 2.2, swell: { dir: 0, amp: 0.13, period: 3.4, sets: 0.6 }, gravity: 7, friction: 0.022, spread: 0.75, cell: 0.20, spray: 0.9 },
  fjord:  { tones: ['#a6e8ea', '#55bedb', '#2e87c4', '#22589e'], steps: [0.6, 1.6, 3.2], clear: 1.7, crest: '#a8ecec', ripple: 0.06, foam: 0.7, foamLife: 5, caustics: 1.8, swell: { dir: 0, amp: 0.09, period: 3.8, sets: 0.7 }, gravity: 7, friction: 0.025, spread: 0.55, cell: 0.22, spray: 0.8 },
  murky:  { tones: ['#cdba80', '#a8925e', '#7f6d48', '#5f523c'], steps: [0.25, 0.7, 1.4], clear: 0.35, crest: '#d8c890', ripple: 0.05, foam: 0.8, foamLife: 7, caustics: 0.6, swell: null, gravity: 7, friction: 0.04, spread: 0.8, cell: 0.19, spray: 0.7 },
};
