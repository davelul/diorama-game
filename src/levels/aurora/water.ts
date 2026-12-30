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

const tone = (s: string): THREE.Vector3 => { const c = new THREE.Color(s); return new THREE.Vector3(c.r, c.g, c.b); };
/** painted like the kit's water: flat tones by depth, sky in lenses, the lights of the north in broken strips, a white line where the ice begins */
const TONES = { value: [tone('#8fe0dc'), tone('#3f9fc0'), tone('#1f6496'), tone('#123f70')] };

const patch = (side: boolean): Patch => ({
  key: 'aurWater' + (side ? 1 : 0), uniforms: { ...AURORA_UNIFORMS, uFloe, uRings, uSeaTone: TONES, tBehind: U.tOpaque, tBehindZ: U.tOpaqueDepth, uRes2: U.uResolution, uNF2: U.uCamNearFar },
  fragPars: /* glsl */`${AURORA_GLSL} uniform vec4 uFloe; uniform vec4 uRings[${RINGS}]; uniform vec3 uSeaTone[4]; uniform sampler2D tBehind, tBehindZ; uniform vec2 uRes2, uNF2; vec3 gWN2, gSee, gTone; float gOpen, gRim2, gRing;
    float zAt(vec2 uv){ float d = textureLod(tBehindZ, uv, 0.).r; return uNF2.x*uNF2.y/(uNF2.y - d*(uNF2.y - uNF2.x)); }
    float eStep(float e, float x, float w){ return smoothstep(e - w, e + w, x); }
    vec3 seaTone(float d, float w){ vec3 c = mix(uSeaTone[0], uSeaTone[1], eStep(.35, d, w)); c = mix(c, uSeaTone[2], eStep(1.1, d, w*1.4)); return mix(c, uSeaTone[3], eStep(2.3, d, w*1.8)); }
    float ringH(vec2 p){ float h = 0.; for (int i = 0; i < ${RINGS}; i++){ vec4 r = uRings[i]; if (r.z < 6.){ float d = length(p - r.xy), f = r.z*1.5, q = (d - f)*1.4; h += r.w*sin((d - f)*7.)*exp(-q*q)*exp(-r.z*.6); } } return h; }
    float wH(vec2 p){ float t = uTime; return textureLod(tNoiseA, p*.045 + vec2(t*.006, t*.004), 1.).r*.30 + textureLod(tNoiseA, p*.13 - vec2(t*.010, -t*.007), 2.).r*.055 + ringH(p)*.05 + uFloe.x*.05*sin(p.x*3. + t*5.)*sin(p.y*2.6 - t*4.); }`,
  fragColor: /* glsl */`diffuseColor.rgb = vec3(0.); gRim = gInk = 0.; vec3 N = normalize(vWNrm); vec3 V = normalize(cameraPosition - vWPos); float gPx = max(length(dFdx(vWPos)), length(dFdy(vWPos)));
    ${side ? 'gWN2 = N; gRing = 0.; float wob = (textureLod(tNoiseA, vec2(vWPos.x + vWPos.z, vWPos.y*.5)*.06 + uTime*vec2(.004, 0.), 1.).r - .5);' : 'vec2 p = vWPos.xz; float h0 = wH(p); vec2 e = vec2(.12, 0.); gWN2 = normalize(vec3(-(wH(p + e.xy) - h0)/e.x, 1., -(wH(p + e.yx) - h0)/e.x)); gRing = ringH(p); float wob = (gWN2.x + gWN2.z)*1.2;'}
    vec3 vn = (viewMatrix*vec4(gWN2 - N, 0.)).xyz; vec2 uv = gl_FragCoord.xy/uRes2; float z0 = -(viewMatrix*vec4(vWPos, 1.)).z, zr = zAt(uv), dd = clamp((zr - z0)*.35, 0., 1.);
    vec2 u2 = uv + vn.xy*vec2(uRes2.y/uRes2.x, 1.)*1.6*dd/max(z0*.12, 1.); float z2 = zAt(u2); if (z2 < z0){ u2 = uv; z2 = zr; }
    float thick = max(z2 - z0, 0.)*length(vWPos - cameraPosition)/max(z0, .1), th = thick*${side ? '.55' : '.85'}*(1. + wob*.6); vec3 bg = textureLod(tBehind, u2, 0.).rgb;
    ${side ? 'float below = WLEVEL - vWPos.y; gTone = seaTone(max(th*.35, below*.55 + wob*.35), max(.03, gPx)); gSee = bg*mix(vec3(1.), uSeaTone[0], .5); gOpen = exp(-th*.75)*.85;' : 'gTone = seaTone(th, max(.03, gPx*.6)); gSee = bg*mix(vec3(1.), uSeaTone[0]*1.1, min(1., .2 + thick)); gOpen = exp(-th*1.15);'}
    gRim2 = ${side ? 'smoothstep(.05 + gPx, .05, below)' : 'max(smoothstep(1.7, .7, (zr - z0)/max(fwidth(zr - z0), 1e-4))*smoothstep(.35, .12, thick), 0.)'};`.replace('WLEVEL', WATER_Y.toFixed(3)),
  fragRough: 'roughnessFactor = 1.0;', fragNormal: 'normal = normalize((viewMatrix*vec4(gWN2, 0.)).xyz);',
  fragOut: /* glsl */`{ vec3 V = normalize(cameraPosition - vWPos); float lit = celRamp(gSun); vec3 body = celPaint(gTone, lit, 1.) + gTone*(vec3(.010, .030, .038)*uNight + aurLight(vWPos, vec3(0., 1., 0.))*.22*uAur.z);
    vec3 c = mix(gSee, body, 1. - gOpen);
    ${side ? '' : `float F = smoothstep(.12, .92, 1. - V.y), lean = -dot(gWN2.xz, normalize(V.xz + 1e-4))*24., w = max(fwidth(lean)*.8, .10);
    float s1 = eStep(mix(1.7, -1.2, F), lean, w), s2 = eStep(mix(2.9, .3, F), lean, w); vec3 sky = uCelSky*mix(.55, 1., lit); c = mix(c, sky, s1*(.12 + .30*F)); c = mix(c, sky*1.15, s2*(.14 + .30*F));
    // the curtains overhead, broken by the ripples into strips of two strengths
    vec3 au = aurMirror(vWPos, reflect(-V, normalize(gWN2*vec3(1.6, 1., 1.6))), 1.)*uAur.w; float al = max(au.r, max(au.g, au.b)), aw = max(fwidth(al)*.8, .02); c += au/max(al, 1e-3)*(eStep(.10, al, aw)*.16 + eStep(.34, al, aw*1.5)*.24 + eStep(.8, al, aw*2.)*.3)*(.55 + .6*F);
    c = mix(c, celPaint(vec3(.95, .985, 1.), lit, 1.), max(gRim2*.85, eStep(.34, gRing, max(fwidth(gRing), .03))*.75));`}
    ${side ? 'c = mix(c, celPaint(vec3(.93, .98, 1.), lit, 1.), gRim2*.9);' : ''} outgoingLight = c; }`,
});
export function buildWater(engine: Engine): THREE.Group {
  void engine; const group = new THREE.Group(); const mk = (g: THREE.BufferGeometry, side: boolean): void => { const m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.06 }), patch(side)); m.userData.noWet = m.userData.noCaustics = m.userData.noAO = true; m.name = side ? 'aurora-waterface' : 'aurora-water'; const o = new THREE.Mesh(g, m); o.name = m.name; o.receiveShadow = true; o.layers.set(LAYER.REFRACT); group.add(o); };
  const c = Cutter.grid(-28, -6, 30, 26, 0.5, (x, z) => bayD(x, z) > -1 || crackD(x, z) > -1).cut((x, z) => -outlineSdf(BOUNDS, x, z)).cut((x, z) => Math.max(bayD(x, z) + 0.35, crackD(x, z) + 0.3)).pack(); const g = new THREE.BufferGeometry(), n = c.x.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = c.x[i]; P[i * 3 + 1] = WATER_Y; P[i * 3 + 2] = c.z[i]; N[i * 3 + 1] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(c.tri); mk(g, false);
  // the cut face below the ice, all the way round except on land
  const p: number[] = [], q: number[] = [], ix: number[] = []; const R = outlinePoints(BOUNDS, 0.3, -0.02); let prev = -1, first = -1; for (let k = 0; k <= R.length; k++) { const r = R[k % R.length]; const d = landD(r.x, r.z); if (d > 0.2) { prev = -1; continue; } const b = bayD(r.x, r.z), top = b > -0.35 ? WATER_Y - 0.4 * smooth(0.0, -0.3, b) * 0 : ICE_BOTTOM + 0.16, lo = Math.min(bed(r.x, r.z) - 0.15, top - 0.02); const s = p.length / 3; p.push(r.x, top, r.z, r.x, lo, r.z); q.push(r.nx, 0, r.nz, r.nx, 0, r.nz); if (prev >= 0) ix.push(prev, prev + 1, s, s, prev + 1, s + 1); prev = s; if (first < 0) first = s; }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); f.setIndex(ix); mk(f, true); return group;
}
export function stepRings(dt: number): void { for (const r of uRings.value) r.z += dt; }
