/** Registry of plants and the one function that puts them on the ground: `plant(engine, 'spruce', spots, opts)`. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import { detail } from '@/core/detail';
import { LAYER } from '@/render/shared';
import type { Spot } from '../terrain/scatter';
import type { Terrain } from '../terrain';
import type { LayerName } from '../terrain/layers';
import { Sculpt, rgb, type V3 } from './sculpt';
import { floraMaterial, type FloraLook } from './material';

export type Lod = 0 | 1 | 2;
/** Colours a level can override. `leaf` = body of the foliage, `leaf2` = where the sun hits it squarely (and some of the clumps), `flower` = petals/fruit/caps. */
export interface PlantStyle { leaf?: THREE.ColorRepresentation; leaf2?: THREE.ColorRepresentation; bark?: THREE.ColorRepresentation; flower?: THREE.ColorRepresentation; flower2?: THREE.ColorRepresentation }
export interface Brush { s: Sculpt; r: Rng; lod: Lod; /** colour lookup with the species default */ col(k: keyof PlantStyle, def: string): V3; style: PlantStyle }
export interface PlantSpec {
  build(b: Brush): void;
  variants: number;
  /** nominal height in units at scale 1 (for sightline tests and docs) */
  h: number;
  /** contact shade on the terrain: radius, strength */
  shade?: [number, number];
  /** terrain layer to paint underneath if the level uses it: layer, radius */
  floor?: [LayerName, number];
  shadow?: boolean; bend?: boolean; underwater?: boolean; /** default instance tint variation */ vary?: number; /** sink into the ground, units */ sink?: number; /** lean with the slope 0..1 */ lean?: number;
  /** every tree stands a little differently: random tilt (rad) and stretch, so that neighbours with the same shape are no copies */ tilt?: number;
}
export const PLANTS: Record<string, PlantSpec> = {};
export const definePlants = <K extends string>(o: Record<K, PlantSpec>): Record<K, PlantSpec> => { Object.assign(PLANTS, o); return o; };

export interface PlantOpts extends PlantStyle, FloraLook {
  /** geometry detail: 0 hero, 1 normal, 2 forest. 'auto' (default) picks the finest that fits the triangle allowance of the quality level */
  lod?: Lod | 'auto'; variants?: number; seed?: string; vary?: number; castShadow?: boolean;
  /** give it the terrain to darken the ground underneath and paint needles/leaves */
  terrain?: Terrain;
}
/** A level names the colour of a leaf as it grows; the painter mixes it a little cleaner. The kit's own colours are mixed already. */
const paint = (c: THREE.ColorRepresentation, sun: boolean): V3 => { const q = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; q.getHSL(h, THREE.SRGBColorSpace); const st = (a: number, b: number): number => { const t = Math.min(1, Math.max(0, (h.h - a) / (b - a))); return t * t * (3 - 2 * t); };
  // olive (between straw and leaf green) looks ill among clean colours: it goes most of the way to green. Autumn and blue-greens stay what they are
  const olive = st(0.140, 0.170) * (1 - st(0.24, 0.30)), hue = h.h + olive * ((sun ? 0.225 : 0.285) - h.h) * 0.62; q.setHSL(hue, h.s < 0.1 ? h.s : Math.min(Math.max(h.s, 0.62), h.s * 1.12), Math.min(Math.max(h.l, 0.86), h.l * (sun ? 1.08 : 1.02)), THREE.SRGBColorSpace); return [q.r, q.g, q.b]; };
