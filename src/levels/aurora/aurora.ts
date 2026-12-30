/**
 * The northern lights: three big ribbons of light, drawn, above the fjord. One GLSL description drives everything they touch —
 * the ribbons themselves (FX layer), their light on the snow, and their mirror image in the ice and in the black water.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import type { Engine } from '@/render/engine';

/** strength 0..1 (day … deep night), extra flare when the ice breaks */
export const uAur = { value: new THREE.Vector4(0, 0, 0, 0) };
export const AURORA_UNIFORMS = { uAur, tNoiseA: U.tNoise };

/** needs uTime. `aurZ/aurY/aurH` = where curtain i hangs, `aurGlow` = its colour at (x along, v up). Painted: a bright hem, three flat tones above it, and pleats that end at different heights. */
export const AURORA_GLSL = /* glsl */`
uniform vec4 uAur; uniform sampler2D tNoiseA;
float aurZ(int i, float x){ float t = uTime*.05, k = float(i); float z = i == 0 ? -10.5 : i == 1 ? -17.0 : -4.6; return z + 2.9*sin(x*.115 + t*.9 + k*2.1) + 1.5*sin(x*.27 - t*1.3 + k*4.); }
float aurY(int i, float x){ float t = uTime*.04, k = float(i); return (i == 0 ? 8.6 : i == 1 ? 10.0 : 12.4) + 1.2*sin(x*.09 - t + k*1.7) + .4*sin(x*.31 + t*1.6 + k*3.); }
float aurH(int i, float x){ return (i == 0 ? 14. : i == 1 ? 17. : 11.) + 2.5*sin(x*.13 + uTime*.03 + float(i)*2.4); }
/** x = how brightly the curtain burns here (long slow patches), y = how high this pleat reaches */
vec2 aurPleat(int i, float x, float lod){ float k = float(i); float a = textureLod(tNoiseA, vec2(x*.0080 + uTime*.0016*(i == 1 ? -1. : 1.) + k*.37, .21 + k*.31), lod).r, b = textureLod(tNoiseA, vec2(x*.027 - uTime*.0024 + k*.29, .11 + k*.41 + uTime*.0010), lod).r; return vec2(smoothstep(.26, .60, a)*(i == 2 ? .60 : 1.), b); }
const vec3 AUR_HEM = vec3(.50, 1.05, .62), AUR_LOW = vec3(.07, .80, .46), AUR_MID = vec3(.06, .40, .66), AUR_TOP = vec3(.36, .15, .78), AUR_TIP = vec3(.62, .13, .52);
/** emission of curtain i at distance x along it and height v 0..1; lod 0 = the curtain itself, more = seen in a mirror */
vec3 aurGlow(int i, float x, float v, float lod){ vec2 p = aurPleat(i, x, lod); float ray = .46 + .54*smoothstep(.26, .74, p.y), q = v/ray, w = .030 + .030*lod; float fold = .72 + .40*smoothstep(.44, .56, p.y);
  vec3 c = mix(AUR_HEM, AUR_LOW, smoothstep(.085 - w, .085 + w, q)); c = mix(c, AUR_MID*.86, smoothstep(.36 - w*2., .36 + w*2., q)); c = mix(c, AUR_TOP*.62, smoothstep(.62 - w*2., .62 + w*2., q)); c = mix(c, AUR_TIP*.30, smoothstep(.80, .92, q)); return c*fold*(.10 + .90*p.x)*smoothstep(1.02, .90, q)*smoothstep(0., .010 + .02*lod, v); }
/** light on a surface: big pools of green and violet with a drawn edge that wander over the snow */
vec3 aurLight(vec3 p, vec3 n){ if (uAur.x < .002) return vec3(0.); vec2 dr = vec2(uTime*.0021, -uTime*.0013); float a = texture2D(tNoiseA, p.xz*vec2(.0105, .0145) + dr).r; float g = .30*smoothstep(.44, .47, a) + .55*smoothstep(.57, .60, a), v = .55*smoothstep(.40, .37, a) + .20; return (AUR_LOW*1.25*g + AUR_TOP*v)*(.62 + .38*n.y - .12*n.z)*.36*uAur.x; }
/** what a mirror at p sees along r: walk to each curtain and look it up */
vec3 aurMirror(vec3 p, vec3 r, float blur){ vec3 s = vec3(0.); if (uAur.x < .002 || r.y < .03 || abs(r.z) < .04) return s; for (int i = 0; i < 3; i++){ float t = (aurZ(i, p.x) - p.z)/r.z, x = p.x + r.x*clamp(t, 0., 70.); t = (aurZ(i, x) - p.z)/r.z; x = p.x + r.x*clamp(t, 0., 70.); if (t <= 0. || t > 70.) continue; float v = (p.y + r.y*t - aurY(i, x))/aurH(i, x); if (v <= 0. || v >= 1.) continue; s += aurGlow(i, x, v, blur)*smoothstep(37., 26., abs(x))*1.5; } return s*uAur.x; }
`;

