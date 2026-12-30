/** Sand: clean shapes with one crisp edge that wanders with the sun, a few brushed ripples, the after-glow at dusk, and what blows off the ridges. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { buildTerrain, mask as m, type Mask, type Terrain } from '@/kit/terrain';
import { noiseTex } from '@/kit/terrain/bank';
import { clamp01, smooth } from '@/core/math';
import { STRATA_GLSL } from './strata';
import { CRESTS, REPOSE, WIND, bored, ground, lee, pool, rock } from './land';
import { shadePatch, type Cloth } from './shade';

export interface Sand { terrain: Terrain; /** 0..1 heat given back at dusk */ glow: { value: number }; dispose(): void }
const L_ROCK = 3;
export function laySand(engine: Engine, def: LevelDef, cloths: Cloth[], bazaar: Mask, garden: Mask): Sand {
  const stone: Mask = (x, z) => smooth(-0.35, 0.1, rock(x, z)), damp: Mask = (x, z) => smooth(1.34, 1.1, pool(x, z));
  const near = crestPoints(), byCrest = (x: number, z: number): boolean => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of near.get(key(x + a * S, z + b * S)) ?? []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < 0.04) return true; return false; };
  const T = buildTerrain(engine, def, {
    ground: bored, ledge: null, step: 0.25, keep: byCrest,
    layers: [
      { tex: 'sand', color: '#ebd0a0', bump: 0.16, scale: 1.3 },
      { tex: 'sand', color: '#ebc79c', bump: 0.16, scale: 1.7, mask: m.all(m.patches(0.028, 0.5, 0.10, 3), m.not(stone)) },              // rose drift
      { tex: 'dirt', color: '#f0d9b0', bump: 0.4, mask: bazaar },                                                                     // trodden hard
      { tex: 'sandstone', color: '#cf9270', bump: 0.8, mask: m.any(stone, m.all(m.onSlope(0.72, 0.95), (x, z) => (Math.hypot(x + 21.2, z + 3.4) < 5 || Math.hypot(x + 3.2, z + 14.7) < 4.6 ? 1 : 0))) },
      { tex: 'dirt', color: '#b98c5e', bump: 0.8, mask: garden },
      { tex: 'grass', tint: '#efe6a4', mask: m.any(m.all(damp, m.above(0.02, 0.05), m.patches(0.16, 0.44, 0.06, 2)), m.all(garden, m.patches(0.3, 0.45, 0.08, 9))) },
      { tex: 'sand', color: '#f0dcb6', bump: 0.4, mask: (x, z) => smooth(1.10, 1.0, pool(x, z)) },                                         // washed pale under water
    ],
    road: { tex: 'road', color: '#fbf2e0', rut: 0.7, soft: 0.3, wobble: 0.42, bump: 0.8 }, plot: { tex: 'dirt', color: '#eed5ac' }, macro: { a: '#fff6e2', b: '#faeae0', amount: 0.35 },
  });
  sharpen(T, near);
  const f = T.field, n = f.nx * f.nz, H = THREE.DataUtils.toHalfFloat, d = new Float32Array(n).fill(9), h = new Float32Array(n), R = 2.2, c = 0.125;
  for (const crest of CRESTS) for (let k = 0; k < crest.length - 1; k++) { const [ax, az, ha] = crest[k], [bx, bz, hb] = crest[k + 1], ux = bx - ax, uz = bz - az, l2 = ux * ux + uz * uz; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - f.x0) / c)), i1 = Math.min(f.nx - 1, Math.ceil((Math.max(ax, bx) + R - f.x0) / c)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - f.z0) / c)), j1 = Math.min(f.nz - 1, Math.ceil((Math.max(az, bz) + R - f.z0) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = f.x0 + i * c - ax, z = f.z0 + j * c - az, t = clamp01((x * ux + z * uz) / l2), dx = x - ux * t, dz = z - uz * t, q = Math.hypot(dx, dz), o = j * f.nx + i; if (q < Math.abs(d[o]) && q < R) { const ht = ha + (hb - ha) * t; const flat = smooth(0.3, 1.6, Math.min(f.road(ax + x, az + z), f.plot(ax + x, az + z))); d[o] = q * (ux * z - uz * x > 0 ? 1 : -1); h[o] = smooth(0.25, 0.9, ht) * flat; } } }
  // how far a spot stands above its surroundings, and the outline of every falling side (roads and pads cut into it)
  const wide = blur(blur(f.h, f.nx, f.nz, 11), f.nx, f.nz, 11);
  const px = new Uint16Array(n * 4); for (let j = 0, k = 0; j < f.nz; j++) for (let i = 0; i < f.nx; i++, k++) { px[k * 4] = H(d[k]); px[k * 4 + 1] = H(h[k]); px[k * 4 + 2] = H(Math.max(-1, Math.min(1, (f.h[k] - wide[k]) * 2.4))); const x = f.x0 + i * c, z = f.z0 + j * c, l = lee(x, z); px[k * 4 + 3] = H(l <= -1 ? -1 : Math.max(-1, Math.min(1, l, (Math.min(f.road(x, z), f.plot(x, z)) - 0.45) * 0.8))); }
  const crest = new THREE.DataTexture(px as Uint16Array<ArrayBuffer>, f.nx, f.nz, THREE.RGBAFormat, THREE.HalfFloatType); crest.minFilter = crest.magFilter = THREE.LinearFilter; crest.needsUpdate = true;
  const glow = { value: 0 }, mat = T.mesh.material as THREE.MeshStandardMaterial;
  patchMaterial(mat, ...(mat.userData.patches as Patch[]), sandPatch(crest, glow), shadePatch(cloths));
  return { terrain: T, glow, dispose() { crest.dispose(); T.dispose(); } };
}
/** box blur by running sums; radius in cells */
function blur(s: Float32Array, nx: number, nz: number, r: number): Float32Array {
  const a = new Float32Array(s.length), b = new Float32Array(s.length), w = 1 / (2 * r + 1);
  for (let j = 0; j < nz; j++) { const o = j * nx; let q = s[o] * r; for (let i = 0; i <= r; i++) q += s[o + Math.min(nx - 1, i)]; for (let i = 0; i < nx; i++) { a[o + i] = q * w; q += s[o + Math.min(nx - 1, i + r + 1)] - s[o + Math.max(0, i - r)]; } }
  for (let i = 0; i < nx; i++) { let q = a[i] * r; for (let j = 0; j <= r; j++) q += a[Math.min(nz - 1, j) * nx + i]; for (let j = 0; j < nz; j++) { b[j * nx + i] = q * w; q += a[Math.min(nz - 1, j + r + 1) * nx + i] - a[Math.max(0, j - r) * nx + i]; } }
  return b;
}
/** points along the crests, in cells of half a unit */
const S = 0.5, key = (x: number, z: number): number => Math.round(x / S) * 1000 + Math.round(z / S);
function crestPoints(): Map<number, [number, number][]> {
  const near = new Map<number, [number, number][]>();
  for (const c of CRESTS) for (let k = 0; k < c.length - 1; k++) for (let t = 0; t < 1; t += 0.12) { const h = c[k][2] + (c[k + 1][2] - c[k][2]) * t; if (h < 0.35) continue; const x = c[k][0] + (c[k + 1][0] - c[k][0]) * t, z = c[k][1] + (c[k + 1][1] - c[k][1]) * t; const q = key(x, z); (near.get(q) ?? near.set(q, []).get(q)!).push([x, z]); }
  return near;
}
/** Pull the mesh onto the crest lines: a grid cannot draw a diagonal knife edge, a row of vertices on the edge can. */
function sharpen(T: Terrain, near: Map<number, [number, number][]>): void {
  const p = T.mesh.geometry.attributes.position as THREE.BufferAttribute, f = T.field;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (f.edge(x, z) < 0.05 || f.road(x, z) < 0.6 || f.plot(x, z) < 0.6) continue; let best = 0.165 * 0.165, bx = 0, bz = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = near.get(key(x + a * S, z + b * S)); if (l) for (const q of l) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < best) { best = d; [bx, bz] = q; } } }
    if (best < 0.165 * 0.165) p.setXYZ(i, bx, ground(bx, bz) + 0.03, bz);
  }
}

