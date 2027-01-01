/** Rune — what he writes, happens. A small man under a very large hat, a cloak the colour of the hour before midnight with the stars already in it, and a staff that is a brush: a drop of light ink always hangs from it. */
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, LOD, M, ball, lathe, link, lock, loft, plate, rod, sheet, tube, type P3, type PartOpts, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { hand, head, limb, props, ribbon, shoe } from './parts';
import { NO_BOW, type Dims, type FigInput, type HeroFigure, type HeroSpec, type Perf, type WeaponDef } from './figure';
import { ring, track, type Pose } from './pose';

const D: Dims = { hipY: 0.480, hipW: 0.070, legU: 0.195, legL: 0.195, ankleY: 0.075, waistY: 0.535, neckY: 0.850, shoulderY: 0.782, shoulderW: 0.122, armU: 0.172, armL: 0.182, eyeY: 0.228, topY: 0.540 };
/** the staff lies along +Z with the brush in front and the feather behind */
const W: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, 0, 0], fore: [0, 0, 0.210], root: [0, 0, 0.46], tip: [0, 0, 0.640] };
/** what an outfit may change */
const C = { main: '#2b3a86', second: '#1e2450', lining: '#7d5fe6', metal: '#e4eaf6', hair: '#413e86', hairD: '#26235a', hairL: '#8577dc' };
const DUSK = '#5546b8', SKIN = '#ffe6d2', INK = '#a877ff', BOOT = '#5b3f3a';
const FACE: FaceStyle = {
  eye: { x: 0.097, w: 0.055, h: 0.050, inner: -0.004, outer: -0.002, peak: 0.05, square: 2.5, lash: 0.0135, wing: [0.013, 0.004], crease: 0.012, colour: '#26224f' },
  iris: { w: 0.040, h: 0.052, top: '#4a2aa8', mid: '#8d5cf2', low: '#e6b8ff', ring: '#2a1a66', pupil: '#1e1450' },
  brow: { y: 0.098, w: 0.041, t: 0.0110, arch: 0.013, colour: '#30305f' }, mouth: { y: -0.110, w: 0.036, line: '#8f4a4c' },
  skin: { base: SKIN, shade: '#dcae9e', line: '#c48f7e', blush: '#f2917e' },
  marks(g, s) { // a full stop and a comma under the left eye, and a thumb of ink on the other cheek
    const ink = '#4b36a8'; g.fillStyle = ink; g.beginPath(); g.ellipse(0.146, -0.060, 0.0085, 0.0085, 0, 0, 7); g.fill(); brush(g, (t) => [0.153 - 0.014 * t * t, -0.062 - 0.026 * t], (t) => 0.0085 * (1 - t), ink, 10);
    g.globalAlpha = 0.85; brush(g, (t) => [-0.176 + 0.050 * t, -0.046 - 0.026 * t], (t) => 0.017 * Math.sin(Math.PI * (0.18 + 0.66 * t)), ink, 14); brush(g, (t) => [-0.166 + 0.034 * t, -0.070 - 0.016 * t], (t) => 0.008 * Math.sin(Math.PI * (0.1 + 0.8 * t)), ink, 10); g.globalAlpha = 1;
    brush(g, (t) => [0.003 + 0.004 * t, -0.052 - 0.013 * t], (t) => 0.0048 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
const V3 = THREE.Vector3, L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
// the cloak falls to his boots, in deep folds; its corners are cut round
const CAPE = (u: number, v: number, o: THREE.Vector3): void => { const a = (u - 0.5) * 2, w = Math.abs(a), ang = a * lerp(2.50, 1.95, Math.pow(v, 0.6)), tip = 1 - 0.13 * Math.pow(w, 3), r = lerp(0.108, 0.335, Math.pow(v, 0.60)) + 0.019 * Math.cos(a * 18.85) * smooth(0.20, 1, v); o.set(Math.sin(ang) * r * 1.08, D.neckY - 0.034 - v * 0.670 * tip - 0.012 * w, -Math.cos(ang) * r - 0.004); };
const cp = (u: number, v: number): P3 => { const o = new V3(); CAPE(u, v, o); return [o.x, o.y, o.z]; }, COL = [0.07, 0.36, 0.64, 0.93];
// the hat: brim and cone share one tilt; the point goes up, falls over behind him and turns up again
const HAT = new THREE.Matrix4().compose(new V3(0, 0.392, -0.012), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.26, 0, 0.07, 'YXZ')), new V3(1, 1, 1)), hatP = (x: number, y: number, z: number): P3 => { const p = new V3(x, y, z).applyMatrix4(HAT); return [p.x, p.y, p.z]; };
const TIP: P3[] = [[0.004, 0.270, -0.030], [0.060, 0.400, -0.140], [0.150, 0.390, -0.290]];
const CHAINS: ChainDef[] = [
  { name: 'tip', parent: 'head', pts: TIP.map((p) => L(hatP(...p))), hz: 2.3, damp: 0.24, lag: 0.028, max: 0.70, hang: 0.10 },
  ...COL.map((u, i): ChainDef => ({ name: 'cape' + 'ABCD'[i], parent: 'chest', pts: [cp(u, 0), cp(u, 0.36), cp(u, 0.68), cp(u, 1)], hz: 1.45, damp: 0.42, lag: 0.066, max: 1.05, hang: 0.25, wave: 0.032, soft: 0.86 })),
  { name: 'scarf', parent: 'chest', pts: [[-0.070, 0.842, -0.090], [-0.120, 0.760, -0.200], [-0.150, 0.640, -0.275], [-0.165, 0.500, -0.315]], hz: 1.5, damp: 0.30, lag: 0.075, max: 1.2, hang: 0.25, wave: 0.050, soft: 0.88 },
  { name: 'band', parent: 'head', pts: [L(hatP(-0.262, 0.035, -0.060)), L(hatP(-0.350, 0.000, -0.170)), L(hatP(-0.390, -0.075, -0.290))], hz: 1.8, damp: 0.26, lag: 0.050, max: 1.0, hang: 0.25, wave: 0.040 },
];
const cr = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** the colour of his hair: midnight under the hat, violet where it comes out into the light. No band of light on it: the brim stands between it and the sun */
const HC = [C.hairD, C.hair, C.hairL].map((c) => new THREE.Color(c)), hc = new THREE.Color();
const dusky = (v: number): THREE.Color => hc.copy(HC[0]).lerp(HC[1], smooth(0.05, 0.55, v)).lerp(HC[2], smooth(0.62, 1.0, v));
/** the same builder, leaving out what nobody can see */
const only = (b: FigureBuilder, keep: NonNullable<PartOpts['keep']>): FigureBuilder => { const c = Object.create(b) as FigureBuilder; c.add = (g, o) => { b.add(g, { ...o, keep }); return c; }; return c; };
const star = (r: number, k = 0.36): [number, number][] => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU, q = i % 2 ? r * k : r * (i % 4 ? 0.8 : 1); return [Math.sin(a) * q, Math.cos(a) * q]; });

