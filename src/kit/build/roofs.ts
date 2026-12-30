/** Roofs with individually laid coverings. Every shingle is its own bevelled part, laid on a (sagging, curved) slope function. */
import * as THREE from 'three';
import type { Batch, PartOpts } from '../batch';
import { Geo, beam, box, extrude, lathe, log, rrect, sheet, stone, sweep, tube, type V2, type V3 } from '../geo';
import { add3, cross3, mixc, norm3, place, shade, sub3, type Color, type Place } from './util';

export type Cover = 'shingle' | 'slate' | 'scale' | 'tile' | 'barrel' | 'thatch' | 'turf' | 'plank' | 'metal';
export interface CoverOpts {
  cover?: Cover; color?: Color;
  /** second colour some pieces lean towards */
  accent?: Color; accentAmount?: number;
  /** piece width and exposed length; defaults per covering */
  tileW?: number; tileL?: number;
  /** 0 neat … 1 neglected: gaps, slipped and crooked pieces */
  wear?: number;
  /** thick snow on top, 0..1 (thickness ≈ 0.45 × snow) + icicles */
  snow?: number;
  /** override surface preset, e.g. 'shingle.tar' */
  surface?: string;
}
const DEFC: Record<Cover, { s: string; color: string; w: number; l: number }> = {
  shingle: { s: 'shingle', color: '#9a7d63', w: 0.34, l: 0.34 }, slate: { s: 'slate', color: '#62686a', w: 0.42, l: 0.34 }, scale: { s: 'shingle.tar', color: '#3a2c22', w: 0.36, l: 0.35 }, tile: { s: 'terracotta', color: '#ad6243', w: 0.36, l: 0.42 }, barrel: { s: 'terracotta', color: '#c77a52', w: 0.34, l: 0.46 },
  thatch: { s: 'thatch', color: '#c9a86e', w: 0.4, l: 0.5 }, turf: { s: 'grass', color: '#7f9450', w: 1, l: 1 }, plank: { s: 'wood.old', color: '#8b7d6c', w: 0.36, l: 9 }, metal: { s: 'copper.patina', color: '#6fae98', w: 0.55, l: 9 },
};

/** A slope: P(u,v) with u metres along the eave (0 = middle), v metres up from the eave. half(v) = half width there. */
export interface Slope { P: (u: number, v: number) => V3; half: (v: number) => number; L: number; /** number of pieces shrinks with the width (cones) */ radial?: boolean }
const frameAt = (s: Slope, u: number, v: number): { p: V3; x: V3; n: V3; d: V3 } => { const e = 0.02, p = s.P(u, v), x = norm3(sub3(s.P(u + e, v), s.P(u - e, v))), up = norm3(sub3(s.P(u, Math.min(v + e, s.L)), s.P(u, v - e))); let n = norm3(cross3(x, up)); if (n[1] < 0) n = [-n[0], -n[1], -n[2]]; const d = cross3(x, n); return { p, x: d[1] > 0 ? [-x[0], -x[1], -x[2]] : x, n, d: d[1] > 0 ? [-d[0], -d[1], -d[2]] : d }; };
const basis = new THREE.Matrix4();

let scaleGeo: Geo[] | null = null;
function pieceGeo(c: Cover, w: number, l: number, t: number, topScale: number, R: Batch['rng']): Geo {
  // local frame: X across, Y out of the roof, Z down the slope; lower edge at +l/2
  if (c === 'tile') { const n = 6; const prof = (u: number): number => (u < 0.62 ? Math.sin((u / 0.62) * Math.PI) * 0.085 : -Math.sin(((u - 0.62) / 0.38) * Math.PI) * 0.028); const g = new Geo(); const up = 0.03; for (const [z, k] of [[-l / 2, 0], [l / 2 - 0.02, 1], [l / 2, 1]] as const) for (let i = 0; i <= n; i++) { const u = i / n; const y = prof(u) + up - (z === l / 2 ? 0.018 : 0) + k * 0; g.v((u - 0.5) * w * 1.08, y, z, 0, 1, 0, z, (u - 0.5) * w, y, 0, 0, 1, 2); } for (let i = 0; i <= n; i++) { const u = i / n; g.v((u - 0.5) * w * 1.08, prof(u) - 0.035, l / 2 - 0.004, 0, 0, 1, 0, (u - 0.5) * w, 0, 0, 0, 1, 2); } const W = n + 1; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = r * W + i; g.quad(a, a + W, a + W + 1, a + 1); } return g.smooth(55); }
  if (c === 'barrel') { const n = 6, g = new Geo(); for (const [z, r, k] of [[-l / 2, 0.42, 0], [l / 2 - 0.02, 0.5, 0], [l / 2, 0.47, 0], [l / 2 - 0.004, 0.36, 1]] as const) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; g.v(Math.cos(a) * w * r, Math.sin(a) * w * r * 0.86 - 0.02, z, 0, 1, 0, z, i * 0.07, k * 0.1, 0, 0, 1, 2); } const W = n + 1; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = r * W + i; g.quad(a + 1, a + W + 1, a + W, a); } return g.smooth(55); }
  if (c === 'scale') { if (!scaleGeo) scaleGeo = [0, 1, 2].map((k) => { const o: V2[] = [[-0.5, 0.5], [-0.5, -0.12], [-0.3, -0.38], [0, -0.52 - k * 0.02], [0.3, -0.38], [0.5, -0.12], [0.5, 0.5]]; return extrude(o, 1, { bevel: 0.0, smooth: 20, skipBack: true }); }); const g = extrude([[-w / 2, l * 0.5], [-w / 2, -l * 0.2], [-w * 0.3, -l * 0.42], [0, -l / 2], [w * 0.3, -l * 0.42], [w / 2, -l * 0.2], [w / 2, l * 0.5]], t, { bevel: 0.018, skipBack: true, grain: 'y', smooth: 20 }); return g.rot(-Math.PI / 2, 0, 0); }
  if (c === 'thatch') { const n = 5, g = new Geo(); const pf = [[-0.5, 0], [-0.42, 0.7], [-0.15, 1], [0.18, 0.95], [0.42, 0.65], [0.5, 0]]; for (const [z, k, q] of [[-l / 2, 0.5, 1], [l * 0.12, 1, 1], [l / 2 - 0.05, 0.95, 1.02], [l / 2, 0.72, 0.98], [l / 2 - 0.05, -0.1, 0.9]] as const) for (let i = 0; i <= n; i++) g.v(pf[i][0] * w * q * 1.25, pf[i][1] * t * k + (R.next() - 0.5) * 0.02, z + (k < 1 ? (R.next() - 0.5) * 0.07 : 0), 0, 1, 0, z, pf[i][0] * w, 0, 0, 1, 0, 1); const W = n + 1; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const a = r * W + i; g.quad(a, a + W, a + W + 1, a + 1); } return g.smooth(70); }
  return box(w, t, l, { grain: 'z', skip: ['-y', '-z'], bevel: Math.min(0.022, t * 0.36), wobble: t * 0.22, rng: R, taper: topScale === 1 ? undefined : [1, 1] });
}

