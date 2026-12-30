/**
 * One material for everything solid on a tower. Each vertex carries its own substance (wood, brass, felt, porcelain…), so a contraption of
 * twenty materials is a single draw call and all towers share one shader program.
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { noise2 } from '@/core/math';
import { inkTexture } from './ink';

export const K = { PAINT: 0, WOOD: 1, METAL: 2, DIMPLE: 3, FELT: 4, PORCELAIN: 5, CLAY: 6, THREAD: 7, WOUND: 8, GLOW: 9, PAPER: 10, FOIL: 11, PEARL: 12, SNOW: 13, HONEY: 14, FLAKE: 15, CLOTH: 16, LEAF: 17, HOT: 18, WAX: 19, STONE: 20 } as const;
export interface Surf { kind: number; c: [number, number, number]; rough: number; metal: number; p: number; a?: number; /** random texture offset per part (cut from a different bit of the plank) */ free?: boolean }
const hex = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const S = (kind: number, c: string, rough: number, metal = 0, p = 0, free = false): Surf => ({ kind, c: hex(c), rough, metal, p, free });
export const wood = (c: string, varnish = 0.15, rough = 0.55): Surf => S(K.WOOD, c, rough, 0, varnish, true);
export const paint = (c: string, gloss = 0.55, rough = 0.42): Surf => S(K.PAINT, c, rough, 0, gloss, true);
export const metal = (c: string, rough = 0.28, tarnish = 0.5): Surf => S(K.METAL, c, rough, 1, tarnish);
export const foil = (c: string, rough = 0.3, crinkle = 0.6): Surf => S(K.FOIL, c, rough, 1, crinkle);
export const dimple = (c: string, n: number): Surf => S(K.DIMPLE, c, 0.24, 1, n / 255);
export const felt = (c: string, sheen = 0.7): Surf => S(K.FELT, c, 0.95, 0, sheen, true);
export const cloth = (c: string, trans = 0.5): Surf => S(K.CLOTH, c, 0.85, 0, trans);
export const porcelain = (c: string, gloss = 1): Surf => S(K.PORCELAIN, c, 0.35, 0, gloss, true);
export const clay = (c: string): Surf => S(K.CLAY, c, 0.88, 0, 0, true);
/** hewn stone, polish 0..1 (terrazzo) */
export const stone = (c: string, polish = 0, rough = 0.82): Surf => S(K.STONE, c, rough, 0, polish, true);
export const thread = (c: string, twist = 60): Surf => S(K.THREAD, c, 0.8, 0, twist / 255);
/** thread wound round a core: `n` turns per unit of height */
export const wound = (c: string, n = 14): Surf => S(K.WOUND, c, 0.8, 0, n / 255);
/** emissive; power 0..1 ×10, day = fraction still lit in daylight */
export const glow = (c: string, power = 0.5, day = 0.25): Surf => S(K.GLOW, c, power, 0, day);
/** emissive scaled by the tower's heat (ramp) */
export const hot = (c: string, power = 0.5, idle = 0.05): Surf => S(K.HOT, c, power, 0, idle);
export const paper = (c: string, pages = 0): Surf => S(K.PAPER, c, 0.9, 0, pages, true);
export const pearl = (c: string): Surf => S(K.PEARL, c, 0.3, 0, 1);
export const snow = (c = '#eef4ff'): Surf => S(K.SNOW, c, 0.75);
export const honey = (c = '#c9780f'): Surf => S(K.HONEY, c, 0.25, 0, 1);
export const leaf = (c: string, trans = 0.6): Surf => S(K.LEAF, c, 0.7, 0, trans, true);
export const wax = (c: string): Surf => S(K.WAX, c, 0.42, 0, 0.4, true);
export const flake = (mode = 0, c = '#ffffff'): Surf => S(K.FLAKE, c, 0.6, 0, mode);

