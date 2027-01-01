/**
 * Masonry: the fantasy architecture kit of Skyhearth, on top of `Make`. Every tower is put together from it, so that fifty of them look like one people built them.
 *
 *   export const spire: Build = (b, v) => {
 *     const t = tierOf(v), R = ROCK.moon, c = LIGHT.amber, y = foot(b, v, R, c, { steps: true });      // what it stands on. Dark, uneven, never a round plate; its shape says the level. Returns the height to build on
 *     b.drop(1, () => { shaft(b, R, { y, h: 1.9, r0: .82, r1: .54 }); face(b, .82, 0, y, () => gate(b, R, c, t)); });       // tall and slender; `drop(n)` = the n-th part to fall into place when it is built
 *     face(b, .68, 1, y + .9, () => archWindow(b, .28, .5, c, R.hi), .14);      // things go on its faces: face 0 looks forward (+Z), then on round in steps of 45 degrees; last = how far the wall leans
 *     b.drop(2, () => face(b, .66, 6, y + 1.3, () => bartizan(b, R, ROOF.crimson, 1.5, c)));       // ONE large thing on ONE side: a turret, a stair (`stairs`), a leaning buttress (`flyer`), a balcony
 *     b.drop(3, () => roof(b, ROOF.crimson, { y: y + 1.9, r: .8, h: 1.3, tip: c }));
 *     if (t === 5) awaken(b, c, R, { y: 4.6, r: .66, waist: 1.7, wr: 1.9 });     // crown, star, wide ring and torn-off stones that float. `crown` = what the crown of this kind is made of
 *     return (r, f, fx) => { breathe(r, f); if (t === 5) awakenAnim(r, f, fx, c); };    // breathe = crystals, windows and runes burn up when it fires and go out when it is jammed
 *   };
 *   Living things: drake.ts. Organic things in stone and bone: `sculpt`. Whole examples: globe.ts (ruin and ice), watch.ts (moving engine), roost.ts (rock).
 *
 * The rules behind it (all of them, with pictures in mind: docs/round4/style-towers.md)
 *  - Dark and calm below, light and bright on top. The foot and the lower wall are the quietest thing on the tower, the top third is the loudest.
 *  - Big, medium, small: one clear big shape (shaft, ice, beast), two or three medium ones, few small ones. From play one unit is about 45 pixels: nothing under .06 is seen, so nothing under .06 is made.
 *  - Human scale: a hero is 1.5 to 1.9 high. A gate is 1.1 to 1.3, a window .45 to .6, a step .13. Or they are not there.
 *  - One colour of cloth or roof and ONE colour of light per kind (`LIGHT`). One gold (`GOLD`), always a thin line, never a tip, a cap or a wall.
 *  - Crystal held by claws belongs to the Hearth alone.
 *  - Flat planes. Shafts, roofs and crystals have six or eight sides so that the light makes two clean tones; round things are kept for cloth, clouds and creatures.
 *  - Nothing is one flat colour: `glaze` lays a second colour over a shape from one end to the other.
 *  - From level 3 something floats or circles, from level 2 something waves.
 *  - v is 1..5 as everywhere (4 = branch a, 5 = branch b), and 6 / 7 = a / b awakened.
 */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { DETAIL, Sculpt } from '../../pests/sculpt';
import type { Make, V2, V3 } from '../make';
import { flag, M, cloth, hex, hot, metal, paint, wood, type Surf } from '../paint';
import type { Frame, Rig, Variant } from '../rig';
import { Q, R as RB, type TowerFx } from '../fx';
import { TAU, clamp01, droop, kick } from './common';
import { _a, _b, on } from './play';

// ------------------------------------------------------------------ levels
/** a and b awakened, beside the five everybody knows */
export const AWAKE_A = 6 as Variant, AWAKE_B = 7 as Variant;
/** 1, 2, 3, 4 (a branch), 5 (awakened) */
export const tierOf = (v: number): 1 | 2 | 3 | 4 | 5 => (v <= 3 ? (v as 1 | 2 | 3) : v <= 5 ? 4 : 5);
/** 0 none yet, 1 = a, 2 = b */
export const branchOf = (v: number): 0 | 1 | 2 => (v <= 3 ? 0 : v % 2 ? 2 : 1);

// ------------------------------------------------------------------ colours
/** light that burns in stone and crystal: `deep` at the root, `tip` at the point */
export interface Light { deep: string; mid: string; tip: string; c: THREE.Color; pale: THREE.Color; lamp: string }
const L = (deep: string, mid: string, tip: string, lamp = mid): Light => ({ deep, mid, tip, c: new THREE.Color(mid), pale: new THREE.Color(tip), lamp });
export const LIGHT = {
  /** warm windows, ballistas, halls */ amber: L('#e0561a', '#ffb03a', '#fff0b0', '#ffc46a'),
  /** dragon fire, braziers */ ember: L('#b8143c', '#ff5a24', '#ffdc7a', '#ff8a4a'),
  /** ice: teal-white with indigo in its depth. Never the Hearth's clear blue */ frost: L('#2b3aa8', '#3fd2da', '#eefffa', '#a4f0f4'),
  /** lightning, ley lines */ storm: L('#5232e8', '#8a7cff', '#f0eeff', '#a99cff'),
  /** wind, sky */ aether: L('#0e9aa8', '#3fe6d8', '#eafff6', '#8ff0e4'),
  /** growing things */ wild: L('#1f9a4c', '#6fe05a', '#f4ffc0', '#a4f08a'),
  /** curses, moon */ rose: L('#a01cc0', '#ec5ae0', '#ffe6fb', '#f09af0'),
} as const;
/** stone: `hi` to `dark` for what stands up in the light, `foot` for what it stands on (a third darker), and the colour it sinks into toward the ground */
export interface Quarry { hi: Surf; mid: Surf; lo: Surf; dark: Surf; foot: Surf; foot2: Surf; glaze: string }
const Qy = (hi: string, mid: string, lo: string, dark: string, foot: string, foot2: string, glaze: string): Quarry => ({ hi: paint(hi), mid: paint(mid), lo: paint(lo), dark: paint(dark), foot: paint(foot), foot2: paint(foot2), glaze });
export const ROCK = {
  /** warm white, violet below: the builders' stone of the islands */ moon: Qy('#f6e8cc', '#e4d1b0', '#bda6a2', '#6f5f8c', '#a08c8c', '#8f7c88', '#6552a6'),
  /** old stone that has frozen through: indigo grey */ frost: Qy('#c3cdec', '#9ba8d6', '#717cb6', '#434a8a', '#6672aa', '#59639c', '#2c3690'),
  /** dark warm rock, where dragons sleep: plum and umber, so that a violet dragon stands out from it */ basalt: Qy('#c0a8a0', '#98807f', '#735e6a', '#43344c', '#6a5664', '#5c4a5c', '#3a2454'),
  /** sandstone of sun temples */ sun: Qy('#fbe6b4', '#e8c684', '#c08e60', '#86563c', '#a47a58', '#946a52', '#8a4050'),
  /** old green stone */ moss: Qy('#dbe2bd', '#b0c092', '#7b957c', '#42605f', '#6d8472', '#5f766a', '#35606a'),
} as const;
export const ROOF = { crimson: paint('#e0344a'), ice: paint('#3f6fdc'), royal: paint('#3a55d0'), teal: paint('#16a3a0'), violet: paint('#7a4fd6'), moss: paint('#3f9a5c'), ember: paint('#f0662e') } as const;
/** THE gold of the world, the same on towers, islands, Hearth and monsters. Light edge #ffe6a0, shade #b9783a. Only ever a thin line */
export const GOLD = metal('#e9b64e', 0.8), OLDGOLD = metal('#b9783a', 0.6), IRON = metal('#6c7697', 0.62), STEEL = metal('#cfd9ec', 0.82), IVORY = paint('#fbeed2', 0.2), TIMBER = wood('#a4643c'), BEAM = wood('#74442f'), SNOWY = M.snow;
export const CLOTH = { crimson: cloth('#e22f47', 0.5), royal: cloth('#3c5fe0', 0.5), ice: cloth('#58b4f8', 0.5), violet: cloth('#8a5ce6', 0.5), teal: cloth('#1cb0a8', 0.5), ember: cloth('#ff7a34', 0.5), gold: cloth('#e9b64e', 0.5), cream: cloth('#fff2d8', 0.5) } as const;
/** lit glass and crystal; brightens with `Rig.data.heat` and `.charge`. idle = share of the light when nothing happens */
export const lit = (c: string, power = 0.26, idle = 0.62): Surf => hot(c, power, idle);

