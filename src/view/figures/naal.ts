/** Nål — seamstress. Glazed porcelain head and hands, linen bodice, and a wooden thread spool for a skirt. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, M, ball, lathe, rod, tube } from './builder';
import { at, blend, cone, cut, ellipsoid, grow, inter, mesh, plane, rbox as sbox, sphere, spun, union, type SDF } from './sdf';
import { Spring } from './rig';
import { CELL } from './atlas';
import { arrow, base, bowLimbs, hand, props, stitches, strings } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { ring, track } from './pose';

const D: Dims = { hipY: 0.52, hipW: 0.080, legU: 0.215, legL: 0.215, ankleY: 0.060, waistY: 0.585, neckY: 0.905, shoulderY: 0.835, shoulderW: 0.140, armU: 0.175, armL: 0.185, eyeY: 0.232, headY: 0.23, headR: 0.42 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.52, -0.150], tipL: [0, -0.52, -0.150], limbAt: 0.05, brace: 0.150, draw: 0.27, bend: 0.30, reach: [0.05, 0.02, 0.62] };
const PORC = '#efe4d8', HAIR = '#2e1d1c', LINEN = '#54686b', VELVET = '#9c2230', SPOOL = '#d3a468';
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const PINS: [number, number, string][] = [[0.3, 0.25, '#e9e2d0'], [1.5, 0.45, '#2f7f8c'], [2.6, 0.2, '#e0a83a'], [3.7, 0.5, '#d9482e'], [4.6, 0.25, '#e9e2d0'], [5.5, 0.55, '#6a8f3a'], [0.9, 0.85, '#d9482e'], [3.0, 0.95, '#2f7f8c'], [5.0, 1.0, '#e0a83a']];

function build(b: FigureBuilder, d: Dims): void {
  // ---- head
  const skull = blend(0.09, ellipsoid([0, 0.262, -0.008], [0.232, 0.225, 0.222]), ellipsoid([0, 0.160, 0.028], [0.188, 0.142, 0.188]));
  let head: SDF = blend(0.026, skull, ellipsoid([0, 0.186, 0.226], [0.019, 0.017, 0.020])); head = cut(head, union(ellipsoid([0.082, 0.232, 0.252], [0.052, 0.046, 0.040]), ellipsoid([-0.082, 0.232, 0.252], [0.052, 0.046, 0.040])), 0.025);
  b.add(mesh(head, [-0.27, -0.02, -0.26], [0.27, 0.52, 0.28], 0.0215), { bone: 'head', mat: M.porcelain, color: PORC, ao: 'head', aoMul: 0.8, keep: (_x, y, z) => z > -0.03 && y < 0.44, cell: CELL.naal, uv: (x, y, _z, _a, _b, nz) => (nz > 0.02 ? [0.5 + x / 0.43, 0.5 + (y - 0.214) / 0.43] : [-1, -1]) });
  b.add(rod(0.058, 0.070, -0.05, 0.06, 16), { bone: 'head', mat: M.porcelain, color: PORC, ao: 'head' });
  b.both((s) => { b.add(ball(0.0275, 12, 1.42, 0.60), { bone: 'eyes', at: [s * 0.080, 0, 0.202], rot: [0, s * 0.32, 0], mat: M.eye, color: '#1a1214', ao: '' }); b.add(ball(0.0082, 8), { bone: 'eyes', at: [s * 0.080 + 0.009, 0.015, 0.2185], mat: M.glow, color: '#fff6ee', ao: '' }); b.add(ball(0.018, 9, 1.3), { bone: 'head', at: [s * 0.226, 0.118, 0.018], mat: M.brass, color: '#d0a045', ao: '' }); });
  // glazed hair: centre parting, comb marks, tucked behind the ears
  let hair: SDF = inter(grow(skull, 0.022), union(at(plane([-0.62, -1, 0.10], 0), [0.0, 0.420, 0.17]), plane([0, 0, 1], -0.005)), 0.014); const h2 = inter(grow(skull, 0.022), union(at(plane([0.62, -1, 0.10], 0), [0.0, 0.420, 0.17]), plane([0, 0, 1], -0.005)), 0.014); { const a = hair; hair = (x, y, z) => Math.max(x > 0 ? a(x, y, z) : h2(x, y, z), 0.045 - y * 0.8 - (z < 0 ? 0.0 : 0)); }
  { const h0 = hair; hair = (x, y, z) => { const c = Math.abs(x); return h0(x, y, z) + 0.0042 * Math.sin((c * 1.2 - y * 0.25 + z * 0.5) * 92) + 0.012 * Math.exp(-((x / 0.010) ** 2)) * (z > -0.1 ? 1 : 0.3); }; }
  b.add(mesh(hair, [-0.28, 0.02, -0.27], [0.28, 0.54, 0.27], 0.0215), { bone: 'head', mat: M.porcelain, color: HAIR, ao: 'head' });
  // bun: a tomato pincushion, quartered with thread
  const bun: SDF = (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z); return ellipsoid([0, 0, 0], [0.128, 0.100, 0.128])(x, y, z) + 0.013 * Math.exp(-90 * ((((((a / TAU) * 6 + 0.5) % 1) + 1) % 1) - 0.5) ** 2) * smooth(0.0, 0.05, r) + 0.02 * Math.exp(-r * r * 900) * (y > 0 ? 1 : 0); };
  b.add(mesh(bun, [-0.15, -0.12, -0.15], [0.15, 0.13, 0.15], 0.0195), { bone: 'bun', at: [0, 0.075, 0], mat: M.velvet, color: VELVET, ao: 'bun' });
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; b.add(tube([0, 1, 2, 3, 4, 5].map((k) => { const t = 0.12 + k * 0.42; return [Math.sin(a) * Math.sin(t) * 0.119, 0.075 + Math.cos(t) * 0.093, Math.cos(a) * Math.sin(t) * 0.119] as [number, number, number]; }), 0.0052, 4, 12), { bone: 'bun', mat: M.thread, color: '#e2c58c', ao: '', uv: () => [-1, -1] }); }
  { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.add(plateLeaf().rotateX(0.5).rotateY(a), { bone: 'bun', at: [0, 0.176, 0], mat: M.felt, color: '#4d6b3a', ao: '' }); } }
  for (const [a, el, c] of PINS) { const dir = V(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'), r = 0.115; b.add(rod(0.0035, 0.0035, -0.03, 0.070, 5, 0.001), { bone: 'bun', at: [dir.x * r, 0.075 + dir.y * r * 0.82, dir.z * r], rot: [e.x, e.y, e.z], mat: M.steel, color: '#c4c9cc', ao: '' }); b.add(ball(0.0170, 9), { bone: 'bun', at: [dir.x * (r + 0.076), 0.075 + dir.y * (r * 0.82 + 0.076), dir.z * (r + 0.076)], mat: M.porcelain, color: c, ao: '' }); }
  // ribbon in the player's colour, tied round the bun
  b.add(tube([...Array(13)].map((_, i) => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.106, 0.012, Math.cos(a) * 0.106] as [number, number, number]; }), 0.021, 6, 24, 0.45, [0, 1, 0]), { bone: 'bun', mat: M.cloth, tint: true, ao: '', uv: () => [-1, -1] });
  for (const s of [1, -1]) b.add(mesh(blend(0.01, at(ellipsoid([0, 0, 0], [0.060, 0.040, 0.020]), [s * 0.058, 0.010, 0], [0, 0, s * 0.45]), ellipsoid([0, 0, 0], [0.020, 0.022, 0.020])), [-0.13, -0.06, -0.04], [0.13, 0.08, 0.04], 0.0155), { bone: 'bun', at: [0, 0.012, -0.118], mat: M.cloth, tint: true, ao: '' });
  // ---- bodice: quilted linen, stitched yoke, peter-pan collar in porcelain white felt
  const body = spun(0.53, 0.90, (y) => (y < 0.61 ? lerp(0.128, 0.112, smooth(0.53, 0.60, y)) : y < 0.80 ? lerp(0.112, 0.148, smooth(0.61, 0.775, y)) : lerp(0.148, 0.062, smooth(0.785, 0.90, y))), 1, 0.86); const bod: SDF = (x, y, z) => blend(0.04, body, ellipsoid([0, 0.735, 0.030], [0.112, 0.072, 0.105]))(x, y, z) + 0.0035 * Math.sin(Math.atan2(x, z) * 14) * smooth(0.76, 0.62, y);
  b.add(mesh(bod, [-0.19, 0.50, -0.17], [0.19, 0.93, 0.19], 0.021), { bone: 'chest', at: [0, -d.waistY, 0], mat: M.cloth, color: LINEN, ao: 'body' });
  b.add(lathe([[0.066, 0.034], [0.082, 0.040, 0.008], [0.158, -0.006, 0.012], [0.150, -0.020, 0.008], [0.080, 0.018]], 30), { bone: 'chest', at: [0, 0.855 - d.waistY, 0.006], scale: [1, 1, 0.92], mat: M.felt, color: '#e8dfcc', ao: 'body' });
  stitches(b, 'chest', [...Array(16)].map((_, i) => { const a = (i / 16) * TAU; return V(Math.sin(a) * 0.150, 0.860 - d.waistY + 0.004, 0.006 + Math.cos(a) * 0.138); }), 22, { color: '#b32a35', closed: true, r: 0.0048 });
  for (let i = 0; i < 3; i++) { b.add(lathe([[0, 0.004], [0.010, 0.004, 0.002], [0.017, 0.008, 0.003], [0.019, 0.0, 0.003], [0, -0.004]], 12).rotateX(Math.PI / 2), { bone: 'chest', at: [0, 0.655 + i * 0.056 - d.waistY, 0.106 + i * 0.016 - (i === 2 ? 0.006 : 0)], mat: M.horn, color: '#d8c39a', ao: '' }); }
  // ---- arms: puffed linen sleeves, porcelain forearms
  b.both((s, t) => {
    const puff: SDF = (x, y, z) => blend(0.02, ellipsoid([0, -0.030, 0], [0.076, 0.082, 0.076]), cone([0, -0.06, 0], [0, -d.armU + 0.02, 0], 0.050, 0.044))(x, y, z) + 0.005 * Math.sin(Math.atan2(x, z) * 8) * smooth(-0.12, -0.02, y); b.add(mesh(puff, [-0.10, -d.armU - 0.04, -0.10], [0.10, 0.08, 0.10], 0.0195), { bone: 'armU' + t, mat: M.cloth, color: LINEN, ao: 'arm' + t });
    b.add(lathe([[0.040, -d.armU + 0.022], [0.056, -d.armU + 0.014, 0.006], [0.056, -d.armU - 0.006, 0.006], [0.040, -d.armU - 0.012]], 14), { bone: 'armU' + t, mat: M.felt, color: '#e8dfcc', ao: '' });
    b.add(lathe([[0, 0.044], [0.040, 0.030, 0.02], [0.041, -0.03, 0.01], [0.032, -d.armL + 0.045, 0.01], [0, -d.armL + 0.03]], 14), { bone: 'armL' + t, mat: M.porcelain, color: PORC, ao: 'arm' + t }); hand(b, 'hand' + t, s, 0.90, M.porcelain, PORC, false);
    if (s > 0) { b.add(ball(0.050, 14, 0.62), { bone: 'armLL', at: [0.030, -0.075, 0], rot: [0, 0, -1.35], mat: M.velvet, color: '#3f6a4a', ao: '' }); b.add(lathe([[0.037, -0.092], [0.046, -0.090, 0.004], [0.046, -0.060, 0.004], [0.039, -0.058]], 12), { bone: 'armLL', mat: M.leather, color: '#6a3a1e', ao: '' }); for (let i = 0; i < 4; i++) { const a = i * 1.7; b.add(rod(0.003, 0.003, 0, 0.045, 5, 0.001), { bone: 'armLL', at: [0.055, -0.075 + Math.sin(a) * 0.022, Math.cos(a) * 0.022], rot: [0, 0, -1.4 + 0.2 * i], mat: M.steel, color: '#c4c9cc', ao: '' }); } }
    // ---- stockinged legs, buttoned porcelain boots
    b.add(lathe([[0, 0.04], [0.046, 0.02, 0.02], [0.040, -d.legU, 0.02], [0, -d.legU - 0.03]], 10), { bone: 'legU' + t, mat: M.cloth, color: '#e8dfcc', ao: '' }); b.add(lathe([[0, 0.03], [0.042, 0.01, 0.02], [0.037, -d.legL, 0.01], [0, -d.legL - 0.01]], 12), { bone: 'legL' + t, mat: M.cloth, color: (_x, y) => (Math.floor((y + 1) / 0.036) % 2 ? '#e8dfcc' : '#a8323a'), ao: '' });
    const boot = cut(blend(0.022, cone([0, 0.055, -0.006], [0, 0, -0.004], 0.047, 0.045), cone([0, -0.022, 0], [s * 0.004, -0.026, 0.098], 0.043, 0.030)), plane([0, 1, 0], -0.050)); b.add(mesh(boot, [-0.07, -0.06, -0.07], [0.07, 0.11, 0.15], 0.0165), { bone: 'foot' + t, mat: M.porcelain, color: '#5a2028', ao: '' });
  });
  // ---- the spool: turned birch flanges, a core, and a great deal of thread
  const S_ = { bone: 'spool', ao: 'spool' } as const, wood = (x: number, y: number, z: number): [number, number, number] => [x * 0.7, z * 0.7, y];
  b.add(lathe([[0.070, 0.020], [0.150, 0.020, 0.008], [0.178, 0.008, 0.010], [0.186, -0.016, 0.010], [0.172, -0.036, 0.008], [0.110, -0.052, 0.02], [0.09, -0.06]], 34), { ...S_, mat: M.birch, color: SPOOL, tex: wood }); b.add(lathe([[0.09, -0.32], [0.13, -0.318, 0.01], [0.226, -0.345, 0.012], [0.250, -0.366, 0.012], [0.250, -0.392, 0.012], [0.232, -0.404, 0.006], [0.13, -0.404, 0.01], [0.12, -0.37]], 40), { ...S_, mat: M.birch, color: SPOOL, tex: wood });
  b.add(lathe([[0.2475, -0.374, 0], [0.2535, -0.376, 0.002], [0.2535, -0.383, 0.002], [0.2475, -0.385]], 40), { ...S_, mat: M.enamel, color: '#2c4a5c', ao: '', wear: 0.4 });
  { const rows = 13, pts: number[][] = [[0.09, -0.050]]; for (let i = 0; i <= rows; i++) { const t = i / rows, r = lerp(0.152, 0.208, Math.pow(t, 0.85)) + 0.012 * Math.sin(t * Math.PI) + (i % 2 ? 0.0035 : -0.001); pts.push([r, -0.054 - t * 0.284, 0.004]); } pts.push([0.09, -0.340]); b.add(lathe(pts, 40), { bone: 'thread', ao: 'spool', mat: M.thread, tint: true, uv: () => [-1, -1], tex: (x, y, z) => [x, y + Math.atan2(x, z) * 0.0012, z] }); }
  // ---- needle bow
  bowLimbs(b, W, { mat: M.steel, color: '#cfd4d6', pts: [[0, 0, 0.012], [0, 0.12, 0.020], [0, 0.27, -0.006], [0, 0.42, -0.080], [0, 0.535, -0.165]], r: (t) => lerp(0.0165, 0.0065, t), flat: 0.95 }); b.add(new THREE.TorusGeometry(0.018, 0.0060, 6, 12).scale(0.7, 1.35, 1).rotateY(Math.PI / 2), { bone: 'limbU', at: [0, 0.490, -0.172], rot: [-0.62, 0, 0], mat: M.steel, color: '#cfd4d6', ao: '' });
  b.add(lathe([[0.014, -0.060], [0.0245, -0.054, 0.005], [0.0245, 0.054, 0.005], [0.014, 0.060]], 12), { bone: 'bow', at: [0, 0, 0.013], mat: M.thread, color: '#b32a35', ao: '' }); strings(b, 0.0060, '#b81f2c');
  arrow(b, 'arrow', { len: 0.42, r: 0.0068, tip: 'needle', matShaft: M.steel, shaft: '#cfd4d6', fletch: '#b81f2c', tint: true });
  props(b, d); base(b, '#7a5236');
}
function plateLeaf(): THREE.BufferGeometry { const g = new THREE.SphereGeometry(0.03, 7, 5); g.scale(0.55, 0.16, 1.25); g.translate(0, 0, 0.032); const N = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < N.count; i++) { v.set(N.getX(i) / 0.55, N.getY(i) / 0.16, N.getZ(i) / 1.25).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; }

const sew = track([0, 0], [0.12, -0.6, 'out'], [0.24, 1, 'out'], [0.36, -0.7, 'io'], [0.48, 1, 'out'], [0.60, -0.8, 'io'], [0.74, 1.1, 'out'], [0.95, 0]);
export const naal: HeroSpec = {
  id: 'naal', name: 'Nål', dims: D, weapon: W,
  style: { cycle: 1.75, stride: 0.34, lift: 0.10, bounce: 0.022, lean: 0.16, width: 0.95, sway: 1.5, stance: 0.090 },
  bones: [{ name: 'bun', parent: 'head', at: [0, D.neckY + 0.455, -0.040] }, { name: 'spool', parent: 'hips', at: [0, 0.555, 0] }, { name: 'thread', parent: 'spool', at: [0, 0.555, 0] }],
  build,
  balls: (r) => [{ bone: r.index('chest'), at: V(0, 0.15, 0), r: 0.128 }, { bone: r.index('chest'), at: V(0, 0.03, 0), r: 0.112 }, { bone: r.index('spool'), at: V(0, -0.06, 0), r: 0.17 }, { bone: r.index('spool'), at: V(0, -0.20, 0), r: 0.205 }],
  sheets: (d) => [
    // measuring tape round her neck, two ends down the front
    { w: 3, h: 9, bone: 'chest', pinRows: 2, thick: 0.007, mat: M.cloth, color: '#e9c65a', cell: CELL.tape, uv: (u, v) => [0.03 + v * 0.94, 0.02 + u * 0.96], stiff: 0.5, damp: 2.6, grav: 9, drag: 1.4, shape: (u, v, o) => { const t = v; o.set(0.088 + (u - 0.5) * 0.050 + 0.01 * t, d.neckY - 0.006 - t * 0.36, 0.070 + 0.105 * Math.sin(Math.min(1, t * 2.6) * 1.57)); } },
    { w: 3, h: 7, bone: 'chest', pinRows: 2, thick: 0.007, mat: M.cloth, color: '#e9c65a', cell: CELL.tape, uv: (u, v) => [0.97 - v * 0.80, 0.02 + u * 0.96], stiff: 0.5, damp: 2.6, grav: 9, drag: 1.4, shape: (u, v, o) => { const t = v; o.set(-0.088 + (u - 0.5) * 0.050 - 0.01 * t, d.neckY - 0.006 - t * 0.25, 0.070 + 0.105 * Math.sin(Math.min(1, t * 1.8) * 1.57)); } },
    // hair ribbon tails
    { w: 3, h: 7, bone: 'bun', thick: 0.010, mat: M.cloth, color: '#ffffff', tint: true, stiff: 0.2, damp: 2.3, grav: 5, drag: 3, shape: (u, v, o) => o.set(0.030 + v * 0.05 + (u - 0.5) * 0.050, d.neckY + 0.460 - v * 0.21, -0.165 - v * 0.09) },
    { w: 3, h: 7, bone: 'bun', thick: 0.010, mat: M.cloth, color: '#ececec', tint: true, stiff: 0.2, damp: 2.3, grav: 5, drag: 3, shape: (u, v, o) => o.set(-0.030 - v * 0.05 + (u - 0.5) * 0.050, d.neckY + 0.460 - v * 0.18, -0.165 - v * 0.09) },
  ],
  springs: (r) => [new Spring(r.index('bun'), V(0, 1, -0.05).normalize(), 0.12, 700, 14, 0, 0.22)],
  idle(p, t, f) {
    // composed; sways so that her skirt turns a little, checks a pin, smooths the thread
    const s = Math.sin(f.t * 0.9); p.hr -= s * 0.02; p.hyw += s * 0.10; p.bx = 0.72; p.by = -0.60; p.bz = 0.36; p.bp = 0.35; p.br = -0.30; p.rx = -0.52; p.ry = -0.70 + s * 0.02; p.rz = 0.42; p.er = 0.35; p.nr += 0.05;
    const c = t % 10, pin = smooth(3.2, 3.7, c) * (1 - smooth(5.4, 5.9, c)); if (pin > 0) { const w = Math.sin(c * 14) * 0.03; p.rx = lerp(p.rx, -0.42, pin); p.ry = lerp(p.ry, 1.02 + w, pin); p.rz = lerp(p.rz, 0.30, pin); p.er = lerp(p.er, 1, pin); p.nr -= 0.18 * pin; p.np += 0.10 * pin; p.ny -= 0.12 * pin; }
    const cu = smooth(7.4, 7.7, c) * (1 - smooth(8.5, 8.9, c)); if (cu > 0) { p.np += 0.42 * cu; p.ny = lerp(p.ny, 0.25, cu); p.cp += 0.14 * cu; p.rx = lerp(p.rx, -0.62, cu); p.ry = lerp(p.ry, -0.95, cu); p.rz = lerp(p.rz, 0.45, cu); }
  },
  carry(p) { const w = Math.cos(p.g0 * TAU); p.bx = 0.78; p.by = -0.42; p.bz = -0.10 - w * 0.12; p.bp = 1.05; p.br = 0.25; p.rx = -0.72; p.ry = -0.62; p.rz = 0.10 + w * 0.22; p.er = 0.3; p.hyw *= 0.4; },
  perf: {
    /** Stitch: three big sewing strokes through the air */
    q: { dur: 1.0, in: 0.06, out: 0.24, run(p, t, f) {
      const w = sew(t), ar = f.arNow; p.uy = ar; p.cy = ar + w * -0.55; p.ny = ar + w * -0.15; p.cr = w * 0.12; p.cp = 0.10 - 0.08 * w; p.rn = 0; p.dr = 0; p.ar = 1.2; p.rx = lerp(-0.2, -1.05, clamp01(w * 0.5 + 0.5)); p.ry = lerp(-0.55, 0.72, clamp01(w * 0.5 + 0.5)); p.rz = lerp(0.95, 0.30, clamp01(w * 0.5 + 0.5)); p.er = 0.8; p.bx = 0.75; p.by = 0.05 - 0.2 * w; p.bz = 0.55; p.bp = 0.3; p.br = -0.6; p.el = 0.6; p.hy = -0.015 - 0.025 * Math.abs(w); p.flz += 0.07; p.frz -= 0.07; f.st.spinV = 9 + 9 * Math.abs(w); f.st.use = Math.max(f.st.use ?? 0, smooth(0.1, 0.8, t)); if (t > 0.22 && t - 0.034 < 0.22) f.kick(1.2); if (t > 0.72 && t - 0.034 < 0.72) f.kick(-1.4); } },
    /** Patchwork: a slow pirouette with open arms, skirt whirling the other way, ending in a curtsy */
    r: { dur: 1.55, in: 0.10, out: 0.30, run(p, t, f) {
      const o = smooth(0.08, 0.34, t) * (1 - smooth(1.05, 1.22, t)), cu = smooth(1.08, 1.24, t); p.spin = smooth(0.12, 1.08, t) * TAU * 2; p.uy = p.cy = 0; p.ny = 0; p.np = -0.32 * o + 0.40 * cu; p.cp = -0.16 * o + 0.30 * cu; p.rn = 0; p.dr = p.ar = 0; p.bx = lerp(0.6, 1.25, o); p.by = lerp(-0.4, 0.30, o); p.bz = lerp(0.3, 0.05, o) - 0.15 * cu; p.bp = 0.4; p.br = -1.1 * o - 0.4; p.rx = lerp(-0.6, -1.25, o); p.ry = lerp(-0.4, 0.38, o); p.rz = lerp(0.3, 0.05, o) + 0.45 * cu; p.el = p.er = 0.7; p.lift = 0.09 * o; p.hy = 0.03 * o - 0.10 * cu; p.fly = 0.02 * o; p.flp = p.frp = 0.75 * o; p.frz = -0.14 * cu; p.bl = o > 0.6 ? 1 : 0; f.st.spinV = -26 * o; f.st.use = Math.max(f.st.use ?? 0, 0.9 * o); } },
  },
  early(f, dt) {
    const S = f.st, r = f.rig; S.spinV = damp(S.spinV ?? 0, 0, 2.2, dt); S.yaw = ((S.yaw ?? 0) + S.spinV * dt + f.mv * dt * 5.5) % TAU; S.use = damp(S.use ?? 0, 0, 0.35, dt);
    const w = Math.cos(f.phase * TAU), sp = r.index('spool'), th = r.index('thread'); r.fk(sp, 0.05 * f.mv + Math.sin(f.phase * TAU * 2) * 0.04 * f.mv, S.yaw, w * 0.10 * f.mv); const k = 1 - 0.20 * clamp01(S.use) - 0.018 * f.aimW; r.fk(th, 0, 0, 0); r.set(th, r.pos[th], r.quat[th], new THREE.Vector3(k, 1, k)); void ring; void sphere; void sbox;
  },
};
