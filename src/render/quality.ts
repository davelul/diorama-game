export type QualityName = 'low' | 'medium' | 'high' | 'ultra';
/** Every level is the same painting: light, lines, air and glow are always there. What changes is how finely it is drawn. */
export interface Quality {
  name: QualityName;
  pixelRatio: number;        // cap
  msaa: number;
  shadow: number;            // shadow map size
  /** steps of the light-shaft march at quarter resolution, 0 = no shafts */
  shafts: number;
  /** lens blur in photo mode and wide-open beauty shots (never in play): number of taps, 0 = none */
  dofTaps: number;
  /** length of the glow chain, first link at quarter resolution */
  glow: number;
  water: 128 | 256 | 384 | 512;    // simulation grid
  /** water may look for its reflection on screen. Read by render/water only; solids never do */
  ssr: boolean;
  grass: number;             // density multiplier 0..1.5
  particles: number;         // multiplier
  pointLights: number;       // simultaneous dynamic point lights
  /** taps of the shadow edge */
  shadowTaps: 1 | 5 | 9;
  /** redraw the shadow map every nth frame */
  shadowEvery: number;
  /** shadow frames over which the still part of it is drawn anew */
  shadowShares: number;
  /** plants and cloth are drawn into it every time, so that their shadows keep step with the wind; otherwise they are part of the still things */
  shadowSway: boolean;
}
export const QUALITY: Record<QualityName, Quality> = {
  low:    { name: 'low', pixelRatio: 1, msaa: 0, shadow: 1024, shafts: 0, dofTaps: 0, glow: 3, water: 128, ssr: false, grass: 0.35, particles: 0.4, pointLights: 4, shadowTaps: 5, shadowEvery: 2, shadowShares: 4, shadowSway: false },
  medium: { name: 'medium', pixelRatio: 1.25, msaa: 2, shadow: 2048, shafts: 14, dofTaps: 0, glow: 4, water: 256, ssr: false, grass: 0.65, particles: 0.7, pointLights: 6, shadowTaps: 9, shadowEvery: 2, shadowShares: 3, shadowSway: false },
  high:   { name: 'high', pixelRatio: 1.5, msaa: 4, shadow: 4096, shafts: 20, dofTaps: 36, glow: 5, water: 256, ssr: true, grass: 1, particles: 1, pointLights: 8, shadowTaps: 9, shadowEvery: 1, shadowShares: 4, shadowSway: false },
  ultra:  { name: 'ultra', pixelRatio: 2, msaa: 4, shadow: 4096, shafts: 32, dofTaps: 60, glow: 5, water: 512, ssr: true, grass: 1.4, particles: 1.4, pointLights: 12, shadowTaps: 9, shadowEvery: 1, shadowShares: 4, shadowSway: true },
};