// ------------------------------------------------------------------ painter's tools
/**
 * Paint over what `f` makes: toward `lo` at the low end and toward `hi` at the high end (strengths k, kh). Works on the finished colours, in the tower's own space.
 * `dir` = the way from low to high (default up), `from`/`to` measured along it (default: what f made, end to end), `pow` bends it, `under` darkens faces that look down.
 */
export function glaze(b: Make, o: { lo?: string; hi?: string; k?: number; kh?: number; dir?: V3; from?: number; to?: number; pow?: number; facet?: number; /** brush strokes run across instead of up: layers of stone */ strata?: boolean }, f: () => void): void {
  const S = [b.solid, b.glassy], n0 = S.map((s) => s.count); f(); const lo = o.lo ? hex(o.lo) : null, hi = o.hi ? hex(o.hi) : null, [dx, dy, dz] = o.dir ?? [0, 1, 0], k = o.k ?? 0.5, kh = o.kh ?? 0.5, fc = o.facet ?? 0;
  let a = 1e9, z = -1e9; if (o.from === undefined || o.to === undefined) S.forEach((s, q) => { if (s.count <= n0[q]) return; const st = s.v.n / s.count, A = s.v.a; for (let i = n0[q]; i < s.count; i++) { const t = A[i * st] * dx + A[i * st + 1] * dy + A[i * st + 2] * dz; a = Math.min(a, t); z = Math.max(z, t); } }); a = o.from ?? a; z = o.to ?? z;
  S.forEach((s, q) => {
    if (s.count <= n0[q]) return; const st = s.v.n / s.count, A = s.v.a;
    if (o.strata) for (let i = n0[q]; i < s.count; i++) { const p = i * st + 14, x = A[p], y = A[p + 2]; A[p] = A[p + 1]; A[p + 1] = x; A[p + 2] = A[p + 3]; A[p + 3] = y; }
    for (let i = n0[q]; i < s.count; i++) { const p = i * st; let t = clamp01((A[p] * dx + A[p + 1] * dy + A[p + 2] * dz - a) / (z - a || 1)); if (o.pow) t = Math.pow(t, o.pow); const u = lo ? (1 - t) * k : 0, w = hi ? t * kh : 0, m = fc ? 1 + fc * Math.sin(A[p + 3] * 5.1 + A[p + 5] * 3.7 + A[p + 4] * 2.3) : 1;
      for (let j = 0; j < 3; j++) { let c = A[p + 6 + j]; if (lo) c += (lo[j] - c) * u; if (hi) c += (hi[j] - c) * w; A[p + 6 + j] = Math.min(1, c * m); } }
  });
}
/** glaze() along the +Y of the frame we stand in, from y0 to y1: where a part leans, the colour leans with it. glaze() alone only knows what is up for the whole tower */
export function along(b: Make, y0: number, y1: number, o: { lo?: string; hi?: string; k?: number; kh?: number; pow?: number; facet?: number }, f: () => void): void { const O = probe(b, 0, y0, 0), d = probe(b, 0, y1, 0).sub(O), l = d.length() || 1; d.multiplyScalar(1 / l); const q = O.dot(d); glaze(b, { ...o, dir: [d.x, d.y, d.z], from: q, to: q + l }, f); }
/** flat plate with n sides lying on y; its rim is a drawn light edge. A flat side looks forward */
export function slab(b: Make, S: Surf, n: number, r: number, h: number, y = 0, bev = 0.035): void { const p: V2[] = []; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; p.push([Math.sin(a) * r, -Math.cos(a) * r]); } b.at([0, y + h / 2, 0], () => b.ext(S, p, h, { b: bev }), [-Math.PI / 2, 0, 0]); }
/** the walls of a prism with n sides, bottom radius r0, top r1 (corner to corner). No lid: put a slab on it */
export const prism = (b: Make, S: Surf, n: number, r0: number, r1: number, h: number, y = 0, jit = 0): void => { b.facets(S, n, [[r0, 0, 0.5], [r1, h, 0.5]], 0, y, 0, jit); };
/** run f on face i of an eight-sided tower (0 = front) standing at corner radius r; origin lies on the wall, +Z looks outward. `lean` = how far the wall leans back */
export function face(b: Make, r: number, i: number, y: number, f: () => void, lean = 0, n = 8): void { const a = (i / n) * TAU, q = r * Math.cos(Math.PI / n); out(b, [Math.sin(a) * q, y, Math.cos(a) * q], a, -lean, f); }
/** stand at p, turn toward the angle a (0 = forward), then tip over by `tilt` (positive = outward), and run f there. A single `b.at(p, f, [tilt, a, 0])` tips the wrong way for everything that does not look forward */
export function out(b: Make, p: V3, a: number, tilt: number, f: () => void): void { b.at(p, () => { if (tilt) b.at([0, 0, 0], f, [tilt, 0, 0]); else f(); }, [0, a, 0]); }
/** what grew instead of being built: `f` sculpts with the tools of the monsters (src/view/pests/sculpt.ts: sdf, loft, horn…) in the current frame, and the result becomes part of the tower's own mesh and joint. Colours are kept, patterns are not. `q` = how fine */
export function sculpt(b: Make, f: (s: Sculpt) => void, q = 1, S: Surf = IVORY): void {
  const s = new Sculpt(), q0 = DETAIL.q; DETAIL.q = q * (detail.name === 'low' ? 0.66 : detail.name === 'medium' ? 0.82 : 1); try { f(s); } finally { DETAIL.q = q0; }
  const O = probe(b, 0, 0, 0), ax = [probe(b, 1, 0, 0), probe(b, 0, 1, 0), probe(b, 0, 0, 1)].map((v) => v.sub(O)), flip = new THREE.Vector3().crossVectors(ax[0], ax[1]).dot(ax[2]) < 0, n = ax.map((v) => v.clone().multiplyScalar(1 / (v.lengthSq() || 1))); b.anchor('#j', 0, 0, 0); const joint = b.anchors['#j'].joint; delete b.anchors['#j'];
  const out = b.solid, v0 = out.count, W = 23, V = out.v, c8 = (x: number): number => Math.pow(Math.min(1, Math.max(0, x)), 1 / 2.15); V.need(s.count * W); const A = V.a, p = s.pos, m = s.nrm; let k = V.n;
  for (let i = 0; i < s.count; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], nx = m[i * 3], ny = m[i * 3 + 1], nz = m[i * 3 + 2], sh = s.col[i * 4 + 3]; let l = 0; for (const a of ['x', 'y', 'z'] as const) A[k++] = O[a] + ax[0][a] * x + ax[1][a] * y + ax[2][a] * z; for (const a of ['x', 'y', 'z'] as const) { const q2 = n[0][a] * nx + n[1][a] * ny + n[2][a] * nz; A[k++] = q2; l += q2 * q2; } l = Math.sqrt(l) || 1; for (let j = 1; j < 4; j++) A[k - j] /= l;
    for (let j = 0; j < 3; j++) A[k++] = c8(s.col[i * 4 + j] * sh); A[k++] = 1; A[k++] = S.kind; A[k++] = S.gloss; A[k++] = S.metal; A[k++] = S.p; A[k++] = x + z; A[k++] = y; A[k++] = 7; A[k++] = 7; A[k++] = 0; A[k++] = 0; A[k++] = joint; A[k++] = 0; A[k++] = 0; }
  V.n = k; for (let i = 0; i < s.idx.length; i += 3) out.idx.push(v0 + s.idx[i], v0 + s.idx[i + (flip ? 2 : 1)], v0 + s.idx[i + (flip ? 1 : 2)]);
}

