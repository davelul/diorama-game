/**
 * The ground of the Cinders. The kit's paint gets a second coat: dunes of ash with a lit back and a blue front, the glow that creeps up the banks of the melt, shapes of light at every landmark.
 * Everything cold is blue or violet and darker than the middle; everything hot is a narrow line. That is what keeps red danger marks legible here.
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { U } from '@/render/shared';
import type { Terrain } from '@/kit/terrain';
import { POOL_GLSL, Pools } from '../kit/pools';
import { HALF, meltD } from './land';

const ink = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
export const uAsh = { tTracks: { value: null as THREE.Texture | null }, tPool: { value: null as THREE.Texture | null }, uPoolHalf: { value: HALF }, tMelt: { value: null as THREE.Texture | null }, /** 0..1.5 how hot the melt is just now */ uHeat: { value: 1 } };
export const pools = (): Pools => new Pools(HALF);
/** distance to the melt as a small texture: 0.5 = its edge, 8 units either way */
export function meltTexture(): THREE.DataTexture { const n = 256, d = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2 * HALF, z = ((j + 0.5) / n - 0.5) * 2 * HALF; d[j * n + i] = Math.max(0, Math.min(255, Math.round((meltD(x, z) / 16 + 0.5) * 255))); } const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

export function paintAsh(T: Terrain): void {
  const mat = T.mesh.material as THREE.MeshStandardMaterial; patchMaterial(mat, ...(mat.userData.patches as Patch[]), {
    key: 'cinders-ash', uniforms: { ...uAsh, tNoise2: U.tNoise },
    fragPars: /* glsl */`${POOL_GLSL} uniform sampler2D tTracks, tNoise2, tMelt; uniform float uHeat; vec2 aSl; vec3 aAlb, aHot;
      const vec3 ASH = ${ink('#6c6b92')}, ASH_L = ${ink('#928fb0')}, ASH_D = ${ink('#514f7a')}, SOOT = ${ink('#343154')}, PLATE = ${ink('#48466c')}, PLATE_L = ${ink('#57557e')};`,
    fragColor: /* glsl */`
      vec2 xz = vWPos.xz; vec4 tr = texture2D(tTracks, xz/${(HALF * 2).toFixed(1)} + .5); vec3 base = diffuseColor.rgb; vec2 rp = vec2(dot(xz, vec2(.98, .17)), dot(xz, vec2(-.17, .98)));
      float isAsh = smoothstep(.100, .125, gdB.g)*smoothstep(.04, .09, gdB.b - gdB.r), isPlate = smoothstep(.095, .080, gdB.g)*smoothstep(.02, .05, gdB.b - gdB.r), n1 = texture2D(tNoise2, xz*.027).a, big = texture2D(tNoise2, rp*vec2(.0095, .034)).r, fin = texture2D(tNoise2, rp*vec2(.028, .095) + .37).r, mid = smoothstep(13., 26., length(xz + vec2(0., 2.)));
      { float lost = smoothstep(.50, .61, texture2D(tNoise2, xz*.019 + .3).r); tr.ba *= 1. - lost; aSl = (tr.rg - .5)*2.5*(1. - lost)*isAsh; }
      // ash lies in long tongues, two tones, quiet in the middle
      float q = (big*.78 + fin*.22)*3.2, cw = fwidth(q), k = fract(q), calm = smoothstep(.34, .58, n1)*smoothstep(.45, .12, cw), back = smoothstep(.34, .95, k)*(1. - smoothstep(1. - max(cw*1.2, .015), 1., k)); vec3 a = mix(ASH, ASH_D, back*(.35 + .55*calm)*(.40 + .60*mid));
      vec3 wn = normalize(vWNrm); float wob = (fin - .5)*.05; a = mix(a, ASH_L, celStep(.045, -wn.x*.95 - wn.z*.3 + wob, .006)*.80); a = mix(a, ASH_D, celStep(.075, wn.x*.95 + wn.z*.3 + wob, .008)*.80); a = mix(a, SOOT, celStep(.07, 1. - wn.y, .008)*step(0., wn.x)*.45);
      a = mix(a, ASH_D, celStep(.17, tr.b, .05)*.55); a = mix(a, ASH_L, celStep(.55, tr.b + (fin - .5)*.10, .04)*.7);
      // cooled melt: one dark sheet, a few ropes where it wrinkled, its cracks only hinted at
      vec3 pl = mix(PLATE, PLATE_L, celStep(.52, texture2D(tNoise2, xz*.035 + .2).r + (fin - .5)*.3, .02)); { float r = fract(texture2D(tNoise2, xz*.022 + .6).a*7.), w = fwidth(r); pl = mix(pl, PLATE*.80, smoothstep(.10 + w, .04, abs(r - .5))*smoothstep(.5, .2, w)*.8); } pl = mix(pl, base, .22);
      vec3 c = mix(mix(base, landDeep(pl, gdO), isPlate), landDeep(a, gdO), isAsh);
      // the banks: burnt black, then the light of the melt in two narrow steps
      float m = -(texture2D(tMelt, xz/${(HALF * 2).toFixed(1)} + .5).r - .5)*16. + (fin - .5)*.8; c = mix(c, SOOT*.72, celStep(-1.35, -m, .05)*.8); c = mix(c, SOOT*.45, celStep(-.5, -m, .05)*.7);
      aHot = ${ink('#ff5a1e')}*(.16*smoothstep(3.1, 2.9, m) + .30*smoothstep(1.75, 1.6, m) + .55*smoothstep(.62, .5, m))*uHeat*mix(.55, 1., uNight);
      c *= mix(vec3(1.), vec3(.50, .48, .60), uNight); aAlb = c; diffuseColor.rgb = c;`,
    fragNormal: /* glsl */`{ vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix) - vec3(aSl.x, 0., aSl.y)*.5); normal = normalize((viewMatrix*vec4(wn, 0.)).xyz); }`,
    fragLight: /* glsl */`reflectedLight.indirectDiffuse += poolLight(vWPos.xz)*uNight*2.6*(aAlb + .03) + aHot*(aAlb*1.6 + .035);`,
  });
}
