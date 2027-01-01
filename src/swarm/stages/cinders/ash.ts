/**
 * The ground of the Cinders. The kit's paint gets a second coat: dunes of ash with a lit back and a blue front, the glow that creeps up the banks of the melt, shapes of light at every landmark.
 * Everything cold is blue or violet and darker than the middle; everything hot is a narrow line. That is what keeps red danger marks legible here.
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { U } from '@/render/shared';
import type { Terrain } from '@/kit/terrain';
import { POOL_GLSL, Pools } from '../kit/pools';
import { HALF, grey, meltD, soot } from './land';

const ink = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
export const uAsh = { tTracks: { value: null as THREE.Texture | null }, tPool: { value: null as THREE.Texture | null }, uPoolHalf: { value: HALF }, tMelt: { value: null as THREE.Texture | null }, tCrack: { value: null as THREE.Texture | null }, /** 0..1.5 how hot the melt is just now */ uHeat: { value: 1 } };
export const pools = (): Pools => new Pools(HALF);
/** what the ground has to know, as a small texture: r = distance to the melt (0.5 = its edge, 8 units either way), g = soot, b = pale drifts (above 0.5 = on them) */
export function meltTexture(): THREE.DataTexture { const n = 384, d = new Uint8Array(n * n * 4), b = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255))); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2 * HALF, z = ((j + 0.5) / n - 0.5) * 2 * HALF; d.set([b(meltD(x, z) / 16 + 0.5), b(soot(x, z) * 0.5 + 0.5), b(grey(x, z) * 0.5 + 0.5), 255], (j * n + i) * 4); } const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

