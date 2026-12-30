/** Linnea — carved birch archer. Scandinavian flat-plane carving, thinned paint, felt hood and cape. */
import * as THREE from 'three';
import { clamp, clamp01, lerp, smooth } from '@/core/math';
import { FigureBuilder, M, ball, lathe, rbox, rod, tube } from './builder';
import { LOD, at, blend, cone, cut, ellipsoid, facet, inter, mesh, plane, rbox as sbox, shell, smin, sphere, spun, union, warp, whittle, type SDF } from './sdf';
import { Spring } from './rig';
import { CELL } from './atlas';
import { BIRCHW, BRASS, arrow, base, bowLimbs, hand, props, stitches, strings } from './parts';
import type { Dims, HeroFigure, HeroSpec, WeaponDef } from './figure';
import { ring, track } from './pose';

const D: Dims = { hipY: 0.50, hipW: 0.088, legU: 0.205, legL: 0.205, ankleY: 0.075, waistY: 0.555, neckY: 0.905, shoulderY: 0.835, shoulderW: 0.150, armU: 0.175, armL: 0.185, eyeY: 0.262, headY: 0.27, headR: 0.30 };
const W: WeaponDef = { kind: 'bow', tipU: [0, 0.60, -0.135], tipL: [0, -0.60, -0.135], limbAt: 0.06, brace: 0.135, draw: 0.30, bend: 0.30 };
const TUNIC = '#5f7a86', FELT = '#525c30', HOOD = '#8b9654', DARK = '#4a3020', HAIR = '#b4571f';
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

