/** Geometry-blade grass and field crops: instanced tufts in culled chunks, one shared wind, trampling, light through the blades. See docs/kit-land.md. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, depthMaterialFor, type Patch } from '@/render/patch';
import { Rng } from '@/core/rng';
import { clamp, clamp01, fbm2, smooth } from '@/core/math';
import { landOf, newSample } from '../terrain/field';
import { terrainOf, type LayerName } from '../terrain';
import { MACRO_GLSL } from '../terrain/material';
import { noiseTex } from '../terrain/bank';
import { boundsHalf, outlineSdf } from '../terrain/outline';
import type { Mask } from '../terrain/masks';
import { TRANS_PARS, TRANS_PHYS, WIND_GLSL, windUniforms } from '../flora/wind';
export { setBend, BEND } from '../flora/wind';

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
  root?: THREE.ColorRepresentation; tip?: THREE.ColorRepresentation; /** second tip colour mixed in patches */ dry?: THREE.ColorRepresentation; head?: THREE.ColorRepresentation;
  /** 0..1 share of the dry tone */
  dryness?: number;
  /** clearance from the road edge / plot pad where blades have died out */
  road?: number; plot?: number;
  /** let tufts hang over the cut edge of the slab, default true */
  overhang?: boolean;
  seed?: string; castShadow?: boolean;
  /** steepest rise/run it holds on to, default 1.1 */
  slope?: number;
}
export interface Grass { group: THREE.Group; tufts: number; blades: number; tris: number; dispose(): void }
interface Kind { per: number; blades: number; seg: number; h: [number, number]; w: number; lean: [number, number]; spread: number; heads: 'none' | 'seed' | 'wheat' | 'barley' | 'cattail' | 'heather' | 'lavender' | 'rice'; headShare: number; root: string; tip: string; dry: string; head: string; stiff: number; trans: number; shadow: boolean; on: LayerName[]; rows?: number; droop: number; var: number }
const G: LayerName[] = ['grass', 'dryGrass', 'moss', 'jungle'];
const K: Record<GrassKind, Kind> = {
  lawn: { per: 16, blades: 7, seg: 2, h: [0.16, 0.30], w: 0.038, lean: [0.1, 0.6], spread: 0.16, heads: 'none', headShare: 0, root: '#3e5121', tip: '#839d47', dry: '#c0b058', head: '#fff', stiff: 0.9, trans: 0.9, shadow: false, on: G, droop: 0.4, var: 0.35 },
  meadow: { per: 13, blades: 8, seg: 3, h: [0.28, 0.62], w: 0.039, lean: [0.15, 0.75], spread: 0.17, heads: 'seed', headShare: 0.09, root: '#3b4c1e', tip: '#879f45', dry: '#c4b069', head: '#cfb77c', stiff: 0.7, trans: 1, shadow: false, on: G, droop: 0.55, var: 0.5 },
  wild: { per: 9, blades: 11, seg: 3, h: [0.45, 0.95], w: 0.042, lean: [0.2, 0.9], spread: 0.16, heads: 'seed', headShare: 0.2, root: '#3d4f1c', tip: '#9aa94a', dry: '#d2b46a', head: '#c9a878', stiff: 0.6, trans: 1, shadow: false, on: G, droop: 0.8, var: 0.6 },
  wheat: { per: 13, blades: 4, seg: 3, h: [1.0, 1.28], w: 0.034, lean: [0.03, 0.22], spread: 0.15, heads: 'wheat', headShare: 0.8, root: '#8a6a2a', tip: '#dcb055', dry: '#eccb7c', head: '#f0c566', stiff: 0.55, trans: 0.8, shadow: true, on: [], rows: 0.27, droop: 0.35, var: 0.14 },
  barley: { per: 13, blades: 4, seg: 3, h: [0.85, 1.1], w: 0.030, lean: [0.05, 0.32], spread: 0.15, heads: 'barley', headShare: 0.85, root: '#8a7434', tip: '#d8c07a', dry: '#ecdca4', head: '#ecd693', stiff: 0.5, trans: 1, shadow: true, on: [], rows: 0.27, droop: 0.6, var: 0.14 },
  reeds: { per: 5, blades: 9, seg: 4, h: [1.3, 2.3], w: 0.07, lean: [0.04, 0.35], spread: 0.22, heads: 'cattail', headShare: 0.22, root: '#465222', tip: '#9aa651', dry: '#c4ab62', head: '#5d3a20', stiff: 0.9, trans: 0.8, shadow: true, on: [], droop: 0.5, var: 0.35 },
  dune: { per: 2.6, blades: 24, seg: 3, h: [0.6, 1.15], w: 0.030, lean: [0.15, 1.0], spread: 0.10, heads: 'seed', headShare: 0.08, root: '#76764a', tip: '#b6bb84', dry: '#dccb94', head: '#d9c58e', stiff: 0.8, trans: 0.7, shadow: true, on: ['sand', 'coralSand', 'grass', 'dryGrass'], droop: 0.9, var: 0.4 },
  seagrass: { per: 6, blades: 9, seg: 5, h: [0.9, 2.0], w: 0.085, lean: [0.05, 0.4], spread: 0.18, heads: 'none', headShare: 0, root: '#1e4a34', tip: '#6fae62', dry: '#a9b25a', head: '#fff', stiff: 0.25, trans: 1.2, shadow: false, on: [], droop: 0.2, var: 0.5 },
  heather: { per: 11, blades: 8, seg: 2, h: [0.26, 0.5], w: 0.034, lean: [0.1, 0.7], spread: 0.19, heads: 'heather', headShare: 0.8, root: '#3d3a20', tip: '#6e6f3c', dry: '#8c7a4e', head: '#a4568f', stiff: 1, trans: 0.7, shadow: false, on: [], droop: 0.2, var: 0.5 },
  lavender: { per: 7, blades: 12, seg: 3, h: [0.5, 0.8], w: 0.024, lean: [0.1, 0.55], spread: 0.14, heads: 'lavender', headShare: 0.75, root: '#5a6844', tip: '#93a078', dry: '#a8a87a', head: '#7a5fc0', stiff: 0.8, trans: 0.8, shadow: false, on: [], rows: 0.75, droop: 0.25, var: 0.25 },
  rice: { per: 9, blades: 9, seg: 3, h: [0.5, 0.85], w: 0.034, lean: [0.1, 0.6], spread: 0.10, heads: 'rice', headShare: 0.3, root: '#4c6a1e', tip: '#a4c24a', dry: '#d4c25a', head: '#dcc36a', stiff: 0.7, trans: 1.2, shadow: false, on: [], rows: 0.38, droop: 0.9, var: 0.2 },
  stubble: { per: 13, blades: 6, seg: 1, h: [0.14, 0.26], w: 0.032, lean: [0.0, 0.25], spread: 0.14, heads: 'none', headShare: 0, root: '#a07c3c', tip: '#e6c884', dry: '#f0dcac', head: '#fff', stiff: 2, trans: 0.4, shadow: false, on: [], rows: 0.27, droop: 0, var: 0.3 },
};

