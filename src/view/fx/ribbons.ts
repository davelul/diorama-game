/** Strips that face the viewer, rebuilt every frame: lightning, red thread, arrow streaks, brush strokes. Flat paint with a hard edge. One draw call, no allocation. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms } from './common';

export const RB = {
  /** white core, coloured body, thin flat aura; glow 0 = the dark drawing in between */ BOLT: 0,
  /** two-ply thread */ THREAD: 1,
  /** clean tapered streak; `glow` > 0 = with a white heart */ STREAK: 2,
  /** broad brush of light that dries out toward the tail */ LIGHT: 3,
  /** the same in matt paint */ BRUSH: 4,
} as const;
const CAP = 5200, ST = 16;
const VERT = /* glsl */`
attribute vec4 r0, r1, r2, r3; varying vec4 vC, vS; varying vec2 vU; varying vec3 vP; uniform vec2 uResolution; varying float vK;
void main(){ vec4 h = viewMatrix * vec4(r0.xyz, 1.); vec3 t = mat3(viewMatrix) * r1.xyz; vec3 n = cross(normalize(t + 1e-5), normalize(-h.xyz)); float l = length(n); n = l > 1e-4 ? n / l : vec3(1., 0., 0.); float px = -2. * h.z / (projectionMatrix[1][1] * uResolution.y), w = max(r3.y, px * .8); vK = min(1., r3.y / w); h.xyz += n * r1.w * w; vC = r2; vS = r3; vU = vec2(r1.w, r0.w); vP = r0.xyz; gl_Position = projectionMatrix * h; }`;
const FRAG = /* glsl */`
varying vec4 vC, vS; varying vec2 vU; varying vec3 vP; varying float vK;
${FX_PARS}${FX_FRAG}
void main(){ float x = abs(vU.x), fw = max(fwidth(vU.x), 1e-4), a = vC.a * vK; int kd = int(vS.x + .5); if (a < .004) discard; vec3 c;
  #define IN(e) clamp(((e) - x) / fw + .5, 0., 1.)
  if (kd == 0) { float body = IN(.62), core = IN(.30) * step(.01, vS.w); c = celGlow(mix(vC.rgb, vec3(1.), core)); a *= max(body, .20 * IN(.96) * step(.01, vS.w)); gl_FragColor = vec4(c * a, a); return; }
  if (kd == 1) { float tw = step(.5, fract(vU.y * 2.6 + vU.x * .4)); c = celMatter(vC.rgb * mix(.66, 1.12, tw), 1.) + celGlow(vC.rgb) * vS.w; a *= IN(.94); gl_FragColor = vec4(c * a, a); return; }
  if (kd == 2) { c = vS.w > 0. ? celGlow(mix(vC.rgb, vec3(1.), IN(.46) * .85)) : celMatter(vC.rgb, 1.); a = min(a * 1.6, 1.) * IN(.94); gl_FragColor = vec4(c * a, a); return; }
  float h = texture(tFxN, vec2(vU.y * .035 + vS.z, vU.x * .42 + vS.z * 5.)).r, dry = smoothstep(.75, .1, a), t = mix(-.1, .78, dry) + .28 * x * x; float in_ = clamp((h - t) / max(fwidth(h - t), 1e-4) + .5, 0., 1.) * IN(.97);
  float heart = clamp((h - t - .22) / max(fwidth(h - t), 1e-4) + .5, 0., 1.) * IN(.6); c = kd == 3 ? celGlow(mix(vC.rgb, vec3(1.), heart * .75)) : mix(celMatter(vC.rgb, 0.), celMatter(vC.rgb, 1.), heart); a = in_ * min(1., vC.a * 5.) * vK * (kd == 3 ? .92 : 1.); gl_FragColor = vec4(c * a, a); }`;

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
