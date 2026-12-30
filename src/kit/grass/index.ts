/** The meadow and the fields: tufts of a few broad blades that grow out of the painted ground, one wind in travelling bands, trails of feet, flowers in drifts. See docs/kit-land.md. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, depthMaterialFor, type Patch } from '@/render/patch';
import { Rng } from '@/core/rng';
import { clamp, clamp01, fbm2, lerp, noise2, smooth } from '@/core/math';
import { landOf, newSample } from '../terrain/field';
import { terrainOf, type LayerName, type Terrain } from '../terrain';
import { DEEP_GLSL, pigment } from '../terrain/material';
import { boundsHalf, outlineSdf } from '../terrain/outline';
import type { Mask } from '../terrain/masks';
import { blossoms, tuft, type Shape, type Tuft } from './tufts';
import { MEADOW_GLSL, meadowUniforms, treadOf } from './tread';
export { setBend, BEND } from '../flora/wind';
export { tread } from './tread';

export type GrassKind = 'lawn' | 'meadow' | 'wild' | 'wheat' | 'barley' | 'reeds' | 'dune' | 'seagrass' | 'heather' | 'lavender' | 'rice' | 'stubble';
export interface GrassOpts {
  kind?: GrassKind;
  /** where it grows, 0..1 (multiplied with the coverage of `on` layers of the level's terrain) */
  mask?: Mask;
  /** terrain layers it grows on; default grass/dryGrass/moss for grasses, anything for crops. [] = ignore the terrain */
  on?: LayerName[]; /** layers that carry the same grass, a little shorter and thinner */ thin?: LayerName[];
  /** tufts per square unit multiplier */
  density?: number;
  /** height multiplier */
  height?: number;
  /** foot of a crop. Grasses take the colour of the ground they stand on and use this only where there is no terrain */ root?: THREE.ColorRepresentation;
  /** colour of the tips; grasses mix it half and half with the lifted colour of the ground */ tip?: THREE.ColorRepresentation; /** second tip colour, in patches */ dry?: THREE.ColorRepresentation; head?: THREE.ColorRepresentation;
  /** 0..1 share of the dry tone */
  dryness?: number;
  /** clearance from the road edge / plot pad where blades have died out */
  road?: number; plot?: number;
  /** let tufts hang over the cut edge of the slab, default true */
  overhang?: boolean;
  seed?: string; castShadow?: boolean;
  /** steepest rise/run it holds on to, default 1.1 */
  slope?: number;
  /** size of the squares the meadow is cut into, so that a large ground is only drawn where one looks (blossoms too). Default: by quality, blossoms in one piece */
  cell?: number;
  /** blossoms in drifts: colours of the petals and how many (1 = as designed). Meadow, wild and lawn have some by themselves; false = none */
  flowers?: { colors?: THREE.ColorRepresentation[]; amount?: number } | false;
}
export interface Grass { group: THREE.Group; tufts: number; blades: number; tris: number; dispose(): void }
interface Kind extends Shape { /** how much of the light over the ground it takes, 0..1 */ shade: number; /** tufts per square unit at medium */ per: number; h: [number, number]; root: string; tip: string; dry: string; head: string; stiff: number; droop: number; shadow: boolean; on: LayerName[]; rows?: number; /** 0 = tips in the colour of the ground, 1 = in their own */ own: number; bloom: number }
const G: LayerName[] = ['grass', 'dryGrass', 'moss', 'jungle'];
const kind = (k: Partial<Kind> & Pick<Kind, 'per' | 'blades' | 'w' | 'h' | 'root' | 'tip' | 'dry'>): Kind => ({ lean: [0.35, 0.95], spread: 0.16, heads: 'none', headShare: 0, var: 0.35, crop: false, head: '#ffffff', stiff: 0.9, droop: 0.5, shadow: false, on: [], own: 1, bloom: 0, body: 0, bodyH: 0.7, shade: 0.5, ...k });
const K: Record<GrassKind, Kind> = {
  lawn: kind({ shade: 0.36, per: 7, blades: 5, w: 0.056, h: [0.18, 0.33], root: '#5f8a35', tip: '#b4d667', dry: '#dcd277', on: G, own: 0.45, bloom: 0.4 }),
  meadow: kind({ shade: 0.44, per: 6.5, blades: 5, w: 0.062, h: [0.30, 0.62], root: '#5c8a34', tip: '#b2d45f', dry: '#e2d07a', head: '#efd894', heads: 'seed', headShare: 0.1, on: G, own: 0.45, stiff: 0.75, droop: 0.65, bloom: 1 }),
  wild: kind({ shade: 0.52, per: 4.6, blades: 7, w: 0.066, h: [0.48, 0.98], spread: 0.2, root: '#588532', tip: '#b8d062', dry: '#e6cd78', head: '#ecd08c', heads: 'seed', headShare: 0.2, on: G, own: 0.5, stiff: 0.65, droop: 0.85, bloom: 1.2, var: 0.45 }),
  wheat: kind({ shade: 1, body: 3, per: 8, blades: 3, w: 0.052, h: [0.98, 1.24], lean: [0.08, 0.34], spread: 0.17, heads: 'wheat', headShare: 1, root: '#b8904f', tip: '#e2bf6c', dry: '#f0dba0', head: '#eac876', stiff: 0.6, droop: 0.4, shadow: true, crop: true, rows: 0.34, var: 0.14 }),
  barley: kind({ shade: 1, body: 3, per: 8, blades: 3, w: 0.048, h: [0.84, 1.08], lean: [0.1, 0.42], spread: 0.17, heads: 'barley', headShare: 1, root: '#b8985a', tip: '#e2cd90', dry: '#f0e2b6', head: '#ecd9a2', stiff: 0.55, droop: 0.6, shadow: true, crop: true, rows: 0.34, var: 0.14 }),
  reeds: kind({ shade: 0.66, per: 4, blades: 7, w: 0.075, h: [1.3, 2.2], lean: [0.12, 0.5], spread: 0.22, heads: 'cattail', headShare: 0.15, root: '#5d8038', tip: '#aec660', dry: '#dcc274', head: '#8a5530', stiff: 0.95, droop: 0.55, shadow: true }),
  dune: kind({ shade: 0.5, per: 3, blades: 9, w: 0.056, h: [0.62, 1.1], lean: [0.3, 1.15], spread: 0.13, heads: 'seed', headShare: 0.12, root: '#b0ac70', tip: '#ccd292', dry: '#ecdda2', head: '#f0dcA4', stiff: 0.85, droop: 0.95, on: ['sand', 'coralSand', 'grass', 'dryGrass'], shadow: true, var: 0.4 }),
  seagrass: kind({ shade: 0.5, per: 4, blades: 6, w: 0.090, h: [0.9, 1.9], lean: [0.1, 0.45], spread: 0.2, root: '#2f7a55', tip: '#86cc78', dry: '#c8cf6e', stiff: 0.3, droop: 0.2, var: 0.5 }),
  heather: kind({ shade: 0.72, per: 7, blades: 6, w: 0.046, h: [0.28, 0.5], lean: [0.25, 0.85], spread: 0.2, heads: 'heather', headShare: 0.67, root: '#66683a', tip: '#8f9a52', dry: '#b09a62', head: '#cf7ab4', stiff: 1.1, droop: 0.25, var: 0.45 }),
  lavender: kind({ shade: 0.95, body: 3, bodyH: 0.6, per: 6, blades: 6, w: 0.040, h: [0.52, 0.8], lean: [0.2, 0.7], spread: 0.16, heads: 'lavender', headShare: 1, root: '#7f9660', tip: '#b2c48e', dry: '#c8c992', head: '#9b7fe2', stiff: 0.85, droop: 0.3, crop: true, rows: 0.75, var: 0.25 }),
  rice: kind({ shade: 0.7, body: 1, bodyH: 0.62, per: 7, blades: 7, w: 0.052, h: [0.5, 0.84], lean: [0.2, 0.75], spread: 0.12, heads: 'rice', headShare: 0.3, root: '#6f9a34', tip: '#bfdd64', dry: '#ecd872', head: '#f2d97c', stiff: 0.75, droop: 0.9, crop: true, rows: 0.40, var: 0.2 }),
  stubble: kind({ shade: 0.4, per: 8, blades: 4, w: 0.046, h: [0.15, 0.27], lean: [0.05, 0.4], root: '#c89a50', tip: '#f0d692', dry: '#f8e6bc', stiff: 2, droop: 0, crop: true, rows: 0.34, var: 0.3 }),
};
const PETALS = ['#fffaf0', '#ffdc58', '#f7a8c4', '#9db8ff'];

