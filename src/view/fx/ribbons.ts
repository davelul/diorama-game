/** Camera-facing strips rebuilt every frame: lightning, red thread, arrow streaks, the Wild Hunt's wake. One draw call, no allocation. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms } from './common';

export const RB = { BOLT: 0, THREAD: 1, STREAK: 2, LIGHT: 3 } as const;
const CAP = 5200, ST = 16;
const VERT = /* glsl */`
attribute vec4 r0, r1, r2, r3; varying vec4 vC, vS; varying vec2 vU; varying vec3 vP; uniform vec2 uResolution; varying float vK;
void main(){ vec4 h = viewMatrix * vec4(r0.xyz, 1.); vec3 t = mat3(viewMatrix) * r1.xyz; vec3 n = cross(normalize(t + 1e-5), normalize(-h.xyz)); float l = length(n); n = l > 1e-4 ? n / l : vec3(1., 0., 0.); float px = -2. * h.z / (projectionMatrix[1][1] * uResolution.y), w = max(r3.y, px * .8); vK = min(1., r3.y / w); h.xyz += n * r1.w * w; vC = r2; vS = r3; vU = vec2(r1.w, r0.w); vP = r0.xyz; gl_Position = projectionMatrix * h; }`;
const FRAG = /* glsl */`
varying vec4 vC, vS; varying vec2 vU; varying vec3 vP; varying float vK;
${FX_PARS}${FX_FRAG}
void main(){ float x = abs(vU.x), a = vC.a * vK; int kd = int(vS.x + .5); if (a < .003) discard;
  if (kd == 0) { float core = smoothstep(.2, .05, x), halo = pow(1. - x, 3.); gl_FragColor = vec4((vec3(1.) * core * 1.4 + vC.rgb * (halo * .55 + core)) * vS.w * a, 0.); return; }
  if (kd == 1) { float tw = .5 + .5 * sin((vU.y * 34. + vU.x * 2.2)); float nl = sqrt(max(0., 1. - x * x)); vec3 lit = uSunColor * max(uSunDir.y, .15) / PI * (.35 + .65 * nl) + uSkyMid * .6; vec3 c = vC.rgb * lit * mix(.62, 1.15, tw) * mix(.7, 1., nl) + vC.rgb * vS.w; float aa = 1. - smoothstep(.75, 1., x); gl_FragColor = vec4(c * a * aa, a * aa); return; }
  if (kd == 2) { float f = 1. - x * x; if (vS.w == 0.) f *= .55 + .75 * texture(tFxN, vec2(vU.y * .05, vU.x * .13 + vC.r * 3.)).r; vec3 c = vC.rgb * (uSunColor * .3 + uSkyMid * .6); gl_FragColor = vec4(c * f * a + vC.rgb * vS.w * f * a, a * f * (vS.w > 0. ? .2 : 1.)); return; }
  float n = texture(tFxN, vec2(vU.y * .12 - uFx * .25, vU.x * .16 + vS.z)).r, n2 = texture(tFxN, vec2(vU.y * .3 - uFx * .6, vU.x * .3 + vS.z)).g; float f = pow(max(0., 1. - x), 1.5) * smoothstep(.25, .75, n + n2 * .35); gl_FragColor = vec4(vC.rgb * vS.w * f * a * softFade(.5), 0.); }`;

export class Ribbons {
  readonly mesh: THREE.Mesh; private buf = new Float32Array(CAP * ST); private ib: THREE.InterleavedBuffer; private geo = new THREE.BufferGeometry(); private idx = new Uint16Array(CAP * 3); private ix: THREE.BufferAttribute;
  private nv = 0; private ni = 0; private kind = 0; private w = 0; private r = 0; private g = 0; private b = 0; private a = 0; private glow = 0; private seed = 0; private c = 0; private lx = 0; private ly = 0; private lz = 0; private s = 0;
  constructor(scene: THREE.Scene) {
    this.ib = new THREE.InterleavedBuffer(this.buf, ST); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 4; i++) this.geo.setAttribute('r' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.setAttribute('position', new THREE.InterleavedBufferAttribute(this.ib, 3, 0));
    this.ix = new THREE.BufferAttribute(this.idx, 1); this.ix.setUsage(THREE.DynamicDrawUsage); this.geo.setIndex(this.ix); this.geo.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, name: 'fx-ribbons' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 40; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  begin(kind: number, halfWidth: number, c: THREE.Color, alpha: number, glow = 0, seed = 0): void { this.kind = kind; this.w = halfWidth; this.r = c.r; this.g = c.g; this.b = c.b; this.a = alpha; this.glow = glow; this.seed = seed; this.c = 0; this.s = 0; }
  /** next point; `ka`, `kw` scale alpha and width here */
  pt(x: number, y: number, z: number, ka = 1, kw = 1): void {
    if (this.nv + 2 > CAP) return; const f = this.buf, v = this.nv; let tx = 0, ty = 1, tz = 0;
    if (this.c > 0) { tx = x - this.lx; ty = y - this.ly; tz = z - this.lz; this.s += Math.hypot(tx, ty, tz); }
    for (let k = 0; k < 2; k++) { const o = (v + k) * ST; f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = this.s; f[o + 4] = tx; f[o + 5] = ty; f[o + 6] = tz; f[o + 7] = k ? 1 : -1; f[o + 8] = this.r; f[o + 9] = this.g; f[o + 10] = this.b; f[o + 11] = this.a * ka; f[o + 12] = this.kind; f[o + 13] = this.w * kw; f[o + 14] = this.seed; f[o + 15] = this.glow; }
    if (this.c > 0) { // smooth the previous tangent, link the quad
      for (let k = 0; k < 2; k++) { const o = (v - 2 + k) * ST; if (this.c === 1) { f[o + 4] = tx; f[o + 5] = ty; f[o + 6] = tz; } else { const l0 = Math.hypot(f[o + 4], f[o + 5], f[o + 6]) || 1, l1 = Math.hypot(tx, ty, tz) || 1; f[o + 4] = f[o + 4] / l0 + tx / l1; f[o + 5] = f[o + 5] / l0 + ty / l1; f[o + 6] = f[o + 6] / l0 + tz / l1; } }
      const i = this.idx, n = this.ni; i[n] = v - 2; i[n + 1] = v - 1; i[n + 2] = v; i[n + 3] = v - 1; i[n + 4] = v + 1; i[n + 5] = v; this.ni += 6;
    }
    this.lx = x; this.ly = y; this.lz = z; this.c++; this.nv += 2;
  }
  flush(): void { const n = this.nv, i = this.ni; this.nv = this.ni = 0; this.geo.setDrawRange(0, i); this.mesh.visible = i > 0; if (!i) return; this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; this.ix.clearUpdateRanges(); this.ix.addUpdateRange(0, i); this.ix.needsUpdate = true; }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
