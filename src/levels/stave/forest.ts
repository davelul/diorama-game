/** The old wood: giants with roots like sleeping animals, and everything small that lives off them. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import type { Rng } from '@/core/rng';
import { fbm2, lerp, noise2, smooth } from '@/core/math';
import { definePlants, plant, type Brush, type V3 } from '@/kit/flora';
import { limb } from '@/kit/trees';
import { mask as m, scatter, type Mask, type Spot, type Terrain } from '@/kit/terrain';
import { buildGrass } from '@/kit/grass';
import { BROOK, GIANTS, ROPE, SPRUCES, WATER_Y, churchLocal, ground, lineD, tarnD } from './land';
import { CIRCLE, ELDER, SKULL } from './places';
import { clearOf, waterline } from './bank';

const TAU = Math.PI * 2;
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** 21 u tall, trunk radius 1.1 at scale 1. Trunk does the acting; the crown is there to make shade and shafts. */
function giant(b: Brush): void {
  const leaf = b.col('leaf', '#35593f'), leaf2 = b.col('leaf2', '#6c9458');
  const { s, r, lod } = b, H = r.range(19, 22), r0 = 1.05; s.swayTop = H; s.swayAmt = 0.32; s.rough = 0.92; s.trans = 0; s.flutter = 0;
  const bark = b.col('bark', '#8c7468'), moss: V3 = [0.10, 0.23, 0.07], mossy = (t: number, a: number, hi: number): V3 => { const n = Math.sin(a * 2 + t * 9) * 0.16 + 0.35 * Math.cos(a - 2.4); return mix(bark, moss, smooth(0.42, 0.60, hi + n)); };   // one sleeve of moss with a clear edge, on the shady side
  const path = limb(r, [0, -0.4, 0], [r.range(-0.5, 0.5), H * 0.97, r.range(-0.5, 0.5)], 16, 0.014); s.use({ bark: 'barkOak', size: 2.6 }); s.tint = bark;
  s.tube(path.map((p, i) => (i ? p : p)), (t) => { const y = t * H; return r0 * (Math.pow(1 - t, 0.72) * 0.86 + 0.05) + 0.62 * Math.exp(-y / 0.9); }, { sides: [26, 18, 12][lod], lump: 0.045, rng: r, lobes: 7, lobeAmt: (t) => 0.42 * Math.exp((-t * H) / 1.5) + 0.06, aoFn: (t) => lerp(0.62, 1, smooth(0, 0.06, t)) * lerp(1, 0.55, smooth(0.45, 0.8, t)), tintFn: (t, a) => mossy(t, a, 0.95 * Math.exp((-t * H) / 3.4)) });
  // buttress roots: they climb out of the trunk, lie down, and go looking for water
  const nr = lod ? 9 : 11; for (let i = 0; i < nr; i++) { const a = (i / nr) * TAU + r.range(-0.2, 0.2), L = r.range(1.7, 3.3), w = r.range(0.2, 0.36), tw = r.range(-0.5, 0.5), pts: V3[] = []; const kn = [7, 6, 5][lod]; for (let k = 0; k <= kn; k++) { const t = k / kn, d = 0.55 + t * L, an = a + tw * t * t + Math.sin(t * 6 + i) * 0.06; pts.push([Math.cos(an) * d, 0.95 * Math.exp(-t * 4.2) + 0.1 * Math.sin(t * 9 + i) * (1 - t) - 0.02 - 0.34 * t * t, Math.sin(an) * d]); }
    s.tube(pts, (t) => w * (1.25 - 1.0 * t) + 0.03, { sides: [7, 6, 4][lod], lump: 0.1, rng: r, aoFn: (t, q) => lerp(0.85, 0.6, t) * (0.8 + 0.2 * Math.sin(q)), tintFn: (t, q) => mossy(t * 0.3, q, 0.72 - 0.2 * t) }); }
  // broken stubs and the odd living branch low down
  const at = (y: number): V3 => { const q = Math.min(15.99, Math.max(0, (y + 0.4) / (H * 0.97 + 0.4)) * 16), i = Math.floor(q), f = q - i; return [lerp(path[i][0], path[i + 1][0], f), y, lerp(path[i][2], path[i + 1][2], f)]; }, rad = (y: number): number => r0 * (Math.pow(1 - y / H, 0.72) * 0.86 + 0.05);
  for (let i = 0; i < 13; i++) { const y = r.range(2.8, H * 0.5), a = r.next() * TAU, c = at(y), q = rad(y) * 0.8, L = r.range(0.35, 1.7), d: V3 = [Math.cos(a), r.range(-0.35, 0.12), Math.sin(a)], p0: V3 = [c[0] + d[0] * q, y, c[2] + d[2] * q]; s.tint = mul(bark, 0.85); s.tube(limb(r, p0, [p0[0] + d[0] * L, y + d[1] * L, p0[2] + d[2] * L], 4, 0.12), (t) => lerp(0.085, 0.022, t), { sides: [5, 4, 3][lod], cap: true, tintFn: (t, u) => mossy(t * 0.2, u, 0.3) });
    if (L > 0.8) { s.branch = 0.05; s.phase = i; for (let k = 0; k < 2; k++) { const t = 0.55 + k * 0.4; s.leaf([p0[0] + d[0] * L * t, y + d[1] * L * t - 0.22, p0[2] + d[2] * L * t], norm([d[0], -0.5, d[2]]), 'fringe', 0.85, { n: norm([d[0], 0.6, d[2]]), leaf, sun: leaf2, hang: 0.8, inner: 0.8, flutter: 0.03 }); } s.branch = 0; s.use({ bark: 'barkOak', size: 2.6 }); } }
  // shelf fungi, stepping up the shady side like a little staircase
  s.use(null); s.rough = 0.7; const fa = r.next() * TAU; for (let i = 0; i < 6; i++) { const y = 0.9 + i * 0.42 + r.range(-0.1, 0.1), a = fa + i * 0.34, c = at(y), q = rad(y) + 0.62 * Math.exp(-y / 0.9) * 0.9, k = r.range(0.2, 0.34); s.tint = [0.62, 0.42, 0.24]; s.blob([c[0] + Math.cos(a) * q, y, c[2] + Math.sin(a) * q], [k, k * 0.3, k], { seg: [8, 7, 6][lod], rings: [4, 4, 3][lod], tintFn: (n) => (n[1] < -0.1 ? [0.85, 0.74, 0.55] : mix([0.55, 0.26, 0.1], [0.86, 0.6, 0.34], smooth(0.2, 0.95, 1 - n[1]))) }); }
  // crown: a few broad drooping storeys, the same handwriting as the small spruces: closed enough to make shade, with sky between the storeys for the shafts
  s.trans = 0; s.flutter = 0; s.branch = 0; const n = [9, 7, 6][lod], y0 = H * 0.5; for (let i = 0; i < n; i++) { const t = i / (n - 1), R = lerp(4.3, 1.0, Math.pow(t, 0.95)) * (0.9 + 0.16 * Math.sin(i * 2.3 + H)) * (i === 0 ? 0.78 : 1), c = at(lerp(y0, H * 0.95, Math.pow(t, 0.92))), drop = R * lerp(0.42, 0.95, t); s.tier(r, [c[0], c[1] + drop * 0.35, c[2]], { R, drop, boughs: Math.round(lerp([10, 9, 7][lod], 6, t)), fine: [4, 2, 2][lod], rings: [3, 2, 1][lod], size: [1.15, 1.25, 1.5][lod] * lerp(1, 0.62, t), leaf: mix(leaf, leaf2, 0.12 * t), sun: leaf2, cards: [3, 2, 1][lod], sway: 0.03, lift: 0.14 }); }
  s.phase = 0; s.branch = 0.02; s.crown(r, [{ c: [path[16][0], H * 0.965, path[16][2]], r: [0.36, 1.0, 0.36], flat: 0, lump: 0.1 }], { spray: 'fringe', mass: 'mNeedle', size: 0.6, cells: 2, dense: 0.5, leaf, sun: leaf2, hang: 1, whole: 0 });
}
/** Beard lichen: grey-green veils for the ends of low branches and the eaves of old things. */
function lichen(b: Brush): void { const { s, r } = b; s.use({ spray: 'spruce' }); s.trans = 0.4; s.flutter = 0.04; s.rough = 0.95; for (let i = 0; i < 9; i++) { const x = r.range(-0.35, 0.35), a = r.next() * TAU, l = r.range(0.35, 0.95); s.branch = 0.08; s.phase = i; s.card([x, 0, r.range(-0.08, 0.08)], [r.range(-0.1, 0.1), -1, 0], [Math.cos(a), 0, Math.sin(a)], 0.2, l, { tint: [0.30, 0.40, 0.27], tint1: [0.50, 0.60, 0.42], branch0: 0 }); } }
/** Blueberry heath: knee-high cloud of small leaves, red where the light gets in. */
function blueberry(b: Brush): void { const { s, r, lod } = b; const g = b.col('leaf', '#3f6a44'), g2 = b.col('leaf2', '#79a45c'); s.swayTop = 0.4; s.swayAmt = 0.03; const n = [60, 34, 20][lod]; s.use({ spray: 'clover' }); s.trans = 0.7; s.flutter = 0.02; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n) * 0.55, y = 0.3 * (1 - q * q * 1.8) * r.range(0.6, 1.15), p: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], up = norm([p[0] * 1.4, 1, p[2] * 1.4]); const c = mix(g, g2, r.next()); s.card(p, norm([r.range(-1, 1), 0.35, r.range(-1, 1)]), up, 0.26, 0.28, { tint: mul(c, r.range(0.8, 1.15)), nrm: () => up, aoFn: () => lerp(0.55, 1, y / 0.35) }); } s.use(null); s.trans = 0; for (let i = 0; i < (lod ? 5 : 9); i++) { const a = r.next() * TAU, q = r.range(0.1, 0.45); s.tint = [0.035, 0.05, 0.14]; s.blob([Math.cos(a) * q, 0.3 * (1 - q * q * 1.6) + 0.04, Math.sin(a) * q], [0.032, 0.03, 0.032], { seg: 6, rings: 4 }); } }
/** The old pine: three trunks that leaned on each other until they were one, and a crown in flat clouds, as a pine has when it has seen everything */
function elder(b: Brush): void {
  const { s, r, lod } = b, H = 13, bark = b.col('bark', '#a07862'), red = b.col('bark', '#c98a62'), leaf = b.col('leaf', '#2f6a4c'), leaf2 = b.col('leaf2', '#86c060'); s.swayTop = H; s.swayAmt = 0.2; s.rough = 0.9; s.trans = 0; s.flutter = 0; const moss: V3 = [0.10, 0.25, 0.08], puffs: { c: V3; r: V3; flat: number; lump: number }[] = [];
  const pad = (c: V3, R: number, k = 1): void => { puffs.push({ c, r: [R, R * 0.42 * k, R * 0.92], flat: 0.55, lump: 0.12 }); };
  for (let i = 0; i < 3; i++) { const a = 0.9 + (i / 3) * TAU, X = Math.sin(a), Z = Math.cos(a), h = H * [0.94, 0.8, 0.68][i], tw = 1.5, P = (t: number): V3 => { const q = a + tw * t, d = 0.62 - 0.42 * Math.sin(Math.min(1, t * 1.7) * Math.PI) + 2.7 * Math.pow(Math.max(0, t - 0.5), 1.4) * (1 + 0.5 * i); return [Math.sin(q) * d, h * t - 0.3, Math.cos(q) * d]; };
    s.use({ bark: 'barkOak', size: 2.2 }); s.tint = bark; s.tube(Array.from({ length: 13 }, (_, k) => P(k / 12)), (t) => 0.86 * Math.pow(1 - t, 0.75) + 0.1 + 0.55 * Math.exp((-t * h) / 0.8), { sides: [14, 11, 8][lod], lump: 0.05, rng: r, aoFn: (t) => lerp(0.62, 1, smooth(0, 0.07, t)), tintFn: (t, u) => mix(mix(bark, moss, smooth(0.5, 0.62, 0.95 * Math.exp((-t * h) / 2.6) + Math.sin(u * 2 + t * 9) * 0.14)), red, smooth(0.42, 0.62, t)) });
    for (let k = 0; k < 3; k++) { const t0 = Math.atan2(X, Z) + (k - 1) * 0.55 + 0.25, L = r.range(1.5, 2.6), pts: V3[] = []; for (let q = 0; q <= 5; q++) { const t = q / 5, d = 0.95 + t * L; pts.push([Math.sin(t0 + 0.3 * t) * d, 0.8 * Math.exp(-t * 3.6) - 0.3 * t * t, Math.cos(t0 + 0.3 * t) * d]); } s.tube(pts, (t) => 0.34 * (1 - 0.85 * t) + 0.03, { sides: [7, 6, 4][lod], lump: 0.1, rng: r, tintFn: (t) => mix(bark, moss, smooth(0.2, 0.7, t)) }); }
    const tip = P(1); pad([tip[0], tip[1] + 0.35, tip[2]], 2.3 - 0.25 * i, 1.15);
    for (let k = 0; k < 4; k++) { const t = 0.5 + k * 0.13, p = P(t), q = a + tw * t + (k % 2 ? 1.3 : -1.0) + 0.3 * i, L = r.range(1.7, 2.7) * (1.15 - 0.5 * (t - 0.5)), e: V3 = [p[0] + Math.sin(q) * L, p[1] + 0.35 + 0.1 * L, p[2] + Math.cos(q) * L]; s.use({ bark: 'barkOak', size: 2.2 }); s.tint = red; s.tube([p, [lerp(p[0], e[0], 0.5), p[1] - 0.12, lerp(p[2], e[2], 0.5)], e], (u) => 0.19 * (1 - 0.6 * u), { sides: [6, 5, 4][lod] }); pad([e[0], e[1] + 0.25, e[2]], r.range(1.35, 1.8)); } }
  s.phase = 0; s.branch = 0.02; s.crown(r, puffs, { spray: 'fringe', mass: 'mNeedle', size: [0.62, 0.75, 0.95][lod], cells: [3, 2, 2][lod], dense: [0.6, 0.5, 0.4][lod], leaf, sun: leaf2, hang: 0.35, whole: 0 } as never);
}
definePlants({
  staveElder: { variants: 1, h: 13, shade: [4.2, 0.7], floor: ['needles', 3.2], vary: 0, sink: 0, build: elder },
  staveGiant: { variants: 4, h: 21, shade: [3.6, 0.72], floor: ['needles', 2.8], vary: 0.06, sink: 0, build: giant },
  staveLichen: { variants: 3, h: 0, vary: 0.1, sink: 0, shadow: false, build: lichen },
  staveBlueberry: { variants: 3, h: 0.35, shadow: false, shade: [0.7, 0.35], bend: true, vary: 0.12, build: blueberry },
});

