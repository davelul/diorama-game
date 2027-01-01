/**
 * The paint box: one material for everything solid on a contraption. Each vertex carries its own colour and substance, so a toy of twenty materials
 * is a single draw call and all towers, plots and lamp fittings share one shader program. Light, shade and ink come from render/cel.ts;
 * here is only what a painter does before the sun is switched on: flat colours, a few confident strokes, edges picked out lighter, corners a little deeper.
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { noise2 } from '@/core/math';
import { decalTexture } from './decals';

export const K = { PAINT: 0, WOOD: 1, METAL: 2, CLOTH: 3, GLOSS: 4, GLOW: 5, HOT: 6, SNOW: 7, FLAKE: 8, FELT: 9, STONE: 10, /** cloth that takes the colour of whoever owns the tower, once it wears regalia */ FLAG: 11, /** blown glass on low quality: only its contour and a window of light */ SHELL: 12 } as const;
export interface Surf { kind: number; c: [number, number, number]; /** 0 matt … 1 a mirror-like lacquer */ gloss: number; metal: number; p: number }
export const hex = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const S = (kind: number, c: string, gloss: number, metal = 0, p = 0): Surf => ({ kind, c: hex(c), gloss, metal, p });
export const paint = (c: string, gloss = 0): Surf => S(K.PAINT, c, gloss);
export const wood = (c: string, gloss = 0): Surf => S(K.WOOD, c, gloss);
export const metal = (c: string, gloss = 0.78): Surf => S(K.METAL, c, gloss, 1);
export const cloth = (c: string, trans = 0.5): Surf => S(K.CLOTH, c, 0, 0, trans);
/** banners and pennons: their own colour, until the tower has earned its owner's */
export const flag = (s: Surf): Surf => ({ ...s, kind: K.FLAG });
export const gloss = (c: string, g = 0.72): Surf => S(K.GLOSS, c, g);
export const felt = (c: string): Surf => S(K.FELT, c, 0);
/** emissive: power 0..1 (×6), day = share still lit in daylight */
export const glow = (c: string, power = 0.4, day = 0.35): Surf => S(K.GLOW, c, power, 0, day);
/** emissive that follows the tower's heat or charge */
export const hot = (c: string, power = 0.5, idle = 0.1): Surf => S(K.HOT, c, power, 0, idle);
export const snow = (c = '#f4f8ff'): Surf => S(K.SNOW, c, 0);
export const stone = (c: string): Surf => S(K.STONE, c, 0);

/** The shared palette. Few colours, clear ones: each contraption takes two or three of them and one accent. */
export const M = {
  pine: wood('#f0c983'), birch: wood('#e9d3a4'), oak: wood('#c98a4b'), walnut: wood('#8a5433'), cork: paint('#d5a066'),
  brass: metal('#f7b03a'), gold: metal('#ffbe3d', 0.86), copper: metal('#f08a55'), silver: metal('#dfe6f2', 0.84), steel: metal('#b9c6da'), iron: metal('#5f6a85', 0.6),
  red: paint('#e5383b', 0.25), crimson: paint('#b81f3a', 0.25), orange: paint('#ff8a3d', 0.25), yellow: paint('#ffc83a', 0.25), green: paint('#3fae6a', 0.25), moss: paint('#2f7d57', 0.2), teal: paint('#1fa3a3', 0.3), sky: paint('#5fc3f0', 0.3), blue: paint('#2f6fe0', 0.3), navy: paint('#263f8f', 0.3), violet: paint('#7a55d8', 0.3), plum: paint('#6a2f7a', 0.2), pink: paint('#ff8fb0', 0.3), rose: paint('#e8567f', 0.3), cream: paint('#fff0d2', 0.2), white: paint('#fbf7ee', 0.3), black: paint('#2c2740', 0.35), grey: paint('#8d93ab', 0.1),
  lRed: gloss('#ee3140'), lBlue: gloss('#2f73ea'), lCream: gloss('#fff3dc'), lPink: gloss('#ff9db8'), lNavy: gloss('#2a3f98'), lGreen: gloss('#2fae72'), lYellow: gloss('#ffcb35'), lWhite: gloss('#ffffff', 0.8), lBlack: gloss('#312a46'),
  bulb: glow('#ffd77a', 0.42, 0.45), window: glow('#ffb84a', 0.34, 0.3), ember: glow('#ff6a24', 0.34, 0.8), snow: snow(),
};

