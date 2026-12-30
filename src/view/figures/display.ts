/** Heroes on a shelf: a turned wooden base with an engraved brass tag, for the hero drawer, the menu and victory. */
import * as THREE from 'three';
import { TAU } from '@/core/math';
import { LAYER } from '@/render/shared';
import type { HeroId } from '@/sim/types';
import { CELL } from './atlas';
import { FigureBuilder, M, lathe, rod } from './builder';
import { HeroFigure, idleInput, type HeroSpec, type PerfName } from './figure';
import { figUniforms, figureDepth, figureMaterial } from './material';
import { BRASS } from './parts';
import { BoneTexture, Rig } from './rig';

export type DisplayPose = 'idle' | 'aim' | 'cheer' | 'run' | 'q' | 'r';
export interface HeroDisplay { object: THREE.Object3D; figure: HeroFigure; update(dt: number, pose?: DisplayPose): void; setColor(color: THREE.ColorRepresentation): void; dispose(): void }
const ROW: Record<HeroId, number> = { linnea: 0, tinn: 1, flint: 2, naal: 3 };
/** height of the base: the figure stands this far above the group's origin */
export const BASE_H = 0.17;

export function makeDisplay(spec: HeroSpec, color: THREE.ColorRepresentation): HeroDisplay {
  const object = new THREE.Group(), f = new HeroFigure(spec, color), rig = new Rig([{ name: 'fig', at: [0, 0, 0] }]), b = new FigureBuilder(rig), row = ROW[spec.id as HeroId];
  const wood = (x: number, y: number, z: number): [number, number, number] => [y * 0.5 + 0.9, x * 0.42, z * 0.5 + 0.35];
  b.add(lathe([[0, 0], [0.63, 0, 0.012], [0.655, 0.018, 0.014], [0.655, 0.045, 0.012], [0.615, 0.060, 0.010], [0.600, 0.078, 0.012], [0.600, 0.128, 0.012], [0.585, 0.140, 0.006], [0.588, 0.160, 0.010], [0.560, BASE_H, 0.010], [0, BASE_H]], 72), { bone: 'fig', mat: M.darkwood, color: '#6a3f26', ao: '', tex: wood, texSeed: 0 });
  b.add(lathe([[0.592, 0.1405], [0.602, 0.144, 0.004], [0.602, 0.152, 0.004], [0.592, 0.1555]], 72), { bone: 'fig', mat: M.brass, color: BRASS, ao: '' });
  const A = 0.44; b.add(lathe([[0.598, 0.079], [0.6065, 0.080, 0.002], [0.6065, 0.127, 0.002], [0.598, 0.128]], 24, { arc: A * 2, from: -A }), { bone: 'fig', mat: M.brass, color: '#cf9c4a', ao: '', cell: CELL.tags, uv: (x, y, z) => [(Math.atan2(x, z) + A) / (2 * A), 1 - (row + 1 - (y - 0.079) / 0.049) / 4] });
  for (const s of [1, -1]) b.add(rod(0.006, 0.005, 0, 0.004, 8, 0.001).rotateX(Math.PI / 2), { bone: 'fig', at: [Math.sin(s * (A - 0.025)) * 0.6065, 0.1035, Math.cos(A - 0.025) * 0.6065], rot: [0, s * (A - 0.025), 0], mat: M.brass, color: '#8a5f28', ao: '' });
  const bt = new BoneTexture(1, 1); bt.put(rig, 0); const mat = figureMaterial(figUniforms(bt)), geo = b.build(), m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = figureDepth(mat); m.layers.set(LAYER.OPAQUE);
  f.object.position.y = BASE_H; object.add(m, f.object); const i = idleInput(); let last: DisplayPose = 'idle', shot = 0, again = 0;
  return {
    object, figure: f, setColor: (c) => f.setColor(c),
    update(dt, pose = 'idle') {
      i.moving = pose === 'run' ? 1 : 0; i.dist = pose === 'run' ? 5.2 * dt : 0; i.hasTarget = pose === 'aim'; const T = i.shotPeriod = spec.weapon.kind === 'crossbow' ? 1.5 : 1.05; if (pose === 'aim') { shot = last === 'aim' ? shot + dt : T * 0.35; if (shot > T) shot -= T; i.shotAge = shot; i.aim = i.dir + 0.25; } else { i.shotAge = 99; i.aim = i.dir; }
      if (pose === 'q' || pose === 'r' || pose === 'cheer') { again -= dt; if (pose !== last || again <= 0) { f.play(pose as PerfName, i.dir); again = (f.perf?.dur ?? 1) + 1.1; } } last = pose; f.update(Math.min(dt, 0.05), i);
    },
    dispose() { f.dispose(); geo.dispose(); mat.dispose(); bt.tex.dispose(); m.dispose(); object.removeFromParent(); }, 
  };
  void TAU;
}
