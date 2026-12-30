/**
 * The one pest material (and its shadow twin). Every pest of every kind wears it: poses, moods and status live in one float texture, patterns and faces are drawn per pixel
 * as flat colours with clean edges. Light, shade, rim and ink lines come from the render kit (docs/kit-render.md); only the drawn highlight on shells is ours.
 */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';
import { gatePatch } from '@/view/gates-emerge';
import { PAT } from './sculpt';

/** texels before the first bone: S0 flash burn poison frost · S1 elite shield phase mouth · S2 seed stitched brittle glow · S3 clock eyes blink angry · S4 look x,y pupil gate · S5 sway xyz, dim */
export const HEAD = 6;
export const TEXW = 512;
/** what the eyes show (S3.y) */
export const EYES = { open: 0, hurt: 1, dizzy: 2, asleep: 3, star: 4, cross: 5 } as const;

const VARY = /* glsl */`
varying vec4 vRest; varying vec4 vCol; varying vec4 vCol2; varying vec3 vPuv;
flat varying vec4 vS0; flat varying vec4 vS1; flat varying vec4 vS2; flat varying vec4 vS3; flat varying vec4 vS4;
`;
const VPARS = /* glsl */`
uniform highp sampler2D tBones; attribute float iBase; attribute float aGloss; attribute vec4 aCol; attribute vec4 aCol2; attribute vec4 aBone; attribute vec2 aUv;
${VARY}
vec4 peR0, peR1, peR2;
vec4 btx(int i){ return texelFetch(tBones, ivec2(i & ${TEXW - 1}, i / ${TEXW}), 0); }
void pestBones(){
  int b = int(iBase + 0.5) + ${HEAD}, p = b + int(aBone.x + 0.5) * 3; peR0 = btx(p); peR1 = btx(p + 1); peR2 = btx(p + 2);
  float w = aBone.z / 255.0; if (w > 0.002) { p = b + int(aBone.y + 0.5) * 3; peR0 = mix(peR0, btx(p), w); peR1 = mix(peR1, btx(p + 1), w); peR2 = mix(peR2, btx(p + 2), w); }
}
vec3 pestDir(vec3 v){ return vec3(dot(peR0.xyz, v), dot(peR1.xyz, v), dot(peR2.xyz, v)); }
`;
const VNORMAL = /* glsl */`pestBones(); objectNormal = normalize(pestDir(objectNormal) + 1e-6);`;
const VPOS = /* glsl */`
#ifndef HAS_NORMAL_
  pestBones();
#endif
  int hb = int(iBase + 0.5); vS0 = btx(hb); vS1 = btx(hb + 1); vS2 = btx(hb + 2); vS3 = btx(hb + 3); vS4 = btx(hb + 4);
  vRest = vec4(position, aGloss); vCol = aCol; vCol2 = aCol2; vPuv = vec3(aUv, aBone.w);
  transformed = vec3(dot(peR0, vec4(position, 1.0)), dot(peR1, vec4(position, 1.0)), dot(peR2, vec4(position, 1.0)));
  if (aBone.w > ${PAT.tuft - 0.5} && aBone.w < ${PAT.tuft + 0.5}) { /* locks lag behind and stir */
    vec4 s5 = btx(hb + 5); float t = aUv.x * aUv.x, sc = length(vec3(peR0.x, peR1.x, peR2.x)); transformed += (s5.xyz * 0.16 + vec3(0.0, 0.018 * sin(vS3.x * 2.6 + position.x * 9.0 + position.z * 7.0), 0.0)) * t * sc; }
  if (aBone.w > ${PAT.crown - 0.5} && aBone.w < ${PAT.crown + 0.5} && vS1.x < 0.5) transformed = vec3(peR0.w, -90.0, peR2.w); /* only fine specimens wear one */
`;
const FPARS = /* glsl */`
${VARY}
float peEye = 0.0; float peGloss = 0.0; vec3 peEm = vec3(0.0); vec3 peGlow = vec3(0.0);
/* coverage of the inside of a drawn shape: d < 0 inside, w = one pixel in the same units */
float cv(float d, float w){ return clamp(0.5 - d / max(w, 1e-5), 0.0, 1.0); }
float seg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0.0, 1.0)); }
/* bands: share k of every unit of x; far away it settles on the average instead of shimmering */
float bands(float x, float k){ float w = fwidth(x), m = cv(abs(fract(x) - 0.5) - 0.5 * k, w); return mix(m, k, smoothstep(0.35, 0.8, w)); }
float peH(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec3 IVORY = vec3(1.0, 0.955, 0.86);
const vec3 GOLD = vec3(1.0, 0.62, 0.10);

vec3 drawEye(vec2 p, vec3 iris, vec3 lid, float dark, float slant, int kind){
  float w = max(fwidth(p.x), fwidth(p.y)) * 1.1, sd = slant < 0.0 ? -1.0 : 1.0, r = length(p); vec3 ink = lid * 0.10 + iris * 0.04 + vec3(0.012, 0.006, 0.018); int st = int(vS3.y + 0.5);
  if (st == ${EYES.hurt} || st == ${EYES.asleep} || st == ${EYES.cross} || st == ${EYES.dizzy}) {
    float d; vec3 g = lid;
    if (st == ${EYES.hurt}) d = min(seg(p, vec2(sd * 0.62, 0.48), vec2(-sd * 0.42, 0.0)), seg(p, vec2(-sd * 0.42, 0.0), vec2(sd * 0.62, -0.48))) - 0.15;
    else if (st == ${EYES.asleep}) d = max(abs(length(p - vec2(0.0, 0.42)) - 0.70) - 0.11, p.y - 0.12);
    else if (st == ${EYES.cross}) d = min(seg(p, vec2(-0.5, -0.5), vec2(0.5, 0.5)), seg(p, vec2(-0.5, 0.5), vec2(0.5, -0.5))) - 0.15;
    else { g = IVORY; float a = atan(p.y, p.x) / 6.28318; d = (abs(fract(r * 1.75 - a * sd - vS3.x * 1.1) - 0.5) - 0.20) * 0.5; d = max(d, r - 0.95); g = mix(ink, g, cv(r - 0.90, w)); }
    return mix(g, ink, cv(d, w));
  }
  vec2 k = vS4.xy, q = p - k * 0.24; vec3 c;
  if (kind == ${PAT.lamp}) { /* a light behind a visor */
    float ly = 0.55 - vS3.w * 0.2 - vS3.z * 1.2 + (sd * p.x - 0.6) * (abs(slant) + vS3.w * 0.3), lo = -0.55 + 0.25 * p.x * p.x; float m = cv(max(p.y - ly, lo - p.y), w) * cv(r - 0.94, w);
    peEye = m; peGlow = iris; float core = cv(length((p - k * 0.3) * vec2(1.0, 1.5)) - 0.34, w); vec3 e = mix(iris, vec3(1.0, 0.95, 0.75), core); peEm += e * m * (0.75 + 0.5 * vS2.w + 0.6 * uNight); return mix(ink, e, m);
  }
  float di = length(q * vec2(1.0, 0.93));
  if (kind == ${PAT.bead}) { /* all dark, a crescent of colour below */
    c = mix(ink, iris * 0.42, cv(di - 0.86, w)); c = mix(c, iris, cv(max(length(q - vec2(0.0, -0.14)) - 0.68, 0.0 - (length(q - vec2(0.0, 0.16)) - 0.62)), w)); c = mix(c, ink, cv(length(q * vec2(1.2, 1.0)) - 0.34 * vS4.z, w));
  } else {
    vec3 white = mix(IVORY, ink * 1.6, dark); c = mix(white, white * vec3(0.72, 0.72, 0.92), cv(0.52 - p.y, w) * (1.0 - dark)); /* the lid throws a shade on the white */
    c = mix(c, ink, cv(di - 0.76, w)); c = mix(c, mix(iris, iris * 0.50, cv(0.02 - q.y, w)), cv(di - 0.63, w)); c = mix(c, min(iris * 1.7 + 0.06, vec3(1.0)), cv(max(di - 0.63, 0.44 - length(q - vec2(0.0, 0.28))), w) * step(q.y, 0.0));
    c = mix(c, ink, cv(length(q * vec2(1.22, 1.0)) - 0.36 * vS4.z, w));
  }
  if (st == ${EYES.star}) { float a = atan(q.x, q.y), m = 1.2566; a = mod(a + m * 0.5, m) - m * 0.5; vec2 s = length(q) * vec2(sin(abs(a)), cos(a)); c = mix(c, vec3(1.0, 0.78, 0.18), cv(dot(s - vec2(0.0, 0.62), normalize(vec2(0.52, 0.30))) , w)); }
  c = mix(c, vec3(1.0), cv(length((p - vec2(-0.30, 0.34) - k * 0.10) * vec2(1.0, 1.12)) - 0.25, w)); c = mix(c, mix(iris, vec3(1.0), 0.75), cv(length(p - vec2(0.32, -0.36) - k * 0.10) - 0.12, w));
  float an = abs(slant) + 0.42 * vS3.w, ly = mix(0.86, -0.72, vS3.z) - 0.30 * an + sd * p.x * an * 0.95; /* the lid falls towards the nose */
  peEye = cv(max(max(p.y - ly, r - 0.92), 0.36 * vS4.z - length(q * vec2(1.22, 1.0))), w); peGlow = min(iris * 1.5 + 0.05, vec3(1.0));
  c = mix(c, ink, cv(abs(p.y - ly) - 0.13, w)); c = mix(c, lid, cv(ly + 0.13 - p.y, w)); c = mix(c, ink, cv(0.89 - r, w) * cv(p.y - ly, w));
  peEm += c * peEye * 0.28 * uNight; return c;
}
vec3 drawMouth(vec2 p, vec3 skin, vec3 par, float fang){
  float w = max(fwidth(p.x), fwidth(p.y)) * 1.1, o = clamp(vS1.w, 0.0, 1.0), ax = abs(p.x); vec3 ink = skin * 0.10 + vec3(0.02, 0.006, 0.012);
  float up = 0.10 + 0.50 * p.x * p.x + 0.10 * p.x, lo = up - (0.10 + 1.05 * o) * max(0.0, 1.0 - p.x * p.x / 0.62); vec3 c = skin;
  float in_ = max(max(p.y - up, lo - p.y), ax - 0.80); c = mix(c, ink, cv(min(max(abs(p.y - up) - 0.085, ax - 0.86), abs(in_) - 0.07 * step(0.05, o)), w)); c = mix(c, vec3(0.42, 0.02, 0.06), cv(in_ + 0.04, w)); c = mix(c, vec3(0.95, 0.30, 0.32), cv(max(in_ + 0.05, length(p - vec2(0.05, -0.75 * o - 0.05)) - 0.42), w) * step(0.2, o));
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.0 : -1.0; if (i == 1 && fang < 0.75) break; vec2 q = p - vec2(s * 0.42, 0.10 + 0.50 * 0.176 + s * 0.042); float t = max(q.y - 0.03, abs(q.x) - 0.15 * (1.0 + q.y / 0.42)); c = mix(c, ink, cv(t - 0.05, w)); c = mix(c, IVORY, cv(t, w)); }
  return c + par * 0.0;
}
vec3 drawPattern(int pat, vec3 b, vec3 c2, float a2, vec2 uv){
  float night = uNight;
  if (pat == ${PAT.stripe}) return mix(b, c2, bands(uv.y, a2));
  if (pat == ${PAT.dots}) { vec2 g = uv; g.x += 0.5 * mod(floor(g.y), 2.0); float w = max(fwidth(uv.x), fwidth(uv.y)), m = cv(length(fract(g) - 0.5) - a2, w); return mix(b, c2, mix(m, 3.14 * a2 * a2, smoothstep(0.35, 0.8, w))); }
  if (pat == ${PAT.carpet}) { /* a small rug: medallion, corners, border */
    vec2 p = abs(uv); float w = max(fwidth(uv.x), fwidth(uv.y)); vec3 navy = vec3(0.022, 0.030, 0.115), teal = vec3(0.02, 0.34, 0.36); float d = p.x * 1.05 + p.y * 0.80, z = 0.045 * (abs(fract(p.y * 6.0) - 0.5) * 2.0 - 0.5);
    vec3 c = b; c = mix(c, c2, cv(d - 0.62 + z, w)); c = mix(c, navy, cv(d - 0.50, w)); c = mix(c, c2, cv(d - 0.29, w)); c = mix(c, b, cv(d - 0.17, w));
    float e = length((p - vec2(0.60, 0.62)) * vec2(1.0, 0.9)); c = mix(c, c2, cv(e - 0.13, w)); c = mix(c, teal, cv(e - 0.065, w));
    float r = length(uv); c = mix(c, c2, cv(0.88 - r, w)); c = mix(c, navy, cv(max(0.925 - r, abs(fract(atan(uv.x, uv.y) * 3.8197) - 0.5) - 0.28), w) * cv(r - 0.985, w)); return c; }
  if (pat == ${PAT.knit}) { /* the jumper: ribs, a star band, lice */
    vec2 g = vec2(uv.x * 12.0, uv.y * 9.0); float w = max(fwidth(g.x), fwidth(g.y)); vec3 red = vec3(0.62, 0.028, 0.045); vec3 c = b;
    float rib = step(uv.y, 0.12) + step(0.90, uv.y); c = mix(c, c * 0.62, rib * bands(uv.x * 24.0, 0.42));
    float in_ = cv(abs(uv.y - 0.44) - 0.185, fwidth(uv.y)); c = mix(c, c2, in_); c = mix(c, red, cv(abs(uv.y - 0.44) - 0.150, fwidth(uv.y)));
    vec2 s = vec2(fract(uv.x * 6.0) - 0.5, (uv.y - 0.44) * 4.4); float sw = max(fwidth(uv.x) * 6.0, fwidth(uv.y) * 4.4); vec2 as = abs(s); float star = min(min(max(as.x - 0.055, as.y - 0.52), max(as.y - 0.075, as.x - 0.40)), max(abs(as.x - as.y * 0.8) - 0.060, max(as.x, as.y) - 0.36)); c = mix(c, c2, cv(star, sw));
    vec2 l = vec2(g.x + 0.5 * mod(floor(g.y), 2.0), g.y); float lice = cv(max(abs(fract(l.x) - 0.5) - 0.17, abs(fract(l.y) - 0.5) - 0.20), w); c = mix(c, c2, lice * (1.0 - rib) * (1.0 - in_) * step(uv.y, 0.90)); return c; }
  if (pat == ${PAT.wingArgyle}) { /* woven into the wing: whatever it ate last */
    vec2 g = vec2(uv.x * 2.6 + uv.y * 1.7, uv.x * 2.6 - uv.y * 1.7); float w = max(fwidth(g.x), fwidth(g.y)); vec2 f = floor(g); float k = mod(f.x + f.y, 2.0); vec3 c = mix(b, c2, k); vec2 t = abs(fract(g + 0.5) - 0.5); c = mix(c, vec3(0.42, 0.10, 0.16), cv(min(t.x, t.y) - 0.045, w));
    float e = min(min(uv.y, 1.0 - uv.y) * 1.25, 1.0 - uv.x), ew = fwidth(e); c = mix(c, vec3(0.50, 0.13, 0.19), cv(e - 0.075, ew)); c = mix(c, IVORY, cv(e - 0.035, ew)); return c; }
  if (pat == ${PAT.wingGlass}) { float e = min(uv.y * 1.2, 1.0 - uv.x), w = max(fwidth(uv.x), fwidth(uv.y)); vec3 c = mix(b, c2, cv(0.52 - uv.y + 0.18 * sin(uv.x * 5.0), w)); float v = min(abs(uv.y - 0.30 - 0.10 * uv.x), abs(uv.y - 0.62 + 0.12 * uv.x)); c = mix(c, vec3(0.05, 0.07, 0.16), cv(min(v - 0.022, e - 0.07), w)); return c; }
  if (pat == ${PAT.hawkFore}) {
    float w = fwidth(uv.x) + fwidth(uv.y) * 0.2, z = (abs(fract(uv.y * 4.0) - 0.5) - 0.25) * 0.16, x = uv.x + z; vec3 c = mix(b, b * 1.9 + vec3(0.02, 0.01, 0.05), cv(abs(uv.x + 0.6 * z - 0.17) - 0.07, w)); vec3 vio = vec3(0.20, 0.055, 0.42);
    c = mix(c, vio, cv(abs(x - 0.50) - 0.13, w)); c = mix(c, c2, cv(abs(x - 0.345) - 0.018, w)); c = mix(c, c2, cv(abs(x - 0.655) - 0.022, w)); c = mix(c, vio, cv(abs(x - 0.84) - 0.03, w)); c = mix(c, c2, cv(0.955 - uv.x - 0.03 * sin(uv.y * 44.0), w));
    vec2 p = (uv - vec2(0.50, 0.42)) * vec2(1.0, 0.62); float r = length(p), rw = fwidth(r); c = mix(c, vec3(0.02, 0.01, 0.03), cv(r - 0.118, rw)); c = mix(c, mix(vec3(1.0, 0.50, 0.06), vec3(1.0, 0.10, 0.05), vS1.z), cv(r - 0.095, rw)); c = mix(c, vec3(0.02, 0.01, 0.03), cv(length(p * vec2(1.0, 1.0)) - 0.052, rw)); c = mix(c, vec3(1.0), cv(length(p - vec2(-0.03, -0.034)) - 0.024, rw)); peEm += vec3(1.0, 0.25, 0.03) * cv(abs(r - 0.075) - 0.022, rw) * (vS1.z * 0.9 + vS2.w); return c; }
  if (pat == ${PAT.hawkHind}) { float w = fwidth(uv.x) + 1e-4, s = uv.x + 0.022 * sin(uv.y * 25.0); vec3 k = vec3(0.045, 0.018, 0.075), c = b; c = mix(c, k, cv(abs(s - 0.50) - 0.055, w)); c = mix(c, k, cv(abs(s - 0.76) - 0.075, w)); c = mix(c, c2, cv(0.93 - s, w)); return c; }
  if (pat == ${PAT.skull}) { /* it has been told it is a bit much */
    vec2 p = vec2(abs(uv.x), uv.y); float w = max(fwidth(uv.x), fwidth(uv.y)), g = vS1.z, jaw = 0.20 * vS1.w; float hd = length((p - vec2(0.0, 0.16)) * vec2(1.0, 1.02)) - 0.62, ck = max(p.x - 0.40, abs(p.y + 0.42 + jaw * 0.5) - 0.24 - jaw * 0.5), sk = min(hd, ck);
    vec3 c = mix(b, vec3(0.03, 0.012, 0.05), cv(sk - 0.075, w)), bone = mix(c2, vec3(1.0, 0.72, 0.42), g * 0.5); c = mix(c, bone, cv(sk, w)); vec3 hole = vec3(0.045, 0.015, 0.07);
    vec2 e = p - vec2(0.28, 0.10); float ey = length(e * vec2(1.0, 0.92)) - 0.20; ey = max(ey, e.y - 0.13 - e.x * 0.75); float no = max(p.x * 1.9 - (0.02 - p.y) * 0.8 + 0.02, -0.24 - p.y); float te = max(abs(p.y + 0.46 + jaw * 0.6) - 0.10 - jaw * 0.7, p.x - 0.33); te = max(te, 0.035 + jaw * 0.02 - abs(fract(p.x * 5.0 + 0.5) - 0.5) * 0.2 * (1.0 - step(0.1, jaw) * step(abs(p.y + 0.46 + jaw * 0.6), jaw * 0.7)) - jaw);
    c = mix(c, hole, max(cv(ey, w), max(cv(no, w), cv(te, w)))); vec3 fire = mix(vec3(1.0, 0.30, 0.03), vec3(1.0, 0.75, 0.25), cv(length(e - vec2(-0.02, -0.02)) - 0.07 - 0.05 * g, w)); float on = cv(length(e * vec2(1.0, 0.9)) - 0.06 - 0.12 * g, w) * step(0.04, g) * cv(ey, w); c = mix(c, fire, on); peEm += fire * on * (0.7 + night + vS2.w); return c; }
  if (pat == ${PAT.wallpaper}) { /* hung in 1974 and never regretted */
    vec2 g = uv; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g) - 0.5; float w = max(fwidth(uv.x), fwidth(uv.y)), d = pow(pow(abs(f.x), 3.0) + pow(abs(f.y), 3.0), 0.3333), hot = vS1.z; vec3 br = vec3(0.115, 0.030, 0.014), or_ = mix(vec3(0.95, 0.27, 0.025), vec3(1.0, 0.06, 0.03), hot);
    vec3 c = mix(b, c2, cv(d - 0.45, w)); c = mix(c, br, cv(d - 0.375, w)); c = mix(c, or_, cv(d - 0.30, w)); c = mix(c, c2, cv(d - 0.185, w)); c = mix(c, br, cv(d - 0.10, w)); peEm += or_ * cv(abs(d - 0.2425) - 0.05, w) * hot * (0.35 + 0.25 * sin(vS3.x * 5.0)); return mix(c, (b + c2 + or_) / 3.0, smoothstep(0.4, 0.9, w)); }
  if (pat == ${PAT.cap}) { /* a paper lantern that grew */
    float x = uv.x * 8.0, w = fwidth(x) + 1e-4, ribs = cv(abs(fract(x) - 0.5) - 0.43, w); float win = cv(max(abs(uv.y - 0.34) - 0.20, abs(fract(x) - 0.5) - 0.30 + 0.35 * max(0.0, uv.y - 0.34)), max(fwidth(uv.y), w * 0.4)); vec3 c = mix(b * 0.55, b, ribs); c = mix(c, c2, win); c = mix(c, c2, cv(0.86 - uv.y, fwidth(uv.y)));
    peEm += c2 * win * (0.22 + 0.85 * night + 1.1 * vS2.w); return c; }
  if (pat == ${PAT.auger}) return mix(b, c2, bands(uv.x + uv.y * 3.0, a2));
  if (pat == ${PAT.plate}) { /* armour that heats up from the tail */
    float on = smoothstep(a2 - 0.04, a2 + 0.04, vS1.z * 1.08), w = fwidth(uv.y); vec3 hot = mix(vec3(0.62, 0.03, 0.02), vec3(1.0, 0.22, 0.02), cv(0.45 - uv.y, w)); vec3 c = mix(b, hot, on); vec3 t = mix(c2, vec3(1.0, 0.80, 0.25), on); float m = cv(0.76 - uv.y, w); c = mix(c, t, m); c = mix(c, mix(b * 1.8 + 0.02, vec3(1.0, 0.45, 0.05), on), cv(max(abs(abs(uv.x) - 0.34) - 0.07, uv.y - 0.62), fwidth(uv.x))); peEm += (hot * 0.5 + t * m) * on * (0.45 + 0.4 * night); return c; }
  if (pat == ${PAT.tuft}) return mix(b, c2, cv(0.58 - uv.x, fwidth(uv.x)));
  if (pat == ${PAT.crown}) { peGloss = 1.0; peEm += GOLD * 0.12; return mix(b, c2, cv(0.80 - uv.y, fwidth(uv.y))); }
  if (pat == ${PAT.glow}) { peEm += b * (0.25 + 0.9 * night + 1.2 * vS2.w); return b; }
  if (pat == ${PAT.mask}) { float w = max(fwidth(uv.x), fwidth(uv.y)), x = abs(uv.x); return mix(b, c2, cv(abs(uv.y - 0.02 - 0.16 * x * x) - 0.36 + 0.14 * cv(x - 0.12, w), w)); }
  if (pat == ${PAT.trim}) return mix(b, c2, cv(a2 - uv.y, fwidth(uv.y)));
  if (pat == ${PAT.button}) { float r = length(uv), w = fwidth(r); vec3 c = mix(b, c2, cv(0.74 - r, w)); vec2 q = abs(uv) - 0.20; c = mix(c, b * 0.16, cv(length(q) - 0.115, w)); c = mix(c, IVORY, cv(min(seg(uv, vec2(-0.2), vec2(0.2)), seg(uv, vec2(-0.2, 0.2), vec2(0.2, -0.2))) - 0.055, w)); return c; }
  if (pat == ${PAT.coin}) { float r = length(uv), w = fwidth(r); vec3 c = mix(b, c2, cv(0.76 - r, w)); return mix(c, c2, cv(max(abs(uv.x) - 0.12, abs(uv.y) - 0.42), w)); }
  if (pat == ${PAT.damask}) { vec2 p = vec2(abs(uv.x), uv.y); float w = max(fwidth(uv.x), fwidth(uv.y)); float d = min(length(p - vec2(0.0, 0.1)) - 0.30, length((p - vec2(0.34, -0.12)) * vec2(1.0, 0.7)) - 0.16); return mix(b, c2, cv(d, w)); }
  return b;
}
`;

