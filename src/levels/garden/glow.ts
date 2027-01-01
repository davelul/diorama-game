/**
 * Everything in this garden that carries its own light, in two shaders and no more:
 *   lit(...)     what one can touch: the moon, the paper of the round window, the lanterns that fly, the lotus of crystal, the dragon of folded paper
 *   light(...)   what is only light: the moon in the pond, the koi, the spark that runs from lantern to lantern, the signs in the stone, the fireflies
 * A thing says with `uMode` which of them it is. Same source and same switches, so the renderer makes one program of each.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { HANG_FRAG, hangUniforms } from '@/kit/island';
import { FACE } from './face';
import { WATER_Y } from './land';

/** how long a flight of lanterns lasts · the dragon: how far out it flies, how deep, seconds for a round · how long a koi is in the air */
export const LIFE = 13, FLY = { r: 38.6, y: -9.5, sway: 1.0, lap: 128 }, AIR = 1.25;
export const enum Lit { Window = 1, Lantern = 2, Moon = 3, Lotus = 4, Dragon = 5 }
export const enum Light { Pool = 1, Koi = 2, Kindle = 3, Rune = 4, Fly = 5 }
type Uniforms = Record<string, THREE.IUniform>;
const num = (v: number): THREE.IUniform => ({ value: v });

const LIT_VERT = /* glsl */`uniform int uMode; uniform float uAge, uTime, uOpen; uniform vec4 uWind; attribute vec4 aT, aX; attribute vec3 aShut, aC; attribute vec2 aK; varying vec3 vN, vW, vL, vC; varying vec3 vK;
  vec3 way(float l){ float a = uTime*${(-6.28319 / FLY.lap).toFixed(5)} - l/${FLY.r.toFixed(1)} + 2.1, r = ${FLY.r.toFixed(1)} + ${FLY.sway.toFixed(1)}*sin(a*3.); return vec3(sin(a)*r, ${FLY.y.toFixed(1)} + 3.2*sin(a*2. + .6) + .62*sin(l*.95 - uTime*1.25)*smoothstep(3.4, -3.5, l)*1.1, cos(a)*r); }
  void main(){ vL = position; vN = mat3(modelMatrix)*normal; vC = aC; vK = vec3(0., 1., 0.); vec3 w;
    if (uMode == ${Lit.Lantern}) { float a = uAge - aX.x, on = smoothstep(0., .5, a)*(1. - smoothstep(${(LIFE - 3).toFixed(1)}, ${LIFE.toFixed(1)}, uAge)), up = max(a - .35, 0.), h = (.62*up + .055*up*up)*aX.y; vec3 p = position*aX.z*on; p.x += p.y*.12*sin(uTime*1.1 + aX.w); float c = cos(aX.w + up*.2), k = sin(aX.w + up*.2); p.xz = mat2(c, -k, k, c)*p.xz; w = aT.xyz + p + vec3(uWind.x*up*.32 + .35*sin(up*.6 + aX.w)*min(up, 1.5), h, uWind.y*up*.32 + .3*cos(up*.5 + aX.w*2.)*min(up, 1.5)); vK = vec3(fract(aX.w*3.1), on*smoothstep(0., 1.2, a), 0.); }
    else if (uMode == ${Lit.Lotus}) { float o = clamp(uOpen*1.7 - aK.y, 0., 1.); o = o*o*(3. - 2.*o); w = mix(aShut, position, aK.x < .5 ? o*(.97 + .03*sin(uTime*.8 + aK.y*9.)) : 0.); w.y += .022*sin(uTime*.9 + aK.y*7.); vK = vec3(aK.x, o, 0.); }
    else if (uMode == ${Lit.Dragon}) { float l = position.x; vec3 c = way(l), f = normalize(way(l + .12) - way(l - .12)), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); float flap = sin(uTime*2.1 - l*.5); vec3 p = position; p.y += abs(aK.x)*(.55*flap + .12)*max(0., abs(p.z) - .3); p.z *= 1. - .10*abs(aK.x)*abs(flap); w = c + r*p.z + u*p.y; }
    else w = (modelMatrix*vec4(position, 1.)).xyz;
    vW = w; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`;
