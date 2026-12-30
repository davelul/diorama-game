/**
 * Weather inside the cabinet, drawn: rain in clean strokes with a splash in three drawings, flat flakes in three sizes, petals, leaves, embers, bubbles, fireflies.
 * Everything is animated on the GPU from two random vec4s per instance: it falls onto the real ground, lies there a while, splashes, ripples on water,
 * and spills over the edge of the slab where the diorama ends. One draw call per ingredient, no per-frame CPU work. Few and clear beats many and faint.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import type { ViewCtx, ViewSystem } from './types';
import type { LevelArt } from '@/levels/types';
import { FL, FLAKE_COLS, FLAKE_ROWS } from './fx/atlas';
import { FX_FRAG, FX_PARS, PREMUL, col, fxUniforms } from './fx/common';

type Kind = NonNullable<LevelArt['weather']>[number]['kind'];
interface Part { mesh: THREE.Mesh; max: number; amt: THREE.IUniform<number>; /** extra gate, e.g. night only */ gate: (night: number) => number }

const HEAD = /* glsl */`
attribute vec4 s0, s1; uniform vec3 uCol, uCol2; uniform float uAmt, uTop; uniform vec4 uF; uniform vec2 uResolution;
${FX_PARS}
/** a point of the diorama's plan; m = how far outside the edge it may fall */
vec2 plan(vec2 r, float m){ if (uBound.w > .5) { float a = r.x * TAU; return vec2(sin(a), cos(a)) * sqrt(r.y) * (uBound.x + m); } return (r * 2. - 1.) * (uBound.xy + m); }
vec2 windV(){ return uWind.xy * uWind.z * (1. + uWind.w * .45 * sin(uTime * .7)); }
vec3 camR(){ return vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); } vec3 camU(){ return vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); }
vec3 axisRot(vec3 v, vec3 k, float a){ float s = sin(a), c = cos(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
`;
/** Tumbling cut-outs in three sizes, most of them small: snow, leaves, petals, ash, foil stars. uF = fall speed, sway, lie seconds, spin; uFrames = drawing for small, middle, large */
const FALL_V = /* glsl */`${HEAD}
varying vec2 vUv; flat varying vec2 vFr; flat varying vec3 vTint; flat varying float vLit; varying float vA; uniform vec3 uFrames; uniform vec2 uSize;
void main(){
  float v = uF.x * mix(.7, 1.3, s1.x), Tf = uTop / v, T = Tf + uF.z * mix(.5, 1.4, s1.y), ph = uTime / T + s0.z * 17.; float cyc = floor(ph), t = fract(ph) * T; vec3 rr = h31(cyc * 1.7 + s0.w * 311.);
  vec2 g = plan(rr.xy, 1.1); float ins = boundD(g); vec3 gr = ground3(g); float left = max(Tf - t, 0.), gy = ins > 0. ? gr.g : -7.; if (ins <= 0.) left = max(Tf - t, 0.) ;
  bool wet = gr.g > gr.r + .06 && ins > 0.; float lie = t - Tf; float a = 1.;
  vec3 p = vec3(g.x, (ins > 0. ? gy : -7. + 7. ) + left * v, g.y); if (ins <= 0.) { p.y = uTop - t * v - 1.; left = max((p.y + 6.) / v, 0.); if (p.y < -6.) a = 0.; }
  p.xz -= windV() * left * mix(.9, 1.8, s1.z); float am = uF.y * min(left * .8, 1.); float w1 = uTime * mix(.8, 1.7, s1.w) + s0.x * TAU, w2 = uTime * mix(.5, 1.1, s1.y) + s0.y * TAU; p.xz += am * vec2(sin(w1) + .5 * sin(w2 * 2.3), cos(w2) + .5 * cos(w1 * 1.7)); p.y += am * .25 * abs(sin(w1));
  float land = 1. - smoothstep(0., .35, left); if (wet && uF.w < 2.9) a *= 1. - smoothstep(0., .35, lie); if (wet && uF.w >= 2.9) p.xz += windV() * max(lie, 0.) * .25;
  float cls = step(.52, s0.x) + step(.84, s0.x), size = (cls < .5 ? uSize.x : cls < 1.5 ? mix(uSize.x, uSize.y, .42) : uSize.y) * mix(.9, 1.1, s0.w) * a * smoothstep(0., .6, t) * (1. - smoothstep(T - .7, T, t)); if (s1.w * 1.0001 > uAmt * 4. || size < .001) { gl_Position = vec4(3.); return; }
  float an = uTime * uF.w * mix(.6, 1.4, s1.x) + s0.x * 20.; vec3 ax = normalize(h31(s0.y * 97.) - .5); vec3 r = axisRot(vec3(1., 0., 0.), ax, an), u = axisRot(vec3(0., 0., 1.), ax, an);
  if (land > 0.) { vec3 n = ins > 0. && !wet ? groundN(p.xz) : vec3(0., 1., 0.); float y2 = s0.w * TAU; vec3 fr = normalize(cross(n, vec3(cos(y2), 0., sin(y2)))), fu = cross(fr, n); r = normalize(mix(r, fr, land)); u = normalize(mix(u, fu, land)); p += n * .04 * land; if (ins > 0.) p.y = max(p.y, ground3(p.xz).g + .035); }
  vec3 n = normalize(cross(u, r)), F = normalize(cameraPosition - p); float fc = dot(n, F) > 0. ? 1. : -1.; vLit = (dot(n, uSunDir) * fc > -.35 ? 1. : 0.) * step(.4, sunVis(p + vec3(0., .1, 0.)));
  float f = uFrames[int(cls)]; vFr = vec2(mod(f, ${FLAKE_COLS}.), floor(f / ${FLAKE_COLS}. + .001)); vUv = position.xy; vTint = mix(uCol, uCol2, step(.62, s1.z) * .7); vA = 1.;
  vec4 vp = viewMatrix * vec4(p, 1.); float px = -2. * vp.z / (projectionMatrix[1][1] * uResolution.y); float s2 = max(size, px * 1.1); vA *= min(1., size / s2 * 1.3); vp.xyz += mat3(viewMatrix) * (r * position.x + u * position.y) * s2; gl_Position = projectionMatrix * vp;
}`;
const FALL_F = /* glsl */`varying vec2 vUv; flat varying vec2 vFr; flat varying vec3 vTint; flat varying float vLit; varying float vA; uniform sampler2D tFlake; uniform vec3 uCol2;
${FX_PARS}
void main(){ vec2 q = vec2(vUv.x, -vUv.y) * .5 + .5; vec4 t = texture(tFlake, (vFr + clamp(q, .01, .99)) / vec2(${FLAKE_COLS}., ${FLAKE_ROWS}.)); float a = smoothstep(.3, .7, t.a) * vA; if (a < .02) discard; vec3 m = t.rgb / max(t.a, .01); float tone = step(.5, m.r); vec3 c = mix(celMatter(mix(vTint, uCol2, step(.5, m.g)), vLit) * mix(.74, 1., tone), celMatter(vec3(1.), 1.), step(.5, m.b) * vLit); gl_FragColor = vec4(c * a, a); }`;

