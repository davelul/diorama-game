/** The mountain: a crater whose whole front fell out long ago. The wall inside, the broken rim with fire in its cracks, the steep black flank behind it, basalt columns and the fire crystals under the rim. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { outlineSdf } from '@/kit/terrain/outline';
import { clamp01, fbm2, lerp, noise2, ridge2, smooth } from '@/core/math';
import type { Rng } from '@/core/rng';
import { BOUNDS, CLEFT, FOOTLINE, LAVA_Y, bridgeAt, causeway, cutY, ground, inside, MOUTHS, plots, roads, shoreD, wallD } from './land';

// ------------------------------------------------------------------ sections through the wall
export interface Section { x: number; z: number; /** outward */ nx: number; nz: number; /** thickness to the slab's edge */ T: number; s: number; /** height of the inner rim */ H: number }
function sections(step: number): Section[] {
  const L = FOOTLINE, cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const len = cum[cum.length - 1], at = (s: number): [number, number] => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = clamp01((s - cum[i - 1]) / (cum[i] - cum[i - 1])); return [lerp(L[i - 1][0], L[i][0], t), lerp(L[i - 1][1], L[i][1], t)]; };
  const out: Section[] = []; const n = Math.round(len / step);
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * len, [x, z] = at(s), a = at(Math.max(0, s - 1.6)), b = at(Math.min(len, s + 1.6)); let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    if (outlineSdf(BOUNDS, x, z) > -0.5) continue; let T = 0; while (T < 14 && outlineSdf(BOUNDS, x + nx * T, z + nz * T) < 0) T += 0.05;
    out.push({ x, z, nx, nz, T, s, H: 0 });
  }
  return out;
}
const HASH = (k: number): number => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** the bearing of a place from the middle of the floor, in steps of one broken block (about 2.6 units at the wall) */
const bearing = (x: number, z: number): number => (Math.atan2(x, -(z - 4)) / Math.PI) * 32 + 40;
/** a polyline through heights that jump from block to block: the teeth of the rim. 0 … 1 */
const teeth = (q: number, seed = 0): number => { const i = Math.floor(q), f = q - i, v = (k: number): number => (((k % 2) + 2) % 2 ? 0.55 + 0.45 * HASH(k + seed) : 0.42 * HASH(k * 3.1 + seed)); return lerp(v(i), v(i + 1), f); };
/** height of the inner rim at a point: below the line the camera needs, broken into teeth, and down to the sill where the wall has its gap */
export function topY(x: number, z: number): number {
  const c = cutY(z); let y = z > 9 ? c : 0.4 + c * (0.74 + 0.27 * teeth(bearing(x, z))); if (z < -17) { const q = Math.abs(x - CLEFT.x) - CLEFT.w + 0.5 * (teeth(bearing(x, z) * 2.1, 5) - 0.5) + (y - 11) * -0.05; const sill = CLEFT.sill + 0.5 * teeth(x * 0.7, 9); y = Math.min(y, sill + (y - sill) * smooth(-0.1, 1.1, q)); y -= 1.5 * Math.exp(-(((x - 20.5) / 1.9) ** 2)); /* the crater behind it has its lip here */ } return y;
}
/** how much higher the outer crest stands behind the inner rim */
const crest = (x: number): number => 4.6 * Math.exp(-(((x + 19) / 6.5) ** 2)) + 2.8 * Math.exp(-(((x - 5.5) / 4.0) ** 2)) + 1.9 * Math.exp(-(((x - 13.2) / 2.2) ** 2)) + 2.2 * Math.exp(-(((x - 25.5) / 2.0) ** 2)) + 0.5;
const inCleft = (x: number): number => smooth(CLEFT.w + 1.8, CLEFT.w + 0.2, Math.abs(x - CLEFT.x));

const REC = (y: number, H: number, T: number): number => Math.min(1.5 * Math.pow(clamp01(y / 14), 1.1) + 0.5 * Math.sin(clamp01(y / Math.max(H, 1)) * Math.PI), Math.max(0, T > 3.2 ? T * 0.34 : T * 0.12));

/** a place on the wall inside, at a height y: how far out from its foot the rock stands there */
const dent = (s: number, y: number, H: number, T: number): number => { const t = clamp01((y + 1.8) / (H + 1.8)), n = (ridge2(s * 0.17, y * 0.13 + 3, 4) - 0.45) * 1.5 + fbm2(s * 0.8, y * 0.7, 3) * 0.32; return REC(Math.max(0, y), H, T) + n * smooth(0, 0.12, 1 - t) * Math.min(1, T * 0.4); };
let WALL: Section[] | null = null;
export function wall(s: number, y: number): { p: [number, number, number]; n: [number, number]; H: number } { const S = (WALL ??= sections(0.24)), q = S.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a)), k = REC(cutY(q.z), cutY(q.z), q.T), H = topY(q.x + q.nx * k, q.z + q.nz * k), d = dent(q.s, y, H, q.T); return { p: [q.x + q.nx * d, y, q.z + q.nz * d], n: [-q.nx, -q.nz], H }; }
/** more triangles for the same mesh: three corners each, flat. r = (see buildShell: aR), u = (along, height) */
export interface Tris { p: number[]; n: number[]; r: number[]; u: number[] }

