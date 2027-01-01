/** Flint — a spark that refused to go out. The smallest of them with the largest hair, and the hair is a fire. Skin that turns to charcoal at wrists and shins with the glow still in it, a yellow jacket that has been too close, and a bow made of last night's branch. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, lathe, lock, loft, plate, sheet, tube, type P3 } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { arrow, bowLimbs, drape, hair, hand, head, limb, props, ribbon, shoe, strings, type LockDef } from './parts';
import type { Dims, HeroFigure, HeroSpec, Perf, WeaponDef } from './figure';
import { ring, track, type Pose } from './pose';

const D: Dims = { hipY: 0.470, hipW: 0.070, legU: 0.190, legL: 0.185, ankleY: 0.090, waistY: 0.515, neckY: 0.805, shoulderY: 0.745, shoulderW: 0.130, armU: 0.165, armL: 0.175, eyeY: 0.222, topY: 0.530 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.47, -0.120], tipL: [0, -0.47, -0.120], limbAt: 0.05, brace: 0.120, draw: 0.28, bend: 0.34, reach: [-0.50, 0.30, -0.62], len: 0.50 };
const SKIN = '#ffd6a4', CHAR = '#3a3140', COAL = '#2e2633', MUST = '#f2ae2b', SHORT = '#54404e', EMBER = '#ff7a22', FLARE = '#ffc94a', CLOTH = '#f4e6cc', WISP = '#cdefff';
const FACE: FaceStyle = {
  eye: { x: 0.097, w: 0.057, h: 0.053, inner: -0.011, outer: 0.014, peak: 0.30, square: 2.8, lash: 0.0145, wing: [0.013, 0.008], colour: '#3a1a16' },
  iris: { w: 0.038, h: 0.049, top: '#b8401a', mid: '#f9861a', low: '#ffe566', ring: '#5c1c14', pupil: '#3a120e', glow: 0.16 },
  brow: { y: 0.090, w: 0.050, t: 0.0220, arch: 0.004, colour: '#8c1a14', block: 1 }, mouth: { y: -0.104, w: 0.040, line: '#7e2c22', fang: true },
  skin: { base: SKIN, shade: '#ec9f6c', line: '#c27a4c', blush: '#f0643c' },
  marks(g, s) { // soot: one cheek, and where he wiped his nose
    g.globalAlpha = 0.62; g.fillStyle = '#5a3c42'; brush(g, (t) => [-0.168 + 0.052 * t, -0.060 - 0.012 * t], (t) => 0.021 * Math.sin(Math.PI * (0.10 + 0.82 * t)), '#5a3c42', 14); brush(g, (t) => [-0.158 + 0.040 * t, -0.082 - 0.008 * t], (t) => 0.011 * Math.sin(Math.PI * (0.10 + 0.82 * t)), '#5a3c42', 12); brush(g, (t) => [-0.020 + 0.040 * t, -0.044 + 0.005 * t], (t) => 0.010 * Math.sin(Math.PI * (0.10 + 0.80 * t)), '#5a3c42', 10); g.globalAlpha = 1;
    brush(g, (t) => [-0.008 + 0.016 * t, -0.056 - 0.003 * Math.sin(t * 3)], (t) => 0.0058 * Math.sin(Math.PI * (0.15 + 0.7 * t)), s.line, 8);
  },
};
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]], SC = D.neckY - 0.015;
const CHAINS: ChainDef[] = [
  { name: 'fire', parent: 'head', pts: [L([0, 0.47, -0.05]), L([0.015, 0.67, -0.10]), L([0.02, 0.88, -0.17])], hz: 2.5, damp: 0.22, lag: 0.036, max: 0.8, wave: 0.07 },
  { name: 'mane', parent: 'head', pts: [L([0, 0.30, -0.20]), L([0, 0.34, -0.38]), L([0, 0.44, -0.54])], hz: 2.2, damp: 0.24, lag: 0.036, max: 0.8, wave: 0.06 },
  { name: 'scarfA', parent: 'chest', pts: [[-0.070, SC, -0.120], [-0.100, SC - 0.075, -0.205], [-0.120, SC - 0.185, -0.245], [-0.130, SC - 0.305, -0.255], [-0.135, SC - 0.420, -0.245]], hz: 1.35, damp: 0.30, lag: 0.085, max: 1.15, hang: 0.3, wave: 0.07, soft: 0.88 },
  { name: 'scarfB', parent: 'chest', pts: [[-0.020, SC, -0.130], [0.010, SC - 0.090, -0.205], [0.030, SC - 0.190, -0.230], [0.040, SC - 0.290, -0.225]], hz: 1.5, damp: 0.30, lag: 0.080, max: 1.15, hang: 0.3, wave: 0.07, soft: 0.88 },
];
const mixc = new THREE.Color();
/** dark red at the root, orange where the heat is; the shader sets fire to the rest */
const FC = ['#9c1018', '#dd2c18', '#ff7a1c', '#ffc23a'].map((c) => new THREE.Color(c));
const FIRE = (k = 1) => (_p: THREE.Vector3, _u: number, v: number): THREE.Color => { const t = clamp01((v - 0.08) / 0.84) * k * 2.999, i = Math.min(2, Math.floor(t)); return mixc.copy(FC[i]).lerp(FC[i + 1], Math.min(1, t - i)); };
/** a lick of flame from a point on the skull: out, and then up, with a turn in it */
const lick = (x: number, y: number, z: number, out: P3, rise: P3, len: number, w: number, turn: number, o: Partial<LockDef> = {}): LockDef => { const a: P3 = [x, y, z], m: P3 = [x + out[0], y + out[1], z + out[2]], sd: P3 = [rise[2], 0, -rise[0]], q = Math.hypot(sd[0], sd[2]) < 0.05 ? ([1, 0, 0] as P3) : sd, n: P3 = [m[0] + rise[0] * len * 0.52 + q[0] * turn, m[1] + rise[1] * len * 0.52, m[2] + rise[2] * len * 0.52 + q[2] * turn], t: P3 = [m[0] + rise[0] * len - q[0] * turn * 1.1, m[1] + rise[1] * len, m[2] + rise[2] * len - q[2] * turn * 1.1]; return { pts: [a, m, n, t], w, root: 0.85, belly: 0.24, th: 0.60, steps: 7, ...o }; };
const BARE = [0.030, 0.031] as const, PRINTS = 4;
interface Print { p: THREE.Vector3; q: THREE.Quaternion; age: number }
const trails = new WeakMap<HeroFigure, Print[]>();
/** everything but what he carries */
export function flintBody(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: SKIN, cheek: 0.222, skull: 0.240, jaw: 0.060 });
  // ---- hair: a bonfire that leans back, and two licks that stand like horns
  const c: P3 = [0, 0.27, -0.02], F = { chain: ['fire', 2] as [string, number] }, B = { chain: ['mane', 2] as [string, number] };
  const crown: LockDef[] = [
    lick(0.01, 0.36, -0.06, [0, 0.20, -0.02], [0.02, 0.90, -0.26], 0.58, 0.142, 0.075, { ...F, steps: 10 }), lick(-0.10, 0.36, -0.06, [-0.07, 0.16, -0.01], [-0.34, 0.86, -0.26], 0.42, 0.112, 0.062, { ...F, steps: 8 }), lick(0.11, 0.36, -0.06, [0.07, 0.16, -0.01], [0.36, 0.84, -0.26], 0.38, 0.110, -0.062, { ...F, steps: 8 }), // two that spring from in front of the fringe: no seam, no crown
    lick(-0.035, 0.38, 0.10, [-0.012, 0.075, 0.120], [-0.16, 0.90, 0.16], 0.30, 0.090, 0.050), lick(0.085, 0.38, 0.09, [0.020, 0.072, 0.115], [0.26, 0.88, 0.14], 0.22, 0.080, -0.040),
  ], horns: LockDef[] = [1, -1].map((s) => ({ pts: [[s * 0.105, 0.400, 0.075], [s * 0.200, 0.545, 0.150], [s * 0.292, 0.680, 0.130], [s * 0.225, 0.885, 0.060]], w: 0.062, root: 0.85, belly: 0.22, th: 0.90, steps: 8 }));
  const fringe: LockDef[] = [
    { pts: [[-0.01, 0.46, 0.06], [-0.02, 0.478, 0.20], [-0.064, 0.385, 0.282], [-0.030, 0.258, 0.286]], w: 0.080, root: 0.9 }, { pts: [[0.04, 0.46, 0.06], [0.080, 0.478, 0.19], [0.060, 0.385, 0.277], [0.112, 0.285, 0.274]], w: 0.074, root: 0.9 },
    { pts: [[-0.06, 0.46, 0.04], [-0.145, 0.462, 0.15], [-0.186, 0.365, 0.222], [-0.148, 0.240, 0.244]], w: 0.078, root: 0.9 }, { pts: [[0.08, 0.46, 0.04], [0.165, 0.457, 0.14], [0.208, 0.360, 0.204], [0.238, 0.242, 0.196]], w: 0.074, root: 0.9 },
    ...[1, -1].map((s): LockDef => ({ pts: [[s * 0.070, 0.480, 0.030], [s * 0.196, 0.452, 0.096], [s * 0.256, 0.350, 0.118], [s * 0.276, 0.215, 0.084]], w: 0.066, root: 1, belly: 0.45, steps: 6 })),
  ], sides: LockDef[] = [1, -1].flatMap((s): LockDef[] => [lick(s * 0.13, 0.38, 0.0, [s * 0.15, 0.04, 0.01], [s * 0.60, 0.78, -0.16], 0.36, 0.096, s * 0.055), lick(s * 0.15, 0.30, -0.02, [s * 0.13, -0.03, 0.02], [s * 0.82, 0.52, -0.22], 0.28, 0.082, s * -0.045), { pts: [[s * 0.150, 0.420, 0.030], [s * 0.244, 0.330, 0.116], [s * 0.262, 0.180, 0.128], [s * 0.214, 0.030, 0.150]], w: 0.070, root: 1, belly: 0.4 }, { pts: [[s * 0.190, 0.330, -0.030], [s * 0.268, 0.230, 0.020], [s * 0.280, 0.120, 0.030], [s * 0.262, 0.000, 0.060]], w: 0.066, root: 1, steps: 6 }, lick(s * 0.13, 0.20, -0.08, [s * 0.11, -0.05, -0.06], [s * 0.70, 0.30, -0.60], 0.22, 0.080, s * 0.035, { steps: 6 })]);
  const back: LockDef[] = [lick(0, 0.36, -0.12, [0, 0.06, -0.18], [-0.06, 0.66, -0.74], 0.42, 0.132, 0.065, { ...B, steps: 8 }), lick(-0.08, 0.28, -0.12, [-0.08, 0.00, -0.15], [-0.44, 0.46, -0.76], 0.34, 0.110, 0.050, B), lick(0.08, 0.28, -0.12, [0.08, 0.00, -0.15], [0.46, 0.44, -0.76], 0.33, 0.110, -0.050, B), lick(0, 0.20, -0.12, [0, -0.06, -0.14], [0.02, 0.20, -0.96], 0.28, 0.112, 0.040, B), ...[1, -1].map((s) => lick(s * 0.06, 0.15, -0.10, [s * 0.05, -0.07, -0.09], [s * 0.30, -0.10, -0.94], 0.20, 0.084, s * 0.03, { steps: 6 }))];
  /* fire has no band of light round the head: band 3 is never reached */ hair(b, [...crown, ...sides, ...back], FIRE(), d, { mat: M.flame, centre: c, band: 3 }); hair(b, horns, FIRE(1.15), d, { mat: M.flame, centre: [0, 0.45, 0.0], band: 3 }); hair(b, fringe, FIRE(0.72), d, { mat: M.flame, centre: c, band: 3 });
  b.add(ball(0.258, 10, 0.98, 0.98), { bone: 'head', at: [0, 0.285, -0.030], mat: M.flat, color: '#d8360e', ao: '', keep: (p) => p.y > -0.18 && (p.z < 0.06 || p.y > 0.14) });
  // ---- a dark shirt without sleeves, a wide short jacket over it: collar up, edges singed and still alight
  const sk = (_u: number, _v: number, p: THREE.Vector3): [string, string, number] => ['chest', 'hips', 0.75 * (1 - smooth(0.46, 0.60, p.y))];
  b.add(loft([{ y: 0.440, w: 0.096, f: 0.088 }, { y: 0.500, w: 0.098, f: 0.088 }, { y: 0.640, w: 0.114, f: 0.098 }, { y: 0.750, w: 0.110, f: 0.088 }, { y: 0.790, w: 0.056, f: 0.056 }], { seg: 12, sub: 1 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.47, 0.55, p.y)], mat: M.cloth, color: CHAR, ao: 'body' });
  const J = (u: number, v: number, o: THREE.Vector3): void => { const a = lerp(-2.50, 2.50, u), y = lerp(0.780, 0.488, v), fr = Math.abs(u * 2 - 1), r = lerp(0.090, 0.160, smooth(0, 0.34, v)) + 0.030 * v * v + 0.030 * smooth(0.82, 1, fr) * v + drape(u, v, 4, 0.006); o.set(Math.sin(a) * r * 1.10, y - 0.014 * Math.cos(a) + 0.020 * smooth(0.7, 1, fr) * v, -Math.cos(a) * r * 0.98 + 0.004); };
  b.add(sheet(J, 14, 5, { thick: 0.022, flip: true }), { bone: 'chest', abs: true, skin: sk, mat: M.cloth, color: MUST, ao: 'body', aoMul: 0.7, pat: 'zigzag', pal: 'ink', fold: 9, uv: (_p, u, v) => [u, (1.0 - v) * 1.05] });
  b.add(sheet((u, v, o) => { J(u, 1.0 + v * 0.055, o); o.x *= 1.012; o.z *= 1.012; }, 14, 1, { thick: 0.012, flip: true }), { bone: 'chest', abs: true, skin: sk, mat: M.glow, glow: 0.8, color: EMBER, ao: '' });
  for (const s of [1, -1]) b.add(plate([[0, 0], [0.070, 0.010], [0.082, 0.078], [0.026, 0.060]], 0.020, 0.005).scale(s, 1, 1), { bone: 'chest', abs: true, at: [s * 0.040, 0.706, 0.116], rot: [0.10, s * 0.55, 0], scale: [1, 1, 1], mat: M.cloth, color: '#ffd468', ao: '', fine: true });
  // ---- arms: sleeves rolled above the elbow, skin, and from there on charcoal
  const jag = (k: number) => (p: THREE.Vector3, a: number, v: number): void => { p.y += 0.016 * Math.sin(a * 3 + k) * v + 0.008 * Math.sin(a * 7 + k) * v; };
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.06, 0.038], [0.03, 0.060], [0.24, 0.062], [0.40, 0.064]], { mat: M.cloth, color: MUST, ao: '', seg: 8 }); limb(b, d, 'arm', s, [[0.30, 0.034], [0.55, 0.035], [0.80, 0.030], [0.96, 0.026]], { mat: M.skin, color: SKIN, ao: '', seg: 8 });
    b.add(loft([{ y: -0.118, w: 0.044 }, { y: -0.124, w: 0.072 }, { y: -0.150, w: 0.074 }, { y: -0.156, w: 0.044 }], { seg: 10, sub: 1 }), { bone: 'armU' + t, mat: M.cloth, color: '#ffd468', ao: '', fine: true });
    b.add(loft([{ y: -0.172, w: 0.031 }, { y: -0.120, w: BARE[0] + 0.004 }, { y: -0.062, w: BARE[1] + 0.009 }], { seg: 9, sub: 1, warp: jag(s), wall: 0.006 }), { bone: 'armL' + t, mat: M.cloth, color: CHAR, ao: '', pat: 'ember', pal: 'orange', uv: (_p, u, v) => [u * 2.4, v * 2.0 + s] });
    hand(b, s, 1.06, CHAR, M.cloth, false, { tips: EMBER });
    // ---- shorts, knees, charcoal again, and no shoes: he has tried
    limb(b, d, 'leg', s, [[-0.04, 0.058], [0.08, 0.078], [0.30, 0.088], [0.34, 0.080]], { mat: M.cloth, color: SHORT, ao: '', seg: 9 }); b.add(loft([{ y: -0.126, w: 0.056 }, { y: -0.120, w: 0.092 }, { y: -0.094, w: 0.090 }, { y: -0.088, w: 0.070 }], { seg: 10, sub: 1 }), { bone: 'legU' + t, mat: M.cloth, color: '#7a5b63', ao: '', fine: true });
    limb(b, d, 'leg', s, [[0.26, 0.040], [0.50, 0.040], [0.64, 0.038], [0.98, 0.030]], { mat: M.skin, color: SKIN, ao: '', seg: 8 });
    b.add(loft([{ y: -0.196, w: 0.034 }, { y: -0.110, w: 0.039 }, { y: -0.038, w: 0.047 }], { seg: 9, sub: 1, warp: jag(s + 2), wall: 0.006 }), { bone: 'legL' + t, mat: M.cloth, color: CHAR, ao: '', pat: 'ember', pal: 'orange', uv: (_p, u, v) => [u * 2.6, v * 2.4 + s * 2] });
    b.add(loft([{ y: -0.202, w: 0.034 }, { y: -0.198, w: 0.049 }, { y: -0.150, w: 0.052 }, { y: -0.118, w: 0.050 }, { y: -0.112, w: 0.038 }], { seg: 9, sub: 1, warp: (p) => { p.y += p.x * 0.22; } }), { bone: 'legL' + t, mat: M.cloth, color: CLOTH, ao: '', pat: 'stripes', pal: 'brown', uv: (_p, u, v) => [0, 0.28 + 0.045 * Math.sin(u * 6.28) + Math.floor(v * 2.99) * 0.2] });
    shoe(b, s, { w: 0.056, len: 0.128, h: 0.084, sole: 0.012, color: CHAR, soleColor: EMBER, toe: 0.006, mat: M.cloth, point: 0.05, pat: 'ember', pal: 'orange' }); for (let i = 0; i < 4; i++) b.add(ball(i ? 0.0165 : 0.0225, 6, 0.85, 1.25), { bone: 'foot' + t, at: [s * (-0.032 + i * 0.023), -0.068, 0.126 - i * i * 0.0045], mat: M.cloth, color: CHAR, ao: '', fine: true });
  });
  b.add(loft([{ y: 0.424, w: 0.110, f: 0.102 }, { y: 0.470, w: 0.118, f: 0.106 }, { y: 0.505, w: 0.104, f: 0.092 }], { seg: 12, sub: 1, bot: true, top: true }), { bone: 'hips', abs: true, mat: M.cloth, color: SHORT, ao: '' }); b.add(loft([{ y: 0.484, w: 0.102, f: 0.090 }, { y: 0.488, w: 0.114, f: 0.101 }, { y: 0.508, w: 0.112, f: 0.099 }, { y: 0.512, w: 0.100, f: 0.088 }], { seg: 12, sub: 1 }), { bone: 'hips', abs: true, mat: M.leather, color: '#a2502c', ao: '', fine: true });
  b.add(plate([[0, 0.044], [0.020, 0.014], [0.030, -0.010], [0.018, -0.032], [0, -0.038], [-0.020, -0.030], [-0.029, -0.006], [-0.014, 0.004]], 0.016, 0.005), { bone: 'hips', abs: true, at: [0.004, 0.496, 0.106], mat: M.gold, color: '#f0b93f', ao: '', fine: true });
  // ---- the scarf, wound twice; two long tails
  b.add(tube([[-0.030, 0.012, -0.112], [-0.096, 0.012, -0.072], [-0.118, 0.0, 0.0], [-0.088, -0.018, 0.078], [0, -0.028, 0.114], [0.088, -0.018, 0.078], [0.118, 0.0, 0.0], [0.090, 0.014, -0.078], [-0.020, 0.022, -0.114]], (t) => 0.047 + 0.005 * Math.cos(t * 25), 7, 14, 0.95, [0, 1, 0]), { bone: 'chest', abs: true, at: [0, d.neckY + 0.002, 0], mat: M.cloth, tint: true, ao: 'body', aoMul: 0.6 }); b.add(ball(0.044, 7, 1, 0.8), { bone: 'chest', abs: true, at: [-0.050, SC + 0.008, -0.126], mat: M.cloth, tint: true, ao: '' });
  ribbon(b, 'scarfA', 4, CHAINS[2].pts, (t) => 0.034 + 0.034 * t, { mat: M.cloth, tint: true, ao: '', side: [1, 0, 0.1], cut: 0.22, nv: 8, pat: 'zigzag', pal: 'ink', uv: (_p, u, v) => [u * 0.28, (1 - v) * 2.6] });
  ribbon(b, 'scarfB', 3, CHAINS[3].pts, (t) => 0.032 + 0.028 * t, { mat: M.cloth, tint: true, color: '#e6e0e8', ao: '', side: [1, 0, -0.1], cut: 0.22, nv: 6, pat: 'zigzag', pal: 'ink', uv: (_p, u, v) => [u * 0.28, (1 - v) * 2.0] });
  // ---- what he makes with his hands: a spark between two fingers, a small light with bad intentions
  b.add(plate(star4(0.170, 0.026), 0.010, 0), { bone: 'snap', mat: M.glow, color: '#fff2b8', ao: '', glow: 1.3, fine: true }); b.add(plate(star4(0.090, 0.018), 0.012, 0).rotateZ(0.785), { bone: 'snap', mat: M.glow, color: '#ff9a2e', ao: '', glow: 1.2, fine: true });
  b.add(loft([{ y: -0.062, w: 0 }, { y: -0.044, w: 0.044 }, { y: -0.004, w: 0.060 }, { y: 0.036, w: 0.044, x: 0.008 }, { y: 0.078, w: 0.020, x: -0.006 }, { y: 0.120, w: 0, x: 0.014 }], { seg: 9, sub: 1 }), { bone: 'wisp', mat: M.glow, color: WISP, ao: '', glow: 0.9, fine: true }); for (const s of [1, -1]) b.add(ball(0.012, 6, 1.7, 0.5), { bone: 'wisp', at: [s * 0.022, -0.002, 0.056], mat: M.flat, color: '#1c2c52', ao: '', ink: 0, fine: true });
  for (let i = 0; i < PRINTS; i++) b.add(sheet((u, v, o) => { const w = (0.031 + 0.011 * Math.cos((v - 0.20) * 7.2)) * Math.pow(Math.sin(Math.PI * (0.10 + 0.80 * v)), 0.45); o.set((0.5 - u) * 2 * w, 0, lerp(0.085, -0.070, v)); }, 2, 5, { single: true }), { bone: 'print' + i, mat: M.glow, color: i & 1 ? '#ff6a1e' : '#ff8a2a', ao: '', glow: 0.9, fine: true });
  props(b, d);
}
const star4 = (r: number, q: number): [number, number][] => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, k = i % 2 ? q : r; return [Math.sin(a) * k, Math.cos(a) * k]; });
function build(b: FigureBuilder, d: Dims): void {
  flintBody(b, d);
  // ---- bow: a branch from last night's fire, black, with the glow in its cracks and a flame at either end
  bowLimbs(b, W, { mat: M.cloth, color: (_p, _u, v) => (v > 0.86 ? '#e0521c' : COAL), pts: [[0, 0, 0.006], [0, 0.10, 0.038], [0, 0.22, 0.020], [0, 0.34, -0.050], [0, 0.44, -0.110], [0.01, 0.53, -0.128]], r: (t) => lerp(0.035, 0.012, t) + 0.0055 * Math.sin(t * 15), flat: 0.9, steps: 12, pat: 'ember', pal: 'orange' });
  for (const sg of [1, -1]) { const lb = { bone: sg > 0 ? 'limbU' : 'limbL', ao: '' } as const; b.add(lock([[0, sg * 0.445, -0.118], [0.004, sg * 0.520, -0.128], [0.010, sg * 0.590, -0.105], [-0.008, sg * 0.670, -0.150]], { w: 0.036, th: 0.9, root: 0.6, belly: 0.3, steps: 6, up: [1, 0, 0.2] }), { ...lb, abs: true, at: [0, 1, 0], mat: M.glow, glow: 0.9, color: (_p, _u, v) => (v < 0.45 ? '#ff6a1a' : FLARE) }); b.add(tube([[0, sg * 0.21, 0.020], [0.016, sg * 0.262, 0.052], [0.006, sg * 0.300, 0.078]], (t) => lerp(0.015, 0.007, t), 5, 3), { ...lb, abs: true, at: [0, 1, 0], mat: M.cloth, color: COAL, fine: true }); }
  b.add(lathe([[0.030, -0.066], [0.039, -0.056, 0], [0.039, 0.056, 0], [0.030, 0.066]], 8), { bone: 'bow', at: [0, 0, 0.014], mat: M.cloth, tint: true, ao: '', pat: 'stripes', pal: 'ink', uv: (_p, u, v) => [0, v * 0.6 + u * 0.2] });
  strings(b, 0.0060, '#ffb04a', M.glow); arrow(b, 'arrow', { head: false, len: 0.42, r: 0.0100, shaft: '#ffd766', matShaft: M.glow, vanes: 0 });
  const A = { bone: 'arrow', mat: M.glow, ao: '' } as const, along = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(Math.PI / 2); b.add(along(loft([{ y: 0.330, w: 0 }, { y: 0.372, w: 0.030, f: 0.022 }, { y: 0.420, w: 0.036, f: 0.026 }, { y: 0.470, w: 0.020, f: 0.015 }, { y: 0.540, w: 0 }], { seg: 7, sub: 1 })), { ...A, color: '#ff7a1e' }); b.add(along(lathe([[0, 0.420], [0.017, 0.470, 0], [0, 0.580]], 5)), { ...A, color: '#fff3c0', glow: 1.2 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); b.add(lock([[x * 0.006, y * 0.006, 0.150], [x * 0.036, y * 0.036, 0.095], [x * 0.044, y * 0.044, 0.040], [x * 0.080, y * 0.080, -0.040]], { w: 0.022, th: 0.5, root: 0.4, belly: 0.3, steps: 4, seg: 4, up: [x, y, 0] }), { ...A, color: i ? '#ff8a24' : FLARE, fine: true }); }
}
const curl = track([0, 0], [0.30, 1, 'io'], [0.50, 1.05], [0.60, -0.55, 'out'], [0.80, -0.55], [0.98, 0]);
/** the bow goes across his back while both hands are busy */
const sling = (p: Pose, k: number): void => { p.bx = lerp(p.bx, 0.10, k); p.by = lerp(p.by, -0.30, k); p.bz = lerp(p.bz, -0.74, k); p.bp = lerp(p.bp, 0, k); p.bw = lerp(p.bw, 0, k); p.br = lerp(p.br, 0.80, k); p.dr = 0; p.ar = 0; };
const burn = (f: HeroFigure, v: number): void => { f.st.burn = Math.max(f.st.burn ?? 0, v); };
/** Flare Up: a snap of the fingers over his shoulder. He does not look. He knows. */
const snap: Perf = { dur: 0.68, in: 0.05, out: 0.20, wait: 0.12, run(p, t, f) {
  const ar = f.arNow, up = smooth(0, 0.11, t), s = t > 0.17 ? ring(t - 0.17, 4.2, 9) : 0, cool = smooth(0.20, 0.30, t); p.uy = ar; p.cy = ar + 0.95 * up; p.ny = ar + lerp(0.5, 1.45, up); p.nr = -0.16 * up; p.np = 0.06 - 0.10 * s; p.cp = -0.08 * up - 0.10 * s; p.cr = 0.08 * up; p.hyw = 0.25 * up; p.hr = 0.05 * up;
  p.rn = 0; p.dr = p.ar = 0; p.rx = lerp(-0.55, -0.66, up); p.ry = lerp(-0.60, 0.46, up) + 0.16 * s; p.rz = lerp(0.1, 0.66, up) + 0.05 * s; p.er = 0.35; p.pr = t < 0.17 ? 1 : 0.55; p.gr = t < 0.17 ? 1 : 0.2; p.wr = t < 0.17 ? -0.25 : 0.45; p.bx = 0.82; p.by = -0.62; p.bz = 0.02; p.bp = 1.0; p.br = -0.2; p.flz += 0.05 * up; p.frz -= 0.05 * up; p.frp += 0.35 * up; p.hy += 0.018 * s;
  f.st.snap = t > 0.165 && t < 0.30 ? 1 - smooth(0.20, 0.30, t) : 0; if (t > 0.17) burn(f, 0.9 * (1 - cool * 0.5)); f.want = t > 0.17 && t < 0.42 ? 'proud' : 'smirk'; f.gaze = [0.9, -0.2]; if (f.cue(0.17)) f.kick(1.9); } };
