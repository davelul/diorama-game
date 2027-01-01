/**
 * Everything that blows, burns and glimmers over the sand is ONE program with nine faces. A program costs memory and load time, a branch on a uniform costs nothing, and the whole game has to stay under ninety of them.
 *   hazeMat('grains', { uK, uGust, uDir })       the material of one of them. `aD` carries what a vertex knows, `aE` what does not fit
 * All are premultiplied and two-sided: those two are part of what makes a program, blending and depth are not.
 *   haboob    the wall of the storm: puffs cut out of paper, solid outside the island, none over the land      aD = along, height, kind, phase (per instance)
 *   skin      what the storm does on the ground: streaming tongues, the bank that rolls with the front, the shadow of the Sand Spirit        aD.x = calm (roads, plots), aD.y = where there is sand
 *   grains    sand drawn out by speed                      aD = four random numbers (per instance)
 *   drift     the veil that leaves a crest                aD = along, arc, height, strength
 *   heat      three wavy strokes at noon                  aD = middle, phase
 *   tracks    footprints, multiplied on the sand          aD.xy = in the print
 *   fire      blue fire and ordinary fire                 aD = place, height · aE.x = ordinary (per instance)
 *   well      nine stars on the floor of the pool         aD = in the star, kind, phase
 *   spirit    the face of sand                            aD.xyz = normal with the mouth open, aD.w = depth with the mouth open
 */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { noiseTex } from '@/kit/terrain/bank';
import { REPOSE, WIND } from './land';

const KINDS = ['haboob', 'skin', 'grains', 'drift', 'heat', 'tracks', 'fire', 'well', 'spirit'] as const;
export type Haze = (typeof KINDS)[number];