/** Vertex layout: position = offset in the blade frame (x across, y along, z out), aB = t along, yaw, lean, height factor; aC = base x, base z, shade, kind(0 leaf, 1 head) */
function tuftGeometry(k: Kind, rng: Rng, fine: boolean, plain = false): { geo: THREE.InstancedBufferGeometry; tris: number } {
  const P: number[] = [], B: number[] = [], C: number[] = [], I: number[] = []; const v = (x: number, y: number, z: number, t: number, b: number[], s: number, kind: number): number => { P.push(x, y, z); B.push(t, b[0], b[1], b[2]); C.push(b[3], b[4], s, kind); return P.length / 3 - 1; };
  for (let i = 0; i < k.blades; i++) {
    const a = (i / k.blades) * Math.PI * 2 + rng.range(-0.5, 0.5), r = k.spread * Math.sqrt(rng.next()) * (k.rows ? 0.9 : 1.15), hf = rng.range(1 - k.var, 1), lean = rng.range(k.lean[0], k.lean[1]) * (0.5 + 0.5 * r / k.spread) , head = k.heads !== 'none' && rng.next() < k.headShare; const b = [a + rng.range(-0.7, 0.7), lean, head ? Math.min(1, hf * 1.12) : hf * (k.heads === 'wheat' || k.heads === 'barley' ? 0.8 : 1), Math.sin(a) * r, Math.cos(a) * r], sh = rng.next();
    const seg = fine ? k.seg : Math.max(1, k.seg - 1), w = k.w * (head && k.heads !== 'cattail' ? 0.42 : 1) * rng.range(0.8, 1.2); let L = -1, R = -1;
    for (let q = 0; q <= seg; q++) { const t = q / seg; if (q === seg) { if (head) { const l = v(-w * 0.5, 0, 0, 0.98, b, sh, 0), rr = v(w * 0.5, 0, 0, 0.98, b, sh, 0); I.push(L, R, rr, L, rr, l); } else { const e = v(0, 0, 0, 1, b, sh, 0); I.push(L, R, e); } } else { const ww = w * (head ? 1 : 1 - Math.pow(t, 2.2) * 0.75) * (q === 0 ? 0.75 : 1); const l = v(-ww, 0, 0, t, b, sh, 0), rr = v(ww, 0, 0, t, b, sh, 0); if (q > 0) I.push(L, R, rr, L, rr, l); L = l; R = rr; } }
    if (!head) continue;
    const ear = (y0: number, y1: number, ry: number, n: number, taper: number): void => { // faceted spindle
      const ring: number[][] = []; const rows = fine ? 3 : 2; if (plain) { n = 3; ry *= 1.15; } for (let q = 0; q <= rows; q++) { const t = q / rows, rad = ry * (fine ? 1 : 1.12) * Math.sin(Math.PI * (0.14 + 0.80 * t * (1 - taper * 0.12))) * (1 - taper * 0.35 * t), rw: number[] = []; for (let c = 0; c < n; c++) { const an = (c / n) * Math.PI * 2; rw.push(v(Math.cos(an) * rad, y0 + (y1 - y0) * t, Math.sin(an) * rad, 1, b, 0.35 + 0.65 * ((q + c) % 2), 1)); } ring.push(rw); }
      for (let q = 0; q < rows; q++) for (let c = 0; c < n; c++) { const d = (c + 1) % n; I.push(ring[q][c], ring[q + 1][c], ring[q + 1][d], ring[q][c], ring[q + 1][d], ring[q][d]); } };
    const spike = (x: number, y: number, z: number, x2: number, y2: number, z2: number, w2: number, s: number): void => { const e = v(x - w2, y, z, 1, b, s, 1), f = v(x + w2, y, z, 1, b, s, 1), g = v(x2, y2, z2, 1, b, 1, 1); I.push(e, f, g); };
    if (k.heads === 'wheat') { ear(-0.03, 0.27, 0.042, 4, 0.7); for (let q = 0; q < 3; q++) { const s = q % 2 ? 1 : -1; spike(s * 0.03, 0.06 + q * 0.06, 0, s * 0.075, 0.24 + q * 0.055, rng.range(-0.05, 0.05), 0.006, 0.9); } }
    else if (k.heads === 'barley') { ear(-0.02, 0.20, 0.034, 4, 0.8); for (let q = 0; q < 5; q++) { const s = (q / 4 - 0.5) * 2; spike(s * 0.02, 0.06 + (q % 3) * 0.04, 0, s * 0.13, 0.42 + rng.range(-0.04, 0.04), rng.range(-0.08, 0.08), 0.0055, 1); } }
    else if (k.heads === 'cattail') { ear(-0.42, -0.02, 0.058, 6, 0.02); spike(0, -0.04, 0, 0, 0.18, 0, 0.012, 0.6); }
    else if (k.heads === 'seed') { ear(-0.04, 0.13, 0.017, 3, 0.8); }
    else if (k.heads === 'rice') { ear(-0.02, 0.16, 0.026, 3, 0.6); }
    else if (k.heads === 'heather') { ear(-0.19, 0.02, 0.034, 4, 0.8); }
    else { ear(-0.17, 0.03, 0.032, 4, 0.6); spike(0, 0, 0, 0, 0.06, 0, 0.012, 1); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 4)); g.setIndex(I); return { geo: g, tris: I.length / 3 };
}

