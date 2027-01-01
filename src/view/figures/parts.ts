/** Bits shared by several figures: head, hands, limbs, boots, purse, hammer, coins, arrows, bows, strings, bows of ribbon. */
import * as THREE from 'three';
import { FigureBuilder, M, ball, geo, lathe, link, loft, lock, plate, rbox, rod, sheet, tube, type P3, type PartOpts, type Ring, type Skin } from './builder';
import type { Dims, WeaponDef } from './figure';
import { clamp01, lerp, smooth } from '@/core/math';

export const BRASS = '#e8b04a', WOOD = '#d9a869';
/** Bends the normals toward those of a ball: the shade then crosses a face or a head of hair as one calm curve. */
export function calm(g: THREE.BufferGeometry, c: P3, k: number, s: P3 = [1, 1, 1]): THREE.BufferGeometry { const P = g.attributes.position, N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { a.set((P.getX(i) - c[0]) / s[0], (P.getY(i) - c[1]) / s[1], (P.getZ(i) - c[2]) / s[2]).normalize(); b.fromBufferAttribute(N, i).lerp(a, k).normalize(); N.setXYZ(i, b.x, b.y, b.z); } return g; }

export interface HeadOpts { skin: string; /** half width of the cheeks and of the skull, how far the chin comes down, how pointed it is */ cheek?: number; skull?: number; chin?: number; jaw?: number; /** how wide the face stays between cheek and chin: 0.5 = a heart, 0.62 = an egg, 0.8 = square */ full?: number; ears?: boolean; neck?: number; kind?: number }
/**
 * Ten faces, not one egg with ten wigs. `was` = the cheek the hero file had while everybody shared one head: as long as it still says that, the shape here is used; a file that gives a cheek of its own decides for itself.
 * narrow and long: Ravn, Ylva · oval: Saga, Nål · heart: Linnea · round: Rune, Tora, Flint · firm jaw: Tinn · broad and short: Embla
 */
const FACES: Record<string, { was: number; cheek: number; jaw: number; chin: number; full: number; skull?: number }> = {
  linnea: { was: 0.220, cheek: 0.214, jaw: 0.036, chin: 0.004, full: 0.54 }, saga: { was: 0.218, cheek: 0.207, jaw: 0.046, chin: -0.003, full: 0.64 }, rune: { was: 0.224, cheek: 0.231, jaw: 0.060, chin: 0.026, full: 0.70 },
  tinn: { was: 0.220, cheek: 0.213, jaw: 0.090, chin: -0.002, full: 0.78 }, flint: { was: 0.222, cheek: 0.227, jaw: 0.044, chin: 0.022, full: 0.62 }, naal: { was: 0.216, cheek: 0.207, jaw: 0.034, chin: 0.004, full: 0.56 },
  tora: { was: 0.224, cheek: 0.230, jaw: 0.078, chin: 0.014, full: 0.72 }, embla: { was: 0.221, cheek: 0.223, jaw: 0.066, chin: 0.018, full: 0.68 }, ylva: { was: 0.217, cheek: 0.203, jaw: 0.052, chin: -0.012, full: 0.68 }, ravn: { was: 0.222, cheek: 0.200, jaw: 0.040, chin: -0.014, full: 0.60 },
};
/** The head all of them share the build of: big round skull, small chin, a flat front for the drawing. Local to the bone 'head' (its origin is the top of the neck). */
export function head(b: FigureBuilder, d: Dims, o: HeadOpts): void {
  const own = FACES[b.who]; if (own && (o.cheek === undefined || Math.abs(o.cheek - own.was) < 1e-6)) o = { ...o, ...own };
  const S = o.skull ?? 0.246, C = o.cheek ?? 0.226, y0 = o.chin ?? 0.012, J = o.jaw ?? 0.060, e = d.eyeY, T = d.topY;
  const R: Ring[] = [{ y: y0, w: 0, f: 0, b: 0, z: 0.085 }, { y: y0 + 0.010, w: J, f: 0.070, b: 0.060, z: 0.085 }, { y: lerp(y0, e, 0.26), w: lerp(J, C, o.full ?? 0.62), f: 0.150, b: 0.145, z: 0.045 }, { y: lerp(y0, e, 0.58), w: C * (0.965 + 0.10 * ((o.full ?? 0.62) - 0.62)), f: 0.196, b: 0.195, z: 0.016 }, { y: e, w: C * 1.02, f: 0.212, b: 0.226, z: 0.004 }, { y: lerp(e, T, 0.36), w: S, f: 0.222, b: 0.236, z: -0.002 }, { y: lerp(e, T, 0.68), w: S * 0.86, f: 0.196, b: 0.206, z: -0.006 }, { y: lerp(e, T, 0.90), w: S * 0.52, f: 0.120, b: 0.124, z: -0.008 }, { y: T, w: 0, f: 0, b: 0, z: -0.008 }];
  const g = calm(loft(R, { seg: 22, sub: 2 }), [0, e + 0.02, -0.02], 0.72, [1, 1.12, 1]);
  b.add(g, { bone: 'head', mat: o.kind ?? M.face, color: o.skin, ao: 'head', aoMul: 0.7, uv: (p) => [Math.atan2(p.x, p.z + 0.03) * 0.235, p.y - e] });
  b.add(rod(o.neck ?? 0.052, (o.neck ?? 0.052) * 0.95, -0.075, 0.07, 9), { bone: 'head', mat: M.skin, color: o.skin, ao: '', ink: 0.5, at: [0, 0, 0.004] });
  if (o.ears !== false) b.both((s) => { b.add(ball(0.040, 8, 1.35, 0.55), { bone: 'head', at: [s * (C + 0.004), e - 0.035, -0.012], rot: [0, s * -0.5, s * -0.18], mat: M.skin, color: o.skin, ao: '' }); });
}
/**
 * A hand: palm, thumb and four fingers in two pairs that the solver opens and closes (Pose gl, gr, pl, pr). Origin = middle of the palm, the arm comes from +Y, the palm looks at the body, the thumb forward.
 * `cuff`: a short stiff rim at the wrist, for gloves. `tips`: another colour (or glow) for the last joints.
 */
