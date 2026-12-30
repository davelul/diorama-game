/**
 * Everything small that is drawn: smoke balls, flames, hit stars, slashes, streaks, speed lines, and the little pictures of the sheet.
 * One instanced draw call. Motion is a closed formula on the GPU (drag, gravity, wind, bounce, settling), so spawning writes 28 floats and nothing is touched afterwards.
 * Places move smoothly at any refresh rate; *shapes* change on twos, twelve drawings a second. Two rings in one buffer: matter first, light on top.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX, FX_FRAG, FX_PARS, PREMUL, col, fxUniforms, rnd } from './common';
import { FLAKE_COLS, FLAKE_ROWS } from './atlas';

export const M = {
  /** ball of cel smoke: scalloped, lit side and shade side, falls apart into small balls */ SMOKE: 0,
  /** cut-out from the sheet, tumbling in space */ CARD: 1,
  /** hard tapered streak along its flight */ SPARK: 2,
  /** crisp point of light with a flat ring of glow */ GLOW: 3,
  /** licking flame in three tones */ FLAME: 4,
  /** picture from the sheet, facing the viewer */ SPRITE: 5,
  /** star of a blow: `n` points, longer toward where the blow goes */ STAR: 6,
  /** crescent of a blade, sweeping round its direction */ SLASH: 7,
  /** speed lines running out of a point */ RAYS: 8,
  /** hard ring facing the viewer */ RING: 9,
} as const;
/** what happens at the ground */
export const G = { NONE: 0, SLIDE: 1, BOUNCE: 2, LIE: 3 } as const;

/** A material + motion recipe. Ranges are [min,max]. Everything is in world units and seconds. */
export interface SpriteDef {
  mode: number;
  /** frames to pick from: FL.* (cards and sprites) */
  frames?: readonly number[];
  /** the frames follow each other in the sheet and are drawings of one sequence, played over the life */
  play?: boolean;
  life: readonly [number, number];
  size: readonly [number, number];
  /** end size / start size */
  grow?: number;
  gravity?: number; drag?: number;
  color?: string; color2?: string;
  opacity?: number;
  /** 0 = matter, lit by the scene; else light: 1 = exactly the colour written down. SMOKE: how long it starts as a ball of fire (share of its life) */
  glow?: number;
  wind?: number; turb?: number; spin?: number;
  ground?: number;
  /** SPARK: seconds of flight the streak covers. CARD, SPRITE, FLAME: width / height */
  stretch?: number;
  /** shape changes on every frame instead of on twos: for things that hang about */
  ones?: boolean;
  /** STAR, RAYS, RING: [points or lines, inner radius (RING: thickness) 0..1, how much the direction shows 0..1, seconds the first drawing is held]. SLASH: [half angle, thickness, 0, hold] */
  form?: readonly [number, number, number, number];
}