/** Lay a covering on a slope. Used by all roofs; call it directly for odd shapes. */
export function lay(b: Batch, s: Slope, o: CoverOpts & { ridgeGap?: number } = {}): void {
  const c = o.cover ?? 'shingle', D = DEFC[c], R = b.rng, wear = o.wear ?? 0.25, surf = o.surface ?? D.s, col = o.color ?? D.color, acc = o.accent ?? (c === 'slate' ? '#6d6b6c' : c === 'tile' ? '#8f4a38' : shade(col, 0.72)), aa = o.accentAmount ?? 0.5;
  if (c === 'turf') { turf(b, s, o); return; }
  const W = o.tileW ?? D.w, E = Math.min(o.tileL ?? D.l, s.L); if (c === 'metal' || c === 'plank') { const n = Math.max(1, Math.round((s.half(0) * 2) / W)); const w = (s.half(0) * 2) / n; for (let i = 0; i < n; i++) { const u = (i + 0.5) * w - s.half(0); let L = s.L; while (L > 0.3 && s.half(L) < Math.abs(u) - w * 0.3) L -= 0.1; const seg = Math.max(1, Math.round(L / 0.8)); for (let k = 0; k < seg; k++) { const v = ((k + 0.5) / seg) * L, f = frameAt(s, u, v); basis.makeBasis(new THREE.Vector3(...f.x), new THREE.Vector3(...f.n), new THREE.Vector3(...f.d)).setPosition(f.p[0] + f.n[0] * 0.03, f.p[1] + f.n[1] * 0.03, f.p[2] + f.n[2] * 0.03); if (c === 'plank') { if (k % 2 === 0) { const L2 = Math.min(2, seg - k) / seg * L; const v2 = (k / seg) * L + L2 / 2, f2 = frameAt(s, u, v2); basis.makeBasis(new THREE.Vector3(...f2.x), new THREE.Vector3(...f2.n), new THREE.Vector3(...f2.d)).setPosition(...add3(f2.p, f2.n, 0.03 + (i % 2) * 0.045)); b.add(box(w * 1.06, 0.06, L2 + 0.05, { grain: 'z', skip: ['-y'], wobble: 0.012, rng: R }), surf, { m: basis.clone(), color: mixc(col, acc, R.next() * aa) }); } } else { b.add(box(w, 0.05, L / seg + 0.01, { grain: 'z', skip: ['-y'], bevel: 0.012 }), surf, { m: basis.clone(), color: col, jitter: 0.03 }); b.add(box(0.05, 0.12, L / seg + 0.02, { grain: 'z', skip: ['-y'], bevel: 0.016 }), surf, { m: basis.clone().multiply(new THREE.Matrix4().makeTranslation(w / 2, 0.03, 0)), color: col, jitter: 0.03 }); } } } if (o.snow) snowOn(b, s, o.snow); return; }
  const rows = Math.max(1, Math.round((s.L - (o.ridgeGap ?? 0.04)) / E)), ex = s.L / rows, thick = c === 'slate' ? 0.062 : c === 'thatch' ? 0.17 : c === 'scale' ? 0.075 : 0.08, over = c === 'thatch' ? 1.75 : c === 'barrel' || c === 'tile' ? 1.18 : 1.45;
  for (let r = 0; r < rows; r++) {
    const v0 = r * ex, hw = s.half(v0 + ex * 0.4); if (hw < 0.06) continue; const n = Math.max(1, Math.round((hw * 2) / W)), w = (hw * 2) / n, off = s.radial ? (r % 2 ? 0.5 : 0) + R.next() * 0.1 : c === 'tile' || c === 'barrel' ? 0 : r % 2 ? 0.5 : 0; const m = s.radial ? n : n + (off ? 1 : 0); const topS = s.radial ? s.half(Math.min(s.L, v0 + ex)) / hw : 1;
    for (let i = 0; i < m; i++) {
      let u0 = (i - off) * w - hw, u1 = u0 + w; if (!s.radial) { u0 = Math.max(u0, -hw); u1 = Math.min(u1, hw); } const pw = u1 - u0; if (pw < W * 0.22) continue; const jit = (R.next() - 0.5); const slip = R.next() < wear * 0.06 ? R.next() * ex * 0.35 : 0; if (R.next() < (wear - 0.45) * 0.08) continue;
      const len = ex * over * (1 + (c === 'thatch' ? 0.2 * jit : 0.05 * jit)), low = v0 - slip + (c === 'tile' || c === 'barrel' ? 0 : (R.next() - 0.5) * ex * 0.12 * (0.4 + wear)); const vm = low + len / 2, f = frameAt(s, (u0 + u1) / 2, Math.min(vm, s.L)); const p = vm > s.L ? add3(f.p, f.d, -(vm - s.L)) : f.p; const tilt = Math.atan2(thick * (c === 'thatch' ? 0.62 : 1.0), ex) * (c === 'tile' ? 0.75 : 1), yaw = (R.next() - 0.5) * (0.03 + 0.09 * wear) * (c === 'tile' || c === 'barrel' ? 0.4 : 1), lift = thick * 0.5 + (c === 'thatch' ? 0.02 : 0.02);
      basis.makeBasis(new THREE.Vector3(...f.x), new THREE.Vector3(...f.n), new THREE.Vector3(...f.d)).setPosition(p[0] + f.n[0] * lift, p[1] + f.n[1] * lift, p[2] + f.n[2] * lift).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt * 0.8 + (R.next() - 0.5) * 0.04 * wear, yaw, (R.next() - 0.5) * 0.05 * wear, 'YXZ')));
      let g = pieceGeo(c, pw * (c === 'thatch' ? 1.15 : 0.965), len, thick * (1 + 0.25 * jit), topS, R); if (s.radial && topS < 0.98 && c !== 'thatch') { const k = topS; g = g.warp((q) => { q[0] *= 1 + (k - 1) * Math.max(0, 0.5 - q[2] / len) * over * 0.75; }); }
      const hid = c === 'thatch' ? 0.4 : c === 'slate' ? 0.42 : c === 'tile' || c === 'barrel' ? 0.42 : 0.32; g.paint((_x, _y, z) => { const k = Math.min(1, hid + (1 - hid) * Math.max(0, z / len + 0.5) ** 0.8); return [k, k, k]; });
      b.add(g, surf, { m: basis, color: mixc(col, acc, R.next() ** 1.5 * aa), jitter: 0.13 } as PartOpts);
    }
  }
  if (o.snow) snowOn(b, s, o.snow);
}