/** The drawer of materials. */
export const M = {
  match: wood('#e6c98f', 0.04, 0.62), birch: wood('#dbb87c', 0.12), oak: wood('#ab783f', 0.3), walnut: wood('#6e4527', 0.5, 0.45), mahogany: wood('#7a3020', 0.8, 0.4), rosewood: wood('#5a2420', 0.9, 0.38), ebony: wood('#2b211c', 0.8, 0.4), cork: S(K.CLAY, '#b98a56', 0.95, 0, 0, true),
  brass: metal('#ecc066', 0.22, 0.55), brassOld: metal('#d6a552', 0.36, 0.95), gold: metal('#ffcf66', 0.16, 0.25), copper: metal('#e2895a', 0.26, 0.6), silver: metal('#e9e8e4', 0.2, 0.45), steel: metal('#c9ced6', 0.2, 0.2), iron: metal('#54545a', 0.5, 0.7), tin: metal('#aeb3b8', 0.36, 0.5), mirror: metal('#fff1cf', 0.035, 0.03),
  foil: foil('#eef1f4', 0.33, 0.7), copperFoil: foil('#eba070', 0.33, 0.6),
  red: paint('#b52a22'), deepred: paint('#8c1d1d'), blue: paint('#24507f'), navy: paint('#1b2f52', 0.8), sky: paint('#6fa5c4'), yellow: paint('#e2a42b'), green: paint('#3d7450'), cream: paint('#f0e3c6'), white: paint('#f2eee4'), pink: paint('#e59a98'), black: paint('#1d1a1a', 0.8), teal: paint('#2a7f80'), sulphur: paint('#a81f16', 0.12, 0.7),
  thRed: thread('#b3222a'), thCream: thread('#eadcbf'), thGold: thread('#d8a031'), thBlue: thread('#27588f'), rope: thread('#c7a068', 34), thBlack: thread('#2a2426'),
  windRed: wound('#b3222a'), windBlue: wound('#2b5f97'), windCream: wound('#e8d9b8'), windGreen: wound('#4c8055'), windGold: wound('#d39a2c'),
  velvet: felt('#a01f30', 1), feltGreen: felt('#4a7a48'), feltRed: felt('#b0322f'), feltBlue: felt('#2c4f80'), feltCream: felt('#e6d8ba'), plum: felt('#6a2f55', 1),
  porcelain: porcelain('#f5efe6'), pig: porcelain('#eda79f'), clay: clay('#c26a42'), pearl: pearl('#f3ebe2'), snow: snow(), paper: paper('#efe4cc'), pages: paper('#eadcbd', 1), wax: wax('#efe6cf'), window: glow('#ffb347', 0.42, 0.12), ember: glow('#ff5214', 0.26, 0.7), bulb: glow('#ffd48a', 0.7, 0.2),
};

// ------------------------------------------------------------------ noise: R clouds, G speckle, B streaks (high freq in u), A cells
let nz: THREE.DataTexture | null = null;
export function noiseTexture(): THREE.Texture {
  if (nz) return nz; const N = 256, d = new Uint8Array(N * N * 4);
  const per = (x: number, y: number, fx: number, fy: number, o: number): number => { // tileable value noise via 4-way blend
    const u = x / N, v = y / N, a = noise2(u * fx + o, v * fy + o), b = noise2((u - 1) * fx + o, v * fy + o), c = noise2(u * fx + o, (v - 1) * fy + o), e = noise2((u - 1) * fx + o, (v - 1) * fy + o); return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v; };
  const cn = 14, cx: number[] = [], cy: number[] = []; let s = 7; const rnd = (): number => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return ((s >>> 8) & 0xffff) / 65536; }; for (let i = 0; i < cn * cn; i++) { cx.push(rnd()); cy.push(rnd()); }
  const wh = new Float32Array(N * N); for (let i = 0; i < N * N; i++) wh[i] = rnd();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4; const boost = (v: number, k: number): number => Math.min(1, Math.max(0, 0.5 + (v - 0.5) * k));
    d[i] = 255 * boost(per(x, y, 5, 5, 3.3) * 0.5 + per(x, y, 11, 11, 41.7) * 0.28 + per(x, y, 27, 27, 77.1) * 0.22, 2.1);
    d[i + 1] = 255 * boost((wh[y * N + x] * 2 + wh[y * N + ((x + 1) % N)] + wh[((y + 1) % N) * N + x]) / 4, 1.6);
    d[i + 2] = 255 * boost(per(x, y, 37, 2, 9.1) * 0.45 + per(x, y, 83, 3, 23.9) * 0.33 + per(x, y, 125, 5, 57.3) * 0.22, 2.2);
    const gx = (x / N) * cn, gy = (y / N) * cn, ix = Math.floor(gx), iy = Math.floor(gy); let m = 9; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const j = ((iy + q + cn) % cn) * cn + ((ix + r + cn) % cn), dx = ix + r + cx[j] - gx, dy = iy + q + cy[j] - gy; m = Math.min(m, dx * dx + dy * dy); } d[i + 3] = 255 * Math.min(1, Math.sqrt(m) * 0.95);
  }
  nz = new THREE.DataTexture(d, N, N); nz.wrapS = nz.wrapT = THREE.RepeatWrapping; nz.magFilter = THREE.LinearFilter; nz.minFilter = THREE.LinearMipmapLinearFilter; nz.generateMipmaps = true; nz.anisotropy = 4; nz.needsUpdate = true; return nz;
}

