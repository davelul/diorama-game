/** The old wood: giants with roots like sleeping animals, and everything small that lives off them. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import type { Rng } from '@/core/rng';
import { fbm2, lerp, smooth } from '@/core/math';
import { definePlants, plant, type Brush, type V3 } from '@/kit/flora';
import { limb } from '@/kit/trees';
import { mask as m, scatter, type Mask, type Spot, type Terrain } from '@/kit/terrain';
import { buildGrass } from '@/kit/grass';
import { GIANTS, SPRUCES, WATER_Y, churchLocal, ground, tarnD } from './land';

const TAU = Math.PI * 2;
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** 21 u tall, trunk radius 1.1 at scale 1. Trunk does the acting; the crown is there to make shade and shafts. */
function giant(b: Brush): void {
  const { s, r, lod } = b, H = r.range(19, 22), r0 = 1.05; s.swayTop = H; s.swayAmt = 0.32; s.rough = 0.92; s.trans = 0; s.flutter = 0;
  const bark = b.col('bark', '#8f7c70'), moss: V3 = [0.13, 0.19, 0.05], mossy = (t: number, a: number, hi: number): V3 => { const n = Math.sin(a * 2 + t * 21) * 0.18 + Math.sin(a * 5 - t * 33) * 0.14 + 0.35 * Math.cos(a - 2.4); return mix(mul(bark, 0.9 + 0.2 * Math.sin(a * 3 + t * 9)), moss, smooth(0.28, 0.72, hi + n)); };
  const path = limb(r, [0, -0.4, 0], [r.range(-0.5, 0.5), H * 0.97, r.range(-0.5, 0.5)], 16, 0.014); s.use({ bark: 'barkOak', size: 1.7 }); s.tint = bark;
  s.tube(path.map((p, i) => (i ? p : p)), (t) => { const y = t * H; return r0 * (Math.pow(1 - t, 0.72) * 0.86 + 0.05) + 0.62 * Math.exp(-y / 0.9); }, { sides: [30, 22, 14][lod], lump: 0.045, rng: r, lobes: 7, lobeAmt: (t) => 0.42 * Math.exp((-t * H) / 1.5) + 0.06, aoFn: (t) => lerp(0.62, 1, smooth(0, 0.06, t)) * lerp(1, 0.55, smooth(0.45, 0.8, t)), tintFn: (t, a) => mossy(t, a, 0.95 * Math.exp((-t * H) / 3.4)) });
  // buttress roots: they climb out of the trunk, lie down, and go looking for water
  const nr = lod ? 9 : 11; for (let i = 0; i < nr; i++) { const a = (i / nr) * TAU + r.range(-0.2, 0.2), L = r.range(1.7, 3.3), w = r.range(0.2, 0.36), tw = r.range(-0.5, 0.5), pts: V3[] = []; for (let k = 0; k <= 7; k++) { const t = k / 7, d = 0.55 + t * L, an = a + tw * t * t + Math.sin(t * 6 + i) * 0.06; pts.push([Math.cos(an) * d, 0.95 * Math.exp(-t * 4.2) + 0.1 * Math.sin(t * 9 + i) * (1 - t) - 0.02 - 0.34 * t * t, Math.sin(an) * d]); }
    s.tube(pts, (t) => w * (1.25 - 1.0 * t) + 0.03, { sides: lod > 1 ? 5 : 8, lump: 0.1, rng: r, aoFn: (t, q) => lerp(0.85, 0.6, t) * (0.8 + 0.2 * Math.sin(q)), tintFn: (t, q) => mossy(t * 0.3, q, 0.72 - 0.2 * t) }); }
  // broken stubs and the odd living branch low down
  const at = (y: number): V3 => { const q = Math.min(15.99, Math.max(0, (y + 0.4) / (H * 0.97 + 0.4)) * 16), i = Math.floor(q), f = q - i; return [lerp(path[i][0], path[i + 1][0], f), y, lerp(path[i][2], path[i + 1][2], f)]; }, rad = (y: number): number => r0 * (Math.pow(1 - y / H, 0.72) * 0.86 + 0.05);
  for (let i = 0; i < 13; i++) { const y = r.range(2.8, H * 0.5), a = r.next() * TAU, c = at(y), q = rad(y) * 0.8, L = r.range(0.35, 1.7), d: V3 = [Math.cos(a), r.range(-0.35, 0.12), Math.sin(a)], p0: V3 = [c[0] + d[0] * q, y, c[2] + d[2] * q]; s.tint = mul(bark, 0.85); s.tube(limb(r, p0, [p0[0] + d[0] * L, y + d[1] * L, p0[2] + d[2] * L], 4, 0.12), (t) => lerp(0.085, 0.022, t), { sides: 5, cap: true, tintFn: (t, u) => mossy(t * 0.2, u, 0.3) });
    if (L > 0.8) { s.use({ spray: 'spruce' }); s.trans = 0.2; s.flutter = 0.03; s.branch = 0.05; s.phase = i; for (let k = 0; k < 3; k++) { const t = 0.4 + k * 0.28; s.card([p0[0] + d[0] * L * t, y + d[1] * L * t, p0[2] + d[2] * L * t], [r.range(-0.15, 0.15), -1, r.range(-0.15, 0.15)], [d[2], 0, -d[0]], 0.3, r.range(0.5, 0.95), { tint: [0.24, 0.29, 0.17], tint1: [0.34, 0.4, 0.25] }); } s.trans = 0; s.flutter = 0; s.branch = 0; s.use({ bark: 'barkOak', size: 1.7 }); } }
  // shelf fungi, stepping up the shady side like a little staircase
  s.use(null); s.rough = 0.7; const fa = r.next() * TAU; for (let i = 0; i < 6; i++) { const y = 0.9 + i * 0.42 + r.range(-0.1, 0.1), a = fa + i * 0.34, c = at(y), q = rad(y) + 0.62 * Math.exp(-y / 0.9) * 0.9, k = r.range(0.2, 0.34); s.tint = [0.62, 0.42, 0.24]; s.blob([c[0] + Math.cos(a) * q, y, c[2] + Math.sin(a) * q], [k, k * 0.3, k], { seg: 9, rings: 5, tintFn: (n) => (n[1] < -0.1 ? [0.85, 0.74, 0.55] : mix([0.55, 0.26, 0.1], [0.86, 0.6, 0.34], smooth(0.2, 0.95, 1 - n[1]))) }); }
  // crown: drooping boughs, dense enough to block the sun, ragged enough to let some through
  const leaf = b.col('leaf', '#3f5a34'), leaf2 = b.col('leaf2', '#7d9a50'), rows = lod ? 13 : 17; const y0 = H * 0.49;
  for (let i = 0; i < rows; i++) { const t = i / (rows - 1), y = lerp(y0, H * 0.96, Math.pow(t, 0.92)), n = Math.round(lerp(7, 4, t)), R = lerp(4.2, 0.7, Math.pow(t, 1.1)) * (0.86 + 0.24 * Math.sin(i * 2.3)) * (i === 0 ? 0.72 : 1), c = at(y);
    for (let k = 0; k < n; k++) { const a = i * 1.37 + (k / n) * TAU + r.range(-0.3, 0.3), L = R * r.range(0.72, 1.14), ca = Math.cos(a), sa = Math.sin(a), rise = lerp(-0.12, 0.5, t), droop = L * lerp(0.42, 0.05, t); s.phase = i * 0.9 + k * 2; s.branch = 0.03 * L; const P = (u: number): V3 => [c[0] + ca * L * u, y + rise * L * u - droop * u * u, c[2] + sa * L * u];
      s.use({ bark: 'barkOak', size: 1.7 }); s.tint = mul(bark, 0.6); s.trans = 0; s.flutter = 0; s.tube([P(0), P(0.35), P(0.7), P(0.95)], (u) => lerp(0.1, 0.02, u) * (1 - 0.5 * t) + 0.012, { sides: 4, branchFn: (u) => u }); s.use({ spray: 'spruce' }); s.trans = 0.4; s.flutter = 0.02; s.rough = 0.68; const lum = r.range(0.76, 1.15) * lerp(0.85, 1.15, t);
      const nrm = (v: V3): V3 => norm([(v[0] - c[0]) / R * 0.7, 0.7, (v[2] - c[2]) / R * 0.7]), ao = (v: V3): number => lerp(0.3, 1, smooth(0.15, 0.95, Math.hypot(v[0] - c[0], v[2] - c[2]) / R)); const cards = lod ? 6 : 8;
      for (let q = 0; q < cards; q++) { const u = lerp(0.24, 0.93, q / (cards - 1)), sd = q === cards - 1 ? 0 : q % 2 ? 1 : -1, p = P(u), fx = ca + sd * -sa * 0.95, fz = sa + sd * ca * 0.95, l = (0.62 + 0.42 * (1 - u)) * lerp(1.7, 0.85, t); s.card(p, norm([fx, rise * 0.4 - 0.32, fz]), norm([ca * 0.1, 1, sa * 0.1]), l * 0.92, l * 1.15, { segs: lod > 1 ? 1 : 2, fold: 0.45, bend: 0.5, nrm, aoFn: ao, tint: mul(leaf, lum * 0.85), tint1: mul(leaf2, lum) }); } } }
  s.use({ spray: 'spruce' }); s.branch = 0.02; for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, c = path[16]; s.card([c[0], H * 0.92, c[2]], norm([Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2]), [Math.cos(a), 0.2, Math.sin(a)], 0.6, H * 0.1, { tint: leaf2, nrm: () => norm([Math.cos(a), 0.9, Math.sin(a)]) }); }
}
/** Beard lichen: grey-green veils for the ends of low branches and the eaves of old things. */
function lichen(b: Brush): void { const { s, r } = b; s.use({ spray: 'spruce' }); s.trans = 0.4; s.flutter = 0.04; s.rough = 0.95; for (let i = 0; i < 9; i++) { const x = r.range(-0.35, 0.35), a = r.next() * TAU, l = r.range(0.35, 0.95); s.branch = 0.08; s.phase = i; s.card([x, 0, r.range(-0.08, 0.08)], [r.range(-0.1, 0.1), -1, 0], [Math.cos(a), 0, Math.sin(a)], 0.2, l, { tint: [0.3, 0.36, 0.22], tint1: [0.46, 0.52, 0.34], branch0: 0 }); } }
/** Blueberry heath: knee-high cloud of small leaves, red where the light gets in. */
function blueberry(b: Brush): void { const { s, r, lod } = b; const g = b.col('leaf', '#56703a'), g2 = b.col('leaf2', '#93a24e'); s.swayTop = 0.4; s.swayAmt = 0.03; const n = [60, 34, 20][lod]; s.use({ spray: 'clover' }); s.trans = 0.7; s.flutter = 0.02; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n) * 0.55, y = 0.3 * (1 - q * q * 1.8) * r.range(0.6, 1.15), p: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], up = norm([p[0] * 1.4, 1, p[2] * 1.4]); const c = r.next() < 0.16 ? [0.42, 0.12, 0.05] as V3 : mix(g, g2, r.next()); s.card(p, norm([r.range(-1, 1), 0.35, r.range(-1, 1)]), up, 0.26, 0.28, { tint: mul(c, r.range(0.8, 1.15)), nrm: () => up, aoFn: () => lerp(0.55, 1, y / 0.35) }); } s.use(null); s.trans = 0; for (let i = 0; i < (lod ? 5 : 9); i++) { const a = r.next() * TAU, q = r.range(0.1, 0.45); s.tint = [0.035, 0.05, 0.14]; s.blob([Math.cos(a) * q, 0.3 * (1 - q * q * 1.6) + 0.04, Math.sin(a) * q], [0.032, 0.03, 0.032], { seg: 6, rings: 4 }); } }
definePlants({
  staveGiant: { variants: 4, h: 21, shade: [3.6, 0.72], floor: ['needles', 4.2], vary: 0.06, sink: 0, build: giant },
  staveLichen: { variants: 3, h: 0, vary: 0.1, sink: 0, shadow: false, build: lichen },
  staveBlueberry: { variants: 3, h: 0.35, shadow: false, shade: [0.7, 0.35], bend: true, vary: 0.12, build: blueberry },
});

