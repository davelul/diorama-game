/**
 * Build sites: what the islands' first builders left behind. A sunken floor of old flags and a broken ring of stones, half of it gone back to the grass. In the floor somebody has scratched the sign of a tower.
 * At rest all of it is darker and duller than the road, so that a map full of empty sites stays calm. When a hero comes near with money in hand, the floor goes deep as the night, letters light up round it, and the scratched sign fills with gold and gets up.
 * The ring is open toward the front: there the steps of the tower come down. Three rings take turns so that neighbours are not twins. On a lookout the stones are blue slate and a long pennon flies from a mast; across the road stand two waystones with a low sill between them.
 * What grows over the edge has the colour of the island (GREEN).
 */
import * as THREE from 'three';
import type { LevelDef } from '@/levels/types';
import { detail } from '@/core/detail';
import { Make, type JointDef, type V2, type V3 } from '../towers/make';
import { K, cloth, glow, hex, paint, snow, type Surf } from '../towers/paint';
import { TAU } from '../towers/toys/common';
import { CLOTH, GOLD, LIGHT, ROCK, crystal, glaze, mast, rune, streamer, waystone } from '../towers/toys/masonry';
import { Rig, type Design } from '../towers/rig';

/** half length of the sill (local X, across the road) and half width */
export const SILL_X = 1.78, SILL_Z = 0.46;
/** a colour without brush strokes: on flat stone they look like the grain of wood */
const flat = (c: string): Surf => ({ kind: K.GLOSS, c: hex(c), gloss: 0, metal: 0, p: 0 });
/** awake the floor is blue night; asleep it is warm grey-violet, a quarter darker than the road */
const NIGHT = ['#4a4590', '#55509e', '#403b82', '#4e4996'].map(flat), ASLEEP = ['#8f8391', '#988b95', '#857a8b', '#93868f'], ASLEEP_HIGH = ['#8189a6', '#8a92ae', '#78809e', '#8590aa'], SEAM = flat('#3b3468'), LETTER = glow('#8ff4ff', 0.34, 0.5), SIGN = glow('#ffc65a', 0.3, 0.6), CUT = '#5f5570', CUT_HIGH = '#555d7c';
/** tufts by island: three greens, or snow, or nothing where nothing grows */
const GREEN: Record<string, [string, string, string] | 'snow' | null> = { cove: ['#5b9440', '#74ad49', '#8fc259'], garden: ['#5e9440', '#7fae4e', '#9cc860'], mill: ['#8d9745', '#b0b158', '#cbc16a'], stave: ['#4c7f45', '#699750', '#84b062'], clouds: ['#79b048', '#9bca5c', '#bdd87a'], temple: ['#3f7f45', '#5c9a4c', '#80b65a'], raincity: ['#41705a', '#5b8a62', '#76a270'], oasis: ['#a3854a', '#bfa15a', '#d4bb74'], aurora: 'snow', aquarium: ['#1f7d78', '#349c86', '#5cbf98'], forge: ['#454a76', '#595f8e', '#7079a8'], workshop: null };