function build(b: FigureBuilder, d: Dims): void {
  const far = LOD.k > 2, silver = { mat: M.steel, color: C.metal } as const;
  head(only(b, (p) => (p.z > 0.05 || (p.y < 0.24 && p.z > -0.11) || p.y < 0.12) && p.y < 0.46), d, { skin: SKIN, cheek: 0.224, neck: 0.048 });
  // ---- hair: it has not been combed since the last chapter
  const MID = L([0, d.eyeY + 0.03, -0.010]), strand = (pts: P3[], w: number, o: { root?: number; belly?: number; steps?: number; v1?: number } = {}): void => { b.add(lock(pts.map(L), { w, th: 0.44, root: o.root ?? 0.72, belly: o.belly ?? 0.44, from: MID, seg: 6, steps: o.steps ?? 6 }), { bone: 'head', abs: true, mat: M.hair, color: (_p, _u, v) => dusky(v * (o.v1 ?? 1)), ao: 'head', aoMul: 0.5, keep: (p, n) => n.x * p.x + n.y * (p.y - MID[1]) + n.z * p.z > -0.05 || Math.hypot(p.x, p.y - MID[1], p.z) > 0.285 }); };
  // over the brow: short, and every end goes its own way
  strand([[0.010, 0.480, 0.150], [-0.030, 0.430, 0.236], [-0.072, 0.382, 0.266], [-0.122, 0.340, 0.268]], 0.060); strand([[-0.070, 0.480, 0.130], [-0.136, 0.420, 0.200], [-0.190, 0.350, 0.200], [-0.252, 0.282, 0.170]], 0.066);
  strand([[0.046, 0.480, 0.150], [0.040, 0.428, 0.240], [0.020, 0.378, 0.278], [-0.026, 0.330, 0.290]], 0.046); strand([[0.080, 0.480, 0.130], [0.118, 0.424, 0.216], [0.132, 0.370, 0.240], [0.176, 0.326, 0.234]], 0.054); strand([[0.110, 0.470, 0.110], [0.190, 0.400, 0.146], [0.236, 0.320, 0.140], [0.292, 0.256, 0.122]], 0.056);
  for (const s of [1, -1]) {
    strand([[s * 0.160, 0.460, 0.080], [s * 0.240, 0.350, 0.104], [s * 0.262, 0.220, 0.096], [s * 0.246, s > 0 ? 0.110 : 0.080, 0.110]], 0.054); strand([[s * 0.190, 0.420, 0.030], [s * 0.256, 0.290, 0.040], [s * 0.274, 0.140, 0.040], [s * 0.262, s > 0 ? -0.010 : 0.030, 0.066]], 0.060, { root: 0.9 });
    strand([[s * 0.160, 0.410, -0.120], [s * 0.232, 0.260, -0.142], [s * 0.250, 0.110, -0.144], [s * 0.270, s > 0 ? -0.040 : 0.000, -0.150]], 0.078, { root: 0.9 });
    strand([[s * 0.180, 0.420, -0.050], [s * 0.268, 0.280, -0.060], [s * 0.296, 0.130, -0.060], [s * 0.362, 0.020, -0.040]], 0.074, { root: 0.9 }); strand([[s * 0.110, 0.400, -0.180], [s * 0.180, 0.250, -0.212], [s * 0.196, 0.100, -0.214], [s * 0.262, -0.030, -0.250]], 0.084, { root: 0.9 });
  }
  strand([[0, 0.400, -0.210], [0, 0.240, -0.250], [0.012, 0.080, -0.242], [-0.024, -0.066, -0.280]], 0.088, { root: 0.9 });
  b.add(loft([{ y: 0.100, w: 0.120, f: 0.03, b: 0.110, z: -0.085 }, { y: 0.150, w: 0.216, f: 0.07, b: 0.190, z: -0.045 }, { y: 0.260, w: 0.250, f: 0.120, b: 0.228, z: -0.020 }, { y: 0.400, w: 0.252, f: 0.170, b: 0.232, z: -0.010 }], { seg: 12, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: C.hairD, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.06, uv: () => [0.9, -1] });
  // ---- the hat. A brim as wide as his shoulders, turned up on the left and low behind; silver stars along its edge, violet underneath
  const BR: [number, number][] = [[0.352, 0.024], [0.386, 0.004], [0.408, 0.078], [0.412, 0.010], [0.440, -0.078], [0.424, -0.050], [0.408, -0.022], [0.376, 0.000]];
  const brim = (up: number) => (u: number, v: number, o: THREE.Vector3): void => { const q = (u - Math.floor(u)) * 8, i = Math.floor(q), t = q - i, at = (k: number): number => cr(BR[(i + 7) % 8][k], BR[i % 8][k], BR[(i + 1) % 8][k], BR[(i + 2) % 8][k], t), a = u * TAU + 0.06, r = lerp(0.226, at(0), v), y = at(1); o.set(Math.sin(a) * r, y * v * v + 0.006 + 0.018 * v + up + 0.006 * Math.sin(a * 5 + 1) * v * v, Math.cos(a) * r).applyMatrix4(HAT); };
  b.add(sheet(brim(0.006), 20, 3, { single: true, thick: 0 }), { bone: 'head', mat: M.felt, color: (_p, _u, v) => (v > 0.9 ? '#3f51ac' : C.main), ao: 'head', aoMul: 0.5, pat: 'stars', pal: 'white', uv: (_p, u, v) => [u * 15, 1.25 + v * 1.7] });
  b.add(sheet(brim(-0.006), 20, 2, { single: true, thick: 0, flip: true }), { bone: 'head', mat: M.felt, color: C.lining, ao: 'head', aoMul: 0.5 });
  const edge = brim(0); b.add(tube(Array.from({ length: 21 }, (_, i): P3 => { const q = new V3(); edge(i / 20, 1, q); return [q.x, q.y, q.z]; }), 0.0095, 4, 20), { bone: 'head', mat: M.thread, color: C.metal, ao: '', along: 3, ink: 0.6, fine: true });
  const spine = new THREE.CatmullRomCurve3([new V3(0, 0.024, 0), new V3(0, 0.130, -0.006), ...TIP.map((p) => new V3(...p)), new V3(0.196, 0.452, -0.368)], false, 'centripetal'), CR = [0.256, 0.206, 0.138, 0.092, 0.056, 0.003], cP = new V3(), cT = new V3(), cS = new V3(), cB = new V3();
  const cone = (u: number, v: number, o: THREE.Vector3): void => { v = clamp01(v); const q = Math.min(4.9999, v * 5), i = Math.floor(q), t = q - i, r = cr(CR[Math.max(0, i - 1)], CR[i], CR[i + 1], CR[Math.min(5, i + 2)], t) * (1 + 0.050 * Math.sin(v * 44) * smooth(0.28, 0.40, v) * (1 - smooth(0.80, 0.95, v))), a = (u + 0.5) * TAU; spine.getPoint(v, cP); spine.getTangent(v, cT); cT.lerp(cB.set(0, 1, 0), 1 - smooth(0, 0.30, v)).normalize(); cS.set(1, 0, 0).addScaledVector(cT, -cT.x).normalize(); cB.crossVectors(cS, cT); o.copy(cP).addScaledVector(cS, Math.sin(a) * r).addScaledVector(cB, Math.cos(a) * r).applyMatrix4(HAT); };
  b.add(sheet(cone, 14, 13, { single: true, thick: 0, flip: true }), { bone: 'head', abs: true, at: [0, d.neckY, 0], mat: M.felt, color: (_p, _u, v) => (v > 0.72 ? '#4a4fb4' : C.main), ao: 'head', aoMul: 0.4, pat: 'stars', pal: 'white', uv: (_p, u, v) => [u * 5, 7 + v * 6.5], skin: (_u, v): Skin => { const k = link('tip', 2, clamp01((v - 0.42) / 0.46)); return ['head', 'head', 0, k[0], k[1], k[2], smooth(0.36, 0.52, v)]; } });
  // a band in his colour between two threads of silver, its end flying; a silver star holds it
  const bandP = (v: number, up: number) => (u: number): P3 => { const a = u * TAU, r = lerp(0.228, 0.256, v) + up; return hatP(Math.sin(a) * r, 0.094 - v * 0.060, Math.cos(a) * r - 0.003); };
  b.add(sheet((u, v, o) => { o.set(...bandP(v, 0.006)(u)); }, 16, 1, { single: true, thick: 0.02 }), { bone: 'head', mat: M.cloth, tint: true, ao: '' }); for (const v of [0, 1]) b.add(tube(Array.from({ length: 15 }, (_, i) => bandP(v, 0.014)(i / 14)), 0.0075, 4, 14), { bone: 'head', ...silver, ao: '', fine: true });
  ribbon(b, 'band', 2, CHAINS.find((c) => c.name === 'band')!.pts, (t) => 0.030 + 0.022 * t, { mat: M.cloth, tint: true, color: '#efe6ee', ao: '', side: [0.1, 1, 0.1], cut: 0.24, nv: 5 });
  b.add(plate(star(0.056), 0.014, 0.004), { bone: 'head', at: hatP(0.136, 0.080, 0.214) as [number, number, number], rot: [-0.32, 0.56, 0.1], ...silver, ao: '' });
  // ---- a tunic nearly black; the row of runes at its hem is awake
  const leg = (p: THREE.Vector3): Skin => (p.y > 0.50 ? ['chest', 'hips', 1 - smooth(0.50, 0.58, p.y)] : ['hips', p.x > 0 ? 'legUL' : 'legUR', smooth(0.48, 0.34, p.y) * 0.55 * clamp01(Math.abs(p.x) / 0.06)]), folds = (p: THREE.Vector3, a: number, v: number): void => { const k = 1 + 0.050 * Math.sin(a * 8) * Math.max(0, 1 - v * 2.2); p.x *= k; p.z *= k; };
  b.add(loft([{ y: 0.290, w: 0.200, f: 0.184 }, { y: 0.370, w: 0.178, f: 0.164 }, { y: 0.440, w: 0.150, f: 0.138 }, { y: 0.520, w: 0.116, f: 0.104, k: true }, { y: 0.640, w: 0.126, f: 0.112 }, { y: 0.750, w: 0.126, f: 0.102 }, { y: 0.815, w: 0.088, f: 0.078 }], { seg: 16, sub: 1, warp: folds }), { bone: 'chest', abs: true, skin: (_u, _v, p) => leg(p), mat: M.cloth, color: C.second, ao: 'body', pat: 'runes', pal: 'white', uv: (p, u) => [u * 17, clamp((p.y - 0.300) / 0.066, -1, 3)] });
  b.add(loft([{ y: 0.284, w: 0.203, f: 0.187 }, { y: 0.296, w: 0.204, f: 0.188 }], { seg: 16, sub: 1, wall: 0.008, warp: (p, a) => folds(p, a, 0) }), { bone: 'chest', abs: true, skin: (_u, _v, p) => leg(p), ...silver, ao: '' });
  for (const s of [1, -1]) b.add(tube([[s * 0.030, 0.770, 0.104], [s * 0.026, 0.680, 0.117], [s * 0.022, 0.560, 0.112]], 0.0060, 4, 4), { bone: 'chest', abs: true, ...silver, ao: '', fine: true });
  for (const y of [0.700, 0.622]) b.add(plate([[-0.030, 0], [0, 0.014], [0.030, 0], [0, -0.014]], 0.012, 0.003), { bone: 'chest', abs: true, at: [0, y, 0.121], ...silver, ao: '', fine: true });
  b.add(loft([{ y: 0.490, w: 0.128, f: 0.116 }, { y: 0.497, w: 0.138, f: 0.126 }, { y: 0.534, w: 0.136, f: 0.124 }, { y: 0.540, w: 0.120, f: 0.108 }], { seg: 12, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.6], mat: M.leather, color: '#4d3348', ao: 'body', aoMul: 0.5 }); b.add(plate(star(0.040, 0.5), 0.016, 0.004), { bone: 'chest', abs: true, at: [0, 0.515, 0.132], ...silver, ao: '' });
  // the inkwell: silver ribs around light
  { const w = 'well'; b.add(lathe([[0, -0.066], [0.052, -0.064, 0.012], [0.056, -0.022, 0.012], [0.034, 0.004, 0.006], [0.026, 0.016]], 9), { bone: w, mat: M.glow, glow: 0.8, color: INK, ao: '' }); b.add(lathe([[0.022, 0.006], [0.036, 0.008, 0], [0.036, 0.022, 0], [0.020, 0.028], [0, 0.046]], 9), { bone: w, ...silver, ao: '' }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; b.add(tube([[Math.sin(a) * 0.036, 0.010, Math.cos(a) * 0.036], [Math.sin(a) * 0.061, -0.024, Math.cos(a) * 0.061], [Math.sin(a) * 0.056, -0.066, Math.cos(a) * 0.056]], 0.0062, 4, 3), { bone: w, ...silver, ao: '', fine: true }); } b.add(rod(0.055, 0.058, -0.078, -0.064, 9, 0), { bone: w, ...silver, ao: '' }); }
  // two scroll cases at the back of the belt
  for (const [x, y, r, l] of [[-0.112, 0.486, 0.62, 0.120], [-0.150, 0.470, 0.42, 0.098]] as const) { b.add(rod(0.024, 0.024, -l, l, 7, 0), { bone: 'hips', abs: true, at: [x, y, -0.104], rot: [0.3, 0, r], mat: M.leather, color: '#4a2f2a', ao: '', fine: true }); for (const k of [1, -1]) b.add(lathe([[0, k * (l + 0.016)], [0.028, k * (l + 0.008), 0], [0.028, k * (l - 0.022), 0]], 7), { bone: 'hips', abs: true, at: [x, y, -0.104], rot: [0.3, 0, r], ...silver, ao: '', fine: true }); }
  // ---- the cloak: midnight at the shoulders, the last of the dusk at the hem, stars between; violet inside
  const cs = (u: number, v: number): Skin => { const q = clamp01((u - COL[0]) / (COL[3] - COL[0])) * 3, i = Math.min(2, Math.floor(q)), a = link('cape' + 'ABCD'[i], 3, v), c = link('cape' + 'ABCD'[i + 1], 3, v); return [a[0], a[1], a[2], c[0], c[1], c[2], smooth(0, 1, q - i)]; }, night = new THREE.Color(C.main), dusk = new THREE.Color(DUSK), mix = new THREE.Color();
  b.add(sheet((u, v, o) => CAPE(u, v * 0.92, o), 20, 6, { thick: 0.012, flip: true, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: (_p, _u, v) => mix.lerpColors(night, dusk, smooth(0.35, 1, v)).getHex(), ao: 'body', aoMul: 0.35, pat: 'stars', pal: 'white', uv: (_p, u, v) => [u * 13, 20 + v * 8], fold: -9, skin: (u, v) => cs(u, v * 0.92) });
  b.add(sheet((u, v, o) => CAPE(u, 0.915 + v * 0.085, o), 20, 1, { thick: 0.014, flip: true }), { bone: 'chest', abs: true, mat: M.felt, tint: true, ao: '', skin: (u, v) => cs(u, 0.915 + v * 0.085) });
  b.add(sheet((u, v, o) => CAPE(u, v * 0.93, o), 16, 5, { thick: 0.012, single: true }), { bone: 'chest', abs: true, mat: M.felt, color: C.lining, ao: '', skin: (u, v) => cs(u, v * 0.93) });
  // a scarf in his colour, wound twice, one end over his shoulder
  const SW: [number, number][] = [/* down to the neck inside it, so that nobody looks through */ [0.058, 0.806], [0.108, 0.886], [0.134, 0.872], [0.136, 0.846], [0.128, 0.836], [0.150, 0.828], [0.160, 0.804], [0.140, 0.780]];
  b.add(sheet((u, v, o) => { const a = u * TAU, q = Math.min(6.9999, v * 7), i = Math.floor(q), t = q - i, k = smooth(0.1, 0.4, v), r = lerp(SW[i][0], SW[i + 1][0], t) * (1 + 0.045 * Math.sin(a * 2 + 2.0 + v * 2.6) * k); o.set(Math.sin(a) * r * 1.08, lerp(SW[i][1], SW[i + 1][1], t) + (0.016 * Math.sin(a + 0.8) * (v > 0.55 ? -1 : 1) + 0.006 * Math.sin(a * 3)) * k, Math.cos(a) * r - 0.004); }, 15, 7, { single: true, thick: 0 }), { bone: 'chest', abs: true, mat: M.wool, tint: true, color: (_p, _u, v) => (v < 0.05 ? '#9a8aa0' : '#ffffff'), ao: 'body', aoMul: 0.5 });
  ribbon(b, 'scarf', 3, CHAINS.find((c) => c.name === 'scarf')!.pts, (t) => 0.040 + 0.016 * t, { mat: M.wool, tint: true, color: '#ece3ec', ao: '', side: [1, 0.15, -0.4], cut: 0.16, nv: 7 });
  // ---- arms in sleeves that open like bells, violet inside, silver at the edge; soft boots with the toes turned up
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.05, 0.034], [0.06, 0.051], [0.34, 0.046], [0.56, 0.040]], { mat: M.felt, color: C.second, ao: '', seg: 8 });
    const bell = (k: number, lo = 0) => loft([{ y: -0.150 - lo, w: 0.084 * k, f: 0.062 * k, b: 0.124 * k, z: -0.016 }, { y: -0.108, w: 0.070 * k, f: 0.060 * k, b: 0.098 * k, z: -0.012 }, { y: -0.056, w: 0.055 * k, f: 0.055 * k, b: 0.062 * k, z: -0.002 }, { y: 0.014, w: 0.046 * k }], { seg: 12, sub: 1, warp: (p, a, v) => { p.y -= (1 - v) * (1 - v) * 0.048 * Math.pow(0.5 - 0.5 * Math.cos(a), 1.4); } });
    b.add(bell(1), { bone: 'armL' + t, mat: M.felt, color: C.main, ao: '', pat: 'trim', pal: 'white', uv: (_p, u, v) => [u, v * 1.1] }); const inn = bell(0.93, -0.004), I = inn.index!, N = inn.attributes.normal; for (let i = 0; i < I.count; i += 3) { const q = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, q); } for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); b.add(inn, { bone: 'armL' + t, mat: M.felt, color: (_p, _u, v) => (v < 0.2 ? '#4f3db0' : v < 0.5 ? '#251d5e' : '#17123e'), ao: '', fine: true });
    b.add(loft([{ y: -0.196, w: 0.022, f: 0.026 }, { y: -0.142, w: 0.026, f: 0.029 }, { y: -0.140, w: 0.036, f: 0.038 }, { y: -0.122, w: 0.037, f: 0.039 }, { y: -0.040, w: 0.041 }], { seg: 7, sub: 1 }), { bone: 'armL' + t, mat: M.cloth, color: (p) => (p.y < -0.141 ? SKIN : p.y < -0.118 ? C.metal : C.second), ao: '' }); hand(b, s, 1, SKIN);
    limb(b, d, 'leg', s, [[-0.04, 0.054], [0.14, 0.060], [0.40, 0.050], [0.60, 0.042]], { mat: M.cloth, color: '#2a2d55', ao: '', seg: 7 });
    const H = d.ankleY, x = s * d.hipW; b.add(loft([{ y: H - 0.020, w: 0.045, f: 0.052, b: 0.045, z: 0.006 }, { y: H + 0.016, w: 0.041, f: 0.043 }, { y: H + 0.034, w: 0.048, f: 0.051 }, { y: H + 0.060, w: 0.043, f: 0.044 }, { y: H + 0.120, w: 0.056 }, { y: H + 0.126, w: 0.048 }, { y: H + 0.112, w: 0 }].map((q) => ({ ...q, x })), { seg: 9, sub: 1 }), { bone: 'legL' + t, abs: true, skin: (_u, _v, p): Skin => ['foot' + t, 'legL' + t, smooth(H - 0.012, H + 0.050, p.y)], mat: M.leather, color: BOOT, ao: '' });
    shoe(b, s, { w: 0.048, len: 0.166, h: 0.070, sole: 0, color: BOOT, toe: 0.046, point: 0.7, mat: M.leather }); b.add(plate([[0, -0.060], [0.036, -0.048], [0.044, 0.010], [0.040, 0.080], [0, 0.118], [-0.040, 0.080], [-0.044, 0.010], [-0.036, -0.048]], 0.014, 0).rotateX(Math.PI / 2), { bone: 'foot' + t, at: [0, -H + 0.008, 0], mat: M.flat, color: '#2c2030', ao: '' });
  });
  // ---- the staff: black wood that grew a little crooked, a brush of silver hair, the ink of light in its tip; at the other end a raven's feather
  b.add(tube([[0, 0, 0.455], [0.004, 0.005, 0.240], [0, 0, 0.030], [0, 0, -0.160], [-0.007, 0.006, -0.400], [0.006, -0.005, -0.640], [0, 0, -0.870]], (t) => 0.0165 * (1 + 0.10 * Math.sin(t * 31)) * lerp(1.06, 0.92, t), 6, 14), { bone: 'bow', mat: M.darkwood, color: '#33283a', ao: '' });
  b.add(lathe([[0.012, 0.395], [0.024, 0.400, 0], [0.020, 0.425, 0], [0.033, 0.462, 0], [0.033, 0.480, 0], [0.024, 0.486]], 8).rotateX(Math.PI / 2), { bone: 'bow', ...silver, ao: '' });
  b.add(lathe([[0.024, 0.474], [0.045, 0.522], [0.041, 0.566], [0.021, 0.612], [0, 0.650]], 8).rotateX(Math.PI / 2), { bone: 'bow', mat: M.hair, color: (_p, _u, v) => (v > 0.62 ? INK : v > 0.4 ? '#cdb9ff' : '#eef1fb'), ao: '', uv: (_p, u) => [Math.sin(u * TAU * 2), 0.2] });
  b.add(tube([[0.030, 0, 0.452], [0.074, 0, 0.500], [0.062, 0, 0.560]], (t) => lerp(0.0080, 0.0030, t), 4, 4), { bone: 'bow', ...silver, ao: '', fine: true }); b.add(tube([[-0.030, 0, 0.452], [-0.074, 0, 0.500], [-0.062, 0, 0.560]], (t) => lerp(0.0080, 0.0030, t), 4, 4), { bone: 'bow', ...silver, ao: '', fine: true });
  b.add(ball(0.024, 7, 1, 1.5), { bone: 'drop', mat: M.glow, color: INK, ao: '' });
  b.add(lathe([[0.016, -0.074], [0.023, -0.066, 0], [0.023, 0.066, 0], [0.016, 0.074]], 7).rotateX(Math.PI / 2), { bone: 'bow', mat: M.thread, tint: true, along: 7, ao: '' });
  b.add(lathe([[0, -0.896], [0.014, -0.872, 0], [0.024, -0.850, 0], [0.020, -0.812, 0], [0.012, -0.808]], 7).rotateX(Math.PI / 2), { bone: 'bow', ...silver, ao: '' });
  b.add(lathe([[0.012, -0.566], [0.0225, -0.560, 0], [0.0225, -0.524, 0], [0.012, -0.518]], 7).rotateX(Math.PI / 2), { bone: 'bow', mat: M.thread, tint: true, along: 3, ao: '' });
  if (!far) for (const [k, r, c] of [[1, 0.34, '#2b2a55'], [0.72, -0.42, '#3a3a72']] as const) b.add(sheet((u, v, o) => { const q = (u - 0.5) * 2, w = 0.040 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.10 + v * 0.90)), 0.62) * (1 - 0.30 * Math.max(0, Math.sin(v * 19 + q)) ** 8); o.set(q * w * (q > 0 ? 1 : 0.7), 0.010 * q * q, -0.020 - v * 0.230 - 0.014 * Math.abs(q)); }, 4, 8, { thick: 0.006 }), { bone: 'bow', at: [0, 0.022, -0.540], rot: [r, 0.15 * Math.sign(r), 0.4], scale: k, mat: M.flat, color: (_p, _u, v) => (v > 0.7 ? '#4d4f9c' : c), pat: 'leaf', pal: 'plum', uv: (_p, u, v) => [u, v], ao: '' });
  props(b, d);
}

