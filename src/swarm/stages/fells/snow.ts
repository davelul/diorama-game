/**
 * What one walks on. The kit's ground gets a second coat (`paintSnow`): long tongues the wind has laid, trodden ways, ski tracks, and after dark a deep blue in which pests stay the brightest things.
 * The lake is a sheet of its own (`Lake`): black-blue ice with cracks that go down like curtains, so that they shift against each other as one walks, the lights of the north in it, and somebody large underneath.
 * Where the slab is sawn through the lake one sees the ice and the water under it.
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { U } from '@/render/shared';
import { outlineSdf, type Terrain } from '@/kit/terrain';
import { Cutter, skirt } from '@/levels/aurora/snowfield';
import { noise2 } from '@/core/math';
import { POOL_GLSL, Pools } from '../kit/pools';
import { BOUNDS, HALF, ICE_THICK, ICE_Y, deep, ground, lakeD } from './land';

const ink = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** light drawn on the ground at every landmark, see art.ts */
export const pools = (): Pools => new Pools(HALF);
export const uFells = {
  tPool: { value: null as THREE.Texture | null }, uPoolHalf: { value: HALF },
  tIce: { value: null as THREE.Texture | null }, tTracks: { value: null as THREE.Texture | null },
  /** strength of the northern lights 0..1, how fast they burn just now */ uAur: { value: new THREE.Vector4(0, 1, 0, 0) },
  /** the squall: x, z of the middle of its front, heading; w = strength */ uGust: { value: new THREE.Vector4(0, 0, 0, 0) }, uGustR: { value: 9 },
  /** the lane it takes: x, z where it begins; z = he is about to (0..1), w = he does */ uLane: { value: new THREE.Vector4(0, 0, 0, 0) }, /** heading, length */ uLaneD: { value: new THREE.Vector2(Math.PI / 2, 90) },
  /** what swims under the ice: x, z, heading, length */ uFish: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uSwim: { value: 0 },
};
/** the lights of the north as they stand over the plain: two ribbons, seen from below, and the glow they lay on the snow */
export const SKY_GLSL = /* glsl */`
uniform vec4 uAur; uniform sampler2D tNoise2;
const vec3 AUR_G = vec3(.10, .92, .50), AUR_T = vec3(.06, .42, .72), AUR_V = vec3(.44, .16, .80);
float ribZ(float k, float x){ float t = uTime*.035; return (k < .5 ? -14. : 17.) + 9.*sin(x*.045 + t + k*2.1) + 4.*sin(x*.105 - t*1.4 + k*4.); }
/** q = where one looks on the ceiling of the sky */
vec3 aurSky(vec2 q){ vec3 s = vec3(0.); if (uAur.x < .003) return s; for (int i = 0; i < 2; i++){ float k = float(i), d = q.y - ribZ(k, q.x), n = textureLod(tNoise2, vec2(q.x*.020 + uTime*.004*(k*2. - 1.), .2 + k*.4), 0.).r, r = textureLod(tNoise2, vec2(q.x*.075 - uTime*.006, .7 + k*.2), 1.).r, H = 13. + 9.*r;
    float v = d/H; if (v < 0. || v > 1.) continue; vec3 c = mix(mix(AUR_G*1.25, AUR_G*.8, smoothstep(.05, .09, v)), AUR_T*.75, smoothstep(.36, .42, v)); c = mix(c, AUR_V*.6, smoothstep(.64, .70, v)); s += c*smoothstep(0., .015, v)*smoothstep(1., .85, v)*smoothstep(.30, .58, n)*(k < .5 ? 1. : .7); } return s*uAur.x*uAur.y; }
/** and what they lay on the snow: broad bands that wander slantwise over the whole plain, green with a violet hem, each in two clean steps; along their way they fade and come again */
vec3 aurOnSnow(vec3 p, vec3 n){ if (uAur.x < .003) return vec3(0.); float x = p.x*.88 + p.z*.47, z = p.z*.88 - p.x*.47, y = z - uTime*.55 + 11.*sin(x*.043 + uTime*.035) + 5.*sin(x*.097 - uTime*.05) + (texture2D(tNoise2, p.xz*.012 + uTime*.0012).r - .5)*10., id = floor(y/46.), d = y - (id + .5)*46., w = 9.5 + 3.5*sin(x*.061 - uTime*.04 + id*3.), e = .35;
  float a = smoothstep(w + e, w - e, abs(d)), b = smoothstep(w*.52 + e, w*.52 - e, abs(d + 1.5)), h = smoothstep(w + 4.6 + e, w + 4.6 - e, abs(d - 1.4)) - a, on = .30 + .70*smoothstep(.34, .54, texture2D(tNoise2, vec2(x*.0075 + id*.37, .31 + uTime*.0016)).r); vec3 c = mix(AUR_G, AUR_T, .06 + .26*step(.5, fract(id*.5)));
  return (c*(.55*a + .65*b) + AUR_V*.90*max(h, 0.))*on*(.62 + .38*n.y)*.62*uAur.x*uAur.y; }
`;
const PAINT = /* glsl */`
const vec3 SNOW = ${ink('#dfe9fa')}, SNOW_B = ${ink('#c3d3f5')}, SNOW_V = ${ink('#a9b7ec')}, ROAD = ${ink('#f1f0f6')}, ROAD_B = ${ink('#cfc6e2')};
const vec3 ICE_W = ${ink('#dff4f8')}, ICE_A = ${ink('#a6dde9')}, ICE_B = ${ink('#6bbcd8')}, ICE_C = ${ink('#3c8fbd')}, ICE_D = ${ink('#24669a')}, ICE_E = ${ink('#174672')};
uniform vec4 uGust, uLane; uniform float uGustR; uniform vec2 uLaneD;
float iceLine(float d, float h, float fw){ float w = max(h, fw*.6); return smoothstep(w + fw*.7, w - fw*.7, d)*min(1., h/(fw*.6)); }
/** how hard the squall blows here */
float gustAt(vec2 p){ if (uGust.w < .003) return 0.; vec2 d = vec2(sin(uGust.z), cos(uGust.z)), q = p - uGust.xy; float a = dot(q, d), s = abs(dot(q, vec2(d.y, -d.x))); return uGust.w*smoothstep(uGustR + 1.5, uGustR - 3., s)*smoothstep(3., -1., a)*smoothstep(-22., -6., a); }
/** snow that runs along the ground with the wind */
float spindrift(vec2 p, float k){ float n = texture2D(tNoise2, vec2(p.x*.017 - uTime*.085, p.y*.115 + .03*sin(p.x*.11 + uTime*.4))).r, m = texture2D(tNoise2, p*.011 + vec2(-uTime*.012, .4)).g; return smoothstep(.60 - .10*k, .66 - .08*k, n)*smoothstep(.40 - .3*k, .62 - .3*k, m); }
/** snow that runs along the giant's lane, head first: x = the snow, y = its shadow. Brush strokes in rows before he blows; while he does only round the front; and along both sides a seam of drift */
vec2 laneDrift(vec2 p){ float warn = uLane.z, k = max(warn, uLane.w); if (k < .003) return vec2(0.); vec2 d = vec2(sin(uLaneD.x), cos(uLaneD.x)), q = p - uLane.xy; float a = dot(q, d), s = dot(q, vec2(d.y, -d.x)), fw = fwidth(s) + 1e-4; if (abs(s) > uGustR + 2. || a < -4. || a > uLaneD.y + 6.) return vec2(0.);
  float ends = smoothstep(-4., 4., a)*smoothstep(uLaneD.y + 6., uLaneD.y - 6., a), front = dot(p - uGust.xy, d), blow = uLane.w*smoothstep(-26., -8., front)*smoothstep(15., 9., front); vec2 o = vec2(0.);
  for (int i = 0; i < 2; i++){ float fi = float(i), w = 1.5 + .8*fi, y = s/w + .22*sin(a*.13 + fi*2.) + fi*.37, id = floor(y), v = (fract(y) - .5)*w, h = fract(sin(id*12.9898 + fi*78.2)*437.585), L = 10. + 8.*h, u = (a - uTime*(12. + 9.*h))/L + h*13., c = floor(u), f = u - c, on = step(.36, fract(sin(id*3.1 + c*1.7 + fi)*437.585)), g = (.24 + .10*h)*smoothstep(.04, .80, f)*smoothstep(.93, .84, f);
    o = max(o, on*smoothstep(0., .06, g)*vec2(smoothstep(g + fw, g - fw, abs(v)), smoothstep(g + fw, g - fw, abs(v - .30))*.8)); }
  o *= smoothstep(uGustR + .2, uGustR - .8, abs(s))*max(warn*.9, blow*.8);
  float e = abs(s) - uGustR + .28*sin(a*.37 - uTime*3.) + .16*sin(a*.93 - uTime*6.), n = texture2D(tNoise2, vec2(a*.021 - uTime*.30, s > 0. ? .2 : .7)).r, t = .30*smoothstep(.34, .60, n); o = max(o, smoothstep(0., .08, t)*max(warn, uLane.w)*vec2(smoothstep(t + fw, t - fw, abs(e)), smoothstep(t + fw, t - fw, abs(e - .34))*.8)); return o*ends; }
`;
const NIGHT = 'vec3(.160, .232, .430)';

