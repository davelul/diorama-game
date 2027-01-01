/**
 * Bell Shrine (`musicbox`): a gate one can look through, with a bell in it. The only tower with air in its middle: two posts, a roof with its corners in the sky, and bronze between them that swings.
 * The roofs are long and narrow so that the bell is never hidden from above, and on the right hangs the log that strikes it: back it goes, and the whole valley knows what comes.
 * 1 two stone posts, a curved beam, one bell · 2 a real roof in teal, a straw rope with paper, long strips of cloth · 3 a shrine with two roofs, the bell hangs in nothing between them, lanterns
 * 4a Carillon: a mother and two children, each under a roof of its own, one after the other · 4b Lullaby: a silver crescent stands on the roof and the bell sleeps in its clouds · 5 awakened: over the shrine hangs a bell as tall as the shrine was. At rest it is six hoops and a breath of glass; when it strikes it is there, whole, in gold.
 */
import * as THREE from 'three';
import type { Make, P2, V2, V3 } from '../make';
import { glassS } from '../glass';
import { metal, paint, type Surf } from '../paint';
import type { Build, Frame, Rig } from '../rig';
import { Q, R as RB, type TowerFx } from '../fx';
import { TAU, clamp01, droop, ease, kick } from './common';
import { COL, _a, _b, on, zzz } from './play';
import { BEAM, CLOTH, GOLD, LIGHT, ROCK, ROOF, TIMBER, awaken, awakenAnim, beacon, branchOf, breathe, foot, gate, glaze, lit, marks, rune, slab, tierOf, type Light } from './masonry';
import { great, type Great } from './toybox';

const A = LIGHT.amber, R = ROCK.moon, BRONZE = metal('#c06a34', 0.78), BRONZE2 = metal('#8a4428', 0.6), TEAL2 = paint('#0d8288'), EAVE = paint('#0a5560'), STRAW = paint('#f4dca0'), PAPER = paint('#fffaf0', 0.1), CLOUD = paint('#e9e6ff', 0.15), CLOUD2 = paint('#b9b6ee', 0.1), SILVER = metal('#d8e2f6', 0.8), VERMIL = paint('#d8452e');
/** moonlight, for the branch that sings to sleep */
const MOON: Light = { deep: '#3a48c0', mid: '#8fb8ff', tip: '#f2f7ff', c: new THREE.Color('#8fb8ff'), pale: new THREE.Color('#f2f7ff'), lamp: '#a8c4ff' };

