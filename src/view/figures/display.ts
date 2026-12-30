/** Heroes on a shelf: a round painted base in the player's colour, for choosing a hero, the menu and the end of a run. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { Act, type ActPose } from './act';
import { FigureBuilder, M, lathe } from './builder';
import type { Expression } from './face';
import { HeroFigure, type HeroSpec } from './figure';
import { figUniforms, figureDepth, figureMaterial } from './material';
import { BRASS } from './parts';
import { BoneTexture, Rig } from './rig';

/** 'startle' | 'victory' | 'defeat' | 'hello' … see ActPose; performances replay with a pause, victory and defeat are held */
export type DisplayPose = ActPose;
export interface HeroDisplay { object: THREE.Object3D; figure: HeroFigure; update(dt: number, pose?: DisplayPose): void; setColor(color: THREE.ColorRepresentation): void; /** keep one face, or null for the natural one */ setExpression(e: Expression | null): void; dispose(): void }
/** height of the base: the figure stands this far above the group's origin */
export const BASE_H = 0.17;

export function makeDisplay(spec: HeroSpec, color: THREE.ColorRepresentation): HeroDisplay {
  const object = new THREE.Group(), f = new HeroFigure(spec, color), rig = new Rig([{ name: 'fig', at: [0, 0, 0] }]), b = new FigureBuilder(rig), H = BASE_H;
  b.add(lathe([[0, 0], [0.655, 0, 0.012], [0.665, 0.020, 0.012], [0.665, 0.058, 0.010], [0.630, 0.070, 0]], 40), { bone: 'fig', mat: M.enamel, color: '#fff4dc', ao: '' });
  b.add(lathe([[0.630, 0.070, 0], [0.630, H - 0.034, 0], [0.612, H, 0.010], [0.545, H, 0]], 40), { bone: 'fig', mat: M.enamel, tint: true, ao: '' });
  b.add(lathe([[0.547, H - 0.001, 0], [0, H - 0.001]], 40), { bone: 'fig', mat: M.cloth, color: '#fff4dc', ao: '', ink: 0.4 }); b.add(lathe([[0.628, 0.076], [0.642, 0.080, 0], [0.642, 0.096, 0], [0.628, 0.100]], 40), { bone: 'fig', mat: M.brass, color: BRASS, ao: '' });
  const bt = new BoneTexture(1, 1); bt.put(rig, 0); const u = figUniforms(bt), mat = figureMaterial(u), geo = b.build({ ao: false }), m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = figureDepth(mat); m.layers.set(LAYER.OPAQUE); u.uPlayer.value.set(color);
  f.object.position.y = H; object.add(m, f.object); const act = new Act(f);
  return {
    object, figure: f, setColor: (c) => { f.setColor(c); u.uPlayer.value.set(c); }, setExpression: (e) => { f.faceLock = e; }, update: (dt, pose = 'idle') => act.step(dt, pose),
    dispose() { f.dispose(); geo.dispose(); mat.dispose(); bt.tex.dispose(); m.dispose(); object.removeFromParent(); },
  };
}
