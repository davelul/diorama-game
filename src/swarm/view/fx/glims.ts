/**
 * Glimmers, the light one climbs by: small cut stones with an ink line and a cross of light that winks, each on its own beat.
 * Cut, outlined and cold in colour, so nobody takes them for fireflies (round, green-gold, no line). On the way home the stone turns into the head of a streak. Hundreds in one draw call; the whole drawing is in the shader.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms } from '@/view/fx/common';

const VERT = /* glsl */`
attribute vec4 g0, g1, g2; varying vec2 vUv; flat varying vec4 vG; varying float vPx; uniform vec2 uResolution; ${FX_PARS}
void main(){ vec4 h = viewMatrix * vec4(g0.xyz, 1.); h.z += 1.1; float px = -2. * h.z / (projectionMatrix[1][1] * uResolution.y), s = max(g0.w, px * 4.6); vec2 c = position.xy, tail = -(viewMatrix * vec4(g1.xyz, 0.)).xy; float l = length(tail); vec2 up = vec2(0., 1.);
  if (g2.y > 0. && l > s * .3) { up = -tail / l; float a = c.y < 0. ? -(l / s) - 1.2 : 2.1; h.xy += up * a * s + vec2(up.y, -up.x) * c.x * 2.1 * s; vUv = vec2(c.x * 2.1, a); }
  else { h.xy += c * 2.1 * s; vUv = c * 2.1; l = 0.; }
  vG = vec4(g2.x, g1.w, l / s, g2.z); vPx = px / s; gl_Position = projectionMatrix * h; }`;
const FRAG = /* glsl */`
varying vec2 vUv; flat varying vec4 vG; varying float vPx; ${FX_PARS}
void main(){ vec2 p = vUv; int t = int(vG.x + .5); float seed = vG.y, len = vG.z, w = vPx * .75; vec4 o = vec4(0.);
  vec3 lo = t == 0 ? vec3(.02, .36, .80) : t == 1 ? vec3(.30, .09, .78) : vec3(.86, .16, .42), md = t == 0 ? vec3(.10, .72, 1.) : t == 1 ? vec3(.56, .33, 1.) : vec3(1., .50, .62), hi = t == 0 ? vec3(.72, .97, 1.) : t == 1 ? vec3(.90, .82, 1.) : vec3(1., .95, .80);
  #define A(d) clamp((d) / w + .5, 0., 1.)
  if (len > 0. && p.y < .2) { float v = clamp(1. + p.y / (len + 1.), 0., 1.), th = .62 * v * v, a = A(th - abs(p.x)); o = vec4(celGlow(mix(md, hi, A(th * .45 - abs(p.x)))) * a, a) * min(1., v * 2.5); }
  float wd = .58, d; if (t == 0) { vec2 a = abs(p); d = (1. - a.x / wd - a.y) * .5; } else if (t == 1) { /* a brilliant: flat crown, broad girdle, point below */ float x = abs(p.x); d = min(min(.62 - p.y, (1.30 - x - (p.y - .18) * 1.1) * .67), (1.13 - x + (p.y - .18) * .88) * .75); } else { float an = atan(p.x, p.y), f = abs(fract(an / TAU * 5. + .5) - .5) / 5. * TAU, r = length(p); vec2 q = r * vec2(cos(f), sin(f)), T = vec2(1.08, 0.), B = .56 * vec2(cos(PI / 5.), sin(PI / 5.)), e = normalize(B - T); d = -dot(q - T, vec2(e.y, -e.x)); }
  float ink = A(d + .17), body = A(d); if (ink > 0.) { float tone = p.x + p.y * .35 < 0. ? 1. : 0., low = step(p.y, t == 1 ? .18 : -.12); if (t == 1) tone = step(abs(p.x + .22 * (1. - low)), .34 * (1. - low) + .30 * low * (1. + p.y)); vec3 c = mix(mix(md, lo, low), mix(hi, md, low), tone); if (t == 2) c = mix(md, hi, A(d - .16)); vec4 g = vec4(vec3(.012, .012, .05) * uInvExp * ink * .92, ink * .92); g = vec4(celGlow(c) * body, body) + g * (1. - body); o = g + o * (1. - g.a); }
  float b = fract(uFx * .42 + seed), wink = len > 0. ? .55 : pow(max(0., 1. - abs(b - .12) * 9.), 1.5); if (wink > .02) { vec2 q = abs(p - vec2(-.14, .24)), n = q; float cr = max(A((1.75 * wink - q.y) * .10 - q.x), A((1.25 * wink - q.x) * .10 - q.y)); o = vec4(celGlow(vec3(1.)) * cr, cr) + o * (1. - cr); }
  o *= vG.w; if (o.a < .01) discard; gl_FragColor = o; }`;
const ST = 12;
export class Glims {
  readonly mesh: THREE.Mesh; private buf: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry; private n = 0;
  constructor(scene: THREE.Scene, private cap: number, order: number) {
    this.buf = new Float32Array(cap * ST); this.geo = new THREE.InstancedBufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 3; i++) this.geo.setAttribute('g' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, name: 'swarm-glims' }));
    this.mesh.name = 'swarm-glims'; this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  /** (tx, ty, tz) = the way it has come lately, only read in flight */
  push(tier: number, x: number, y: number, z: number, size: number, seed: number, alpha: number, flying = false, tx = 0, ty = 0, tz = 0): void {
    if (this.n >= this.cap) return; const b = this.buf, o = this.n++ * ST; b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = size; b[o + 4] = tx; b[o + 5] = ty; b[o + 6] = tz; b[o + 7] = seed; b[o + 8] = tier; b[o + 9] = flying ? 1 : 0; b[o + 10] = alpha; b[o + 11] = 0;
  }
  get count(): number { return this.n; }
  flush(): void { const n = this.n; this.n = 0; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; } }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
