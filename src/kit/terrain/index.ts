/** Terrain of a diorama: painted ground with roads and plot pads, clipped to the footprint. See docs/kit-land.md. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { clamp01, noise2, smooth } from '@/core/math';
import { CELL, LandField, landOf, newSample } from './field';
import { contact } from './contact';
import { buildTerrainGeometry, ledges } from './mesh';
import { MAX_LAYERS, terrainMaterial, type LayerOpts } from './material';
import type { LayerName } from './layers';
import type { Mask } from './masks';

export * as mask from './masks';
export type { Mask } from './masks';
export type { LayerName } from './layers';
export type { LayerOpts } from './material';
export { landOf, LandField, type FieldSample } from './field';
export { outlineSdf, outlinePoints, rimAt, perimeter, type RimPoint } from './outline';
export { landBank, noiseTex } from './bank';
export { scatter, along, ring, type Spot, type ScatterOpts } from './scatter';

export interface TerrainLayer extends LayerOpts { /** painted over the layers before it; omit on the base coat */ mask?: Mask }
export interface TerrainOpts {
  /** 1–8 coats, painted in order like a model maker would: base first */
  layers: TerrainLayer[];
  /** visual ground when def.height contains bridges/decks */
  ground?: (x: number, z: number) => number;
  /** null = no road drawn. rut 0..1 wheel ruts, soft = edge softness, wobble = edge irregularity (units), aligned = lay texture along the road, strip 0..1 = grass strip in the middle */
  road?: (LayerOpts & { rut?: number; soft?: number; wobble?: number; aligned?: boolean; strip?: number }) | null;
  /** pad under plots; null = none */
  plot?: LayerOpts | null;
  /** large-scale colour drift between two tints */
  macro?: { a?: THREE.ColorRepresentation; b?: THREE.ColorRepresentation; amount?: number };
  /** false = nothing stands on this ground (a sea bed under ice): no contact shade is looked for */
  contact?: boolean;
  /** bedded ledges on cliffs: size = ledge height, k 0..1. Default { size: 0.9, k: 0.7 } */
  ledge?: { size: number; k: number } | null;
  /** mesh spacing, default 0.25 (0.2 on ultra). Flat ground is joined into larger squares */
  step?: number;
  /** the height of the water that ends on this ground: its line stays round on a flat beach, on low too */
  shore?: number;
  /** leave every vertex of the grid standing here (you are going to move them) */
  keep?: (x: number, z: number) => boolean;
}
export interface Terrain {
  mesh: THREE.Mesh; group: THREE.Group; field: LandField;
  /** current coverage 0..1 of a layer at a point (roads and pads excluded) */
  weight(tex: LayerName | LayerName[], x: number, z: number): number;
  /** Ground the feet of things: darkens a soft disc. Call for trees, rocks, houses. strength 0..1 */
  shade(x: number, z: number, r: number, strength?: number): void;
  /** Soft-edged rotated box version for buildings (half sizes) */
  shadeBox(x: number, z: number, hx: number, hz: number, rot?: number, reach?: number, strength?: number): void;
  /** Paint an existing layer under something (dirt around a trunk, needles under spruces) */
  paint(tex: LayerName, x: number, z: number, r: number, strength?: number): void;
  macro: { a: THREE.Color; b: THREE.Color; amount: number };
  /** the finished paint seen from above: square roots of linear colour, uv = (xz - rect.xy) / rect.zw. Grass takes the colour of its roots from here. Painted before the next frame whenever something changed */
  map: THREE.IUniform<THREE.Texture>; rect: THREE.Vector4;
  /** 0..1 how much shade things standing here have laid on the ground (1 = none): tells where trees, houses and rocks have their feet */
  foot(x: number, z: number): number;
  /** A plant with its foot at x, z: the ground under it lies in its shade. `k` 0..1 how dense it is there (a lawn 0.4, the inside of a wheat field 1), r = how far. Grass and flowers call it by themselves */
  cover(x: number, z: number, r: number, k: number): void;
  /** Print the feet of everything in the finished diorama into the paint. Runs by itself before the first frame; call it again only if something large was added or taken away later */
  settle(root?: THREE.Object3D): void;
  dispose(): void;
}
const LIFT: Partial<Record<LayerName, number>> = { grass: 0.05, dryGrass: 0.05, moss: 0.07, snow: 0.12, needles: 0.03, leaves: 0.05, jungle: 0.05, sand: 0.03, coralSand: 0.03 };
const terrains = new WeakMap<LevelDef, Terrain>();
/** the terrain built for a level, if any (grass and scatter use it to find turf) */
export const terrainOf = (def: LevelDef): Terrain | undefined => terrains.get(def);