// ------------------------------------------------------------------ crystal
/** one crystal standing on the origin, point up. `float`: pointed at both ends, origin in the middle of its belly. `glow` = strength of the light, `n` sides */
export function crystal(b: Make, c: Light, h: number, r: number, o: { float?: boolean; n?: number; glow?: number; idle?: number; jit?: number; tw?: number } = {}): void {
  const S = lit(c.mid, o.glow ?? 0.13, o.idle ?? 0.6), n = o.n ?? 6, v = b.vary, t = o.tw ?? b.rng.next(); b.vary = 0;
  glazeUp(b, c, o.float ? -h * 0.42 : 0, o.float ? h * 0.58 : h, () => b.facets(S, n, o.float ? [[0.012, -h * 0.42, t], [r, -h * 0.02, t], [r * 0.82, h * 0.26, t], [0.012, h * 0.58, t]] : [[r * 0.72, 0, t], [r, h * 0.3, t], [r * 0.8, h * 0.7, t], [0.012, h, t]], 0, 0, 0, o.jit ?? 0.06)); b.vary = v;
}
/** colour runs along the frame's own +Y: measured through a probe, so crystals may lean and hang */
export function glazeUp(b: Make, c: Light, y0: number, y1: number, f: () => void, pow = 1.3): void {
  const P = probe(b, 0, y0, 0), T = probe(b, 0, y1, 0), d = T.clone().sub(P), l = d.length() || 1; d.multiplyScalar(1 / l); const a = P.dot(d); glaze(b, { lo: c.deep, hi: c.tip, k: 0.95, kh: 0.72, dir: [d.x, d.y, d.z], from: a + l * 0.02, to: a + l, pow, facet: 0.26 }, f);
}
/** where a point of the current frame lies in the tower */
export function probe(b: Make, x: number, y: number, z: number): THREE.Vector3 { b.anchor('#p', x, y, z); const A = b.anchors['#p'], v = A.pos.clone().applyMatrix4(b.joints[A.joint].rest); delete b.anchors['#p']; return v; }
/** a tuft of crystals growing out of the ground, the tallest in the middle */
export function cluster(b: Make, c: Light, n: number, h: number, r: number, o: { spread?: number; lean?: number; glow?: number; a0?: number } = {}): void {
  const g = b.rng; for (let i = 0; i < n; i++) { const a = (o.a0 ?? 0.6) + i * 2.4, q = i ? (o.spread ?? r * 1.5) * (0.7 + 0.3 * g.next()) : 0, k = i ? 0.42 + 0.3 * g.next() : 1; b.at([Math.sin(a) * q, -0.04, Math.cos(a) * q], () => crystal(b, c, h * k, r * (0.55 + 0.45 * k), { glow: o.glow }), [Math.cos(a) * (o.lean ?? 0.42) * +(i > 0), 0, -Math.sin(a) * (o.lean ?? 0.42) * +(i > 0)]); }
}
/** a cut gem in a gold setting, looking toward +Z */
export function gem(b: Make, c: Light, s: number, gold: Surf = GOLD): void { b.ext(gold, [[0, -s * 1.36], [s * 1.1, 0], [0, s * 1.36], [-s * 1.1, 0]], s * 0.5, { b: s * 0.14 }); b.at([0, 0, s * 0.2], () => b.at([0, 0, 0], () => glaze(b, { lo: c.deep, hi: c.tip, k: 0.35, kh: 0.6 }, () => b.facets(lit(c.mid, 0.2, 0.75), 4, [[s * 0.82, 0], [s * 0.4, s * 0.34], [0.006, s * 0.36]])), [Math.PI / 2, 0, 0], [0.92, 1, 1.14])); }
/** the level in lights: n lit lozenges in a row on a dark stone, looking toward +Z. They belong over the gate or on the front of the foot; nothing else on a tower is this shape */
export function marks(b: Make, R: Quarry, c: Light, n: number, s = 0.085): void { const d = s * 2.3, w = (n - 1) * d + s * 3.4; b.ext(R.dark, [[-w / 2, -s * 1.5], [w / 2, -s * 1.5], [w / 2 + s * 0.9, 0], [w / 2, s * 1.5], [-w / 2, s * 1.5], [-w / 2 - s * 0.9, 0]], 0.09, { b: 0.02 }); for (let i = 0; i < n; i++) b.at([(i - (n - 1) / 2) * d, 0, 0.045], () => b.at([0, 0, 0], () => glaze(b, { lo: c.mid, hi: c.tip, k: 0.2, kh: 0.7 }, () => b.facets(lit(c.mid, 0.24, 0.8), 4, [[s * 1.02, -0.01], [s * 0.5, s * 0.34], [0.006, s * 0.38]])), [Math.PI / 2, 0, 0], [0.86, 1, 1.12])); }

// ------------------------------------------------------------------ signs
/** old letters as strokes in a box of 2 by 2 */
const RUNES: [number, number, number, number][][] = [
  [[-0.35, -1, -0.35, 1], [-0.35, 0.95, 0.5, 0.35], [-0.35, 0.2, 0.5, -0.35]], [[0, -1, 0, 1], [-0.6, 0.4, 0, 1], [0.6, 0.4, 0, 1]], [[-0.5, -1, 0.5, 1], [0.5, -1, -0.5, 1]], [[0.45, 1, -0.45, 0.25], [-0.45, 0.25, 0.45, -0.25], [0.45, -0.25, -0.45, -1]],
  [[-0.5, -1, -0.5, 1], [0.5, -1, 0.5, 1], [-0.5, 0.45, 0.5, -0.25]], [[0, -1, 0, 1], [-0.55, 0.9, 0.55, 0.25], [-0.55, 0.25, 0.55, -0.4]], [[0, 1, -0.55, 0.3], [0, 1, 0.55, 0.3], [-0.55, 0.3, 0.5, -1], [0.55, 0.3, -0.5, -1]], [[-0.4, -1, -0.4, 1], [-0.4, 1, 0.5, 0.5], [0.5, 0.5, -0.4, 0], [-0.4, 0, 0.5, -1]],
];
/** glowing letter i, `s` = half its height, standing in the XY plane and looking toward +Z */
export function rune(b: Make, S: Surf, i: number, s: number, w = 0.3, d = 0.05): void { for (const [x0, y0, x1, y1] of RUNES[((i % RUNES.length) + RUNES.length) % RUNES.length]) b.stick(S, s * w, [x0 * s * 0.9, y0 * s, 0], [x1 * s * 0.9, y1 * s, 0], { d, edge: false }); }
/** n letters in a circle, lying on the ground and read from outside */
export function runeCircle(b: Make, S: Surf, n: number, r: number, s: number, y: number, seed = 0): void { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; b.at([Math.sin(a) * r, y, Math.cos(a) * r], () => rune(b, S, i * 3 + seed, s), [-Math.PI / 2, 0, a]); } }
/** emblems for banners and shields, about 2 units high, in the XY plane */
export const SIGIL: Record<'bolt' | 'flake' | 'flame' | 'star' | 'wing' | 'moon' | 'drop' | 'eye' | 'leaf', V2[][]> = {
  bolt: [[[0, 1.1], [0.42, 0.35], [0.16, 0.42], [0.16, -0.5], [0.46, -0.9], [0, -0.68], [-0.46, -0.9], [-0.16, -0.5], [-0.16, 0.42], [-0.42, 0.35]]],
  flake: [0, 1, 2].map((i) => { const a = (i * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), q: V2[] = [[-0.13, -0.8], [0, -1.05], [0.13, -0.8], [0.13, 0.8], [0, 1.05], [-0.13, 0.8]]; return q.map(([x, y]): V2 => [x * c - y * s, x * s + y * c]); }),
  flame: [[[0, 1.15], [0.5, 0.35], [0.42, 0.1], [0.72, 0.3], [0.7, -0.45], [0.3, -0.95], [-0.3, -0.95], [-0.7, -0.45], [-0.62, 0.1], [-0.36, -0.08], [-0.3, 0.5]]],
  star: [[[0, 1.1], [0.2, 0.2], [1.1, 0], [0.2, -0.2], [0, -1.1], [-0.2, -0.2], [-1.1, 0], [-0.2, 0.2]]],
  wing: [[[-0.9, -0.5], [-0.5, 0.7], [0.95, 1.0], [0.5, 0.5], [0.85, 0.45], [0.35, 0.05], [0.6, -0.1], [0.05, -0.4]]],
  moon: [[[0.35, 1], [-0.35, 0.85], [-0.85, 0.2], [-0.8, -0.5], [-0.25, -0.95], [0.4, -0.95], [-0.05, -0.55], [-0.25, 0], [-0.1, 0.55]]],
  drop: [[[0, 1.15], [0.45, 0.2], [0.62, -0.35], [0.35, -0.9], [-0.35, -0.9], [-0.62, -0.35], [-0.45, 0.2]]],
  eye: [[[-1.05, 0], [-0.45, 0.5], [0.45, 0.5], [1.05, 0], [0.45, -0.5], [-0.45, -0.5]]],
  /** one leaf, its two halves apart along the rib: the sign of the wild */ leaf: [[[-0.05, -1.12], [-0.06, 0.86], [-0.42, 0.42], [-0.66, -0.08], [-0.58, -0.56]], [[0.05, -1.12], [0.14, -0.72], [0.58, -0.5], [0.68, 0.0], [0.46, 0.5], [0.04, 1.1]]],
};
export type SigilName = keyof typeof SIGIL;
export function sigil(b: Make, S: Surf, name: SigilName, s: number, d = 0.05): void { for (const p of SIGIL[name]) b.ext(S, p.map(([x, y]) => [x * s, y * s] as V2), d, { b: 0 }); }