// ------------------------------------------------------------------ parts
interface Roof { y: number; /** half length, half depth, height, half length of the ridge, how far the corners go up */ l: number; d: number; h: number; rl: number; up: number; n?: number; /** cut it off at this share of the height: room for a floor */ cut?: number; ends?: boolean }
/** temple roof, ridge along X: tiles in two teals, hollow slopes, corners that lift. Returns the height of the ridge (or of the cut) */
function temple(b: Make, o: Roof): number {
  const { y, l, d, h, rl, up } = o, c = o.cut ?? 1, n = o.n ?? 12, Y = (v: number): number => h * (0.42 * v + 0.58 * v * v), L = (v: number): number => rl + (l - rl) * Math.pow(1 - v, 1.25), D = (v: number): number => d * (1 - v) + 0.035 * v, lift = (s: number, v: number): number => up * Math.pow(Math.abs(s), 3.2) * Math.pow(1 - v, 1.6);
  const P = (side: number, s: number, v: number, e = 0): V3 => { const q = L(v) + e, z = D(v) + e, yy = y + Y(v) + lift(s, v); return side === 0 ? [s * q, yy, z] : side === 1 ? [q, yy, -s * z] : side === 2 ? [-s * q, yy, -z] : [-q, yy, s * z]; };
  glaze(b, { lo: '#0a4f78', hi: '#7ff0d8', k: 0.5, kh: 0.42, pow: 0.9 }, () => { for (let k = 0; k < 4; k++) { const m = k % 2 ? Math.max(4, Math.round(n * 0.4)) : n; b.sheet(ROOF.teal, m, 4, (u, v) => P(k, u * 2 - 1, v * c), { two: false, S2: (u) => (Math.floor(u * m) % 2 ? TEAL2 : ROOF.teal), len: [k % 2 ? d * 2 : l * 2, h] }); } });
  glaze(b, { lo: '#063a4a', k: 0.3 }, () => { for (let k = 0; k < 4; k++) b.sheet(EAVE, k % 2 ? 3 : 6, 1, (u, v) => { const s = (1 - u) * 2 - 1, p = P(k, s, 0, -0.02), q = 1 - v * 0.5; return [p[0] * q, p[1] - 0.09 + v * 0.05, p[2] * q]; }, { two: false, len: [l, d] }); });
  for (const k of [0, 1, 3]) { const m = k % 2 ? 4 : 8, rim = (e: number, dy: number): V3[] => Array.from({ length: m + 1 }, (_, i) => { const p = P(k, (i / m) * 2 - 1, 0, e); return [p[0], p[1] + dy, p[2]] as V3; }); b.tube(R.hi, 0.055, rim(0.0, -0.05), { raw: true, seg: 4 }); if (k === 0) b.tube(GOLD, 0.026, rim(0.055, -0.05), { raw: true, seg: 3 }); }
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const p: V3[] = [], m = n < 10 ? 2 : 3; for (let i = 0; i <= m; i++) { const v = (i / m) * c, q = P(0, sx, v); p.push([q[0], q[1] + 0.03, q[2] * sz]); } b.tube(TEAL2, (t) => 0.075 - 0.02 * t, [[p[0][0] * 1.06, p[0][1] + 0.1, p[0][2] * 1.1], ...p], { raw: true, seg: 4 }); }
  if (c < 1) return y + Y(c); const e = rl + 0.1, pts: V2[] = []; for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; pts.push([u * e, 0.1 + 0.15 * Math.pow(Math.abs(u), 3)]); } for (let i = 6; i >= 0; i--) { const u = i / 3 - 1; pts.push([u * (e - 0.05), -0.08 + 0.05 * Math.pow(Math.abs(u), 3)]); } b.at([0, y + h + 0.02, 0], () => b.ext(TEAL2, pts, 0.17, { b: 0.03 }));
  if (o.ends !== false) for (const s of [1, -1]) b.at([s * (e - 0.02), y + h + 0.16, 0], () => horn(b, 1, s));
  return y + h;
}
/** the curl that ends a ridge, standing on the origin */
function horn(b: Make, k: number, s = 1): void { glaze(b, { lo: '#0a5a70', hi: '#a8fbe2', k: 0.3, kh: 0.5 }, () => b.ext(ROOF.teal, ([[-0.14, -0.14], [0.12, -0.14], [0.2, 0.06], [0.14, 0.26], [0.0, 0.4], [-0.1, 0.42], [0.0, 0.27], [-0.02, 0.12], [-0.13, 0.04]] as V2[]).map(([x, q]) => [x * s * k, q * k] as V2), 0.13 * k, { b: 0.03 * k })); }
const bellProfile = (r: number, h: number): P2[] => [[r * 0.84, -h], [r, -h * 0.985], [r * 0.985, -h * 0.92], [r * 0.84, -h * 0.76], [r * 0.74, -h * 0.52], [r * 0.69, -h * 0.28], [r * 0.58, -h * 0.1], [r * 0.34, -h * 0.018], [0, 0]];
/** a bell that hangs from the origin: loop, shoulder, belt, lip, a letter that burns when it is struck */
function bell(b: Make, r: number, h: number, c: Light, i = 1, S: Surf = BRONZE, lo = '#5a1f4a', hi = '#ffd49a', S2: Surf = BRONZE2): void {
  glaze(b, { lo, hi, k: 0.42, kh: 0.42, pow: 0.8 }, () => b.lathe(S, bellProfile(r, h), 0, -0.1, 0, { seg: r > 0.4 ? 14 : 10 })); b.lathe(lit(c.mid, 0.2, 0.3), [[r * 0.83, -h * 0.97], [r * 0.5, -h * 0.9], [0, -h * 0.86]].reverse() as P2[], 0, -0.1, 0, { seg: 10, edge: false });
  b.at([0, -0.06, 0], () => b.at([0, 0, 0], () => b.torus(S2, r * 0.17, r * 0.065, 0, 0, 0, { seg: 8 }), [Math.PI / 2, 0, 0])); for (const [y, q] of [[0.2, 0.655], [0.82, 0.905]]) b.lathe(S2, [[r * (q + 0.01), -0.06 * r], [r * (q + 0.06), 0.01 * r], [r * (q - 0.01), 0.08 * r]], 0, -0.1 - h * y, 0, { seg: r > 0.4 ? 14 : 10 });
  b.at([0, -0.1 - h * 0.49, r * 0.75], () => { rune(b, lit(c.tip, 0.34, 0.4), i, r * 0.27, 0.36, 0.06); }, [-0.1, 0, 0]); b.ball(S2, r * 0.13, 0, -0.1 - h * 1.02, 0, { seg: 6 });
}
/** the log that strikes, on two ropes from the height of the origin; its nose points toward -X and rests `gap` right of it */
function striker(b: Make, drop: number, len: number, gap: number): void { b.at([gap, -drop, 0], () => { b.at([0, 0, 0], () => { glaze(b, { lo: '#5c2c3a', hi: '#e6b078', k: 0.3, kh: 0.3 }, () => b.lathe(TIMBER, [[0, 0], [0.13, 0], [0.15, 0.06], [0.15, len], [0, len]], 0, 0, 0, { seg: 8 })); b.facets(VERMIL, 8, [[0.156, 0.16], [0.172, 0.18], [0.172, 0.3], [0.156, 0.32]]); b.facets(PAPER, 8, [[0.02, -0.02], [0.13, -0.02], [0.15, 0.06]]); }, [0, 0, -Math.PI / 2]); }); for (const x of [gap + 0.24, gap + len - 0.18]) b.stick(STRAW, 0.05, [x, -drop + 0.12, 0], [x * 0.9 + 0.05, 0, 0], { edge: false }); }
/** stone post with a foot and a cap of its own */
function post(b: Make, x: number, z: number, y: number, h: number, w = 0.3): void { b.at([x, y, z], () => { glaze(b, { lo: R.glaze, hi: '#fff4dc', k: 0.6, kh: 0.15, strata: true }, () => { b.box(R.lo, w * 1.7, 0.26, w * 1.7, 0, -0.06, 0, { b: 0.045, taper: 0.86 }); b.box(R.mid, w * 1.06, h * 0.5, w * 1.06, 0, 0.16, 0, { b: 0.035, taper: 0.95 }); b.box(R.mid, w * 0.98, h * 0.5 - 0.14, w * 0.98, 0, 0.16 + h * 0.5, 0, { b: 0.035, taper: 0.95 }); }); b.box(R.hi, w * 1.28, 0.1, w * 1.28, 0, h - 0.04, 0, { b: 0.025 }); }); }
/** long strip of cloth hanging from the origin and blown a little toward +X */
function strip(b: Make, S: Surf, w: number, l: number, ph: number): void { glaze(b, { lo: '#0a6a86', k: 0.5 }, () => b.sheet(S, 2, 7, (u, v) => [(u - 0.5) * w * (1 - 0.3 * v) + 0.22 * l * v * v, -v * l * (1 - 0.06 * v), 0.07 * Math.sin(v * 5 + ph) * v + 0.02], { fl: (_u, v) => v * 0.85, len: [w, l] })); }
/** straw rope from a to e, thick in the middle, with paper zigzags and tassels */
function strawRope(b: Make, a: V3, e: V3, sag: number, r: number): void { const P = (t: number): V3 => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (e[2] - a[2]) * t], p: V3[] = Array.from({ length: 11 }, (_, i) => P(i / 10)); b.tube(STRAW, (t) => r * (0.5 + 0.9 * Math.sin(t * Math.PI)) * (Math.round(t * 10) % 2 ? 1.12 : 0.88), p, { raw: true, seg: 6 }); for (const t of [0.24, 0.5, 0.76]) { const q = P(t); b.at([q[0], q[1] - r, q[2] + 0.02], () => b.sheet(PAPER, 1, 4, (u, v) => [(u - 0.5) * 0.13 + (Math.round(v * 4) % 2 ? 0.05 : -0.05), -v * 0.34, 0.01 + 0.05 * v], { fl: (_u, v) => v * 0.8, len: [0.13, 0.34] })); } }
/** lantern on a joint `ln`i, hanging from the origin */
function lantern(b: Make, i: number, c: Light, k = 1): void { b.part('ln' + i, [0, 0, 0], () => { b.stick(BEAM, 0.03, [0, 0, 0], [0, -0.16 * k, 0], { edge: false }); b.facets(EAVE, 6, [[0.01, 0.1 * k], [0.15 * k, 0], [0.12 * k, -0.03]], 0, -0.2 * k, 0); glaze(b, { lo: c.mid, hi: c.tip, k: 0.5, kh: 0.5 }, () => b.facets(lit(c.mid, 0.3, 0.85), 6, [[0.08 * k, -0.3 * k], [0.13 * k, -0.2 * k], [0.13 * k, -0.08 * k], [0.09 * k, 0]], 0, -0.2 * k, 0)); b.facets(EAVE, 6, [[0.01, -0.06], [0.09 * k, -0.04], [0.09 * k, 0]], 0, -0.5 * k, 0); }); }
/** the closed half: a small room of stone with a lit gate. Returns the height of its walls */
function room(b: Make, v: number, y: number, c: Light, w = 1.62, h = 1.22, d = 1.06): number { glaze(b, { lo: R.glaze, hi: '#fff4dc', k: 0.62, kh: 0.14, pow: 0.62, strata: true }, () => { b.box(R.mid, w, h, d, 0, y, -0.04, { b: 0.03, taper: 0.96 }); for (const s of [1, -1]) { b.box(R.hi, 0.24, h, 0.24, s * (w / 2 - 0.08), y, d / 2 - 0.12, { b: 0.035, taper: 0.94 }); b.box(R.lo, 0.34, 0.26, 0.34, s * (w / 2 - 0.08), y - 0.04, d / 2 - 0.12, { b: 0.035 }); } }); b.at([0, y, d / 2 - 0.06], () => gate(b, R, c, tierOf(v), { w: 0.66, h: 1.1, d: 0.26 })); return y + h; }

