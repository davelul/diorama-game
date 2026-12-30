/** Flint — matchstick boy. Square aspen limbs, a head dipped in red sulphur, a waistcoat cut from his own box. */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, lathe, rbox, rod, tube } from './builder';
import { at, blend, cone, cut, ellipsoid, inter, mesh, plane, rbox as sbox, union, type SDF } from './sdf';
import { Spring } from './rig';
import { CELL } from './atlas';
import { arrow, base, bowLimbs, props, strings } from './parts';
import type { Dims, HeroSpec, WeaponDef } from './figure';
import { ring, track } from './pose';

const D: Dims = { hipY: 0.525, hipW: 0.072, legU: 0.225, legL: 0.215, ankleY: 0.070, waistY: 0.575, neckY: 0.900, shoulderY: 0.835, shoulderW: 0.158, armU: 0.180, armL: 0.190, eyeY: 0.215, headY: 0.23, headR: 0.36 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.46, -0.115], tipL: [0, -0.46, -0.115], limbAt: 0.05, brace: 0.115, draw: 0.29, bend: 0.34, reach: [-0.50, 0.30, -0.62] };
const WOOD = '#ead3a6', SULPH = '#a82818', CHAR = '#2b2320';
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const V1 = new THREE.Vector3();
const col = new THREE.Color(), soot = new THREE.Color('#3a2c24');
/** aspen darkening toward soot; k 0..1 */
const sooty = (k: number, c = WOOD): THREE.Color => col.set(c).lerp(soot, clamp01(k) * 0.88);
/** square stick along -Y with softened, slightly splintered edges */
function stick(w: number, y0: number, y1: number, seed: number, taper = 0): SDF { const h = (y0 - y1) / 2, c = (y0 + y1) / 2; const f = sbox([0, c, 0], [w, h, w], w * 0.24); return (x, y, z) => { const t = 1 + taper * ((y - y1) / (y0 - y1) - 0.5); return f(x / t, y, z / t) * 0.95 + 0.0016 * Math.sin(y * 60 + seed) * Math.sin(Math.atan2(x, z) * 4 + seed * 2); }; }

