/**
 * Tora — the thunder smith. Broad shoulders, storm blue from sleeve to hem, straw-coloured hair that the wind has laid over to one side, goggles, a braid as thick as her arm with a ring of brass on it, and the Sledge: two blocks of iron with a storm between them.
 * What others need from here:
 *   tora            her HeroSpec. Performances: a (hurls it at a place), a2 (calls it), catch (it comes home), b (three strokes), c (the rod), r (the great hammer), cheer, victory, defeat, build
 *   makeSledge()    the hammer alone, for the one that flies: same mesh, same material, origin at its point of balance, long axis of the head along Y, shaft along Z
 *   RELEASE, LANDS  seconds into the performances at which the hammer leaves the hand, the rod goes down, the great one falls
 *   fig.st.away     the view may set it: 1 = the hammer stands planted out there, 0 = it does not. Never set: she keeps count herself (4 s, or until `catch`)
 *   fig.st.hits     how many the last pass went through: she is proud of three
 */
import * as THREE from 'three';
import { clamp01, damp, lerp, smooth, TAU } from '@/core/math';
import { FigureBuilder, LOD, M, ball, geo, lathe, link, loft, plate, rod, sheet, tube, type P3, type PartOpts, type Ring, type Skin } from './builder';
import type { ChainDef } from './chain';
import { brush, type FaceStyle } from './face';
import { NO_BOW, type Dims, type FigInput, type HeroFigure, type HeroSpec, type WeaponDef } from './figure';
import { figUniforms, figureDepth, figureMaterial } from './material';
import { BRASS, boot, folds, hand, head, limb, props, ribbon } from './parts';
import { contrapposto, ease, ring, track, Pose } from './pose';
import { BoneTexture, Rig } from './rig';
import { lock } from './shape';

const { sin, cos, abs, max, min, pow, PI } = Math;
const D: Dims = { hipY: 0.530, hipW: 0.084, legU: 0.220, legL: 0.220, ankleY: 0.090, waistY: 0.580, neckY: 0.905, shoulderY: 0.828, shoulderW: 0.176, armU: 0.182, armL: 0.190, eyeY: 0.226, topY: 0.540 };
/** the Sledge: middle of the head along the shaft, half its length, half its width, end of the shaft */
const HZ = 0.455, HL = 0.222, HW = 0.108, BUTT = -0.245;
const W: WeaponDef = { kind: 'staff', ...NO_BOW, trigger: [0, 0, 0], fore: [0, 0, -0.165], root: [0, 0, HZ - HW], tip: [0, 0, HZ + HW + 0.03] };
/** palette: the slots an outfit may change */
const PAL = { main: '#2748a6', storm: '#4077de', deep: '#1b2a5c', hide: '#8a5230', hideD: '#5b3322', metal: BRASS, iron: '#a3b0d2', ironD: '#4b5682', hair: '#f4d888', hairD: '#cd8f38', hairL: '#fff3c6', spark: '#ffe45c', hot: '#fffbe0', glass: '#4cb4f4' };
const SKIN = '#f8caa0';
/** seconds from the start of a performance */
export const RELEASE = { a: 0.235, c: 0.30, r: 0.24 } as const;
export const LANDS = { r: 1.0 } as const;

const FACE: FaceStyle = {
  eye: { x: 0.097, w: 0.060, h: 0.054, inner: -0.008, outer: 0.015, peak: 0.34, square: 2.7, lash: 0.0175, wing: [0.017, 0.012], crease: 0.010, colour: '#2a1c3c' },
  iris: { w: 0.042, h: 0.054, top: '#c8620a', mid: '#ffae1c', low: '#fff6a0', ring: '#70300c', pupil: '#3c1a12', glow: 0.14 },
  brow: { y: 0.084, w: 0.050, t: 0.0245, arch: 0.010, colour: '#a8621a', block: 0.55 }, mouth: { y: -0.112, w: 0.046, line: '#8f3830', fang: true },
  skin: { base: SKIN, shade: '#e09c74', line: '#b9714e', blush: '#f0705a' },
  marks(g, s) {
    brush(g, (t) => [0.004 + 0.005 * t, -0.046 - 0.018 * t], (t) => 0.0060 * sin(PI * (0.2 + 0.7 * t)), s.line, 8); // nose
    g.fillStyle = '#c9794c'; for (const [x, y, r] of [[-0.016, -0.036, 3.6], [0.020, -0.034, 3.2], [-0.044, -0.046, 3.8], [0.046, -0.047, 3.8], [-0.064, -0.058, 3.0], [-0.090, -0.064, 3.7], [0.068, -0.060, 3.1], [0.093, -0.066, 3.5], [-0.112, -0.056, 2.8], [0.116, -0.058, 2.6], [-0.030, -0.060, 2.6], [0.031, -0.062, 2.5]] as const) { g.beginPath(); g.ellipse(x, y, r / 1000, r / 1000, 0, 0, 7); g.fill(); }
    // soot on one cheek, where the glove has been
    g.globalAlpha = 0.34; for (const [x0, y0, x1, y1, w] of [[-0.172, -0.030, -0.136, -0.086, 0.016], [-0.196, -0.052, -0.164, -0.100, 0.011]] as const) brush(g, (t) => [lerp(x0, x1, t), lerp(y0, y1, t)], (t) => w * sin(PI * (0.12 + 0.8 * t)), '#4a4568', 14); g.globalAlpha = 1;
    // where the lightning went in: a fern from under the jaw up to her left cheek
    const twig = (p: [number, number][], w: number): void => { for (const [k, c] of [[2.0, '#f5a63a'], [1.0, '#fffbd2']] as const) for (let i = 0; i < p.length - 1; i++) brush(g, (t) => [lerp(p[i][0], p[i + 1][0], t), lerp(p[i][1], p[i + 1][1], t)], (t) => w * k * (1 - 0.72 * (i + t) / (p.length - 1)), c, 6); };
    twig([[0.118, -0.206], [0.140, -0.156], [0.134, -0.118], [0.160, -0.078], [0.158, -0.046], [0.180, -0.014]], 0.0092); twig([[0.134, -0.118], [0.110, -0.096], [0.106, -0.078]], 0.0056); twig([[0.140, -0.156], [0.176, -0.130], [0.186, -0.106], [0.206, -0.092]], 0.0062); twig([[0.160, -0.078], [0.190, -0.062], [0.208, -0.040]], 0.0050);
  },
};

// ------------------------------------------------------------------------------------------------ small modelling helpers
type P2 = readonly [number, number];
/** shared parts, modelled a little more sparingly (what is saved here went into the hair) */
const lean = (k: number, f: () => void): void => { const o = LOD.k; if (o < 2) LOD.k = o * k; try { f(); } finally { LOD.k = o; } };
/** a square with its corners cut off, half width 1 */
const OCT: P2[] = [[1, -0.52], [1, 0.52], [0.52, 1], [-0.52, 1], [-1, 0.52], [-1, -0.52], [-0.52, -1], [0.52, -1]];
/** Flat faces between stacked cross-sections: forged iron, cut stone. poly = corners in x, z; prof = [y, size in x, size in z]. Every face has its own uv 0..1 */
function facet(poly: readonly P2[], prof: readonly (readonly [number, number, number?])[], lids = true): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], n = poly.length, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), at = (k: number, i: number, o: THREE.Vector3): THREE.Vector3 => { const q = prof[k], p = poly[i % n]; return o.set(p[0] * q[1], q[0], p[1] * (q[2] ?? q[1])); };
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) {
    at(k, i, a); at(k, i + 1, b); at(k + 1, i, c); at(k + 1, i + 1, d); u.subVectors(d, a); v.subVectors(c, b); u.cross(v).normalize(); const out = u.x * (a.x + b.x + c.x + d.x) + u.z * (a.z + b.z + c.z + d.z) + u.y * 1e-4 * (prof[k + 1][1] < prof[k][1] ? 1 : -1), s = out < 0 ? -1 : 1, q = P.length / 3; u.multiplyScalar(s);
    for (const [p, x, y] of [[a, 0, 0], [b, 1, 0], [c, 0, 1], [d, 1, 1]] as const) { P.push(p.x, p.y, p.z); N.push(u.x, u.y, u.z); U.push(x, y); }
    v.subVectors(b, a).cross(c.sub(a)); if (v.lengthSq() < 1e-14) { at(k + 1, i, c); v.subVectors(d, b).cross(c.sub(b)); } if (v.dot(u) > 0) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
  }
  if (lids) for (const [k, s] of [[0, -1], [prof.length - 1, 1]] as const) { if (prof[k][1] < 1e-4) continue; const up = s * Math.sign(prof[prof.length - 1][0] - prof[0][0]), q = P.length / 3; for (let i = 0; i < n; i++) { at(k, i, a); P.push(a.x, a.y, a.z); N.push(0, up, 0); U.push(poly[i][0] * 0.5 + 0.5, poly[i][1] * 0.5 + 0.5); } at(k, 0, a); at(k, 1, b); at(k, 2, c); v.subVectors(b, a).cross(u.subVectors(c, a)); for (let i = 1; i < n - 1; i++) if (v.y * up > 0) I.push(q, q + i, q + i + 1); else I.push(q, q + i + 1, q + i); }
  return geo(P, N, U, I);
}
/** strokes drawn with a broad nib, facing +Z: [x0, y0, x1, y1] */
function glyph(s: readonly (readonly [number, number, number, number])[], w: number): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = []; s.forEach(([x0, y0, x1, y1], k) => { let dx = x1 - x0, dy = y1 - y0; const l = Math.hypot(dx, dy); dx *= w / l / 2; dy *= w / l / 2; const q = P.length / 3; for (const [x, y] of [[x0 - dx + dy, y0 - dy - dx], [x1 + dx + dy, y1 + dy - dx], [x1 + dx - dy, y1 + dy + dx], [x0 - dx - dy, y0 - dy + dx]]) { P.push(x, y, k * 0.0003); N.push(0, 0, 1); U.push(0, 0); } I.push(q, q + 1, q + 2, q, q + 2, q + 3); }); return geo(P, N, U, I);
}
/** thurisaz, the giant and the thorn; sowilo, the sun and the stroke of light. 1 tall */
const THORN = [[-0.20, -0.5, -0.20, 0.5], [-0.20, 0.30, 0.24, 0.04], [0.24, 0.04, -0.20, -0.20]] as const, SUN = [[0.18, 0.5, -0.20, 0.14], [-0.20, 0.14, 0.20, -0.12], [0.20, -0.12, -0.18, -0.5]] as const;
const flatten = (s: readonly (readonly [number, number, number, number])[], k: number): [number, number, number, number][] => s.map((q) => q.map((x) => x * k) as [number, number, number, number]);
/** a stroke of lightning, 1 tall, point down */
const BOLT: [number, number][] = [[0.06, 0.50], [-0.26, -0.06], [-0.03, -0.06], [-0.12, -0.50], [0.26, 0.10], [0.03, 0.10], [0.24, 0.50]];

// ------------------------------------------------------------------------------------------------ the Sledge
/** Everything that is hammer. `oz` moves it along its shaft; `bare` leaves out the ribbon */
function sledge(b: FigureBuilder, bone: string, oz = 0): void {
  const B = { bone, ao: '' }, at = (x: number, y: number, z: number): P3 => [x, y, z + oz];
  if (LOD.k > 2) { b.add(facet(OCT, [[-HL, 0.096], [-0.17, 0.114], [-0.04, 0.080], [0.04, 0.080], [0.17, 0.114], [HL, 0.096]]), { ...B, at: at(0, 0, HZ), mat: M.steel, color: PAL.ironD }); b.add(rod(0.026, 0.026, BUTT - 0.02, HZ, 4, 0).rotateX(PI / 2), { ...B, at: at(0, 0, 0), mat: M.darkwood, color: PAL.hideD }); return; }
  for (const s of [1, -1]) {
    b.add(facet(OCT, [[s * 0.050, 0.076], [s * 0.070, 0.092], [s * 0.158, 0.099]]), { ...B, at: at(0, 0, HZ), mat: M.steel, color: PAL.ironD });
    b.add(facet(OCT, [[s * 0.148, 0.108], [s * 0.154, 0.116], [s * 0.174, 0.116]]), { ...B, at: at(0, 0, HZ), mat: M.brass, color: PAL.metal });
    b.add(facet(OCT, [[s * 0.170, 0.108], [s * 0.204, 0.110], [s * HL, 0.088]]), { ...B, at: at(0, 0, HZ), mat: M.steel, color: PAL.iron });
    b.add(facet(OCT, [[s * 0.036, 0.048], [s * 0.044, 0.070], [s * 0.054, 0.084]], false), { ...B, at: at(0, 0, HZ), mat: M.brass, color: PAL.metal, fine: true });
    // runes cut into both flat sides and the crown, alight from inside
    for (const x of [1, -1]) b.add(glyph(flatten(s > 0 ? SUN : THORN, 0.082), 0.0165).rotateZ(PI / 2).rotateY(x * PI / 2), { ...B, at: at(x * 0.0985, s * 0.108, HZ), mat: M.glow, color: PAL.spark, glow: 0.9, fine: true });
    b.add(glyph(flatten(s > 0 ? THORN : SUN, 0.082), 0.0165).rotateZ(s > 0 ? PI : 0), { ...B, at: at(0, s * 0.108, HZ + 0.0985), mat: M.glow, color: PAL.spark, glow: 0.9, fine: true });
  }
  // the storm in the middle, held by four ribs
  b.add(facet(OCT.filter((_, i) => i % 2 === 0), [[-0.062, 0.020], [-0.034, 0.064], [0, 0.076], [0.034, 0.064], [0.062, 0.020]]), { ...B, at: at(0, 0, HZ), mat: M.glow, color: (p) => (abs(p.y) < 0.02 ? '#fffdf0' : abs(p.y) < 0.05 ? '#ffe23e' : '#ffb400'), glow: 1.1 });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(tube([[x * 0.052, -0.056, z * 0.052], [x * 0.067, 0, z * 0.067], [x * 0.052, 0.056, z * 0.052]], 0.0095, 4, 2), { ...B, at: at(0, 0, HZ), mat: M.brass, color: PAL.metal, fine: true });
  // shaft: dark wood in a sleeve of hide, iron where it takes the blows
  b.add(rod(0.0200, 0.0210, BUTT, HZ - 0.03, 7, 0).rotateX(PI / 2), { ...B, at: at(0, 0, 0), mat: M.darkwood, color: '#6a3f2a' });
  b.add(lathe([[0.020, HZ - 0.145], [0.036, HZ - 0.138, 0.004], [0.032, HZ - 0.098, 0], [0.052, HZ - 0.080, 0], [0.050, HZ - 0.060, 0]], 8).rotateX(PI / 2), { ...B, at: at(0, 0, 0), mat: M.brass, color: PAL.metal });
  b.add(rod(0.0265, 0.0265, -0.205, 0.060, 8, 0.004).rotateX(PI / 2), { ...B, at: at(0, 0, 0), mat: M.thread, color: PAL.hide, along: 9 });
  b.add(facet(OCT, [[0.090, 0.050], [0.118, 0.042], [0.132, 0.020]]).rotateX(PI / 2), { ...B, at: at(0, 0, HZ), mat: M.brass, color: PAL.metal });
  b.add(lathe([[0.020, BUTT - 0.004], [0.034, BUTT + 0.002, 0.004], [0.034, BUTT + 0.034, 0.004], [0.022, BUTT + 0.040]], 8).rotateX(PI / 2), { ...B, at: at(0, 0, 0), mat: M.brass, color: PAL.metal }); b.add(ball(0.027, 5), { ...B, at: at(0, 0, BUTT - 0.006), mat: M.steel, color: PAL.ironD });
}
/** The hammer on its own, e.g. the one in flight: one draw call in the material of the figures. Turn it end over end about X. */
export function makeSledge(color: THREE.ColorRepresentation = '#ffffff'): { object: THREE.InstancedMesh; /** 1 = as in her hand; more right after a hit */ glow(v: number): void; /** 0..1: how much of it is pure light (the great one) */ light(v: number): void; dispose(): void } {
  const rig = new Rig([{ name: 'fig', at: [0, 0, 0] }]), b = new FigureBuilder(rig); sledge(b, 'fig', -HZ + 0.05); const bt = new BoneTexture(1, 1); bt.put(rig, 0); const u = figUniforms(bt), mat = figureMaterial(u), g = b.build({ ao: false }), m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = true; m.frustumCulled = false; m.customDepthMaterial = figureDepth(mat); m.name = 'sledge'; u.uPlayer.value.set(color); u.uFx.value.z = 1.5;
  return { object: m, glow: (v) => { u.uFx.value.z = v; }, light: (v) => { u.uFx.value.x = v; }, dispose: () => { g.dispose(); mat.dispose(); bt.tex.dispose(); (m.customDepthMaterial as THREE.Material).dispose(); m.dispose(); } };
}

