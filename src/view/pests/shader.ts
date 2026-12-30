/** The three pest materials (body, wing, fur) and their shadow twins. All pests of all types share them: poses and status live in one float texture. */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';

/** texels before the first bone: H0 hit burn poison frost · H1 dim elite shield dissolve · H2 seed stitched brittle glow · H3 clock, sway xyz */
export const HEAD = 4;
export const TEXW = 512;
/** longest hair any shell mesh may have, units */
export const FURMAX = 0.8;

const NOISE = /* glsl */`
float ph1(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 ph2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float pvn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ph1(i), ph1(i + vec3(1,0,0)), f.x), mix(ph1(i + vec3(0,1,0)), ph1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(ph1(i + vec3(0,0,1)), ph1(i + vec3(1,0,1)), f.x), mix(ph1(i + vec3(0,1,1)), ph1(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* value noise + gradient (xyz) */
vec4 pvnd(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = ph1(i), b = ph1(i + vec3(1,0,0)), c = ph1(i + vec3(0,1,0)), d = ph1(i + vec3(1,1,0)), e = ph1(i + vec3(0,0,1)), g = ph1(i + vec3(1,0,1)), h = ph1(i + vec3(0,1,1)), k = ph1(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
  return vec4(du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y), a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z); }
vec2 pcOff;
/* 2D cells: xy = cell id, z = distance to centre, w = edge factor */
vec4 pcell(vec2 p, float jit){ vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; vec2 id = i;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = 0.5 + (ph2(i + g) - 0.5) * jit; float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; id = i + g; pcOff = f - g - o; } else if (d < d2) d2 = d; }
  return vec4(id, d1, d2 - d1); }
vec3 phue(vec3 c, float a){ const vec3 k = vec3(0.57735); float s = sin(a), q = cos(a); return max(vec3(0.0), c * q + cross(k, c) * s + k * dot(k, c) * (1.0 - q)); }
/* bump from height gradients in rest space (gq) and uv space (gu); smooth, unlike dFdx(height) */
vec3 pbump(vec3 N, vec3 P, vec3 gq, vec2 gu){ vec3 dx = dFdx(P), dy = dFdy(P); float hx = dot(gq, dFdx(vRest)) + dot(gu, dFdx(vPuv)), hy = dot(gq, dFdy(vRest)) + dot(gu, dFdy(vPuv)); vec3 a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a); vec3 g = sign(det) * (hx * a + hy * b); float l = length(g), m = abs(det) * 1.2; if (l > m) g *= m / max(l, 1e-9); return normalize(abs(det) * N - g); }
`;
const VARY = (q: 'out' | 'in'): string => /* glsl */`
${q === 'out' ? 'varying' : 'varying'} vec3 vRest; varying vec4 vCol; varying vec4 vSurf; varying vec2 vPuv;
flat varying float vPat; flat varying vec4 vS0; flat varying vec4 vS1; flat varying vec4 vS2; flat varying vec4 vS3;
`;
const VPARS = /* glsl */`
uniform highp sampler2D tBones; attribute float iBase; attribute vec4 aCol; attribute vec4 aSurf; attribute vec4 aBone; attribute vec2 aUv;
${VARY('out')}
vec4 peR0, peR1, peR2;
vec4 btx(int i){ return texelFetch(tBones, ivec2(i & ${TEXW - 1}, i / ${TEXW}), 0); }
void pestBones(){
  int b = int(iBase + 0.5); vS0 = btx(b); vS1 = btx(b + 1); vS2 = btx(b + 2); vS3 = btx(b + 3); b += ${HEAD};
  int p = b + int(aBone.x + 0.5) * 3; peR0 = btx(p); peR1 = btx(p + 1); peR2 = btx(p + 2);
  float w = aBone.z / 255.0; if (w > 0.002) { p = b + int(aBone.y + 0.5) * 3; peR0 = mix(peR0, btx(p), w); peR1 = mix(peR1, btx(p + 1), w); peR2 = mix(peR2, btx(p + 2), w); }
}
vec3 pestDir(vec3 v){ return vec3(dot(peR0.xyz, v), dot(peR1.xyz, v), dot(peR2.xyz, v)); }
`;
const VNORMAL = /* glsl */`pestBones(); objectNormal = normalize(pestDir(objectNormal) + 1e-6);`;
const VPOS = /* glsl */`
#ifndef HAS_NORMAL_
  pestBones();
#endif
  vRest = position; vCol = aCol; vSurf = aSurf; vPuv = aUv; vPat = aBone.w;
#ifdef PEST_FUR
  { vec3 n = normalize(pestDir(normal.xyz) + 1e-6); float h = aSurf.x, l = aSurf.y * ${FURMAX.toFixed(1)}, sc = length(vec3(peR0.x, peR1.x, peR2.x));
    vec3 comb = pestDir(vec3(0.0, -0.18, -1.0)) / max(sc, 1e-3) + vS3.yzw; comb -= n * dot(comb, n) * 0.8;
    transformed = vec3(dot(peR0, vec4(position, 1.0)), dot(peR1, vec4(position, 1.0)), dot(peR2, vec4(position, 1.0))) + (n * h * (1.0 - 0.25 * aSurf.z * h) + comb * h * h * aSurf.z) * l * sc; }
#else
  transformed = vec3(dot(peR0, vec4(position, 1.0)), dot(peR1, vec4(position, 1.0)), dot(peR2, vec4(position, 1.0)));
#ifndef HAS_NORMAL_
  transformed.y -= 200.0 * step(0.42, vS1.w); /* shadow pass cannot discard: once half crumbled, stop casting */
#endif
#endif
`;
const FPARS = /* glsl */`
${VARY('in')}
${NOISE}
vec3 peGq; vec2 peGu; float peCC_ = 0.0; float peCCR_ = 0.12;
float peRo, peMe, peIr, peFz, peAO, peRim; vec3 peEm; float peTr = 0.0;
vec3 pestSky(vec3 d){ float u = d.y; vec3 c = mix(uSkyLow, uSkyMid, smoothstep(-0.1, 0.35, u)); c = mix(c, uSkyTop, smoothstep(0.3, 1.0, u)); return mix(uSkyLow * vec3(0.32, 0.28, 0.24), c, smoothstep(-0.25, 0.05, u)); }
/* shared status looks; b = base colour */
void pestStatus(inout vec3 b){
  float t = vS3.x, sd = vS2.x * 17.0; vec3 q = vRest;
  if (vS1.y > 0.01) { /* gold leaf */
    float n = pvn(q * 3.1 + sd) * 0.65 + pvn(q * 8.3 + sd) * 0.35; float vein = 1.0 - smoothstep(0.012, 0.034, abs(n - 0.5)); float leaf = smoothstep(0.66, 0.69, n) * step(0.30, pvn(q * 26.0));
    float g = max(vein, leaf) * vS1.y; b = mix(b, vec3(1.0, 0.56, 0.12), g); peMe = mix(peMe, 0.85, g); peRo = mix(peRo, 0.22 + 0.16 * pvn(q * 40.0), g); peCC_ *= 1.0 - g; peIr *= 1.0 - g; peFz *= 1.0 - g; peEm += vec3(0.42, 0.20, 0.03) * g * 0.40; }
  if (vS2.y > 0.01) { /* red thread */
    float k = min(abs(fract((q.z + q.x * 0.45 + q.y * 0.2) * 3.2) - 0.5), abs(fract((q.z * 0.8 - q.x * 0.6 + q.y * 0.1) * 2.6 + 0.3) - 0.5)); float g = (1.0 - smoothstep(0.045, 0.075, k)) * vS2.y;
    b = mix(b, vec3(0.62, 0.02, 0.03) * (0.7 + 0.6 * fract((q.x + q.z) * 34.0)), g); peMe *= 1.0 - g; peRo = mix(peRo, 0.7, g); peCC_ *= 1.0 - g; peIr *= 1.0 - g; }
  if (vS0.z > 0.01) { /* poison: bruised violet with sour green blooms */
    float n = pvn(q * 4.5 + vec3(0.0, t * 0.35, sd)); vec3 pc = mix(vec3(0.27, 0.06, 0.42), vec3(0.42, 0.72, 0.08), smoothstep(0.58, 0.74, n)); float l = dot(b, vec3(0.3, 0.5, 0.2));
    b = mix(b, pc * (0.45 + 1.3 * l), 0.58 * vS0.z); peEm += pc * 0.16 * vS0.z * (0.6 + 0.4 * sin(t * 4.0 + n * 9.0)); peMe *= 1.0 - 0.6 * vS0.z; }
  if (vS0.y > 0.01) { /* burning: char with live embers in the cracks */
    float n = pvn(q * 6.0 + vec3(sd, -t * 1.6, 0.0)) * 0.6 + pvn(q * 15.0 - vec3(0.0, t * 2.6, sd)) * 0.4; float e = smoothstep(0.46, 0.78, n);
    b = mix(b, b * 0.14 + vec3(0.012, 0.008, 0.006), vS0.y * 0.8); peMe *= 1.0 - 0.8 * vS0.y; peRo = mix(peRo, 0.85, vS0.y * 0.8); peCC_ *= 1.0 - vS0.y; peIr *= 1.0 - vS0.y; peEm += mix(vec3(1.4, 0.13, 0.01), vec3(3.2, 1.25, 0.22), smoothstep(0.55, 0.85, n)) * e * vS0.y; }
  if (vS0.w > 0.01) { /* frost crust */
    vec4 na = pvnd(q * 7.0 + sd), nb = pvnd(q * 19.0); float n = na.w * 0.6 + nb.w * 0.4; vec4 c = pcell(q.xz * 9.0 + q.y * 5.0, 1.0); float g = smoothstep(0.16, 0.5, vS0.w * 1.12 - n * 0.55 + max(0.0, vWNrm.y) * 0.25 * vS0.w) * min(1.0, vS0.w * 1.4);
    float edge = 1.0 - smoothstep(0.02, 0.10, c.w); b = mix(b, mix(vec3(0.42, 0.66, 0.86), vec3(0.88, 0.95, 1.0), clamp(n * 0.6 + edge * 0.7, 0.0, 1.0)), g * 0.9); peRo = mix(peRo, 0.22 + 0.4 * n, g); peMe *= 1.0 - g; peGq += g * (na.xyz * 0.12 + nb.xyz * 0.22); peCC_ = mix(peCC_, 0.8, g); peIr *= 1.0 - g; peFz = mix(peFz, 0.35, g); peEm += vec3(0.10, 0.22, 0.34) * g * 0.35; }
  if (vS2.z > 0.01) { vec4 c = pcell(q.xz * 5.0 + q.yy * 3.0, 1.0); float g = (1.0 - smoothstep(0.015, 0.05, c.w)) * vS2.z; b = mix(b, vec3(0.75, 0.92, 1.0), g * 0.9); peEm += vec3(0.25, 0.5, 0.65) * g * 0.5; }
  b *= 1.0 - 0.32 * vS1.x;
}
/* rim/hit/shield emission, needs view-space normal */
vec3 pestRim(vec3 b, float ndv){ float f = 1.0 - ndv, f3 = f * f * f; vec3 e = vec3(0.0);
  e += vec3(1.0, 0.86, 0.62) * vS0.x * (0.13 + 2.0 * f3 + 0.75 * f) * (1.0 - 0.68 * uNight);
  e += mix(vec3(0.35, 0.62, 1.0), vec3(1.0, 0.75, 0.95), 0.5 + 0.5 * sin(vRest.y * 7.0 + vRest.z * 3.0 + vS3.x * 1.7)) * f3 * 1.5 * vS1.z;
  e += (b * 0.75 + 0.035) * f * f * mix(vec3(1.0), uSkyMid, 0.4) * (1.0 - uNight) * (0.35 + 0.65 * clamp(vWNrm.y + 0.35, 0.0, 1.0)); /* showcase light: a clean edge against any ground */
  e += (b * 1.1 + 0.05) * uSkyMid * (f * f) * uNight * 0.9 + (b * 0.30 + vec3(0.10, 0.13, 0.20) * f3) * uNight * 0.55; /* moon rim, so nothing dark disappears */
  return e; }
void pestDissolve(){ float d = vS1.w; if (d > 0.002) { float n = pvn(vRest * 9.0 + vS2.x * 31.0) * 0.7 + pvn(vRest * 31.0) * 0.3; if (n < d * 1.02) discard; peEm += vec3(1.0, 0.62, 0.25) * (1.0 - smoothstep(0.0, 0.07, n - d)) * 0.7 * step(0.01, d); } }
`;