const COLOR = /* glsl */`
  int pat = int(vPuv.z + 0.5); vec3 b = vCol.rgb * vCol.rgb, c2 = vCol2.rgb * vCol2.rgb; vec2 uv = vPuv.xy; vec3 q = vRest.xyz; peGloss = max(vRest.w, 0.0); gRim = 0.9; gInk = 0.95; float face = 0.0;
  if (pat >= ${PAT.eye} && pat <= ${PAT.mouth}) { face = 1.0; peGloss = 0.0; gInk = 0.55; b = pat == ${PAT.mouth} ? drawMouth(uv, b, c2, vCol2.a) : drawEye(uv, b, c2, vCol2.a, vRest.w, pat); }
  else {
    if (vS1.x > 0.5 && pat != ${PAT.crown}) { c2 = mix(c2, GOLD, 0.92); peGloss = min(1.0, peGloss + 0.25); }
    if (pat == ${PAT.tuft}) gInk = 0.5;
    if (pat > 0) b = drawPattern(pat, b, c2, vCol2.a, uv);
  }
  b = mix(b * vec3(0.52, 0.48, 0.72), b, mix(1.0, vCol.a, 1.0 - face)); /* painted cooler toward the ground */
  float t = vS3.x, sd = vS2.x * 17.0;
  if (vS0.w > 0.01) { /* slowed (up to 0.24): cold feet, the pattern stays; frozen: rime all over, the block of ice itself is in overlay.ts */ float up = cv(0.62 - vWNrm.y - 0.12 * sin(q.x * 11.0 + sd) * sin(q.z * 9.0), 0.05) * (1.0 - face); float cold = max(0.75 * vS0.w * step(0.25, vS0.w) * (1.0 - 0.6 * face), 0.85 * min(1.0, vS0.w * 4.2) * cv(vRest.y - 0.20, 0.02) * (1.0 - face)); b = mix(b, b * 0.40 + vec3(0.26, 0.46, 0.66), cold); b = mix(b, vec3(0.88, 0.96, 1.0), up * step(0.25, vS0.w)); }
  if (vS0.z > 0.01) { /* poison: sour green, violet blooms that wander in steps */ float s = floor(t * 3.0) * 0.7, n = sin(q.x * 9.0 + s + sd) * sin(q.y * 11.0 - s) + sin(q.z * 8.0 + sd) * 0.8; float l = dot(b, vec3(0.3, 0.5, 0.2)); vec3 pc = mix(vec3(0.30, 0.62, 0.05), vec3(0.34, 0.06, 0.50), cv(0.55 - n, fwidth(n))); b = mix(b, pc * (0.40 + 1.2 * l), 0.62 * vS0.z * (1.0 - face)); }
#ifndef PE_FIRE
#define PE_FIRE vec3(1.0, 0.62, 0.08)
#define PE_FIRE_RIM vec3(1.0, 0.16, 0.01)
#endif
  if (vS0.y > 0.01) { /* burning: scorched on top, licked from below, redrawn eight times a second */ float s = floor(t * 8.0), n = q.y * 2.4 + 0.30 * sin(q.x * 9.0 + s * 2.1 + sd) + 0.25 * sin(q.z * 11.0 - s * 1.7); vec3 hot = mix(PE_FIRE_RIM, PE_FIRE, cv(n - 0.42, 0.04)); float m = cv(n - 0.85, 0.05) * vS0.y * (1.0 - face); b = mix(b, b * vec3(0.52, 0.36, 0.34), 0.7 * vS0.y * (1.0 - face)); b = mix(b, hot, m); peEm += hot * m * 0.7; }
  if (vS2.y > 0.01 && face < 0.5) { /* sewn down with red thread */ float a = q.z * 2.6 + q.x * 1.3 + q.y * 0.5, c = q.z * 2.6 - q.x * 1.3 + 0.5; float d = min(max(abs(fract(a) - 0.5) - 0.085, abs(fract((q.x - q.z) * 3.4) - 0.5) - 0.36), max(abs(fract(c) - 0.5) - 0.085, abs(fract((q.x + q.z) * 3.4) - 0.5) - 0.36)); float m = cv(d, fwidth(a)) * vS2.y; b = mix(b, vec3(0.86, 0.02, 0.05), m); peGloss *= 1.0 - m; }
  if (vS2.z > 0.01 && face < 0.5) { /* brittle: white cracks */ vec2 g = q.xz * 3.4 + q.y * 2.0 + sd; vec2 i = floor(g), f = fract(g); float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + 0.15 + 0.7 * vec2(peH(i + o), peH(i + o + 7.0)) - f); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); } b = mix(b, vec3(0.90, 0.97, 1.0), cv(d2 - d1 - 0.07, fwidth(g.x) + fwidth(g.y)) * vS2.z); }
  diffuseColor.rgb = b;
`;
const LIGHT = /* glsl */`
  reflectedLight.directSpecular *= step(0.001, gRim);
  if (peGloss > 0.02) { /* the drawn highlight: a curved stroke and a dot, always on the side of the light */
    vec3 n = normalize(normal), h = normalize(normalize((viewMatrix * vec4(uCelDir, 0.0)).xyz) + vec3(0.0, 0.0, 1.15)); vec2 e = normalize(h.xy + vec2(1e-4, 2e-4)), d = n.xy - h.xy; vec2 p = vec2(dot(d, vec2(e.y, -e.x)), dot(d, e)); p.y += p.x * p.x * 0.9;
    float w = max(max(fwidth(p.x), fwidth(p.y)), 0.004); vec2 a = abs(p - vec2(-0.03, 0.0)) - vec2(0.19, 0.0); float s = length(vec2(max(a.x, 0.0), p.y)) - 0.058, s2 = length(p - vec2(0.33, 0.0)) - 0.050;
    float m = cv(min(s, s2), w) * step(0.05, n.z) * smoothstep(0.30, 0.12, w); reflectedLight.directSpecular += uCelGlint * m * peGloss * (0.30 + 0.70 * gLit) * (0.65 + 0.35 * diffuseColor.rgb);
  }
`;
const OUT = /* glsl */`
  { vec3 V = normalize(vViewPosition); float f = 1.0 - abs(dot(normalize(normal), V));
    outgoingLight += (diffuseColor.rgb * 0.55 + vec3(0.05, 0.07, 0.13)) * celStep(0.60, f, 0.03) * uNight * 0.75 * step(0.001, gRim); /* moon edge: nothing dark disappears */
    if (vS1.y > 0.01) outgoingLight += mix(vec3(0.25, 0.55, 1.0), vec3(0.75, 0.90, 1.0), celStep(0.80, f, 0.02)) * celStep(0.52 + 0.06 * sin(vS3.x * 2.0), f, 0.02) * vS1.y * 0.8; /* shield: a drawn shell of light */
    outgoingLight = mix(outgoingLight, outgoingLight * 0.35 + uCelGlint * vec3(0.95, 0.90, 0.80), vS0.x);
    if (vGate > 0.5) { float g = gateLit(vWPos, vGate); outgoingLight = mix(peGlow * 1.8, outgoingLight, max(g, 1.0 - peEye)); }
  }
`;
/** the drawing part of the pest shader, for the crowds of Night Swarm (src/swarm/view/crowd/material.ts), which place and pose their pests in another way */
export const PEST_GLSL = { VARY, FPARS, COLOR, LIGHT };
const pestPatch = (tex: THREE.IUniform): Patch => ({
  key: 'pest-cel-1', uniforms: { tBones: tex }, vertexPars: VPARS, vertexNormal: VNORMAL, vertexPos: VPOS, fragPars: FPARS, fragColor: COLOR,
  fragEmissive: /* glsl */`totalEmissiveRadiance += peEm;`, fragLight: LIGHT, fragOut: OUT,
});

export interface PestMaterials { bones: THREE.IUniform; body: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial }
export function makeMaterials(tex: THREE.Texture): PestMaterials {
  const bones: THREE.IUniform = { value: tex }, body = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); body.name = 'pest'; Object.assign(body.userData, { ink: 0.95, rim: 0.9, noCaustics: true });
  const gate = gatePatch('vS4.w', 'peEye');
  patchMaterial(body, pestPatch(bones), gate); return { bones, body, depth: depthMaterialFor(body) };
}