const LIT_FRAG = /* glsl */`${HANG_FRAG} uniform int uMode; uniform float uHp, uHit, uMoonLit, uNear, uStruck; uniform sampler2D tNz; varying vec3 vN, vW, vL, vC; varying vec3 vK; ${FACE}
  /** the paper of the round window: a warm room, frames in three flat tones, brightest where the star stands in front of it. Dims when the Hearth does */
  vec3 window_(){ float l = length(vL.xy - vec2(0., .08)), jit = exp(-uHit*3.), hp = mix(.45, 1., uHp); vec3 c = mix(vec3(1., .52, .22), vec3(1., .66, .34), cut(l - .66)); c = mix(c, vec3(1., .80, .50), cut(l - .40)); return c*mix(.95, 1.22, uNight)*hp*(1. + .5*jit); }
  /** lanterns that fly are little moons: pale gold or rose, never the orange of anything that means harm */
  vec3 lantern_(){ float y = (vL.y + .23)/.54, rib = 1. - .20*step(.88, abs(fract(atan(vL.x, vL.z)*.955 + .5) - .5)*2.); vec3 hue = vK.x > .55 ? vec3(1., .63, .79) : vec3(1., .87, .55), c = mix(hue*1.25, hue*vec3(.86, .66, .80), cut(.42 - y)); c = mix(c, mix(hue, vec3(1.), .55)*1.55, cut(abs(y - .16) - .13)); return c*rib*vK.y*mix(.8, 1.05, uNight); }
  /** by day a white moon the sky shines through, lit from above; at night it burns by itself, a shade darker along the lower limb. The face is drawn on the disc one sees, so it always sleeps toward you */
  vec3 moon_(vec3 V){ vec3 N = normalize(vN), X = normalize(cross(vec3(0., 1., 0.), V)), Y = cross(V, X); vec2 p = vec2(dot(N, X), dot(N, Y)); vec3 f = moonFace(p, tNz), sky = pkAir(-V); float up = cut(-(p.y*.8 + p.x*.25 + .32)), low = cut(dot(p - vec2(-.20, .26), p - vec2(-.20, .26)) - 1.05); vec3 day = mix(sky, mix(vec3(1.), f, .55)*mix(vec3(.80, .86, 1.0), vec3(1.10), up), .84); return mix(day, f*mix(vec3(.92, .80, .78), vec3(1.34, 1.24, 1.02), low)*(1. + .22*uNear), uMoonLit); }
  void main(){ vec3 V = normalize(uCamPos - vW), c; if (uMode == ${Lit.Lantern} && vK.y < .01) discard;
    if (uMode == ${Lit.Window}) c = window_(); else if (uMode == ${Lit.Lantern}) c = lantern_(); else if (uMode == ${Lit.Moon}) c = moon_(V);
    else { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, V) < 0.) n = -n; float lit; c = hangPaint(vC, n, vW, 1., lit); if (uMode == ${Lit.Dragon}) c += vC*mix(.05, .55, uNight); else if (vK.x < 1.5) { float e = vK.x > .5 ? vK.y*1.5 : .25 + .75*vK.y; c += vC*e*mix(.10, .62, uNight)*(1. + .8*uStruck); c += vec3(.75, .88, 1.)*pow(1. - abs(dot(n, V)), 3.)*.35; } c = hangFar(c, vW); }
    gl_FragColor = vec4(c, 1.); }`;
export function lit(mode: Lit, own: Uniforms = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: 'garden-lit', side: THREE.DoubleSide, uniforms: hangUniforms({ uMode: num(mode), uAge: num(0), uOpen: num(0), uHp: num(1), uHit: num(9), uMoonLit: num(0), uNear: num(0), uStruck: num(0), uTime: U.uTime, uWind: U.uWind, tNz: U.tNoise, ...own }), vertexShader: LIT_VERT, fragmentShader: LIT_FRAG });
}

