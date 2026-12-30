/** Sand: crisp crests, wind ripples that follow the dunes, glints, the after-glow at dusk, and what blows off the ridges. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { buildTerrain, mask as m, type Mask, type Terrain } from '@/kit/terrain';
import { noiseTex } from '@/kit/terrain/bank';
import { clamp01, smooth } from '@/core/math';
import { STRATA_GLSL } from './strata';
import { CRESTS, REPOSE, WIND, ground, pool, rock } from './land';
import { shadePatch, type Cloth } from './shade';

export interface Sand { terrain: Terrain; /** 0..1 heat given back at dusk */ glow: { value: number }; dispose(): void }
const L_ROCK = 3;
export function laySand(engine: Engine, def: LevelDef, cloths: Cloth[], bazaar: Mask, garden: Mask): Sand {
  const stone: Mask = (x, z) => smooth(-0.35, 0.1, rock(x, z)), damp: Mask = (x, z) => smooth(1.34, 1.1, pool(x, z));
  const near = crestPoints(), byCrest = (x: number, z: number): boolean => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of near.get(key(x + a * S, z + b * S)) ?? []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < 0.04) return true; return false; };
  const T = buildTerrain(engine, def, {
    ground, ledge: null, step: 0.25, keep: byCrest,
    layers: [
      { tex: 'sand', color: '#e8bd8a', bump: 0.22, scale: 1.3 },
      { tex: 'sand', color: '#e3a882', bump: 0.22, scale: 1.7, mask: m.all(m.patches(0.055, 0.42, 0.2, 3), m.not(stone)) },              // rose drift
      { tex: 'dirt', color: '#dcb98e', bump: 0.55, mask: bazaar },                                                                     // trodden hard
      { tex: 'sandstone', color: '#cf9270', bump: 0.8, mask: m.any(stone, m.all(m.onSlope(0.72, 0.95), (x, z) => (Math.hypot(x + 21.2, z + 3.4) < 5 || Math.hypot(x + 3.2, z + 14.7) < 4.6 ? 1 : 0))) },
      { tex: 'dirt', color: '#a27c54', bump: 0.8, mask: m.any(garden, m.times(m.all(damp, m.above(-0.22, 0.08), m.patches(0.3, 0.5, 0.15, 5)), 0.55)) },
      { tex: 'grass', tint: '#efe6a4', mask: m.any(m.times(m.all(damp, m.shore(0.02, 0.4, 0.08), m.patches(0.28, 0.5, 0.12, 2)), 0.75), m.times(m.all(garden, m.patches(0.4, 0.45, 0.1, 9)), 0.8)) },
      { tex: 'sand', color: '#f0dcb6', bump: 0.4, mask: (x, z) => smooth(1.10, 1.0, pool(x, z)) },                                         // washed pale under water
    ],
    road: { tex: 'road', color: '#fbf2e0', rut: 0.7, soft: 0.3, wobble: 0.42, bump: 0.8 }, plot: { tex: 'dirt', color: '#d9b189' }, macro: { a: '#ffe9cf', b: '#f2d6cf', amount: 0.5 },
  });
  sharpen(T, near);
  const f = T.field, n = f.nx * f.nz, H = THREE.DataUtils.toHalfFloat, d = new Float32Array(n).fill(9), h = new Float32Array(n), R = 2.2, c = 0.125;
  for (const crest of CRESTS) for (let k = 0; k < crest.length - 1; k++) { const [ax, az, ha] = crest[k], [bx, bz, hb] = crest[k + 1], ux = bx - ax, uz = bz - az, l2 = ux * ux + uz * uz; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - f.x0) / c)), i1 = Math.min(f.nx - 1, Math.ceil((Math.max(ax, bx) + R - f.x0) / c)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - f.z0) / c)), j1 = Math.min(f.nz - 1, Math.ceil((Math.max(az, bz) + R - f.z0) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = f.x0 + i * c - ax, z = f.z0 + j * c - az, t = clamp01((x * ux + z * uz) / l2), dx = x - ux * t, dz = z - uz * t, q = Math.hypot(dx, dz), o = j * f.nx + i; if (q < Math.abs(d[o]) && q < R) { const ht = ha + (hb - ha) * t; const flat = smooth(0.3, 1.6, Math.min(f.road(ax + x, az + z), f.plot(ax + x, az + z))); d[o] = q * (ux * z - uz * x > 0 ? 1 : -1); h[o] = smooth(0.25, 0.9, ht) * flat; } } }
  // the shape of the dunes without their ripples: how far a spot stands above its surroundings, and which side of the hill it is on
  const wide = blur(blur(f.h, f.nx, f.nz, 11), f.nx, f.nz, 11), broad = blur(blur(f.h, f.nx, f.nz, 4), f.nx, f.nz, 4), at = (i: number, j: number): number => broad[Math.min(f.nz - 1, Math.max(0, j)) * f.nx + Math.min(f.nx - 1, Math.max(0, i))];
  const px = new Uint16Array(n * 4); for (let j = 0, k = 0; j < f.nz; j++) for (let i = 0; i < f.nx; i++, k++) { px[k * 4] = H(d[k]); px[k * 4 + 1] = H(h[k]); px[k * 4 + 2] = H(Math.max(-1, Math.min(1, (f.h[k] - wide[k]) * 2.4))); px[k * 4 + 3] = H(smooth(0.10, 0.34, -((at(i + 2, j) - at(i - 2, j)) * WIND[0] + (at(i, j + 2) - at(i, j - 2)) * WIND[1]) / (4 * c))); }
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