// ------------------------------------------------------------------ brushes. R soft clouds · G broken strokes along v · B wobble · A dots
let nz: THREE.DataTexture | null = null;
export function brushTexture(): THREE.Texture {
  if (nz) return nz; const N = 128, d = new Uint8Array(N * N * 4), h = N;
  const per = (x: number, y: number, fx: number, fy: number, o: number): number => { const u = x / N, v = y / N, a = noise2(u * fx + o, v * fy + o), b = noise2((u - 1) * fx + o, v * fy + o), c = noise2(u * fx + o, (v - 1) * fy + o), e = noise2((u - 1) * fx + o, (v - 1) * fy + o); return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v; };
  const st = new Float32Array(N * N); let s = 11; const rnd = (): number => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return ((s >>> 8) & 0xffff) / 65536; };
  for (let i = 0; i < 46; i++) { const cx = rnd() * N, cy = rnd() * N, w = 2 + rnd() * 4.5, l = 14 + rnd() * 34, v = rnd() < 0.5 ? 1 : -1; for (let y = -l; y <= l; y++) for (let x = -w; x <= w; x++) { const t = Math.abs(y / l), q = w * (1 - t * t * t) * (0.8 + 0.2 * Math.sin(y * 0.4 + i)); if (Math.abs(x) > q) continue; const X = ((Math.round(cx + x + Math.sin(y * 0.05 + i) * 2) % N) + N) % N, Y = ((Math.round(cy + y) % h) + h) % h; st[Y * N + X] = v * Math.min(1, (q - Math.abs(x)) * 0.8); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, b = (v: number, k: number): number => 255 * Math.min(1, Math.max(0, 0.5 + (v - 0.5) * k)); d[i] = b(per(x, y, 4, 4, 3.3) * 0.65 + per(x, y, 9, 9, 41.7) * 0.35, 2.2); d[i + 1] = 127.5 + 127.5 * st[y * N + x]; d[i + 2] = b(per(x, y, 13, 13, 9.1), 1.8); d[i + 3] = b(per(x, y, 24, 24, 77.7), 2.6); }
  nz = new THREE.DataTexture(d, N, N); nz.wrapS = nz.wrapT = THREE.RepeatWrapping; nz.magFilter = THREE.LinearFilter; nz.minFilter = THREE.LinearMipmapLinearFilter; nz.generateMipmaps = true; nz.anisotropy = 4; nz.needsUpdate = true; return nz;
}

