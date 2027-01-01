/** Nål — she sews with light. A fitted bodice the colour of wine, a skirt of long petals with hoops of light turning under it, two hairpins that shine, and a half moon for a bow. She has never been seen to hurry. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, M, ball, lathe, link, loft, sheet, tube, type P3, type Skin } from './builder';
import { lodCount } from './shape';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { arrow, boot, bowLimbs, hair, hand, head, limb, props, ribbon, strings, type LockDef } from './parts';
import type { Dims, HeroSpec, Perf, WeaponDef } from './figure';
import { ring, track, type Pose } from './pose';
import { gem } from './tinn';

const D: Dims = { hipY: 0.555, hipW: 0.060, legU: 0.225, legL: 0.225, ankleY: 0.080, waistY: 0.600, neckY: 0.905, shoulderY: 0.840, shoulderW: 0.122, armU: 0.175, armL: 0.185, eyeY: 0.226, topY: 0.545 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.54, -0.150], tipL: [0, -0.54, -0.150], limbAt: 0.05, brace: 0.150, draw: 0.27, bend: 0.30, reach: [0.05, 0.02, 0.62] };
const SKIN = '#ffe3d6', HAIR = '#4e3268', TIPS = '#d8588e', WINE = '#7c2360', WINED = '#541b4a', PLUM = '#3b2350', SILVER = '#dfe6f6', GOLD = '#f0bf4e', ROSE = '#ff9fd2', ROSEL = '#ffd0ea';
const FACE: FaceStyle = {
  eye: { x: 0.095, w: 0.056, h: 0.047, inner: -0.006, outer: 0.006, peak: 0.34, square: 3.0, lash: 0.0155, wing: [0.021, 0.009], spikes: 2, crease: 0.011, colour: '#35193f' },
  iris: { w: 0.038, h: 0.050, top: '#7a1740', mid: '#d93a6e', low: '#ffb4c8', ring: '#4a1030', pupil: '#340a22' },
  brow: { y: 0.090, w: 0.042, t: 0.0105, arch: 0.011, colour: '#6d4a8a' }, mouth: { y: -0.106, w: 0.033, line: '#8e3452', lips: '#d84a6c' },
  skin: { base: SKIN, shade: '#e3a9a8', line: '#c4808a', blush: '#f07a94' },
  marks(g, s) { // a beauty mark under the left eye; she says it is a stitch
    g.fillStyle = '#6a3550'; g.beginPath(); g.ellipse(0.106, -0.070, 0.0060, 0.0060, 0, 0, 7); g.fill(); brush(g, (t) => [0.002 + 0.004 * t, -0.052 - 0.012 * t], (t) => 0.0045 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
  },
};
/** hair that has been dipped in rose */
const HC = new THREE.Color(HAIR), TC = new THREE.Color(TIPS), MC = new THREE.Color(), dip = (from: number) => (_p: THREE.Vector3, _u: number, v: number): THREE.Color => MC.copy(HC).lerp(TC, smooth(from, 0.98, v));
const LEGS = [['legUL', 'legLL', 'footL'], ['legUR', 'legLR', 'footR']] as const, im = new THREE.Matrix4(), kn = new THREE.Vector3(), fw = new THREE.Vector3(), hp = new THREE.Vector3(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]], N = 8, WY = 0.590, pa = (i: number): number => ((i + 0.5) / N) * TAU;
/** the line every petal follows from the waist to the hem: [radius, height], v from 0 to 1 */
const fall = (v: number): [number, number] => { const q = 1 - v; return [q * q * 0.086 + 2 * q * v * 0.185 + v * v * 0.345, q * q * WY + 2 * q * v * 0.440 + v * v * 0.095]; };
const at = (a: number, v: number): P3 => { const [r, y] = fall(v); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
const CHAINS: ChainDef[] = [
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'lockL' : 'lockR', parent: 'head', pts: [L([s * 0.236, 0.180, 0.095]), L([s * 0.244, 0.020, 0.118]), L([s * 0.236, -0.150, 0.125]), L([s * 0.222, -0.300, 0.128])], hz: 1.7, damp: 0.24, lag: 0.030, max: 0.70, hang: 0.34 })),
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'ribL' : 'ribR', parent: 'head', pts: [L([s * 0.030, 0.100, -0.330]), L([s * 0.062, -0.020, -0.370]), L([s * 0.080, -0.160, -0.370]), L([s * 0.088, -0.310, -0.350])], hz: 1.4, damp: 0.30, lag: 0.075, max: 1.1, hang: 0.3, wave: 0.05, soft: 0.88 })),
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'tapeL' : 'tapeR', parent: 'chest', pts: [[s * 0.235, 0.835, -0.060], [s * 0.290, 0.730, -0.150], [s * 0.325, 0.590, -0.235], [s * 0.345, 0.440, -0.310], [s * 0.350, 0.300, -0.390]], hz: 1.25, damp: 0.34, lag: 0.070, max: 1.0, hang: 0.10, wave: 0.10, soft: 0.90 })),
  ...Array.from({ length: N }, (_, i): ChainDef => ({ name: 'pet' + i, parent: 'spool', pts: [at(pa(i), 0.06), at(pa(i), 0.52), at(pa(i), 1)], hz: 1.70, damp: 0.30, lag: Math.cos(pa(i)) > 0.2 ? 0.010 : 0.030, max: 0.62, soft: 0.84 })),
];
const hoop = (r: number, q: number, n: number): THREE.BufferGeometry => new THREE.TorusGeometry(r, q, 3, lodCount(n, 8));
const petal = (b: FigureBuilder, a: number, half: number, v1: number, out: number, skin: (v: number) => Skin, o: { color?: string; tint?: boolean; pal?: 'gold' | 'rose'; nu: number; nv: number; inner?: boolean }): void => {
  const f = (u: number, v: number, p: THREE.Vector3): void => { const w = half * lerp(0.62, 1, smooth(0, 0.45, v)) * (v < 0.55 ? 1 : Math.pow(Math.max(0, 1 - ((v - 0.55) / 0.45) ** 1.7), 0.80)), q = u * 2 - 1, [r, y] = fall(v * v1), k = r + out + 0.014 * (1 - q * q) * smooth(0, 0.4, v) + 0.010 * q + 0.012 * smooth(0.80, 1, v), g = a + q * w; p.set(Math.sin(g) * k, y + 0.012 * q * q * v, Math.cos(g) * k); };
  b.add(sheet(f, o.nu, o.nv, { thick: 0.013, flip: true, single: o.inner }), { fine: o.inner, bone: 'spool', abs: true, mat: M.cloth, color: o.color, tint: o.tint, ao: '', fold: -3, pat: 'hem', pal: o.pal ?? 'gold', uv: (_p, u, v) => [u, 0.03 + Math.min((1 - v) * 1.5, (1 - Math.abs(u * 2 - 1)) * 0.62)], skin: (_u, v) => skin(v) });
};
/** everything but what she carries */
export function naalBody(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: SKIN, cheek: 0.206, jaw: 0.034, chin: 0.002, full: 0.55, neck: 0.044 });
  // ---- hair: a straight fringe, two long side locks, and the rest gathered low in a knot
  const fr: LockDef[] = [-2, -1, 0, 1, 2].map((i): LockDef => ({ pts: [[i * 0.030, 0.535, 0.040], [i * 0.062, 0.485, 0.165 - Math.abs(i) * 0.010], [i * 0.076, 0.410, 0.236 - Math.abs(i) * 0.022], [i * 0.079, 0.352, 0.246 - Math.abs(i) * 0.026]], w: 0.048, root: 0.85, blunt: 0.80, belly: 0.6, th: 0.36, steps: 5 }));
  // each side lock is two: a long one that runs out to a point and a shorter one in front of it, both turning to rose at the ends
  const sd = [1, -1].flatMap((s): LockDef[] => [
    { pts: [[s * 0.176, 0.470, 0.030], [s * 0.250, 0.320, 0.070], [s * 0.262, 0.040, 0.092], [s * 0.232, -0.345, 0.108]], w: 0.054, root: 0.95, blunt: 0.10, belly: 0.34, th: 0.50, steps: 9, twist: s * 0.35, chain: [s > 0 ? 'lockL' : 'lockR', 3] },
    { pts: [[s * 0.160, 0.475, 0.070], [s * 0.232, 0.330, 0.126], [s * 0.230, 0.110, 0.158], [s * 0.196, -0.165, 0.166]], w: 0.043, root: 0.95, blunt: 0.10, belly: 0.34, th: 0.50, steps: 8, twist: s * -0.30, chain: [s > 0 ? 'lockL' : 'lockR', 3] }]);
  const tm = [1, -1].map((s): LockDef => ({ pts: [[s * 0.080, 0.535, 0.030], [s * 0.182, 0.462, 0.110], [s * 0.226, 0.350, 0.146], [s * 0.226, 0.190, 0.160]], w: 0.070, root: 0.8, blunt: 0.75, belly: 0.55, th: 0.36, steps: 6 })); // cheek-long, closes the temple
  hair(b, [...fr, ...tm], HAIR, d, { band: 0.44 }); hair(b, sd, dip(0.46), d, { band: 0.44 });
  b.add(loft([{ y: 0.060, w: 0.120, f: 0.02, b: 0.120, z: -0.110 }, { y: 0.085, w: 0.196, f: 0.07, b: 0.168, z: -0.085 }, { y: 0.200, w: 0.258, f: 0.175, b: 0.230, z: -0.030 }, { y: 0.330, w: 0.270, f: 0.175, b: 0.248, z: -0.012 }, { y: 0.440, w: 0.232, f: 0.150, b: 0.218, z: -0.006 }, { y: 0.522, w: 0.142, f: 0.110, b: 0.136, z: -0.004 }, { y: 0.562, w: 0, f: 0, b: 0, z: 0 }], { seg: 18, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: HAIR, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.15 || p.y > 0.44, uv: (p, u) => [Math.sin(u * 25.13) * 0.85, (p.y - 0.02) / 0.62], along: 0.35 });
  b.add(ball(0.118, 9, 0.86, 0.90), { bone: 'head', at: [0, 0.115, -0.282], mat: M.hair, color: HAIR, ao: 'head', aoMul: 0.5, uv: (p) => [p.x * 9, 0.5 + p.y * 2.2], along: 0.35 }); // the knot, with two strands laid over it
  hair(b, [{ pts: [[-0.080, 0.215, -0.235], [0.030, 0.235, -0.352], [0.115, 0.140, -0.360], [0.095, 0.020, -0.300]], w: 0.046, th: 0.55, root: 0.5, belly: 0.5, steps: 6 }, { pts: [[0.080, 0.205, -0.235], [-0.030, 0.170, -0.380], [-0.112, 0.085, -0.345], [-0.070, 0.005, -0.285]], w: 0.046, th: 0.55, root: 0.5, belly: 0.5, steps: 6 }, { pts: [[0.030, 0.040, -0.300], [0.055, -0.040, -0.330], [0.040, -0.130, -0.335], [0.085, -0.200, -0.300]], w: 0.030, root: 0.5, steps: 5 }], dip(0.60), d, { ao: '', band: 0.05 });
  // two pins of light, crossed through the knot; they stand out on either side of her head
  for (const s of [1, -1]) { const p0 = new THREE.Vector3(s * -0.215, -0.045, -0.300 - 0.018 * s), p1 = new THREE.Vector3(s * 0.385, 0.455, -0.215 - 0.018 * s), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, V.subVectors(p1, p0).normalize()), 'YXZ'), l = p0.distanceTo(p1), P = { bone: 'head', at: [p0.x, p0.y, p0.z] as [number, number, number], rot: [q.x, q.y, q.z] as [number, number, number], ao: '' } as const;
    b.add(lathe([[0, 0], [0.0125, 0.10, 0], [0.0115, l - 0.02, 0], [0, l]], 5), { ...P, mat: M.glow, color: ROSE, glow: 0.95 }); b.add(gem(4, [[0, l - 0.050], [0.040, l + 0.018], [0, l + 0.120]]), { ...P, mat: M.crystal, color: '#ff78bc' }); b.add(lathe([[0.012, l - 0.064], [0.026, l - 0.056, 0], [0.026, l - 0.036, 0], [0.012, l - 0.028]], 7), { ...P, mat: M.gold, color: GOLD }); }
  b.both((s, t) => { ribbon(b, 'rib' + t, 3, CHAINS[s > 0 ? 2 : 3].pts, (q) => 0.024 + 0.022 * q, { mat: M.cloth, tint: true, color: s > 0 ? '#ffffff' : '#e4dce8', ao: '', side: [1, 0, 0], cut: 0.18, nv: 7 }); });
  // ---- bare shoulders, a ribbon at the throat, a bodice that fits
  b.add(loft([{ y: 0.740, w: 0.112, f: 0.088 }, { y: 0.800, w: 0.118, f: 0.084 }, { y: 0.838, w: 0.100, f: 0.070 }, { y: 0.866, w: 0.060, f: 0.052 }, { y: 0.884, w: 0.042, f: 0.044 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, mat: M.skin, color: SKIN, ao: 'body', aoMul: 0.6 });
  b.add(loft([{ y: 0.878, w: 0.040, f: 0.040 }, { y: 0.882, w: 0.050, f: 0.050 }, { y: 0.910, w: 0.050, f: 0.050 }, { y: 0.914, w: 0.040, f: 0.040 }], { seg: 12, sub: 1 }), { bone: 'chest', abs: true, mat: M.velvet, color: PLUM, ao: '', fine: true }); b.add(gem(4, [[0, -0.034], [0.019, 0], [0, 0.020]]), { bone: 'chest', abs: true, at: [0, 0.886, 0.056], fine: true, mat: M.crystal, color: '#ff78bc', ao: '' });
  const top = (p: THREE.Vector3, a: number, v: number): void => { if (v > 0.60) { const k = smooth(0.60, 1, v), c = Math.cos(a), s = Math.abs(Math.sin(a)); p.y += k * (c > 0 ? 0.024 * Math.exp(-(((s - 0.52) / 0.26) ** 2)) - 0.012 * Math.exp(-((s / 0.16) ** 2)) : -0.034 * -c); } };
  b.add(loft([{ y: 0.566, w: 0.086, f: 0.076 }, { y: 0.620, w: 0.079, f: 0.070 }, { y: 0.690, w: 0.104, f: 0.094 }, { y: 0.748, w: 0.128, f: 0.114 }, { y: 0.790, w: 0.126, f: 0.104 }, { y: 0.794, w: 0.116, f: 0.090 }], { seg: 16, sub: 1, warp: top }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.57, 0.64, p.y)], mat: M.velvet, color: WINE, ao: 'body', aoMul: 0.5, pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.02 - v] });
  for (const s of [1, -1]) b.add(tube([[s * 0.012, 0.600, 0.077], [s * 0.030, 0.665, 0.092], [s * 0.058, 0.738, 0.110]], 0.0055, 4, 4), { bone: 'chest', abs: true, mat: M.gold, color: GOLD, ao: '', fine: true }); b.add(gem(6, [[0, -0.036], [0.022, -0.004], [0, 0.026]]), { bone: 'chest', abs: true, at: [0, 0.768, 0.110], scale: [1, 1, 0.7], mat: M.crystal, color: '#ff78bc', ao: '' });
  b.add(lathe([[0.084, -0.010], [0.097, -0.012, 0], [0.101, 0.006, 0.004], [0.095, 0.022, 0], [0.080, 0.024]], 12), { bone: 'spool', at: [0, 0.028, 0], mat: M.gold, color: GOLD, ao: '' });
  // ---- the skirt: eight petals in the player's colour, eight dark ones between them; each of the broad ones swings by itself
  const on = (i: number) => (v: number): Skin => { const k = link('pet' + ((i + N) % N), 2, clamp01((v - 0.06) / 0.94)); return ['spool', 'spool', 0, k[0], k[1], k[2], smooth(0.04, 0.34, v)]; }, be = (i: number) => (v: number): Skin => { const l = v > 0.5 ? '1' : '0'; return ['pet' + ((i + N) % N) + l, 'pet' + ((i + 1) % N) + l, 0.5, 'spool', 'spool', 0, 1 - smooth(0.04, 0.34, v)]; };
  for (let i = 0; i < N; i++) { petal(b, pa(i) + Math.PI / N, 0.40, 0.90, -0.014, be(i), { color: WINED, pal: 'rose', nu: 2, nv: 4, inner: true }); petal(b, pa(i), 0.50, 1, 0.006, on(i), { tint: true, nu: 4, nv: 5 }); }
  for (let i = 0; i < 4; i++) petal(b, (i + 0.5) * TAU / 4, 0.66, 0.44, 0.022, () => ['spool', 'spool', 0], { color: WINE, nu: 3, nv: 4 }); // a short overskirt of wine
  // hoops of light, turning the other way
  ([[-0.425, 0.325, 0.0085, 3, 0.05], [-0.490, 0.262, 0.0075, 2, -0.07], [-0.545, 0.195, 0.0065, 3, 0.06]] as const).forEach(([y, r, q, n, tilt], j) => { b.add(hoop(r, q, 22), { bone: 'thread', at: [0, y, 0], rot: [Math.PI / 2 + tilt, 0, 0], mat: M.glow, color: j === 1 ? ROSEL : ROSE, ao: '', glow: 0.95, fine: j === 1 }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + j; b.add(gem(4, [[0, -0.030], [0.016, 0], [0, 0.030]]), { bone: 'thread', at: [Math.sin(a) * r, y - Math.cos(a) * r * Math.sin(tilt), Math.cos(a) * r], mat: M.glow, color: '#fff0f8', ao: '', glow: 1.1, fine: true }); } });
  // ---- arms: bare at the top, long dark gloves with light in the fingertips; dark stockings, soft pointed boots
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.06, 0.030], [0.02, 0.040], [0.26, 0.036], [0.42, 0.034]], { mat: M.skin, color: SKIN, ao: '', seg: 6 }); limb(b, d, 'arm', s, [[0.33, 0.032], [0.345, 0.045], [0.55, 0.036], [0.80, 0.031], [0.97, 0.027]], { mat: M.velvet, color: PLUM, ao: '', seg: 7 });
    b.add(loft([{ y: -0.108, w: 0.036 }, { y: -0.112, w: 0.050 }, { y: -0.126, w: 0.049 }, { y: -0.130, w: 0.036 }], { seg: 9, sub: 1 }), { bone: 'armU' + t, mat: M.gold, color: GOLD, ao: '', fine: true }); hand(b, s, 0.94, PLUM, M.velvet, false, { tips: ROSE, tipMat: M.glow });
    limb(b, d, 'leg', s, [[-0.04, 0.050], [0.20, 0.050], [0.50, 0.040], [0.80, 0.036]], { mat: M.cloth, color: '#553058', ao: '', seg: 8 });
    boot(b, d, s, { color: PLUM, shaft: 0.155, w: 0.040, len: 0.160, ankle: 0.036, top: 0.049, heel: 0.034, soleColor: WINE, point: 1, toe: 0.020, mat: M.velvet, cuff: { h: 0.022, color: GOLD, mat: M.gold, out: 0.006 } });
  });
  // ---- a shawl of light: it floats round her shoulders and never quite touches them
  b.add(tube([[0.235, 0.835, -0.060], [0.222, 0.872, -0.130], [0.125, 0.868, -0.205], [0, 0.858, -0.232], [-0.125, 0.868, -0.205], [-0.222, 0.872, -0.130], [-0.235, 0.835, -0.060]], (t) => 0.030 + 0.016 * Math.sin(t * Math.PI), 4, 9, 0.14, [0, 1, 0.1]), { bone: 'chest', abs: true, mat: M.glow, color: ROSEL, ao: '', glow: 0.72 });
  b.both((s, t) => ribbon(b, 'tape' + t, 4, CHAINS[s > 0 ? 4 : 5].pts, (q) => 0.026 + 0.022 * Math.sin(q * 2.6) - 0.018 * q, { mat: M.glow, color: (_p, _u, v) => (v > 0.72 ? '#ffb4dd' : ROSEL), ao: '', side: [0.5, 0, s * -0.85], nv: 8, thick: 0.006, glow: 0.72 }));
  b.add(hoop(0.100, 0.0070, 14), { bone: 'loop', at: [-0.040, 0, 0], mat: M.glow, color: '#ffe4f4', ao: '', glow: 1.2, fine: true }); b.add(hoop(0.100, 0.0070, 14), { bone: 'loop', at: [0.040, 0, 0.006], rot: [0.5, 0, 0], mat: M.glow, color: ROSE, ao: '', glow: 1.2, fine: true });
  props(b, d);
}
function build(b: FigureBuilder, d: Dims): void {
  naalBody(b, d);
  // ---- half a moon, and a string nobody can touch but her
  const pts: P3[] = [[0, 0, 0.018], [0, 0.13, 0.040], [0, 0.27, 0.018], [0, 0.40, -0.054], [0, 0.52, -0.145], [0, 0.625, -0.265]]; bowLimbs(b, W, { mat: M.steel, color: SILVER, pts, r: (t) => lerp(0.0200, 0.0045, t ** 1.2), flat: 3, steps: 9 }); bowLimbs(b, W, { mat: M.glow, color: ROSE, pts: pts.slice(0, 5).map((q, i): P3 => [0, q[1] * 0.97, q[2] - 0.006 + i * 0.001]), r: (t) => lerp(0.0225, 0.0075, t), flat: 0.42, seg: 4, steps: 6 });
  for (const sg of [1, -1]) { b.add(gem(4, [[0, -0.046], [0.018, -0.006], [0, 0.030]]), { bone: sg > 0 ? 'limbU' : 'limbL', at: [0, sg * (0.540 - 0.05) - 0.055, -0.158], mat: M.crystal, color: '#ff78bc', ao: '' }); }
  b.add(lathe([[0.020, -0.066], [0.033, -0.058, 0], [0.033, 0.058, 0], [0.020, 0.066]], 8), { bone: 'bow', at: [0, 0, 0.004], mat: M.velvet, tint: true, ao: '' }); for (const s of [1, -1]) b.add(lathe([[0.024, -0.008], [0.038, -0.008, 0], [0.038, 0.008, 0], [0.024, 0.008]], 8), { bone: 'bow', at: [0, s * 0.066, 0.006], mat: M.gold, color: GOLD, ao: '' });
  strings(b, 0.0060, ROSE, M.glow); arrow(b, 'arrow', { head: false, len: 0.48, r: 0.0085, vanes: 0, matShaft: M.glow, shaft: ROSE });
  const A = { bone: 'arrow', mat: M.glow, ao: '' } as const; b.add(gem(4, [[0, 0.420], [0.030, 0.475], [0, 0.600]]).rotateX(Math.PI / 2), { ...A, color: '#ffe4f4', glow: 1.15 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, x = Math.sin(a), y = Math.cos(a); b.add(sheet((u, v, o) => { const w = Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.7 * 0.046 * u; o.set(x * w, y * w, 0.155 - v * 0.170 - u * 0.035); }, 1, 4, { thick: 0.004 }), { ...A, color: ROSEL, glow: 0.9 }); }
}
const sew = track([0, 0], [0.12, -0.6, 'out'], [0.24, 1, 'out'], [0.36, -0.7, 'io'], [0.46, 1, 'out'], [0.58, -0.8, 'io'], [0.68, 1.15, 'out'], [0.88, 1.10], [1.02, 0]);
const use = (f: { st: Record<string, number> }, v: number): void => { f.st.use = Math.max(f.st.use ?? 0, v); };
/** the bow waits behind her, as if someone held it */
const aside = (p: Pose, k: number): void => { p.bx = lerp(p.bx, 0.46, k); p.by = lerp(p.by, 0.05, k); p.bz = lerp(p.bz, -0.80, k); p.bp = lerp(p.bp, 0.10, k); p.br = lerp(p.br, 0.62, k); p.lb = 0; p.rn = 0; p.dr = p.ar = 0; };
/** Cast Off: a thread thrown from the hip, and then her whole weight on the end of it */
const cast: Perf = { dur: 0.86, in: 0.05, out: 0.24, wait: 0.12, run(p, t, f) {
  const ar = f.arNow, w = smooth(0, 0.11, t) * (1 - smooth(0.13, 0.20, t)), th = smooth(0.13, 0.20, t), h = smooth(0.30, 0.44, t), e = t > 0.44 ? ring(t - 0.44, 2.4, 6) * 0.10 : 0; p.rn = 0; p.dr = p.ar = 0; p.uy = ar; p.cy = ar + 0.62 * w - 0.55 * th * (1 - h) + 0.35 * h; p.ny = ar - 0.05; p.cr = -0.12 * w + 0.10 * h;
  p.cp = 0.20 * w + 0.28 * th * (1 - h) - 0.40 * h + e; p.np = -0.08 * w - 0.06 * th + 0.26 * h; p.hy = -0.035 - 0.075 * h; p.hz = 0.05 * th * (1 - h) - 0.13 * h - e * 0.4; p.hp = -0.10 * h;
  p.rx = lerp(lerp(-0.55, 0.28, w), -0.22, th); p.rx = lerp(p.rx, -0.52, h); p.ry = lerp(lerp(-0.60, -0.72, w), 0.02, th); p.ry = lerp(p.ry, -0.16, h); p.rz = lerp(lerp(0.20, 0.42, w), 1.10, th); p.rz = lerp(p.rz, 0.30, h); p.er = lerp(0.5, 0.75, h); p.gr = lerp(lerp(0.6, 1, w), -0.9, th * (1 - h)); p.gr = lerp(p.gr, 1, h); p.wr = -0.35 * th * (1 - h);
  p.bx = lerp(0.80, 0.52, h); p.by = lerp(-0.45, 0.10, h); p.bz = lerp(0.05, 0.62, h); p.bp = lerp(0.60, 0.10, h); p.br = lerp(-0.3, -0.9, h); p.el = 0.6; p.flz += 0.08 + 0.14 * h; p.flw = ar * 0.3; p.flp += -0.25 * h; p.frz -= 0.08 + 0.06 * h; p.frw = ar * 0.3 - 0.5; if (t > 0.13 && t < 0.20) { f.rush = 0.6; f.rushDir = ar; }
  f.st.spinV = lerp(f.st.spinV ?? 0, 4 * th - 10 * h * (1 - smooth(0.44, 0.7, t)), 0.3); use(f, 0.4 + 0.6 * th); f.want = h > 0.4 && t < 0.62 ? 'determined' : 'cool'; if (f.cue(0.17)) f.kick(-1.2); if (f.cue(0.40)) f.kick(1.6); } };
/** Stitch: three strokes through the air, the last one held, the thread taut */
const stitch: Perf = { dur: 1.05, in: 0.06, out: 0.22, wait: 0.12, run(p, t, f) {
  const w = sew(t), ar = f.arNow, k = clamp01(w * 0.5 + 0.5); p.uy = ar; p.cy = ar + w * -0.55; p.ny = ar + w * -0.15; p.cr = w * 0.14; p.cp = 0.10 - 0.10 * w; p.rn = 0; p.dr = 0; p.ar = 1.2; p.rx = lerp(-0.2, -1.05, k); p.ry = lerp(-0.55, 0.80, k); p.rz = lerp(0.95, 0.30, k); p.er = 0.8; p.pr = 0.8; p.wr = -0.25 * w; p.bx = 0.75; p.by = 0.05 - 0.2 * w; p.bz = 0.55; p.bp = 0.3; p.br = -0.6; p.el = 0.6; p.hy = -0.015 - 0.030 * Math.abs(w); p.flz += 0.09; p.frz -= 0.09; f.st.spinV = 4 + 6 * Math.abs(w); use(f, smooth(0.1, 0.6, t)); f.want = t > 0.6 ? 'proud' : 'determined'; if (f.cue(0.22)) f.kick(1.2); if (f.cue(0.68)) f.kick(-1.4); } };
/** Tied Together: a knot in the air, drawn tight, and a small nod. That will hold. */
const knot: Perf = { dur: 1.05, in: 0.07, out: 0.26, wait: 0.16, run(p, t, f) {
  const ar = f.arNow, o = smooth(0.02, 0.14, t), pull = smooth(0.37, 0.45, t), a = Math.min(t, 0.37) / 0.37 * TAU * 1.25, e = t > 0.45 ? ring(t - 0.45, 3, 8) * 0.06 : 0, nod = Math.sin(clamp01((t - 0.56) / 0.26) * Math.PI), c = 1 - pull; aside(p, 1); p.uy = p.cy = ar; p.ny = ar; p.cr = 0.05 * Math.sin(a) * c; p.nr = 0.07 * Math.sin(a) * c;
  p.lx = (0.12 + 0.13 * Math.cos(a)) * c + (0.66 + e) * pull; p.ly = lerp(-0.5, (0.02 + 0.17 * Math.sin(a)) * c + 0.05 * pull, o); p.lz = (0.74 + 0.05 * Math.sin(a)) * c + 0.60 * pull; p.rx = (-0.12 - 0.13 * Math.cos(a)) * c - (0.66 + e) * pull; p.ry = lerp(-0.5, (0.02 - 0.17 * Math.sin(a)) * c + 0.05 * pull, o); p.rz = (0.74 - 0.05 * Math.sin(a)) * c + 0.60 * pull; p.el = p.er = lerp(0.45, 0.75, pull); p.gl = p.gr = lerp(0.2, 1, pull); p.pl = p.pr = c; p.wl = p.wr = -0.2 * c;
  p.cp = 0.10 * c - 0.12 * pull + e; p.np = 0.16 * c - 0.06 * pull + 0.34 * nod; p.hy = -0.01 - 0.03 * pull; p.flz += 0.05; p.frz -= 0.05; f.st.loop = smooth(0.10, 0.26, t) * (1 - smooth(0.62, 0.74, t)); f.st.tie = pull; use(f, smooth(0, 0.3, t)); if (pull > 0.5) f.st.spinV = lerp(f.st.spinV ?? 0, -6 * (1 - smooth(0.5, 0.8, t)), 0.3); f.want = nod > 0.3 ? 'happy' : pull > 0.4 ? 'proud' : 'focused'; if (f.cue(0.40)) f.kick(-1.6); } };
export const naal: HeroSpec = {
  id: 'naal', name: 'Nål', dims: D, weapon: W, face: FACE,
  style: { cycle: 2.50, stride: 0.66, lift: 0.165, bounce: 0.040, lean: 0.25, width: -0.15, sway: 1.7, stance: 0.070 },
  bones: [{ name: 'spool', parent: 'hips', at: [0, 0.565, 0] }, { name: 'thread', parent: 'spool', at: [0, 0.565, 0] }, { name: 'loop', parent: 'fig', at: [0, 1, 0] }],
  chains: CHAINS, balls: [{ bone: 'head', at: [0, 0.22, 0], r: 0.285 }, { bone: 'head', at: [0, 0.02, 0.05], r: 0.225 }, { bone: 'chest', at: [0, 0.14, 0], r: 0.135 }, { bone: 'chest', at: [0, 0.03, 0], r: 0.115 }, { bone: 'legUL', at: [0, -0.12, 0.02], r: 0.115 }, { bone: 'legUR', at: [0, -0.12, 0.02], r: 0.115 }, { bone: 'legLL', at: [0, 0.01, 0.02], r: 0.135 }, { bone: 'legLR', at: [0, 0.01, 0.02], r: 0.135 }, { bone: 'legLL', at: [0, -0.11, 0.01], r: 0.110 }, { bone: 'legLR', at: [0, -0.11, 0.01], r: 0.110 }], build,
  /** a dancer between two dances: one foot crossed in front of the other, on its toes */ stand: { side: -1, hip: 0.16, step: 1.3, out: -1.0, turn: 0.10, heel: 1, elbows: [0.6, 0.2] },
  idle(p, t, f) {
    // composed; sways so that her skirt turns a little, sets a hairpin, draws a thread of light out of nothing and likes what she sees
    const s = Math.sin(f.t * 0.9); p.hr -= s * 0.02 + 0.03; p.hyw += s * 0.10; p.cr += 0.03; p.bx = 0.84; p.by = -0.54; p.bz = 0.22; p.bp = 0.30; p.br = -0.34; p.rx = -0.68; p.ry = -0.42 + s * 0.03; p.rz = 0.40; p.er = 0.55; p.nr += 0.05; p.gr = -0.35; p.wr = 0.25; f.want = 'cool';
    const c = t % 10, pin = smooth(3.2, 3.6, c) * (1 - smooth(5.0, 5.5, c)); if (pin > 0) { const w = Math.sin(c * 9) * 0.03; p.rx = lerp(p.rx, -0.66, pin); p.ry = lerp(p.ry, 0.96 + w, pin); p.rz = lerp(p.rz, -0.18, pin); p.er = lerp(p.er, 1, pin); p.nr -= 0.16 * pin; p.np += 0.12 * pin; p.ny -= 0.10 * pin; p.pr = pin; f.gaze = [-0.4, 0.5]; }
    const cu = smooth(7.2, 7.5, c) * (1 - smooth(8.9, 9.2, c)); if (cu > 0) { p.rx = lerp(p.rx, -0.26, cu); p.ry = lerp(p.ry, 0.30 + 0.06 * Math.sin(c * 5), cu); p.rz = lerp(p.rz, 0.90, cu); p.er = lerp(p.er, 0.7, cu); p.nr += 0.12 * cu; p.ny *= 1 - cu; p.pr = cu; use(f, cu); if (cu > 0.5) { f.want = 'happy'; f.gaze = [-0.2, 0]; if (c > 8.2 && c < 8.5) f.wink = 1; } }
  },
  carry(p) { // the bow arm is left behind, the other one leads; both float on the steps
    const w = Math.cos(p.g0 * TAU), u = Math.sin(p.g0 * TAU * 2); p.bx = 0.74; p.by = -0.24 + 0.05 * u; p.bz = -0.58 - w * 0.08; p.bp = 1.20; p.br = -0.35; p.el = 0.35; p.rx = -0.52 - w * 0.06; p.ry = -0.20 + 0.06 * u; p.rz = 0.72 + w * 0.12; p.er = 0.55; p.gr = -0.7; p.wr = 0.30 - 0.15 * u; p.hyw *= 1.2; p.cy += 0.16; p.uy = p.cy; },
  dash(p, f) { /* no steps at all: she leans, and the floor moves */ p.cp = 0.52; p.hp = 0.42; p.np = -0.34; p.cy = 0.30; p.ny = -0.10; p.bx = 0.72; p.by = -0.10; p.bz = -0.62; p.bp = 0.55; p.br = 0.6; p.rx = -0.50; p.ry = 0.02; p.rz = 0.70; p.er = 0.5; p.gr = -0.9; p.lift += 0.05; p.flx = 0.05; p.frx = -0.05; p.flz = -0.14; p.frz = -0.24; p.fly = 0.03; p.fry = 0.05; p.flp = 0.9; p.frp = 1.1; use(f, 0.7); },
  perf: {
    a: cast, b: stitch, c: knot,
    /** Ballroom: a pirouette with open arms, the skirt whirling the other way, ending in a held curtsy */
    r: { dur: 1.6, in: 0.10, out: 0.30, run(p, t, f) {
      const o = smooth(0.08, 0.30, t) * (1 - smooth(0.98, 1.12, t)), cu = smooth(1.00, 1.14, t); p.spin = t < 1.02 ? smooth(0.12, 1.02, t) * TAU * 2 : 0 /* whole turns are no turn: or she would wind herself back when this fades */; p.uy = p.cy = 0; p.ny = 0; p.np = -0.26 * o + 0.30 * cu; p.cp = -0.16 * o + 0.34 * cu; p.rn = 0; p.dr = p.ar = 0; p.bx = lerp(0.6, 1.25, o); p.by = lerp(-0.4, 0.34, o); p.bz = lerp(0.3, 0.05, o) - 0.15 * cu; p.bp = 0.4; p.br = -1.1 * o - 0.4; p.rx = lerp(-0.6, -1.25, o); p.ry = lerp(-0.4, 0.42, o); p.rz = lerp(0.3, 0.05, o) + 0.45 * cu; p.el = p.er = 0.7; p.gr = -0.8; p.wr = -0.3 * o; p.lift = 0.09 * o; p.hy = 0.03 * o - 0.11 * cu; p.fly = 0.02 * o; p.flp = p.frp = 0.75 * o; p.frz = -0.16 * cu; f.want = 'happy'; f.st.spinV = -22 * o; f.st.flare = Math.max(f.st.flare ?? 0, o); use(f, 1.3 * o); } },
    /** two fingers to the lips, two fingers out; the thread between them lasts a moment */
    hello: { dur: 1.7, in: 0.16, out: 0.3, run(p, t, f) { const m = smooth(0.04, 0.24, t) * (1 - smooth(0.46, 0.62, t)), o = smooth(0.46, 0.66, t) * (1 - smooth(1.35, 1.6, t)); p.rn = 0; p.dr = p.ar = 0; p.uy = p.cy = 0.06; p.ny *= 0.2; p.rx = lerp(lerp(-0.50, -0.14, m), -0.52, o); p.ry = lerp(lerp(-0.62, 0.50, m), 0.42, o); p.rz = lerp(lerp(0.34, 0.50, m), 0.86, o); p.er = 0.55; p.pr = Math.max(m, o); p.gr = 0.3; p.wr = 0.35 * m - 0.35 * o; p.hr = -0.05; p.nr = 0.05 + 0.12 * o; p.np = 0.08 * m - 0.06 * o; p.cr = 0.05 * o; use(f, 0.5 * m + o); f.want = o > 0.3 ? 'happy' : 'cool'; if (o > 0.5) f.wink = 1; f.gaze = [0, 0.2]; if (f.cue(0.5)) f.kick(0.6); } },
    /** one turn for the skirt's sake, a curtsy for theirs, and then she allows herself to laugh */
    victory: { dur: 9, hold: true, in: 0.14, run(p, t, f) {
      const o = smooth(0.06, 0.24, t) * (1 - smooth(0.66, 0.82, t)), cu = smooth(0.72, 0.92, t) * (1 - smooth(1.9, 2.2, t)), g = smooth(2.0, 2.4, t), b = Math.sin(f.t * 2.1); aside(p, 1); p.spin = t < 0.76 ? smooth(0.08, 0.76, t) * TAU : 0; p.uy = p.cy = 0.14 * g; p.ny = -0.10 * g; p.nr = 0.14 * g + 0.02 * b * g; p.np = -0.20 * o + 0.34 * cu; p.cp = -0.14 * o + 0.36 * cu - 0.05 * g; p.hy = 0.02 * o - 0.12 * cu; p.hr = -0.05 * g; p.lift += 0.06 * o;
      p.lx = lerp(lerp(0.6, 1.15, o), 0.86, cu); p.rx = -p.lx; p.ly = p.ry = lerp(lerp(-0.5, 0.32, o), -0.42, cu); p.lz = p.rz = lerp(0.15, 0.10, cu); p.lx = lerp(p.lx, 0.26, g); p.ly = lerp(p.ly, -0.56, g); p.lz = lerp(p.lz, 0.46, g); p.rx = lerp(p.rx, -0.30, g); p.ry = lerp(p.ry, 0.34, g); p.rz = lerp(p.rz, 0.62, g); p.el = 0.5; p.er = lerp(0.6, 0.75, g); p.gl = p.gr = lerp(-0.6, 0.25, g); p.pl = p.pr = cu; p.wl = p.wr = 0.3 * cu; p.frz = -0.18 * cu - 0.03 * g; p.frp = 0.5 * cu; p.flz = 0.04 * cu; f.st.spinV = -14 * o; f.st.flare = Math.max(f.st.flare ?? 0, 0.8 * o); use(f, 0.9 * o + 0.4 * g); f.want = cu > 0.4 ? 'proud' : g > 0.3 ? 'happy' : 'cool'; f.gaze = [0, 0]; } },
  },
  early(f, dt) {
    const S = f.st, r = f.rig; S.spinV = damp(S.spinV ?? 0, 0, 2.6, dt); S.use = damp(S.use ?? 0, 0, 1.1, dt); S.flare = damp(S.flare ?? 0, 0, 2.2, dt);
    // the skirt: turns with a whirl and comes back to rest on a petal; the hoops never stop
    S.yaw = (S.yaw ?? 0) + S.spinV * dt; if (Math.abs(S.spinV) < 3) S.yaw = damp(S.yaw, Math.round(S.yaw / (TAU / N)) * (TAU / N), 2.2, dt); S.hoop = ((S.hoop ?? 0) - (0.9 + 2.2 * clamp01(S.use) + 1.6 * f.mv + Math.abs(S.spinV) * 0.8) * dt) % TAU;
    const w = Math.cos(f.phase * TAU), sp = r.index('spool'), th = r.index('thread'), sway = Math.sin(f.t * 0.9) * 0.05 * (1 - f.mv); r.fk(sp, -0.30 * f.mv + Math.sin(f.phase * TAU * 2) * 0.09 * f.mv, S.yaw + w * 0.30 * f.mv + sway, w * 0.20 * f.mv + sway * 0.5); const k = 1 + 0.16 * clamp01(S.flare); r.fk(th, 0, S.hoop - S.yaw, 0); r.set(th, r.pos[th], r.quat[th], V.set(k, 1, k));
    // knees stay inside the skirt: whatever sticks out is pulled in, the foot keeps its place
    for (const [up, lo, ft] of LEGS) { const U = r.index(up), Lo = r.index(lo); im.copy(r.world[sp]).invert(); kn.copy(r.pos[Lo]).applyMatrix4(im); const m = Math.hypot(kn.x, kn.z), R = 0.118 + 0.085 * f.mv; if (m <= R || kn.y < -0.36) continue; kn.x *= R / m; kn.z *= R / m; kn.applyMatrix4(r.world[sp]); fw.set(0, 0, 1).applyQuaternion(r.quat[Lo]); const F = r.pos[r.index(ft)]; r.aim(U, hp.copy(r.pos[U]), kn, fw, 1, kn.distanceTo(hp) / f.d.legU); r.aim(Lo, kn, F, fw, 1, kn.distanceTo(F) / f.d.legL); }
    // the knot between her hands
    const lp = r.index('loop'); if (f.perf?.name !== 'c') S.loop = 0; if ((S.loop ?? 0) > 0.02) { const A = r.pos[f.bi.handL], B = r.pos[f.bi.handR], y = f.arNow, ti = S.tie ?? 0; V2.addVectors(A, B).multiplyScalar(0.5); V2.x += Math.sin(y) * 0.05; V2.z += Math.cos(y) * 0.05; V2.y += 0.05; Q.setFromAxisAngle(UP, y); const s = S.loop * lerp(1.15, 0.42, ti); r.set(lp, V2, Q, V.set(s * lerp(1, 2.6, ti), s, s)); } else r.hide(lp);
    f.glow = 0.62 + 0.10 * Math.sin(f.t * 1.7) + 0.55 * clamp01(S.use) + 0.18 * f.aimW;
  },
};
