/** The patchwork: wheat, barley, stubble with sheaves drying on poles, poppies along every edge, and the trees that stand around it. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import type { Rng } from '@/core/rng';
import { noise2, smooth } from '@/core/math';
import { definePlants, plant, type Brush } from '@/kit/flora';
import { buildGrass } from '@/kit/grass';
import { mask as m, scatter, type Mask, type Spot, type Terrain } from '@/kit/terrain';
import { Batch, ball, box, extrude, lathe, mixc, ring, tube, type V3 } from '@/kit';
import { onGiant } from './giant';
import { KNIGHT, wonders } from './places';
import { inland as shoreOf, inside } from './rim';
import { PLACES as Q, STAURS, TREES, bedHalf, brookAt, cutX, ground } from './land';

const wob = (x: number, z: number, k = 1): number => (noise2(x * 0.35 + 9, z * 0.35) - 0.5) * k;
/** dry ground beside the brook: 0 at the bank, 1 out in the field */
const bank = (x: number, z: number, a = 1.7, c = 2.5): number => { const { d, s } = brookAt(x, z); return smooth(a, c, d - bedHalf(s) + wob(x, z, 0.8)); };
/** middle of the south road as z(x), and the west edge of the home field */
const ROAD_Z: [number, number][] = [[-18, 11], [-11.2, 12.4], [-6.4, 13.4], [-1, 11.4], [6, 12.5], [10.6, 15.5], [16, 17], [21, 17.5]], WEST: [number, number][] = [[1, -9.4], [4.2, -11.2], [8.6, -12.2], [13, -10.8]], EAST: [number, number][] = [[4.5, 60], [5, 21.5], [8, 22.2], [13.4, 21], [18.6, 19], [30, 19.4]];
const lin = (l: [number, number][], q: number): number => { let i = 0; while (i < l.length - 2 && l[i + 1][0] < q) i++; const [a, u] = l[i], [b, v] = l[i + 1], t = Math.min(1, Math.max(0, (q - a) / (b - a))); return u + (v - u) * t; };
/** the sown ground stops one to three units before the island does, in bays of its own. What lies between is the verge: grass, poppies and cornflowers */
const LAND = { hx: 30, hz: 26, r: 3 }, inland = (x: number, z: number): number => shoreOf(LAND, x, z, 0.9, 3.0);
/** 1 on the verge in front and at the sides, where there is a field behind it */
export const verge: Mask = (x, z) => { const d = inside(LAND, x, z); return d < 0.1 || d > 3.6 ? 0 : 1 - inland(x, z); };
/** the home field: everything between the brook and the south road, and on past it to the edge of the island */
/** 0 where one of the wonders stands: nothing that is taller than grass grows through it */
export const clear = (x: number, z: number): number => { let k = 1; for (const q of wonders) { const r = 'r' in q ? q.r : 1; k = Math.min(k, smooth(r - 0.1, r + 0.7, Math.hypot(x - q.c[0], z - q.c[1]) + wob(x, z, 0.5))); } return k; };
export const wheat: Mask = (x, z) => { const w = z > lin(ROAD_Z, x) ? cutX(z) : lin(WEST, z) + wob(x, z); return x > lin(EAST, z) ? 0 : inland(x, z) * clear(x, z) * smooth(w - 0.12, w + 0.12, x) * smooth(1.6, 2.2, z + wob(x, z)) * bank(x, z) * smooth(1.2, 1.7, Math.hypot(x + 4.2, z - 5.4) + wob(x * 3, z * 3, 0.5)); };
/** the high field behind the mill */
export const highField: Mask = (x, z) => inland(x, z) * clear(x, z) * smooth(-4.9, -4.4, x + wob(x, z)) * (1 - smooth(13.1, 13.5, x)) * (1 - smooth(-17.4, -16.9, z + 0.1 * Math.abs(x - 3) + wob(x, z))) * bank(x, z);
export const barley: Mask = (x, z) => inland(x, z) * clear(x, z) * smooth(18.6, 19.1, x + wob(x, z, 0.8)) * smooth(-16.2, -15.6, z + wob(x, z)) * (1 - smooth(-3.6, -3.0, z + wob(x, z))) * bank(x, z);
export const stubble: Mask = (x, z) => inland(x, z) * smooth(-22.0, -21.4, x + wob(x, z)) * (1 - smooth(cutX(z) - 0.3, cutX(z) - 0.05, x)) * smooth(17.4, 18.0, z + wob(x, z));
const crop: Mask = (x, z, h, s, p) => Math.max(wheat(x, z, h, s, p), highField(x, z, h, s, p), barley(x, z, h, s, p), stubble(x, z, h, s, p));
export const fieldMask = crop;
/** 1 along the outside of a field, for flowers */
const rim = (f: Mask, r: number): Mask => (x, z, h, s, p) => { let q = 0; for (let k = 0; k < 6; k++) { const a = k * 1.047; q = Math.max(q, f(x + Math.cos(a) * r, z + Math.sin(a) * r, h, s, p)); } return q * (1 - 0.86 * f(x, z, h, s, p)); };

