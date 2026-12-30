/** The gardens. West is hot, east is cool, lemon goes where it likes; the kelp stands along the back, and at night all of it turns itself on. */
import * as THREE from 'three';
import type { ArtContext } from '../types';
import { patchMaterial, type Patch } from '@/render/patch';
import { along, scatter, type Terrain } from '@/kit/terrain';
import { definePlants, plant, type PlantOpts } from '@/kit/flora';
import { limb } from '@/kit/trees';
import { Batch, ball } from '@/kit';
import { rocks } from '@/kit/rocks';
import { buildGrass } from '@/kit/grass';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { MOUNDS, height } from './land';

type Spots = ReturnType<typeof scatter>; type V = [number, number, number];
const mul = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k], mixV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

definePlants({
  /** a real sea fan: every branch is there, all in one plane, set across the current */
  aqFan: { variants: 3, h: 1.4, underwater: true, vary: 0.12, sink: 0.03, shade: [0.4, 0.4], build({ s, r, lod, col }) {
    const c = col('flower', '#e8265e') as V, t = col('flower2', '#ff9a6a') as V; s.swayTop = 1.5; s.swayAmt = 0.14; s.use(null); s.rough = 0.7; s.trans = 0.25; s.flutter = 0; s.branch = 0; const D = [7, 6, 5][lod], sides = lod === 0 ? 4 : 3;
    for (let f = 0; f < (lod === 2 ? 1 : 2); f++) { const yaw = f * r.range(0.5, 1.1), cx = Math.cos(yaw), cz = Math.sin(yaw), ox = f * 0.2, H = f ? 0.95 : 1.4, cup = r.range(-0.25, 0.25); s.phase = f * 2; const P = (x: number, y: number): V => { const b = (x * x + y * y * 0.2) * cup; return [ox + x * cx - b * cz, y - 0.05, x * cz + b * cx]; };
      const go = (x: number, y: number, a: number, L: number, w: number, d: number): void => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; if (Math.hypot(x2 / 0.72, (y2 - H * 0.52) / (H * 0.52)) > 1 && d < D - 1) return; const k0 = 1 - d / D, k1 = 1 - (d - 1) / D; s.tube([P(x, y), P((x + x2) / 2 + r.range(-0.012, 0.012), (y + y2) / 2), P(x2, y2)], (u) => lerp(w, w * 0.8, u), { sides, tintFn: (u) => mixV(mul(c, 0.8), t, Math.pow(lerp(k0, k1, u), 1.6)), aoFn: (u) => lerp(0.5, 1, lerp(k0, k1, u)) }); if (d <= 1) return; const m = d > D - 2 ? 3 : 2; for (let i = 0; i < m; i++) go(x2, y2, a + (m === 3 ? (i - 1) * 0.55 : i ? 0.34 : -0.34) * r.range(0.7, 1.3) + (Math.PI / 2 - a) * 0.05, L * r.range(0.80, 0.98), w * 0.78, d - 1); };
      go(0, 0, Math.PI / 2, 0.22 * H, 0.036, D); } } },
  /** whips and candelabra: the tall thin things */
  aqWhip: { variants: 3, h: 2, underwater: true, vary: 0.12, sink: 0.03, shade: [0.35, 0.4], build({ s, r, lod, col }) {
    const c = col('flower', '#c050d8') as V, t = col('flower2', '#ffc8f0') as V; s.swayTop = 2; s.swayAmt = 0.3; s.use(null); s.rough = 0.65; s.trans = 0.3; s.flutter = 0; for (let i = 0; i < [11, 9, 6][lod]; i++) { const a = i * 2.39996, q = 0.07 + 0.05 * Math.sqrt(i), h = r.range(1.1, 2.05), e: V = [Math.cos(a) * q * 3.2, h, Math.sin(a) * q * 3.2]; s.phase = i; s.branch = 0.05; s.tube(limb(r, [Math.cos(a) * q, -0.05, Math.sin(a) * q], e, [7, 6, 4][lod], 0.09), (u) => lerp(0.036, 0.022, u) * (1 + 0.22 * Math.sin(u * 60)), { sides: [6, 5, 4][lod], cap: true, tintFn: (u) => mixV(mul(c, 0.75), t, u * u), aoFn: (u) => lerp(0.45, 1, u) }); } } },
  /** feather dusters: a tube each, and a crown that is all rays */
  aqPlume: { variants: 3, h: 0.9, underwater: true, vary: 0.14, sink: 0.03, shade: [0.3, 0.35], build({ s, r, lod, col }) {
    const c = col('flower', '#ff5a4a') as V, t = col('flower2', '#fff2d8') as V, k = col('bark', '#e8c8a8') as V; s.swayTop = 1; s.swayAmt = 0.1; for (let i = 0; i < [7, 6, 4][lod]; i++) { const a = i * 2.39996, q = 0.12 * Math.sqrt(i + 0.3), h = r.range(0.22, 0.58), p: V = [Math.cos(a) * q, -0.05, Math.sin(a) * q], e: V = [Math.cos(a) * q * 1.7, h, Math.sin(a) * q * 1.7]; s.phase = a; s.branch = 0.03; s.use(null); s.rough = 0.85; s.trans = 0; s.tint = k; s.tube(limb(r, p, e, 4, 0.06), () => 0.035, { sides: [7, 6, 4][lod], aoFn: (u) => lerp(0.4, 0.95, u) }); s.rough = 0.5; s.trans = 0.9; const n = [36, 24, 14][lod], R0 = r.range(0.24, 0.36); for (let j = 0; j < n; j++) { const b = (j / n) * 6.2832, inn = j % 2, R = R0 * (inn ? 0.72 : 1), d: V = [Math.cos(b), 0, Math.sin(b)], w = R0 * 0.075; let i0 = -1, i1 = -1; for (let m = 0; m <= 3; m++) { const u = m / 3, rr = R * (0.10 + 0.9 * Math.pow(u, 0.8)), y = e[1] + R0 * ((inn ? 1.15 : 0.72) * Math.pow(u, 1.5) + 0.05), ww = w * (0.5 + u) * (u > 0.9 ? 0.35 : 1); const tc = mixV(c, t, m === 2 ? 0.95 : m === 0 ? 0.0 : 0.12); const x0 = e[0] + d[0] * rr, z0 = e[2] + d[2] * rr; const v0 = s.v(x0 - d[2] * ww, y, z0 + d[0] * ww, d[0] * -0.5, 0.86, d[2] * -0.5, 0, 0, lerp(0.6, 1, u), tc), v1 = s.v(x0 + d[2] * ww, y, z0 - d[0] * ww, d[0] * -0.5, 0.86, d[2] * -0.5, 0, 0, lerp(0.6, 1, u), tc); if (m) { s.tri(i0, v0, i1); s.tri(i1, v0, v1); s.tri(i0, i1, v0); s.tri(i1, v1, v0); } i0 = v0; i1 = v1; } } } } },
});

