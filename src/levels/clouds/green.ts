/** What grows this high up: pines that have given in to the wind, a few cherries that have not, soft grass, sea-pink, and roots with nothing left to hold. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { Rng } from '@/core/rng';
import type { LevelDef } from '../types';
import { definePlants, plant, type Brush } from '@/kit/flora';
import { buildGrass } from '@/kit/grass';
import { rocks } from '@/kit/rocks';
import { limb } from '@/kit/trees';
import { mixV, type V3 } from '@/kit/flora/sculpt';
import { along, scatter, type Spot, type Terrain } from '@/kit/terrain';
import { lerp, smooth } from '@/core/math';
import { Batch, tube } from './kit';
import { DECKS, ISLETS, PINES, ground, height, plots, pondSd, shore } from './land';
import type { Isles, Loop } from './isles';

/** which of PINES (land.ts) are cherry trees: one to an island, never two together */
const CHERRIES = [1, 5, 8, 10];
const pick = <T>(l: number, a: [T, T, T]): T => a[l]; const WIND = 70 * Math.PI / 180, YAW = Math.atan2(-Math.cos(WIND), Math.sin(WIND));
/** Leans and streams toward local +X: trunk bowed, crown combed flat, one dead branch on the weather side */
/** the five cushions of a wind-bent pine: where on the trunk (0..10), offset from it, size */
const CUSHIONS: [number, number, number, number, number][] = [[5.6, 1.5, -0.05, 0.75, 0.74], [6.8, 1.9, 0.22, -0.55, 0.86], [8.2, 0.7, 0.34, 0.55, 0.84], [9.2, 1.7, 0.46, 0.1, 0.92], [10, 0.6, 0.62, -0.2, 0.74]];
/** How much of the building sites a pine's crown hides from the player, who looks down from +z. */
export function hides(x: number, z: number, yaw: number, k: number): number {
  let sum = 0; const y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
  for (const [f, dx, dy, dz, size] of CUSHIONS) { const t = f / 10, lx = (1.8 * Math.pow(t, 1.9) + dx + size * 0.35) * k, ly = (4.05 * (t - 0.1 * t * t * t) + dy) * k, lz = dz * k; for (const p of plots) { const h = y + ly - ground(p.x, p.z); if (h > 0) for (const q of [0.9, 1.2]) sum += Math.max(0, 1.5 + size * k * 1.65 - Math.hypot(x + lx * c + lz * s - p.x, z - lx * s + lz * c - h * q - p.z)); sum += 2.4 * Math.max(0, 1.5 + size * k * 1.5 - Math.hypot(x + lx * c + lz * s - p.x, z - lx * s + lz * c - p.z)); /* and no crown in the flag of a plot */ } } /* two slants: near the middle of the picture and toward its top */
  return sum;
}
/** The wind bends them all one way; one that would hang before a building site has turned a little further. */
export const bent = (x: number, z: number, yaw: number, k: number): number => { let best = yaw, cost = 1e9; for (let i = 0; i <= 12; i++) { const o = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25, q = hides(x, z, yaw + o, k) + Math.abs(o) * 0.4; if (q < cost) { cost = q; best = yaw + o; } } return best; };
function windPine(b: Brush): void {
  const { s, r, lod } = b, H = 4.7 * r.range(0.93, 1.07), L = r.range(1.5, 2.1); s.swayTop = H; s.swayAmt = 0.13; const lo = b.col('bark', '#b39c8c'), hi: V3 = [0.62, 0.31, 0.14]; s.use({ bark: 'barkPine', size: 0.8 }); s.rough = 0.9; s.tint = lo;
  const T: V3[] = []; const kz = r.range(-0.25, 0.25); for (let i = 0; i <= 10; i++) { const t = i / 10; T.push([L * Math.pow(t, 1.9) - 0.32 * Math.sin(t * Math.PI) * (1 - t * 0.4), -0.15 + (H * 0.86 + 0.15) * (t - 0.10 * t * t * t), kz * Math.sin(t * 4.2) ]); }
  s.tube(T, (t) => lerp(0.21, 0.055, Math.pow(t, 0.9)) + 0.15 * Math.exp(-t * 11), { sides: pick(lod, [12, 9, 7]), lump: 0.09, rng: r, lobes: 5, lobeAmt: (t) => 0.35 * Math.exp(-t * 8), tintFn: (t) => mixV(lo, hi, smooth(0.22, 0.7, t)), aoFn: (t) => lerp(0.62, 1, smooth(0, 0.1, t)) * lerp(1, 0.65, smooth(0.7, 1, t)) });
  // five flat cushions, each one brush load, stepping downwind
  const puffs: { c: V3; r: V3; flat: number; lump: number }[] = [];
  for (const [f, dx, dy, dz, k] of CUSHIONS) { const i = Math.min(9, Math.floor(f)), p = mixV(T[i], T[i + 1], Math.min(1, f - i)), j = r.range(0.9, 1.12); const c: V3 = [p[0] + dx * j, p[1] + dy + 0.12, p[2] + dz * j]; s.use({ bark: 'barkPine', size: 0.8 }); s.tint = hi; s.phase = f; s.branch = 0.03; s.tube(limb(r, p, [c[0], c[1] - 0.1, c[2]], 5, 0.10, -0.05), (u) => lerp(0.085, 0.035, u), { sides: pick(lod, [7, 5, 4]), aoFn: () => 0.8, branchFn: (u) => u }); puffs.push({ c, r: [k * 1.42, k * 0.46, k * 1.0], flat: 0.35, lump: 0.14 }, { c: [c[0] + k * 1.05, c[1] - 0.06, c[2] + r.range(-0.2, 0.2)], r: [k * 0.85, k * 0.32, k * 0.64], flat: 0.35, lump: 0.14 }); }
  s.branch = 0.01; s.crown(r, puffs, { spray: 'pine', mass: 'mNeedle', size: pick(lod, [0.46, 0.56, 0.78]), cells: pick(lod, [4, 3, 2]), dense: pick(lod, [0.8, 0.65, 0.5]), whole: 0.2, hang: 0.1, leaf: b.col('leaf', '#3f9e74'), sun: b.col('leaf2', '#a6dc84'), trans: 0.4, flutter: 0.02, hub: [L * 0.8, H * 0.66, 0], sway: 0.05 });
}
/** thrift: a cushion with pink pinheads */
function thrift(b: Brush): void {
  const { s, r, lod } = b, n = pick(lod, [18, 12, 8]); s.swayTop = 0.4; s.swayAmt = 0.05; s.use({ spray: 'straw' }); s.trans = 0.5; const g = b.col('leaf', '#5fae58'); for (let i = 0; i < n; i++) { const a = i * 2.39996, q = Math.sqrt(i / n) * 0.3; s.phase = i; s.card([Math.cos(a) * q, 0, Math.sin(a) * q], [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6], [Math.cos(a), 0.2, Math.sin(a)], 0.18, 0.24, { nrm: () => [0, 1, 0], aoFn: (_v, t) => lerp(0.55, 1, t), tint: mixV(g, b.col('leaf2', '#a8dc7a'), r.next()) }); }
  s.use(null); s.trans = 0.4; const m = pick(lod, [8, 6, 5]); for (let i = 0; i < m; i++) { const a = i * 2.39996 + 1, q = Math.sqrt((i + 0.5) / m) * 0.27, h = r.range(0.2, 0.34), x = Math.cos(a) * q, z = Math.sin(a) * q; s.rough = 0.8; s.tint = g; if (lod < 2) s.tube([[x * 0.7, 0.03, z * 0.7], [x, h, z]], () => 0.014, { sides: 3 }); s.tint = mixV(b.col('flower', '#f47fa6'), b.col('flower2', '#ffc6d6'), r.next()); s.blob([x, h, z], [0.078, 0.066, 0.078], { seg: pick(lod, [8, 6, 5]), rings: 4 }); }
}
definePlants({
  cloudPine: { variants: 3, h: 4.7, shade: [1.5, 0.42], floor: ['needles', 1.4], vary: 0.07, lean: 0, build: windPine },
  cloudThrift: { variants: 3, h: 0.34, shade: [0.4, 0.3], vary: 0.10, build: thrift },
});