// ---- a sheaf-pole: five sheaves threaded on a stake, ears down, the way it was done here until the combine came
function staur(b: Brush): void {
  const { s, r, lod } = b, H = r.range(1.75, 2.0); s.swayTop = 1e6; s.swayAmt = 0; s.use({ bark: 'barkSmooth', size: 0.6 }); s.tint = b.col('bark', '#8a7860'); s.tube([[0, -0.1, 0], [r.range(-0.03, 0.03), H, r.range(-0.03, 0.03)]], () => 0.035, { sides: 5 });
  const c = b.col('leaf', '#c89a4a'), c2 = b.col('leaf2', '#eac782'), rows = 5, y0 = 0.34; s.use(null); s.rough = 0.85; s.trans = 0.55; s.flutter = 0.006;
  for (let q = 0; q < rows; q++) { const y = y0 + ((H - 0.5) * q) / rows, ang = q * 0.9 + r.range(-0.3, 0.3), n = [46, 26, 9][lod]; // one sheaf lies across the pole, both ends drooping
    for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, a = ang + (sd > 0 ? 0 : Math.PI) + r.range(-0.62, 0.62), l = r.range(0.42, 0.66), top = y + r.range(0.16, 0.34), dr = r.range(0.3, 0.52), cx = Math.cos(a), cz = Math.sin(a), k = r.next(); const p0: V3 = [cx * 0.03, top, cz * 0.03], p1: V3 = [cx * l * 0.62, top + 0.02 - dr * 0.25, cz * l * 0.62], p2: V3 = [cx * l, top - dr, cz * l]; s.tint = [c[0] + (c2[0] - c[0]) * k, c[1] + (c2[1] - c[1]) * k, c[2] + (c2[2] - c[2]) * k]; s.tube([p0, p1, p2], (t) => [0.017, 0.024, 0.046][lod] * (1 + 0.7 * t), { sides: 3 }); if (i % 2 === 0 || lod === 0) { s.tint = c2; s.tube([p2, [p2[0] + cx * 0.05, p2[1] - 0.13, p2[2] + cz * 0.05]], (t) => [0.026, 0.034, 0.045][lod] * (1 - 0.6 * t), { sides: 3 }); } } }
  // a cap sheaf on top against the rain
  const n = [40, 24, 10][lod]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r.range(-0.15, 0.15), l = r.range(0.3, 0.44), k = r.next(); s.tint = [c[0] + (c2[0] - c[0]) * k, c[1] + (c2[1] - c[1]) * k, c[2] + (c2[2] - c[2]) * k]; s.tube([[Math.cos(a) * 0.02, H + 0.04, Math.sin(a) * 0.02], [Math.cos(a) * l * 0.6, H - 0.08, Math.sin(a) * l * 0.6], [Math.cos(a) * l, H - 0.42, Math.sin(a) * l]], (t) => [0.017, 0.024, 0.046][lod] * (1 + 0.6 * t), { sides: 3 }); }
}
definePlants({ millStaur: { variants: 4, h: 1.9, shade: [0.75, 0.6], vary: 0.07, sink: 0, lean: 0, build: staur } });