const VPARS = /* glsl */`
${WIND_GLSL}${MACRO_GLSL}
attribute vec4 aB, aC, iPos, iPar, iExt; uniform vec4 uGr; uniform vec2 uGw; uniform vec3 uRoot, uTip, uDry, uHead; uniform sampler2D tLandNoise; varying vec3 vGc; varying vec3 vGp; bool grDone = false; vec3 grP, grN;
void grass(){ if (grDone) return; grDone = true; float t = aB.x; float h = mix(uGr.x, uGr.y, iPar.y)*aB.w*iPar.x*2.0; float yaw = aB.y + iPos.w; float cy = cos(iPos.w), sy = sin(iPos.w); vec2 base = vec2(cy*aC.x + sy*aC.y, -sy*aC.x + cy*aC.y)*mix(0.8, 1.2, iPar.y);
  vec3 up = normalize(vec3(iPar.z*2.0-1.0, 0.0, iPar.w*2.0-1.0) + vec3(0.0, 1.0, 0.0)*sqrt(max(0.05, 1.0 - dot(iPar.zw*2.0-1.0, iPar.zw*2.0-1.0)))); vec3 root = iPos.xyz + vec3(base.x, -(base.x*up.x + base.y*up.z)/max(up.y, 0.35), base.y);
  vec2 dir = vec2(sin(yaw), cos(yaw)); vec3 wd = landWind(root.xz*1.0 + base*2.0); float fl = sin(uTime*(3.1 + iPar.y*2.7) + iPos.x*2.3 + iPos.z*1.7 + aB.y*3.0)*(0.05 + 0.16*wd.z)*uWind.z; vec3 bd = landBend(root);
  float ln = aB.z*(1.0 + 0.3*uGr.w); vec2 push = dir*ln + (wd.xy + dir*fl)*uGr.z + bd.xz*1.7; float pl = length(push); float mx = 1.45; push *= mx*(1.0-exp(-pl/mx))/max(pl, 1e-3); pl = length(push);
  // the stalk bends as a circular-ish arc: more lean toward the tip, length kept
  float th = pl*(0.45 + 0.55*t); vec2 pd = push/max(pl, 1e-3); float cs = cos(min(th*0.95, 1.5)), sn = sin(min(th*0.95, 1.5)); float dr = uGr.w*t*t*0.35*min(pl, 1.0); vec3 c = root + vec3(pd.x*sn, cs - dr, pd.y*sn)*h*t*(1.0-0.45*bd.y);
  vec3 tang = normalize(vec3(pd.x*sn, max(cs - dr*1.6, -0.4), pd.y*sn)); vec3 toC = cameraPosition - c; vec3 sd = vec3(dir.y, 0.0, -dir.x); vec3 sc = normalize(cross(tang, toC)); if (dot(sc, sd) < 0.0) sc = -sc; vec3 side = aC.w > 0.5 ? sd : normalize(mix(sd, sc, 0.55)); vec3 outw = normalize(cross(side, tang)); if (outw.y < 0.0 && aC.w < 0.5) outw = -outw;
  float far = clamp(length(toC)*0.0105, 1.0, 2.0); vec3 off = position; if (aC.w < 0.5) off.x *= far; grP = c + side*off.x + tang*off.y + outw*off.z;
  if (aC.w > 0.5) grN = normalize(side*off.x*22.0 + outw*off.z*22.0 + up*0.7 + tang*0.15); else grN = normalize(up*1.5 + outw*0.55 + side*sign(position.x)*0.55 + vec3(push.x, 0.0, push.y)*0.12);
  vec3 mac = landMacro(tLandNoise, iPos.xz); float nz2 = textureLod(tLandNoise, iPos.xz*0.047, 0.0).r; float dy = clamp(iExt.x + (aC.z-0.5)*0.55, 0.0, 1.0); vec3 tip = mix(uTip, uDry, smoothstep(0.35, 0.8, dy)); tip *= 0.84 + 0.32*aC.z; float tt = t*t*(3.0-2.0*t); vec3 col = mix(uRoot*(0.75+0.25*iExt.z), tip, mix(tt, t, 0.5)); if (aC.w > 0.5) { col = uHead*(0.62 + 0.5*aC.z)*mix(vec3(1.0), uDry/max(uTip, vec3(0.02)), 0.12*dy); }
  col *= mac*(0.90 + 0.22*nz2)*(1.0 + 0.16*(wd.z-0.35)*t); vGc = col; vGp = vec3(aC.w > 0.5 ? 1.0 : t, iExt.z, aC.w); }
`;
function grassPatch(engine: Engine, k: Kind, o: GrassOpts, macro: { a: THREE.Color; b: THREE.Color; amount: number }): Patch {
  const c = (v: THREE.ColorRepresentation): THREE.Color => new THREE.Color(v); const H = o.height ?? 1;
  return { key: 'landgrass', uniforms: { ...windUniforms(), tLandNoise: { value: noiseTex() }, uGr: { value: new THREE.Vector4(k.h[0] * H, k.h[1] * H, 1 / k.stiff, k.droop) }, uGw: { value: new THREE.Vector2(k.w, k.trans) }, uRoot: { value: c(o.root ?? k.root) }, uTip: { value: c(o.tip ?? k.tip) }, uDry: { value: c(o.dry ?? k.dry) }, uHead: { value: c(o.head ?? k.head) }, uMacroA: { value: macro.a }, uMacroB: { value: macro.b }, uMacroK: { value: macro.amount } },
    vertexPars: VPARS, vertexNormal: 'grass(); objectNormal = grN;', vertexPos: 'grass(); transformed = grP;',
    fragPars: `${TRANS_PARS} uniform vec2 uGw; varying vec3 vGc; varying vec3 vGp;`,
    fragColor: 'float occ = mix(0.30, 1.0, smoothstep(0.0, 0.75, vGp.x))*mix(0.5, 1.0, vGp.y); diffuseColor.rgb = vGc*mix(0.62, 1.0, occ); leafT = uGw.y*smoothstep(0.05, 0.8, vGp.x)*(1.0-0.5*vGp.z); leafC = vec3(1.10, 1.18, 0.62);',
    fragRough: 'roughnessFactor = mix(0.85, 0.55, vGp.x);', fragNormal: 'normal = normalize(vNormal);', fragPhys: TRANS_PHYS,
    fragLight: 'float go = mix(0.35, 1.0, smoothstep(0.0, 0.8, vGp.x))*mix(0.45, 1.0, vGp.y); reflectedLight.indirectDiffuse *= go; reflectedLight.indirectSpecular *= go; reflectedLight.directSpecular *= go*0.6; reflectedLight.directDiffuse *= mix(0.55, 1.0, go);' };
}

