/** Rank and file: stiff cast or turned toys on a small shared rig. Every kind is one instanced draw call. */
import * as THREE from 'three';
import { clamp01, lerp, smooth, TAU } from '@/core/math';
import type { SoldierKind } from '@/sim/types';
import { CELL } from './atlas';
import { FigureBuilder, M, ball, lathe, plate, rbox, rod, tube } from './builder';
import { figUniforms, figureDepth, figureMaterial, type FigUniforms } from './material';
import { BoneTexture, Rig, type BoneDef } from './rig';
import { LOD, blend, cone, ellipsoid, mesh, type SDF } from './sdf';
import { detail } from '@/core/detail';
import { BRASS, TIN } from './parts';

export type TroopKind = Exclude<SoldierKind, 'stag'>;
type P3 = [number, number, number];
interface TroopSpec { rows: number; size: number; hip: number; neck: number; sh: [number, number]; hand: number; legW: number; build(b: FigureBuilder, s: TroopSpec): void }
const E = M.enamel, FLESH = '#d9a27c', NAVY = '#22355c', RED = '#a92a22', BLACK = '#17171b', WHITE = '#e9e2d0', no = { ao: '' } as const;
const seam = (k: number) => (x: number, y: number, z: number): P3 => [x + k * 3.1, y + k * 1.7, z];
const BONES = (s: TroopSpec): BoneDef[] => [
  { name: 'fig', at: [0, 0, 0] }, { name: 'hips', parent: 'fig', at: [0, s.hip, 0] }, { name: 'chest', parent: 'hips', at: [0, s.hip + 0.02, 0] }, { name: 'head', parent: 'chest', at: [0, s.neck, 0] }, { name: 'jaw', parent: 'head', at: [0, s.neck + 0.115, 0.03] }, { name: 'plume', parent: 'head', at: [0, s.neck, 0] },
  { name: 'armL', parent: 'chest', at: [s.sh[0], s.sh[1], 0] }, { name: 'armR', parent: 'chest', at: [-s.sh[0], s.sh[1], 0] }, { name: 'gearL', parent: 'armL', at: [s.sh[0], s.sh[1] - s.hand, 0] }, { name: 'gearR', parent: 'armR', at: [-s.sh[0], s.sh[1] - s.hand, 0] },
  { name: 'legL', parent: 'hips', at: [s.legW, s.hip, 0] }, { name: 'legR', parent: 'hips', at: [-s.legW, s.hip, 0] },
];