/** Rain: a clean stroke while it falls; where it lands a splash in three drawings, on water two thin rings. */
const RAIN_V = /* glsl */`${HEAD}
varying vec2 vUv; flat varying float vM, vK, vA; flat varying vec3 vC;
void main(){
  float v = 24. * mix(.9, 1.1, s1.x), Tf = (uTop + 6.) / v, T = Tf + .30, ph = uTime / T + s0.z * 13.; float cyc = floor(ph), t = fract(ph) * T; vec3 rr = h31(cyc * 1.31 + s0.w * 417.);
  vec2 g = plan(rr.xy, .55); float ins = boundD(g); vec3 gr = ground3(g); float gy = ins > 0. ? gr.g : -6.; bool wet = gr.g > gr.r + .04; vec2 w = windV() * 5.; vec3 dir = normalize(vec3(w.x, -v, w.y)); float left = Tf - t; if (s1.w > uAmt) { gl_Position = vec4(3.); return; }
  vUv = position.xy; float y0 = gy + left * v, near = step(.7, s1.y); vC = celGlow(mix(uCol2, uCol, near) * mix(1., .62, uNight));
  if (left > 0.) { if (y0 > uTop + 1.) { gl_Position = vec4(3.); return; } vec3 p = vec3(g.x, y0, g.y) - vec3(w.x, 0., w.y) * left; float len = mix(.7, 1.15, s1.z) * mix(1., 1.6, near); vec3 F = normalize(cameraPosition - p), sd = normalize(cross(dir, F)); vec4 vc = viewMatrix * vec4(p, 1.); float px = -2. * vc.z / (projectionMatrix[1][1] * uResolution.y), wd = max(mix(.018, .032, near), px * mix(.7, 1., near)); vM = 0.; vK = 0.; vA = mix(.42, .72, near);
    gl_Position = projectionMatrix * viewMatrix * vec4(p + sd * position.x * wd - dir * position.y * len, 1.); return; }
  if (ins <= 0. || s1.y < .35) { gl_Position = vec4(3.); return; }
  float k = -left / .30; vK = floor(k * 3.) / 3.; vA = .92; vec3 p = vec3(g.x, gy + .03, g.y);
  if (wet) { vM = 2.; p += vec3(position.x, .01, position.y) * mix(.10, .46, sqrt(k)) * mix(.7, 1.3, s1.y); vK = k; } else { vM = 1.; float s = mix(.15, .27, s1.x); p += camR() * position.x * s + vec3(0., 1., 0.) * (position.y + .72) * s; }
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const RAIN_F = /* glsl */`varying vec2 vUv; flat varying float vM, vK, vA; flat varying vec3 vC; uniform sampler2D tFlake;
void main(){ float a; if (vM < .5) { float y = vUv.y * .5 + .5, w = min(y * 7., 1.) * (1. - y * y), x = abs(vUv.x); a = clamp((w - x) / max(fwidth(vUv.x), .001) + .5, 0., 1.) * vA; }
  else if (vM < 1.5) { vec2 q = vec2(vUv.x, -vUv.y) * .5 + .5; a = smoothstep(.3, .7, texture(tFlake, (vec2(${FL.CROWN % FLAKE_COLS}. + floor(vK * 3. + .5), ${Math.floor(FL.CROWN / FLAKE_COLS)}.) + clamp(q, .01, .99)) / vec2(${FLAKE_COLS}., ${FLAKE_ROWS}.)).a) * vA; }
  else { float r = length(vUv), f = fwidth(r), h = .07 * (1. - vK); a = max(clamp((h - abs(r - .9)) / f + .5, 0., 1.), .7 * clamp((h * .8 - abs(r - .5)) / f + .5, 0., 1.)) * .75; }
  if (a < .02) discard; gl_FragColor = vec4(vC * a, a); }`;

/** Points of light with a crisp core: pollen, fireflies, embers, spores. uF.x = mode 0..3 */
const MOTE_V = /* glsl */`${HEAD}
varying vec2 vUv; flat varying vec3 vC; flat varying float vM, vA; uniform vec2 uSize;
void main(){
  float mode = uF.x; vec3 p; float b = 1.; vec2 w = windV(); vUv = position.xy; vM = mode; if (s1.w > uAmt) { gl_Position = vec4(3.); return; } vec3 wob = vec3(sin(uTime * mix(.2, .5, s1.x) + s0.x * 40.), sin(uTime * mix(.25, .6, s1.y) + s0.y * 40.), cos(uTime * mix(.2, .5, s1.z) + s0.z * 40.)); float size = mix(uSize.x, uSize.y, s0.w * s0.w); vec3 c = mix(uCol, uCol2, s1.z);
  if (mode < .5) { // pollen: wraps through the box, only visible where the key light really reaches
    vec2 q = fract(s0.xy + w * uTime * .012 * mix(.6, 1.4, s1.x)); p = vec3((q * 2. - 1.) * uBound.xy, 0.); p = vec3(p.x, 0., p.y); float g = ground3(p.xz).g; p.y = g + .2 + pow(s0.z, 1.6) * uTop; p += wob * vec3(.7, .45, .7); vec3 F = normalize(p - cameraPosition); b = step(.4, sunVis(p)) * smoothstep(-.35, .15, sin(uTime * mix(.5, 1.3, s1.y) + s0.x * 90.)); vec2 ed = smoothstep(vec2(0.), vec2(.08), q) * smoothstep(vec2(0.), vec2(.08), 1. - q); b *= ed.x * ed.y * step(0., boundD(p.xz)); size *= b; if (b < .05) { gl_Position = vec4(3.); return; } }
  else if (mode < 1.5) { // fireflies: wander, then answer each other
    vec2 g = plan(s0.xy, -2.); vec3 r = h31(s0.w * 77.); p = vec3(g.x, 0., g.y) + vec3(sin(uTime * (.17 + r.x * .2) + r.y * TAU) * 2.6 + sin(uTime * .53 + r.z * TAU) * .8, 0., cos(uTime * (.15 + r.y * .2) + r.x * TAU) * 2.6 + sin(uTime * .47 + r.x * 9.) * .8); p.y = ground3(p.xz).g + .5 + s0.z * 2. + .35 * wob.y; float T = mix(2.6, 5.2, s1.x), bl = fract(uTime / T + s1.y); b = smoothstep(0., .07, bl) * (1. - smoothstep(.12, .42, bl)); size *= .35 + .65 * b; b *= step(.5, boundD(p.xz)); if (b < .01) { gl_Position = vec4(3.); return; } }
  else if (mode < 2.5) { // embers riding the heat
    float T = mix(3., 7., s1.x), ph = uTime / T + s0.z * 9., cyc = floor(ph), k = fract(ph); vec3 r = h31(cyc * 2.3 + s0.w * 151.); vec2 g = plan(r.xy, -1.); p = vec3(g.x, ground3(g).g + .1 + uTop * .8 * (k + .35 * k * k), g.y); p.xz += w * k * T * .9; p += wob * .6 * k * vec3(2., .5, 2.); c = mix(uCol, uCol2, step(.45, k)); size *= smoothstep(0., .05, k) * (1. - smoothstep(.5, 1., k)); }
  else { // spores: slow snow falling upward, faintly alight at night
    float T = mix(8., 15., s1.x), ph = uTime / T + s0.z * 9., cyc = floor(ph), k = fract(ph); vec3 r = h31(cyc * 2.9 + s0.w * 173.); vec2 g = plan(r.xy, -.6); p = vec3(g.x, ground3(g).g + .1 + uTop * .55 * k, g.y); p.xz += w * k * T * .35; p += wob * vec3(.8, .3, .8); float e = smoothstep(0., .1, k) * (1. - smoothstep(.75, 1., k)); size *= e * (.8 + .2 * sin(uTime * 1.4 + s0.x * 50.)); }
  vC = celGlow(c); vec4 vp = viewMatrix * vec4(p, 1.); float px = -2. * vp.z / (projectionMatrix[1][1] * uResolution.y), s2 = max(size, px * 1.3); vA = min(1., size / s2 * 1.2); vp.xy += position.xy * s2; gl_Position = projectionMatrix * vp;
}`;
const MOTE_F = /* glsl */`varying vec2 vUv; flat varying vec3 vC; flat varying float vM, vA;
void main(){ float r = length(vUv), f = max(fwidth(r), .001), a; vec3 c = vC; if (r > 1.) discard;
  if (vM > .5 && vM < 1.5) { float core = clamp((.34 - r) / f + .5, 0., 1.), ring = clamp((.97 - r) / f + .5, 0., 1.); c = mix(vC, vec3(max(vC.r, max(vC.g, vC.b))), core * .75); a = max(core, ring * .26); }
  else if (vM > 2.5) { float core = clamp((.62 - r) / f + .5, 0., 1.); a = max(core * .9, clamp((.97 - r) / f + .5, 0., 1.) * .35); }
  else a = clamp((.9 - r) / f + .5, 0., 1.) * .85;
  a *= vA; gl_FragColor = vec4(c * a, a); }`;

/** Sand (or drift snow) running over the ground in long drawn streaks. */
const SAND_V = /* glsl */`${HEAD}
varying vec2 vUv; varying float vA; varying vec3 vL; varying float vSd;
void main(){ float T = mix(2.2, 4., s1.x), ph = uTime / T + s0.z * 11., cyc = floor(ph), k = fract(ph); vec3 r = h31(cyc * 1.9 + s0.w * 199.); vec2 d = normalize(uWind.xy + 1e-4), n = vec2(-d.y, d.x), g = plan(r.xy, -1.); float sp = mix(5., 9., s1.y) * (.5 + uWind.z), L = mix(5., 10., s1.z), W = mix(.35, .75, s0.x); if (s1.w > uAmt) { gl_Position = vec4(3.); return; }
  float u = position.x; vec2 q = g + d * (sp * T * (k - .5) + (u - .5) * L) + n * (position.y * W + .22 * sin(u * 3. + uTime * 1.3 + s0.y * 30.)); vec3 gr = ground3(q); float hh = .07 + .5 * position.z * (.35 + .65 * u); vec3 p = vec3(q.x, gr.g + hh, q.y); vUv = vec2(u, position.y); float e = boundD(q); vA = smoothstep(0., .25, k) * (1. - smoothstep(.7, 1., k)) * smoothstep(0., 1.5, e); vL = vec3(sunVis(p + vec3(0., .2, 0.))); vSd = s0.w * 37.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const SAND_F = /* glsl */`varying vec2 vUv; varying float vA; varying vec3 vL; varying float vSd; uniform vec3 uCol, uCol2;
${FX_PARS}${FX_FRAG}
void main(){ float f = max(fwidth(vUv.y), .002), a = 0., hi = 0.; // three strands running side by side, thick in front, drying out behind
  for (int i = 0; i < 3; i++) { float fi = float(i), h = h11(vSd * 3.1 + fi * 7.7), h2 = h11(vSd * 5.3 + fi * 3.3), t = clamp((vUv.x - h * .34) / (1. - .34 * h - .2 * h2), 0., 1.), w = (.10 + .10 * h2) * min(1., t * 1.5) * min(1., (1. - t) * 9.) * step(.001, t), y = (fi - 1.) * .56 + (h - .5) * .3 + .10 * sin(vUv.x * 7. + vSd * 9. + fi * 2. - uTime * 2.2), q = clamp((w - abs(vUv.y - y)) / f + .5, 0., 1.); if (q > a) { a = q; hi = step(.5, h2); } }
  a *= .62 * vA * softFade(.10); if (a < .01) discard; gl_FragColor = vec4(celMatter(mix(uCol2, uCol, hi), step(.4, vL.x)) * a, a); }`;

/** Air in water: little lenses that wobble upward. */
const BUB_V = /* glsl */`${HEAD}
varying vec2 vUv; varying float vA; varying vec3 vP; varying float vS; uniform vec2 uSize;
void main(){ float cl = floor(s0.w * 23.), T = mix(5., 8., h11(cl + 3.)), ph = uTime / T + h11(cl) * 7. + s0.z * .22, cyc = floor(ph), k = fract(ph); vec3 r = h31(cl * 3.1 + cyc * 1.7); vec2 g = plan(r.xy, -2.) + (s0.xy - .5) * .9; if (s1.w > uAmt) { gl_Position = vec4(3.); return; }
  vec3 p = vec3(g.x, ground3(g).r + .1 + uTop * (k * .8 + .2 * k * k), g.y); float w = uTime * mix(3., 5., s1.x) + s0.x * 30.; p.xz += vec2(sin(w), cos(w * .83)) * .13 * (.4 + k) + windV() * k * T * .2; float size = mix(uSize.x, uSize.y, pow(s1.y, 2.5)) * (.75 + .45 * k); size *= smoothstep(0., .03, k) * (1. - smoothstep(.97, 1., k)); vec2 sq = vec2(1. + .1 * sin(w * 2.1), 1. - .1 * sin(w * 2.1)); vUv = position.xy; vA = 1.; vP = p; vS = size; vec4 vp = viewMatrix * vec4(p, 1.); vp.xy += position.xy * sq * size; vp.z += size; gl_Position = projectionMatrix * vp; }`;
const BUB_F = /* glsl */`varying vec2 vUv; varying float vA; varying vec3 vP; varying float vS; uniform vec3 uCol;
${FX_PARS}
void main(){ float r = length(vUv), f = max(fwidth(r), .001); if (r > 1.) discard;                       // an outline, a window, a glint at the foot: that is all a bubble is
  float ring = clamp((.11 - abs(r - .86)) / f + .5, 0., 1.) * mix(.45, 1., step(-.1, vUv.x * -.5 + vUv.y)), an = atan(vUv.y, vUv.x), win = clamp((.09 - abs(r - .58)) / f + .5, 0., 1.) * step(1.75, an) * step(an, 2.75), dot_ = clamp((.12 - length(vUv - vec2(.38, -.42))) / f + .5, 0., 1.);
  float body = clamp((.86 - r) / f + .5, 0., 1.) * .14, a = max(max(ring * .85, max(win, dot_) * .95), body); vec3 c = mix(celMatter(uCol, 1.), celGlow(vec3(1.)), max(win, dot_)); gl_FragColor = vec4(c * a, a); }`;

/** Falling stars: a needle of light that burns out before it lands. */
const STAR_V = /* glsl */`${HEAD}
varying vec2 vUv; varying vec3 vC;
void main(){ float T = mix(5., 13., s1.x), ph = uTime / T + s0.z, cyc = floor(ph), t = fract(ph) * T, D = mix(.8, 1.35, s1.y); vec3 r = h31(cyc * 3.7 + s0.w * 83.); float k = t / D; if (k > 1.25 || s1.w > uAmt || uNight < .05) { gl_Position = vec4(3.); return; } vec3 dir = normalize(vec3(r.x > .5 ? .8 : -.8, -.62, .1 + .25 * r.z)), a = vec3((r.x > .5 ? -1. : 1.) * uBound.x * mix(.1, .95, r.y), uTop * 1.05, -uBound.y * mix(.2, .95, r.z)); float len = uBound.x * .85; float h = min(k, 1.), tl = max(0., (k - .32) * 1.15); vec3 A = a + dir * len * h, B = a + dir * len * min(tl, h); vec4 va = viewMatrix * vec4(A, 1.), vb = viewMatrix * vec4(B, 1.); vec2 d = normalize(va.xy - vb.xy + 1e-4); float px = -2. * va.z / (projectionMatrix[1][1] * uResolution.y), w = max(.05, px * 1.2); vec4 vp = position.y > 0. ? va : vb; vp.xy += vec2(-d.y, d.x) * position.x * w + d * position.y * w; vUv = position.xy; vC = celGlow(mix(uCol2, uCol, position.y * .5 + .5)) * smoothstep(0., .12, k) * (1. - smoothstep(.75, 1.25, k)); gl_Position = projectionMatrix * vp; }`;
const STAR_F = /* glsl */`varying vec2 vUv; varying vec3 vC; void main(){ float y = vUv.y * .5 + .5, w = y > .94 ? (1. - y) / .06 : mix(.06, 1., y * y), a = clamp((w - abs(vUv.x)) / max(fwidth(vUv.x), .001) + .5, 0., 1.) * y; if (a < .01) discard; gl_FragColor = vec4(vC * a, a * .6); }`;

function quads(n: number): THREE.InstancedBufferGeometry { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return seeds(g, n); }
function seeds(g: THREE.InstancedBufferGeometry, n: number): THREE.InstancedBufferGeometry { for (const k of ['s0', 's1']) { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); if (k === 's1') for (let i = 0; i < n; i++) a[i * 4 + 3] = (i + 0.5) / n; g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4)); } g.instanceCount = n; return g; }