/** surface over one slope, or over both slopes of a gable with a rounded ridge. i along the eave 0..1, j 0..1 (0..2 when two slopes) */
function blanket(s: Slope, s2: Slope | null, t: (u: number, v: number, i: number, j: number) => number, eave: number): (i: number, j: number) => V3 {
  return (i, j) => { const back = s2 && j > 1, S = back ? s2 : s, q = j > 1 ? 2 - j : j, v = -eave + q * (S.L + eave), vv = Math.max(0, v), h = S.half(vv) + (eave ? 0.05 : 0), u = (i * 2 - 1) * h; const f = frameAt(S, u, vv); let n = f.n; if (s2) { const k = Math.max(0, Math.min(1, (vv / S.L - 0.72) / 0.28)); n = norm3([n[0] * (1 - k), n[1] * (1 - k) + k, n[2] * (1 - k)]); } const p = add3(add3(f.p, n, t(u, vv, i, q)), f.d, v < 0 ? -v : 0); return p; };
}
const facesUp = (s: Slope): boolean => { const v = s.L * 0.4, x = sub3(s.P(0.05, v), s.P(-0.05, v)), up = sub3(s.P(0, v + 0.05), s.P(0, v)); return cross3(x, up)[1] > 0; };
/** Lumpy sod with grass tufts and flowers. */
function turf(b: Batch, s: Slope, o: CoverOpts, s2: Slope | null = null): void {
  const R = b.rng, col = o.color ?? DEFC.turf.color, nu = Math.max(4, Math.round(s.half(0) * 2 / 0.5)), nv = Math.max(3, Math.round(s.L / 0.45)); const ph = R.next() * 9; const lump = (u: number, v: number): number => 0.2 + 0.05 * Math.sin(u * 2.1 + ph) * Math.sin(v * 2.7 + ph * 2) + 0.035 * Math.sin(u * 5.3 + v * 3.1);
  const f = blanket(s, s2, (u, v, i, j) => lump(u, v) * Math.min(1, Math.min(i, 1 - i) * nu * 0.9 + 0.35, j * nv * 0.8 + 0.45), 0), jm = s2 ? 2 : 1, up = facesUp(s);
  b.add(sheet(nu, nv * jm, (i, j) => f(up ? i : 1 - i, j * jm), { thick: 0.2, map: 'tri' }), o.surface ?? 'grass', { color: col, top: 'none' });
  const n = Math.round(s.L * s.half(0) * 2 * 12 * jm); for (let k = 0; k < n; k++) { const j = R.next() * jm, i = R.next() < 0.2 ? (R.next() < 0.5 ? 0.01 : 0.99) : R.next(); const p = f(i, j); tuft(b, p, { h: R.range(0.14, 0.34), color: mixc(col, R.next() < 0.3 ? '#c3b264' : '#a3b85a', R.next() * 0.7), blades: R.next() < 0.4 ? 2 : 3 }); if (R.next() < 0.05) b.add(stone(0.07, 0.05, 0.07, { rng: R, detail: 2, round: 1 }), 'matte', { at: add3(p, [0, 0.27, 0]), color: R.pick(['#fff4e0', '#f2c230', '#c8a2e8']) }); }
}
/** A small tuft of grass blades (3 blades, 9 tris) for roofs, cracks and planters. */
export function tuft(b: Batch, p: V3, o: { h?: number; color?: Color; blades?: number } = {}): void {
  const R = b.rng, g = new Geo(), h = o.h ?? 0.25; for (let k = 0; k < (o.blades ?? 3); k++) { const a = R.next() * 6.283, w = 0.02 + R.next() * 0.018, l = R.range(0.25, 0.65) * h, hh = h * R.range(0.7, 1.15), sx = Math.cos(a), sz = Math.sin(a); const q = (r: number, y: number, s: number): number => g.v(sx * r - sz * s, y, sz * r + sx * s, sx * 0.25, 0.95, sz * 0.25, r, y, s, 0, 1, 0, 2); const o0 = R.next() * 0.05; const A = q(o0, -0.03, -w), B = q(o0, -0.03, w), C = q(o0 + l * 0.35, hh * 0.6, -w * 0.8), D = q(o0 + l * 0.35, hh * 0.6, w * 0.8), E = q(o0 + l, hh, 0); g.tri(A, D, B); g.tri(A, C, D); g.tri(C, E, D); g.tri(A, B, D); g.tri(A, D, C); g.tri(C, D, E); }
  b.add(g, 'moss', { at: p, color: o.color ?? '#8d9c4e', jitter: 0.12, top: 'none' });
}