const spot = (x: number, z: number, y: number, rot: number, scale: number, r = 0.5): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
/** under the planks of a bridge, where they lie on the land too */
const planked = (x: number, z: number): boolean => DECKS.some((k) => { if (!k.bridge) return false; const dx = x - k.x, dz = z - k.z; return Math.abs(dx * k.ux + dz * k.uz) < k.half + 0.55 && Math.abs(dx * k.uz - dz * k.ux) < k.w / 2 + 0.3; });
/** on turf, not under planks, not in the pond */
const turf = (margin: number) => (x: number, z: number): number => (shore(x, z) < -margin && pondSd(x, z) > 0.25 && height(x, z) - ground(x, z) < 0.03 && !planked(x, z) ? 1 : 0);

export interface Green { group: THREE.Group; dispose(): void }
export function planting(engine: Engine, def: LevelDef, rng: Rng, T: Terrain): Green {
  const group = new THREE.Group(); group.name = 'green'; const off: (() => void)[] = []; const q = engine.quality.name, low = q === 'low'; const add = (g: THREE.Group & { dispose?: () => void }): void => { group.add(g); if (g.dispose) off.push(() => g.dispose!()); };
  const r = rng.fork('pines'); const cherry = (i: number): boolean => CHERRIES.includes(i), pines = [...PINES.filter((_, i) => !cherry(i)).map(([x, z, , k]) => spot(x, z, ground(x, z), bent(x, z, YAW + r.range(-0.3, 0.3), k * 1.12), k * 1.12, r.next())), ...ISLETS.filter((i) => i.kind === 'pine').flatMap((i) => [spot(i.x - 0.35, i.z, i.y + 0.08, YAW + 0.1, 0.62, r.next()), spot(i.x + 0.5, i.z + 0.55, i.y + 0.05, YAW - 0.15, 0.36, r.next())])];
  add(plant(engine, 'cloudPine', pines, { terrain: T, variants: 3, lod: low ? 2 : 1 }));
  add(plant(engine, 'cherry', PINES.filter((_, i) => cherry(i)).map(([x, z, , k]) => spot(x, z, ground(x, z) - 0.03, r.next() * 6.28, k * 0.92, r.next())), { terrain: T, variants: 2, lod: low ? 2 : 1 }));
  const drift = (name: string, count: number, radius: number, seed: number, o: object = {}, lift: Partial<Spot> = {}): void => { const s = scatter({ def, rng: rng.fork(name), count: Math.round(count * (low ? 0.5 : 1)), radius, avoid: { road: 0.35, plot: 0.5, collider: 0.15 }, mask: turf(0.3), cluster: { freq: 0.24, amount: 0.92, seed }, scale: [0.75, 1.25] }); for (const p of s) Object.assign(p, lift); add(plant(engine, name, s, { terrain: T, variants: 2, castShadow: false, ...o })); };
  drift('cloudThrift', 120, 0.36, 11);
  // thrift likes the very edge
  const rim: Spot[] = []; const rr = rng.fork('rim'); for (const l of isles0) for (let s = 0; s < l.len; s += rr.range(1.2, 3.4)) { const p = l.at(s), x = p.x - p.nx * 0.28, z = p.z - p.nz * 0.28; if (height(x, z) - ground(x, z) > 0.03 || !rr.chance(0.42)) continue; const o = spot(x, z, ground(x, z), rr.next() * 6.28, rr.range(0.7, 1.2), rr.next()); if (!planked(x, z)) rim.push(o); } add(plant(engine, 'cloudThrift', rim, { terrain: T, castShadow: false, variants: 2, lod: 2 }));
  add(rocks(engine, 'stone', along(def, rng.fork('verge'), { every: 1.5, off: [0.08, 0.3], chance: 0.4, scale: [0.9, 1.5] }).filter((p) => turf(0.25)(p.x, p.z)), { tex: 'sandstone', color: '#f3d8bd', wear: 0.6, variants: 2 }));
  add(rocks(engine, 'boulder', scatter({ def, rng: rng.fork('boulder'), count: 9, radius: 0.8, avoid: { road: 0.9, plot: 0.8, collider: 0.4 }, mask: turf(0.5), scale: [0.5, 0.9] }), { tex: 'sandstone', color: '#eec8aa', wear: 0.7, top: 'grass', topAmount: 0.4, terrain: T, variants: 2 }));
  const grass = buildGrass(engine, def, { kind: 'meadow', mask: turf(0.02), density: 0.7, height: 0.7, tip: '#c0e290', dryness: 0.12, road: 0.14, overhang: false, flowers: { colors: ['#fffaf0', '#ffb3cd', '#ffe08a'], amount: 0.45 } }); group.add(grass.group); off.push(() => grass.dispose());
  // and on the teacups, where nothing has ever grazed
  const cup = rng.fork('cups'), tuft: Spot[] = [], pink: Spot[] = []; for (const i of ISLETS) for (let k = 0; k < Math.round(i.r * i.r * 6); k++) { const a = k * 2.39996 + i.x, d = i.r * 0.86 * Math.sqrt((k + 0.5) / (i.r * i.r * 6)); if (d < i.r * (i.kind === 'pine' ? 0.1 : 0.42) && i.kind !== 'rock') continue; (cup.chance(0.22) ? pink : tuft).push(spot(i.x + Math.cos(a) * d, i.z + Math.sin(a) * d, i.y + 0.05, cup.next() * 6.28, cup.range(0.7, 1.05), cup.next())); }
  add(plant(engine, 'dryTuft', tuft, { variants: 2, lod: 2, castShadow: false, leaf: '#6fb95a', leaf2: '#c4ec8a' })); add(plant(engine, 'cloudThrift', pink, { variants: 2, lod: 2, castShadow: false }));
  // hanging over the drop
  const hr = rng.fork('hang'), ivy: Spot[] = [], lia: Spot[] = []; for (const l of isles0) for (let s = hr.range(0, 2); s < l.len; s += hr.range(2.4, 5.2)) { const p = l.at(s), k = hr.range(0.45, 0.8), S: Spot = { ...spot(p.x + p.nx * 0.05, p.z + p.nz * 0.05, p.y - 0.02, Math.atan2(p.nx, p.nz), k, hr.next()) }; (hr.chance(0.4) ? ivy : lia).push(S); }
  add(plant(engine, 'ivyHang', ivy, { variants: 2, leaf: '#4fa35c', leaf2: '#a4d877' })); add(plant(engine, 'lianas', lia, { variants: 2, leaf: '#5fae5c' }));
  return { group, dispose() { for (const f of off) f(); } };
}
let isles0: Loop[] = []; export const useRims = (i: Isles): void => { isles0 = i.loops; };

