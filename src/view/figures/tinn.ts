/** Tinn — cast tin soldier. Glossy enamel over grey metal, mould seams, chips where a child's fingers have been. One leg came out of the mould a little bent. */
import * as THREE from 'three';
import { clamp01, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, lathe, rbox, rod, tube, plate, geo } from './builder';
import { at, blend, cone, cut, cyl, ellipsoid, grow, inter, mesh, plane, rbox as sbox, sphere, spun, torus, union, warp, type SDF } from './sdf';
import { Spring } from './rig';
import { CELL } from './atlas';
import { BRASS, TIN, arrow, base, hand, props, strings } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { ring, track } from './pose';

const D: Dims = { hipY: 0.505, hipW: 0.082, legU: 0.205, legL: 0.205, ankleY: 0.080, waistY: 0.555, neckY: 0.895, shoulderY: 0.825, shoulderW: 0.172, armU: 0.175, armL: 0.185, eyeY: 0.232, headY: 0.23, headR: 0.42 };
const W: WeaponDef = { kind: 'crossbow', tipU: [0.315, 0.012, 0.175], tipL: [-0.315, 0.012, 0.175], limbAt: 0.03, limbZ: 0.265, brace: 0.17, draw: 0.215, bend: 0.36, trigger: [0, -0.058, -0.115], fore: [0, -0.045, 0.105] };
const RED = '#a8241c', NAVY = '#1f2c48', FLESH = '#dfa684', BLACK = '#17161a', WHITE = '#e9e4d6', TROU = '#3d4f70';
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** keep the seam plane (z = 0) but decorrelate the noise */
const T = (k: number) => (x: number, y: number, z: number): [number, number, number] => [x + k * 0.73, y + k * 1.31, z];