// ------------------------------------------------------------------ walls
/** big stones that stand out of a wall, in two tones, more of them low down. Faces of a tower whose radius goes r0 → r1 over h */
function quoins(b: Make, R: Quarry, y: number, h: number, r0: number, r1: number, skip: readonly number[] = [], n = 8): void {
  const g = b.rng, rows = Math.max(2, Math.round(h / 0.36)), lean = Math.atan((r0 - r1) / h); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const t = (j + 0.5) / rows; if (skip.includes(i) || g.next() > 0.34 - 0.16 * t) continue; const r = r0 + (r1 - r0) * t, w = r * 2 * Math.sin(Math.PI / n), q = w * g.range(0.42, 0.62), x = (w / 2 - q / 2 - 0.02) * (g.next() > 0.5 ? 1 : -1); face(b, r, i, y + t * h, () => b.box(g.next() > 0.5 && t > 0.5 ? R.hi : R.lo, q, (h / rows) * 0.66, 0.08, x, (-h / rows) * 0.33, -0.005), lean, n); }
}
/** eight-sided tower shaft with a clear taper, dark at its foot and light at its head, a few stones standing out. `bands` = light courses, the first one gold if `gold`. `skip` = faces to leave smooth (for windows and banners). Returns its top */
export function shaft(b: Make, R: Quarry, o: { y: number; h: number; r0: number; r1: number; bands?: number; gold?: boolean; skip?: number[]; n?: number; plain?: boolean; /** how deep the foot sinks into the dark, 0..1 */ sink?: number }): number {
  const n = o.n ?? 8, { y, h, r0, r1 } = o, at = (t: number): number => r0 + (r1 - r0) * (t + 0.24 * t * (1 - t) * 2);
  glaze(b, { lo: R.glaze, hi: '#fff4dc', k: o.sink ?? 0.62, kh: 0.16, pow: 0.62, strata: true }, () => { const m = o.plain ? 3 : Math.max(3, Math.round(h / 0.46)); for (let i = 0; i < m; i++) { const a = at(i / m), z = at((i + 1) / m), q = h / m, g = !o.plain && i < m - 1 ? 0.03 : 0; b.facets(i === 0 ? R.lo : R.mid, n, g ? [[a, 0, 0.5], [z, q - g * 1.6, 0.5], [z - g, q - g * 0.8, 0.5], [z, q, 0.5]] : [[a, 0, 0.5], [z, q, 0.5]], 0, y + i * q, 0); } if (!o.plain) quoins(b, R, y + 0.1, h - 0.2, r0, r1 + 0.02, o.skip ?? [0], n); });
  for (let i = 0; i < (o.bands ?? 0); i++) { const t = (i + 1) / ((o.bands ?? 0) + 1) + 0.1, q = at(t), gd = o.gold && i === 0, w = gd ? 0.03 : 0.055, l = gd ? 0.06 : 0.13; b.facets(gd ? GOLD : R.hi, n, [[q, 0, 0.5], [q + w, 0.02, 0.5], [q + w, l - 0.02, 0.5], [at(t + l / h), l, 0.5]], 0, y + t * h - 0.07, 0); } return y + h;
}
/** a fighting deck: stone corbels out, a floor, `merlons` teeth on the rim, a thin gold line under it if `gold`. Returns the height of its floor */
export function deck(b: Make, R: Quarry, o: { y: number; r: number; r0: number; h?: number; merlons?: number; gold?: boolean; floor?: Surf; tooth?: number; /** teeth to leave out */ gaps?: number[] }): number {
  const h = o.h ?? 0.3, n = 8, y = o.y; glaze(b, { lo: R.glaze, k: 0.35 }, () => b.facets(R.lo, n, [[o.r0, 0, 0.5], [o.r * 0.82, h * 0.55, 0.5], [o.r * 0.97, h, 0.5]], 0, y, 0)); slab(b, R.hi, n, o.r, 0.13, y + h, 0.04); if (o.gold) b.facets(GOLD, n, [[o.r + 0.004, 0, 0.5], [o.r + 0.026, 0.015, 0.5], [o.r + 0.004, 0.045, 0.5]], 0, y + h + 0.04, 0); slab(b, o.floor ?? TIMBER, n, o.r * 0.8, 0.05, y + h + 0.11, 0.02); const f = y + h + 0.16, m = o.merlons ?? 0, th = o.tooth ?? 0.26;
  for (let i = 0; i < m; i++) { if (o.gaps?.includes(i)) continue; const a = ((i + 0.5) / m) * TAU, q = o.r * 0.89, k = 0.9 + 0.2 * b.rng.next(); b.at([Math.sin(a) * q, f - 0.05, Math.cos(a) * q], () => b.box(R.mid, 0.34, th * k, 0.19, 0, 0, 0, { taper: 0.88, b: 0.03 }), [0, a, 0]); } return f;
}
/** sloping fin against a wall: stands on y 0, back at z 0, reaches `d` forward at the foot */
export function buttress(b: Make, R: Quarry, w: number, h: number, d: number): void { glaze(b, { lo: R.glaze, k: 0.6 }, () => b.at([0, 0, 0], () => b.ext(R.mid, [[0, 0], [d, 0], [d * 0.96, h * 0.3], [d * 0.42, h * 0.72], [d * 0.3, h * 0.97], [0, h]], w, { b: 0.035 }), [0, -Math.PI / 2, 0])); }
/** a flying buttress: an upright pier `d` out from the wall with a small peak on it, and a sloping arch over to the wall at height h. Stands on y 0 with its back to the wall, reaches toward +Z. The large one-sided thing for a tower that needs an old, tough look */
export function flyer(b: Make, R: Quarry, w: number, h: number, d: number): void {
  const p = h * 0.6, o: V2[] = [[0.02, h], [d * 0.55, h * 0.8], [d + 0.02, p * 1.0], [d + 0.02, p * 0.62], [d * 0.86, p * 0.66], [d * 0.6, h * 0.55], [d * 0.28, h * 0.68], [0.02, h * 0.74]]; glaze(b, { lo: R.glaze, k: 0.66 }, () => { b.at([0, 0, 0], () => b.ext(R.mid, o, w * 0.72, { b: 0.035 }), [0, -Math.PI / 2, 0]); b.box(R.foot, w * 1.5, 0.3, w * 1.5, 0, -0.06, d + w * 0.3, { b: 0.04, taper: 0.9 }); b.box(R.mid, w * 1.1, p * 0.62, w * 1.1, 0, 0.2, d + w * 0.3, { b: 0.035, taper: 0.94 }); b.box(R.mid, w, p * 0.42, w, 0, 0.2 + p * 0.62, d + w * 0.3, { b: 0.035, taper: 0.94 }); });
  b.box(R.hi, w * 1.24, 0.08, w * 1.24, 0, 0.18 + p * 0.62, d + w * 0.3, { b: 0.025 }); b.box(R.hi, w * 1.2, 0.08, w * 1.2, 0, 0.2 + p * 1.04, d + w * 0.3, { b: 0.025 }); b.facets(R.hi, 4, [[w * 0.76, 0, 0.5], [0.02, w * 1.15, 0.5]], 0, 0.27 + p * 1.04, d + w * 0.3); b.at([0, h * 0.9 + 0.03, d * 0.3], () => b.box(R.hi, w * 0.9, 0.07, d * 0.62, 0, -0.035, 0, { b: 0.02 }), [0.5, 0, 0]);
}
const arch = (w: number, h: number, g = 0): V2[] => { const a = w / 2 + g, t = h + g * 1.5, s = h - w * 0.75; return [[-a, -g * 1.1], [a, -g * 1.1], [a, s], [a * 0.78, s + (t - s) * 0.5], [0, t], [-a * 0.78, s + (t - s) * 0.5], [-a, s]]; };
/** pointed window, deep in its frame, with light behind it, standing on the origin of a wall, looking toward +Z. .26 by .5 is a good size */
export function archWindow(b: Make, w: number, h: number, c: Light = LIGHT.amber, frame: Surf = ROCK.moon.hi, sill = true): void { b.at([0, 0, 0.03], () => b.ext(frame, arch(w, h, 0.075), 0.17, { b: 0.025, holes: [arch(w, h)] })); glaze(b, { lo: c.deep, hi: c.tip, k: 0.35, kh: 0.8 }, () => b.at([0, 0, 0.03], () => b.ext(lit(c.mid, 0.2, 0.8), arch(w * 1.04, h * 1.02), 0.04, { b: 0 }))); b.box(BEAM, 0.045, h * 0.96, 0.04, 0, 0, 0.065, { edge: false }); if (h > 0.4) b.box(BEAM, w, 0.045, 0.04, 0, h * 0.44, 0.065, { edge: false }); if (sill) b.box(frame, w + 0.26, 0.08, 0.2, 0, -0.12, 0.06, { b: 0.02 }); }
/** the gate: as high as a hero, standing out of the wall at the origin, doors a hand open with light between them. `n` = the level, shown as lit lozenges over it. Put `foot(…, { steps: true })` in front */
export function gate(b: Make, R: Quarry, c: Light, n: number, o: { w?: number; h?: number; d?: number } = {}): void {
  const w = o.w ?? 0.62, h = o.h ?? 1.16, d = o.d ?? 0.36; glaze(b, { lo: R.glaze, k: 0.5 }, () => { b.at([0, 0, d / 2 - 0.14], () => b.ext(R.mid, arch(w, h, 0.13), d, { b: 0.04, holes: [arch(w, h)] })); for (const s of [1, -1]) b.box(R.lo, 0.2, 0.2, d + 0.06, s * (w / 2 + 0.08), -0.08, d / 2 - 0.13, { b: 0.03 }); });
  b.at([0, 0, 0.02], () => { b.ext(lit(c.mid, 0.3, 0.85), arch(w * 0.99, h * 0.99), 0.03, { b: 0 }); for (const s of [1, -1]) b.at([s * w * 0.5, 0, 0.03], () => b.at([-s * w * 0.5, 0, 0], () => { const a = arch(w, h).map(([x, y]) => [x * s, y] as V2); b.ext(BEAM, s > 0 ? [[0.03, 0.01], [w / 2, 0.01], a[2], a[3], [0.03, h * 0.97]] : [[-0.03, 0.01], [-w / 2, 0.01], [-w / 2, a[6][1]], [-Math.abs(a[5][0]), a[5][1]], [-0.03, h * 0.97]], 0.05, { b: 0.012 }); for (const y of [h * 0.2, h * 0.52]) b.box(IRON, w * 0.4, 0.07, 0.03, s * w * 0.27, y, 0.035, { edge: false }); }), [0, -s * 0.16, 0]); });
  b.at([0, h + 0.27, d - 0.1], () => marks(b, R, c, n, n > 3 ? 0.066 : 0.078), [-0.12, 0, 0]);
}
/** a stair round the outside of a tower: n treads from angle a0 to a1 (0 = front, + = toward its right, +X), from height y0 to y1. `rad(t)` = how far out the wall stands there. Timber with posts and a rail, or stone blocks let into the wall */
export function stairs(b: Make, o: { a0: number; a1: number; y0: number; y1: number; rad: (t: number) => number; w?: number; n?: number; S?: Surf; R?: Quarry; rail?: boolean; /** height the posts stand on */ ground?: number }): void {
  const n = o.n ?? Math.max(4, Math.round((o.y1 - o.y0) / 0.15)), w = o.w ?? 0.34, S = o.S ?? TIMBER, step = (o.a1 - o.a0) / n, top: V3[] = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = o.a0 + (o.a1 - o.a0) * t, y = o.y0 + ((i + 1) / n) * (o.y1 - o.y0), q = o.rad(t), wide = Math.abs(step) * (q + w * 0.6) * 1.12; b.at([Math.sin(a) * (q + w / 2 - 0.05), y - 0.09, Math.cos(a) * (q + w / 2 - 0.05)], () => { if (o.R) glaze(b, { lo: o.R.glaze, k: 0.4 }, () => b.box(i % 3 ? o.R!.mid : o.R!.hi, wide, 0.2, w, 0, -0.1, 0, { taper: 1, b: 0.025 })); else { b.box(S, wide * 0.92, 0.07, w, 0, 0, 0, { grain: 'z' }); } }, [0, a, 0]);
    if (o.rail !== false && !o.R && (i % 3 === 1 || i === n - 1)) { const e = q + w - 0.09, P = (h: number): V3 => [Math.sin(a) * e, h, Math.cos(a) * e]; b.stick(BEAM, 0.075, P(o.ground ?? -0.1), P(y + 0.42)); top.push(P(y + 0.4)); } }
  for (let i = 0; i + 1 < top.length; i++) b.stick(BEAM, 0.05, top[i], top[i + 1], { edge: false });
}