// ------------------------------------------------------------------------------------------------ her
const V3 = THREE.Vector3, L = (p: P3): P3 => [p[0], p[1] + D.neckY, p[2]];
const TOR: Ring[] = [{ y: 0.515, w: 0.122, f: 0.108 }, { y: 0.580, w: 0.106, f: 0.094 }, { y: 0.650, w: 0.118, f: 0.104, b: 0.100 }, { y: 0.735, w: 0.150, f: 0.142, b: 0.116 }, { y: 0.800, w: 0.160, f: 0.122, b: 0.114 }, { y: 0.845, w: 0.126, f: 0.088, b: 0.088 }, { y: 0.878, w: 0.066, f: 0.064 }];
/** a point on her body at height y, a = 0 in front, + toward her left */
function torso(y: number, a: number, off: number, o: THREE.Vector3): THREE.Vector3 {
  let i = 0; while (i < TOR.length - 2 && TOR[i + 1].y < y) i++; const A = TOR[i], B = TOR[i + 1], t = clamp01((y - A.y) / (B.y - A.y)), c = cos(a), dz = c > 0 ? lerp(A.f ?? A.w, B.f ?? B.w, t) : lerp(A.b ?? A.f ?? A.w, B.b ?? B.f ?? B.w, t); return o.set(sin(a) * (lerp(A.w, B.w, t) + off), y, c * (dz + off));
}
/** the apron below the belt: x −1..1 round her, v 0 (belt) … 1 (hem) */
const APW = 1.08;
function apron(x: number, v: number, off: number, o: THREE.Vector3): THREE.Vector3 { const a = x * APW, l = 0.350 - 0.055 * x * x, k = pow(v, 0.85); return o.set(sin(a) * (lerp(0.126, 0.236, k) + off), 0.592 - v * l, cos(a) * (lerp(0.116, 0.212, k) + off)); }
/** the strip along three edges of a sheet over (x, v): s = 0..1 along it, u = 0 edge, 1 inside */
const edge = (u: number, s: number, dx: number, dy: number): [number, number] => { const q = s * 3, k = min(2, Math.floor(q)), t = q - k, X = 1 - dx * u, Y = 1 - dy * u; return k === 0 ? [-X, t * Y] : k === 1 ? [(-1 + 2 * t) * X, Y] : [X, (1 - t) * Y]; };
const BRAID: P3[] = [[0.150, 0.195, -0.170], [0.246, 0.118, -0.070], [0.262, 0.040, 0.075], [0.204, -0.070, 0.212], [0.152, -0.200, 0.268], [0.126, -0.335, 0.284], [0.118, -0.470, 0.272]];
/** the cloth in her colour: wound round the hips, open in front over the left thigh, longest behind the left hip. u 0 (front edge) … 1 (right of the spine), v 0 (belt) … 1 (hem) */
function wrap(u: number, v: number, o: THREE.Vector3): THREE.Vector3 { const a = lerp(lerp(-0.20, 0.36, v), lerp(3.72, 3.52, v), u), k = pow(v, 0.80), c = cos(a), w = 1 + 0.055 * v * cos(u * TAU * 3 + 0.6), l = 0.275 + 0.135 * sin(PI * pow(clamp01(u), 0.72)); return o.set(sin(a) * lerp(0.150, 0.306, k) * w, 0.600 - v * l, c * (c > 0 ? lerp(0.140, 0.282, k) : lerp(0.140, 0.292, k)) * w); }
const fall = (u: number): P3[] => [0.02, 0.34, 0.67, 1].map((v): P3 => { const p = wrap(u, v, new V3()); return [p.x, p.y, p.z]; });
const RIB: P3[] = [[0, 1, BUTT - 0.015], [0.004, 0.985, BUTT - 0.125], [0.010, 0.960, BUTT - 0.235], [0.016, 0.930, BUTT - 0.340]];
const CHAINS: ChainDef[] = [
  { name: 'braid', parent: 'head', pts: BRAID.map(L), hz: 1.6, damp: 0.26, lag: 0.024, max: 1.15, hang: 0.34, soft: 0.93 },
  { name: 'tufF', parent: 'crest', pts: [L([0.030, 0.470, 0.150]), L([-0.110, 0.620, 0.140]), L([-0.310, 0.640, -0.010])], hz: 3.0, damp: 0.20, lag: 0.016, max: 0.50 },
  { name: 'tufB', parent: 'crest', pts: [L([0.040, 0.450, -0.070]), L([-0.110, 0.560, -0.190]), L([-0.310, 0.500, -0.340])], hz: 2.6, damp: 0.20, lag: 0.020, max: 0.60 },
  ...[1, -1].map((s): ChainDef => ({ name: s > 0 ? 'sideL' : 'sideR', parent: 'head', pts: [L([s * 0.246, 0.290, 0.085]), L([s * 0.256, 0.165, 0.085]), L([s * 0.285, 0.050, 0.060])], hz: 2.5, damp: 0.22, lag: 0.022, max: 0.60, hang: 0.12 })),
  ...[0.36, 0.78].map((u, i): ChainDef => ({ name: i ? 'capB' : 'capL', parent: 'hips', pts: fall(u), hz: i ? 1.45 : 1.65, damp: 0.32, lag: i ? 0.060 : 0.044, max: 1.10, hang: 0.30, wave: 0.034, soft: 0.90 })),
  { name: 'apr', parent: 'hips', pts: [[0, 0.580, 0.120], [0, 0.420, 0.170], [0, 0.250, 0.190]], hz: 1.9, damp: 0.42, lag: 0.030, max: 0.60, hang: 0.25 },
  { name: 'rib', parent: 'bow', pts: RIB, hz: 1.7, damp: 0.20, lag: 0.060, max: 1.9, hang: 0.72, wave: 0.060, soft: 0.88 },
];
/** hair: dark straw where it grows, nearly white where the sparks leave it, and no step in between */
const HC = [PAL.hairD, PAL.hair, PAL.hairL].map((c) => new THREE.Color(c)), hc = new THREE.Color();
const straw = (_p: THREE.Vector3 | null, _u: number, v: number): THREE.Color => hc.copy(HC[0]).lerp(HC[1], smooth(0.02, 0.46, v)).lerp(HC[2], 0.85 * smooth(0.50, 1, v));
/** a stroke of light on a lock: lies on its outer side from v0 to v1, `x` across it, tapered at both ends. The same curve and the same width as `lock` */
function glint(pts: P3[], from: P3, w: number, th: number, root: number, belly: number, v0: number, v1: number, x = 0.18, k = 0.17): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'centripetal'), C = new V3(), T = new V3(), O = new V3(), S = new V3();
  return sheet((u, q, o) => { const v = lerp(v0, v1, clamp01(q)), g = w * (v < belly ? root + (1 - root) * sin((v / belly) * PI * 0.5) : pow(max(0, 1 - pow((v - belly) / (1 - belly), 1.7)), 0.85)), a = x + 0.10 * sin(PI * q) + (u - 0.5) * 2 * k * pow(sin(PI * clamp01(0.03 + 0.94 * q)), 0.7); c.getPoint(v, C); c.getTangent(v, T); O.set(C.x - from[0], C.y - from[1], C.z - from[2]).addScaledVector(T, -T.dot(O.set(C.x - from[0], C.y - from[1], C.z - from[2]))).normalize(); S.crossVectors(T, O).normalize(); o.copy(C).addScaledVector(S, a * g).addScaledVector(O, sin(Math.acos(clamp01(abs(a)))) * g * th + 0.0045); }, 1, 5, { thick: 0.0004, single: true, flip: true });
}
const dull = (_p: THREE.Vector3, u: number): [number, number] => [u, -1];