/** Strike: he drags his own head along the ground, and comes up burning */
const strike: Perf = { dur: 0.86, in: 0.05, out: 0.22, wait: 0.10, run(p, t, f) {
  const go = smooth(0, 0.10, t), fl = smooth(0.30, 0.40, t); p.cp = lerp(1.55, -0.22, fl); p.hp = lerp(0.85, 0, fl); p.np = lerp(1.45, -0.18, fl); p.ny = p.cy = 0; p.uy = 0; p.hy = lerp(-0.16, 0.03, fl); p.hz = lerp(0.05, 0, fl); p.lift = Math.sin(clamp01((t - 0.34) / 0.36) * Math.PI) * 0.22; p.nr = Math.sin(t * 60) * 0.05 * (1 - fl); p.bx = 0.9; p.by = lerp(0.2, 0.62, fl); p.bz = lerp(-0.8, 0.1, fl); p.bp = 1.2; p.rx = -0.95; p.ry = lerp(0.3, 0.80, fl); p.rz = lerp(-0.7, 0.1, fl); p.er = 0.8; p.rn = 0; p.dr = 0; p.ar = 0; p.gr = lerp(-0.6, 1, fl);
  p.flz = lerp(-0.40, 0.12, fl); p.fly = 0.10 * (1 - fl) + 0.10 * p.lift * 5 * 0.5; p.flp = lerp(1.3, 0.3, fl); p.frz = lerp(-0.18, -0.12, fl); p.frp = lerp(0.8, 0.5, fl); if (t > 0.10 && t < 0.34) { f.rush = 1; f.rushDir = 0; } burn(f, 1.3 * go); f.want = fl > 0.4 ? 'joy' : 'effort'; if (f.cue(0.34)) f.kick(2.6); if (f.cue(0.70)) f.kick(-1.8); } };