const BODY_COLOR = /* glsl */`
  vec3 b = vCol.rgb * vCol.rgb; peAO = vCol.a; peRo = vSurf.x; peMe = vSurf.y; peIr = vSurf.z; peFz = vSurf.w; peGq = vec3(0.0); peGu = vec2(0.0); peEm = vec3(0.0); peRim = 0.0;
  pestDissolve();
  int pat = int(vPat + 0.5); vec3 q = vRest; vec2 uv = vPuv; float fw = length(fwidth(q)) + 1e-5; float fine = 1.0 - smoothstep(0.010, 0.030, fw); float mid = 1.0 - smoothstep(0.02, 0.06, fw);
  vec4 n5 = pvnd(q * 5.0 + vS2.x * 9.0), n23 = pvnd(q * 23.0); float n1 = n5.w, n2 = n23.w;
  peCC_ = 0.0;
  if (pat == ${1}) { /* elytra: rows of pits in fine grooves */
    float k = uv.x * 9.0; float w = 6.28318 * k; float groove = 0.5 - 0.5 * cos(w); groove *= groove; vec2 pc = vec2(floor(k), uv.y * 34.0 + ph1(vec3(floor(k), 3.0, 1.0))); vec2 r = vec2((fract(k) - 0.5) * 1.5, fract(pc.y) - 0.5); float pit = exp(-dot(r, r) * 16.0);
    peGu += mid * (vec2(-0.030 * sin(w) * (0.5 - 0.5 * cos(w)) * 6.28 * 9.0 * 0.35, 0.0) + 0.012 * 32.0 * pit * r * vec2(9.0, 34.0) * 0.5); b *= 1.0 - (0.30 * groove + 0.34 * pit) * mid; b *= 0.86 + 0.28 * n1; peRo += 0.10 * n2 * fine; peCC_ = 0.9; }
  else if (pat == ${2}) { /* carpet-beetle mosaic: every scale takes the colour of the band under its centre */
    const vec2 G = vec2(11.0, 15.0); vec2 g = uv * G; g.x += 0.5 * mod(floor(g.y), 2.0); vec4 c = pcell(g, 0.75); vec2 m = (c.xy + 0.5) / G; float r = ph1(vec3(c.xy, 7.0)), r2 = ph1(vec3(c.xy, 12.0));
    float w = sin(m.x * 9.0 + 1.1) * 0.045 + (r - 0.5) * 0.07; float y = m.y + w; float band = max(1.0 - smoothstep(0.045, 0.065, abs(y - 0.30)), max(1.0 - smoothstep(0.04, 0.06, abs(y - 0.60)), 1.0 - smoothstep(0.03, 0.05, abs(y - 0.88))));
    band *= smoothstep(0.10, 0.2, m.x + (r - 0.5) * 0.1); float rust = max(1.0 - smoothstep(0.10, 0.16, abs(y - 0.45)), 1.0 - smoothstep(0.05, 0.10, m.x));
    vec3 cream = vec3(0.98, 0.66, 0.30), orange = vec3(0.86, 0.17, 0.02), dark = vec3(0.040, 0.020, 0.016); vec3 s = mix(dark, orange, step(0.5, rust)); s = mix(s, cream, step(0.5, band)); s *= 0.74 + 0.5 * r2;
    b = s; peGu += -pcOff * G * 0.030 * mid + (vec2(r, r2) - 0.5) * G * 0.010 * mid; b *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.16, c.w)) * mid; peRo = 0.46 + 0.2 * r; peCC_ = 0.22; peCCR_ = 0.3; }
  else if (pat == ${3}) { /* felted wool */
    vec4 f1 = pvnd(vec3(q.x * 46.0, q.y * 46.0, q.z * 13.0)), f2 = pvnd(vec3(q.x * 15.0, q.y * 40.0 + 9.0, q.z * 42.0)); float f = (f1.w + f2.w) * 0.5; b *= 0.66 + 0.68 * mix(0.5, f, mid); b *= 0.88 + 0.24 * n1; peGq += (f1.xyz * vec3(46.0, 46.0, 13.0) + f2.xyz * vec3(15.0, 40.0, 42.0)) * 0.008 * mid + n5.xyz * 5.0 * 0.03; peRo = 0.95; }
  else if (pat == ${4}) { /* silver scales in brick rows, shingled tail-wards */
    const vec2 G = vec2(26.0, 44.0); vec2 g = uv * G; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 i = floor(g), f = fract(g); float r = ph1(vec3(i, 2.0)); float cx = f.x * 2.0 - 1.0; float lip = smoothstep(0.70, 0.95, f.y + 0.22 * cx * cx);
    b *= mix(1.0, 0.80 + 0.40 * r, fine); b = mix(b, phue(b, (r - 0.5) * 0.7), fine); peGu += fine * vec2(-cx * 0.006 * G.x, (0.010 - 0.02 * lip) * G.y); b *= 1.0 - 0.40 * lip * fine; peRo += (r - 0.5) * 0.12; peCC_ = 0.35; }
  else if (pat == ${5}) { peRo = 0.06; peCC_ = 1.0; peCCR_ = 0.03; vec3 nv = normalize(vNormal); peEm += vec3(1.0, 0.95, 0.86) * (smoothstep(0.945, 0.965, dot(nv, normalize(vec3(-0.42, 0.62, 0.66)))) * 0.85 + smoothstep(0.55, 1.0, dot(nv, normalize(vec3(0.5, -0.6, 0.6)))) * 0.08); }
  else if (pat == ${6}) { /* soft skin with fine wrinkles, light seeps in */
    float w = uv.y * 160.0 + n1 * 5.0; peGu.y += cos(w) * 0.0022 * 160.0 * fine * step(peFz, 0.02); peGq += n23.xyz * 23.0 * 0.003 * fine; b *= 0.90 + 0.2 * n1; peTr = 0.5; peCC_ = 0.25; peCCR_ = 0.35; }
  else if (pat == ${7}) { /* fruiting body: lit from within */
    float s = pvn(q * 30.0); b *= 0.8 + 0.4 * s; peEm += b * (0.35 + 2.4 * uNight) * (0.75 + 0.25 * sin(vS3.x * 1.8 + q.x * 6.0 + q.z * 4.0)) * (0.6 + vS2.w); peTr = 0.6; peCC_ = 0.7; peCCR_ = 0.15; }
  else if (pat == ${8}) { vec4 c4 = pvnd(q * 34.0); b *= 0.55 + 0.9 * c4.w; peGq += c4.xyz * 34.0 * 0.018 * mid + n23.xyz * 23.0 * 0.012; peRo = 1.0; }
  else if (pat == ${9}) { peRo += 0.14 * n2 + 0.1 * n1; b *= 0.88 + 0.2 * n1; }
  else if (pat == ${10}) { /* jewel weevil: glittering overlapped scales */
    const vec2 G = vec2(24.0, 26.0); vec2 g = uv * G; g.x += 0.5 * mod(floor(g.y), 2.0); vec4 c = pcell(g, 0.6); float r = ph1(vec3(c.xy, 4.0)), r2 = ph1(vec3(c.xy, 9.0));
    b *= mix(1.0, 0.62 + 0.76 * r, mid); b = phue(b, (r2 - 0.5) * (0.12 + 1.2 * vSurf.z) * mid); peGu += (-pcOff * 0.020 + (vec2(r, r2) - 0.5) * 0.016) * G * mid; b *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.12, c.w)) * mid; peRo += (r - 0.5) * 0.25; peCC_ = 0.3; }
  else if (pat == ${11}) { /* turned hardwood */
    vec4 a = pvnd(vec3(q.x * 30.0, q.y * 30.0, q.z * 5.0)); b *= 0.7 + 0.6 * a.w; peGq += a.xyz * vec3(30.0, 30.0, 5.0) * 0.003 * fine; peCC_ = 0.9; peCCR_ = 0.18; }
  else if (pat == ${12}) { b *= 0.88 + 0.24 * n1; peGq += n23.xyz * 23.0 * 0.003 * fine; peCC_ = 0.85; peCCR_ = 0.12; }
  else if (pat == ${13}) { /* deep lacquered chitin */
    vec4 p4 = pvnd(q * 52.0); peGq += p4.xyz * 52.0 * 0.0022 * fine + n5.xyz * 5.0 * 0.004; b *= 0.82 + 0.36 * n1; peCC_ = 1.0; peCCR_ = 0.06; }
  else { b *= 0.9 + 0.2 * n1; peGq += n23.xyz * 23.0 * 0.002 * fine; peRo += 0.08 * (n2 - 0.5); peCC_ = peRo < 0.45 ? 0.5 : 0.0; }
  pestStatus(b);
  diffuseColor.rgb = b;
`;
const LIGHT_COMMON = /* glsl */`
  reflectedLight.indirectDiffuse *= peAO; reflectedLight.indirectSpecular *= peAO * peAO; reflectedLight.directDiffuse *= mix(1.0, peAO, 0.55); reflectedLight.directSpecular *= peAO;
`;
const BODY_NORMAL = /* glsl */`
  normal = pbump(normal, -vViewPosition, peGq, peGu);
  float ndv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); peRim = 1.0 - ndv;
  if (peIr > 0.01) { vec3 b = diffuseColor.rgb; float a = (peRim * 2.6 + pvn(vRest * 2.2) * 0.6 - 0.5) * peIr; vec3 h = phue(b, a); diffuseColor.rgb = mix(b, h * (1.0 + 0.9 * peIr), min(1.0, peIr * 1.3)); metalnessFactor = max(metalnessFactor, peIr * 0.85); }
`;
const bodyPatch = (tex: THREE.IUniform): Patch => ({
  key: 'pest-body-2', uniforms: { tBones: tex }, vertexPars: VPARS, vertexNormal: VNORMAL, vertexPos: VPOS, fragPars: FPARS, fragColor: BODY_COLOR,
  fragRough: /* glsl */`roughnessFactor = clamp(peRo, 0.04, 1.0); metalnessFactor = clamp(peMe, 0.0, 1.0);`,
  fragNormal: BODY_NORMAL,
  fragPhys: /* glsl */`material.clearcoat = clamp(peCC_, 0.0, 1.0); material.clearcoatRoughness = clamp(peCCR_ + geometryRoughness, 0.045, 1.0);`,
  fragEmissive: /* glsl */`totalEmissiveRadiance += peEm + pestRim(diffuseColor.rgb, 1.0 - peRim);`,
  fragLight: /* glsl */`
    float ndv = 1.0 - peRim; float fz = peFz * peRim * peRim * 2.2; reflectedLight.directDiffuse *= 1.0 + fz; reflectedLight.indirectDiffuse *= 1.0 + fz * 1.4;
    if (peTr > 0.0) { float back = pow(clamp(dot(-vWNrm, uSunDir) * 0.5 + 0.5, 0.0, 1.0), 1.5); reflectedLight.indirectDiffuse += diffuseColor.rgb * uSunColor * (0.3 + 0.7 * gSun) * vec3(0.16, 0.10, 0.06) * peTr * (0.35 + back); }
    #ifndef USE_ENVMAP
    { vec3 V = normalize(vViewPosition); vec3 rw = inverseTransformDirection(reflect(-V, normal), viewMatrix); float r = roughnessFactor; vec3 sky = mix(pestSky(rw), pestSky(vWNrm), r); vec3 F = material.specularColorBlended + (max(vec3(1.0 - r), material.specularColorBlended) - material.specularColorBlended) * pow(peRim, 5.0); reflectedLight.indirectSpecular += sky * F * (1.0 - 0.45 * r);
      #ifdef USE_CLEARCOAT
      clearcoatSpecularIndirect += pestSky(rw) * (0.04 + 0.96 * pow(peRim, 5.0)) * (1.0 - peCCR_) * peAO;
      #endif
    }
    #endif
    ${LIGHT_COMMON}
    #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect *= peAO; clearcoatSpecularIndirect *= peAO;
    #endif
`,
});

