/**
 * Swept strokes of a blade, drawn in the world where the blade really goes: a crescent that runs ahead, hangs for a moment and dries out from behind. One draw call, and only while a stroke is in the air.
 * Painted like porcelain that was mended: ink round the edge, a body of colour, a core of another. Never plain white, or it is gone on snow.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms } from './common';

export const ARC = { /** level, from the right to the left of whoever strikes (side 1) or back again (side −1) */ SWEEP: 0, /** from behind the head down to the ground in front */ CHOP: 1, /** once all the way round */ ROUND: 2 } as const;
export interface Arc { kind: number; /** who it follows, −1 = nobody */ by: number; x: number; y: number; z: number; dir: number; reach: number; half: number; side: number; t: number; dur: number; c: THREE.Color; edge: THREE.Color; alpha: number; seed: number }
const CAP = 14, ST = 20, NU = 44, NV = 3;
const VERT = /* glsl */`
attribute vec4 a0, a1, a2, a3, a4; varying vec2 vU; varying vec3 vP; varying float vS; flat varying vec4 vA, vC, vE;
void main(){
  float k = a1.z, kd = a2.x, s = uv.x, v = uv.y, reach = a1.x, H = a1.y;
  float hd = 1. - pow(1. - clamp(k / .40, 0., 1.), 2.4), tl = pow(clamp((k - .24) / .76, 0., 1.), 1.5), u = mix(tl, hd, s);
  float w = pow(max(sin(PI * pow(s, 1.55)), 0.), .72) * (1. - .55 * tl) * (kd > 1.5 ? .46 : kd > .5 ? .44 : .56), r = reach * (1. - w * (1. - v));
  vec3 p; float d = a0.w;
  if (kd > .5 && kd < 1.5) { float f = mix(2.25, -.24, u); vec3 fw = vec3(sin(d), 0., cos(d)), sd = vec3(cos(d), 0., -sin(d)); p = fw * cos(f) * r + vec3(0., 1., 0.) * sin(f) * r * .92 + sd * (1. - v) * w * reach * .34 * a2.w; }
  else { float a = a2.w * mix(-H, H, u), b = d + a; p = vec3(sin(b) * r, (kd > 1.5 ? .10 * sin(a) : .30 * a2.w * a / max(H, .1)) * r * .42, cos(b) * r); }
  vU = vec2(u, v); vS = s; vA = vec4(k, a2.y, a2.z, kd); vC = a3; vE = a4; vP = a0.xyz + p; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`.replace('PI', '3.14159265');
const FRAG = /* glsl */`
varying vec2 vU; varying vec3 vP; varying float vS; flat varying vec4 vA, vC, vE;
${FX_PARS}${FX_FRAG}
void main(){ float k = vA.x, v = vU.y, dry = smoothstep(.22, 1., k), n = texture(tFxN, vec2(vU.x * .42 + vA.y, v * .22 + vA.y * 3.)).r, st = texture(tFxN, vec2(vU.x * .10 + vA.y * 2., v * 1.35 + vA.y)).r; /* st: the hairs of the brush, running along the stroke */
  float h = n * .45 + st * .75 + v * .80 + vS * .22 - .52, t = mix(.10, 1.30, dry), all = edge(h - t), lw = max(.075, fwidth(v) * 1.7), body = edge(h - t - .13) * edge(1. - lw - v); if (all < .01) discard; /* what is not body is ink */
  float mid = edge(v - .24 + (st - .5) * .40), heart = edge(v - .70 + .22 * dry + (st - .5) * .40) * edge(h - t - .12); vec3 c = mix(vE.rgb, vC.rgb, mid); c = mix(c, vA.w < .5 ? vec3(1., .66, .16) : vec3(1., .95, .76), heart); /* light strokes are blue with gold in them, heavy ones gold with light in them */ c = mix(vec3(.020, .016, .085), c, body); float a = all * vA.z * mix(.90, 1., mid); gl_FragColor = vec4(celGlow(c) * a, a); }`;

export class Arcs {
  readonly mesh: THREE.Mesh; readonly live: Arc[] = []; private buf = new Float32Array(CAP * ST); private ib: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); private pool: Arc[] = [];
  constructor(scene: THREE.Scene) {
    const P: number[] = [], T: number[] = [], I: number[] = []; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { P.push(0, 0, 0); T.push(i / NU, j / NV); if (i < NU && j < NV) { const a = i * (NV + 1) + j, b = a + NV + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); this.geo.setIndex(I);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 5; i++) this.geo.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, name: 'fx-arcs' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 41; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  /** `delay` seconds from now; (x,y,z) = the shoulder it turns about */
  add(kind: number, by: number, x: number, y: number, z: number, dir: number, reach: number, half: number, side: number, dur: number, c: THREE.Color, edge: THREE.Color, alpha = 1, delay = 0): void {
    if (this.live.length >= CAP) this.pool.push(this.live.shift()!); const a = this.pool.pop() ?? ({} as Arc); a.kind = kind; a.by = by; a.x = x; a.y = y; a.z = z; a.dir = dir; a.reach = reach; a.half = half; a.side = side; a.dur = dur; a.t = -delay; a.c = c; a.edge = edge; a.alpha = alpha; a.seed = Math.random(); this.live.push(a);
  }
  /** whoever strikes keeps walking, and the stroke goes along */
  follow(by: number, x: number, y: number, z: number): void { for (const a of this.live) if (a.by === by) { a.x = x; a.y = y; a.z = z; } }
  flush(dt: number): void {
    let w = 0, n = 0; const b = this.buf; for (const a of this.live) {
      a.t += dt; if (a.t >= a.dur) { this.pool.push(a); continue; } this.live[w++] = a; if (a.t < 0) continue; const o = n++ * ST;
      b[o] = a.x; b[o + 1] = a.y; b[o + 2] = a.z; b[o + 3] = a.dir; b[o + 4] = a.reach; b[o + 5] = a.half; b[o + 6] = a.t / a.dur; b[o + 7] = a.dur; b[o + 8] = a.kind; b[o + 9] = a.seed; b[o + 10] = a.alpha; b[o + 11] = a.side; b[o + 12] = a.c.r; b[o + 13] = a.c.g; b[o + 14] = a.c.b; b[o + 15] = 0; b[o + 16] = a.edge.r; b[o + 17] = a.edge.g; b[o + 18] = a.edge.b; b[o + 19] = 0;
    } this.live.length = w; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; }
  }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