/** light that comes out of the coral itself: strongest at the tips, travelling through a colony in slow waves. By day they only fluoresce, which is why the red is still red down here */
const glow = (col: string, k: number): Patch => ({ key: 'biolum', uniforms: { uBio: { value: new THREE.Color(col).multiplyScalar(k) } }, fragPars: 'uniform vec3 uBio;', fragEmissive: /* glsl */`float n_ = smoothstep(0.35, 0.95, uNight); totalEmissiveRadiance += vFc.rgb*vFc.rgb*(0.30*(1.0 - n_)*(0.4 + 0.6*vFc.a)); if (n_ > 0.0) { float w_ = 0.62 + 0.38*sin(vWPos.x*0.9 + vWPos.z*1.3 + vWPos.y*2.0 - uTime*0.8); float tip = smoothstep(0.55, 1.0, vFc.a); totalEmissiveRadiance += (uBio*(0.10 + 0.90*tip*tip) + vFc.rgb*length(uBio)*0.22)*w_*n_; }` });
function alight(g: THREE.Object3D, p: Patch): void { const seen = new Map<THREE.Material, THREE.Material>(); g.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const s = q.material as THREE.MeshStandardMaterial; let c = seen.get(s); if (!c) { const ud = s.userData; s.userData = {}; const n = s.clone(); s.userData = ud; n.userData = { ...s.userData }; patchMaterial(n, ...(s.userData.patches as Patch[]), p); n.onBeforeRender = s.onBeforeRender; seen.set(s, (c = n)); } q.material = c; }); }