const gl = new THREE.Color(), gl2 = new THREE.Color();
function build(b: FigureBuilder, d: Dims): void {
  const G = PAL.metal; const low = LOD.k > 2; const seen = Object.assign(Object.create(b) as FigureBuilder, { add: (g: THREE.BufferGeometry, o: PartOpts) => b.add(g, o.mat === M.face ? { ...o, keep: (p: THREE.Vector3) => p.y < 0.45 && (p.z > -0.075 || p.y < 0.13) } : o) }); // what the hair covers is left out
  lean(1.2, () => head(seen, d, { skin: SKIN, cheek: 0.225, jaw: 0.062, chin: 0.006, full: 0.69, neck: 0.060, ears: false })); b.both((s) => b.add(ball(0.038, 5, 1.35, 0.55), { bone: 'head', at: [s * 0.228, d.eyeY - 0.035, -0.012], rot: [0, s * -0.5, s * -0.18], mat: M.skin, color: SKIN, ao: '', fine: true }));
  // ---- hair: it stood on end for a week, then the wind took it. One crest, laid over to her right and back; on the left it is pulled flat into the braid
  b.add(loft([{ y: 0.075, w: 0.120, f: 0.02, b: 0.090, z: -0.120 }, { y: 0.100, w: 0.190, f: 0.05, b: 0.150, z: -0.090 }, { y: 0.210, w: 0.250, f: 0.140, b: 0.220, z: -0.036 }, { y: 0.372, w: 0.262, f: 0.236, b: 0.242, z: -0.012 }, { y: 0.450, w: 0.232, f: 0.216, b: 0.220, z: -0.006 }, { y: 0.525, w: 0.146, f: 0.134, b: 0.138, z: -0.004 }, { y: 0.562, w: 0, f: 0, b: 0, z: 0 }], { seg: 11, sub: 1, bot: true }), { bone: 'head', mat: M.hair, color: (p) => straw(null, 0, 0.12 + 0.30 * smooth(0.50, 0.12, p.y)), ao: 'head', aoMul: 0.7, keep: (p) => p.z < 0.085 || p.y > 0.366, uv: (_p, u) => [sin(u * 25.13) * 0.85, -1], along: 0.35 });
  const c0: P3 = [0, d.eyeY + d.neckY + 0.03, -0.01];
  const strand = (pts: P3[], w: number, chain: string, o: { light?: [number, number, number?]; bone?: string; th?: number; root?: number; belly?: number; steps?: number; seg?: number; links?: number; v0?: number } = {}): void => { const B = o.bone ?? 'crest', n = o.links ?? 2; const th = o.th ?? 0.60, root = o.root ?? 0.86, belly = o.belly ?? 0.34, P = pts.map(L), sk = chain ? (v: number): Skin => { const k = link(chain, n, clamp01((v - 0.15) / 0.85)); return [B, B, 0, k[0], k[1], k[2], smooth(0.10, 0.45, v)]; } : null;
    b.add(lock(P, { w, th, root, belly, from: c0, seg: o.seg ?? 6, steps: o.steps ?? 6 }), { bone: B, abs: true, skin: sk ? (_u, v) => sk(v) : undefined, mat: M.hair, color: (p, u, v) => straw(p, u, (o.v0 ?? 0) + v * (1 - (o.v0 ?? 0))), ao: 'head', aoMul: 0.5, uv: dull });
    if (o.light) { const [a, e, x] = o.light; b.add(glint(P, c0, w, th, root, belly, a, e, x), { bone: B, abs: true, skin: sk ? (_u, q) => sk(lerp(a, e, q)) : undefined, mat: M.flat, color: '#fffbe6', ao: '', ink: 0, fine: true }); } };
  // the swell over the brow, and what comes after it: every tip points the way the wind went
  strand([[0.118, 0.430, 0.150], [0.082, 0.560, 0.178], [-0.070, 0.648, 0.118], [-0.270, 0.655, -0.020], [-0.430, 0.690, -0.150]], 0.132, 'tufF', { light: [0.24, 0.66, -0.22], steps: 8 });
  strand([[-0.040, 0.425, 0.182], [-0.110, 0.520, 0.208], [-0.250, 0.560, 0.120], [-0.390, 0.545, -0.010], [-0.500, 0.565, -0.110]], 0.098, 'tufF', { light: [0.26, 0.60, -0.16], steps: 7 });
  strand([[-0.172, 0.375, 0.105], [-0.262, 0.440, 0.105], [-0.368, 0.440, 0.005], [-0.500, 0.420, -0.110]], 0.082, 'tufF', { light: [0.28, 0.60, -0.12] });
  strand([[0.150, 0.440, 0.020], [0.110, 0.580, -0.020], [-0.060, 0.655, -0.120], [-0.250, 0.620, -0.265], [-0.390, 0.625, -0.390]], 0.132, 'tufB', { light: [0.22, 0.60], steps: 7 });
  strand([[0.196, 0.370, -0.060], [0.186, 0.480, -0.150], [0.060, 0.535, -0.270], [-0.120, 0.505, -0.390], [-0.240, 0.500, -0.500]], 0.112, 'tufB', { light: [0.26, 0.58] });
  strand([[-0.110, 0.400, -0.120], [-0.220, 0.475, -0.190], [-0.345, 0.450, -0.280], [-0.475, 0.385, -0.370]], 0.112, 'tufB', { light: [0.28, 0.60] });
  strand([[0.020, 0.330, -0.200], [-0.045, 0.375, -0.300], [-0.155, 0.345, -0.395], [-0.290, 0.290, -0.480]], 0.112, 'tufB', { light: [0.30, 0.60] });
  // flat and tight into the braid
  strand([[0.196, 0.420, 0.110], [0.262, 0.345, 0.020], [0.262, 0.262, -0.090], [0.176, 0.190, -0.190]], 0.082, '', { bone: 'head', th: 0.34, light: [0.20, 0.62, -0.2], steps: 5, v0: 0.25 }); strand([[0.110, 0.420, -0.170], [0.170, 0.335, -0.215], [0.190, 0.250, -0.215], [0.160, 0.175, -0.180]], 0.090, '', { bone: 'head', th: 0.34, steps: 5, v0: 0.25 });
  // fringe under the goggles, one long lock on each side, the nape
  for (const [p, w] of [[[[-0.050, 0.450, 0.195], [-0.072, 0.392, 0.262], [-0.116, 0.338, 0.264], [-0.172, 0.300, 0.230]], 0.048], [[[0.024, 0.450, 0.205], [0.010, 0.392, 0.272], [-0.022, 0.344, 0.284], [-0.064, 0.306, 0.276]], 0.040], [[[0.088, 0.450, 0.190], [0.096, 0.392, 0.254], [0.090, 0.344, 0.264], [0.058, 0.308, 0.268]], 0.040]] as [P3[], number][]) strand(p, w, '', { bone: 'head', th: 0.42, steps: 4, v0: 0.2 });
  for (const s of [1, -1]) strand([[s * 0.180, 0.420, 0.100], [s * 0.246, 0.300, 0.118], [s * 0.254, s > 0 ? 0.190 : 0.165, 0.098], [s * (s > 0 ? 0.276 : 0.310), s > 0 ? 0.100 : 0.030, 0.070]], 0.056, s > 0 ? 'sideL' : 'sideR', { bone: 'head', th: 0.42, belly: 0.4 });
  for (const [p, w] of [[[[-0.105, 0.300, -0.205], [-0.160, 0.190, -0.268], [-0.215, 0.085, -0.290], [-0.310, 0.000, -0.320]], 0.092], [[[0.020, 0.310, -0.232], [-0.010, 0.190, -0.290], [-0.075, 0.070, -0.315], [-0.170, -0.045, -0.365]], 0.096], [[[-0.205, 0.320, -0.090], [-0.262, 0.200, -0.120], [-0.300, 0.090, -0.140], [-0.375, 0.010, -0.180]], 0.078]] as [P3[], number][]) strand(p, w, '', { bone: 'head', th: 0.5, steps: 4 });
  { // the braid: two rows of lobes that fold over each other, an iron ring, and a tuft that crackles
    const c = new THREE.CatmullRomCurve3(BRAID.map((p) => new V3(...L(p)))), n = 8, C = new V3(), T = new V3(), X = new V3(), Z = new V3(), Q = new THREE.Matrix4(), e = new THREE.Euler();
    if (low) b.add(tube(BRAID.map(L), 0.092, 5, 7), { bone: 'braid0', abs: true, mat: M.hair, color: PAL.hair, ao: '', skin: (_u, v) => link('braid', 6, v) });
    else for (let i = 0; i < n; i++) { const t = (i + 0.35) / (n + 0.3), r = lerp(0.092, 0.066, t); c.getPoint(t, C); c.getTangent(t, T); X.set(1, 0, 0.35).addScaledVector(T, -T.dot(X.set(1, 0, 0.35))).normalize(); Z.crossVectors(X, T).normalize(); e.setFromRotationMatrix(Q.makeBasis(X, T.clone().negate(), Z.clone().negate()), 'YXZ');
      for (const s of [1, -1]) { const g = ball(r, 6, 1.22, 0.80); g.rotateZ(s * 0.72); g.translate(s * r * 0.44, s * r * 0.30, 0); b.add(g, { bone: 'braid0', abs: true, at: [C.x, C.y, C.z], rot: [e.x, e.y, e.z], mat: M.hair, color: (p) => straw(null, 0, 0.30 + 0.34 * t + 0.26 * smooth(0.9 * r, -0.6 * r, p.y * s)), ao: 'braid', aoMul: 0.9, uv: (p) => [p.x / r, -1], along: 0.5, skin: () => link('braid', 6, t), fine: i === n - 1 }); } }
    const E = L(BRAID[6]); b.add(lathe([[0.034, -0.034], [0.066, -0.034, 0], [0.072, -0.020, 0], [0.072, 0.020, 0], [0.066, 0.034, 0], [0.034, 0.034]], 8), { bone: 'braid5', abs: true, at: E, mat: M.brass, color: G, ao: '' });
    for (const [x, z, l, w] of [[0, 0.010, 0.200, 0.056], [0.036, -0.010, 0.150, 0.042], [-0.036, 0, 0.160, 0.042]]) b.add(lock([[E[0] + x * 0.4, E[1] - 0.020, E[2] + z], [E[0] + x, E[1] - l * 0.45, E[2] + z * 1.6], [E[0] + x * 1.7, E[1] - l, E[2] + z * 0.6]], { w, th: 0.8, up: [0, 0, 1], seg: 4, steps: 3, root: 0.6, belly: 0.35 }), { bone: 'braid5', abs: true, fine: true, mat: M.hair, color: (p, u, v) => straw(p, u, 0.45 + 0.55 * v), ao: '', uv: dull });
  }
  { // ---- goggles: two lenses of storm glass; the strap stays, the lenses come down when it gets serious
    const g0 = D.neckY, strap = (a: number, o = 0): P3 => [sin(a) * (0.258 + o), 0.402 - 0.020 * (1 - cos(a)) * 0.5, cos(a) * (cos(a) > 0 ? 0.236 + o : 0.254 + o) - 0.006];
    b.add(tube(Array.from({ length: 15 }, (_, i) => { const p = strap((i / 14) * 5.24 + 0.52); return [p[0], p[1] + g0, p[2]] as P3; }), 0.030, 4, 11, 0.34, [0, 0, 1]), { bone: 'head', abs: true, fine: true, mat: M.cloth, color: PAL.hideD, ao: '', skin: (_u, _v, p) => ['head', 'gog', smooth(0.02, 0.16, p.z)] });
    b.both((s) => {
      const at: P3 = [s * 0.090, 0.420 - 0.330, 0.226 + 0.018], rot: P3 = [-0.30, s * 0.30, 0], R = { bone: 'gog', at, rot, ao: '', fine: true };
      b.add(lathe([[0.060, -0.030, 0], [0.080, -0.024, 0], [0.082, 0.012, 0], [0.070, 0.028, 0], [0.056, 0.024, 0]], 9).rotateX(PI / 2), { ...R, mat: M.brass, color: G }); b.add(lathe([[0.060, 0.012], [0.050, 0.026, 0], [0, 0.040]], 9).rotateX(PI / 2), { ...R, mat: M.glass, color: (p) => gl.set('#153a86').lerp(gl2.set(PAL.glass), smooth(0.022, -0.040, p.y)) });
      b.add(plate([[-0.030, 0.010], [0.004, 0.036], [0.018, 0.030], [-0.020, -0.002]], 0.003, 0).translate(0, 0.002, 0.040), { ...R, mat: M.glow, color: '#eafcff', glow: 0.8, fine: true });
      b.add(ball(0.013, 5), { ...R, at: [at[0] + s * 0.070, at[1] + 0.012, at[2] - 0.022], mat: M.steel, color: PAL.ironD, fine: true });
    });
    b.add(tube([[-0.030, 0.097, 0.260], [0, 0.104, 0.268], [0.030, 0.097, 0.260]], 0.013, 4, 2), { bone: 'gog', fine: true, mat: M.brass, color: G, ao: '' });
  }
  // ---- body
  b.add(loft(TOR, { seg: 14, sub: 1 }), { bone: 'chest', abs: true, skin: (_u, _v, p) => ['chest', 'hips', 1 - smooth(0.53, 0.61, p.y)], mat: M.cloth, color: PAL.main, ao: 'body' });
  b.add(loft([{ y: 0.846, w: 0.094, f: 0.084 }, { y: 0.880, w: 0.084, f: 0.082 }, { y: 0.922, w: 0.104, f: 0.104, z: -0.004 }, { y: 0.926, w: 0.072, f: 0.072, z: -0.004 }], { seg: 11, sub: 1 }), { bone: 'chest', abs: true, mat: M.cloth, color: PAL.deep, ao: '', pat: 'hem', pal: 'gold', uv: (_p, u, v) => [u, 1.06 - v] });
  const tuck = folds(6, 0.055), leg = (p: THREE.Vector3): Skin => ['hips', p.x > 0 ? 'legUL' : 'legUR', smooth(0.57, 0.38, p.y) * (p.x > 0 ? 0.62 : 0.86) * clamp01(abs(p.x) / 0.07)];
  b.add(loft([{ y: 0.384, w: 0.194, f: 0.126, b: 0.168 }, { y: 0.480, w: 0.156, f: 0.118, b: 0.140 }, { y: 0.590, w: 0.116, f: 0.104 }], { seg: 14, sub: 1, wall: 0.010, warp: (p, a, v) => { tuck(p, a, v); const k = 1 - 0.17 * (1 - v) * smooth(-0.02, 0.06, p.x - 0.35 * min(0, p.z)); p.x *= p.x < 0 ? 1 + 0.18 * pow(1 - v, 0.5) : k; p.z *= k; } }), { bone: 'hips', abs: true, mat: M.cloth, color: PAL.main, ao: 'body', aoMul: 0.7, skin: (_u, _v, p) => leg(p), pat: 'hem', pal: 'gold' });
  // the smith's apron, in the blue of a storm with a rim of hide: a bib with a stroke of lightning on it, and two flaps to the knees
  const bib = (x: number, v: number, off: number, o: THREE.Vector3): THREE.Vector3 => torso(lerp(0.786, 0.588, v), x * lerp(0.66, 1.04, v), off, o), waist = (_u: number, _v: number, p: THREE.Vector3): Skin => ['chest', 'hips', 1 - smooth(0.53, 0.61, p.y)];
  b.add(sheet((u, v, o) => bib(u * 2 - 1, v, 0.012, o), 6, 3, { thick: 0.014 }), { bone: 'chest', abs: true, mat: M.cloth, color: PAL.storm, ao: '', skin: waist });
  b.add(sheet((u, s, o) => { const [x, v] = edge(u, s, 0.16, 0.14); bib(x, 1 - v, 0.022, o); }, 1, 15, { thick: 0.002, flip: true, single: true }), { bone: 'chest', abs: true, fine: true, mat: M.cloth, color: PAL.hide, ao: '', skin: waist });
  { const o = bib(0, 0.46, 0.036, new V3()); b.add(plate(BOLT.map(([x, y]) => [x * 0.135, y * 0.135]), 0.012, 0.004), { bone: 'chest', abs: true, at: [0, o.y, o.z], rot: [0.36, 0, 0], mat: M.brass, color: '#ffd24a', ao: '', fine: true }); }
  b.both((s) => { const P = ([[0.780, 0.56, 0.018], [0.838, 0.70, 0.016], [0.856, 1.40, 0.020], [0.830, 2.20, 0.014], [0.745, 2.72, 0.012], [0.660, 3.32, 0.012], [0.590, 3.80, 0.014]] as const).map(([y, a, k]): P3 => { const o = torso(y, s * a, k, new V3()); return [o.x, o.y, o.z]; }); b.add(tube(P, 0.0200, 4, 7, 0.34, [0, 0, 1]), { bone: 'chest', abs: true, fine: true, mat: M.cloth, color: PAL.hideD, ao: '' }); });
  // split up the middle as farriers wear it: each half lies over its own thigh, so that she can lift her knees
  b.both((s) => {
    const slit = (v: number): number => 0.012 + 0.085 * smooth(0.14, 1, v), far = s > 0 ? 0.62 : 1, at = (X: number, v: number, off: number, o: THREE.Vector3): THREE.Vector3 => apron(s > 0 ? lerp(slit(v), far, X) : -lerp(far, slit(v), X), v, off, o), leg = s > 0 ? 'legUL' : 'legUR';
    const lap = (_u: number, _v: number, p: THREE.Vector3): Skin => { const v = clamp01((0.592 - p.y) / 0.335), k = link('apr', 2, v); return ['hips', leg, smooth(0.585, 0.43, p.y) * 0.80, k[0], k[1], k[2], 0.16 * v]; };
    b.add(sheet((u, v, o) => at(u, v, 0.012, o), s > 0 ? 3 : 4, 4, { thick: 0.016 }), { bone: 'hips', abs: true, mat: M.cloth, color: PAL.storm, ao: '', skin: lap, fold: -2 });
    const a = s > 0 ? 0.060 : 0.130, c = 0.190 - a; // the rim: narrow along the slit, broad outside and below
    b.add(sheet((u, q, o) => { const g = q * 3, k = min(2, Math.floor(g)), t = g - k, l = a * u, r = 1 - c * u, h = 1 - 0.105 * u; at(k === 0 ? l : k === 1 ? lerp(l, r, t) : r, k === 0 ? t * h : k === 1 ? h : (1 - t) * h, 0.027, o); }, 1, 12, { thick: 0.002, single: true }), { bone: 'hips', abs: true, fine: true, mat: M.cloth, color: PAL.hide, ao: '', skin: lap });
  });
  // her colour: a sash under the smith's belt, and the big cloth that hangs from it round her left side and her back
  const band = (y0: number, y1: number, w: number, o: Partial<PartOpts>): void => { b.add(loft([{ y: y0, w: w - 0.010, f: w - 0.022 }, { y: y0 + 0.004, w, f: w - 0.012 }, { y: y1 - 0.004, w: w - 0.006, f: w - 0.018 }, { y: y1, w: w - 0.016, f: w - 0.028 }], { seg: 11, sub: 1 }), { bone: 'chest', abs: true, skin: () => ['chest', 'hips', 0.6], mat: M.cloth, ao: '', ...o }); };
  band(0.540, 0.650, 0.144, { tint: true }); band(0.566, 0.614, 0.154, { color: PAL.hideD });
  b.add(facet(OCT, [[-0.010, 0.040, 0.034], [0.006, 0.044, 0.038], [0.012, 0.036, 0.030]]).rotateX(PI / 2), { bone: 'chest', abs: true, at: [0, 0.590, 0.146], skin: () => ['chest', 'hips', 0.6], mat: M.brass, color: G, ao: '' }); b.add(ball(0.016, 6, 1, 0.5), { bone: 'chest', abs: true, at: [0, 0.590, 0.160], skin: () => ['chest', 'hips', 0.6], mat: M.steel, color: PAL.ironD, ao: '', fine: true });
  b.add(sheet((u, v, o) => wrap(u, v, o), 12, 4, { thick: 0.014 }), { bone: 'hips', abs: true, mat: M.cloth, tint: true, ao: '', pat: 'trim', pal: 'navy', uv: (_p, u, v) => [u, 1 - v], skin: (u, v, p): Skin => { const A = link('capL', 3, v), B = link('capB', 3, v); return u < 0.46 ? ['hips', 'legUL', smooth(0.585, 0.43, p.y) * 0.80, A[0], A[1], A[2], smooth(0.10, 0.46, u) * 0.94] : [A[0], A[1], A[2], B[0], B[1], B[2], smooth(0.46, 0.76, u)]; } });
  // ---- arms: bare and strong, in gloves that could hold a falling star
  b.both((s, t) => {
    if (s > 0) limb(b, d, 'arm', s, [[-0.07, 0.044], [0.03, 0.070], [0.20, 0.064], [0.46, 0.046], [0.60, 0.050], [0.92, 0.036]], { mat: M.skin, color: SKIN, ao: '', seg: 8 });
    else { limb(b, d, 'arm', s, [[0.50, 0.040], [0.64, 0.050], [0.92, 0.036]], { mat: M.skin, color: SKIN, ao: '', seg: 7 }); limb(b, d, 'arm', s, [[-0.07, 0.050], [0.04, 0.078], [0.24, 0.072], [0.46, 0.060], [0.585, 0.078], [0.625, 0.074]], { mat: M.cloth, color: PAL.main, ao: '', seg: 9, pat: 'hem', pal: 'brown', uv: (_p: THREE.Vector3, u: number, v: number): [number, number] => [u, v * 1.5] }); } // one sleeve, on the side that wears iron
    const A = 'armL' + t; b.add(loft([{ y: -0.172, w: 0.046 }, { y: -0.145, w: 0.052 }, { y: -0.088, w: 0.066 }, { y: -0.055, w: 0.082 }], { seg: 10, sub: 1, wall: 0.010 }), { bone: A, mat: M.leather, color: PAL.hide, ao: '' });
    b.add(loft([{ y: -0.080, w: 0.070 }, { y: -0.074, w: 0.085 }, { y: -0.052, w: 0.090 }, { y: -0.046, w: 0.078 }], { seg: 10, sub: 1 }), { bone: A, mat: M.leather, color: '#a86a3e', ao: '' }); lean(1.25, () => hand(b, s, 1.42, PAL.hide, M.leather));
    if (s < 0) for (let i = 0; i < 2; i++) b.add(new THREE.TorusGeometry(0.0560 + i * 0.0050, 0.0095, 3, 9).rotateX(PI / 2), { bone: A, at: [0, -0.138 + i * 0.024, 0], rot: [0.10, 0, 0.06], mat: M.brass, color: '#f08a4a', ao: '', fine: true }); // copper wire
    b.add(facet(OCT, [[0, 0.026], [0.008, 0.022]]).rotateZ(s * -PI / 2), { bone: 'hand' + t, at: [s * 0.034, 0.004, 0], mat: M.brass, color: G, ao: '', fine: true });
  });
  { // the fern that the lightning left on her: from the glove up the left arm
    const len = d.armU + d.armL, r = (q: number): number => lerp(0.070, 0.051, smooth(0.05, 0.45, q)), vein = (p: [number, number][], w: number): void => { const c = p.map(([q, a]) => new V3(d.shoulderW + sin(a) * (r(q) + 0.0035), d.shoulderY - q * len, cos(a) * (r(q) + 0.0035))), C = new THREE.CatmullRomCurve3(c), T = new V3(), O = new V3(); b.add(sheet((u, v, o) => { C.getPoint(v, o); C.getTangent(v, T); O.set(o.x - d.shoulderW, 0, o.z).normalize(); T.cross(O).normalize(); o.addScaledVector(T, (u - 0.5) * w * (1 - v * 0.8)); }, 1, p.length + 1, { thick: 0.002, single: true }), { bone: 'armUL', abs: true, mat: M.glow, color: '#ffeb9a', glow: 0.55, ao: '', fine: true, skin: (_u, _v, o) => ['armUL', 'armLL', smooth(d.armU - 0.05, d.armU + 0.05, d.shoulderY - o.y)] }); };
    vein([[0.60, 0.9], [0.48, 1.15], [0.36, 0.95], [0.24, 1.20], [0.12, 1.0], [0.01, 1.25]], 0.0125); vein([[0.44, 1.1], [0.38, 1.45], [0.32, 1.60]], 0.0085); vein([[0.32, 1.02], [0.26, 0.62], [0.19, 0.42]], 0.0085); vein([[0.20, 1.12], [0.14, 1.52], [0.07, 1.70]], 0.0080); vein([[0.13, 1.0], [0.07, 0.66], [0.02, 0.52]], 0.0075); vein([[0.52, 1.05], [0.47, 0.66], [0.41, 0.50]], 0.0070);
  }
  { // iron over the shoulder that throws
    const P = { bone: 'pad', rot: [0, 0, 0.34] as P3, ao: '', at: [-0.024, 0.004, 0] as P3 }; b.add(loft([{ y: -0.092, w: 0.098, f: 0.092 }, { y: -0.060, w: 0.104, f: 0.097 }, { y: -0.020, w: 0.096, f: 0.090 }], { seg: 9, sub: 1, bot: true }), { ...P, mat: M.steel, color: PAL.ironD }); b.add(loft([{ y: -0.030, w: 0.112, f: 0.105 }, { y: 0.020, w: 0.102, f: 0.096 }, { y: 0.058, w: 0.064, f: 0.062 }, { y: 0.076, w: 0, f: 0, b: 0 }], { seg: 9, sub: 1 }), { ...P, mat: M.steel, color: PAL.iron });
    for (const [y, r] of [[-0.094, 0.103], [-0.034, 0.117]]) b.add(loft([{ y: y - 0.004, w: r - 0.012 }, { y, w: r, f: r * 0.94 }, { y: y + 0.018, w: r, f: r * 0.94 }, { y: y + 0.023, w: r - 0.012 }], { seg: 9, sub: 1 }), { ...P, fine: true, mat: M.brass, color: G });
    // her mark, bent over the dome: every corner is put on the iron, turned a little towards the front so that it can be read from there too
    const mark = plate(BOLT.map(([x, y]) => [x * 0.092, y * 0.092]), 0.009, 0.003), V = mark.attributes.position, dome = [[0.114, -0.036], [0.112, -0.010], [0.104, 0.018], [0.088, 0.041], [0.060, 0.062]] as const;
    for (let i = 0; i < V.count; i++) { const q = clamp01(0.5 + V.getY(i) / 0.118) * 3.999, k = Math.floor(q), A = dome[k], B = dome[k + 1], ny = A[0] - B[0], nx = B[1] - A[1], l = Math.hypot(nx, ny), out = 0.006 + V.getZ(i), w = lerp(A[0], B[0], q - k) + (nx / l) * out, az = 0.62 - V.getX(i) / 0.098; V.setXYZ(i, -cos(az) * w, lerp(A[1], B[1], q - k) + (ny / l) * out, sin(az) * w * 0.94); }
    mark.computeVertexNormals(); b.add(mark, { ...P, mat: M.glow, color: PAL.spark, glow: 0.75, ao: '', fine: true });
  }
  // ---- legs
  b.both((s, _t) => { limb(b, d, 'leg', s, [[-0.06, 0.040], [0.16, 0.058], [0.44, 0.074], [0.72, 0.052]], { mat: M.cloth, color: PAL.deep, ao: '', seg: 8 }); lean(1.5, () => boot(b, d, s, { color: PAL.hideD, shaft: 0.164, w: 0.060, len: 0.168, ankle: 0.053, top: 0.066, heel: 0.026, toe: 0.006, point: 0.08, crease: 0.8, soleColor: '#2c2030' })); b.add(loft([{ y: 0.083, w: 0.057, f: 0.039, b: 0.029 }, { y: 0.086, w: 0.0665, f: 0.040, b: 0.0385 }, { y: 0.123, w: 0.0665, f: 0.040, b: 0.0335 }, { y: 0.160, w: 0.0430, f: 0.040, b: 0.0175 }, { y: 0.176, w: 0, f: 0, b: 0 }], { seg: 8, sub: 1 }).rotateX(PI / 2), { bone: 'foot' + _t, at: [0, -d.ankleY + 0.0505, 0], mat: M.steel, color: '#343c60', ao: '', fine: true, pat: 'hem', pal: 'steel', uv: (_p, u, v) => [u, v * 0.55] }); b.add(loft([{ y: 0.120, w: 0.071 }, { y: 0.124, w: 0.086 }, { y: 0.166, w: 0.082 }, { y: 0.174, w: 0.066 }], { seg: 9, sub: 1 }), { bone: 'legL' + _t, at: [0, -d.legL, 0], mat: M.leather, color: PAL.hide, ao: '' }); });
  // ---- what she carries
  sledge(b, 'bow'); ribbon(b, 'rib', 3, RIB, (t) => 0.018 + 0.016 * t, { mat: M.cloth, tint: true, ao: '', nv: 5, thick: 0.008, cut: 0.22 });
  { // the lightning rod, a small one: it is only on loan
    const R = { bone: 'rod', ao: '', fine: true }; b.add(rod(0.008, 0.016, -0.50, 0.50, 6, 0), { ...R, mat: M.steel, color: PAL.ironD }); b.add(rod(0.0005, 0.016, -0.60, -0.50, 6, 0), { ...R, mat: M.steel, color: PAL.iron }); for (const [y, r] of [[0.26, 0.052], [0.34, 0.040], [0.42, 0.029]]) b.add(new THREE.TorusGeometry(r, 0.011, 3, 6).rotateX(PI / 2), { ...R, at: [0, y, 0], mat: M.brass, color: '#f08a4a' });
    b.add(ball(0.030, 5), { ...R, at: [0, 0.52, 0], mat: M.glow, color: PAL.hot, glow: 1.1 }); b.add(rod(0.012, 0.012, -0.085, 0.085, 5, 0).rotateZ(PI / 2), { ...R, at: [0, -0.36, 0], mat: M.brass, color: G });
  }
  // ---- light that is drawn, not blurred: one crescent for the swing, strokes of lightning, a star for the blow
  b.add(sheet((u, v, o) => { const a = v * 2.3 - 0.06, r = u > 0.5 ? 1 : 0.9 + 0.1 * v; o.set(0, sin(a) * r, cos(a) * r); }, 1, 12, { thick: 0.0005 }), { bone: 'smI', mat: M.glow, color: (_p, u) => (u > 0.5 ? PAL.hot : PAL.spark), glow: 1, ao: '', fine: true, skin: (u, v) => ['smI', 'smO', u > 0.5 ? 1 : max(pow(max(0, 1 - v / 0.22), 1.8), pow(max(0, v - 0.16) / 0.84, 1.3))] });
  for (let k = 0; k < 4; k++) { const Z = [0, 0.055, -0.030, 0.045, -0.050, 0.020, 0], n = Z.length - 1, g = (turn: number): THREE.BufferGeometry => sheet((u, v, o) => { const q = v * n, i = min(n - 1, Math.floor(q)), y = lerp(Z[i], Z[i + 1], q - i) * (k % 2 ? -1 : 1), w = 0.017 * sin(PI * (0.10 + 0.84 * v)) + 0.001; o.set((v - 0.5) * 0.36, y + (u - 0.5) * 2 * w, 0); }, 1, n, { thick: 0.0005 }).rotateX(turn); for (const a of k < 2 ? [0, PI / 2] : [0.8]) b.add(g(a), { bone: 'arc' + k, mat: M.glow, color: k % 2 ? PAL.hot : PAL.spark, glow: 1.1, ao: '', fine: true }); }
  for (let k = 0; k < 3; k++) for (const a of [0, PI / 2]) b.add(sheet((u, v, o) => { const w = 0.034 * pow(sin(PI * pow(0.02 + 0.97 * v, 0.55)), 0.8); o.set((u - 0.5) * 2 * w, 0, -v); }, 1, 4, { thick: 0.0005 }).rotateZ(a), { bone: 'spd' + k, mat: M.glow, color: (_p, _u, v) => (v < 0.35 ? PAL.hot : PAL.spark), glow: 1, ao: '', fine: true });
  { const fan = (z: number, k: number): THREE.BufferGeometry => { const P: number[] = [0, 0, z], N = [0, 0, 1], U = [0, 0], I: number[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = k * (i % 2 ? 0.13 : i % 4 ? 0.28 : 0.58); P.push(sin(a) * r, cos(a) * r, z); N.push(0, 0, 1); U.push(1, 0); I.push(0, 1 + ((i + 1) % 12), 1 + i); } for (let i = 0, n = I.length; i < n; i += 3) I.push(I[i], I[i + 2], I[i + 1]); return geo(P, N, U, I); };
    for (const r of [[0, 0, 0], [PI / 2, 0, 0.4]] as P3[]) { b.add(fan(0, 1), { bone: 'star', rot: r, mat: M.glow, color: PAL.spark, glow: 1, ao: '', fine: true }); b.add(fan(0.004, 0.56), { bone: 'star', rot: r, mat: M.glow, color: PAL.hot, glow: 1.3, ao: '', fine: true }); } }
  lean(1.4, () => props(b, d));
}

