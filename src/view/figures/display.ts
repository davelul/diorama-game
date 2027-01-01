/** Wardens on their stone: a low round of carved stone with a line of light in the player's colour, for choosing a Warden, the menu and the end of a run. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { Act, type ActPose } from './act';
import { FigureBuilder, M, geo, lathe, loft } from './builder';
import type { Expression } from './face';
import { HeroFigure, type HeroSpec } from './figure';
import { figUniforms, figureDepth, figureMaterial } from './material';
import { BoneTexture, Rig } from './rig';

/** 'startle' | 'victory' | 'defeat' | 'hello' … see ActPose; performances replay with a pause, victory and defeat are held */
export type DisplayPose = ActPose;
export interface HeroDisplay { object: THREE.Object3D; figure: HeroFigure; update(dt: number, pose?: DisplayPose): void; setColor(color: THREE.ColorRepresentation): void; /** keep one face, or null for the natural one */ setExpression(e: Expression | null): void; dispose(): void }
/** height of the base: the figure stands this far above the group's origin */
export const BASE_H = 0.17;

/** a flat triangle in the floor, right way up */
const tri = (a: [number, number], b: [number, number], c: [number, number], y: number, flip: boolean): THREE.BufferGeometry => geo([a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]], [0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 1, 1], flip ? [0, 1, 2] : [0, 2, 1]);

export function makeDisplay(spec: HeroSpec, color: THREE.ColorRepresentation): HeroDisplay {
  const object = new THREE.Group(), f = new HeroFigure(spec, color), rig = new Rig([{ name: 'fig', at: [0, 0, 0] }]), b = new FigureBuilder(rig), H = BASE_H;
  const o = { bone: 'fig', ao: '' } as const, STONE = '#bcb5cb', SIDE = '#8a84a2', DEEP = '#4f4a68', N = 48;
  // two steps of pale stone: a rough foot with eight notches, a smooth drum with runes cut into it
  b.add(loft([{ y: 0, w: 0.668 }, { y: 0.012, w: 0.690 }, { y: 0.052, w: 0.682 }, { y: 0.064, w: 0.664 }], { seg: N, sub: 1, warp: (p, a) => { const k = 1 - 0.052 * Math.pow(Math.max(0, Math.cos(a * 4)), 26); p.x *= k; p.z *= k; } }), { ...o, mat: M.flat, color: SIDE }); b.add(lathe([[0.668, 0.064, 0], [0.600, 0.066]], N), { ...o, mat: M.flat, color: STONE, ink: 0.5 });
  b.add(lathe([[0.604, 0.064, 0], [0.604, H - 0.022, 0]], N), { ...o, mat: M.flat, color: SIDE, pat: 'runes', pal: 'steel', uv: (p, u) => [u * 26, (p.y - 0.070) / (H - 0.040 - 0.070)] }); b.add(lathe([[0.604, H - 0.022, 0], [0.586, H, 0], [0.520, H]], N), { ...o, mat: M.flat, color: STONE, ink: 0.7 });
  // the line of light lies in a groove of its own
  b.add(lathe([[0.522, H, 0], [0.514, H - 0.012, 0], [0.486, H - 0.012, 0], [0.478, H]], N), { ...o, mat: M.flat, color: DEEP, ink: 0.3 }); b.add(lathe([[0.513, H - 0.0095, 0], [0.487, H - 0.0095]], N), { ...o, mat: M.glow, glow: 0.95, tint: true, ink: 0 }); b.add(lathe([[0.480, H, 0], [0, H]], N), { ...o, mat: M.flat, color: STONE, ink: 0.4 });
  b.add(lathe([[0.6065, H - 0.040, 0], [0.6065, H - 0.026]], N), { ...o, mat: M.glow, glow: 0.9, tint: true, ink: 0 }); // and once more around the drum, for those who look from the front
  // a compass star, worn by everybody who stood here before
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, l = i % 2 ? 0.27 : 0.42, w = i % 2 ? 0.055 : 0.075; for (const k of [1, -1]) b.add(tri([0, 0], [Math.sin(a) * l, Math.cos(a) * l], [Math.sin(a + k * 0.785 * 0.5) * w * 1.25, Math.cos(a + k * 0.785 * 0.5) * w * 1.25], H + 0.0015, k > 0), { ...o, mat: M.flat, color: k > 0 ? '#9a92b2' : '#d8d2e4', ink: 0 }); }
  const bt = new BoneTexture(1, 1); bt.put(rig, 0); const u = figUniforms(bt), mat = figureMaterial(u), geo = b.build({ ao: false }), m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = figureDepth(mat); m.layers.set(LAYER.OPAQUE); u.uPlayer.value.set(color); u.uFx.value.z = 1;
  f.object.position.y = H; object.add(m, f.object); const act = new Act(f);
  return {
    object, figure: f, setColor: (c) => { f.setColor(c); u.uPlayer.value.set(c); }, setExpression: (e) => { f.faceLock = e; }, update: (dt, pose = 'idle') => act.step(dt, pose),
    dispose() { f.dispose(); geo.dispose(); mat.dispose(); bt.tex.dispose(); m.dispose(); object.removeFromParent(); },
  };
}