export interface Shell { group: THREE.Group; mat: THREE.Material; /** surface points of the upper inner wall, for crystals */ spots: { p: THREE.Vector3; n: THREE.Vector3; k: number }[]; dispose(): void }
/** the flank, as broken blocks between knots. Everything that stands on it or leans on it asks here. `d` = how far out from the foot of the wall, y = height, by row: lip, crest, shoulder, knee, foot, root, and two under the edge */
export interface Knot { x: number; z: number; nx: number; nz: number; s: number; row: { d: number; y: number }[]; back: number; /** a ridge, not a gully */ up: boolean }
let KNOTS: Knot[] | null = null;
export function flank(): Knot[] {
  if (KNOTS) return KNOTS; const S = sections(0.24), out: Knot[] = []; let next = -1, k = 0; for (const q of S) {
    const { x, z, nx, nz, T, s } = q; if (T < 0.7 || topY(x + nx * 1.2, z + nz * 1.2) < ground(x, z) + 0.25) { next = s; continue; } if (s < next) continue; k++; next = s + (k % 2 ? 1.7 + 1.5 * HASH(k) : 0.9 + 1.1 * HASH(k + 50));
    const H0 = topY(x + nx * REC(cutY(z), cutY(z), T), z + nz * REC(cutY(z), cutY(z), T)), d0 = REC(Math.max(0, H0), H0, T), back = smooth(-9, -19, z), cl = back * inCleft(x), big = clamp01((H0 - 1.5) / 11), h = (i: number): number => HASH(k * 7.3 + i), up = k % 2 ? 1 : 0;
    const top = H0 + (crest(x) * back * (1 - cl) * (0.62 + 0.6 * h(1)) + (up ? 0.9 : -0.5) * big) * (1 - cl * 0.8), W = Math.max(0.5, T - d0), r = (up ? 0.95 : -0.55) * big; // r: ridge or gully; the slope gets flatter on its way down, as ash and melt lie
    const end = smooth(0.5, 15, Math.min(s - 10.5, 110.5 - s)); // toward both ends the skirt rises into the rock of the island
    out.push({ x, z, nx, nz, s, back, up: up === 1, row: [{ d: d0 - 0.03, y: H0 - 0.1 }, { d: d0 + 0.22 + 0.2 * h(2), y: H0 + 0.05 + 0.25 * h(3) * big }, { d: d0 + W * (0.42 + 0.2 * h(4)), y: top }, { d: T * (0.9 + 0.1 * h(5)) + 0.7 * big + r * 0.7, y: top * (0.58 + 0.12 * h(6)) + r * 0.5 }, { d: T + 0.35 + 2.6 * big * (0.85 + 0.3 * h(7)) + r, y: top * (0.28 + 0.1 * h(8)) + r * 0.5 }, { d: T + 0.5 + 5.2 * big * (0.85 + 0.3 * h(9)) + r * 1.3, y: 0.9 * big * end - (0.4 + 3.2 * h(10) * big + 0.6 * h(13)) * end }, { d: T + 0.3 + 3.2 * big + r * 0.8, y: -1.2 - (2.4 + 1.9 * big + 3.0 * h(11)) * end }, { d: T * 0.45 - 0.6, y: -1.6 - (3.6 + 2.2 * big + 4.2 * h(12)) * end }] });
  }
  return (KNOTS = out);
}
/** the gullies that melt runs down, from a break under the crest to the root: indices of knots. One behind, one on the right; the other streams cross the blocks (volcano.ts) */
export const runs = (): number[] => { const K = flank(), got: number[] = []; for (const [x, z] of [[-13, -26], [29, -15]]) { let b = -1, m = 1e9; for (let k = 1; k < K.length - 1; k++) { const q = K[k], d = Math.hypot(q.x + q.nx * 3 - x, q.z + q.nz * 3 - z); if (!q.up && d < m && K[k + 1].s - K[k - 1].s < 7.5 && !got.includes(k)) { m = d; b = k; } } if (b > 0) got.push(b); } return got; };
/** places on the crest and the shoulders of the flank behind, highest first: for charred trees and crystals */
export const perches = (): { x: number; y: number; z: number; nx: number; nz: number }[] => flank().filter((k) => k.back > 0.6 && inCleft(k.x) < 0.1).flatMap((k) => [2, 3, 4].map((i) => ({ x: k.x + k.nx * k.row[i].d, y: k.row[i].y, z: k.z + k.nz * k.row[i].d, nx: k.nx, nz: k.nz }))).sort((a, b) => b.y - a.y);

