/** What grows: silhouettes at the back and sides, a middle storey along the banks, small bright things near the water. The causeways stay open. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import type { P2 } from '@/sim/path';
import { plant } from '@/kit/flora';
import { buildGrass } from '@/kit/grass';
import { rocks } from '@/kit/rocks';
import { mask as m, scatter, type Mask, type Spot, type Terrain } from '@/kit/terrain';
import { definePlants } from '@/kit/flora/plant';
import { norm } from '@/kit/flora/sculpt';
import { smooth } from '@/core/math';
import type { LevelDef } from '../types';
import { AIR, FALL_L, FALL_R, ISLES, MOUTHS, TEMPLE, TIERS, basinD, ground, inland, masonry, plots, roadY, roads, toLocal, toWorld } from './land';
import { NEST, SHRINE } from './wonders';
import './fig';

type V3 = [number, number, number];
/** orchid: arching spray of big flat flowers over strap leaves. The one bright magenta in the picture; it grows in cushions, never one by one */
definePlants({ templeOrchid: { variants: 2, h: 0.9, vary: 0.1, build({ s, r, lod, col }) {
  const leaf = col('leaf', '#3f8a4c'), fl = col('flower', '#e0368c'), fl2 = col('flower2', '#ff9ccb'); s.swayTop = 1; s.swayAmt = 0.05; s.rough = 0.85; s.trans = 0.5; s.use(null); const nl = [8, 6, 5][lod]; for (let i = 0; i < nl; i++) { const a = i * 2.4 + r.next(), k = r.range(0.85, 1.15); s.tint = [leaf[0] * k, leaf[1] * k, leaf[2] * k]; s.petal([0, 0, 0], [Math.cos(a), 1.0, Math.sin(a)], [-Math.cos(a), 0.6, -Math.sin(a)], r.range(0.42, 0.62), 0.15, { bend: 1.5, segs: lod ? 3 : 4, cup: 0.3 }); }
  const stems = [4, 3, 3][lod]; for (let q = 0; q < stems; q++) { const a = q * (6.283 / stems) + r.next(), H = r.range(0.55, 0.85), L = r.range(0.3, 0.55), P = (t: number): V3 => [Math.cos(a) * L * t * t, H * Math.sin(Math.min(1.9, t * 1.75)), Math.sin(a) * L * t * t]; s.tint = [leaf[0] * 1.2, leaf[1], leaf[2] * 0.8]; s.tube([P(0), P(0.3), P(0.65), P(1)], () => 0.014, { sides: 3 }); const n = [6, 5, 4][lod]; for (let k = 0; k < n; k++) { const t = 0.4 + 0.6 * (k / (n - 1)), c = P(t), an = a + (k % 2 ? 1 : -1) * 1.0; s.tint = k % 3 ? fl : fl2; s.bloom(r, c, norm([Math.cos(an) * 0.8, 0.75, Math.sin(an) * 0.8]), { n: 5, l: 0.15 * (1.2 - 0.4 * t), w: 0.12, open: 0.25, blunt: 0.35, tip: fl2 }); } }
} } });

