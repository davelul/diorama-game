export type QualityName = 'low' | 'medium' | 'high' | 'ultra';
export interface Quality {
  name: QualityName;
  pixelRatio: number;        // cap
  msaa: number;
  shadow: number;            // shadow map size
  ao: boolean; volumetrics: 0 | 1 | 2; dof: boolean; ssr: boolean; bloom: boolean;
  water: 128 | 256 | 384 | 512;    // simulation grid
  grass: number;             // density multiplier 0..1.5
  particles: number;         // multiplier
  pointLights: number;       // simultaneous dynamic point lights
  /** engine tuning: [slices, steps] for AO, raymarch steps and resolution divisor for fog, bokeh taps, shadow filter taps + blocker taps (0 = fixed-width filter) */
  aoTaps: [number, number]; fogSteps: number; fogDiv: number; dofTaps: number; shadowTaps: 1 | 5 | 9; shadowSearch: number;
  /** redraw the shadow map every nth frame */
  shadowEvery: number;
  /** shadow frames over which the still part of it is drawn anew */
  shadowShares: number;
  /** plants and cloth are drawn into it every time, so that their shadows keep step with the wind; otherwise they are part of the still things */
  shadowSway: boolean;
}
export const QUALITY: Record<QualityName, Quality> = {
  low:    { name: 'low', pixelRatio: 1, msaa: 0, shadow: 1024, ao: false, volumetrics: 0, dof: false, ssr: false, bloom: true, water: 128, grass: 0.35, particles: 0.4, pointLights: 4, aoTaps: [2, 3], fogSteps: 0, fogDiv: 4, dofTaps: 0, shadowTaps: 5, shadowSearch: 0, shadowEvery: 2, shadowShares: 4, shadowSway: false },
  medium: { name: 'medium', pixelRatio: 1.25, msaa: 2, shadow: 2048, ao: false, volumetrics: 1, dof: false, ssr: false, bloom: true, water: 256, grass: 0.65, particles: 0.7, pointLights: 6, aoTaps: [2, 4], fogSteps: 16, fogDiv: 4, dofTaps: 0, shadowTaps: 9, shadowSearch: 5, shadowEvery: 2, shadowShares: 3, shadowSway: false },
  high:   { name: 'high', pixelRatio: 1.5, msaa: 4, shadow: 4096, ao: false, volumetrics: 1, dof: true, ssr: false, bloom: true, water: 256, grass: 1, particles: 1, pointLights: 8, aoTaps: [3, 5], fogSteps: 28, fogDiv: 2, dofTaps: 44, shadowTaps: 9, shadowSearch: 7, shadowEvery: 1, shadowShares: 4, shadowSway: true },
  ultra:  { name: 'ultra', pixelRatio: 2, msaa: 4, shadow: 4096, ao: false, volumetrics: 2, dof: true, ssr: false, bloom: true, water: 512, grass: 1.4, particles: 1.4, pointLights: 12, aoTaps: [4, 6], fogSteps: 48, fogDiv: 2, dofTaps: 80, shadowTaps: 9, shadowSearch: 10, shadowEvery: 1, shadowShares: 4, shadowSway: true },
};