export function buildShell(_engine: Engine, step = 0.24, more?: (flank: Tris) => Tris[]): Shell {
  const S = sections(step), IN = 26; const pos: number[] = [], aR: number[] = [], uvs: number[] = [], idx: number[] = []; const rows = IN; const spots: Shell['spots'] = []; const tmp = new THREE.Vector3();
  // aR: x = how far under the rim, y = 0 inside · 1 rim and flank, z = a number of its own for every block, w = how hot its cracks are
  let prevS = -99, base = 0;
  for (const q of S) {
    const { x, z, nx, nz, T } = q; const yb = -1.8, top0 = topY(x + nx * 1.2, z + nz * 1.2); if (T < 0.7 || top0 < ground(x, z) + 0.25) { prevS = -99; continue; }
    const H = (q.H = topY(x + nx * REC(cutY(z), cutY(z), T), z + nz * REC(cutY(z), cutY(z), T)));
    for (let j = 0; j < IN; j++) { const t = j / (IN - 1), y = yb + (H - yb) * t; const d = dent(q.s, y, H, T); pos.push(x + nx * d, y, z + nz * d); aR.push(H - y, 0, 0, 0); uvs.push(q.s, y); }
    if (prevS > -90) for (let j = 0; j < rows - 1; j++) { const a = base - rows + j, b = a + 1, c = base + j, d = c + 1; idx.push(a, c, b, b, c, d); }
    prevS = q.s; base += rows;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute; for (let c = 0; c < base / rows; c++) for (let j = 6; j < IN - 1; j++) { const i = c * rows + j; tmp.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i); const top = pos[(c * rows + IN - 1) * 3 + 1]; const k = tmp.y / Math.max(1, top); if (tmp.y > 2.2) spots.push({ p: tmp.clone(), n: new THREE.Vector3().fromBufferAttribute(N, i), k }); }
  // the flank: every block two or three flat faces, split along the shorter way so that the edges run as rock breaks
  const fp: number[] = [], fn: number[] = [], fr: number[] = [], fu: number[] = [], K = flank(), RUN = new Set(runs()), P = (k: Knot, i: number): THREE.Vector3 => new THREE.Vector3(k.x + k.nx * k.row[i].d, k.row[i].y, k.z + k.nz * k.row[i].d), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); let id = 0;
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, s0: number[], h: number, hot: number): void => { e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2).normalize(); [a, b, c].forEach((v, i) => { fp.push(v.x, v.y, v.z); fn.push(e1.x, e1.y, e1.z); fr.push(0, 1, h, hot); fu.push(s0[i], v.y); }); };
  for (let k = 0; k < K.length - 1; k++) { const A = K[k], B = K[k + 1]; if (B.s - A.s > 4.2) continue; for (let i = 0; i < A.row.length - 1; i++) { const a = P(A, i), b = P(A, i + 1), c = P(B, i), d = P(B, i + 1), h = HASH(++id), hot = i < 2 ? 0.95 : i === 2 ? 0.55 : 0.75; /* a middle point pushed out or in makes a block of it */ const big = a.distanceTo(d) > 3.4; if (big && i > 1 && !RUN.has(k) && !RUN.has(k + 1)) { const m = a.clone().add(b).add(c).add(d).multiplyScalar(0.25), o = (HASH(id + 0.5) - 0.3) * 0.9; m.x += A.nx * o; m.z += A.nz * o; m.y += (HASH(id + 0.7) - 0.5) * 0.9; const sm = (A.s + B.s) / 2; tri(a, c, m, [A.s, B.s, sm], h, hot); tri(c, d, m, [B.s, B.s, sm], h, hot); tri(d, b, m, [B.s, A.s, sm], h, hot); tri(b, a, m, [A.s, A.s, sm], h, hot); } else if (a.distanceTo(d) < b.distanceTo(c)) { tri(a, c, d, [A.s, B.s, B.s], h, hot); tri(a, d, b, [A.s, B.s, A.s], h, hot); } else { tri(a, c, b, [A.s, B.s, A.s], h, hot); tri(c, d, b, [B.s, B.s, A.s], h, hot); } } }
  // the melt: a ribbon in the gully, wider the further down. aR = across −1 … 1, 2, how far it has come, 1
  for (const k of RUN) { const A = K[k], out = new THREE.Vector3(A.nx, 0.35, A.nz).normalize(); let come = 0; const row = (i: number): { p: THREE.Vector3[]; l: number } => { const c = P(A, i), w = i === 2 ? 0.5 : 0.62 + 0.14 * i, side = (q: Knot): THREE.Vector3 => { const o = P(q, i); return c.clone().lerp(o, Math.min(0.9, w / Math.max(0.1, c.distanceTo(o)))); }; if (i > 2) come += c.distanceTo(P(A, i - 1)); return { p: [side(K[k - 1]), c.clone(), side(K[k + 1])].map((v) => v.addScaledVector(out, 0.09)), l: come }; };
    let a = row(2); for (let i = 3; i < A.row.length - 1; i++) { const b = row(i); for (let u = 0; u < 2; u++) for (const [v, e] of [[[a.p[u], b.p[u], a.p[u + 1]], [u - 1, u - 1, u]], [[a.p[u + 1], b.p[u], b.p[u + 1]], [u, u - 1, u]]] as [THREE.Vector3[], number[]][]) { e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); e1.cross(e2).normalize(); if (e1.dot(out) < 0) e1.negate(); v.forEach((q, n) => { fp.push(q.x, q.y, q.z); fn.push(e1.x, e1.y, e1.z); fr.push(e[n], 2, a.p.includes(q) ? a.l : b.l, 1); fu.push(A.s, q.y); }); } a = b; } }
  if (more) for (const m of more({ p: fp.slice(), n: fn.slice(), r: fr.slice(), u: fu.slice() })) { for (const [a, b] of [[fp, m.p], [fn, m.n], [fr, m.r], [fu, m.u]]) for (const v of b) a.push(v); }
  const one = new THREE.BufferGeometry(), v0 = pos.length / 3; one.setAttribute('position', new THREE.Float32BufferAttribute(pos.concat(fp), 3)); one.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from(N.array).concat(fn), 3)); one.setAttribute('aR', new THREE.Float32BufferAttribute(aR.concat(fr), 4)); one.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.concat(fu), 2)); one.setIndex(idx.concat(Array.from({ length: fp.length / 3 }, (_, i) => v0 + i))); g.dispose();
  const mat = shellMaterial(); const m = new THREE.Mesh(one, mat); m.castShadow = m.receiveShadow = true; m.name = 'crater'; const group = new THREE.Group(); group.add(m);
  return { group, mat, spots, dispose() { one.dispose(); mat.dispose(); } };
}