const sandPatch = (crest: THREE.Texture, glow: { value: number }): Patch => ({
  key: 'oasis-sand', uniforms: { tCrest: { value: crest }, uEmber: glow, uSandW: { value: new THREE.Vector2(...WIND) }, uTrod: { value: new THREE.Color('#f9e9cc') } },
  fragPars: /* glsl */`uniform sampler2D tCrest; uniform float uEmber; uniform vec2 uSandW; uniform vec3 uTrod; float oSand, oCrest, oGlint; ${STRATA_GLSL}
    vec2 oWarp(vec2 p){ vec2 q = vec2(dot(p, uSandW), dot(p, vec2(-uSandW.y, uSandW.x))); return vec2(q.x*2.7 + textureLod(tLandNoise, q*vec2(0.021, 0.012), 0.0).r*13.0 + textureLod(tLandNoise, q*vec2(0.085, 0.05) + 0.37, 0.0).g*2.6, q.y); }
    float oRip(vec2 p){ float a = oWarp(p).x*6.2831853; return sin(a + 0.55*sin(a)) * 0.5 + 0.5; }`,
  fragColor: /* glsl */`
    vec2 ou = (vWPos.xz - uRect.xy)/uRect.zw; vec4 cr = texture2D(tCrest, ou), fl = texture2D(tField, ou), sp = texture2D(tSplat0, ou), sq = texture2D(tSplat1, ou); vec2 px1 = 1.0/uRect.zw;
    float open = smoothstep(-0.15, 0.45, fl.x)*smoothstep(-0.2, 0.4, fl.y), dry = (sp.r + sp.g)*open; oSand = max(dry, 0.45*(1.0 - open)); oCrest = smoothstep(1.7, 0.0, abs(cr.r))*cr.g;
    // hard-trodden ground: the kit's road and earth are full of little stones; here most of them are under the dust
    { float lane = smoothstep(0.35, -0.1, fl.x), trod = max(max(lane, smoothstep(0.3, -0.1, fl.y)), sp.b*0.8)*0.86; vec3 mean = mix(uTrod*vec3(0.80, 0.68, 0.55), uTrod, lane); mean *= 1.0 - 0.10*smoothstep(-0.55, 0.0, fl.x)*lane; mean *= 0.88 + 0.26*textureLod(tLandNoise, vWPos.xz*0.05, 0.0).r; diffuseColor.rgb = mix(diffuseColor.rgb, mean, trod); ldN = normalize(mix(ldN, vec3(fl.z, sqrt(max(0.02, 1.0 - dot(fl.zw, fl.zw))), fl.w), trod*0.8)); }
    // knife edge: on either side of the crest read the slope a hand's breadth away from it
    vec2 sl = fl.zw; if (cr.g > 0.02 && abs(cr.r) < 0.30) { vec2 e = vec2(0.13, 0.0); vec2 g = vec2(texture2D(tCrest, ou + e.xy*px1).r - texture2D(tCrest, ou - e.xy*px1).r, texture2D(tCrest, ou + e.yx*px1).r - texture2D(tCrest, ou - e.yx*px1).r); g /= max(length(g), 1e-4); sl = mix(sl, texture2D(tField, ou + g*sign(cr.r)*(0.32 - abs(cr.r))*px1).zw, smoothstep(0.02, 0.2, cr.g)); }
    vec3 gn = vec3(sl.x, sqrt(max(0.02, 1.0 - dot(sl, sl))), sl.y), g0 = vec3(fl.z, sqrt(max(0.02, 1.0 - dot(fl.zw, fl.zw))), fl.w); ldN = normalize(ldN + (gn - g0)); 
    float lee = smoothstep(0.20, 0.40, dot(gn.xz, uSandW)), foot = max(length(dFdx(vWPos.xz)), length(dFdy(vWPos.xz)));
    if (dry > 0.02) {
      float patchy = textureLod(tLandNoise, vWPos.xz*0.031 + 0.2, 0.0).r, amp = dry*(1.0 - lee)*mix(0.35, 1.0, smoothstep(0.32, 0.6, patchy))*mix(0.34, 1.0, smoothstep(0.052, 0.018, foot))*smoothstep(0.20, 0.07, foot), e = 0.03;
      if (amp > 0.01) { vec2 p = vWPos.xz; float r0 = oRip(p); ldN = normalize(ldN - vec3(oRip(p + vec2(e, 0.0)) - r0, 0.0, oRip(p + vec2(0.0, e)) - r0)*(0.020*amp/e)); diffuseColor.rgb *= 1.0 + (r0 - 0.55)*0.22*amp; }
      // slip face: thin tongues of sand that have just let go
      if (lee > 0.02) { vec2 dn = normalize(gn.xz + 1e-4), ac = vec2(-dn.y, dn.x); vec2 q = vec2(dot(vWPos.xz, ac), dot(vWPos.xz, dn)); float a = textureLod(tLandNoise, q*vec2(0.16, 0.016), 0.0).g, b = textureLod(tLandNoise, q*vec2(0.16, 0.016) + vec2(0.004, 0.0), 0.0).g; ldN = normalize(ldN + vec3(ac.x, 0.0, ac.y)*(a - b)*5.0*lee*dry); diffuseColor.rgb *= 1.0 + (a - 0.5)*0.16*lee*dry; }
      // the two faces of a dune are two colours: bleached to windward, rose where it has just fallen
      float side = max(cr.a, lee*oCrest); diffuseColor.rgb *= mix(vec3(1.05, 1.035, 1.00), vec3(0.82, 0.69, 0.66), side*dry);
      // the edge itself: a bright lip to windward, the deepest shade just below it to leeward
      { float lip = smoothstep(0.62, 0.04, abs(cr.r))*cr.g*dry, down = smoothstep(0.02, 0.16, dot(gn.xz, uSandW)); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.24, 1.21, 1.15), vec3(0.66, 0.60, 0.66), down), lip); }
      // hollows keep the shade, shoulders are swept pale: the relief has to read from across the table
      diffuseColor.rgb *= mix(vec3(1.0), cr.b < 0.0 ? mix(vec3(1.0), vec3(0.74, 0.70, 0.74), smoothstep(0.0, 0.8, -cr.b)) : mix(vec3(1.0), vec3(1.12, 1.10, 1.06), smoothstep(0.0, 0.7, cr.b)), dry);
    }
    if (sp.a > 0.02) { vec3 st = strata(tLandNoise, vWPos); float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, st*clamp(l*2.7, 0.25, 1.4), sp.a*open*0.95); }
    // by moonlight the eye loses the red first
    diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))*vec3(0.86, 0.97, 1.16), 0.42*smoothstep(0.6, 1.0, uNight)*oSand);
    // glints: a grain now and then lies just right
    { vec2 gp = vWPos.xz*26.0; vec2 id = floor(gp); vec3 h = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9))))*43758.5453); vec3 gn2 = normalize(vec3(h.x - 0.5, 0.75, h.y - 0.5)); vec3 V = normalize(cameraPosition - vWPos); oGlint = dry*smoothstep(0.9965, 0.9995, dot(gn2, normalize(V + uSunDir)))*smoothstep(0.5, 0.1, length(fract(gp) - 0.5))*smoothstep(0.075, 0.02, foot); }`,
  fragEmissive: /* glsl */`{ float hot = oSand*uEmber, dryK = smoothstep(0.4, 0.9, oSand); if (hot > 0.003) { float side = 0.55 + 0.45*dot(ldN, normalize(vec3(uSunDir.x, 0.35, uSunDir.z))); float high = smoothstep(-0.25, 0.8, texture2D(tCrest, (vWPos.xz - uRect.xy)/uRect.zw).b); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.0, 0.44, 0.22)*hot*(0.05*side + (0.70*oCrest + 0.16*high)*dryK*side + 0.012); } }`,
  fragLight: /* glsl */`reflectedLight.directSpecular += uSunColor*gSun*oGlint*2.2;
    { float bk = max(dot(ldN, uSunDir), 0.0), wrap = clamp((dot(ldN, uSunDir) + 0.55)/1.55, 0.0, 1.0); reflectedLight.directDiffuse += uSunColor*vec3(1.0, 0.70, 0.46)*diffuseColor.rgb*0.31831*max(0.0, wrap*wrap - bk)*0.17*oSand*mix(0.35, 1.0, gSun); }`,
});