/** What slot 0 of the joint texture holds, twelve numbers per tower: [0] dis kind boost flash · [1] hover swirl heat charge · [2] owner's colour (0xrrggbb), regalia 0..1, lent element 0..4, hush 0..1 (see Rig.data) */
const VERT_PARS = /* glsl */`
attribute vec4 aCol; attribute vec4 aSrf; attribute vec4 aEdge; attribute vec2 aInk; attribute vec2 aFx;
varying vec4 vC; varying vec4 vS; varying vec4 vG; varying vec3 vB; varying vec2 vInk; varying vec4 vD; varying vec4 vE; flat varying vec4 vF;`;
const VERT_POS = /* glsl */`
vC = aCol; vS = aSrf; vG = aEdge*(1./4096.); vB = position; vInk = aInk; vD = vec4(0.); vE = vec4(0.); vF = vec4(0.);
#ifdef USE_SKINNING
  { mat4 D = getBoneMatrix(0.0); vD = D[0]; vE = D[1]; vF = D[2]; }
  { float ow = getBoneMatrix(skinIndex.x)[1][3]; if (ow > 0.) vF.xy = vec2(ow - 1., 1.); }   // a joint that belongs to somebody by itself (Rig.own)
  if (aFx.x < -.5) { // resting colour packed in aFx.y; how much it rests rides in the unused bottom row of the joint matrix (Rig.tag)
    float rs = getBoneMatrix(skinIndex.x)[0][3]; vec3 rc = floor(mod(vec3(aFx.y/65536., aFx.y/256., aFx.y), 256.))/255.; vC.rgb = mix(vC.rgb, rc, rs); vS.z *= 1. - rs; vS.y *= 1. - .8*rs; }
#endif
if (aSrf.x > ${K.FLAKE}. - .5 && aSrf.x < ${K.FLAKE}. + .5) {
  float R = aFx.x, sd = aFx.y, ph = vE.y; vec3 c = vG.xyz, off = transformed - c; float a0 = atan(c.z, c.x), rho = length(c.xz); vec3 q;
  if (aSrf.w < 60.) { float h = sqrt(max(.0001, R*R - rho*rho))*.94, y = mod(c.y + h - ph*(.10+.12*sd)*R, 2.*h) - h, a = a0 + ph*(.3+.4*sd); q = vec3(cos(a)*rho, y, sin(a)*rho); }
  else { float k = fract(c.y/(2.*R) + .5 + ph*(.10+.12*sd)), rr = R*(.10 + .66*pow(k,1.3))*(.75+.35*sd), a = a0 + ph*(5.2-2.8*k); q = vec3(cos(a)*rr, (k*2.-1.)*R*1.15, sin(a)*rr); }
  transformed = q + off; vG = vec4(0., 0., 7., 7.);
} else if (aFx.x > 0.) {
  float t = uTime*2.8 + aFx.y*6.283, s1 = sin(t + position.x*2.1 + position.y*1.3), s2 = sin(t*1.7 + position.z*3.1);
  transformed += normal.xyz*aFx.x*(s1*.10 + s2*.04) + vec3(uWind.x, .0, uWind.y)*aFx.x*(.05+.3*uWind.z)*(.7+.3*s2);
}`;
const FRAG_PARS = /* glsl */`
varying vec4 vC; varying vec4 vS; varying vec4 vG; varying vec3 vB; varying vec2 vInk; varying vec4 vD; varying vec4 vE; flat varying vec4 vF;
uniform sampler2D tBrush; uniform sampler2D tDecal; float twEdge = 0.; vec3 twEmis = vec3(0.); int twK = 0; bool twCloth = false;`;
const FRAG_COLOR = /* glsl */`
twK = int(vS.x + .5); twCloth = twK == ${K.CLOTH} || twK == ${K.FLAG}; vec3 c = vC.rgb*vC.rgb*(vC.rgb*.25 + .75); // sRGB → linear, near enough and cheap
float p = vS.w/255.; vec2 g = vG.xy; float px = length(vec2(length(dFdx(vB)), length(dFdy(vB))))*.7;   // size of a pixel on the thing itself
vec4 br = texture2D(tBrush, g*vec2(1.35, .55) + vB.zx*.31 + vB.y*.17);
// a few strokes of the same colour, a tone up or down
float st = br.g*2. - 1., amt = twK == ${K.WOOD} ? .13 : twK == ${K.STONE} ? .14 : twK == ${K.PAINT} ? .055 : twCloth || twK == ${K.FELT} ? .05 : .0;
if (twK == ${K.FLAG} && vF.y > .01 && vF.x > .5) { vec3 o = floor(mod(vec3(vF.x/65536., vF.x/256., vF.x), 256.))/255.; o = o*o*(o*.25 + .75); c = mix(c, o*clamp(.62 + 1.5*dot(c, vec3(.3, .56, .14)), .5, 1.15), min(vF.y, 1.)); }   // in regalia it flies the owner's colour
c *= 1. + amt*st;
if (twK == ${K.WOOD}) { // grain: long wavering lines, broken here and there
  float q = g.x*4.6 + (br.b - .5)*.55 + sin(g.y*1.9 + vB.x*3.)*.22, f = abs(fract(q) - .5), w = .085, aw = max(fwidth(q), .001); float ln = (1. - smoothstep(w - aw, w + aw, f))*smoothstep(.36, .46, br.r)*clamp(.16/aw - .35, 0., 1.); c = mix(c, c*vec3(.74, .62, .56), ln*.75);
} else if (twK == ${K.STONE}) { c *= .92 + .16*smoothstep(.46, .52, br.r); }
else if (twK == ${K.SNOW}) { c = mix(c, c*vec3(.72, .86, 1.12), smoothstep(.75, .35, vC.a)); }
else if (twK == ${K.METAL}) { // polish as a painter does it: a dark horizon with one firm edge, a light strip above it
  float h = normalize(vWNrm).y + (br.r - .5)*.10, a1 = fwidth(h) + .015; float dk = smoothstep(.20 + a1, .20 - a1, h)*smoothstep(-.62 - a1, -.62 + a1, h), li = smoothstep(.30 - a1, .30 + a1, h)*smoothstep(.52 + a1, .52 - a1, h); c = mix(c, c*c*vec3(.92, .74, .78) + c*vec3(.10, .03, .08), dk*.58); c = mix(c, c + (1. - c)*.38, li*.7); }
// corners and undersides a little deeper, toward the shade's own hue
float cav = smoothstep(.98, .30, vC.a + (br.r - .5)*.10); c *= mix(vec3(1.), vec3(.60, .55, .70), cav*.85);
// the edge: a lighter stroke along every border, never thinner than the eye can follow, gone when it would only shimmer
float d = min(vG.z - abs(vG.x), vG.w - abs(vG.y)), w = .034 + .012*(br.b - .5)*2.; twEdge = (1. - smoothstep(w - px*.6, w + px*.6, d))*clamp(w/px*1.1 - .25, 0., 1.);
if (!twCloth && twK != ${K.FLAKE}) { vec3 hi = c*(twK == ${K.METAL} ? 1.25 : 1.32) + (twK == ${K.METAL} ? .03 : .045)*vec3(1., .96, .86); c = mix(c, hi, twEdge*(1. - cav*.7)*(twK == ${K.STONE} ? .7 : 1.)); }
if (vF.y > .01 && (twK == ${K.STONE} || twK == ${K.PAINT})) c = mix(c, vec3(1., .62, .16), twEdge*(1. - cav)*vF.y*.8*smoothstep(.60, .76, dot(vC.rgb, vec3(.3, .56, .14)))*step(.5, vWNrm.y + 1.0*step(abs(vWNrm.y), .6)));   // regalia: a thread of gold along the light stones, the ledges and the rims, never on the wall between them
if (vInk.x > 0.) { vec4 ik = texture2D(tDecal, vInk); c = mix(c, ik.rgb/max(ik.a, .02), smoothstep(.02, .98, ik.a)); }
if (twK == ${K.SHELL}) { vec3 n = normalize(vNormal); float e = 1. - abs(dot(n, normalize(vViewPosition))), x = n.x; bool pane = (abs(x + .56) < .075 || abs(x + .36) < .022) && n.y > -.55 && n.y < .8; if (e < .66 && !pane) discard; c = pane ? vec3(.92, .98, 1.) : mix(c, c*c*.45, step(.82, e)); }
if (twK == ${K.GLOW}) { twEmis = c*vS.y/255.*6.*mix(p, 1., uNight)*(1. - vD.x*.9); }
else if (twK == ${K.HOT}) { float h = clamp(max(p, max(vE.z, vE.w)), 0., 1.); twEmis = c*vS.y/255.*6.*h*(1. - vD.x); c = mix(c*.55, c, h); }
else if (twK == ${K.FLAKE}) twEmis = vec3(.10, .12, .15);
diffuseColor.rgb = c;`;
const FRAG_ROUGH = /* glsl */`roughnessFactor = twK == ${K.GLOW} || twK == ${K.HOT} ? .8 : 1. - vS.y/255.*.94; metalnessFactor = vS.z/255.;`;
/** States of the whole toy, drawn over the light: out of action, boosted, struck, looked at. */
const FRAG_OUT = /* glsl */`
outgoingLight += twEmis; float fz = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), rimw = max(fwidth(fz), .02), rim = smoothstep(.62 - rimw, .62 + rimw, fz);
if (twCloth) outgoingLight += diffuseColor.rgb*uSunColor*.10*vS.w/255.*max(0., dot(-vWNrm, uSunDir));
if (vD.x > .003) { // jammed: colours drain toward the culprit's own (1 glue amber · 2 web white · 3 sting yellow · 4 dust · 5 knocked)
  vec3 q = vD.y < 1.5 ? vec3(.80, .62, .20) : vD.y < 2.5 ? vec3(.86, .92, 1.) : vD.y < 3.5 ? vec3(.86, .74, .22) : vD.y < 4.5 ? vec3(.74, .68, .60) : vec3(.70, .72, .84); float l = dot(outgoingLight, vec3(.3,.56,.14)); outgoingLight = mix(outgoingLight, q*(l*.85 + .02), vD.x*.68); }
if (vD.z > .003) { float b = fract(vB.y*.30 - uTime*.55), w = fwidth(b) + .01; b = smoothstep(.80 - w, .80 + w, b)*smoothstep(1., 1. - w, b); outgoingLight += vec3(1., .70, .22)*(b*.16 + rim*.42)*vD.z; }   // light runs up a boosted tower
if (vF.z > .5) { vec3 e = vF.z < 1.5 ? vec3(1., .20, .03) : vF.z < 2.5 ? vec3(.12, .56, 1.) : vF.z < 3.5 ? vec3(.36, .27, 1.) : vec3(.24, .76, .16); float q = fract(vB.y*.22 - uTime*.28), w = fwidth(q) + .01; q = smoothstep(.90 - w, .90 + w, q)*smoothstep(1., 1. - w, q); outgoingLight = mix(outgoingLight, e*1.15, rim*.72*(1. - vD.x)); outgoingLight += e*q*.30*(1. - vD.x); }   // a ley pylon has lent it an element: its edge wears the colour
if (vF.w > .003) { float l = dot(outgoingLight, vec3(.3, .56, .14)); outgoingLight = mix(outgoingLight, vec3(.30, .34, .62)*(l*.75 + .02), vF.w*.8); outgoingLight += vec3(.75, .85, 1.)*rim*vF.w*.5; }   // everything holds its breath before it wakes
outgoingLight = mix(outgoingLight, vec3(1., .93, .74)*1.1, clamp(vD.w, 0., 1.)*.7); outgoingLight += vec3(1., .80, .42)*rim*vE.x*.75;`;

export const uberPatch: Patch = {
  key: 'towerPaint3', uniforms: { tBrush: { get value() { return brushTexture(); } } as THREE.IUniform, tDecal: { get value() { return decalTexture(); } } as THREE.IUniform },
  vertexPars: VERT_PARS, vertexPos: VERT_POS, fragPars: FRAG_PARS, fragColor: FRAG_COLOR, fragRough: FRAG_ROUGH, fragOut: FRAG_OUT,
};
let uber: THREE.MeshStandardMaterial | null = null;
export function uberMaterial(): THREE.MeshStandardMaterial { if (!uber) { uber = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 }); uber.userData.ink = 0.95; uber.userData.rim = 0.35; uber.userData.noWet = false; patchMaterial(uber, uberPatch); uber.name = 'towers'; } return uber; }