/** a painted colour as GLSL, linear */
const V = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** Violet-black rock in tall flat shards inside; broken blocks with ash on their heads outside; and where it is torn, the fire shows. Flat tones and drawn lines only: the relief is in the shape, the orange comes from the melt. */
function shellMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'crater'; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.userData.ink = 0.5; m.userData.noWet = true; const M = MOUTHS[0], my = ground(M.x, M.z);
  return patchMaterial(m, {
    key: 'crater3', uniforms: { tNoise: U.tNoise, uHeat: HEAT }, vertexPars: 'attribute vec4 aR; varying vec4 vR; varying vec2 vS;', vertexPos: 'vR = aR; vS = uv;',
    fragPars: /* glsl */`uniform sampler2D tNoise; uniform float uHeat; varying vec4 vR; varying vec2 vS; vec3 gFire; float hg(float n){ return fract(sin(n*47.31)*4375.545); }`,
    fragColor: /* glsl */`
      { float mx_ = vWPos.x - ${M.x.toFixed(3)}, mz_ = vWPos.z - ${M.z.toFixed(3)}, ma_ = mx_*${M.tx.toFixed(4)} + mz_*${M.tz.toFixed(4)}; if (ma_ < 1.8 && ma_ > -6.0 && abs(mx_*${M.tz.toFixed(4)} - mz_*${M.tx.toFixed(4)}) < 1.75 && vWPos.y < ${(my + 2.9).toFixed(3)}) discard; }
      vec3 n0 = normalize(vWNrm); float outside = celStep(0.5, vR.y, 0.02); vec3 c; gFire = vec3(0.0);
      // inside: shards as wide as a person is tall, three tones, a joint here and there, redder toward the fire in the rim
      { float q = vS.x*0.62 + 0.9*(texture2D(tNoise, vec2(vS.x*0.03, vWPos.y*0.045)).r - 0.5), id = floor(q), f = fract(q), h = hg(id), row = vWPos.y*0.21 + h*5.0, ir = floor(row), k = hg(id + ir*13.7);
        c = mix(${V('#565080')}, ${V('#48426f')}, celStep(0.45, k, 0.01)); c = mix(c, ${V('#675f95')}, celStep(0.84, k, 0.01)); float up = celStep(6.2, vWPos.y + (h - 0.5)*3.4, 0.05); c = mix(c, c*vec3(1.14, 0.86, 1.02), up);
        float ln = 1.0 - celStep(0.035, min(f, 1.0 - f), 0.008); ln = max(ln*step(0.28, hg(id*3.1 + ir)), (1.0 - celStep(0.016, min(fract(row), 1.0 - fract(row)), 0.004))*step(0.5, k)); c = mix(c, ${V('#2c2645')}, ln*0.75); }
      if (vR.y > 2.5) { // the throat of the volcano: white-hot at the melt, then orange, then red, and ribs of black rock standing out of it that grow together under the rim
        float h_ = vR.x + (texture2D(tNoise, vec2(vS.x*0.05, vWPos.y*0.03 - uTime*0.004)).r - 0.5)*2.2, rib = abs(fract(vS.x*0.36 + 0.10*sin(vWPos.y*0.9 + vR.z*9.0)) - 0.5)*2.0, hi = clamp(vR.x/max(vR.w, 1.0), 0.0, 1.0);
        c = mix(${V('#ffe08a')}, ${V('#ffab34')}, celStep(1.2, h_, 0.03)); c = mix(c, ${V('#f26a1e')}, celStep(2.9, h_, 0.03)); c = mix(c, ${V('#c23a1c')}, celStep(5.0, h_, 0.03)); gFire = c*mix(0.85, 0.50, hi); float rk = celStep(1.04 - 0.62*hi*hi - 0.16*hi, rib, 0.03)*celStep(1.0, h_, 0.05); rk = max(rk, celStep(0.90, hi + 0.10*(rib - 0.5), 0.02)); c = mix(c, mix(${V('#3a2340')}, ${V('#6a3040')}, celStep(0.55, 1.0 - hi, 0.02)), rk); gFire *= 1.0 - rk; }
      else if (outside > 0.0) if (vR.y > 1.5) { float fl_ = vR.z*0.17 - uTime*0.11, n1_ = texture2D(tNoise, vec2(vR.x*0.10 + 0.3, fl_)).r, n2_ = texture2D(tNoise, vec2(vR.x*0.22 + 0.7, fl_*1.7)).g, e_ = abs(vR.x) + (n1_ - 0.5)*0.55; c = mix(${V('#ffc54e')}, ${V('#ff8426')}, celStep(0.20 + 0.6*(n2_ - 0.5), e_, 0.02)); c = mix(c, ${V('#d23a1c')}, celStep(0.60, e_, 0.02)); gFire = c*0.8; float cr_ = celStep(0.80, e_, 0.02); c = mix(c, ${V('#2a1c34')}, cr_); gFire *= 1.0 - cr_; }
      else { float bed = vWPos.y*0.34 + (texture2D(tNoise, vec2(vS.x*0.012, vWPos.y*0.02)).r - 0.5)*2.4, id = hg(floor(bed) + 3.0); vec3 o = mix(${V('#51446a')}, ${V('#634f70')}, celStep(0.45, vR.z, 0.01)); o = mix(o, ${V('#6f5060')}, celStep(0.82, id, 0.01)); o = mix(o, ${V('#2e2440')}, (1.0 - celStep(0.035, fract(bed), 0.01))*step(0.62, id)*0.7); o = mix(o, ${V('#2f2444')}, 0.55*smoothstep(-1.0, -10.0, vWPos.y));
        // ash lies on whatever faces the sky
        o = mix(o, ${V('#94839c')}, celStep(0.56, n0.y + (texture2D(tNoise, vWPos.xz*0.06).r - 0.5)*0.30, 0.02));
        // cracks: a vein of fire where the noise crosses its middle, black at the edges, widest at the rim and at the foot
        float a_ = texture2D(tNoise, vec2(vS.x*0.030 + vWPos.y*0.006, vWPos.y*0.024)).r, b_ = texture2D(tNoise, vec2(vS.x*0.011 + 0.3, vWPos.y*0.013 + 0.6)).g, w_ = vR.w*(0.5 + 0.9*smoothstep(0.42, 0.62, b_)); float v_ = abs(a_ - 0.5), t_ = 0.020*w_; o = mix(o, ${V('#241a30')}, (1.0 - celStep(t_*2.0, v_, 0.004))*step(0.45, w_)); float fi = (1.0 - celStep(t_, v_, 0.003))*step(0.62, w_), co = (1.0 - celStep(t_*0.45, v_, 0.003))*step(0.8, w_);
        vec3 fc = mix(${V('#e8481c')}, ${V('#ffb648')}, co); o = mix(o, fc, fi); gFire = fc*fi; c = mix(c, o, outside); }
      diffuseColor.rgb = c;`,
    fragLight: /* glsl */`reflectedLight.indirectDiffuse += gFire*(0.55 + 1.25*uHeat)*(0.9 + 0.1*sin(uTime*1.3 + vS.x*0.4));`,
  });
}
/** how hot the mountain is, 0 … 1.6. Set by art.ts every frame */
export const HEAT = { value: 0.7 };

