/**
 * The fjord's skin: one surface of snow and wind-polished ice, sawn along the slab's edge, the bay and the tide crack.
 * The ice is opaque geometry with a real inside: the view ray is refracted into the slab and walks past fracture sheets and stacks of frozen gas
 * until the water swallows it, so everything in there has parallax. The cut faces do the same sideways. The tide crack is a jigsaw of loose floes.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';
import { Rng } from '@/core/rng';
import { clamp01, damp, noise2, smooth } from '@/core/math';
import { outlineSdf } from '@/kit/terrain';
import { AURORA_GLSL, AURORA_UNIFORMS } from './aurora';
import { BOUNDS, CRACK, ICE_BOTTOM, bayD, crackD, driftAt, glacierD, hullD, landD, ridgeD, surface } from './land';
import { Cutter, skirt } from './snowfield';

export const uTex = { tIce: { value: null as THREE.Texture | null }, tTracks: { value: null as THREE.Texture | null } };
/** x = how far the tide crack is open, y = tremble, z = light trapped in the ice (0..1 more) */
export const uFloe = { value: new THREE.Vector4(0, 0, 0, 0) };

/** shared look-through-ice: returns the colour an ideal diffuse eye sees at p looking along rd (inside the ice) */
export const ICE_GLSL = /* glsl */`
uniform sampler2D tIce;
const vec3 ICE_K = vec3(1.55, .40, .17);
float iceSheet(float d, float w){ return smoothstep(w, w*.15, d); }
/** p on the surface, rd refracted direction, len how far to look, side 0 = from above, 1 = through a cut face; dp = footprint */
vec4 iceInside(vec3 p, vec3 rd, float len, float side, float dp, float press){
  float dt = len/float(ICE_STEPS), white = 0.; vec3 S = vec3(0.), T = vec3(1.); float lod = max(log2(dp*.052*1024.), 0.);
  for (int k = 0; k < ICE_STEPS; k++){
    float t = (float(k) + .35)*dt; vec3 q = p + rd*t; float dep = -q.y;
    vec4 a = textureLod(tIce, (q.xz + vec2(.55, -.38)*q.y)*.052, lod); vec4 b = textureLod(tIce, (q.zx*vec2(1., -1.) + vec2(-.16, .22)*q.y)*mix(.24, .42, side) + .37, max(lod + 1.6, side*2.));
    float cut = smoothstep(1.55, .5, dep*(.55 + 1.1*a.a)); float w0 = .034 + .030*b.a, w1 = max(w0, length(rd.xz + vec2(.55, -.38)*rd.y)*dt*.52); float s1 = iceSheet(a.r, w1)*(.25 + .75*w0/w1)*cut*(.34 + .60*a.a*b.a + .30*press), s2 = min(b.g, 1.)*smoothstep(.42, .05, dep)*(.02 + .30*press);
    float lay = abs(fract(q.y*mix(2.35, 5.5, side) + a.a*.35) - .5)*2.; float some = textureLod(tNoiseA, q.xz*.031 + .7, 0.).r; float bub = smoothstep(.18 + .62*lay, .30 + .66*lay, b.b)*smoothstep(.04, .16, dep)*smoothstep(.54, .66, some)*.62;
    float w = clamp(s1*.62 + s2 + bub, 0., 1.)*min(dt*5.5, 1.); vec3 A = exp(-ICE_K*(t*mix(1., .62, side) + dep*.22));
    S += T*A*w*vec3(.86, .95, 1.); S += T*A*vec3(.012, .060, .092)*dt*mix(.12 + .75*a.a*a.a, .5 + a.a, side); T *= 1. - w*.78; white += w; }
  vec3 deep = mix(vec3(.0035, .020, .040), vec3(.006, .062, .118), side); S += T*exp(-ICE_K*len*.55)*deep*1.4 + T*deep*.6; return vec4(S, white); }
`;
/** grains that flash when sun, crystal and eye line up */
const SPARKLE_GLSL = /* glsl */`
vec3 spk3(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
float sparkle(vec2 xz, vec3 v, vec3 l, float fw){ float s = exp2(ceil(log2(max(fw*.8, .011)))), g = 0.; for (int o = 0; o < 1; o++){ vec2 c = floor(xz/s + float(o)*17.3), f = fract(xz/s + float(o)*17.3) - .5; vec3 h = spk3(c); vec3 n = normalize(vec3(h.x - .5, .55, h.y - .5)); float a = max(dot(n, normalize(v + l)), 0.); g += smoothstep(.9925, .9995, a)*smoothstep(.42, .08, length(f - (h.zx - .5)*.4))*(.4 + h.z); s *= 2.; } return g; }
`;