/** Will-o'-the-Wisp: he breathes on something in his cupped hands until it opens its eyes, and lets it go */
const wisp: Perf = { dur: 1.05, in: 0.07, out: 0.26, wait: 0.20, run(p, t, f) {
  const ar = f.arNow, cup = smooth(0, 0.14, t) * (1 - smooth(0.50, 0.60, t)), inh = smooth(0.06, 0.20, t) * (1 - smooth(0.22, 0.28, t)), blow = smooth(0.22, 0.30, t) * (1 - smooth(0.44, 0.50, t)), go = smooth(0.50, 0.64, t); p.uy = ar; p.cy = ar; p.ny = ar; sling(p, 1); p.lb = 0; p.rn = 0;
  p.lx = lerp(0.14, 0.50, go); p.rx = lerp(-0.14, -0.50, go); p.ly = p.ry = lerp(0.16 + 0.10 * inh, 0.34, go); p.lz = p.rz = lerp(0.62 - 0.06 * inh, 0.86, go); p.lx = lerp(0.5, p.lx, cup + go * (1 - cup)); p.rx = lerp(-0.5, p.rx, cup + go * (1 - cup)); p.el = p.er = lerp(0.30, 0.15, go); p.gl = p.gr = lerp(0.10, -0.9, go); p.wl = p.wr = lerp(-0.45, -0.25, go);
  p.cp = 0.06 - 0.20 * inh + 0.26 * blow - 0.16 * go; p.np = 0.34 * cup - 0.20 * inh + 0.06 * blow - 0.16 * go; p.hy = -0.03 * cup + 0.03 * inh - 0.02 * blow + 0.02 * go; p.hz = 0.02 * blow; p.flp += 0.35 * go; p.frp += 0.35 * go; f.want = inh > 0.5 ? 'proud' : blow > 0.3 || (t > 0.2 && t < 0.5) ? 'dizzy' : go > 0.3 ? 'joy' : 'smirk';
  f.st.wisp = smooth(0.24, 0.46, t) * (1 - smooth(0.74, 0.88, t)); f.st.wispGo = smooth(0.52, 0.90, t); if (f.cue(0.24)) f.kick(0.8); if (f.cue(0.54)) f.kick(1.4); } };
