/** Bits shared by several figures: head, hands, limbs, boots, purse, hammer, coins, arrows, bows, strings, bows of ribbon. */
import * as THREE from 'three';
import { FigureBuilder, M, ball, geo, lathe, link, loft, lock, plate, rbox, rod, sheet, tube, type P3, type PartOpts, type Ring, type Skin } from './builder';
import type { Dims, WeaponDef } from './figure';
import { clamp01, lerp, smooth } from '@/core/math';

export const BRASS = '#e8b04a', WOOD = '#d9a869';
/** Bends the normals toward those of a ball: the shade then crosses a face or a head of hair as one calm curve. */
export function calm(g: THREE.BufferGeometry, c: P3, k: number, s: P3 = [1, 1, 1]): THREE.BufferGeometry { const P = g.attributes.position, N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { a.set((P.getX(i) - c[0]) / s[0], (P.getY(i) - c[1]) / s[1], (P.getZ(i) - c[2]) / s[2]).normalize(); b.fromBufferAttribute(N, i).lerp(a, k).normalize(); N.setXYZ(i, b.x, b.y, b.z); } return g; }

export interface HeadOpts { skin: string; /** half width of the cheeks and of the skull, how far the chin comes down, how pointed it is */ cheek?: number; skull?: number; chin?: number; jaw?: number; ears?: boolean; neck?: number; kind?: number }
/** The head all four share the build of: big round skull, small chin, a flat front for the drawing. Local to the bone 'head' (its origin is the top of the neck). */
export function head(b: FigureBuilder, d: Dims, o: HeadOpts): void {
  const S = o.skull ?? 0.246, C = o.cheek ?? 0.226, y0 = o.chin ?? 0.012, J = o.jaw ?? 0.060, e = d.eyeY, T = d.topY;
  const R: Ring[] = [{ y: y0, w: 0, f: 0, b: 0, z: 0.085 }, { y: y0 + 0.010, w: J, f: 0.070, b: 0.060, z: 0.085 }, { y: lerp(y0, e, 0.26), w: lerp(J, C, 0.62), f: 0.150, b: 0.145, z: 0.045 }, { y: lerp(y0, e, 0.58), w: C * 0.965, f: 0.196, b: 0.195, z: 0.016 }, { y: e, w: C * 1.02, f: 0.212, b: 0.226, z: 0.004 }, { y: lerp(e, T, 0.36), w: S, f: 0.222, b: 0.236, z: -0.002 }, { y: lerp(e, T, 0.68), w: S * 0.86, f: 0.196, b: 0.206, z: -0.006 }, { y: lerp(e, T, 0.90), w: S * 0.52, f: 0.120, b: 0.124, z: -0.008 }, { y: T, w: 0, f: 0, b: 0, z: -0.008 }];
  const g = calm(loft(R, { seg: 22, sub: 2 }), [0, e + 0.02, -0.02], 0.72, [1, 1.12, 1]);
  b.add(g, { bone: 'head', mat: o.kind ?? M.face, color: o.skin, ao: 'head', aoMul: 0.7, uv: (p) => [Math.atan2(p.x, p.z + 0.03) * 0.235, p.y - e] });
  b.add(rod(o.neck ?? 0.052, (o.neck ?? 0.052) * 0.95, -0.075, 0.07, 9), { bone: 'head', mat: M.skin, color: o.skin, ao: '', ink: 0.5, at: [0, 0, 0.004] });
  if (o.ears !== false) b.both((s) => { b.add(ball(0.040, 8, 1.35, 0.55), { bone: 'head', at: [s * (C + 0.004), e - 0.035, -0.012], rot: [0, s * -0.5, s * -0.18], mat: M.skin, color: o.skin, ao: '' }); });
}
/** Mitten hand with a thumb; origin = palm centre, arm comes from +Y. */
export function hand(b: FigureBuilder, side: 1 | -1, s: number, color: THREE.ColorRepresentation, mat: number = M.skin, tint = false): void {
  const bone = side > 0 ? 'handL' : 'handR';
  b.add(loft([{ y: 0.052, w: 0.030, f: 0.028 }, { y: 0.026, w: 0.039, f: 0.036, z: 0.003 }, { y: -0.010, w: 0.043, f: 0.040, z: 0.008 }, { y: -0.044, w: 0.032, f: 0.032, z: 0.014 }, { y: -0.056, w: 0, f: 0, b: 0, z: 0.016 }], { seg: 8, sub: 1, top: true }), { bone, mat, color, tint, ao: '', scale: s });
  b.add(tube([[-side * 0.022, 0.018, 0.022], [-side * 0.036, 0.000, 0.040], [-side * 0.030, -0.026, 0.050]], (t) => 0.0155 * Math.sqrt(1.05 - t * t * 0.7), 5, 3), { bone, mat, color, tint, ao: '', scale: s, fine: true });
}
/** Arm or leg out of one piece that bends softly at the joint. radii: [distance from the top 0..1, radius, depth factor?] */
export function limb(b: FigureBuilder, d: Dims, which: 'arm' | 'leg', side: 1 | -1, radii: [number, number, number?][], o: Omit<PartOpts, 'bone' | 'abs' | 'skin'> & { seg?: number; from?: number; to?: number }): void {
  const arm = which === 'arm', t = side > 0 ? 'L' : 'R', x = side * (arm ? d.shoulderW : d.hipW), U = arm ? d.armU : d.legU, L = arm ? d.armL : d.legL, y0 = arm ? d.shoulderY : d.ankleY + d.legU + d.legL, len = U + L, bu = (arm ? 'armU' : 'legU') + t, bl = (arm ? 'armL' : 'legL') + t;
  const rings = radii.map(([q, r, k]) => ({ y: y0 - q * len, w: r, f: r * (k ?? 1), x })); b.add(loft(rings, { seg: o.seg ?? 9, sub: 2, top: true, bot: true }), { ...o, bone: bu, abs: true, skin: (_u, _v, p) => [bu, bl, smooth(U - 0.050, U + 0.050, y0 - p.y)] });
}
/** Boot or shoe: origin = ankle, sole at −ankleY. */
export function shoe(b: FigureBuilder, side: 1 | -1, o: { w: number; len: number; h: number; sole: number; color: string; soleColor?: string; toe?: number /* lift of the tip */; mat?: number; point?: number; pat?: PartOpts['pat']; pal?: PartOpts['pal']; tint?: boolean }): void {
  const bone = side > 0 ? 'footL' : 'footR', y0 = -o.h, w = o.w, L = o.len, toe = o.toe ?? 0, pt = o.point ?? 0;
  // lies along +Z: rings are slices from heel to tip
  const g = loft([{ y: -0.062, w: 0, f: 0, b: 0 }, { y: -0.052, w: w * 0.72, f: o.h * 0.42, b: o.h * 0.42 }, { y: 0, w: w * 0.94, f: o.h * 0.78, b: o.h * 0.46 }, { y: L * 0.34, w: w, f: o.h * 0.44, b: o.h * 0.46 }, { y: L * 0.72, w: w * lerp(1.02, 0.7, pt), f: o.h * 0.30, b: o.h * 0.46 }, { y: L * 0.96, w: w * lerp(0.62, 0.22, pt), f: o.h * 0.10, b: o.h * 0.40 }, { y: L, w: 0, f: 0, b: 0 }], { seg: 10, sub: 1, warp: (p, _a, v) => { const l = smooth(0.62, 1, v) * toe; p.z += l; } });
  { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), ny = N.getY(i), nz = N.getZ(i); P.setY(i, Math.max(z, -o.h * 0.5) + y0 + o.h * 0.50); P.setZ(i, y); N.setY(i, nz); N.setZ(i, ny); } const I = g.index!; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, a); } }
  b.add(g, { bone, mat: o.mat ?? M.leather, color: o.color, ao: '', pat: o.pat, pal: o.pal, tint: o.tint });
  if (o.sole) b.add(loft([{ y: -0.066, w: 0, f: 0 }, { y: -0.056, w: w * 0.8, f: o.sole / 2, e: 5 }, { y: 0.01, w: w * 1.05, f: o.sole / 2, e: 5 }, { y: L * 0.7, w: w * lerp(1.12, 0.76, pt), f: o.sole / 2, e: 5 }, { y: L * 1.0, w: w * lerp(0.6, 0.2, pt), f: o.sole / 2, e: 5 }, { y: L * 1.04, w: 0, f: 0 }], { seg: 10, sub: 1 }).rotateX(Math.PI / 2), { bone, at: [0, y0 + o.sole / 2 + 0.001, 0], mat: M.flat, color: o.soleColor ?? '#4a2f24', ao: '', fine: true });
}
export function props(b: FigureBuilder, d: Dims): void {
  const s = (d.armU + d.armL) / 0.36;
  b.add(tube([[-0.066, 0.028, 0], [-0.030, 0.020, 0], [0.010, 0.004, 0], [0.060, -0.006, 0], [0.112, -0.006, 0]], (t) => (t < 0.25 ? lerp(0.042, 0.024, t * 4) : 0.024 + 0.046 * Math.sin(Math.PI * Math.min(1, (t - 0.25) / 0.80))), 9, 9), { bone: 'purse', mat: M.leather, color: '#9a5a30', ao: '', scale: s });
  b.add(tube([[-0.036, 0.022, 0], [-0.024, 0.018, 0]], 0.029, 8, 1), { bone: 'purse', mat: M.flat, color: '#f3cf6a', ao: '', scale: s });
  for (const c of ['coin0', 'coin1', 'coin2']) b.add(rod(0.034, 0.034, -0.007, 0.007, 8, 0), { bone: c, mat: M.brass, color: '#ffc94d', ao: '' });
  b.add(rod(0.013, 0.016, -0.08, 0.20, 6), { bone: 'hammer', mat: M.birch, color: WOOD, ao: '', rot: [Math.PI / 2 - 0.35, 0, 0], scale: s }); b.add(rbox(0.034, 0.034, 0.066, 0.010), { bone: 'hammer', mat: M.steel, color: '#a9b3bf', ao: '', at: [0, 0.072 * s, 0.185 * s], rot: [-0.35, 0, 0], scale: s });
}
/** String halves: unit cylinders along +Y, stretched between tip and nock. */
export function strings(b: FigureBuilder, r: number, color: string, mat: number = M.flat): void { for (const s of ['strU', 'strL']) b.add(lathe([[r, 0, 0], [r, 1, 0]], 4), { bone: s, mat, color, ao: '', ink: 0.35 }); }
/** Arrow lying along +Z with its nock at the origin. */
export function arrow(b: FigureBuilder, bone: string, o: { len?: number; r?: number; at?: [number, number, number]; rot?: [number, number, number]; shaft?: string; fletch?: string; tint?: boolean; tip?: 'brass' | 'steel' | 'match' | 'needle' | 'bolt' | 'leaf'; head?: boolean; matShaft?: number; vanes?: number; size?: number; fine?: boolean } = {}): void {
  const L = o.len ?? 0.58, r = o.r ?? 0.0095, base = { bone, ao: '', at: o.at ?? ([0, 0, 0] as [number, number, number]), fine: o.fine }, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]), 'YXZ')), put = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.applyQuaternion(q), z = o.size ?? 1;
  b.add(put(rod(r, r, 0, L, 5, 0).rotateX(Math.PI / 2)), { ...base, mat: o.matShaft ?? M.birch, color: o.shaft ?? '#e3b980' });
  if (o.head !== false) {
    if (o.tip === 'match') b.add(put(ball(0.030, 8, 1, 1.35).translate(0, 0, L)), { ...base, mat: M.sulphur, color: '#d8321f' });
    else if (o.tip === 'needle') b.add(put(rod(0.010, 0.0008, 0, 0.15, 5, 0).rotateX(Math.PI / 2).translate(0, 0, L - 0.02)), { ...base, mat: M.steel, color: '#dfe7f2' });
    else { const w = o.tip === 'bolt' ? 0.030 : 0.030, l = o.tip === 'bolt' ? 0.090 : 0.105; b.add(put(lathe([[0, 0], [w * 0.9, 0.012, 0], [w * 0.7, 0.042, 0], [0, l]], 4).rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0, L - 0.02)), { ...base, mat: o.tip === 'steel' || o.tip === 'bolt' ? M.steel : M.brass, color: o.tip === 'steel' || o.tip === 'bolt' ? '#b9c3cf' : BRASS }); }
  }
  const n = o.vanes ?? 3; for (let i = 0; i < n; i++) b.add(put(plate([[0, 0], [0.020 * z, 0.040 * z], [0.112 * z, 0.040 * z], [0.136 * z, 0]], 0.008, 0).rotateY(-Math.PI / 2).translate(0, r * 0.4, 0.012).rotateZ((i * Math.PI * 2) / n)), { ...base, mat: M.flat, color: o.tint ? '#ffffff' : o.fletch ?? '#f7efe0', tint: !!o.tint });
}
/** Pair of bow limbs built from a side profile; they bend through the limb bones. */
export function bowLimbs(b: FigureBuilder, w: WeaponDef, o: { mat: number; color: PartOpts['color']; pts: P3[]; r: (t: number) => number; flat?: number; seg?: number; steps?: number; pat?: PartOpts['pat']; pal?: PartOpts['pal']; tint?: boolean }): void {
  for (const sg of [1, -1]) { const tipY = w.tipU[1], lim = w.limbAt; b.add(tube(o.pts.map((p) => [p[0], p[1] * sg, p[2]] as P3), o.r, o.seg ?? 6, o.steps ?? 12, o.flat ?? 0.8, [0, 0, 1]), { bone: 'bow', bone2: sg > 0 ? 'limbU' : 'limbL', w: (_x, y) => { const t = (Math.abs(y) - lim * 0.6) / (tipY - lim * 0.6); return t <= 0 ? 0 : Math.min(1, Math.sqrt(t) * 1.02); }, mat: o.mat, color: o.color, ao: '', pat: o.pat, pal: o.pal, tint: o.tint }); }
}
/** a ribbon, tail or strip of cloth that follows a chain; f(t) = half width */
export function ribbon(b: FigureBuilder, chain: string, n: number, pts: P3[], f: (t: number) => number, o: Omit<PartOpts, 'bone' | 'abs' | 'skin'> & { side?: P3; thick?: number; cut?: number /* swallow tail */; nv?: number }): void {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), s = new THREE.Vector3(...(o.side ?? [1, 0, 0])).normalize();
  b.add(sheet((u, v, p) => { const k = o.cut ? 1 - o.cut * (1 - Math.abs(u * 2 - 1)) * smooth(0.55, 1, v) : 1; c.getPoint(clamp01(v * k), p); p.addScaledVector(s, (u * 2 - 1) * f(v)); }, 2, o.nv ?? n * 2 + 1, { thick: o.thick ?? 0.014 }), { ...o, bone: chain + '0', abs: true, skin: (_u, v): Skin => link(chain, n, v) });
}
/** two loops and a knot */
export function bowKnot(b: FigureBuilder, bone: string, at: P3, size: number, o: { rot?: [number, number, number]; color?: string; tint?: boolean; abs?: boolean }): void {
  for (const s of [1, -1]) b.add(sheet((u, v, p) => { const w = (0.20 + 0.80 * Math.sin(Math.min(1, v * 1.12) * Math.PI * 0.62)) * 0.42; p.set(s * v * 0.95, (u - 0.5) * 2 * w + v * 0.16, 0.10 * Math.sin(v * Math.PI)); }, 2, 3, { thick: 0.18, flip: s < 0 }), { bone, abs: o.abs, at: [...at], rot: o.rot, scale: size, mat: M.cloth, color: o.color, tint: o.tint, ao: '' });
  b.add(ball(0.24, 6, 1.1, 0.9), { bone, abs: o.abs, at: [...at], rot: o.rot, scale: size, mat: M.cloth, color: o.color, tint: o.tint, ao: '' });
}
export interface LockDef { pts: P3[]; w: number; th?: number; root?: number; belly?: number; blunt?: number; twist?: number; /** follows a chain */ chain?: [string, number]; from?: P3; seg?: number; steps?: number; /** where on the light band: default by height */ up?: P3 }
/** A head of hair out of locks. centre = middle of the skull (local to 'head') */
export function hair(b: FigureBuilder, locks: LockDef[], color: PartOpts['color'], d: Dims, o: { mat?: number; centre?: P3; ao?: string; /** elevation of the light band, 0 = level with the eyes, 1 = crown */ band?: number } = {}): void {
  const c = o.centre ?? [0, d.eyeY + 0.03, -0.01], n = d.neckY, ab = (p: P3): P3 => [p[0], p[1] + n, p[2]];
  for (const l of locks) b.add(lock(l.pts.map(ab), { w: l.w, th: l.th ?? 0.42, root: l.root, belly: l.belly, blunt: l.blunt, twist: l.twist, from: l.up ? undefined : ab(l.from ?? c), up: l.up, seg: l.seg ?? 6, steps: l.steps ?? 6 }), { bone: 'head', abs: true, skin: l.chain ? (_u, v): Skin => { const k = link(l.chain![0], l.chain![1], clamp01((v - 0.18) / 0.82)); const w = smooth(0.10, 0.42, v); return ['head', 'head', 0, k[0], k[1], k[2], w]; } : undefined, mat: o.mat ?? M.hair, color, ao: o.ao ?? 'head', aoMul: 0.8, crown: ab(c), band: o.band });
}
export { geo };