// ------------------------------------------------------------------ roofs
/** steep roof with flared eaves and a gold rim. Its faces go lighter toward the tip. Returns the height of the tip */
export function roof(b: Make, S: Surf, o: { y: number; r: number; h: number; n?: number; flare?: number; lo?: string; hi?: string; rim?: Surf | null; tip?: Light | null; snow?: boolean }): number {
  const { y, r, h } = o, n = o.n ?? 8, k = 1 + (o.flare ?? 0.24), c = o.lo ?? '#4a1f86';
  glaze(b, { lo: c, hi: o.hi ?? '#ffb088', k: 0.42, kh: 0.3, pow: 0.9 }, () => b.facets(S, n, [[r * 0.9, -0.03, 0.5], [r * k, 0, 0.5], [r * 0.86, h * 0.15, 0.5], [r * 0.56, h * 0.4, 0.5], [r * 0.27, h * 0.72, 0.5], [0.05, h, 0.5]], 0, y, 0));
  if (o.rim !== null) b.facets(o.rim ?? GOLD, n, [[r * k - 0.03, -0.055, 0.5], [r * k + 0.03, -0.05, 0.5], [r * k + 0.025, 0.035, 0.5], [r * k - 0.05, 0.05, 0.5]], 0, y, 0);
  if (o.snow) { b.facets(SNOWY, n, [[r * k * 0.98, 0.02, 0.5], [r * k * 1.02, 0.07, 0.5], [r * 0.84, h * 0.2, 0.5], [r * 0.66, h * 0.31, 0.5]], 0, y, 0, 0.05); }
  if (o.tip !== null) finial(b, y + h - 0.05, Math.min(1, r / 0.7), o.tip ?? undefined); return y + h;
}
/** a thin spike on a small knob, or a crystal standing on the knob */
export function finial(b: Make, y: number, k = 1, c?: Light): void { b.lathe(GOLD, [[0, 0], [0.085 * k, 0.01], [0.05 * k, 0.07 * k], [0.085 * k, 0.13 * k], [0, 0.19 * k]], 0, y, 0, { seg: 7 }); if (c) b.at([0, y + 0.15 * k, 0], () => crystal(b, c, 0.46 * k, 0.1 * k, { glow: 0.17, n: 4 })); else b.facets(STEEL, 4, [[0.04 * k, 0], [0.006, 0.42 * k]], 0, y + 0.16 * k, 0); }
/** a turret hung on the wall: origin on the wall at the height of its floor, +Z outward. k 1.4 to 1.7 is the large one-sided thing of a tower, with windows one can look out of */
export function bartizan(b: Make, R: Quarry, S: Surf, k: number, c: Light = LIGHT.amber, lo?: string, f?: (y: number) => void): void { b.at([0, 0, 0.14 * k], () => { glaze(b, { lo: R.glaze, k: 0.6 }, () => b.facets(R.lo, 6, [[0.05 * k, -0.62 * k, 0.5], [0.17 * k, -0.3 * k, 0.5], [0.3 * k, 0, 0.5]])); glaze(b, { lo: R.glaze, k: 0.3 }, () => prism(b, R.mid, 6, 0.27 * k, 0.27 * k, 0.62 * k)); b.facets(R.hi, 6, [[0.3 * k, 0, 0.5], [0.33 * k, 0.03, 0.5], [0.3 * k, 0.08, 0.5]], 0, -0.02, 0); for (const i of [0, 1, 5]) face(b, 0.27 * k, i, 0.16 * k, () => archWindow(b, 0.13 * k, 0.32 * k, c, R.hi, false), 0, 6); const y = roof(b, S, { y: 0.62 * k, r: 0.33 * k, h: 0.92 * k, n: 6, lo }); f?.(y); }); }