export function paintAsh(T: Terrain): void {
  const mat = T.mesh.material as THREE.MeshStandardMaterial; patchMaterial(mat, ...(mat.userData.patches as Patch[]), {
    key: 'cinders-ash2', uniforms: { ...uAsh, tNoise2: U.tNoise },
    fragPars: /* glsl */`${POOL_GLSL} uniform sampler2D tTracks, tNoise2, tMelt, tCrack; uniform float uHeat; vec2 aSl; vec3 aAlb, aHot, aEmb;
      const vec3 ASH = ${ink('#6c6b92')}, ASH_L = ${ink('#928fb0')}, ASH_D = ${ink('#514f7a')}, SOOT = ${ink('#343154')}, BLACK = ${ink('#3e3a64')}, BLACK_L = ${ink('#4a4574')}, GREY = ${ink('#8f8aa8')}, GREY_L = ${ink('#aaa5bc')}, PLATE = ${ink('#48466c')}, PLATE_L = ${ink('#57557e')};`,
    fragColor: /* glsl */`
      vec2 xz = vWPos.xz; vec4 tr = texture2D(tTracks, xz/${(HALF * 2).toFixed(1)} + .5); vec3 base = diffuseColor.rgb; vec2 rp = vec2(dot(xz, vec2(.98, .17)), dot(xz, vec2(-.17, .98)));
      float isAsh = smoothstep(.100, .125, gdB.g)*smoothstep(.04, .09, gdB.b - gdB.r), isPlate = smoothstep(.095, .080, gdB.g)*smoothstep(.02, .05, gdB.b - gdB.r), n1 = texture2D(tNoise2, xz*.027).a, big = texture2D(tNoise2, rp*vec2(.0062, .0205)).r, fin = texture2D(tNoise2, rp*vec2(.019, .060) + .37).r, mid = smoothstep(17., 31., length(xz + vec2(0., 2.)) + (n1 - .5)*9.);
      { float lost = smoothstep(.50, .61, texture2D(tNoise2, xz*.019 + .3).r); tr.ba *= 1. - lost; aSl = (tr.rg - .5)*2.5*(1. - lost)*isAsh; }
      // ash lies in long tongues, few and large, two tones; where most of the fighting is done they are only hinted at
      float q = (big*.84 + fin*.16)*2.3, cw = fwidth(q), k = fract(q), calm = smoothstep(.34, .58, n1)*smoothstep(.45, .12, cw), back = smoothstep(.34, .95, k)*(1. - smoothstep(1. - max(cw*1.2, .015), 1., k)); vec3 a = mix(ASH, ASH_D, back*(.30 + .50*calm)*(.26 + .62*mid));
      // two more large tones: soot, nearly black, and the pale ash that came down last, with a shaded lip where a drift ends
      vec4 md = texture2D(tMelt, xz/${(HALF * 2).toFixed(1)} + .5); float gy = md.b*2. - 1. + (fin - .5)*.42, so = md.g*2. - 1. + (fin - .5)*.36, sw = max(fwidth(so), .01);
      a = mix(a, ASH_D, smoothstep(-.17, -.15, gy)*(.18 + .26*mid)); a = mix(a, mix(GREY, GREY_L, smoothstep(.36, .38, gy + (big - .5)*.5)*.8), smoothstep(0., .02, gy)*(.26 + .46*mid));
      float dark = smoothstep(-sw, sw, so)*(.34 + .50*mid); a = mix(a, mix(BLACK, BLACK_L, smoothstep(.52, .54, fin + (n1 - .5)*.4)), dark);
      vec3 wn = normalize(vWNrm); float wob = (fin - .5)*.05; a = mix(a, ASH_L, celStep(.045, -wn.x*.95 - wn.z*.3 + wob, .006)*(.80 - .55*dark)); a = mix(a, ASH_D, celStep(.075, wn.x*.95 + wn.z*.3 + wob, .008)*.80); a = mix(a, SOOT, celStep(.07, 1. - wn.y, .008)*step(0., wn.x)*.45);
      a = mix(a, ASH_D, celStep(.17, tr.b, .05)*.55); a = mix(a, ASH_L, celStep(.55, tr.b + (fin - .5)*.10, .04)*.7);
      // cooled melt: one dark sheet, a few ropes where it wrinkled, its cracks only hinted at
      vec3 pl = mix(PLATE, PLATE_L, celStep(.52, texture2D(tNoise2, xz*.035 + .2).r + (fin - .5)*.3, .02)); { float r = fract(texture2D(tNoise2, xz*.022 + .6).a*7.), w = fwidth(r); pl = mix(pl, PLATE*.80, smoothstep(.10 + w, .04, abs(r - .5))*smoothstep(.5, .2, w)*.8); } pl = mix(pl, base, .22);
      vec3 c = mix(mix(base, landDeep(pl, gdO), isPlate), landDeep(a, gdO), isAsh);
      // the banks: burnt black, then the light of the melt in two narrow steps
      float m = -(md.r - .5)*16. + (fin - .5)*.8; c = mix(c, SOOT*.72, celStep(-1.35, -m, .05)*.8); c = mix(c, SOOT*.45, celStep(-.5, -m, .05)*.7);
      aHot = ${ink('#ff5a1e')}*(.16*smoothstep(3.1, 2.9, m) + .30*smoothstep(1.75, 1.6, m) + .55*smoothstep(.62, .5, m))*uHeat*mix(.55, 1., uNight);
      // the heat goes on under the crust: cracks that glow at the bank, dull further out, and are only dark lines at last
      { float px = length(fwidth(xz))*.5 + 1e-4, far = m + (n1 - .5)*5., h = smoothstep(7.6, 1.2, far)*step(.3, m), dead = smoothstep(6.8, 4.6, far)*smoothstep(7.6, 6., m)*step(.3, m); vec4 k = texture2D(tCrack, xz*.045); float d = min(k.r*2.47, (k.g*2.47 + .10)*mix(3., 1., smoothstep(4.4, 2.6, far))), w = .018 + .070*h, line = smoothstep(w + px, w - px*.5, d)*min(1., w/(px*.7));
        c = mix(c, SOOT*.42, smoothstep(w + .11 + px, w + .05, d)*dead*.75); aEmb = mix(vec3(.62, .06, .02), vec3(1.25, .36, .07), smoothstep(.45, .9, h))*line*smoothstep(.02, .55, h)*uHeat*mix(.6, 1., uNight); }
      c *= mix(vec3(1.), vec3(.66, .58, .76), uNight); aAlb = c; diffuseColor.rgb = c;`,
    fragNormal: /* glsl */`{ vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix) - vec3(aSl.x, 0., aSl.y)*.5); normal = normalize((viewMatrix*vec4(wn, 0.)).xyz); }`,
    fragLight: /* glsl */`reflectedLight.indirectDiffuse += poolLight(vWPos.xz)*uNight*2.6*(aAlb + .03) + aHot*(aAlb*1.6 + .035) + aEmb;`,
  });
}
