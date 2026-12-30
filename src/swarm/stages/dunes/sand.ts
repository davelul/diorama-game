/** Sand: clean shapes with one crisp edge that wanders with the light, a few brushed ripples, the after-glow at dusk, and what blows off the ridges. The recipe of the oasis diorama, laid out for a night with a crowd on it: the middle is calm. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { buildTerrain, mask as m, type Mask, type Terrain } from '@/kit/terrain';
import { noiseTex } from '@/kit/terrain/bank';
import { clamp01, fbm2, smooth } from '@/core/math';
import { gridHeight } from '@/levels/helpers';
import { trails } from '../kit/trail';
import { CRESTS, FIRE, HALF, PLACES, REPOSE, WIND, ground, lee, onFloor, pool } from './land';

export interface Sand { terrain: Terrain; /** 0..1 heat given back at dusk */ glow: { value: number }; dispose(): void }
export function laySand(engine: Engine, def: LevelDef): Sand {
  const once = (f: (x: number, z: number) => number): Mask => gridHeight(f, HALF, HALF, 0.25);   // these are soft over a unit and asked for in every eighth of one
  const shore = once(pool), camp = once((x, z) => smooth(9, 5.5, Math.hypot(x - FIRE.x, (z - FIRE.z) * 1.1))), trodden = once((x, z) => { const d = onFloor(x, z).d; return d > 5 ? 0 : 0.9 * smooth(1.6, 0.4, d + 2.6 * fbm2(x * 0.16, z * 0.16 + 3, 2)); }), plain = once((x, z) => smooth(19, 13, Math.hypot(x, z + 1) + 3.2 * Math.sin(Math.atan2(z + 1, x) * 3 + 0.8))), cistern = m.disc(PLACES.cistern[0], PLACES.cistern[1], 4.4, 1.2);
  // the desert in four large washes, so that one knows which part of it this is: rose-grey under the great dune, pale straw round the bones, ochre by the tents, and the white plain
  const wash = (x: number, z: number): number => 7 * (fbm2(x * 0.026 + 3, z * 0.026, 2)) + 1.6 * fbm2(x * 0.13, z * 0.13 + 7, 2), mauve = once((x, z) => smooth(-0.5, 0.5, -0.82 * x - 0.5 * z - 19 + wash(x, z))), ochre = once((x, z) => smooth(-0.5, 0.5, 0.42 * x + 0.86 * z - 24 + wash(z, x))), straw = once((x, z) => smooth(-0.5, 0.5, 0.62 * x - 0.8 * z - 27 + wash(x + 40, z)));
  const feet = trails(def, { grow: 0.35, runout: 6, wide: 0.4 });
  const near = crestPoints(), byCrest = (x: number, z: number): boolean => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of near.get(key(x + a * S, z + b * S)) ?? []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < 0.04) return true; return false; };
  const T = buildTerrain(engine, def, {
    ground, ledge: null, step: 0.25, keep: byCrest,
    layers: [
      { tex: 'sand', color: '#ecdabc', scale: 1.3 },
      { tex: 'sand', color: '#d9bfb4', scale: 1.7, mask: m.all(mauve, m.not(plain)) },
      { tex: 'dirt', color: '#f1ebe0', mask: m.any(plain, camp, cistern, trodden) },              // trodden hard
      { tex: 'sand', color: '#dfcaa0', scale: 1.5, mask: m.all(ochre, m.not(plain), m.not(camp)) },
      { tex: 'sand', color: '#f1e4c2', scale: 1.5, mask: m.all(straw, m.not(plain)) },
      { tex: 'grass', tint: '#eceeb2', mask: m.all((x, z, ...o) => smooth(1.5, 1.3, shore(x, z, ...o)), m.above(0.02, 0.05), m.patches(0.13, 0.46, 0.05, 2)) },
      { tex: 'sand', color: '#f0dcb6', mask: (x, z, ...o) => smooth(1.10, 1.0, shore(x, z, ...o)) },                                                   // washed pale under water
      { tex: 'dirt', color: '#efdcb8', mask: feet.bare },
    ],
    road: null, plot: null, macro: { a: '#fff6e2', b: '#f8e4e0', amount: 0.4 },
  });
  sharpen(T, near);
  const f = T.field, n = f.nx * f.nz, H = THREE.DataUtils.toHalfFloat, d = new Float32Array(n).fill(9), h = new Float32Array(n), R = 2.2, c = 0.125;
  for (const crest of CRESTS) for (let k = 0; k < crest.length - 1; k++) { const [ax, az, ha] = crest[k], [bx, bz, hb] = crest[k + 1], ux = bx - ax, uz = bz - az, l2 = ux * ux + uz * uz; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - f.x0) / c)), i1 = Math.min(f.nx - 1, Math.ceil((Math.max(ax, bx) + R - f.x0) / c)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - f.z0) / c)), j1 = Math.min(f.nz - 1, Math.ceil((Math.max(az, bz) + R - f.z0) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = f.x0 + i * c - ax, z = f.z0 + j * c - az, t = clamp01((x * ux + z * uz) / l2), dx = x - ux * t, dz = z - uz * t, q = Math.hypot(dx, dz), o = j * f.nx + i; if (q < Math.abs(d[o]) && q < R) { const ht = ha + (hb - ha) * t; d[o] = q * (ux * z - uz * x > 0 ? 1 : -1); h[o] = smooth(0.25, 0.8, ht) * smooth(0.3, 1.2, f.road(ax + x, az + z)); } } }
  // how far a spot stands above its surroundings, and the outline of every falling side
  const wide = blur(blur(f.h, f.nx, f.nz, 11), f.nx, f.nz, 11);
  const px = new Uint16Array(n * 4); for (let j = 0, k = 0; j < f.nz; j++) for (let i = 0; i < f.nx; i++, k++) { px[k * 4] = H(d[k]); px[k * 4 + 1] = H(h[k]); px[k * 4 + 2] = H(Math.max(-1, Math.min(1, (f.h[k] - wide[k]) * 2.4))); const x = f.x0 + i * c, z = f.z0 + j * c, l = lee(x, z); px[k * 4 + 3] = H(l <= -1 ? -1 : Math.max(-1, Math.min(1, l, (f.road(x, z) - 0.45) * 0.8, onFloor(x, z).d))); }
  const crest = new THREE.DataTexture(px as Uint16Array<ArrayBuffer>, f.nx, f.nz, THREE.RGBAFormat, THREE.HalfFloatType); crest.minFilter = crest.magFilter = THREE.LinearFilter; crest.needsUpdate = true;
  const glow = { value: 0 }, mat = T.mesh.material as THREE.MeshStandardMaterial;
  patchMaterial(mat, ...(mat.userData.patches as Patch[]), sandPatch(crest, glow));
  return { terrain: T, glow, dispose() { crest.dispose(); T.dispose(); } };
}
/** box blur by running sums; radius in cells */
function blur(s: Float32Array, nx: number, nz: number, r: number): Float32Array {
  const a = new Float32Array(s.length), b = new Float32Array(s.length), w = 1 / (2 * r + 1);
  for (let j = 0; j < nz; j++) { const o = j * nx; let q = s[o] * r; for (let i = 0; i <= r; i++) q += s[o + Math.min(nx - 1, i)]; for (let i = 0; i < nx; i++) { a[o + i] = q * w; q += s[o + Math.min(nx - 1, i + r + 1)] - s[o + Math.max(0, i - r)]; } }
  const q = new Float32Array(nx); for (let i = 0; i < nx; i++) q[i] = a[i] * r; for (let j = 0; j <= r; j++) for (let i = 0, o = Math.min(nz - 1, j) * nx; i < nx; i++) q[i] += a[o + i];
  for (let j = 0; j < nz; j++) { const u = Math.min(nz - 1, j + r + 1) * nx, l = Math.max(0, j - r) * nx, o = j * nx; for (let i = 0; i < nx; i++) { b[o + i] = q[i] * w; q[i] += a[u + i] - a[l + i]; } }
  return b;
}
/** points along the crests, in cells of half a unit */
const S = 0.5, key = (x: number, z: number): number => Math.round(x / S) * 1000 + Math.round(z / S);
function crestPoints(): Map<number, [number, number][]> {
  const near = new Map<number, [number, number][]>();
  for (const c of CRESTS) for (let k = 0; k < c.length - 1; k++) { const L = Math.hypot(c[k + 1][0] - c[k][0], c[k + 1][1] - c[k][1]); for (let t = 0; t < 1; t += 0.1 / L) { const h = c[k][2] + (c[k + 1][2] - c[k][2]) * t; if (h < 0.3) continue; const x = c[k][0] + (c[k + 1][0] - c[k][0]) * t, z = c[k][1] + (c[k + 1][1] - c[k][1]) * t; const q = key(x, z); (near.get(q) ?? near.set(q, []).get(q)!).push([x, z]); } }
  return near;
}
/** Pull the mesh onto the crest lines: a grid cannot draw a diagonal knife edge, a row of vertices on the edge can. */
function sharpen(T: Terrain, near: Map<number, [number, number][]>): void {
  const p = T.mesh.geometry.attributes.position as THREE.BufferAttribute, f = T.field;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (f.edge(x, z) < 0.05 || f.road(x, z) < 0.5) continue; let best = 0.165 * 0.165, bx = 0, bz = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = near.get(key(x + a * S, z + b * S)); if (l) for (const q of l) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < best) { best = d; [bx, bz] = q; } } }
    if (best < 0.165 * 0.165) p.setXYZ(i, bx, ground(bx, bz) + 0.03, bz);
  }
}

