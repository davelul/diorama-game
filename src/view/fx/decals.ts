/**
 * Paint, soot, frost and shockwaves that lie on whatever is actually there: each decal is a box that reads the opaque depth buffer
 * and draws on the surface inside it, as long as that surface is close to walkable ground (so towers and roofs stay clean).
 * One instanced draw call.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms, type Ground } from './common';

export const D = {
  RING: 0, SCORCH: 1, WARN: 2, WARNBAND: 3, WARNALL: 4, CRACK: 5, STAVES: 6, FIRE: 7, FROST: 8, HAZE: 9, WEB: 10, STICKY: 11, STATIC: 12, SPORE: 13, TARGET: 14, DUST: 15, PING: 16, POOL: 17, LINE: 18, RIPPLE: 19, FROSTRING: 20, ACTIVE: 21, QUILT: 22, GLYPH: 23,
} as const;

const VERT = /* glsl */`
attribute vec4 d0, d1, d2, d3, d4, d5, d6, d7; varying vec3 vW; flat varying vec4 v0, v1, v2, v3, v4, v5, v6, v7; varying float vPx; uniform vec2 uResolution;
void main(){ vec3 q = position * d1.xyz * 2.; float s = sin(d1.w), c = cos(d1.w); vec3 w = vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c) + d0.xyz; vW = w; v0 = d0; v1 = d1; v2 = d2; v3 = d3; v4 = d4; v5 = d5; v6 = d6; v7 = d7; vPx = 2. / (projectionMatrix[1][1] * uResolution.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const FRAG = /* glsl */`
varying vec3 vW; flat varying vec4 v0, v1, v2, v3, v4, v5, v6, v7; varying float vPx;
${FX_PARS}${FX_FRAG}
float ln(float d, float w, float px){ return 1. - smoothstep(w - px, w + px, abs(d)); } // antialiased line of half-width w
vec4 over(vec4 a, vec4 b){ return b + a * (1. - b.a); } // premultiplied
void main(){
  float dz = sceneDepth(); vec3 ray = vW - cameraPosition; vec3 fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec3 P = cameraPosition + ray * (dz / dot(ray, fwd)); vec3 L = P - v0.xyz;
  vec2 q = vec2(L.x * cos(v1.w) - L.z * sin(v1.w), L.x * sin(v1.w) + L.z * cos(v1.w));
  if (abs(q.x) > v1.x || abs(q.y) > v1.z) discard;
  float above = P.y - groundY(P.xz); float fit = (1. - smoothstep(.4, .85, above)) * smoothstep(-1.2, -.6, above); if (fit < .01) discard;
  int ty = int(v0.w + .5); float k = v3.x, age = v3.y, seed = v3.z, R = v1.x, px = max(vPx * dz, .004) * .75;
  float d = length(q), r = d / R, an = atan(q.y, q.x); vec3 lit = uSunColor * max(uSunDir.y, .12) * sunVis(P + vec3(0., .06, 0.)) / PI + uSkyMid * .55 + uSkyTop * .3;
  vec4 nz = texture(tFxN, P.xz * .11 + seed), nf = texture(tFxN, P.xz * .37 + seed * 3.); vec3 C1 = v2.rgb, C2 = v4.rgb; float al = v2.a; vec4 o = vec4(0.); // o is premultiplied
  if (ty == ${D.RING}) { // p > 0: a wave of light sweeping over whatever lies there. p = 0: grit lifted by a pressure wave
    float e = 1. - pow(1. - k, 2.6), rr = e * R * (v4.w > .01 ? .72 : .95) + .05, x = d - rr;
    if (v4.w > .01) { float w = .2 + R * .09, band = exp(-x * x / (w * w)) + .35 * smoothstep(-w * 5., 0., x) * step(x, 0.), front = exp(-x * x / .012) * (1. - k); vec3 bg = texture(tOpaque, gl_FragCoord.xy / uResolution).rgb; vec3 Lc = mix(C1, vec3(1., .93, .8) * max(C1.r, max(C1.g, C1.b)), .5); o = vec4((bg + .012) * Lc * (band * 1.9 + front * 1.1) * min(1., .5 + v4.w * .5) * al * (1. - smoothstep(.35, 1., k)) * smoothstep(1., .86, r), 0.); }
    else { float w = mix(.36, .2, k) * min(R * .35, 1.), g1 = texture(tFxN, P.xz * .9 + seed).r, wake = smoothstep(-w * 5., 0., x) * step(x, 0.) * .32 * (.4 + nf.g), edge = exp(-x * x / (w * w * .9)) * smoothstep(.3, .8, g1 + nf.g * .25), br = smoothstep(k * 1.05 - .15, k * 1.05 + .2, nf.r + .22), a = max(wake, edge * br * .36) * al * (1. - smoothstep(.55, 1., k)); o = vec4(C1 * lit * mix(.8, 1.25, edge), 1.) * a; } }
  else if (ty == ${D.SCORCH}) { float st = texture(tFxN, vec2(an * .95 / TAU * 6., d * .1 + seed)).r; float e = r + (st - .5) * .55 + (nf.g - .5) * .25; float a = (1. - smoothstep(.25, .95, e)) * al * (1. - smoothstep(.65, 1., k)); vec3 c = mix(vec3(.012, .01, .009), C1 * .12, smoothstep(.3, .9, e)) * lit; float em = smoothstep(.5, .78, texture(tFxN, P.xz * .62 - seed).r * .7 + nf.r * .4) * (1. - smoothstep(0., .22, k)) * smoothstep(.8, .3, e); o = vec4(c * a, a * .82) + vec4(vec3(3., .7, .1) * em * v4.w * a, 0.); }
  else if (ty == ${D.WARN} || ty == ${D.WARNBAND} || ty == ${D.WARNALL}) { // hand-painted enamel hazard marking
    float ed, s, fill, inside; float pr = k;
    if (ty == ${D.WARN}) { ed = R - .28 - d; s = an * (R - .28); float per = TAU * (R - .28); float n = max(6., floor(per / 1.15)); s *= n * 1.15 / per; fill = 1. - d / (R - .28); }
    else if (ty == ${D.WARNBAND}) { vec2 p0 = v5.xy, p1 = v5.zw, t0 = v6.xy, t1 = v6.zw; float a0 = dot(P.xz - p0, t0), a1 = dot(P.xz - p1, t1); if (a0 < 0. || a1 >= 0.) discard; float u = a0 / (a0 - a1); vec2 tt = normalize(mix(t0, t1, u)); vec2 dd = P.xz - mix(p0, p1, u); float lat = dd.x * -tt.y + dd.y * tt.x; s = mix(v7.x, v7.y, u); float hw = v7.z, tot = v7.w; ed = min(hw - abs(lat), min(s, tot - s)); if (min(s, tot - s) < hw - abs(lat)) s = lat; fill = clamp(1. - abs(lat) / hw, 0., 1.); }
    else { ed = boundD(P.xz) - .9; s = abs(P.x) - uBound.x > abs(P.z) - uBound.y ? P.z : P.x; fill = clamp(ed / 14., 0., 1.); }
    if (ed < -.2) discard; float hurry = smoothstep(.55, 1., pr), beat = .75 + .25 * sin(age * mix(7., 20., hurry));
    float dash = smoothstep(.5, .5 - px * 1.6, abs(fract(s / 1.15) - .5) * 1.15 - .0 + .06), line = ln(ed, .115, px) * dash, thin = ln(ed - .34, .022, px);
    float hatch = ln(abs(fract((P.x + P.z) * .55 - age * .12) - .5) / .55 * .72, .07, px * .8) * smoothstep(0., .4, ed), front = ln(fill - (1. - pr), .012, px / max(R, 4.)) * step(.3, ed), swept = step(1. - pr, fill) * step(.36, ed);
    float brush = (.7 + .4 * nf.r) * (.82 + .3 * smoothstep(.0, .115, abs(ed - .02))); float a = max(line, max(thin * .75, max(hatch * mix(.2, .42, hurry), max(front * .7, swept * .13)))) * al * smoothstep(0., .08, k) * (1. - smoothstep(.96, 1., k));
    vec3 c = C1 * brush * (lit * .44 + .13) * (1. + line * .3 * beat) + line * vec3(.09, .06, .05) * lit * smoothstep(.045, .0, abs(ed - .05)); o = vec4(c * a, a); }
  else if (ty == ${D.CRACK}) { float gr = 1. - pow(1. - min(k * 9., 1.), 2.); vec2 w = q + (nf.rg - .5) * .7; float a6 = atan(w.y, w.x) / TAU * 9. + seed * 5.; float id = floor(a6), len = (.45 + .5 * h11(id + seed * 9.)) * gr; float f = abs(fract(a6) - .5) * d * .7; float cr = ln(f, .05 * (1. - r / len), px) * step(r, len) + ln(nf.b * .4, .02, px * .5) * step(r, .42 * gr) * .7; float dent = (1. - smoothstep(.2, .5, r)) * .35; float a = clamp(cr * .85 + dent, 0., 1.) * al * (1. - smoothstep(.7, 1., k)); o = vec4(C1 * .1 * lit * a, a); }
  else if (ty == ${D.STAVES}) { // five staff lines travelling outward
    float e = 1. - pow(1. - k, 1.7), rr = e * (R - .4) + .2, sp = mix(.12, .2, k); float a = 0.; for (int i = 0; i < 5; i++) { float w = .012 + .006 * float(i == 0 || i == 4); a += ln(d - rr + float(i) * sp + min(d * .05, .13) * (sin(an * 3. + age * 2.2 + seed * 6.) + .6 * sin(an * 7. - age * 3.1)), w * 1.5, px) * min(1., w / px * 1.3 + .25); } a *= step(d, R) * al * (1. - smoothstep(.45, 1., k)) * smoothstep(0., .1, k); o = vec4(C1 * (lit * .7 + .45) * a, a * .85); }
  else if (ty == ${D.FIRE}) { // charred ground, embers breathing in the cracks
    float wob = (nz.r - .5) * .55 + (nf.r - .5) * .3, e = r + wob, a = 1. - smoothstep(.55, .98, e); vec2 wp = P.xz + (texture(tFxN, P.xz * .043 + seed).rg - .5) * 5. + (nz.rg - .5) * 1.2; float f1 = texture(tFxN, wp * .13 + seed).r, f2 = texture(tFxN, mat2(.8, .6, -.6, .8) * wp * .29 - seed).r, crack = smoothstep(.09, .0, abs(f1 - .5)) * .8 + smoothstep(.06, .0, abs(f2 - .52)) * .5;
    float br = smoothstep(.3, .75, texture(tFxN, P.xz * .15 + vec2(age * .06, -age * .045)).r + .1 * sin(age * 7. + nz.r * 20.)), coal = smoothstep(.55, .85, texture(tFxN, wp * .47 + seed).g) * br; o = vec4(vec3(.02, .015, .012) * lit * a * .8, a * .8);
    float heat = (crack * br + coal * .6) * smoothstep(.98, .3, e); o.rgb += (mix(vec3(1.6, .16, .015), vec3(5., 1.7, .3), smoothstep(.2, .9, heat)) * heat + vec3(.7, .2, .03) * (1. - smoothstep(0., .95, e)) * .3) * C1; o *= al; }
  else if (ty == ${D.FROST} || ty == ${D.FROSTRING}) { // fern frost creeping along cell edges
    float gr = ty == ${D.FROST} ? smoothstep(0., .1, k) : 1. - pow(1. - k, 2.); float a6 = an / TAU * 6., arm = abs(fract(a6) - .5) * 2.; float fern = pow(arm, 3.) * .3; vec4 c0 = texture(tFxN, P.xz * .16 + seed), c1 = texture(tFxN, P.xz * .43 + seed);
    float lim = gr * (.86 + fern * .42 + (c0.r - .5) * .34), m = 1. - smoothstep(lim - .1, lim, r); vec2 wq = P.xz + (nf.rg - .5) * 1.1; float rid = 1. - abs(texture(tFxN, wq * .3 + seed).r * 2. - 1.), fea = texture(tFxN, vec2(an / TAU * 7. + c0.r * .8, d * .13 + seed)).r; float web = max(smoothstep(.86, .99, rid), smoothstep(.62, .8, fea) * .7) * .9 + smoothstep(.12, .02, c1.b) * .25; float body = .16 + .34 * nf.r, edge = smoothstep(lim - .16, lim - .02, r) * m;
    float a = m * clamp(body + web * .8 + edge * .45, 0., 1.) * al * (1. - smoothstep(ty == ${D.FROST} ? .88 : .45, 1., k)); float gl = step(.965, texture(tFxN, P.xz * 1.7 + floor(P.xz * 3.) * .13).a) * (.5 + .5 * sin(uTime * 3. + nf.a * 40. + dot(cameraPosition.xz, vec2(1.)))); o = vec4(mix(C1, vec3(1.), web * .6) * lit * 1.08 * a, a * .92); o.rgb += gl * m * a * (uSunColor * .8 + .25); }
  else if (ty == ${D.HAZE}) { // smoke footprint: stippled ink edge + stain
    float wob = .5 * (texture(tFxN, vec2(an / TAU * 2., uTime * .02 + seed)).r - .5), ed = R - .15 - d + wob; float per = max(8., floor(TAU * R / .62)), su = (fract(an / TAU * per) - .5) * .62; float dots = 1. - smoothstep(.05 - px, .05 + px, length(vec2(max(abs(su) - .15, 0.), ed))); float st = smoothstep(0., 1.4, ed) * .0 + smoothstep(-.1, .5, ed) * (1. - smoothstep(.4, 2.2, ed)) * .4 + step(0., ed) * .1 * (.5 + nz.r); float env = smoothstep(0., .06, k) * (1. - smoothstep(.88, 1., k)); float a = max(dots * .8, st) * al * env; o = vec4(C1 * (lit * .8 + .12) * a, a); }
  else if (ty == ${D.WEB}) { float a6 = an / TAU * 11. + (nz.r - .5) * .5, sg = abs(fract(a6) - .5) / 11. * TAU * d, ce = cos((fract(a6) - .5) * TAU / 11.); float rs = d * ce / .42 + (nz.g - .5) * .6, sp = abs(fract(rs) - .5) * .42; float w = .016; float mi = min(1., w / px * 1.6 + .3); float a = max(ln(sg, w * 1.4, px), ln(sp, w, px) * .85) * mi * (1. - smoothstep(.78, 1., r + (nf.r - .5) * .3)) ; float film = .1 * (1. - smoothstep(.5, .9, r)); a = clamp(a + film, 0., 1.) * al * smoothstep(0., .05, k) * (1. - smoothstep(.9, 1., k)); float dew = step(.985, nf.a) * step(r, .8); o = vec4(vec3(.95) * lit * a, a * .9) + vec4(uSunColor * dew * .25 * a, 0.); }
  else if (ty == ${D.STICKY}) { float e = r + (nz.r - .5) * .3 + (nf.r - .5) * .06; float a = 1. - smoothstep(.86, .9, e); float h1 = texture(tFxN, P.xz * .2 + seed).r, h2 = texture(tFxN, P.xz * .2 + seed + vec2(.012, 0.)).r, h3 = texture(tFxN, P.xz * .2 + seed + vec2(0., .012)).r; float rimh = smoothstep(.72, .84, e) * (1. - smoothstep(.84, .9, e)); vec3 n = normalize(vec3((h1 - h2) * 9. , 1., (h1 - h3) * 9.) + vec3(q.x, 0., q.y) / max(d, .01) * rimh * 1.2); vec3 vd = normalize(cameraPosition - P), hv = normalize(vd + uSunDir); float sp = pow(max(dot(n, hv), 0.), 90.) * 6. * sunVis(P), fr = pow(1. - max(dot(n, vd), 0.), 4.); vec3 c = C1 * lit * mix(.55, 1.1, smoothstep(.2, .84, e)); float env = al * smoothstep(0., .05, k) * (1. - smoothstep(.92, 1., k)); o = vec4(c * .72, .72) * a * env; o.rgb += (sp * uSunColor * .3 + (fr * .6 + .05 + .3 * smoothstep(.6, .9, n.x * .5 + n.y * .5)) * uSkyMid) * a * env; }
  else if (ty == ${D.STATIC}) { // iron filings combed by the field, with crawling sparks
    float a6 = an + seed; vec2 fld = normalize(vec2(-q.y, q.x) + q * .7 * sin(d * 2.2 - uTime * .7)); vec2 g = P.xz * 3.1, ce = floor(g) + .5; vec2 jq = g - ce + (h31(dot(ce, vec2(7.1, 157.3))).xy - .5) * .5; float al2 = dot(jq, fld), ac = dot(jq, vec2(-fld.y, fld.x)); float fil = (1. - smoothstep(.26, .34, abs(al2))) * (1. - smoothstep(.04, .1, abs(ac))) * step(.3, h31(dot(ce, vec2(7.1, 157.3))).z); float m = (1. - smoothstep(.85, .99, r)); float arcn = texture(tFxN, vec2(an / TAU * 3. + floor(uTime * 11.) * .37, .5 + seed)).r - .5; float arc = ln(d - R * (.9 + arcn * .14), .02, px) * step(.35, texture(tFxN, vec2(an / TAU * 2. + floor(uTime * 9.) * .21, .1)).g); float env = al * smoothstep(0., .08, k) * (1. - smoothstep(.9, 1., k)); o = vec4(vec3(.05, .055, .07) * lit * fil * m, fil * m * .85) * env; o.rgb += C1 * arc * 3.2 * env; }
  else if (ty == ${D.SPORE}) { // mould: velvety colonies with pale growing rims
    float e = r + (nz.r - .5) * .4, m = texture(tFxN, P.xz * .24 + seed).r + (nf.r - .5) * .3 + (nf.a - .5) * .06, th = mix(.8, .47, smoothstep(0., .16, k)), g = smoothstep(th, th + .035, m), rim = g * (1. - smoothstep(th + .02, th + .13, m)), heart = smoothstep(th + .1, th + .3, m);
    float film = 1. - smoothstep(.6, .98, e), env = al * smoothstep(0., .08, k) * (1. - smoothstep(.85, 1., k)), grain = texture(tFxN, P.xz * 2.3).a; vec3 c = mix(C1, C2 * 1.15, rim); c = mix(c, C1 * .45, heart * .7); c = mix(c, vec3(.86, .88, .74), step(.86, grain) * g * .55); c *= .8 + .4 * grain; float a = film * clamp(.3 + .15 * nf.g + g * .6, 0., .93) * env; o = vec4(c * lit * a, a); }
  else if (ty == ${D.TARGET}) { // archery-butt rings, chalked on the ground
    float w = .05; float a = max(ln(d - R + .15, w, px), max(ln(d - R * .62, .03, px) * .5, ln(d - R * .24, .03, px) * .5)); float tk = ln(q.x, .04, px) + ln(q.y, .04, px); a = max(a, min(tk, 1.) * step(R - .75, d) * step(d, R + .1)); a *= .6 + .6 * nf.r; float env = al * smoothstep(0., .05, k) * (1. - smoothstep(.85, 1., k)); a = a * env; o = vec4(C1 * (lit * .85 + .15) * a, a); }
  else if (ty == ${D.DUST}) { float sw = texture(tFxN, vec2(an / TAU * 2. + d * .09 - uTime * .12, d * .14 - uTime * .05)).r; float a = smoothstep(.35, .75, sw) * (1. - smoothstep(.6, 1., r)) * smoothstep(.08, .4, r) * .55 * al * smoothstep(0., .08, k) * (1. - smoothstep(.88, 1., k)); o = vec4(C1 * lit * a, a); }
  else if (ty == ${D.PING}) { float b = fract(age * .8), a = ln(d - R * (1. - pow(1. - b, 2.)), .06, px) * (1. - b) + ln(d - .5, .05, px); a *= al * (1. - smoothstep(.85, 1., k)); o = vec4(C1 * (lit * .5 + .7) * a, a); }
  else if (ty == ${D.POOL}) { float f = max(0., 1. - r); f *= f; o = vec4((texture(tOpaque, gl_FragCoord.xy / uResolution).rgb + .01) * C1 * v4.w * 3. * f * al * (1. - k) * (1. - k), 0.); }
  else if (ty == ${D.LINE}) { // shock along local +z: q.y in [-hz, hz]
    float u = (q.y + v1.z) / (2. * v1.z), w = abs(q.x) / v1.x, fr = 1. - pow(1. - min(k * 2.2, 1.), 2.); float gouge = (1. - smoothstep(.05, .2 + .12 * nf.r, w)) * step(u, fr); float vx = w - .8 * clamp((fr - u) * 3., 0., 1.); float vee = exp(-vx * vx / .02) * step(u, fr) * smoothstep(fr - .45, fr, u) * smoothstep(.3, .7, texture(tFxN, P.xz * .8).r + .1); float a = max(gouge * .75, vee * .6) * al * (1. - smoothstep(.35, 1., k)) * smoothstep(0., .04, u); vec3 c = mix(C1 * .3, C1 * 1.2, vee); o = vec4(c * lit * a, a); }
  else if (ty == ${D.RIPPLE}) { // sound: three fronts that make the grit on the ground jump (p > 0.2: three soft waves of light)
    float a = 0., g1 = texture(tFxN, P.xz * 2.7 + seed).r * .6 + texture(tFxN, P.xz * .9 - seed).r * .4, lum = step(.2, v4.w); for (int i = 0; i < 3; i++) { float kk = clamp(k * 1.5 - float(i) * .17, 0., 1.), rr = R * (1. - pow(1. - kk, 1.8)), w = mix(.1 + .2 * kk, .22 + .3 * kk, lum), x = d - rr; a += (exp(-x * x / (w * w)) * mix(smoothstep(.4, .62, g1 - .08 * kk) * .9, 1., lum) + smoothstep(-1.2, 0., x) * step(x, 0.) * .15) * (1. - kk) * step(.001, kk); } a = min(a, 1.) * al;
    vec3 bg = texture(tOpaque, gl_FragCoord.xy / uResolution).rgb; o = lum > .5 ? vec4((bg + .012) * mix(C1, vec3(1., .95, .82), .5) * a * 1.5 * smoothstep(1., .88, r), 0.) : vec4(C1 * lit * a, a * .9); }
  else if (ty == ${D.ACTIVE}) { float ed = R - .28 - d; float a = (ln(ed, .09, px) + smoothstep(1.6, 0., ed) * step(0., ed) * .25) * al * (1. - smoothstep(.8, 1., k)); o = vec4(C1 * (lit * .6 + .5) * a, a); }
  else if (ty == ${D.QUILT}) { float sg = floor(an / TAU * 10.); float e = smoothstep(0., .5, k) * R, ed = d - e; float st = ln(ed + .1, .03, px) * step(.35, fract(an * R / .35)), band = smoothstep(-.8, -.1, ed) * step(ed, 0.); vec2 wv = abs(fract(vec2(an * R, d) * 3.2) - .5); float cloth = .78 + .5 * smoothstep(.12, .5, mod(floor(an * R * 3.2) + floor(d * 3.2), 2.) < 1. ? wv.x : wv.y); vec3 c = (mod(sg, 2.) < 1. ? C1 : C2) * cloth; float a = (band * (.3 + .35 * smoothstep(.25, .6, nf.r + band * .3)) + st) * al * (1. - smoothstep(.5, 1., k)); o = vec4(mix(c, vec3(1.), st) * lit * a, a); }
  else { float a = ln(r - .8, .02, px / R) * al * (1. - k); o = vec4(C1 * a, a); }
  gl_FragColor = o * fit;
}`;

const ST = 32, CAP = 224;
export interface DecalOpts { rot?: number; color2?: THREE.Color; p?: number; seed?: number; alpha?: number; hz?: number; delay?: number }
interface Live { type: number; x: number; y: number; z: number; r: number; hz: number; rot: number; c: THREE.Color; c2: THREE.Color; p: number; seed: number; alpha: number; t: number; dur: number; seg: Float32Array | null }
const WHITE = new THREE.Color(1, 1, 1);

export class Decals {
  readonly mesh: THREE.Mesh; private buf = new Float32Array(CAP * ST); private ib: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry; private n = 0; private live: Live[] = []; private pool: Live[] = [];
  constructor(scene: THREE.Scene, private ground: Ground) {
    const box = new THREE.BoxGeometry(1, 1, 1); this.geo = new THREE.InstancedBufferGeometry(); this.geo.setIndex(box.index); this.geo.setAttribute('position', box.attributes.position);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 8; i++) this.geo.setAttribute('d' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthTest: false, name: 'fx-decals' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  /** a decal that lives for `dur` seconds */
  add(type: number, x: number, z: number, r: number, color: THREE.Color, dur: number, o: DecalOpts = {}): Live {
    const l = this.pool.pop() ?? ({} as Live); l.type = type; l.x = x; l.y = this.ground.y(x, z); l.z = z; l.r = r; l.hz = o.hz ?? r; l.rot = o.rot ?? 0; l.c = color; l.c2 = o.color2 ?? WHITE; l.p = o.p ?? 0; l.seed = o.seed ?? Math.random(); l.alpha = o.alpha ?? 1; l.t = -(o.delay ?? 0); l.dur = dur; l.seg = null;
    if (this.live.length > 150) this.pool.push(this.live.shift()!); this.live.push(l); return l;
  }
  /** stretch of road between two path samples (part of a longer band [0..total], half width hw) */
  band(x0: number, z0: number, tx0: number, tz0: number, x1: number, z1: number, tx1: number, tz1: number, s0: number, s1: number, hw: number, total: number, color: THREE.Color, dur: number): void {
    const l = this.add(D.WARNBAND, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + hw + 0.4, color, dur); l.seg = l.seg ?? new Float32Array(12); l.seg.set([x0, z0, x1, z1, tx0, tz0, tx1, tz1, s0, s1, hw, total]); l.seed = 0.37;
  }
  /** draw for this frame only (zones, telegraphs driven by the sim). k = progress 0..1 */
  push(type: number, x: number, y: number, z: number, r: number, hz: number, rot: number, c: THREE.Color, alpha: number, k: number, age: number, seed: number, c2: THREE.Color = WHITE, p = 0, seg: Float32Array | null = null): void {
    if (this.n >= CAP) return; const b = this.buf, o = this.n++ * ST;
    b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = type; b[o + 4] = r; b[o + 5] = Math.min(6, 1.6 + r * 0.35); b[o + 6] = hz; b[o + 7] = rot; b[o + 8] = c.r; b[o + 9] = c.g; b[o + 10] = c.b; b[o + 11] = alpha; b[o + 12] = k; b[o + 13] = age; b[o + 14] = seed; b[o + 15] = 0; b[o + 16] = c2.r; b[o + 17] = c2.g; b[o + 18] = c2.b; b[o + 19] = p;
    if (seg) b.set(seg, o + 20);
  }
  flush(dt: number): void {
    let w = 0; for (const l of this.live) { l.t += dt; if (l.t >= l.dur) { this.pool.push(l); continue; } this.live[w++] = l; if (l.t >= 0) this.push(l.type, l.x, l.y, l.z, l.r, l.hz, l.rot, l.c, l.alpha, l.t / l.dur, l.t, l.seed, l.c2, l.p, l.seg); } this.live.length = w;
    const n = this.n; this.n = 0; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; }
  }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