/** roots feeling their way down the rock and out into the air */
export function roots(b: Batch, rng: Rng): void {
  const r = rng.fork('roots'); const hang = (x: number, y: number, z: number, nx: number, nz: number, L: number, w: number): void => { const n = 5, P: V3[] = [[x - nx * 0.35, y - 0.10, z - nz * 0.35], [x + nx * 0.04, y - 0.12, z + nz * 0.04]]; let px = x + nx * 0.1, py = y - 0.3, pz = z + nz * 0.1; const tx = -nz, tz = nx, ph = r.next() * 6; for (let i = 0; i < n; i++) { const t = i / n; P.push([px, py, pz]); py -= L / n; const side = Math.sin(ph + i * 1.7) * 0.12, out = 0.07 * Math.cos(ph * 2 + i * 1.1) + (t > 0.5 ? 0.04 : -0.04); px += tx * side + nx * out; pz += tz * side + nz * out; } b.add(tube(P, (t) => w * (1 - 0.80 * t) + 0.012, { around: 5, caps: false }), 'bark', { color: '#a87860', jitter: 0.06 }); };
  for (const l of isles0) for (let s = r.range(0, 3); s < l.len; s += r.range(2.6, 6.0)) { const m = r.int(1, 3); for (let k = 0; k < m; k++) { const p = l.at(s + k * r.range(0.3, 0.55)); hang(p.x, p.y, p.z, p.nx, p.nz, r.range(1.3, 3.6), r.range(0.06, 0.12)); } }
  for (const i of ISLETS) for (let k = 0; k < 5; k++) { const a = r.next() * 6.28, c = Math.cos(a), q = Math.sin(a), rad = i.r * 0.98; hang(i.x + c * rad, i.y, i.z + q * rad, c, q, r.range(0.8, 2.1), r.range(0.045, 0.08)); }
}