const VERT = /* glsl */`
attribute vec4 aD, aE; uniform int uKind; uniform float uTime, uFront, uWall, uK, uGust, uPow, uRise, uOpen, uY; uniform vec2 uDir; uniform vec3 uCam;
varying vec4 v0, v1; varying vec3 v2, v3; const vec4 AWAY = vec4(2.0, 2.0, 2.0, 1.0);
vec3 vRight(){ return vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); } vec3 vUp(){ return vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); }
void vHaboob(){ float k = aD.z, rise = fract(aD.w + uTime*0.16*(0.7 + 0.6*k)); vec2 perp = vec2(-uDir.y, uDir.x); float lag = aD.y*3.5 + k*5.0 + 2.6*sin(aD.x*0.16 + 1.0) + 1.5*sin(aD.x*0.41); vec2 c = -uDir*(uFront + lag) + perp*(aD.x + 1.2*sin(uTime*0.5 + k*20.0));
  // beyond the edge it is a wall. Where it comes in over the land it breaks: nothing stands between the player and the road, and the combers on the ground (skin) tell where the front is
  float land = smoothstep(3.0, -0.6, max(abs(c.x) - 30.0, abs(c.y) - 26.0)), h = mix(0.6 + aD.y*8.5*uWall + rise*2.2, 0.25 + 0.5*aD.y, land), r = (2.4 + 2.6*k + 1.4*rise)*(0.55 + 0.55*uWall)*smoothstep(0.0, 0.25, rise)*smoothstep(1.0, 0.75, rise)*mix(1.0, 0.42, land);
  vec4 mv = viewMatrix*vec4(c.x, h, c.y, 1.0); float ro = k*6.28 + uTime*(k - 0.5)*0.9; vec2 q = position.xy; mv.xy += q*r; v2 = vRight()*q.x + vUp()*q.y; v0 = vec4(cos(ro), sin(ro), k, rise); v3 = vec3(c.x, h, c.y) + v2*r;
  vec2 e = abs(c)/vec2(34.0, 30.0); float a = smoothstep(0.0, 0.35, uWall)*smoothstep(1.25, 0.95, max(e.x, e.y))*mix(0.94, 0.0, smoothstep(0.0, 0.6, land)); v1 = vec4(q, -mv.z, a); gl_Position = a < 0.003 ? AWAY : projectionMatrix*mv; }
void vSkin(){ v3 = position + vec3(0.0, 0.10*uK, 0.0); v1 = vec4(aD.xy, 0.0, 0.0); gl_Position = projectionMatrix*viewMatrix*vec4(v3, 1.0); }
void vGrains(){ vec2 perp = vec2(-uDir.y, uDir.x); float sp = 0.75 + 0.6*aD.w; float x = fract(aD.x + uGust*0.045*sp)*76.0 - 38.0; float y = 0.25 + 9.0*aD.z*aD.z + 0.5*sin(x*0.35 + aD.y*30.0); vec2 c = uDir*x + perp*((aD.y - 0.5)*72.0 + 1.2*sin(x*0.2 + aD.w*9.0)); vec3 p = vec3(c.x, y, c.y), d = normalize(vec3(uDir.x, 0.06*sin(x*0.35 + aD.y*30.0), uDir.y)); float L = 1.1 + 2.4*aD.w; vec3 side = normalize(cross(d, uCam - p)); p += d*position.x*L + side*position.y*(0.012 + 0.018*aD.y); vec2 e = abs(c)/vec2(31.0, 27.0); float a = step(aD.y*0.98, uK)*uK*(0.30 + 0.5*aD.w)*smoothstep(1.02, 0.92, max(e.x, e.y)); v1 = vec4(position.y, 0.0, position.x, a); gl_Position = a < 0.01 ? AWAY : projectionMatrix*viewMatrix*vec4(p, 1.0); }
void vDrift(){ v0 = aD; float u = aD.x, L = (1.3 + 0.5*aD.z)*(0.75 + 0.9*uPow); vec3 p = position; p.xz += uDir*u*L; float fl = sin(uTime*2.3 + aD.y*0.9)*0.5 + sin(uTime*3.7 + aD.y*2.1)*0.3; p.y += 0.02 + (0.32 + 0.55*uPow)*sqrt(u) + fl*0.10*u - ${REPOSE.toFixed(2)}*0.55*L*u*u; v3 = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }
void vHeat(){ float over = smoothstep(0.60, 0.34, abs(viewMatrix[1][2])); /* from above they would lie on the sand like string */ float t = floor(uTime*8.0)/8.0, x = position.x, life = fract(t*0.16 + aD.w*0.31), grow = smoothstep(0.0, 0.25, life)*smoothstep(1.0, 0.7, life), w = 0.05*sqrt(max(0.0, 1.0 - x*x))*grow; v1 = vec4(0.0, 0.0, 0.0, uPow*0.55*step(0.01, w)*over);
  vec3 p = aD.xyz + vRight()*(x*position.z*(0.5 + 0.5*grow)) + vec3(0.0, life*0.55 + 0.11*sin(x*7.0 + aD.w + t*5.0)*(1.0 - 0.4*x*x) + position.y*w, 0.0); gl_Position = uPow*over < 0.01 ? AWAY : projectionMatrix*viewMatrix*vec4(p, 1.0); }
void vTracks(){ v1 = vec4(aD.xy, 0.0, 0.0); gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }
void vFire(){ vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), up = normalize(vUp() + vec3(0.0, 1.2, 0.0)), p = aD.xyz + (r*position.x + up*position.y)*aD.w; v1 = vec4(position.xy, fract(dot(aD.xz, vec2(0.37, 0.61)))*6.28, aE.x); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }
void vWell(){ v0 = aD; vec3 p = position; p.xz += 0.05*vec2(sin(uTime*1.3 + p.z*2.1), cos(uTime*1.1 + p.x*1.9)); float t = (uY - uCam.y)/min(p.y - uCam.y, -0.01); p = uCam + (p - uCam)*clamp(t, 0.0, 1.0); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }   // drawn where the line of sight meets the water, so that they lie deep and still come after the water in the picture
void vSpirit(){ vec3 p = vec3(position.xy, mix(position.z, aD.w, uOpen)); p.z += 0.10*sin(position.y*1.3 + uTime*2.1 + position.x*0.7); p *= mix(0.72, 1.0, uRise); p.z += uOpen*0.35*max(0.0, p.y + 2.0); vec4 w = modelMatrix*vec4(p, 1.0); v3 = w.xyz; v1 = vec4(position.xy, 0.0, 0.0); v2 = normalize(mat3(modelMatrix)*mix(normal, aD.xyz, uOpen)); gl_Position = projectionMatrix*viewMatrix*w; }
void main(){ v0 = v1 = vec4(0.0); v2 = v3 = vec3(0.0); if (uKind == 0) vHaboob(); else if (uKind == 1) vSkin(); else if (uKind == 2) vGrains(); else if (uKind == 3) vDrift(); else if (uKind == 4) vHeat(); else if (uKind == 5) vTracks(); else if (uKind == 6) vFire(); else if (uKind == 7) vWell(); else vSpirit(); }`;

