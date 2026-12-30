/** Foundations: hewn stones round a terrazzo disc with a brass star let into it; a brass-railed sill across the road for barricades. */
import * as THREE from 'three';
import type { LevelDef } from '@/levels/types';
import { detail } from '@/core/detail';
import { Mod, circle, star, turned, type JointDef, type V2 } from '../towers/mod';
import { K, M, cloth, foil, metal, paint, stone } from '../towers/surf';
import { TAU, screw } from '../towers/parts';
import { Rig, type Design } from '../towers/rig';

const COIN = foil('#ffd27a', 0.26, 0), BRASS = metal('#eebf62', 0.24, 0.35), GOLD = metal('#ffcf66', 0.18, 0.2);
/** half length of the sill (local X, across the road) and half width */
export const SILL_X = 1.78, SILL_Z = 0.46;

function marker(b: Mod, r: number): void {
  b.lathe(COIN, [[0, -0.12], [r, -0.12], [r, 0.018], [r * 0.93, 0.034], [r * 0.88, 0.02], [0, 0.02]], 0, 0, 0, { b: 0.006, seg: 28 }); b.at([0, 0.021, 0], () => b.ext(COIN, circle(r * 0.86, 26), 0.012, { b: 0, ink: 'sundial' }), [-Math.PI / 2, 0, 0]);
  b.ball(GOLD, [r * 0.15, r * 0.09, r * 0.15], 0, 0.03, 0, { seg: 10 });
}
/** Only what stands up casts a shadow: the ring of stones, the marker (it hovers) and the flag. The polished disc and its inlays lie flat. */
function round(b: Mod, high: boolean, cast: number[]): void {
  const mark = (): number => cast.push(b.solid.idx.length); mark();
  const n = high ? 12 : 13, tones = high ? ['#7d8a98', '#6c7a8b', '#8e979f', '#74808a'] : ['#b3a68e', '#a3957d', '#bdb19b', '#9b8f7c', '#ada08a']; b.vary = 0.09;
  for (let i = 0; i < n; i++) {
    const g = 0.018, a0 = (i / n) * TAU + g, a1 = ((i + 1) / n) * TAU - g, r1 = 1.53 + b.rng.range(-0.035, 0.03), p: V2[] = []; for (let k = 0; k <= 4; k++) { const a = a0 + ((a1 - a0) * k) / 4; p.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let k = 3; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / 3; p.push([Math.cos(a) * 1.255, Math.sin(a) * 1.255]); }
    const top = 0.15 + b.rng.range(-0.018, 0.016); b.at([0, top - 0.32, 0], () => b.ext(stone(tones[i % tones.length]), p, 0.64, { b: 0.034, grain: 'z' }), [-Math.PI / 2 + b.rng.range(-0.006, 0.006), 0, 0]);
  }
  mark(); b.vary = 0; const T = high ? stone('#27364d', 1, 0.3) : stone('#574a42', 1, 0.3); b.lathe(T, [[0, -0.2], [1.26, -0.2], [1.26, 0.122], [0, 0.122]], 0, 0, 0, { b: 0, seg: 44 });
  b.lathe(BRASS, [[1.19, 0.1], [1.19, 0.136], [1.245, 0.136], [1.245, 0.1]], 0, 0, 0, { b: 0.004, seg: 52 }); b.lathe(BRASS, [[0.5, 0.1], [0.5, 0.128], [0.53, 0.128], [0.53, 0.1]], 0, 0, 0, { b: 0, seg: 36 });
  b.at([0, 0.122, 0], () => { b.ext(BRASS, star(8, 1.1, 0.56, Math.PI / 2), 0.012, { b: 0.002 }); }, [-Math.PI / 2, 0, 0]); b.at([0, 0.126, 0], () => b.ext(high ? stone('#7f95ad', 1, 0.3) : stone('#8c674a', 1, 0.3), star(8, 1.03, 0.532, Math.PI / 2), 0.012, { b: 0 }), [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.cyl(BRASS, 0.035, 0.035, 0.014, Math.sin(a) * 1.0, 0.12, Math.cos(a) * 1.0, { seg: 10, b: 0.003 }); }
  if (!detail.thin) mark(); b.at([0, 0.128, 0], () => b.part('m', [0, 0, 0], () => marker(b, 0.44))); if (!detail.thin) mark();
  // museum label, screwed to the front stones
  b.at([0, 0.165, 1.395], () => { b.box(BRASS, 0.5, 0.022, 0.2, 0, 0, 0, { b: 0.008 }); b.at([0, 0.0225, 0], () => b.ext(paint('#efe6d2', 0.9, 0.3), [[-0.225, -0.082], [0.225, -0.082], [0.225, 0.082], [-0.225, 0.082]], 0.006, { b: 0, ink: 'plate' }), [-Math.PI / 2, 0, 0]); for (const s of [1, -1]) screw(b, GOLD, 0.016, s * 0.236, 0.02, 0); }, [0.12, 0, 0]);
  if (high) mark(); if (high) b.at([0, 0, -1.4], () => {
    b.lathe(stone('#6c7a8b'), turned([[0.0, -0.3], [0.2, -0.3], [0.19, 0.16], [0.13, 0.3], [0.07, 0.34], [0, 0.34]], 3), 0, 0, 0, { b: 0.02, seg: 14 }); b.rod(M.birch, 0.034, [0, 0.3, 0], [0, 3.35, 0], { seg: 8 }); for (const y of [0.42, 1.7, 3.0]) b.torus(BRASS, 0.042, 0.016, 0, y, 0, { seg: 12 });
    b.ball(GOLD, 0.075, 0, 3.4, 0, { seg: 12 }); b.at([0, 3.58, 0], () => b.ext(GOLD, star(5, 0.13, 0.055), 0.04, { b: 0.01 })); b.at([0.03, 3.22, 0], () => { b.part('flag', [0, 0, 0], () => { b.flutter = 0; b.sheet(cloth('#c8332c', 0.6), 9, 4, (u, v) => { const t = 1 - u * 0.9; return [u * 0.98, -0.23 - (v - 0.5) * -0.46 * t, Math.sin(u * 5.5) * 0.045 * u]; }, { fl: (u) => u * 0.55, two: true }); b.sheet(M.cream, 7, 1, (u, v) => { const t = 1 - u * 0.9; return [u * 0.8, -0.23 + (v - 0.5) * 0.09 * t, Math.sin(u * 5.5) * 0.045 * u + 0.012]; }, { fl: (u) => u * 0.45, two: true }); }); })
  }); if (high) mark();
}
function sill(b: Mod): void {
  const L = SILL_X, W = SILL_Z, tones = ['#6f6a62', '#7b756b', '#645f58']; b.vary = 0.08; const n = 9; for (let i = 0; i < n; i++) { const w = (2 * L - 0.1) / n, x = -L + 0.05 + (i + 0.5) * w; for (const s of i === 4 ? [] : [0.5, -0.5]) b.at([x, b.rng.range(-0.008, 0.006), s * (W - 0.1)], () => b.box(stone(tones[(i + (s > 0 ? 1 : 0)) % 3]), w - 0.022, 0.26, W - 0.12, 0, -0.22, 0, { b: 0.022 }), [b.rng.range(-0.02, 0.02), 0, b.rng.range(-0.02, 0.02)]); }
  b.vary = 0; b.box(stone('#574a42', 1, 0.3), 0.4, 0.24, 2 * W - 0.18, 0, -0.205, 0, { b: 0.006 });
  for (const s of [1, -1]) { b.box(BRASS, 2 * L, 0.24, 0.075, 0, -0.19, s * (W - 0.02), { b: 0.014 }); for (let i = 0; i < 12; i++) { const x = -L + 0.15 + (i * (2 * L - 0.3)) / 11; b.ball(GOLD, [0.055, 0.034, 0.055], x, 0.05, s * (W - 0.02), { seg: 9 }); } b.box(BRASS, 0.075, 0.24, 2 * W, s * L, -0.19, 0, { b: 0.014 }); }
  for (const s of [1, -1]) b.at([s * (L + 0.02), 0, 0], () => { b.lathe(stone('#8d8474'), turned([[0, -0.25], [0.2, -0.25], [0.2, 0.05], [0.15, 0.13], [0, 0.16]], 3), 0, 0, 0, { b: 0.01, seg: 14 }); b.cyl(BRASS, 0.075, 0.06, 0.03, 0, 0.145, 0, { seg: 12, b: 0.008 }); });
  b.at([0, 0.036, 0], () => b.part('m', [0, 0, 0], () => marker(b, 0.17)));
}

type Kind = 'std' | 'high' | 'path'; const kindOf = (p: LevelDef['plots'][number]): Kind => (p.kind === 'path' ? 'path' : p.bonus === 'high' ? 'high' : 'std'); interface Part { g: THREE.BufferGeometry; joints: JointDef[]; /** index ranges [from, to) that cast */ cast: number[] }
const parts = new Map<string, Part>();
function part(k: Kind): Part { const key = k + detail.name; let p = parts.get(key); if (!p) { const b = new Mod('plot-' + k), cast: number[] = []; if (k === 'path') sill(b); else round(b, k === 'high', cast); const g = b.finish().solid; if (!cast.length) cast.push(0, g.index!.count); parts.set(key, (p = { g, joints: b.joints, cast })); } return p; }

/**
 * An empty plot rests: the polished plate fades to dusty stone near its rim in value, star and brass keep 25–40 % of their contrast
 * against it, all matt; brown, slate blue and brass-railed stay told apart. Written as packed colour into aFx for the uber shader; `Rig.tag('base<i>' | 'm<i>', rest)` drives it.
 */
function restingLook(k: Kind, g: THREE.BufferGeometry, fx: Float32Array, v0: number): void {
  const srf = g.attributes.aSrf, col = g.attributes.aCol, pos = g.attributes.position, c8 = (i: number, j: number): number => (col.array as Uint8Array)[i * 4 + j], kind = (i: number): number => (srf.array as Uint8Array)[i * 4];
  const disc = k === 'high' ? [0x27, 0x36, 0x4d] : [0x57, 0x4a, 0x42], dusty = k === 'high' ? [0x52, 0x60, 0x72] : k === 'path' ? [0x62, 0x58, 0x4e] : [0x7f, 0x73, 0x64], edge = [0xa3, 0x95, 0x7d];
  for (let i = 0; i < pos.count; i++) {
    const q = kind(i), metal = q === K.METAL, foil_ = q === K.FOIL, laid = q === K.STONE && (srf.array as Uint8Array)[i * 4 + 3] > 0, label = q === K.PAINT; if (!(metal || foil_ || laid || label) || pos.getY(i) > 0.24) continue;
    const rail = k === 'path' && metal, keep = rail ? 0.72 : foil_ ? 0.36 : label ? 0.6 : metal ? 0.25 : 0.4, from = rail ? [40, 32, 22] : label ? edge : disc, to = rail || label ? from : dusty, m = (j: number): number => Math.max(0, Math.min(255, Math.round(to[j] + (c8(i, j) - from[j]) * keep)));
    fx[(v0 + i) * 2] = -1; fx[(v0 + i) * 2 + 1] = m(0) * 65536 + m(1) * 256 + m(2);
  }
}

/** All foundations of a diorama in one draw call. Joint `m<i>` is the marker of plot i. */
export function foundations(def: LevelDef, y: (x: number, z: number) => number, yaw: (i: number) => number): Rig {
  const I = new THREE.Matrix4(), joints: JointDef[] = [{ name: '#data', parent: -1, rest: I, inv: I, drop: -1, fromY: 0 }], P = def.plots.map((p) => part(kindOf(p)));
  let nv = 0, ni = 0; for (const p of P) { nv += p.g.attributes.position.count; ni += p.g.index!.count; }
  const g = new THREE.BufferGeometry(), src = P[0]?.g.attributes ?? {}, out: Record<string, { a: Float32Array | Uint8Array | Uint16Array | Int8Array; n: number; norm: boolean }> = {}; for (const k of Object.keys(src)) { const s = src[k] as THREE.BufferAttribute, C = s.array.constructor as new (n: number) => Float32Array; out[k] = { a: new C(nv * s.itemSize), n: s.itemSize, norm: s.normalized }; }
  const idx = new Uint32Array(ni); let v0 = 0, i0 = 0, i1 = 0; for (const p of P) for (let c = 0; c < p.cast.length; c += 2) i1 += p.cast[c + 1] - p.cast[c]; const casts = i1; /* what casts comes first */ const v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  P.forEach((p, i) => {
    const d = def.plots[i], n = p.g.attributes.position.count; m.compose(v.set(d.x, y(d.x, d.z), d.z), q.setFromAxisAngle(up, yaw(i)), one); const base = joints.length;
    p.joints.forEach((j, k) => { if (!k) return; const rest = m.clone().multiply(j.rest); joints.push({ name: j.name + i, parent: j.parent > 0 ? base + j.parent - 1 : -1, rest, inv: rest.clone().invert(), drop: -1, fromY: 0 }); });
    for (const k of Object.keys(out)) { const o = out[k], s = p.g.attributes[k] as THREE.BufferAttribute; o.a.set(s.array as Float32Array, v0 * o.n); }
    const po = out.position.a, no = out.normal.a, sk = out.skinIndex.a, lp = out.aLp.a, r = (i * 7.31) % 5; for (let k = v0; k < v0 + n; k++) { v.set(po[k * 3], po[k * 3 + 1], po[k * 3 + 2]).applyMatrix4(m); po[k * 3] = v.x; po[k * 3 + 1] = v.y; po[k * 3 + 2] = v.z; v.set(no[k * 4], no[k * 4 + 1], no[k * 4 + 2]).applyQuaternion(q); no[k * 4] = v.x; no[k * 4 + 1] = v.y; no[k * 4 + 2] = v.z; sk[k * 4] += base - 1; lp[k * 3 + 1] += r; }
    const s = p.g.index!; for (let c = 0, k = 0; k < s.count; k++) { while (c < p.cast.length && k >= p.cast[c]) c++; const v = s.getX(k) + v0; if (c & 1) idx[i0++] = v; else idx[i1++] = v; } v0 += n;
  });
  for (const k of Object.keys(out)) g.setAttribute(k, new THREE.BufferAttribute(out[k].a, out[k].n, out[k].norm)); g.setIndex(new THREE.BufferAttribute(nv > 65535 ? idx : new Uint16Array(idx), 1));
  if (casts < ni) g.userData.casts = casts;
  let w0 = 0; def.plots.forEach((p, i) => { restingLook(kindOf(p), P[i].g, out.aFx.a as Float32Array, w0); w0 += P[i].g.attributes.position.count; });
  const d: Design = { key: 'plots', type: 'pins', v: 1, solid: g, glass: null, joints, anchors: {}, anim: () => {}, height: 1, tris: ni / 3, maxDrop: 0, ms: 0 }, rig = new Rig(d); rig.solid.frustumCulled = false; rig.solid.userData.sways = true; rig.root.updateMatrixWorld(true); return rig;
}