// ------------------------------------------------------------------ cloth
/** hanging banner from a bar at the origin, looking toward +Z: gold borders, swallow tail, an emblem. Waves more the lower it hangs. Like the pennon below it takes the colour of whoever owns the tower once they have come as far as regalia */
export function banner(b: Make, S: Surf, w: number, l: number, o: { sign?: SigilName; trim?: Surf; lo?: string; bar?: boolean; lift?: number } = {}): void {
  const T = o.trim ?? CLOTH.gold, F = flag(S), z = o.lift ?? 0.07; glaze(b, { lo: o.lo ?? '#5a1a80', k: 0.38, pow: 0.8 }, () => b.sheet(F, 6, 5, (u, v) => { const e = Math.abs(u * 2 - 1); return [(u - 0.5) * w * (1 - 0.06 * Math.sin(v * 3)), -v * l * (1 - 0.2 * (1 - e)), z + 0.05 * Math.sin(u * 6.3 + v * 3) * v]; }, { S2: (u) => (u < 0.17 || u > 0.83 ? T : F), fl: (_u, v) => v * v * 0.55, len: [w, l] }));
  if (o.bar !== false) { b.rod(BEAM, 0.04, [-w * 0.62, 0.01, z], [w * 0.62, 0.01, z], { seg: 6 }); } if (o.sign) b.at([0, -l * 0.33, z + 0.05], () => sigil(b, GOLD, o.sign!, w * 0.33, 0.05));
}
/** long two-tone pennon flying toward +X from the origin */
export function streamer(b: Make, S: Surf, l: number, w: number, T: Surf = CLOTH.gold, phase = 0): void { const P = (u: number, v: number): V3 => [u * l, Math.sin(u * 5.2 + phase) * 0.12 * l * u * 0.5 - v * w * (1 - u * 0.55), Math.sin(u * 7 + phase) * 0.1 * u * l * 0.5]; b.sheet(flag(S), 9, 1, (u, v) => { const p = P(u, v * 0.72); return p; }, { fl: (u) => u * 0.9, len: [l, w] }); b.sheet(T, 9, 1, (u, v) => P(u, 0.72 + v * 0.28), { fl: (u) => u * 0.9, len: [l, w * 0.3] }); }
/** pole from the origin upward with a steel point; what flies from it is made in f at the height of the cloth */
export function mast(b: Make, h: number, r = 0.045, f?: () => void): void { b.rod(BEAM, r, [0, 0, 0], [0, h, 0], { seg: 6 }); b.facets(STEEL, 4, [[0.02, 0], [0.085, 0.1], [0.006, 0.34]], 0, h - 0.02, 0); b.torus(GOLD, r + 0.02, 0.026, 0, h - 0.02, 0, { seg: 7 }); if (f) b.at([0, h - 0.14, 0], f); }

// ------------------------------------------------------------------ growth
/** curved horn of stone, bone or ice through the points, from radius r to a point; the last part may be light. It never bends in over a crystal: that is the Hearth */
export function claw(b: Make, S: Surf, pts: V3[], r: number, o: { tip?: Surf | null; lo?: string; hi?: string; k?: number; kh?: number; seg?: number; n?: number; flat?: number } = {}): void {
  const C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = o.n ?? 7, cut = o.tip ? 0.72 : 1, rr = (t: number): number => r * Math.pow(Math.max(0, 1 - t), 0.75) + 0.012, seg = (a: number, z: number): V3[] => { const q: V3[] = []; for (let i = 0; i <= n; i++) { const v = C.getPoint(a + ((z - a) * i) / n); q.push([v.x, v.y, v.z]); } return q; };
  glaze(b, { lo: o.lo, hi: o.hi, k: o.k ?? 0.5, kh: o.kh ?? 0.5 }, () => b.tube(S, (t) => rr(t * cut), seg(0, cut), { raw: true, seg: o.seg ?? 6, flat: o.flat })); if (o.tip) { const q = seg(cut - 0.03, 1); b.tube(o.tip, (t) => rr(cut - 0.03 + t * (1.03 - cut)) * 1.14 + 0.004, q.filter((_, i) => i % 2 === 0 || i === n), { raw: true, seg: o.seg ?? 6, flat: o.flat }); }
}
/** rough boulder */
export function boulder(b: Make, R: Quarry, r: number, x: number, y: number, z: number, sq = 0.7): void { glaze(b, { lo: R.glaze, k: 0.4 }, () => b.facets(b.rng.next() > 0.5 ? R.mid : R.lo, 6, [[r * 0.9, -r * 0.3], [r, r * 0.15 * sq], [r * 0.62, r * sq], [0.01, r * sq * 1.12]], x, y, z, 0.2)); }
/** n icicles hanging from a rim */
export function icicles(b: Make, S: Surf, n: number, r: number, y: number, h: number): void { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2, l = h * (0.55 + 0.6 * ((i * 0.618) % 1)); b.facets(S, 4, [[0.012, -l], [0.065, 0]], Math.sin(a) * r, y, Math.cos(a) * r); } }
/** a stone that has torn itself loose and hangs in the air, flat on top, light in its root. Origin in the middle */
export function skystone(b: Make, R: Quarry, s: number, c?: Light): void { glaze(b, { lo: c ? c.deep : R.glaze, k: c ? 0.5 : 0.6, pow: 0.8 }, () => b.facets(R.mid, 6, [[0.01, -s * 1.3], [s * 0.45, -s * 0.72], [s * 0.95, 0], [s * 0.9, s * 0.2]], 0, 0, 0, 0.16)); b.at([0, s * 0.2, 0], () => slab(b, R.hi, 6, s * 0.92, 0.05, -0.02, 0.02)); if (c) b.at([0, -s * 0.9, 0], () => crystal(b, c, s * 1.1, s * 0.2, { n: 4, glow: 0.17 }), [Math.PI, 0, 0]); }
/** ring of n loose stones as one joint `name` that turns, each stone with a joint of its own `name`0… that bobs */
export function skystones(b: Make, R: Quarry, name: string, n: number, r: number, y: number, s: number, c?: Light, tilt = 0): void { b.at([0, y, 0], () => b.part(name, [0, 0, 0], () => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.4, q = s * (0.72 + 0.5 * b.rng.next()); b.at([Math.sin(a) * r, 0, Math.cos(a) * r], () => b.part(name + i, [0, 0, 0], () => skystone(b, R, q, c)), [0, a, 0]); } }, tilt ? [tilt, 0, tilt * 0.6] : undefined)); }
export function skystonesAnim(r: Rig, f: Frame, name: string, n: number, speed = 0.12, drop = 1): void { const d = droop(f); r.j(name).ry = f.spin * speed; for (let i = 0; i < n; i++) { const q = r.j(name + i); q.y = Math.sin(f.t * 1.1 + i * 2.1) * 0.09 - d * 0.5 * drop; q.rx = 0.12 * Math.sin(f.t * 0.8 + i); q.rz = 0.12 * Math.cos(f.t * 0.7 + i * 1.7); } }
/** ring of gold in segments with a gem between them, lying flat, origin in its middle */
export function goldRing(b: Make, r: number, w: number, n: number, c?: Light, S: Surf = GOLD, h = w * 0.9): void { for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU + (c ? 0.16 * Math.min(1, 0.9 / r) : 0), a1 = ((i + 1) / n) * TAU - (c ? 0.16 * Math.min(1, 0.9 / r) : 0), m = Math.max(2, Math.round((a1 - a0) * 3.4)), p: V2[] = []; for (let j = 0; j <= m; j++) { const a = a0 + ((a1 - a0) * j) / m; p.push([Math.sin(a) * (r + w), -Math.cos(a) * (r + w)]); } for (let j = m; j >= 0; j--) { const a = a0 + ((a1 - a0) * j) / m; p.push([Math.sin(a) * (r - w), -Math.cos(a) * (r - w)]); } b.at([0, 0, 0], () => b.ext(S, p, h, { b: w > 0.064 ? Math.min(0.025, w * 0.4) : 0 }), [-Math.PI / 2, 0, 0]); if (c) b.at([Math.sin(a0 - 0.16 * Math.min(1, 0.9 / r)) * r, 0, Math.cos(a0 - 0.16 * Math.min(1, 0.9 / r)) * r], () => crystal(b, c, w * 4.6, w * 1.15, { float: true, n: 4, glow: 0.17 })); } }