/** Wing kinds, stored in the pattern slot of the wing mesh. */
export const WING = { clothes: 0, clothesHind: 1, membrane: 2, hawkFore: 3, hawkHind: 4 } as const;
const WING_COLOR = /* glsl */`
  vec3 b = vCol.rgb * vCol.rgb; peAO = 1.0; peRo = vSurf.x; peMe = vSurf.y; peIr = vSurf.z; peFz = vSurf.w; peGq = vec3(0.0); peGu = vec2(0.0); peEm = vec3(0.0); peRim = 0.0; float al = 1.0; pestDissolve();
  int pat = int(vPat + 0.5); vec2 uv = vPuv; /* u root→tip, v leading→trailing */ float fw = length(fwidth(uv)) + 1e-5; float fine = 1.0 - smoothstep(0.008, 0.03, fw);
  float s1 = pvn(vec3(uv * vec2(60.0, 130.0), 1.0)), s2 = pvn(vec3(uv * vec2(9.0, 12.0), 5.0)), s3 = pvn(vec3(uv * vec2(24.0, 40.0), 8.0));
  /* veins fan out from the root */
  float ang = uv.y * 6.0 + sin(uv.x * 3.0) * 0.35; float vein = 1.0 - smoothstep(0.03, 0.03 + 0.10 * (1.0 - uv.x * 0.6), abs(fract(ang) - 0.5)); vein *= smoothstep(0.05, 0.2, uv.x);
  float edge = min(uv.y, 1.0 - uv.y); float tip = 1.0 - uv.x; float rim = min(edge * 1.4, tip);
  if (pat == ${WING.clothes}) { /* straw silk with a bronze shimmer */
    b *= 0.78 + 0.36 * s1 + 0.18 * s2; b = mix(b, b * vec3(0.62, 0.45, 0.32), 0.55 * vein * (0.4 + 0.6 * fine)); float spot = 1.0 - smoothstep(0.035, 0.07, length((uv - vec2(0.62, 0.48)) * vec2(1.0, 0.6))); spot = max(spot, 1.0 - smoothstep(0.03, 0.055, length((uv - vec2(0.36, 0.40)) * vec2(1.0, 0.6)))); b = mix(b, vec3(0.16, 0.085, 0.04), spot * 0.85); b = mix(b, vec3(1.0, 0.86, 0.60), (1.0 - smoothstep(0.02, 0.12, rim)) * 0.6); peTr = 0.55; }
  else if (pat == ${WING.clothesHind}) { b *= 0.85 + 0.3 * s1; b = mix(b, b * 0.7, 0.4 * vein); peTr = 0.8; al = 0.92; }
  else if (pat == ${WING.membrane}) { /* clear amber film, dark veins, rainbow at grazing angles */
    vec2 g = uv * vec2(5.0, 3.2); vec4 c = pcell(g + 3.0, 0.8); float net = 1.0 - smoothstep(0.03, 0.085, c.w); float v = max(max(net * smoothstep(0.02, 0.10, tip), vein * 0.8), 1.0 - smoothstep(0.0, 0.10, uv.y)); 
    b = mix(vec3(0.62, 0.36, 0.12), vec3(0.10, 0.045, 0.015), v); al = mix(0.34, 0.95, v); peRo = 0.12; peTr = 0.7; peFz = 1.0; }
  else if (pat == ${WING.hawkFore}) { /* walnut and slate marbling, cream zigzags */
    float w = uv.x + (s2 - 0.5) * 0.10 + sin(uv.y * 19.0 + s3 * 2.0) * 0.022; vec3 d = vec3(0.040, 0.026, 0.022), m = vec3(0.17, 0.095, 0.050), sl = vec3(0.17, 0.19, 0.24), cr = vec3(0.72, 0.53, 0.30), ru = vec3(0.42, 0.17, 0.045);
    float n = s2 * 0.6 + s3 * 0.4; b = mix(d, m, smoothstep(0.35, 0.62, n)); b = mix(b, sl, smoothstep(0.56, 0.72, pvn(vec3(uv * vec2(7.0, 5.0), 21.0))) * 0.75); b = mix(b, ru, smoothstep(0.55, 0.75, pvn(vec3(uv * vec2(5.0, 9.0), 33.0))) * 0.6);
    float z1 = abs(w - 0.34), z2 = abs(w - 0.62), z3 = abs(w - 0.80); b = mix(b, cr, (1.0 - smoothstep(0.008, 0.020, z1)) * 0.85); b = mix(b, d * 0.7, (1.0 - smoothstep(0.012, 0.03, abs(w - 0.375)))); b = mix(b, cr, (1.0 - smoothstep(0.007, 0.018, z2)) * 0.8); b = mix(b, d * 0.6, (1.0 - smoothstep(0.012, 0.03, abs(w - 0.585)))); b = mix(b, cr * 0.8, (1.0 - smoothstep(0.005, 0.014, z3)) * 0.6);
    float eye = length((uv - vec2(0.50, 0.32)) * vec2(1.0, 0.45)); b = mix(b, cr * 1.1, 1.0 - smoothstep(0.014, 0.02, eye)); b = mix(b, d, (1.0 - smoothstep(0.004, 0.012, abs(eye - 0.026))));
    b = mix(b, d, vein * 0.55 * smoothstep(0.55, 0.95, uv.x)); b *= 0.70 + 0.60 * s1; peTr = 0.18; b = mix(b, cr * 0.8, (1.0 - smoothstep(0.01, 0.045, rim)) * step(0.5, fract(uv.x * 22.0)) * 0.7); }
  else { /* saffron hindwing with two ink bands */
    float w = uv.x + (s2 - 0.5) * 0.05; b = mix(vec3(0.92, 0.50, 0.06), vec3(0.98, 0.66, 0.16), s2); b *= 0.80 + 0.36 * s1; vec3 ink = vec3(0.055, 0.030, 0.028); b = mix(b, ink, 1.0 - smoothstep(0.045, 0.06, abs(w - 0.55))); b = mix(b, ink, (1.0 - smoothstep(0.055, 0.075, abs(w - 0.78)))); b = mix(b, ink, vein * 0.8 * smoothstep(0.7, 0.9, uv.x)); b = mix(b, vec3(0.95, 0.72, 0.34), 1.0 - smoothstep(0.015, 0.05, tip)); peTr = 0.5; }
  peCC_ = 0.0; pestStatus(b); if (vS0.y > 0.01) al = max(al, vS0.y * 0.8);
  diffuseColor.rgb = b; diffuseColor.a *= al;
`;
const wingPatch = (tex: THREE.IUniform): Patch => ({
  key: 'pest-wing-2', uniforms: { tBones: tex }, vertexPars: VPARS, vertexNormal: VNORMAL, vertexPos: VPOS, fragPars: FPARS, fragColor: WING_COLOR,
  fragRough: /* glsl */`roughnessFactor = clamp(peRo, 0.04, 1.0); metalnessFactor = clamp(peMe, 0.0, 1.0);`,
  fragNormal: /* glsl */`normal = pbump(normal, -vViewPosition, peGq, peGu); float ndv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); peRim = 1.0 - ndv;
    if (peFz > 0.5) { vec3 film = 0.5 + 0.5 * cos(6.2832 * (peRim * 1.6 + vPuv.x * 1.2 + vPuv.y * 0.7 + vec3(0.0, 0.33, 0.67))); peEm += mix(vec3(dot(film, vec3(0.33))), film, 0.55) * uSkyMid * 0.15 * (0.2 + peRim); diffuseColor.a = min(1.0, diffuseColor.a + 0.30 * peRim); }`,
  fragEmissive: /* glsl */`totalEmissiveRadiance += peEm + pestRim(diffuseColor.rgb, 1.0 - peRim);`,
  fragLight: /* glsl */`
    float back = clamp(dot(-inverseTransformDirection(normal, viewMatrix), uSunDir), 0.0, 1.0); reflectedLight.directDiffuse += diffuseColor.rgb * uSunColor * (0.35 + 0.65 * gSun) * (back * 0.30 + 0.02) * peTr;
    #ifndef USE_ENVMAP
      reflectedLight.indirectSpecular += pestSky(inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix)) * (0.04 + 0.5 * pow(peRim, 4.0)) * (1.0 - roughnessFactor);
    #endif
    ${LIGHT_COMMON}`,
});

