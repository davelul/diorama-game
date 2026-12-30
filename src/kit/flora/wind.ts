/** One wind for everything that grows: travelling gust fronts shared by grass, bushes and trees, plus the points where heroes push plants aside. */
import * as THREE from 'three';
import { noiseTex } from '../terrain/bank';

/** Up to 8 things that push grass and flowers aside. xyz = position, w = radius (0 = unused). Shared by all plants. */
export const BEND = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) };
/** Feed from the hero/enemy view each frame: `setBend(slot, x, y, z, 0.9)`; radius 0 releases the slot. */
export function setBend(i: number, x: number, y: number, z: number, radius: number): void { if (i >= 0 && i < 8) BEND.value[i].set(x, y, z, radius); }
export const windUniforms = (): Record<string, THREE.IUniform> => ({ tWindN: { value: noiseTex() }, uBend: BEND });
export const WIND_GLSL = /* glsl */`
#ifndef LAND_WIND
#define LAND_WIND
uniform sampler2D tWindN; uniform vec4 uBend[8];
/** xy = lean along world xz, z = gust 0..1 at that place. The fronts travel at one speed; a stronger wind bends further (time × a strength that changes would whip) */
vec3 landWind(vec2 p){ vec2 d = normalize(uWind.xy + vec2(1e-4, 0.0)); const float sp = 4.4; vec2 q = p - d*uTime*sp; float a = textureLod(tWindN, q*vec2(0.017), 0.0).r, b = textureLod(tWindN, (p - d*uTime*sp*1.6)*0.05 + 0.37, 0.0).g; float g = smoothstep(0.38, 0.80, a*0.75 + b*0.35); float s = uWind.z*(0.30 + 0.55*b) + uWind.w*g*0.85; vec2 side = vec2(-d.y, d.x)*(b-0.5)*0.5; return vec3((d + side)*s, g); }
/** push-aside: xz = horizontal push (0..1), y = flattening 0..1 */
vec3 landBend(vec3 p){ vec3 r = vec3(0.0); for (int i = 0; i < 8; i++){ vec4 b = uBend[i]; if (b.w <= 0.0) continue; vec2 d = p.xz - b.xz; float l = length(d); float k = smoothstep(b.w, b.w*0.25, l)*step(abs(p.y-b.y), 1.6); r.xz += d/max(l, 0.05)*k; r.y = max(r.y, k); } return r; }
#endif
`;
/** Adds light passing through leaves for every light source (shadowed), and a glow against the sun. Use in a patch: fragPars += TRANS_PARS, fragPhys = TRANS_PHYS; set `float leafT` (0..1) and `vec3 leafC` (transmitted tint) globals. */
export const TRANS_PARS = /* glsl */`
float leafT = 0.0; vec3 leafC = vec3(1.0);
vec3 leafBack(vec3 l, vec3 n, vec3 v){ float b = max(0.0, 0.35 - 0.65*dot(n, l)); float f = max(0.0, dot(-v, l)); f *= f; f *= f; return leafC*leafT*(b*0.55 + f*1.15); }
`;
export const TRANS_PHYS = `
#undef RE_Direct
#define RE_Direct(dl, gp, gn, gv, gc, mt, rl) { RE_Direct_Physical(dl, gp, gn, gv, gc, mt, rl); rl.directDiffuse += dl.color*leafBack(dl.direction, gn, gv)*diffuseColor.rgb*RECIPROCAL_PI; }
`;