// ------------------------------------------------------------------ what it stands on
/** a course of big uneven blocks laid in a ring: no two alike, tops not level, the outline never a circle. `open` = angles [from, to] (0 = front, radians) left free */
export function course(b: Make, R: Quarry, o: { r: number; inner: number; y: number; h: number; n?: number; rough?: number; open?: readonly [number, number][]; S?: readonly Surf[] }): void {
  const g = b.rng, n = o.n ?? 9, q = o.rough ?? 1, S = o.S ?? [R.foot, R.foot2, R.foot, R.lo], w = Array.from({ length: n }, () => g.range(0.7, 1.4)), sum = w.reduce((s, x) => s + x, 0); let a = g.range(0, 1);
  for (let i = 0; i < n; i++) {
    const a0 = a, a1 = (a += (w[i] / sum) * TAU), m = ((a0 + a1) / 2 + Math.PI) % TAU - Math.PI, j = (k: number): number => g.range(-k, k) * q; if (o.open?.some(([u, v]) => m > u && m < v)) continue;
    const r = o.r * (1 + j(0.05)), h = o.h * (1 - g.range(0, 0.26) * q), p: V2[] = [[o.inner, a0 + 0.03], [o.inner, a1 - 0.03], [r + j(0.04), a1 - 0.035 + j(0.03)], [r * 1.02 + j(0.02), (a0 + a1) / 2 + j(0.1)], [r + j(0.04), a0 + 0.035 + j(0.03)]].map(([d, e]) => [Math.sin(e) * d, -Math.cos(e) * d] as V2);
    b.at([0, o.y + h / 2, 0], () => b.ext(S[i % S.length], p, h, { b: 0.05 }), [-Math.PI / 2 + j(0.025), j(0.025), 0]);
  }
}
/** real steps down the front from height y at radius r, each as high as a hero lifts a foot */
export function steps(b: Make, R: Quarry, y: number, r: number, w = 0.84): void { const n = Math.max(2, Math.round(y / 0.14)); glaze(b, { lo: R.glaze, k: 0.42, from: -0.1, to: y }, () => { for (let i = 0; i < n; i++) { const top = (y * (i + 1)) / (n + 0.35), e = r + (n - i) * 0.135; b.box(i % 2 ? R.mid : R.lo, w + (n - i) * 0.07, top + 0.22, e - r + 0.3, (i % 2 ? 0.015 : -0.02), -0.22, (e + r - 0.3) / 2, { b: 0.03 }); } }); }
/** standing stone beside a gate: a carved letter that glows and a raw crystal on its head. They come with level 3 */
export function waystone(b: Make, R: Quarry, c: Light, h: number, w = 0.15, i = 1): void { glaze(b, { lo: R.glaze, k: 0.6 }, () => { b.facets(R.mid, 4, [[w * 1.5, -0.2, 0.5], [w * 1.28, h * 0.5, 0.5], [w * 1.05, h, 0.5]], 0, 0, 0, 0.06); b.facets(R.hi, 4, [[w * 1.05, 0, 0.5], [w * 1.28, 0.03, 0.5], [w * 1.2, 0.1, 0.5], [0.01, 0.15, 0.5]], 0, h - 0.01, 0); }); b.at([0, h * 0.6, w * 0.86], () => rune(b, lit(c.tip, 0.3, 0.75), i, 0.13, 0.34, 0.05), [-0.08, 0, 0]); b.at([0, h + 0.07, 0], () => { crystal(b, c, 0.42, 0.1, { n: 5, glow: 0.18 }); b.at([0.07, 0, 0.03], () => crystal(b, c, 0.22, 0.06, { n: 4, glow: 0.18 }), [0.2, 0, -0.5]); }); }
/** blade of stone that leans out from the foot, with a thin gold edge and a letter that glows. They come with level 4 */
export function fin(b: Make, R: Quarry, c: Light, h: number, i = 0): void { const o = (g: number): V2[] => [[-0.2 - g, -0.2], [0.2 + g, -0.2], [0.25 + g, h * 0.34], [0.15 + g, h * 0.7], [0, h + g * 2.4], [-0.15 - g, h * 0.7], [-0.25 - g, h * 0.34]]; b.ext(GOLD, o(0.022), 0.026, { b: 0 }); glaze(b, { lo: R.glaze, k: 0.7 }, () => b.ext(R.mid, o(0), 0.14, { b: 0.04 })); b.at([0, h * 0.44, 0.075], () => rune(b, lit(c.tip, 0.26, 0.7), i, 0.15, 0.3, 0.04)); }
/**
 * What a tower stands on: big uneven blocks rooted in the ground, a third darker than the wall above and narrower than the ring of the plot. Never a round plate. Its shape tells the level, the same under every tower:
 *   1 raw: rock heaped against one side · 2 laid: a second course, steps up to the gate · 3 two standing stones with lit letters beside the steps · 4 stone blades with gold edges open round the back and sides, a gold line round the rim · 5 `awaken`.
 * The same number stands in lights: over the gate (`gate`), or on the front of the foot if `marks` is set. Returns the height to build on. Everything stays inside radius 1.16, only the steps and the standing stones reach out into the ring.
 */
export function foot(b: Make, v: number, R: Quarry, c: Light, o: { k?: number; steps?: boolean; marks?: boolean; /** side where the raw rock lies at level 1, radians */ rock?: number; /** leave this much of the front free of blocks, radians to either side: for whoever puts a beast, a door or a wheel there. `steps` does that by itself */ front?: number } = {}): number {
  const t = tierOf(v), k = o.k ?? 1, y = [0.26, 0.4, 0.48, 0.54, 0.54][t - 1], r = [1.0, 1.02, 1.05, 1.07, 1.07][t - 1] * k, ra = o.rock ?? 2.3, open: [number, number][] = [...(o.steps || o.front ? [[-(o.front ?? 0.36), o.front ?? 0.36] as [number, number]] : []), ...(t === 1 ? [[ra - 0.55, ra + 0.55] as [number, number]] : [])];
  glaze(b, { lo: R.glaze, k: 0.66, from: -0.14, to: y + 0.06 }, () => { prism(b, R.foot2, 8, r * 0.95, r * 0.86, y + 0.16, -0.2); course(b, R, { r: r * 1.03, inner: r * 0.62, y: -0.2, h: 0.2 + y * (t === 1 ? 0.8 : 0.6), n: 9, open }); if (t > 1) course(b, R, { r: r * 0.94, inner: r * 0.5, y: 0, h: y * 1.02, n: 8, rough: 0.5, open }); });
  slab(b, t === 1 ? R.foot : R.lo, 8, r * 0.86, 0.08, y - 0.065, 0.03); if (o.steps) steps(b, R, y, r * 0.9);
  if (t === 1) for (const [d, q, s, h] of [[0, 0.94, 0.4, 0.9], [-0.42, 1.06, 0.26, 0.7], [0.4, 1.0, 0.3, 0.8], [0.78, 1.1, 0.17, 0.7]]) boulder(b, { ...R, mid: R.foot, lo: R.foot2 }, s, Math.sin(ra + d) * q * k, 0, Math.cos(ra + d) * q * k, h);
  if (t > 2) for (const s of [1, -1]) b.at([Math.sin(s * 0.66) * 1.13 * k, 0, Math.cos(0.66) * 1.13 * k], () => waystone(b, R, c, t === 3 ? 0.72 : 0.86, 0.15, s > 0 ? 1 : 5), [0.05, s * 0.5, -s * 0.06]);
  if (t > 3) { b.facets(GOLD, 8, [[r * 0.86, 0, 0.5], [r * 0.87 + 0.018, 0.012, 0.5], [r * 0.87 + 0.016, 0.04, 0.5], [r * 0.85, 0.05, 0.5]], 0, y - 0.035, 0); for (const [i, a] of [[0, 1.62], [1, -1.62], [2, 2.55], [3, -2.55]]) out(b, [Math.sin(a) * 0.96 * k, 0, Math.cos(a) * 0.96 * k], a, 0.2, () => fin(b, R, c, t === 5 ? 1.12 : 1.0, i * 2 + 1)); }
  if (o.marks) b.at([0, y * 0.56 + 0.02, r * 1.0], () => marks(b, R, c, t, 0.085), [-0.42, 0, 0]); return y;
}