const spot = (x: number, z: number, scale: number, rot: number, r: number, y = ground(x, z)): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });
const shoreD: Mask = (x, z) => tarnD(x, z);

/** ferns in the dragon's teeth, behind his horns and round the small house in the pine */
const teeth = (): Spot[] => { const s = Math.sin(SKULL.yaw), c = Math.cos(SKULL.yaw); return ([[0.75, 0.25, 1.5, 0.8], [-0.7, 0.25, 1.1, 0.75], [0.35, 0.2, 2.5, 0.65], [-0.95, 0.15, 0.1, 0.95], [1.25, 0.1, -0.7, 1.0], [-0.5, 1.75, -1.1, 0.7], [0.35, 1.85, -0.8, 0.6], [0.2, 0.45, -2.1, 0.9], [-0.9, 0.1, -2.0, 1.0]] as const).map(([x, y, z, k], i) => spot(SKULL.x + c * x + s * z, SKULL.z - s * x + c * z, k, i * 2.3, (i * 0.37) % 1, ground(SKULL.x, SKULL.z) + y - 0.05)); };

/** on weak machines: how much of the undergrowth is left, in its plainest shape */
const THIN: Record<string, number> = { cones: 0.4, staveBlueberry: 0.5, fern: 0.6, fernTall: 0.75, mossCushion: 0.5, amanita: 0.7, mushroom: 0.6, twigs: 0.5, sapling: 0.7, cattail: 0.7 };
/** knee high: at medium these are never seen close enough for their better model */
const SMALL = new Set(['cones', 'staveBlueberry', 'fern', 'fernTall', 'mossCushion', 'amanita', 'mushroom', 'twigs']);
export function growForest(engine: Engine, def: LevelDef, T: Terrain, rng: Rng): { group: THREE.Group; tris: number } {
  const g = new THREE.Group(); g.name = 'forest'; const q = engine.quality, k = q.name === 'low' ? 0.5 : q.name === 'medium' ? 0.7 : 1; let tris = 0; const put = (name: string, s: Spot[], o: Parameters<typeof plant>[3] = {}): Spot[] => { if (q.name === 'low') { const f = THIN[name]; if (f) { s = s.filter((_, i) => (i * 0.618034) % 1 < f); o = { ...o, lod: 2 }; } } else if (q.name === 'medium' && SMALL.has(name)) o = { ...o, lod: 2 }; const p = plant(engine, name, s, { terrain: T, ...o }); tris += p.userData.tris ?? 0; g.add(p); return s; };
  const yard: Mask = (x, z) => { const [lx, lz] = churchLocal(x, z); return smooth(6.4, 7.8, Math.max(Math.abs(lx), Math.abs(lz + 1.8) - 3.4)); };
  const wood: Mask = (x, z, h, s, p) => Math.max(smooth(-15, -19, z), smooth(-20, -26, x) * smooth(16, 8, z), smooth(24, 28, x)) * yard(x, z, h, s, p);
  // the giants, and the sized spruces that gameplay knows about. They are the picture, so they get the good brushes as far as the machine allows
  const fine = q.name === 'low' ? 2 : q.name === 'medium' ? 1 : 0;
  const giants = GIANTS.map((t, i) => spot(t.x, t.z, t.r / 1.05, i * 2.399, (i * 0.618) % 1)); put('staveGiant', giants, { lod: fine, variants: 4 });
  const spruces = SPRUCES.map(([x, z, s], i) => spot(x, z, s * 1.02, i * 2.1, (i * 0.618) % 1)); /* nobody comes near these: the second finest will do */ const far = Math.max(1, fine) as 1 | 2; put('spruce', spruces.filter((_, i) => i % 2 === 0), { lod: far, leaf: '#3f5f3e', leaf2: '#78995c' }); put('spruceSlim', spruces.filter((_, i) => i % 2 === 1).map((s) => ({ ...s, scale: s.scale * 0.92 })), { lod: far, leaf: '#3a5a42', leaf2: '#6a9060' });
  put('staveElder', [spot(ELDER.x, ELDER.z, 1, 0.3, 0.5)], { lod: fine }); const big = [...giants, ...spruces, { ...giants[0], x: ELDER.x, z: ELDER.z }];
  const sap = scatter({ def, rng, count: Math.round(34 * k), radius: 1.5, avoid: { road: 1.1, plot: 1.0, collider: 0.4, spots: [{ list: big, r: 1.5 }] }, mask: m.any(wood, m.times(m.all(yard, m.nearEdge(3.2)), 0.35)), tall: 2.6, scale: [0.35, 1.0] }); put('sapling', sap, { leaf: '#4b7044', leaf2: '#86ab62' });
  // understorey: in drifts, never sprinkled
  const shade: Mask = (x, z) => { let s = 0; for (const t of big) { const d = Math.hypot(t.x - x, t.z - z); s = Math.max(s, smooth(4.6, 1.2, d)); } return s; };
  /** the brook runs above the tarn's level, so nothing else keeps the heath out of it; nor may it grow over the dial of the bell */
  const offDial: Mask = (x, z) => (Math.hypot(x - ROPE.x, z - ROPE.z) > 1.75 ? 1 : 0), dryShod: Mask = (x, z) => (lineD(x, z, BROOK) > 1.5 ? 1 : 0) * offDial(x, z, 0, 0, null as never);
  const damp: Mask = (x, z) => smooth(4.2, 1.2, shoreD(x, z, 0, 0, null as never));
  put('fernTall', scatter({ def, rng, count: Math.round(120 * k), radius: 0.55, avoid: { road: 0.55, plot: 0.6, collider: 0.12 }, mask: m.all(offDial, m.any(m.times(shade, 0.95), m.times(m.all(yard, m.nearEdge(3.5)), 0.6))), cluster: { freq: 0.18, amount: 0.9 }, tall: 1.0, scale: [0.7, 1.15], slope: 1.3 }), { leaf: '#3f6f42', leaf2: '#7dad5a' });
  put('fern', scatter({ def, rng, count: Math.round(260 * k), radius: 0.42, avoid: { road: 0.3, plot: 0.35, collider: 0.06 }, mask: m.all(offDial, m.any(shade, m.times(damp, 0.6), m.times(m.patches(0.19, 0.32, 0.08, 6), 0.7))), cluster: { freq: 0.2, amount: 0.88, seed: 2 }, scale: [0.75, 1.35], slope: 1.3 }).concat(teeth()), { leaf: '#3f6c40', leaf2: '#7aaa58' });
  put('staveBlueberry', scatter({ def, rng, count: Math.round(175 * k), radius: 0.42, avoid: { road: 0.4, plot: 0.4, collider: 0.1 }, mask: m.all(m.not(damp), dryShod, yard, m.patches(0.08, 0.36, 0.05, 33)), cluster: { freq: 0.17, amount: 0.85, seed: 5 }, scale: [0.75, 1.35], slope: 1.1 }));
  // fern and rush along the brook, both banks, in clumps with gaps; where the road or a plot comes near there is only moss
  const bank = waterline(0.34).filter((p) => p.z > -13 && fbm2(p.s * 0.55 + p.side * 7, 3.1, 2) > -0.10), wetFoot: Spot[] = [], rush: Spot[] = []; for (const p of bank) { if (rng.chance(0.34 * k)) { const o = rng.range(0.3, 0.75), x = p.x + p.nx * o, z = p.z + p.nz * o; if (clearOf(x, z, 0.25)) wetFoot.push(spot(x, z, rng.range(0.55, 0.95), rng.next() * TAU, rng.next())); } if (rng.chance(0.30 * k)) { const o = rng.range(-0.12, 0.16), x = p.x + p.nx * o, z = p.z + p.nz * o; if (clearOf(x, z, 0.2)) rush.push(spot(x, z, rng.range(0.34, 0.56), rng.next() * TAU, rng.next())); } }
  put('fern', wetFoot, { leaf: '#3f6c40', leaf2: '#86b65e' }); put('cattail', rush);
  // the open moss is not a green on a golf course: cushions, cones, twigs, all of it outside the roads and off the plots
  const open: Mask = (x, z) => T.weight('moss', x, z) * (1 - 0.7 * T.weight('grass', x, z));
  const bare = { def, rng, avoid: { road: 0.35, plot: 0.45, collider: 0.1 }, mask: m.all(offDial, open), slope: 1.2 } as const;
  put('mossCushion', scatter({ ...bare, count: Math.round(110 * k), radius: 0.34, cluster: { freq: 0.3, amount: 0.85, seed: 8 }, scale: [0.35, 0.8] }), { leaf: '#577f45', leaf2: '#8aa85a' });
  put('cones', scatter({ ...bare, count: Math.round(46 * k), radius: 0.45, cluster: { freq: 0.35, amount: 0.8, seed: 4 }, scale: [0.8, 1.2] }), { lod: 2 }); put('twigs', scatter({ ...bare, count: Math.round(40 * k), radius: 0.7, scale: [0.7, 1.2] }));
  const cush = scatter({ def, rng, count: Math.round(90 * k), radius: 0.3, avoid: { road: 0.12, plot: 0.2, collider: -0.1 }, mask: shade, cluster: { freq: 0.2, amount: 0.9, seed: 3 }, scale: [0.45, 1.0], slope: 1.6 }); put('mossCushion', cush, { leaf: '#4f8044', leaf2: '#86b45a' });
  // red dots: amanitas in fairy arcs at the foot of the spruces, where the eye wants them
  const am: Spot[] = []; const arcs: [number, number, number, number, number][] = [[-20.9, 6.6, 1.2, 0.2, 5], [-13.9, -14.3, 1.1, 2.2, 4], [-10.7, -18.6, 1.0, 1.0, 3], [24.6, 13.0, 1.1, 2.6, 5], [-10.9, 16.9, 1.5, 5.6, 7], [-6.4, 21.6, 0.8, 1.2, 4], [-25.6, -9.6, 0.9, 0.0, 4], [27.4, -10.2, 1.0, 2.0, 3]];
  for (const [x, z, R, a0, n] of arcs) for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 3.4, px = x + Math.cos(a) * R * rng.range(0.8, 1.2), pz = z + Math.sin(a) * R * rng.range(0.8, 1.2); am.push(spot(px, pz, rng.range(0.6, 1.15), rng.next() * TAU, rng.next())); } put('amanita', am.filter((p) => p.z > 0), { lod: 1, variants: 2 }); put('amanita', am.filter((p) => p.z <= 0), { lod: 2, variants: 1 });
  put('mushroom', scatter({ def, rng, count: Math.round(30 * k), radius: 0.8, avoid: { road: 0.25, plot: 0.4 }, mask: shade, scale: [0.7, 1.3] }), { lod: 2 });
  put('cones', scatter({ def, rng, count: Math.round(36 * k), radius: 0.5, avoid: { road: 0.1, plot: 0.2 }, mask: shade, scale: [0.8, 1.3] }), { lod: 1 }); put('twigs', scatter({ def, rng, count: Math.round(56 * k), radius: 0.7, avoid: { road: 0.05, plot: 0.2 }, mask: m.any(shade, m.patches(0.2, 0.25, 0.1, 12)), scale: [0.8, 1.5] }));
  // tarn: lilies in two rafts, sedge and cattail at the bank
  const onWater = (n: number, cx: number, cz: number, R: number, r: number): Spot[] => { const o: Spot[] = []; for (let i = 0; i < n * 9 && o.length < n; i++) { const a = rng.next() * TAU, d = Math.sqrt(rng.next()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.8; if (tarnD(x, z) > -0.45 || o.some((p) => Math.hypot(p.x - x, p.z - z) < r)) continue; o.push(spot(x, z, rng.range(0.42, 0.66), rng.next() * TAU, rng.next(), WATER_Y + 0.03)); } return o; };
  put('lilyPads', [...onWater(8, 4.6, 6.2, 2.0, 0.75), ...onWater(4, 13.9, 2.4, 1.2, 0.7), ...onWater(2, 12.6, 7.6, 0.9, 0.8)], { lod: 0, terrain: undefined, leaf: '#2c5f3e', leaf2: '#5a9450' }); put('waterLily', [...onWater(3, 4.8, 6.0, 1.7, 0.9), ...onWater(1, 13.8, 2.6, 0.8, 0.9)], { lod: 0, terrain: undefined, leaf: '#2c5f3e', leaf2: '#5a9450' });
  put('cattail', scatter({ def, rng, count: Math.round(20 * k), radius: 0.4, avoid: { road: 0.9, plot: 0.5, edge: 0.3 }, water: [-0.35, 0.22], slope: 2, mask: (x, z) => smooth(4.5, 2.5, Math.hypot(x - 13.8, z - 9.0)) + smooth(3.2, 1.6, Math.hypot(x - 1.4, z - 2.2)) + smooth(3, 1.4, Math.hypot(x - 10.4, z - 22)), scale: [0.62, 1.0] }));
  // grasses: moss is the carpet; grass gathers where light reaches the ground
  // it stands exactly on the painted lawn, so a tuft is never a light speck on dark moss
  const sun: Mask = (x, z, h, s, p) => Math.max(Math.min(1, 1.5 * T.weight('grass', x, z)), 0.5 * T.weight('moss', x, z) * smooth(0.36, 0.6, noise2(x * 0.8 + 4, z * 0.8 + 9)) /* clover in the moss: short and thin */) * (1 - 0.85 * shade(x, z, h, s, p));
  const lawn = buildGrass(engine, def, { kind: 'meadow', density: 0.74 * k, height: 0.8, on: [], mask: m.all((x, z) => smooth(1.05, 1.35, Math.hypot(x - ROPE.x, z - ROPE.z - 0.1)) * smooth(1.3, 1.9, Math.hypot(x - CIRCLE.x, z - CIRCLE.z)) /* the signs in the ring of stones lie on a lawn */, m.any(sun, m.times(m.all(damp, m.shore(0.05, 1.2)), 0.8))), tip: '#6f9e59', dry: '#8dac6a', head: '#a3bb7c', dryness: 0.12, road: 0.05, plot: 0.05, flowers: { colors: ['#fffaf0', '#fffaf0', '#c9dcff'], amount: 0.36 } }); g.add(lawn.group);
  const sedge = buildGrass(engine, def, { kind: 'reeds', density: 0.8 * k, height: 0.5, on: [], mask: (x, z, _h, _s, p) => smooth(-0.3, -0.05, p.water) * smooth(0.36, 0.1, p.water) * smooth(-0.1, 0.25, fbm2(x * 0.34, z * 0.34, 3) + 0.08), root: '#4a7040', tip: '#94bb66', dry: '#c0b878', slope: 2 }); g.add(sedge.group);
  tris += lawn.tris + sedge.tris; return { group: g, tris };
}
export { giant };
