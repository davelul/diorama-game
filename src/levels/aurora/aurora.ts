/**
 * The northern lights: three silk curtains hung inside the case, above the fjord. One GLSL description drives everything they touch —
 * the ribbons themselves (FX layer), their light on the snow, and their mirror image in the ice and in the black water.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import type { Engine } from '@/render/engine';

/** strength 0..1 (day … deep night), extra flare when the ice breaks */
export const uAur = { value: new THREE.Vector4(0, 0, 0, 0) };
export const AURORA_UNIFORMS = { uAur, tNoiseA: U.tNoise };

/** needs uTime. `aurZ/aurY/aurH` = where curtain i hangs, `aurGlow` = its colour at (x along, v up). */
export const AURORA_GLSL = /* glsl */`
uniform vec4 uAur; uniform sampler2D tNoiseA;
float aurZ(int i, float x){ float t = uTime*.05, k = float(i); float z = i == 0 ? -10.5 : i == 1 ? -17.0 : -4.6; return z + 2.9*sin(x*.115 + t*.9 + k*2.1) + 1.5*sin(x*.27 - t*1.3 + k*4.) + .45*sin(x*.71 + t*2.1 + k); }
float aurY(int i, float x){ float t = uTime*.04, k = float(i); return (i == 0 ? 8.6 : i == 1 ? 10.5 : 11.8) + 1.1*sin(x*.09 - t + k*1.7) + .35*sin(x*.33 + t*1.6 + k*3.); }
float aurH(int i, float x){ return (i == 0 ? 13.5 : i == 1 ? 15. : 11.) + 2.5*sin(x*.13 + uTime*.03 + float(i)*2.4); }
/** slow bright patches that wander along the curtain; lod blurs them */
float aurPatch(int i, float x, float lod){ float k = float(i); float a = textureLod(tNoiseA, vec2(x*.0085 + uTime*.0016*(i == 1 ? -1. : 1.) + k*.37, .21 + k*.31 + uTime*.0011), lod).r; float b = textureLod(tNoiseA, vec2(x*.021 - uTime*.0045 + k*.13, .67 + k*.17), lod).a; return (.10 + 1.25*smoothstep(.30, .78, a))*(.45 + .9*b)*(i == 2 ? .62 : 1.); }
float aurRay(int i, float x, float v, float lod){ float k = float(i); float c = textureLod(tNoiseA, vec2(x*.014 + k*.7, .3 + uTime*.0013), lod).r; float xx = x + 5.*c; float a = textureLod(tNoiseA, vec2(xx*.026 + uTime*.0032 + k*.29, .11 + v*.012 + k*.41 + uTime*.0015), lod).g, b = textureLod(tNoiseA, vec2(xx*.085 - uTime*.0052 + k*.53, .57 + v*.02 + k*.23), lod).g; return .42 + 1.05*a*a + .42*b*b*smoothstep(.25, .8, c + .2); }
vec3 aurRamp(float v, float hot){ vec3 g = vec3(.10, 1., .42), t = vec3(.06, .72, .80), p = vec3(.44, .20, 1.), m = vec3(.95, .20, .62); vec3 c = mix(g, t, smoothstep(.12, .42, v)); c = mix(c, p, smoothstep(.34, .78, v)); c = mix(c, m, smoothstep(.62, 1., v)*.55); return mix(c, m*1.1, smoothstep(.055, .0, v)*hot); }
/** emission of curtain i at distance x along it and height v 0..1 */
vec3 aurGlow(int i, float x, float v, float lod){ float pt = aurPatch(i, x, 0.), ry = aurRay(i, x, v, lod); float up = exp(-v*mix(5.2, 2.1, clamp(ry - .3, 0., 1.)))*smoothstep(1., .55, v), lo = smoothstep(0., .03 + .03*lod, v); return aurRamp(v, clamp(pt - .55, 0., 1.))*pt*ry*up*lo; }
/** light on a surface: each curtain as a wide soft strip, green low, violet higher up */
vec3 aurLight(vec3 p, vec3 n){ vec3 s = vec3(0.); if (uAur.x < .002) return s; vec2 dr = vec2(uTime*.0021, -uTime*.0013); float po = texture2D(tNoiseA, p.xz*vec2(.0125, .017) + dr).r, pw = texture2D(tNoiseA, p.xz*vec2(.030, .038) - dr*1.7 + .4).r; po = po*.8 + pw*.2; float gp = smoothstep(.53, .76, po), vp = smoothstep(.38, .58, po)*(1. - gp*.75); for (int i = 0; i < 3; i++){ float z = aurZ(i, p.x), y = aurY(i, p.x) + 2.6; vec3 d = vec3(0., y - p.y, z - p.z); float r2 = dot(d, d); float pt = aurPatch(i, p.x, 1.5); vec3 l = d*inversesqrt(r2); float w = max(dot(n, l)*.72 + .28, 0.)*62./(38. + r2);
    vec3 l2 = normalize(vec3(0., 13. - p.y + float(i), z*1.5 - p.z)); float q = max(dot(n, l2)*.6 + .4, 0.); s += (.35 + pt)*(vec3(.10, 1., .46)*w*(.035 + 1.15*gp) + vec3(.46, .22, 1.)*(q*.40 + w*.22)*(.05 + .9*vp)); } return s*uAur.x; }
/** what a mirror at p sees along r: walk to each curtain and look it up */
vec3 aurMirror(vec3 p, vec3 r, float blur){ vec3 s = vec3(0.); if (uAur.x < .002 || r.y < .03) return s; for (int i = 0; i < 3; i++){ float t = 0.; float x = p.x; bool ok = abs(r.z) > .04; if (!ok) continue; for (int k = 0; k < 3; k++){ t = (aurZ(i, x) - p.z)/r.z; x = p.x + r.x*clamp(t, 0., 70.); } if (t <= 0. || t > 70.) continue; float v = (p.y + r.y*t - aurY(i, x))/aurH(i, x); if (v <= 0. || v >= 1.) continue; s += aurGlow(i, x, v, blur)*smoothstep(37., 26., abs(x))*(1. + .25/(abs(r.z) + .12)); } return s*uAur.x; }
`;

