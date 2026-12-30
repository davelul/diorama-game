/** Black polar water: the surface in the bay and under the tide crack, and the resin-clear cut face of the fjord below the ice. Refracts what is really there. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { outlinePoints, outlineSdf } from '@/kit/terrain';
import { smooth } from '@/core/math';
import { AURORA_GLSL, AURORA_UNIFORMS } from './aurora';
import { BOUNDS, ICE_BOTTOM, WATER_Y, bayD, bed, crackD, landD } from './land';
import { Cutter } from './snowfield';
import { uFloe } from './ice';

const RINGS = 6;
/** xy = place, z = age (s), w = strength */
export const uRings = { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 99, 0)) }; let ringI = 0;
export function ripple(x: number, z: number, k = 1): void { uRings.value[ringI = (ringI + 1) % RINGS].set(x, z, 0, k); }

const patch = (side: boolean): Patch => ({
  key: 'aurWater' + (side ? 1 : 0), uniforms: { ...AURORA_UNIFORMS, uFloe, uRings, tBehind: U.tOpaque, tBehindZ: U.tOpaqueDepth, uRes2: U.uResolution, uNF2: U.uCamNearFar },
  fragPars: /* glsl */`${AURORA_GLSL} uniform vec4 uFloe; uniform vec4 uRings[${RINGS}]; uniform sampler2D tBehind, tBehindZ; uniform vec2 uRes2, uNF2; vec3 gWN2, gSee;
    float zAt(vec2 uv){ float d = textureLod(tBehindZ, uv, 0.).r; return uNF2.x*uNF2.y/(uNF2.y - d*(uNF2.y - uNF2.x)); }
    float wH(vec2 p){ float t = uTime; float h = textureLod(tNoiseA, p*.045 + vec2(t*.006, t*.004), 1.).r*.16 + textureLod(tNoiseA, p*.13 - vec2(t*.010, -t*.007), 2.).r*.022; for (int i = 0; i < ${RINGS}; i++){ vec4 r = uRings[i]; if (r.z < 6.){ float d = length(p - r.xy), f = r.z*1.5; h += r.w*.05*sin((d - f)*7.)*exp(-pow((d - f)*1.4, 2.))*exp(-r.z*.6); } } h += uFloe.x*.05*sin(p.x*3. + t*5.)*sin(p.y*2.6 - t*4.); return h; }`,
  fragColor: /* glsl */`diffuseColor.rgb = vec3(0.); vec3 N = normalize(vWNrm); vec3 V = normalize(cameraPosition - vWPos);
    ${side ? 'gWN2 = normalize(N + vec3(texture2D(tNoiseA, vWPos.xy*vec2(.05, .02) + vWPos.z*.05).rg - .5, 0.).xyz*.05);' : 'vec2 p = vWPos.xz; float h0 = wH(p); vec2 e = vec2(.12, 0.); gWN2 = normalize(vec3(-(wH(p + e.xy) - h0)/e.x, 1., -(wH(p + e.yx) - h0)/e.x));'}
    vec3 vn = (viewMatrix*vec4(gWN2 - N, 0.)).xyz; vec2 uv = gl_FragCoord.xy/uRes2; float z0 = -(viewMatrix*vec4(vWPos, 1.)).z; float zr = zAt(uv); float dd = clamp((zr - z0)*.35, 0., 1.); vec2 u2 = uv + vn.xy*vec2(uRes2.y/uRes2.x, 1.)*1.6*dd/max(z0*.12, 1.); float z2 = zAt(u2); if (z2 < z0){ u2 = uv; z2 = zr; }
    float thick = max(z2 - z0, 0.)*length(vWPos - cameraPosition)/max(z0, .1); vec3 K = vec3(1.05, .34, .22)*${side ? '.62' : '.95'}; vec3 tr = exp(-K*thick); vec3 bg = textureLod(tBehind, u2, clamp(thick*.5, 0., 2.)).rgb;
    vec3 amb = uSunColor*.012 + (uSkyMid + uSkyTop)*.028 + ${side ? 'vec3(.012, .030, .040)*uNight' : 'vec3(0.)'}; vec3 au = aurLight(vWPos, vec3(0., 1., 0.)); vec3 deep = vec3(.06, .42, .62)*(amb + au*.05*uAur.z); gSee = bg*tr + deep*(1. - tr)*${side ? 'mix(.35, 1.25, smoothstep(-4.6, -1.6, vWPos.y))' : '.7'};`,
  fragRough: `roughnessFactor = ${side ? '.10' : '.055'};`, fragNormal: 'normal = normalize((viewMatrix*vec4(gWN2, 0.)).xyz);',
  fragLight: /* glsl */`vec3 V = normalize(cameraPosition - vWPos); float fr = .02 + .98*pow(1. - max(dot(gWN2, V), 0.), 5.); reflectedLight.indirectSpecular += aurMirror(vWPos, reflect(-V, gWN2), 1.)*uAur.w*(fr*2.4 + ${side ? '.03' : '.20'});`,
  fragOut: 'outgoingLight += gSee;',
});
export function buildWater(engine: Engine): THREE.Group {
  void engine; const group = new THREE.Group(); const mk = (g: THREE.BufferGeometry, side: boolean): void => { const m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.06 }), patch(side)); m.userData.noWet = m.userData.noCaustics = m.userData.noAO = true; m.name = side ? 'aurora-waterface' : 'aurora-water'; const o = new THREE.Mesh(g, m); o.name = m.name; o.receiveShadow = true; o.layers.set(LAYER.REFRACT); group.add(o); };
  const c = Cutter.grid(-20, 0, 30, 26, 0.5, (x, z) => bayD(x, z) > -1 || crackD(x, z) > -1).cut((x, z) => -outlineSdf(BOUNDS, x, z)).cut((x, z) => Math.max(bayD(x, z) + 0.35, crackD(x, z) + 0.3)).pack(); const g = new THREE.BufferGeometry(), n = c.x.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = c.x[i]; P[i * 3 + 1] = WATER_Y; P[i * 3 + 2] = c.z[i]; N[i * 3 + 1] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(c.tri); mk(g, false);
  // the cut face below the ice, all the way round except on land
  const p: number[] = [], q: number[] = [], ix: number[] = []; const R = outlinePoints(BOUNDS, 0.3, -0.02); let prev = -1, first = -1; for (let k = 0; k <= R.length; k++) { const r = R[k % R.length]; const d = landD(r.x, r.z); if (d > 0.2) { prev = -1; continue; } const b = bayD(r.x, r.z), top = b > -0.35 ? WATER_Y - 0.4 * smooth(0.0, -0.3, b) * 0 : ICE_BOTTOM + 0.16, lo = Math.min(bed(r.x, r.z) - 0.15, top - 0.02); const s = p.length / 3; p.push(r.x, top, r.z, r.x, lo, r.z); q.push(r.nx, 0, r.nz, r.nx, 0, r.nz); if (prev >= 0) ix.push(prev, prev + 1, s, s, prev + 1, s + 1); prev = s; if (first < 0) first = s; }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); f.setIndex(ix); mk(f, true); return group;
}
export function stepRings(dt: number): void { for (const r of uRings.value) r.z += dt; }
