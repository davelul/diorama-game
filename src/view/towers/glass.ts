/** Refractive glass (REFRACT layer). Per vertex: tint, mode, frost, bend, dispersion — so all glass of a tower is one draw call. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { SKY_GLSL, SKY_UNIFORMS } from '@/render/sky';
import { K, noiseTexture, type Surf } from './surf';

void LAYER; void K;
/** mode 0 thin shell (jars, domes) · 1 solid / liquid filled (globe, crystal) · 2 lens · 3 faceted crystal */
export const glassS = (tint: string, mode: 0 | 1 | 2 | 3 = 0, bend = 0.5, frost = 0, disp = 0.25): Surf => { const n = parseInt(tint.slice(1), 16); return { kind: mode, c: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255], rough: frost, metal: bend, p: disp }; };

const VERT = /* glsl */`
attribute vec4 aCol; attribute vec4 aSrf; attribute vec3 aLp;
varying vec3 vN, vW, vL; varying vec4 vC, vS, vD, vE; varying float vDist;
#include <common>
#include <skinning_pars_vertex>
void main(){
  vec3 objectNormal = normal; vec3 transformed = position; vC = aCol; vS = aSrf; vD = vec4(0.); vE = vec4(0.); vL = aLp;
  #ifdef USE_SKINNING
  { mat4 D = getBoneMatrix(0.0); vD = D[0]; vE = D[1]; }
  #endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef USE_SKINNING
  if (aSrf.x > 1.5 && aSrf.x < 2.5) vL = (modelMatrix * skinMatrix * vec4(aLp, 0.0)).xyz;
  #endif
  vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal; vec4 mv = viewMatrix * w; vDist = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
${SKY_GLSL}
uniform sampler2D tOpaque, tOpaqueDepth, tNz; uniform vec2 uResolution, uCamNearFar; uniform vec3 uSunDir, uSunColor, uSkyMid; uniform float uTime, uNight, uIcon; uniform float uProj;
varying vec3 vN, vW, vL; varying vec4 vC, vS, vD, vE; varying float vDist;
float lin(float d){ float n = uCamNearFar.x, f = uCamNearFar.y; return (n*f)/(f - d*(f - n)); }
vec4 bg(vec2 uv){ return texture2D(tOpaque, clamp(uv, .001, .999)); }
void main(){
  int m = int(vS.x + .5); float frost = vS.y/255., bend = vS.z/255., disp = vS.w/255.;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N;
  vec4 nz = texture2D(tNz, vL.xy*.7 + vL.z*.31); if (m == 0) N = normalize(N + (nz.rgb - .5)*.05);
  float nv = clamp(dot(N, V), 0.02, 1.); vec3 nV = (viewMatrix*vec4(N, 0.)).xyz; vec2 px = vec2(uResolution.y/uResolution.x, 1.)*uProj*.5/vDist;
  float e = 1. - nv, amt; // displacement in world units
  if (m == 0) amt = bend*(.02 + .32*e*e*e); else if (m == 1) amt = -bend*(.36 + 1.1*e*e*e); else if (m == 2) amt = -bend*(.25 + .5*e); else amt = -bend*(.55 + .5*e);
  vec2 uv = gl_FragCoord.xy/uResolution, off = nV.xy*amt*px; if (m == 2) off = (viewMatrix*vec4(vL, 0.)).xy*-.42*bend*px;
  if (lin(texture2D(tOpaqueDepth, uv + off).r) < vDist - .25) off *= .15;
  vec3 c; float a = 1.;
  if (frost > .02) { vec3 s = vec3(0.); float w = 0.; float r0 = nz.g*6.28; for (int i = 0; i < 7; i++) { float f = float(i), t = f*2.4 + r0; vec2 o = vec2(cos(t), sin(t))*sqrt((f + .5)/7.)*frost*.28*px; s += bg(uv + off + o).rgb; w += 1.; } c = s/w; a = bg(uv).a; }
  else { vec4 g = bg(uv + off); c = vec3(bg(uv + off*(1. + disp*.22)).r, g.g, bg(uv + off*(1. - disp*.22)).b); a = max(g.a, bg(uv).a); }
  vec3 tint = pow(vC.rgb, vec3(2.2)); float thick = (m == 0 || m == 2) ? .25 + .75*e*e : .45 + .55*nv; c *= mix(vec3(1.), tint, thick);
  float F = .04 + .96*pow(e, 5.); if (m == 3) F = .06 + .94*pow(e, 3.2);
  vec3 R = reflect(-V, N); vec3 refl = skyRadiance(R, .02 + frost);
  // the conservator's window: a tall mullioned pane mirrored in every glass surface
  vec3 wd = normalize(vec3(-.62,.58,.53)), wx = normalize(cross(vec3(0.,1.,0.), wd)), wy = cross(wd, wx); float wz = dot(R, wd);
  if (wz > .1) { vec2 q = vec2(dot(R, wx), dot(R, wy))/wz; vec2 b = smoothstep(vec2(.30,.42), vec2(.26,.38), abs(q)); float mull = smoothstep(.018,.035,abs(q.x))*smoothstep(.018,.035,abs(q.y + .06)); refl += (uSkyMid*1.6 + uSunColor*.22 + vec3(.05,.04,.03))*b.x*b.y*mull*1.6; }
  vec3 sp = uSunColor*(pow(max(dot(R, uSunDir), 0.), 700.)*10. + pow(max(dot(R, uSunDir), 0.), 60.)*.25);
  float solid = m == 1 || m == 3 ? 1. : .25; vec3 caus = uSunColor*tint*pow(max(dot(N, -uSunDir), 0.), 3.)*.22*solid*(1. - F);
  if (m == 3) { vec3 fN = N; float sparkle = pow(max(dot(refract(-V, fN, .72), uSunDir), 0.), 18.); caus += uSunColor*tint*sparkle*1.6; vec3 rd = refract(-V, N, .76), bk = normalize(-N*.8 + vec3(sin(vL.y*2.1 + N.x*9.), .35, cos(vL.x*3. + N.z*7.))*.55); vec3 ir = skyRadiance(reflect(rd, bk), .08);
    c = c*.5 + ir*tint*.62; float cr = smoothstep(.62,.80,nz.r)*.10; c += tint*(cr + .03 + .20*uNight*(.5 + .5*nv))*(uSkyMid + .35)*(1. - vD.x); }
  vec3 inn = tint*uSkyMid*(m == 0 ? .02 : .07)*(1. - nv*.5); // faint milkiness
  c = c*(1. - F) + refl*F*(m == 0 ? 1. : 1.) + sp + caus + inn;
  c += vec3(1.,.62,.22)*vD.z*pow(nv, 2.)*(m == 2 ? 1.4 : 0.); // a hot lens
  if (m != 2) c += vec3(.45,.55,1.)*vE.w*(.05 + .8*pow(e, 2.));   // charged jar
  c = mix(c, vec3(dot(c, vec3(.33)))*vec3(.75,.8,.82), vD.x*.6);
  float fz = pow(e, 2.2); c += vec3(1.,.66,.24)*vD.y*.12*fz + vec3(1.,.74,.36)*(vD.w*fz + vE.x*.4*fz);
  float al = mix(1., clamp(max(a, F + .16 + dot(sp + caus, vec3(.3)) + (m == 3 ? .5 : m == 1 ? .25 : 0.)), 0., 1.), uIcon);
  gl_FragColor = vec4(c, al);
}`;
let mat: THREE.ShaderMaterial | null = null;
export const GLASS_ICON = { value: 0 };
export function glassMaterial(): THREE.ShaderMaterial {
  return (mat ??= new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...SKY_UNIFORMS, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid, uTime: U.uTime, uNight: U.uNight, tNz: { value: noiseTexture() }, uIcon: GLASS_ICON, uProj: { value: 3.73 } } }));
}
/** keep the refraction scale right when the fov changes */
export function glassFov(cam: THREE.PerspectiveCamera): void { if (mat) mat.uniforms.uProj.value = cam.projectionMatrix.elements[5]; }
