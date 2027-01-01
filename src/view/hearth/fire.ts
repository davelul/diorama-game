/**
 * The light round a star: drawn, not simulated. One draw call of flat pictures turned to the eye: a few broad rays of warm white, sparks that rise, a four-pointed glint and, only when something great happens,
 * a ring that runs out flat over the island and a pillar of light into the sky. The flames themselves are geometry and belong to the sun behind the star (crystal.ts, `sunDisc`): no cards, so no card edges.
 * Colours and state come from the crystal it belongs to (crystal.ts), so the two can never disagree about how the star is doing.
 */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER } from '@/render/shared';
import type { CrystalMaterial } from './crystal';

const P = { HALO: 0, SPARK: 2, GLINT: 3, PILLAR: 4, WAVE: 5 } as const;
const VERT = /* glsl */`
attribute vec3 aQ; // what, which one, of how many
uniform vec3 uHeart; uniform vec4 uMove, uState, uMore; varying vec2 vU; varying vec3 vQ; varying float vK;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){
  int k = int(aQ.x + .5); vQ = aQ; vK = 1.; float S = uMore.x, hp = uState.w, fl = uState.z; vec3 c = (modelMatrix*vec4(uHeart - vec3(0., uMove.w, 0.), 1.)).xyz; vec2 q = position.xy; vU = q; vec4 v = viewMatrix*vec4(c, 1.);
  if (k == 0) { q *= 5.2*(1. + .03*uState.x + .5*fl)*mix(.6, 1., hp)*(1. + .12*uMore.y); v.xy += q*S; v.z -= 1.1*S; }
  else if (k == 2) { float sd = h1(aQ.y + 3.), sp = .20 + .16*h1(aQ.y*1.7), t = fract(uMove.x*sp + sd), a = h1(aQ.y*2.3)*6.28 + uMove.x*.5*(sd - .5), r = (.85 + .75*h1(aQ.y*3.1))*(1. - .30*t) + fl*t*2.; vec3 w = vec3(sin(a)*r, -.7 + t*(3.3 + sd), cos(a)*r)*S; v = viewMatrix*vec4(c + w, 1.); vK = t; float z = smoothstep(1.05, 1.35, length(v.xy - (viewMatrix*vec4(c, 1.)).xy)/S)*(.045 + .070*h1(aQ.y*5.))*smoothstep(0., .12, t)*(1. - smoothstep(.55, 1., t))*mix(.5, 1., hp); v.xy += q*vec2(.62, 1.35)*z*S*2.; }
  else if (k == 3) { float g = pow(max(0., sin(uMove.x*1.05 + aQ.y*2.1)), 14.); vK = smoothstep(.2, 1., max(g, fl))*smoothstep(.3, .6, hp); vec3 w = aQ.y < .5 ? vec3(0., 0., 0.) : aQ.y < 1.5 ? vec3(.0, 1.55, 0.) : vec3(.8, -.1, .2); v = viewMatrix*vec4(c + w*S, 1.); v.xy += q*S*(aQ.y < .5 ? 2.5 : 1.0)*(.55 + .45*vK); v.z += 1.0*S; }
  else if (k == 5) { float w = uMore.w; vK = smoothstep(.02, .18, w); v = viewMatrix*vec4(c + vec3(q.x, -.02, q.y)*S*(1.6 + 8.*(1. - w)), 1.); if (vK < .005) v = vec4(0., 0., 1e4, 1.); }
  else { vK = uMore.z; vU = q; v = viewMatrix*vec4(c + vec3(0., (q.y*.5 + .5)*46.*S, 0.), 1.); v.x += q.x*S*(.35 + 1.1*uMore.z); if (uMore.z < .005) v = vec4(0., 0., 1e4, 1.); }
  gl_Position = projectionMatrix*v;
}`;
const FRAG = /* glsl */`
${CEL_GLSL}
uniform vec3 uC[4], uSun[3]; uniform vec4 uMove, uState, uMore; uniform float uInvExp, uNight, uHot; varying vec2 vU; varying vec3 vQ; varying float vK;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float in_(float d, float w){ return celStep(0., d, w); }
void main(){
  int k = int(vQ.x + .5); float hp = uState.w, tw = floor(uMove.x*12.)/12., live = smoothstep(.0, .05, hp), al = 0.; vec3 c = vec3(0.);
  // rays: eight broad wedges, every other one longer, in the warm white of the sun behind the star
  if (k == 0) { float r = length(vU), a = atan(vU.y, vU.x) + uMove.x*.05, n = 8. + 2.*floor(uMore.y + .5), ray = abs(fract(a*n/6.2831853) - .5)*2., L = mix(.66, .98, step(.5, fract(floor(a*n/6.2831853)*.5)));
    float w1 = in_(.46 - .16*r - ray, .012), w2 = in_(.20 - .06*r - ray, .012), fade = 1. - smoothstep(.36, L, r); al = (.26*w1 + .22*w2)*fade*mix(.85, 1.25, uNight) + .16*uNight*(1. - smoothstep(.28, .72, r)) + uState.z*.35*in_(.60 - .30*r - ray, .012)*(1. - smoothstep(.3, L, r));
    al *= mix(.35, 1., hp)*live*smoothstep(-.62, -.05, vU.y/max(r, .01)); c = mix(uSun[2], vec3(1.2), .35); gl_FragColor = vec4(c*uInvExp*al, al*.5); return; }
  if (k == 2) { float d = 1. - abs(vU.x) - abs(vU.y); al = in_(d, .03)*live; c = mix(uC[1], uC[0]*1.3, in_(d - .38, .03)); gl_FragColor = vec4(c*uInvExp*al, al); return; }
  if (k == 3) { vec2 q = abs(vU); float a = min(q.x, q.y), b = max(q.x, q.y), d = .050*(1. - b)*(1. - b) + .004*(1. - b) - a*(1. + .0*b); al = in_(d, .002)*step(b, 1.)*vK; c = vec3(1.5); gl_FragColor = vec4(c*uInvExp*al, al*.6); return; }
  if (k == 5) { float r = length(vU), a = atan(vU.y, vU.x), z = uMore.w, w = .03 + .17*z, e = .93 + .012*sin(a*5. + uMove.x*3.); al = (.45*in_(w - abs(r - e + w*.5), .01) + .55*in_(w*.34 - abs(r - e + w*.2), .01))*vK*(.35 + .65*z); c = mix(uC[1], vec3(1.35), in_(w*.34 - abs(r - e + w*.2), .01)); gl_FragColor = vec4(c*uInvExp*al, al*.6); return; }
  // the pillar: a white core in two veils. Their edges are soft and waver upward like cloth; lines of light climb in it
  float x = vU.x, y = vU.y*.5 + .5, wv = .050*sin(y*21. - tw*5.1 + 1.7*sign(x)) + .035*sin(y*47. - tw*8.3 + 2.9*sign(x)), lane = floor((x + 1.)*7.), dash = smoothstep(.80, .90, fract(y*3. - uMove.x*(.8 + .6*h1(lane)) + h1(lane + 4.)))*step(.5, h1(lane + 9.))*smoothstep(.20, .10, abs(fract((x + 1.)*7.) - .5)); x = abs(x);
  float v1 = 1. - smoothstep(.70, .88, x + wv), v2 = 1. - smoothstep(.38, .48, x + wv*.7), v3 = 1. - smoothstep(.15, .20, x + wv*.15); al = max(.22*v1 + .30*v2 + .45*v3, .7*dash*v1)*vK*(1. - smoothstep(.2, 1., y))*smoothstep(.0, .03, y); c = mix(mix(uSun[2], uC[1], .35 + .65*v2), vec3(1.4), max(v3, dash)); gl_FragColor = vec4(c*uInvExp*al, al*.55);
}`;

export class StarFire {
  readonly mesh: THREE.Mesh; /** x size · y steps of improvement · z pillar of light 0..1 · w a ring of light runs out: 1 at the star, 0 gone */ readonly more = new THREE.Vector4(1, 0, 0, 0);
  constructor(m: CrystalMaterial, size = 1, sparks = 12) {
    const pos: number[] = [], q: number[] = [], idx: number[] = [], add = (k: number, i = 0, n = 1): void => { const o = pos.length / 3; pos.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0); for (let j = 0; j < 4; j++) q.push(k, i, n); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    add(P.HALO); add(P.WAVE); add(P.PILLAR); for (let i = 0; i < sparks; i++) add(P.SPARK, i, sparks); for (let i = 0; i < 3; i++) add(P.GLINT, i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(q), 3)); g.setIndex(idx); const u = m.material.uniforms; this.more.x = size;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'star fire', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, uC: u.uC, uSun: u.uSun, uMove: u.uMove, uState: u.uState, uHeart: u.uHeart, uInvExp: u.uInvExp, uHot: u.uHot, uNight: u.uNight, uMore: { value: this.more } } }));
    this.mesh.layers.set(LAYER.FX); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.name = 'star fire';
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