function build(b: FigureBuilder, d: Dims): void {
  const E = M.enamel;
  // ---- head
  const skull = blend(0.09, ellipsoid([0, 0.255, -0.008], [0.222, 0.215, 0.215]), ellipsoid([0, 0.150, 0.020], [0.192, 0.135, 0.185]));
  let head: SDF = blend(0.016, skull, sphere([0, 0.196, 0.228], 0.036)); head = blend(0.018, head, ellipsoid([0.214, 0.205, -0.005], [0.024, 0.044, 0.034]), ellipsoid([-0.214, 0.205, -0.005], [0.024, 0.044, 0.034]));
  b.add(mesh(head, [-0.27, -0.02, -0.26], [0.27, 0.50, 0.29], 0.0215), { bone: 'head', mat: E, color: FLESH, ao: 'head', texSeed: 0, tex: T(1), wear: 0.12, cell: CELL.tinn, uv: (x, y, _z, _a, _b, nz) => (nz > 0.02 ? [0.5 + x / 0.42, 0.5 + (y - 0.212) / 0.42] : [-1, -1]) });
  // hair & sideburns: cast relief
  let hair: SDF = inter(grow(skull, 0.014), union(plane([0, 0.1, 1], -0.012), at(plane([-1, 0, 0.42], 0), [0.196, 0, 0.0]), at(plane([1, 0, 0.42], 0), [-0.196, 0, 0.0])), 0.012); hair = inter(hair, plane([0, -1, 0], -0.095), 0.02); { const h = hair; hair = (x, y, z) => h(x, y, z) + 0.004 * Math.sin((y + z * 0.4) * 95); }
  b.add(mesh(hair, [-0.27, 0.05, -0.26], [0.27, 0.42, 0.14], 0.022), { bone: 'head', mat: E, color: '#3a2417', ao: 'head', texSeed: 0, tex: T(2), wear: 0.1, keep: (x, y, z) => y < 0.36 });
  // the moustache: two curls
  const mo = (s: number): SDF => blend(0.012, cone([s * 0.012, 0.142, 0.226], [s * 0.066, 0.130, 0.222], 0.019, 0.022), cone([s * 0.066, 0.130, 0.222], [s * 0.120, 0.146, 0.185], 0.021, 0.013), cone([s * 0.120, 0.146, 0.185], [s * 0.140, 0.180, 0.172], 0.012, 0.006));
  b.add(mesh(blend(0.008, mo(1), mo(-1)), [-0.17, 0.09, 0.14], [0.17, 0.21, 0.27], 0.0135), { bone: 'head', mat: E, color: '#3a2417', ao: '', wear: 0.08 });
  b.both((s) => { b.add(ball(0.0265, 12, 1.32, 0.60), { bone: 'eyes', at: [s * 0.078, 0, 0.205], rot: [0, s * 0.34, 0], mat: M.eye, color: '#15110f', ao: '' }); b.add(ball(0.0078, 8), { bone: 'eyes', at: [s * 0.078 + 0.009, 0.013, 0.2205], mat: M.glow, color: '#fff6e6', ao: '' }); });
  // ---- shako
  const H = { bone: 'hat', ao: 'hat' } as const;
  b.add(lathe([[0.215, -0.010], [0.236, -0.006, 0.008], [0.232, 0.030, 0.006], [0.221, 0.036, 0.006], [0.228, 0.235, 0.010], [0.250, 0.262, 0.006], [0.250, 0.282, 0.008], [0.225, 0.292, 0.01], [0.10, 0.280, 0.02], [0, 0.278]], 34), { ...H, scale: [1, 1, 0.97], mat: E, color: BLACK, texSeed: 0, tex: T(5), wear: 0.5 });
  b.add(lathe([[0.228, -0.016], [0.243, -0.012, 0.005], [0.243, 0.018, 0.005], [0.228, 0.022]], 34), { ...H, scale: [1, 1, 0.97], mat: M.brass, color: BRASS });
  { // peak: a stamped crescent, sloping down over the brow
    const nu = 26, prof: [number, number][] = [[0, 0.012], [0.5, 0.013], [0.94, 0.010], [1, 0.002], [0.97, -0.006], [0.5, -0.004], [0, -0.005]], Pp: number[] = [], Np: number[] = [], Up: number[] = [], Ip: number[] = [], m = prof.length;
    for (let i = 0; i <= nu; i++) { const a = -1.12 + (i / nu) * 2.24, w = 0.108 * Math.pow(Math.max(0, Math.cos((a / 1.12) * 1.5708)), 0.62) + 0.004; for (let k = 0; k < m; k++) { const [v, y] = prof[k], r = 0.232 + w * v; Pp.push(Math.sin(a) * r, -0.004 + y - v * w * 0.52 - v * v * w * 0.10, Math.cos(a) * r); const p = prof[Math.max(0, k - 1)], q = prof[Math.min(m - 1, k + 1)]; let nx = -(q[1] - p[1]) * 1, ny = (q[0] - p[0]) * w; if (k === 3) { nx = 1; ny = 0.2; } const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; Np.push(Math.sin(a) * (nx + ny * 0.5), ny, Math.cos(a) * (nx + ny * 0.5)); Up.push(-1, -1); } }
    for (let i = 0; i < nu; i++) for (let k = 0; k < m - 1; k++) { const q = i * m + k; Ip.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } b.add(geo(Pp, Np, Up, Ip), { ...H, scale: [1, 1, 0.97], mat: E, color: BLACK, texSeed: 0, tex: T(5), wear: 0.45, uv: () => [-1, -1] });
  }
  // plate, cockade, cords
  b.add(plate([...Array(16)].map((_, i) => { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.052 : 0.082; return [Math.sin(a) * r, Math.cos(a) * r] as [number, number]; }), 0.018, 0.005, 1), { ...H, at: [0, 0.150, 0.222], rot: [-0.03, 0, 0], scale: 0.86, mat: M.brass, color: BRASS, cell: CELL.shako, uv: (x, y) => [0.5 + x / 0.2, 0.5 + y / 0.2] });
  const cord = (y0: number, dip: number, r: number, z: number): [number, number, number][] => [...Array(9)].map((_, i) => { const a = -1.45 + (i / 8) * 2.9; return [Math.sin(a) * r, y0 - dip * Math.cos(a * 1.08), Math.cos(a) * r * z] as [number, number, number]; });
  b.add(tube(cord(0.236, 0.205, 0.246, 0.99), 0.0095, 6, 26), { ...H, mat: M.thread, tint: true, ao: '', uv: () => [-1, -1], tex: (x, y, z) => [z, x * 0.8, y] }); for (const s of [1, -1]) { b.add(ball(0.019, 8, 1.2), { ...H, at: [s * 0.242, 0.238, 0.028], mat: M.thread, tint: true, ao: '' }); }
  b.add(lathe([[0.022, 0], [0.026, 0.012, 0.004], [0.018, 0.045, 0.006], [0, 0.052]], 12), { ...H, at: [0, 0.255, 0.215], rot: [0.12, 0, 0], mat: M.brass, color: BRASS, ao: '' });
  { // plume: three soft lobes on two springs
    const pl = blend(0.03, ellipsoid([0, 0.045, 0], [0.050, 0.058, 0.050]), ellipsoid([0, 0.120, 0.0], [0.078, 0.080, 0.074]), ellipsoid([0, 0.195, -0.014], [0.070, 0.070, 0.070]), ellipsoid([0, 0.245, -0.040], [0.046, 0.044, 0.050])); const f: SDF = (x, y, z) => pl(x, y, z) + 0.006 * Math.sin(y * 70 + Math.atan2(x, z) * 3) + 0.004 * Math.sin(Math.atan2(x, z) * 9 + y * 25);
    b.add(mesh(f, [-0.09, -0.02, -0.13], [0.09, 0.30, 0.08], 0.018), { bone: 'plume0', bone2: 'plume1', w: (_x, y) => smooth(0.05, 0.20, y), mat: M.wool, tint: true, ao: '', color: (_x, y) => new THREE.Color(1, 1, 1).multiplyScalar(lerp(0.75, 1.12, clamp01(y / 0.26))) }); }
  // chin strap: brass scales on a brass cord
  b.both((s) => { b.add(tube([0, 1, 2, 3, 4, 5, 6].map((i) => { const t = i / 6, a = lerp(1.45, 0, t), y = lerp(0.300, 0.018, Math.pow(t, 0.9)), r = lerp(0.228, 0.197, t); return [s * Math.sin(a) * r, y, Math.cos(a) * r + 0.022 * t] as [number, number, number]; }), 0.0085, 5, 14, 0.5, [0, 1, 0.2]), { bone: 'head', mat: M.brass, color: '#8f6a2a', ao: '', uv: () => [-1, -1] }); });
  b.both((s) => { for (let i = 0; i < 6; i++) { const t = i / 5.4, a = lerp(1.42, 0.13, t), y = lerp(0.290, 0.030, Math.pow(t, 0.9)), r = lerp(0.236, 0.205, t); b.add(ball(0.0205, 9, 0.80, 0.50), { bone: 'head', at: [s * Math.sin(a) * r, y, Math.cos(a) * r + 0.022 * t], rot: [0.2, s * a, 0], mat: M.brass, color: BRASS, ao: '' }); } });
  // ---- coat
  const torso = spun(0.44, 0.90, (y) => (y < 0.555 ? lerp(0.185, 0.146, smooth(0.44, 0.545, y)) : y < 0.76 ? lerp(0.146, 0.184, smooth(0.56, 0.74, y)) : lerp(0.184, 0.092, smooth(0.75, 0.90, y))), 1, 0.84); let coat: SDF = blend(0.05, torso, ellipsoid([0, 0.735, 0.045], [0.140, 0.105, 0.120]));
  coat = cut(coat, cyl(0.40, 0.475, 0.155, 0.13, 0.01, 1, 0.84), 0.006); coat = cut(coat, sbox([0, 0.455, 0.16], [0.030, 0.045, 0.12], 0.015), 0.012);
  const tail = (s: number): SDF => warp(sbox([s * 0.078, 0.405, -0.135], [0.066, 0.115, 0.017], 0.014), (p) => { p[2] += (0.50 - p[1]) * 0.30 + p[0] * p[0] * -2.4; });
  coat = blend(0.022, coat, tail(1), tail(-1));
  b.add(mesh(coat, [-0.24, 0.27, -0.25], [0.24, 0.93, 0.22], 0.0245), { bone: 'chest', bone2: 'hips', w: (_x, y) => 1 - smooth(0.50, 0.60, y), at: [0, -d.waistY, 0], mat: E, color: RED, ao: 'body', texSeed: 0, tex: T(7), wear: 0.62, cell: CELL.coat, uv: (x, y, z, _a, _b, nz) => (z > 0 && y > 0.60 && nz > -0.1 ? [0.5 + x / 0.42, (y - 0.585) / 0.30] : [-1, -1]) });
  // turn-backs, collar, cuffs
  b.add(lathe([[0.098, -0.032], [0.112, -0.030, 0.006], [0.121, 0.030, 0.008], [0.100, 0.036]], 24), { bone: 'chest', at: [0, d.neckY - d.waistY - 0.012, 0.004], scale: [1, 1, 0.95], mat: E, color: NAVY, ao: 'body', wear: 0.6 });
  b.add(new THREE.TorusGeometry(0.119, 0.0062, 5, 24).rotateX(Math.PI / 2), { bone: 'chest', at: [0, d.neckY - d.waistY + 0.021, 0.004], scale: [1, 1, 0.95], mat: M.brass, color: BRASS, ao: '' });
  // sash in the player's colour, knot at the left
  b.add(tube([...Array(17)].map((_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.sin(a) * 0.158, Math.sin(a) * 0.006, Math.cos(a) * 0.137] as [number, number, number]; }), 0.027, 7, 28, 0.42, [0, 1, 0]), { bone: 'chest', bone2: 'hips', w: () => 0.5, at: [0, 0.556 - d.waistY, 0.002], scale: [1, 1, 1], mat: M.cloth, tint: true, ao: 'body', uv: () => [-1, -1] });
  b.add(ball(0.034, 9, 0.85, 0.7), { bone: 'hips', at: [0.150, 0.050, 0.055], mat: M.cloth, tint: true, ao: '' });
  // buttons, belt plate
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const y = 0.655 + i * 0.056, x = s * (0.050 + i * 0.010); b.add(ball(0.0125, 8, 1, 0.6), { bone: 'chest', at: [x, y - d.waistY, 0.146 + Math.sin(((y - 0.6) / 0.28) * Math.PI) * 0.022 - x * x * 1.1], mat: M.brass, color: BRASS, ao: '' }); }
  b.add(rbox(0.026, 0.031, 0.008, 0.006, 1), { bone: 'chest', at: [0, 0.722 - d.waistY, 0.170], mat: M.brass, color: BRASS, ao: '' });
  // ---- arms
  b.both((s, t) => {
    b.add(mesh(blend(0.02, cone([0, 0.0, 0], [0, -d.armU, 0], 0.062, 0.050), sphere([0, 0.004, 0], 0.066)), [-0.09, -d.armU - 0.07, -0.09], [0.09, 0.09, 0.09], 0.021), { bone: 'armU' + t, mat: E, color: RED, ao: 'arm' + t, texSeed: 0, tex: T(11 + s), wear: 0.6 });
    b.add(mesh(cone([0, 0, 0], [0, -d.armL + 0.07, 0], 0.050, 0.047), [-0.08, -d.armL - 0.02, -0.08], [0.08, 0.07, 0.08], 0.021), { bone: 'armL' + t, mat: E, color: RED, ao: 'arm' + t, texSeed: 0, tex: T(14 + s), wear: 0.6 });
    b.add(lathe([[0.044, -d.armL + 0.032], [0.064, -d.armL + 0.034, 0.006], [0.060, -d.armL + 0.092, 0.006], [0.047, -d.armL + 0.096]], 18), { bone: 'armL' + t, mat: E, color: NAVY, ao: '', wear: 0.6 }); for (const k of [-1, 1]) b.add(ball(0.009, 7), { bone: 'armL' + t, at: [s * 0.060, -d.armL + 0.063, k * 0.018], mat: M.brass, color: BRASS, ao: '' });
    // epaulette
    b.add(lathe([[0, 0.060], [0.068, 0.056, 0.012], [0.080, 0.030, 0.010], [0.070, 0.018, 0.006], [0, 0.020]], 18), { bone: 'armU' + t, bone2: 'chest', w: () => 0.45, at: [s * 0.008, 0.012, 0], rot: [0, 0, -s * 0.18], mat: M.brass, color: BRASS, ao: '' }); for (let i = 0; i < 11; i++) { const a = -1.75 + (i / 10) * 3.5; b.add(rod(0.0088, 0.0088, -0.040, 0.0, 6, 0.004), { bone: 'armU' + t, bone2: 'chest', w: () => 0.3, at: [s * (0.008 + Math.cos(a) * 0.072), 0.030 - Math.cos(a) * 0.012, Math.sin(a) * 0.072], rot: [Math.sin(a) * -0.2, 0, s * Math.cos(a) * 0.22], mat: M.brass, color: BRASS, ao: '' }); }
    hand(b, 'hand' + t, s, 0.98, E, WHITE, false);
    // ---- legs; the right one is slightly bent, as cast
    const bent = s < 0 ? 0.020 : 0, wf = (p: [number, number, number]): void => { p[2] -= bent * Math.sin(((p[1] + d.legL) / d.legL) * Math.PI); p[0] += bent * 0.6 * Math.sin(((p[1] + d.legL) / d.legL) * Math.PI); };
    b.add(mesh(cone([0, 0, 0], [0, -d.legU, 0], 0.074, 0.060), [-0.09, -d.legU - 0.08, -0.09], [0.09, 0.09, 0.09], 0.0225), { bone: 'legU' + t, mat: E, color: TROU, ao: '', texSeed: 0, tex: T(17 + s), wear: 0.6 });
    b.add(mesh(warp(union(cone([0, 0, 0], [0, -d.legL + 0.07, 0], 0.060, 0.050)), wf), [-0.10, -d.legL + 0.01, -0.09], [0.10, 0.08, 0.10], 0.0225), { bone: 'legL' + t, mat: E, color: TROU, ao: '', texSeed: 0, tex: T(20 + s), wear: 0.6 });
    b.add(tube([[s * 0.070, 0.06, 0], [s * 0.066, -0.10, 0], [s * 0.059, -d.legU, 0]], 0.011, 5, 8, 0.5, [0, 0, 1]), { bone: 'legU' + t, mat: E, color: '#c8a23c', ao: '', uv: () => [-1, -1] });
    let boot: SDF = blend(0.028, cone([0, 0.125, -0.004], [0, 0.0, -0.004], 0.072, 0.054), cone([0, -0.034, 0.0], [s * 0.004, -0.034, 0.108], 0.050, 0.045)); boot = cut(boot, plane([0, 1, 0], -0.066)); boot = cut(boot, plane([0, -1, 0.30], -0.122), 0.006);
    b.add(mesh(boot, [-0.09, -0.08, -0.09], [0.09, 0.14, 0.18], 0.0195), { bone: 'foot' + t, mat: E, color: BLACK, ao: '', texSeed: 0, tex: T(23 + s), wear: 0.7 }); b.add(rbox(0.050, 0.010, 0.030, 0.006, 1), { bone: 'foot' + t, at: [0, -0.070, -0.022], mat: M.tin, color: TIN, ao: '' });
  });
  // ---- heavy crossbow
  const X_ = { bone: 'bow' } as const;
  { let st: SDF = blend(0.02, sbox([0, -0.008, 0.02], [0.021, 0.022, 0.26], 0.009), cone([0, -0.016, -0.18], [0, -0.052, -0.285], 0.022, 0.034), cone([0, -0.02, -0.095], [0, -0.075, -0.140], 0.018, 0.016)); st = cut(st, sbox([0, 0.018, 0.10], [0.006, 0.008, 0.22], 0.003)); b.add(mesh(st, [-0.05, -0.12, -0.33], [0.05, 0.03, 0.30], 0.0155), { ...X_, mat: M.darkwood, color: '#7a4526', ao: '', tex: (x, y, z) => [x, z, y] }); }
  b.add(rbox(0.030, 0.026, 0.030, 0.008, 1), { ...X_, at: [0, 0.002, 0.262], mat: M.brass, color: BRASS, ao: '' }); b.add(rbox(0.0225, 0.0235, 0.012, 0.005, 1), { ...X_, at: [0, -0.008, -0.02], mat: M.brass, color: BRASS, ao: '' }); b.add(lathe([[0, -0.026], [0.018, -0.026, 0.004], [0.018, 0.026, 0.004], [0, 0.026]], 12).rotateZ(Math.PI / 2), { ...X_, at: [0, 0.014, -0.046], mat: M.steel, color: '#9aa0a5', ao: '' });
  b.add(tube([[0.022, 0, 0.28], [0.040, -0.004, 0.315], [0.026, -0.006, 0.350], [-0.026, -0.006, 0.350], [-0.040, -0.004, 0.315], [-0.022, 0, 0.28]], 0.0075, 6, 18), { ...X_, mat: M.steel, color: '#7e8488', ao: '', uv: () => [-1, -1] }); b.add(tube([[0, -0.03, -0.05], [0, -0.062, -0.06], [0, -0.068, -0.10]], 0.0055, 5, 8), { ...X_, mat: M.steel, color: '#7e8488', ao: '', uv: () => [-1, -1] });
  for (const s of [1, -1]) { b.add(tube([[s * 0.0, 0.012, 0.268], [s * 0.10, 0.012, 0.276], [s * 0.21, 0.012, 0.250], [s * 0.315, 0.012, 0.176]], (t) => lerp(0.028, 0.017, t), 8, 14, 0.42, [0, 0, 1]), { bone: 'bow', bone2: s > 0 ? 'limbU' : 'limbL', w: (x) => Math.min(1, Math.sqrt(clamp01((Math.abs(x) - 0.02) / 0.29))), mat: M.steel, color: '#8d959b', ao: '', uv: () => [-1, -1] }); b.add(ball(0.015, 8), { bone: s > 0 ? 'limbU' : 'limbL', at: [s * 0.284, 0, -0.088], mat: M.brass, color: BRASS, ao: '' }); }
  strings(b, 0.0062, '#d9cfb4'); arrow(b, 'arrow', { tint: true, len: 0.30, r: 0.0105, tip: 'bolt', shaft: '#b98d58' });
  // cartridge box on the back, bolts showing
  b.add(rbox(0.070, 0.046, 0.032, 0.012, 2), { bone: 'hips', at: [-0.135, 0.018, -0.120], rot: [0.12, 0.72, 0], mat: M.leather, color: '#2a2220', ao: '' }); for (let i = 0; i < 4; i++) arrow(b, 'hips', { at: [-0.175 + i * 0.026, 0.148, -0.098 - i * 0.022], rot: [Math.PI / 2 + 0.1, 0.3 * i, 0], len: 0.14, head: false, tint: true, lite: true, r: 0.0095 });
  props(b, d); base(b, '#3f5a3c');
}
const g1 = track([0, 0], [0.30, 1], [0.46, 1], [0.52, 0, 'out'], [1.0, 0]);
export const tinn: HeroSpec = {
  id: 'tinn', name: 'Tinn', dims: D, weapon: W,
  style: { cycle: 2.05, stride: 0.46, lift: 0.17, bounce: 0.030, lean: 0.17, width: 1.0, sway: 0.7, stance: 0.098, limp: 0.35 },
  bones: [{ name: 'hat', parent: 'head', at: [0, D.neckY + 0.335, -0.012] }, { name: 'plume0', parent: 'hat', at: [0, D.neckY + 0.62, 0.195] }, { name: 'plume1', parent: 'plume0', at: [0, D.neckY + 0.72, 0.19] }],
  build,
  sheets: (d) => [
    { w: 3, h: 7, bone: 'hips', thick: 0.013, mat: M.cloth, color: '#ffffff', tint: true, stiff: 0.3, damp: 2.4, grav: 7, drag: 2, shape: (u, v, o) => o.set(0.162 + v * 0.03 + (u - 0.5) * 0.01, d.hipY + 0.045 - v * 0.23, 0.055 + (0.5 - u) * 0.070) },
    { w: 3, h: 6, bone: 'hips', thick: 0.013, mat: M.cloth, color: '#e6e6e6', tint: true, stiff: 0.3, damp: 2.4, grav: 7, drag: 2.3, shape: (u, v, o) => o.set(0.160 + v * 0.035 + (u - 0.5) * 0.01, d.hipY + 0.045 - v * 0.16, 0.030 - v * 0.05 + (0.5 - u) * 0.066) },
  ],
  balls: (r) => [{ bone: r.index('hips'), at: V(0, -0.02, 0), r: 0.15 }, { bone: r.index('legUL'), at: V(0, -0.08, 0), r: 0.075 }],
  springs: (r) => [new Spring(r.index('plume0'), V(0, 1, -0.10).normalize(), 0.12, 700, 13, 0, 0.35), new Spring(r.index('plume1'), V(0, 0.98, -0.16).normalize(), 0.16, 380, 9, 1, 0.55)],
  idle(p, t, f) {
    // attention, more or less. The bent leg gives him away.
    p.hy -= 0.008; p.hr += 0.045; p.cr -= 0.05; p.cp -= 0.05; p.np += 0.03; p.frz += 0.05; p.bx = -0.02; p.by = -0.62; p.bz = 0.74; p.bp = -0.86; p.bw = 0.95; p.br = -0.15; p.rn = 1; p.lb = 1; p.dr = 1; p.ar = 0;
    const c = t % 11, tw = smooth(3.4, 3.8, c) * (1 - smooth(6.0, 6.4, c)); // twirls his moustache
    if (tw > 0) { const s = Math.sin((c - 3.8) * 9) * 0.05; p.rn = 1 - tw; p.rx = lerp(p.rx, -0.42 + s, tw); p.ry = lerp(p.ry, 0.60 + Math.cos((c - 3.8) * 9) * 0.05, tw); p.rz = lerp(p.rz, 0.78, tw); p.er = tw; p.nr -= 0.12 * tw; p.np -= 0.08 * tw; p.ny += 0.18 * tw; p.cp -= 0.05 * tw; }
    const cl = smooth(8.3, 8.5, c) * (1 - smooth(8.62, 8.70, c)); if (cl > 0) { p.fly += 0.06 * cl; p.flx += 0.05 * cl; p.hy += 0.015 * cl; } void f; // heel click
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.02 - w * 0.06; p.by = -0.50 + Math.abs(w) * 0.05; p.bz = 0.76; p.bp = -0.50 - w * 0.06; p.bw = 0.72; p.br = -0.1; p.rn = 1; p.dr = 1; p.ar = 1; },
  perf: {
    /** Punch Bolt: he braces, winds it one click too far, and is pushed backwards by it */
    q: { dur: 1.0, in: 0.07, out: 0.24, run(p, t, f) {
      const w = g1(t), fire = t > 0.50 ? ring(t - 0.50, 2.4, 5.5) : 0, ar = f.arNow, up = smooth(0.30, 0.44, t); p.uy = ar; p.cy = ar - 0.5; p.ny = ar - 0.05; p.rn = 1; p.lb = 1; p.g1 = (1 - up) * w; p.dr = t < 0.50 ? Math.max(w, 0.0) * 1.12 : 0; p.ar = t < 0.50 ? 1.2 : 0; p.bx = lerp(-0.05, -0.26, up); p.by = lerp(-0.72, -0.10, up) + fire * 0.18; p.bz = lerp(0.55, 0.70, up) - fire * 0.42; p.bp = lerp(0.65, 0, up) - fire * 0.65; p.br = 0;
      p.cp = lerp(0.42, 0.20, up) - fire * 0.50; p.np = lerp(0.30, 0.10, up) - fire * 0.2; p.hy = -0.11 * smooth(0, 0.22, t); p.hz = -0.02 - Math.max(0, fire) * 0.10; p.flz += 0.17; p.frz -= 0.14; p.flw = ar * 0.4 + 0.1; p.frw = ar * 0.4 - 0.7; p.er = 0.6; p.bl = t > 0.46 && t < 0.62 ? 1 : 0; if (t >= 0.50 && t - 0.034 < 0.50) { f.kick(-2.6); f.st.hat = 1.9; } } },
    /** Hold the Line: a stamp that shakes the shelf, crossbow raised, a very small roar */
    r: { dur: 1.25, in: 0.07, out: 0.28, run(p, t, f) {
      const up = smooth(0, 0.16, t) * (1 - smooth(0.20, 0.27, t)), st = t > 0.27 ? ring(t - 0.27, 3, 7) : 0, sh = smooth(0.30, 0.44, t) * (1 - smooth(1.02, 1.2, t)), ar = f.arNow; p.uy = ar; p.cy = ar * 1 - 0.1; p.ny = ar; p.lb = 1; p.rn = 0; p.ar = 1; p.dr = 1;
      p.frz += 0.20 * up; p.fry += 0.24 * up; p.frp = -0.2 * up; p.frx -= 0.03; p.flx += 0.02; p.hy = 0.02 * up - 0.07 * (t > 0.27 ? 1 : 0) * (1 - sh * 0.3) - st * 0.03; p.cp = -0.16 * up + 0.05 - 0.24 * sh + st * 0.12; p.np = -0.26 * sh; p.bx = lerp(0.35, 0.62, sh); p.by = lerp(-0.2, 1.05, sh); p.bz = lerp(0.5, 0.25, sh); p.bp = lerp(-0.6, -1.25, sh); p.bw = 0.2; p.el = 0.9; p.rx = lerp(-0.6, -0.85, sh); p.ry = lerp(-0.7, -0.42, sh); p.rz = lerp(0.3, 0.02, sh); p.er = 0.2; p.nr = Math.sin(t * 46) * 0.022 * sh; if (t >= 0.27 && t - 0.034 < 0.27) { f.kick(-3); f.st.hat = 1.6; } } },
  },
  early(f, dt) {
    // the shako is a loose fit
    const S = f.st; let y = S.hatY ?? 0, v = S.hatV ?? 0; if (S.hat) { v = S.hat; S.hat = 0; } if (f.flash > 0.95) v = 1.2; v -= 14 * dt; y += v * dt; if (y < 0) { y = 0; v = Math.abs(v) > 0.4 ? -v * 0.35 : 0; } S.hatY = y; S.hatV = v;
    const r = f.rig, h = r.index('hat'); r.fk(h, -0.05 + y * 0.5, 0, y * 0.6); r.set(h, r.pos[h].addScaledVector(TMP.set(0, 1, 0).applyQuaternion(r.quat[h]), y), r.quat[h], r.scale[h]);
  },
};
const TMP = new THREE.Vector3();