// ------------------------------------------------------------------ movement
/** rest angle of the log: drawn back while it waits for the blow, through the middle at the blow, one sigh after it */
const logAngle = (f: Frame, t = f.shot): number => (1 - f.dis) * (t < 0.09 ? 0.52 * (1 - ease(t / 0.07)) - 0.1 * clamp01(t / 0.07) : 0.52 * ease(f.ant) + 0.2 * Math.exp(-(t - 0.09) * 2.2) * Math.sin((t - 0.09) * 5.4)) ;
/** how far a bell swings t seconds after it was hit */
const sway = (t: number, k = 1): number => (t < 0 ? 0 : -0.44 * k * Math.sin(t * 5.2 / Math.sqrt(k)) * Math.exp(-t * 1.05));
function ringOut(r: Rig, f: Frame, fx: TowerFx | null, c: Light, t: number, at: string, k = 1, rad = 3.2): void {
  if (!on(r, f, fx) || t < 0 || f.dis > 0.6) return; const o = r.root.position; for (let i = 0; i < 2; i++) { const u = (t - i * 0.14) / 0.85; if (u > 0 && u < 1) { _a.set(o.x, o.y + 0.07, o.z); fx.sprite(Q.RING, _a, (0.9 + (1 - (1 - u) * (1 - u)) * rad) * k, i ? c.pale : c.c, 1 - u, 0, 0, 0.16 * (1 - u) + 0.03); } } if (t < 0.3) { const u = t / 0.3; r.at(at, _a); fx.sprite(Q.HALO, _a, (0.9 + 0.9 * u) * k, c.pale, (1 - u) * 0.9, 12, t * 2, -0.5); }
}
/** a line of light to everybody who hears it. `links` = world positions the view hands over */
function links(r: Rig, f: Frame, fx: TowerFx | null, c: Light, from: string, t: number, long: number): void { const L = (f as Frame & Great).links; if (!L || !on(r, f, fx) || t < 0 || t > long) return; r.at(from, _a); const u = clamp01(t / 0.22), a = 1 - ease((t - long * 0.5) / (long * 0.5)); L.forEach((p, i) => { _b.set(_a.x + (p.x - _a.x) * u, _a.y + (p.y - _a.y) * u, _a.z + (p.z - _a.z) * u); _m.copy(_a).add(_b).multiplyScalar(0.5); _m.y += 1.3; fx.ribbon(RB.BEAM, _a, _b, _m, 0.09 * a, 0.05 * a, i % 2 ? c.pale : c.c, a, i * 0.3); if (u >= 1) fx.sprite(Q.SPARK, _b, 0.6 * a, c.pale, a, 0, i + t * 3, 0.4); }); }
const _m = new THREE.Vector3();
const lanterns = (r: Rig, f: Frame, n: number): void => { for (let i = 0; i < n; i++) { const p = r.j('ln' + i), t = f.shot - 0.05 * i; p.rz = 0.1 * Math.sin(f.t * 1.3 + i * 1.9) + 0.35 * (t > 0 ? Math.sin(t * 7) * Math.exp(-t * 1.6) : 0) * (1 - f.dis); p.rx = 0.07 * Math.sin(f.t * 1.1 + i); } };