// ------------------------------------------------------------------ awakening
/** light in the joints of a wall: a broken line that runs up face i of a shaft, as the stone of an awakened tower shows it */
export function vein(b: Make, c: Light, r0: number, r1: number, i: number, y: number, h: number, seed = 0): void { const S = lit(c.tip, 0.42, 0.55), n = 5, lean = Math.atan((r0 - r1) / h), X = (j: number): number => (j % 2 ? 0.09 : -0.07) * (1 + 0.4 * Math.sin(j * 2.1 + seed)); face(b, r0, i, y, () => { for (let j = 0; j < n; j++) { b.stick(S, 0.05, [X(j), (h * j) / n, 0.015], [X(j + 1), (h * (j + 1)) / n, 0.015], { d: 0.05, edge: false }); if (j === 1 || j === 3) b.stick(S, 0.04, [X(j), (h * j) / n, 0.015], [X(j) + (j % 4 === 1 ? 0.15 : -0.15), (h * (j + 0.55)) / n, 0.015], { d: 0.05, edge: false }); } }, lean); }
/**
 * Level 5, the same treatment for every tower: build the branch in `b.at([0,0,0], f, undefined, AWAKE)` (larger), then call this. A crown hangs in the air over the top and a splinter of light in it, a wide ring turns round the waist, stones have torn loose and follow,
 * and light runs in the joints of the wall (`vein`). What the crown is made of belongs to the kind: `crown(i, big)` makes one of its eight points in a frame that stands on the ring and looks outward (bolts, splinters of ice, horns). `awakenAnim` moves it all and adds sparks, pillars and a pulse along the ground.
 */
export const AWAKE = 1.14;
export function awaken(b: Make, c: Light, R: Quarry, o: { /** height of the crown */ y: number; r?: number; /** height and radius of the wide ring; 0 = none */ waist?: number; wr?: number; stones?: number; crown?: (i: number, big: boolean) => void; /** substance of the rings */ ring?: Surf }): void {
  const r = o.r ?? 0.62, wr = o.wr ?? 1.75, G = o.ring ?? GOLD, point = o.crown ?? ((_i: number, big: boolean): void => crystal(b, c, big ? 0.66 : 0.4, big ? 0.11 : 0.08, { float: true, n: 4, glow: 0.18 }));
  b.at([0, o.y, 0], () => b.part('crown', [0, 0, 0], () => { goldRing(b, r, 0.045, 8, undefined, G, 0.06); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; out(b, [Math.sin(a) * r, 0, Math.cos(a) * r], a, 0.24, () => point(i, i % 2 === 0)); } }));
  b.at([0, o.y + 0.42, 0], () => b.part('star', [0, 0, 0], () => crystal(b, c, 0.9, 0.19, { float: true, glow: 0.42, idle: 0.9, n: 6 }))); b.anchor('star', 0, o.y + 0.42, 0);
  if (o.waist) b.at([0, o.waist, 0], () => b.part('waist', [0, 0, 0], () => goldRing(b, wr, 0.032, 6, c, G, 0.05), [0.16, 0, 0.1])); if (o.stones !== 0) skystones(b, R, 'aw', o.stones ?? 5, wr * 1.02, (o.waist || o.y * 0.5) - 0.3, 0.24, c);
  b.light = { anchor: 'star', color: c.lamp, intensity: 6, radius: 8, night: 0.7 };
}
export function awakenAnim(r: Rig, f: Frame, fx: TowerFx | null, c: Light, n = 5): void {
  const d = droop(f), k = kick(f.shot, 0.05, 0.3); const C = r.j('crown'); C.ry = f.spin * 0.35; C.y = 0.09 * Math.sin(f.t * 1.3) - d * 0.7 + k * 0.16; C.s = 1 + k * 0.1; C.rz = 0.04 * Math.sin(f.t * 0.9) + d * 0.2; const s = r.j('star'); s.ry = -f.spin * 0.9; s.y = 0.12 * Math.sin(f.t * 1.3 + 0.6) - d * 0.8 + k * 0.2; s.s = 1 + k * 0.25;
  const w = r.j('waist'); w.ry = -f.spin * 0.28; w.y = 0.07 * Math.sin(f.t * 0.9) - d * 0.5; skystonesAnim(r, f, 'aw', n, 0.14);
  // by day the light lies on the stone; only in the dark does it hang in the air, soft, without an edge and without rays (a star with points is the sign of the Hearth)
  if (!on(r, f, fx)) return; const o = r.root.position, a = 1 - f.dis, N = f.night; r.at('star', _a); for (let i = 0; i < 6; i++) fx.sprite(Q.GLOW, _a, (2.5 - i * 0.38) * (1 + 0.04 * Math.sin(f.t * 2)) + k * 0.6, i > 3 ? c.pale : c.c, (0.02 + 0.085 * N + 0.06 * k) * a, 0, 0, -1.3 + i * 0.02);
  for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + 0.3, u = (f.t * 0.35 + i * 0.37) % 1, h = Math.sin(u * Math.PI); _b.set(o.x + Math.sin(q) * 1.45, o.y + 0.1 + u * 1.5, o.z + Math.cos(q) * 1.45); _c.copy(_b); _c.y += 0.5 + 1.1 * h; fx.ribbon(RB.BEAM, _b, _c, null, 0.05 * h, 0.01, c.c, 0.85 * a, i); }
  for (let i = 0; i < 9; i++) { const q = f.t * 0.24 + i / 9 + f.seed, u = q % 1, g = i * 2.4 + Math.floor(q) * 1.7, e = 1.5 - u * 0.5; _b.set(o.x + Math.sin(g + u) * e, o.y + 0.2 + u * r.d.height * 0.8, o.z + Math.cos(g + u) * e); fx.sprite(Q.SPARK, _b, 0.24 * Math.sin(u * Math.PI), i % 3 ? c.pale : c.c, a, 0, u * 3, 0.2); }
  { const u = (f.t * 0.42) % 1; _b.set(o.x, o.y + 0.06, o.z); fx.sprite(Q.RING, _b, 1.5 + u * 1.0, c.c, (1 - u) * 0.9 * a, 0, 0, 0.22 * (1 - u) + 0.05); }
}
const _c = new THREE.Vector3();
/** sparks that rise from a light, for anything that burns or hums */
export function embers(r: Rig, f: Frame, fx: TowerFx | null, c: Light, n: number, y: number, rad: number, h = 1.4, size = 0.16): void { if (!on(r, f, fx)) return; const o = r.root.position; for (let i = 0; i < n; i++) { const q = f.t * 0.3 + i / n + f.seed * 0.31, u = q % 1, a = i * 2.4 + Math.floor(q) * 2.1; _b.set(o.x + Math.sin(a + u * 0.7) * rad * (1 - u * 0.3), o.y + y + u * h, o.z + Math.cos(a + u * 0.7) * rad * (1 - u * 0.3)); fx.sprite(Q.SPARK, _b, size * Math.sin(u * Math.PI), i % 2 ? c.pale : c.c, 1 - f.dis, 0, u * 2, 0.2); } }
/** a light one sees from afar in the dark: soft, many thin rings on top of each other, nothing by day. Give every tower one */
export function beacon(r: Rig, f: Frame, fx: TowerFx | null, anchor: string, c: Light, size = 1.6): void { if (!on(r, f, fx) || f.night < 0.05) return; r.at(anchor, _a); const k = (1 + 0.05 * Math.sin(f.t * 2.3 + f.seed)) * size, a = f.night * (1 - f.dis); for (let i = 0; i < 4; i++) fx.sprite(Q.GLOW, _a, k * (1 - i * 0.21), i > 2 ? c.pale : c.c, 0.12 * a, 0, 0, -0.4 + i * 0.02); }
/** crystals brighten while a tower draws breath and flare when it lets go */
export function breathe(r: Rig, f: Frame, flare = 0.35): void { r.data.charge = Math.max(r.data.charge, clamp01(0.55 + 0.1 * Math.sin(f.t * 1.7 + f.seed) + f.ant * 0.4 + kick(f.shot, 0.02, flare) * 0.6) * (1 - f.dis)); }