/** Basalt columns: one clear tone per column, a paler top, a joint or two. */
export function basaltMaterial(_engine?: Engine): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'basalt-columns'; m.userData.ink = 0.4; m.userData.noWet = true;
  return patchMaterial(m, {
    key: 'fbasalt8', vertexPars: 'attribute vec3 aTop; varying vec3 vTop; varying float vId;', vertexPos: 'vTop = aTop; vId = fract(sin(instanceMatrix[3].x*12.9898 + instanceMatrix[3].z*78.233)*43758.5453);', fragPars: 'varying vec3 vTop; varying float vId;',
    fragColor: /* glsl */`float up = celStep(0.55, normalize(vWNrm).y, 0.05); vec3 c = mix(${V('#4c466f')}, ${V('#61598f')}, celStep(0.5, vId, 0.01)); c = mix(c, ${V('#413a60')}, celStep(0.82, vId, 0.01)); c = mix(c, mix(${V('#766fa4')}, ${V('#8f88ba')}, celStep(0.6, fract(vId*7.3), 0.01)), up);
      float jo = 1.0 - celStep(0.03, abs(fract(vWPos.y*0.45 + vId*3.0) - 0.5), 0.008); c = mix(c, ${V('#2c2645')}, jo*(1.0 - up)*0.7); diffuseColor.rgb = c;`,
  });
}