// ------------------------------------------------------------------------------------------------ how she moves
type Num = { [K in keyof Pose]: Pose[K] extends number ? K : never }[keyof Pose];
type Ch = Partial<Record<Num, number>>;
/** hips and feet are added to where she stands; everything else is where it says; these turn with the target */
const ADD = new Set<Num>(['hx', 'hy', 'hz', 'hp', 'hyw', 'hr', 'lift', 'flx', 'fly', 'flz', 'flp', 'flw', 'frx', 'fry', 'frz', 'frp', 'frw']), AIM = new Set<Num>(['uy', 'cy', 'ny']);
/** key poses in a table: each row names only what changes; the easing belongs to the way there */
function clip(...rows: [t: number, e: keyof typeof ease, c: Ch][]): (p: Pose, t: number, ar?: number) => void {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r[2]) as Num[]))], T = keys.map((k) => track(...rows.filter((r) => r[2][k] !== undefined).map((r): [number, number, keyof typeof ease] => [r[0], r[2][k]!, r[1]])));
  return (p, t, ar = 0) => { for (let i = 0; i < keys.length; i++) { const k = keys[i], v = T[i](t); if (ADD.has(k)) p[k] += v; else p[k] = AIM.has(k) ? v + ar : v; } };
}
const sh = new V3(), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), mm = new THREE.Matrix4();
/** between her shoulders, from the pose (figure space); hands and hammer are given from here */
function shoulders(p: Pose, f: HeroFigure): THREE.Vector3 { const a = D.waistY - D.hipY, l = D.shoulderY - D.waistY, y = l * cos(p.cr) * cos(p.cp), z = l * cos(p.cr) * sin(p.cp), x = -l * sin(p.cr), c = cos(p.cy), s = sin(p.cy); return sh.set(p.hx - a * sin(p.hr) + x * c + z * s, D.hipY + (f.grow.leg - 1) * (D.legU + D.legL) + p.hy + a * cos(p.hp) + y, p.hz + a * sin(p.hp) - x * s + z * c); }
type Where = 'b' | 'l' | 'r';
/** put the grip, the left or the right hand on a point of figure space, `w` of the way */
function put(p: Pose, f: HeroFigure, who: Where, x: number, y: number, z: number, w = 1): void { const s = shoulders(p, f), A = (D.armU + D.armL) * f.grow.arm, c = cos(p.uy), n = sin(p.uy); x = (x - s.x) / A; y = (y - s.y) / A; z = (z - s.z) / A; const X = x * c - z * n, Z = x * n + z * c, k = who + 'x' as Num, l = who + 'y' as Num, m = who + 'z' as Num; p[k] = lerp(p[k], X, w); p[l] = lerp(p[l], y, w); p[m] = lerp(p[m], Z, w); }
/** the hammer over her right shoulder, rolled so that the long side of its head is seen from in front; the left fist on her hip */
const SH = { bx: -0.60, by: -0.54, bz: 0.46, bp: -2.42, bw: 0.42, br: 1.02 };
function shoulder(p: Pose): void { p.rn = 1; p.lb = 0; p.bx = SH.bx; p.by = SH.by; p.bz = SH.bz; p.bp = SH.bp; p.bw = SH.bw; p.br = SH.br; p.er = 0.10; p.lx = 0.56; p.ly = -0.76; p.lz = 0.06; p.el = 0.62; p.gl = 0.75; p.wl = 0.5; }
/** the hammer across her back, both hands free */
function slung(p: Pose, f: HeroFigure, w = 1): void { if (w <= 0) return; p.rn *= 1 - w; p.lb *= 1 - w; const c = p.cy, x = 0.13, z = -0.255, y = 0.56 + p.hy; put(p, f, 'b', p.hx + x * cos(c) + z * sin(c), y, p.hz - x * sin(c) + z * cos(c), w); p.bp = lerp(p.bp, -1.16 - 0.1 * p.cp, w); p.bw = lerp(p.bw, -PI / 2 + c - p.uy, w); p.br = lerp(p.br, 0, w); }
/** the hammer stands on its head at x, z */
function planted(p: Pose, f: HeroFigure, x: number, z: number, w = 1): void { put(p, f, 'b', x, HZ + HW + 0.005, z, w); p.bp = lerp(p.bp, PI / 2, w); p.bw = lerp(p.bw, -p.uy, w); p.br = lerp(p.br, PI / 2, w); }
const BUTT_Y = HZ + HW - BUTT + 0.035;
/** is the hammer somewhere else? */
const away = (f: HeroFigure): boolean => (f.st.away !== undefined ? f.st.away > 0.5 : (f.st.out ?? 0) > 0);
/** both arms without anything in them */
function bare(p: Pose, run: number): void { p.rn = p.lb = 0; const tw = run ? cos(p.g0 * TAU) : 0; p.er = 0.2; if (run) { p.rx = -0.44; p.ry = -0.56 + abs(tw) * 0.10; p.rz = 0.06 + tw * 0.62; p.gr = 0.5; } else { p.rx = -0.56; p.ry = -0.76; p.rz = 0.10; p.gr = 0.1; } p.bx = -0.5; p.by = -0.56; p.bz = 0.46; p.bp = -2.42; p.bw = 0.5; }