const spot = (x: number, z: number, scale = 1, rot = 0, r = 0.5): Spot => ({ x, y: ground(x, z), z, rot, scale, nx: 0, ny: 1, nz: 0, r });
/**
 * The field the way one remembers it: flat gold, and broad bright bands that travel through it with the wind, a deeper furrow of shade behind each. The kit's tufts stay;
 * only where the wind is and what colour that gives is decided here. Fronts lie across the wind, bent by slow noise that travels with them; the way comes from the kit, summed frame by frame.
 */
const BANDS = /* glsl */`
float millW; vec3 millWind(vec2 p){ vec2 d = normalize(uWind.xy + vec2(1e-4, 0.0)), q = p - uFlow.xy; float x = dot(q, d), y = dot(q, vec2(-d.y, d.x)), a = textureLod(tWindN, vec2(x*0.019, y*0.012), 2.0).r, b = textureLod(tWindN, vec2(x*0.047, y*0.036) + 0.41, 2.0).g;
  millW = sin(x*0.56 + (a - 0.5)*10.0 + (b - 0.5)*2.6) + (b - 0.5)*0.7; return vec3(d*(uWind.z*0.24 + (0.10 + uWind.w)*0.62*(0.5 + 0.5*millW)), smoothstep(0.42, 0.54, millW)); }
`;
const GILD = /* glsl */`{ float nr = smoothstep(36.0, 14.0, dist); vec3 gold = mix(uTip, mix(uDry, uTip*vec3(1.16, 1.10, 1.0), 0.75*uNight), wd.z); gold = mix(gold, uTip*vec3(0.88, 0.76, 0.60), 1.0 - smoothstep(-0.74, -0.62, millW));
	gold = mix(gold, vec3(dot(gold, vec3(0.3, 0.6, 0.1)))*vec3(1.10, 1.0, 0.84), 0.10*uNight); tip = gold; ear = gold*1.05; tone = mix(1.0, tone, mix(0.3, 0.8, nr)); }`;