/** Spindrift: a thin veil of sand leaving every crest and falling down the lee side. One draw call. */
export class Spindrift {
  readonly mesh: THREE.Mesh; readonly power = { value: 0.5 };
  constructor() {
    const P: number[] = [], A: number[] = [], I: number[] = [], N = 8; let row = -1, prev = -1;
    for (const c of CRESTS) { prev = -1; let s = 0; for (let k = 0; k < c.length; k++) { const [x, z, h] = c[k]; if (k) s += Math.hypot(x - c[k - 1][0], z - c[k - 1][1]); const w = smooth(0.5, 1.6, h); if (w <= 0 || Math.abs(x) > 30.2 || Math.abs(z) > 26.2) { prev = -1; continue; } row = P.length / 3; const y = ground(x, z); for (let i = 0; i <= N; i++) { P.push(x, y, z); A.push(i / N, s, h, w); } if (prev >= 0) for (let i = 0; i < N; i++) I.push(prev + i, prev + i + 1, row + i, row + i, prev + i + 1, row + i + 1); prev = row; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
      uniforms: { ...SUN_SHADOW_UNIFORMS, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid, uSkyTop: U.uSkyTop, uPow: this.power, uDir: { value: new THREE.Vector2(...WIND) }, tN: { value: noiseTex() } },
      vertexShader: /* glsl */`attribute vec4 aS; uniform float uPow, uTime; uniform vec2 uDir; varying vec4 vS; varying vec3 vP;
        void main(){ vS = aS; float u = aS.x, L = (1.3 + 0.5*aS.z)*(0.75 + 0.9*uPow); vec3 p = position; p.xz += uDir*u*L; float fl = sin(uTime*2.3 + aS.y*0.9)*0.5 + sin(uTime*3.7 + aS.y*2.1)*0.3; p.y += 0.02 + (0.32 + 0.55*uPow)*sqrt(u) + fl*0.10*u - ${REPOSE.toFixed(2)}*0.55*L*u*u; vP = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`uniform vec3 uSunColor, uSkyMid, uSkyTop; uniform float uPow; uniform sampler2D tN; varying vec4 vS; varying vec3 vP; ${SUN_SHADOW_GLSL}
        void main(){ float u = vS.x, sp = uTime*0.6; /* one speed: time × a changing strength whips */ float a = texture2D(tN, vec2(u*0.10 - sp*0.42, vS.y*0.020 + 0.1)).r, b = texture2D(tN, vec2(u*0.24 - sp*0.9, vS.y*0.075)).g, c = texture2D(tN, vec2(u*0.22 - sp*1.7, vS.y*0.35)).b;
          float gust = smoothstep(0.62 - 0.32*uPow, 0.86 - 0.2*uPow, a*0.75 + b*0.45); float s = gust*(0.45 + 0.8*smoothstep(0.35, 0.75, c))*smoothstep(0.0, 0.05, u)*pow(1.0 - u, 1.35)*vS.w*(0.35 + 0.75*uPow);
          if (s < 0.004) discard; vec3 V = normalize(vP - cameraPosition); float mu = max(dot(V, uSunDir), 0.0); vec3 l = uSunColor*sunShadow(vP + vec3(0.0, 0.12, 0.0))*(0.26 + 0.9*pow(mu, 4.0)) + uSkyMid*0.42 + uSkyTop*0.12; s = min(s, 0.8); gl_FragColor = vec4(vec3(0.93, 0.68, 0.42)*l*s, s); }` }));
    this.mesh.layers.set(LAYER.FX); this.mesh.frustumCulled = false; this.mesh.name = 'spindrift'; this.mesh.renderOrder = 8;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