/** where the hammer stands when she stands: at her right side, its long side toward whoever looks at her */
const AT = { x: -0.515, z: 0.085, turn: 0.24 };
/** Weight on the left leg, the hip out, the hammer on its head beside her and a hand on the end of the shaft. Now and then she tosses it, or takes it in front of her and rubs her gloves until they spark */
const stood = new Pose(), ARMS = ['bx', 'by', 'bz', 'bp', 'bw', 'br', 'rx', 'ry', 'rz', 'rn', 'gr', 'wr', 'er', 'lx', 'ly', 'lz', 'lb', 'gl', 'wl', 'el', 'np', 'ny'] as const;
function idle(p: Pose, t: number, f: HeroFigure): void {
  const s = f.st, br = sin(f.t * 1.9); shoulder(p); f.want = t > 0.5 ? 'happy' : null;
  p.cy += 0.12; p.uy = p.cy - 0.06; p.np -= 0.05; p.ly += br * 0.012;
  if (away(f)) { bare(p, 0); p.ry = -0.66; p.lx = 0.60; p.ly = -0.70; return; }
  const T = t % 17, io = (a: number, b: number): number => smooth(a, a + 0.35, T) * (1 - smooth(b - 0.35, b, T)), first = t < 17, set = first ? smooth(0.20, 0.56, T) : 1, L = io(8.2, 14.4), w = io(3.6, 5.9);
  const X = lerp(AT.x, 0, L), Z = lerp(AT.z, 0.30, L), hop = 0.16 * L * (1 - L), grip = max(first ? 1 - smooth(0.62, 0.86, T) : 0, smooth(3.25, 3.5, T) * (1 - smooth(6.0, 6.3, T)));
  f.rest = 1 - L; p.hz -= 0.075 * L; p.cp += 0.24 * L; p.hp += 0.05 * L; p.cr = lerp(p.cr, -0.06, L); p.cy *= 1 - L; p.uy *= 1 - L; p.hr *= 1 - L; p.hx *= 1 - L; p.frx += 0.14 * L; p.frz -= 0.05 * L; p.frp += 0.55 * L; p.fry += 0.005 * L; p.frw = lerp(p.frw, 0.15, L); p.nr = lerp(p.nr, 0.12, L);
  const out = p; p = stood.copy(out); contrapposto(p, f.stand, f.rest); // the stance is laid on top of this: measure from there
  planted(p, f, X, Z, set); p.by += hop * set; p.bw += AT.turn * (1 - L) * set; p.rn = grip;
  const rub = io(10.6, 12.4) * L, r = sin(f.t * 34) * 0.030 * rub, y = lerp(BUTT_Y + 0.006, 0.88, rub) + hop, z = lerp(Z, 0.33, rub); put(p, f, 'r', X - (0.032 + 0.020 * rub) * L, y + r, z); p.er = lerp(lerp(p.er, 0.30, set), 0.55, L); p.gr = lerp(0.34, 0.1, L); p.wr = -0.35 * set * (1 - grip) * (1 - L);
  if (w > 0) { // tosses it up, lets it turn over once, catches it without looking
    const q = clamp01((T - 4.15) / 0.95), h = 4 * q * (1 - q), dip = smooth(3.85, 4.05, T) * (1 - smooth(4.10, 4.18, T)) + ring(max(0, T - 5.10), 2.6, 7) * smooth(5.08, 5.11, T), fly = smooth(0, 0.06, q) * (1 - smooth(0.93, 1, q)); p.bx = lerp(p.bx, -0.70, w); p.by = lerp(p.by, -0.42 - 0.20 * dip + h * 1.35, w); p.bz = lerp(p.bz, 0.62, w); p.bp = lerp(p.bp, -PI / 2 - 0.10, w) - TAU * (q > 0 && q < 1 ? q : 0); p.bw = lerp(p.bw, 0, w); p.br = lerp(p.br, PI / 2, w); p.rn = grip * (1 - fly); p.rx = lerp(p.rx, -0.70, w); p.ry = lerp(p.ry, -0.42 - 0.20 * dip + 0.10 * fly, w); p.rz = lerp(p.rz, 0.62, w); p.gr = lerp(p.gr, -0.5 * fly, w); out.hy -= 0.035 * dip * w; p.np -= 0.20 * h * w; p.ny = lerp(p.ny, -0.25, w); f.gaze = w > 0.5 ? [-0.5, 0.9 * h] : null; if (q > 0.97 && T < 5.14) f.want = 'proud'; if (T > 5.09 && T < 5.12) s.boomS = 0.35, s.boom = 1;
  }
  if (L > 0) { p.np = lerp(p.np, -0.14 + 0.20 * rub, L); p.lb = 0; put(p, f, 'l', 0.032 + 0.020 * rub, y + 0.018 * (1 - rub) - r, z - 0.004, L); p.el = lerp(p.el, 0.55, L); p.gl = lerp(0.75, 0.1, L); p.wl = 0.5 * (1 - L); if (rub > 0.4) { s.charge = max(s.charge ?? 0, 0.55 * rub); s.at = 1; f.want = T > 11.6 ? 'joy' : 'focused'; f.gaze = [0, -0.9]; } }
  for (const k of ARMS) out[k] = p[k];
  if (first && T > 0.555 && T < 0.575) f.kick(-0.7); if (T > 6.0 - 0.1 && T < 6.0 - 0.08) f.kick(-0.5); if (T > 8.52 && T < 8.545) { s.boom = 2; s.boomS = 0.4; f.kick(-0.8); }
}
function carry(p: Pose, _t: number, f: HeroFigure): void { if (away(f)) { bare(p, 1); p.lb = 0; p.gl = 0.5; return; } const tw = cos(p.g0 * TAU), bob = -cos((p.g0 - 0.1) * 2 * TAU), lz = p.lz, ly = p.ly; shoulder(p); p.by += 0.045 * bob; p.bz += 0.06 * tw; p.bp += 0.07 * bob; p.uy = p.cy * 0.5; p.lx = 0.44; p.ly = ly + 0.16; p.lz = lz + 0.16; p.el = 0.35; p.gl = 0.6; p.wl = 0; p.cp += 0.03; f.want = 'smirk'; }

/** the Sledge: out of the whole body, an open hand, and the way home goes straight into the next one */
const THROW = clip(
  [0.00, 'lin', { cy: 0.70, cp: 0.46, ny: 0, np: -0.24, hy: -0.085, hz: 0.085, hp: 0.14, rx: -0.20, ry: -0.06, rz: 1.06, gr: -0.9, wr: -0.3, er: 0.3, lx: 0.70, ly: -0.52, lz: -0.34, el: 0.5, gl: 0.6, frp: 0.90, fry: 0.02, flz: 0.17, frz: -0.20 }],
  [0.085, 'out', { cy: 1.05, cp: 0.66, np: -0.40, hy: -0.105, hz: 0.110, rx: 0.42, ry: -0.62, rz: 0.66, gr: -0.2, lz: -0.55, ly: -0.40, frp: 1.15, fry: 0.05 }],
  [0.25, 'io', { cy: 0.10, cp: -0.05, np: 0.03, hy: -0.018, hz: -0.030, hp: -0.02, rx: -0.34, ry: -0.02, rz: 0.84, gr: -0.9, wr: -0.55, er: 0.45, lx: 0.58, ly: -0.70, lz: 0.02, el: 0.65, gl: 0.75, wl: 0.4, frp: 0.15, fry: 0, flz: 0.11, frz: -0.13 }]);
