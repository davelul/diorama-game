/** What grows this high up: pines that have given in to the wind, short turf, sea-pink and heather, and roots with nothing left to hold. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { Rng } from '@/core/rng';
import type { LevelDef } from '../types';
import { definePlants, plant, type Brush } from '@/kit/flora';
import { buildGrass } from '@/kit/grass';
import { rocks } from '@/kit/rocks';
import { foliage, limb, type Clump } from '@/kit/trees';
import { mixV, type V3 } from '@/kit/flora/sculpt';
import { along, scatter, type Spot, type Terrain } from '@/kit/terrain';
import { fbm2, lerp, smooth } from '@/core/math';
import { Batch, tube } from './kit';
import { ISLETS, PINES, ground, height, pondSd, shore } from './land';
import type { Isles, Loop } from './isles';

const pick = <T>(l: number, a: [T, T, T]): T => a[l]; const WIND = 70 * Math.PI / 180, YAW = Math.atan2(-Math.cos(WIND), Math.sin(WIND));
/** Leans and streams toward local +X: trunk bowed, crown combed flat, one dead branch on the weather side */
function windPine(b: Brush): void {
  const { s, r, lod } = b, H = 4.7 * r.range(0.93, 1.07), L = r.range(1.5, 2.1); s.swayTop = H; s.swayAmt = 0.13; const lo = b.col('bark', '#b39c8c'), hi: V3 = [0.62, 0.31, 0.14]; s.use({ bark: 'barkPine', size: 0.8 }); s.rough = 0.9; s.tint = lo;
  const T: V3[] = []; const kz = r.range(-0.25, 0.25); for (let i = 0; i <= 10; i++) { const t = i / 10; T.push([L * Math.pow(t, 1.9) - 0.32 * Math.sin(t * Math.PI) * (1 - t * 0.4), -0.15 + (H * 0.86 + 0.15) * (t - 0.10 * t * t * t), kz * Math.sin(t * 4.2) ]); }
  s.tube(T, (t) => lerp(0.21, 0.055, Math.pow(t, 0.9)) + 0.15 * Math.exp(-t * 11), { sides: pick(lod, [12, 9, 7]), lump: 0.09, rng: r, lobes: 5, lobeAmt: (t) => 0.35 * Math.exp(-t * 8), tintFn: (t) => mixV(lo, hi, smooth(0.22, 0.7, t)), aoFn: (t) => lerp(0.62, 1, smooth(0, 0.1, t)) * lerp(1, 0.65, smooth(0.7, 1, t)) });
  const cl: Clump[] = [], P: [number, number, number, number, number][] = [[5.4, 1.55, -0.10, 0.75, 0.62], [6.4, 1.25, 0.05, -0.95, 0.66], [7.2, 2.0, 0.28, 0.15, 0.80], [8.0, 0.85, 0.30, 1.0, 0.62], [8.6, 1.7, 0.42, -0.6, 0.74], [9.4, 0.25, 0.42, 0.1, 0.72], [10, 1.25, 0.62, 0.35, 0.66]];
  for (const [f, dx, dy, dz, k] of P) { const i = Math.min(9, Math.floor(f)), p = mixV(T[i], T[i + 1], Math.min(1, f - i)), j = r.range(0.88, 1.14); const c: V3 = [p[0] + dx * j, p[1] + dy + 0.12, p[2] + dz * j]; s.use({ bark: 'barkPine', size: 0.6 }); s.tint = hi; s.phase = f; s.branch = 0.03; s.tube(limb(r, p, [c[0], c[1] - 0.1, c[2]], 6, 0.10, -0.05), (u) => lerp(0.065, 0.018, u), { sides: pick(lod, [7, 5, 4]), aoFn: () => 0.7, branchFn: (u) => u }); cl.push({ c, r: [k * 1.28, k * 0.34, k * 0.86] }, { c: [c[0] + k * 0.85, c[1] - 0.03, c[2] + r.range(-0.2, 0.2)], r: [k * 0.8, k * 0.24, k * 0.55] }); }
  s.branch = 0.01; s.tint = [0.42, 0.36, 0.31]; s.tube(limb(r, T[5], [T[5][0] - 0.75, T[5][1] + 0.42, T[5][2] + 0.2], 5, 0.2), (u) => lerp(0.045, 0.008, u), { sides: 5, aoFn: () => 0.85 }); s.tube(limb(r, [T[5][0] - 0.4, T[5][1] + 0.24, T[5][2] + 0.1], [T[5][0] - 0.62, T[5][1] + 0.12, T[5][2] - 0.2], 3, 0.2), (u) => lerp(0.022, 0.005, u), { sides: 4, aoFn: () => 0.85 });
  foliage(s, r, cl, { spray: 'pine', cards: pick(lod, [1300, 820, 380]), size: pick(lod, [0.24, 0.30, 0.46]), centre: [L * 0.95 + 0.5, H * 0.72, 0], radius: [2.3, H * 0.36, 1.7], leaf: b.col('leaf', '#62866a'), leaf2: b.col('leaf2', '#b4c490'), upright: 0.75, fold: 0, shell: 0.8, soft: 0.85, trans: 0.4, ragged: 0.3, flutter: 0.018, under: -0.5 });
}
/** thrift: a cushion with pink pinheads */
function thrift(b: Brush): void {
  const { s, r, lod } = b, n = pick(lod, [46, 26, 14]); s.swayTop = 0.4; s.swayAmt = 0.05; s.use({ spray: 'straw' }); s.trans = 0.5; const g = b.col('leaf', '#6f8a58'); for (let i = 0; i < n; i++) { const a = i * 2.39996, q = Math.sqrt(i / n) * 0.3; s.phase = i; s.card([Math.cos(a) * q, 0, Math.sin(a) * q], [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6], [Math.cos(a), 0.2, Math.sin(a)], 0.12, 0.2, { nrm: () => [0, 1, 0], aoFn: (_v, t) => lerp(0.55, 1, t), tint: mixV(g, b.col('leaf2', '#a4b27c'), r.next()) }); }
  s.use(null); s.trans = 0.4; const m = pick(lod, [13, 9, 6]); for (let i = 0; i < m; i++) { const a = i * 2.39996 + 1, q = Math.sqrt((i + 0.5) / m) * 0.27, h = r.range(0.2, 0.34), x = Math.cos(a) * q, z = Math.sin(a) * q; s.rough = 0.8; s.tint = g; if (lod < 2) s.tube([[x * 0.7, 0.03, z * 0.7], [x, h, z]], () => 0.006, { sides: 3 }); s.tint = mixV(b.col('flower', '#e58ba0'), b.col('flower2', '#f6c9cc'), r.next()); s.blob([x, h, z], [0.043, 0.036, 0.043], { seg: pick(lod, [8, 6, 5]), rings: 4 }); }
}
definePlants({
  cloudPine: { variants: 3, h: 4.7, shade: [1.5, 0.42], floor: ['needles', 1.4], vary: 0.07, lean: 0, build: windPine },
  cloudThrift: { variants: 3, h: 0.34, shade: [0.4, 0.3], vary: 0.10, build: thrift },
});