function tinHead(b: FigureBuilder): void {
  b.add(ball(0.128, 18, 1.04, 0.98), { bone: 'head', at: [0, 0.128, 0], mat: E, color: FLESH, ao: 'h', texSeed: 0, tex: seam(1), wear: 0.12, cell: CELL.soldier, uv: (x, y, z) => (z > 0.01 ? [0.5 + x / 0.27, 0.5 + (y + 0.004) / 0.27] : [-1, -1]) }); b.add(ball(0.020, 8), { bone: 'head', at: [0, 0.120, 0.128], mat: E, color: '#d8906c', wear: 0.1, ...no });
  b.add(rod(0.055, 0.062, -0.03, 0.05, 12), { bone: 'head', mat: E, color: NAVY, wear: 0.3, ...no });
}
function shako(b: FigureBuilder, plume: string | null): void {
  b.add(lathe([[0.124, 0.170], [0.134, 0.172, 0.005], [0.130, 0.196, 0.004], [0.126, 0.300, 0.006], [0.140, 0.318, 0.004], [0.140, 0.330, 0.005], [0, 0.334]], 22), { bone: 'head', mat: E, color: BLACK, ao: 'h', texSeed: 0, tex: seam(2), wear: 0.4 }); b.add(lathe([[0.130, 0.166], [0.139, 0.169, 0.003], [0.139, 0.184, 0.003], [0.130, 0.187]], 22), { bone: 'head', mat: M.brass, color: BRASS, ...no });
  b.add(lathe([[0.124, 0.182], [0.186, 0.146, 0.006], [0.184, 0.138, 0.004], [0.122, 0.168]], 14, { arc: 1.9, from: -0.95 }), { bone: 'head', scale: [1, 1, 1], mat: E, color: BLACK, wear: 0.4, ...no });
  b.add(plate([...Array(12)].map((_, i) => { const a = (i / 12) * TAU, r = i % 2 ? 0.026 : 0.042; return [Math.sin(a) * r, Math.cos(a) * r] as [number, number]; }), 0.012, 0.003, 1), { bone: 'head', at: [0, 0.252, 0.130], mat: M.brass, color: BRASS, ...no });
  b.add(ball(0.036, 10, 1.7), { bone: 'plume', at: [0, 0.375, 0.108], mat: M.wool, tint: !plume, color: plume ?? '#ffffff', ...no });
}
function tinBody(b: FigureBuilder, s: TroopSpec, coat: string, trou: string, k = 1): void {
  const y0 = -0.055, y1 = s.neck - s.hip - 0.02; const R = (y: number): number => { const t = (y - y0) / (y1 - y0); return t < 0.3 ? lerp(0.146, 0.108, smooth(0, 0.3, t)) : t < 0.72 ? lerp(0.108, 0.140, smooth(0.3, 0.68, t)) : lerp(0.140, 0.064, smooth(0.70, 1, t)); };
  b.add(lathe([[0, y0 + 0.012, 0], ...[...Array(13)].map((_, i) => { const y = y0 + (i / 12) * (y1 - y0); return [R(y) * k, y, 0]; }), [0, y1 + 0.004, 0]], 22), { bone: 'chest', scale: [1, 1, 0.82], mat: E, color: coat, ao: 'b', texSeed: 0, tex: seam(3), wear: 0.45, cell: CELL.coat, uv: (x, y, z) => (z > 0.02 && y > 0.05 ? [0.5 + x / 0.31, (y - 0.045) / (y1 - 0.035)] : [-1, -1]) });
  b.add(lathe([[0.106, 0.044], [0.119, 0.046, 0.004], [0.119, 0.068, 0.004], [0.106, 0.070]], 20), { bone: 'chest', scale: [k, 1, 0.84 * k], mat: M.leather, color: WHITE, ...no }); b.add(rbox(0.018, 0.016, 0.006, 0.004, 1), { bone: 'chest', at: [0, 0.057, 0.100 * k], mat: M.brass, color: BRASS, ...no });
  for (const [t, sg] of [['L', 1], ['R', -1]] as const) {
    b.add(lathe([[0, 0.034], [0.040, 0.022, 0.016], [0.038, -0.10, 0.02], [0.033, -s.hand + 0.050, 0.004], [0.043, -s.hand + 0.048, 0.004], [0.042, -s.hand + 0.020, 0.004], [0, -s.hand + 0.02]], 12), { bone: 'arm' + t, mat: E, color: (_x, y) => (y < -s.hand + 0.052 ? NAVY : coat), ao: '', texSeed: 0, tex: seam(5 + sg), wear: 0.45 }); b.add(ball(0.038, 10, 1.1, 1.1), { bone: 'arm' + t, at: [0, -s.hand, 0.004], mat: E, color: WHITE, wear: 0.3, ...no });
    b.add(ball(0.048, 10, 0.48), { bone: 'arm' + t, at: [sg * 0.006, 0.030, 0], mat: M.brass, color: BRASS, ...no });
    b.add(lathe([[0, 0.02], [0.054, 0.0, 0.02], [0.046, -s.hip + 0.13, 0.004], [0, -s.hip + 0.12]], 12), { bone: 'leg' + t, mat: E, color: trou, texSeed: 0, tex: seam(8 + sg), wear: 0.45, ...no });
    const boot = blend(0.02, cone([0, 0.145, 0], [0, 0.05, 0], 0.052, 0.042), cone([0, 0.030, -0.006], [sg * 0.006, 0.028, 0.072], 0.036, 0.034)) as SDF; b.add(mesh((x, y, z) => Math.max(boot(x, y, z), -y), [-0.07, -0.02, -0.07], [0.07, 0.20, 0.13], 0.0215), { bone: 'leg' + t, at: [0, -s.hip, 0], mat: E, color: BLACK, texSeed: 0, tex: seam(11 + sg), wear: 0.5, ...no });
  }
}
/** musket along +Y from the right hand, barrel up */
function musket(b: FigureBuilder): void { b.add(rbox(0.017, 0.110, 0.026, 0.007, 1), { bone: 'gearR', at: [0, -0.090, 0.016], rot: [0.10, 0, 0], mat: M.darkwood, color: '#7a4526', ...no }); b.add(rbox(0.013, 0.170, 0.014, 0.006, 1), { bone: 'gearR', at: [0, 0.140, 0.006], mat: M.darkwood, color: '#7a4526', ...no }); b.add(rod(0.0105, 0.0095, 0.02, 0.420, 8), { bone: 'gearR', at: [0, 0, 0.024], mat: M.steel, color: '#8f979c', ...no }); b.add(rod(0.0075, 0.0008, 0.40, 0.560, 6, 0.001), { bone: 'gearR', at: [0.010, 0, 0.026], mat: M.steel, color: '#d5dadd', ...no }); for (const y of [0.10, 0.27]) b.add(rbox(0.016, 0.006, 0.020, 0.003, 1), { bone: 'gearR', at: [0, y, 0.014], mat: M.brass, color: BRASS, ...no }); }

