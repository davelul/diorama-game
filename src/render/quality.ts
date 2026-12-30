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
}
export const QUALITY: Record<QualityName, Quality> = {
  low:    { name: 'low', pixelRatio: 1, msaa: 0, shadow: 1024, ao: false, volumetrics: 0, dof: false, ssr: false, bloom: true, water: 128, grass: 0.35, particles: 0.4, pointLights: 4 },
  medium: { name: 'medium', pixelRatio: 1.25, msaa: 2, shadow: 2048, ao: true, volumetrics: 1, dof: false, ssr: false, bloom: true, water: 256, grass: 0.65, particles: 0.7, pointLights: 6 },
  high:   { name: 'high', pixelRatio: 1.5, msaa: 4, shadow: 4096, ao: true, volumetrics: 1, dof: true, ssr: true, bloom: true, water: 256, grass: 1, particles: 1, pointLights: 8 },
  ultra:  { name: 'ultra', pixelRatio: 2, msaa: 4, shadow: 4096, ao: true, volumetrics: 2, dof: true, ssr: true, bloom: true, water: 512, grass: 1.4, particles: 1.4, pointLights: 12 },
};