/** unit hexagonal column: radius 1, top at y = 0, reaching down `h`; aTop = (closeness to an arris, depth below the top, 0) */
export function columnGeometry(h = 1): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], ix: number[] = []; const b = 0.12, R = 1; const V = (x: number, y: number, z: number, nx: number, ny: number, nz: number, e: number, d: number): number => { p.push(x, y, z); const l = Math.hypot(nx, ny, nz); n.push(nx / l, ny / l, nz / l); t.push(e, d, 0); return p.length / 3 - 1; };
  const C = V(0, 0.02, 0, 0, 1, 0, 0, 0); const ring: number[] = [], A = (i: number): number => (i / 6) * Math.PI * 2;
  for (let i = 0; i < 6; i++) { const a = A(i); ring.push(V(Math.sin(a) * (R - b), 0, Math.cos(a) * (R - b), Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25, 0.9, 0)); } for (let i = 0; i < 6; i++) ix.push(C, ring[i], ring[(i + 1) % 6]);
  for (let i = 0; i < 6; i++) { const a = A(i), c = A(i + 1), m = (a + c) / 2, mx = Math.sin(m), mz = Math.cos(m); const s = [a, c].map((q) => { const x = Math.sin(q), z = Math.cos(q), nx = mx * 0.96 + x * 0.04, nz = mz * 0.96 + z * 0.04; return [V(x * (R - b), 0, z * (R - b), nx * 0.6, 0.9, nz * 0.6, 1, 0), V(x * R, -b, z * R, nx, 0.25, nz, 1, b), V(x * R, -1, z * R, nx, 0, nz, 1, 1)]; }); const mid = [V(mx * R * 0.866, -b, mz * R * 0.866, mx, 0.2, mz, 0, b), V(mx * R * 0.866, -1, mz * R * 0.866, mx, 0, mz, 0, 1)];
    ix.push(s[0][0], s[0][1], s[1][0], s[1][0], s[0][1], s[1][1], s[0][1], mid[0], s[1][1]); ix.push(s[0][1], s[0][2], mid[1], s[0][1], mid[1], mid[0], mid[0], mid[1], s[1][2], mid[0], s[1][2], s[1][1]); }
  void h; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(ix); return g;
}
/** Basalt columns along the melt and up the foot of the wall, on one honeycomb so they always fit each other. */
/** organ pipes: bundles a few steps apart, one of them tall, the next one hardly there. 0 … 9 */
function bundle(x: number, z: number): number {
  const C = 4.3, I = Math.floor(x / C), J = Math.floor(z / C); let best = 0; for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const h = (k: number): number => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }; const d = Math.hypot(x - (i + 0.2 + 0.6 * h(1)) * C, z - (j + 0.2 + 0.6 * h(2)) * C), k = h(3), peak = k < 0.3 ? 1.2 : k < 0.62 ? 4.2 : 9; best = Math.max(best, peak * (1 - (d / 3.1) ** 2)); }
  return best;
}
export function buildColumns(engine: Engine, rng: Rng): { mesh: THREE.InstancedMesh; dispose(): void } {
  const R = 0.5, dx = R * Math.sqrt(3), dz = R * 1.5; const ms: THREE.Matrix4[] = []; const e = new THREE.Euler(), q = new THREE.Quaternion(), m4 = (): THREE.Matrix4 => new THREE.Matrix4(); const r = rng.fork('columns');
  for (let j = -18 * 2; j <= 36; j++) for (let i = -36; i <= 36; i++) {
    const x = (i + (j & 1) * 0.5) * dx, z = j * dz; if (outlineSdf(BOUNDS, x, z) > -0.62) continue; const s = shoreD(x, z), w = wallD(x, z), n = noise2(x * 0.42 + 5, z * 0.42), n2 = r.next(); let top = -99;
    const rd = Math.min(roads[0].nearest(x, z).d, roads[1].nearest(x, z).d); if (inside(x, z, 0, 0.9) || inside(x, z, 1, 1.4)) continue;
    if (s < 1.25 && s > -0.62 && !bridgeAt(x, z, -0.2)) { const g = ground(x, z); if (s < 0.25) { const f = 1 - clamp01((0.25 - s) / 0.95); if (causeway(x, z) > 0.4 && n2 < 0.42 * (1 - f) + (n < 0.42 ? 0.35 : 0)) continue; top = LAVA_Y + 0.15 + f * f * 1.45 + n2 * 0.55; if (causeway(x, z) < 0.35) top = 0.12 + n2 * 0.09; } else if (rd > 1.75) { let clear = 1; for (const p of plots) if (p.kind === 'std' && Math.hypot(p.x - x, p.z - z) < 1.95) clear = 0; if (!clear || n < 0.3 + (s - 0.25) * 0.3) continue; top = g + 0.03 + n2 * 0.13; } }
    if (w < 1.15 && w > -1.0 && z < 9 && !inside(x, z, 0, 1.5) && rd > 2.4) { const lim = Math.max(1.2, topY(x, z) - 1.2), up = smooth(1.15, -0.8, w); const hh = (0.35 + (bundle(x, z) + 0.9 * n2) * up) * Math.min(1, lim / 9); if (up > 0.05 && n2 < 0.96) top = Math.max(top, ground(x, z) + Math.min(hh, lim)); }
    // the high plots stand on basalt steps
    if (rd > 1.75 && Math.hypot(x - 6.9, z + 9.0) > 1.35) for (const p of plots) if (p.bonus === 'high') { const d = Math.hypot(p.x - x, p.z - z), g = ground(x, z), pg = ground(p.x, p.z); if (d > 2.0 && d < 4.1 && g < pg - 0.1 && g > pg - (1.5 - n2 * 0.5)) top = Math.max(top, g + 0.08 + n2 * 0.16); }
    if (top < -50) continue; const len = top + 2.4; e.set((r.next() - 0.5) * 0.03, 0, (r.next() - 0.5) * 0.03); q.setFromEuler(e); /* the steps of a high plot never climb over the kerb of its neighbour */ if (plots.some((p) => p.kind !== 'path' && p.bonus !== 'high' && Math.hypot(p.x - x, p.z - z) < 1.85)) continue; ms.push(m4().compose(new THREE.Vector3(x, top, z), q, new THREE.Vector3(R * 0.985, len, R * 0.985)));
  }
  const g = columnGeometry(), mat = basaltMaterial(engine), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'columns'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}