const spot = (x: number, z: number, y: number, rot: number, scale: number, r = 0.5): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
/** on turf, not under planks, not in the pond */
const turf = (margin: number) => (x: number, z: number): number => (shore(x, z) < -margin && pondSd(x, z) > 0.25 && height(x, z) - ground(x, z) < 0.03 ? 1 : 0);

export interface Green { group: THREE.Group; dispose(): void }
export function planting(engine: Engine, def: LevelDef, rng: Rng, T: Terrain): Green {
  const group = new THREE.Group(); group.name = 'green'; const off: (() => void)[] = []; const q = engine.quality.name, low = q === 'low'; const add = (g: THREE.Group & { dispose?: () => void }): void => { group.add(g); if (g.dispose) off.push(() => g.dispose!()); };
  const r = rng.fork('pines'); const pines = [...PINES.map(([x, z, , k]) => spot(x, z, ground(x, z), YAW + r.range(-0.3, 0.3), k * 1.08, r.next())), ...ISLETS.filter((i) => i.kind === 'pine').flatMap((i) => [spot(i.x - 0.35, i.z, i.y + 0.08, YAW + 0.1, 0.62, r.next()), spot(i.x + 0.5, i.z + 0.55, i.y + 0.05, YAW - 0.15, 0.36, r.next())])];
  add(plant(engine, 'cloudPine', pines, { terrain: T, variants: 3, lod: low ? 2 : 1 }));
  const drift = (name: string, count: number, radius: number, seed: number, o: object = {}, lift: Partial<Spot> = {}): void => { const s = scatter({ def, rng: rng.fork(name), count: Math.round(count * (low ? 0.5 : 1)), radius, avoid: { road: 0.35, plot: 0.5, collider: 0.15 }, mask: turf(0.3), cluster: { freq: 0.24, amount: 0.92, seed }, scale: [0.75, 1.25] }); for (const p of s) Object.assign(p, lift); add(plant(engine, name, s, { terrain: T, variants: 2, castShadow: false, ...o })); };
  drift('cloudThrift', 190, 0.34, 11); drift('daisy', 60, 0.5, 23); drift('dryTuft', 46, 0.4, 37, { leaf: '#c8b987', leaf2: '#e2d3a2' });
  // thrift likes the very edge
  const rim: Spot[] = []; const rr = rng.fork('rim'); for (const l of isles0) for (let s = 0; s < l.len; s += rr.range(0.9, 2.6)) { const p = l.at(s), x = p.x - p.nx * 0.28, z = p.z - p.nz * 0.28; if (height(x, z) - ground(x, z) > 0.03 || !rr.chance(0.42)) continue; rim.push(spot(x, z, ground(x, z), rr.next() * 6.28, rr.range(0.7, 1.2), rr.next())); } add(plant(engine, 'cloudThrift', rim, { terrain: T, castShadow: false, variants: 2, lod: 2 }));
  add(rocks(engine, 'stone', along(def, rng.fork('verge'), { every: 0.8, off: [0.05, 0.32], chance: 0.42, scale: [0.55, 1.0] }).filter((p) => turf(0.25)(p.x, p.z)), { tex: 'sandstone', color: '#dcc2a6', wear: 0.6, variants: 3 }));
  add(rocks(engine, 'boulder', scatter({ def, rng: rng.fork('boulder'), count: 16, radius: 0.7, avoid: { road: 0.9, plot: 0.7, collider: 0.3 }, mask: turf(0.45), scale: [0.24, 0.62] }), { tex: 'sandstone', color: '#dcc2a6', wear: 0.7, top: 'moss', topAmount: 0.4, terrain: T, variants: 3 }));
  const grass = buildGrass(engine, def, { kind: 'meadow', thin: ['moss'], mask: (x, z) => turf(0.02)(x, z) * lerp(0.55, 1, smooth(-0.15, 0.12, fbm2(x * 0.16, z * 0.16 + 9, 2))), density: 0.62, height: 0.62, root: '#8b9f60', tip: '#cfdb9c', dry: '#efe4b4', dryness: 0.3, road: 0.12, overhang: false }); group.add(grass.group); off.push(() => grass.dispose());
  // and on the teacups, where nothing has ever grazed
  const cup = rng.fork('cups'), tuft: Spot[] = [], pink: Spot[] = []; for (const i of ISLETS) for (let k = 0; k < Math.round(i.r * i.r * 13); k++) { const a = k * 2.39996 + i.x, d = i.r * 0.86 * Math.sqrt((k + 0.5) / (i.r * i.r * 13)); if (d < i.r * (i.kind === 'pine' ? 0.1 : 0.42) && i.kind !== 'rock') continue; (cup.chance(0.22) ? pink : tuft).push(spot(i.x + Math.cos(a) * d, i.z + Math.sin(a) * d, i.y + 0.05, cup.next() * 6.28, cup.range(0.42, 0.8), cup.next())); }
  add(plant(engine, 'dryTuft', tuft, { variants: 2, lod: 2, castShadow: false, leaf: '#8ba05c', leaf2: '#cdd996' })); add(plant(engine, 'cloudThrift', pink, { variants: 2, lod: 2, castShadow: false }));
  // hanging over the drop
  const hr = rng.fork('hang'), ivy: Spot[] = [], lia: Spot[] = []; for (const l of isles0) for (let s = hr.range(0, 2); s < l.len; s += hr.range(1.0, 3.0)) { const p = l.at(s), k = hr.range(0.24, 0.50), S: Spot = { ...spot(p.x + p.nx * 0.05, p.z + p.nz * 0.05, p.y - 0.02, Math.atan2(p.nx, p.nz), k, hr.next()) }; (hr.chance(0.4) ? ivy : lia).push(S); }
  add(plant(engine, 'ivyHang', ivy, { variants: 2, leaf: '#6f8a58', leaf2: '#9fb078' })); add(plant(engine, 'lianas', lia, { variants: 2, leaf: '#7a9258' }));
  return { group, dispose() { for (const f of off) f(); } };
}
let isles0: Loop[] = []; export const useRims = (i: Isles): void => { isles0 = i.loops; };