/** the snow-and-ice material. Needs attribute aSurf = (ice 0..1, slope rock 0..1, distance to a floe's edge, pressure 0..1) */
function surfacePatch(low: boolean, floes?: { uT: THREE.IUniform; uQ: THREE.IUniform; n: number }): Patch {
  return {
    key: `aurSurf:${low ? 1 : 0}:${floes ? floes.n : 0}`, defines: { ICE_STEPS: low ? 5 : 11 },
    uniforms: { ...AURORA_UNIFORMS, tIce: uTex.tIce, tTracks: uTex.tTracks, uFloe, ...(floes ? { uFT: floes.uT, uFQ: floes.uQ } : {}) },
    vertexPars: /* glsl */`attribute vec4 aSurf; varying vec4 vSurf; varying vec3 vRest; ${floes ? FLOE_VERT(floes.n) : ''}`,
    vertexNormal: floes ? 'objectNormal = floeN(objectNormal);' : '', vertexPos: /* glsl */`vRest = position; vSurf = aSurf; ${floes ? 'transformed = floeP(transformed);' : ''}`,
    fragPars: /* glsl */`${AURORA_GLSL}${ICE_GLSL}${SPARKLE_GLSL} uniform sampler2D tTracks; uniform vec4 uFloe; varying vec4 vSurf; varying vec3 vRest; float gI, gPack, gRough, gSpark, gRock; vec3 gN2, gAlb;`,
    fragColor: /* glsl */`
      vec2 xz = vRest.xz; vec4 tr = texture2D(tTracks, xz/vec2(60., 52.) + .5); vec2 sl = (tr.rg - .5)*2.5; vec3 V = normalize(cameraPosition - vWPos); float fw = length(fwidth(xz)) + 1e-4;
      vec4 n1 = texture2D(tNoiseA, xz*.043), n2 = texture2D(tNoiseA, xz*.21 + .3), n3 = texture2D(tNoiseA, vec2(xz.x*.93 + xz.y*.37, (-xz.x*.37 + xz.y*.93)*3.2)*.16);
      // wind-combed crust: long low ripples across the wind, plus grain
      vec2 e = vec2(.012, 0.); vec2 wd = vec2(.93, .37); vec2 rp = vec2(dot(xz, wd), dot(xz, vec2(-.37, .93))); vec2 rf = vec2(.045, .17); float r0 = texture2D(tNoiseA, rp*rf).r; float rx = texture2D(tNoiseA, (rp + vec2(.22, 0.))*rf).r, rz = texture2D(tNoiseA, (rp + vec2(0., .22))*rf).r; vec2 gr = vec2(rx - r0, rz - r0)*2.6*mix(.25, 1., smoothstep(.42, .62, n1.a)); vec2 cr = vec2(gr.x*wd.x - gr.y*wd.y, gr.x*wd.y + gr.y*wd.x);
      gPack = tr.b; float ice = vSurf.x + (n3.g - .5)*.34 + (n1.r - .5)*.30; ice = smoothstep(.40, .56, ice); ice *= 1. - smoothstep(.12, .5, tr.b + (n2.g - .5)*.25); gRock = smoothstep(.45, .6, vSurf.y + (n2.r - .5)*.6 + (n3.g - .5)*.3);
      // snow
      vec3 snow = mix(vec3(.80, .86, .93), vec3(.88, .91, .95), n2.r); snow = mix(snow, vec3(.525, .505, .510)*(.97 + .06*n2.g), smoothstep(.25, .85, gPack)*.88); snow *= mix(vec3(1.), vec3(.50, .66, .98), smoothstep(.02, .30, gPack)*smoothstep(.92, .45, gPack)*.62); snow *= mix(vec3(1.), vec3(.50, .68, .95), tr.a*.75*(1. - ice));
      float thin = smoothstep(.95, .25, ice + (n2.g - .5)*.5); snow = mix(snow, vec3(.42, .60, .74), gPack*vSurf.x*.12*smoothstep(.45, .8, n1.b));
      vec3 col = snow; gI = ice;
      if (ice > .003){ float press = clamp(vSurf.w, 0., 1.)*smoothstep(.38, .62, n1.a*.6 + n2.r*.4); vec3 gn = normalize(vec3((n1.g - .5)*.05, 1., (n2.g - .5)*.05)); vec3 rd = refract(-V, gn, 1./1.31); vec4 in_ = iceInside(vec3(vRest.x, 0., vRest.z), rd, 1.75/max(-rd.y, .4), 0., fw, press); vec4 sc = texture2D(tIce, xz*.052); vec4 s2 = texture2D(tIce, xz*.33 + .2);
        vec3 ic = in_.rgb; float frost = min(s2.g, 1.)*.09*press + smoothstep(.020, .0, sc.r)*.30 + smoothstep(.55, 1., n3.g*.7 + n2.g*.45)*.10; ic = mix(ic, vec3(.62, .74, .84), frost); col = mix(snow, ic, ice); }
      // rock where the snow cannot hold on
      vec3 rk = mix(vec3(.050, .056, .070), vec3(.13, .135, .15), texture2D(tNoiseA, vRest.xy*vec2(.13, .5) + vRest.zz*.17).g); rk = mix(rk, vec3(.20, .19, .17), smoothstep(.6, .9, n2.a)*.25); col = mix(col, rk, gRock);
      ${floes ? /* glsl */`float sd = vSurf.z + (n2.g - .5)*.06; float open = uFloe.x; float seam = smoothstep(.11, .02, sd); vec3 sc3 = mix(vec3(.10, .27, .38), vec3(.55, .70, .80), open); col = mix(col, sc3, seam*mix(.36, .9, open)*(1. - gRock)); sl += normalize(vec2(n1.r - .5, n1.g - .5) + 1e-3)*seam*.2; gPack = mix(gPack, .5, open*.4);` : ''}
      gRough = mix(mix(.86, .62, gPack), mix(.075, .30, smoothstep(.35, .85, n2.g*.6 + n3.g*.5)), ice); gRough = mix(gRough, .8, gRock); gAlb = col; diffuseColor.rgb = col;
      vec2 grain = (texture2D(tNoiseA, xz*1.9).rg - .5)*.22*smoothstep(.04, .010, fw); vec2 sn = cr*(1. - gPack*.8)*smoothstep(.55, .95, vWNrm.y) + sl + grain*(1. - gPack*.5); vec2 ic2 = (texture2D(tNoiseA, xz*.085).rg - .5)*.050 + sl*.05 + (textureLod(tNoiseA, xz*.35, 1.5).rg - .5)*.014; gN2 = vec3(mix(sn, ic2, ice), 0.);
      gN2.xy = mix(gN2.xy, (texture2D(tNoiseA, vRest.xz*.3 + vRest.y*.2).rg - .5)*1.6, gRock);
      gSpark = sparkle(xz, V, uSunDir, fw)*mix(1., .35, uNight)*(1. - ice)*(1. - gRock)*(1. - gPack*.6);`,
    fragRough: 'roughnessFactor = gRough;',
    fragNormal: /* glsl */`vec3 wn = normalize(normalize(vWNrm) - vec3(gN2.x, 0., gN2.y)); normal = normalize((viewMatrix*vec4(wn, 0.)).xyz);`,
    fragLight: /* glsl */`
      vec3 wn = inverseTransformDirection(normal, viewMatrix), V = normalize(cameraPosition - vWPos); float nl = dot(wn, uSunDir); float wrap = max((nl + .35)/1.35, 0.)*.75 - max(nl, 0.)*.75; vec3 bleed = mix(vec3(.35, .55, 1.), vec3(1.), .35);
      reflectedLight.directDiffuse += uSunColor*gSun*max(wrap, 0.)*bleed*gAlb*(1. - gI)*.3183; vec3 au = aurLight(vWPos, wn)*mix(.55, 1., gAO); reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(mix(1.1, .22, uNight*gI))); reflectedLight.indirectDiffuse += au*gAlb*uAur.z*(1. - .45*gPack*(1. - gI));
      float fr = .055 + .945*pow(1. - max(dot(wn, V), 0.), 5.); vec3 R = reflect(-V, normalize(mix(wn, vec3(0., 1., 0.), .55))); reflectedLight.indirectSpecular += aurMirror(vWPos, R, 2.2 + gRough*3.)*gI*uAur.w*(fr*2.6 + .13)*mix(.62, 1., smoothstep(.34, .10, gRough));
      reflectedLight.directSpecular += gSpark*(uSunColor*gSun*1.6 + uSkyMid*.35 + au*1.5);`,
  };
}
const FLOE_VERT = (n: number): string => /* glsl */`attribute vec4 aFloe; uniform vec4 uFT[${n}], uFQ[${n}]; vec3 qr(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); } vec3 floeN(vec3 n){ return qr(uFQ[int(aFloe.w + .5)], n); } vec3 floeP(vec3 p){ int i = int(aFloe.w + .5); return qr(uFQ[i], p - aFloe.xyz) + aFloe.xyz + uFT[i].xyz; }`;