function build(b: FigureBuilder, d: Dims): void {
  // ---- head: egg, flat cheeks, wedge nose, everything finished with the knife
  const skull = blend(0.10, ellipsoid([0, 0.285, -0.01], [0.252, 0.262, 0.240]), ellipsoid([0, 0.175, 0.025], [0.205, 0.165, 0.205]));
  let head: SDF = blend(0.022, skull, cone([0, 0.262, 0.228], [0, 0.196, 0.268], 0.014, 0.030));
  head = cut(head, union(ellipsoid([0.092, 0.262, 0.268], [0.058, 0.052, 0.045]), ellipsoid([-0.092, 0.262, 0.268], [0.058, 0.052, 0.045])), 0.02);
  head = whittle(head, [0, 0.24, 0], 0.5, { n: 95, depth: 0.0052, R: 0.40, seed: 11, keep: (x, y, z) => !(z > 0.16 && Math.abs(x) < 0.15 && y > 0.10 && y < 0.34) });
  b.add(mesh(head, [-0.29, -0.02, -0.28], [0.29, 0.56, 0.32], 0.0225), { bone: 'head', keep: (x, y, z) => z > 0.02 && y < 0.46, mat: M.birch, color: '#e6c79c', ao: 'head', cell: CELL.linnea, uv: (x, y, _z, _a, _b, nz) => (nz > 0.02 ? [0.5 + x / 0.46, 0.5 + (y - 0.243) / 0.46] : [-1, -1]), tex: (x, y, z) => [x * 0.8, y * 0.8, z * 0.8 + 0.2], texSeed: 3 });
  b.add(rod(0.075, 0.085, -0.06, 0.06, 14), { bone: 'head', mat: M.birch, color: '#dcb98c', ao: 'head' });
  b.both((s) => {
    b.add(ball(0.0315, 12, 1.42, 0.60), { bone: 'eyes', at: [s * 0.086, 0, 0.226], rot: [0, s * 0.32, 0], mat: M.eye, color: '#17100d', ao: '' }); b.add(ball(0.0085, 8), { bone: 'eyes', at: [s * 0.086 + 0.010, 0.017, 0.2435], mat: M.glow, color: '#fff6e6', ao: '' });
  });
  // ---- hair: a swept fringe and two plaits, carved and stained copper
  const cap = shell(ellipsoid([0, 0.282, -0.006], [0.252, 0.262, 0.250]), 0.018);
  let hair: SDF = inter(cap, union(at(plane([0.35, -1, -0.55], 0), [0.02, 0.425, 0.24]), at(plane([-0.9, -1, -0.5], 0), [-0.05, 0.425, 0.235])), 0.02); hair = cut(hair, plane([0, -0.2, 1], 0.0), 0.02);
  { const h0 = hair; hair = (x, y, z) => h0(x, y, z) + 0.0045 * Math.sin((x * 0.9 + y * 0.35) * 120) * (z > 0 ? 1 : 0); }
  b.add(mesh(hair, [-0.30, 0.12, -0.02], [0.30, 0.60, 0.30], 0.0215), { bone: 'head', keep: (x, y, z, nx, ny, nz) => z > 0.08 && nx * x + ny * (y - 0.28) + nz * z > 0, mat: M.paintwood, color: HAIR, ao: 'head', wear: 0.14 });
  b.both((s, t) => {
    const parts: SDF[] = []; for (let i = 0; i < 6; i++) { const y = -0.018 - i * 0.043, r = 0.044 - i * 0.0035; for (const k of [1, -1]) parts.push(at(ellipsoid([0, 0, 0], [r * 0.62, r * 1.05, r * 0.66]), [k * r * 0.42, y - (k > 0 ? 0 : 0.021), 0.006], [0, 0, k * 0.55])); }
    b.add(mesh(blend(0.006, ...parts), [-0.07, -0.31, -0.06], [0.07, 0.05, 0.07], 0.0145), { bone: 'braid' + t, bone2: 'braidT' + t, w: (_x, y) => smooth(-0.10, -0.20, y), mat: M.paintwood, color: HAIR, ao: 'braid' + t, wear: 0.12 });
    b.add(lathe([[0.022, 0.02], [0.031, 0.014, 0.006], [0.031, -0.014, 0.006], [0.022, -0.02]], 12), { bone: 'braidT' + t, at: [0, -0.115, 0.006], mat: M.thread, tint: true, ao: '' });
    b.add(mesh(blend(0.01, cone([0, 0, 0], [s * 0.012, -0.055, 0], 0.017, 0.026), cone([0, -0.02, 0], [-s * 0.01, -0.085, 0.004], 0.020, 0.006)), [-0.05, -0.1, -0.04], [0.05, 0.03, 0.04], 0.012), { bone: 'braidT' + t, at: [0, -0.128, 0.006], mat: M.paintwood, color: HAIR, ao: '' });
  });
  // ---- hood: thick felt, rolled rim, a soft peak
  const face = ellipsoid([0, 0.232, 0.33], [0.212, 0.262, 0.30]);
  const outer = blend(0.11, ellipsoid([0, 0.292, -0.026], [0.296, 0.304, 0.274]), cone([0, 0.40, -0.12], [0, 0.60, -0.25], 0.190, 0.088), cone([0, 0.60, -0.25], [0.012, 0.635, -0.385], 0.090, 0.050), cone([0.012, 0.635, -0.385], [0.02, 0.575, -0.525], 0.052, 0.016), ellipsoid([0, 0.03, -0.03], [0.205, 0.11, 0.18]));
  const inn = blend(0.13, ellipsoid([0, 0.286, -0.022], [0.246, 0.256, 0.226]), ellipsoid([0, 0.0, -0.01], [0.160, 0.14, 0.140]));
  /* seen from afar the felt is solid: two walls thinner than a voxel would tear */ const far = LOD.k > 1.2; let hood: SDF = cut(far ? outer : cut(outer, inn, 0.012), face, 0.028); hood = cut(hood, plane([0, 1, 0], -0.075), 0.02);
  { const h0 = hood; hood = (x, y, z) => h0(x, y, z) + 0.006 * Math.sin(x * 9 + y * 14) * Math.cos(z * 11 + y * 6) + 0.004 * Math.sin(Math.atan2(x, -z) * 9 + y * 5) * smooth(0.16, 0.0, y); }
  b.add(mesh(hood, [-0.34, -0.12, -0.58], [0.34, 0.78, 0.30], 0.026), { bone: 'head', keep: far ? undefined : (x, y, z, nx, ny, nz) => z > 0.12 || nx * x + ny * (y - 0.27) + nz * z > 0, bone2: 'hoodTip', w: (_x, y, z) => smooth(0.16, 0.50, (y - 0.42) * 0.55 - z * 0.80) * smooth(0.38, 0.50, y), mat: M.felt, color: HOOD, ao: 'head', tex: (x, y, z) => [x, y, z] });
  // the peak is dipped in the player's colour: it is the part the play camera sees
  { const cap = cut((x, y, z) => hood(x, y, z) - 0.016, (_x, y, z) => 0.55 * y - 0.83 * z - 0.475, 0.014); /* measured along the peak, so the drooping point is dipped too; rolled edge */ b.add(mesh(cap, [-0.24, 0.30, -0.62], [0.24, 0.80, 0.06], 0.017), { bone: 'head', bone2: 'hoodTip', w: (_x, y, z) => smooth(0.16, 0.50, (y - 0.42) * 0.55 - z * 0.80) * smooth(0.38, 0.50, y), mat: M.felt, tint: true, color: '#ffffff', ao: 'head', tex: (x, y, z) => [x, y, z] }); }
  { // rolled rim with blanket stitch: trace the opening numerically
    const pts: THREE.Vector3[] = []; for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, dx = Math.sin(a), dy = Math.cos(a); let k = 0.05, best = V(0, 0.23, 0.3), bv = 9; for (; k < 0.34; k += 0.006) { const x = dx * k * 0.94, y = 0.225 + dy * k; for (let z = 0.30; z > -0.05; z -= 0.012) { const v = Math.abs(outer(x, y, z)) + Math.abs(face(x, y, z)) * 1.0; if (v < bv) { bv = v; best = V(x, y, z); } } } if (best.y > -0.05) pts.push(best); }
    const cv = new THREE.CatmullRomCurve3(pts, true), ring_ = tube([...cv.getPoints(44).map((p) => p.toArray() as [number, number, number])], 0.0235, 6, 44, 0.92); b.add(ring_, { bone: 'head', mat: M.felt, color: '#66713e', ao: 'head', uv: () => [-1, -1] });
    stitches(b, 'head', cv.getPoints(60).map((p) => p.clone().add(V(p.x * 0.05, (p.y - 0.23) * 0.05, 0.0205))), 26, { color: '#e8d9b0', closed: true, r: 0.0062, len: 0.50 });
  }
  // ---- tunic
  const body = spun(0.36, 0.90, (y) => (y < 0.56 ? lerp(0.205, 0.133, smooth(0.36, 0.545, y)) : y < 0.80 ? lerp(0.133, 0.162, smooth(0.56, 0.78, y)) : lerp(0.162, 0.074, smooth(0.79, 0.90, y))), 1, 0.86);
  let tunic: SDF = whittle(whittle(body, [0, 0.72, 0], 0.4, { n: 60, depth: 0.0042, R: 0.30, seed: 21, keep: (_x, y) => y > 0.58 }), [0, 0.45, 0], 0.4, { n: 60, depth: 0.0045, R: 0.34, seed: 22, keep: (_x, y) => y < 0.56 && y > 0.37 }); tunic = cut(tunic, spun(0.30, 0.44, (y) => lerp(0.185, 0.10, smooth(0.35, 0.44, y)), 1, 0.86), 0.006);
  b.add(mesh(tunic, [-0.24, 0.345, -0.21], [0.24, 0.92, 0.21], 0.0245), { bone: 'chest', bone2: 'hips', at: [0, -d.waistY, 0], w: (_x, y) => 1 - smooth(0.50, 0.60, y), mat: M.paintwood, color: TUNIC, ao: 'body', wear: 0.6, cell: CELL.border, uv: (x, y, z) => [Math.abs(Math.atan2(x, z)) / Math.PI * 1.0, y < 0.50 ? (y - 0.352) / 0.115 : -1] });
  b.add(lathe([[0.137, -0.026], [0.153, -0.024, 0.008], [0.153, 0.024, 0.008], [0.137, 0.026]], 26), { bone: 'chest', bone2: 'hips', w: () => 0.5, at: [0, 0.548 - d.waistY, 0], scale: [1, 1, 0.88], mat: M.leather, color: '#6a3a1e', ao: 'body' });
  b.add(new THREE.TorusGeometry(0.030, 0.0075, 6, 4, Math.PI * 2).rotateZ(Math.PI / 4), { bone: 'chest', bone2: 'hips', w: () => 0.5, at: [0.03, 0.548 - d.waistY, 0.138], rot: [0, 0.2, 0], mat: M.brass, color: BRASS, ao: '' });
  // baldric for the quiver & belt pouch
  b.add(tube([[0.13, 0.845, 0.05], [0.10, 0.80, 0.115], [0.0, 0.70, 0.142], [-0.10, 0.60, 0.115], [-0.145, 0.55, 0.03]], 0.021, 6, 16, 0.32, [0.3, 0.3, 1]), { bone: 'chest', at: [0, -d.waistY, 0], mat: M.leather, color: '#7a4726', ao: '', uv: () => [-1, -1] });
  b.add(mesh(blend(0.012, sbox([0, 0, 0], [0.043, 0.042, 0.026], 0.018), sbox([0, 0.022, 0.008], [0.046, 0.022, 0.026], 0.012)), [-0.07, -0.07, -0.05], [0.07, 0.07, 0.06], 0.012), { bone: 'hips', at: [0.150, 0.0, 0.045], rot: [0, 1.15, 0], mat: M.leather, color: '#8a552e', ao: '' }); b.add(ball(0.010, 8), { bone: 'hips', at: [0.180, 0.012, 0.062], mat: M.brass, color: BRASS, ao: '' });
  // ---- arms
  b.both((s, t) => {
    b.add(mesh(facet(blend(0.02, cone([0, 0.006, 0], [0, -d.armU - 0.012, 0], 0.057, 0.048)), -d.armU, 0, { sides: 7, rows: 2, depth: 0.004, seed: 30 + s }), [-0.08, -d.armU - 0.08, -0.08], [0.08, 0.08, 0.08], 0.019), { bone: 'armU' + t, mat: M.paintwood, color: TUNIC, ao: 'arm' + t, wear: 0.6 });
    b.add(mesh(facet(cone([0, 0.0, 0], [0, -d.armL + 0.055, 0], 0.044, 0.050), -d.armL, 0, { sides: 7, rows: 2, depth: 0.004, seed: 40 + s }), [-0.08, -d.armL - 0.03, -0.08], [0.08, 0.07, 0.08], 0.019), { bone: 'armL' + t, mat: M.paintwood, color: TUNIC, ao: 'arm' + t, wear: 0.6 });
    b.add(lathe([[0.042, -d.armL + 0.028], [0.058, -d.armL + 0.030, 0.006], [0.058, -d.armL + 0.052, 0.006], [0.044, -d.armL + 0.056]], 16), { bone: 'armL' + t, mat: M.paintwood, color: '#efe0bd', ao: '', wear: 0.6 });
    if (s > 0) { b.add(lathe([[0.050, -0.105], [0.060, -0.103, 0.005], [0.057, -0.030, 0.005], [0.048, -0.028]], 14), { bone: 'armLL', mat: M.leather, color: '#6a3a1e', ao: '' }); for (const y of [-0.05, -0.083]) b.add(new THREE.TorusGeometry(0.0595, 0.0045, 5, 14).rotateX(Math.PI / 2), { bone: 'armLL', at: [0, y, 0], mat: M.thread, color: '#e8d9b0', ao: '' }); }
    hand(b, 'hand' + t, s, 1.0, M.birch, '#e2c093');
    // ---- legs: stained breeches, dark boots with a pale turned sole
    b.add(mesh(facet(cone([0, 0, 0], [0, -d.legU, 0], 0.068, 0.056), -d.legU, 0, { sides: 7, rows: 2, depth: 0.004, seed: 50 + s }), [-0.09, -d.legU - 0.08, -0.09], [0.09, 0.09, 0.09], 0.021), { bone: 'legU' + t, mat: M.paintwood, color: '#6d5a3c', ao: '', wear: 0.5 });
    b.add(mesh(facet(union(cone([0, 0.0, 0], [0, -d.legL, 0], 0.054, 0.052)), -d.legL, 0, { sides: 7, rows: 2, depth: 0.004, seed: 60 + s }), [-0.09, -d.legL - 0.06, -0.09], [0.09, 0.08, 0.09], 0.021), { bone: 'legL' + t, mat: M.paintwood, color: DARK, ao: '', wear: 0.65 });
    b.add(lathe([[0.050, -0.070], [0.071, -0.066, 0.008], [0.074, -0.034, 0.008], [0.052, -0.030]], 14), { bone: 'legL' + t, mat: M.felt, color: '#b9a37a', ao: '' });
    let boot: SDF = blend(0.03, cone([0, 0.0, -0.012], [0, -0.012, 0.0], 0.054, 0.056), cone([0, -0.034, 0.0], [s * 0.006, -0.026, 0.108], 0.050, 0.038), cone([s * 0.006, -0.024, 0.115], [s * 0.006, 0.006, 0.152], 0.026, 0.014)); boot = cut(boot, plane([0, 1, 0], -0.052)); boot = whittle(boot, [0, -0.01, 0.04], 0.25, { n: 34, depth: 0.0038, R: 0.2, seed: 70 + s });
    b.add(mesh(boot, [-0.08, -0.08, -0.09], [0.08, 0.07, 0.19], 0.017), { bone: 'foot' + t, mat: M.paintwood, color: DARK, ao: '', wear: 0.75 });
    b.add(mesh(warp(sbox([s * 0.003, -0.063, 0.040], [0.052, 0.0125, 0.102], 0.012), (p) => { p[0] *= 1 + Math.max(0, Math.abs(p[2] - 0.05) - 0.04) * 3; }), [-0.08, -0.085, -0.09], [0.08, -0.04, 0.17], 0.018), { bone: 'foot' + t, mat: M.birch, color: BIRCHW, ao: '' });
  });
  // ---- quiver of real birch bark on the right hip, feathers up
  { const Q = { bone: 'quiver' } as const; b.add(lathe([[0, -0.20], [0.046, -0.20, 0.010], [0.060, 0.10, 0.004], [0.053, 0.104, 0.003], [0.050, 0.03], [0, 0.03]], 18), { ...Q, mat: M.bark, color: '#e9e2d3', ao: 'q' }); for (const [y, r] of [[-0.185, 0.050], [0.082, 0.063], [-0.05, 0.0565]]) b.add(lathe([[r - 0.006, y - 0.012], [r, y - 0.011, 0.004], [r, y + 0.011, 0.004], [r - 0.006, y + 0.012]], 18), { ...Q, mat: M.leather, color: '#6a3a1e', ao: 'q' });
    const pos: [number, number, number][] = [[0.018, 0.012, 0.1], [-0.022, 0.006, -0.12], [0.002, -0.022, 0.06], [-0.006, 0.026, -0.04], [0.026, -0.016, 0.16]]; pos.forEach((p, i) => arrow(b, 'quiver', { lite: true, at: [p[0], 0.245 + (i % 3) * 0.018, p[1]], rot: [Math.PI / 2 + p[2] * 0.8, 0, 0.7 * i], len: 0.26, head: false, tint: true, ao: 'q', fletch: i % 2 ? '#efe7d6' : '#d9c39a' })); }
  // ---- longbow
  bowLimbs(b, W, { mat: M.birch, color: '#8a4f26', pts: [[0, 0.0, 0.006], [0, 0.10, 0.012], [0, 0.26, 0.0], [0, 0.44, -0.050], [0, 0.605, -0.138]], r: (t) => lerp(0.0235, 0.0095, Math.pow(t, 1.1)), flat: 0.85, nock: { mat: M.horn, color: '#e8dcc0' } });
  b.add(lathe([[0.020, -0.062], [0.0275, -0.056, 0.005], [0.029, 0, 0.01], [0.0275, 0.056, 0.005], [0.020, 0.062]], 12), { bone: 'bow', at: [0, 0, 0.008], mat: M.leather, color: '#7a3a22', ao: '' }); for (const y of [-0.066, 0.066]) b.add(lathe([[0.02, -0.012], [0.0275, -0.008, 0.004], [0.0275, 0.008, 0.004], [0.02, 0.012]], 12), { bone: 'bow', at: [0, y, 0.008], mat: M.thread, tint: true, ao: '' });
  strings(b, 0.0055, '#e9dfc4'); arrow(b, 'arrow', { tint: true, len: 0.50 });
  // ---- scarf wound round the neck, knot at the left shoulder; tails are cloth
  b.add(tube([[0, -0.045, 0.158], [0.12, -0.040, 0.118], [0.172, -0.028, 0.0], [0.12, -0.012, -0.12], [0, -0.004, -0.158], [-0.12, -0.012, -0.12], [-0.172, -0.026, 0.0], [-0.12, -0.044, 0.112], [0, -0.052, 0.158]], (t) => 0.044 + 0.006 * Math.sin(t * 40), 8, 30, 0.8, [0, 1, 0]), { bone: 'chest', at: [0, d.neckY - d.waistY - 0.012, 0], mat: M.cloth, tint: true, ao: 'body', uv: () => [-1, -1] });
  b.add(mesh(blend(0.015, ellipsoid([0, 0, 0], [0.050, 0.044, 0.036]), ellipsoid([0.012, -0.03, 0.004], [0.030, 0.034, 0.024])), [-0.08, -0.09, -0.06], [0.08, 0.07, 0.06], 0.014), { bone: 'chest', at: [0.085, d.neckY - d.waistY - 0.055, 0.142], mat: M.cloth, tint: true, ao: '' });
  // hunting horn for The Wild Hunt
  b.add(tube([[0, 0, 0], [0, -0.015, 0.05], [0, -0.012, 0.10], [0, 0.018, 0.155], [0, 0.075, 0.195]], (t) => lerp(0.010, 0.044, t * t), 12, 16), { bone: 'horn', mat: M.horn, color: '#d9b98a', ao: '' }); b.add(new THREE.TorusGeometry(0.043, 0.007, 6, 16).rotateX(-0.95), { bone: 'horn', at: [0, 0.076, 0.196], mat: M.brass, color: BRASS, ao: '' }); b.add(ball(0.013, 8), { bone: 'horn', mat: M.brass, color: BRASS, ao: '' });
  props(b, d); base(b);
}