export function hand(b: FigureBuilder, side: 1 | -1, s: number, color: THREE.ColorRepresentation, mat: number = M.skin, tint = false, o: { cuff?: THREE.ColorRepresentation; tips?: THREE.ColorRepresentation; tipMat?: number; nails?: boolean } = {}): void {
  const t = side > 0 ? 'L' : 'R', bone = 'hand' + t, K = 0.020, base = { bone, mat, color, tint, ao: '', scale: s }, X = -side; // X = toward the palm
  b.add(loft([{ y: 0.060, w: 0.024, f: 0.027 }, { y: 0.030, w: 0.025, f: 0.035, z: 0.001 }, { y: 0.002, w: 0.025, f: 0.041, b: 0.039, x: X * 0.002 }, { y: -0.020, w: 0.020, f: 0.038, b: 0.036 }, { y: -0.032, w: 0 }], { seg: 7, sub: 1, top: true }), base);
  b.add(tube([[X * 0.006, 0.026, 0.026], [X * 0.018, 0.004, 0.047], [X * 0.026, -0.022, 0.052]], (q) => 0.0155 * Math.sqrt(1.05 - q * q * 0.7), 5, 3), { ...base, fine: true });
  const F: [number, number, string][] = [[0.0275, 0.066, 'point'], [0.0095, 0.073, 'point'], [-0.0090, 0.068, 'grip'], [-0.0270, 0.054, 'grip']];
  for (const [z, l, g] of F) b.add(tube([[0, 0, z * 0.92], [0, -l * 0.45, z], [0, -l, z * 0.96]], (q) => 0.0124 * (1 - 0.30 * q * q), 5, 3, 1.05, [1, 0, 0]), { bone: g + t, at: [0, K * (1 - s) + 0.004, 0], mat: o.tipMat ?? mat, color: o.tips ? (_p, _u, v) => (v > 0.55 ? o.tips! : color) : color, tint, ao: '', scale: s, ink: 0.45, fine: true, bone2: g + t + '2', w: (_x, y) => smooth(-0.014, -0.042, y) });
  if (o.cuff) b.add(loft([{ y: 0.040, w: 0.030, f: 0.032 }, { y: 0.048, w: 0.038, f: 0.040 }, { y: 0.082, w: 0.046, f: 0.048 }, { y: 0.088, w: 0.040, f: 0.042 }], { seg: 9, sub: 1, top: true }), { ...base, color: o.cuff, tint: false });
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
export interface BootOpts { color: string; /** height of the leg above the ankle */ shaft: number; /** half width of the sole, length from heel to tip */ w?: number; len?: number; /** radius at the ankle and at the top */ ankle?: number; top?: number; heel?: number; soleColor?: string; toe?: number; point?: number; mat?: number; /** soft creases over the instep, 0 = stiff */ crease?: number; /** a turned-down edge */ cuff?: { h: number; color?: string; tint?: boolean; mat?: number; out?: number }; /** a strap around the ankle */ strap?: string; /** a cap of metal over the toes */ cap?: string; pat?: PartOpts['pat']; pal?: PartOpts['pal'] }
/** A real boot: foot with a heel, a sole, and a soft leg that creases at the ankle and bends with it. Stands on the ground at rest. */
export function boot(b: FigureBuilder, d: Dims, side: 1 | -1, o: BootOpts): void {
  const t = side > 0 ? 'L' : 'R', w = o.w ?? 0.050, L = o.len ?? 0.150, H = d.ankleY, h = o.heel ?? 0.022, sole = 0.014, mat = o.mat ?? M.leather, r0 = o.ankle ?? 0.045, r1 = o.top ?? 0.056, c = o.crease ?? 1, x = side * d.hipW;
  shoe(b, side, { w, len: L, h: H - sole * 0.4, sole: 0, color: o.color, toe: o.toe ?? 0.012, mat, point: o.point ?? 0.25 });
  const S = o.soleColor ?? '#3b2620', P: [number, number][] = [[0, -0.060], [w * 0.80, -0.048], [w * 0.98, 0.0], [w * 0.86, L * 0.34], [w * 1.08, L * 0.66], [w * 0.66 * (1 - 0.4 * (o.point ?? 0.25)), L * 0.96], [0, L * 1.05]];
  b.add(plate([...P, ...P.slice(1, -1).reverse().map(([a, q]) => [-a, q] as [number, number])], sole, 0.003).rotateX(Math.PI / 2), { bone: 'foot' + t, at: [0, -H + sole * 0.5 + 0.002, 0], mat: M.flat, color: S, ao: '', fine: true });
  if (h > 0) b.add(loft([{ y: -H + 0.001, w: w * 0.80, f: 0.030, b: 0.036, e: 3, z: -0.022 }, { y: -H + h + 0.012, w: w * 0.88, f: 0.036, b: 0.042, e: 3, z: -0.018 }], { seg: 8, sub: 1, bot: true }), { bone: 'foot' + t, mat: M.flat, color: S, ao: '', fine: true });
  const y0 = H - 0.022, y1 = H + o.shaft, yy = (q: number): number => lerp(y0, y1, q), R = [{ y: yy(0), w: r0 * 1.04, f: r0 * 1.22, b: r0 * 1.04, z: 0.006 }, { y: yy(0.14), w: r0 * (1 - 0.06 * c), f: r0 * (1.02 - 0.04 * c), z: 0.001 }, { y: yy(0.24), w: r0 * (1 + 0.07 * c), f: r0 * (1.04 + 0.08 * c) }, { y: yy(0.36), w: r0 * (1 - 0.02 * c), f: r0 * (1 - 0.02 * c) }, { y: yy(0.66), w: lerp(r0, r1, 0.72), f: lerp(r0, r1, 0.72), b: lerp(r0, r1, 0.95) }, { y: yy(1), w: r1, f: r1 }];
  b.add(loft(R.map((q) => ({ ...q, x })), { seg: 10, sub: 1, wall: 0.008 }), { bone: 'legL' + t, abs: true, skin: (_u, _v, p): Skin => ['foot' + t, 'legL' + t, smooth(H - 0.012, H + 0.050, p.y)], mat, color: o.color, ao: '', pat: o.pat, pal: o.pal, uv: (_p, u, v) => [u, 1 - v] });
  const K = d.ankleY + d.legL; // rest height of the knee, origin of legL
  if (o.cuff) { const q = o.cuff, k = q.out ?? 0.010; b.add(loft([{ y: y1 - q.h, w: r1 + k * 1.3 }, { y: y1 - q.h * 0.5, w: r1 + k * 1.15 }, { y: y1, w: r1 + k * 0.7 }, { y: y1 + 0.007, w: r1 - 0.004 }], { seg: 10, sub: 1, wall: 0.006 }), { bone: 'legL' + t, at: [0, -K, 0], mat: q.mat ?? mat, color: q.color, tint: q.tint, ao: '' }); }
  if (o.strap) b.add(loft([{ y: H + 0.030, w: r0 * 1.04 }, { y: H + 0.034, w: r0 * 1.16 }, { y: H + 0.050, w: r0 * 1.16 }, { y: H + 0.054, w: r0 * 1.04 }], { seg: 9, sub: 1 }), { bone: 'legL' + t, at: [0, -K, 0], mat: M.leather, color: o.strap, ao: '', fine: true });
  if (o.cap) b.add(ball(w * 0.94, 8, 0.56, 1.0), { bone: 'foot' + t, at: [0, -H + sole + w * 0.30, L * 0.66], mat: M.steel, color: o.cap, ao: '', fine: true, keep: (p) => p.z > -0.006 && p.y > -w * 0.4 });
}
/** Folds of cloth for `loft({warp})`: n of them around, `k` how deep (share of the radius), deepest at the hem (v = 0) and gone at v = `up`. Uneven on purpose. */
export const folds = (n: number, k: number, up = 1, phase = 0) => (p: THREE.Vector3, a: number, v: number): void => { const q = k * Math.pow(Math.max(0, 1 - v / up), 1.4), s = 1 + q * (Math.sin(a * n + phase) + 0.35 * Math.sin(a * n * 2 + 1.3 + phase)); p.x *= s; p.z *= s; };
/** The same for a sheet: how far a point at (u, v) moves outward; v = 1 is the hem */
export const drape = (u: number, v: number, n: number, k: number): number => k * v * v * (Math.cos(u * 6.2832 * n) + 0.3 * Math.cos(u * 6.2832 * n * 2 + 1));
export function props(b: FigureBuilder, d: Dims): void {
  const s = (d.armU + d.armL) / 0.36;
  b.add(tube([[-0.066, 0.028, 0], [-0.030, 0.020, 0], [0.010, 0.004, 0], [0.060, -0.006, 0], [0.112, -0.006, 0]], (t) => (t < 0.25 ? lerp(0.042, 0.024, t * 4) : 0.024 + 0.046 * Math.sin(Math.PI * Math.min(1, (t - 0.25) / 0.80))), 9, 9), { bone: 'purse', mat: M.leather, color: '#9a5a30', ao: '', fine: true, scale: s });
  b.add(tube([[-0.036, 0.022, 0], [-0.024, 0.018, 0]], 0.029, 8, 1), { bone: 'purse', mat: M.flat, color: '#f3cf6a', ao: '', fine: true, scale: s });
  for (const c of ['coin0', 'coin1', 'coin2']) b.add(rod(0.034, 0.034, -0.007, 0.007, 8, 0), { bone: c, mat: M.brass, color: '#ffc94d', ao: '', fine: true });
  b.add(rod(0.013, 0.016, -0.08, 0.20, 6), { bone: 'hammer', mat: M.darkwood, color: '#9a6440', ao: '', fine: true, rot: [Math.PI / 2 - 0.35, 0, 0], scale: s }); b.add(rbox(0.034, 0.034, 0.066, 0.010), { bone: 'hammer', mat: M.steel, color: '#a9b3bf', ao: '', fine: true, at: [0, 0.072 * s, 0.185 * s], rot: [-0.35, 0, 0], scale: s });
}
/** String halves: unit cylinders along +Y, stretched between tip and nock. */
export function strings(b: FigureBuilder, r: number, color: string, mat: number = M.flat): void { for (const s of ['strU', 'strL']) b.add(lathe([[r, 0, 0], [r, 1, 0]], 4), { bone: s, mat, color, ao: '', ink: 0.35 }); }
/** Arrow lying along +Z with its nock at the origin. */
export function arrow(b: FigureBuilder, bone: string, o: { len?: number; r?: number; at?: [number, number, number]; rot?: [number, number, number]; shaft?: string; fletch?: string; tint?: boolean; tip?: 'brass' | 'steel' | 'bolt' | 'leaf'; head?: boolean; matShaft?: number; vanes?: number; size?: number; fine?: boolean } = {}): void {
  const L = o.len ?? 0.58, r = o.r ?? 0.0095, base = { bone, ao: '', at: o.at ?? ([0, 0, 0] as [number, number, number]), fine: o.fine }, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]), 'YXZ')), put = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.applyQuaternion(q), z = o.size ?? 1;
  b.add(put(rod(r, r, 0, L, 5, 0).rotateX(Math.PI / 2)), { ...base, mat: o.matShaft ?? M.flat, color: o.shaft ?? '#e3b980' });
  if (o.head !== false) { const w = 0.030, l = o.tip === 'bolt' ? 0.090 : 0.105; b.add(put(lathe([[0, 0], [w * 0.9, 0.012, 0], [w * 0.7, 0.042, 0], [0, l]], 4).rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0, L - 0.02)), { ...base, mat: o.tip === 'steel' || o.tip === 'bolt' ? M.steel : M.brass, color: o.tip === 'steel' || o.tip === 'bolt' ? '#b9c3cf' : BRASS }); }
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