const spot = (x: number, z: number, scale: number, rot: number, r: number, y = ground(x, z)): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
const shoreD: Mask = (x, z) => tarnD(x, z);

export function growForest(engine: Engine, def: LevelDef, T: Terrain, rng: Rng): { group: THREE.Group; tris: number } {
  const g = new THREE.Group(); g.name = 'forest'; const q = engine.quality, k = q.name === 'low' ? 0.5 : q.name === 'medium' ? 0.8 : 1; let tris = 0; const put = (name: string, s: Spot[], o: Parameters<typeof plant>[3] = {}): Spot[] => { const p = plant(engine, name, s, { terrain: T, ...o }); tris += p.userData.tris ?? 0; g.add(p); return s; };
  const yard: Mask = (x, z) => { const [lx, lz] = churchLocal(x, z); return smooth(6.4, 7.8, Math.max(Math.abs(lx), Math.abs(lz + 1.8) - 3.4)); };
  const wood: Mask = (x, z, h, s, p) => Math.max(smooth(-15, -19, z), smooth(-20, -26, x) * smooth(16, 8, z), smooth(24, 28, x)) * yard(x, z, h, s, p);
  // the giants, and the sized spruces that gameplay knows about
  const giants = GIANTS.map((t, i) => spot(t.x, t.z, t.r / 1.05, i * 2.399, (i * 0.618) % 1)); put('staveGiant', giants, { lod: q.name === 'low' ? 2 : 1, moss: 0.35, variants: 4 });
  const spruces = SPRUCES.map(([x, z, s], i) => spot(x, z, s * 1.02, i * 2.1, (i * 0.618) % 1)); put('spruce', spruces.filter((_, i) => i % 2 === 0), { lod: q.name === 'low' ? 2 : 1, leaf: '#456238', leaf2: '#86a355' }); put('spruceSlim', spruces.filter((_, i) => i % 2 === 1).map((s) => ({ ...s, scale: s.scale * 0.92 })), { lod: q.name === 'low' ? 2 : 1, leaf: '#3f5c3a', leaf2: '#789a55' });
  const big = [...giants, ...spruces];
  const sap = scatter({ def, rng, count: Math.round(34 * k), radius: 1.5, avoid: { road: 1.1, plot: 1.0, collider: 0.4, spots: [{ list: big, r: 1.5 }] }, mask: m.any(wood, m.times(m.all(yard, m.nearEdge(3.2)), 0.35)), tall: 2.6, scale: [0.35, 1.0] }); put('sapling', sap, { leaf: '#54733c', leaf2: '#9ab55e' });
  // understorey: in drifts, never sprinkled
  const shade: Mask = (x, z) => { let s = 0; for (const t of big) { const d = Math.hypot(t.x - x, t.z - z); s = Math.max(s, smooth(4.6, 1.2, d)); } return s; };
  const damp: Mask = (x, z) => smooth(4.2, 1.2, shoreD(x, z, 0, 0, null as never));
  put('fernTall', scatter({ def, rng, count: Math.round(120 * k), radius: 0.55, avoid: { road: 0.55, plot: 0.6, collider: 0.12 }, mask: m.any(m.times(shade, 0.95), m.times(m.all(yard, m.nearEdge(3.5)), 0.6)), cluster: { freq: 0.22, amount: 0.75 }, tall: 1.0, scale: [0.55, 1.05], slope: 1.3 }), { leaf: '#4a6e34', leaf2: '#7fa04c' });
  put('fern', scatter({ def, rng, count: Math.round(260 * k), radius: 0.42, avoid: { road: 0.3, plot: 0.35, collider: 0.06 }, mask: m.any(shade, m.times(damp, 0.6), m.times(m.patches(0.19, 0.32, 0.08, 6), 0.7)), cluster: { freq: 0.26, amount: 0.7, seed: 2 }, scale: [0.6, 1.2], slope: 1.3 }), { leaf: '#486b32', leaf2: '#7c9c48' });
  put('staveBlueberry', scatter({ def, rng, count: Math.round(210 * k), radius: 0.42, avoid: { road: 0.4, plot: 0.4, collider: 0.1 }, mask: m.all(m.not(damp), yard, m.patches(0.08, 0.36, 0.05, 33)), cluster: { freq: 0.2, amount: 0.6, seed: 5 }, scale: [0.6, 1.25], slope: 1.1 }));
  const cush = scatter({ def, rng, count: Math.round(90 * k), radius: 0.3, avoid: { road: 0.12, plot: 0.2, collider: -0.1 }, mask: shade, cluster: { freq: 0.3, amount: 0.8, seed: 3 }, scale: [0.28, 0.7], slope: 1.6 }); put('mossCushion', cush, { leaf: '#66772f', leaf2: '#7f8f3c' });
  // red dots: amanitas in fairy arcs at the foot of the spruces, where the eye wants them
  const am: Spot[] = []; const arcs: [number, number, number, number, number][] = [[-20.9, 6.6, 1.2, 0.2, 5], [-13.9, -14.3, 1.1, 2.2, 4], [-10.7, -18.6, 1.0, 1.0, 3], [24.6, 13.0, 1.1, 2.6, 5], [-10.7, 16.3, 0.85, 5.6, 6], [-6.4, 21.6, 0.8, 1.2, 4], [-25.6, -9.6, 0.9, 0.0, 4], [27.4, -10.2, 1.0, 2.0, 3]];
  for (const [x, z, R, a0, n] of arcs) for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 3.4, px = x + Math.cos(a) * R * rng.range(0.8, 1.2), pz = z + Math.sin(a) * R * rng.range(0.8, 1.2); am.push(spot(px, pz, rng.range(0.6, 1.15), rng.next() * TAU, rng.next())); } put('amanita', am.filter((p) => p.z > 0), { lod: 1, variants: 2 }); put('amanita', am.filter((p) => p.z <= 0), { lod: 2, variants: 1 });
  put('mushroom', scatter({ def, rng, count: Math.round(30 * k), radius: 0.8, avoid: { road: 0.25, plot: 0.4 }, mask: shade, scale: [0.7, 1.3] }), { lod: 2 });
  put('cones', scatter({ def, rng, count: Math.round(36 * k), radius: 0.5, avoid: { road: 0.1, plot: 0.2 }, mask: shade, scale: [0.8, 1.3] }), { lod: 1 }); put('twigs', scatter({ def, rng, count: Math.round(56 * k), radius: 0.7, avoid: { road: 0.05, plot: 0.2 }, mask: m.any(shade, m.patches(0.2, 0.25, 0.1, 12)), scale: [0.8, 1.5] }));
  // tarn: lilies in two rafts, sedge and cattail at the bank
  const onWater = (n: number, cx: number, cz: number, R: number, r: number): Spot[] => { const o: Spot[] = []; for (let i = 0; i < n * 9 && o.length < n; i++) { const a = rng.next() * TAU, d = Math.sqrt(rng.next()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.8; if (tarnD(x, z) > -0.45 || o.some((p) => Math.hypot(p.x - x, p.z - z) < r)) continue; o.push(spot(x, z, rng.range(0.42, 0.66), rng.next() * TAU, rng.next(), WATER_Y + 0.03)); } return o; };
  put('lilyPads', [...onWater(8, 4.6, 6.2, 2.0, 0.75), ...onWater(4, 13.9, 2.4, 1.2, 0.7), ...onWater(2, 12.6, 7.6, 0.9, 0.8)], { lod: 0, terrain: undefined, leaf: '#26472c', leaf2: '#3f6a38' }); put('waterLily', [...onWater(3, 4.8, 6.0, 1.7, 0.9), ...onWater(1, 13.8, 2.6, 0.8, 0.9)], { lod: 0, terrain: undefined, leaf: '#26472c', leaf2: '#3f6a38' });
  put('cattail', scatter({ def, rng, count: Math.round(20 * k), radius: 0.4, avoid: { road: 0.9, plot: 0.5, edge: 0.3 }, water: [-0.35, 0.22], slope: 2, mask: (x, z) => smooth(4.5, 2.5, Math.hypot(x - 13.8, z - 9.0)) + smooth(3.2, 1.6, Math.hypot(x - 1.4, z - 2.2)) + smooth(3, 1.4, Math.hypot(x - 10.4, z - 22)), scale: [0.62, 1.0] }));
  // grasses: moss is the carpet; grass gathers where light reaches the ground
  const sun: Mask = (x, z, h, s, p) => m.patches(0.07, 0.46, 0.12, 21)(x, z, h, s, p) * (1 - 0.85 * shade(x, z, h, s, p));
  const lawn = buildGrass(engine, def, { kind: 'lawn', density: 0.85 * k, height: 0.9, on: [], mask: m.any(sun, m.times(m.all(damp, m.shore(0.05, 1.2)), 0.8)), root: '#4f7a3c', tip: '#8fbe68', dry: '#b4cc78', dryness: 0.12, road: 0.05, plot: 0.05, flowers: { colors: ['#fffaf0', '#fffaf0', '#c9dcff'], amount: 0.9 } }); g.add(lawn.group);
  const sedge = buildGrass(engine, def, { kind: 'reeds', density: 0.8 * k, height: 0.5, on: [], mask: (x, z, _h, _s, p) => smooth(-0.3, -0.05, p.water) * smooth(0.36, 0.1, p.water) * smooth(-0.1, 0.25, fbm2(x * 0.34, z * 0.34, 3) + 0.08), root: '#4a7040', tip: '#94bb66', dry: '#c0b878', slope: 2 }); g.add(sedge.group);
  tris += lawn.tris + sedge.tris; return { group: g, tris };
}
export { giant };