const spot = (x: number, z: number, scale = 1, rot = 0, y = ground(x, z), r = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
/** how far something standing at (x,z) reaches over a road or plot as the play camera sees it: 1 = keep it below `tall` */
const hides = (x: number, z: number, tall: number, wide = 0.6): boolean => { const reach = tall * 0.95; for (const p of plots) if (Math.abs(p.x - x) < 1.4 + wide && z > p.z - 1 && z < p.z + 1.4 + reach) return true; for (const p of roads) for (let s = 0; s < p.length; s += 0.9) { const q = p.at(s); if (Math.abs(q.x - x) < 1.2 + wide && z > q.z - 1.2 && z < q.z + 1.3 + reach) return true; } return false; };

/** wall of old reef rock along several lines, all of it one set of stones */
function cliffs(engine: Engine, land: Terrain, lines: [P2[], number][]): THREE.Group {
  const foot = (x: number, z: number): number => Math.min(ground(x, z + 1.5), ground(x, z + 0.9)) - 0.3, W = 3.1, HB = 3, r = new Rng('cliffs'), out: (Spot & { sx: number; sy: number; sz: number })[] = [];
  for (const [pts, cap] of lines) { const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), T = len.reduce((a, b) => a + b), n = Math.max(1, Math.round(T / (W * 0.95))); for (let i = 0; i < n; i++) {
    let s = ((i + 0.5) / n) * T, k = 0; while (k < len.length - 1 && s > len[k]) s -= len[k++]; const t = s / len[k], a = pts[k], b = pts[k + 1], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, dx = (b[0] - a[0]) / len[k], dz = (b[1] - a[1]) / len[k], y = foot(x, z), H = Math.max(0.6, Math.min(cap, Math.max(ground(x, z - 1.4), ground(x, z - 2.2)) - y + 0.1)), q = r.range(0.95, 1.15);
    out.push({ x, z, y, rot: Math.atan2(-dz, dx) + r.range(-0.12, 0.12), scale: 1, sx: (T / n / W) * 1.25 * q, sy: (H / HB) * r.range(0.95, 1.1), sz: Math.min(1.5, Math.max(0.6, H / HB)) * q, nx: 0, ny: 1, nz: 0, r: r.next() }); } }
  return rocks(engine, 'cliff', out, { wild: 0.06, variants: 2, terrain: land, ...ROCK });
}
const ROCK = { tex: 'rock', tint: '#efe6cc', top: 'moss', topAmount: 0.6 } as const;

