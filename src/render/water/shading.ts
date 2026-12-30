/** Shared GLSL for every see-through fluid (sea surface, slab side, streams, falls). ShaderMaterial (lights:true) in the REFRACT layer. */
import * as THREE from 'three';
import { U } from '../shared';
import { LACE_GLSL } from './lace';

export const FRAG_PARS = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform mat4 projectionMatrix;
uniform sampler2D tOpaque, tOpaqueDepth, tLace;
uniform vec2 uResolution, uCamNearFar;
uniform vec3 uSunDir, uSunColor, uSkyTop, uSkyMid, uSkyLow;
uniform float uNight, uTime;
uniform vec3 uAbsorb, uScatter, uSss; uniform float uDense, uRough, uEnv;
varying vec3 vW; varying vec3 vV;
${LACE_GLSL}
float sq(float x){ return x*x; }
/** distance along the view axis of the opaque scene */
float sceneZ(vec2 uv){ return -perspectiveDepthToViewZ(texture(tOpaqueDepth, uv).r, uCamNearFar.x, uCamNearFar.y); }
vec3 viewToWorldDir(vec3 d){ return d*mat3(viewMatrix); }
vec2 projUv(vec3 wp, out float z){ vec4 v = viewMatrix*vec4(wp,1.0); z = -v.z; vec4 c = projectionMatrix*v; return c.xy/c.w*0.5+0.5; }

/** what water sees above it: the diorama's sky dome plus the bright haze around the key light */
vec3 skyRad(vec3 d, float rough){
  float y = d.y; vec3 c = mix(uSkyLow, uSkyMid, smoothstep(-0.08, 0.22+rough*0.2, y)); c = mix(c, uSkyTop, smoothstep(0.12-rough*0.1, 0.95, y));
  float m = max(dot(d, uSunDir), 0.0); c += uSunColor*(0.05*pow(m, 6.0)+0.10*pow(m, 48.0))*(1.0-0.5*rough);
  return c*uEnv;
}
float ggx(vec3 N, vec3 H, vec3 L, vec3 V, float a2){
  float nh = max(dot(N,H),0.0), nl = max(dot(N,L),0.0), nv = max(dot(N,V),0.02);
  float d = nh*nh*(a2-1.0)+1.0; float D = a2/(PI*d*d+1e-7);
  float vis = 0.5/(nl*sqrt(nv*nv*(1.0-a2)+a2)+nv*sqrt(nl*nl*(1.0-a2)+a2)+1e-4);
  float f = 0.02+0.98*pow(1.0-max(dot(H,V),0.0),5.0);
  return D*vis*f*nl;
}
float phaseHG(float c, float g){ float g2 = g*g; return (1.0-g2)/pow(max(1.0+g2-2.0*g*c,1e-3),1.5); }

/** Follow a refracted ray through the depth buffer. Returns path length inside the water; \`uvO\` = where it lands on screen. */
float refractTrace(vec3 P, vec3 rd, float tMax, vec2 suv, float fz, out vec2 uvO){
  uvO = suv; float zq; 
#ifdef FANCY
  float prev = 0.0, t = 0.0; bool hit = false; vec2 q; float zs = 0.0;
  for (int i=1;i<=7;i++){ float f = float(i)/7.0; t = tMax*f*(0.35+0.65*f); q = projUv(P+rd*t, zq); zs = sceneZ(q); if (zs > fz-0.05 && zs < zq){ hit = true; break; } prev = t; }
  if (hit) { float a = prev, b = t; for (int i=0;i<4;i++){ float m = 0.5*(a+b); q = projUv(P+rd*m, zq); zs = sceneZ(q); if (zs > fz-0.05 && zs < zq) b = m; else a = m; } t = b; q = projUv(P+rd*t, zq); zs = sceneZ(q); }
#else
  vec2 q = projUv(P+rd*tMax*0.7, zq); float t = tMax, zs = sceneZ(q);
#endif
  if (zs < fz-0.02 || q.x<0.001 || q.y<0.001 || q.x>0.999 || q.y>0.999) { // something in front of the water: use the straight view
    q = suv; zs = sceneZ(suv); return max(0.0,(zs-fz))/max(0.2,dot(normalize(vV),vec3(0,0,-1))); }
  uvO = q; return min(t + max(0.0, zs-zq)*0.5, 40.0);
}