// ---- three ways to write ------------------------------------------------------------------------------------------
/** Everything hangs on the age of the last drop: let go at 0, dip the brush, wind up, let go again. */
const DIP = track([0, 0], [0.26, 0], [0.42, 1, 'io'], [0.54, 1], [0.70, 0, 'io']);
function attack(p: Pose, i: FigInput, ar: number, f: HeroFigure): void {
  const T = Math.max(0.2, i.shotPeriod), t = i.shotAge, u = clamp(t / T, 0, 1.3), S = f.st, sd = f.steadyW, idle = t > T + 0.6 && !i.hasTarget ? 1 : 0; if (t < (S.age ?? 99) - 0.05) { S.cast = ((S.cast ?? 2) + 1) % 3; f.kick(0.9); } S.age = t;
  const now = S.cast ?? 0, k = u < 0.55 ? now : (now + 1) % 3, rec = ring(t, 2.6, 8) * smooth(0, 0.02, t), dip = DIP(u) * (1 - idle) * (T > 0.5 ? 1 : 0.5), wind = smooth(0.62, 0.93, u) * (1 - idle), go = 1 - smooth(0.12, 0.40, u), pl = 1 - f.mv; p.uy = ar; p.up = 0.03; p.ar = p.dr = 0; p.rn = 1; p.lb = 0; p.er = 0.55; p.el = 0.45;
  p.ny = ar - 0.03; p.np = 0.03 + 0.10 * dip; p.nr = 0.05; p.cy = ar - 0.42; p.cp += 0.05 - 0.08 * wind; p.lx = 0.52; p.ly = -0.10 - 0.10 * dip; p.lz = 0.62 + 0.16 * go; p.hy -= 0.020 * wind + 0.040 * sd;
  // ready: the brush in front of him, the feather over his shoulder
  let bx = -0.42, by = -0.16, bz = 0.74, az = 0.08, el = 0.22, roll = 0.5;
  if (k === 0) { /* a stroke down: from high above the hat to the ground in front of him */
    bx = lerp(bx, -0.72, wind); by = lerp(by, 0.62, wind); bz = lerp(bz, 0.20, wind); el = lerp(el, 1.75, wind); p.cp -= 0.16 * wind; p.np += 0.10 * wind; p.lift += 0.03 * wind * pl;
    if (now === 0 && u < 0.55) { el = lerp(el, -0.42 + rec * 0.45, go); by = lerp(by, -0.12, go); bz = lerp(bz, 1.02, go); bx = lerp(bx, -0.20, go); p.cp += 0.34 * go; p.hy -= 0.050 * go; p.flz += 0.10 * go * pl; p.frz -= 0.08 * go * pl; p.lx = lerp(p.lx, 0.86, go); p.ly = lerp(p.ly, 0.10, go); p.lz = lerp(p.lz, -0.40, go); }
  } else if (k === 1) { /* a line across, from his left to the right, and the whole of him with it */
    bx = lerp(bx, 0.40, wind); by = lerp(by, 0.06, wind); bz = lerp(bz, 0.70, wind); az = lerp(az, 1.95, wind); el = lerp(el, 0.34, wind); p.cy += 0.85 * wind; p.cr += 0.10 * wind;
    if (now === 1 && u < 0.55) { az = lerp(az, -1.15 + rec * 0.5, go); bx = lerp(bx, -0.98, go); bz = lerp(bz, 0.42, go); by = lerp(by, 0.10, go); el = lerp(el, 0.18, go); roll = lerp(roll, 1.4, go); p.cy -= 0.62 * go; p.cr -= 0.12 * go; p.lx = lerp(p.lx, 0.30, go); p.ly = lerp(p.ly, 0.02, go); p.lz = lerp(p.lz, 0.95, go); p.hyw -= 0.25 * go * pl; }
  } else { /* once round on his toes with the cloak flying, then both hands and a point at whoever it was */
    if (u < 0.55) S.turn = 0; else if (u > 0.60 && u < 0.66) S.turn = pl > 0.7 && T > 0.6 ? 1 : 0; const w = (S.turn ?? 0) * (1 - idle); p.spin = smooth(0.64, 0.99, u) * TAU * w; p.lift += Math.sin(smooth(0.64, 0.99, u) * Math.PI) * 0.10 * w; p.flp += 0.5 * Math.sin(smooth(0.64, 0.99, u) * Math.PI) * w; p.lb = smooth(0.90, 0.98, u);
    bx = lerp(bx, -0.70, wind); by = lerp(by, 0.16, wind); bz = lerp(bz, 0.56, wind); az = lerp(az, -0.70, wind); el = lerp(el, 0.55, wind); p.lx = lerp(p.lx, 0.95, wind); p.ly = lerp(p.ly, 0.14, wind); p.lz = lerp(p.lz, 0.10, wind);
    if (now === 2 && u < 0.55) { p.lb = go; bx = lerp(bx, -0.12, go); by = lerp(by, 0.18 - rec * 0.10, go); bz = lerp(bz, 1.0 - rec * 0.18, go); az = lerp(az, 0, go); el = lerp(el, 0.38 + rec * 0.35, go); p.cp += 0.16 * go; p.frz -= 0.11 * go * pl; p.flz += 0.06 * go * pl; }
  }
  // the brush goes down into the inkwell at his left hip
  bx = lerp(bx, -0.12, dip); by = lerp(by, 0.22, dip); bz = lerp(bz, 0.84, dip); az = lerp(az, 0.95, dip); el = lerp(el, -1.18, dip);
  p.bx = bx; p.by = by; p.bz = bz; p.bw = az; p.bp = -el; p.br = roll; if (t < 0.14) f.long = 1 + 0.10 * (1 - t / 0.14); p.flz += 0.07 * pl; p.frz -= 0.07 * pl; if (sd > 0.5) { p.flz += 0.05 * sd * pl; p.frz -= 0.06 * sd * pl; }
  S.wet = Math.max(S.wet ?? 0, wind + go * 0.5); if (t < 0.12 || wind > 0.8) f.want = 'determined'; else if (dip > 0.6) f.want = 'cool';
}