function gild(g: THREE.Object3D): void {
  const seen = new Set<THREE.Material>(), swap = (src: string, was: string, now: string): string => { if (import.meta.env.DEV && !src.includes(was)) console.warn('[mill] the meadow shader has changed, the wind in the wheat needs a new hook: ' + was); return src.replace(was, now); };
  g.traverse((o) => { const mat = (o as THREE.Mesh).material as THREE.Material | undefined; if (!mat || seen.has(mat)) return; seen.add(mat); const was = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) { was.call(mat, sh, r); sh.vertexShader = swap(swap(swap(sh.vertexShader, 'void grass(){', BANDS + 'void grass(){'), ': meadowWind(root.xz);', ': millWind(root.xz);'), '/*tip*/', GILD); }; mat.customProgramCacheKey = () => key.call(mat) + ':gild'; });
}
/** how far the corn stays from the rim of a building site: neither ears nor, where the light is good enough to show them, their shadows lie across it */ const CLEAR = 0.95;
/** two birches have taken root on the sleeper's hip */
const HIP: Spot[] = [[1.62, -0.55, 0.44, 1.1], [0.62, -0.5, 0.3, 4.0]].map(([bx, bz, k, rot], i) => { const [x, y, z] = onGiant(bx, bz); return { x, y: y - 0.06, z, rot, scale: k, nx: 0, ny: 1, nz: 0, r: 0.3 + 0.4 * i }; });
/** on weak machines: how much is left of what grows in numbers, in its plainest shape */
const THIN: Record<string, number> = { poppy: 0.6, cornflower: 0.6, daisy: 0.55, buttercup: 0.55, berryBush: 0.7, bush: 0.75, sunflower: 1, millStaur: 1, birch: 1, cattail: 0.7, cabbage: 1, pumpkin: 1 };
/** Everything that grows. Returns the total triangle count for the log. */
export function plantFields(engine: Engine, def: LevelDef, rng: Rng, T: Terrain, group: THREE.Group): number {
  let tris = 0; const put = (name: string, s: Spot[], o: Parameters<typeof plant>[3] = {}): void => { if (engine.quality.name === 'low') { const f = THIN[name]; if (f) { s = s.filter((_, i) => (i * 0.618034) % 1 < f); o = { ...o, lod: 2 }; } } const g = plant(engine, name, s, { terrain: T, ...o }); tris += g.userData.tris ?? 0; group.add(g); };
  const notCrop = m.not(crop), dryLand: [number, number] = [0.45, 99];
  // trees: dark spruces far back for depth, birches on the hill, fruit in the yard, a willow with its feet in the brook
  for (const n of new Set(TREES.map((t) => t[0]))) put(n, [...TREES.filter((t) => t[0] === n).map(([, x, z, k, r], i) => spot(x, z, k, r, (i * 0.37) % 1)), ...(n === 'birch' ? HIP : [])], n === 'spruce' ? { leaf: '#33502f', leaf2: '#5f7a42', lod: 1, variants: 3 } : n === 'apple' ? { flower: '#c8402a' } : {});
  put('berryBush', scatter({ def, rng, count: 9, radius: 3.2, mask: m.all(notCrop, clear, m.nearEdge(5, 1)), avoid: { road: 1.6, plot: 1.6, edge: 0.9 }, water: dryLand, tall: 1.2 }), { lod: 2, variants: 2 });
  put('bush', scatter({ def, rng, count: 14, radius: 2.6, mask: m.all(notCrop, clear), avoid: { road: 1.3, plot: 1.3, edge: 0.7 }, water: dryLand, tall: 1.2, cluster: { freq: 0.12, amount: 0.7 } }), { lod: 1, variants: 3 });
  // staur
  put('millStaur', STAURS.map(([x, z], k) => spot(x, z, 0.94 + 0.14 * ((k * 0.37) % 1), k * 1.9, (k * 0.61) % 1)));
  // flowers
  const fl = (n: string, count: number, mask: Mask, seed: number, o: Parameters<typeof plant>[3] = {}, avoid = {}): void => put(n, scatter({ def, rng, count, radius: 0.5, mask, avoid: { road: 0.12, plot: 0.25, edge: 0.25, ...avoid }, water: [0.35, 99], cluster: { freq: 0.16, amount: n === 'poppy' ? 0.55 : 0.86, seed }, scale: n === 'poppy' ? [1.2, 1.65] : [0.95, 1.35] }), { castShadow: false, lod: n === 'poppy' ? 'auto' : 2, variants: n === 'poppy' ? 3 : 2, ...o });
  const front: Mask = (x, z, h, s, p) => verge(x, z, h, s, p) * smooth(14, 17, z) * smooth(0.3, 0.55, noise2(x * 0.3 + 2, z * 0.3 + 11));
  // poppies in a few broad drifts one can see from across the room, and only a thin red thread along the crops between them
  fl('poppy', 400, m.any(m.all(notCrop, m.any(m.disc(-17.8, 5.6, 2.6, 0.9), m.disc(25.0, 20.6, 3.1, 1.2), m.disc(-14.2, -9.6, 2.7, 1.0), m.disc(17.8, -20.4, 3.0, 1.2), m.disc(-0.6, -4.9, 1.4, 0.8))), m.times(rim(wheat, 1.0), 0.3), m.times(rim(highField, 1.0), 0.3), m.times(rim(barley, 0.9), 0.22), m.times(m.disc(KNIGHT.x, KNIGHT.z, 1.9, 0.6), 0.7), m.times(front, 0.8)), 1); fl('cornflower', 130, m.any(rim(wheat, 0.8), rim(barley, 0.8), front), 2);
  fl('daisy', 120, m.all(notCrop, m.any(m.times(front, 0.7), m.disc(-22.6, -8.6, 3, 1), m.disc(-20.6, -17.4, 2.6, 1), m.disc(23.6, -18.6, 2.6, 1.0), m.disc(22.6, 23.6, 1.8, 0.8), m.disc(-9.6, -14.6, 2.4, 1), m.disc(26.2, 1.8, 2.4, 1))), 3); fl('buttercup', 60, m.all(notCrop, m.shore(0.4, 1.5, 0.3)), 4);
  // a rank of sunflowers behind the barn and one along the back of the wheat
  const sun: Spot[] = []; { const q = Q.barn, c = Math.cos(q.rot), n = Math.sin(q.rot); for (let i = 0; i < 6; i++) { const lx = 3.35 + 0.12 * Math.sin(i * 2), lz = -2.7 + i * 0.86; sun.push(spot(q.x + lx * c + lz * n, q.z - lx * n + lz * c, 0.8 + 0.18 * ((i * 0.41) % 1), 0.7 + 0.2 * Math.sin(i * 5), (i * 0.37) % 1)); } } for (let i = 0; i < 6; i++) sun.push(spot(12.6 + i * 0.95, 6.0 + 0.2 * Math.sin(i * 3), 0.95 + 0.2 * ((i * 0.53) % 1), 0.5, (i * 0.29) % 1)); put('sunflower', sun);
  put('cattail', scatter({ def, rng, count: 26, radius: 0.7, mask: m.shore(-0.25, 0.12, 0.12), avoid: { road: 1.5, plot: 0.8, edge: 0.15 }, water: [-0.35, 0.3], cluster: { freq: 0.2, amount: 0.9, seed: 5 } }));
  put('cabbage', (() => { const o: Spot[] = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) o.push(spot(-28.4 + i * 0.62, -2.4 + j * 0.8, 0.9 + 0.2 * ((i * j * 0.37) % 1), i * 2 + j)); return o; })()); put('pumpkin', [spot(-28.3, -0.1, 0.9, 1), spot(-27.3, 0.05, 1.1, 2), spot(-26.4, -0.1, 0.8, 3)]);
  // grass last: it reads the finished ground. On weak machines there is half of it, and it is broader
  const lite = engine.quality.name === 'low', half = lite ? 0.5 : 1;
  const dress = (o: Parameters<typeof buildGrass>[2]): void => { const g = buildGrass(engine, def, o); tris += g.tris; group.add(g.group); if (o?.kind === 'wheat' || o?.kind === 'barley') gild(g.group); };
  // three fields, three golds: `tip` is the body of the field, `dry` the crest of the wind
  dress({ kind: 'wheat', mask: wheat, height: 0.84, density: 0.72 * half, plot: CLEAR, road: 0.32, root: '#bd842e', tip: '#ecbc50', dry: '#f7dd88' }); dress({ kind: 'wheat', mask: highField, density: 0.5 * half, plot: CLEAR, road: 0.4, seed: 'high', root: '#a88f3c', tip: '#dac866', dry: '#efe596' });
  dress({ kind: 'barley', mask: barley, density: 0.46 * half, root: '#b48c44', tip: '#e8ca7c', dry: '#f6e4a6', plot: CLEAR, seed: 'b' });
  dress({ kind: 'stubble', mask: lite ? m.all(stubble, (x, z) => smooth(20.5, 21.5, z + wob(x, z))) : stubble, density: 0.7 * half, plot: 0.2, road: 0.15 }); dress({ kind: 'meadow', mask: m.all(notCrop, (x, z) => smooth(1.1, 1.4, Math.hypot(x - Q.brake.x, z - Q.brake.z))), density: 0.35 * half, height: 0.9, dryness: 0.5, root: '#4a5520', tip: '#9db04a', dry: '#cfc562' });
  return tris;
}