/** Screen-space reflections. a = confidence */
vec4 ssr(vec3 P, vec3 R, float fz){
#ifdef SSR
  float t = 0.12, dt = 0.18, zq, pt = 0.0; vec2 q; bool hit = false;
  for (int i=0;i<SSR;i++){ q = projUv(P+R*t, zq); if (q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0||zq<uCamNearFar.x) break;
    float d = zq-sceneZ(q); if (d > 0.0 && d < dt*1.6+0.35) { hit = true; break; } pt = t; dt *= 1.24; t += dt; }
  if (!hit) return vec4(0.0);
  float a = pt, b = t; for (int i=0;i<5;i++){ float m = 0.5*(a+b); q = projUv(P+R*m, zq); if (zq-sceneZ(q) > 0.0) b = m; else a = m; }
  q = projUv(P+R*b, zq); float e = smoothstep(0.0,0.06,min(min(q.x,1.0-q.x),min(q.y,1.0-q.y)));
  return vec4(min(texture(tOpaque,q).rgb, vec3(12.0)), e*(1.0-smoothstep(24.0,46.0,t)));
#else
  return vec4(0.0);
#endif
}
/** light arriving from pooled point lights: x = glossy, returned separately from diffuse */
void lamps(vec3 N, vec3 V, float a2, out vec3 gloss, out vec3 diff){
  gloss = vec3(0.0); diff = vec3(0.0);
#if NUM_POINT_LIGHTS > 0
  vec3 Nv = (viewMatrix*vec4(N,0.0)).xyz, Vv = normalize(-vV);
  for (int i=0;i<NUM_POINT_LIGHTS;i++){ PointLight p = pointLights[i]; vec3 L = p.position-vV; float d = length(L); if (p.distance > 0.0 && d > p.distance) continue; L /= d;
    vec3 c = p.color*getDistanceAttenuation(d, p.distance, p.decay); gloss += c*ggx(Nv, normalize(L+Vv), L, Vv, max(a2,0.0025)); diff += c*(max(dot(Nv,L),0.0)*0.8+0.2)*RECIPROCAL_PI; }
#endif
}
/** colour of light scattered back by the water body over a path, incl. extinction. sunVis = shadowing */
vec3 body(vec3 bg, float path, float depthHit, vec3 V, float sunVis, vec3 skyAmb, vec3 lampDiff){
  float mu = max(0.35, sqrt(1.0-(1.0-uSunDir.y*uSunDir.y)*0.5625));
  vec3 Tr = exp(-uAbsorb*(path+depthHit*0.7/mu));
  float opt = 1.0-exp(-uDense*path);
  float ph = 0.55+0.45*phaseHG(dot(-V,uSunDir),0.45);
  vec3 att = exp(-uAbsorb*path*0.35);
  vec3 S = uScatter*(uSunColor*sunVis*max(uSunDir.y,0.12)*ph*RECIPROCAL_PI + skyAmb + lampDiff)*att;
  return bg*Tr*(1.0-opt*0.55) + S*opt;
}
`;

export const VERT_PARS = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vW; varying vec3 vV;
#undef HAS_NORMAL
/** writes position with a small pull toward the camera so thin films win against coarse terrain */
void place(vec3 p, float bias){
  vec4 worldPosition = vec4(p,1.0); vec4 mvPosition = viewMatrix*worldPosition; vW = p; vV = mvPosition.xyz; gl_Position = projectionMatrix*mvPosition;
  vec4 m2 = mvPosition; m2.xyz *= 1.0-bias/max(0.01,length(m2.xyz)); vec4 c2 = projectionMatrix*m2; gl_Position.z = c2.z/c2.w*gl_Position.w;
  #include <shadowmap_vertex>
}
`;

export interface Optics { absorb: [number, number, number]; scatter: [number, number, number]; density: number; sss: [number, number, number]; rough: number }
/** light uniforms + shared engine uniforms (by identity) + optics */
export function fluidUniforms(o: Optics, lace: THREE.Texture, extra: Record<string, THREE.IUniform>): Record<string, THREE.IUniform> {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.lights) as Record<string, THREE.IUniform>;
  return Object.assign(u, {
    tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyTop: U.uSkyTop, uSkyMid: U.uSkyMid, uSkyLow: U.uSkyLow, uNight: U.uNight, uTime: U.uTime, uWind: U.uWind,
    tLace: { value: lace }, uAbsorb: { value: new THREE.Vector3(...o.absorb) }, uScatter: { value: new THREE.Vector3(...o.scatter) }, uSss: { value: new THREE.Vector3(...o.sss) }, uDense: { value: o.density }, uRough: { value: o.rough }, uEnv: ENV,
  }, extra);
}
/** global scale between uSky* colours and reflected radiance (one knob, tuned against the engine's IBL) */
export const ENV: THREE.IUniform<number> = { value: 0.55 };
