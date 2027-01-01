/** The solid things of the night, in one place: the lists of names (forms/), and the batch that draws them. */
import type * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { Solids } from '@/view/fx/solids';
import { SHOULDER, WINGED } from './forms/small';

export { SB, smallShapes } from './forms/small';
export { ST, thingShapes } from './forms/things';
export { SP, placeShapes } from './forms/places';

/** Birds beat their wings: whatever lies farther from the middle than the shoulder turns about it by `c1.r`, the tip a little more than the root. One bird, one instance. */
const WINGS: Patch = {
  key: 'nightwings',
  vertexPars: `float beat(float x){ return (iB.w > ${WINGED[0]}. - .5 && iB.w < ${WINGED[WINGED.length - 1]}. + .5) ? iA.r * smoothstep(0., .12, abs(x) - ${SHOULDER.toFixed(3)}) * (1. + .35 * max(0., abs(x) - .4)) : 0.; }`,
  vertexNormal: 'float bx_ = shp(0).x, ba_ = beat(bx_) * sign(bx_), bc_ = cos(ba_), bs_ = sin(ba_); objectNormal.xy = vec2(objectNormal.x * bc_ - objectNormal.y * bs_, objectNormal.x * bs_ + objectNormal.y * bc_);',
  vertexPos: `float bx_ = transformed.x, sg_ = sign(bx_), ba_ = beat(bx_); if (abs(ba_) > 1e-4) { float d_ = abs(bx_) - ${SHOULDER.toFixed(3)}; transformed.x = sg_ * (${SHOULDER.toFixed(3)} + d_ * cos(ba_)); transformed.y += d_ * sin(ba_); }`,
};

export class Lit extends Solids {
  constructor(...a: ConstructorParameters<typeof Solids>) { super(...a); if (a[3] === 'swarm-small') { const m = this.mesh.material as THREE.Material; patchMaterial(m, ...(m.userData.patches as Patch[]), WINGS); } }
  /** glow is counted in tenths here, see Shape in forms/bench.ts */
  override push(shape: number, x: number, y: number, z: number, qx: number, qy: number, qz: number, qw: number, sx: number, sy: number, sz: number, c1: THREE.Color, c2: THREE.Color = c1, glow = 1): void { super.push(shape, x, y, z, qx, qy, qz, qw, sx, sy, sz, c1, c2, glow * 0.1); }
}
