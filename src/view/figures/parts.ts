/** Bits shared by several figures: hands, purse, hammer, coins, figurine base, arrows, strings. */
import * as THREE from 'three';
import { FigureBuilder, M, ball, lathe, plate, rbox, rod, tube, geo } from './builder';
import { blend, cone, ellipsoid, mesh, sphere, union, whittle, cut, plane, facet, type SDF } from './sdf';
import type { Dims, WeaponDef } from './figure';

export const BRASS = '#c8913f', TIN = '#b9bcbd', BIRCHW = '#dcb888';
/** Mitten hand with a thumb; origin = palm centre, arm comes from +Y. `s` size. */
export function hand(b: FigureBuilder, bone: string, side: 1 | -1, s: number, mat: number, color: string, carved = true): void {
  let f: SDF = blend(0.02 * s, ellipsoid([0, -0.012 * s, 0.004 * s], [0.050 * s, 0.062 * s, 0.056 * s]), cone([0, 0.02 * s, 0], [0, 0.075 * s, 0], 0.036 * s, 0.032 * s), cone([-side * 0.022 * s, 0.012 * s, 0.038 * s], [-side * 0.030 * s, -0.034 * s, 0.066 * s], 0.020 * s, 0.017 * s));
  if (carved) f = whittle(f, [0, 0, 0], 0.14 * s, { n: 26, depth: 0.004 * s, R: 0.16 * s, seed: 5 + side });
  b.add(mesh(f, [-0.09 * s, -0.09 * s, -0.08 * s], [0.09 * s, 0.10 * s, 0.10 * s], 0.0155 * s), { bone, mat, color, ao: bone, wear: 0.4 });
}
/** Round turned base that appears when a hero goes down: felt-green-free, plain oiled wood with a brass rim. */
export function base(b: FigureBuilder, wood = '#6b4128'): void {
  b.add(lathe([[0, -0.012], [0.315, -0.012, 0.012], [0.335, 0.004, 0.012], [0.330, 0.030, 0.010], [0.300, 0.040, 0.008], [0, 0.040]], 28), { bone: 'base', mat: M.darkwood, color: wood, ao: '', tex: (x, y, z) => [x * 0.9, z * 0.9, y] });
  b.add(lathe([[0.333, 0.006], [0.343, 0.010, 0.004], [0.343, 0.022, 0.004], [0.331, 0.026]], 28), { bone: 'base', mat: M.brass, color: BRASS, ao: '' });
}
export function props(b: FigureBuilder, d: Dims): void {
  const s = (d.armU + d.armL) / 0.36;
  // purse: gathered leather pouch, mouth at -X
  const bag = blend(0.03, ellipsoid([0.045, -0.005, 0], [0.072, 0.062, 0.062]), cone([-0.02, 0.018, 0], [-0.055, 0.026, 0], 0.026, 0.036)); b.add(mesh(cut(bag, sphere([-0.086, 0.032, 0], 0.036), 0.006), [-0.1, -0.09, -0.09], [0.13, 0.08, 0.09], 0.018), { bone: 'purse', mat: M.leather, color: '#7c4a28', ao: '', scale: s });
  b.add(new THREE.TorusGeometry(0.031, 0.006, 6, 16), { bone: 'purse', mat: M.thread, color: '#d8b060', at: [-0.030 * s, 0.021 * s, 0], rot: [0, Math.PI / 2, 0], ao: '', scale: s });
  for (const c of ['coin0', 'coin1', 'coin2']) { b.add(lathe([[0, -0.007], [0.034, -0.007, 0.003], [0.034, 0.007, 0.003], [0, 0.007]], 9), { bone: c, mat: M.brass, color: '#e0a845', ao: '' }); }
  // hammer: turned handle along hand's +Z … head up
  b.add(rod(0.013, 0.016, -0.08, 0.20, 8), { bone: 'hammer', mat: M.birch, color: BIRCHW, ao: '', rot: [Math.PI / 2 - 0.35, 0, 0], scale: s }); b.add(rbox(0.030, 0.030, 0.062, 0.010), { bone: 'hammer', mat: M.steel, color: '#8f9498', ao: '', at: [0, 0.072 * s, 0.185 * s], rot: [Math.PI / 2 - 0.35 - Math.PI / 2, 0, 0], scale: s });
}
/** String halves: unit cylinders along +Y, stretched between tip and nock. */
export function strings(b: FigureBuilder, r: number, color: string, mat: number = M.matte): void { for (const s of ['strU', 'strL']) b.add(lathe([[r, 0, 0], [r, 1, 0]], 5), { bone: s, mat, color, ao: '', tex: (x, y, z) => [x, y * 0.6, z] }); }
export const featherPoly = (l: number, h: number): [number, number][] => [[0, 0], [l * 0.10, h * 0.75], [l * 0.35, h], [l * 0.85, h * 0.86], [l, h * 0.30], [l, 0]];
/** Arrow lying along +Z with its nock at the origin. */
export function arrow(b: FigureBuilder, bone: string, o: { len?: number; r?: number; at?: [number, number, number]; rot?: [number, number, number]; shaft?: string; fletch?: string; tint?: boolean; tip?: 'brass' | 'steel' | 'match' | 'needle' | 'bolt'; ao?: string; head?: boolean; matShaft?: number; lite?: boolean } = {}): void {
  const L = o.len ?? 0.58, r = o.r ?? 0.0085, base = { bone, ao: o.ao ?? '', at: o.at ?? ([0, 0, 0] as [number, number, number]) }, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]), 'YXZ')), put = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.applyQuaternion(q);
  b.add(put(rod(r, r, 0, L, 7, 0.003).rotateX(Math.PI / 2)), { ...base, mat: o.matShaft ?? M.birch, color: o.shaft ?? '#d6ae7a' });
  if (o.head !== false) {
    if (o.tip === 'match') b.add(put(ball(0.024, 10, 1, 1.35).translate(0, 0, L)), { ...base, mat: M.sulphur, color: '#a3271a' });
    else if (o.tip === 'needle') b.add(put(rod(0.007, 0.0008, 0, 0.12, 7, 0.001).rotateX(Math.PI / 2).translate(0, 0, L - 0.02)), { ...base, mat: M.steel, color: '#c9ced2' });
    else b.add(put(lathe(o.tip === 'bolt' ? [[0, 0], [0.020, 0.004, 0.004], [0.020, 0.030, 0.006], [0, 0.085]] : [[0, 0], [0.012, 0.0, 0.002], [0.021, 0.022, 0.004], [0, 0.082]], o.tip === 'bolt' ? 4 : 6).rotateX(Math.PI / 2).translate(0, 0, L - 0.012)), { ...base, mat: o.tip === 'steel' || o.tip === 'bolt' ? M.steel : M.brass, color: o.tip === 'steel' || o.tip === 'bolt' ? '#8f979c' : BRASS });
  }
  for (let i = 0; i < 3; i++) b.add(put(plate(o.lite ? [[0, 0], [0.012, 0.030], [0.040, 0.040], [0.098, 0.035], [0.115, 0]] : featherPoly(0.115, 0.040), 0.007, 0.0025, 1).rotateY(-Math.PI / 2).translate(0, r * 0.6, 0.02).rotateZ((i * Math.PI * 2) / 3)), { ...base, mat: M.wool, color: i === 0 ? (o.tint ? '#ffffff' : '#c23b2a') : o.fletch ?? '#efe7d6', tint: i === 0 && o.tint });
  if (!o.lite) b.add(put(ball(r * 1.5, 7).translate(0, 0, 0.004)), { ...base, mat: M.horn, color: '#4a3524' });
}
/** Curved bow limb pair built from a side profile (y, z, half-width x, half-depth z); bends through the limb bones. */
export function bowLimbs(b: FigureBuilder, w: WeaponDef, o: { mat: number; color: string; pts: [number, number, number][]; r: (t: number) => number; flat?: number; seg?: number; box?: boolean; nock?: { mat: number; color: string } }): void {
  for (const sg of [1, -1]) {
    const pts = o.pts.map((p) => [p[0], p[1] * sg, p[2]] as [number, number, number]), g = tube(sg > 0 ? pts : pts, o.r, o.seg ?? 8, 18, o.flat ?? 0.8, [0, 0, 1]); const tipY = w.tipU[1], lim = w.limbAt;
    b.add(g, { bone: 'bow', bone2: sg > 0 ? 'limbU' : 'limbL', w: (_x, y) => { const t = (Math.abs(y) - lim * 0.6) / (tipY - lim * 0.6); return t <= 0 ? 0 : Math.min(1, Math.sqrt(t) * 1.02); }, mat: o.mat, color: o.color, ao: '', wear: 0.7 });
    if (o.nock) b.add(lathe([[0, -0.03], [0.014, -0.028, 0.004], [0.010, 0.02, 0.004], [0, 0.034]], 8), { bone: sg > 0 ? 'limbU' : 'limbL', at: [0, sg * (tipY - lim), w.tipU[2] + 0.006], rot: [sg * -0.32, 0, sg > 0 ? 0 : Math.PI], mat: o.nock.mat, color: o.nock.color, ao: '' });
  }
}
/** Dashed stitches following a closed or open 3D curve. */
export function stitches(b: FigureBuilder, bone: string, pts: THREE.Vector3[], n: number, o: { len?: number; r?: number; color: string; closed?: boolean; tint?: boolean; mat?: number; ao?: string; lift?: (p: THREE.Vector3) => THREE.Vector3 }): void {
  const c = new THREE.CatmullRomCurve3(pts, !!o.closed), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, du = (o.len ?? 0.55) / n / 2, A = c.getPointAt(Math.max(0, u - du)), M_ = c.getPointAt(u), B = c.getPointAt(Math.min(1, u + du)); if (o.lift) M_.add(o.lift(M_)); const g = tube([A.toArray(), M_.toArray(), B.toArray()], (t) => (o.r ?? 0.006) * Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * t)), 0.4), 4, 2), k = P.length / 3; P.push(...(g.attributes.position.array as unknown as number[])); N.push(...(g.attributes.normal.array as unknown as number[])); U.push(...(g.attributes.uv.array as unknown as number[])); for (const x of g.index!.array) I.push(x + k); g.dispose(); }
  b.add(geo(P, N, U, I).setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2).fill(-1), 2)), { bone, mat: o.mat ?? M.thread, color: o.color, tint: o.tint, ao: o.ao ?? '' });
}
export { union, plane, facet };
