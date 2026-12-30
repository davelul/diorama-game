/** Nål — the seamstress who lives in the sewing box. Porcelain face, a pincushion in her hair, a skirt that is a spool of thread, and a needle bent into a bow. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, M, ball, lathe, loft, rod, tube, type P3 } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { arrow, bowKnot, bowLimbs, hair, hand, head, limb, props, ribbon, shoe, strings, type LockDef } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { track } from './pose';

const D: Dims = { hipY: 0.555, hipW: 0.060, legU: 0.225, legL: 0.225, ankleY: 0.080, waistY: 0.600, neckY: 0.905, shoulderY: 0.840, shoulderW: 0.122, armU: 0.175, armL: 0.185, eyeY: 0.226, topY: 0.545 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.54, -0.150], tipL: [0, -0.54, -0.150], limbAt: 0.05, brace: 0.150, draw: 0.27, bend: 0.30, reach: [0.05, 0.02, 0.62] };
const PORC = '#ffeae2', HAIR = '#5a3a78', WINE = '#a02c56', LINEN = '#fdf3e4', SPOOL = '#eebd78', SILVER = '#dfe6f6', GOLD = '#f0bf4e';
const FACE: FaceStyle = {
  eye: { x: 0.095, w: 0.056, h: 0.047, inner: -0.006, outer: 0.004, peak: 0.34, square: 3.0, lash: 0.0150, wing: [0.019, 0.007], spikes: 2, crease: 0.011, colour: '#3a2148' },
  iris: { w: 0.038, h: 0.050, top: '#5a2f96', mid: '#9a5fd6', low: '#f3b8ff', ring: '#34194f', pupil: '#28123e' },
  brow: { y: 0.090, w: 0.042, t: 0.0105, arch: 0.010, colour: '#6d4a8a' }, mouth: { y: -0.106, w: 0.026, line: '#8e3452', lips: '#e2607a' },
  skin: { base: PORC, shade: '#e0b4c4', line: '#c48ba0', blush: '#f07a94' },
  marks(g, s) { // a beauty mark, and the one crack she got when she was dropped
    g.fillStyle = '#6a3550'; g.beginPath(); g.ellipse(0.104, -0.070, 0.0058, 0.0058, 0, 0, 7); g.fill();
    brush(g, (t) => [0.002 + 0.004 * t, -0.052 - 0.012 * t], (t) => 0.0045 * Math.sin(Math.PI * (0.2 + 0.7 * t)), s.line, 8);
    const c: [number, number][] = [[-0.215, 0.012], [-0.190, -0.012], [-0.196, -0.036], [-0.172, -0.058]]; for (let i = 0; i < 3; i++) brush(g, (t) => [lerp(c[i][0], c[i + 1][0], t), lerp(c[i][1], c[i + 1][1], t)], () => 0.0036, s.line, 6);
  },
};
const LEGS = [['legUL', 'legLL', 'footL'], ['legUR', 'legLR', 'footR']] as const, im = new THREE.Matrix4(), kn = new THREE.Vector3(), fw = new THREE.Vector3(), hp = new THREE.Vector3();
const L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
const CHAINS: ChainDef[] = [
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'lockL' : 'lockR', parent: 'head', pts: [L([s * 0.232, 0.180, 0.100]), L([s * 0.238, 0.060, 0.120]), L([s * 0.230, -0.080, 0.125])], hz: 1.9, damp: 0.24, lag: 0.026, max: 0.62, hang: 0.34 })),
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'ribL' : 'ribR', parent: 'head', pts: [L([s * 0.030, 0.400, -0.235]), L([s * 0.070, 0.270, -0.310]), L([s * 0.095, 0.110, -0.330]), L([s * 0.105, -0.050, -0.315])], hz: 1.4, damp: 0.30, lag: 0.075, max: 1.1, hang: 0.3, wave: 0.05, soft: 0.88 })),
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'tapeL' : 'tapeR', parent: 'chest', pts: [[s * 0.070, 0.845, 0.100], [s * 0.074, 0.745, 0.135], [s * 0.078, 0.650, 0.145], s > 0 ? [0.082, 0.510, 0.230] : [-0.082, 0.570, 0.200]], hz: 1.8, damp: 0.32, lag: 0.045, max: 0.9, hang: 0.4, wave: 0.02 })),
];
/** everything but what she carries */
export function naalBody(b: FigureBuilder, d: Dims): void {
  head(b, d, { skin: PORC, cheek: 0.218, jaw: 0.052, ears: false, neck: 0.046 });
  // ---- hair: straight fringe, long side locks, a smooth cap, a pincushion for a bun
  const fr: LockDef[] = [-2, -1, 0, 1, 2].map((i): LockDef => ({ pts: [[i * 0.030, 0.535, 0.040], [i * 0.062, 0.485, 0.165 - Math.abs(i) * 0.010], [i * 0.076, 0.390, 0.245 - Math.abs(i) * 0.022], [i * 0.079, 0.318, 0.252 - Math.abs(i) * 0.026]], w: 0.047, root: 0.85, blunt: 0.80, belly: 0.6, th: 0.36, steps: 5 }));
  const sd = [1, -1].map((s): LockDef => ({ pts: [[s * 0.170, 0.470, 0.050], [s * 0.240, 0.330, 0.095], [s * 0.244, 0.130, 0.120], [s * 0.232, -0.085, 0.125]], w: 0.060, root: 0.8, blunt: 0.72, belly: 0.55, th: 0.42, steps: 8, chain: [s > 0 ? 'lockL' : 'lockR', 2] }));
  const tm = [1, -1].map((s): LockDef => ({ pts: [[s * 0.080, 0.535, 0.030], [s * 0.176, 0.462, 0.125], [s * 0.214, 0.350, 0.172], [s * 0.216, 0.205, 0.182]], w: 0.050, root: 0.8, blunt: 0.75, belly: 0.55, th: 0.36, steps: 6 })); // cheek-long, closes the temple
  hair(b, [...fr, ...tm, ...sd], HAIR, d, { band: 0.44 });
  b.add(loft([{ y: 0.070, w: 0.190, f: 0.02, b: 0.150, z: -0.075 }, { y: 0.080, w: 0.222, f: 0.09, b: 0.176, z: -0.070 }, { y: 0.200, w: 0.260, f: 0.175, b: 0.226, z: -0.030 }, { y: 0.330, w: 0.268, f: 0.175, b: 0.244, z: -0.012 }, { y: 0.440, w: 0.228, f: 0.150, b: 0.214, z: -0.006 }, { y: 0.520, w: 0.140, f: 0.110, b: 0.134, z: -0.004 }, { y: 0.562, w: 0, f: 0, b: 0, z: 0 }], { seg: 18, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: HAIR, ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.10 || p.y > 0.44, uv: (p, u) => [Math.sin(u * 25.13) * 0.85, (p.y - 0.02) / 0.62], along: 0.35 });
  b.add(ball(0.135, 14, 0.80), { bone: 'head', at: [0, 0.600, -0.090], mat: M.velvet, color: '#d8385a', ao: 'head', aoMul: 0.6 }); for (let i = 0; i < 5; i++) b.add(tube([[0, 0.108, 0], [Math.sin(i * 1.257) * 0.112, 0.055, Math.cos(i * 1.257) * 0.112], [Math.sin(i * 1.257) * 0.133, -0.030, Math.cos(i * 1.257) * 0.133]], 0.0065, 4, 4), { bone: 'head', at: [0, 0.600, -0.090], mat: M.thread, color: GOLD, ao: '', fine: true, ink: 0.3, along: 1 });
  ([[0.085, 0.10, 0.045, '#ffd34d'], [-0.075, 0.115, 0.050, '#58c6e8'], [0.020, 0.140, -0.035, '#ffffff']] as [number, number, number, string][]).forEach(([x, y, z, c]) => { const n = new THREE.Vector3(x, y, z).normalize(), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), 'YXZ'); b.add(rod(0.0055, 0.0055, 0.08, 0.215, 4, 0), { bone: 'head', at: [0, 0.600, -0.090], rot: [q.x, q.y, q.z], mat: M.steel, color: SILVER, ao: '' }); b.add(ball(0.025, 7).translate(0, 0.222, 0), { bone: 'head', at: [0, 0.600, -0.090], rot: [q.x, q.y, q.z], mat: M.glass, color: c, ao: '' }); });
  bowKnot(b, 'head', [0, 0.455, -0.235], 0.135, { tint: true, rot: [0.2, Math.PI, 0] });
  b.both((s, t) => { ribbon(b, 'rib' + t, 3, CHAINS[s > 0 ? 2 : 3].pts, (q) => 0.022 + 0.020 * q, { mat: M.cloth, tint: true, color: s > 0 ? '#ffffff' : '#e4dce8', ao: '', side: [1, 0, 0], cut: 0.18, nv: 7 }); });
  // ---- blouse, corset
  b.add(loft([{ y: 0.690, w: 0.120, f: 0.104 }, { y: 0.770, w: 0.126, f: 0.106 }, { y: 0.840, w: 0.090, f: 0.078 }, { y: 0.880, w: 0.052, f: 0.052 }], { seg: 16, sub: 2 }), { bone: 'chest', abs: true, mat: M.cloth, color: LINEN, ao: 'body' });
  b.add(loft([{ y: 0.560, w: 0.092, f: 0.082 }, { y: 0.620, w: 0.088, f: 0.078 }, { y: 0.700, w: 0.112, f: 0.100 }, { y: 0.752, w: 0.132, f: 0.116, k: true }, { y: 0.760, w: 0.118, f: 0.104 }], { seg: 16, sub: 1 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.57, 0.64, p.y)], mat: M.velvet, color: WINE, ao: 'body', aoMul: 0.5 });
  for (let i = 0; i < 3; i++) b.add(tube([[-0.030, 0.640 + i * 0.038, 0.090 + i * 0.009], [0.030, 0.662 + i * 0.038, 0.095 + i * 0.009]], 0.0055, 4, 1), { bone: 'chest', abs: true, mat: M.thread, color: GOLD, ao: '', along: 1, fine: true, ink: 0.4 });
  b.add(loft([{ y: 0.868, w: 0.056, f: 0.056 }, { y: 0.876, w: 0.082, f: 0.082 }, { y: 0.896, w: 0.090, f: 0.090 }, { y: 0.902, w: 0.054, f: 0.054 }], { seg: 14, sub: 1 }), { bone: 'chest', abs: true, mat: M.cloth, color: LINEN, ao: '' }); b.add(ball(0.022, 7, 1.15, 0.6), { bone: 'chest', abs: true, at: [0, 0.862, 0.082], mat: M.glass, color: '#c06cf0', ao: '' });
  // ---- the skirt: a wooden spool, full of thread in the player's colour
  const S = 'spool';
  b.add(lathe([[0.070, 0.020], [0.150, 0.014, 0.006], [0.158, -0.004, 0.006], [0.150, -0.024, 0.006], [0.110, -0.032]], 20), { bone: S, mat: M.paintwood, color: SPOOL, ao: '' });
  b.add(lathe([[0.112, -0.026], [0.150, -0.040, 0.02], [0.178, -0.090, 0.03], [0.184, -0.140, 0.03], [0.176, -0.190, 0.02], [0.150, -0.212]], 20), { bone: 'thread', mat: M.thread, tint: true, ao: '', along: 13, uv: (p, u) => [u, (p.y + 0.21) / 0.19] });
  b.add(lathe([[0.120, -0.202], [0.212, -0.206, 0.008], [0.222, -0.224, 0.008], [0.212, -0.246, 0.008], [0.060, -0.250]], 22), { bone: S, mat: M.paintwood, color: SPOOL, ao: '' });
  for (const [y, r] of [[-0.225, 0.2225], [-0.004, 0.1585]] as const) b.add(lathe([[r - 0.006, y - 0.007], [r + 0.003, y - 0.006, 0], [r + 0.003, y + 0.006, 0], [r - 0.006, y + 0.007]], 20), { bone: S, mat: M.flat, color: WINE, ao: '', ink: 0.3, fine: true });
  b.add(loft([{ y: 0.268, w: 0.196, f: 0.196 }, { y: 0.320, w: 0.160, f: 0.160 }], { seg: 22, sub: 1, wall: 0.008, warp: (p, a, v) => { const k = 1 + 0.07 * Math.sin(a * 11) * (1 - v); p.x *= k; p.z *= k; } }), { bone: 'hips', abs: true, mat: M.cloth, color: LINEN, ao: '', skin: (_u, _v, p) => ['hips', p.x > 0 ? 'legUL' : 'legUR', 0.35 * clamp01(Math.abs(p.x) / 0.08)] });
  // ---- arms: puffed sleeves, bare forearms, a thimble and a wrist cushion; legs in striped stockings, pin-point shoes
  b.both((s, t) => {
    limb(b, d, 'arm', s, [[-0.02, 0.030], [0.10, 0.038], [0.50, 0.034], [0.90, 0.029]], { mat: M.skin, color: PORC, ao: '', seg: 8 });
    b.add(loft([{ y: 0.038, w: 0 }, { y: 0.030, w: 0.040 }, { y: -0.010, w: 0.078, f: 0.074 }, { y: -0.060, w: 0.080, f: 0.076 }, { y: -0.096, w: 0.050 }, { y: -0.106, w: 0.048 }], { seg: 10, sub: 1, bot: true }), { bone: 'armU' + t, at: [s * 0.008, 0, 0], mat: M.cloth, color: LINEN, ao: '' }); b.add(loft([{ y: -0.094, w: 0.050 }, { y: -0.114, w: 0.052 }], { seg: 9, sub: 1 }), { bone: 'armU' + t, at: [s * 0.006, 0, 0], mat: M.cloth, color: WINE, ao: '' });
    b.add(loft([{ y: -0.108, w: 0.034 }, { y: -0.114, w: 0.052 }, { y: -0.148, w: 0.054 }, { y: -0.156, w: 0.034 }], { seg: 9, sub: 1 }), { bone: 'armL' + t, mat: M.velvet, color: s > 0 ? '#d8385a' : LINEN, ao: '' }); hand(b, s, 0.92, PORC);
    limb(b, d, 'leg', s, [[-0.04, 0.052], [0.20, 0.050], [0.50, 0.040], [0.75, 0.040], [1.0, 0.030]], { mat: M.cloth, color: '#4a3560', ao: '', seg: 8, pat: 'stripes', pal: 'rose', uv: (_p, _u, v) => [0, v * 1.4] });
    shoe(b, s, { w: 0.038, len: 0.165, h: 0.080, sole: 0, color: SILVER, point: 1, toe: 0.012, mat: M.steel }); b.add(rod(0.010, 0.016, -0.080, -0.030, 5, 0), { bone: 'foot' + t, at: [0, 0, -0.040], mat: M.steel, color: SILVER, ao: '', fine: true });
  });
  // ---- the measuring tape round her shoulders
  b.add(tube([[0.074, 0.838, 0.092], [0.120, 0.872, 0.020], [0.080, 0.880, -0.078], [0, 0.878, -0.104], [-0.080, 0.880, -0.078], [-0.120, 0.872, 0.020], [-0.074, 0.838, 0.092]], 0.030, 4, 14, 0.24, [0, 1, 0.3]), { bone: 'chest', abs: true, mat: M.cloth, color: '#ffd755', ao: '' });
  b.both((s, t) => ribbon(b, 'tape' + t, 3, CHAINS[s > 0 ? 4 : 5].pts, () => 0.029, { mat: M.cloth, color: '#ffd755', ao: '', side: [1, 0, s * -0.35], nv: 7, thick: 0.010, pat: 'tape', pal: 'ink', uv: (_p, u, v) => [s > 0 ? u : 1 - u, v * (s > 0 ? 1.0 : 0.85)] }));
  props(b, d);
}
function build(b: FigureBuilder, d: Dims): void {
  naalBody(b, d);
  // ---- the needle bow: silver, an eye at either end, strung with light
  bowLimbs(b, W, { mat: M.steel, color: SILVER, pts: [[0, 0, 0.004], [0, 0.12, 0.034], [0, 0.26, 0.012], [0, 0.40, -0.060], [0, 0.52, -0.140], [0, 0.60, -0.205]], r: (t) => lerp(0.0225, 0.0085, t), flat: 1, steps: 12 });
  for (const sg of [1, -1]) { b.add(new THREE.TorusGeometry(0.026, 0.0085, 4, 9), { bone: sg > 0 ? 'limbU' : 'limbL', at: [0, sg * (0.565 - 0.05), -0.172], rot: [sg * 0.6, Math.PI / 2, 0], mat: M.steel, color: SILVER, ao: '' }); }
  b.add(lathe([[0.022, -0.060], [0.036, -0.052, 0], [0.036, 0.052, 0], [0.022, 0.060]], 8), { bone: 'bow', at: [0, 0, 0.010], mat: M.thread, tint: true, along: 7, ao: '' });
  strings(b, 0.0060, '#ff9fd2', M.glow); arrow(b, 'arrow', { tip: 'needle', len: 0.50, r: 0.0095, tint: true, vanes: 2, matShaft: M.steel, shaft: SILVER });
}
const sew = track([0, 0], [0.12, -0.6, 'out'], [0.24, 1, 'out'], [0.36, -0.7, 'io'], [0.46, 1, 'out'], [0.58, -0.8, 'io'], [0.68, 1.15, 'out'], [0.88, 1.10], [1.02, 0]), sq = new THREE.Vector3();
export const naal: HeroSpec = {
  id: 'naal', name: 'Nål', dims: D, weapon: W, face: FACE,
  style: { cycle: 1.45, stride: 0.31, lift: 0.070, bounce: 0.022, lean: 0.17, width: 0.95, sway: 1.5, stance: 0.070 },
  bones: [{ name: 'spool', parent: 'hips', at: [0, 0.565, 0] }, { name: 'thread', parent: 'spool', at: [0, 0.565, 0] }],
  chains: CHAINS, balls: [{ bone: 'head', at: [0, 0.22, 0], r: 0.285 }, { bone: 'head', at: [0, 0.02, 0.05], r: 0.225 }, { bone: 'chest', at: [0, 0.14, 0], r: 0.135 }, { bone: 'chest', at: [0, 0.03, 0], r: 0.115 }, { bone: 'spool', at: [0, -0.08, 0], r: 0.195 }, { bone: 'spool', at: [0, -0.20, 0], r: 0.225 }], build,
  idle(p, t, f) {
    // composed; sways so that her skirt turns a little, checks a pin, sights along a thread with one eye shut
    const s = Math.sin(f.t * 0.9); p.hr -= s * 0.02; p.hyw += s * 0.10; p.bx = 0.72; p.by = -0.60; p.bz = 0.36; p.bp = 0.35; p.br = -0.30; p.rx = -0.52; p.ry = -0.66 + s * 0.02; p.rz = 0.42; p.er = 0.35; p.nr += 0.05; f.want = 'cool';
    const c = t % 10, pin = smooth(3.2, 3.6, c) * (1 - smooth(5.4, 5.9, c)); if (pin > 0) { const w = Math.sin(c * 14) * 0.03; p.rx = lerp(p.rx, -0.40, pin); p.ry = lerp(p.ry, 1.28 + w, pin); p.rz = lerp(p.rz, 0.10, pin); p.er = lerp(p.er, 1, pin); p.nr -= 0.18 * pin; p.np += 0.10 * pin; p.ny -= 0.12 * pin; f.gaze = [-0.4, 0.9]; }
    const cu = smooth(7.2, 7.5, c) * (1 - smooth(8.7, 9.0, c)); if (cu > 0) { p.rx = lerp(p.rx, -0.20, cu); p.ry = lerp(p.ry, 0.50, cu); p.rz = lerp(p.rz, 0.98, cu); p.er = lerp(p.er, 0.8, cu); p.nr += 0.12 * cu; p.ny *= 1 - cu; if (cu > 0.5) { f.want = 'happy'; f.wink = 1; f.gaze = [-0.2, 0]; } }
  },
  carry(p) { const w = Math.cos(p.g0 * TAU); p.bx = 0.78; p.by = -0.42; p.bz = -0.10 - w * 0.12; p.bp = 1.05; p.br = 0.25; p.rx = -0.72; p.ry = -0.62; p.rz = 0.10 + w * 0.22; p.er = 0.3; p.hyw *= 0.4; },
  perf: {
    /** Stitch: three big sewing strokes through the air; the last one is held, thread taut */
    q: { dur: 1.05, in: 0.06, out: 0.22, run(p, t, f) {
      const w = sew(t), ar = f.arNow, k = clamp01(w * 0.5 + 0.5); p.uy = ar; p.cy = ar + w * -0.55; p.ny = ar + w * -0.15; p.cr = w * 0.14; p.cp = 0.10 - 0.10 * w; p.rn = 0; p.dr = 0; p.ar = 1.2; p.rx = lerp(-0.2, -1.05, k); p.ry = lerp(-0.55, 0.80, k); p.rz = lerp(0.95, 0.30, k); p.er = 0.8; p.bx = 0.75; p.by = 0.05 - 0.2 * w; p.bz = 0.55; p.bp = 0.3; p.br = -0.6; p.el = 0.6; p.hy = -0.015 - 0.030 * Math.abs(w); p.flz += 0.09; p.frz -= 0.09; f.st.spinV = 9 + 9 * Math.abs(w); f.st.use = Math.max(f.st.use ?? 0, smooth(0.1, 0.8, t)); f.want = t > 0.6 ? 'proud' : 'determined'; if (f.cue(0.22)) f.kick(1.2); if (f.cue(0.68)) f.kick(-1.4); } },
    /** Patchwork: a pirouette with open arms, the skirt whirling the other way, ending in a held curtsy */
    r: { dur: 1.6, in: 0.10, out: 0.30, run(p, t, f) {
      const o = smooth(0.08, 0.30, t) * (1 - smooth(0.98, 1.12, t)), cu = smooth(1.00, 1.14, t); p.spin = smooth(0.12, 1.02, t) * TAU * 2; p.uy = p.cy = 0; p.ny = 0; p.np = -0.26 * o + 0.30 * cu; p.cp = -0.16 * o + 0.34 * cu; p.rn = 0; p.dr = p.ar = 0; p.bx = lerp(0.6, 1.25, o); p.by = lerp(-0.4, 0.34, o); p.bz = lerp(0.3, 0.05, o) - 0.15 * cu; p.bp = 0.4; p.br = -1.1 * o - 0.4; p.rx = lerp(-0.6, -1.25, o); p.ry = lerp(-0.4, 0.42, o); p.rz = lerp(0.3, 0.05, o) + 0.45 * cu; p.el = p.er = 0.7; p.lift = 0.09 * o; p.hy = 0.03 * o - 0.11 * cu; p.fly = 0.02 * o; p.flp = p.frp = 0.75 * o; p.frz = -0.16 * cu; f.want = o > 0.5 ? 'proud' : 'cool'; f.st.spinV = -26 * o; f.st.use = Math.max(f.st.use ?? 0, 0.9 * o); } },
  },
  early(f, dt) {
    const S = f.st, r = f.rig; S.spinV = damp(S.spinV ?? 0, 0, 2.2, dt); S.yaw = ((S.yaw ?? 0) + S.spinV * dt + f.mv * dt * 5.5) % TAU; S.use = damp(S.use ?? 0, 0, 0.35, dt);
    const w = Math.cos(f.phase * TAU), sp = r.index('spool'), th = r.index('thread'), k = 1 - 0.20 * clamp01(S.use) - 0.018 * f.aimW; r.fk(sp, 0.05 * f.mv + Math.sin(f.phase * TAU * 2) * 0.04 * f.mv, S.yaw, w * 0.10 * f.mv); r.fk(th, 0, 0, 0); r.set(th, r.pos[th], r.quat[th], sq.set(k, 1, k));
    // knees stay inside the skirt: whatever sticks out of the spool is pulled in, the foot keeps its place
    for (const [up, lo, ft] of LEGS) { const U = r.index(up), L = r.index(lo); im.copy(r.world[sp]).invert(); kn.copy(r.pos[L]).applyMatrix4(im); const m = Math.hypot(kn.x, kn.z), R = 0.105; if (m <= R || kn.y < -0.30) continue; kn.x *= R / m; kn.z *= R / m; kn.applyMatrix4(r.world[sp]); fw.set(0, 0, 1).applyQuaternion(r.quat[L]); const F = r.pos[r.index(ft)]; r.aim(U, hp.copy(r.pos[U]), kn, fw, 1, kn.distanceTo(hp) / f.d.legU); r.aim(L, kn, F, fw, 1, kn.distanceTo(F) / f.d.legL); }
  },
};