/** lay the second coat on the kit's ground (call before the ground is cut into squares) */
export function paintSnow(T: Terrain): void {
  const mat = T.mesh.material as THREE.MeshStandardMaterial; patchMaterial(mat, ...(mat.userData.patches as Patch[]), {
    key: 'fells-snow', uniforms: { ...uFells, tNoise2: U.tNoise },
    fragPars: /* glsl */`${SKY_GLSL}${PAINT}${POOL_GLSL} uniform sampler2D tTracks; vec2 fSl; vec3 fAlb; float fSn;`,
    fragColor: /* glsl */`
      vec2 xz = vWPos.xz; vec4 tr = texture2D(tTracks, xz/${(HALF * 2).toFixed(1)} + .5); fSl = (tr.rg - .5)*2.5; fSn = smoothstep(.54, .64, gdB.g); { float lost = smoothstep(.50, .61, texture2D(tNoise2, xz*.019 + .7).r); tr.ba *= 1. - lost; fSl *= 1. - lost; }
      vec2 rp = vec2(dot(xz, vec2(.99, .12)), dot(xz, vec2(-.12, .99))); float n1 = texture2D(tNoise2, xz*.031).a, big = texture2D(tNoise2, rp*vec2(.0085, .030)).r, fin = texture2D(tNoise2, rp*vec2(.026, .085) + .37).r, mid = smoothstep(14., 27., length(xz + vec2(0., 2.)));
      // tongues: a soft blue back and one crisp edge; quiet in the middle of the plain
      float q = (big*.78 + fin*.22)*3.4, cw = fwidth(q), k = fract(q), calm = smoothstep(.34, .58, n1)*smoothstep(.45, .12, cw), back = smoothstep(.30, .95, k)*(1. - smoothstep(1. - max(cw*1.2, .015), 1., k));
      vec3 snow = mix(SNOW, SNOW_B, back*(.30 + .60*calm)*(.45 + .55*mid)); snow = mix(snow, SNOW_V, celStep(.80, k, .02)*back*calm*.38*mid);
      // where people went
      float road = tr.b, sunny = dot(fSl, uCelDir.xz); snow = mix(snow, SNOW_V, celStep(.17, road, .05)*.70); float R = celStep(.55, road + (fin - .5)*.10, .04); snow = mix(snow, ROAD, R*.9); snow = mix(snow, mix(SNOW_V, ROAD_B, R), celStep(.36, tr.a, .05)*(.45 + .35*R));
      snow = mix(snow, ICE_W, celStep(.16, sunny, .04)*(1. - R)*.5);
      // drifts: the long back lies in the light, the steep front in one clear blue
      { vec3 wn = normalize(vWNrm); float wob = (fin - .5)*.05; snow = mix(snow, vec3(1.)*ROAD, celStep(.045, -wn.x*.95 - wn.z*.3 + wob, .006)*.75); snow = mix(snow, SNOW_V, celStep(.075, wn.x*.95 + wn.z*.3 + wob, .008)*.62); snow = mix(snow, SNOW_V*.86, celStep(.055, 1. - wn.y, .008)*step(0., wn.x)*.8); }
      vec3 col = mix(diffuseColor.rgb, landDeep(snow, gdO), fSn);
      float g = gustAt(xz); col = mix(col, SNOW*1.04, spindrift(xz, g)*(.16*mid + .10 + .35*g)*(1. - uNight*.2)*fSn); vec2 ld = laneDrift(xz)*fSn;
      // heather after dark is plum, not olive
      { float l = dot(col, vec3(.30, .50, .20)); col = mix(col, l*vec3(1.12, .74, 1.16), .6*uNight*(1. - fSn)); } col = mix(mix(col, SNOW_V*.92, ld.y*.8), vec3(1.10), ld.x);
      col *= mix(vec3(1.), mix(mix(vec3(.36, .31, .40), ${NIGHT}, fSn), vec3(.34, .42, .62), R*fSn*.55), uNight);
      fAlb = col; diffuseColor.rgb = col;`,
    fragNormal: /* glsl */`{ vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix) - vec3(fSl.x, 0., fSl.y)*.5*fSn); normal = normalize((viewMatrix*vec4(wn, 0.)).xyz); }`,
    fragLight: /* glsl */`{ vec3 wn = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += aurOnSnow(vWPos, wn)*mix(fAlb*.35, fAlb*.4 + .105, fSn) /* on nearly white snow, so that green stays green */ + poolLight(vWPos.xz)*uNight*3.0*fAlb; }`,
  });
}