const draw = track([0, 0], [0.16, 0], [0.42, 1, 'out'], [0.52, 1], [0.545, -0.12, 'lin'], [0.60, 0.04], [0.68, 0]);
export const linnea: HeroSpec = {
  id: 'linnea', name: 'Linnea', dims: D, weapon: W,
  style: { cycle: 2.15, stride: 0.50, lift: 0.20, bounce: 0.034, lean: 0.26, width: 0.9, sway: 1, stance: 0.105 },
  bones: [
    { name: 'hoodTip', parent: 'head', at: [0, D.neckY + 0.55, -0.22] }, { name: 'braidL', parent: 'head', at: [0.175, D.neckY + 0.075, 0.135] }, { name: 'braidTL', parent: 'braidL', at: [0.175, D.neckY - 0.095, 0.135] }, { name: 'braidR', parent: 'head', at: [-0.175, D.neckY + 0.075, 0.135] }, { name: 'braidTR', parent: 'braidR', at: [-0.175, D.neckY - 0.095, 0.135] },
    { name: 'quiver', parent: 'hips', at: [-0.185, 0.52, -0.085] }, { name: 'horn', parent: 'fig', at: [0, 0, 0] },
  ],
  build,
  balls: (r) => [{ bone: r.index('chest'), at: V(0, 0.20, 0.0), r: 0.155 }, { bone: r.index('chest'), at: V(0, 0.07, 0.0), r: 0.140 }, { bone: r.index('hips'), at: V(0, -0.02, 0.0), r: 0.165 }, { bone: r.index('hips'), at: V(0, -0.12, 0.01), r: 0.175 }, { bone: r.index('quiver'), at: V(0, -0.02, 0), r: 0.07 }],
  sheets: (d) => [
    { w: 13, h: 9, bone: 'chest', thick: 0.018, mat: M.felt, color: FELT, stiff: 0.55, damp: 2.6, grav: 8, drag: 1.0, tex: 1, cell: CELL.border, uv: (u, v) => [u, v > 0.7 ? (1.02 - v) / 0.32 : -1],
      shape: (u, v, o) => { const a = (u - 0.5) * 3.9, r = lerp(0.150, 0.275, Math.pow(v, 0.8)), y = d.neckY - 0.030 - v * 0.365 + Math.cos(a) * 0.0; o.set(Math.sin(a) * r * 1.08, y - (1 - Math.cos(a * 0.5)) * 0.03, -Math.cos(a) * r * 0.95 - 0.015); } },
    { w: 3, h: 8, bone: 'chest', thick: 0.013, mat: M.cloth, color: '#ffffff', tint: true, stiff: 0.25, damp: 2.4, grav: 6, drag: 2.2, tex: 1, shape: (u, v, o) => o.set(0.085 + (u - 0.5) * 0.075, d.neckY - 0.075 - v * 0.27, 0.165 + v * 0.035) },
    { w: 3, h: 6, bone: 'chest', thick: 0.013, mat: M.cloth, color: '#e8e8e8', tint: true, stiff: 0.25, damp: 2.4, grav: 6, drag: 2.6, tex: 1, shape: (u, v, o) => o.set(0.115 + v * 0.05 + (u - 0.5) * 0.070, d.neckY - 0.070 - v * 0.19, 0.150 + v * 0.03) },
  ],
  springs: (r) => [new Spring(r.index('hoodTip'), V(0, 0.38, -0.92), 0.24, 120, 6, 6, 1.0), new Spring(r.index('braidL'), V(0.10, -0.99, 0.10).normalize(), 0.17, 150, 7, 8, 1.0), new Spring(r.index('braidTL'), V(0, -1, 0), 0.14, 130, 6, 8, 0.9), new Spring(r.index('braidR'), V(-0.10, -0.99, 0.10).normalize(), 0.17, 150, 7, 8, 1.0), new Spring(r.index('braidTR'), V(0, -1, 0), 0.14, 130, 6, 8, 0.9)],
  idle(p, t, f) {
    // the longbow stands beside her like a staff; now and then she shades her eyes and scans the horizon
    p.bx = 0.92; p.by = -0.60 + Math.sin(f.t * 1.9) * 0.01; p.bz = 0.30; p.br = -0.07 + Math.sin(f.t * 0.62) * 0.02; p.bp = -0.05; p.rx = -0.62; p.ry = -0.70; p.rz = 0.22; p.er = 0.25; p.dr = 0;
    const c = t % 9.5, look = smooth(4.2, 4.7, c) * (1 - smooth(7.0, 7.5, c)); if (look > 0) { p.rx = lerp(p.rx, -0.24, look); p.ry = lerp(p.ry, 0.80, look); p.rz = lerp(p.rz, 0.86, look); p.er = lerp(p.er, 1, look); p.ny = lerp(p.ny, Math.sin((c - 4.4) * 1.9) * 0.75, look); p.np = lerp(p.np, -0.10, look); p.hy += 0.012 * look; p.cp -= 0.05 * look; }
    const pl = smooth(1.6, 1.9, c) * (1 - smooth(2.9, 3.3, c)); if (pl > 0) { p.nr += 0.14 * pl; p.np += 0.12 * pl; p.ny += 0.30 * pl; p.cr -= 0.06 * pl; p.hx += 0.02 * pl; }
  },
  carry(p) { const w = Math.cos(p.g0 * Math.PI * 2); p.bx = 0.78; p.by = -0.62 + Math.abs(w) * 0.05; p.bz = 0.05 - w * 0.22; p.bp = 1.12 - w * 0.12; p.bw = 0.10; p.br = -0.10; },
  perf: {
    /** Arrow Rain: three arrows, one enormous sky-high draw */
    q: { dur: 1.0, in: 0.07, out: 0.22, run(p, t, f) {
      const dr = draw(t), pre = smooth(0, 0.16, t), rel = t > 0.52 ? ring(t - 0.52, 3, 7) : 0, up = lerp(-0.2, 1.16, smooth(0.04, 0.34, t)), ar = f.arNow; p.uy = ar; p.up = up; p.cy = ar - 0.75; p.ny = ar - 0.1; p.np = -0.60 * pre; p.nr = 0.12; p.cp = -0.26 * pre + rel * 0.10; p.hy = -0.10 * smooth(0, 0.18, t) * (1 - smooth(0.40, 0.54, t)) + 0.02 * smooth(0.5, 0.56, t); p.lift = Math.max(0, Math.sin(clamp01((t - 0.52) / 0.30) * Math.PI)) * 0.20;
      p.lb = 1; p.rn = t < 0.53 ? smooth(0.06, 0.14, t) : 0; p.dr = dr; p.ar = t < 0.53 ? 1.25 : 0; p.bx = -0.12; p.by = 0.02 - rel * 0.04; p.bz = 0.95; p.br = 0.55; p.bp = rel * 0.35; p.er = 1; p.rx = -0.7; p.ry = 0.5; p.rz = -0.5; p.flz += 0.08; p.frz -= 0.08; p.flp = p.frp = p.lift * 3; if (t >= 0.52 && t - 0.034 < 0.52) f.kick(2.2); if (t >= 0.82 && t - 0.034 < 0.82) f.kick(-1.6); } },
    /** The Wild Hunt: she blows the horn, then points her bow down the road */
    r: { dur: 1.35, in: 0.10, out: 0.28, run(p, t, f) {
      const ar = f.arNow, blow = smooth(0.10, 0.30, t) * (1 - smooth(0.82, 0.96, t)), pt = smooth(0.86, 1.02, t), puff = Math.max(0, Math.sin((t - 0.3) * 30)) * 0.012 * blow; p.uy = ar * 1; p.cy = ar - 0.25 + pt * -0.5; p.ny = ar; p.cp = -0.30 * blow + 0.16 * smooth(0, 0.12, t) * (1 - blow) + 0.18 * pt; p.np = -0.30 * blow + 0.06 * pt; p.rn = 0; p.ar = 0; p.dr = 0; p.up = 0;
      p.rx = lerp(-0.5, -0.05, blow); p.ry = lerp(-0.4, 0.40 + puff, blow); p.rz = lerp(0.3, 0.98, blow); p.er = 0.75; p.sp = blow; p.bx = lerp(0.95, 0.05, pt); p.by = lerp(0.10, 0.05, pt); p.bz = lerp(-0.25, 1.02, pt); p.bp = lerp(-0.5, 1.45, pt); p.br = lerp(-0.5, 0, pt); p.el = 0.8; p.hy = 0.02 * blow - 0.07 * pt; p.hz = -0.03 * blow + 0.04 * pt; p.flz += 0.13 * pt; p.frz -= 0.09 * pt; p.bl = blow > 0.8 ? 1 : 0; if (t >= 0.30 && t - 0.034 < 0.30) f.kick(1.6); } },
  },
  early(f, _dt) {
    const r = f.rig, q = r.index('quiver'); r.fk(q, 0.34 + Math.sin(f.phase * 12.566) * 0.05 * f.mv, 0, 0.30); const h = r.index('horn'), b = f.bi;
    if (f.perf?.name === 'r' && f.pose.sp > 0.05) { const m = r.world[b.head]; const p = V(0, 0.105, 0.262).applyMatrix4(m); r.set(h, p, r.quat[b.head], V(1, 1, 1).multiplyScalar(clamp(f.pose.sp * 1.3, 0, 1.15))); } else r.hide(h); void rbox; void smin; void sphere;
  },
};
