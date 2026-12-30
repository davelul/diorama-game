/** Light and stitching on the ground: halo and pour gauge round a plot, basted range rings. Projected through the opaque depth, so it follows any terrain. One instanced draw. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms } from '../fx/common';

const CAP = 48, ST = 16;
export const RING = { RANGE: 0, ROUND: 1, SILL: 2, SPOT: 3 } as const;
const VERT = /* glsl */`
attribute vec4 d0, d1, d2, d3; varying vec3 vW; varying vec4 v0, v1, v2, v3; varying float vPx; uniform vec2 uResolution;
void main(){ float R = d1.x, h = d0.w < .5 ? min(9., 2.5 + R*.45) : 1.6; vec3 q = position*vec3(R, h, R)*2.; vec3 w = q + d0.xyz; vW = w; v0 = d0; v1 = d1; v2 = d2; v3 = d3; vPx = 2./(projectionMatrix[1][1]*uResolution.y); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`;
const FRAG = /* glsl */`
varying vec3 vW; varying vec4 v0, v1, v2, v3; varying float vPx;
${FX_PARS}${FX_FRAG}
float cap(vec2 p, float h, float r){ p.x = max(0., abs(p.x) - h); return length(p) - r; }
void main(){
  float dz = sceneDepth(); vec3 ray = vW - cameraPosition, fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vec3 P = cameraPosition + ray*(dz/dot(ray, fwd)); vec2 q = P.xz - v0.xz; float R = v1.x; if (max(abs(q.x), abs(q.y)) > R) discard;
  float above = P.y - groundY(P.xz), fit = (1. - smoothstep(.45, .8, above))*smoothstep(-1.4, -.7, above)*smoothstep(0., .5, boundD(P.xz)); if (fit < .01) discard;
  int ty = int(v0.w + .5); vec3 C = v2.rgb; float al = v2.a, px = max(vPx*dz, .004)*.8, d = length(q); vec3 lit = uSunColor*max(uSunDir.y, .12)*sunVis(P + vec3(0., .06, 0.))/PI + uSkyMid*.55 + uSkyTop*.3, bg = texture(tOpaque, gl_FragCoord.xy/uResolution).rgb; vec4 o = vec4(0.);
  if (ty == ${RING.RANGE}) {
    float r = v1.y*v1.z, x = d - r, a = atan(q.y, q.x), n = max(12., floor(TAU*v1.y/1.05)), per = TAU*r/n, s = (fract(a/TAU*n + uFx*.16) - .5)*per;
    float th = cap(vec2(s, x), per*.29, .055*v1.w), tw = .5 + .5*sin((s*18. + x*26.)), thr = 1. - smoothstep(-px, px, th), sh = (1. - smoothstep(-.02, .11, cap(vec2(s, x), per*.29, .06*v1.w)))*.5;
    float in_ = smoothstep(px, -px, x), glowIn = in_*(.05 + .22*exp((x)*.85)), rim = exp(-abs(x)*5.)*.25;
    o.rgb = (bg + .015)*C*(glowIn + rim)*1.5*al; o.a = sh*al; o.rgb = o.rgb*(1. - o.a); vec3 T = C*(lit*(.75 + .5*tw) + .16*uInvExp); o = vec4(T, 1.)*thr*al + o*(1. - thr*al);
  } else if (ty == ${RING.SPOT}) {
    float g = exp(-d*d*2.6/(R*R*.25)); o = vec4((bg + .02)*C*g*al*2.2, 0.);
  } else {
    float s; float u; float gate;
    if (ty == ${RING.ROUND}) { s = d - v1.y; u = fract(.5 + atan(q.x, q.y)/TAU); u = 1. - u; gate = TAU*v1.y; }
    else { float cs = cos(v3.z), sn = sin(v3.z); vec2 l = vec2(q.x*cs - q.y*sn, q.x*sn + q.y*cs); vec2 e = abs(l) - vec2(v1.y - .3, v1.z - .3); s = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .3; u = clamp(l.x/(2.*v1.y) + .5, 0., 1.); gate = 2.*v1.y; }
    float k = v3.x, sel = v3.y, br = v3.w, outer = smoothstep(-.02, .05, s);
    float halo = (exp(-max(s, 0.)*2.6)*.9 + exp(-abs(s - .05)*16.)*1.1)*outer; float sweep = pow(.5 + .5*cos((u - uFx*.09)*TAU*2.), 10.); halo *= .55 + br*(.35 + .6*sweep);
    o.rgb = (bg*1.3 + .02 + .05*uInvExp)*C*halo*al;
    if (sel > .01) { // the gauge: engraved groove, gold runs into it
      float m = abs(s - .2) - .062, g = (1. - smoothstep(-px, px, m))*sel, sh = (1. - smoothstep(0., .1, m))*.45*sel, on = smoothstep(px/gate*2., -px/gate*2., u - k)*step(.001, k), tick = smoothstep(.46, .5, abs(fract(u*24.) - .5));
      float head = exp(-abs(u - k)*gate*4.)*step(.001, k)*step(k, .999); vec3 groove = vec3(.05, .035, .02)*lit*(1. + tick*3.); float pulse = .85 + .15*sin(uFx*7. - u*30.);
      vec3 gold = C*(lit*.9 + (.55*pulse + head*2.2)*uInvExp); vec3 cc = mix(groove, gold, on); o = vec4(cc, 1.)*g*.92 + o*(1. - max(g*.92, sh*.8)) ; o.a = max(o.a, sh*.8*(1. - g)); o.rgb += C*(exp(-abs(s - .2)*5.)*(head*.9 + on*.16))*sel*uInvExp*.6*al;
    }
  }
  o *= fit; if (max(o.a, max(o.r, max(o.g, o.b))) < .0015) discard; gl_FragColor = o;
}`;
export class Rings {
  readonly mesh: THREE.Mesh; private buf = new Float32Array(CAP * ST); private ib: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); private n = 0;
  constructor(scene: THREE.Scene) {
    const box = new THREE.BoxGeometry(1, 1, 1); this.geo.setIndex(box.index); this.geo.setAttribute('position', box.attributes.position); this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 4; i++) this.geo.setAttribute('d' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthTest: false, name: 'plot-rings' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -6; this.mesh.layers.set(LAYER.FX); scene.add(this.mesh);
  }
  private put(ty: number, x: number, y: number, z: number, a: number, b: number, c: number, d: number, col: THREE.Color, al: number, e = 0, f = 0, g = 0, h = 0): void { if (this.n >= CAP || al < 0.004) return; const o = this.n++ * ST; this.buf.set([x, y, z, ty, a, b, c, d, col.r, col.g, col.b, al, e, f, g, h], o); }
  /** stitched circle; `grow` 0..1+ scales it while it opens */
  range(x: number, y: number, z: number, r: number, c: THREE.Color, al: number, grow = 1, w = 1): void { this.put(RING.RANGE, x, y, z, r * Math.max(1, grow) + 0.5, r, grow, w, c, al); }
  round(x: number, y: number, z: number, r: number, c: THREE.Color, al: number, k: number, sel: number, live: number): void { this.put(RING.ROUND, x, y, z, r + 1.7, r, 0, 0, c, al, k, sel, 0, live); }
  sill(x: number, y: number, z: number, hx: number, hz: number, rot: number, c: THREE.Color, al: number, k: number, sel: number, live: number): void { this.put(RING.SILL, x, y, z, hx + 1.7, hx, hz, 0, c, al, k, sel, rot, live); }
  spot(x: number, y: number, z: number, r: number, c: THREE.Color, al: number): void { this.put(RING.SPOT, x, y, z, r, 0, 0, 0, c, al); }
  flush(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * ST); this.ib.needsUpdate = true; } this.n = 0; }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