const rim = (x: number, z: number): number => -outlineSdf(BOUNDS, x, z);
export class Lake {
  readonly group = new THREE.Group(); private geos: THREE.BufferGeometry[] = []; private swim: { x: number; z: number; rx: number; rz: number; w: number; len: number; ph: number }[] = [{ x: 27, z: 38, rx: 13, rz: 8.4, w: 0.085, len: 7.4, ph: 0.4 }, { x: 31, z: 34, rx: 8, rz: 6, w: -0.12, len: 2.7, ph: 2 }, { x: 19, z: 44, rx: 7, rz: 7, w: 0.14, len: 2.2, ph: 4 }];
  constructor() {
    const c = Cutter.grid(0, 12, HALF, HALF, 1).cut(rim).cut((x, z) => lakeD(x, z) + 0.8).pack(), n = c.x.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { P.set([c.x[i], ICE_Y, c.z[i]], i * 3); N[i * 3 + 1] = 1; S[i * 2] = lakeD(c.x[i], c.z[i]); S[i * 2 + 1] = deep(c.x[i], c.z[i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 2)); g.setIndex(c.tri);
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.3 }), {
      key: 'fells-ice', uniforms: { ...uFells, tNoise2: U.tNoise }, vertexPars: 'attribute vec2 aS; varying vec2 vS;', vertexPos: 'vS = aS;',
      fragPars: /* glsl */`${SKY_GLSL}${PAINT}${POOL_GLSL} uniform sampler2D tTracks, tIce; uniform vec4 uFish[3]; uniform float uSwim; varying vec2 vS; vec3 fAlb, fGlow; float fI;
        /** a char, seen from above: x = body, y = the pale edge of its fins */
        vec2 fish(vec2 p, vec4 f, float t){ vec2 d = vec2(sin(f.z), cos(f.z)), q = p - f.xy; float a = dot(q, d)/f.w, s = dot(q, vec2(d.y, -d.x))/f.w; if (abs(a) > .62 || abs(s) > .34) return vec2(0.); s += .050*sin(a*5. + t*2.2)*smoothstep(.30, -.5, a); float e = fwidth(s) + .003, u = clamp((.46 - a)/.86, 0., 1.);
          float w = .135*sqrt(max(0., 1. - pow(1. - min(u*2.6, 1.), 2.)))*mix(1., .16, smoothstep(.22, 1., u)), body = smoothstep(e, -e, abs(s) - w)*step(-.42, a); float k = (-.36 - a)/.16, tail = step(0., k)*step(k, 1.)*smoothstep(e, -e, abs(s) - (.022 + .13*k))*smoothstep(-e, e, abs(s) - (k - .55)*.20), fin = smoothstep(e, -e, abs(abs(s) - .15) - .055*(1. - abs(a - .14 + (abs(s) - .10)*1.1)/.075))*step(abs(a - .14 + (abs(s) - .10)*1.1), .075);
          return vec2(max(body, max(tail, fin)), max(max(tail, fin)*.9, body*smoothstep(w*.25, w*.95, abs(s)))); }`,
      fragColor: /* glsl */`
        vec2 xz = vWPos.xz; float fw = length(fwidth(xz))*.7 + 1e-4; vec4 tr = texture2D(tTracks, xz/${(HALF * 2).toFixed(1)} + .5); vec3 V = normalize(cameraPosition - vWPos), rd = refract(-V, vec3(0., 1., 0.), 1./1.31); vec2 off = rd.xz/max(-rd.y, .45);
        vec2 rp = vec2(dot(xz, vec2(.99, .12)), dot(xz, vec2(-.12, .99))); float n1 = texture2D(tNoise2, xz*.037).r, n2 = texture2D(tNoise2, xz*.021 + .3).a, big = texture2D(tNoise2, rp*vec2(.012, .040) + .2).r, fin = texture2D(tNoise2, rp*vec2(.030, .11) + .37).r;
        // down through the ice: how deep the water is, the fish, then the cracks as curtains that hang from the surface
        float th = vS.y*.78 + (n2 - .5)*.50; vec3 c = mix(ICE_B, ICE_C, celStep(.24, th, .012)); c = mix(c, ICE_D, celStep(.48, th, .012)); c = mix(c, ICE_E, celStep(.76, th, .012)); fGlow = vec3(0.);
        for (int i = 0; i < 3; i++){ vec2 f = fish(xz + off*(1.5 + .3*float(i)), uFish[i], uSwim + float(i)*2.); c = mix(c, mix(${ink('#1f5a80')}, ${ink('#9fe6dc')}, f.y*.8), f.x*.9); fGlow += vec3(.06, .50, .46)*f.y + vec3(.02, .16, .18)*f.x; }
        // a crack is one line on top (never thinner than two texels of its map, or it breaks into dots) and, from it, one broad soft curtain that slides against it as one walks; no row of thin ones
        { vec4 d1 = texture2D(tIce, (xz + off*.15)*.034), d2 = texture2D(tIce, (xz + off*.95)*.034); float w1 = .15 + .26*d1.a*d1.a, w2 = .26 + .34*d2.a*d2.a; c = mix(c, ICE_A, smoothstep(w2, 0., d2.r*3.27)*.16*smoothstep(.1, .3, d2.a)); c = mix(c, ICE_A, smoothstep(w1, w1*.15, d1.r*3.27)*.42); }
        vec4 s0 = texture2D(tIce, xz*.034), s1 = texture2D(tIce, (xz + off*.7).yx*.052 + vec2(.37, .11)); c = mix(c, ICE_A, iceLine(s1.g*2.14, .03 + .10*s1.a*s1.a, fw)*.30); c = mix(c, ICE_A, celStep(.30, s1.b, .05)*.42*smoothstep(.10, .03, fw)); c = mix(c, ICE_W, smoothstep(.085 + .075*s0.a*s0.a + fw*.5, .012, s0.r*3.27)*.85);
        { float g = dot(xz + V.xz*2.4, vec2(.80, -.60))*.052 + (n1 - .5)*.02, s = fract(g), gw = max(fwidth(g), .004); c = mix(c, ICE_A, (celStep(.70, s, gw) - celStep(.86, s, gw))*smoothstep(.42, .54, big)*.22); }
        // snow that has stayed lying on it, most of it along the shore
        float f = (big*.62 + fin*.38) - .16 + .46*smoothstep(2.6, 0., vS.x) - .30*tr.a, w = max(fwidth(f), .004), sn = smoothstep(.605 - w, .605 + w, f); vec3 snow = mix(SNOW, SNOW_B, smoothstep(.70, .605, f)*.55); float road = tr.b*smoothstep(.2, .5, tr.b); snow = mix(snow, SNOW_V, celStep(.17, tr.b, .05)*.6); sn = max(sn, celStep(.42, tr.b + (fin - .5)*.2, .04)*.9);
        c = mix(c, ICE_W, smoothstep(.605 - w - .030, .605 - w - .022, f)*(1. - sn)*.55); vec3 col = mix(c, snow, sn); fI = 1. - sn; fGlow *= fI;
        float gu = gustAt(xz); col = mix(col, SNOW, spindrift(xz, gu)*(.22 + .35*gu)); { vec2 ld = laneDrift(xz); col = mix(mix(col, ICE_D, ld.y*.5), vec3(1.10), ld.x); }
        col *= mix(vec3(1.), mix(${NIGHT}, vec3(.34, .47, .70), fI), uNight); fAlb = col; diffuseColor.rgb = col;`,
      fragRough: 'roughnessFactor = mix(.95, .30, fI);', fragEmissive: 'totalEmissiveRadiance += fGlow*uNight*.55;',
      fragLight: /* glsl */`{ vec3 wn = vec3(0., 1., 0.); reflectedLight.indirectDiffuse += (aurOnSnow(vWPos, wn)*(1. - .6*fI) + poolLight(vWPos.xz)*uNight*3.0)*fAlb; if (fI > .01){ vec3 V = normalize(cameraPosition - vWPos), r = reflect(-V, wn); float wob = (texture2D(tNoise2, vWPos.xz*.05).g - .5)*5.; reflectedLight.indirectSpecular += aurSky(vWPos.xz + r.xz/max(r.y, .15)*26. + wob)*fI*(.10 + .75*pow(1. - V.y, 2.)); } }`,
    }); mat.name = 'fells-ice'; mat.userData.ink = 0; mat.userData.noWet = mat.userData.noCaustics = true;
    const top = new THREE.Mesh(g, mat); top.name = 'lake'; top.receiveShadow = true; top.userData.noContact = true; this.group.add(top); this.geos.push(g);
    // the cut: ice, then water down to the floor
    const edges = c.rim().filter(([a, b]) => rim((c.x[a] + c.x[b]) / 2, (c.z[a] + c.z[b]) / 2) < 0.02 && lakeD(c.x[a], c.z[a]) > -0.6), sk = skirt(c, edges, () => ICE_Y, (x, z) => Math.min(ground(x, z), ICE_Y) - 0.05, { rows: 5, relief: (x, y) => 0.02 + 0.05 * (noise2(x * 0.8, y * 3) - 0.5) });
    const wm = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.35 }), { key: 'fells-cut', uniforms: { ...uFells, tNoise2: U.tNoise }, vertexPars: 'attribute float aTop, aExtra;',
      fragPars: /* glsl */`${SKY_GLSL}${PAINT} uniform sampler2D tIce; vec3 fGlow;`, fragColor: /* glsl */`{ float d = ${ICE_Y.toFixed(2)} - vWPos.y, s = vWPos.x + vWPos.z, a = texture2D(tNoise2, vec2(s*.022, .23)).r, fw = length(fwidth(vWPos))*.7; vec4 k = texture2D(tIce, vec2(s*.050, vWPos.y*.09 + .3));
        vec3 ic = mix(ICE_W, ICE_A, celStep(.16, d + (a - .5)*.1, .01)); ic = mix(ic, ICE_B, celStep(.36, d + (a - .5)*.2, .01)); ic = mix(ic, ICE_W, iceLine(k.r*2.2, .015 + .05*k.a, fw)*.8); vec3 w = mix(ICE_C, ICE_D, celStep(1.15, d + (a - .5)*.5, .01)); w = mix(w, ICE_E, celStep(1.95, d + (a - .5)*.6, .01)); float I = celStep(${ICE_THICK.toFixed(2)}, d + (a - .5)*.16, .01); w = mix(ICE_B, w, celStep(${(ICE_THICK + 0.07).toFixed(2)}, d + (a - .5)*.16, .01));
        vec3 c = mix(ic, w, I); diffuseColor.rgb = c*mix(vec3(1.), vec3(.56, .70, .90), uNight); fGlow = c*I; }`, fragEmissive: 'totalEmissiveRadiance += fGlow*mix(.10, .24, uNight);' }); wm.userData.ink = 0; wm.name = 'fells-cut'; wm.side = THREE.DoubleSide;
    const wall = new THREE.Mesh(sk, wm); wall.name = 'lake-cut'; wall.userData.noContact = true; this.group.add(wall); this.geos.push(sk);
  }
  update(t: number): void {
    uFells.uSwim.value = t; this.swim.forEach((f, i) => { const a = t * f.w * (1 + 0.0001) + f.ph + 0.5 * Math.sin(t * 0.07 + f.ph), b = a + Math.sign(f.w) * 0.02, x = f.x + f.rx * Math.sin(a), z = f.z + f.rz * Math.cos(a) * (0.8 + 0.2 * Math.sin(a * 2 + 1)), x1 = f.x + f.rx * Math.sin(b), z1 = f.z + f.rz * Math.cos(b) * (0.8 + 0.2 * Math.sin(b * 2 + 1)); uFells.uFish.value[i].set(x, z, Math.atan2(x1 - x, z1 - z), f.len); });
  }
  dispose(): void { for (const g of this.geos) g.dispose(); }
}