/** what each kind of weather is made of */
export function createWeatherParts(ctx: ViewCtx, list: NonNullable<LevelArt['weather']>): { parts: { part: Part; src: number }[]; dispose(): void } {
  const q = ctx.engine.quality.particles, b = ctx.def.bounds, area = (b.type === 'rect' ? b.hx * b.hz * 4 : Math.PI * b.r * b.r) / 3100, out: { part: Part; src: number }[] = [];
  const add = (src: number, name: string, vs: string, fs: string, n: number, u: Record<string, THREE.IUniform>, geo?: (n: number) => THREE.InstancedBufferGeometry, gate: Part['gate'] = () => 1, order = 30): void => {
    const max = Math.max(1, Math.round(n * q * area)), amt = { value: 1 }; const m = new THREE.Mesh((geo ?? quads)(max), new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, name: 'weather-' + name, vertexShader: vs, fragmentShader: fs, uniforms: fxUniforms({ uAmt: amt, uTop: { value: 15 }, uF: { value: new THREE.Vector4() }, uCol2: { value: new THREE.Color(1, 1, 1) }, uSize: { value: new THREE.Vector2(0.05, 0.1) }, uFrames: { value: new THREE.Vector3() }, ...u }) })); m.frustumCulled = false; m.renderOrder = order; m.layers.set(LAYER.FX); m.name = 'weather-' + name; ctx.engine.scene.add(m); out.push({ part: { mesh: m, max, amt, gate }, src });
  };
  const C = (c: string): THREE.IUniform => ({ value: col(c).clone() }), F = (x: number, y = 0, z = 0, w = 0): THREE.IUniform => ({ value: new THREE.Vector4(x, y, z, w) }), Z = (a: number, c: number): THREE.IUniform => ({ value: new THREE.Vector2(a, c) }), fr = (a: number, c: number, d: number): THREE.IUniform => ({ value: new THREE.Vector3(a, c, d) }), top = (v: number): THREE.IUniform => ({ value: v }), night = (n: number): number => Math.max(0, (n - 0.15) / 0.85);
  list.forEach((w, i) => {
    const c = w.color; const k: Kind = w.kind;
    switch (k) {
      case 'rain': add(i, 'rain', RAIN_V, RAIN_F, 2300, { uCol: C(c ?? '#f2f9ff'), uCol2: C('#b9d2ee'), uTop: top(13) }, undefined, undefined, 60); break;
      case 'snow': add(i, 'snow', FALL_V, FALL_F, 2900, { uCol: C(c ?? '#ffffff'), uCol2: C('#dcecff'), uF: F(1.15, 0.7, 5, 0.9), uSize: Z(0.055, 0.23), uFrames: fr(FL.HEXDOT, FL.CLUMP, FL.SNOW) }); break;
      case 'leaves': add(i, 'leaves', FALL_V, FALL_F, 380, { uCol: C(c ?? '#f2ab36'), uCol2: C('#d2562a'), uF: F(1.35, 1.2, 12, 2.4), uSize: Z(0.17, 0.36), uFrames: fr(FL.BIRCH, FL.BIRCH, FL.OAK), uTop: top(11) }); break;
      case 'petals': add(i, 'petals', FALL_V, FALL_F, 620, { uCol: C(c ?? '#ffeaf1'), uCol2: C(c ? c : '#ff9dbb'), uF: F(0.85, 1.25, 14, 2.2), uSize: Z(0.12, 0.24), uFrames: fr(FL.PETAL2, FL.PETAL2, FL.PETAL), uTop: top(10) }); break;
      case 'pollen': add(i, 'pollen', MOTE_V, MOTE_F, 420, { uCol: C(c ?? '#ffe9a8'), uCol2: C('#fffbe6'), uF: F(0), uSize: Z(0.028, 0.055), uTop: top(9) }); break;
      case 'ash': add(i, 'ash', FALL_V, FALL_F, 460, { uCol: C(c ?? '#9a909c'), uCol2: C('#5e5668'), uF: F(0.7, 1, 6, 1.4), uSize: Z(0.055, 0.15), uFrames: fr(FL.ASH, FL.ASH, FL.POWDER) }); add(i, 'embers', MOTE_V, MOTE_F, 260, { uCol: C('#ffc24a'), uCol2: C('#ff5a1c'), uF: F(2), uSize: Z(0.045, 0.09), uTop: top(12) }); break;
      case 'sand': add(i, 'sand', SAND_V, SAND_F, 90, { uCol: C(c ?? '#ffe9bc'), uCol2: C(c ?? '#e6c284') }, (n) => { const g = new THREE.InstancedBufferGeometry(), L = 12, p: number[] = [], ix: number[] = []; for (let r = 0; r < 2; r++) for (let j = 0; j <= L; j++) for (const s of [-1, 1]) p.push(j / L, s, r); for (let r = 0; r < 2; r++) for (let j = 0; j < L; j++) { const o = r * (L + 1) * 2 + j * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return seeds(g, n); }); break;
      case 'bubbles': add(i, 'bubbles', BUB_V, BUB_F, 420, { uCol: C(c ?? '#d8f6ff'), uSize: Z(0.07, 0.34), uTop: top(14) }, undefined, undefined, 20); break;
      case 'spores': add(i, 'spores', MOTE_V, MOTE_F, 320, { uCol: C(c ?? '#e2f8b0'), uCol2: C(c ?? '#a6ecd0'), uF: F(3), uSize: Z(0.05, 0.12), uTop: top(13) }); break;
      case 'fireflies': add(i, 'fireflies', MOTE_V, MOTE_F, 130, { uCol: C(c ?? '#d8ff7a'), uCol2: C(c ?? '#ffd860'), uF: F(1), uSize: Z(0.2, 0.32) }, undefined, night, 60); break;
      case 'stars': add(i, 'stars', STAR_V, STAR_F, 14, { uCol: C(c ?? '#ffffff'), uCol2: C('#8fb4ff') }, undefined, night, 20); add(i, 'foil', FALL_V, FALL_F, 130, { uCol: C('#ffe48a'), uCol2: C('#ffc23c'), uF: F(0.6, 0.9, 7, 2.2), uSize: Z(0.08, 0.18), uFrames: fr(FL.PSTAR, FL.PSTAR, FL.FOIL), uTop: top(12) }, undefined, night); break;
    }
  });
  return { parts: out, dispose() { for (const { part } of out) { part.mesh.removeFromParent(); part.mesh.geometry.dispose(); (part.mesh.material as THREE.Material).dispose(); } } };
}
export function createWeather(ctx: ViewCtx): ViewSystem {
  ctx.vfx.init(ctx); const list = ctx.art.weather ?? [], w = createWeatherParts(ctx, list), flies = list.findIndex((x) => x.kind === 'fireflies'), lamp = col(list[flies]?.color ?? '#d8ff7a');
  return {
    update(c) {
      const day = c.engine.day; let rain = -1;
      for (const { part, src } of w.parts) { const s = list[src], a = Math.max(0, Math.min(1, (typeof s.amount === 'function' ? s.amount(day) : s.amount) * part.gate(c.engine.night))); part.amt.value = a; part.mesh.visible = a > 0.004; (part.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.max(1, Math.ceil(part.max * a)); if (s.kind === 'rain') rain = a; }
      if (rain >= 0) { const e = c.engine as unknown as { rain?: number }; if ('rain' in e) e.rain = rain; }
      if (flies >= 0 && c.engine.night > 0.3) for (let i = 0; i < 3; i++) { const t = c.engine.time, b = c.def.bounds, R = (b.type === 'rect' ? b.hx : b.r) * 0.6, k = (t / 4.1 + i * 0.37) % 1, l = k < 0.07 ? k / 0.07 : Math.max(0, 1 - (k - 0.07) / 0.35); if (l > 0.02) { const x = Math.sin(t * 0.07 + i * 2.1) * R, z = Math.cos(t * 0.061 + i * 1.7) * R * 0.8; c.engine.lights.flash(x, c.vfx.fx!.y(x, z) + 1, z, lamp, 2.2 * l * c.engine.night, 4.5, 0.35); } }
    },
    dispose() { w.dispose(); },
  };
}