const LIGHT_VERT = /* glsl */`uniform int uMode; uniform float uT, uWy, uTime; uniform vec3 uCamPos; uniform sampler2D tWater, tRipA, tRipB, tFoamF; uniform vec2 uTile, uRip; uniform vec4 uCausticsRect; attribute vec4 aA; attribute vec3 aB; varying vec3 vW; varying vec4 vQ;
  vec3 arc(float q){ return vec3(aA.x + sin(aA.z)*aA.w*q, ${WATER_Y.toFixed(2)} - .12 + 4.*(aB.x + .12)*q*(1. - q), aA.y + cos(aA.z)*aA.w*q); }
  void main(){ vQ = vec4(0.); vec3 p = (modelMatrix*vec4(position, 1.)).xyz; float near = 1.;
    // exactly as high as the water itself, ripples, foam and all (HEIGHT in render/water), or every splash cuts a hole in the moon
    if (uMode == ${Light.Pool}) { vec2 t = (p.xz - uCausticsRect.xy)/uCausticsRect.zw; vec4 w = textureLod(tWater, t, 0.); float k = uRip.x*mix(.35, 1., smoothstep(.03, .8, w.g)), h = w.r + (textureLod(tRipA, p.xz/uTile.x, 0.).x + .35*textureLod(tRipB, mat2(.8, .6, -.6, .8)*p.xz/uTile.y, 0.).x)*k + .05*min(textureLod(tFoamF, t, 0.).r, 1.); p.y = abs(h - uWy) < 1. ? h : uWy; near = .9989; }
    // a koi seen from any side: shoulders a third of the way back, a narrow wrist, a tail like a fan; behind it a thread of light
    else if (uMode == ${Light.Koi}) { float s = position.x, a = position.y, q = mod(uT + aB.z, aB.y)/${AIR.toFixed(2)}*1.45 - s*.26, b = min(s, 1.); vec3 c = arc(q), t = normalize(arc(q + .01) - c), d = normalize(vec3(cos(aA.z), 0., -sin(aA.z))), n = cross(t, d); float w = .115*pow(sin(3.1416*pow(b, .62)), .8)*(1. - .55*b) + .012, h = w*1.12, fan = smoothstep(.80, 1., b)*(1. - smoothstep(1., 1.12, s)); h += fan*.15; w = mix(w, .012, fan); if (s > 1.) { float k = (s - 1.)/2.6; w = h = .055*(1. - k); } float wag = .10*sin(uT*17. - s*4.5)*s*step(s, 1.05); p = c + d*(cos(a)*w + wag) + n*sin(a)*h; vQ = vec4(s, sin(a), smoothstep(-.02, .06, q)*smoothstep(1.02, .94, q), fan); }
    // out in front of its own lantern, or the lawn cuts it in half
    else if (uMode == ${Light.Kindle}) { float age = uT - aB.x, k = smoothstep(0., .22, age), pop = exp(-max(0., age)*2.4), s = aA.w*k*(1. + 1.1*pop); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); p = aA.xyz + (X*position.x + Y*position.y)*s + normalize(uCamPos - aA.xyz)*(.5 + 1.6*s); vQ = vec4(position.xy, k, pop); }
    // they wander round a place of their own and blink, each in its own time
    else if (uMode == ${Light.Fly}) { vec3 c = aA.xyz + vec3(sin(uTime*(.17 + aB.x*.2) + aB.y*6.28)*1.5 + sin(uTime*.53 + aB.z*6.28)*.5, .35*sin(uTime*(.25 + aB.y*.35) + aB.x*40.), cos(uTime*(.15 + aB.y*.2) + aB.x*6.28)*1.5 + sin(uTime*.47 + aB.x*9.)*.5); float bl = fract(uTime/mix(2.6, 5.2, aB.z) + aB.x), b = smoothstep(0., .07, bl)*(1. - smoothstep(.16, .48, bl)), s = aA.w*(.35 + .65*b)*step(.01, b); p = c + (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*position.y)*s; vQ = vec4(position.xy, b, aB.y); }
    else vQ = vec4(aB.x, 0., 0., 0.);
    vW = p; vec4 v = viewMatrix*vec4(p, 1.); v.xyz *= near; gl_Position = projectionMatrix*v; }`;
