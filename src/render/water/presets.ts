/** Named looks. Level artists start from one of these and override single fields. Distances are world units (1 u = 1 mini-metre). */
import type { Optics } from './shading';
export type WaterKind = 'sea' | 'lake' | 'pond' | 'canal' | 'lagoon' | 'fjord' | 'murky';
export interface SwellOptions { /** compass degrees the waves travel TOWARD (0 = +Z, 90 = +X) */ dir: number; amp: number; /** seconds between crests */ period: number; /** 0 = metronome, 1 = pronounced sets and lulls */ sets: number }
export interface WaterLook extends Optics {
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
  sea:    { absorb: [0.55, 0.165, 0.135], scatter: [0.02, 0.185, 0.215], density: 0.40, sss: [0.05, 0.55, 0.47], rough: 0.055, ripple: 0.088, foam: 1, foamLife: 6, caustics: 2.0, swell: { dir: 0, amp: 0.24, period: 4.1, sets: 0.7 }, gravity: 7.5, friction: 0.022, spread: 0.45, cell: 0.20, spray: 1 },
  lake:   { absorb: [0.46, 0.18, 0.22], scatter: [0.04, 0.17, 0.15], density: 0.32, sss: [0.08, 0.42, 0.28], rough: 0.04, ripple: 0.06, foam: 0.7, foamLife: 4, caustics: 1.8, swell: { dir: 0, amp: 0.05, period: 2.4, sets: 0.8 }, gravity: 7.5, friction: 0.03, spread: 0.7, cell: 0.22, spray: 0.7 },
  pond:   { absorb: [0.46, 0.27, 0.42], scatter: [0.085, 0.15, 0.075], density: 0.34, sss: [0.16, 0.32, 0.14], rough: 0.03, ripple: 0.032, foam: 0.45, foamLife: 3, caustics: 1.7, swell: null, gravity: 7, friction: 0.04, spread: 1, cell: 0.16, spray: 0.6 },
  canal:  { absorb: [0.62, 0.36, 0.48], scatter: [0.09, 0.19, 0.13], density: 0.62, sss: [0.14, 0.34, 0.20], rough: 0.045, ripple: 0.05, foam: 0.6, foamLife: 4, caustics: 1.2, swell: null, gravity: 7, friction: 0.03, spread: 0.8, cell: 0.16, spray: 0.7 },
  lagoon: { absorb: [0.40, 0.050, 0.038], scatter: [0.05, 0.46, 0.47], density: 0.17, sss: [0.10, 0.85, 0.72], rough: 0.045, ripple: 0.075, foam: 0.9, foamLife: 6, caustics: 2.2, swell: { dir: 0, amp: 0.13, period: 3.4, sets: 0.6 }, gravity: 7, friction: 0.022, spread: 0.75, cell: 0.20, spray: 0.9 },
  fjord:  { absorb: [0.42, 0.125, 0.070], scatter: [0.05, 0.25, 0.36], density: 0.30, sss: [0.12, 0.60, 0.72], rough: 0.04, ripple: 0.06, foam: 0.7, foamLife: 5, caustics: 1.8, swell: { dir: 0, amp: 0.09, period: 3.8, sets: 0.7 }, gravity: 7, friction: 0.025, spread: 0.55, cell: 0.22, spray: 0.8 },
  murky:  { absorb: [0.55, 0.62, 1.05], scatter: [0.22, 0.17, 0.09], density: 1.15, sss: [0.35, 0.26, 0.10], rough: 0.06, ripple: 0.05, foam: 0.8, foamLife: 7, caustics: 0.6, swell: null, gravity: 7, friction: 0.04, spread: 0.8, cell: 0.19, spray: 0.7 },
};