/** Thick rounded snow lying on a slope (or over both slopes of a gable), bulging over the eave, with icicles. */
export function snowOn(b: Batch, s: Slope, amount: number, icicles = true, s2: Slope | null = null): void {
  const R = b.rng, T = 0.12 + 0.36 * amount, nu = Math.max(6, Math.round(s.half(0) * 2 / 0.38)), nv = Math.max(4, Math.round(s.L / 0.36)), ph = R.next() * 9, jm = s2 ? 2 : 1, up = facesUp(s);
  const f = blanket(s, s2, (u, v, i, j) => { const ed = Math.min(1, Math.min(i, 1 - i) * nu * 0.55), lo = Math.min(1, j * nv * 0.5); return 0.05 + T * (0.25 + 0.75 * Math.sqrt(ed) * Math.sqrt(0.15 + 0.85 * lo)) * (1 + 0.24 * Math.sin(u * 1.7 + ph) * Math.sin(v * 2.3 + ph * 1.7)); }, 0.14);
  b.add(sheet(nu, nv * jm, (i, j) => { const p = f(up ? i : 1 - i, j * jm); if (j === 0 || (s2 && j === 1)) p[1] -= 0.05 + 0.05 * Math.sin(p[0] * 3 + ph); return p; }, { thick: T * 0.55, map: 'tri' }), 'snow', { top: 'none', color: '#f3f7fd' });
  if (icicles && !s.radial) for (const S of s2 ? [s, s2] : [s]) { const n = Math.round(S.half(0) * 2 * 2.2); for (let k = 0; k < n; k++) { const u = (R.next() * 2 - 1) * S.half(0) * 0.96, q = frameAt(S, u, 0), l = R.range(0.1, 0.5) * (0.4 + amount); const p = add3(q.p, q.d, 0.1); b.add(lathe([[0, -l], [0.012, -l * 0.8], [0.03, -l * 0.3], [0.045, 0.02], [0, 0.06]], 5, { bevel: 0 }), 'ice', { at: [p[0], p[1] - 0.02, p[2]], color: '#d8eefa', top: 'none' }); } }
}

export interface RoofOpts extends Place, CoverOpts {
  /** size of the walls below: w along the ridge (X), d across (Z) */
  w: number; d: number;
  /** ridge height above the wall top */
  rise?: number;
  /** how far it sticks out: past the gables, past the long walls */
  overGable?: number; overEave?: number;
  /** middle of the ridge hangs down */
  sag?: number;
  /** concave curve of the slope 0..1 (0.35 = bell-cast, 0.7 = East Asian) and lifted corners */
  curve?: number; lift?: number;
  /** bargeboards along the gable edges, ridge cap, rafter tails */
  barge?: Color | false; ridge?: boolean; rafters?: boolean;
  /** colour of the timber underneath */
  timber?: Color;
  /** crossed or carved gable ornament */
  finial?: 'none' | 'cross' | 'dragon' | 'spear' | 'ball';
}
const slopeProfile = (o: RoofOpts): { P: (sx: number, t: number, u: number, hw: number) => V3; rise: number; L: number; run: number; oe: number } => {
  const rise = o.rise ?? o.d * 0.5, oe = o.overEave ?? 0.4, half = o.d / 2, run = half + oe, k = o.curve ?? 0, sag = o.sag ?? 0.05, lift = o.lift ?? 0; const m = rise / half; const y = (h: number): number => rise - m * h * (1 + k * 0) + k * (-rise * 0.55 * Math.sin((Math.PI * Math.min(h, half)) / half) * 0.5 + (h > half ? (h - half) * m * 0.55 : 0));
  return { rise, run, oe, L: Math.hypot(run, m * run), P: (sz, t, u, hw) => { const h = run * (1 - t); const c = Math.abs(u) / hw; return [u, y(h) - sag * (1 - c * c) * (0.35 + 0.65 * t) + lift * c ** 4 * (1 - t) ** 2, sz * h]; } };
};
/** Height of a gable roof's underside above the wall top, d-wise distance x from the middle: feed it to wall({ topLine }). */
export const roofLine = (o: RoofOpts): ((x: number) => number) => { const pr = slopeProfile(o), half = o.d / 2 + pr.oe; return (x) => pr.P(1, 1 - Math.min(1, Math.abs(x) / half), o.w / 2, o.w / 2 + (o.overGable ?? 0.35))[1] - 0.1; };
/**
 * Gabled roof. Origin: centre of the building at wall-top height; ridge along X.
 */