/** iPos = foot of the tuft and its turn; iPar = height, chance, ground normal x and z; iExt = dryness, tone, lean x and z (blossoms: colour) */
const VPARS = /* glsl */`
${MEADOW_GLSL}${DEEP_GLSL}
attribute vec4 aB, aC, iPos, iPar, iExt; uniform vec4 uGr, uGk, uMapR; uniform vec3 uGs; uniform vec3 uRoot, uTip, uDry, uHead; uniform sampler2D tGround; varying vec3 vGc; varying vec2 vGp; bool grDone = false; vec3 grP, grN, grR; float grH;
void grass(){ if (grDone) return; grDone = true; float t = aB.x, part = aC.w; float h = mix(uGr.x, uGr.y, iPar.y)*aB.w*iPar.x*2.0, cy = cos(iPos.w), sy = sin(iPos.w); vec2 foot = vec2(cy*aC.x + sy*aC.y, -sy*aC.x + cy*aC.y)*mix(0.85, 1.2, iPar.y);
  vec3 up = vec3(iPar.z*2.0 - 1.0, 0.0, iPar.w*2.0 - 1.0); up.y = sqrt(max(0.05, 1.0 - dot(up, up))); grN = up; grH = h/max(aB.w, 0.1); vec3 root = iPos.xyz + vec3(foot.x, -(foot.x*up.x + foot.y*up.z)/max(up.y, 0.35), foot.y); grR = root;
  float yaw = aB.y + iPos.w; vec2 dir = vec2(sin(yaw), cos(yaw)); vec3 wd = uGk.y > 0.5 ? vec3(vec2(0.5, 0.25)*sin(uTime*0.65 + root.x*0.42 + root.z*0.3) + 0.22*vec2(cos(uTime*0.9 + root.z*0.6), sin(uTime*0.8 + root.x*0.5)), 0.35) : meadowWind(root.xz);
  float fl = sin(uTime*(2.6 + iPar.y*2.2) + iPos.x*2.3 + iPos.z*1.7 + aB.y*3.0)*(0.05 + 0.12*wd.z)*uWind.z; vec2 td = meadowTread(root); float tl = min(1.0, length(td)); vec3 eye = cameraPosition - root; float dist = length(eye);
  // a little lean away from the eye: seen from above a tuft opens like a fan instead of ending in points
  vec2 push = dir*aB.z + (uGk.z > 0.5 ? vec2(0.0) : iExt.zw*2.0 - 1.0) + (wd.xy + dir*fl)*uGr.z + td*1.7 - normalize(eye.xz + 1e-3)*uGk.w; float pl = length(push), mx = 1.35; push *= mx*(1.0 - exp(-pl/mx))/max(pl, 1e-3); pl = length(push);
  // the blade is an arc: more lean towards the tip, its length kept
  vec2 pd = push/max(pl, 1e-3); float th = min(pl*(0.35 + 0.65*t)*0.95, 1.5), cs = cos(th), sn = sin(th), dr = uGr.w*t*t*0.35*min(pl, 1.0); vec3 c = root + vec3(pd.x*sn, cs - dr, pd.y*sn)*h*t*(1.0 - 0.40*tl);
  vec3 tang = normalize(vec3(pd.x*sn, max(cs - dr*1.6, -0.4), pd.y*sn)), sd = vec3(dir.y, 0.0, -dir.x), sc = normalize(cross(tang, eye)); if (dot(sc, sd) < 0.0) sc = -sc; vec3 side = normalize(mix(sd, sc, part > 0.5 ? 0.85 : 0.6)), outw = normalize(cross(side, tang));
  if (uGk.z > 0.5 && part > 0.5) { outw = normalize(eye/dist + vec3(pd.x*sn, 0.9, pd.y*sn)); side = normalize(cross(vec3(0.0, 0.0, -1.0), outw)); tang = cross(outw, side); }
  float far = part < 0.5 ? clamp(dist*0.024, 1.0, 1.9) : clamp(dist*0.022, 1.0, 1.5); vec3 o_ = vec3(position.x*far, position.y, position.z)*(part < 0.5 ? uGs.x : uGs.y); grP = c + side*o_.x + tang*o_.y + outw*o_.z;
  // colour: the foot is the ground itself in its deep tone, the tip the same paint with more light in it. What the ground knows about the shade that lies there (alpha of the map) climbs a good way up the blade
  vec4 gm = uGk.x < 0.0 ? vec4(uRoot, 0.4) : textureLod(tGround, (root.xz - uMapR.xy)/uMapR.zw, 2.0); vec3 g = gm.rgb; if (uGk.x >= 0.0) g *= g; float own = abs(uGk.x), oc = gm.a, bud = uGk.z; bool crop = own > 0.95 && bud < 0.5; float tone = aC.z > 0.66 ? 1.12 : aC.z < 0.33 ? 0.88 : 1.0; tone *= iPar.y > 0.70 ? 1.14 : iPar.y < 0.28 ? 0.86 : 1.0;
  vec3 tip = mix(uTip, uDry, bud > 0.5 ? 0.0 : smoothstep(0.44, 0.60, iExt.x + (aC.z - 0.5)*0.16)); vec3 lift = g*vec3(1.36, 1.27, 1.20) + vec3(0.014, 0.014, 0.010); if (own < 0.95) tip = mix(tip, vec3(dot(tip, vec3(0.25, 0.65, 0.10))), 0.16); tip = mix(lift, tip, own); vec3 ear = mix(uHead, uDry, uGs.z*smoothstep(0.44, 0.60, iExt.x)); /*tip*/
  vec3 low = crop ? mix(g, uRoot, 0.5) : g; float dk = crop ? (0.70 + 0.62*oc)*(1.0 - smoothstep(0.08, 0.86, t)) : (0.50 + 0.50*oc)*(1.0 - smoothstep(0.0, 0.62, t));
  vec3 col = mix(low, tip*tone, crop ? smoothstep(0.30, 0.95, t) : smoothstep(0.10, 0.85, t)); if (part > 0.1 && part < 0.5) { /* the leaves between the stalks: they are the inside of the field and never as bright as its top */ col = mix(low, tip*0.80*mix(0.92, 1.06, aC.z), smoothstep(0.25, 1.0, t)); dk = max(dk, 0.10 + 0.30*oc); } col = landDeep(col, min(1.25, dk));
  if (part > 1.5) col = uHead; else if (part > 0.5) col = bud > 0.5 ? iExt.rgb*iExt.rgb*mix(0.86, 1.0, step(0.8, aC.z)) : ear*mix(0.62, 1.10, aC.z)*(0.5 + 0.5*tone)*mix(0.90, 1.04, step(0.45, iExt.y));
  if (bud < 0.5) { col *= 1.0 + 0.16*(wd.z-0.35)*t; if (own < 0.95) col = mix(col, col*1.30 + vec3(0.030, 0.034, 0.012), wd.z*t*smoothstep(0.05, 0.4, uWind.z + uWind.w)); } vGc = col; vGp = vec2(position.x*step(part, 0.5)*20.0, dist); }
`;
interface Look { size: THREE.Vector3; gr: THREE.Vector4; gk: THREE.Vector4; root: THREE.Color; tip: THREE.Color; dry: THREE.Color; head: THREE.Color }
function grassPatch(engine: Engine, def: LevelDef, T: Terrain | undefined, l: Look): Patch {
  return { key: 'meadow', uniforms: { ...meadowUniforms(treadOf(engine, landOf(def))), uGr: { value: l.gr }, uGk: { value: l.gk }, uGs: { value: l.size }, tGround: T ? T.map : { value: null }, uMapR: { value: T ? T.rect : new THREE.Vector4(0, 0, 1, 1) }, uRoot: { value: l.root }, uTip: { value: l.tip }, uDry: { value: l.dry }, uHead: { value: l.head } },
    vertexPars: VPARS, vertexNormal: 'grass(); objectNormal = grN;', vertexPos: 'grass(); transformed = grP;',
    // each blade asks once: grass at its foot, so that the edge of a shadow runs through the meadow in tufts, tall plants at their top, or a field would lie in its own shade
    vertexShadow: 'worldPosition = vec4(grR + vec3(0.0, uGk.x > 0.95 ? grH*1.25 : 0.05, 0.0), 1.0);',
    fragPars: 'varying vec3 vGc; varying vec2 vGp;',
    fragColor: 'float gf = fwidth(vGp.x); diffuseColor.rgb = vGc*(1.0 - 0.13*smoothstep(-gf, gf, vGp.x)*smoothstep(1.1, 0.35, gf));', // the fold of the blade: one half a tone deeper, where one is close enough to see it
    fragRough: 'roughnessFactor = 1.0;' };
}
const PIECE: Record<string, { cell: number; wide: number; blades: number; seg: 2 | 3 | 4; kinds: number; /** how closely ears are drawn, and what that leaves for more tufts of corn */ ear: number; corn: number }> = { low: { cell: 60, wide: 1.28, blades: 0.75, seg: 2, kinds: 1, ear: 0, corn: 1.65 }, medium: { cell: 26, wide: 1.1, blades: 1, seg: 2, kinds: 2, ear: 1, corn: 1.15 }, high: { cell: 17, wide: 1, blades: 1, seg: 3, kinds: 3, ear: 2, corn: 1.08 }, ultra: { cell: 14, wide: 0.95, blades: 1.2, seg: 4, kinds: 3, ear: 2, corn: 1.05 } };