export const VERT_PARS = /* glsl */`
attribute vec3 aLp; attribute vec4 aCol; attribute vec4 aSrf; attribute vec2 aInk; attribute vec2 aFx;
varying vec4 vC; varying vec4 vS; varying vec3 vP; varying vec2 vInk; varying vec4 vD; varying vec4 vE;`;
export const VERT_POS = /* glsl */`
vC = aCol; vS = aSrf; vP = aLp; vInk = aInk; vD = vec4(0.); vE = vec4(0.); float ph = uTime;
#ifdef USE_SKINNING
  { mat4 D = getBoneMatrix(0.0); vD = D[0]; vE = D[1]; ph = vE.y; }
  if (aFx.x < -.5) { // resting colour packed in aFx.y; how much it rests rides in the unused bottom row of the joint matrix (Rig.tag)
    float rs = getBoneMatrix(skinIndex.x)[0][3]; vec3 rc = floor(mod(vec3(aFx.y/65536., aFx.y/256., aFx.y), 256.))/255.; vC.rgb = mix(vC.rgb, rc, rs);
    if (vS.z > 127.) vS.y = mix(vS.y, max(vS.y, 128.), rs); else { vS.w *= 1. - .85*rs; vS.y = mix(vS.y, max(vS.y, 218.), rs); } }
#endif
if (aSrf.x > 14.5 && aSrf.x < 15.5) {
  float R = aFx.x; vec3 c = aLp; vec3 off = transformed; transformed -= c;
  float a0 = atan(c.z, c.x), rho = length(c.xz), sd = fract(sin(dot(c, vec3(12.9898,78.233,37.719)))*43758.5453);
  if (aSrf.w < 60.) { // gentle fall inside a sphere
    float h = sqrt(max(0.0001, R*R - rho*rho))*.94; float y = mod(c.y + h - ph*(.16+.2*sd)*R, 2.*h) - h; float a = a0 + ph*(.35+.5*sd);
    transformed += vec3(cos(a)*rho, y, sin(a)*rho);
  } else { // vortex
    float k = fract(c.y/(2.*R) + .5 + ph*(.10+.12*sd)); float rr = R*(.08 + .62*pow(k,1.35))*(.75+.35*sd); float a = a0 + ph*(5.2-2.8*k);
    transformed += vec3(cos(a)*rr, (k*2.-1.)*R*1.25, sin(a)*rr);
  }
} else if (aFx.x > 0.0) {
  float t = uTime*(1.6 + 3.2*uWind.z) + aFx.y*6.283; float s1 = sin(t + position.x*2.1 + position.y*1.3), s2 = sin(t*1.7 + position.z*3.1);
  transformed += normal.xyz*aFx.x*(s1*.10 + s2*.04) + vec3(uWind.x, .0, uWind.y)*aFx.x*(.05+.3*uWind.z)*(.7+.3*s2);
}`;
const FRAG_PARS = /* glsl */`
varying vec4 vC; varying vec4 vS; varying vec3 vP; varying vec2 vInk; varying vec4 vD; varying vec4 vE;
uniform sampler2D tNz; uniform sampler2D tInk;
float twClear = 0.0, twClearR = 0.12, twH = 0.0, twRough = 0.5, twMetal = 0.0, twAO = 1.0, twTrans = 0.0, twIrid = 0.0; vec3 twN = vec3(0.0), twEmis = vec3(0.0), twSheen = vec3(0.0), twCol = vec3(0.0);
vec4 triNz(vec3 p, vec3 w){ return texture2D(tNz, p.zy)*w.x + texture2D(tNz, p.xz)*w.y + texture2D(tNz, p.xy)*w.z; }
`;
const FRAG_COLOR = /* glsl */`
int k = int(vS.x + .5); vec3 P = vP; vec3 ln = cross(dFdx(vP), dFdy(vP)); ln = abs(ln)/max(1e-9, length(ln)); vec3 w = ln*ln; w *= w; w /= max(1e-4, w.x+w.y+w.z);
vec3 c = pow(vC.rgb, vec3(2.2)); float ao = vC.a, cav = 1.0 - ao, p = vS.w/255.0; twAO = ao; twRough = vS.y/255.0; twMetal = vS.z/255.0;
vec4 n1 = triNz(P*.55, w), n2 = triNz(P*2.7, w); float th = atan(P.x, P.z);
if (k == ${K.WOOD}) {
  float r = length(P.xz*vec2(1.,1.35)), g1 = texture2D(tNz, vec2((P.x + P.z*.83)*.85 + n1.r*.04, P.y*.075)).b, g2 = texture2D(tNz, vec2((P.x*1.07 + P.z)*3.7, P.y*.31)).b;
  float rg = .5 + .5*sin((r*7. + n1.r*1.5)*6.283), g = mix(g1*.62 + g2*.38, rg*.7 + g2*.3, smoothstep(.4,.8,w.y)*.75);
  c *= mix(vec3(.66,.56,.45), vec3(1.12), smoothstep(.10,.66,g)); c *= .86 + .28*n1.r; c *= mix(1., .6, smoothstep(.35,.9,cav)*.7);
  twRough += (.5-g)*.22; twH = (g*.007 + n2.g*.0012)*(1. - .85*p); twClear = p; twClearR = .16 + .2*n1.r;
} else if (k == ${K.PAINT}) {
  float br = texture2D(tNz, vec2((P.x+P.z)*1.5, P.y*.16)).b; c *= .87 + .17*br + .1*n1.r; c = mix(c, c*vec3(.62,.55,.5), smoothstep(.45,.95,cav + n2.r*.25 - .1)*.65);
  twRough += (br-.5)*.2 + (n2.g-.5)*.08; twH = (br*.0035 + n1.g*.0008)*(1. - .75*p); twClear = p; twClearR = .14 + .25*n1.r;
} else if (k == ${K.METAL} || k == ${K.DIMPLE}) {
  float br = texture2D(tNz, vec2(P.y*2.9, th*.159155)).b; float pt = k == ${K.DIMPLE} ? .4 : p;
  float t = smoothstep(.42,1.05, n1.r*.5 + n2.r*.22 + cav*.95)*pt; c = mix(c, c*vec3(.36,.25,.17), t); twRough = clamp(twRough + (br-.5)*.13*smoothstep(.03,.2,twRough) + (n2.g-.5)*.07 + n1.r*.05 + t*.3, .03, 1.); twMetal = 1. - t*.3;
  float v = smoothstep(.66,1.0, cav + n1.r*.42 - .10)*smoothstep(.62,.95,p)*.7*step(.5, 1.-abs(vC.b/max(vC.r,.01)-.33)*1.6); c = mix(c, vec3(.10,.30,.23), v*.8); twRough = mix(twRough, .9, v); twMetal *= 1. - v*.9; twH = (br*.0012 + n2.g*.0006)*smoothstep(.05,.2,vS.y/255.);
  if (k == ${K.DIMPLE}) { float n = p*255.; vec2 q = vec2(th*.159155*n, P.y*n*.30); q.x += .5*mod(floor(q.y), 2.); vec2 f = fract(q) - .5; float fd = clamp(1.4 - fwidth(q.y)*1.6, 0., 1.), d = smoothstep(.45,.12,length(f))*fd; twH -= d*.034; c *= 1. - d*.5; }
} else if (k == ${K.FELT}) {
  c *= .74 + .36*n2.g + .16*n1.r; twSheen = (c*.8 + .06)*p; twH = n2.g*.006 + n2.r*.004; twRough = 1.;
} else if (k == ${K.PORCELAIN}) {
  c *= .955 + .07*n1.r; c = mix(c, c*vec3(.8,.66,.6), smoothstep(.3,.95,cav)*.6); twClear = p; twClearR = .05 + .05*n1.r; twTrans = .12;
} else if (k == ${K.CLAY}) {
  c *= .78 + .38*n2.g + .1*n1.r; c = mix(c, vec3(.72,.58,.47), smoothstep(.56,.86,n1.r)*.32); c *= 1. - cav*.45; twH = n2.g*.006 + n2.a*.003;
} else if (k == ${K.STONE}) {
  vec4 n3 = triNz(P*1.3 + .37, w); c *= .74 + .34*n1.r + .22*(n3.g - .5) + .16*(n2.g - .5); float chip = smoothstep(.30,.16,n3.a); c = mix(c, mix(c*1.45 + .02, vec3(.42,.34,.25), step(.5, fract(n1.g*9.7))), chip*p*.75); c = mix(c, c*vec3(.55,.52,.42), smoothstep(.35,.95,cav + n1.r*.25)*.7);
  c = mix(c, vec3(.075,.095,.03)*(.7 + .7*n2.g), smoothstep(.60,.86, n1.r*.62 + cav*.7)*(1. - p)*.75); twRough = mix(twRough + (n2.g - .5)*.12, .36 + .14*n1.r, p); twH = ((n3.r*.014 + n2.g*.005))*(1. - p*.97); twClear = p*.35; twClearR = .24;
} else if (k == ${K.THREAD}) {
  float s = th*2. + P.y*p*255., f = clamp(1.5 - fwidth(s)*.55, 0., 1.), h = mix(.6, .5 + .5*sin(s), f); c *= mix(.42, 1.14, h)*(.9+.2*n2.g); twH = h*.008; twSheen = c*.35;
} else if (k == ${K.WOUND}) {
  float q = P.y*p*255. + th*.159155 + n1.r*.25, f = clamp(1.4 - fwidth(q)*1.3, 0., 1.), h = mix(.66, sqrt(abs(sin(q*3.14159))), f); float ln2 = fract(sin(floor(q)*12.9898)*43758.5);
  c *= mix(.34, 1.13, h)*(.86 + .22*ln2*f + .1*n2.g); twH = h*.014; twSheen = c*.5;
} else if (k == ${K.GLOW}) {
  twEmis = c*twRough*10.*mix(p, 1., uNight)*(1. - vD.x*.92)*(.93+.07*sin(uTime*7.+P.x*9.)); c *= .35; twRough = .5;
} else if (k == ${K.HOT}) {
  twEmis = c*twRough*10.*max(p, vD.z)*(1. - vD.x); c *= .3; twRough = .5;
} else if (k == ${K.PAPER}) {
  c *= .88 + .16*n2.r + .06*n2.g; if (p > .01) { float l = texture2D(tNz, vec2(P.y*5.3, (P.x+P.z)*.2)).b; c *= mix(vec3(.62,.54,.42), vec3(1.05), smoothstep(.2,.65,l)); } twTrans = .25;
} else if (k == ${K.FOIL}) {
  float fa = triNz(P*.62 + .31, w).r, fb = triNz(P*.62 + .77, w).r, fc = triNz(P*1.35 + .13, w).r, fd = triNz(P*1.35 + .58, w).r; vec2 q = vec2(fa - fb, fb - .5)*1.1 + vec2(fc - .5, fd - .5)*.75; twN = vec3(q, 0.)*p*.62 + vec3(fd - .5, fa - .5, 0.)*p*.35; twMetal = .72; float cr = abs(fc - .5) + abs(fa - .5); c *= .92 + .2*smoothstep(.02,.3,cr); twRough += n1.r*.10; float t = smoothstep(.5,1.,cav + n1.r*.3)*.6; c = mix(c, c*vec3(.4,.33,.28), t);
} else if (k == ${K.PEARL}) {
  twClear = 1.; twClearR = .06; twIrid = 1.; twTrans = .2;
} else if (k == ${K.SNOW}) {
  c = mix(c, c*vec3(.55,.72,1.), smoothstep(.15,.9,cav)*.75); float sp = step(.93, n2.g)*step(.55, fract(n1.g*7.3 + dot(normalize(vViewPosition), vec3(3.1,5.7,2.3)))); twEmis = vec3(sp)*(uSunColor*.35 + uSkyMid*.3); twH = n1.r*.02; twTrans = .3;
} else if (k == ${K.HONEY}) {
  c *= .7 + .5*n1.r; twClear = 1.; twClearR = .05; twTrans = .9; twH = n1.r*.02;
} else if (k == ${K.FLAKE}) {
  twEmis = uSkyMid*.35 + uSunColor*.12 + vec3(.05);
} else if (k == ${K.CLOTH}) {
  vec2 q = P.xy*70.; float f = clamp(1.3 - max(fwidth(q.x), fwidth(q.y))*1.2, 0., 1.); float wv = mix(.5, .5 + .25*(sin(q.x*3.14)+sin(q.y*3.14)), f); c *= .84 + .22*wv; twH = wv*.003; twTrans = p; twSheen = c*.25;
} else if (k == ${K.LEAF}) {
  c *= .75 + .4*n2.r + .15*n1.r; twTrans = p; twSheen = c*.2;
} else if (k == ${K.WAX}) {
  c *= .93 + .1*n1.r; twTrans = .5; twClear = p; twClearR = .3;
}
if (vInk.x > 0.0) { vec4 ik = texture2D(tInk, vInk); c = mix(c, ik.rgb/max(.001, 1.), ik.a*.94); twH -= ik.a*.0025*step(.5, twMetal); twMetal *= 1. - ik.a*.75; twRough = mix(twRough, .6, ik.a*.4); }
float wetA = 0.; twCol = c; diffuseColor.rgb = c;`;
const FRAG_ROUGH = /* glsl */`roughnessFactor = clamp(twRough, .03, 1.); metalnessFactor = clamp(twMetal, 0., 1.);`;
const FRAG_NORMAL = /* glsl */`
vec3 sp = -vViewPosition, dpx = dFdx(sp), dpy = dFdy(sp), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec2 dh = vec2(dFdx(twH), dFdy(twH));
float lim = length(dpx)*1.3; dh = clamp(dh, -lim, lim); vec3 gr = sign(det)*(dh.x*r1 + dh.y*r2); normal = normalize(abs(det)*normal - gr); normal = normalize(normal + twN);
if (twIrid > 0.) { float nv = abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb *= mix(vec3(.86,1.02,.95), vec3(1.08,.9,1.0), smoothstep(.2,.95,nv)); }`;
const FRAG_PHYS = /* glsl */`
#ifdef USE_CLEARCOAT
 material.clearcoat = clamp(twClear, 0., 1.); material.clearcoatRoughness = min(1., twClearR + geometryRoughness);
#endif
`;
const FRAG_LIGHT = /* glsl */`
vec3 V_ = normalize(vViewPosition); float nv_ = clamp(dot(normal, V_), 0., 1.), fr_ = pow(1. - nv_, 3.); float sh = mix(.45, 1., twAO);
reflectedLight.indirectDiffuse *= twAO; reflectedLight.indirectSpecular *= mix(.2, 1., twAO); reflectedLight.directDiffuse *= mix(.7, 1., twAO); reflectedLight.directSpecular *= sh;
#ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect *= mix(.15, 1., twAO); clearcoatSpecularDirect *= sh;
#endif
reflectedLight.indirectDiffuse += twSheen*fr_*(uSkyMid*.75 + uSunColor*.10)*twAO;
reflectedLight.directDiffuse += twCol*twTrans*uSunColor*.318*(max(0., dot(-vWNrm, uSunDir))*.85 + .12)*sh;`;
const FRAG_OUT = /* glsl */`
outgoingLight += twEmis; float fz = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.2);
if (vD.x > .003) { float l = dot(outgoingLight, vec3(.3,.55,.15)); outgoingLight = mix(outgoingLight, vec3(.50,.55,.60)*l*.75, vD.x*.8); }
if (vD.y > .003) { float b = fract(vWPos.y*.16 - uTime*.38 + vWPos.x*.03); b = smoothstep(.90,.98,b)*smoothstep(1.,.98,b); outgoingLight += vec3(1.,.66,.24)*(b*(.12 + 1.1*fz) + .08*fz)*vD.y; }
outgoingLight += vec3(1.,.74,.36)*(vD.w*(.12 + 1.6*fz) + vE.x*(.03 + .55*fz)); outgoingLight = mix(outgoingLight, outgoingLight*vec3(1.35,.55,.45), vE.z*.6);`;

export const uberPatch: Patch = {
  key: 'towerUber1', uniforms: { tNz: { get value() { return noiseTexture(); } } as THREE.IUniform, tInk: { get value() { return inkTexture(); } } as THREE.IUniform },
  vertexPars: VERT_PARS, vertexPos: VERT_POS, fragPars: FRAG_PARS, fragColor: FRAG_COLOR, fragRough: FRAG_ROUGH, fragNormal: FRAG_NORMAL, fragPhys: FRAG_PHYS, fragLight: FRAG_LIGHT, fragOut: FRAG_OUT,
};
let uber: THREE.MeshPhysicalMaterial | null = null;
export function uberMaterial(): THREE.MeshPhysicalMaterial { return (uber ??= patchMaterial(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 }), uberPatch)); }
