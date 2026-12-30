/**
 * Shared GLSL of everything wet: sea, slab side, streams, falls. ShaderMaterials (lights: true, for the pooled lamps) in the REFRACT layer.
 * Water is painted: a handful of flat tones chosen by depth, one displaced look at what lies below, light and shade in two steps. The simulation decides where, the palette decides what.
 */
import * as THREE from 'three';
import { U } from '../shared';
import { CEL_GLSL, CEL_UNIFORMS } from '../cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '../sunshadow';

export const FRAG_PARS = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
uniform mat4 projectionMatrix;
uniform sampler2D tOpaque, tOpaqueDepth, tLace;
uniform vec2 uResolution, uCamNearFar; uniform float uNight, uRain, uLampImage;
${CEL_GLSL}
${SUN_SHADOW_GLSL}
/** paint: four tones from the shallows down, the depths where one gives way to the next, x: depth at which the bottom is lost */
uniform vec3 uTone[4], uCrest, uFoamTint; uniform vec3 uSteps; uniform float uClear;
varying vec3 vW; varying vec3 vV;
/** distance along the view axis of the opaque scene */
float sceneZ(vec2 uv){ return -perspectiveDepthToViewZ(textureLod(tOpaqueDepth, uv, 0.0).r, uCamNearFar.x, uCamNearFar.y); }
vec2 projUv(vec3 wp, out float z){ vec4 v = viewMatrix*vec4(wp,1.0); z = -v.z; vec4 c = projectionMatrix*v; return c.xy/c.w*0.5+0.5; }
/** height of what is seen at a place on the screen, z = its distance along the view axis */
float seenY(vec2 uv, float z){ return cameraPosition.y + dot(viewMatrix[1].xyz, vec3((uv*2.0-1.0)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]), -1.0)*z); }
/** world units per pixel */
float pixel(float z){ return 2.0*z/(projectionMatrix[1][1]*uResolution.y); }
/** a step with a given softness */
float edge(float e, float x, float w){ return smoothstep(e-w, e+w, x); }
vec2 hash2(vec2 p){ vec3 q = fract(p.xyx*vec3(0.1031,0.1030,0.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }

uniform vec4 uBnd; // hx, hz, corner r, circle?
/** The block is polished: rays that reach its side from inside are totally reflected back in. */
vec3 slabFold(vec3 P){
  if (uBnd.w > 0.5) { float l = length(P.xz), d = l-uBnd.z; if (d > 0.0) P.xz -= P.xz/l*2.0*d; return P; }
  vec2 q = abs(P.xz)-uBnd.xy+uBnd.z; bool c = q.x > 0.0 && q.y > 0.0; float L = length(max(q,0.0)), d = (c ? L : max(q.x,q.y))-uBnd.z;
  if (d > 0.0) P.xz -= sign(P.xz)*(c ? max(q,0.0)/L : (q.x > q.y ? vec2(1,0) : vec2(0,1)))*2.0*d;
  return P;
}
/** full light and shade as multipliers of a paint that faces up */
vec3 paintLight(vec3 c, float lit){ return mix(celShade(c, 1.0), c*uCelKey, lit); }
/** colour of a depth of water in flat bands; w = softness of their edges in units of depth */
vec3 toneAt(float d, float w){
  vec3 c = mix(uTone[0], uTone[1], edge(uSteps.x, d, w)); c = mix(c, uTone[2], edge(uSteps.y, d, w*1.3)); c = mix(c, uTone[3], edge(uSteps.z, d, w*1.7));
  vec3 s = d < uSteps.x ? mix(uTone[0],uTone[1],d/uSteps.x) : d < uSteps.y ? mix(uTone[1],uTone[2],(d-uSteps.x)/(uSteps.y-uSteps.x)) : mix(uTone[2],uTone[3],min((d-uSteps.y)/(uSteps.z-uSteps.y),1.0));
  return mix(c, s, 0.22);
}
/** what is left of the bottom's own colour below d of water: it takes on the tint, then goes */
vec3 through(vec3 bg, vec3 tone, float d){ float o = 1.0-exp(-d/uClear), l = max(uTone[0].r,max(uTone[0].g,uTone[0].b)); return mix(bg*mix(vec3(1.0), uTone[0]/l, min(1.0,0.35+d*0.9)*step(0.001,d)), tone, o); }
/** lamps on water: a pool of light in soft steps, and the hard little flames of their mirror images */
void lamps(vec3 N, vec3 V, float rough, out vec3 spark, out vec3 pool){
  spark = pool = vec3(0.0);
#if NUM_POINT_LIGHTS > 0
  vec3 Nv = (viewMatrix*vec4(N,0.0)).xyz, Vv = normalize(-vV);
  for (int i=0;i<NUM_POINT_LIGHTS;i++){ vec3 l = pointLights[i].position-vV; float d2 = dot(l,l), R = pointLights[i].distance; if (d2 >= R*R) continue; float iv = inversesqrt(max(d2,1e-4)), q = d2/(R*R);
    vec3 e = pointLights[i].color*((1.0-q*q)*(1.0-q*q)/max(d2,0.35)*RECIPROCAL_PI); pool += e; float h = dot(Nv, normalize(l*iv+Vv)), w = (0.010+0.10*rough)*uLampImage*uLampImage; spark += min(e*3.0, vec3(2.5))*uLampImage*smoothstep(1.0-w-0.004*uLampImage, 1.0-w+0.004*uLampImage, h)*step(0.0, dot(Nv,l)); }
  pool = celBands(pool); float top = max(pool.r, max(pool.g, pool.b)), lid = 0.25+0.75*uLampImage; if (uLampImage < 1.0 && top > lid) pool *= lid/top;
#endif
}
/** Foam as shapes. l = pattern (r: 0 on the big web's threads .. 1 in the middle of its holes, g: the small web, b: bubbles, a: broad noise), D = how much there is 0..1, w = softness.
 *  x = white, y = the thinner film around it, z = its inner, thickest part */
vec3 foamShape(vec4 l, float D, float w){
  float d = 0.62*pow(max(D,0.0),1.6)*(1.0+1.1*(l.a-0.5))-0.012, v = min(l.r, 0.16+l.g*0.95); v = mix(v, v*0.75+l.b*0.25, 0.7);
  return vec3(smoothstep(d+w, d-w, v), smoothstep(d+w, d-w, v-0.09), smoothstep(d+w, d-w, v+0.12))*smoothstep(0.02, 0.07, D);
}
`;

export const VERT_PARS = /* glsl */`
#include <common>
varying vec3 vW; varying vec3 vV;
/** writes position with a small pull toward the camera so thin films win against coarse terrain */
void place(vec3 p, float bias){
  vec4 mv = viewMatrix*vec4(p,1.0); vW = p; vV = mv.xyz; gl_Position = projectionMatrix*mv;
  if (bias > 0.0) { vec4 m2 = mv; m2.xyz *= 1.0-bias/max(0.01,length(m2.xyz)); vec4 c2 = projectionMatrix*m2; gl_Position.z = c2.z/c2.w*gl_Position.w; }
}
`;

/** The palette of a water. Colours are what the eye should see at noon */
export interface Paint {
  /** shallows → deep, four flat tones */
  tones: [string, string, string, string];
  /** depths where one tone gives way to the next, units */
  steps: [number, number, number];
  /** depth at which about two thirds of the bottom are lost */
  clear: number;
  /** light through the crests */
  crest: string;
}
const vec = (s: string): THREE.Vector3 => { const c = new THREE.Color(s); return new THREE.Vector3(c.r, c.g, c.b); };
/** repaint at run time: `u` = the uniforms of a water or stream */
export function setPaint(u: Record<string, THREE.IUniform>, p: Partial<Paint>): void {
  if (p.tones) p.tones.forEach((t, i) => (u.uTone.value as THREE.Vector3[])[i].copy(vec(t))); if (p.steps) (u.uSteps.value as THREE.Vector3).set(...p.steps); if (p.clear) u.uClear.value = p.clear; if (p.crest) (u.uCrest.value as THREE.Vector3).copy(vec(p.crest));
}
/** light uniforms + shared engine uniforms (by identity) + paint */
export function fluidUniforms(p: Paint, lace: THREE.Texture, extra: Record<string, THREE.IUniform>): Record<string, THREE.IUniform> {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.lights) as Record<string, THREE.IUniform>;
  return Object.assign(u, CEL_UNIFORMS, SUN_SHADOW_UNIFORMS, {
    tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uRain: U.uRain, uNight: U.uNight, uLampImage: U.uLampImage,
    tLace: { value: lace }, uTone: { value: p.tones.map(vec) }, uSteps: { value: new THREE.Vector3(...p.steps) }, uClear: { value: p.clear }, uCrest: { value: vec(p.crest) }, uFoamTint: { value: new THREE.Color(0.97, 0.985, 1.0) },
  }, extra);
}