export function buildGrass(engine: Engine, def: LevelDef, o: GrassOpts = {}): Grass {
  const kind = o.kind ?? 'meadow', k = K[kind], f = landOf(def), T = terrainOf(def), rng = new Rng(def.id + ':grass:' + kind + (o.seed ?? '')), [hx, hz] = boundsHalf(def.bounds); const on = o.on ?? k.on; const lowW = kind === 'seagrass' ? -99 : -0.05;
  const q = engine.quality.grass, dens = k.per * (o.density ?? 1) * Math.min(1.35, q), wid = 1 / Math.sqrt(Math.min(1, Math.max(0.35, q))); const cell = 1 / Math.sqrt(dens); const crop = k.rows !== undefined; const CH = { low: 30, medium: 18, high: 11, ultra: 11 }[engine.quality.name]; const cx = Math.max(1, Math.round((hx * 2) / CH)), cz = Math.max(1, Math.round((hz * 2) / CH)); const bins: number[][] = Array.from({ length: cx * cz }, () => []); const s = newSample(); const rd = o.road ?? (crop ? 0.25 : 0.0), pd = o.plot ?? (crop ? 0.5 : 0.05), nxs = Math.ceil((hx * 2) / cell), nzs = Math.ceil((hz * 2) / (crop ? k.rows! : cell)); const stepX = crop ? 1 / (dens * k.rows!) : cell, NX = crop ? Math.ceil((hx * 2) / stepX) : nxs; let n = 0; const nor: [number, number, number] = [0, 1, 0]; const maxSl = o.slope ?? 1.1; const over = o.overhang ?? !crop;
  for (let j = 0; j < nzs; j++) for (let i = 0; i < NX; i++) {
    const x = -hx + (i + (crop ? 0.5 + rng.range(-0.45, 0.45) : rng.next())) * stepX, z = -hz + (j + (crop ? 0.5 + rng.range(-0.12, 0.12) : rng.next())) * (crop ? k.rows! : cell), a = rng.next(), b = rng.next(), c = rng.next(), d = rng.next();
    const e = -outlineSdf(def.bounds, x, z); if (e < (over ? 0.02 : 0.18)) continue; const kk = f.idx(x, z); f.sampleIdx(kk, s); if (s.road < rd || s.plot < pd || s.slope > maxSl || s.water < lowW) continue;
    let w = 1; if (T && on.length) w = Math.min(1, T.weight(on, x, z) + (o.thin ? 0.85 * T.weight(o.thin, x, z) : 0)); if (w < 0.06) continue; if (o.mask) w *= o.mask(x, z, s.h, s.slope, s); if (w < 0.05 || a > smooth(0.0, 0.75, w) * 1.05 + 0.02) continue; if (f.deck(x, z)) continue;
    const clump = fbm2(x * 0.55 + 3, z * 0.55, 3) * 0.5 + 0.5, big = fbm2(x * 0.11 + 31, z * 0.11, 3) * 0.5 + 0.5; let hh = crop ? 0.92 + 0.16 * clump : 0.55 + 0.75 * clump * (0.6 + 0.8 * big); hh *= mix(0.45, 1, smooth(0, 0.8, w)) * mix(0.5, 1, smooth(rd - 0.05, rd + 0.9, s.road)) * mix(0.5, 1, smooth(pd, pd + 0.7, s.plot)); if (hh < 0.12) continue;
    const dryB = clamp01((o.dryness ?? 0.35) * 0.9 + (fbm2(x * 0.16 - 7, z * 0.16 + 5, 3)) * 0.75 + (b - 0.5) * 0.25); f.normal(x, z, nor); let nx = nor[0], nz = nor[2]; if (over && e < 0.22) { const g = (0.22 - e) * 3.2; const r1 = outlineSdf(def.bounds, x + 0.05, z) - outlineSdf(def.bounds, x - 0.05, z), r2 = outlineSdf(def.bounds, x, z + 0.05) - outlineSdf(def.bounds, x, z - 0.05), rl = Math.hypot(r1, r2) || 1; nx = clamp(nx + (r1 / rl) * g, -0.9, 0.9); nz = clamp(nz + (r2 / rl) * g, -0.9, 0.9); }
    const bi = Math.min(cz - 1, Math.floor(((z + hz) / (hz * 2)) * cz)) * cx + Math.min(cx - 1, Math.floor(((x + hx) / (hx * 2)) * cx)); bins[bi].push(x, f.height(x, z) - 0.015, z, c * Math.PI * 2, clamp01(hh * 0.5) * 255, d * 255, (nx * 0.5 + 0.5) * 255, (nz * 0.5 + 0.5) * 255, dryB * 255, 0, clamp01(s.ao * 1.1) * 255, 0); n++;
  }
  const macro = T?.macro ?? { a: new THREE.Color('#fff3d6'), b: new THREE.Color('#cfe0c4'), amount: 0.55 };
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), grassPatch(engine, { ...k, w: k.w }, o, macro)); mat.name = 'land-grass'; mat.userData.sways = true; mat.userData.noCaustics = kind !== 'seagrass'; const shadow = o.castShadow ?? (k.shadow && engine.quality.name !== 'low'); const dm = shadow ? depthMaterialFor(mat) : null; if (dm) dm.side = THREE.DoubleSide;
  const group = new THREE.Group(); group.name = 'grass:' + kind; const shapes = [0, 1, 2].map(() => tuftGeometry(engine.quality.name === 'low' ? { ...k, blades: Math.max(3, Math.ceil(k.blades * 0.7)), w: k.w * wid * 1.2 } : { ...k, w: k.w * wid }, rng, engine.quality.name === 'ultra', engine.quality.name === 'low')); let tris = 0; const geos: THREE.BufferGeometry[] = [];
  bins.forEach((b, bi) => { if (!b.length) return; const m = b.length / 12, sh = shapes[bi % 3], g = new THREE.InstancedBufferGeometry(); for (const nme of ['position', 'normal', 'aB', 'aC']) g.setAttribute(nme, sh.geo.getAttribute(nme)); g.setIndex(sh.geo.getIndex()); const A = new Float32Array(m * 4), P = new Uint8Array(m * 4), E = new Uint8Array(m * 4); const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9); for (let i = 0; i < m; i++) { for (let c = 0; c < 4; c++) { A[i * 4 + c] = b[i * 12 + c]; P[i * 4 + c] = b[i * 12 + 4 + c]; E[i * 4 + c] = b[i * 12 + 8 + c]; } lo.min(new THREE.Vector3(A[i * 4], A[i * 4 + 1], A[i * 4 + 2])); hi.max(new THREE.Vector3(A[i * 4], A[i * 4 + 1], A[i * 4 + 2])); }
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iPar', new THREE.InstancedBufferAttribute(P, 4, true)); g.setAttribute('iExt', new THREE.InstancedBufferAttribute(E, 4, true)); g.instanceCount = m; const top = k.h[1] * (o.height ?? 1) + 0.6; hi.y += top; lo.subScalar(0.8); hi.x += 0.8; hi.z += 0.8; g.boundingBox = new THREE.Box3(lo, hi); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); tris += m * sh.tris; geos.push(g);
    const me = new THREE.Mesh(g, mat); me.receiveShadow = true; me.castShadow = !!dm; if (dm) me.customDepthMaterial = dm; me.matrixAutoUpdate = false; me.name = 'grass'; group.add(me); });
  return { group, tufts: n, blades: n * k.blades, tris, dispose() { geos.forEach((g) => g.dispose()); shapes.forEach((x) => x.geo.dispose()); mat.dispose(); dm?.dispose(); } };
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