const SPECS: Record<TroopKind, TroopSpec> = {
  tin: { rows: 40, size: 0.98, hip: 0.355, neck: 0.665, sh: [0.150, 0.600], hand: 0.225, legW: 0.062, build(b, s) {
    tinHead(b); shako(b, '#d9d2c2'); tinBody(b, s, RED, NAVY); musket(b);
    b.add(rbox(0.074, 0.066, 0.034, 0.012, 1), { bone: 'chest', at: [0, 0.175, -0.138], mat: M.leather, color: '#5c3822', ao: 'b' }); b.add(rod(0.026, 0.026, -0.088, 0.088, 10, 0.008).rotateZ(Math.PI / 2), { bone: 'chest', at: [0, 0.262, -0.136], mat: M.felt, color: '#8d8a78', ao: 'b' });
  } },
  drummer: { rows: 10, size: 0.98, hip: 0.355, neck: 0.665, sh: [0.150, 0.600], hand: 0.205, legW: 0.062, build(b, s) {
    tinHead(b); // a tall bearskin
    const fur: SDF = (x, y, z) => ellipsoid([0, 0.300, -0.006], [0.150, 0.170, 0.146])(x, y, z) + 0.007 * Math.sin(Math.atan2(x, z) * 13 + y * 40) + 0.005 * Math.sin(y * 85 + x * 30); b.add(mesh((x, y, z) => Math.max(fur(x, y, z), 0.178 - y - (z < 0 ? 0.05 : 0)), [-0.18, 0.10, -0.18], [0.18, 0.49, 0.18], 0.0255), { bone: 'head', mat: M.wool, color: '#241b17', ao: 'h' }); b.add(ball(0.030, 9, 1.6), { bone: 'plume', at: [0.125, 0.330, 0.02], mat: M.wool, color: '#e9e2d0', ...no });
    tinBody(b, s, '#27557e', WHITE);
    const D = { bone: 'chest', at: [0, 0.055, 0.235] as P3, rot: [0.22, 0, 0] as P3 }; b.add(lathe([[0.1235, -0.075], [0.1235, 0.075]], 24), { ...D, mat: M.paintwood, color: RED, ao: 'd', cell: CELL.drum }); for (const y of [-0.078, 0.078]) b.add(lathe([[0.120, y - 0.014], [0.133, y - 0.012, 0.004], [0.133, y + 0.012, 0.004], [0.120, y + 0.014]], 24), { ...D, mat: M.brass, color: BRASS, ...no }); b.add(lathe([[0, 0.082], [0.122, 0.082, 0.002], [0.122, 0.07]], 24), { ...D, mat: M.paper, color: '#efe3c6', ...no }); b.add(lathe([[0, -0.080], [0.122, -0.080, 0.002], [0.122, -0.07]], 24), { ...D, mat: M.paper, color: '#efe3c6', ...no });
    b.add(tube([[0.10, 0.06, 0.20], [0.135, 0.18, 0.09], [0.06, 0.29, 0.02], [-0.06, 0.28, -0.05]], 0.012, 5, 12, 0.4, [0, 0, 1]), { bone: 'chest', mat: M.leather, color: WHITE, uv: () => [-1, -1], ...no });
    for (const g of ['gearL', 'gearR']) { b.add(rod(0.0075, 0.0055, -0.04, 0.170, 6), { bone: g, at: [0, 0, 0.01], rot: [1.35, 0, 0], mat: M.birch, color: '#dcb888', ...no }); b.add(ball(0.0135, 7, 1.3), { bone: g, at: [0, 0.038, 0.178], mat: M.birch, color: '#dcb888', ...no }); }
  } },
  guard: { rows: 20, size: 1.16, hip: 0.355, neck: 0.665, sh: [0.158, 0.600], hand: 0.225, legW: 0.064, build(b, s) {
    tinHead(b); b.add(lathe([[0.132, 0.110], [0.146, 0.150, 0.01], [0.138, 0.235, 0.03], [0.085, 0.305, 0.03], [0, 0.325]], 22), { bone: 'head', mat: M.tin, color: TIN, ao: 'h', keep: (_x, y, z) => y > 0.15 || z < 0.05 }); b.add(lathe([[0.138, 0.168], [0.152, 0.170, 0.004], [0.152, 0.190, 0.004], [0.138, 0.192]], 22), { bone: 'head', mat: M.brass, color: BRASS, ...no }); b.add(rbox(0.012, 0.045, 0.014, 0.005, 1), { bone: 'head', at: [0, 0.145, 0.146], mat: M.tin, color: TIN, ...no });
    { const cr: SDF = (x, y, z) => ellipsoid([0, 0.335, -0.030], [0.034, 0.085, 0.165])(x, y, z) + 0.006 * Math.sin(Math.atan2(z + 0.03, y - 0.28) * 22); b.add(mesh(cr, [-0.05, 0.22, -0.22], [0.05, 0.45, 0.16], 0.021), { bone: 'plume', mat: M.wool, tint: true, ...no }); }
    tinBody(b, s, '#8f3028', TIN, 1.04); b.add(lathe([[0.120, 0.075], [0.150, 0.12, 0.02], [0.158, 0.21, 0.03], [0.132, 0.262, 0.02], [0.10, 0.27]], 22), { bone: 'chest', scale: [1, 1, 0.85], mat: M.tin, color: TIN, ao: 'b' });
    b.add(tube([[0.14, 0.27, 0.05], [0.05, 0.16, 0.135], [-0.06, 0.07, 0.115], [-0.13, 0.03, 0.02], [-0.02, 0.14, -0.14], [0.13, 0.27, -0.05]], 0.021, 6, 22, 0.35, [0, 0, 1]), { bone: 'chest', mat: M.cloth, tint: true, uv: () => [-1, -1], ...no });
    // shield and halberd
    { const poly: [number, number][] = [[-0.125, 0.150], [0, 0.172], [0.125, 0.150], [0.128, 0.0], [0.092, -0.115], [0, -0.195], [-0.092, -0.115], [-0.128, 0.0]]; b.add(plate(poly, 0.022, 0.006, 1), { bone: 'gearL', at: [0.030, 0.030, 0.062], rot: [0, 0.35, 0], mat: E, color: '#22466e', wear: 0.5, cell: CELL.shield, uv: (x, y, _z, _a, _b, nz) => (nz > 0.5 ? [0.5 + x / 0.27, 0.55 + y / 0.38] : [-1, -1]), ...no }); b.add(tube([...poly, poly[0]].map(([x, y]) => [x, y, 0] as P3), 0.0095, 5, 40), { bone: 'gearL', at: [0.030, 0.030, 0.062], rot: [0, 0.35, 0], mat: M.brass, color: BRASS, uv: () => [-1, -1], ...no }); }
    b.add(rod(0.0125, 0.0115, -0.33, 0.52, 8), { bone: 'gearR', mat: M.darkwood, color: '#6e3f22', ...no }); b.add(rod(0.012, 0.0008, 0.50, 0.70, 6, 0.001), { bone: 'gearR', mat: M.steel, color: '#d5dadd', ...no }); b.add(plate([[0.008, -0.05], [0.075, -0.085], [0.105, 0.0], [0.075, 0.085], [0.008, 0.05]], 0.014, 0.005, 1).rotateY(-Math.PI / 2), { bone: 'gearR', at: [0, 0.475, 0], mat: M.steel, color: '#c5cbcf', ...no }); b.add(plate([[-0.008, -0.03], [-0.070, 0.0], [-0.008, 0.03]], 0.012, 0.004, 1).rotateY(-Math.PI / 2), { bone: 'gearR', at: [0, 0.475, 0], mat: M.steel, color: '#c5cbcf', ...no });
  } },
  nutcracker: { rows: 8, size: 1.22, hip: 0.470, neck: 0.985, sh: [0.238, 0.880], hand: 0.355, legW: 0.095, build(b, s) {
    const W = M.paintwood, FL = '#d8a47e';
    b.add(lathe([[0, 0], [0.150, 0.0, 0.02], [0.178, 0.045, 0.03], [0.182, 0.30, 0.03], [0.165, 0.345, 0.02], [0, 0.35]], 26), { bone: 'head', mat: W, color: FL, ao: 'h', wear: 0.35, cell: CELL.nutcracker, uv: (x, y, z) => (z > 0.02 ? [0.5 + Math.atan2(x, z) / 2.15, (y + 0.012) / 0.335] : [-1, -1]) }); b.add(mesh(blend(0.02, cone([0, 0, 0], [0, -0.045, 0.040], 0.020, 0.032)), [-0.05, -0.1, -0.04], [0.05, 0.04, 0.09], 0.0165), { bone: 'head', at: [0, 0.205, 0.186], mat: W, color: '#cf8a66', wear: 0.4, ...no });
    // the working jaw, the beard on it, and the lever behind
    b.add(rbox(0.068, 0.034, 0.050, 0.010), { bone: 'jaw', at: [0, -0.070, 0.128], mat: W, color: FL, wear: 0.5, ...no }); b.add(rbox(0.060, 0.012, 0.010, 0.003, 1), { bone: 'jaw', at: [0, -0.034, 0.172], mat: W, color: '#f4ecd8', wear: 0.1, ...no });
    { const be: SDF = (x, y, z) => blend(0.05, ellipsoid([0, -0.115, 0.150], [0.078, 0.052, 0.046]), ellipsoid([0, -0.190, 0.158], [0.052, 0.085, 0.036]))(x, y, z) + 0.006 * Math.sin(x * 85 + y * 18) + 0.004 * Math.sin(y * 60 + x * 40); b.add(mesh(be, [-0.11, -0.30, 0.07], [0.11, -0.04, 0.22], 0.0205), { bone: 'jaw', mat: M.wool, color: '#ece6d8', ...no }); }
    b.add(tube([[0, -0.02, -0.12], [0, -0.05, -0.235], [0, -0.20, -0.285], [0, -0.36, -0.270]], (t) => lerp(0.024, 0.034, t), 7, 12, 0.7), { bone: 'jaw', mat: M.birch, color: '#c98f55', uv: () => [-1, -1], ...no });
    { const hr: SDF = (x, y, z) => ellipsoid([0, 0.165, -0.040], [0.212, 0.175, 0.185])(x, y, z) + 0.008 * Math.sin(Math.atan2(x, z) * 16 + y * 25) + 0.005 * Math.sin(y * 70); b.add(mesh((x, y, z) => Math.max(hr(x, y, z), z - 0.045 + (y < 0.1 ? 0.02 : 0)), [-0.24, -0.03, -0.25], [0.24, 0.36, 0.08], 0.0275), { bone: 'head', mat: M.wool, color: '#ece6d8', ao: 'h' }); }
    // hat with a crown
    b.add(lathe([[0.180, 0.325], [0.200, 0.328, 0.006], [0.200, 0.352, 0.005], [0.188, 0.360, 0.005], [0.212, 0.560, 0.010], [0.222, 0.568, 0.005], [0.220, 0.590, 0.008], [0, 0.600]], 26), { bone: 'head', mat: W, color: (_x, y) => (y < 0.356 || y > 0.562 ? '#c9963c' : '#1d2f52'), ao: 'h', wear: 0.4 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.add(plate([[-0.036, 0], [-0.020, 0.045], [0, 0.092], [0.020, 0.045], [0.036, 0]], 0.012, 0.004, 1), { bone: 'head', at: [Math.sin(a) * 0.212, 0.580, Math.cos(a) * 0.212], rot: [0.10, a, 0], mat: M.brass, color: BRASS, ...no }); b.add(ball(0.0135, 7), { bone: 'head', at: [Math.sin(a) * 0.221, 0.678, Math.cos(a) * 0.221], mat: M.brass, color: BRASS, ...no }); } b.add(ball(0.040, 9), { bone: 'head', at: [0, 0.455, 0.205], scale: [1, 1.25, 0.4], mat: W, color: RED, wear: 0.4, ...no }); b.add(ball(0.052, 10, 1.5), { bone: 'plume', at: [0, 0.655, 0], mat: M.wool, tint: true, ...no });
    // coat
    const y1 = s.neck - s.hip - 0.02; b.add(lathe([[0, -0.085], [0.235, -0.085, 0.012], [0.180, 0.060, 0.06], [0.186, 0.20, 0.04], [0.222, 0.36, 0.05], [0.190, 0.455, 0.05], [0.085, y1, 0.02], [0, y1 + 0.004]], 28), { bone: 'chest', scale: [1, 1, 0.84], mat: W, color: RED, ao: 'b', wear: 0.5 });
    b.add(lathe([[0.178, 0.045], [0.196, 0.047, 0.005], [0.197, 0.090, 0.005], [0.182, 0.092]], 28), { bone: 'chest', scale: [1, 1, 0.86], mat: W, color: BLACK, wear: 0.5, ...no }); b.add(rbox(0.036, 0.030, 0.010, 0.006, 1), { bone: 'chest', at: [0, 0.068, 0.172], mat: M.brass, color: BRASS, ...no });
    for (let i = 0; i < 4; i++) { const y = 0.150 + i * 0.070, z = [0.158, 0.168, 0.182, 0.184][i], w = 0.070 + i * 0.014; b.add(tube([[-w, y + 0.006, z - w * w * 3.6], [0, y - 0.004, z + 0.004], [w, y + 0.006, z - w * w * 3.6]], 0.0095, 5, 8), { bone: 'chest', mat: M.brass, color: BRASS, uv: () => [-1, -1], ...no }); for (const x of [-w, 0, w]) b.add(ball(0.0155, 7), { bone: 'chest', at: [x, y, z + 0.006 - x * x * 3.6], mat: M.brass, color: BRASS, ...no }); }
    for (const [t, sg] of [['L', 1], ['R', -1]] as const) {
      b.add(lathe([[0, 0.060], [0.062, 0.040, 0.02], [0.060, -0.17, 0.02], [0.054, -s.hand + 0.080, 0.004], [0.070, -s.hand + 0.076, 0.005], [0.068, -s.hand + 0.030, 0.005], [0, -s.hand + 0.03]], 16), { bone: 'arm' + t, mat: W, color: (_x, y) => (y < -s.hand + 0.080 ? '#c9963c' : RED), wear: 0.5, ...no }); b.add(ball(0.058, 12, 1.05), { bone: 'arm' + t, at: [0, -s.hand - 0.008, 0.004], mat: W, color: FL, wear: 0.4, ...no });
      b.add(lathe([[0, 0.076], [0.070, 0.068, 0.012], [0.082, 0.040, 0.008], [0, 0.038]], 16), { bone: 'arm' + t, at: [sg * 0.008, 0, 0], mat: M.brass, color: BRASS, ...no }); for (let i = 0; i < 9; i++) { const a = -1.7 + (i / 8) * 3.4; b.add(rod(0.0095, 0.0095, -0.005, 0.045, 5, 0.003), { bone: 'arm' + t, at: [sg * (0.008 + Math.cos(a) * 0.074), 0, Math.sin(a) * 0.074], mat: M.brass, color: BRASS, ...no }); }
      b.add(lathe([[0, 0.02], [0.092, 0.0, 0.02], [0.080, -0.24, 0.01], [0, -0.25]], 16), { bone: 'leg' + t, mat: W, color: WHITE, wear: 0.4, ...no }); b.add(lathe([[0.070, -0.215], [0.092, -0.212, 0.006], [0.090, -0.235, 0.006], [0.074, -0.40, 0.03], [0.082, -s.hip, 0.004], [0, -s.hip]], 16), { bone: 'leg' + t, mat: W, color: (_x, y) => (y > -0.236 ? '#c9963c' : BLACK), wear: 0.5, ...no }); b.add(rbox(0.072, 0.042, 0.105, 0.030), { bone: 'leg' + t, at: [sg * 0.006, -s.hip + 0.042, 0.042], mat: W, color: BLACK, wear: 0.5, ...no });
    }
    // sabre
    b.add(rod(0.016, 0.018, -0.055, 0.055, 8), { bone: 'gearR', mat: M.leather, color: '#3a2418', ...no }); b.add(tube([[0, 0.060, -0.010], [0, 0.040, 0.075], [0, -0.030, 0.080], [0, -0.062, 0.010]], 0.0095, 5, 12), { bone: 'gearR', mat: M.brass, color: BRASS, uv: () => [-1, -1], ...no }); b.add(plate([[-0.020, 0.055], [0.022, 0.055], [0.034, 0.30], [0.012, 0.560], [-0.030, 0.690], [-0.018, 0.52], [-0.004, 0.30]], 0.013, 0.005, 1).rotateY(-Math.PI / 2), { bone: 'gearR', mat: M.steel, color: '#cdd3d6', ...no });
  } },
};

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mt = new THREE.Matrix4();
interface Piece { b: number; p: THREE.Vector3; q: THREE.Quaternion; v: THREE.Vector3; w: THREE.Vector3; half: number; /** middle of the piece along its own axis */ y: number; rest: boolean }
export interface Wreck { pieces: Piece[]; t: number }
const AX = new THREE.Vector3();
/** drives one unit's pose */
export interface TroopInput { t: number; phase: number; mv: number; guard: number /* 0..1 weapon levelled */; atk: number /* seconds since the last blow */; seed: number; born: number /* seconds since it appeared */ }
export class Troop {
  readonly spec: TroopSpec; readonly rig: Rig; readonly bones: BoneTexture; readonly uniforms: FigUniforms; readonly mesh: THREE.InstancedMesh; readonly tris: number; private free: number[] = []; private material: THREE.MeshPhysicalMaterial; private b: Record<string, number>;
  constructor(readonly kind: TroopKind) {
    const s = this.spec = SPECS[kind]; this.rig = new Rig(BONES(s)); this.b = Object.fromEntries(this.rig.names.map((n, i) => [n, i])); const fb = new FigureBuilder(this.rig); LOD.k = { low: 1.6, medium: 1.25 }[detail.name] ?? 1; try { s.build(fb, s); } finally { LOD.k = 1; } const g = fb.build(); this.tris = g.userData.tris as number;
    this.bones = new BoneTexture(this.rig.n, s.rows); this.uniforms = figUniforms(this.bones); this.material = figureMaterial(this.uniforms); this.mesh = new THREE.InstancedMesh(g, this.material, s.rows); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = figureDepth(this.material); mt.makeScale(0, 0, 0); for (let i = s.rows - 1; i >= 0; i--) { this.mesh.setMatrixAt(i, mt); this.free.push(i); } this.mesh.count = 0;
  }
  take(): number { const r = this.free.pop() ?? -1; if (r >= 0) this.mesh.count = Math.max(this.mesh.count, r + 1); return r; }
  release(row: number): void { mt.makeScale(0, 0, 0); this.mesh.setMatrixAt(row, mt); this.mesh.instanceMatrix.needsUpdate = true; this.free.push(row); this.free.sort((a, b) => b - a); while (this.mesh.count > 0 && this.free.includes(this.mesh.count - 1)) this.mesh.count--; }
  place(row: number, x: number, y: number, z: number, yaw: number, k: number): void { mt.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), sc.setScalar(k * this.spec.size)); this.mesh.setMatrixAt(row, mt); this.mesh.instanceMatrix.needsUpdate = true; }
  put(row: number): void { this.bones.put(this.rig, row); }
  /** Stiff toy marching: the whole figure rocks from boot to boot. */
  pose(i: TroopInput): void {
    const r = this.rig, B = this.b, s = this.spec, w = Math.sin(i.phase * TAU), mv = i.mv, nut = this.kind === 'nutcracker', dr = this.kind === 'drummer', gd = this.kind === 'guard', t = i.t + i.seed * 7.3;
    const P = nut ? 1.1 : 0.62, a = i.atk < P ? i.atk / P : 1, hit = a < 1 ? smooth(0.0, 0.08, a) * (1 - smooth(0.35, 1, a)) : 0; // the sim deals damage at age 0: the blow lands at once, the rest is follow-through
    const sway = Math.sin(t * 1.3) * 0.018 * (1 - mv), g = i.guard, co = Math.cos(i.phase * TAU), bob = s.hip * (Math.cos(w * 0.62 * mv) - 1) + Math.abs(co) * 0.012 * mv /* straight legs: the hip rides an arc over the planted boot */, drop = i.born < 0.35 ? Math.sin(clamp01(i.born / 0.35) * Math.PI) * 0.35 : 0;
    r.set(B.fig, v.set(0, drop, 0), q.setFromEuler(e.set(0.05 * mv + hit * 0.16, 0, co * 0.085 * mv + sway, 'YXZ')));
    r.fk(B.hips, 0, w * 0.10 * mv, 0); const lunge = hit * (nut ? 0.30 : 0.22); r.pos[B.hips].y += bob; r.pos[B.hips].z += lunge * 0.35; r.set(B.hips, r.pos[B.hips], r.quat[B.hips]);
    r.fk(B.chest, 0.02 + g * 0.07 + hit * 0.22 + Math.sin(t * 1.9) * 0.010, -w * 0.20 * mv + (dr ? 0 : -g * 0.30 + hit * 0.45), 0); const look = Math.sin(t * 0.37) * Math.sin(t * 0.83 + i.seed * 5) * 0.6 * (1 - mv) * (1 - g);
    r.fk(B.head, -0.04 - hit * 0.12, look + (dr ? 0 : g * 0.25 - hit * 0.35), 0); r.fk(B.plume, mv * Math.sin(i.phase * TAU * 2) * 0.03, 0, 0);
    const chomp = nut ? Math.max(hit > 0 ? Math.abs(Math.sin(i.atk * 17)) * (1 - a) : 0, (Math.sin(t * 0.9) > 0.93 ? Math.abs(Math.sin(t * 16)) * 0.6 : 0)) : 0; r.fk(B.jaw, chomp * 0.30, 0, 0);
    // legs: straight, swinging from the hip
    r.fk(B.legL, -w * 0.62 * mv - lunge * 0.9, 0, 0); r.fk(B.legR, w * 0.62 * mv + lunge * 0.5, 0, 0);
    if (dr) { const bt = i.t * 5.2, l = Math.max(0, Math.sin(bt)), k = Math.max(0, Math.sin(bt + Math.PI)), rl = Math.sin(bt * 0.25) > 0.7 ? Math.abs(Math.sin(bt * 4)) * 0.4 : 0; r.fk(B.armL, -0.62 - (l + rl) * 0.34, -0.30, 0.06); r.fk(B.armR, -0.62 - (k + rl) * 0.34, 0.30, -0.06); r.fk(B.gearL, 0.10 - (l + rl) * 0.75, 0, 0); r.fk(B.gearR, 0.10 - (k + rl) * 0.75, 0, 0); return; }
    if (nut) { // sabre: shouldered, then a great flat chop
      const up = a < 1 ? smooth(0.42, 0.95, a) : 0, x = lerp(lerp(-0.35, -1.10, g), 0.30, hit); r.fk(B.armR, x - up * 0.35 * (1 - g), 0, lerp(-0.10, -0.30, g) - hit * 0.25); r.fk(B.gearR, lerp(lerp(0.15, 0.55, g), 1.95, hit), 0, 0); r.fk(B.armL, w * 0.55 * mv - g * 0.35 + hit * 0.4, 0, 0.12 + g * 0.25); r.fk(B.gearL); return;
    }
    if (gd) { r.fk(B.armL, -0.55 - g * 0.55, 0.30 + g * 0.35, 0.10); r.fk(B.gearL, 0.55 + g * 0.55, -0.2, 0); const th = hit * 0.55; r.fk(B.armR, lerp(-0.10 - w * 0.25 * mv, -0.75, g) - th * 0.7, 0, -0.10); r.fk(B.gearR, lerp(0.10 + w * 0.25 * mv, 2.05, g) + th * 0.35, 0, 0); return; }
    // tin: musket at the shoulder, levelled when something bites
    r.fk(B.armR, lerp(-0.42, -0.62, g) - hit * 0.62, lerp(0.0, 0.25, g), lerp(0.10, 0.02, g)); r.fk(B.gearR, lerp(0.30, 1.98, g) + hit * 0.42, 0, lerp(0.06, 0, g)); r.fk(B.armL, lerp(w * 0.75 * mv, -1.15, g) - hit * 0.30, lerp(0, -0.42, g), 0.06 * (1 - g)); r.fk(B.gearL);
  }
  /** Break the current pose into loose pieces: every bone becomes a rigid body in figure space. */
  shatter(dirX: number, dirZ: number, power: number, rand: () => number): Wreck {
    const r = this.rig, B = this.b, P: Piece[] = [], nut = this.kind === 'nutcracker'; const put = (n: string, half: number, up: number, spread: number, y = 0): void => { const b = B[n], p = r.pos[b].clone(); P.push({ b, y, p, q: r.quat[b].clone(), v: new THREE.Vector3(dirX * power * (0.5 + rand() * 0.6) + (p.x * 2.2 + (rand() - 0.5)) * spread, up * (0.75 + rand() * 0.5), dirZ * power * (0.5 + rand() * 0.6) + (rand() - 0.5) * spread), w: new THREE.Vector3((rand() - 0.5) * 9 + dirZ * power * 2, (rand() - 0.5) * 6, (rand() - 0.5) * 9 - dirX * power * 2), half, rest: false }); };
    const k = nut ? 1.5 : 1; put('chest', 0.10 * k, 1.6, 0.4, 0.12 * k); put('head', 0.12 * k, 3.4, 0.7, 0.12 * k); if (nut) { put('jaw', 0.05, 2.6, 1.0, -0.08); put('plume', 0.05, 3.6, 1.0, 0.65); } else put('plume', 0.04, 3.8, 1.0, 0.34); put('armL', 0.045 * k, 2.4, 1.5, -0.10); put('armR', 0.045 * k, 2.4, 1.5, -0.10); put('gearR', 0.03, 3.0, 1.6, 0.14); if (this.kind !== 'tin') put('gearL', 0.04, 2.8, 1.6, 0.0); put('legL', 0.055 * k, 1.2, 1.1, -0.20); put('legR', 0.055 * k, 1.2, 1.1, -0.20); return { pieces: P, t: 0 };
  }
  /** returns false when everything has sunk away. The rig is left in the wreck's pose. */
  settle(w: Wreck, dt: number, floor: (x: number, z: number) => number): boolean {
    const r = this.rig; w.t += dt; const HOLD = 2.4, sink = Math.max(0, w.t - HOLD), k = 1 - smooth(0.25, 0.8, sink); for (let i = 0; i < r.n; i++) r.hide(i);
    for (const c of w.pieces) {
      if (!c.rest) {
        c.v.y -= 15 * dt; c.p.addScaledVector(c.v, dt); const a = c.w.length() * dt; if (a > 1e-5) c.q.premultiply(q.setFromAxisAngle(v.copy(c.w).normalize(), a)); v.set(0, c.y, 0).applyQuaternion(c.q); const g = floor(c.p.x + v.x, c.p.z + v.z) + c.half, over = g - (c.p.y + v.y);
        if (over > 0) { c.p.y += over; if (c.v.y < -1.0) { c.v.y *= -0.34; c.w.multiplyScalar(0.55); } else c.v.y = 0; c.v.x *= 0.62; c.v.z *= 0.62; // lie down: turn the long axis towards the ground
          const u = v.set(0, 1, 0).applyQuaternion(c.q), t = u.y; if (Math.abs(t) > 0.06) { const ax = AX.set(u.z, 0, -u.x); if (ax.lengthSq() < 1e-4) ax.set(1, 0, 0); c.w.addScaledVector(ax.normalize(), Math.sign(t || 1) * 34 * dt); } c.w.multiplyScalar(Math.exp(-7 * dt)); if (w.t > 1.3 && c.v.lengthSq() < 0.02 && c.w.lengthSq() < 0.3) c.rest = true; }
      }
      if (k > 0) r.set(c.b, v.copy(c.p).setY(c.p.y - sink * 0.16), c.q, sc.setScalar(Math.max(0.001, k)));
    } return k > 0;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.material.dispose(); this.bones.tex.dispose(); this.mesh.dispose(); }
}