/** Sand is two colours with a drawn edge between them, a light line on every crest, and here and there a few ripples somebody has put in with a brush. */
const sandPatch = (crest: THREE.Texture, glow: { value: number }): Patch => ({
  key: 'dunes-sand8', uniforms: { tCrest: { value: crest }, uEmber: glow, uDark: U.uNight, uSandW: { value: new THREE.Vector2(...WIND) } },
  fragPars: /* glsl */`uniform sampler2D tCrest; uniform float uEmber, uDark; uniform vec2 uSandW; float oSand, oCrest;`,
  fragColor: /* glsl */`
    vec2 ou = (vWPos.xz - uRect.xy)/uRect.zw; vec4 cr = texture2D(tCrest, ou), fl = texture2D(tField, ou), sp = texture2D(tSplat0, ou); vec2 px1 = 1.0/uRect.zw; float foot = max(length(dFdx(vWPos)), length(dFdy(vWPos)));
    float dry = smoothstep(0.35, 0.55, dot(sp, vec4(1.0)) + dot(texture2D(tSplat1, ou), vec4(1.0, 0.0, 0.0, 1.0))); oSand = dry;
    // knife edge: on either side of the crest read the slope a hand's breadth away from it
    vec2 sl = fl.zw; if (cr.g > 0.02 && abs(cr.r) < 0.30) { vec2 e = vec2(0.13, 0.0); vec2 g = vec2(texture2D(tCrest, ou + e.xy*px1).r - texture2D(tCrest, ou - e.xy*px1).r, texture2D(tCrest, ou + e.yx*px1).r - texture2D(tCrest, ou - e.yx*px1).r); g /= max(length(g), 1e-4); sl = mix(sl, texture2D(tField, ou + g*sign(cr.r)*(0.32 - abs(cr.r))*px1).zw, smoothstep(0.02, 0.2, cr.g)); ldN = normalize(vec3(sl.x, sqrt(max(0.02, 1.0 - dot(sl, sl))), sl.y)); }
    // where the sun only grazes a steep side the shadow map cannot make up its mind: such a side lies in shade, all of it
    float grz = dot(ldN, uCelDir), stp = smoothstep(0.28, 0.38, length(sl))*smoothstep(0.27, 0.21, grz); if (stp > 0.0) ldN = normalize(ldN - uCelDir*0.45*stp);
    vec2 q = vec2(dot(vWPos.xz, uSandW), dot(vWPos.xz, vec2(-uSandW.y, uSandW.x))); float w1 = textureLod(tLandNoise, q*vec2(0.021, 0.012), 0.0).r, w2 = textureLod(tLandNoise, q*vec2(0.085, 0.05) + 0.37, 0.0).g, e1 = 0.02 + foot*0.03, moonK = smoothstep(0.55, 0.92, uDark);
    if (dry > 0.02) {
      vec3 c = vec3(1.0); float calm = smoothstep(17.0, 24.0, length(vWPos.xz));                                          // where most of the fighting is done nothing is drawn
      // the plain was a lake for one afternoon: big flat scales of clay, their joints half filled again
      if (sp.b > 0.3 && calm < 0.98 && foot < 0.2) { vec2 vp = vWPos.xz*0.36 + (w2 - 0.5)*0.35, vi = floor(vp), vf = fract(vp); float d1 = 9.0, d2 = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j), h = fract(sin(vec2(dot(vi + o, vec2(127.1, 311.7)), dot(vi + o, vec2(269.5, 183.3))))*43758.5); float dd = length(o + 0.15 + 0.7*h - vf); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; } float jw = 0.035 + 0.05*(w1 - 0.4), ja = foot*0.36, jk = smoothstep(jw + ja, jw - ja, d2 - d1)*smoothstep(0.42, 0.56, textureLod(tLandNoise, vWPos.xz*0.03 + 0.4, 0.0).g + 0.12*sp.b)*smoothstep(0.5, 0.9, sp.b)*(1.0 - calm)*smoothstep(0.2, 0.1, foot); c *= mix(vec3(1.0), vec3(0.87, 0.82, 0.84), jk*0.8); }
      // shoulders a tone paler: one step, its edge drawn by the wind
      c = mix(c, vec3(1.07, 1.06, 1.03), smoothstep(0.30 - e1, 0.30 + e1, cr.b + (w1 - 0.5)*0.35)*calm);
      // the side that has just fallen is mauve, whatever the light does
      float fall = smoothstep(-foot*0.7, foot*0.7, cr.a + (w2 - 0.5)*0.35*smoothstep(0.12, 0.6, cr.a)); c = mix(c, vec3(0.74, 0.67, 0.80), fall);
      // long bands the wind has combed, eight or ten paces wide: two tones, quieter on the plain
      float b1 = textureLod(tLandNoise, q*vec2(0.0042, 0.0165) + 0.61, 0.0).r + (w2 - 0.5)*0.045; c *= mix(vec3(1.0), vec3(0.935, 0.915, 0.945), smoothstep(0.50 - e1*0.35, 0.50 + e1*0.35, b1)*(0.45 + 0.55*calm)*(1.0 - fall)); c *= mix(vec3(1.0), vec3(1.05, 1.045, 1.03), smoothstep(0.40 + e1*0.35, 0.40 - e1*0.35, b1)*(0.45 + 0.55*calm)*(1.0 - fall));
      // by moonlight the wind's own shapes come forward: a few great waves, each a dark sickle that swells and dies out, and on some of them a crest the moon has found
      if (moonK > 0.01) { float P = q.x/15.0 + 0.26*sin(q.y*0.085 + 0.9) + 0.09*sin(q.y*0.21 + q.x*0.06) + 0.05*(w2 - 0.5), pf = fract(P), id = floor(P), sw = max(0.0, sin(q.y*0.135 + id*2.35 + 0.5*sin(q.y*0.05 + id*1.7))), wide = 0.44*sw*(0.45 + 0.55*sw) + 0.03*(w2 - 0.5)*sw, ae = foot/15.0 + 0.003;
        c *= mix(vec3(1.0), vec3(0.78, 0.80, 0.89), smoothstep(wide + ae, wide - ae, pf)*smoothstep(0.0, ae, pf)*smoothstep(0.02, 0.06, sw)*moonK*(1.0 - fall));
        float lw = (0.010 + 0.016*w2)*smoothstep(0.35, 0.95, sw)*step(0.0, sin(id*4.1 + 0.6)); c = mix(c, vec3(1.42, 1.46, 1.44), smoothstep(lw + ae, lw - ae*0.5, pf)*smoothstep(0.0, ae*0.7, pf)*step(0.002, lw)*moonK*(1.0 - fall)*0.85); }
      // ripples: thin strokes that swell and die out, a dark one with a light one at its back; in a few places only
      float ph = q.x*1.05 + w1*8.0 + w2*1.5, id = floor(ph), f0 = fract(ph) - 0.5, f = abs(f0), pw = textureLod(tLandNoise, vec2(q.y*0.030 + id*0.37, 0.13 + id*0.21), 0.0).b, pl = textureLod(tLandNoise, vWPos.xz*0.017 + 0.2, 0.0).r;
      float wd = 0.15*smoothstep(0.47, 0.66, pw)*smoothstep(0.50, 0.60, pl)*(1.0 - fall)*calm, aa = foot*1.0, far = smoothstep(0.16, 0.08, foot); if (wd > 0.01) c *= mix(vec3(1.0), vec3(0.91, 0.82, 0.79), smoothstep(wd + aa, wd - aa, f)*far)*mix(vec3(1.0), vec3(1.07, 1.06, 1.04), smoothstep(wd*0.8 + aa, wd*0.8 - aa, abs(f0 - wd*1.9))*far);
      // slip face: tongues of sand that have let go
      if (fall > 0.5) { vec2 dn = normalize(fl.zw + 1e-4), ac = vec2(-dn.y, dn.x); float t = textureLod(tLandNoise, vec2(dot(vWPos.xz, ac)*0.13, dot(vWPos.xz, dn)*0.012), 0.0).g; c *= mix(vec3(1.0), vec3(1.07, 1.08, 1.07), smoothstep(0.56 - e1, 0.56 + e1, t)); }
      // the line on the crest
      float lip = (0.05 + 0.10*w2)*smoothstep(0.05, 0.6, cr.g) + foot*0.35; oCrest = smoothstep(lip + foot*0.6, lip - foot*0.6, abs(cr.r + lip*0.8))*step(0.05, cr.g); c = mix(c, vec3(1.22, 1.20, 1.14), oCrest);
      diffuseColor.rgb *= mix(vec3(1.0), c, dry);
    }
    // and the light of the night lies in the middle: two steps down towards the edges of the board
    if (moonK > 0.01) { vec2 ab = abs(vWPos.xz); float L = mix(max(ab.x, ab.y), length(ab), 0.5) + (w1 - 0.5)*11.0 + (w2 - 0.5)*2.0; diffuseColor.rgb *= mix(vec3(1.0), vec3(0.82, 0.84, 0.92), moonK*smoothstep(29.5, 30.3, L))*mix(vec3(1.0), vec3(0.78, 0.80, 0.90), moonK*smoothstep(45.5, 46.3, L)); }
    // the caravan's own road: no line, only everybody's feet, one on top of the other
    float tr = fl.x; if (tr < 1.1 && foot < 0.16) { float dent = 0.0, rim = 0.0; for (int k = 0; k < 2; k++) { vec2 gp = q/vec2(0.92, 0.80) + float(k)*vec2(0.47, 0.53), id = floor(gp); vec3 r = fract(sin(vec3(dot(id, vec2(12.9, 78.2)), dot(id, vec2(39.3, 11.1)), dot(id, vec2(73.1, 52.2))) + float(k)*3.7)*43758.5); vec2 o = (fract(gp) - 0.5 - (r.xy - 0.5)*0.5)*vec2(0.92, 0.80); o = vec2(o.x*0.8 + o.y*0.6, -o.x*0.6 + o.y*0.8); float on = step(tr, 0.55*r.z - 0.35 + 0.5*w2); float e = length(o*vec2(1.0, 1.45)); dent = max(dent, on*smoothstep(0.20 + foot, 0.20 - foot, e)); rim = max(rim, on*smoothstep(0.20 + foot, 0.20 - foot, length((o - vec2(0.05, 0.05))*vec2(1.0, 1.45)))); } diffuseColor.rgb *= mix(vec3(1.0), vec3(1.09, 1.08, 1.06), rim*(1.0 - dent)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.77, 0.77), dent); }`,
  // after sunset the ridges have not noticed yet
  fragEmissive: /* glsl */`if (uEmber*oSand > 0.003) { float hi = smoothstep(0.24, 0.30, texture2D(tCrest, (vWPos.xz - uRect.xy)/uRect.zw).b)*smoothstep(17.0, 24.0, length(vWPos.xz)); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.0, 0.46, 0.26)*uEmber*(0.28*oCrest + 0.15*hi + 0.02); }`,
});