/** the sign: a tower between two lines, drawn with a chisel. `r` = half its height; it lies on its back and looks at the one who comes */
function sign(b: Make, r: number, round_: boolean): void {
  const w = r * 0.1, L = (p: [number, number][], close = false): void => { for (let i = 0; i + (close ? 0 : 1) < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; b.stick(SIGN, w, [a[0] * r, a[1] * r, 0], [c[0] * r, c[1] * r, 0], { d: 0.045, edge: false }); } };
  b.at([0, 0, 0], () => { L([[-0.4, -0.62], [-0.27, 0.22], [-0.42, 0.34], [-0.42, 0.66], [-0.15, 0.66], [-0.15, 0.48], [0.15, 0.48], [0.15, 0.66], [0.42, 0.66], [0.42, 0.34], [0.27, 0.22], [0.4, -0.62]], true); if (round_) { const o: [number, number][] = []; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; o.push([Math.sin(a) * 1.16, Math.cos(a) * 1.16]); } L(o, true); } }, [-Math.PI / 2, 0, 0]);
}
/** polar corners → outline lying on the ground; angle 0 = front, + toward the right */
const ring = (p: [number, number][]): V2[] => p.map(([r, a]) => [Math.sin(a) * r, -Math.cos(a) * r]);
/** one flag or stone: outline p, top at `top`, reaching down into the ground, lying not quite level */
function stoneOf(b: Make, S: Surf, p: V2[], top: number, deep: number, bev: number, tip = 0.012): void { const g = b.rng; b.at([0, top - deep / 2, 0], () => b.ext(S, p, deep, { b: bev }), [-Math.PI / 2 + g.range(-tip, tip), g.range(-tip, tip), 0]); }
/** grass (or snow) that has come over the edge at angle a: n blades along `wide` of it */
function tuft(b: Make, C: readonly Surf[] | 'snow', a: number, r: number, n: number, s: number, wide = 0.1): void {
  const g = b.rng; b.at([Math.sin(a) * r, 0, Math.cos(a) * r], () => { if (C === 'snow') { b.ball(snow(), [0.2 * s + wide * 0.6, 0.09 * s, 0.17 * s], 0, 0.02, 0, { seg: 8, yr: [0.4, 1] }); return; } const v0 = b.solid.count;
    for (let k = 0; k < n; k++) { const q = (k / n) * TAU + g.range(-0.5, 0.5), o = g.range(0.02, 0.09) * s, l = g.range(0.15, 0.29) * s, e = g.range(0.1, 0.24) * s, w = g.range(0.11, 0.16) * s, X = g.range(-wide, wide), Z = g.range(-0.06, 0.08) * s, c = Math.cos(q), d = Math.sin(q); b.sheet(C[(k + n) % C.length], 1, 2, (u, t): V3 => { const x = (0.5 - u) * w * (1 - t * t * 0.92), f = o + e * t * t; return [X + c * x + d * f, t * l - 0.03, Z - d * x + c * f]; }, { fl: (_u, t) => t * t * 0.14, len: [0.1, 0.3] }); }
    for (let q = v0; q < b.solid.count; q++) { const i = q * (b.solid.v.n / b.solid.count) + 3; b.solid.v.a[i] = 0; b.solid.v.a[i + 1] = 1; b.solid.v.a[i + 2] = 0; } }, [0, a, 0]); // blades take the light of the ground they stand on
}
/** what a tower wears once its owner has come as far as regalia: a gilded staff with a short pennon in their colour. It stands behind, on the side away from the steps; folded away (joint `w`, scale 0) until then */
function staff(b: Make, x: number, z: number, h: number): void { b.at([x, 0, z], () => b.part('w', [0, 0, 0], () => { b.facets(GOLD, 6, [[0.11, 0], [0.1, 0.1], [0.045, 0.16], [0.035, h], [0.075, h + 0.05], [0.03, h + 0.12], [0.006, h + 0.34]]); b.at([0.02, h - 0.05, 0], () => b.part('p', [0, 0, 0], () => streamer(b, CLOTH.cream, 0.95, 0.42))); })); }
/** three broken rings: stones from angle to angle, and where the gaps are that grass has closed */
const RINGS: { s: [number, number][]; gaps: number[]; over: number[] }[] = [
  { s: [[0.44, 1.02], [1.06, 1.74], [1.8, 2.22], [2.98, 3.62], [3.66, 4.06], [4.78, 5.28], [5.32, 5.84]], gaps: [2.44, 2.76, 4.26, 4.56], over: [0.5, 1.4, 3.3, 5.5] },
  { s: [[0.42, 0.86], [1.52, 2.1], [2.15, 2.86], [2.9, 3.3], [3.36, 3.98], [4.03, 4.56], [5.24, 5.82]], gaps: [1.06, 1.32, 4.76, 5.04], over: [1.9, 2.5, 3.7, 5.7] },
  { s: [[0.48, 1.2], [1.25, 1.66], [1.72, 2.36], [2.42, 2.86], [3.6, 4.24], [4.3, 4.74], [4.8, 5.3]], gaps: [3.08, 3.38, 5.54, 5.8], over: [0.8, 2.1, 4.1, 5.0] },
];
function round(b: Make, high: boolean, cast: number[], v: number, green: readonly Surf[] | 'snow' | null): void {
  const mark = (): number => cast.push(b.solid.idx.length), g = b.rng, j = (k: number): number => g.range(-k, k), tones = (high ? ['#98a0c0', '#8890b2', '#a2aac8', '#7e86aa'] : ['#b3a59a', '#a4968f', '#bcae9f', '#988b8b']).map((q) => paint(q)), zz = high ? ASLEEP_HIGH : ASLEEP, F = RINGS[v % RINGS.length]; mark(); b.vary = 0.03;
  F.s.forEach(([a0, a1], i) => { const r1 = 1.5 + j(0.06), r0 = 1.2 + j(0.03); glaze(b, { lo: '#6a5c98', k: 0.5, from: -0.14, to: 0.09 }, () => stoneOf(b, tones[(i * 3 + v) % 4], ring([[r0 + j(0.02), a0 + 0.02], [r0 + j(0.02), a1 - 0.02], [r1 + j(0.05), a1 - 0.03 + j(0.03)], [r1 + 0.03 + j(0.03), (a0 + a1) / 2 + j(0.06)], [r1 + j(0.05), a0 + 0.03 + j(0.03)]]), 0.055 + ((i * 7 + v) % 4) * 0.014, 0.34, 0.035, 0.02)); });
  mark(); // flags: one in the middle, seven uneven ones round it, night blue in the seams
  b.rest = { to: hex(high ? '#5d6484' : '#665b72'), k: 1 }; b.lathe(SEAM, [[1.27, -0.14], [1.24, 0.016], [0, 0.018]], 0, 0, 0, { seg: 20, edge: false });
  const q0 = v * 0.5; let a = q0; [0.95, 0.72, 1.06, 0.8, 1.0, 0.78, 0.973].forEach((w, i) => { const a0 = a + 0.02, a1 = (a += w) - 0.02, m = (a0 + a1) / 2; b.rest = { to: hex(zz[i % 4]), k: 1 }; stoneOf(b, NIGHT[i % 4], ring([[0.74, a0], [0.75, m], [0.74, a1], [1.235, a1], [1.25, m], [1.235, a0]]), 0.045 + (i % 3) * 0.007, 0.06, 0.014, 0.004); });
  b.rest = { to: hex(zz[1]), k: 1 }; { const o: [number, number][] = []; for (let i = 0; i < 9; i++) o.push([0.71 + j(0.012), (i / 9) * TAU + q0]); stoneOf(b, NIGHT[1], ring(o), 0.05, 0.06, 0.014, 0.003); }
  // chips and cracks
  b.rest = { to: hex(high ? CUT_HIGH : CUT), k: 1 }; for (const [a1, r1, n] of [[0.9 + v, 1.18, 3], [3.9 - v * 0.7, 1.2, 4], [2.3 + v * 0.4, 0.66, 3]] as const) { let p: V3 = [Math.sin(a1) * r1, 0.056, Math.cos(a1) * r1]; for (let i = 0; i < n; i++) { const d = a1 + Math.PI + j(0.9), l = 0.1 + 0.05 * g.next(), q: V3 = [p[0] + Math.sin(d) * l, 0.056, p[2] + Math.cos(d) * l]; b.stick(SEAM, 0.022 - i * 0.003, p, q, { d: 0.012, edge: false }); p = q; } }
  for (let i = 0; i < 7; i++) { const a1 = q0 + 0.5 + i * 0.898; b.rest = { to: hex(high ? CUT_HIGH : CUT), k: 1 }; b.at([Math.sin(a1) * 1.0, 0.05, Math.cos(a1) * 1.0], () => rune(b, LETTER, i * 3 + (high ? 2 : 0) + v, 0.1, 0.24, 0.026), [-Math.PI / 2, 0, a1]); }
  b.at([0, 0.052, 0], () => b.part('m', [0, 0, 0], () => sign(b, 0.5, true))); b.rest = null;
  if (high) { mark(); b.at([0, 0, -1.42], () => { b.facets(ROCK.frost.foot, 6, [[0.3, -0.2], [0.27, 0.2], [0.12, 0.34], [0.01, 0.36]], 0, 0, 0, 0.12); mast(b, 3.3, 0.055); b.at([0.03, 3.1, 0], () => b.part('flag', [0, 0, 0], () => streamer(b, CLOTH.royal, 1.55, 0.5))); b.at([0, 3.68, 0], () => crystal(b, LIGHT.aether, 0.42, 0.1, { float: true, n: 4 })); }); mark(); } else { mark(); staff(b, -1.16, -1.02, 2.5); mark(); }
  if (green) { for (const q of F.gaps) tuft(b, green, q + j(0.06), 1.36 + j(0.06), 11, 1.3, 0.26); for (const q of F.over) tuft(b, green, q + j(0.1), 1.47 + j(0.05), 7, 1.1, 0.2); for (const s of [1, -1]) tuft(b, green, s * 0.5, 1.5, 6, 0.9, 0.13); }
}
function sill(b: Make): void {
  const L = SILL_X, W = SILL_Z, n = 5, T = ['#b3a59a', '#a4968f', '#988b8b'].map((q) => paint(q)); b.vary = 0.03; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const w = (2 * L - 0.5) / n; b.box(T[(i * 2 + (s > 0 ? 1 : 0)) % 3], w - 0.05, 0.3, 0.2, -L + 0.25 + (i + 0.5) * w, -0.225 + ((i + s) % 2) * 0.014, s * (W - 0.1), { b: 0.03 }); }
  b.rest = { to: hex(ASLEEP[0]), k: 1 }; b.box(NIGHT[0], 2 * L - 0.5, 0.2, 2 * W - 0.42, 0, -0.17, 0, { edge: false }); b.rest = { to: hex(CUT), k: 1 }; for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.at([s * (0.52 + i * 0.3), 0.032, 0], () => rune(b, LETTER, i * 2 + (s > 0 ? 1 : 4), 0.1, 0.24, 0.026), [-Math.PI / 2, 0, 0]);
  b.at([0, 0.035, 0], () => b.part('m', [0, 0, 0], () => sign(b, 0.27, false))); b.rest = null; for (const s of [1, -1]) b.at([s * (L + 0.02), 0, 0], () => waystone(b, ROCK.moon, LIGHT.aether, 0.66, 0.17, s > 0 ? 1 : 5)); staff(b, L + 0.26, -0.24, 1.7);
}