/** Four-wheeled hay cart with a load of sheaves; someone is asleep on the shady side. */
export function hayCart(b: Batch, x: number, z: number, rot: number): void {
  const R = b.rng; b.at([x, ground(x, z), z], rot, () => {
    const W = 1.15, L = 2.7, y = 0.78, C = '#6d7f8c'; for (let i = 0; i < 6; i++) b.add(box(L, 0.05, W / 6 - 0.012, { rng: R, wobble: 0.01 }), 'wood.old', { at: [0, y, (i - 2.5) * (W / 6)] });
    for (const s of [1, -1]) { b.add(box(L + 0.1, 0.1, 0.07, { rng: R }), 'wood.paint.worn', { at: [0, y + 0.06, s * W / 2], color: C }); for (let i = 0; i < 7; i++) { const u = (i / 6 - 0.5) * L; b.add(box(0.05, 0.62, 0.045, { rng: R, grain: 'y' }), 'wood.paint.worn', { at: [u, y + 0.36, s * (W / 2 + 0.08)], rot: [s * 0.26, 0, 0], color: C }); } b.add(box(L + 0.25, 0.06, 0.05, { rng: R }), 'wood.paint.worn', { at: [0, y + 0.64, s * (W / 2 + 0.15)], color: C }); }
    for (const [u, r] of [[-0.85, 0.52], [0.95, 0.43]] as const) { b.add(box(0.12, 0.12, W + 0.5), 'wood.old', { at: [u, r, 0] }); b.add(box(0.14, y - r, 0.5), 'wood.old', { at: [u, (y + r) / 2, 0] }); for (const s of [1, -1]) wagonWheel(b, [u, r, s * (W / 2 + 0.24)], r); }
    b.add(tube([[1.35, 0.55, 0], [2.3, 0.3, 0.1], [3.1, 0.06, 0.16]], 0.045, { around: 7 }), 'wood.old');
    // the load
    for (let k = 0; k < 30; k++) { const lay = Math.floor(k / 10), u = R.range(-1.2, 1.2) * (1 - lay * 0.13), v = R.range(-0.45, 0.45) * (1 - lay * 0.15); sheaf(b, [u, y + 0.22 + lay * 0.27, v], [R.range(-0.2, 0.2), R.range(-0.5, 0.5) + (k % 3 === 0 ? 1.4 : 0), R.range(-0.15, 0.15)], R.range(0.85, 1.1)); }
    b.add(tube([[0.3, y + 0.5, -0.85], [0.28, y + 1.18, -0.1], [0.25, y + 1.12, 0.35], [0.2, y + 0.5, 0.85]], 0.02, { around: 5, rope: true }), 'rope');
    // pitchfork leaning on the tail
    b.at([-1.62, 0, 0.3], [0, 0, -0.2], () => { b.add(tube([[0, 0, 0], [0.02, 1.75, 0]], 0.02, { around: 6 }), 'wood.light'); b.add(tube([[-0.0, 2.15, -0.12], [0, 1.85, -0.11], [0.02, 1.74, 0], [0, 1.85, 0.11], [0, 2.15, 0.12]], 0.012, { around: 5 }), 'iron'); });
  });
}
export function wagonWheel(b: Batch, at: V3, r: number, lean = 0): void { b.at(at, [lean, 0, 0], () => { b.add(lathe([[r - 0.08, -0.035], [r, -0.035], [r, 0.035], [r - 0.08, 0.035], [r - 0.08, -0.035]], 26, { bevel: 0.008 }).rot(Math.PI / 2, 0, 0), 'wood.old', { color: '#8a5a44' }); b.add(lathe([[r - 0.002, -0.04], [r + 0.014, -0.04], [r + 0.014, 0.04], [r - 0.002, 0.04]], 26, { bevel: 0 }).rot(Math.PI / 2, 0, 0), 'iron.rusty'); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; b.add(tube([[Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], [Math.cos(a) * (r - 0.05), Math.sin(a) * (r - 0.05), 0]], 0.022, { around: 6, smooth: false, caps: false }), 'wood.old', { color: '#8a5a44' }); } b.add(lathe([[0, -0.1], [0.075, -0.1], [0.095, 0], [0.075, 0.1], [0, 0.12]], 12).rot(Math.PI / 2, 0, 0), 'wood.dark'); }); }
/** One bound sheaf, lying along X. */
export function sheaf(b: Batch, at: V3, rot: V3, s = 1): void { const R = b.rng, ph = R.next() * 6; b.add(lathe([[0, -0.5], [0.13, -0.5], [0.1, -0.1], [0.085, 0.0], [0.13, 0.25], [0.2, 0.46], [0.13, 0.56], [0, 0.52]].map(([r, y]): [number, number] => [r * s, y * s]), 11, { bevel: 0, crease: 150, shape: (a, t) => 1 + 0.12 * Math.sin(a * 5 + ph) + 0.1 * Math.sin(a * 9 + ph * 3) * t }).rot(0, 0, -Math.PI / 2), 'straw', { at, rot, color: mixc('#d8ab55', '#ecd08c', R.next()), jitter: 0.1 }); b.at(at, rot, () => b.add(ring(0.095 * s, 0.018 * s, 10, 4).rot(0, 0, Math.PI / 2), 'straw', { color: '#a87c34' })); }
/** The crow. The knight has the job, the crow has the crown. */
export function crow(b: Batch, at: V3): void {
  b.at(at, 0.5, () => {
    b.add(lathe([[0, -0.24], [0.05, -0.2], [0.115, -0.04], [0.12, 0.08], [0.075, 0.19], [0, 0.23]], 14, { bevel: 0, crease: 150 }).rot(Math.PI / 2 - 0.5, 0, 0), 'coal', { at: [0, 0.2, 0], color: '#2f3655' }); b.add(box(0.12, 0.02, 0.24, { bevel: 0.006 }), 'coal', { at: [0, 0.07, -0.25], rot: [0.5, 0, 0], color: '#272d4a' }); for (const s of [1, -1]) { b.add(lathe([[0, -0.2], [0.04, -0.14], [0.085, 0.02], [0.05, 0.14], [0, 0.17]], 10, { bevel: 0, crease: 150 }).rot(Math.PI / 2 - 0.42, 0, 0), 'coal', { at: [s * 0.075, 0.2, -0.03], scale: [0.5, 1, 1], color: '#3a4468' }); b.add(tube([[s * 0.04, 0.1, 0.02], [s * 0.045, 0.0, 0.03]], 0.01, { around: 4 }), 'iron'); }
    b.node('crow', [0, 0.36, 0.11], 0, (q) => {
      q.add(lathe([[0, -0.08], [0.06, -0.05], [0.082, 0.01], [0.06, 0.07], [0, 0.09]], 12, { bevel: 0, crease: 150 }), 'coal', { color: '#2f3655' }); q.add(lathe([[0.03, 0], [0.022, 0.06], [0, 0.14]], 8, { bevel: 0 }).rot(Math.PI / 2 + 0.15, 0, 0), 'coal', { at: [0, 0.0, 0.065], color: '#0d0d10' }); for (const s of [1, -1]) q.add(lathe([[0, -0.014], [0.014, 0], [0, 0.014]], 7, { bevel: 0 }), 'enamel', { at: [s * 0.06, 0.02, 0.045], color: '#e8d9a8' });
      q.at([0, 0.062, -0.005], [-0.1, 0, 0.14], () => { q.add(ring(0.062, 0.012, 16, 5), 'gold'); q.add(ring(0.066, 0.009, 16, 4), 'gold', { at: [0, 0.045, 0] }); for (let k = 0; k < 5; k++) { const a = k * 1.2566; q.add(extrude([[-0.034, 0], [0.034, 0], [0, 0.085]], 0.014, { bevel: 0.003 }), 'gold', { at: [Math.sin(a) * 0.066, 0.01, Math.cos(a) * 0.066], rot: a }); q.add(ball(0.013, 6), 'enamel', { at: [Math.sin(a) * 0.068, 0.1, Math.cos(a) * 0.068], color: '#c8484a' }); } });
    }, (o, t) => { const k = Math.floor(t * 0.7), a = Math.sin(k * 12.9898) * 43758.5453, r = a - Math.floor(a), f = Math.min(1, (t * 0.7 - k) * 9); const c = Math.sin((k - 1) * 12.9898) * 43758.5453, r0 = c - Math.floor(c); o.rotation.y = ((r0 + (r - r0) * f) - 0.5) * 2.0; o.rotation.z = ((r0 * 7) % 1 - 0.5) * 0.5 * (1 - f) + ((r * 7) % 1 - 0.5) * 0.5 * f; });
  });
}