// ------------------------------------------------------------------ the great bell
const HOOPS = 6;
/** hangs from the origin. Six bands that are hoops as long as it sleeps and close to a whole bell at the stroke; between them a breath of glass */
function greatBell(b: Make, r: number, h: number, c: Light): void {
  const prof = bellProfile(r, h), at = (t: number): number => { const y = -h * t; for (let i = 0; i + 1 < prof.length; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y1 && y >= y0 - 1e-6 && i > 0) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1); } return r * 0.86; };
  b.glass(() => b.lathe(glassS('#ffdf9a', 0, 0.35, 0.25, 0.35), prof.slice(1, -1), 0, 0, 0, { seg: 20, edge: false })); const T = [0.99, 0.84, 0.64, 0.42, 0.22, 0.09, 0.005];
  for (let i = 0; i < HOOPS; i++) { const t0 = T[i], t1 = T[i + 1], r0 = at(t0), r1 = i === HOOPS - 1 ? 0.06 : at(t1); b.part('hp' + i, [0, -h * t0, 0], () => glaze(b, { lo: '#a8541a', hi: '#ffdc84', k: 0.85, kh: 0.55, from: -1.1, to: 1.3, dir: [-0.6, 0.3, 0.35] }, () => b.lathe(lit('#e0a038', 0.08, 0.5), [[r0, 0], [(r0 + r1) / 2 + 0.01, (t0 - t1) * h * 0.5], [r1, (t0 - t1) * h]], 0, 0, 0, { seg: 20, edge: false }))); }
  for (let i = 0; i < 2; i++) b.facets(GOLD, 20, [[r * (i ? 0.72 : 0.99) - 0.02, -0.05], [r * (i ? 0.72 : 0.99) + 0.05, -0.03], [r * (i ? 0.72 : 0.99) + 0.05, 0.04], [r * (i ? 0.72 : 0.99) - 0.02, 0.06]], 0, -h * (i ? 0.44 : 0.96), 0); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.tube(GOLD, 0.03, [0.94, 0.72, 0.46, 0.22, 0.08].map((t) => [Math.sin(a) * at(t), -h * t, Math.cos(a) * at(t)] as V3), { raw: true, seg: 3 }); }
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * TAU + 0.0; b.at([Math.sin(a) * r * 0.84, -h * 0.66, Math.cos(a) * r * 0.84], () => b.at([0, 0, 0], () => rune(b, lit(c.tip, 0.4, 0.6), i * 2 + 1, 0.26, 0.3, 0.05), [-0.2, 0, 0]), [0, a, 0]); }
  b.at([0, 0.14, 0], () => b.at([0, 0, 0], () => b.torus(GOLD, 0.2, 0.05, 0, 0, 0, { seg: 10 }), [Math.PI / 2, 0, 0])); b.anchor('lip', 0, -h, 0); b.anchor('heart', 0, -h * 0.5, 0);
}
/** `hit` 0..1 = how much of it is there */
function greatAnim(r: Rig, f: Frame, hit: number, lean: number): void { const p = r.j('great'), d = droop(f); p.rz = lean + 0.02 * Math.sin(f.t * 0.8); p.rx = 0.02 * Math.sin(f.t * 0.63); p.y = 0.07 * Math.sin(f.t * 0.9) - d * 0.35; r.data.charge = Math.max(r.data.charge * 0.5, hit * 0.5); r.data.heat = Math.max(r.data.heat, hit * 0.6); for (let i = 0; i < HOOPS; i++) { const q = r.j('hp' + i), k = clamp01(hit * 1.7 - (i / HOOPS) * 0.7); q.ly = Math.max(0.035, k); q.s = (1 + 0.02 * k) * (1 - 0.1 * f.dis); } }