/** cut faces: snow cap, glowing blue, bubbles, sheets */
function wallPatch(low: boolean, floes?: { uT: THREE.IUniform; uQ: THREE.IUniform; n: number }): Patch {
  return {
    key: `aurWall:${low ? 1 : 0}:${floes ? floes.n : 0}`, defines: { ICE_STEPS: low ? 5 : 10 }, uniforms: { ...AURORA_UNIFORMS, tIce: uTex.tIce, uFloe, ...(floes ? { uFT: floes.uT, uFQ: floes.uQ } : {}) },
    vertexPars: /* glsl */`attribute float aTop, aExtra; varying vec2 vTop; varying vec3 vRest; ${floes ? FLOE_VERT(floes.n) : ''}`, vertexNormal: floes ? 'objectNormal = floeN(objectNormal);' : '', vertexPos: `vRest = position; vTop = vec2(aTop, aExtra); ${floes ? 'transformed = floeP(transformed);' : ''}`,
    fragPars: /* glsl */`${AURORA_GLSL}${ICE_GLSL} uniform vec4 uFloe; varying vec2 vTop; varying vec3 vRest; vec3 gAlb, gGlow, gWN; float gRough, gCap;`,
    fragColor: /* glsl */`
      vec3 V = normalize(cameraPosition - vWPos), N = normalize(vWNrm); vec3 T = normalize(vec3(-N.z, 0., N.x) + 1e-4); vec2 uv = vec2(dot(vRest, T), vRest.y); float fw = length(fwidth(vRest)) + 1e-4;
      vec4 a = texture2D(tIce, uv*vec2(.11, .17) + N.xz*.21), b = texture2D(tNoiseA, uv*vec2(.10, .22)), c = texture2D(tNoiseA, uv*vec2(.31, .55) + .4);
      // conchoidal chips
      vec2 bump = (b.rg - .5)*.55 + (c.rg - .5)*.35; float chip = smoothstep(.06, .0, a.r); gWN = normalize(N + T*bump.x + vec3(0., bump.y, 0.));
      float cap = smoothstep(-.02, .03, vRest.y - .015 + (c.g - .5)*.10)*smoothstep(.03, .09, vTop.x); gCap = cap;
      vec3 rd = refract(-V, gWN, 1./1.31); vec4 in_ = iceInside(vRest, rd, 2.3, 1., fw, .35); float dep = max(vTop.x - vRest.y, 0.); float crust = smoothstep(.34, .10, dep + (c.r - .5)*.22 + (b.r - .5)*.25);
      vec3 body = in_.rgb*1.25 + vec3(.05, .20, .30)*exp(-dep*1.5)*.55; float frost = chip*.35 + smoothstep(.55, .95, c.g*.6 + b.g*.5)*.20 + a.g*.12; body = mix(body, vec3(.60, .78, .88), frost*smoothstep(-1.75, -.2, vRest.y + .35));
      body = mix(body, vec3(.70, .84, .92), crust*.62);
      vec3 snow = vec3(.82, .88, .95)*(.86 + .2*c.g)*mix(1., .86, smoothstep(.4, .6, sin(vRest.y*46. + b.r*5.)*.5 + .5)*.5); gAlb = mix(body, snow, cap); diffuseColor.rgb = gAlb;
      gGlow = mix(vec3(.03, .42, .72), vec3(.25, .85, .95), exp(-dep*2.2))*(.34 + .55*in_.a + .55*exp(-dep*1.2))*(1. - crust*.45)*smoothstep(-2.1, -.6, vRest.y + .2*b.r)*(1. - cap); gRough = mix(.16 + .25*c.g, .85, cap);`,
    fragRough: 'roughnessFactor = gRough;', fragNormal: 'normal = normalize((viewMatrix*vec4(gWN, 0.)).xyz);',
    fragLight: /* glsl */`vec3 up = normalize(gWN + vec3(0., .9, 0.)); vec3 au = aurLight(vWPos, up); float sun = dot(uSunColor, vec3(.3, .5, .2)); vec3 lit = uSunColor*.020*(.35 + .65*gSun) + (uSkyMid + uSkyTop)*.045 + au*.16*uAur.z + vec3(.040, .100, .135)*uNight; reflectedLight.indirectDiffuse += gGlow*lit*(1. + uFloe.z) + au*gAlb*uAur.z*.8;
      vec3 V = normalize(cameraPosition - vWPos); vec3 wn = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectSpecular += aurMirror(vWPos, reflect(-V, wn), 3.)*(1. - gCap)*uAur.w*.10;`,
  };
}