function attack(p: Pose, i: FigInput, ar: number, f: HeroFigure): void {
  const s = f.st, T = max(0.16, i.shotPeriod), age = i.shotAge, st = 1 - f.mv, feet = (k: number): void => { p.flz += 0.10 * k; p.frz -= 0.12 * k; }; p.uy = ar; p.ny = ar; p.nr = 0; p.lb = 0; if (age < (s.age ?? 9)) s.turn = 1 - (s.turn ?? 0); s.age = age; p.bw = 0; p.br = 0; p.cr = 0;
  if (away(f)) { // the hammer is out there: what the gloves have left in them
    const R = s.turn ? 1 : 0, sg = R ? -1 : 1, o = age < 0.07 ? ease.out(age / 0.07) : 1 - smooth(0.10, min(0.34, T * 0.9), age), W = smooth(T * 0.60, T, age) * (i.hasTarget ? 1 : 0), x = sg * lerp(0.46, 0.14, o), y = lerp(-0.22, 0.04, o), z = lerp(0.42, 1.08, o); p.rn = 0; p.cy = ar - sg * (0.62 * o - 0.30 * W); p.cp += 0.06 + 0.16 * o; p.hz += 0.04 * o * st; p.hy -= 0.03; p.np = -0.05 * o; if (R) { p.rx = x; p.ry = y; p.rz = z; p.gr = -1; p.wr = -1.0 * o; p.er = 0.5; p.lx = 0.44; p.ly = -0.20; p.lz = 0.44; p.gl = 0.5; p.el = 0.4; } else { p.lx = x; p.ly = y; p.lz = z; p.gl = -1; p.wl = -1.0 * o; p.el = 0.5; p.rx = -0.44; p.ry = -0.20; p.rz = 0.44; p.gr = 0.5; p.er = 0.4; }
    feet(st); if (f.aimW > 0.4) { s.charge = max(s.charge ?? 0, 0.30 + 0.25 * W); s.at = 1; if (age < 0.11) { s.zap = 1 - age / 0.11; s.zapR = R; } } if (age < 0.12) f.want = 'shout'; return;
  }
  const c = T - 0.15, out = age < c; // it is on its way
  if (out) {
    const k = smooth(c - 0.20, c - 0.02, age); THROW(p, age, 0); p.cy += ar; p.ny = ar; p.hy *= 1 - 0.6 * f.mv; p.rn = 0;
    p.rx += 0.04 * k; p.ry += 0.14 * k; p.rz += 0.24 * k; p.cy += 0.30 * k; p.cp += 0.10 * k; p.hz += 0.035 * k * st; // leans out to meet it
    const th = lerp(0.10, 1.25, ease.out(clamp01(age / 0.085))); p.bx = lerp(-0.25, 0.40, clamp01(age / 0.085)); p.by = -0.05 - sin(th) * 0.55; p.bz = cos(th) * 1.0; p.bp = th; if (f.aimW > 0.5) { s.no = 1; if (age < 0.05) s.sweep = 1; if (k > 0.1) { s.charge = max(s.charge ?? 0, 0.7 * k); s.at = 2; } f.aimW = max(f.aimW, 0.86); } f.want = age < 0.15 ? 'shout' : 'determined'; s.caught = 0;
    return;
  }
  // home: it pulls her arm down and back, over the top, and she lets it
  const q = clamp01((age - c) / 0.14), cock = i.hasTarget || age < T + 0.25 ? 1 : 1 - smooth(T + 0.25, T + 0.7, age), e = ease.io(q), th = lerp(-0.12, 3.86, lerp(q, e, 0.5)) + 0.05 * sin(f.t * 5), r = lerp(0.98, 0.66, smooth(0.3, 2.6, th)), sw = Math.exp(-max(0, age - c) * 9), B = smooth(0.15, 0.95, q);
  p.rn = 1; p.bx = lerp(-0.36, -0.52, B); p.by = -0.02 - sin(th) * r * (th > PI ? 0.92 : 0.80); p.bz = cos(th) * r + 0.06; p.bp = th + 0.10 * sin(PI * q) * 2; p.bw = 0.16 * B; p.er = lerp(0.3, 0.95, B); p.cy = ar + lerp(0.42, -0.86, B); p.cp += lerp(0.12, -0.16, B); p.ny = ar; p.np = 0.05 * B; p.hz += (lerp(0.02, -0.075, B) - 0.03 * sw) * st; p.hy -= 0.045 * B * st; p.lx = lerp(0.60, 0.22, B); p.ly = lerp(-0.55, 0.04, B); p.lz = lerp(0.05, 0.96, B); p.gl = -0.4 * B; p.el = 0.5; feet(st * (0.6 + 0.4 * B)); f.want = 'determined'; if (!s.caught && f.aimW > 0.5 && age < T) { s.caught = 1; s.boom = 1; s.boomS = 0.55; f.kick(-1.1); } s.charge = max(s.charge ?? 0, 0.35); s.at = 2;
  if (cock < 1) { const bx = p.bx, br = p.br, by = p.by, bz = p.bz, bp = p.bp, cy = p.cy, lx = p.lx, ly = p.ly, lz = p.lz, bw = p.bw; shoulder(p); const k = cock; p.bx = lerp(p.bx, bx, k); p.br = lerp(p.br, br, k); p.by = lerp(p.by, by, k); p.bz = lerp(p.bz, bz, k); p.bp = lerp(p.bp, bp - TAU, k); p.bw = lerp(p.bw, bw, k); p.cy = lerp(ar * 0.5, cy, k); p.lx = lerp(p.lx, lx, k); p.ly = lerp(p.ly, ly, k); p.lz = lerp(p.lz, lz, k); } else p.bp -= TAU;
}

// ---- performances
const HURL = clip(
  [0.00, 'io', { uy: 0, cy: -0.10, ny: 0, cp: 0.10, np: 0, cr: 0, nr: 0, bx: -0.44, by: -0.40, bz: 0.50, bp: -1.60, bw: 0.1, br: 0, rn: 1, lb: 0, el: 0.5, er: 0.6, hy: -0.05, hz: 0, flz: 0, fly: 0, flp: 0, frz: 0, frp: 0, rx: -0.3, ry: 0, rz: 0.8, lx: 0.3, ly: 0, lz: 0.8, gr: 0, gl: 0, wr: 0, wl: 0 }],
  [0.11, 'out', { cy: -0.78, cp: -0.26, np: 0.02, bx: -0.74, by: 0.62, bz: -0.20, bp: -2.20, bw: 0.15, lb: 0, el: 0.5, er: 0.95, lx: 0.16, ly: 0.12, lz: 1.00, gl: -0.9, wl: -0.5, hy: 0.02, hz: -0.085, fly: 0.30, flz: 0.20, flp: 0.25, frz: -0.06, frp: 0.15 }],
  [0.17, 'io', { cy: -0.90, cp: -0.35, bp: -2.55, by: 0.66, bz: -0.28, hy: 0.03, hz: -0.10, fly: 0.33 }],
  [0.235, 'in', { cy: 0.55, cp: 0.50, np: -0.16, bx: -0.16, by: 0.10, bz: 1.06, bp: -0.02, bw: 0, hy: -0.11, hz: 0.12, fly: 0, flz: 0.32, flp: 0, frz: -0.17, frp: 0.85, er: 0.4, lx: 0.66, ly: -0.36, lz: -0.34, gl: 0.6, wl: 0 }],
  [0.32, 'out', { cy: 1.05, cp: 0.82, np: -0.46, bx: 0.36, by: -0.66, bz: 0.56, bp: 1.30, hy: -0.165, hz: 0.14, rn: 1, lb: 0, frp: 1.15, lx: 0.70, ly: -0.10, lz: -0.60 }],
  [0.46, 'io', { cy: 0.15, cp: 0.04, np: -0.05, rn: 0, lb: 0, rx: -0.36, ry: 0.02, rz: 0.90, lx: 0.66, ly: -0.48, lz: 0.05, gr: -0.95, wr: -0.6, hy: -0.03, hz: -0.07, flz: 0.10, frz: -0.14, frp: 0.1 }],
  [0.70, 'io', { cy: 0.05, cp: 0.02, rz: 0.86, hy: -0.02, hz: -0.05 }]);
const CALL = clip(
  [0.00, 'io', { uy: 0, cy: 0.25, ny: 0, cp: 0.10, np: -0.04, cr: 0, rn: 0, lb: 0, rx: -0.24, ry: 0.06, rz: 0.90, gr: -0.9, wr: -0.5, er: 0.5, lx: 0.60, ly: -0.50, lz: 0.10, el: 0.5, gl: 0.6, hy: -0.03, hz: 0, flz: 0.10, frz: -0.12 }],
  [0.07, 'out', { cy: 0.62, cp: 0.24, rx: -0.10, ry: 0.10, rz: 1.12, hz: 0.07, hy: -0.06, wr: -0.2 }],
  [0.16, 'in', { cy: -0.88, cp: -0.14, np: 0.02, rx: -0.92, ry: 0.02, rz: -0.20, gr: 1, wr: 0.5, er: 0.95, lx: 0.36, ly: -0.12, lz: 0.78, hz: -0.06, hy: -0.07 }],
  [0.24, 'io', { cy: -0.80, rx: -0.94, rz: -0.24 }],
  [0.40, 'io', { cy: -0.10, cp: 0.08, rx: -0.44, ry: 0.08, rz: 0.80, gr: -1, wr: -0.5, hz: 0.03 }]);
const CATCH = clip(
  [0.00, 'lin', { uy: 0, cy: 0.25, ny: 0, np: 0, cp: 0.10, cr: 0, rn: 1, lb: 0, bx: -0.34, by: 0.08, bz: 0.92, bp: -0.25, bw: 0, br: 0, er: 0.5, lx: 0.55, ly: -0.35, lz: 0.40, el: 0.6, gl: -0.6, hz: 0, hy: -0.03, flz: 0.06, flp: 0, frz: -0.08, fly: 0 }],
  [0.07, 'out', { cy: -1.02, cp: -0.20, np: 0.06, bx: -0.86, by: -0.26, bz: -0.34, bp: 0.02, bw: -0.20, er: 0.8, lx: 0.34, ly: 0.10, lz: 0.92, hz: -0.13, hy: -0.13, flz: 0.27, flp: -0.34, fly: 0.015, frz: -0.12 }],
  [0.19, 'io', { cy: -1.06, bz: -0.40, bp: 0.06, hz: -0.16, hy: -0.14 }],
  [0.38, 'back', { cy: -0.05, cp: -0.08, np: -0.10, bx: SH.bx, by: SH.by, bz: SH.bz, bp: SH.bp, bw: SH.bw, br: SH.br, er: 0.10, lx: 0.56, ly: -0.74, lz: 0.06, el: 0.62, gl: 0.75, hz: -0.02, hy: 0.005, flz: 0, flp: 0, fly: 0, frz: 0 }],
  [0.62, 'io', { cy: 0.05, np: -0.06, hy: 0 }]);
/** seconds of the three strokes */
export const STROKES = [0.15, 0.33, 0.54] as const;
const TEMPER = clip(
  [0.00, 'io', { uy: 0, cy: -0.20, ny: 0, np: 0.10, cp: 0.05, cr: 0, nr: 0, rn: 1, lb: 0, bx: -0.50, by: 0.10, bz: 0.30, bp: -1.80, bw: 0.1, br: 0, er: 0.6, el: 0.5, lx: 0.46, ly: -0.40, lz: 0.50, gl: 0.5, hy: -0.02, hz: 0, lift: 0, fly: 0, fry: 0, flp: 0, frp: 0, flz: 0.06, frz: -0.06 }],
  [0.09, 'out', { cy: -0.62, cp: -0.14, bx: -0.64, by: 0.80, bz: -0.10, bp: -2.55, bw: 0.25, br: -0.35, er: 0.95, hy: 0.01, lx: 0.30, ly: -0.10, lz: 0.80 }],
  [0.15, 'in', { cy: 0.40, cp: 0.46, np: 0.14, bx: -0.10, by: -0.36, bz: 0.90, bp: 0.34, bw: 0.05, br: -0.20, er: 0.4, hy: -0.10, hz: 0.05, lx: 0.68, ly: -0.34, lz: -0.20 }],
  [0.19, 'out', { by: -0.16, bp: -0.10, cp: 0.34, hy: -0.07 }],
  [0.27, 'out', { cy: 0.70, cp: -0.10, np: 0.06, bx: 0.34, by: 0.70, bz: 0.02, bp: -2.50, bw: -0.40, br: 0.45, er: 0.9, hy: 0.01, hz: 0, lx: 0.72, ly: -0.10, lz: -0.10 }],
  [0.33, 'in', { cy: -0.25, cp: 0.48, np: 0.14, bx: 0.00, by: -0.36, bz: 0.90, bp: 0.34, bw: 0, br: 0.20, er: 0.4, hy: -0.11, hz: 0.05, lx: 0.50, ly: -0.30, lz: 0.20 }],
  [0.37, 'out', { by: -0.14, bp: -0.15, cp: 0.30, hy: -0.10, lb: 0, flz: 0.06, frz: -0.06 }],
  [0.47, 'out', { cy: -0.42, cp: -0.34, np: 0.16, bx: -0.46, by: 0.84, bz: -0.14, bp: -2.75, bw: 0.12, br: 0, er: 0.95, el: 0.95, lb: 1, hy: 0.04, hz: -0.02, lift: 0.19, fly: 0.13, fry: 0.17, flp: 0.6, frp: 0.9 }],
  [0.54, 'in', { cy: 0, cp: 0.68, np: -0.06, by: -0.44, bz: 0.90, bx: -0.02, bp: 0.50, bw: 0, hy: -0.20, hz: 0.07, lift: 0, fly: 0, fry: 0, flp: 0, frp: 0.5, flz: 0.18, frz: -0.16, er: 0.4, el: 0.4 }],
  [0.62, 'out', { by: -0.34, bp: 0.35, cp: 0.56, hy: -0.17, lb: 1 }],
  [0.84, 'io', { cp: 0.0, np: -0.04, by: SH.by, bz: SH.bz, bx: SH.bx, bp: SH.bp, bw: SH.bw, br: SH.br, hy: 0, hz: 0, flz: 0, frz: 0, frp: 0, lb: 0, el: 0.6, er: 0.1, lx: 0.56, ly: -0.76, lz: 0.06 }]);
const ROD = clip(
  [0.00, 'io', { uy: 0, cy: 0, ny: 0, np: 0, cp: 0.05, cr: 0, nr: 0, hy: -0.02, hz: 0, fly: 0, flz: 0, flx: 0, flp: 0, frz: 0, frp: 0, lift: 0, el: 0.7, er: 0.7, gr: 1, gl: 1 }],
  [0.11, 'out', { cp: -0.20, np: -0.20, hy: 0.03, hz: -0.03, fly: 0.20, flz: 0.10, flp: 0.5, lift: 0.05 }],
  [0.18, 'in', { cp: 0.32, np: 0.06, hy: -0.07, hz: 0.02, fly: 0.24, flz: 0.14, flx: 0.08, flp: 0.2, lift: 0 }],
  [0.24, 'out', { cp: -0.06, np: 0.22, hy: 0.05, hz: -0.01, fly: 0.46, flz: 0.26, flx: 0.15, flp: -0.1 }],
  [0.30, 'in', { cp: 0.36, np: 0.10, hy: -0.13, hz: 0.07, fly: 0.13, flz: 0.27, flp: 0.05, frp: 0.7 }],
  [0.38, 'out', { cp: 0.22, np: -0.10, hy: -0.10 }],
  [0.50, 'io', { cp: -0.10, np: -0.24, hy: -0.01, hz: -0.05, fly: 0, flz: 0, flx: 0, frp: 0 }], [0.72, 'io', { cp: -0.06, np: -0.16, hy: 0, hz: -0.03 }]);