const FRAG = /* glsl */`
uniform int uKind; uniform sampler2D tN, tDepth; uniform vec2 uRes, uNF, uDir; uniform vec3 uCam; uniform vec4 uFace, uFace2; uniform float uK, uGust, uFront, uWall, uPow, uNight, uRise, uOpen, uGone, uStare; varying vec4 v0, v1; varying vec3 v2, v3;
${SUN_SHADOW_GLSL} ${CEL_GLSL}
float eyeZ(float d){ float z = d*2.0 - 1.0; return 2.0*uNF.x*uNF.y/(uNF.y + uNF.x - z*(uNF.y - uNF.x)); } float softK(float vz, float r){ return clamp((eyeZ(texture2D(tDepth, gl_FragCoord.xy/uRes).r) - vz)/r, 0.0, 1.0); }
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))))*43758.5453); }
void fHaboob(){ vec2 vQ = v1.xy; float d = length(vQ); if (d > 1.0) discard; vec2 p = mat2(v0.x, v0.y, -v0.y, v0.x)*vQ; float n = texture2D(tN, p*0.11 + v0.z*7.0).r, n2 = texture2D(tN, p*0.30 + v0.z*3.0).g, q = d + (n - 0.5)*0.50 + (n2 - 0.5)*0.22, e = fwidth(q)*0.8 + 0.004;
  float a = smoothstep(0.74 + e, 0.74 - e, q)*v1.w*softK(v1.z, 1.2); if (a < 0.004) discard; vec3 N = normalize(v2*1.2 + vec3((n - 0.5)*0.8, 0.45 + (n2 - 0.5)*0.6, 0.0));
  gl_FragColor = vec4(celLight(mix(vec3(0.86, 0.55, 0.32), vec3(0.97, 0.76, 0.48), smoothstep(0.50 + e, 0.50 - e, q)), N, 1.0)*a, a); }
/** the front on the ground: three combers of dust, one behind the other, each with a scalloped edge that curls over and a pale crest, as one draws surf. Everything is one layer: it can never cover more than its own alpha.
    P = how far behind the front, how far along it. Gives how thick it lies (0..1) and its tone (0 shade, 1 crest) */
vec2 bank(vec2 P){ float thick = 0.0, tone = 0.45; for (int k = 2; k >= 0; k--) { float fk = float(k), W = 3.4 + 0.5*fk, off = fk*3.3 + 0.9*sin(P.y*0.19 + fk*2.1), yy = P.y + fk*1.7 + 0.35*sin(uTime*0.8 + fk), id0 = floor(yy/W), lay = 1.0 - 0.27*fk; bool in0 = P.x > off + W*0.55 && P.x < off + W*0.55 + 4.2; float top = -1.0;
    if (in0) { thick = max(thick, lay*smoothstep(4.2, 1.2, P.x - off - W*0.55)); }
    for (int j = -1; j <= 1; j++) { float id = id0 + float(j); vec2 h = h2(vec2(id, fk*7.0 + 3.0)), c = vec2(off + W*(0.50 + 0.14*h.y), (id + 0.5 + 0.3*(h.y - 0.5))*W); float r = W*(0.56 + 0.12*h.x); vec2 d = (vec2(P.x, yy) - c)/r; float l = length(d); if (l > 1.0 || h.x < top) continue; top = h.x; thick = max(thick, lay);
      float an = atan(d.y, -d.x)/6.2832, s = fract(an + l*1.15 - uTime*0.22), e = fwidth(l)*1.2 + 0.01, curl = smoothstep(0.0, e*2.0, s)*smoothstep(0.30 + e, 0.30, s)*smoothstep(0.12, 0.3, l)*step(l, 0.86), rim = smoothstep(0.86 - e, 0.86 + e, l)*smoothstep(0.25, -0.15, d.x); tone = max(max(curl, rim), 0.40 - 0.40*smoothstep(0.2, 0.9, d.x)); } }
  return vec2(thick, tone); }
void fSkin(){ float calm = v1.x, here = v1.y; if (here < 0.01) discard; vec2 q = vec2(dot(v3.xz, uDir), dot(v3.xz, vec2(-uDir.y, uDir.x))); float t = uGust, sun = sunShadow(v3); vec3 up = vec3(0.0, 1.0, 0.0); vec4 o = vec4(0.0);
  // long tongues with an edge, two of them on top of each other in a storm
  { vec2 w = q + vec2(0.0, 2.8*(texture2D(tN, vec2(q.x*0.03 - t*0.05, q.y*0.03)).r - 0.5)); float big = texture2D(tN, vec2(w.x*0.016 - t*0.075, w.y*0.03 + t*0.004)).r, s1 = texture2D(tN, vec2(w.x*0.020 - t*0.20, w.y*0.15)).g, v = s1*0.72 + big*0.40 + 0.13*uK, e = fwidth(v)*0.7 + 0.003, a = (0.55*smoothstep(0.70 - e, 0.70 + e, v) + 0.45*smoothstep(0.79 - e, 0.79 + e, v))*mix(0.26, 0.62, uK)*mix(mix(0.36, 0.20, uK), 1.0, calm)*here;
    vec4 c = vec4(celLight(mix(vec3(0.94, 0.74, 0.50), mix(vec3(1.0, 0.96, 0.86), /* deeper than the sand it runs over, so that the road stays the palest thing on the ground */ vec3(0.93, 0.66, 0.38), calm), uK), up, sun)*a, a); o = c + o*(1.0 - a); }
  // it draws breath: every loose grain on the ground sets off toward the place where it looks in over the rim, in long streaks that grow faster and thicker the nearer they come
  if (uFace2.w > 0.01) { vec2 g = v3.xz - vec2(12.2, -28.5); float ra = length(g), an = atan(g.x, g.y), m = texture2D(tN, vec2(an*2.6, ra*0.022 + uTime*0.34)).g*0.75 + texture2D(tN, vec2(an*5.5 + 0.3, ra*0.035 + uTime*0.55)).r*0.35, near = smoothstep(46.0, 8.0, ra), e = fwidth(m)*0.7 + 0.004, a = smoothstep(0.70 - 0.10*near - e, 0.70 - 0.10*near + e, m)*uFace2.w*mix(0.26, 0.72, near)*mix(0.30, 1.0, calm)*here; vec4 c = vec4(celLight(vec3(1.0, 0.93, 0.76), up, max(sun, 0.5))*a, a); o = c + o*(1.0 - a); }
  if (uWall > 0.02) { vec2 P = vec2(-uFront - q.x, q.y); if (P.x > -2.0 && P.x < 16.0) { vec2 b = bank(P); float a = b.x*(0.44 + 0.16*b.y)*mix(0.45, 1.0, calm)*here*smoothstep(0.0, 0.3, uWall); vec4 c = vec4(celPaint(mix(mix(vec3(0.90, 0.68, 0.48), vec3(0.98, 0.84, 0.62), smoothstep(0.1, 0.4, b.y)), vec3(1.0, 0.97, 0.86), smoothstep(0.55, 0.9, b.y)), 0.5 + 0.5*b.y, 1.0)*a, a); o = c + o*(1.0 - a); } }
  // the shadow of the Sand Spirit: it lies on the sand, and on what the wind drags over the sand, like any other shadow, and has two stars for eyes and a mouth that opens
  if (uFace.w > 0.01) { vec2 f = (v3.xz - uFace.xy)/uFace.z*vec2(1.0, -1.0); if (abs(f.x) < 1.2 && abs(f.y) < 1.35) {
    float n = texture2D(tN, vec2(abs(f.x)*0.34, f.y*0.34 + uTime*0.05)).r - 0.5, n2 = texture2D(tN, vec2(f.x*0.7, f.y*0.7 - uTime*0.09)).g - 0.5, w = mix(0.66, 0.86, smoothstep(-1.0, 0.35, f.y)), r = length(vec2(f.x/w, (f.y - 0.04)/1.08)) + n*0.30 + n2*0.16 + uFace2.z*0.9, e = fwidth(r)*0.8 + 0.012;
    float a = smoothstep(0.90 + e, 0.90 - e, r); vec2 y = vec2(abs(f.x) - 0.33, f.y - 0.20), m = vec2(f.x/0.24, (f.y + 0.44)/mix(0.035, 0.27, uFace2.x)); float st = sqrt(abs(y.x)*1.05) + sqrt(abs(y.y)*0.82), es = fwidth(st) + 0.02; a *= 1.0 - smoothstep(0.43*uFace2.y + es, 0.43*uFace2.y - es, st)*step(0.05, uFace2.y); float ml = length(m), em = fwidth(ml) + 0.03; a *= 1.0 - smoothstep(1.0 + em, 1.0 - em, ml);
    a *= 0.80*uFace.w*here*smoothstep(0.1, 0.6, sun); vec4 c = vec4(celPaint(mix(vec3(0.97, 0.90, 0.76), vec3(0.90, 0.74, 0.50), calm), 0.0, 1.0)*a, a); o = c + o*(1.0 - a); } }
  if (o.a < 0.004) discard; gl_FragColor = o; }
void fGrains(){ float w = smoothstep(0.0, 0.85, v1.z)*smoothstep(1.0, 0.94, v1.z), a = v1.w*step(abs(v1.x), w); if (a < 0.004) discard; gl_FragColor = vec4(celLight(vec3(1.0, 0.90, 0.70), vec3(0.0, 1.0, 0.0), 1.0)*a, a); }
void fDrift(){ float u = v0.x, sp = uTime*0.6; /* one speed: time × a changing strength whips */ float a = texture2D(tN, vec2(u*0.10 - sp*0.42, v0.y*0.020 + 0.1)).r, b = texture2D(tN, vec2(u*0.24 - sp*0.9, v0.y*0.075)).g, g = (a*0.75 + b*0.45)*(1.0 - 0.45*u) + 0.30*uPow*v0.w, e = fwidth(g)*0.7 + 0.004; float k = 0.5*smoothstep(0.66 - e, 0.66 + e, g) + 0.5*smoothstep(0.76 - e, 0.76 + e, g); k *= smoothstep(0.0, 0.03, u)*smoothstep(1.0, 0.75, u)*v0.w*(0.30 + 0.45*uPow);
  if (k < 0.004) discard; gl_FragColor = vec4(celLight(vec3(0.95, 0.78, 0.55), vec3(0.0, 1.0, 0.0), sunShadow(v3 + vec3(0.0, 0.12, 0.0)))*k, k); }
void fHeat(){ gl_FragColor = vec4(celLight(vec3(1.0, 0.97, 0.90), vec3(0.0, 1.0, 0.0), 1.0)*v1.w, v1.w); }
void fTracks(){ vec2 q = v1.xy*vec2(1.25, 1.02); float r = length(q), e = fwidth(r) + 0.02, d = smoothstep(0.92 + e, 0.92 - e, r)*smoothstep(0.03, 0.03 + e, abs(q.x) + 0.10*smoothstep(0.3, -0.5, q.y)); gl_FragColor = vec4(mix(vec3(1.0), vec3(0.84, 0.74, 0.74), d*uPow), 1.0); }
// a tongue with two smaller ones beside it, cut in three clean tones; round it a soft breath of light
float tongue(vec2 q, float w, float h, float s){ float y = q.y/h; q.x += (0.16*sin(uTime*5.3 + s + y*4.5) + 0.07*sin(uTime*9.1 + s*2.0 - y*7.0))*y; float f = w*pow(max(0.0, 1.0 - y), 0.62)*smoothstep(-0.14, 0.16, y)*(0.78 + 0.22*smoothstep(0.45, 0.1, y)); return y > 1.0 ? -1.0 : 1.0 - abs(q.x)/max(f, 1e-3); }
void fFire(){ vec2 vQ = v1.xy; float vP = v1.z, vW = v1.w, j = 1.0 + 0.10*sin(uTime*7.3 + vP), d = tongue(vQ, 0.34, 1.05*j, vP); d = max(d, tongue(vQ - vec2(0.20, 0.0), 0.20, 0.62*(2.0 - j), vP + 2.0)); d = max(d, tongue(vQ + vec2(0.21, 0.0), 0.20, 0.55*j, vP + 4.0)); float px = fwidth(d)*0.8 + 0.01;
  float a = smoothstep(-px, px, d), b = smoothstep(0.30 - px, 0.30 + px, d - vQ.y*0.10), c = smoothstep(0.62 - px, 0.62 + px, d - vQ.y*0.22); vec3 col = mix(mix(vec3(0.07, 0.24, 1.15), vec3(1.25, 0.24, 0.04), vW), mix(vec3(0.16, 0.86, 1.6), vec3(1.6, 0.68, 0.10), vW), b); col = mix(col, mix(vec3(1.5, 1.75, 1.8), vec3(1.9, 1.55, 0.75), vW), c);
  float r = length((vQ - vec2(0.0, 0.36))*vec2(1.0, 0.86)), halo = pow(clamp(1.0 - r, 0.0, 1.0), 2.0)*mix(0.16, 0.42, uNight); gl_FragColor = vec4(col*a + mix(vec3(0.14, 0.52, 1.0), vec3(1.0, 0.42, 0.10), vW)*halo*(1.0 - a), a); }
void fWell(){ vec2 q = v0.xy; if (v0.z > 0.5) { float a = smoothstep(1.0, 0.3, abs(q.y))*0.42*uK; gl_FragColor = vec4(vec3(0.85, 1.0, 0.95)*a, 0.0); return; }
  float tw = 0.86 + 0.14*sin(uTime*1.6 + v0.w*3.0), r = length(q), s = pow(abs(q.x) + 1e-4, 0.52) + pow(abs(q.y) + 1e-4, 0.52), px = fwidth(s)*0.9 + 0.01, a = smoothstep(0.94 + px, 0.94 - px, s/tw), b = smoothstep(0.66 + px, 0.66 - px, s/tw), d = smoothstep(0.27, 0.25, r);
  float h = pow(clamp(1.0 - r, 0.0, 1.0), 2.2)*0.75; vec3 c = mix(vec3(1.5, 1.25, 0.62), vec3(2.3, 2.3, 2.1), max(b, d)); a = max(a, d); gl_FragColor = vec4((c*a + vec3(0.75, 0.95, 0.72)*h*(1.0 - a))*uK, a*uK*0.85); }
void fSpirit(){ vec2 vF = v1.xy, f = vec2(abs(vF.x), vF.y), mouth = vec2(0.0, -2.75 - 0.55*uOpen); // the surface runs: down the face while it rises, into the mouth when it breathes in
  vec2 d = vF - mouth; float an = atan(f.x, d.y), ra = length(d); vec2 run = mix(vec2(vF.x*0.16, vF.y*0.05 + uTime*0.10), vec2(an*0.55, ra*0.07 + uTime*0.42), uOpen); float n = texture2D(tN, run).r, n2 = mix(texture2D(tN, f*0.11 + vec2(0.0, uTime*0.05)).g, texture2D(tN, vF*0.11 + vec2(0.0, uTime*0.05)).g, 0.25), n3 = mix(texture2D(tN, f*0.36 - vec2(uTime*0.12, 0.0)).r, texture2D(tN, vF*0.36 - vec2(uTime*0.12, 0.0)).r, 0.4);
  // what is left of it: a hard body, torn edges that are torn the same on both sides, loose grains outside
  float r = length(vec2(vF.x/6.6, (vF.y - 0.1)/7.3)), q = r + (n2 - 0.5)*0.34 + (n3 - 0.5)*0.16 + uGone*1.25 + (1.0 - uRise)*0.55*smoothstep(-8.0, 6.0, vF.y); float px = fwidth(q)*0.8 + 0.004, a = smoothstep(0.90 + px, 0.90 - px, q); float veil = 0.45*smoothstep(1.06, 0.90, q)*step(0.52, n3); a = max(a, veil); a *= smoothstep(-7.6, -5.2, vF.y + (n2 - 0.5)*3.0)*smoothstep(0.0, 0.15, uRise); if (a < 0.01) discard;
  vec3 N = normalize(v2 + vec3((n - 0.5)*0.4, (n2 - 0.5)*0.3, 0.0)); float band = fwidth(n)*0.8 + 0.01; vec3 c = mix(vec3(0.84, 0.48, 0.24), vec3(0.95, 0.66, 0.35), smoothstep(0.5 - band, 0.5 + band, n)); c = mix(c, vec3(0.64, 0.29, 0.17), smoothstep(0.66 - band, 0.66 + band, n)*0.28); float face = dot(normalize(v2), normalize(uCam - v3)); vec3 L = celLight(c, N, smoothstep(0.24, 0.30, face))*mix(0.56, 1.0, smoothstep(0.44, 0.52, face))*mix(0.82, 1.0, smoothstep(0.66, 0.72, face)); L = mix(L, c*1.05, 0.10); L = mix(L, vec3(0.30, 0.09, 0.07), smoothstep(0.055, 0.02, abs(q - 0.90))*0.55*(1.0 - uGone));
  // the inside of the mouth, and the eyes: a seam of shadow while they are shut, a star in each when they open
  float mw = mix(1.75, 1.45, uOpen), mh = mix(0.10, 1.70, uOpen), m = length((vF - mouth)/vec2(mw, mh)), me = fwidth(m) + 0.02; float deep = smoothstep(0.96 + me, 0.96 - me, m); L = mix(L, mix(vec3(0.34, 0.12, 0.10), vec3(0.14, 0.03, 0.06), smoothstep(0.9, 0.2, m)) + vec3(0.9, 0.42, 0.16)*0.35*smoothstep(0.62, 0.66, texture2D(tN, vec2(an*0.55, ra*0.10 + uTime*0.6)).r), deep);
  vec2 y = (f - vec2(2.15, 1.20))/vec2(1.42, 1.45); float open = smoothstep(0.03, -0.03, abs(y.y + 0.05*y.x - 0.06 + 0.22*y.x*y.x) - 0.05 - 0.58*uStare*max(0.0, 1.0 - y.x*y.x*1.10))*smoothstep(1.06, 1.0, abs(y.x)); L = mix(L, vec3(0.22, 0.07, 0.10), open); float st = sqrt(abs(y.x)*0.80 + 1e-4) + sqrt(abs(y.y - 0.10)*0.62 + 1e-4), se = fwidth(st) + 0.02; L = mix(L, mix(vec3(2.6, 0.55, 0.85), vec3(3.0, 2.6, 1.9), smoothstep(0.52 + se, 0.52 - se, st)), open*smoothstep(0.80 + se, 0.80 - se, st)*smoothstep(0.2, 0.5, uStare));
  gl_FragColor = vec4(L*a, a); }
void main(){ gl_FragColor = vec4(0.0); if (uKind == 0) fHaboob(); else if (uKind == 1) fSkin(); else if (uKind == 2) fGrains(); else if (uKind == 3) fDrift(); else if (uKind == 4) fHeat(); else if (uKind == 5) fTracks(); else if (uKind == 6) fFire(); else if (uKind == 7) fWell(); else fSpirit(); }`;