type Kind = { name: string; o: PlantOpts; bio: [string, number]; r: number /* room at scale 1 */; s: [number, number] };
const KINDS = {
  stagHot: { name: 'staghorn', o: { flower: '#ff6f3c', flower2: '#fff0d0' }, bio: ['#ff5a2a', 1.3], r: 0.5, s: [1.5, 2.9] },
  stagRose: { name: 'staghorn', o: { flower: '#f0487a', flower2: '#ffe4ea', seed: 'r' }, bio: ['#ff3a7a', 1.3], r: 0.5, s: [1.3, 2.4] },
  stagBlue: { name: 'staghorn', o: { flower: '#2f8fd0', flower2: '#e6fbff', seed: 'b' }, bio: ['#28a8ff', 1.6], r: 0.5, s: [1.4, 2.6] },
  finger: { name: 'fingerCoral', o: { flower: '#ff5f7c', flower2: '#ffe0dc' }, bio: ['#ff4a8a', 1.1], r: 0.42, s: [1.4, 2.5] },
  fingerVio: { name: 'fingerCoral', o: { flower: '#8a5ad8', flower2: '#f0e0ff', seed: 'v' }, bio: ['#8a5aff', 1.4], r: 0.42, s: [1.4, 2.4] },
  brain: { name: 'brainCoral', o: { flower: '#ffca80', flower2: '#e8806a' }, bio: ['#ffb03a', 0.4], r: 0.6, s: [1.3, 2.3] },
  brainMint: { name: 'brainCoral', o: { flower: '#7fe0b8', flower2: '#3f7a9a', seed: 'm' }, bio: ['#3affb0', 0.5], r: 0.6, s: [1.2, 2.2] },
  table: { name: 'tableCoral', o: { flower: '#7f62cc', flower2: '#f0dcff' }, bio: ['#8a5aff', 1.0], r: 0.9, s: [1.1, 2.0] },
  tablePink: { name: 'tableCoral', o: { flower: '#e86a8a', flower2: '#ffe8e0', seed: 'p' }, bio: ['#ff5a8a', 0.8], r: 0.9, s: [1.0, 1.8] },
  tube: { name: 'tubeSponge', o: { flower: '#ffd21e', flower2: '#fff3a8' }, bio: ['#ffe23a', 0.5], r: 0.4, s: [1.5, 3.0] },
  fan: { name: 'aqFan', o: { flower: '#d81f5a', flower2: '#ff8a5a' }, bio: ['#ff2a7a', 0.8], r: 0.5, s: [1.5, 2.8] },
  fanVio: { name: 'aqFan', o: { flower: '#8f3fc8', flower2: '#ff9ad8', seed: 'v' }, bio: ['#c04aff', 0.9], r: 0.5, s: [1.5, 2.7] },
  whip: { name: 'aqWhip', o: { flower: '#ff7a2a', flower2: '#ffe08a' }, bio: ['#ff8a2a', 0.8], r: 0.35, s: [1.1, 1.9] },
  whipVio: { name: 'aqWhip', o: { flower: '#5a6ae0', flower2: '#d8f0ff', seed: 'v' }, bio: ['#4a7aff', 1.1], r: 0.35, s: [1.1, 1.9] },
  plume: { name: 'aqPlume', o: { flower: '#f0305a', flower2: '#ffc4a8' }, bio: ['#ff6a4a', 0.8], r: 0.3, s: [1.3, 2.2] },
  plumeLem: { name: 'aqPlume', o: { flower: '#ffa800', flower2: '#fff08a', seed: 'l' }, bio: ['#ffd84a', 0.8], r: 0.3, s: [1.3, 2.2] },
  nem: { name: 'anemone', o: { flower: '#d8e08a', flower2: '#b88aff', bark: '#6a4a8a', seed: 'b' }, bio: ['#8a8aff', 1.0], r: 0.35, s: [1.1, 2.0] },
} satisfies Record<string, Kind>;
type K = keyof typeof KINDS;
const CAST = new Set<K>(['stagHot', 'stagBlue', 'stagRose', 'table', 'tablePink', 'tube', 'fan', 'fanVio']);
/** crown, shoulder, foot — for each palette */
const PAL: [K[], K[], K[]][] = [
  [['stagHot', 'fan', 'stagRose', 'tablePink'], ['fan', 'finger', 'brain', 'whip', 'stagHot', 'tube'], ['finger', 'plume', 'nem', 'brain', 'stagRose']],
  [['table', 'stagBlue', 'fanVio'], ['fanVio', 'fingerVio', 'brainMint', 'whipVio', 'tube', 'stagBlue'], ['fingerVio', 'plumeLem', 'nem', 'brainMint', 'finger']],
  [['tube', 'stagBlue', 'fan'], ['tube', 'fanVio', 'brainMint', 'fingerVio', 'whip'], ['plumeLem', 'nem', 'finger', 'brain']],
];
/** three small meadows of eelgrass, olive like the kelp; green is not a colour we have much of */
const MEADOWS: [number, number, number][] = [[-25.5, 8.2, 2.6], [27, 11.5, 2.6], [-13, -21.5, 2.4], [7.5, -22.5, 2.6], [-24.5, 21.5, 2.2]];
const drift = (x: number, z: number, s: number): number => smooth(0.38, 0.62, noise2(x * 0.22 + s, z * 0.22 - s));