const STRIDE = 28;
const VERT = /* glsl */`
attribute vec4 a0, a1, a2, a3, a4, a5, a6;
uniform vec2 uResolution;
varying vec2 vUv; flat varying vec4 vC, vC2, vK, vL, vX; varying float vPx;
${FX_PARS}
vec3 axisRot(vec3 v, vec3 k, float a){ float s = sin(a), c = cos(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
void main(){
  float age = uFx - a0.w, life = a1.w, k = age / life;
  if (age < 0. || k >= 1.) { gl_Position = vec4(3., 3., 3., 1.); return; }
  float mode = floor(a5.x + .01), seed = a5.z; bool ones = fract(a5.x) > .1;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), F = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec2 c = position.xy; vUv = c; vC = a3; vC2 = a4; vL = vec4(0.); vX = vec4(0.); vPx = 1.;
  if (mode > 5.5) { // ---------- drawn blows: a1 = direction, a2.zw + a6.x = form, a6.y = hold
    float L = max(life - a6.y, .01), t = max(age - a6.y, 0.), kq = ones ? t / L : min((twos(t) + .5) / max(L * 12., 1.), .999);
    if (age < a6.y) kq = .02;                                              // the first drawing stands still for a moment
    vec3 d = (viewMatrix * vec4(a1.xyz, 0.)).xyz; float dl = length(d), l2 = length(d.xy); vec2 ax = l2 > .02 * dl && dl > 1e-3 ? d.xy / l2 : vec2(cos(seed * TAU), sin(seed * TAU)); float fore = dl > 1e-3 ? l2 / dl : 0.;
    float size = mix(a2.x, a2.y, 1. - (1. - kq) * (1. - kq)); vec4 vp = viewMatrix * vec4(a0.xyz, 1.);
    float px = -2. * vp.z / (projectionMatrix[1][1] * uResolution.y); size = max(size, px * 4.);
    vp.xy += (ax * c.x + vec2(-ax.y, ax.x) * c.y) * size; vp.z += min(size * .6, 1.2);
    vK = vec4(kq, mode, seed, a5.w); vX = vec4(a2.z, a2.w, a6.x * fore, 0.); gl_Position = projectionMatrix * vp; return;
  }
  float g = a2.z, dr = a2.w; int gm = int(a6.w + .5);
  float ex = exp(-dr * age), e = dr > .001 ? (1. - ex) / dr : age;
  vec3 p = a0.xyz + a1.xyz * e, v = a1.xyz * ex;
  if (gm == 2) { // ballistic with real bounces on the terrain (no vertical drag)
    float g0 = groundY(p.xz) + a2.x * .5, h = max(a0.y - g0, 0.), vy = a1.y, disc = sqrt(max(vy * vy + 2. * g * h, 0.)), t1 = (vy + disc) / max(g, .01), tt = age;
    if (tt < t1) { p.y = a0.y + vy * tt - .5 * g * tt * tt; v.y = vy - g * tt; }
    else { tt -= t1; float u = disc * .42; p.y = g0; v.y = 0.; for (int i = 0; i < 3; i++) { float T = 2. * u / g; if (tt < T) { p.y = g0 + u * tt - .5 * g * tt * tt; v.y = u - g * tt; break; } tt -= T; u *= .38; } }
  } else { float dy = dr > .001 ? g / dr * (age - e) : .5 * g * age * age; p.y -= dy; v.y -= g * e; }
  vec3 r3 = h31(seed * 91.7 + 1.3);
  float drift = a6.x * (age - e * .5);
  p.xz += uWind.xy * uWind.z * drift * (1. + uWind.w * .5 * sin(uTime * .9 + p.x * .11 + p.z * .07));
  float tb = a6.y * min(age * 1.5, 1.); vec3 ph = r3 * TAU;
  p += tb * vec3(sin(age * (1.3 + r3.x) + ph.x) + .5 * sin(age * 3.1 + ph.y), .4 * sin(age * (1.7 + r3.y) + ph.z), cos(age * (1.1 + r3.z) + ph.y) + .5 * sin(age * 2.7 + ph.x)) - tb * vec3(sin(ph.x) + .5 * sin(ph.y), .4 * sin(ph.z), cos(ph.y) + .5 * sin(ph.x));
  float kq = ones ? k : min((twos(age) + .5) / max(life * 12., 1.), .999);
  float size = mix(a2.x, a2.y, mode < .5 ? 1. - pow(1. - kq, 2.6) : kq), land = 0.; vec3 gn = vec3(0., 1., 0.);
  if (gm == 1) { float gy = groundY(p.xz) + size * .42; float under = gy - p.y; if (under > -size) p.y = mix(p.y, gy, smoothstep(-size * .6, size * .2, under)); p.y = max(p.y, gy); }
  if (gm == 3) { float gy = ground3(p.xz).g + .035; land = 1. - smoothstep(0., .45, p.y - gy); p.y = max(p.y, gy); if (land > 0.) gn = groundN(p.xz); }
  vK = vec4(kq, mode, seed, 1.); vec4 vp;
  float fr = a5.y; if (fr < 0.) { float n = floor(-fr / 100.); fr = mod(-fr, 100.) + min(floor(k * n), n - 1.); }            // a film from the sheet
  float row = floor(fr / ${FLAKE_COLS}. + .001); vX.xy = vec2(fr - row * ${FLAKE_COLS}., row);
  if (mode > 1.5 && mode < 2.5) { // streak between where it was and where it is
    vec4 h = viewMatrix * vec4(p, 1.), t = viewMatrix * vec4(p - v * min(a6.z, age), 1.);
    float px = -2. * h.z / (projectionMatrix[1][1] * uResolution.y), w = max(size * (1. - k * k), px * .9);
    vec2 d = h.xy - t.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0., 1.); vK.x = k;
    vp = c.y > 0. ? h : t; vp.xy += d * c.y * w + vec2(-d.y, d.x) * c.x * w; vX.z = w / (l + 2. * w);
  } else if (mode > .5 && mode < 1.5) { // cut-out tumbling in space, lies down flat when it lands
    float s = size * smoothstep(0., .06, k) * (1. - smoothstep(.82, 1., k)), yaw = seed * TAU * 7.;
    vec3 ax = normalize(r3 - .5 + 1e-3); float an = seed * 40. + a5.w * age;
    vec3 r = axisRot(vec3(1., 0., 0.), ax, an), u = axisRot(vec3(0., 0., 1.), ax, an);
    if (land > 0.) { vec3 fr2 = normalize(cross(gn, vec3(cos(yaw), 0., sin(yaw)))), fu = cross(fr2, gn); r = normalize(mix(r, fr2, land)); u = normalize(mix(u, fu, land)); }
    vec3 n = normalize(cross(u, r)); vec4 m = viewMatrix * vec4(p, 1.); float px = -2. * m.z / (projectionMatrix[1][1] * uResolution.y); s = max(s, min(px * 1.6, s * 2.5)); vPx = s / px;
    vp = viewMatrix * vec4(p + (r * c.x * a6.z + u * c.y) * s, 1.);
    float fc = dot(n, F) > 0. ? 1. : -1.; vL.w = (dot(n, uSunDir) * fc > -.25 ? 1. : 0.) * step(.4, sunVis(p + vec3(0., .15, 0.)));
  } else { // facing the viewer
    float rs = mode > 3.5 && mode < 4.5 ? 0. : (mode < .5 ? seed * TAU : a5.w == 0. ? 0. : (seed - .5) * .9) + a5.w * age, cs = cos(rs), sn = sin(rs);
    vec3 r = R * cs + Up * sn, u = Up * cs - R * sn; float s = size;
    if (mode > 4.5) s *= smoothstep(0., .08, k) * (1. - smoothstep(.86, 1., k));
    vec3 wp = p + (r * c.x * (mode > 3.5 ? a6.z : 1.) + u * c.y) * s;
    if (mode > 3.5 && mode < 4.5) wp = p + (R * c.x * a6.z + vec3(0., 1., 0.) * (c.y + .8) * .92 + Up * (c.y + .8) * .2) * s;
    vp = viewMatrix * vec4(wp, 1.); float px = -2. * vp.z / (projectionMatrix[1][1] * uResolution.y); vPx = s / px;
    vL = vec4(dot(uSunDir, r), dot(uSunDir, u), dot(uSunDir, F), step(.4, sunVis(p + vec3(0., .25, 0.))));
    if (mode > 3.5 && mode < 4.5) vX.z = ones ? age : twos(age) / 12.;
  }
  gl_Position = projectionMatrix * vp;
}`;
const FRAG = /* glsl */`
varying vec2 vUv; flat varying vec4 vC, vC2, vK, vL, vX; varying float vPx;
uniform sampler2D tFlake;
${FX_PARS}${FX_FRAG}
const vec2 LOBE[6] = vec2[6](vec2(1., 0.), vec2(.45, .89), vec2(-.55, .83), vec2(-1., -.05), vec2(-.42, -.91), vec2(.56, -.83));
/** half width of a tongue of flame at p: round foot at y0, tip at y0 + h, bent sideways */
float tongue(vec2 p, float x0, float y0, float h, float w, float bend){ float v = clamp((p.y - y0) / h, 0., 1.); return w * 2.6 * sqrt(v) * (1. - v) - abs(p.x - x0 - bend * v * v) - 4. * abs(p.y - y0 - v * h); }
float flame(vec2 p, float t, float s, float k){
  float cut = .55 * smoothstep(.45, 1., k), sway = .3 * sin(t * 7.3 + s * 40.), thin = 1. - .75 * smoothstep(.55, 1., k); float f = tongue(p, 0., cut, 1. - cut, .5 * thin, sway);
  for (int i = 0; i < 2; i++) { float sd = i == 0 ? -1. : 1., q = fract(t * 1.7 + s * 7. + float(i) * .47); f = max(f, tongue(p, sd * (.44 - .16 * q), max(cut, .03 + .42 * q), .52 * (1. - .45 * q), .23 * (1. - .5 * q) * thin, sd * .2 + sway * .4)); }
  float q = fract(t * 1.35 + s * 3.); return max(f, tongue(p, sway * .75, .66 + .22 * q, .26 * (1. - q * .7), .11 * (1. - q), sway * .3));
}
void main(){
  float k = vK.x, mode = vK.y, seed = vK.z, a; vec3 c; vec2 p = vUv;
  if (mode < .5) { // ---------- smoke
    vec3 h1 = fract(seed * vec3(7.31, 13.17, 29.53)), h2 = fract(seed * vec3(41.93, 3.77, 17.23)); p *= 1.04;
    float rb = .52 * (1. - smoothstep(.34, .84, k)), best = rb - length(p), second = -1.; vec2 n = p / max(rb, .05);                     // a cumulus, not a flower: one big ball, a middle one, small ones tucked in between
    for (int i = 0; i < 6; i++) { float h = i < 3 ? h1[i] : h2[i - 3], big = i == 0 ? .50 : i == 2 ? .42 : i == 4 ? .36 : .20 + .12 * h, r = big * (1. - smoothstep(.36 + .34 * fract(h * 5.7), 1., k)); vec2 q = p - rot2(LOBE[i], (h - .5) * .8) * ((i == 0 || i == 2 || i == 4 ? .92 - big : .56 + .14 * h) + .10 * k); float d = r - length(q); if (d > best) { second = best; best = d; n = q / max(r, .04); } else second = max(second, d); }
    float fw = fwidth(length(p)); a = clamp(best / max(fw, 1e-5) + .5, 0., 1.); if (a < .02) discard;
    vec2 m = mix(n, p, .42); float z = sqrt(max(0., 1. - min(dot(m, m), 1.))), l = dot(m, vL.xy) + z * vL.z * .8, w = max(fw * 1.2, .004);
    float fold = 1. - smoothstep(0., .02 + fw, best - second), t;                                  // where two balls meet a line is drawn
    if (vL.w > .5) { float t2 = smoothstep(.16 - w, .16 + w, l), t1 = smoothstep(.0 - w, .0 + w, l); t = max(t2 * (1. - fold * .6), t1 * .45); c = mix(celMatter(vC2.rgb, 0.), mix(celMatter(vC2.rgb, 1.), celMatter(vC.rgb, 1.), smoothstep(.4, .9, t)), smoothstep(0., .45, t)); }
    else { t = smoothstep(-.05 - w, -.05 + w, m.y * .8 - m.x * .3); c = mix(celMatter(vC2.rgb, 0.), celMatter(vC.rgb, 0.) * 1.12, t * (1. - fold * .6)); }
    float hot = vC2.a > 0. ? 1. - k / vC2.a : 0.; if (hot > 0.) { // it begins as a ball of fire and goes out from the rim inward
      float o = clamp((best - .30 * (1. - hot)) / fw + .5, 0., 1.), core = clamp((best - .16 - .24 * (1. - hot)) / fw + .5, 0., 1.); vec3 f = mix(vec3(.80, .15, .03), vec3(1., .48, .07), step(-.15, m.y)); c = mix(c, celGlow(mix(f, vec3(1., .90, .52), core)), o); }
    a *= vC.a; gl_FragColor = vec4(c * a, a); return;
  }
  if (mode < 1.5 || mode > 4.5 && mode < 5.5) { // ---------- the sheet
    vec2 q = vec2(p.x, -p.y) * .5 + .5; vec4 t = texture(tFlake, (vX.xy + clamp(q, .012, .988)) / vec2(${FLAKE_COLS}., ${FLAKE_ROWS}.));
    if (t.a < .04) discard; vec3 m = t.rgb / t.a; a = mix(t.a, smoothstep(.3, .7, t.a), clamp(vPx * .08, 0., 1.)); vec3 al = mix(vC.rgb, vC2.rgb, m.g);
    if (vC2.a > 0.) c = celGlow(mix(mix(al * .5, al, m.r), vec3(1.), m.b * .85) * vC2.a); else c = mix(celMatter(al, smoothstep(.35, .65, m.r) * vL.w), celMatter(vec3(.98), max(vL.w, .3)), m.b * .8);
    a *= vC.a; gl_FragColor = vec4(c * a, a); return;
  }
  if (mode < 2.5) { // ---------- streak
    float y = p.y * .5 + .5, hd = max(vX.z, .02), w = y > 1. - hd ? sqrt(max(0., 1. - (y - 1. + hd) * (y - 1. + hd) / (hd * hd))) : pow(y / (1. - hd), .8), fw = fwidth(p.x) * .5, d = w - abs(p.x); a = clamp(d / max(fw, 1e-5) * .5 + .5, 0., 1.); if (a < .02) discard;
    float core = clamp((w * .55 - abs(p.x)) / max(fw, 1e-5) * .5 + .5, 0., 1.) * step(.3, y) * (1. - smoothstep(.5, .7, k)); c = mix(mix(vC.rgb, vC2.rgb, smoothstep(.25, .6, k)), mix(vC.rgb, vec3(1.), .75), core); a *= vC.a; gl_FragColor = vec4((vC2.a > 0. ? celGlow(c * vC2.a) : celMatter(c, 1.)) * a, a); return;
  }
  if (mode < 3.5) { // ---------- point of light
    float r = length(p), b = min(k * 6., 1.) * (1. - smoothstep(.6, 1., k)), core = edge(.42 * b - r), ring = edge(.95 * b - r); a = max(core, ring * .22) * vC.a; if (a < .01) discard;
    c = celGlow(mix(vC2.rgb, mix(vC.rgb, vec3(1.), edge(.24 * b - r) * .8), core) * vC2.a); gl_FragColor = vec4(c * a, a); return;
  }
  if (mode < 4.5) { // ---------- flame
    vec2 q = vec2(p.x * 1.02, p.y * .5 + .5); float t = vX.z, o = flame(q, t, seed, k); a = edge(o); if (a < .02) discard;
    float m = edge(flame(vec2(q.x / .70, (q.y - .015) / .78), t, seed, min(k * 1.15, 1.))), i = edge(flame(vec2(q.x / .40, (q.y - .03) / .50), t, seed, min(k * 1.35, 1.)));
    c = mix(mix(vC2.rgb, vC.rgb, m), mix(vC.rgb, vec3(1., .93, .62), .82), i); a *= vC.a; gl_FragColor = vec4(celGlow(c * vC2.a) * a, a); return;
  }
  float r = length(p), an = atan(p.y, p.x); if (r > 1.) discard; // ---------- drawn blows, +x = the way the blow goes
  if (mode < 6.5) { // star: straight-edged points of uneven length; opens, hollows out, only the tips are left
    float N = vX.x, cell = TAU / N, id = floor(an / cell + .5), f = an - id * cell, h = h11(mod(id, N) + seed * 57.), dir = cos(id * cell), tip = mix(.58, 1., h) * mix(1., .50 + .50 * max(dir, 0.) * max(dir, 0.) + .12 * step(dir, -.8), vX.z); tip = min(tip, .99);
    float rin = vX.y * mix(1., .8, vX.z), hf = cell * .5; vec2 A = vec2(tip, 0.), B = rin * vec2(cos(hf), sin(hf)), e = normalize(B - A), nn = vec2(e.y, -e.x); float grow = min(1., .62 + k * 1.6), cut = smoothstep(.36, 1., k) * 1.02, fw = fwidth(r) * 1.2;
    vec2 q = r * vec2(cos(f), abs(sin(f))) / grow; float d = -dot(q - A, nn) * grow, di = cut > .02 ? -dot(q / cut - A, nn) * cut : -1.; a = clamp(d / fw + .5, 0., 1.) * (1. - clamp(di / fw + .5, 0., 1.)); if (a < .02) discard;
    float rim = clamp((d - .045 - .08 * k) / fw + .5, 0., 1.), core = clamp((d - .115 - .20 * k) / fw + .5, 0., 1.); c = mix(mix(vC2.rgb, vC.rgb, rim), vec3(1.), core); a *= vC.a; gl_FragColor = vec4(celGlow(c * vC2.a) * a, a); return;
  }
  if (mode < 7.5) { // slash: the head runs ahead, the tail follows, dry bristles at the end
    float A = vX.x, sd = vK.w < 0. ? -1. : 1., u = (an * sd + A) / (2. * A), hd = min(1., .45 + k * 2.4), tl = smoothstep(.22, 1.05, k), v = (u - tl) / max(hd - tl, .001); if (v < 0. || v > 1.) discard;
    float th = vX.y * pow(max(sin(PI * pow(v, 1.7)), 0.), .8), fw = fwidth(r) * 1.2, d = min(.98 - r, r - (.98 - th)); a = clamp(d / fw + .5, 0., 1.); float bristle = h11(floor((.98 - r) * 34.) + seed * 31.); a *= step(bristle * .5, v + .06 * (1. - k)); if (a < .02) discard;
    float core = clamp((th * .30 - abs(.98 - th * .42 - r)) / fw + .5, 0., 1.); c = mix(vC2.rgb, mix(vC.rgb, vec3(1.), .8), core * (1. - smoothstep(.6, .9, k))); a *= vC.a; gl_FragColor = vec4(celGlow(c * vC2.a) * a, a); return;
  }
  if (mode < 8.5) { // speed lines
    float N = vX.x, id = floor((an / TAU + .5) * N), h = h11(id + seed * 91.), h2 = h11(id * 1.7 + seed * 13.), f = (fract((an / TAU + .5) * N) - .5) * TAU / N * r, r0 = mix(vX.y, .8, k * .8 + h * .2), r1 = mix(.62, 1., h2), w = .5 * TAU / N * (.14 + .30 * h) * mix(1., .35 + .65 * max(cos(an), 0.), vX.z), u = (r - r0) / max(r1 - r0, .01); if (u < 0. || u > 1. || h2 < .22) discard;
    a = clamp((w * (1. - u) * min(u * 9., 1.) * r - abs(f)) / (fwidth(r) * 1.2) + .5, 0., 1.) * vC.a; if (a < .02) discard; c = celGlow(vC.rgb * vC2.a); gl_FragColor = vec4(c * a, a); return;
  }
  { float th = max(.012, vX.y * (1. - k) * (1. - k)), wv = 1. + .5 * sin(an * 2. + seed * TAU), d = min(.985 - r, r - (.985 - th * wv)); a = edge(d) * step(smoothstep(.5, 1., k), h11(floor((an / TAU + .5) * 14.) + seed * 9.) + .02) * vC.a; if (a < .02) discard; c = celGlow(mix(vC2.rgb, vC.rgb, edge(d - th * .25)) * vC2.a); gl_FragColor = vec4(c * a, a); }
}`;