const geoCache = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.BufferGeometry>>();
/** Geometry of one variant, cached. Useful for bespoke instancing. */
export function plantGeometry(engine: Engine, name: string, variant: number, lod: Lod, style: PlantStyle = {}, look: FloraLook = {}, seed = '', grow = 1): THREE.BufferGeometry {
  const spec = PLANTS[name]; if (!spec) throw new Error(`No plant "${name}". Have: ${Object.keys(PLANTS).join(', ')}`);
  let m = geoCache.get(engine.renderer); if (!m) geoCache.set(engine.renderer, m = new Map()); const key = [name, variant, lod, seed, grow, style.leaf, style.leaf2, style.bark, style.flower, style.flower2].join('|'); let g = m.get(key); if (g) return g;
  const s = new Sculpt(), r = new Rng(`${name}:${variant}:${seed}`); s.grow = grow; spec.build({ s, r, lod, style, col: (k, d) => { const c = style[k]; return c === undefined ? rgb(d) : k === 'leaf' || k === 'leaf2' ? paint(c, k === 'leaf2') : rgb(c); } }); let low = 0; for (let i = 1; i < s.p.length; i += 3) low = Math.min(low, s.p[i]); /* everything gets a dark foot, but what hangs down keeps its light */ g = s.build(floraMaterial(engine, look).resolve, low < -0.35 ? 0 : Math.min(0.55, Math.max(0.10, spec.h * 0.24))); m.set(key, g); return g;
}
/** triangles one species may spend before it drops a level of detail */
const TRI_CAP: Record<string, number> = { low: 8e3, medium: 26e3, high: 36e3, ultra: 150e3 };
export function plant(engine: Engine, name: string, spots: Spot[], o: PlantOpts = {}): THREE.Group {
  const spec = PLANTS[name]; if (!spec) throw new Error(`No plant "${name}". Have: ${Object.keys(PLANTS).join(', ')}`); const group = new THREE.Group(); group.name = 'plant:' + name; if (!spots.length) return group;
  const nv = Math.min(o.variants ?? spec.variants, spots.length, detail.kinds + (spec.h > 1.4 ? 1 : 0)); const look: FloraLook = { snow: o.snow, moss: o.moss, wind: o.wind, underwater: o.underwater ?? spec.underwater, bend: o.bend ?? spec.bend, glow: o.glow };
  const size = spots.reduce((a, q) => a + q.scale, 0) / spots.length, grow = size < 0.5 ? 1.5 : size < 0.7 ? 1.32 : size < 0.88 ? 1.14 : 1;
  // auto: the finest detail whose total stays within the triangle allowance for one species
  let lod: Lod = 2; if (o.lod !== undefined && o.lod !== 'auto') lod = o.lod; else { const cap = TRI_CAP[engine.quality.name] ?? 36e3; for (const l of [0, 1, 2] as const) { lod = l; if (l < 2 && spots.length * (l ? 90 : 220) > cap) continue; /* no point sculpting it to find out */ if (l === 2 || (plantGeometry(engine, name, 0, l, o, look, o.seed, grow).index!.count / 3) * spots.length <= cap) break; } }
  const fm = floraMaterial(engine, look); const vary = o.vary ?? spec.vary ?? 0.12; const rng = new Rng('tint:' + name + (o.seed ?? ''));
  const bins: Spot[][] = Array.from({ length: nv }, () => []); spots.forEach((s, i) => bins[nv > 1 ? (spots.length <= nv * 2 ? i % nv : Math.min(nv - 1, Math.floor(s.r * nv))) : 0].push(s)); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q2 = new THREE.Quaternion(), C = new THREE.Color();
  bins.forEach((b, v) => { if (!b.length) return; const g = plantGeometry(engine, name, v, lod, o, look, o.seed, grow); const im = new THREE.InstancedMesh(g, fm.mat, b.length); b.forEach((s, i) => { Q.setFromAxisAngle(Y, s.rot); if (spec.lean) { N.set(s.nx, s.ny, s.nz).lerp(Y, 1 - spec.lean).normalize(); Q2.setFromUnitVectors(Y, N); Q.premultiply(Q2); } P.set(s.x, s.y - (spec.sink ?? 0.03) * s.scale, s.z); S.setScalar(s.scale); if (spec.tilt) { const a = rng.next() * 6.28; N.set(Math.cos(a), 0, Math.sin(a)); Q2.setFromAxisAngle(N, spec.tilt * Math.sqrt(rng.next())); Q.premultiply(Q2); const w = 1 + (rng.next() - 0.5) * 0.14; S.set(s.scale * w, s.scale * (1 + (rng.next() - 0.5) * 0.14), s.scale * w); }
      im.setMatrixAt(i, M.compose(P, Q, S)); const l = 1 + (rng.next() - 0.5) * 2 * vary, w = (rng.next() - 0.5) * vary; C.setRGB(l * (1 + w), l, l * (1 - w * 1.2)); im.setColorAt(i, C); if (o.terrain) { if (spec.shade) o.terrain.shade(s.x, s.z, spec.shade[0] * s.scale, spec.shade[1]); if (spec.floor) o.terrain.paint(spec.floor[0], s.x, s.z, spec.floor[1] * s.scale, 0.85); } });
    im.receiveShadow = true; im.customDepthMaterial = fm.depth; im.userData.sways = true; im.userData.contact = spec.shade || spec.h > 2 ? 1 : 0.25 + 0.35 * spec.h; /* a flower is mostly air */ im.computeBoundingSphere(); im.name = `${name}#${v}`; group.add(im);
    // the shadow is cast at rest, by simple stand-ins for the clumps: it is drawn once and kept
    const casts = o.castShadow ?? spec.shadow !== false, sg = g.userData.shadow as THREE.BufferGeometry | undefined; im.castShadow = casts && !sg;
    if (casts && sg) { const sh = new THREE.InstancedMesh(sg, fm.mat, b.length); sh.instanceMatrix = im.instanceMatrix.clone() as THREE.InstancedBufferAttribute; /* its own copy: levels bend or move whatever they find in the group, once each */ sh.boundingSphere = im.boundingSphere; sh.customDepthMaterial = fm.depth; sh.userData.sways = true; sh.layers.set(LAYER.SHADOW); sh.castShadow = true; sh.name = `${name}#${v}-shadow`; group.add(sh); } });
  group.userData.tris = group.children.reduce((a, c) => a + (c.layers.mask !== 1 ? 0 : 1) * ((c as THREE.InstancedMesh).geometry.index!.count / 3) * (c as THREE.InstancedMesh).count, 0); return group;
}