export function buildReef(ctx: ArtContext, land: Terrain): { group: THREE.Group; homes: THREE.Vector3[]; dispose(): void } {
  const { def, engine } = ctx, group = new THREE.Group(); group.name = 'reef'; const R = ctx.rng.fork('reef'), q = engine.quality.name, kQ = q === 'low' ? 0.55 : q === 'medium' ? 0.85 : 1; const bin: { dispose(): void }[] = [], homes: THREE.Vector3[] = [];
  const LET = [[4.6, 4.9, 3.2], [-7.6, 3.4, 2.9], [14.6, 0.6, 2.9], [-24.2, -10.6, 3.2], [10.4, -7.4, 3.0], [24.0, 20.0, 2.8]] as const;   // the big anemones, and who may not grow on top of them
  const f = land.field, room = (x: number, z: number, r: number): boolean => LET.every(([ax, az, s]) => Math.hypot(ax - x, az - z) > s * 0.36 + r) && f.road(x, z) > r && f.plot(x, z) > r && Math.abs(x) < 29.3 - r * 0.5 && Math.abs(z) < 25.3 - r * 0.5;
  const beds = new Map<K, Spots>(), spot = (x: number, z: number, scale: number, y = height(x, z)): Spots[number] => { const e = 0.15, nx = -(height(x + e, z) - height(x - e, z)) / (2 * e), nz = -(height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(nx, 1, nz); return { x, y, z, rot: R.range(0, 6.283), scale, nx: nx / l, ny: 1 / l, nz: nz / l, r: R.next() }; };
  const put = (k: K, s: Spots[number]): void => { let b = beds.get(k); if (!b) beds.set(k, (b = [])); b.push(s); };

  // ---- reef heads: rock first, then one tall thing off centre, shoulders, and a skirt that runs out into the sand
  const big: Spots = [], small: Spots = [];
  for (const [cx, cz, r, h, pal] of MOUNDS) {
    const [crown, shoulder, foot] = PAL[pal], near = cz > 8 ? 0.62 : 1;
    for (let i = 0; i < Math.round(3 + r * 1.6); i++) { const a = i * 2.4 + R.range(-0.4, 0.4), d = r * (i ? R.range(0.35, 0.85) : 0.1), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (room(x, z, 0.35)) big.push({ ...spot(x, z, R.range(0.62, 1.0) * (0.45 + h * 0.5) * (i ? 0.8 : 1.15)), y: height(x, z) - 0.12 }); }
    for (let i = 0; i < Math.round(4 + r * 4); i++) { const a = R.range(0, 6.283), d = r * R.range(0.8, 1.7), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (room(x, z, 0.2)) small.push(spot(x, z, R.range(0.2, 0.55))); }
    const taken: [number, number, number][] = []; const grow = (list: K[], n: number, d0: number, d1: number, size: number, top: number): void => { let i = R.int(0, 9); for (let m = 0; m < n; m++) for (let t = 0; t < 14; t++) { const k = list[i % list.length], K0 = KINDS[k], s = lerp(K0.s[0], K0.s[1], R.next()) * size * near, a = R.range(0, 6.283), d = r * Math.sqrt(R.range(d0 * d0, d1 * d1)), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, rr = K0.r * s; if (!room(x, z, 0.25 + rr * 0.35) || taken.some((q2) => Math.hypot(q2[0] - x, q2[1] - z) < (q2[2] + rr) * 0.66)) continue; taken.push([x, z, rr]); put(k, spot(x, z, s, height(x, z) + top * h * clamp01(1 - d / (r * 1.05)) - 0.04)); if (R.chance(0.62)) i++; break; } };
    grow(crown, Math.max(1, Math.round(r * 0.9)), 0, 0.45, 1.0 + 0.12 * r, 0.42); grow(shoulder, Math.round(r * 4.2 * kQ), 0.35, 1.0, 0.86, 0.36); grow(foot, Math.round(r * 6.5 * kQ), 0.85, 1.75, 0.66, 0);
    land.shade(cx, cz, r * 1.2, 0.35); land.paint(pal === 1 ? 'pebbles' : 'gravel', cx, cz, r * 1.75);
  }
  const rk = (n: 'boulders' | 'boulder', s: Spots, tint: string, seed: string): void => { group.add(rocks(engine, n, s, { tex: 'coral', tint, terrain: land, wild: 0.3, wear: 0.5, seed, variants: 2, castShadow: n === 'boulders' })); }; rk('boulders', big.filter((_, i) => i % 3), '#dfb4be', 'a'); rk('boulders', big.filter((_, i) => i % 3 === 0), '#c3b2da', 'b'); rk('boulder', small, '#eccdb8', 'c');

  // ---- strays between the heads, thin on purpose
  const sow = (seed: string, count: number, radius: number, w: (x: number, z: number) => number, scale: [number, number], o: { road?: number; plot?: number; tall?: number; edge?: number; cluster?: number } = {}): Spots => scatter({ def, rng: R.fork(seed), count: Math.round(count * kQ), radius, avoid: { road: o.road ?? 0.25, plot: o.plot ?? 0.2, collider: 0.2, edge: o.edge ?? 0.7 }, mask: w, cluster: { freq: 0.16, amount: o.cluster ?? 0.8, seed: seed.length * 3.1 }, scale, tall: o.tall });
  const warm = (x: number): number => smooth(4, -8, x);
  for (const [k, n] of [['finger', 22], ['plume', 15], ['stagHot', 10], ['stagRose', 8], ['brain', 7], ['nem', 6]] as [K, number][]) for (const s of sow(k, n, 1.3, (x, z) => warm(x) * drift(x, z, k.length), [0.8, 1.7])) put(k, s); for (const [k, n] of [['fingerVio', 22], ['plumeLem', 15], ['stagBlue', 10], ['brainMint', 7], ['nem', 12], ['finger', 8]] as [K, number][]) for (const s of sow(k, n, 1.3, (x, z) => (1 - warm(x)) * drift(x, z, k.length), [0.8, 1.7])) put(k, s);
  for (const [k, s] of beds) { const d: Kind = KINDS[k], g = plant(engine, d.name, s, { terrain: land, vary: 0.12, variants: 2, castShadow: CAST.has(k), ...d.o }); alight(g, glow(d.bio[0], d.bio[1])); group.add(g); }

  // ---- kelp: a wood along the back, thinning down the sides
  const kelp = sow('kelp', 64, 1.1, (x, z) => { const back = smooth(-16, -21, z) * smooth(8.4, 11, Math.abs(x)) * (x < 0 && z > -21.6 ? 0 : 1), side = smooth(24.5, 28, Math.abs(x)) * smooth(7, -8, z) * 0.55 * (x < 0 ? smooth(2, -3, z) : 1); return clamp01(back + side); }, [1.15, 2.2], { road: 1.3, plot: 1.0, tall: 9, edge: 0.9, cluster: 0.5 });
  const kg = plant(engine, 'kelp', kelp, { leaf: '#6f7a24', leaf2: '#d0a83a', terrain: land, variants: 3 }); alight(kg, glow('#2fd0a0', 0.05)); group.add(kg);

  // ---- anemones: the big ones are let
  const let_: Spots = []; for (const [x, z, s] of LET) { let_.push(spot(x, z, s)); homes.push(new THREE.Vector3(x, height(x, z), z)); } const ng = plant(engine, 'anemone', let_, { flower: '#9ae0b0', flower2: '#ff6ab8', bark: '#8a3a6a', lod: 0, variants: 2, castShadow: false, terrain: land }); alight(ng, glow('#5affc0', 0.75)); group.add(ng);
  // ---- small change
  const small2 = (n: string, s: Spots, o: PlantOpts): void => { group.add(plant(engine, n, s, { terrain: land, variants: 2, castShadow: false, ...o })); };
  small2('starfish', sow('star', 26, 0.4, () => 0.6, [1.3, 2.8], { road: 0.1, cluster: 0 }), { flower: '#ff6a3a', flower2: '#ffd08a' }); small2('shell', sow('shell', 60, 0.3, () => 0.6, [1.0, 2.2], { road: 0.3, cluster: 0.4 }), { flower: '#fff0e4', flower2: '#f0a898' }); small2('urchin', sow('urchin', 22, 0.5, () => 0.5, [1.0, 1.7]), { flower: '#2a1444', flower2: '#9a5ac0' });
  // two rows of round gravel, coral red, set by hand; and a string of pearls round every building plot
  const kb = new Batch({ seed: 'kerb', ground: null, ao: 0, castShadow: false }); const km = (x: number, z: number, k: number, y = 0.03): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) + y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R.range(-0.3, 0.3), R.range(0, 6), R.range(-0.3, 0.3))), new THREE.Vector3(k, k * 0.85, k * R.range(0.8, 1)));
  const row = [...along(def, R.fork('kerb2'), { every: 0.40, off: [0.04, 0.12], jitter: 0.12, scale: [1, 1.35] }), ...along(def, R.fork('kerb3'), { every: 0.95, off: [0.22, 0.42], jitter: 0.9, scale: [0.6, 1.0] })], A = row.filter((_, i2) => i2 % 4 > 0), B2 = row.filter((_, i2) => i2 % 4 === 0);
  kb.instanced(A.map((p) => km(p.x, p.z, p.scale)), (b) => { b.add(ball(0.2, q === 'low' ? 6 : 8, 0.72), 'lacquer', { color: '#ff5c48' }); }); kb.instanced(B2.map((p) => km(p.x, p.z, p.scale)), (b) => { b.add(ball(0.2, q === 'low' ? 6 : 8, 0.72), 'lacquer', { color: '#ff8a6a' }); });
  const rings: THREE.Matrix4[] = []; for (const p of def.plots) if (p.kind === 'std') for (let i2 = 0; i2 < 30; i2++) { const a = (i2 / 30) * 6.2832, x = p.x + Math.sin(a) * 1.68, z = p.z + Math.cos(a) * 1.68; rings.push(km(x, z, i2 % 5 ? 0.5 : 0.85)); } kb.instanced(rings, (b) => { b.add(ball(0.2, q === 'low' ? 6 : 8, 0.95), 'lacquer', { color: '#fff4ea' }); }); const kbt = kb.build(); group.add(kbt.group); bin.push(kbt);
  const grass = buildGrass(engine, def, { kind: 'seagrass', on: [], mask: (x: number, z: number) => MEADOWS.reduce((v, [mx, mz, r]) => Math.max(v, smooth(r, r * 0.35, Math.hypot(x - mx, z - mz) + 1.4 * (noise2(x * 0.7, z * 0.7) - 0.5))), 0), density: 1.5, height: 0.8, root: '#3a4a24', tip: '#a8b84a', dry: '#e0c060', dryness: 0.4, road: 0.6, plot: 0.5 }); group.add(grass.group); bin.push(grass);

  // ---- what the corals throw on the sand when they are on
  for (const [x, y, z, c, i, r] of [[-20.6, 2.6, -8.6, '#ff4a8a', 26, 11], [-24.0, 2.2, 1, '#ff7a3a', 20, 9], [22.6, 2.4, -2.6, '#3a9cff', 26, 11], [13, 2.6, -8, '#a45aff', 24, 10], [3.6, 2.8, 4.4, '#46ffc0', 16, 8], [-6.4, 2.2, 3.4, '#ff5a9a', 16, 8], [24, 4, -20, '#30e0a8', 22, 11]] as const) engine.lights.add({ x, y: height(x, z) + y, z, color: c, intensity: i, radius: r, night: 1, priority: 2 });
  return { group, homes, dispose() { for (const x of bin) x.dispose(); } };
}