/** Spindrift: a thin veil of sand leaving every crest and falling down the lee side. One draw call. */
export class Spindrift {
  readonly mesh: THREE.Mesh; readonly power = { value: 0.5 };
  constructor() {
    const P: number[] = [], A: number[] = [], I: number[] = [], N = 6; let row = -1, prev = -1;
    for (const c of CRESTS) { prev = -1; let s = 0; for (let k = 0; k < c.length; k++) { const [x, z, h] = c[k]; if (k) s += Math.hypot(x - c[k - 1][0], z - c[k - 1][1]); const w = smooth(0.5, 1.6, h); if (w <= 0 || Math.abs(x) > HALF - 0.5 || Math.abs(z) > HALF - 0.5) { prev = -1; continue; } row = P.length / 3; const y = ground(x, z); for (let i = 0; i <= N; i++) { P.push(x, y, z); A.push(i / N, s, h, w); } if (prev >= 0) for (let i = 0; i < N; i++) I.push(prev + i, prev + i + 1, row + i, row + i, prev + i + 1, row + i + 1); prev = row; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
      uniforms: { ...SUN_SHADOW_UNIFORMS, ...CEL_UNIFORMS, uPow: this.power, uDir: { value: new THREE.Vector2(...WIND) }, tN: { value: noiseTex() } },
      vertexShader: /* glsl */`attribute vec4 aS; uniform float uPow, uTime; uniform vec2 uDir; varying vec4 vS; varying vec3 vP;
        void main(){ vS = aS; float u = aS.x, L = (1.5 + 0.5*aS.z)*(0.75 + 0.9*uPow); vec3 p = position; p.xz += uDir*u*L; float fl = sin(uTime*2.3 + aS.y*0.9)*0.5 + sin(uTime*3.7 + aS.y*2.1)*0.3; p.y += 0.02 + (0.36 + 0.55*uPow)*sqrt(u) + fl*0.10*u - ${REPOSE.toFixed(2)}*0.55*L*u*u; vP = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`uniform float uPow; uniform sampler2D tN; varying vec4 vS; varying vec3 vP; ${SUN_SHADOW_GLSL}
        ${CEL_GLSL}
        void main(){ float u = vS.x, sp = uTime*0.6; float a = texture2D(tN, vec2(u*0.10 - sp*0.42, vS.y*0.020 + 0.1)).r, b = texture2D(tN, vec2(u*0.24 - sp*0.9, vS.y*0.075)).g;
          float g = (a*0.75 + b*0.45)*(1.0 - 0.45*u) + 0.30*uPow*vS.w, e = fwidth(g)*0.7 + 0.004; float k = 0.5*smoothstep(0.66 - e, 0.66 + e, g) + 0.5*smoothstep(0.76 - e, 0.76 + e, g); k *= smoothstep(0.0, 0.03, u)*smoothstep(1.0, 0.75, u)*vS.w*(0.30 + 0.45*uPow);
          if (k < 0.004) discard; gl_FragColor = vec4(celLight(vec3(0.95, 0.80, 0.60), vec3(0.0, 1.0, 0.0), sunShadow(vP + vec3(0.0, 0.12, 0.0)))*k, k); }` }));
    this.mesh.layers.set(LAYER.FX); this.mesh.frustumCulled = false; this.mesh.name = 'spindrift'; this.mesh.renderOrder = 8;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