/** Sand is two colours with a drawn edge between them, a light line on every crest, and here and there a few ripples somebody has put in with a brush. */
const sandPatch = (crest: THREE.Texture, glow: { value: number }): Patch => ({
  key: 'oasis-sand5', uniforms: { tCrest: { value: crest }, uEmber: glow, uSandW: { value: new THREE.Vector2(...WIND) } },
  fragPars: /* glsl */`uniform sampler2D tCrest; uniform float uEmber; uniform vec2 uSandW; float oSand, oCrest; ${STRATA_GLSL}`,
  fragColor: /* glsl */`
    vec2 ou = (vWPos.xz - uRect.xy)/uRect.zw; vec4 cr = texture2D(tCrest, ou), fl = texture2D(tField, ou), sp = texture2D(tSplat0, ou); vec2 px1 = 1.0/uRect.zw; float foot = max(length(dFdx(vWPos)), length(dFdy(vWPos)));
    float open = smoothstep(-0.05, 0.05, fl.x)*smoothstep(-0.05, 0.05, fl.y), dry = smoothstep(0.35, 0.55, sp.r + sp.g)*open; oSand = dry;
    // knife edge: on either side of the crest read the slope a hand's breadth away from it
    vec2 sl = fl.zw; if (cr.g > 0.02 && abs(cr.r) < 0.30) { vec2 e = vec2(0.13, 0.0); vec2 g = vec2(texture2D(tCrest, ou + e.xy*px1).r - texture2D(tCrest, ou - e.xy*px1).r, texture2D(tCrest, ou + e.yx*px1).r - texture2D(tCrest, ou - e.yx*px1).r); g /= max(length(g), 1e-4); sl = mix(sl, texture2D(tField, ou + g*sign(cr.r)*(0.32 - abs(cr.r))*px1).zw, smoothstep(0.02, 0.2, cr.g)); ldN = normalize(vec3(sl.x, sqrt(max(0.02, 1.0 - dot(sl, sl))), sl.y)); }
    vec2 q = vec2(dot(vWPos.xz, uSandW), dot(vWPos.xz, vec2(-uSandW.y, uSandW.x))); float w1 = textureLod(tLandNoise, q*vec2(0.021, 0.012), 0.0).r, w2 = textureLod(tLandNoise, q*vec2(0.085, 0.05) + 0.37, 0.0).g, e1 = 0.02 + foot*0.03;
    if (dry > 0.02) {
      vec3 c = vec3(1.0);
      // shoulders a tone paler: one step, its edge drawn by the wind
      c = mix(c, vec3(1.07, 1.06, 1.03), smoothstep(0.30 - e1, 0.30 + e1, cr.b + (w1 - 0.5)*0.35));
      // the side that has just fallen is rose, whatever the sun does
      float fall = smoothstep(-foot*0.7, foot*0.7, cr.a + (w2 - 0.5)*0.35*smoothstep(0.12, 0.6, cr.a)); c = mix(c, vec3(0.87, 0.70, 0.67), fall);
      // ripples: thin strokes that swell and die out, a dark one with a light one at its back; in a few places only, and all over the open ground where the caravan rests
      float rest = smoothstep(10.5, 5.5, length((vWPos.xz - vec2(21.5, 19.5))*vec2(0.85, 1.0))), ph = q.x*1.25 + w1*8.0 + w2*1.5, id = floor(ph), f0 = fract(ph) - 0.5, f = abs(f0), pw = textureLod(tLandNoise, vec2(q.y*0.035 + id*0.37, 0.13 + id*0.21), 0.0).b, pl = textureLod(tLandNoise, vWPos.xz*0.022 + 0.2, 0.0).r;
      float wd = 0.15*smoothstep(0.47 - 0.05*rest, 0.66 - 0.05*rest, pw)*smoothstep(0.50, 0.60, pl + 0.16*rest)*(1.0 - fall), aa = foot*1.0, far = smoothstep(0.14, 0.07, foot); if (wd > 0.01) c *= mix(vec3(1.0), vec3(0.90, 0.80, 0.77), smoothstep(wd + aa, wd - aa, f)*far)*mix(vec3(1.0), vec3(1.08, 1.07, 1.04), smoothstep(wd*0.8 + aa, wd*0.8 - aa, abs(f0 - wd*1.9))*far);
      // slip face: tongues of sand that have let go
      if (fall > 0.5) { vec2 dn = normalize(fl.zw + 1e-4), ac = vec2(-dn.y, dn.x); float t = textureLod(tLandNoise, vec2(dot(vWPos.xz, ac)*0.13, dot(vWPos.xz, dn)*0.012), 0.0).g; c *= mix(vec3(1.0), vec3(1.07, 1.08, 1.07), smoothstep(0.56 - e1, 0.56 + e1, t)); }
      // the line on the crest
      float lip = (0.05 + 0.10*w2)*smoothstep(0.05, 0.6, cr.g) + foot*0.35; oCrest = smoothstep(lip + foot*0.6, lip - foot*0.6, abs(cr.r + lip*0.8))*step(0.05, cr.g); c = mix(c, vec3(1.22, 1.20, 1.14), oCrest);
      diffuseColor.rgb *= mix(vec3(1.0), c, dry);
    }
    if (sp.a > 0.3) { vec3 st = strata(tLandNoise, vWPos, foot); diffuseColor.rgb = mix(diffuseColor.rgb, st, smoothstep(0.45, 0.55, sp.a)*open); }`,
  // after sunset the ridges have not noticed yet
  fragEmissive: /* glsl */`if (uEmber*oSand > 0.003) { float hi = smoothstep(0.24, 0.30, texture2D(tCrest, (vWPos.xz - uRect.xy)/uRect.zw).b); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.0, 0.46, 0.26)*uEmber*(0.50*oCrest + 0.17*hi + 0.02); }`,
});