export const flint: HeroSpec = {
  id: 'flint', name: 'Flint', dims: D, weapon: W, face: FACE,
  style: { cycle: 2.15, stride: 0.50, lift: 0.24, bounce: 0.046, lean: 0.34, width: 0.85, sway: 1.25, stance: 0.096 },
  bones: [{ name: 'snap', parent: 'handR', at: [-D.shoulderW, D.shoulderY - D.armU - D.armL - 0.08, 0.02] }, { name: 'wisp', parent: 'fig', at: [0, 1, 0] }, ...Array.from({ length: PRINTS }, (_, i) => ({ name: 'print' + i, parent: 'fig', at: [0, 0, 0] as [number, number, number] }))], chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.17, 0], r: 0.150 }, { bone: 'chest', at: [0, 0.02, 0], r: 0.165 }, { bone: 'hips', at: [0, -0.10, 0], r: 0.14 }], build,
  idle(p, t, f) {
    // cannot stand still: bounces on his toes, scratches his head so that it sparks, twirls the bow
    const bo = Math.abs(Math.sin(f.t * 3.3)); p.hy += 0.012 * bo - 0.008; p.cp += 0.03; p.np -= 0.04 * bo; p.bx = 0.86; p.by = -0.72; p.bz = 0.24; p.bp = 0.85 + Math.sin(f.t * 3.3) * 0.06; p.br = -0.15; p.rx = -0.62; p.ry = -0.80 + 0.03 * bo; p.rz = 0.12; p.nr += Math.sin(f.t * 1.65) * 0.07; f.want = 'smirk';
    const c = t % 8.5, sc = smooth(3.0, 3.2, c) * (1 - smooth(4.7, 5.0, c)); if (sc > 0) { const s = Math.sin(c * 26) * 0.05; p.rx = lerp(p.rx, -0.62, sc); p.ry = lerp(p.ry, 1.02 + s, sc); p.rz = lerp(p.rz, 0.10 + s, sc); p.er = sc; p.nr += 0.20 * sc; f.want = 'effort'; f.st.itch = sc; } else f.st.itch = 0;
    const sp = smooth(6.2, 6.4, c) * (1 - smooth(7.4, 7.6, c)); if (sp > 0) { p.br += c > 7.4 ? 12.566 : (c - 6.2) * 10.472; p.bx = lerp(p.bx, 0.75, sp); p.by = lerp(p.by, -0.15, sp); p.bz = lerp(p.bz, 0.75, sp); p.bp = lerp(p.bp, 0, sp); p.ny += 0.3 * sp; f.want = 'joy'; }
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.92; p.by = -0.32 + Math.abs(w) * 0.06; p.bz = -0.25 - w * 0.25; p.bp = 1.25; p.br = 0.35; p.rx = -0.75; p.ry = -0.30; p.rz = -0.25 + w * 0.55; p.er = 0.5; },
  dash(p, f) { /* head down, both arms behind him, and the hair does the rest */ p.cp = 1.12; p.hp = 0.72; p.np = -0.42; p.bx = 0.66; p.by = 0.06; p.bz = -0.86; p.bp = -0.35; p.br = 0.9; p.rx = -0.66; p.ry = 0.10; p.rz = -0.90; p.gr = -0.8; burn(f, 0.8); },
  perf: {
    a: snap, b: strike, c: wisp,
    /** Bonfire: curls up tight, spins, holds his breath, and goes off */
    r: { dur: 1.2, in: 0.07, out: 0.24, run(p, t, f) {
      const c = curl(t), k = Math.max(0, c), x = Math.max(0, -c); p.spin = smooth(0.05, 0.50, t) ** 1.6 * Math.PI * 4; p.hy = -0.19 * k; p.lift = 0.10 * smooth(0.2, 0.5, t) * (1 - smooth(0.80, 0.93, t)) + 0.44 * Math.sin(clamp01((t - 0.50) / 0.42) * Math.PI); p.cp = 0.75 * k - 0.42 * x; p.np = 0.70 * k - 0.45 * x; p.uy = p.cy = 0; p.ny = 0; p.rn = 0; p.ar = p.dr = 0; p.bx = lerp(0.35, 1.25, x * 1.8); p.by = lerp(-0.35, 0.45, x * 1.8); p.bz = lerp(0.55, -0.1, x * 1.8); p.bp = 0.9; p.rx = lerp(-0.35, -1.25, x * 1.8); p.ry = lerp(-0.35, 0.45, x * 1.8); p.rz = lerp(0.55, -0.1, x * 1.8); p.el = p.er = 0.8; p.gr = lerp(1, -1, x * 1.8);
      p.flz = 0.10 * k; p.fly = 0.16 * k + 0.10 * x; p.frz = 0.10 * k; p.fry = 0.16 * k + 0.10 * x; p.flx = 0.14 * x * 1.8; p.frx = -0.14 * x * 1.8; p.flp = p.frp = 0.8 * x; f.want = k > 0.2 ? 'effort' : 'shout'; burn(f, 0.6 + 1.4 * smooth(0.1, 0.5, t)); if (f.cue(0.50)) f.kick(3.4); if (f.cue(0.92)) f.kick(-2.6); } },
    /** waves with the whole arm, and sparks with it */
    hello: { dur: 1.5, in: 0.10, out: 0.26, run(p, t, f) { const w = Math.sin(t * 17), o = smooth(0, 0.12, t) * (1 - smooth(1.15, 1.4, t)), h = Math.abs(Math.sin(t * 7.2)); p.rn = 0; p.dr = p.ar = 0; p.uy = p.cy = 0; p.rx = lerp(-0.6, -1.02 + 0.14 * w, o); p.ry = lerp(-0.6, 0.48, o); p.rz = lerp(0.1, 0.30, o); p.er = 0.8; p.gr = -0.9 * o; p.wr = 0.3 * w * o; p.cr = 0.10 * o; p.nr = 0.16 * o; p.np = -0.10 * o; p.lift += 0.05 * h * o; p.hy -= 0.02 * (1 - h) * o; burn(f, 0.5 * o); f.want = 'joy'; f.gaze = [0, 0.3]; if (f.cue(0.05)) f.kick(1.4); } },
    /** jumps, lands, points at himself with both thumbs, jumps again */
    victory: { dur: 9, hold: true, in: 0.10, run(p, t, f) {
      const c = t % 1.9, h = Math.sin(clamp01((c - 0.12) / 0.42) * Math.PI), d = smooth(0, 0.10, c) * (1 - smooth(0.10, 0.16, c)) + smooth(0.50, 0.56, c) * (1 - smooth(0.60, 0.74, c)), w = smooth(0.66, 0.82, c) * (1 - smooth(1.70, 1.86, c)), b = Math.abs(Math.sin(f.t * 6)); sling(p, 1); p.lb = p.rn = 0; p.lift += 0.42 * h; p.hy -= 0.10 * d - 0.010 * b * w; p.uy = p.cy = 0.12 * w; p.ny = -0.08 * w; p.np = -0.26 * h - 0.10 * w; p.cp = -0.16 * h + 0.16 * d - 0.14 * w; p.nr = 0.12 * w * Math.sin(f.t * 3);
      p.lx = lerp(lerp(0.60, 0.72, h), 0.34, w); p.rx = -p.lx; p.ly = p.ry = lerp(lerp(-0.5, 0.86, h), -0.12, w); p.lz = p.rz = lerp(0.15, 0.42, w); p.el = p.er = lerp(0.6, 0.9, w); p.gl = p.gr = 1; p.flz = 0.10 * h; p.fly = 0.16 * h; p.flp = 0.6 * h; p.frz = -0.14 * h; p.fry = 0.10 * h; p.frp = 0.9 * h; burn(f, 0.5 + 0.9 * h); f.want = w > 0.4 ? 'smirk' : 'joy'; if (f.cue(0.13)) f.kick(2.4); if (f.cue(0.55)) f.kick(-2.0); } },
  },
  late(f, dt) { // how much of him is on fire: alight at rest, a flare when he shoots, a roar when he means it
    const S = f.st; S.burn = damp(S.burn ?? 0, 0, 2.4, dt); const want = 0.66 + 0.24 * f.aimW + 0.10 * f.mv + (S.itch ?? 0) * 0.35 + S.burn; S.fire = damp(S.fire ?? 0.66, want, want > (S.fire ?? 0) ? 14 : 3.5, dt); f.ember = Math.min(1.30, S.fire * (0.94 + 0.06 * Math.sin(f.t * 13) * Math.sin(f.t * 7.7))); f.glow = 0.95 + 0.25 * Math.min(1, S.burn);
    const r = f.rig, n = r.index('snap'), w = r.index('wisp'); if (f.perf?.name !== 'a' && f.perf?.name !== 'q') S.snap = 0; if (f.perf?.name !== 'c') S.wisp = 0;
    if ((S.snap ?? 0) > 0.02) { r.fk(n, 0, 0, 0); r.set(n, r.pos[n], FLAT, V.setScalar(0.5 + 0.9 * S.snap)); } else r.hide(n);
    if ((S.wisp ?? 0) > 0.02) { const a = r.pos[f.bi.handL], b = r.pos[f.bi.handR], g = S.wispGo ?? 0, y = f.arNow; V2.addVectors(a, b).multiplyScalar(0.5); V2.x += Math.sin(y) * (0.13 + 0.36 * g); V2.z += Math.cos(y) * (0.13 + 0.36 * g); V2.y += 0.045 + 0.34 * g + 0.02 * Math.sin(f.t * 9); Q.setFromAxisAngle(UP, y + 0.25 * Math.sin(f.t * 7)); r.set(w, V2, Q, V.set(S.wisp, S.wisp * (1 + 0.10 * Math.sin(f.t * 17)), S.wisp).multiplyScalar(1.45)); } else r.hide(w);
    // wherever he puts a foot down the ground glows for half a second
    let T = trails.get(f); if (!T) trails.set(f, T = Array.from({ length: PRINTS }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), age: 9 })));
    for (const t of T) { t.age = f.frame.teleport ? 9 : t.age + dt; if (t.age < GLOWS) { t.p.applyMatrix4(f.frame.m); t.q.premultiply(f.frame.q); } }
    for (const [k, b] of [['stL', f.bi.footL], ['stR', f.bi.footR]] as const) { const y = r.pos[b].y, dn = S[k] ? y < D.ankleY + 0.055 : y < D.ankleY + 0.018; if (dn && !S[k] && f.mv > 0.4) { S.nx = ((S.nx ?? 0) + 1) % PRINTS; S[k + 'n'] = S.nx; T[S.nx].age = 0; }
      const t = T[S[k + 'n'] ?? 0]; if (dn && t.age < 0.08) { V.set(0, 0, 1).applyQuaternion(r.quat[b]); t.q.setFromAxisAngle(UP, Math.atan2(V.x, V.z)); t.p.set(r.pos[b].x + V.x * 0.03, 0.010, r.pos[b].z + V.z * 0.03); } S[k] = dn ? 1 : 0; } // the sole settles for a moment before it marks
    T.forEach((t, i) => { const b = r.index('print' + i); if (t.age >= GLOWS) { r.hide(b); return; } const k = Math.sqrt(1 - t.age / GLOWS); r.set(b, t.p, t.q, V.set(k * 1.15, 1, lerp(0.7, 1.15, k))); });
  },
};
const GLOWS = 0.6, V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), FLAT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