export class Sprites {
  readonly mesh: THREE.Mesh;
  private buf: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry;
  private nA: number; private nB: number; private hA = 0; private hB = 0;
  /** dirty span per ring, in instances */
  private dA0 = 0; private dB0 = 0;
  /** density multiplier from quality */
  k: number;
  constructor(scene: THREE.Scene, density: number) {
    this.k = density; this.nA = Math.round(2600 * Math.max(0.5, density)); this.nB = Math.round(1500 * Math.max(0.5, density)); const n = this.nA + this.nB;
    this.buf = new Float32Array(n * STRIDE); for (let i = 0; i < n; i++) this.buf[i * STRIDE + 3] = 1e9;
    this.geo = new THREE.InstancedBufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, STRIDE, 1); this.ib.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 7; i++) this.geo.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4));
    this.geo.instanceCount = n;
    const mat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, name: 'fx-sprites' });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.name = 'fx-sprites'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; this.mesh.layers.set(LAYER.FX); scene.add(this.mesh);
  }
  /** `size`, `life` scale the recipe; colours override it. `delay` seconds. For STAR, SLASH, RAYS and RING (vx, vy, vz) is the direction of the blow, not a speed. */
  emit(d: SpriteDef, x: number, y: number, z: number, vx: number, vy: number, vz: number, size = 1, c1?: THREE.Color | null, c2?: THREE.Color | null, delay = 0, life = 1): void {
    const m = d.mode, blow = m >= M.STAR, light = blow || m === M.SPARK || m === M.GLOW; let i: number;
    if (light) { i = this.nA + this.hB++; if (this.hB >= this.nB) { this.range(this.nA + this.dB0, this.nA + this.nB); this.hB = this.dB0 = 0; } }
    else { i = this.hA++; if (this.hA >= this.nA) { this.range(this.dA0, this.nA); this.hA = this.dA0 = 0; } }
    const b = this.buf, o = i * STRIDE, s = rnd(d.size[0], d.size[1]) * size, c = c1 ?? col(d.color ?? '#ffffff'), e = c2 ?? (d.color2 ? col(d.color2) : c), f = d.frames, w = blow ? d.form : undefined, turn = Math.random() < 0.5 ? -1 : 1;
    b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = FX.uFx.value + delay;
    b[o + 4] = vx; b[o + 5] = vy; b[o + 6] = vz; b[o + 7] = rnd(d.life[0], d.life[1]) * life;
    b[o + 8] = s; b[o + 9] = s * (d.grow ?? 1); b[o + 10] = w ? w[0] : d.gravity ?? 0; b[o + 11] = w ? w[1] : d.drag ?? 0;
    b[o + 12] = c.r; b[o + 13] = c.g; b[o + 14] = c.b; b[o + 15] = d.opacity ?? 1;
    b[o + 16] = e.r; b[o + 17] = e.g; b[o + 18] = e.b; b[o + 19] = d.glow ?? (blow ? 1 : 0);
    b[o + 20] = m + (d.ones ? 0.25 : 0); b[o + 21] = f ? (d.play ? -(f.length * 100 + f[0]) : f[(Math.random() * f.length) | 0]) : 0; b[o + 22] = Math.random(); b[o + 23] = blow ? d.spin ?? turn : (d.spin ?? 0) * turn * rnd(0.6, 1.3);
    b[o + 24] = w ? w[2] : d.wind ?? 0; b[o + 25] = w ? w[3] : d.turb ?? 0; b[o + 26] = d.stretch ?? (m === M.SPARK ? 0.05 : 1); b[o + 27] = d.ground ?? 0;
  }
  /** how many particles to spawn for a nominal count at this quality (stochastic rounding) */
  count(n: number): number { const v = n * this.k, f = Math.floor(v); return f + (Math.random() < v - f ? 1 : 0); }
  private range(a: number, b: number): void { if (b > a) { this.ib.addUpdateRange(a * STRIDE, (b - a) * STRIDE); this.ib.needsUpdate = true; } }
  /** upload what was spawned since the last call */
  flush(): void { this.range(this.dA0, this.hA); this.range(this.nA + this.dB0, this.nA + this.hB); this.dA0 = this.hA; this.dB0 = this.hB; }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