const dq = new THREE.Quaternion(), dv = new V3(), ds = new V3();
export const rune: HeroSpec = {
  id: 'rune', name: 'Rune', dims: D, weapon: W, face: FACE, side: 0.42, grow: { head: 0.88, leg: 1.08, arm: 1.07 },
  style: { cycle: 1.85, stride: 0.42, lift: 0.16, bounce: 0.032, lean: 0.22, width: 0.9, sway: 0.9, stance: 0.084 },
  bones: [{ name: 'well', parent: 'hips', at: [0.128, 0.470, 0.072] }, { name: 'drop', parent: 'bow', at: [0, 1, 0.640] }],
  chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.18, 0], r: 0.150 }, { bone: 'chest', at: [0, 0.05, 0], r: 0.145 }, { bone: 'hips', at: [0, -0.04, 0], r: 0.180 }, { bone: 'hips', at: [0, -0.14, 0.01], r: 0.205 }],
  build, attack, stand: { side: -1, hip: 0.13, step: 1.35, out: -0.75, turn: 0.12, heel: 1, elbows: [0.1, 0] },
  idle(p, t, f) {
    // he leans on the staff with one foot crossed in front of the other, its light level with the brim of his hat, the free hand open as if something had just been in it; now and then he writes a word in the air and reads it, or sets the hat straight
    p.lb = 0; p.rn = 1; p.er = 0.35; p.bx = -0.84; p.by = 0.13 + Math.sin(f.t * 1.9) * 0.008; p.bz = 0.50; p.bp = -1.50; p.bw = 1.2; p.br = 0.10 + Math.sin(f.t * 0.62) * 0.05; p.lx = 0.44; p.ly = -0.52 + Math.sin(f.t * 1.9 + 0.8) * 0.012; p.lz = 0.56; p.el = 0.25; p.gl = -0.45; p.wl = -0.25; p.nr -= 0.03; p.np -= 0.03;
    const c = t % 11, wr = smooth(2.6, 3.2, c) * (1 - smooth(5.9, 6.5, c)); if (wr > 0) { const a = (c - 3.1) * 5.2, s = 0.30; p.bx = lerp(p.bx, -0.30 + 0.10 * Math.sin(a * 0.5), wr); p.by = lerp(p.by, 0.02 + 0.07 * Math.sin(a), wr); p.bz = lerp(p.bz, 0.72, wr); p.bp = lerp(p.bp, -0.42 + s * 0.5 * Math.cos(a), wr); p.bw = lerp(p.bw, s * Math.sin(a * 0.5) + 0.1, wr); p.br = lerp(p.br, 0.6, wr); p.ny = lerp(p.ny, 0.05 + 0.12 * Math.sin(a * 0.5), wr); p.np -= 0.05 * wr; f.st.wet = Math.max(f.st.wet ?? 0, wr); if (wr > 0.5) { f.want = 'focused'; f.gaze = [Math.sin(a * 0.5) * 0.7, 0.4]; } }
    const hat = smooth(7.6, 8.1, c) * (1 - smooth(9.4, 9.9, c)); if (hat > 0) { p.lx = lerp(p.lx, 0.62, hat); p.ly = lerp(p.ly, 0.86, hat); p.lz = lerp(p.lz, 0.42, hat); p.el = lerp(p.el, 0.8, hat); p.nr += (0.13 + Math.sin(c * 9) * 0.03) * hat; p.np += 0.10 * hat; if (hat > 0.6) f.want = 'cool'; }
  },
  /** one hand on the hat; the staff flies along like a lance, feather behind */
  carry(p) { const w = Math.cos(p.g0 * TAU); p.lb = 0; p.rn = 1; p.bx = -0.74; p.by = -0.50 + Math.abs(w) * 0.05; p.bz = 0.10 + w * 0.14; p.bw = -0.20; p.bp = 0.24 + w * 0.06; p.br = 0.9; p.er = 0.35; p.lx = 0.64; p.ly = 0.84; p.lz = 0.36; p.el = 0.85; },
  dash(p) { p.lb = 0; p.rn = 1; p.bx = -0.40; p.by = -0.20; p.bz = 0.90; p.bw = 0; p.bp = 0.02; p.br = 0.9; p.lx = 0.60; p.ly = 0.70; p.lz = 0.10; p.el = 0.9; p.cp = 0.86; p.np = -0.46; },
  offhand(p) { p.lb = 1; p.bx = 0.98; p.by = 0.10; p.bz = 0.10; p.bw = 0; p.bp = -1.50; p.br = -0.2; },
  perf: {
    /** Draw the Line: he winds up from his left, and the whole of him goes into one long stroke */
    a: { dur: 0.58, in: 0.04, out: 0.20, wait: 0.13, run(p, t, f) {
      const ar = f.arNow, w = smooth(0, 0.075, t), g = smooth(0.135, 0.225, t), v = smooth(0.135, 0.155, t) * (1 - smooth(0.22, 0.32, t)), rec = t > 0.23 ? ring(t - 0.23, 2.4, 7) : 0, hold = w * (1 - g); p.uy = ar; p.up = 0; p.rn = 1; p.lb = 0; p.ar = p.dr = 0; p.bx = lerp(0.66 * w, -1.00, g); p.by = lerp(0.34 * w, -0.22, g) - 0.20 * Math.sin(g * Math.PI); p.bz = lerp(lerp(0.70, 0.56, w), 0.34, g) + 0.52 * Math.sin(g * Math.PI); p.bw = lerp(2.45 * w, -1.95 + rec * 0.45, g); p.bp = lerp(-0.52 * w, 0.16, g); p.br = lerp(0.4, 1.5, g); p.er = 0.60;
      p.cy = ar + lerp(1.05 * w, -1.10, g); p.hyw += lerp(0.38 * w, -0.44, g); p.cr = lerp(0.20 * w, -0.24, g); p.cp = lerp(-0.08 * w, 0.26, g); p.ny = ar + lerp(0.06, -0.06, g); p.np = lerp(0.02, -0.06, g); p.nr = 0.08 * hold - 0.06 * g; p.hy = -0.060 * w - 0.055 * g; p.hx = lerp(0.055 * w, -0.060, g); p.lx = lerp(0.92, 0.50, g); p.ly = lerp(-0.24, 0.20, g); p.lz = lerp(-0.34, 0.84, g); p.gl = -0.9; p.el = 0.55; p.flz += 0.05 * w + 0.15 * g; p.frz -= 0.04 * w + 0.16 * g; p.flx += 0.05 * w; p.frx -= 0.07 * w; p.frp += 0.5 * g; f.long = 1 + 0.18 * v; f.st.wet = Math.max(f.st.wet ?? 0, 1.7 * hold + 0.6 * v); f.want = g > 0.5 && t > 0.34 ? 'cool' : 'determined'; if (f.cue(0.03)) f.kick(-0.7); if (f.cue(0.14)) f.kick(-1.6); } },
    /** Full Stop: up on his toes with the staff over his head in both hands, and down, one dot, the brush to the ground */
    b: { dur: 0.95, in: 0.05, out: 0.24, wait: 0.17, run(p, t, f) {
      const up = smooth(0, 0.17, t), d = smooth(0.18, 0.27, t), e = smooth(0.60, 0.85, t), ar = f.arNow; p.uy = p.cy = ar; p.ny = ar; p.lb = 1; p.rn = 1; /* beside the face, never across it */ p.bx = lerp(-0.10, -0.40, up); p.by = lerp(lerp(-0.2, 0.62, up), -0.30, d) + 0.10 * e; p.bz = lerp(0.72, 0.90, d); p.bw = -0.10 * up; p.cr += 0.10 * d; p.hyw -= 0.14 * up; p.bp = lerp(lerp(0.2, -0.55, up), 1.30, d) - 0.3 * e; p.br = 0.4; p.el = p.er = 0.7; p.cp = -0.20 * up + 0.62 * d - 0.22 * e; p.np = -0.18 * up + 0.16 * d; p.lift = Math.max(0, Math.sin(clamp01((t - 0.04) / 0.22) * Math.PI)) * 0.16; p.hy = -0.11 * d * (1 - 0.6 * e); p.flz += 0.13 * d; p.frz -= 0.14 * d; p.frp += 0.5 * d * (1 - e); p.flp += p.lift * 3; f.st.wet = Math.max(f.st.wet ?? 0, 1.4 * up); f.want = d > 0.5 ? (t < 0.5 ? 'shout' : 'cool') : 'determined'; if (f.cue(0.05)) f.kick(1.6); if (f.cue(0.26)) f.kick(-2.8); } },
    /** Strike That: two strokes through it, sharp, and he is no longer looking */
    c: { dur: 0.72, in: 0.04, out: 0.22, wait: 0.11, run(p, t, f) {
      const ar = f.arNow, w = smooth(0, 0.070, t), s1 = smooth(0.115, 0.175, t), bk = smooth(0.185, 0.225, t), s2 = smooth(0.235, 0.300, t), off = smooth(0.38, 0.48, t), v = (smooth(0.115, 0.13, t) * (1 - smooth(0.17, 0.20, t))) + (smooth(0.235, 0.25, t) * (1 - smooth(0.30, 0.36, t))), x = lerp(lerp(lerp(0.66 * w, -0.94, s1), -0.84, bk), 0.56, s2), az = lerp(lerp(lerp(1.35 * w, -1.30, s1), -1.20, bk), 1.35, s2), el = lerp(lerp(lerp(1.45 * w, -0.50, s1), 1.45, bk), -0.52, s2), high = w * (1 - s1) + bk * (1 - s2);
      p.uy = ar; p.up = 0; p.rn = 1; p.lb = 0; p.ar = p.dr = 0; p.bx = lerp(x, -0.50, off); p.by = lerp(0.06 + 0.40 * el, -0.42, off); p.bz = lerp(0.80 - 0.10 * high, 0.46, off); p.bw = lerp(az, 0.30, off); p.bp = lerp(-el, 0.60, off); p.br = 0.6 + s1 * 0.6 - s2 * 0.6; p.er = 0.6; p.cy = ar + lerp(x * 0.80, 0.42, off); p.cp = lerp(0.06 - 0.16 * high + 0.20 * (s1 - bk + s2), 0.02, off); p.cr = lerp(-x * 0.22, 0.06, off); p.hyw += x * 0.30 * (1 - off); p.lift = 0.05 * Math.sin(clamp01((t - 0.18) / 0.10) * Math.PI);
      p.ny = ar + 0.95 * off; p.np = lerp(0.02 - 0.06 * high, -0.12, off); p.nr = 0.10 * off; p.lx = lerp(0.84, 0.52, off); p.ly = lerp(-0.10, 0.16, off); p.lz = lerp(-0.10, 0.72, off); p.el = 0.5; p.wl = 0.9 * off * (1 - smooth(0.56, 0.66, t)); p.gl = -0.7; p.hx = 0.05 * x * (1 - off); p.hy = -0.045 * w - 0.045 * (s1 - bk + s2) + 0.050 * off; p.flz += 0.13 * s1; p.frz -= 0.12 * s1; p.flx += 0.04 * w; p.frx -= 0.05 * w; f.long = 1 + 0.14 * v; f.st.wet = Math.max(f.st.wet ?? 0, 1.5 * w * (1 - s2) + 0.4 * v); f.want = off > 0.4 ? 'smirk' : 'determined'; p.bl = off > 0.3 && t < 0.64 ? 1 : 0; if (f.cue(0.03)) f.kick(-0.6); if (f.cue(0.12)) f.kick(-1.1); if (f.cue(0.24)) f.kick(-1.4); } },
    /** The Last Chapter: he writes it into the sky in three great strokes, looks at it, and draws the line underneath */
    r: { dur: 1.75, in: 0.10, out: 0.30, wait: 0.22, run(p, t, f) {
      const o = smooth(0.06, 0.28, t), a = clamp01((t - 0.22) / 0.80) * TAU * 1.5, w = o * (1 - smooth(1.00, 1.12, t)), d = smooth(1.12, 1.26, t), sx = Math.sin(a), ar = f.arNow; p.uy = p.cy = ar + sx * 0.32 * w; p.ny = ar + sx * 0.22 * w; p.np = -0.34 * w - 0.06 * o + 0.10 * d; p.cp = -0.22 * w + 0.26 * d; p.cr = sx * -0.10 * w; p.rn = 1; p.lb = 0; p.bx = lerp(-0.50, -0.66 + sx * 0.24, w); p.by = lerp(0.10, 0.58 + Math.cos(a * 2) * 0.10, w) - 0.36 * d; p.bz = lerp(0.70, 0.52, w) + 0.22 * d; p.bw = sx * 0.55 * w; p.bp = lerp(-0.3, -1.02 - Math.cos(a * 2) * 0.24, w) * (1 - d) + 0.42 * d; p.br = 0.5 + sx * 0.5 * w; p.er = 0.7; p.lx = lerp(0.6, 0.86, w); p.ly = lerp(-0.4, 0.22, w) - 0.2 * d; p.lz = lerp(0.3, 0.46, w); p.el = 0.6;
      p.lift = 0.13 * w * (1 + 0.15 * Math.sin(t * 9)); p.hy = 0.02 * w - 0.06 * d; p.flp += 0.7 * w; p.frp += 0.9 * w; p.fly += 0.02 * w; p.flz += 0.11 * d; p.frz -= 0.10 * d; f.st.wet = Math.max(f.st.wet ?? 0, 1.8 * w + 0.8 * d); f.want = d > 0.5 ? 'cool' : 'determined'; f.gaze = w > 0.5 ? [sx * 0.6, 0.8] : null; if (f.cue(0.10)) f.kick(1.4); if (f.cue(1.24)) f.kick(-1.9); } },
    /** the staff goes up and so does he */
    cheer: { dur: 1.5, in: 0.10, out: 0.24, run(p, t, f) { const k = smooth(0.08, 0.30, t) * (1 - smooth(1.12, 1.36, t)), j = Math.max(0, Math.sin(clamp01((t - 0.12) / 0.32) * Math.PI)); p.lift += j * 0.20; p.rn = 1; p.lb = 0; p.uy = p.cy = Math.sin(t * 7) * 0.14 * k; p.bx = lerp(-0.9, -0.82, k); p.by = lerp(-0.4, 0.70, k); p.bz = lerp(0.4, 0.22, k); p.bp = lerp(-1.5, -1.35, k); p.bw = 0.1; p.br = Math.sin(t * 10) * 0.5 * k; p.lx = 0.80; p.ly = lerp(-0.3, 0.66, k); p.lz = 0.24; p.el = p.er = 0.7; p.np = -0.20 * k; p.cp = -0.10 * k; p.flp = 0.7 * j; p.frp = 0.9 * j; f.want = 'joy'; if (f.cue(0.10)) f.kick(2.0); if (f.cue(0.46)) f.kick(-1.7); } },
    victory: { dur: 9, hold: true, in: 0.22, run(p, t, f) { const k = smooth(0.05, 0.40, t), s = Math.sin(f.t * 1.9) * 0.012, wr = smooth(0.8, 1.2, t) * (1 - smooth(3.0, 3.4, t)), a = t * 6; p.rn = 1; p.lb = 0; p.uy = p.cy = 0; p.bx = lerp(-0.94, -0.42, wr); p.by = lerp(0.16, 0.06 + 0.10 * Math.sin(a), wr) + s; p.bz = lerp(0.40, 0.76, wr); p.bp = lerp(-1.52, -0.45 + 0.2 * Math.cos(a), wr); p.bw = 0.35 * Math.sin(a * 0.5) * wr; p.br = lerp(0.1, 0.6, wr); p.lx = lerp(0.46, 0.62, k); p.ly = lerp(-0.8, 0.86, k * (1 - wr)) - 0.2 * wr; p.lz = lerp(0.26, 0.42, k); p.el = lerp(0.2, 0.8, k); p.nr = 0.12 * k * (1 - wr); p.np = 0.04; f.st.wet = Math.max(f.st.wet ?? 0, wr); f.want = wr > 0.5 ? 'focused' : 'happy'; if (f.cue(0.2)) f.kick(1.2); } },
  },
  early(f, dt) { // the inkwell swings a little; the drop at the tip swells while he winds up and is gone when it flies
    const S = f.st, r = f.rig; S.wet = damp(S.wet ?? 0, 0, 3.2, dt); r.fk(r.index('well'), Math.sin(f.phase * TAU * 2) * 0.16 * f.mv, 0.5, 0.12 + Math.sin(f.t * 1.3) * 0.03); const k = clamp(0.35 + S.wet, 0, 1.7); r.set(r.index('drop'), dv.copy(f.tipB), dq.copy(r.quat[f.bi.bow]), ds.setScalar(k)); f.glow = 1.0 + 0.55 * clamp01(S.wet) + 0.10 * Math.sin(f.t * 2.7);
  },
};