export class Curtains {
  readonly group = new THREE.Group(); private mat: THREE.ShaderMaterial;
  constructor(engine: Engine) {
    const low = engine.quality.name === 'low', NX = low ? 150 : 300, NV = 14, pos: number[] = [], id: number[] = [], idx: number[] = [];
    for (let i = 2; i >= 0; i--) { const o = [1, 0, 2][i]; const s = pos.length / 3; for (let a = 0; a <= NX; a++) for (let b = 0; b <= NV; b++) { pos.push((a / NX - 0.5) * 76, b / NV, 0); id.push(o); } for (let a = 0; a < NX; a++) for (let b = 0; b < NV; b++) { const q = s + a * (NV + 1) + b; idx.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      name: 'aurora', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...AURORA_UNIFORMS, uTime: U.uTime, uNight: U.uNight, uSkyMid: U.uSkyMid },
      vertexShader: /* glsl */`uniform float uTime; ${AURORA_GLSL} attribute float aId; varying vec3 vP, vN; varying vec2 vQ; flat varying int vI;
        /** folds: the cloth doubles back on itself where the phase says so */
        vec3 hang(int i, float s, float v){ float t = uTime*.05, k = float(i); float x = s + 1.5*sin(s*.30 + t*1.1 + k*2.)*(.7 + .3*v) ; float z = aurZ(i, s) + 1.0*sin(s*.62 + t*1.7 + k*5.) + .7*v*sin(s*.19 + t); return vec3(x, aurY(i, s) + aurH(i, s)*v, z); }
        void main(){ int i = int(aId + .5); vec3 a = hang(i, position.x, position.y), b = hang(i, position.x + .12, position.y); vP = a; vN = normalize(cross(b - a, vec3(0., 1., 0.))); vQ = position.xy; vI = i; gl_Position = projectionMatrix*viewMatrix*vec4(a, 1.); }`,
      fragmentShader: /* glsl */`uniform float uTime, uNight; uniform vec3 uSkyMid; ${AURORA_GLSL} varying vec3 vP, vN; varying vec2 vQ; flat varying int vI;
        void main(){ vec3 V = normalize(cameraPosition - vP); float c = abs(dot(normalize(vN), V)); float limb = min(.55 + .30/(c + .16), 2.); float e = smoothstep(38., 27., abs(vQ.x)); vec3 g = aurGlow(vI, vQ.x, vQ.y, 0.)*limb;
          float near = smoothstep(4., 14., distance(cameraPosition, vP)); float down = mix(1., .06, smoothstep(.12, .50, V.y));  // looking down on the board: thinner, so the play stays readable
          vec3 col = g*uAur.x*uAur.y*e*near*down;
          // by day they are only cloth: a breath of pale silk
          float silk = (.35 + .65*texture2D(tNoiseA, vec2(vQ.x*.2, vQ.y*.05)).g)*limb*e*near*smoothstep(0., .02, vQ.y)*smoothstep(1., .3, vQ.y)*(1. - uNight)*.045*down; col += uSkyMid*vec3(.9, 1.1, 1.05)*silk; gl_FragColor = vec4(col, silk*.5); }`,
    });
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.userData.noFit = true; m.renderOrder = -5; m.layers.set(LAYER.FX); this.group.add(m);
  }
  dispose(): void { (this.group.children[0] as THREE.Mesh).geometry.dispose(); this.mat.dispose(); }
}