type Kind = 'std' | 'high' | 'path'; const kindOf = (p: LevelDef['plots'][number]): Kind => (p.kind === 'path' ? 'path' : p.bonus === 'high' ? 'high' : 'std'); interface Part { g: THREE.BufferGeometry; joints: JointDef[]; /** index ranges [from, to) that cast */ cast: number[] }
const parts = new Map<string, Part>();
function part(k: Kind, v: number, level: string): Part { const G = GREEN[level] === undefined ? GREEN.cove : GREEN[level], key = `${k}${k === 'path' ? '' : v}:${k === 'path' ? '' : G ? (G === 'snow' ? G : G[0]) : '-'}:${detail.name}`; let p = parts.get(key); if (!p) { const b = new Make('plot-' + k + v), cast: number[] = []; if (k === 'path') sill(b); else round(b, k === 'high', cast, v, G && G !== 'snow' ? G.map((q) => cloth(q, 0.35)) : G as 'snow' | null); const g = b.finish().solid; if (!cast.length) cast.push(0, g.index!.count); parts.set(key, (p = { g, joints: b.joints, cast })); } return p; }

/** All build sites of a diorama in one draw call. Joints `m<i>` = marker, `flag<i>` = the pennon of a lookout, `w<i>` = the staff of the one in regalia and `p<i>` its pennon; `Rig.tag('base<i>' | 'm<i>', 0..1)` = how much site i rests. */
export function foundations(def: LevelDef, y: (x: number, z: number) => number, yaw: (i: number) => number): Rig {
  const I = new THREE.Matrix4(), joints: JointDef[] = [{ name: '#data', parent: -1, rest: I, inv: I, drop: -1 }], P = def.plots.map((p, i) => part(kindOf(p), i % RINGS.length, def.id));
  let nv = 0, ni = 0; for (const p of P) { nv += p.g.attributes.position.count; ni += p.g.index!.count; }
  const g = new THREE.BufferGeometry(), src = P[0]?.g.attributes ?? {}, out: Record<string, { a: Float32Array | Uint8Array | Uint16Array | Int8Array; n: number; norm: boolean }> = {}; for (const k of Object.keys(src)) { const s = src[k] as THREE.BufferAttribute, C = s.array.constructor as new (n: number) => Float32Array; out[k] = { a: new C(nv * s.itemSize), n: s.itemSize, norm: s.normalized }; }
  const idx = new Uint32Array(ni); let v0 = 0, i0 = 0, i1 = 0; for (const p of P) for (let c = 0; c < p.cast.length; c += 2) i1 += p.cast[c + 1] - p.cast[c]; const casts = i1; /* what casts comes first */ const v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  P.forEach((p, i) => {
    const d = def.plots[i], n = p.g.attributes.position.count; m.compose(v.set(d.x, y(d.x, d.z), d.z), q.setFromAxisAngle(up, yaw(i)), one); const base = joints.length;
    p.joints.forEach((j, k) => { if (!k) return; const rest = m.clone().multiply(j.rest); joints.push({ name: j.name + i, parent: j.parent > 0 ? base + j.parent - 1 : -1, rest, inv: rest.clone().invert(), drop: -1 }); });
    for (const k of Object.keys(out)) { const o = out[k], s = p.g.attributes[k] as THREE.BufferAttribute; o.a.set(s.array as Float32Array, v0 * o.n); }
    const po = out.position.a, no = out.normal.a, sk = out.skinIndex.a; for (let k = v0; k < v0 + n; k++) { v.set(po[k * 3], po[k * 3 + 1], po[k * 3 + 2]).applyMatrix4(m); po[k * 3] = v.x; po[k * 3 + 1] = v.y; po[k * 3 + 2] = v.z; v.set(no[k * 4], no[k * 4 + 1], no[k * 4 + 2]).applyQuaternion(q); no[k * 4] = v.x; no[k * 4 + 1] = v.y; no[k * 4 + 2] = v.z; sk[k * 4] += base - 1; }
    const s = p.g.index!; for (let c = 0, k = 0; k < s.count; k++) { while (c < p.cast.length && k >= p.cast[c]) c++; const w = s.getX(k) + v0; if (c & 1) idx[i0++] = w; else idx[i1++] = w; } v0 += n;
  });
  for (const k of Object.keys(out)) g.setAttribute(k, new THREE.BufferAttribute(out[k].a, out[k].n, out[k].norm)); g.setIndex(new THREE.BufferAttribute(nv > 65535 ? idx : new Uint16Array(idx), 1));
  if (casts < ni) g.userData.casts = casts;
  const d: Design = { key: 'plots', type: 'pins', v: 1, solid: g, glass: null, joints, anchors: {}, anim: () => {}, height: 1, tris: ni / 3, maxDrop: 0, ms: 0 }, rig = new Rig(d); rig.solid.frustumCulled = false; rig.solid.userData.sways = true; rig.root.updateMatrixWorld(true); return rig;
}
