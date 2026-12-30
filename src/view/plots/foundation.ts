/**
 * Build sites. A ring of pale stones round a blue enamel plate with a golden plus: "something belongs here". On a lookout the stones are slate and a pennant flies;
 * across the road stand two striped poles with a low sill between them. At rest everything pales toward the stone, so that a map of empty sites stays calm.
 */
import * as THREE from 'three';
import type { LevelDef } from '@/levels/types';
import { detail } from '@/core/detail';
import { Make, star, type JointDef, type V2 } from '../towers/make';
import { M, cloth, gloss, hex, paint, stone } from '../towers/paint';
import { TAU, pennant } from '../towers/toys/common';
import { Rig, type Design } from '../towers/rig';

/** half length of the sill (local X, across the road) and half width */
export const SILL_X = 1.78, SILL_Z = 0.46;
const PLATE = gloss('#3c63c9', 0.4), SLATE = gloss('#5a45b0', 0.4), CREAM = paint('#fff3d8', 0.2), GOLD = gloss('#ffc22e', 0.55);
const plus = (r: number, w: number): V2[] => [[w, w], [r, w], [r, -w], [w, -w], [w, -r], [-w, -r], [-w, -w], [-r, -w], [-r, w], [-w, w], [-w, r], [w, r]];
/** the plus, lying on its back; it gets up when somebody comes near */
function marker(b: Make, r: number): void { b.at([0, 0, 0], () => { b.at([0, 0, -0.02], () => b.ext(CREAM, plus(r * 1.16, r * 0.46), 0.08, { b: 0 })); b.ext(GOLD, plus(r, r * 0.32), 0.16, { b: 0.035 }); }, [-Math.PI / 2, 0, 0]); }
function round(b: Make, high: boolean, cast: number[]): void {
  const mark = (): number => cast.push(b.solid.idx.length), tones = high ? ['#a9b4d2', '#97a4c8', '#b6bfd9'] : ['#efe0bd', '#e3d0a8', '#f5e8cb'], n = 9; mark(); b.vary = 0.03;
  for (let i = 0; i < n; i++) { const g = 0.028, a0 = (i / n) * TAU + g, a1 = ((i + 1) / n) * TAU - g, R1 = 1.55, R0 = 1.22, p: V2[] = [[Math.cos(a0) * R0, Math.sin(a0) * R0], ...[0.06, 0.5, 0.94].map((t): V2 => [Math.cos(a0 + (a1 - a0) * t) * R1, Math.sin(a0 + (a1 - a0) * t) * R1]), [Math.cos(a1) * R0, Math.sin(a1) * R0]]; const top = 0.145 + (i % 3) * 0.012; b.at([0, top - 0.25, 0], () => b.ext(stone(tones[i % 3]), p, 0.5, { b: 0.045 }), [-Math.PI / 2, 0, 0]); }
  mark(); const to = high ? hex('#a9b0cc') : hex('#dccba6'); b.rest = { to, k: 0.72 }; b.lathe(high ? SLATE : PLATE, [[1.26, -0.16], [1.26, 0.09], [0, 0.1]], 0, 0, 0, { seg: 32, edge: false }); b.rest = { to, k: 0.45 }; b.lathe(CREAM, [[1.06, 0.09], [1.12, 0.105], [1.18, 0.09]].reverse() as V2[], 0, 0, 0, { seg: 32, edge: false });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + TAU / 16; b.at([Math.sin(a) * 0.87, 0.1, Math.cos(a) * 0.87], () => b.ext(CREAM, [[-0.1, -0.1], [0.1, -0.1], [0, 0.12]], 0.02, { b: 0 }), [-Math.PI / 2, 0, a]); }
  mark(); b.rest = { to, k: 0.3 }; b.at([0, 0.13, 0], () => b.part('m', [0, 0, 0], () => marker(b, 0.5))); mark(); b.rest = null;
  if (high) { mark(); b.at([0, 0, -1.4], () => { b.lathe(stone('#97a4c8'), [[0.26, -0.2], [0.24, 0.24], [0.1, 0.34], [0, 0.34]], 0, 0, 0, { seg: 9 }); b.rod(M.pine, 0.055, [0, 0.3, 0], [0, 3.3, 0], { seg: 6 }); b.at([0, 3.48, 0], () => b.ext(M.gold, star(5, 0.23, 0.11), 0.08, { b: 0 })); b.at([0.03, 2.95, 0], () => b.part('flag', [0, 0, 0], () => pennant(b, cloth('#ff5a4a', 0.5), 1.25, 0.6, true))); }); mark(); }
}
function sill(b: Make): void {
  const L = SILL_X, W = SILL_Z; b.vary = 0.03; const n = 5; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const w = (2 * L - 0.5) / n; b.box(stone(i % 2 ? '#efe0bd' : '#e3d0a8'), w - 0.05, 0.3, 0.2, -L + 0.25 + (i + 0.5) * w, -0.21, s * (W - 0.1), { b: 0.03 }); }
  b.rest = { to: hex('#dccba6'), k: 0.6 }; b.box(PLATE, 2 * L - 0.5, 0.2, 2 * W - 0.42, 0, -0.16, 0, { edge: false }); b.rest = { to: hex('#dccba6'), k: 0.3 }; for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.at([s * (0.55 + i * 0.3), 0.045, 0], () => b.ext(CREAM, [[-0.06, -0.12], [0.06, 0], [-0.06, 0.12], [-0.13, 0.12], [-0.01, 0], [-0.13, -0.12]].map(([x, y]) => [x * -s, y] as V2), 0.02, { b: 0 }), [-Math.PI / 2, 0, 0]);
  b.at([0, 0.06, 0], () => b.part('m', [0, 0, 0], () => marker(b, 0.24))); b.rest = null;
  for (const s of [1, -1]) b.at([s * (L + 0.02), 0, 0], () => { b.cyl(stone('#e3d0a8'), 0.25, 0.23, 0.32, 0, -0.2, 0, { seg: 10 }); for (let i = 0; i < 4; i++) b.cyl(i % 2 ? M.lRed : M.lWhite, 0.145, 0.145, 0.16, 0, 0.12 + i * 0.16, 0, { seg: 10, edge: false }); b.ball(M.gold, 0.18, 0, 0.88, 0, { seg: 10 }); });
}

type Kind = 'std' | 'high' | 'path'; const kindOf = (p: LevelDef['plots'][number]): Kind => (p.kind === 'path' ? 'path' : p.bonus === 'high' ? 'high' : 'std'); interface Part { g: THREE.BufferGeometry; joints: JointDef[]; /** index ranges [from, to) that cast */ cast: number[] }
const parts = new Map<string, Part>();
function part(k: Kind): Part { const key = k + detail.name; let p = parts.get(key); if (!p) { const b = new Make('plot-' + k), cast: number[] = []; if (k === 'path') sill(b); else round(b, k === 'high', cast); const g = b.finish().solid; if (!cast.length) cast.push(0, g.index!.count); parts.set(key, (p = { g, joints: b.joints, cast })); } return p; }

/** All build sites of a diorama in one draw call. Joints `m<i>` = marker, `flag<i>`; `Rig.tag('base<i>' | 'm<i>', 0..1)` = how much site i rests. */
export function foundations(def: LevelDef, y: (x: number, z: number) => number, yaw: (i: number) => number): Rig {
  const I = new THREE.Matrix4(), joints: JointDef[] = [{ name: '#data', parent: -1, rest: I, inv: I, drop: -1 }], P = def.plots.map((p) => part(kindOf(p)));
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
