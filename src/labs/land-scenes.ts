/** Scenes for the land lab. Not a lab itself. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import type { LabFactory } from './index';
import { buildTerrain, mask as m } from '@/kit/terrain';
import { buildGrass, setBend, type GrassKind } from '@/kit/grass';
import { plant, PLANTS } from '@/kit/flora';
import { Rng } from '@/core/rng';
import type { Spot } from '@/kit/terrain';
import { ROCKS, rocks, type RockName } from '@/kit/rocks';
import { buildPlinth, type StrataName, type WoodName } from '@/kit/plinth';

export interface LandScene { group: THREE.Group; cam?: [number, number, number, number?, number?, number?, number?]; update?(dt: number, t: number): void }
/** a row of plants on a neutral disc; `tree:spruce,birch` or a group name */
export async function plantScene(engine: Engine, names: string[], p: URLSearchParams): Promise<LandScene> {
  const g = new THREE.Group(); const gap = Number(p.get('gap') ?? 4.6), per = Number(p.get('n') ?? 3); const total = names.length * per; let tris = 0; const lod = p.has('lod') ? (Number(p.get('lod')) as 0 | 1 | 2) : 1; const cols = Number(p.get('cols') ?? total); const rows = Math.ceil(total / cols);
  names.forEach((n, i) => { const spots: Spot[] = Array.from({ length: per }, (_, k) => { const q = i * per + k; return { x: ((q % cols) - (cols - 1) / 2) * gap, y: 0, z: (Math.floor(q / cols) - (rows - 1) / 2) * gap, rot: q * 1.3, scale: 1, nx: 0, ny: 1, nz: 0, r: (k + 0.5) / per }; }); const t0 = performance.now(); const m = plant(engine, n, spots, { lod, snow: Number(p.get('snow') ?? 0), moss: Number(p.get('moss') ?? 0) }); tris += m.userData.tris; console.log(`[v] ${n}: ${Math.round(m.userData.tris / per)} tris each, ${(performance.now() - t0).toFixed(0)} ms`); g.add(m); });
  const R = Math.max(cols, rows) * gap; const disc = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.3, 64).translate(0, -0.15, 0), new THREE.MeshStandardMaterial({ color: p.get('floor') ?? '#6f7550', roughness: 0.95 })); disc.receiveShadow = true; g.add(disc); void Rng; void PLANTS;
  const small = gap < 3; return { group: g, cam: small ? [0, R * 0.85, R * 1.25, 0, 0.3, 0, 30] : [0, 14, Math.max(10, R * 1.5), 0, 3, 0, 30] };
}
async function rockScene(engine: Engine, names: string[], p: URLSearchParams): Promise<LandScene> {
  const g = new THREE.Group(), gap = Number(p.get('gap') ?? 4), cols = Number(p.get('cols') ?? 4), rows = Math.ceil(names.length / cols), look: Record<string, unknown> = {}; for (const k of ['tex', 'top', 'tint', 'color', 'gem', 'glow']) if (p.has(k)) look[k] = p.get(k); if (p.has('amount')) look.topAmount = Number(p.get('amount'));
  names.forEach((n, i) => { const t0 = performance.now(), m = rocks(engine, n as RockName, [{ x: ((i % cols) - (cols - 1) / 2) * gap, y: 0, z: (Math.floor(i / cols) - (rows - 1) / 2) * gap, rot: 0.2, scale: 1, nx: 0, ny: 1, nz: 0, r: 0.1 }], { lod: Number(p.get('lod') ?? 1) as 0 | 1 | 2, ...look }); console.log(`[v] ${n}: ${m.userData.tris} tris, ${(performance.now() - t0).toFixed(0)} ms`); g.add(m); });
  const R = Math.max(cols, rows) * gap, disc = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.66, R * 0.66, 0.3, 64).translate(0, -0.15, 0), new THREE.MeshStandardMaterial({ color: p.get('floor') ?? '#6f7550', roughness: 0.95 })); disc.receiveShadow = true; g.add(disc); return { group: g, cam: [0, R * 0.62, R * 1.4, 0, R * 0.08, 0, 30] };
}
export async function terrainScene(engine: Engine, def: LevelDef, show: string, p: URLSearchParams): Promise<LandScene> {
  if (show.startsWith('tree:') || show.startsWith('plant:')) return plantScene(engine, show.slice(show.indexOf(':') + 1).split(','), p);
  if (show.startsWith('rock:') || show === 'rocks') return rockScene(engine, show === 'rocks' ? Object.keys(ROCKS) : show.slice(5).split(','), p);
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
  if (show === 'terrain') return { group: g };
  const kind = (show === 'wheat' ? 'wheat' : p.get('kind') ?? 'meadow') as GrassKind; const field = show === 'wheat' || p.has('field');
  const t0 = performance.now(); const gr = buildGrass(engine, def, field ? { kind, on: ['grass', 'dryGrass'] } : { kind }); g.add(gr.group); console.log(`[v] grass ${kind}: ${gr.tufts} tufts, ${gr.blades} blades, ${gr.tris} tris, ${(performance.now() - t0).toFixed(0)} ms, ${gr.group.children.length} chunks`);
  setBend(0, -2, def.height(-2, 1), 1, 1.1);
  if (show === 'grass' || show === 'wheat') return { group: g };
  if (show === 'plinth') return { group: g, cam: [18, 14, 60, 0, -2, 0, 30] };
  return { group: g };
}
const none: LabFactory = () => { throw new Error('use lab=land'); };
export default none;
