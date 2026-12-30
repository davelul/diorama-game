/** STAND-IN by the lead; owned by `arenaA`. */
import * as THREE from 'three';
import type { ArtBuilder } from '../types';
import { atmo, PRESET } from '@/render/presets';
import { buildTerrain, mask as m, scatter } from '@/kit/terrain';
import { buildGrass } from '@/kit/grass';
import { buildPlinth } from '@/kit/plinth';
import { plant } from '@/kit/flora';
export const buildArt: ArtBuilder = ({ def, engine, rng }) => {
  const g = new THREE.Group(), T = buildTerrain(engine, def, { layers: [{ tex: 'grass' }, { tex: 'dryGrass', mask: m.patches(0.05, 0.3, 0.15) }] });
  g.add(plant(engine, 'birch', scatter({ def, rng: rng.fork('b'), count: 26, radius: 3, avoid: { edge: 1 }, cluster: { freq: 0.05, amount: 0.9 } }), { terrain: T }));
  g.add(T.group, buildGrass(engine, def, { kind: 'meadow' }).group, buildPlinth(engine, def, { wood: 'walnut' }).group);
  return { group: g, atmosphere: [atmo(PRESET.golden, 0), atmo(PRESET.blue, 0.2), atmo(PRESET.moonlit, 0.5), atmo(PRESET.blue, 0.85), atmo(PRESET.morning, 1)], dispose() { T.dispose(); } };
};