export function gableRoof(b: Batch, o: RoofOpts): void {
  place(b, o, () => {
    const pr = slopeProfile(o), hw = o.w / 2 + (o.overGable ?? 0.35), c = o.cover ?? 'shingle', timber = o.timber ?? '#6b4e35', R = b.rng; const heavy = c === 'thatch' || c === 'turf';
    const slopes: Slope[] = [1, -1].map((sz) => ({ P: (u, v) => pr.P(sz, v / pr.L, u, hw), half: () => hw, L: pr.L }));
    // sarking (closed underside) + rafter tails
    const nu = Math.max(2, Math.round(hw)), nv = o.curve ? 6 : 2; for (const sz of [1, -1]) b.add(sheet(nu, nv, (i, j) => { const p = pr.P(sz, j, (i * 2 - 1) * hw * sz, hw); return p; }, { thick: 0.09, map: 'tri' }), 'wood.rough', { color: c === 'barrel' || c === 'tile' ? '#8a5a42' : timber });
    if (o.rafters !== false) for (const sz of [1, -1]) { const n = Math.max(3, Math.round(o.w / 0.8)); for (let k = 0; k <= n; k++) { const u = (k / n - 0.5) * (o.w - 0.16); const a = add3(pr.P(sz, 0.015, u, hw), [0, -0.16, 0]), e = add3(pr.P(sz, Math.min(0.5, (pr.oe + 0.35) / pr.run), u, hw), [0, -0.16, 0]); b.add(beam(a, e, 0.12, 0.13, { rng: R }), 'wood.rough', { color: timber }); } }
    if (c === 'turf') turf(b, slopes[0], o, slopes[1]); else for (const s of slopes) lay(b, s, { ...o, snow: 0 });
    const top = (u: number): V3 => add3(pr.P(1, 1, u, hw), [0, heavy ? 0.16 : 0.05, 0]);
    if (o.ridge !== false) {
      if (c === 'thatch') { const n = Math.round(hw * 2 / 0.3); for (let k = 0; k < n; k++) { const u = ((k + 0.5) / n * 2 - 1) * hw; b.add(sheet(6, 1, (i, j) => { const a = (i - 0.5) * 2.1, r = 0.34; return [(j - 0.5) * 0.36 + (R.next() - 0.5) * 0.02, Math.cos(a) * r - 0.2, Math.sin(a) * r * 1.25]; }, { thick: 0.12 }), 'thatch', { at: top(u), color: mixc(o.color ?? '#c9a86e', '#8a744c', 0.3 + R.next() * 0.3), tex: 0.9 }); } for (const sz of [1, -1]) b.add(tube([-1, -0.5, 0, 0.5, 1].map((q) => add3(top(q * hw), [0, -0.06, sz * 0.38])), 0.03, { around: 5 }), 'wood.old'); for (let k = 0; k < hw * 2.4; k++) { const u = (k / (hw * 2.4) * 2 - 1) * hw * 0.96, p = top(u); b.add(beam(add3(p, [-0.12, -0.12, -0.42]), add3(p, [0.12, 0.2, 0.02]), 0.04, 0.04), 'wood.old'); b.add(beam(add3(p, [-0.12, -0.12, 0.42]), add3(p, [0.12, 0.2, -0.02]), 0.04, 0.04), 'wood.old'); } }
      else if (c === 'turf') { /* the sod simply meets */ }
      else if (c === 'tile' || c === 'barrel' || c === 'slate') { const n = Math.round(hw * 2 / 0.45), surf = c === 'slate' ? 'terracotta' : 'terracotta', col = c === 'slate' ? shade(o.color ?? '#62686a', 0.85) : o.color ?? DEFC[c].color; for (let k = 0; k < n; k++) { const u = ((k + 0.5) / n * 2 - 1) * hw; b.add(sheet(6, 1, (i, j) => { const a = (i - 0.5) * 2.6, r = (0.17 + j * 0.02) * Math.min(1, 0.45 + o.d * 0.16); return [(j - 0.5) * (2 * hw / n + 0.06), Math.cos(a) * r - 0.04, Math.sin(a) * r]; }, { thick: 0.04 }), c === 'slate' ? 'slate' : surf, { at: top(u), color: col, jitter: 0.1 }); } }
      else { for (const sz of [1, -1]) { const a = Math.atan2(pr.rise, o.d / 2); const n = Math.max(1, Math.round(hw * 2 / 2.4)); for (let k = 0; k < n; k++) { const u0 = (k / n * 2 - 1) * hw, u1 = ((k + 1) / n * 2 - 1) * hw; const p0 = top(u0), p1 = top(u1); b.add(beam([u0 - 0.02, p0[1] - 0.02, sz * 0.09], [u1 + 0.02, p1[1] - 0.02, sz * 0.09], 0.25, 0.055, { up: [0, Math.cos(a), sz * Math.sin(a)], rng: R, wobble: 0.01 }), c === 'metal' ? 'copper.patina' : c === 'scale' ? 'wood.tar' : 'wood.old', { color: c === 'metal' ? o.color : undefined }); } } }
    }
    if (o.barge !== false) for (const sx of [1, -1]) {
      const col = o.barge ?? '#e8e0d0', surf = o.barge ? 'wood.paint' : 'wood.old'; const n = o.curve ? 7 : 2;
      for (const sz of [1, -1]) { const pts: V3[] = []; for (let k = 0; k <= n; k++) pts.push(add3(pr.P(sz, k / n * 1.0, sx * hw, hw), [sx * 0.04, -0.03 + (heavy ? 0.03 : 0), 0])); if (n === 2) { b.add(beam(pts[0], add3(pts[2], [0, 0, 0]), 0.07, 0.27, { rng: R }), surf, { color: o.barge === undefined ? timber : col }); b.add(beam(add3(pts[0], [sx * 0.03, 0.15, 0]), add3(pts[2], [sx * 0.03, 0.15, 0]), 0.14, 0.06, { rng: R }), surf, { color: o.barge === undefined ? timber : col }); } else b.add(sweep(rrect(0.08, 0.28), pts, { seg: 10 }), surf, { color: o.barge === undefined ? timber : col }); }
      const p = add3(pr.P(1, 1, sx * hw, hw), [sx * 0.05, 0, 0]); const fc = o.barge === undefined ? timber : col;
      if (o.finial === 'cross') { const a = Math.atan2(pr.rise, o.d / 2); for (const sz of [1, -1]) b.add(extrude([[0, -0.09], [0.55, -0.07], [0.72, 0.1], [0.62, 0.12], [0.5, 0.07], [0, 0.09]], 0.07, { bevel: 0.018 }), surf, { m: new THREE.Matrix4().makeTranslation(p[0] + sx * 0.02 * (sz + 1), p[1] - 0.03, p[2]).multiply(new THREE.Matrix4().makeRotationY(sz > 0 ? Math.PI / 2 : -Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(a)), color: fc }); }
      if (o.finial === 'dragon') dragonHead(b, { at: p, rot: sx > 0 ? 0 : Math.PI, scale: 0.9, color: o.barge ? col : timber });
      if (o.finial === 'spear' || o.finial === 'ball') b.add(lathe(o.finial === 'ball' ? [[0, -0.1], [0.06, -0.1], [0.05, 0.3], [0.1, 0.34], [0.12, 0.45], [0.07, 0.56], [0, 0.6]] : [[0, -0.1], [0.05, -0.1], [0.04, 0.35], [0.09, 0.42], [0.03, 0.5], [0, 0.9]], 8), o.barge ? 'wood.paint' : 'wood.old', { at: p, color: fc });
    }
    if (c === 'turf') for (const sz of [1, -1]) { const y = pr.P(sz, 0, 0, hw); b.add(log(hw * 2 + 0.1, 0.11, 0.1, { rng: R }), 'log.old', { at: add3(y, [0, 0.12, sz * 0.02]) }); for (let k = 0; k < Math.round(hw * 1.6); k++) { const u = (R.next() * 2 - 1) * hw * 0.9; b.add(box(0.06, 0.3, 0.05), 'wood.old', { at: add3(y, [u, 0.1, sz * 0.14]), rot: [sz * 0.2, 0, 0] }); } b.add(box(hw * 2, 0.03, 0.12), 'birch', { at: add3(y, [0, 0.01, sz * 0.04]) }); }
    if (o.snow) snowOn(b, slopes[0], o.snow, true, slopes[1]);
  });
}

/** Single slope against a wall: porches, sheds, lean-tos, dormer sheds. Origin on the wall at the roof's top edge; falls `drop` over `d` toward +Z. */
export function leanRoof(b: Batch, o: Place & CoverOpts & { w: number; d: number; drop?: number; timber?: Color; barge?: Color | false; rafters?: boolean; curve?: number }): void {
  place(b, o, () => { const drop = o.drop ?? o.d * 0.45, L = Math.hypot(o.d, drop), hw = o.w / 2, tm = o.timber ?? '#6b4e35', k = o.curve ?? 0, c = o.cover ?? 'shingle'; const s: Slope = { L, half: () => hw, P: (u, v) => { const t = v / L; return [u, -drop * (1 - t) - k * drop * 0.3 * Math.sin(Math.PI * t), o.d * (1 - t)]; } };
    b.add(sheet(Math.max(2, Math.round(hw)), k ? 6 : 2, (i, j) => s.P((i * 2 - 1) * hw, j * L), { thick: 0.08, map: 'tri' }), 'wood.rough', { color: tm }); lay(b, s, o); if (o.rafters !== false) { const n = Math.max(2, Math.round(o.w / 0.8)); for (let q = 0; q <= n; q++) { const u = (q / n - 0.5) * (o.w - 0.2); b.add(beam(add3(s.P(u, 0.03), [0, -0.13, 0]), add3(s.P(u, L - 0.03), [0, -0.13, 0]), 0.09, 0.1, { rng: b.rng }), 'wood.rough', { color: tm }); } }
    if (o.barge !== false) for (const sx of [1, -1]) b.add(beam(add3(s.P(sx * (hw + 0.03), 0), [0, 0.02, 0]), add3(s.P(sx * (hw + 0.03), L), [0, 0.02, 0]), 0.07, c === 'thatch' || c === 'turf' ? 0.32 : 0.24, { rng: b.rng }), o.barge ? 'wood.paint' : 'wood.old', { color: o.barge ?? tm }); });
}
/** Hipped or pyramid roof (ridge = 0 length when w == d). Curve + lift give pagoda eaves. Origin: centre at wall-top height. */
export function hipRoof(b: Batch, o: RoofOpts & { /** length of the ridge along X; default w − d */ ridgeLen?: number; /** cut the roof off below the peak and leave a flat top (for stacked tiers), 0..1 */ cut?: number }): void {
  place(b, o, () => {
    const R = b.rng, oe = o.overEave ?? 0.45, rise = o.rise ?? o.d * 0.45, k = o.curve ?? 0, lift = o.lift ?? 0, rl = Math.max(0, o.ridgeLen ?? o.w - o.d) / 2, HX = o.w / 2 + oe, HZ = o.d / 2 + oe, cut = 1 - (o.cut ?? 0), c = o.cover ?? 'shingle', timber = o.timber ?? '#6b4e35';
    const y0 = (-rise * oe) / (o.d / 2) * (1 - 0.65 * k), prof = (t: number): number => y0 + (rise - y0) * (t - k * 0.62 * Math.sin(Math.PI * t) * 0.5 * (1.25 - 0.5 * t)); const corner = (e: number, t: number): number => lift * Math.abs(e) ** 5 * (1 - t) ** 2;
    const mk = (side: number): Slope => { const long = side % 2 === 0, sg = side < 2 ? 1 : -1; const H = long ? HX : HZ, inner = long ? rl : 0, out = long ? HZ : HX, inn = long ? 0 : rl; const L = Math.hypot(out - inn, rise - y0) * (1 + 0.04 * k); const half = (v: number): number => { const t = Math.min(1, v / L); return H + (inner - H) * t; };
      return { L: L * cut, half, P: (u, v) => { const t = v / L, h = Math.max(half(v), 0.001), r = out + (inn - out) * t, y = prof(t) + corner(Math.min(1.05, Math.abs(u) / h), t); return long ? [u * sg, y, sg * r] : [sg * r, y, -u * sg]; } }; };
    for (let sd = 0; sd < 4; sd++) { const s = mk(sd); b.add(sheet(k ? 10 : 3, k ? 8 : 2, (i, j) => { const v = j * s.L; return s.P((i * 2 - 1) * s.half(v), v); }, { thick: 0.09, map: 'tri' }), 'wood.rough', { color: c === 'barrel' || c === 'tile' ? '#8a5a42' : timber }); lay(b, s, { ...o, snow: 0 }); if (o.snow) snowOn(b, s, o.snow);
      if (o.rafters !== false) { const H = s.half(0) - oe * 0.9, n = Math.max(2, Math.round(H * 2 / 0.6)); for (let q = 0; q <= n; q++) { const u = (q / n * 2 - 1) * H; b.add(beam(add3(s.P(u, 0.03), [0, -0.15, 0]), add3(s.P(u, Math.min(s.L, oe * 1.3)), [0, -0.15, 0]), 0.1, 0.1, { rng: R }), 'wood.rough', { color: timber }); } } }
    // hips
    if (o.ridge !== false) { const hipSurf = c === 'slate' ? 'slate' : c === 'tile' || c === 'barrel' ? 'terracotta' : c === 'metal' ? 'copper.patina' : 'wood.old', col = o.color ? shade(o.color, 0.85) : undefined; for (const sx of [1, -1]) for (const sz of [1, -1]) { const pts: V3[] = []; const n = 8; for (let q = 0; q <= n; q++) { const t = (q / n) * cut; pts.push([sx * (HX + (rl - HX) * t), prof(t) + lift * (1 - t) ** 2 + 0.07, sz * HZ * (1 - t)]); } b.add(sweep([[0.13, -0.05], [0.12, 0.05], [0, 0.11], [-0.12, 0.05], [-0.13, -0.05]], pts, { seg: 10, crease: 30 }), hipSurf, { color: col }); if (lift > 0.1) b.add(sweep([[0.09, -0.05], [0.08, 0.05], [0, 0.09], [-0.08, 0.05], [-0.09, -0.05]], [pts[0], add3(pts[0], [sx * 0.18, 0.08, sz * 0.18]), add3(pts[0], [sx * 0.26, 0.24, sz * 0.26])], { seg: 5, scale: (t) => 1 - 0.7 * t }), hipSurf, { color: col }); }
      if (rl > 0.05 && cut > 0.99) b.add(sweep([[0.16, -0.08], [0.14, 0.08], [0.06, 0.16], [-0.06, 0.16], [-0.14, 0.08], [-0.16, -0.08]], [[-rl - 0.1, rise + 0.08, 0], [rl + 0.1, rise + 0.08, 0]], { crease: 30, smooth: false }), hipSurf, { color: col }); }
    if (o.finial && o.finial !== 'none' && cut > 0.99) b.add(lathe([[0, -0.1], [0.12, -0.05], [0.1, 0.1], [0.16, 0.18], [0.05, 0.28], [0.12, 0.42], [0.04, 0.56], [0, 0.85]], 10), 'gold', { at: [0, rise + 0.08, 0] });
  });
}

/** Cone, spire, bell or onion roof for towers. Origin: centre at wall-top height. */
export function coneRoof(b: Batch, o: Place & CoverOpts & { r: number; h: number; over?: number; /** 0 straight … 1 strongly flared at the eave */ flare?: number; /** polygonal plan, e.g. 6 or 8 */ sides?: number; /** own silhouette: [radius, height][] from the eave up */ profile?: V2[]; finial?: 'none' | 'ball' | 'vane' | 'spear'; timber?: Color }): void {
  place(b, o, () => {
    const R0 = o.r + (o.over ?? 0.35), fl = o.flare ?? 0.35, c = o.cover ?? 'slate', y0 = -(o.over ?? 0.35) * 0.55; let pr: V2[];
    if (o.profile) { const cv = new THREE.SplineCurve(o.profile.map((p) => new THREE.Vector2(...p))); pr = cv.getSpacedPoints(24).map((p) => [Math.max(0.02, p.x), p.y]); } else { pr = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pr.push([Math.max(0.02, R0 * (1 - t) * (1 - fl * 0.55 * Math.sin(Math.PI * t) * (1 - t * 0.4))), y0 + (o.h - y0) * t]); } }
    const cum = [0]; for (let k = 1; k < pr.length; k++) cum.push(cum[k - 1] + Math.hypot(pr[k][0] - pr[k - 1][0], pr[k][1] - pr[k - 1][1])); const L = cum[cum.length - 1]; const at = (v: number): V2 => { const q = Math.max(0, Math.min(L, v)); let k = 0; while (k < cum.length - 2 && cum[k + 1] < q) k++; const f = (q - cum[k]) / (cum[k + 1] - cum[k] || 1); return [pr[k][0] + (pr[k + 1][0] - pr[k][0]) * f, pr[k][1] + (pr[k + 1][1] - pr[k][1]) * f]; };
    const sd = o.sides ?? 0; const poly = (a: number): number => (sd ? Math.cos(Math.PI / sd) / Math.cos((((a % (2 * Math.PI / sd)) + 2 * Math.PI / sd) % (2 * Math.PI / sd)) - Math.PI / sd) : 1);
    if (sd) { for (let q = 0; q < sd; q++) { const a0 = ((q + 0.5) / sd) * 2 * Math.PI, s: Slope = { L, half: (v) => at(v)[0] * Math.sin(Math.PI / sd), P: (u, v) => { const [r, y] = at(v), d = r * Math.cos(Math.PI / sd); return [Math.sin(a0) * d + Math.cos(a0) * u, y, Math.cos(a0) * d - Math.sin(a0) * u]; } }; lay(b, s, { ...o, cover: c, snow: 0 }); if (o.snow) snowOn(b, s, o.snow, false); const a1 = (q / sd) * 2 * Math.PI; const pts: V3[] = []; for (let k = 0; k <= 10; k++) { const [r, y] = at((k / 10) * L); pts.push([Math.sin(a1) * r, y + 0.07, Math.cos(a1) * r]); } b.add(tube(pts, 0.07, { around: 6, map: 'tri' }), c === 'metal' ? 'copper.patina' : c === 'slate' ? 'slate' : 'wood.old', { color: c === 'metal' ? o.color : undefined }); } }
    else { const s: Slope = { L: L - 0.05, radial: true, half: (v) => at(v)[0] * Math.PI, P: (u, v) => { const [r, y] = at(v), a = u / Math.max(r, 0.001); return [Math.sin(a) * r, y, Math.cos(a) * r]; } }; lay(b, s, { ...o, cover: c, snow: 0 }); if (o.snow) { const T = 0.1 + 0.3 * o.snow; b.add(lathe([...pr.map((p, k): V2 => [p[0] + T * (k === 0 ? 0.3 : 0.7), p[1] + T * 0.8]), [0, pr[pr.length - 1][1] + T * 1.3]], 28, { bevel: 0, crease: 180, shape: (a, t) => 1 + 0.04 * Math.sin(a * 5) * (1 - t) }), 'snow', { top: 'none' }); } }
    b.add(lathe([[0, pr[0][1] - 0.12], [pr[0][0] - 0.12, pr[0][1] - 0.1], [pr[0][0] - 0.03, pr[0][1] - 0.01], ...pr.filter((_, k) => k % 3 === 0 && k > 0).map((p): V2 => [p[0] - 0.03, p[1] - 0.02])], sd || 20, { bevel: 0, crease: 70, shape: sd ? (a) => poly(a) : undefined }), 'wood.rough', { color: o.timber ?? '#6b4e35' });
    const top = pr[pr.length - 1][1]; if (o.finial === 'vane') { b.add(lathe([[0, 0], [0.12, 0], [0.09, 0.12], [0.04, 0.2], [0.03, 1.1], [0, 1.15]], 8), 'iron', { at: [0, top - 0.06, 0] }); b.anchor('vane', [0, top + 0.95, 0]); } else if (o.finial !== 'none') b.add(lathe(o.finial === 'spear' ? [[0, 0], [0.1, 0], [0.07, 0.15], [0.03, 0.3], [0.08, 0.42], [0.02, 0.55], [0, 1.1]] : [[0, 0], [0.12, 0], [0.08, 0.12], [0.05, 0.2], [0.13, 0.3], [0.13, 0.42], [0.04, 0.52], [0, 0.75]], 10), 'brass', { at: [0, top - 0.06, 0] });
  });
}