/** Fire crystal, drawn: every facet one tone, dark red at the root, a pale tip, a light of its own that never quite goes out. */
export function crystalMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62 }); m.name = 'fire-crystal'; m.userData.noWet = true; m.userData.ink = 0.6;
  return patchMaterial(m, {
    key: 'firecrystal1', vertexPars: 'attribute vec3 aC; varying vec3 vC; varying float vI;', vertexPos: 'vC = aC; vI = fract(sin(instanceMatrix[3].x*31.7 + instanceMatrix[3].y*11.3 + instanceMatrix[3].z*57.1)*43758.5453);', fragPars: 'varying vec3 vC; varying float vI;',
    fragColor: /* glsl */`float t = clamp(vC.y, 0.0, 1.0), f = step(0.5, vC.x); vec3 c = mix(${V('#c8341c')}, ${V('#f0602a')}, f); c = mix(c, mix(${V('#f07a2c')}, ${V('#ffb054')}, f), celStep(0.46 + 0.12*vI, t, 0.01)); c = mix(c, ${V('#fff0b0')}, celStep(0.84, t + 0.05*f, 0.01)*(0.55 + 0.45*f)); diffuseColor.rgb = mix(c, ${V('#7a1c24')}, 1.0 - celStep(0.14, t, 0.02));`,
    fragLight: /* glsl */`{ float t_ = clamp(vC.y, 0.0, 1.0); reflectedLight.indirectDiffuse += diffuseColor.rgb*(0.30 + 0.62*uNight*celStep(0.3, t_, 0.03)*(0.86 + 0.14*sin(uTime*0.7 + vI*40.0))); }`,
  });
}
function crystalGeometry(): THREE.BufferGeometry { // unit crystal along +Y, height 1, radius 1, flat facets
  const p: number[] = [], c: number[] = []; const A = (i: number): [number, number] => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; }; const sh = 0.68;
  const P = (x: number, y: number, z: number, e: number): void => { p.push(x, y, z); c.push(e, y, 0); }; const tip = [0.12, 1, -0.06];
  for (let i = 0; i < 6; i++) { const [ax, az] = A(i), [bx, bz] = A(i + 1), k = i % 2 ? 0.94 : 1.0, s0 = sh + (i % 3) * 0.035, s1 = sh + ((i + 1) % 3) * 0.035; const f = i % 2 ? 0.2 : 0.9; const w0 = 0.86; P(ax * w0, 0, az * w0, f); P(bx * w0, 0, bz * w0, f); P(bx * k, s1, bz * k, f); P(ax * w0, 0, az * w0, f); P(bx * k, s1, bz * k, f); P(ax * k, s0, az * k, f); P(ax * k, s0, az * k, 1 - f); P(bx * k, s1, bz * k, 1 - f); P(tip[0], 1, tip[2], 1 - f); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export interface Druse { at: [number, number, number]; n: [number, number, number]; size: number; count: number }
/** The lining: thousands of small points toward the rim, plus a few big clusters placed by hand. */
export function buildCrystals(shell: Shell, clusters: Druse[], rng: Rng, density = 1): { mesh: THREE.InstancedMesh; dispose(): void } {
  const r = rng.fork('crystals'), ms: THREE.Matrix4[] = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), d = new THREE.Vector3(), j3 = (): THREE.Vector3 => new THREE.Vector3(r.gauss(), r.gauss(), r.gauss());
  const put = (p: THREE.Vector3, dir: THREE.Vector3, L: number, R: number): void => { q.setFromUnitVectors(up, d.copy(dir).normalize()); ms.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(R, L, R)).multiply(new THREE.Matrix4().makeRotationY(r.next() * 6.28))); };
  // the lining: a sparse row of big points under the rim, in families, so that the rock between them stays calm
  const tw = new THREE.Vector3(), side = new THREE.Vector3(), taken: THREE.Vector3[] = []; for (const s of shell.spots) {
    if (s.k < 0.80 || (s.p.z < -15 && Math.abs(s.p.x - 16.5) < 9.5) /* the wall behind the dragon's head stays bare, or its horns are lost in it */ || inside(s.p.x, s.p.z, 0, 1.5) || Math.hypot(s.p.x - MOUTHS[0].x + 1, s.p.z - MOUTHS[0].z) < 5.2 || (s.p.x > 25 && Math.abs(s.p.z + 10) < 2.6 && s.p.y < 8) || (s.p.z < -18 && s.p.y > CLEFT.sill - 0.6 && Math.abs(Math.abs(s.p.x - CLEFT.x) - CLEFT.w) < 1.1)) continue;
    const n = noise2(s.p.x * 0.16 + 4, s.p.z * 0.16 + 9); if (n < 0.56 || r.next() > 0.2 * density || taken.some((q) => q.distanceToSquared(s.p) < 64)) continue; taken.push(s.p); const S = 1.7 + 2.4 * (n - 0.5) * 2 * r.next(), m = r.int(6, 8);
    for (let i = 0; i < m; i++) { const f = i / m; side.copy(j3()); side.addScaledVector(s.n, -side.dot(s.n)); const L = S * (i ? 0.95 - 0.6 * f : 1.35); put(s.p.clone().addScaledVector(side, 0.11 * S * (i ? 1 : 0)).addScaledVector(s.n, -0.16 * S), tw.copy(s.n).addScaledVector(up, 0.35).addScaledVector(side, i ? 0.36 : 0.04), L * 1.25, L * 0.155); }
  }
  for (const c of clusters) { const n = new THREE.Vector3(...c.n).normalize(), at = new THREE.Vector3(...c.at); for (let i = 0; i < c.count; i++) { const f = i / c.count, spread = 0.15 + f * 0.85; const dir = n.clone().addScaledVector(j3(), 0.32 * spread); const L = c.size * (1.05 - 0.72 * f) * (0.75 + 0.5 * r.next()); const off = j3().multiplyScalar(c.size * 0.17 * spread); off.addScaledVector(n, -off.dot(n)); put(at.clone().add(off).addScaledVector(n, -0.12 * c.size), dir, L, L * (0.17 + 0.07 * r.next())); } }
  const g = crystalGeometry(), mat = crystalMaterial(), mesh = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'crystals'; mesh.computeBoundingSphere(); return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); } };
}