export function buildTerrain(engine: Engine, def: LevelDef, o: TerrainOpts): Terrain {
  if (o.layers.length > MAX_LAYERS) throw new Error(`terrain: at most ${MAX_LAYERS} layers`);
  const raw = o.ground ?? def.height; let ground = raw; const led = o.ledge === null ? null : o.ledge ?? { size: 0.9, k: 0.7 };
  if (led) { const e = 0.2; ground = ledges(raw, (x, z) => Math.hypot(raw(x + e, z) - raw(x - e, z), raw(x, z + e) - raw(x, z - e)) / (2 * e), (x, z) => noise2(x * 0.22, z * 0.22) * 1.2, led.size, led.k); }
  const f = landOf(def, ground); const N = o.layers.length, n = f.nx * f.nz;
  // paint the coats
  const W: Float32Array[] = o.layers.map(() => new Float32Array(n)); const s = newSample();
  for (let k = 0; k < n; k++) { f.sampleIdx(k, s); W[0][k] = 1; for (let l = 1; l < N; l++) { const m = o.layers[l].mask; const a = m ? clamp01(m(s.x, s.z, s.h, s.slope, s)) : 1; if (a <= 0) continue; for (let q = 0; q < l; q++) W[q][k] *= 1 - a; W[l][k] = a; } }
  const roadOn = o.road !== null && def.paths.length > 0, plotOn = o.plot !== null && def.plots.some((p) => p.kind === 'std');
  const macro = { a: new THREE.Color(o.macro?.a ?? '#fff3d6'), b: new THREE.Color(o.macro?.b ?? '#cfe0c4'), amount: o.macro?.amount ?? 0.55 };
  const splat = [new Uint8Array(n * 4), new Uint8Array(n * 4)]; const extra = new Uint8Array(n * 4); const shadeA = new Float32Array(n).fill(1);
  const mkTex = (d: Uint8Array): THREE.DataTexture => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, f.nx, f.nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const writeSplat = (k: number): void => { for (let l = 0; l < N; l++) splat[l >> 2][k * 4 + (l & 3)] = W[l][k] * 255; };
  for (let k = 0; k < n; k++) { writeSplat(k); extra[k * 4] = f.aoGrid[k] * 255; extra[k * 4 + 1] = (f.curvGrid[k] * 0.5 + 0.5) * 255; extra[k * 4 + 2] = 255; extra[k * 4 + 3] = 0; }
  const fd = new Uint16Array(n * 4), H = THREE.DataUtils.toHalfFloat, nn: [number, number, number] = [0, 1, 0];
  for (let k = 0; k < n; k++) { const a = -f.cx[k], b = -f.cz[k], l = 1 / Math.sqrt(1 + a * a + b * b); fd[k * 4] = H(f.drawn(k)); fd[k * 4 + 1] = H(f.plotD[k]); fd[k * 4 + 2] = H(a * l); fd[k * 4 + 3] = H(b * l); } void nn;
  const field = new THREE.DataTexture(fd as Uint16Array<ArrayBuffer>, f.nx, f.nz, THREE.RGBAFormat, THREE.HalfFloatType); field.minFilter = field.magFilter = THREE.LinearFilter; field.needsUpdate = true;
  const t0 = mkTex(splat[0]), t1 = mkTex(splat[1]), tx = mkTex(extra);
  const rect = new THREE.Vector4(f.x0 - CELL / 2, f.z0 - CELL / 2, f.nx * CELL, f.nz * CELL);
  const lifts = o.layers.map((l) => LIFT[l.tex] ?? 0);
  const lift = (x: number, z: number): number => { const k = f.idx(x, z); let v = 0; for (let l = 0; l < N; l++) v += W[l][k] * lifts[l]; if (roadOn) { const rd = f.drawn(k); v *= smooth(-0.1, 0.4, rd); const al = Math.abs(f.lat[k]); if (rd < 0) v -= (o.road?.rut ?? 0.6) * 0.035 * Math.exp(-(((al - 0.72) / 0.2) ** 2)); } if (plotOn) v *= smooth(-0.2, 0.5, f.plotD[k]); return v; };
  const geo = buildTerrainGeometry(f, lift, o.step ?? (engine.quality.name === 'ultra' ? 0.2 : 0.25), { low: 0.04, medium: 0.022, high: 0.012, ultra: 0.004 }[engine.quality.name], o.keep, o.shore);
  const { mat, bake } = terrainMaterial(engine, { layers: o.layers, road: { tex: 'road', rut: 0.6, soft: 0.22, wobble: 0.32, aligned: false, strip: 0, ...o.road, on: roadOn }, plot: { tex: 'dirt', ...o.plot, on: plotOn }, splat0: t0, splat1: t1, field, extra: tx, rect, macro });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'terrain'; mesh.matrixAutoUpdate = false; const group = new THREE.Group(); group.add(mesh);
  // the paint seen from above, for grass and whoever wants to melt into the ground
  const k0 = 1024 / Math.max(f.nx, f.nz), above = new THREE.WebGLRenderTarget(Math.round(f.nx * k0), Math.round(f.nz * k0), { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }), stage = new THREE.Scene(), eye = new THREE.OrthographicCamera(), twin = new THREE.Mesh(geo, bake); twin.frustumCulled = false; stage.add(twin); let stale = true;
  // the diorama is complete when it stands in the scene: then everything that touches the ground leaves its print
  let sky: Float32Array | null = null; const topOf = (): THREE.Object3D | null => { let o: THREE.Object3D = group; while (o.parent && !(o.parent as THREE.Scene).isScene) o = o.parent; return o.parent ? o : null; };
  const foot = (k: number): void => { extra[k * 4 + 2] = Math.max(0.1, Math.min(sky ? sky[k] : 1, 0.45 + 0.55 * shadeA[k])) * 255; };
  const settle = (root: THREE.Object3D | null): void => { if (!root) return; const t = performance.now(); sky = contact(f, root, new Set<THREE.Object3D>([mesh])); for (let k = 0; k < n; k++) foot(k); tx.needsUpdate = stale = true; if (import.meta.env.DEV) console.info(`[v] contact ${(performance.now() - t).toFixed(0)} ms, ${root.name || root.type} ${root.children.length}, ${sky.reduce((a, v) => a + (v < 0.8 ? 1 : 0), 0)} dark of ${n}`); };
  const redraw = (r: THREE.WebGLRenderer): void => { if (!sky && o.contact !== false) settle(topOf()); if (!stale) return; stale = false; const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(above); r.setClearColor(0x808080, 0); r.clear(); r.setClearColor(0x000000, 1); r.render(stage, eye); r.setRenderTarget(old); r.autoClear = ac; }, again = (): void => { stale = true; };
  engine.preRender.add(redraw); engine.onRestore.add(again);
  const disc = (x: number, z: number, r: number, fn: (k: number, x: number, z: number) => void): void => { const i0 = Math.max(0, Math.floor((x - r - f.x0) / CELL)), i1 = Math.min(f.nx - 1, Math.ceil((x + r - f.x0) / CELL)), j0 = Math.max(0, Math.floor((z - r - f.z0) / CELL)), j1 = Math.min(f.nz - 1, Math.ceil((z + r - f.z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * f.nx + i, f.x0 + i * CELL, f.z0 + j * CELL); };
  const dark = (k: number, a: number): void => { shadeA[k] *= 1 - a; foot(k); };
  const T: Terrain = {
    mesh, group, field: f, macro, map: { value: above.texture }, rect, foot(x, z) { return f.grid(shadeA, x, z); }, settle(root) { settle(root ?? topOf()); },
    cover(x, z, r, a) { const R = r / CELL, u = (x - f.x0) / CELL, v = (z - f.z0) / CELL, i0 = Math.max(0, Math.ceil(u - R)), i1 = Math.min(f.nx - 1, Math.floor(u + R)), j0 = Math.max(0, Math.ceil(v - R)), j1 = Math.min(f.nz - 1, Math.floor(v + R)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i - u, j - v) / R; if (d >= 1) continue; const q = a * Math.min(1, (1 - d) * 2) * 255, k = (j * f.nx + i) * 4 + 3; if (q > extra[k]) extra[k] = q; } if (!stale) stale = true; tx.needsUpdate = true; },
    weight(tex, x, z) { const names = Array.isArray(tex) ? tex : [tex], k = f.idx(x, z); let v = 0; for (let l = 0; l < N; l++) if (names.includes(o.layers[l].tex)) v += W[l][k]; if (roadOn) v *= smooth(-0.1, 0.25, f.drawn(k)); if (plotOn) v *= smooth(-0.1, 0.35, f.plotD[k]); return v; },
    shade(x, z, r, a = 0.6) { disc(x, z, r, (k, px, pz) => { const d = Math.hypot(px - x, pz - z) / r; if (d < 1) dark(k, a * (1 - d) * (1 - d)); }); tx.needsUpdate = stale = true; },
    shadeBox(x, z, hx, hz, rot = 0, reach = 0.9, a = 0.6) { const c = Math.cos(rot), sn = Math.sin(rot); disc(x, z, Math.hypot(hx, hz) + reach, (k, px, pz) => { const dx = px - x, dz = pz - z, u = Math.abs(dx * c - dz * sn) - hx, v = Math.abs(dx * sn + dz * c) - hz; const d = Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0)); if (d < reach) dark(k, a * (d <= 0 ? 1 : (1 - d / reach) ** 2)); }); tx.needsUpdate = stale = true; },
    paint(tex, x, z, r, a = 1) { const l = o.layers.findIndex((q) => q.tex === tex); if (l < 0) return; disc(x, z, r, (k, px, pz) => { const d = Math.hypot(px - x, pz - z) / r + (noise2(px * 1.7, pz * 1.7) - 0.5) * 0.5; if (d >= 1) return; const m = a * (1 - smooth(0.45, 1, d)); for (let q = 0; q < N; q++) W[q][k] *= 1 - m; W[l][k] += m; writeSplat(k); }); t0.needsUpdate = t1.needsUpdate = stale = true; },
    dispose() { engine.preRender.delete(redraw); engine.onRestore.delete(again); above.dispose(); bake.dispose(); geo.dispose(); mat.dispose(); [t0, t1, tx, field].forEach((t) => t.dispose()); if (terrains.get(def) === T) terrains.delete(def); },
  };
  terrains.set(def, T); return T;
}