export const musicbox: Build = (b, v) => {
  const t = tierOf(v), br = branchOf(v);
  if (t <= 2) {
    const y0 = foot(b, v, R, A, { k: 1.02, steps: true, rock: 2.2 }), X = 0.98, H = t === 1 ? 1.86 : 2.12, top = y0 + H, r = t === 1 ? 0.48 : 0.54, hb = t === 1 ? 0.86 : 0.98;
    b.drop(1, () => { post(b, -X, 0, y0 - 0.1, H + 0.1, 0.32); for (const s of [1, -1]) post(b, X, s * 0.27, y0 - 0.1, H + 0.1, 0.21); if (t === 1) slab(b, R.hi, 8, 0.66, 0.07, y0 + 0.0); });
    b.drop(2, () => { b.at([0, top - 0.34, 0], () => b.box(BEAM, 2.7, 0.17, 0.17, 0, 0, 0, { b: 0.03 })); if (t === 1) { const q: V2[] = []; for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; q.push([u * 1.72, 0.2 + 0.24 * u * u * u * u + 0.02 * u * u]); } for (let i = 8; i >= 0; i--) { const u = i / 4 - 1; q.push([u * 1.6, -0.02 + 0.16 * u * u * u * u]); } b.at([0, top + 0.02, 0], () => { b.ext(R.hi, q, 0.46, { b: 0.05 }); const C = (k: number, d0: number, d1: number): V2[] => [...q.slice(0, 9).map(([x, y]) => [x * k, y + d0] as V2), ...q.slice(0, 9).reverse().map(([x, y]) => [x * (k + 0.03), y + d1] as V2)]; glaze(b, { lo: '#0a5a78', hi: '#8af4da', k: 0.4, kh: 0.4 }, () => b.ext(ROOF.teal, C(1.03, 0.02, 0.2), 0.72, { b: 0.05 })); b.ext(GOLD, C(1.02, -0.02, 0.03), 0.66, { b: 0 }); }); } });
    b.drop(3, () => { if (t === 2) { b.box(BEAM, 2.5, 0.12, 0.84, 0, top, 0, { b: 0.03 }); temple(b, { y: top + 0.1, l: 1.66, d: 0.66, h: 0.94, rl: 0.86, up: 0.34 }); } });
    b.at([0, top - 0.02, 0.1], () => marksPlate(b, t, A)); b.drop(4, () => b.at([0, top - 0.3, 0.06], () => { b.part('bell0', [0, 0, 0], () => { bell(b, r, hb, A); b.anchor('b0', 0, -hb * 0.6, r); }); b.part('log', [0, 0, -0.06], () => striker(b, hb * 0.72, 1.12, r + 0.16)); }));
    if (t === 2) b.drop(5, () => { strawRope(b, [-X + 0.02, top - 0.3, 0.3], [X - 0.02, top - 0.3, 0.38], 0.18, 0.085); for (const [x, l, z] of [[-1.55, 1.36, 0.5], [-1.3, 1.0, 0.58], [1.52, 1.16, 0.5]]) b.at([x, top + 0.24, z], () => strip(b, x === -1.3 ? CLOTH.cream : CLOTH.teal, 0.22, l, x * 3)); });
    b.light = { anchor: 'b0', color: A.lamp, intensity: 2.5 + t, radius: 4 + t * 0.5, night: 1 };
    return (r2, f, fx) => { breathe(r2, f); const g = r2.j('bell0'), d = droop(f); g.rz = sway(f.shot - 0.06) * (1 - f.dis) + 0.025 * Math.sin(f.t * 1.1) + d * 0.2; r2.j('log').rz = logAngle(f) - d * 0.12; r2.data.heat = Math.max(r2.data.heat, kick(f.shot - 0.05, 0.03, 0.5)); ringOut(r2, f, fx, A, f.shot - 0.06, 'b0', 1); links(r2, f, fx, A, 'b0', f.shot - 0.06, 0.6); beacon(r2, f, fx, 'b0', A, 1.1 + 0.3 * t); };
  }
  const C = br === 2 ? MOON : A, K = t === 5 ? 1.06 : 1, y0 = foot(b, v, R, C, { k: 1.14, steps: true });
  if (t === 3) {
    let y1 = 0, y2 = 0; b.drop(1, () => { y1 = room(b, v, y0, A); });
    b.drop(2, () => { y2 = temple(b, { y: y1 - 0.02, l: 1.42, d: 1.0, h: 0.86, rl: 0.9, up: 0.24, cut: 0.56 }); b.box(R.hi, 2.0, 0.08, 0.98, 0, y2 - 0.03, 0, { b: 0.025 }); b.box(GOLD, 2.04, 0.035, 1.02, 0, y2 - 0.05, 0, { edge: false }); b.at([0, y2 + 0.05, 0.0], () => b.facets(lit(A.mid, 0.3, 0.7), 12, [[0.5, 0], [0.5, 0.03], [0.4, 0.03], [0.4, 0]])); });
    const T = y2 + 1.5; b.drop(3, () => { for (const [x, z] of [[-0.94, 0.4], [-0.94, -0.4], [0.94, 0.4], [0.94, -0.4]]) b.stick(VERMIL, 0.14, [x, y2, z], [x * 0.97, T + 0.04, z * 0.96]); b.box(BEAM, 2.2, 0.12, 0.92, 0, T, 0, { b: 0.03 }); b.box(BEAM, 1.1, 0.13, 0.15, 1.35, T - 0.06, 0, { b: 0.02 }); temple(b, { y: T + 0.1, l: 1.6, d: 0.68, h: 1.0, rl: 0.8, up: 0.38 }); });
    b.drop(4, () => { b.at([0, y2 + 1.3, 0.02], () => b.part('bell0', [0, 0, 0], () => { bell(b, 0.52, 0.96, A); b.anchor('b0', 0, -0.6, 0.5); })); b.at([0, T - 0.02, 0], () => b.part('log', [0, 0, 0], () => striker(b, 0.86, 1.0, 0.7))); });
    b.drop(5, () => { for (const [x, z, i] of [[-1.44, 0.98, 0], [1.44, 0.98, 1]]) b.at([x, y1 + 0.16, z], () => lantern(b, i, A, 1.0)); for (const [x, l, s] of [[-1.5, 1.5, 0], [-1.24, 1.05, 1], [1.56, 1.2, 0]]) b.at([x, T + 0.28, 0.56], () => strip(b, s ? CLOTH.cream : CLOTH.teal, 0.22, l, x * 3)); });
    b.light = { anchor: 'b0', color: A.lamp, intensity: 5, radius: 6, night: 0.9 };
    return (r, f, fx) => { breathe(r, f); const g = r.j('bell0'), d = droop(f); g.rz = sway(f.shot - 0.06) * (1 - f.dis) + d * 0.25; g.y = 0.07 * Math.sin(f.t * 1.2) - d * 0.3; g.ry = 0.1 * Math.sin(f.t * 0.5); r.j('log').rz = logAngle(f) - d * 0.12; lanterns(r, f, 2); r.data.heat = Math.max(r.data.heat, kick(f.shot - 0.05, 0.03, 0.5)); ringOut(r, f, fx, A, f.shot - 0.06, 'b0', 1.1); links(r, f, fx, A, 'b0', f.shot - 0.06, 0.6); beacon(r, f, fx, 'b0', A, 1.8); };
  }
  if (t === 4 && br === 1) { // ---- Carillon
    let y1 = 0, y2 = 0; b.drop(1, () => { y1 = room(b, v, y0, A); }); b.drop(2, () => { y2 = temple(b, { y: y1 - 0.02, l: 1.24, d: 0.98, h: 0.82, rl: 0.8, up: 0.16, cut: 0.5, n: 10 }); b.box(R.hi, 1.84, 0.08, 1.0, 0, y2 - 0.03, 0, { b: 0.025 }); b.box(GOLD, 1.88, 0.035, 1.04, 0, y2 - 0.05, 0, { edge: false }); });
    const bay = (x: number, z: number, w: number, base: number, T: number, rb: number, hb: number, i: number, rh: number): void => { if (i) for (const s of [1, -1]) b.box(R.lo, 0.32, 0.5, 0.34, x + s * w, -0.1, z, { b: 0.05, taper: 0.8 }); for (const s of [1, -1]) for (const q of i === 0 ? [1, -1] : [0]) b.stick(VERMIL, 0.15, [x + s * w, base, z + q * 0.36], [x + s * w * 0.98, T + 0.04, z + q * 0.34]); b.at([x, 0, z], () => { b.box(BEAM, w * 2 + 0.34, 0.11, i === 0 ? 0.8 : 0.6, 0, T, 0, { b: 0.025 }); temple(b, { y: T + 0.08, l: w + (i ? 0.36 : 0.5), d: i === 0 ? 0.6 : 0.44, h: rh, rl: w * 0.66, up: 0.26 - 0.04 * i, n: i ? 8 : 10, ends: i === 0 }); b.at([0, T, 0.05], () => b.part('bell' + i, [0, 0, 0], () => { const q = i ? 0.2 : 0.1; b.stick(STRAW, 0.06, [0, 0.02, 0], [0, -q - 0.04, 0], { edge: false }); b.at([0, -q, 0], () => bell(b, rb, hb, A, i * 2 + 1)); b.anchor('b' + i, 0, -q - hb * 0.6, rb); })); }); };
    b.drop(4, () => bay(-1.34, 0.28, 0.44, y0 - 0.25, y2 + 0.8, 0.37, 0.7, 1, 0.58)); b.drop(5, () => bay(1.32, 0.32, 0.37, y0 - 0.25, y2 + 0.28, 0.28, 0.5, 2, 0.48)); b.drop(3, () => bay(0, -0.06, 0.78, y2, y2 + 1.74, 0.58, 1.1, 0, 0.96));
    b.light = { anchor: 'b0', color: A.lamp, intensity: 5, radius: 6, night: 0.9 }; return (r, f, fx) => { breathe(r, f); carillon(r, f, fx, A, 3, f.shot, 0.3); beacon(r, f, fx, 'b0', A, 2.0); };
  }
  if (t === 4) { // ---- Lullaby
    let y1 = 0, y2 = 0; b.drop(1, () => { y1 = room(b, v, y0, MOON); }); b.drop(2, () => { y2 = temple(b, { y: y1 - 0.02, l: 1.5, d: 1.02, h: 0.92, rl: 0.66, up: 0.32, n: 12, ends: false }); }); b.at([0, y2 - 0.1, 0], () => moonAndBell(b, 1.22)); b.drop(5, () => { for (const [x, z, i] of [[-1.5, 1.0, 0], [1.5, 1.0, 1]]) b.at([x, y1 + 0.24, z], () => lantern(b, i, MOON, 1.0)); for (const [x, l] of [[-1.5, 1.2], [1.52, 1.0]]) b.at([x, y1 + 0.24, 0.6], () => strip(b, CLOTH.cream, 0.2, l, x * 3)); });
    b.light = { anchor: 'b0', color: MOON.lamp, intensity: 5, radius: 6, night: 0.9 }; return (r, f, fx) => { breathe(r, f); lanterns(r, f, 2); lullaby(r, f, fx, 1); beacon(r, f, fx, 'b0', MOON, 2.2); };
  }
  // ---- awakened: the shrine below, the great bell over it
  let y2 = 0; b.at([0, 0, 0], () => { let y1 = 0; b.drop(1, () => { y1 = room(b, v, y0, C); }); b.drop(2, () => { y2 = temple(b, { y: y1 - 0.02, l: 1.5, d: 1.06, h: 0.86, rl: 0.9, up: 0.34, cut: 0.56, n: 10 }); b.box(R.hi, 2.0, 0.08, 1.02, 0, y2 - 0.03, 0, { b: 0.025 }); b.box(GOLD, 2.04, 0.035, 1.06, 0, y2 - 0.05, 0, { edge: false }); }); b.drop(5, () => { for (const [x, z, i] of [[-1.52, 1.04, 0], [1.52, 1.04, 1]]) b.at([x, y1 + 0.26, z], () => lantern(b, i, C, 1.1)); }); b.at([0, y2, 0], () => { if (br === 1) for (const [x, y, z, rb, hb, i] of [[0.02, 1.95, 0.05, 0.44, 0.84, 0], [-0.52, 1.1, 0.34, 0.3, 0.56, 1], [0.54, 0.86, 0.4, 0.22, 0.42, 2]]) b.at([x, y, z], () => b.part('bell' + i, [0, 0, 0], () => { bell(b, rb, hb, A, i * 2 + 1); b.anchor('b' + i, 0, -hb * 0.6, rb); })); else b.drop(3, () => moonAndBell(b, 0.86, false)); }); }, undefined, K);
  const gr = 1.34, gh = 3.1, gy = y2 * K + gh + 0.42; b.drop(6, () => b.at([0, gy, 0], () => b.part('great', [0, 0, 0], () => greatBell(b, gr, gh, C)))); if (br === 2) b.drop(7, () => b.at([-0.2, gy - gh * 0.56, -0.62], () => b.part('moon', [0, 0, 0], () => crescent(b, 2.25, 0.22, 0.34, 0.42)))); // the moon has come down and holds the bell
  awaken(b, C, R, { y: gy + 0.5, r: 0.62, waist: 0, wr: 2.0, stones: 4, crown: (_i, big) => horn(b, big ? 1.15 : 0.7) });

  return (r, f, fx) => {
    const g = great(r, f); breathe(r, f); lanterns(r, f, 2); const act = g.since < 2.2, hitT = act ? g.since : f.shot - 0.06, hit = (act ? (hitT < 0.04 ? hitT / 0.04 : 1 - ease((hitT - 0.9) / 1.1)) : hitT < 0 ? 0 : hitT < 0.04 ? hitT / 0.04 : 1 - ease((hitT - 0.16) / 0.4)) * (1 - f.dis), lean = g.up > 0 ? 0.3 * ease(g.up) + 0.012 * Math.sin(f.t * 30) * g.up : act ? 0.3 * Math.cos(hitT * 4.2) * Math.exp(-hitT * 1.1) * -1 : (0.1 * ease(f.ant) * +(f.shot > 0.06) + 0.35 * sway(hitT)) * (1 - f.dis);
    greatAnim(r, f, Math.max(hit, g.up > 0 ? 0.25 * g.up : 0), lean); if (br === 1) carillon(r, f, null, A, 3, act ? hitT : f.shot, 0.2); else lullaby(r, f, null, 0.7);
    ringOut(r, f, fx, C, hitT, 'heart', act ? 1.7 : 1.25, act ? 5 : 3.2); links(r, f, fx, C, 'lip', hitT, act ? 1.8 : 0.7); if (br === 2) zzz(r, f, fx, 'heart', 1.0, COL.dream); beacon(r, f, fx, 'heart', C, 2.4); awakenAnim(r, f, fx, C, 4);
    if (on(r, f, fx)) { if (g.up > 0) { r.at('heart', _a); for (let i = 0; i < 8; i++) { const u = (f.t * 1.3 + i / 8) % 1, a = i * 2.4, q = (1 - u) * 3.4; _b.set(_a.x + Math.sin(a) * q, _a.y + Math.cos(a * 1.7) * q * 0.5, _a.z + Math.cos(a) * q); fx.sprite(Q.SPARK, _b, 0.3 * u * g.up, i % 2 ? C.c : C.pale, 1, 0, u * 3, 0.3); } } if (hit > 0.05) { r.at('heart', _a); fx.sprite(Q.GLOW, _a, 3.1, C.c, hit * (0.12 + 0.3 * f.night), 0, 0, -0.5); } }
  };
};
/** the level on a small board under the ridge, where a shrine carries its name */
function marksPlate(b: Make, n: number, c: Light): void { b.at([0, 0.06, 0.28], () => marks(b, R, c, n, 0.075), [-0.2, 0, 0]); }
/** n bells, one after the other */
function carillon(r: Rig, f: Frame, fx: TowerFx | null, c: Light, n: number, t: number, gap: number): void { const d = droop(f); let heat = 0; for (let i = 0; i < n; i++) { const u = t - 0.06 - i * gap, g = r.j('bell' + i), k = [1, 0.8, 0.62][i]; g.rz = (sway(u, k) * (i % 2 ? -1.15 : 1.1) + (i === 0 ? 0.16 * ease(f.ant) * +(f.shot > 0.6) : 0)) * (1 - f.dis) + 0.03 * Math.sin(f.t * 1.1 + i * 2) + d * (i % 2 ? -0.24 : 0.2); heat = Math.max(heat, kick(u, 0.03, 0.4)); ringOut(r, f, fx, c, u, 'b' + i, [1.1, 0.8, 0.6][i]); } links(r, f, fx, c, 'b0', t - 0.06, 0.7); r.data.heat = Math.max(r.data.heat, heat * (1 - f.dis)); }
/** a crescent in the plane that faces the front, open toward the upper right. R = radius, o = how far the bite is shifted (small = thin) */
function crescent(b: Make, R0: number, o: number, t: number, rz: number): void {
  const p: V2[] = [], q: V2[] = [], n = 16, A0 = 0.72; for (let i = 0; i <= n; i++) { const a = A0 + (i / n) * (TAU - 2 * A0); p.push([Math.cos(a) * R0, Math.sin(a) * R0]); }
  const cx = R0 * o, [tx, ty] = p[0], a1 = Math.atan2(ty, tx - cx), rr = Math.hypot(ty, tx - cx); for (let i = 1; i < n; i++) { const a = TAU - a1 - (i / n) * (TAU - 2 * a1); q.push([cx + Math.cos(a) * rr, Math.sin(a) * rr]); }
  const th = (R0 + cx - rr) / R0, k0 = 1 - th * 0.14, k1 = 1 + th * 0.03; // the lit face keeps a silver edge
  b.at([0, 0, 0], () => { glaze(b, { lo: '#5a6ad8', hi: '#ffffff', k: 0.55, kh: 0.6 }, () => b.ext(SILVER, [...p, ...q], t, { b: 0.06 })); b.ext(lit('#bcd4ff', 0.3, 0.6), [...p.map(([x, y]) => [x * k0 - 0.03 * th * R0, y * k0] as V2), ...q.map(([x, y]) => [x * k1 - 0.07 * th * R0, y * (1 - th * 0.14)] as V2)], t + 0.04, { b: 0 }); }, [0, 0, rz]);
}
/** a crescent as tall as a room, the bell hanging from its upper horn, asleep in clouds. Stands on the origin; RR = radius of the moon. `moon` false: bell and clouds only */
function moonAndBell(b: Make, RR: number, moon = true): void {
  if (moon) b.drop(3, () => b.at([-0.12 * RR, RR * 0.98, 0], () => b.part('moon', [0, 0, 0], () => crescent(b, RR, 0.46, 0.26, 0.5))));
  b.drop(4, () => b.at([RR * 0.3, RR * 1.5, 0.12], () => b.part('bell0', [0, 0, 0], () => { bell(b, RR * 0.4, RR * 0.78, MOON, 3, metal('#7c9be6', 0.75), '#3a36a8', '#eaf4ff', metal('#4d62b8', 0.6)); b.anchor('b0', 0, -RR * 0.5, RR * 0.4); })));
  const g = b.rng; b.drop(4, () => { for (let k = 0; k < 2; k++) b.part('cl' + k, [0, 0, 0], () => { for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5, s = RR * (0.34 - Math.abs(u) * 0.3 + 0.08 * g.next()); glaze(b, { lo: '#8f8cf0', hi: '#ffffff', k: 0.6, kh: 0.4 }, () => b.ball(k ? CLOUD2 : CLOUD, [s * 1.25, s * 0.86, s], u * RR * 2.3 + (k ? 0.12 : 0), RR * (k ? 0.24 : 0.06) + RR * 0.06 * Math.sin(i * 2.4), (k ? -0.3 : 0.34) * RR + 0.1 * (g.next() - 0.5), { seg: 8 })); } }); });
}
function lullaby(r: Rig, f: Frame, fx: TowerFx | null, k: number): void { const d = droop(f), t = f.shot - 0.06; const m = r.j('moon'); m.rz = 0.07 * Math.sin(f.t * 0.6) - d * 0.3 + 0.3 * sway(t, 1.6) * 0.5; m.y = 0.06 * Math.sin(f.t * 0.9) - d * 0.3; const g = r.j('bell0'); g.rz = (0.14 * Math.sin(f.t * 0.9) + 0.9 * sway(t, 1.7) + 0.22 * ease(f.ant)) * (1 - f.dis) + d * 0.3; g.y = m.y; for (let i = 0; i < 2; i++) { const c = r.j('cl' + i); c.x = 0.1 * Math.sin(f.t * 0.5 + i * 2.5); c.y = 0.04 * Math.sin(f.t * 0.8 + i); c.s = 1 + 0.06 * kick(t, 0.05, 0.5); } r.data.heat = Math.max(r.data.heat, kick(t, 0.04, 0.9)); ringOut(r, f, fx, MOON, t, 'b0', 1.25 * k, 3.6); links(r, f, fx, MOON, 'b0', t, 1.0); zzz(r, f, fx, 'b0', 1.0 * k, COL.dream); }