const DRAGON: V2[] = [[-0.1, -0.12], [0.14, -0.06], [0.3, 0.08], [0.4, 0.3], [0.44, 0.52], [0.54, 0.66], [0.72, 0.7], [0.9, 0.62], [0.99, 0.66], [0.95, 0.74], [0.86, 0.79], [0.98, 0.86], [0.93, 0.95], [0.78, 0.93], [0.68, 1.02], [0.55, 1.08], [0.5, 1.24], [0.42, 1.06], [0.3, 1.12], [0.32, 0.95], [0.17, 0.92], [0.22, 0.76], [0.08, 0.68], [0.15, 0.54], [0, 0.4], [-0.02, 0.18]];
/** Carved dragon head on a curling neck, as on stave churches. Points along +X, rises from its origin. */
export function dragonHead(b: Batch, o: Place & { scale?: number; color?: Color; surface?: string } = {}): void {
  place(b, o, () => { const k = o.scale ?? 1; const g = extrude(DRAGON.map((p): V2 => [p[0] * k, p[1] * k]), 0.13 * k, { bevel: 0.035 * k, smooth: 50 }); const s = o.surface ?? 'wood.tar'; b.add(g, s, { color: o.color }); for (const z of [1, -1]) { b.add(lathe([[0, 0], [0.045 * k, 0], [0.03 * k, 0.025 * k], [0, 0.03 * k]], 8, { bevel: 0.005 }), 'gold', { at: [0.66 * k, 0.86 * k, z * 0.06 * k], rot: [z * Math.PI / 2, 0, 0] }); b.add(tube([[0.05, 0.2, 0], [0.24, 0.32, 0], [0.28, 0.55, 0], [0.4, 0.75, 0], [0.55, 0.82, 0]].map((p) => [p[0] * k, p[1] * k, z * 0.068 * k] as V3), 0.022 * k, { around: 5 }), s, { color: o.color ? shade(o.color, 1.35) : '#5a4231' }); } });
}