const zero = (): THREE.IUniform => ({ value: 0 });
/** every uniform is there on every material, so that no sampler is ever left pointing at somebody else's texture */
const base = (): Record<string, THREE.IUniform> => ({ ...SUN_SHADOW_UNIFORMS, ...CEL_UNIFORMS, uCam: U.uCamPos, uNight: U.uNight, tDepth: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar, tN: { value: noiseTex() }, uDir: { value: new THREE.Vector2(...WIND) }, uK: zero(), uFront: { value: 60 }, uWall: zero(), uGust: zero(), uPow: zero(), uRise: zero(), uOpen: zero(), uGone: zero(), uStare: zero(), uY: zero(), uFace: { value: new THREE.Vector4(0, 0, 1, 0) }, uFace2: { value: new THREE.Vector4(0, 0, 0, 0) } });
export function hazeMat(kind: Haze, own: Record<string, THREE.IUniform> = {}, o: { depthWrite?: boolean; multiply?: boolean } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'oasis haze', vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...base(), ...own, uKind: { value: KINDS.indexOf(kind) } }, transparent: true, premultipliedAlpha: true, side: THREE.DoubleSide, depthWrite: o.depthWrite ?? false, blending: THREE.CustomBlending,
    ...(o.multiply ? { blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } : { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
  });
}
