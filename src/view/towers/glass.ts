/**
 * The jewels: drawn glass on the REFRACT layer. What lies behind is bent and tinted; the glass itself is a dark contour, a light inner rim, a painted
 * window of light up on the left and a slow swirl inside. Everything hard-edged and tied to the shape, so nothing crawls when the camera moves.
 * Per vertex: tint, mode, frost, bend, own light, so all glass of a tower is one draw call.
 */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { brushTexture, hex, type Surf } from './paint';

/** mode 0 blown shell (jars, domes) · 1 ball of water (globe) · 2 lens · 3 cut crystal. Balls and lenses need `unit: true` on Make.ball. */
export const glassS = (tint: string, mode: 0 | 1 | 2 | 3 = 0, bend = 0.5, swirl = 0.5, light = 0.2): Surf => ({ kind: mode, c: hex(tint), gloss: swirl, metal: bend, p: light });

const VERT = /* glsl */`
attribute vec4 aCol, aSrf, aEdge; varying vec3 vN, vW, vU; varying vec4 vC, vS, vD, vE, vG; varying float vDist;
#include <common>
#include <skinning_pars_vertex>
void main(){
  vec3 objectNormal = normal; vec3 transformed = position; vC = aCol; vS = aSrf; vG = aEdge*(1./4096.); vD = vec4(0.); vE = vec4(0.); vec4 un = vec4(vG.xyz, 0.);
  #ifdef USE_SKINNING
  { mat4 D = getBoneMatrix(0.0); vD = D[0]; vE = D[1]; }
  #endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef USE_SKINNING
  un = skinMatrix*un;
  #endif
  vec4 w = modelMatrix*vec4(transformed, 1.); vW = w.xyz; vN = mat3(modelMatrix)*objectNormal; vU = (viewMatrix*modelMatrix*un).xyz; vec4 mv = viewMatrix*w; vDist = -mv.z; gl_Position = projectionMatrix*mv;
}`;
const FRAG = /* glsl */`
${CEL_GLSL}
uniform sampler2D tOpaque, tOpaqueDepth, tBrush; uniform vec2 uResolution, uCamNearFar; uniform float uTime, uNight, uIcon, uProj;
varying vec3 vN, vW, vU; varying vec4 vC, vS, vD, vE, vG; varying float vDist;
float lin(float d){ float n = uCamNearFar.x, f = uCamNearFar.y; return (n*f)/(f - d*(f - n)); }
vec4 bg(vec2 uv){ return texture2D(tOpaque, clamp(uv, .001, .999)); }
/** inside of a bent stroke: angle a0, half length h, radius r, half width w */
float arc(vec2 p, float a0, float h, float r, float w){ vec2 q = mat2(cos(a0), -sin(a0), sin(a0), cos(a0))*p; float a = atan(q.y, q.x), c = clamp(a, -h, h); float d = length(q - r*vec2(cos(c), sin(c))) - w*(1. - .55*abs(c/h)); return 1. - celStep(0., d, .012); }
void main(){
  int m = int(vS.x + .5); float swirl = vS.y/255., bend = vS.z/255., own = vS.w/255.; vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N;
  vec3 nV = (viewMatrix*vec4(N, 0.)).xyz; float nv = clamp(dot(N, V), 0., 1.), e = 1. - nv; vec2 d2 = m == 1 || m == 2 ? vU.xy : nV.xy; float r = length(d2);
  vec2 px = vec2(uResolution.y/uResolution.x, 1.)*uProj*.5/vDist, uv = gl_FragCoord.xy/uResolution, off = m == 0 ? nV.xy*bend*.10*e : m == 1 ? -d2*bend*(.10 + .75*r*r*r) : m == 2 ? -d2*bend*.55 : (nV.xy + .35*sin(vG.xy*7.))*bend*.32; off *= px;
  if (lin(texture2D(tOpaqueDepth, uv + off).r) < vDist - .3) off *= .1;
  vec4 b = bg(uv + off); vec3 tint = vC.rgb*vC.rgb, c = b.rgb; float a = max(b.a, bg(uv).a);
  float lit = celRamp(celForm(dot(N, uCelDir))); vec3 own_ = tint*mix(uCelShade, uCelKey, .35 + .65*lit);
  c = mix(c, c*mix(vec3(1.), tint, .55) + own_*.10, m == 3 ? .9 : .6); c += own_*(m == 0 ? .05 : m == 3 ? .34 : .12);
  // the swirl: two tones of mist turning in the glass
  float ph = vE.y; if (swirl > .02 && m != 3) { float an = atan(d2.y, d2.x); vec4 n = texture2D(tBrush, d2*.33 + vec2(ph*.012, .3)); float s = sin(an*2. + r*7. - ph*1.3 + n.r*3.2)*.5 + .5, f = smoothstep(.98, .80, r)*smoothstep(.12, .4, r);
    float s1 = celStep(.70, s*f, .02), s2 = celStep(.86, s*f, .02); c = mix(c, own_*1.15 + uCelSky*.18, s1*swirl*.42); c = mix(c, own_ + uCelGlint*.35, s2*swirl*.55); }
  // charge: the vapour lights up and turns faster (Leyden jar)
  float ch = m == 0 ? vE.w : 0.; if (ch > .01) { vec4 n = texture2D(tBrush, vec2(atan(nV.x, nV.z)*.25 + uTime*.21, vW.y*.28 - uTime*.34)); float k = celStep(.62 - .22*ch, n.r*.75 + n.b*.25, .02); c += vec3(.34, .58, 1.)*k*ch*.85 + vec3(.16, .22, .5)*ch*.4; }
  // heat (lens)
  if (m == 2) { float h = vD.x > .01 ? 0. : vE.z, k = celStep(1. - .62*h, 1. - r, .02); c = mix(c, vec3(1., .86, .42)*1.5, k*h*.8); c += vec3(1., .5, .12)*h*.35; }
  if (m == 3) { // facets: three flat tones, light edges, one that catches the sun as it turns
    float up = N.y*.5 + .5, tn = celStep(.42, dot(N, normalize(vec3(-.35, .55, .75)))*.5 + .5, .01); c = mix(c*.78, c*1.12 + own_*.16, tn); c += uCelGlint*celStep(.93, dot(reflect(-V, N), normalize(uCelDir + vec3(.0, .25, .35))), .008)*.75; c += tint*uCelSky*up*.12;
    float ed = min(vG.z - abs(vG.x), vG.w - abs(vG.y)), pw = max(fwidth(ed), .001); c = mix(c, own_ + uCelGlint*.55, (1. - smoothstep(.022 - pw*.5, .022 + pw, ed))*clamp(.05/pw, 0., 1.)); }
  c += tint*own*(.12 + .55*uNight)*(1. - vD.x);   // its own faint light
  // contour, inner rim
  if (m != 3) { float R = m == 2 ? r : e; float o = m == 2 ? .955 : m == 1 ? .74 : .80, li = m == 2 ? .87 : m == 1 ? .60 : .66; c = mix(c, own_*.8 + uCelGlint*.28, celStep(li, R, .02)*(m == 0 ? .5 : .55)); c = mix(c, tint*tint*uCelShade*.75, celStep(o, R, .02)*.8); }
  // window of light, up on the left, and its answer low on the right
  float w = 0.; if (m == 1 || m == 2) { float k = m == 2 ? 1.06 : 1.; w = arc(d2, 2.36, .50, .69*k, .085); w = max(w, 1. - celStep(.055, length(d2 - vec2(-.10, .70)*k), .01)); w = max(w, .45*arc(d2, -.72, .48, .80*k, .030)); }
  else if (m == 0) { float x = nV.x; w = (1. - celStep(.075, abs(x + .56), .01))*celStep(-.55, nV.y, .02); w = max(w, .8*(1. - celStep(.022, abs(x + .36), .008))); w = max(w, .4*(1. - celStep(.03, abs(x - .72), .01))); w *= 1. - .85*celStep(.75, abs(nV.y), .02); }
  c = mix(c, uCelGlint*1.05 + .04, w*.92);
  if (vD.x > .003) { float l = dot(c, vec3(.33)); c = mix(c, (vD.y < 1.5 ? vec3(.8, .62, .2) : vD.y < 3.5 && vD.y > 2.5 ? vec3(.86, .74, .22) : vec3(.8, .84, .92))*l, vD.x*.55); }
  float rim = celStep(.62, e, .03); c += vec3(1., .70, .22)*rim*vD.z*.35 + vec3(1., .80, .42)*rim*vE.x*.6; c = mix(c, vec3(1., .95, .8), clamp(vD.w, 0., 1.)*.6);
  gl_FragColor = vec4(max(c, vec3(0.)), mix(1., clamp(max(a, .30 + .5*celStep(.6, e, .05) + w), 0., 1.), uIcon));
}`;
let mat: THREE.ShaderMaterial | null = null;
export const GLASS_ICON = { value: 0 };
export function glassMaterial(): THREE.ShaderMaterial {
  return (mat ??= new THREE.ShaderMaterial({ name: 'tower-glass', vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...CEL_UNIFORMS, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uTime: U.uTime, uNight: U.uNight, tBrush: { value: brushTexture() }, uIcon: GLASS_ICON, uProj: { value: 3.73 } } }));
}
/** keep the refraction scale right when the fov changes */
export function glassFov(cam: THREE.PerspectiveCamera): void { if (mat) mat.uniforms.uProj.value = cam.projectionMatrix.elements[5]; }