const SKY = clip(
  [0.00, 'io', { uy: 0, cy: -0.20, ny: 0, np: 0, cp: 0.10, cr: 0, nr: 0, rn: 1, lb: 0, bx: -0.50, by: -0.60, bz: 0.30, bp: 0.60, bw: 0, br: 0, er: 0.2, lx: 0.50, ly: -0.30, lz: 0.50, el: 0.5, gl: 0.6, gr: 0, hy: -0.06, hx: 0, hz: 0, lift: 0, flx: 0, frx: 0, fly: 0, fry: 0, flz: 0, frz: 0, flp: 0, frp: 0 }],
  [0.14, 'out', { cy: -0.55, cp: 0.42, np: -0.35, bx: -0.56, by: -0.86, bz: -0.22, bp: 2.05, hy: -0.20, hz: -0.02, lx: 0.30, ly: -0.20, lz: 0.85, flz: 0.10, frz: -0.10 }],
  [0.24, 'in', { cy: 0.25, cp: -0.20, np: -0.46, bx: -0.78, by: 0.96, bz: 0.12, bp: -1.62, br: 1.57, er: 0.7, hy: 0.035, hz: 0.02, lift: 0.07, lx: 0.66, ly: -0.72, lz: -0.20, flz: 0.06, frz: -0.06, flp: 0.5, frp: 0.5 }],
  [0.32, 'out', { lift: 0, by: 0.93, flp: 0, frp: 0, cp: -0.24, flx: 0.05, frx: -0.05 }],
  [0.52, 'io', { cy: 0.20, cp: -0.22, np: -0.50, by: 0.96, br: 1.57, lx: 0.66, ly: -0.72, lz: -0.20, hx: 0, hy: 0.02, flx: 0.05, frx: -0.05 }],
  [0.64, 'io', { cy: 0.05, cp: -0.02, np: -0.34, hy: -0.03, hx: 0.05, fly: 0.08, flx: 0.14 }],
  [0.76, 'io', { cy: 0, cp: 0.24, np: 0.02, hy: -0.14, hx: 0.15, fly: 0, flx: 0.24, frx: -0.02, fry: 0.07, hz: -0.03 }],
  [0.84, 'io', { cp: 0.40, np: 0.26, hy: -0.22, fry: 0, frx: 0.07, hx: 0.16 }],
  [0.99, 'io', { cp: 0.42, np: 0.30, hy: -0.24, lift: 0 }],
  [1.03, 'out', { cp: 0.16, np: -0.10, hy: -0.06, lift: 0.13, fly: 0.05, fry: 0.07, flp: 0.6, frp: 0.5 }],
  [1.14, 'in', { cp: 0.34, np: 0.16, hy: -0.20, lift: 0, fly: 0, fry: 0, flp: 0, frp: 0 }],
  [1.36, 'io', { cp: 0.04, np: -0.24, hy: -0.06, hx: 0.14, nr: -0.14, flx: 0.20, frx: 0.05 }], [1.60, 'io', { cp: -0.02, np: -0.24, nr: -0.10, hy: -0.02, hx: 0.06, flx: 0.08, frx: 0 }]);
const mid = (t: number, a: number, b: number, c: number, d: number): number => smooth(a, b, t) * (1 - smooth(c, d, t));
const perf: HeroSpec['perf'] = {
  /** Called Home: over her head with both hands, out to a place, and a hand left open for it */
  a: { dur: 0.70, in: 0.05, out: 0.22, wait: 0.17, run(p, t, f) { HURL(p, t, f.arNow); const s = f.st; s.charge = t < 0.24 ? 0.9 * smooth(0, 0.14, t) : max(0, 0.6 - (t - 0.24) * 2); s.at = 2; s.no = t > RELEASE.a ? 1 : -1; if (t > RELEASE.a && t < RELEASE.a + 0.06) s.sweep = 1; if (f.cue(RELEASE.a)) { s.out = 4.2; s.boom = 1; s.boomS = 0.7; f.kick(1.5); } f.want = t < 0.16 ? 'determined' : t < 0.44 ? 'shout' : 'smirk'; } },
  a2: { dur: 0.40, in: 0.03, out: 0.10, run(p, t, f) { CALL(p, t, f.arNow); const s = f.st; s.no = 1; s.charge = 0.8 * smooth(0, 0.08, t); s.at = 2; if (t > 0.05 && t < 0.15) { s.zap = 0.7; s.zapR = 1; } if (f.cue(0.10)) f.kick(-1.2); f.want = t < 0.26 ? 'shout' : 'determined'; } },
  catch: { dur: 0.62, in: 0.012, out: 0.24, run(p, t, f) { const s = f.st; CATCH(p, t, f.arNow); s.out = 0; s.no = -1; const h = mid(t, 0.02, 0.05, 0.16, 0.24); p.bx += sin(t * 190) * 0.014 * h; p.by += sin(t * 230 + 1) * 0.014 * h; s.charge = 1 - smooth(0.10, 0.45, t); s.at = 2; if (f.cue(0.001)) { s.boom = 1; s.boomS = 1.0; f.kick(-1.8); } f.want = t < 0.22 ? 'effort' : (s.hits ?? 3) >= 3 ? 'proud' : 'happy'; if (f.cue(0.36)) f.kick(0.8); } },
  /** Temper: three strokes, goggles down. The third one with everything */
  b: { dur: 0.84, in: 0.05, out: 0.20, wait: 0.09, run(p, t, f) { const s = f.st; TEMPER(p, t, f.arNow); s.no = -1; s.gog = 1 - smooth(0.70, 0.76, t); s.charge = 0.35 + 0.65 * smooth(0.40, 0.54, t) * (1 - smooth(0.60, 0.84, t)); s.at = 2; STROKES.forEach((k, i) => { if (f.cue(k)) { s.boom = 2; s.boomS = i === 2 ? 1.25 : 0.75; f.kick(i === 2 ? -2.6 : -1.3); } }); f.want = t > 0.64 ? 'happy' : t > 0.44 && t < 0.60 ? 'shout' : 'determined'; } },
  /** the Rod: out of the quiver of iron on her back, into the ground, and her boot on top of it */
  c: { dur: 0.74, in: 0.05, out: 0.22, wait: 0.11, run(p, t, f) { const s = f.st, ar = f.arNow; ROD(p, t, ar); slung(p, f); if (away(f)) s.no = 1; else s.no = -1; const y = CROD(t), z = 0.32, tilt = lerp(-0.5, 0, smooth(0.10, 0.18, t)), c = cos(ar), n = sin(ar), side = 0.235, X = z * n + side * c, Z = z * c - side * n, g = 1 - smooth(0.32, 0.44, t); s.rod = t < RELEASE.c + 0.02 || s.rodStay ? smooth(0, 0.05, t) : 0; s.rx = X; s.ry = y; s.rz = Z; s.rt = tilt; s.ra = ar;
    const hy = min(y, 1.02); p.rn = p.lb = 0; p.rx = -0.62; p.ry = lerp(-0.40, 0.50, smooth(0.40, 0.52, t)); p.rz = lerp(0.3, 0.42, g); p.lx = 0.58; p.ly = -0.66; p.lz = 0.10; put(p, f, 'l', X + 0.02 * c, hy + 0.05 + 0.08 * (1 - smooth(0.18, 0.30, t)), Z - 0.02 + 0.10 * sin(tilt), g); put(p, f, 'r', X - 0.03 * c, hy - 0.15, Z - 0.01, g); p.gr = lerp(-0.6, 1, g); p.gl = lerp(0.5, 1, g); s.charge = t < 0.28 ? 0.3 : 1 - smooth(0.45, 0.74, t); s.at = t < 0.28 ? 1 : 3; if (f.cue(0.18)) { s.boom = 3; s.boomS = 0.5; f.kick(-1.2); } if (f.cue(RELEASE.c)) { s.boom = 4; s.boomS = 1.3; f.kick(-2.2); } f.want = t < 0.26 ? 'determined' : t < 0.42 ? 'shout' : 'joy'; } },
  /** the Great Hammer: she asks for it, looks up, sees what is coming, and gets out of the way */
  r: { dur: 1.60, in: 0.05, out: 0.26, wait: 0.15, run(p, t, f) { const s = f.st, ar = f.arNow * (1 - smooth(0.5, 0.7, t) * 0.6), tr = mid(t, 0.22, 0.28, 0.50, 0.58); SKY(p, t, ar); if (away(f)) s.no = 1; else s.no = -1; p.bx += sin(t * 170) * 0.010 * tr; p.bz += sin(t * 210) * 0.010 * tr; slung(p, f, smooth(0.54, 0.68, t)); s.gog = mid(t, 0.58, 0.62, 1.22, 1.30);
    const H = mid(t, 0.66, 0.80, 1.20, 1.40), flip = mid(t, 0.50, 0.58, 0.62, 0.70); if (H > 0 || flip > 0) { const a = p.ny, hc = (x: number, y: number, z: number, who: Where, w: number): void => { const sH = shoulders(p, f), l = D.neckY - D.shoulderY; v0.set(x, y, z).applyQuaternion(qa.setFromEuler(eu.set(p.np, a, p.nr, 'YXZ'))); v1.set(-l * sin(p.cr), l * cos(p.cp), l * sin(p.cp)); put(p, f, who, sH.x + v1.x + v0.x, sH.y + v1.y + v0.y, sH.z + v1.z + v0.z, w); }; hc(0.10, 0.34, 0.24, 'l', flip * (1 - H)); hc(0.235, 0.20, 0.03, 'l', H); hc(-0.235, 0.20, 0.03, 'r', H); p.el = lerp(p.el, 0.75, H); p.er = lerp(p.er, 0.75, H); p.gl = lerp(p.gl, -0.1, max(H, flip)); p.gr = lerp(p.gr, -0.1, H); p.wl = p.wr = 0.2 * H; }
    s.charge = mid(t, 0.10, 0.24, 0.60, 0.80) + 0.8 * mid(t, 0.98, 1.0, 1.1, 1.3); s.at = t < 0.6 ? 2 : 0; if (f.cue(RELEASE.r)) { s.boom = 5; s.boomS = 1.5; f.kick(2.4); f.flash = 0.35; } if (f.cue(LANDS.r)) { f.kick(-3.0); } f.want = t < 0.20 ? 'determined' : t < 0.50 ? 'shout' : t < 0.68 ? 'surprised' : t < 1.16 ? 'effort' : 'smirk'; if (t > 1.16 && t < 1.34) f.wink = 2; if (t > 0.45 && t < 0.72) f.gaze = [0, 1]; } },
  cheer: { dur: 1.5, in: 0.06, run(p, t, f) { const s = f.st, h = CHEER(t), j = max(0, h); if (away(f)) bare(p, 0); else s.no = -1; p.rn = away(f) ? 0 : 1; p.lb = 0; p.lift += j * 0.26; p.hy += min(0, h) * 0.14; p.uy = 0; p.cy = sin(t * 7) * 0.16; p.cp = -0.14 * j + 0.20 * max(0, -h); p.np = -0.24 * j; p.ny = 0; const up = smooth(0.14, 0.26, t); p.bx = -0.62; p.by = lerp(-0.5, 0.86, up) + 0.06 * sin(t * 15); p.bz = 0.16; p.bp = -1.62 + 0.16 * sin(t * 15); p.bw = 0; p.br = PI / 2; p.rx = -0.62; p.ry = p.by; p.rz = 0.16; p.er = 0.7; p.lx = 0.80; p.ly = lerp(-0.4, 0.66, up); p.lz = 0.20; p.el = 0.8; p.gl = 1; p.flp = 0.7 * j; p.frp = 0.9 * j; p.fly += 0.10 * j; p.fry += 0.16 * j; p.frz -= 0.06 * j; s.charge = 0.5 * up; s.at = 2; f.want = 'joy'; if (f.cue(0.16)) f.kick(2.4); if (f.cue(0.66)) f.kick(-2.0); if (f.cue(1.20)) f.kick(-1.6); } },
  /** up it goes, twice round, into her hand without a look, over the shoulder: and the fist */
  victory: { dur: 9, hold: true, in: 0.10, run(p, t, f) { const s = f.st, q = clamp01((t - 0.24) / 0.80), h = 4 * q * (1 - q), dip = mid(t, 0.04, 0.16, 0.20, 0.26), fly = smooth(0, 0.05, q) * (1 - smooth(0.95, 1, q)), w = smooth(1.10, 1.42, t), b = sin(f.t * 4.4) * 0.5 + 0.5, no = away(f); if (!no) s.no = -1; shoulder(p); const S = { bx: p.bx, by: p.by, bz: p.bz, bp: p.bp, bw: p.bw }; p.uy = 0; p.cy = lerp(-0.1, 0.20, w); p.cp = lerp(0.10 * dip - 0.10 * h, -0.12, w); p.cr = 0.06 * w; p.np = lerp(-0.40 * h, -0.14, w); p.ny = lerp(-0.10, -0.12, w); p.nr = -0.10 * w; p.hx += 0.035 * w; p.hr -= 0.07 * w; p.hy += -0.12 * dip - 0.014 * b * w - 0.05 * ring(max(0, t - 1.04), 2.4, 7) * (t > 1.04 ? 1 : 0);
    p.bx = lerp(-0.56, S.bx, w); p.by = lerp(lerp(-0.55, 0.62, smooth(0.16, 0.26, t)) + h * 1.75, S.by, w); p.bz = lerp(0.34, S.bz, w); p.bp = lerp(-PI / 2, S.bp, w) - 2 * TAU * (q > 0 && q < 1 ? q : 0); p.bw = S.bw * w; p.br = lerp(PI / 2, SH.br, w); p.rn = no ? 0 : 1 - fly; p.rx = -0.56; p.ry = lerp(-0.55, 0.62, smooth(0.16, 0.26, t)); p.rz = 0.34; p.er = lerp(0.7, 0.1, w); p.gr = -0.6 * fly; p.lx = lerp(0.60, 0.84, w); p.ly = lerp(-0.66, 0.40 + 0.06 * b, w); p.lz = lerp(0.1, 0.34, w); p.el = lerp(0.6, 0.55, w); p.gl = 1; p.wl = 0; p.flw = 0.34; p.frw = -0.4; p.frx -= 0.04 * w; s.charge = 0.25 + 0.5 * mid(t, 0.9, 1.05, 1.3, 1.8); s.at = 2; f.want = t > 1.04 ? (t % 4 < 3.1 ? 'joy' : 'happy') : 'smirk'; if (t < 1.04) f.gaze = [-0.3, 0.9]; if (f.cue(0.24)) f.kick(1.8); if (f.cue(1.04)) { s.boom = 1; s.boomS = 0.9; f.kick(-1.8); } if (f.cue(1.36)) f.kick(-0.8); } },
  defeat: { dur: 9, hold: true, in: 0.5, run(p, t, f) { const s = f.st, k = ease.io(clamp01(t / 0.9)), br = sin(f.t * 1.4), no = away(f); if (!no) s.no = -1; p.hz -= 0.06 * k; p.hy -= (0.14 + 0.006 * br) * k; p.hp += 0.10 * k; p.cp = (0.46 + 0.02 * br) * k; p.np = 0.56 * k; p.nr = 0.08 * k; p.ny = 0.05; p.cy = p.uy = p.cr = 0; p.rn = p.lb = 0; planted(p, f, 0, 0.34, 1); put(p, f, 'r', -0.034, BUTT_Y, 0.34); put(p, f, 'l', 0.034, BUTT_Y + 0.016, 0.335); if (no) { p.ry = p.ly = -0.95; p.rx = -0.3; p.lx = 0.3; } p.el = p.er = 0.5; p.gl = p.gr = 0.1; p.frz -= 0.10 * k; p.flz += 0.05 * k; p.frp += 0.35 * k; s.droop = k; f.want = 'sad'; f.gaze = [0, -0.8]; } },
  build: { dur: 1, run(p, t, f) { const s = f.st, h = BEAT(t), no = away(f); if (!no) s.no = -1; p.uy = 0; p.rn = no ? 0 : 1; p.lb = 0; p.cy = -0.34 * max(0, h); p.cp = 0.34 - 0.34 * max(0, h); p.np = 0.20; p.ny = 0; p.bx = lerp(-0.14, -0.56, clamp01(h)); p.by = lerp(-0.46, 0.66, clamp01(h)); p.bz = lerp(0.86, 0.10, clamp01(h)); p.bp = lerp(0.40, -2.2, clamp01(h)); p.bw = 0; p.br = 0; p.er = 0.4 + 0.5 * clamp01(h); p.rx = p.bx; p.ry = p.by; p.rz = p.bz; p.gr = no ? 1 : 0; p.lx = 0.42; p.ly = -0.44; p.lz = 0.50; p.el = 0.5; p.gl = 0.3; p.hy -= 0.06 - 0.05 * h; f.want = t > 0.78 ? 'happy' : 'effort'; for (const k of [0.25, 0.51, 0.78]) if (f.cue(k)) { f.kick(-1.1); s.boom = 2; s.boomS = 0.5; } } },
};
const eu = new THREE.Euler();
/** middle of the rod above the ground while she drives it in */
const CROD = track([0, 1.02], [0.11, 1.34, 'out'], [0.18, 0.86, 'in'], [0.24, 0.87], [RELEASE.c, 0.72, 'in'], [1, 0.72]);
const CHEER = track([0, 0], [0.13, -1, 'out'], [0.40, 1, 'out'], [0.66, -0.7, 'in'], [0.76, -0.5], [0.98, 0.7, 'out'], [1.20, -0.5, 'in'], [1.45, 0]);
const BEAT = track([0, 0.4], [0.14, 1, 'out'], [0.25, 0, 'in'], [0.38, 1, 'out'], [0.51, 0, 'in'], [0.64, 1, 'out'], [0.78, 0, 'in'], [1, 0.3]);