/** Spindrift: a thin veil of sand leaving every crest and falling down the lee side. One draw call. */
export class Spindrift {
  readonly mesh: THREE.Mesh; readonly power = { value: 0.5 };
  constructor() {
    const P: number[] = [], A: number[] = [], I: number[] = [], N = 8; let row = -1, prev = -1;
    for (const c of CRESTS) { prev = -1; let s = 0; for (let k = 0; k < c.length; k++) { const [x, z, h] = c[k]; if (k) s += Math.hypot(x - c[k - 1][0], z - c[k - 1][1]); const w = smooth(0.5, 1.6, h); if (w <= 0 || Math.abs(x) > 30.2 || Math.abs(z) > 26.2) { prev = -1; continue; } row = P.length / 3; const y = ground(x, z); for (let i = 0; i <= N; i++) { P.push(x, y, z); A.push(i / N, s, h, w); } if (prev >= 0) for (let i = 0; i < N; i++) I.push(prev + i, prev + i + 1, row + i, row + i, prev + i + 1, row + i + 1); prev = row; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
      uniforms: { ...SUN_SHADOW_UNIFORMS, ...CEL_UNIFORMS, uPow: this.power, uDir: { value: new THREE.Vector2(...WIND) }, tN: { value: noiseTex() } },
      vertexShader: /* glsl */`attribute vec4 aS; uniform float uPow, uTime; uniform vec2 uDir; varying vec4 vS; varying vec3 vP;
        void main(){ vS = aS; float u = aS.x, L = (1.3 + 0.5*aS.z)*(0.75 + 0.9*uPow); vec3 p = position; p.xz += uDir*u*L; float fl = sin(uTime*2.3 + aS.y*0.9)*0.5 + sin(uTime*3.7 + aS.y*2.1)*0.3; p.y += 0.02 + (0.32 + 0.55*uPow)*sqrt(u) + fl*0.10*u - ${REPOSE.toFixed(2)}*0.55*L*u*u; vP = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`uniform float uPow; uniform sampler2D tN; varying vec4 vS; varying vec3 vP; ${SUN_SHADOW_GLSL}
        ${CEL_GLSL}
        void main(){ float u = vS.x, sp = uTime*0.6; /* one speed: time × a changing strength whips */ float a = texture2D(tN, vec2(u*0.10 - sp*0.42, vS.y*0.020 + 0.1)).r, b = texture2D(tN, vec2(u*0.24 - sp*0.9, vS.y*0.075)).g;
          float g = (a*0.75 + b*0.45)*(1.0 - 0.45*u) + 0.30*uPow*vS.w, e = fwidth(g)*0.7 + 0.004; float k = 0.5*smoothstep(0.66 - e, 0.66 + e, g) + 0.5*smoothstep(0.76 - e, 0.76 + e, g); k *= smoothstep(0.0, 0.03, u)*smoothstep(1.0, 0.75, u)*vS.w*(0.30 + 0.45*uPow);
          if (k < 0.004) discard; gl_FragColor = vec4(celLight(vec3(0.95, 0.78, 0.55), vec3(0.0, 1.0, 0.0), sunShadow(vP + vec3(0.0, 0.12, 0.0)))*k, k); }` }));
    this.mesh.layers.set(LAYER.FX); this.mesh.frustumCulled = false; this.mesh.name = 'spindrift'; this.mesh.renderOrder = 8;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** Hot air, as a draughtsman puts it: three wavy strokes over the ridges at noon, redrawn eight times a second. One draw call, nothing is bent. */
export class Heat {
  readonly mesh: THREE.Mesh; readonly power = { value: 0 };
  constructor(at: [number, number, number][]) {
    const N = 22, P: number[] = [], A: number[] = [], I: number[] = []; at.forEach(([x, y, z], c) => { for (let k = 0; k < 3; k++) { const o = P.length / 3, L = 1.5 - 0.35 * k + 0.3 * (c % 2); for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { P.push((i / N) * 2 - 1, s, L); A.push(x, y + k * 0.42, z, c * 1.7 + k * 2.3); } for (let i = 0; i < N; i++) { const a = o + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, uPow: this.power, uTime: U.uTime },
      vertexShader: /* glsl */`attribute vec4 aC; uniform float uTime, uPow; varying float vA; void main(){ float over = smoothstep(0.60, 0.34, abs(viewMatrix[1][2])); /* from above they would lie on the sand like string */ float t = floor(uTime*8.0)/8.0, x = position.x, life = fract(t*0.16 + aC.w*0.31), grow = smoothstep(0.0, 0.25, life)*smoothstep(1.0, 0.7, life); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float w = 0.05*sqrt(max(0.0, 1.0 - x*x))*grow; vA = uPow*0.55*step(0.01, w)*over;
        vec3 p = aC.xyz + r*(x*position.z*(0.5 + 0.5*grow)) + vec3(0.0, life*0.55 + 0.11*sin(x*7.0 + aC.w + t*5.0)*(1.0 - 0.4*x*x) + position.y*w, 0.0); gl_Position = uPow*over < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: `varying float vA; ${CEL_GLSL} void main(){ gl_FragColor = vec4(celLight(vec3(1.0, 0.97, 0.90), vec3(0.0, 1.0, 0.0), 1.0), vA); }` }));
    this.mesh.layers.set(LAYER.FX); this.mesh.frustumCulled = false; this.mesh.name = 'heat'; this.mesh.renderOrder = 7;
  }
  set(k: number): void { this.power.value = k; this.mesh.visible = k > 0.01; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