/** floes adrift in the bay: x, z, radius */
export const ADRIFT: [number, number, number][] = [[22.6, 19.7, 2.15], [26.7, 17.3, 1.45], [17.9, 22.7, 1.55], [26.6, 22.9, 1.75], [21.4, 23.9, 1.0], [14.3, 24.5, 1.05], [19.2, 19.3, 0.62], [28.6, 20.0, 0.7], [23.5, 16.4, 0.6], [16.2, 24.9, 0.5], [24.4, 24.9, 0.55]];
interface Floe { bay?: boolean; x: number; z: number; r: number; t: THREE.Vector3; v: THREE.Vector3; ax: THREE.Vector3; a: number; w: number; aim: number; sink: number; ph: number }
const iceness = (x: number, z: number): number => { const d = landD(x, z); return clamp01((1 - smooth(0.12, 0.55, driftAt(x, z))) * smooth(-0.5, -1.9, d)) * (1 - smooth(-1.6, 0.2, glacierD(x, z))); };

/** where the ice grinds: ridges, the tide crack, the ship's sides, the shore */
const pressure = (x: number, z: number): number => Math.max(smooth(-2.6, 0.1, ridgeD(x, z)), 0.8 * smooth(-0.9, 0.3, crackD(x, z)), smooth(-2.4, -0.2, hullD(x, z)), 0.4 * smooth(-2.6, -1.0, landD(x, z)), 0.5 * smooth(-0.9, 0, bayD(x, z)));
export class Fjord {
  readonly group = new THREE.Group(); private floes: Floe[] = []; private T: THREE.Vector4[] = []; private Q: THREE.Vector4[] = []; private open = 0; private goal = 0; private kick = 0; private shake = 0; private geos: THREE.BufferGeometry[] = [];
  readonly surf: THREE.MeshStandardMaterial; readonly wall: THREE.MeshStandardMaterial;
  constructor(engine: Engine) {
    const low = engine.quality.name === 'low'; if (BOUNDS.type !== 'rect') throw new Error('rect'); const rim = (x: number, z: number): number => -outlineSdf(BOUNDS, x, z);
    const base = Cutter.grid(-30, -26, 30, 26, low ? 0.4 : 0.25); base.cut(rim).cut((x, z) => -bayD(x, z)); const crackArea = base.clone(); const ground = base.cut((x, z) => -crackD(x, z)).pack(); crackArea.cut(crackD).pack();
    this.T.push(new THREE.Vector4()); this.Q.push(new THREE.Vector4(0, 0, 0, 1)); const still = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.setAttribute('aFloe', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)) as THREE.BufferGeometry; const base0 = still(this.top(ground));
    // cut faces wherever the ice ends: slab edge, bay, crack
    const onIce = (x: number, z: number): boolean => landD(x, z) < 0.35; const edges = ground.rim().filter(([a, b]) => onIce((ground.x[a] + ground.x[b]) / 2, (ground.z[a] + ground.z[b]) / 2));
    const rel = (x: number, y: number, z: number): number => 0.10 * (noise2(x * 0.9 + z * 1.1, y * 2.2) - 0.5) + 0.06 * (noise2(x * 2.6 - z * 2.3, y * 4) - 0.5);
    const wall0 = still(skirt(ground, edges, surface, (x, z) => ICE_BOTTOM + 0.30 * (noise2(x * 0.45, z * 0.45) - 0.5) + 0.12 * (noise2(x * 1.9, z * 1.9) - 0.5), { rows: 7, relief: (x, y, z, k) => (k === 0 ? 0 : 0.03 + rel(x, y, z) - 0.02 * smooth(0.7, 1, k)) }));
    // the jigsaw
    const rng = new Rng('floes'), seeds: { x: number; z: number }[] = []; for (const l of CRACK) for (let i = 0; i < l.length - 1; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 1.45), nx = -(bz - az) / L, nz = (bx - ax) / L; for (let k = 0; k < n; k++) { const t = (k + rng.range(0.25, 0.75)) / n, two = rng.chance(0.62), s = rng.range(0.55, 0.9); for (const q of two ? [-s, s] : [rng.range(-0.25, 0.25)]) seeds.push({ x: ax + (bx - ax) * t + nx * q + rng.range(-0.2, 0.2), z: az + (bz - az) * t + nz * q + rng.range(-0.2, 0.2) }); } }
    const tops: THREE.BufferGeometry[] = [], sides: THREE.BufferGeometry[] = [];
    seeds.forEach((s) => {
      const c = crackArea.clone(); { const keep: number[] = []; for (let i = 0; i < c.tri.length; i += 3) { const x = c.x[c.tri[i]], z = c.z[c.tri[i]]; if (Math.hypot(x - s.x, z - s.z) < 2.9) keep.push(c.tri[i], c.tri[i + 1], c.tri[i + 2]); } c.tri = keep; c.pack(); }
      const near = seeds.filter((q) => q !== s && Math.hypot(q.x - s.x, q.z - s.z) < 4.2); const bis = near.map((q) => { const dx = q.x - s.x, dz = q.z - s.z, l = Math.hypot(dx, dz), mx = (q.x + s.x) / 2, mz = (q.z + s.z) / 2; return (x: number, z: number): number => -((x - mx) * dx + (z - mz) * dz) / l; });
      for (const f of bis) { if (!c.tri.length) return; c.cut(f).pack(); } if (c.tri.length < 9) return; const id = this.floes.length + 1; let X = 0, Z = 0; for (let i = 0; i < c.x.length; i++) { X += c.x[i]; Z += c.z[i]; } X /= c.x.length; Z /= c.z.length; let r = 0, shore = -9; for (let i = 0; i < c.x.length; i++) { r = Math.max(r, Math.hypot(c.x[i] - X, c.z[i] - Z)); shore = Math.max(shore, landD(c.x[i], c.z[i])); } const Y = surface(X, Z) - 0.3;
      const ed = (x: number, z: number): number => { let d = crackD(x, z); for (const f of bis) d = Math.min(d, f(x, z)); return d; }; const g = this.top(c, ed), sk = skirt(c, c.rim(), surface, () => -0.62, { rows: 3, relief: (x, y, z, k) => (k === 0 ? 0 : -0.02 - 0.14 * k * k + 0.05 * (noise2(x * 2 + z, y * 3) - 0.5)) });
      for (const q of [g, sk]) { const n = q.attributes.position.count, f = new Float32Array(n * 4); for (let i = 0; i < n; i++) { f[i * 4] = X; f[i * 4 + 1] = Y; f[i * 4 + 2] = Z; f[i * 4 + 3] = id; } q.setAttribute('aFloe', new THREE.BufferAttribute(f, 4)); } tops.push(g); sides.push(sk);
      const th = rng.range(0, 6.28), soft = Math.max(smooth(-0.15, -1.1, shore), 0.4 * smooth(-0.6, -1.2, landD(X, Z))) /* nearly fast to the shore */; this.floes.push({ x: X, z: Z, r, t: new THREE.Vector3(), v: new THREE.Vector3(), ax: new THREE.Vector3(Math.cos(th), 0, Math.sin(th)), a: 0, w: 0, aim: (rng.range(0.10, 0.30) + (rng.chance(0.3) ? rng.range(0.25, 0.5) : 0)) * soft, sink: (rng.chance(0.46) ? rng.range(0.62, 1.0) : rng.range(0.08, 0.24)) * soft, ph: rng.range(0, 6.28) }); this.T.push(new THREE.Vector4()); this.Q.push(new THREE.Vector4(0, 0, 0, 1));
    });
    ADRIFT.forEach(([x0, z0, r0]) => {
      const c = Cutter.grid(x0 - r0 * 1.3, z0 - r0 * 1.3, x0 + r0 * 1.3, z0 + r0 * 1.3, Math.max(0.14, r0 * 0.13)), n = rng.int(6, 8), P: [number, number, number][] = []; for (let k = 0; k < n; k++) { const a = ((k + rng.range(-0.28, 0.28)) / n) * 6.2832; P.push([Math.cos(a), Math.sin(a), r0 * rng.range(0.78, 1.08)]); }
      const f0 = (x: number, z: number): number => { let d = 9; for (const [nx, nz, l] of P) d = Math.min(d, l - (x - x0) * nx - (z - z0) * nz); return d + 0.10 * (noise2(x * 2.4, z * 2.4) - 0.5); }; c.cut(f0).pack(); const id = this.floes.length + 1; const g = this.top(c, () => 1), sk = skirt(c, c.rim(), surface, () => -0.95, { rows: 5, relief: (x, y, z, k) => (k === 0 ? 0 : 0.05 - 0.55 * k * k + 0.09 * (noise2(x * 2 + z, y * 3) - 0.5)) }); const S = g.attributes.aSurf as THREE.BufferAttribute; for (let i = 0; i < S.count; i++) S.setX(i, 0.25 * S.getX(i));
      for (const q of [g, sk]) { const m = q.attributes.position.count, f = new Float32Array(m * 4); for (let i = 0; i < m; i++) { f[i * 4] = x0; f[i * 4 + 1] = -0.4; f[i * 4 + 2] = z0; f[i * 4 + 3] = id; } q.setAttribute('aFloe', new THREE.BufferAttribute(f, 4)); } tops.push(g); sides.push(sk);
      const th = rng.range(0, 6.28); this.floes.push({ bay: true, x: x0, z: z0, r: r0, t: new THREE.Vector3(), v: new THREE.Vector3(), ax: new THREE.Vector3(Math.cos(th), 0, Math.sin(th)), a: 0, w: 0, aim: 0, sink: 0.10, ph: rng.range(0, 6.28) }); this.T.push(new THREE.Vector4()); this.Q.push(new THREE.Vector4(0, 0, 0, 1));
    });
    const F = { uT: { value: this.T }, uQ: { value: this.Q }, n: this.T.length }; this.surf = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.8 }), surfacePatch(low, F)); this.wall = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.3 }), wallPatch(low, F)); this.surf.name = 'aurora-surface'; this.wall.name = 'aurora-icewall'; for (const m of [this.surf, this.wall]) m.userData.noCaustics = m.userData.noWet = true; this.wall.userData.noSSR = true;
    this.add(merge([base0, ...tops]), this.surf, 'surface').customDepthMaterial = depthMaterialFor(this.surf); this.add(merge([wall0, ...sides]), this.wall, 'icewall').customDepthMaterial = this.group.children[0].customDepthMaterial /* same floes, one program */;
  }
  private add(g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; this.group.add(o); this.geos.push(g); return o; }
  private top(c: Cutter, edge?: (x: number, z: number) => number): THREE.BufferGeometry {
    const n = c.x.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n * 4), e = 0.22; for (let i = 0; i < n; i++) { const x = c.x[i], z = c.z[i], y = surface(x, z), dx = (surface(x + e, z) - surface(x - e, z)) / (2 * e), dz = (surface(x, z + e) - surface(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i * 3] = -dx / l; N[i * 3 + 1] = 1 / l; N[i * 3 + 2] = -dz / l; S[i * 4] = iceness(x, z); S[i * 4 + 1] = y > 1.6 ? smooth(0.7, 1.35, Math.hypot(dx, dz)) : 0; S[i * 4 + 2] = edge ? edge(x, z) : 1; S[i * 4 + 3] = pressure(x, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(S, 4)); g.setIndex(c.tri); return g;
  }
  /** the mechanism: warn → tremble, active → break, idle → freeze over */
  mech(phase: 'warn' | 'active' | 'idle', p: number): void {
    if (phase === 'warn') { this.shake = p; this.goal = 0; } else if (phase === 'active') { if (this.goal === 0) { this.kick = 1; } this.shake = 0; this.goal = p < 0.8 ? 1 : 1 - smooth(0.8, 1, p); } else { this.shake = 0; this.goal = 0; }
  }
  get opening(): number { return this.open; }
  floeAt(i: number): { x: number; z: number } { return this.floes[i % this.floes.length]; } get count(): number { return this.floes.length; }
  update(dt: number, t: number): void {
    this.open = damp(this.open, this.goal, this.goal > this.open ? 7 : 1.1, dt); const o = this.open < 0.002 ? 0 : this.open; uFloe.value.x = o; uFloe.value.y = this.shake;
    const still = o === 0 && this.shake === 0 && this.kick === 0; for (let i = 0; i < this.floes.length; i++) {
      const f = this.floes[i], T = this.T[i + 1], Q = this.Q[i + 1]; if (f.bay) { const k = 1 / (0.6 + f.r); f.a = (0.030 + 0.05 * o) * k * 1.6 * Math.sin(t * 0.9 * k + f.ph); T.set(0.30 * Math.sin(t * 0.05 + f.ph) + 0.06 * Math.sin(t * 0.31 + f.ph * 3), -f.sink + 0.030 * Math.sin(t * 1.1 * k + f.ph * 2) * (1 + 2 * o), 0.26 * Math.cos(t * 0.043 + f.ph * 2), 0); const y = 0.10 * Math.sin(t * 0.037 + f.ph * 5), s = Math.sin(f.a / 2); Q.set(f.ax.x * s, Math.sin(y / 2), f.ax.z * s, 1).normalize(); continue; } if (still && f.a === 0) continue; if (this.kick) { f.v.y = 1.6 + 2.6 * Math.abs(Math.sin(f.ph * 7)); f.w = (Math.sin(f.ph * 3) > 0 ? 1 : -1) * (2.2 + 2 * Math.abs(Math.cos(f.ph * 5))); }
      const wy = -f.sink * o + 0.07 * o * Math.sin(t * 1.9 + f.ph + f.x * 0.5) + this.shake * 0.035 * Math.sin(t * 47 + f.ph * 9), wa = f.aim * o * (Math.sin(f.ph * 3) > 0 ? 1 : -1) + 0.09 * o * Math.sin(t * 1.5 + f.ph * 2) + this.shake * 0.016 * Math.sin(t * 53 + f.ph * 5);
      f.v.y += ((wy - f.t.y) * 60 - f.v.y * 6.5) * dt; f.t.y += f.v.y * dt; f.w += ((wa - f.a) * 46 - f.w * 5) * dt; f.a += f.w * dt; const lx = Math.sin(f.ph * 5) * 0.16 * o, lz = Math.cos(f.ph * 4) * 0.16 * o; f.t.x += (lx - f.t.x) * Math.min(1, dt * 3); f.t.z += (lz - f.t.z) * Math.min(1, dt * 3);
      if (still && Math.abs(f.a) + Math.abs(f.t.y) + Math.abs(f.w) < 0.004) { f.a = f.w = 0; f.t.set(0, 0, 0); f.v.set(0, 0, 0); } T.set(f.t.x, f.t.y, f.t.z, 0); const s = Math.sin(f.a / 2); Q.set(f.ax.x * s, 0, f.ax.z * s, Math.cos(f.a / 2));
    } this.kick = 0;
  }
  dispose(): void { for (const g of this.geos) g.dispose(); this.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; m?.dispose(); }); }
}
function merge(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(); let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index!.count; } for (const k of Object.keys(gs[0].attributes)) { const s = gs[0].attributes[k].itemSize, a = new Float32Array(nv * s); let o = 0; for (const g of gs) { a.set(g.attributes[k].array as Float32Array, o); o += g.attributes[k].count * s; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  const idx = new Uint32Array(ni); let o = 0, b = 0; for (const g of gs) { const q = g.index!; for (let i = 0; i < q.count; i++) idx[o++] = q.getX(i) + b; b += g.attributes.position.count; g.dispose(); } out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
/** pressure ridges, glacier, saw-cut blocks: any closed shape in world space becomes solid blue ice with snow where it lies level */
export function blockMaterial(engine: Engine): THREE.MeshStandardMaterial {
  const low = engine.quality.name === 'low', m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.3 }), {
    key: `aurBlock:${low ? 1 : 0}`, defines: { ICE_STEPS: low ? 4 : 8 }, uniforms: { ...AURORA_UNIFORMS, tIce: uTex.tIce, uFloe }, vertexPars: 'attribute vec2 aIce; varying vec2 vIce; varying vec3 vRest;', vertexPos: 'vRest = position; vIce = aIce;',
    fragPars: /* glsl */`${AURORA_GLSL}${ICE_GLSL}${SPARKLE_GLSL} uniform vec4 uFloe; varying vec2 vIce; varying vec3 vRest; vec3 gAlb, gGlow, gWN; float gRough, gCap, gSpark;`,
    fragColor: /* glsl */`vec3 V = normalize(cameraPosition - vWPos), N = normalize(vWNrm); float fw = length(fwidth(vRest)) + 1e-4; vec3 an = abs(N); vec2 uv = an.y > .6 ? vRest.xz : an.x > an.z ? vRest.zy : vRest.xy;
      vec4 a = texture2D(tIce, uv*.13 + N.xz*.2), b = texture2D(tNoiseA, uv*.17 + vRest.y*.03), c = texture2D(tNoiseA, uv*.61 + .4); float chip = smoothstep(.05, .0, a.r); vec3 rn = vec3(b.r - .5, c.r - .5, b.g - .5); 
      float cap = smoothstep(.62, .80, N.y + (b.g - .5)*.35 + (c.g - .5)*.2 + vIce.y*.35); gCap = cap; gWN = normalize(N + rn*mix(.38, .16, cap));
      vec4 in_ = iceInside(vRest, refract(-V, gWN, 1./1.31), 1.3, 1., fw, .45); vec3 body = in_.rgb*1.6 + vec3(.06, .22, .32)*.5; float frost = chip*.30 + smoothstep(.5, .95, c.g*.6 + b.g*.5)*.34 + a.g*.10; body = mix(body, vec3(.62, .79, .88), frost); body = mix(body, vec3(.72, .85, .92), smoothstep(.15, .75, N.y)*.35);
      vec3 snow = mix(vec3(.80, .86, .94), vec3(.88, .92, .96), b.r); gAlb = mix(body, snow, cap); diffuseColor.rgb = gAlb; gGlow = mix(vec3(.02, .34, .68), vec3(.20, .80, .92), clamp(.35 + .8*vIce.x + (b.r - .5)*.6, 0., 1.))*(.35 + .8*in_.a + .55*vIce.x)*(1. - cap); gRough = mix(.15 + .3*c.g, .85, cap); gSpark = sparkle(vRest.xz, V, uSunDir, fw)*cap;`,
    fragRough: 'roughnessFactor = gRough;', fragNormal: 'normal = normalize((viewMatrix*vec4(gWN, 0.)).xyz);',
    fragLight: /* glsl */`vec3 au = aurLight(vWPos, gWN); vec3 lit = uSunColor*.022*(.4 + .6*gSun) + (uSkyMid + uSkyTop)*.045 + au*.14*uAur.z + vec3(.022, .060, .085)*uNight; reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, vec3(.80, .97, 1.22)*dot(reflectedLight.directDiffuse, vec3(.33, .45, .22)), .55*(1. - gCap)*(1. - uNight)); reflectedLight.indirectDiffuse += gGlow*lit + au*gAlb*uAur.z*mix(.6, 1., gAO); reflectedLight.directSpecular += gSpark*(uSunColor*gSun*1.6 + uSkyMid*.35 + au*1.5);
      vec3 V = normalize(cameraPosition - vWPos); reflectedLight.indirectSpecular += aurMirror(vWPos, reflect(-V, gWN), 4.)*(1. - gCap)*uAur.w*.12;`,
  }); m.name = 'aurora-block'; m.userData.noCaustics = m.userData.noWet = m.userData.noSSR = true; return m;
}
export { merge as mergeGeometry };