function build(b: FigureBuilder, d: Dims): void {
  // ---- head: the end of a very thick match
  let head: SDF = sbox([0, 0.215, 0], [0.208, 0.220, 0.196], 0.075); head = blend(0.03, head, ellipsoid([0, 0.150, 0.03], [0.200, 0.140, 0.180])); const nose = at(sbox([0, 0, 0], [0.024, 0.024, 0.052], 0.008), [0, 0.170, 0.220], [-0.10, 0, 0.785]);
  head = blend(0.006, head, nose); head = cut(head, union(ellipsoid([0.090, 0.215, 0.232], [0.050, 0.050, 0.044]), ellipsoid([-0.090, 0.215, 0.232], [0.050, 0.050, 0.044])), 0.018);
  b.add(mesh(head, [-0.24, -0.03, -0.23], [0.24, 0.47, 0.30], 0.0225), { bone: 'head', mat: M.match, ao: 'head', keep: (_x, y) => y < 0.36, color: (x, y, z) => sooty(smooth(0.20, 0.40, y + 0.03 * Math.sin(x * 40 + z * 31)) * 0.8 + smooth(0.55, 1, Math.sin(x * 21 + 1) * Math.cos(y * 17 + z * 9)) * 0.10), cell: CELL.flint, uv: (x, y, _z, _a, _b, nz) => (nz > 0.05 ? [0.5 + x / 0.42, 0.5 + (y - 0.200) / 0.42] : [-1, -1]) });
  b.both((s) => { b.add(ball(0.0300, 12, 1.30, 0.60), { bone: 'eyes', at: [s * 0.084, 0, 0.187], rot: [0, s * 0.16, 0], mat: M.eye, color: '#17100d', ao: '' }); b.add(ball(0.0085, 8), { bone: 'eyes', at: [s * 0.084 + 0.010, 0.015, 0.2035], mat: M.glow, color: '#fff2dc', ao: '' }); b.add(rbox(0.018, 0.042, 0.034, 0.012, 1), { bone: 'head', at: [s * 0.214, 0.195, -0.005], mat: M.match, color: WOOD, ao: '' }); });
  // sulphur: dipped twice, with a tide-line that ran before it set
  const edge = (x: number, z: number): number => { const a = Math.atan2(x, z); return 0.292 + 0.020 * Math.sin(a * 5 + 0.6) + 0.013 * Math.sin(a * 9 + 2) + (Math.abs(a) < 0.9 ? 0.028 : -0.045 * smooth(0.9, 2.2, Math.abs(a))); };
  const bulb = blend(0.10, ellipsoid([0, 0.405, -0.006], [0.262, 0.185, 0.250]), ellipsoid([0, 0.30, -0.015], [0.246, 0.150, 0.236]), cone([0.0, 0.52, -0.02], [0.045, 0.655, -0.085], 0.095, 0.022));
  let cap: SDF = (x, y, z) => { const e = edge(x, z), q = (e - y) * 0.85, d0 = bulb(x, y, z), hh = Math.max(0.034 - Math.abs(d0 - q), 0) / 0.034; return Math.max(d0, q) + hh * hh * 0.034 * 0.25 + 0.0045 * Math.sin(x * 47 + y * 31) * Math.sin(z * 43 + y * 37); }; { const c0 = cap; cap = blend(0.02, c0, ellipsoid([0.10, 0.285, 0.198], [0.028, 0.045, 0.026]), ellipsoid([-0.165, 0.270, 0.120], [0.024, 0.055, 0.028]), ellipsoid([0.205, 0.255, -0.02], [0.024, 0.052, 0.030])); }
  b.add(mesh(cap, [-0.30, 0.16, -0.29], [0.30, 0.71, 0.28], 0.0195), { bone: 'head', bone2: 'tuft', w: (_x, y) => smooth(0.54, 0.66, y), mat: M.sulphur, color: SULPH, ao: 'head', texSeed: 0, wear: 1, keep: (x, y, z, nx, ny) => !(ny < -0.7 && Math.hypot(x, z) < 0.19) });
  // ---- body: one stout stick, waistcoat of printed card
  b.add(mesh(stick(0.098, 0.31, -0.115, 1), [-0.13, -0.14, -0.13], [0.13, 0.34, 0.13], 0.022), { bone: 'chest', mat: M.match, color: (_x, y) => sooty(smooth(0.22, 0.33, y) * 0.5 + smooth(-0.06, -0.14, y) * 0.5), ao: 'body' });
  { // card wrap with a real opening and folded corners
    const w = 0.132, z0 = 0.116, h0 = -0.055, h1 = 0.262, t = 0.011; const f: SDF = (x, y, z) => { const box = sbox([0, (h0 + h1) / 2, 0], [w, (h1 - h0) / 2 + 0.03, z0], 0.026)(x, y, z); let q = Math.abs(box) - t; q = Math.max(q, h0 - y - Math.abs(x) * 0.10 * (z > 0 ? 1 : 0), y - h1 + (z > 0 ? Math.max(0, 0.09 - Math.abs(x)) * 1.5 : 0)); const arm = Math.hypot(y - 0.235, z) - 0.074; q = Math.max(q, Math.abs(x) > 0.09 ? -arm : -1); return q; };
    b.add(mesh(f, [-0.16, -0.09, -0.15], [0.16, 0.30, 0.15], 0.0165), { bone: 'chest', mat: M.paper, color: '#dcb968', ao: 'body', keep: (x, y, z, nx, _ny, nz) => nx * x + nz * z > -0.02 || Math.abs(x) + Math.abs(z) > 0.24, cell: CELL.label, uv: (x, y, z, nx, _ny, nz) => (Math.abs(nz) > 0.55 ? [0.5 + (nz > 0 ? x : -x) / 0.245, (y + 0.050) / 0.275] : [-1, -1]) });
    for (const s of [1, -1]) b.add(rbox(0.0035, 0.105, 0.060, 0.003, 1), { bone: 'chest', at: [s * 0.1445, 0.075, -0.010], mat: M.sulphur, wear: 0, color: '#4a2b22', ao: '' }); // striker strips
    for (let i = 0; i < 2; i++) b.add(ball(0.0135, 8, 1, 0.55), { bone: 'chest', at: [0.026, 0.045 + i * 0.062, 0.130], mat: M.sulphur, wear: 0, color: SULPH, ao: '' });
  }
  // short trousers of patched indigo linen, rope for a belt
  { const sh = cut(blend(0.02, sbox([0, -0.012, 0], [0.128, 0.068, 0.120], 0.035)), sbox([0, -0.092, 0], [0.012, 0.03, 0.2], 0.01), 0.02); b.add(mesh(sh, [-0.16, -0.10, -0.15], [0.16, 0.08, 0.15], 0.022), { bone: 'hips', at: [0, -0.012, 0], mat: M.cloth, color: '#3b4a66', ao: 'body' });
    b.add(tube([...Array(13)].map((_, i) => { const a = (i / 12) * Math.PI * 2, k = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)), 0.80); return [Math.sin(a) * 0.128 * k, 0, Math.cos(a) * 0.120 * k] as [number, number, number]; }), 0.0145, 6, 26), { bone: 'hips', at: [0, 0.044, 0], mat: M.thread, color: '#cdb27a', ao: 'body', uv: () => [-1, -1], tex: (x, y, z) => [z, (x + z) * 0.8 + y, y] }); b.add(ball(0.024, 8), { bone: 'hips', at: [0.045, 0.040, 0.132], mat: M.thread, color: '#cdb27a', ao: '' }); b.add(rod(0.010, 0.013, -0.075, 0, 6), { bone: 'hips', at: [0.052, 0.034, 0.136], rot: [-0.1, 0, 0.18], mat: M.thread, color: '#cdb27a', ao: '' }); }
  // ---- limbs
  b.both((s, t) => {
    b.add(mesh(stick(0.0335, 0.030, -d.armU - 0.020, 2 + s), [-0.06, -d.armU - 0.05, -0.06], [0.06, 0.06, 0.06], 0.0165), { bone: 'armU' + t, mat: M.match, color: WOOD, ao: 'arm' + t });
    b.add(mesh(stick(0.0330, 0.018, -d.armL + 0.015, 5 + s), [-0.06, -d.armL - 0.02, -0.06], [0.06, 0.05, 0.06], 0.0165), { bone: 'armL' + t, mat: M.match, color: (_x, y) => sooty(smooth(-0.09, -d.armL, y) * 0.75), ao: 'arm' + t });
    b.add(new THREE.TorusGeometry(0.040, 0.0095, 5, 10).rotateX(Math.PI / 2), { bone: 'armL' + t, at: [0, -0.002, 0], mat: M.thread, color: '#a23a28', ao: '', tex: (x, y, z) => [z, x + z, y] }); b.add(new THREE.TorusGeometry(0.040, 0.0095, 5, 10).rotateX(Math.PI / 2), { bone: 'armL' + t, at: [0, 0.014, 0], mat: M.thread, color: '#a23a28', ao: '', tex: (x, y, z) => [z, x + z, y] });
    const h = blend(0.010, sbox([0, -0.010, 0.004], [0.045, 0.050, 0.047], 0.018), at(sbox([0, 0, 0], [0.017, 0.036, 0.018], 0.008), [-s * 0.026, -0.006, 0.054], [0.5, 0, s * 0.25])); b.add(mesh(h, [-0.08, -0.08, -0.07], [0.08, 0.06, 0.10], 0.0155), { bone: 'hand' + t, mat: M.match, color: (_x, y) => sooty(0.42 + smooth(0, -0.06, y) * 0.3), ao: '' });
    b.add(mesh(stick(0.041, 0.030, -d.legU - 0.015, 8 + s), [-0.07, -d.legU - 0.05, -0.07], [0.07, 0.06, 0.07], 0.0185), { bone: 'legU' + t, mat: M.match, color: WOOD, ao: '' });
    b.add(mesh(cut(sbox([0, -0.040, 0], [0.060, 0.082, 0.060], 0.026), sbox([0, -0.13, 0], [0.047, 0.03, 0.047], 0.015), 0.004), [-0.08, -0.14, -0.08], [0.08, 0.06, 0.08], 0.0205), { bone: 'legU' + t, mat: M.cloth, color: '#3b4a66', ao: '' });
    b.add(mesh(stick(0.040, 0.020, -d.legL + 0.010, 11 + s), [-0.07, -d.legL - 0.02, -0.07], [0.07, 0.05, 0.07], 0.0185), { bone: 'legL' + t, mat: M.match, color: (_x, y) => sooty(smooth(-0.06, -d.legL, y)), ao: '' });
    for (const y of [-0.004, 0.014]) b.add(new THREE.TorusGeometry(0.048, 0.0095, 5, 10).rotateX(Math.PI / 2), { bone: 'legL' + t, at: [0, y, 0], mat: M.thread, color: '#a23a28', ao: '', tex: (x, yy, z) => [z, x + z, yy] });
    // feet: burnt match heads
    const foot = cut(blend(0.02, ellipsoid([0, -0.006, 0.0], [0.058, 0.058, 0.060]), ellipsoid([s * 0.004, -0.022, 0.058], [0.062, 0.050, 0.085])), plane([0, 1, 0], -0.056)); const fc: SDF = (x, y, z) => foot(x, y, z) + 0.0045 * Math.sin(x * 70 + y * 40) * Math.sin(z * 65 + y * 50); b.add(mesh(fc, [-0.09, -0.08, -0.08], [0.09, 0.08, 0.17], 0.0175), { bone: 'foot' + t, mat: M.sulphur, wear: 0, color: CHAR, ao: '' });
  });
  // ---- matchbox quiver on his back
  { const Q = { bone: 'box', ao: 'q' } as const; b.add(rbox(0.088, 0.120, 0.042, 0.006, 1), { ...Q, mat: M.paper, color: '#2f5560', cell: CELL.label, uv: (x, y, _z, _a, _b, nz) => (nz < -0.5 ? [0.5 - x / 0.178, 0.5 + y / 0.242] : [-1, -1]) }); b.add(rbox(0.076, 0.060, 0.033, 0.004, 1), { ...Q, at: [0, 0.090, 0], mat: M.paper, color: '#c9b48a' }); for (const s of [1, -1]) b.add(rbox(0.002, 0.108, 0.030, 0.002, 1), { ...Q, at: [s * 0.0885, 0, 0], mat: M.sulphur, wear: 0, color: '#4a2b22' });
    for (let i = 0; i < 9; i++) { const x = -0.056 + (i % 5) * 0.028, z = i < 5 ? 0.014 : -0.014, h = 0.185 + ((i * 7) % 5) * 0.012; b.add(rbox(0.0095, 0.050, 0.0095, 0.002, 1), { ...Q, at: [x + (i < 5 ? 0 : 0.014), h - 0.04, z], rot: [((i * 3) % 4 - 1.5) * 0.05, 0, ((i * 5) % 5 - 2) * 0.05], mat: M.match, color: WOOD }); b.add(ball(0.0185, 8, 1.25), { ...Q, at: [x + (i < 5 ? 0 : 0.014) + ((i * 5) % 5 - 2) * -0.003, h + 0.020, z], mat: M.sulphur, wear: 0, color: SULPH }); }
    b.add(tube([[0.10, 0.27, 0.03], [0.125, 0.25, -0.05], [0.09, 0.16, -0.125]], 0.011, 5, 10, 0.4, [0, 0, 1]), { bone: 'chest', mat: M.leather, color: '#6a3a1e', ao: '', uv: () => [-1, -1] }); b.add(tube([[-0.10, 0.27, 0.03], [-0.125, 0.25, -0.05], [-0.09, 0.16, -0.125]], 0.011, 5, 10, 0.4, [0, 0, 1]), { bone: 'chest', mat: M.leather, color: '#6a3a1e', ao: '', uv: () => [-1, -1] }); }
  // ---- scarf
  b.add(tube([[0, -0.035, 0.142], [0.11, -0.030, 0.108], [0.155, -0.018, 0.0], [0.11, -0.004, -0.108], [0, 0.004, -0.142], [-0.11, -0.004, -0.108], [-0.155, -0.016, 0.0], [-0.11, -0.034, 0.102], [0, -0.042, 0.142]], (t) => 0.043 + 0.006 * Math.sin(t * 37), 8, 30, 0.82, [0, 1, 0]), { bone: 'chest', at: [0, d.neckY - d.waistY - 0.016, 0], mat: M.cloth, tint: true, ao: 'body', uv: () => [-1, -1] });
  b.add(mesh(ellipsoid([0, 0, 0], [0.046, 0.048, 0.036]), [-0.07, -0.07, -0.06], [0.07, 0.07, 0.06], 0.017), { bone: 'chest', at: [-0.075, d.neckY - d.waistY - 0.050, 0.132], mat: M.cloth, tint: true, ao: '' });
  // ---- bow of steamed matchwood, square in section, bound with red thread
  bowLimbs(b, W, { mat: M.match, color: '#d9b985', pts: [[0, 0, 0.016], [0, 0.09, 0.024], [0, 0.22, 0.004], [0, 0.35, -0.060], [0, 0.425, -0.110], [0, 0.468, -0.108]], r: (t) => lerp(0.027, 0.0145, t), seg: 4, flat: 0.95 });
  for (const s of [1, -1]) { b.add(ball(0.0235, 9, 1.3), { bone: s > 0 ? 'limbU' : 'limbL', at: [0, s * 0.424, -0.108], mat: M.sulphur, wear: 0, color: CHAR, ao: '' }); b.add(lathe([[0.02, -0.022], [0.031, -0.018, 0.004], [0.031, 0.018, 0.004], [0.02, 0.022]], 8), { bone: 'bow', bone2: s > 0 ? 'limbU' : 'limbL', w: () => 0.45, at: [0, s * 0.15, 0.018], mat: M.thread, color: '#a23a28', ao: '' }); }
  b.add(lathe([[0.022, -0.050], [0.034, -0.045, 0.005], [0.034, 0.045, 0.005], [0.022, 0.050]], 8), { bone: 'bow', at: [0, 0, 0.018], mat: M.thread, tint: true, ao: '' });
  strings(b, 0.0055, '#d8c49a'); arrow(b, 'arrow', { tint: true, len: 0.44, r: 0.0105, tip: 'match', matShaft: M.match, shaft: WOOD });
  props(b, d); base(b, '#5a4632');
}
const curl = track([0, 0], [0.42, 1, 'io'], [0.50, 1], [0.60, -0.55, 'out'], [0.95, 0]);
export const flint: HeroSpec = {
  id: 'flint', name: 'Flint', dims: D, weapon: W,
  style: { cycle: 2.25, stride: 0.54, lift: 0.24, bounce: 0.044, lean: 0.32, width: 0.85, sway: 1.25, stance: 0.100 },
  bones: [{ name: 'tuft', parent: 'head', at: [0.02, D.neckY + 0.53, -0.03] }, { name: 'box', parent: 'chest', at: [0, D.waistY + 0.10, -0.165] }],
  build,
  sheets: (d) => [
    { w: 3, h: 9, bone: 'chest', thick: 0.013, mat: M.cloth, color: '#ffffff', tint: true, stiff: 0.22, damp: 2.2, grav: 5, drag: 3, shape: (u, v, o) => o.set(-0.085 + (u - 0.5) * 0.075, d.neckY - 0.075 - v * 0.30, 0.150 + v * 0.02) },
    { w: 3, h: 6, bone: 'chest', thick: 0.013, mat: M.cloth, color: '#e4e4e4', tint: true, stiff: 0.22, damp: 2.2, grav: 5, drag: 3.2, shape: (u, v, o) => o.set(-0.105 - v * 0.05 + (u - 0.5) * 0.070, d.neckY - 0.070 - v * 0.17, 0.140 + v * 0.02) },
  ],
  balls: (r) => [{ bone: r.index('chest'), at: V(0, 0.18, 0), r: 0.150 }, { bone: r.index('chest'), at: V(0, 0.04, 0), r: 0.148 }],
  springs: (r) => [new Spring(r.index('tuft'), V(0.22, 0.90, -0.34).normalize(), 0.12, 260, 6, 0, 0.6)],
  idle(p, t, f) {
    // cannot stand still
    const bo = Math.abs(Math.sin(f.t * 3.3)); p.hy += 0.010 * bo - 0.008; p.cp += 0.03; p.np -= 0.04 * bo; p.bx = 0.86; p.by = -0.72; p.bz = 0.24; p.bp = 0.85 + Math.sin(f.t * 3.3) * 0.06; p.br = -0.15; p.rx = -0.62; p.ry = -0.80 + 0.03 * bo; p.rz = 0.12; p.nr += Math.sin(f.t * 1.65) * 0.07;
    const c = t % 8.5, sc = smooth(3.0, 3.3, c) * (1 - smooth(4.7, 5.0, c)); if (sc > 0) { const s = Math.sin(c * 26) * 0.05; p.rx = lerp(p.rx, -0.50, sc); p.ry = lerp(p.ry, 1.06 + s, sc); p.rz = lerp(p.rz, 0.18 + s, sc); p.er = sc; p.nr += 0.20 * sc; p.bl = sc; f.st.itch = sc; } else f.st.itch = 0; // scratches his head: sparks
    const sp = smooth(6.2, 6.4, c) * (1 - smooth(7.4, 7.6, c)); if (sp > 0) { p.br += (c - 6.2) * 10.5 * smooth(6.2, 6.5, c); p.bx = lerp(p.bx, 0.75, sp); p.by = lerp(p.by, -0.15, sp); p.bz = lerp(p.bz, 0.75, sp); p.bp = lerp(p.bp, 0, sp); p.ny += 0.3 * sp; if (c > 7.4) p.br = lerp(-0.15 + 12.6, -0.15 + 12.566, 1); } // twirls the bow
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.92; p.by = -0.32 + Math.abs(w) * 0.06; p.bz = -0.25 - w * 0.25; p.bp = 1.25; p.br = 0.35; p.rx = -0.75; p.ry = -0.30; p.rz = -0.25 + w * 0.55; p.er = 0.5; },
  perf: {
    /** Strike: he drags his own head along the ground like a match */
    q: { dur: 0.75, in: 0.05, out: 0.22, run(p, t, f) {
      const go = smooth(0, 0.10, t), fl = smooth(0.30, 0.44, t); p.cp = lerp(1.75, -0.15, fl); p.hp = lerp(1.0, 0, fl); p.np = lerp(2.05, -0.25, fl); p.ny = p.cy = 0; p.uy = 0; p.hy = lerp(-0.20, 0.03, fl); p.hz = lerp(0.05, 0, fl); p.lift = Math.sin(clamp01((t - 0.36) / 0.3) * Math.PI) * 0.18; p.nr = Math.sin(t * 60) * 0.05 * (1 - fl); p.bx = 0.9; p.by = lerp(0.2, 0.55, fl); p.bz = lerp(-0.8, 0.1, fl); p.bp = 1.2; p.rx = -0.9; p.ry = lerp(0.3, 0.75, fl); p.rz = lerp(-0.7, 0.1, fl); p.er = 0.8; p.rn = 0; p.dr = 0; p.ar = 0;
      p.flz = lerp(-0.42, 0.1, fl); p.fly = 0.10 * (1 - fl); p.flp = lerp(1.3, 0, fl); p.frz = lerp(-0.18, -0.1, fl); p.frp = lerp(0.8, 0, fl); f.st.burn = Math.max(f.st.burn ?? 0, 1.3 * go); if (t >= 0.36 && t - 0.034 < 0.36) f.kick(2.2); } },
    /** Bonfire: curls up tight, spins, and goes off */
    r: { dur: 1.15, in: 0.07, out: 0.24, run(p, t, f) {
      const c = curl(t), k = Math.max(0, c), x = Math.max(0, -c); p.spin = smooth(0.05, 0.52, t) ** 1.6 * Math.PI * 4; p.hy = -0.19 * k; p.lift = 0.10 * smooth(0.2, 0.5, t) * (1 - smooth(0.80, 0.93, t)) + 0.42 * Math.sin(clamp01((t - 0.50) / 0.38) * Math.PI); p.cp = 0.75 * k - 0.42 * x; p.np = 0.95 * k - 0.55 * x; p.uy = p.cy = 0; p.ny = 0; p.rn = 0; p.ar = p.dr = 0; p.bx = lerp(0.35, 1.25, x * 1.8); p.by = lerp(-0.35, 0.35, x * 1.8); p.bz = lerp(0.55, -0.1, x * 1.8); p.bp = 0.9; p.rx = lerp(-0.35, -1.25, x * 1.8); p.ry = lerp(-0.35, 0.35, x * 1.8); p.rz = lerp(0.55, -0.1, x * 1.8); p.el = p.er = 0.8;
      p.flz = 0.10 * k; p.fly = 0.16 * k + 0.08 * x; p.frz = 0.10 * k; p.fry = 0.16 * k + 0.08 * x; p.flx = 0.12 * x * 1.8; p.frx = -0.12 * x * 1.8; p.flp = p.frp = 0.8 * x; p.bl = k > 0.5 ? 1 : 0; f.st.burn = Math.max(f.st.burn ?? 0, 0.6 + 1.4 * smooth(0.1, 0.5, t)); if (t >= 0.50 && t - 0.034 < 0.50) f.kick(3.4); if (t >= 0.88 && t - 0.034 < 0.88) f.kick(-2.6); } },
  },
  flames: 2,
  early(f) { const r = f.rig; r.fk(r.index('box'), 0.10 + Math.sin(f.phase * 12.566) * 0.06 * f.mv, 0, 0.10); },
  late(f, dt) { // ember: idles as a glow, flares when he shoots, roars for Q and R
    const S = f.st; S.burn = damp(S.burn ?? 0, 0, 2.4, dt); const want = f.downT >= 0 ? 0 : 0.16 + 0.55 * f.aimW + 0.12 * f.mv + (S.itch ?? 0) * 0.35 + S.burn; S.fire = damp(S.fire ?? 0, want, want > (S.fire ?? 0) ? 14 : 3.5, dt); f.ember = Math.min(1.25, S.fire * (0.9 + 0.1 * Math.sin(f.t * 23) * Math.sin(f.t * 13.7))); f.glow = 1; if (f.flames) { const lx = -f.rootVel.x * 0.16 + Math.sin(f.t * 3.1) * 0.08, lz = -f.rootVel.z * 0.16, r = f.rig, t = r.index('tuft'); V1.set(0, 0.055, -0.03).applyMatrix4(r.world[t]); f.flames.set(0, V1, 0.32 + 0.09 * Math.min(1.5, S.fire), clamp01(S.fire * 1.15 - 0.12) + Math.max(0, S.fire - 1) * 0.5, lx, lz); const ar = r.index('arrow'), on = f.arrowTip.y > -50 && f.aimW > 0.3; V1.set(0, 0, 0.445).applyMatrix4(r.world[ar]); f.flames.set(1, V1, 0.21, on ? 0.75 : 0, lx, lz); } f.soot = damp(f.soot, f.downT >= 0 ? 0.8 : 0.12, 3, dt); void ring; void rod; void inter; },
};