/** roots feeling their way down the rock and out into the air */
export function roots(b: Batch, rng: Rng): void {
  const r = rng.fork('roots'); const hang = (x: number, y: number, z: number, nx: number, nz: number, L: number, w: number): void => { const n = 5, P: V3[] = [[x - nx * 0.35, y - 0.10, z - nz * 0.35], [x + nx * 0.04, y - 0.12, z + nz * 0.04]]; let px = x + nx * 0.1, py = y - 0.3, pz = z + nz * 0.1; const tx = -nz, tz = nx, ph = r.next() * 6; for (let i = 0; i < n; i++) { const t = i / n; P.push([px, py, pz]); py -= L / n; const side = Math.sin(ph + i * 1.7) * 0.12, out = 0.07 * Math.cos(ph * 2 + i * 1.1) + (t > 0.5 ? 0.04 : -0.04); px += tx * side + nx * out; pz += tz * side + nz * out; } b.add(tube(P, (t) => w * (1 - 0.88 * t) + 0.004, { around: w < 0.035 ? 3 : 4, caps: false }), 'bark', { color: '#b79a7f', jitter: 0.1 }); };
  for (const l of isles0) for (let s = r.range(0, 3); s < l.len; s += r.range(1.2, 4.6)) { const m = r.int(1, 4); for (let k = 0; k < m; k++) { const p = l.at(s + k * r.range(0.12, 0.3)); hang(p.x, p.y, p.z, p.nx, p.nz, r.range(0.7, 2.7), r.range(0.022, 0.06)); } }
  for (const i of ISLETS) for (let k = 0; k < 9; k++) { const a = r.next() * 6.28, c = Math.cos(a), q = Math.sin(a), rad = i.r * 0.98; hang(i.x + c * rad, i.y, i.z + q * rad, c, q, r.range(0.5, 1.8), r.range(0.016, 0.04)); }
}
