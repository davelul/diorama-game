/** Scenes for the land lab. Not a lab itself. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { LabFactory } from './index';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { buildPlinth, type StrataName, type WoodName } from '@/kit/plinth';

export interface LandScene { group: THREE.Group; cam?: [number, number, number, number?, number?, number?, number?]; update?(dt: number, t: number): void }
export async function terrainScene(engine: Engine, def: LevelDef, show: string, p: URLSearchParams): Promise<LandScene> {
  const g = new THREE.Group();
  const T = buildTerrain(engine, def, { layers: [
    { tex: 'grass' },
    { tex: 'dryGrass', mask: m.patches(0.09, 0.32, 0.15) },
    { tex: 'moss', mask: m.all(m.patches(0.13, 0.4, 0.1, 3), m.inHollow(0, 0.3)) },
    { tex: 'rock', mask: m.onSlope(0.75, 1.15) },
    { tex: 'pebbles', mask: m.shore(-0.6, 0.55, 0.25) },
    { tex: 'sand', mask: m.any(m.shore(-9, 0.35, 0.2), m.all(m.shore(-9, 1.1, 0.3), m.patches(0.1, 0.4))) },
    { tex: 'wetSand', mask: m.shore(-9, 0.12, 0.12) },
  ] });
  g.add(T.group);
  g.add(buildPlinth(engine, def, { strata: (p.get('strata') ?? 'loam') as StrataName, wood: (p.get('wood') ?? 'walnut') as WoodName }).group);
  if (show === 'plinth') return { group: g, cam: [18, 14, 60, 0, -2, 0, 30] };
  return { group: g };
}
const none: LabFactory = () => { throw new Error('use lab=land'); };
export default none;