/** Hair kinds, stored in the pattern slot of shell meshes. */
export const FUR = { hair: 0, lint: 1, mould: 2, skull: 3 } as const;
const FUR_COLOR = /* glsl */`
  vec3 b = vCol.rgb * vCol.rgb; peAO = vCol.a; peRo = 0.85; peMe = 0.0; peIr = 0.0; peFz = 1.0; peGq = vec3(0.0); peGu = vec2(0.0); peEm = vec3(0.0); peRim = 0.0; pestDissolve();
  int pat = int(vPat + 0.5); float h = vSurf.x; vec3 q = vRest; float fr = mix(16.0, 120.0, floor(vSurf.w * 8.0 + 0.5) / 8.0); float fw = length(fwidth(q)) * fr; float far = smoothstep(0.45, 1.3, fw);
  /* tufts: neighbouring hairs agree on a length, so the coat reads as fluff and not as a brush */
  float tuft = pvn(q * (pat == ${FUR.lint} ? 6.5 : 8.0) + 3.0); float H = h / mix(pat == ${FUR.mould} ? 0.80 : 0.58, 1.0, tuft); vec3 p = q * fr; if (pat == ${FUR.lint}) p += sin(q.yzx * 17.0 + h * vec3(5.0, 6.5, 4.0)) * 1.7 * h; else p += (tuft - 0.5) * h * 1.2;
  float n = pvn(p), n2 = pvn(p * 0.37 + 4.0); float s = n * 0.72 + n2 * 0.28; float cut = mix(pat == ${FUR.mould} ? 0.36 : 0.30, 0.76, H); float gz = 1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))); cut -= 0.22 * gz * gz * (1.0 - H * 0.6); float a = smoothstep(cut - 0.05, cut + 0.05, s); a = mix(a, 1.0 - smoothstep(0.62, 1.02, H + (n2 - 0.5) * 0.35), far);
  if (pat == ${FUR.lint}) { float t = pvn(q * 3.3 + 2.0), t2 = pvn(p * vec3(0.22, 0.10, 0.22) + 21.0); b = mix(b, b * vec3(0.80, 0.86, 1.12), smoothstep(0.35, 0.7, t)); b = mix(b, vec3(0.40, 0.07, 0.08), smoothstep(0.80, 0.84, t2) * 0.8); b = mix(b, vec3(0.05, 0.16, 0.30), smoothstep(0.20, 0.16, t2) * 0.7); }
  b *= 0.72 + 0.55 * s;
  if (pat == ${FUR.skull}) { /* the death's head, painted in the hawkmoth's own fur */
    vec2 p = vec2(abs(q.x), q.z) / 0.62; p.y = -(p.y - 0.60 / 0.62); /* set by the model: centre z = 0.60 */ float hd = length((p - vec2(0.0, -0.18)) * vec2(1.0, 0.92)) - 0.62; float jaw = max(abs(p.x) - 0.36 + 0.10 * smoothstep(0.3, 0.9, p.y), abs(p.y - 0.52) - 0.32); float sk = min(hd, jaw); 
    float ey = length((p - vec2(0.27, -0.10)) * vec2(1.0, 0.9)) - 0.185; float no = max(abs(p.x) * 1.8 + (0.24 - p.y) * 0.9 - 0.12, p.y - 0.30); float te = max(abs(p.y - 0.62) - 0.15, abs(fract(p.x * 6.5) - 0.5) * 0.30 - 0.05); float up = smoothstep(0.15, 0.5, vWNrm.y + 0.6);
    float m = (1.0 - smoothstep(-0.03, 0.03, sk)) * smoothstep(-0.03, 0.03, ey) * smoothstep(-0.03, 0.03, no) * smoothstep(-0.01, 0.02, te); b = mix(b, vec3(0.96, 0.78, 0.46), m); }
  if (a < mix(0.5, 0.06, uCoverage)) discard; diffuseColor.a = a;
  b = mix(b * 0.22, b, smoothstep(0.0, 0.85, h)); peAO *= 0.35 + 0.65 * h;
  if (pat == ${FUR.mould}) peEm += b * (0.03 + 0.10 * uNight) * h;
  pestStatus(b); diffuseColor.rgb = b;
`;
const furPatch = (tex: THREE.IUniform, cov: THREE.IUniform): Patch => ({
  key: 'pest-fur-3', uniforms: { tBones: tex, uCoverage: cov }, vertexPars: '#define PEST_FUR\n' + VPARS, vertexNormal: VNORMAL, vertexPos: VPOS, fragPars: FPARS + '\nuniform float uCoverage;', fragColor: FUR_COLOR,
  fragRough: /* glsl */`roughnessFactor = clamp(peRo, 0.3, 1.0); metalnessFactor = clamp(peMe, 0.0, 1.0);`,
  fragNormal: /* glsl */`float ndv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); peRim = 1.0 - ndv;`,
  fragEmissive: /* glsl */`totalEmissiveRadiance += peEm + pestRim(diffuseColor.rgb, 1.0 - peRim) * vSurf.x;`,
  fragLight: /* glsl */`
    float h = vSurf.x; float rim = peRim * peRim * h; /* light scatters through hair tips */ float wrap = clamp(dot(vWNrm, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
    reflectedLight.directDiffuse *= 1.0 + 1.1 * rim; reflectedLight.indirectDiffuse *= 1.0 + 1.6 * rim; reflectedLight.indirectDiffuse += diffuseColor.rgb * uSunColor * 0.05 * gSun * wrap * h; reflectedLight.directSpecular *= 0.35; reflectedLight.indirectSpecular *= 0.3;
    ${LIGHT_COMMON}`,
});

export interface PestMaterials { bones: THREE.IUniform; /** 1 with MSAA (hair edges fade through coverage), 0 without */ coverage: THREE.IUniform; body: THREE.MeshPhysicalMaterial; wing: THREE.MeshStandardMaterial; fur: THREE.MeshStandardMaterial; bodyDepth: THREE.MeshDepthMaterial; wingDepth: THREE.MeshDepthMaterial }
export function makeMaterials(tex: THREE.Texture): PestMaterials {
  const bones: THREE.IUniform = { value: tex }, coverage: THREE.IUniform = { value: 1 };
  const body = patchMaterial(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.1 }), bodyPatch(bones));
  const wing = patchMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: true }), wingPatch(bones));
  const fur = patchMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, alphaToCoverage: true }), furPatch(bones, coverage));
  return { bones, coverage, body, wing, fur, bodyDepth: depthMaterialFor(body), wingDepth: depthMaterialFor(wing) };
}