export function buildGrass(engine: Engine, def: LevelDef, o: GrassOpts = {}): Grass {
  const name = o.kind ?? 'meadow', k = K[name], f = landOf(def), T = terrainOf(def), rng = new Rng(def.id + ':grass:' + name + (o.seed ?? '')), [hx, hz] = boundsHalf(def.bounds), on = o.on ?? k.on, lowW = name === 'seagrass' ? -99 : -0.05, Q = o.cell ? { ...(PIECE[engine.quality.name] ?? PIECE.high), cell: o.cell } : PIECE[engine.quality.name] ?? PIECE.high, H = o.height ?? 1;
  const dens = k.per * (o.density ?? 1) * Math.pow(engine.quality.grass / 0.65, 0.75) * (k.body && k.heads !== 'none' ? Q.corn : 1), rows = k.rows, cell = 1 / Math.sqrt(dens), stepZ = rows ?? cell, stepX = rows ? 1 / (dens * rows) : cell, NX = Math.ceil((hx * 2) / stepX), NZ = Math.ceil((hz * 2) / stepZ), rd = o.road ?? (rows ? 0.25 : 0), pd = o.plot ?? (rows ? 0.5 : 0.05), maxSl = o.slope ?? 1.1, over = o.overhang ?? !rows, soft = !rows && name !== 'reeds' && name !== 'seagrass';
  const reach = rows ? 0.16 + 0.72 / Math.sqrt(dens) : 0.12 + k.spread * 1.1; const cx = Math.max(1, Math.round((hx * 2) / Q.cell)), cz = Math.max(1, Math.round((hz * 2) / Q.cell)), bins: number[][] = Array.from({ length: cx * cz }, () => []), buds: number[] = [], s = newSample(), nor: [number, number, number] = [0, 1, 0]; let n = 0;
  const bloom = o.flowers === false ? 0 : k.bloom * (o.flowers?.amount ?? 1) * (engine.quality.name === 'low' ? 0.75 : 1), petals = ((o.flowers || {}).colors ?? PETALS).map((c) => { const q = pigment(c); return [q.r, q.g, q.b].map((v) => Math.sqrt(v) * 255); });
  // corn in front of a building site would stand before its rim as the camera sees it: on that side (+z) it keeps three quarters of a unit more away
  const sites = def.plots.filter((p) => p.kind !== 'path'), hides = (x: number, z: number, d: number): boolean => { let b = 99, side = 0; for (const p of sites) { const q = Math.hypot(x - p.x, z - p.z); if (q < b) { b = q; side = (z - p.z) / (q || 1); } } return d < 0.75 * smooth(0.0, 0.7, side); };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = -hx + (i + (rows ? 0.5 + rng.range(-0.45, 0.45) : rng.next())) * stepX, z = -hz + (j + (rows ? 0.5 + rng.range(-0.12, 0.12) : rng.next())) * stepZ, a = rng.next(), b = rng.next(), c = rng.next(), d = rng.next();
    const e = -outlineSdf(def.bounds, x, z); if (e < (over ? 0.02 : 0.18)) continue; f.sampleIdx(f.idx(x, z), s); if (s.road < rd || s.plot < pd || (rows && s.plot < pd + 0.75 && hides(x, z, s.plot - pd)) || s.slope > maxSl || s.water < lowW) continue;
    let w = 1; if (T && on.length) w = Math.min(1, T.weight(on, x, z) + (o.thin ? 0.85 * T.weight(o.thin, x, z) : 0)); if (w < 0.06) continue; if (o.mask) w *= o.mask(x, z, s.h, s.slope, s); if (w < 0.05 || a > (rows ? smooth(0.30, 0.42, w) : smooth(0.0, 0.75, w)) * 1.05 + 0.02 || f.deck(x, z)) continue;
    const foot = T ? T.foot(x, z) : 1; if (foot < 0.22 && !rows) continue;
    // height: soft hills of longer and shorter grass; low where people walk; tall drifts along paths and around the feet of trees, fences and stones
    const clump = noise2(x * 0.55 + 3, z * 0.55), big = noise2(x * 0.13 + 31, z * 0.13), drift = smooth(0.42, 0.66, noise2(x * 0.42 + 17, z * 0.42 + 5)), edge = soft ? smooth(0.10, 0.40, s.road) * smooth(1.5, 0.6, s.road) * drift + smooth(0.95, 0.72, foot) * smooth(0.25, 0.45, foot) * 0.9 : 0;
    let hh = rows ? 0.92 + 0.16 * clump : lerp(0.62, 1.12, smooth(0.25, 0.75, big * 0.65 + clump * 0.35)); /* a field ends in a wall, a meadow runs out */ hh *= rows ? lerp(0.84, 1, smooth(rd - 0.05, rd + 0.4, s.road)) * lerp(0.55, 1, smooth(pd, pd + 0.6, s.plot)) : lerp(0.5, 1, smooth(0, 0.8, w)) * lerp(0.5, 1, smooth(rd - 0.05, rd + 0.7, s.road)) * lerp(0.45, 1, smooth(pd, pd + 0.8, s.plot)); hh = Math.min(1.7, hh * (1 + 0.55 * edge)); if (hh < 0.12) continue;
    const dry = clamp01((o.dryness ?? 0.35) * 0.75 + fbm2(x * 0.13 - 7, z * 0.13 + 5, 2) * 0.8), tone = clamp01(0.5 + fbm2(x * 0.21 + 50, z * 0.21, 2) * 0.9); f.calm(x, z, nor); let lx = 0, lz = 0;
    if (over && e < 0.22) { const g = (0.22 - e) * 3.2, r1 = outlineSdf(def.bounds, x + 0.05, z) - outlineSdf(def.bounds, x - 0.05, z), r2 = outlineSdf(def.bounds, x, z + 0.05) - outlineSdf(def.bounds, x, z - 0.05), rl = Math.hypot(r1, r2) || 1; lx = clamp((r1 / rl) * g, -0.9, 0.9); lz = clamp((r2 / rl) * g, -0.9, 0.9); }
    const N = [(nor[0] * 0.5 + 0.5) * 255, (nor[2] * 0.5 + 0.5) * 255], y = f.height(x, z) - 0.015;
    bins[Math.min(cz - 1, Math.floor(((z + hz) / (hz * 2)) * cz)) * cx + Math.min(cx - 1, Math.floor(((x + hx) / (hx * 2)) * cx))].push(x, y, z, c * Math.PI * 2, clamp01(hh * 0.5) * 255, d * 255, N[0], N[1], dry * 255, tone * 255, (lx * 0.5 + 0.5) * 255, (lz * 0.5 + 0.5) * 255); n++; T?.cover(x, z, reach * (rows ? 1 : 0.8 + 0.4 * d), k.shade * (rows ? 1 : Math.min(1.15, 0.30 + 0.80 * hh)));
    if (!bloom || s.plot < 0.5 || s.road < 0.12) continue;
    // blossoms stand together: a few big drifts, each of one colour, and more of them where the long grass is
    const fd = noise2(x * 0.30 + 91, z * 0.30 + 13), many = (smooth(0.60, 0.74, fd) * 0.55 + 0.35 * clamp01(edge)) * bloom; if (rng.next() > (many * 1.7) / Math.max(1, dens * 0.5) * 1.0) continue;
    const pc = petals[Math.min(petals.length - 1, Math.floor(noise2(x * 0.11 + 7, z * 0.11 + 70) * 1.6 * petals.length - 0.3 * petals.length + rng.range(-0.25, 0.25)) | 0)] ?? petals[0], bx = x + rng.range(-0.1, 0.1), bz = z + rng.range(-0.1, 0.1);
    buds.push(bx, f.height(bx, bz) - 0.01, bz, b * Math.PI * 2, clamp01(Math.max(0.7, hh) * 0.62) * 255, d * 255, N[0], N[1], pc[0], pc[1], pc[2], 0); T?.cover(bx, bz, 0.34, 0.62);
  }
  const mats: THREE.Material[] = [], geos: THREE.BufferGeometry[] = [], group = new THREE.Group(); group.name = 'grass:' + name; let tris = 0; const own = T ? k.own : -1;
  const material = (l: Look): THREE.MeshStandardMaterial => { const m = patchMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), grassPatch(engine, def, T, l)); m.name = 'land-grass'; Object.assign(m.userData, { sways: true, noCaustics: name !== 'seagrass', noWet: true, flat: 1, ink: 0 }); mats.push(m); return m; };
  const look = (h: [number, number], bud: number): Look => ({ /* shorter plants of a kind are slimmer and carry smaller heads */ size: bud ? new THREE.Vector3(1, 1, 0) : new THREE.Vector3(clamp(Math.sqrt(H), 0.7, 1.2), clamp(H, 0.5, 1.15), /* ears bleach in the dry patches, flowers do not */ ['wheat', 'barley', 'rice', 'seed'].includes(k.heads) ? 0.6 : 0), gr: new THREE.Vector4(h[0] * H, h[1] * H, 1 / k.stiff, k.droop), gk: new THREE.Vector4(own, name === 'seagrass' ? 1 : 0, bud, rows ? 0.05 : 0.22), root: pigment(o.root ?? k.root), tip: pigment(o.tip ?? k.tip), dry: pigment(o.dry ?? k.dry), head: pigment(bud ? '#f0ab2c' : o.head ?? k.head) });
  const put = (b: number[], sh: Tuft, m: THREE.Material, dm: THREE.Material | null, top: number): void => {
    const N = b.length / 12, g = new THREE.InstancedBufferGeometry(), A = new Float32Array(N * 4), P = new Uint8Array(N * 4), E = new Uint8Array(N * 4), lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9), v = new THREE.Vector3(); for (const q of ['position', 'normal', 'aB', 'aC']) g.setAttribute(q, sh.geo.getAttribute(q)); g.setIndex(sh.geo.getIndex());
    for (let i = 0; i < N; i++) { for (let c = 0; c < 4; c++) { A[i * 4 + c] = b[i * 12 + c]; P[i * 4 + c] = b[i * 12 + 4 + c]; E[i * 4 + c] = b[i * 12 + 8 + c]; } v.set(A[i * 4], A[i * 4 + 1], A[i * 4 + 2]); lo.min(v); hi.max(v); }
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iPar', new THREE.InstancedBufferAttribute(P, 4, true)); g.setAttribute('iExt', new THREE.InstancedBufferAttribute(E, 4, true)); g.instanceCount = N; lo.subScalar(0.8); hi.add(v.set(0.8, top, 0.8)); g.boundingBox = new THREE.Box3(lo, hi); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); tris += N * sh.tris; geos.push(g);
    const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.castShadow = !!dm; if (dm) { me.customDepthMaterial = dm; if (sh.cast < g.index!.count) { me.onBeforeShadow = () => g.setDrawRange(0, sh.cast); me.onAfterShadow = () => g.setDrawRange(0, Infinity); } } me.matrixAutoUpdate = false; me.name = 'grass'; group.add(me); };
  const mat = material(look(k.h, 0)), shadow = o.castShadow ?? (k.shadow && engine.quality.name !== 'low'), dm = shadow ? depthMaterialFor(mat) : null; if (dm) dm.side = THREE.DoubleSide;
  const shape = { ...k, blades: Math.max(3, Math.round(k.blades * Q.blades)), w: k.w * Q.wide }, shapes = Array.from({ length: Q.kinds }, () => tuft(shape, rng, Q.seg, Q.ear)); bins.forEach((b, i) => { if (b.length) put(b, shapes[i % shapes.length], mat, dm, k.h[1] * H * 1.7 + 0.5); });
  const beds: number[][] = !o.cell ? [buds] : Array.from({ length: cx * cz }, () => []); if (o.cell) for (let i = 0; i < buds.length; i += 12) { const c = beds[clamp(Math.floor(((buds[i + 2] + hz) / (hz * 2)) * cz), 0, cz - 1) * cx + clamp(Math.floor(((buds[i] + hx) / (hx * 2)) * cx), 0, cx - 1)]; for (let q = 0; q < 12; q++) c.push(buds[i + q]); }
  if (buds.length) { const fine = engine.quality.name !== 'low', sh = blossoms(3, fine ? 0.095 : 0.115, rng, fine); shapes.push(sh); const bm = material(look([Math.max(0.3, k.h[0]), Math.max(0.44, k.h[1] * 0.9)], 1)); for (const q of beds) if (q.length) put(q, sh, bm, null, 1.4); }
  return { group, tufts: n, blades: n * shape.blades, tris, dispose() { geos.forEach((g) => g.dispose()); shapes.forEach((x) => x.geo.dispose()); mats.forEach((m) => m.dispose()); dm?.dispose(); } };
}