const LIGHT_FRAG = /* glsl */`uniform int uMode; uniform sampler2D tWater, tNz; uniform vec4 uCausticsRect, uMoon, uBr; uniform vec3 uC, uCamPos; uniform float uGain, uTime, uBy, uOn, uT, uFill; varying vec3 vW; varying vec4 vQ; ${FACE}
  float H(vec2 p){ return textureLod(tWater, (p - uCausticsRect.xy)/uCausticsRect.zw, 0.).r; }
  /** The moon in the pond: worked out from where you stand and how the water lies, and the water here lies nearly still. Round, with its face to be read; the ripples only cut a few thin slits straight across it, longer toward the foot and never through an eye. It looks at you the right way up, which no mirror would do, and nobody has ever minded */
  vec4 pool(){ vec2 p = vW.xz; vec4 w0 = texture(tWater, (p - uCausticsRect.xy)/uCausticsRect.zw); if (w0.g < .02) return vec4(0.); const float e = .3; vec2 s = vec2(H(p + vec2(e, 0.)) - H(p - vec2(e, 0.)), H(p + vec2(0., e)) - H(p - vec2(0., e)))/(2.*e); float t = uTime; vec4 a = texture(tNz, p*.05 + t*vec2(.006, .004)); s = s*.030/(1. + 8.*length(s)) + (a.rg - .5)*.008;
    vec3 N = normalize(vec3(-s.x, 1., -s.y)), V = normalize(vW - uCamPos), R = reflect(V, N); if (R.y < .02) return vec4(0.); vec3 d = uMoon.xyz - vW; float L = length(d); d /= L; vec3 X = normalize(cross(d, vec3(0., 1., 0.))), Y = cross(X, d); float k = dot(R, d); if (k < .2) return vec4(0.); vec2 q = vec2(dot(R, X), dot(R, Y))/k*L/uMoon.w; float r = length(q), aa = max(fwidth(r), .004), disc = smoothstep(1. + aa, 1. - aa, r), halo = .10*smoothstep(1.34 + aa, 1.34 - aa, r) + .055*smoothstep(1.85 + aa, 1.85 - aa, r), slit = 0., ay = max(fwidth(q.y), .003);
    for (int i = 0; i < 4; i++) { float f = float(i), y = (i == 0 ? -.60 : .24 + .215*f) + .012*sin(t*.5 + f*2.), c = .34*sin(t*.16 + f*2.2), l = .34 + .11*f, w = (.016 + .007*f)*(1. - (q.x - c)*(q.x - c)/(l*l)); slit = max(slit, smoothstep(w + ay, w - ay, abs(q.y - y))*step(0., w)); }
    // the bridge stands in front of it from some places; its edge is as soft as water makes it
    float tb = (uBr.y - vW.z)/R.z, hide = 0.; if (tb > 0.) { vec2 h = vec2(vW.x + R.x*tb - uBr.x, vW.y + R.y*tb); float dk = uBy + uBr.w*max(0., 1. - (h.x*h.x)/(uBr.z*uBr.z)); hide = smoothstep(dk - .85, dk - .35, h.y)*smoothstep(dk + .45, dk - .05, h.y)*smoothstep(uBr.z, uBr.z - .6, abs(h.x)); }
    float on = min(uGain, 1.)*smoothstep(.02, .2, w0.g)*(1. - .82*hide), al = disc*(1. - .78*slit)*.90*on; return vec4(moonFace(clamp(vec2(q.x, -q.y), -1., 1.), tNz)*vec3(1.02, .98, .90)*mix(.92, 1.15, clamp(uGain - 1., 0., 1.)*3.)*al + vec3(.62, .74, 1.)*halo*(1. - disc)*on, al); }
  vec4 koi(){ float s = vQ.x, k = vQ.z*uOn; vec3 hot = vec3(1., .97, .84), gold = vec3(1., .66, .26), rose = vec3(1., .48, .62); float spot = smoothstep(.1, -.1, sin(s*15. + 1.)*.6 + vQ.y*-.5 - .1); vec3 c = mix(hot*1.5, mix(gold, rose, .25)*1.5, spot); c = mix(c, gold*1.25, vQ.w); float body = smoothstep(1.06, .98, s), tail = (1. - body)*pow(max(0., 1. - (s - 1.)/2.6), 1.6); return vec4((c*body + gold*tail*.8)*k, body*k*.9); }
  vec4 kindle(){ float r = length(vQ.xy); if (r > 1.) return vec4(0.); float f = 1. - r; vec2 q = abs(vQ.xy); float star = smoothstep(.10, .0, q.x*q.y*9. + .10*r)*f, hoop = smoothstep(.05, .0, abs(r - (1. - vQ.w)*.9))*vQ.w, g = f*f*(.38 + .22*smoothstep(.52, .56, f)) + star*(.35 + .9*vQ.w) + hoop*.7; return vec4(mix(vec3(1., .70, .36), vec3(1., .94, .78), f*f)*g*uOn*(.94 + .06*sin(uTime*5.)), 0.); }
  vec4 rune(){ float lit = step(vQ.x, uFill + .001), k = lit*(.55 + .45*uOn*(.82 + .18*sin(uT*2.2 - vQ.x*12.566))); return vec4(mix(vec3(.20, .22, .46), mix(uC, vec3(1.), .30)*(1.1 + 1.5*uOn), k), 1.); }
  vec4 fly(){ float r = length(vQ.xy), f = max(fwidth(r), .001); if (r > 1.) return vec4(0.); float core = clamp((.36 - r)/f + .5, 0., 1.), hoop = clamp((.97 - r)/f + .5, 0., 1.); vec3 c = mix(vec3(.80, 1., .42), vec3(1., .86, .44), step(.5, vQ.w)); return vec4(mix(c, vec3(1., 1., .86), core*.75)*max(core*1.5, hoop*.22)*vQ.z*uOn, core*.6*vQ.z*uOn); }
  void main(){ vec4 c = uMode == ${Light.Pool} ? pool() : uMode == ${Light.Fly} ? fly() : uMode == ${Light.Koi} ? koi() : uMode == ${Light.Kindle} ? kindle() : rune(); if (c.r + c.g + c.b + c.a < .004) discard; gl_FragColor = c; }`;