export function jungle(engine: Engine, def: LevelDef, land: Terrain, rng: Rng): THREE.Group {
  const g = new THREE.Group(); g.name = 'jungle';
  /** nothing in a gate, behind its opening or in front of its nose */
  const clear = (x: number, z: number): boolean => [...MOUTHS, ...AIR].every((q) => { const dx = x - q.at[0], dz = z - q.at[1], d = dx * q.out[0] + dz * q.out[1], v = Math.abs(dx * q.out[1] - dz * q.out[0]); return d < -5 || d > 6.5 || v > 2.6; }); const low = engine.quality.name === 'low'; const P = (name: string, s: Spot[], o: Parameters<typeof plant>[3] = {}): void => { g.add(plant(engine, name, s, { terrain: land, variants: 1, ...o })); }; const at = (l: number[][], turn = 1.7): Spot[] => l.map(([x, z, k], i) => spot(x, z, k, i * turn + x));
  // --- the fig on the temple's shoulder, and the giants: few and huge, in three families, so that the falls and the crest stand against the sky
  P('templeFig', [spot(TEMPLE.x, TEMPLE.z, 1, TEMPLE.rot, 0)], { terrain: undefined, leaf: '#2f7a4a', leaf2: '#8cb851' });
  const big = at([[-27.4, -20.8, 1.42], [-13.6, -23.2, 1.3], [-28.0, -12.4, 1.12], [-9.0, -24.6, 1.0], [13.2, -23.4, 1.34], [27.2, -21.8, 1.42], [28.6, -14.6, 1.05], [8.0, -24.9, 1.08]], 2.3); P('jungleTree', big, { variants: 2, leaf: '#2f7d50', leaf2: '#94c05a', seed: 'kapok' });
  // the wall of green behind and beside them: heavy cushions that close the gaps between bare trunks
  const back: Spot[] = [], B = rng.fork('back'); const rim: P2[] = [...Array.from({ length: 15 }, (_, i): P2 => [-28.4 + i * 4.05, -24.4]), ...Array.from({ length: 4 }, (_, i): P2 => [-28.7, -21 + i * 4.4]), ...Array.from({ length: 4 }, (_, i): P2 => [28.7, -21 + i * 4.0])];
  rim.forEach(([x, z]) => { const a = x + B.range(-0.7, 0.7), c = z + (z < -24 ? B.range(-0.3, 1.2) : B.range(-0.8, 0.8)), [lx, lz] = toLocal(a, c); if (Math.abs(lx) < 8.8 && Math.abs(lz) < 6 || Math.hypot(a - FALL_L.x, c - FALL_L.z) < 4.4 && c > -22 || Math.abs(a - FALL_R.x) < 2 && c > -23 || basinD(a, c) > -0.5 || !clear(a, c)) return; back.push(spot(a, c, B.range(2.2, 3.1), B.range(0, 6.28))); });
  P('palm', at([[-25.6, 1.9, 0.95], [-29.0, -1.8, 1.0], [27.6, -16.8, 1.0], [11.2, -20.2, 1.05], [-6.9, -21.6, 0.95], [28.2, 20.6, 0.85]]), { leaf: '#4f9a4c', leaf2: '#a5c95c' });
  P('treeFern', at([[22.4, -4.2, 0.8], [-25.2, -4.9, 0.95], [-20.6, -5.6, 0.85], [-9.6, -15.8, 1.05], [-5.6, -17.2, 0.85], [12.6, -17.4, 1.05], [18.0, -14.2, 0.8], [24.2, -12.4, 0.9], [29.0, -3.6, 0.9], [-28.9, 20.0, 0.85], [-23.2, 24.4, 0.7], [-29.0, 6.4, 0.8], [28.9, 9.4, 0.8]]), { leaf: '#3f8f50', leaf2: '#98c45a' });
  P('banana', at([[-27.0, 0.4, 1.05], [-11.6, -14.6, 1.05], [10.6, -18.4, 1.0], [28.8, 2.6, 0.95], [-28.2, 12.2, 0.85], [23.4, -13.4, 0.85], [-19.6, -4.8, 0.8]], 2.3), { leaf: '#5aa548', leaf2: '#b4d264' });
  // --- middle storey: broad leaves along banks and walls, in groups
  const dry = (x: number, z: number): number => (masonry(x, z) > ground(x, z) - 0.05 || basinD(x, z) > -0.35 ? 0 : 1) * (clear(x, z) ? 1 : 0), bank = (x: number, z: number): number => smooth(-0.1, 0.5, inland(x, z)) * smooth(5.5, 2.5, inland(x, z)) * dry(x, z), wood: Mask = (x, z) => smooth(0.4, 1.6, inland(x, z)) * dry(x, z);
  /** in front of a thing worth seeing, as the play camera looks at it */
  const shows = (x: number, z: number): boolean => [SHRINE, NEST].some(([a, b, r]) => Math.abs(x - a) < r + 0.9 && z > b - 1 && z < b + r + 2.6);
  const mid = scatter({ def, rng: rng.fork('mid'), count: low ? 44 : 70, radius: 0.9, tall: 1.4, avoid: { road: 0.6, plot: 0.8, edge: 0.7, collider: 0.4, spots: [{ list: big, r: 1.3 }] }, mask: (x, z) => bank(x, z) * (hides(x, z, 1.3) || shows(x, z) ? 0 : 1), cluster: { freq: 0.12, amount: 0.9, seed: 3 }, scale: [0.8, 1.3], slope: 0.9 });
  P('elephantEar', mid.filter((_, i) => i % 5 < 3), { variants: 2, leaf: '#3f9a58', leaf2: '#a2cf62' }); P('laurel', [...back, ...at([[-25.0, -6.6, 1.25], [-28.9, -4.6, 1.7], [28.9, 8.4, 1.2], [29.5, 0.2, 1.1]]), ...mid.filter((_, i) => i % 5 >= 3)], { variants: 2, leaf: '#2f7a48', leaf2: '#86b652' });
  const small = scatter({ def, rng: rng.fork('low'), count: low ? 70 : 130, radius: 0.5, tall: 0.6, avoid: { road: 0.25, plot: 0.4, edge: 0.4, collider: 0.15 }, mask: wood, cluster: { freq: 0.17, amount: 0.95, seed: 5 }, scale: [0.9, 1.6], slope: 1.3 });
  // --- in the cracks of the terraces
  const T = (lx: number, lz: number, y: number, k = 1, r = 0): Spot => { const [x, z] = toWorld(lx, lz); return spot(x, z, k, r, y); }; const [t0, t1, t2] = TIERS; const terrace: Spot[] = [], orch: Spot[] = [];
  const R = rng.fork('terrace'); for (let i = 0; i < 26; i++) { const k = R.pick([0, 0, 1, 1, 2]), t = TIERS[k], u = TIERS[k + 1], sd = R.chance(0.62) ? R.pick([-1, 1]) : 0; const lx = sd ? sd * R.range(u.hx + 0.35, t.hx - 0.5) : R.range(-u.hx, u.hx), lz = sd ? R.range(t.cz - t.hz * 0.5, t.cz + t.hz - 0.5) : R.range(u.cz + u.hz + 0.3, t.cz + t.hz - 0.45); if (k === 0 && Math.abs(lx) < 3.2) continue; terrace.push(T(lx, lz, t.y1 - 0.05, R.range(0.8, 1.25), R.range(0, 6))); }
  /** and along the very edge, in clumps: their fronds hang over the line where the land ends */
  const brink: Spot[] = [], E = rng.fork('brink'); for (const [ax, az, bx, bz, nx, nz] of [[-30, -22, -30, 26, -1, 0], [-30, 26, 30, 26, 0, 1], [30, 26, 30, -22, 1, 0]]) { const L = Math.hypot(bx - ax, bz - az); for (let s = 0.6; s < L; s += E.range(0.7, 2.6)) { const v = E.range(0.25, 0.8), x = ax + ((bx - ax) * s) / L - nx * v, z = az + ((bz - az) * s) / L - nz * v; if (Math.abs(x) > 29.9 || z > 25.9 || !dry(x, z) || ground(x, z) < 0.3 || roads.some((p) => p.nearest(x, z).d < 2.1)) continue; brink.push(spot(x, z, E.range(0.75, 1.35), E.range(0, 6.28))); } }
  P('fern', [...small, ...terrace, ...(low ? brink.filter((_, i) => i % 2 === 0) : brink)], { castShadow: false, variants: 2, terrain: undefined, leaf: '#4f9c4c', leaf2: '#acd062' });
  // cushions of orchids: six of them, each big enough to be seen from the table
  const O = rng.fork('orchid'), cushion = (x: number, z: number, n: number, rad: number, y?: number): void => { for (let k = 0; k < n; k++) { const a = k * 2.4 + x, q = rad * Math.sqrt((k + 0.4) / n), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q * 0.8; orch.push(spot(X, Z, O.range(1.0, 1.45), a, y ?? ground(X, Z))); } };
  for (const [x, z, n, q] of [[-15.6, 6.4, 7, 1.3], [9.4, 5.2, 5, 0.9], [-21.6, 6.8, 5, 0.9], [19.6, 0.8, 6, 0.75], [-9.1, -9.9, 5, 0.8], [-6.6, 22.6, 5, 0.9]]) cushion(x, z, n, q); for (const [lx, lz, y] of [[-3.0, 5.0, 3.45], [3.1, 4.95, 3.45], [6.9, 4.4, 3.45], [-5.8, 2.1, 6.05], [5.4, 1.8, 6.05], [8.8, 6.4, 0.9]]) for (let k = 0; k < 2; k++) orch.push(T(lx + 0.5 * k, lz - 0.1 * k, y, 1.25, lx + k)); P('templeOrchid', orch, { castShadow: false, variants: 2, terrain: undefined });
  // --- climbers: local +Z away from the wall
  const wall = (lx: number, lz: number, y: number, rot: number, k: number): Spot => { const [x, z] = toWorld(lx, lz); return { ...spot(x, z, k, rot + TEMPLE.rot, y) }; };
  P('ivyHang', [wall(5.6, t0.hz + 0.28, 3.5, 0, 1.15), wall(t0.hx + 0.3, 2.2, 3.5, Math.PI / 2, 1.2), wall(t0.hx + 0.3, -1, 3.5, Math.PI / 2, 1.3), wall(5.3, t1.cz + t1.hz + 0.28, 6.1, 0, 1.0), wall(2.9, t2.cz + t2.hz + 0.28, 8.4, 0, 0.95), wall(t1.hx + 0.3, -0.6, 6.1, Math.PI / 2, 1.2), ...yawnIvy()], { terrain: undefined, variants: 2, leaf: '#3f9450', leaf2: '#a0ca5c' });
  const cliffVine = (x: number, z: number, y: number, rot: number, k: number): Spot => spot(x, z, k, rot, y); P('lianas', [cliffVine(-23.2, -16.0, 8.6, 0.2, 1.4), cliffVine(-17.2, -16.2, 8.2, 0.1, 1.35), cliffVine(18.6, -18.4, 6.4, 0, 1.2), cliffVine(24.0, -18.2, 6.6, -0.2, 1.3), cliffVine(-26.4, -14.4, 8.2, 0.4, 1.5)], { terrain: undefined });
  // --- on the water
  const still = (x: number, z: number, k: number): Spot => ({ ...spot(x, z, k, x * 3, 0.035) }); P('lilyPads', [[-18.8, 2.4, 1.35], [-17.0, 4.0, 1.15], [-19.2, 4.6, 1.0], [10.8, -4.8, 1.2], [12.2, -3.0, 1.0], [24.8, 10.6, 1.25], [25.0, 13.0, 1.0], [-19.6, 15.6, 1.1], [-12.8, -0.8, 1.0]].map(([x, z, k]) => still(x, z, k)), { terrain: undefined, leaf: '#4f9f52', leaf2: '#a6cd62' }); P('lotus', at([[-19.9, 3.4, 1.0], [-18.2, 1.4, 0.85], [25.9, 11.6, 1.0], [11.6, -4.2, 0.85]]), { terrain: undefined, flower: '#f58cc0', flower2: '#ffe0ec' });
  // --- stone: cliffs under the falls, boulders with moss caps along the shore
  g.add(cliffs(engine, land, [[[[-29.4, -14.0], [-26.4, -15.6], [-22.9, -16.4]], 9], [[[-17.6, -16.6], [-15.4, -16.6], [-13.2, -18.4], [-12.6, -20.6]], 9], [[[16.0, -20.6], [17.4, -19.3], [19.4, -18.9]], 7.5], [[[23.1, -18.9], [25.8, -18.0], [29.4, -16.2]], 7.5]]));
  const stones = scatter({ def, rng: rng.fork('stones'), count: 20, radius: 1.0, avoid: { road: 0.8, plot: 0.8, edge: 0.4, collider: 0.5 }, mask: (x, z) => smooth(1.1, 0, Math.abs(inland(x, z))) * dry(x, z), scale: [0.6, 1.35], water: [-1.2, 1.2] });
  for (const f of [FALL_L, FALL_R]) { const a = (f.dir * Math.PI) / 180, dx = Math.sin(a), dz = Math.cos(a), k = f === FALL_L ? 2.6 : 2.2; for (const s of [-1, 1]) for (const [q, e] of [[0.9, 1.5], [1.9, 1.0]]) { const x = f.x + dx * (k - 0.5 * (q - 0.9)) + dz * s * (f.w / 2 + q), z = f.z + dz * (k - 0.5 * (q - 0.9)) - dx * s * (f.w / 2 + q); stones.push({ ...spot(x, z, e, s + q), y: Math.max(ground(x, z), f === FALL_L ? 2.6 : -0.6) }); } }
  g.add(rocks(engine, 'boulder', stones, { ...ROCK, terrain: land, variants: 2 }));
  // --- underfoot: meadows of drawn blades where the light falls, not a lawn everywhere
  const isle = (x: number, z: number): number => Math.max(0, ...ISLES.map(([ix, iz, r]) => smooth(r + 0.7, r * 0.7, Math.hypot(x - ix, z - iz)))) * (ground(x, z) > 0.12 ? 1 : 0);
  g.add(buildGrass(engine, def, { kind: 'wild', on: [], mask: m.all((x, z) => Math.max(isle(x, z), dry(x, z) * smooth(0.1, 0.8, inland(x, z))), m.not(m.nearRoad(0.15, 0.2)), m.any(isle, m.patches(0.13, 0.42, 0.12, 4))), root: '#4a8450', tip: '#9dbf5c', dry: '#c6c878', dryness: 0.08, height: 0.55, density: 0.5 }).group);
  if (!low) g.add(buildGrass(engine, def, { kind: 'seagrass', on: [], mask: m.all((x, z) => (inland(x, z) < -1 && masonry(x, z) < ground(x, z) ? 1 : 0), m.shore(-3, -0.8, 0.2), m.patches(0.16, 0.2, 0.05, 9), (x, z) => smooth(11.5, 6, z + 0.35 * Math.max(0, x))), root: '#2f8f74', tip: '#8fd39a', height: 0.8, density: 0.5 }).group);
  return g;
}
/** what hangs from the hat of the yawning head */
const yawnIvy = (): Spot[] => { const M = MOUTHS[1], a = Math.atan2(M.out[0], M.out[1]), y = roadY(1, M.s); return [[-2.9, 0.35, 4.6, 1.2], [2.75, 0.4, 4.7, 0.9]].map(([x, z, h, k]) => spot(M.at[0] + x * Math.cos(a) + z * Math.sin(a), M.at[1] - x * Math.sin(a) + z * Math.cos(a), k, a, y + h)); };