export class Curtains {
  readonly group = new THREE.Group(); private mat: THREE.ShaderMaterial;
  constructor(engine: Engine) {
    const low = engine.quality.name === 'low', NX = low ? 150 : 300, NV = 14, pos: number[] = [], id: number[] = [], idx: number[] = [];
    for (let i = 2; i >= 0; i--) { const o = [1, 0, 2][i]; const s = pos.length / 3; for (let a = 0; a <= NX; a++) for (let b = 0; b <= NV; b++) { pos.push((a / NX - 0.5) * 76, b / NV, 0); id.push(o); } for (let a = 0; a < NX; a++) for (let b = 0; b < NV; b++) { const q = s + a * (NV + 1) + b; idx.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      name: 'aurora', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...AURORA_UNIFORMS, uTime: U.uTime },
      vertexShader: /* glsl */`uniform float uTime; ${AURORA_GLSL} attribute float aId; varying vec3 vP, vN; varying vec2 vQ; flat varying int vI;
        /** folds: the cloth doubles back on itself where the phase says so */
        vec3 hang(int i, float s, float v){ float t = uTime*.05, k = float(i); float x = s + 1.8*sin(s*.30 + t*1.1 + k*2.)*(.7 + .3*v) ; float z = aurZ(i, s) + 1.3*sin(s*.56 + t*1.7 + k*5.) + .7*v*sin(s*.19 + t); return vec3(x, aurY(i, s) + aurH(i, s)*v, z); }
        void main(){ int i = int(aId + .5); vec3 a = hang(i, position.x, position.y), b = hang(i, position.x + .12, position.y); vP = (modelMatrix*vec4(a, 1.)).xyz; vN = normalize(cross(b - a, vec3(0., 1., 0.))); vQ = position.xy; vI = i; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`,
      fragmentShader: /* glsl */`uniform float uTime; ${AURORA_GLSL} varying vec3 vP, vN; varying vec2 vQ; flat varying int vI;
        void main(){ vec3 V = normalize(cameraPosition - vP); float c = abs(dot(normalize(vN), V)); float limb = 1. + .75*smoothstep(.34, .22, c);  // where the cloth is seen edge on it is twice as bright: a drawn fold
          float e = smoothstep(38., 27., abs(vQ.x)); vec3 g = aurGlow(vI, vQ.x, vQ.y, 0.)*limb;
          float near = smoothstep(4., 14., distance(cameraPosition, vP)); float down = mix(1., .03, smoothstep(.12, .50, V.y));  // looking down on the board: thinner, so the play stays readable
          vec3 col = g*.86*uAur.x*uAur.y*e*near*down;
          gl_FragColor = vec4(col, 0.); }`,
    });
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.userData.noFit = true; m.renderOrder = -5; m.layers.set(LAYER.FX); this.group.add(m);
  }
  dispose(): void { (this.group.children[0] as THREE.Mesh).geometry.dispose(); this.mat.dispose(); }
}