/** premultiplied: alpha 0 only adds, alpha 1 covers */
export function light(mode: Light, own: Uniforms = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: 'garden-light', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uMode: num(mode), uT: num(0), uOn: num(0), uFill: num(1), uGain: num(0), uBy: num(0), uC: { value: new THREE.Color() }, uMoon: { value: new THREE.Vector4(0, 9, 0, 1) }, uBr: { value: new THREE.Vector4() }, uWy: U.uWaterY, uTime: U.uTime, uCamPos: U.uCamPos, uCausticsRect: U.uCausticsRect, tWater: U.tWater, tNz: U.tNoise, ...own }, vertexShader: LIGHT_VERT, fragmentShader: LIGHT_FRAG });
}
/** three builds a shader of its own for a shape without normals, so every shape here has some */
export function even<G extends THREE.BufferGeometry>(g: G): G { if (!g.attributes.normal) g.setAttribute('normal', g.attributes.position); return g; }
/** hung in the picture's second pass, seen by nobody who measures the scene */
export function asLight(m: THREE.Mesh, name: string, order = 0): THREE.Mesh { even(m.geometry); m.name = name; m.layers.set(LAYER.FX); m.renderOrder = order; m.frustumCulled = false; m.userData.noFit = m.userData.noContact = true; return m; }