/** the hammer goes first, she is what hangs on behind it */
function dash(p: Pose, f: HeroFigure): void {
  const no = away(f), w = sin(f.t * 40) * 0.01; p.uy = 0; p.cy = 0.52; p.hyw = 0.30; p.cp = 1.06; p.hp = 0.74; p.np = -0.42; p.ny = 0; p.hy = -0.12; p.hz = -0.02; p.rn = no ? 0 : 1; p.lb = 0; p.bx = -0.20; p.by = 0.12 + w; p.bz = 1.02; p.bp = -0.06; p.bw = 0; p.br = 0; p.rx = -0.2; p.ry = 0.1; p.rz = 1.0; p.gr = no ? 1 : 0; p.er = 0.4; p.lx = 0.50; p.ly = -0.34; p.lz = -0.92; p.el = 0.6; p.gl = -0.5;
  p.flz = -0.66; p.fly = 0.36; p.flp = 1.60; p.frz = -0.40; p.fry = 0.24; p.frp = 1.45; f.st.charge = max(f.st.charge ?? 0, 0.8); f.st.at = 2; f.want = 'shout';
}
/** while the right hand does what everybody does: the hammer hangs from the left */
function offhand(p: Pose, f: HeroFigure): void { slung(p, f); p.lx = 0.58; p.ly = -0.72; p.lz = 0.08; p.el = 0.6; p.gl = 0.6; p.wl = 0.4; }

// ------------------------------------------------------------------------------------------------ what is not a limb
const hash = (n: number): number => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function early(f: HeroFigure, dt: number): void {
  const r = f.rig, I = idx(f), s = f.st, B = f.bi, g = f.grow.head; s.out = max(0, (s.out ?? 0) - dt); const gone = (s.no ?? 0) >= 0 && ((s.no ?? 0) > 0 || away(f)); s.no = 0; s.hid = gone ? 1 : 0;
  // three drawn strokes behind her boots and the cloth
  for (let j = 0; j < 3; j++) { const A = I.spd[j], w = smooth(0.35, 0.9, f.dashW); if (w < 0.02) { r.hide(A); continue; } const n = hash(Math.floor(f.t * 18) * 3.7 + j * 1.9); v0.copy(j === 2 ? r.pos[B.hips] : r.pos[j ? B.footR : B.footL]); v0.x += j === 2 ? 0.16 : 0; v0.y += j === 2 ? 0.05 : (n - 0.5) * 0.05; v0.z -= j === 2 ? 0.20 : 0.06; r.set(A, v0, qa.identity(), v1.set(1, 1, (0.75 + 0.5 * n) * w * (j === 2 ? 0.8 : 1))); }
  // charge: everything of hers that shines, and the hair
  const ch = (s.ch = damp(s.ch ?? 0, s.charge ?? 0, (s.charge ?? 0) > (s.ch ?? 0) ? 26 : 7, dt)), at = s.at ?? 0, K = Math.floor(f.t * 20); s.charge = 0; s.at = 0; f.glow = 1 + 1.3 * ch; const dr = (s.droop = s.droop ?? 0), jit = ch * (hash(K) - 0.5);
  s.gg = damp(s.gg ?? 0, s.gog ?? 0, 24, dt); s.gog = 0; r.fk(I.gog, 0.76 * ease.io(clamp01(s.gg)) + 0.10 * dr, 0, 0.10 * dr); r.fk(I.crest, 0.16 * dr - 0.10 * ch + 0.03 * jit, 0.05 * jit, 0.03 * jit, g * (1 + 0.10 * ch - 0.06 * dr)); s.droop = dr > 0.01 ? dr * Math.exp(-dt * 6) : 0;
  r.anchor(I.pad, v0); r.set(I.pad, v0, qa.copy(r.quat[B.chest]).slerp(r.quat[B.armUR], 0.42));
  // the rod
  if ((s.rod ?? 0) > 0.01) { eu.set(s.rt, s.ra, 0, 'YXZ'); const k = 1.35 * s.rod; r.set(I.rod, v0.set(s.rx, s.ry, s.rz), qa.setFromEuler(eu), v1.set(1.6 * s.rod, k, 1.6 * s.rod)); } else r.hide(I.rod); s.rod = 0;
  // the crescent: laid along the way the hammer really went this frame
  v1.set(0, 0, HZ).applyMatrix4(r.world[B.bow]); const P = r.pos[B.armUR]; v2.subVectors(v1, P); const R = v2.length() || 1; v2.divideScalar(R); v3.set((v1.x - (s.hx ?? v1.x)) / dt, (v1.y - (s.hy ?? v1.y)) / dt, (v1.z - (s.hz ?? v1.z)) / dt); s.hx = v1.x; s.hy = v1.y; s.hz = v1.z; v3.addScaledVector(v2, -v3.dot(v2)); const om = v3.length() / R, fast = (!gone || s.sweep ? smooth(13, 24, om) : 0) * (f.frame.teleport ? 0 : 1);
  if (fast > (s.sm ?? 0) * 0.8 && fast > 0.02) { s.sm = fast; v3.normalize().negate(); v0.crossVectors(v3, v2); qa.setFromRotationMatrix(mm.makeBasis(v0, v3, v2)); s.q0 = qa.x; s.q1 = qa.y; s.q2 = qa.z; s.q3 = qa.w; s.px = P.x; s.py = P.y; s.pz = P.z; s.pr = R; } else s.sm = max(0, (s.sm ?? 0) - dt * 9); s.sweep = 0;
  if (s.sm > 0.03) { qa.set(s.q0, s.q1, s.q2, s.q3); const o = s.pr + 0.13, i = lerp(o, max(0.2, s.pr - 0.16) / 0.9, ease.out(s.sm)); r.set(I.smO, v0.set(s.px, s.py, s.pz), qa, v1.setScalar(o)); r.set(I.smI, v0, qa, v1.setScalar(i)); } else { r.hide(I.smO); r.hide(I.smI); }
  // the star: in the glove, on the head of the hammer, at her feet, on top of the rod
  const bm = s.boom ?? 0; if (bm) { if (bm === 1) v0.copy(r.pos[B.handR]); else if (bm === 2) v0.set(0, -HL * 0.9, HZ).applyMatrix4(r.world[B.bow]); else if (bm === 5) v0.set(0, 0, HZ).applyMatrix4(r.world[B.bow]); else if (bm === 3) v0.set(s.rx, 0.06, s.rz); else v0.set(s.rx, s.ry + 0.70, s.rz); s.sx = v0.x; s.sy = v0.y; s.sz = v0.z; s.st = 0; s.ss = s.boomS ?? 1; s.boom = 0; s.sk = f.t * 7; } s.st = (s.st ?? 9) + dt;
  if (s.st < 0.17) { const k = s.st / 0.17, z = s.ss * (k < 0.25 ? lerp(0.7, 1, k * 4) : 1 - ((k - 0.25) / 0.75) ** 2); eu.set(0.3 * sin(s.sk), s.sk, s.sk * 1.7 + Math.floor(s.st * 24) * 0.5, 'YXZ'); r.set(I.star, v0.set(s.sx, s.sy, s.sz), qa.setFromEuler(eu), v1.setScalar(max(0.001, z))); } else r.hide(I.star);
  // little strokes of lightning, redrawn twelve times a second
  const k = Math.floor(f.t * 13), zap = s.zap ?? 0; s.zap = 0; const from = r.pos[s.zapR ? B.handR : B.handL], el = s.zapR ? B.armLR : B.armLL;
  for (let j = 0; j < 4; j++) {
    const h = (n: number): number => hash(k * 7.31 + j * 3.17 + n), A = I.arc[j];
    if (zap > 0.05 && j < 3) { v2.subVectors(from, r.pos[el]).normalize(); eu.set(h(1) * 6.3, h(2) * 0.5 - 0.25, h(3) * 0.5 - 0.25, 'XYZ'); qa.setFromUnitVectors(XX, v2).multiply(qb.setFromEuler(eu)); const len = 0.9 + 0.5 * h(4); r.set(A, v0.copy(from).addScaledVector(v2, 0.16 + 0.30 * j), qa, v1.set(len, 1.6 * zap, 1.6 * zap)); continue; }
    const on = h(5) < (ch > 0.05 ? ch * 0.95 : j === 0 && hash(Math.floor(f.t * 0.9) + 0.5) < 0.30 ? 0.5 : 0); if (!on) { r.hide(A); continue; }
    if (ch < 0.06) v0.set((h(6) - 0.5) * 0.34, 0.66 + 0.08 * h(7), -0.05).applyMatrix4(r.world[B.head]); else if (at === 2 && !gone) v0.set((h(6) - 0.5) * 0.26, (h(7) - 0.5) * 0.46, HZ + (h(8) - 0.5) * 0.26).applyMatrix4(r.world[B.bow]); else if (at === 2) v0.copy(r.pos[B.handR]).add(v1.set((h(6) - 0.5) * 0.20, (h(7) - 0.5) * 0.20, (h(8) - 0.5) * 0.20)); else if (at === 1) v0.copy(r.pos[j % 2 ? B.handR : B.handL]).add(v1.set((h(6) - 0.5) * 0.16, (h(7) - 0.5) * 0.16, 0.04 + (h(8) - 0.5) * 0.12)); else if (at === 3) v0.set((s.rx ?? 0) + (h(6) - 0.5) * 0.20, 0.15 + h(7) * 1.2, (s.rz ?? 0.3) + (h(8) - 0.5) * 0.20); else v0.set((h(6) - 0.5) * 0.5, 0.60 + 0.20 * h(7), (h(8) - 0.5) * 0.3).applyMatrix4(r.world[B.head]);
    eu.set(h(9) * 6.3, h(10) * 6.3, h(11) * 6.3); const z = ch < 0.06 ? 0.42 : (0.55 + 0.65 * h(12)) * (0.6 + 0.5 * ch); r.set(A, v0, qa.setFromEuler(eu), v1.setScalar(z));
  }
}
const XX = new V3(1, 0, 0);
/** hidden only now: the ribbon should not notice */
function late(f: HeroFigure): void { if (f.st.hid) { f.rig.hide(f.bi.bow); for (const i of idx(f).rib) f.rig.hide(i); } }
interface Idx { gog: number; crest: number; pad: number; rod: number; smI: number; smO: number; star: number; arc: number[]; spd: number[]; rib: number[] }
const IDX = new WeakMap<Rig, Idx>();
function idx(f: HeroFigure): Idx { let i = IDX.get(f.rig); if (!i) { const r = f.rig, n = (k: string): number => r.index(k); i = { gog: n('gog'), crest: n('crest'), pad: n('pad'), rod: n('rod'), smI: n('smI'), smO: n('smO'), star: n('star'), arc: [0, 1, 2, 3].map((k) => n('arc' + k)), spd: [0, 1, 2].map((k) => n('spd' + k)), rib: [0, 1, 2].map((k) => n('rib' + k)) }; IDX.set(r, i); } return i; }

export const tora: HeroSpec = {
  id: 'tora', name: 'Tora', dims: D, weapon: W, face: FACE, grow: { leg: 1.20 },
  /** as broad as the anvil: the weight on the left leg, the right foot out to the side, just clear of the hammer */ stand: { side: 1, hip: 0.13, step: 0.75, out: 1.05, turn: 0.48, elbows: [0.9, 0.5] },
  style: { cycle: 1.95, stride: 0.46, lift: 0.15, bounce: 0.050, lean: 0.17, width: 1.10, sway: 0.85, stance: 0.125 },
  bones: [
    { name: 'gog', parent: 'head', at: [0, D.neckY + 0.330, 0] }, { name: 'crest', parent: 'head', at: [0, D.neckY + 0.420, -0.01] }, { name: 'pad', parent: 'chest', at: [-D.shoulderW, D.shoulderY, 0] },
    ...['rod', 'smI', 'smO', 'arc0', 'arc1', 'arc2', 'arc3', 'spd0', 'spd1', 'spd2', 'star'].map((name) => ({ name, parent: 'fig', at: [0, 0, 0] as [number, number, number] })),
  ],
  build, chains: CHAINS, balls: [{ bone: 'chest', at: [0, 0.16, 0.02], r: 0.185 }, { bone: 'armUL', at: [0, -0.07, 0], r: 0.150 }, { bone: 'armLL', at: [0, 0, 0], r: 0.145 }, { bone: 'armLL', at: [0, -0.12, 0], r: 0.145 }, { bone: 'hips', at: [0, 0.0, 0.02], r: 0.150 }, { bone: 'legUL', at: [0, -0.10, 0], r: 0.095 }, { bone: 'legUR', at: [0, -0.10, 0], r: 0.095 }],
  side: 0.35, idle, carry, attack, dash, offhand, early, late, perf,
};
