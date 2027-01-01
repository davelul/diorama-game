/**
 * The water stands by itself: a great drop of sea that has not noticed there is no coast. Its form, in numbers and in GLSL, for everybody who has to know where it ends.
 *   A rounded slab from above (x⁴ + z⁴), half an ellipse from the side, widest at Y0 and drawn in a little under that, so that it hangs over the rim as a drop does.
 *   F(p) = √((x/X)⁴ + (z/Z)⁴) + ((y − Y0)/H)²      1 on the surface, less in the water
 */
import type { V3 } from '@/kit/geo';

export const DOME = { X: 32.7, Z: 28.6, Y0: 3, /** height over the waist, depth under it */ H: 19, B: 8 };
const { X, Z, Y0, H, B } = DOME, f = (n: number): string => n.toFixed(5);
/** 1 on the surface, 0 in the middle */
export const gauge = (x: number, y: number, z: number): number => { const u = (x / X) ** 2, w = (z / Z) ** 2, v = (y - Y0) / (y > Y0 ? H : B); return Math.sqrt(u * u + w * w) + v * v; };
/** height of the water over a place on the ground; under 0 where there is none */
export const roofY = (x: number, z: number): number => { const r = Math.hypot((x / X) ** 2, (z / Z) ** 2); return r >= 1 ? -99 : Y0 + H * Math.sqrt(1 - r); };
/** a: round it, 0 = the front, counter-clockwise from above · e: −0.5 the foot … 1.57 the top. k = a little inside (< 1) or outside */
export function onDome(a: number, e: number, k = 1): V3 { const s = Math.sin(a), c = Math.cos(a), q = Math.cos(e) * k / Math.pow(s ** 4 + c ** 4, 0.25); return [X * s * q, Y0 + Math.sin(e) * (e > 0 ? H : B) * k, Z * c * q]; }
/** the way out */
export function domeNormal(x: number, y: number, z: number): V3 { const u = (x / X) ** 2, w = (z / Z) ** 2, r = Math.max(1e-5, Math.hypot(u, w)), h = y > Y0 ? H : B, n: V3 = [(2 * u * x) / (X * X * r), (2 * (y - Y0)) / (h * h), (2 * w * z) / (Z * Z * r)], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }

export const DOME_GLSL = /* glsl */`
#ifndef AQ_DOME
#define AQ_DOME
/** 1 on the surface of the water, less inside */
float domeF(vec3 p){ vec3 q = vec3(p.x*${f(1 / X)}, (p.y - ${f(Y0)})*(p.y > ${f(Y0)} ? ${f(1 / H)} : ${f(1 / B)}), p.z*${f(1 / Z)}); q *= q; return length(q.xz) + q.y; }
vec3 domeN(vec3 p){ vec2 q = p.xz*vec2(${f(1 / X)}, ${f(1 / Z)}); q *= q; float r = max(length(q), 1e-4); return normalize(vec3(q.x*p.x*${f(1 / (X * X))}/r, (p.y - ${f(Y0)})*(p.y > ${f(Y0)} ? ${f(1 / (H * H))} : ${f(1 / (B * B))}), q.y*p.z*${f(1 / (Z * Z))}/r)); }
#endif
`;
/** where a ray that leaves the water at t1 came in. Newton on √F, which is convex: five steps are plenty, and it never jumps past */
export const DOME_RAY_GLSL = /* glsl */`
float domeIn(vec3 ro, vec3 rd, float t1){
  if (domeF(ro) < 1.0) return 0.0; float t = 0.0;
  for (int i = 0; i < 6; i++) { vec3 p = ro + rd*t, c = vec3(0.0, ${f(Y0)}, 0.0), q = vec3(p.x*${f(1 / X)}, (p.y - c.y)*(p.y > c.y ? ${f(1 / H)} : ${f(1 / B)}), p.z*${f(1 / Z)}), s = q*q; float r = max(length(s.xz), 1e-5), g = sqrt(r + s.y), ky = p.y > c.y ? ${f(1 / H)} : ${f(1 / B)};
    float d = (s.x*q.x*rd.x*${f(1 / X)}/r + s.z*q.z*rd.z*${f(1 / Z)}/r + q.y*rd.y*ky)/g; if (d > -1e-5) break; t = min(t + (1.0 - g)/d, t1); }
  return clamp(t, 0.0, t1);
}
`;
