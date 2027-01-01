/**
 * Drake: the dragons who are friends. Sculpted, jointed and winged with the tools of the monsters (src/view/pests: sculpt, chain, wings, dragon, fire) and drawn with their material, so that a dragon is one kind of creature in the whole world; but round where theirs are sharp: a big round head, large clear eyes, a soft belly, open wings.
 *
 *   drake(b, 'd', 1.1, 'young');                                    // in the builder: an empty seat called `d`. It sits at the origin and looks toward +Z, about 1.6 high at scale 1
 *   poseDrake(r, 'd', { t: f.t, dt: f.dt, seed: f.seed });          // in the animation: it breathes, looks round, blinks, moves its tail, stretches its wings. The first call makes the dragon and hangs it under the tower
 *   poseDrake(r, 'd', { t, dt, fly: 1, flap: t * 1.6, bank: .3 });  // … or it flies. fly 0..1 folds the legs back and lays it level; x y z yaw pitch bank carry it; `flap` counts wing beats
 *   const D = poseDrake(…, { …, fire: 0.8 }); D.mouth               // … or breathes fire (fire.ts); `mouth` = where that comes out, in the world
 *
 * Cost: 1 draw call and 1 shadow per dragon, about 6000 triangles. Kinds are in KIN; a new one is a hide and a few numbers.
 */
import * as THREE from 'three';
import { clamp01, lerp } from '@/core/math';
import { detail } from '@/core/detail';
import type { EnemyId } from '@/sim/types';
import { ease } from '../../pests/anim';
import { belly, chain } from '../../pests/chain';
import { Crowd } from '../../pests/crowd';
import { backRow } from '../../pests/dragon';
import { face } from '../../pests/faces';
import { blaze, flicker, type Tongue } from '../../pests/fire';
import { collar, horn, SKIN, SKY } from '../../pests/kit';
import { Rig as Bones } from '../../pests/rig';
import { DETAIL, hex, mixc, onSkin, PAT, prof, sd, Sculpt, ss, type Col, type Pt, type SdfPrim, type Skin, type V3 } from '../../pests/sculpt';
import { PestView, type PestModel } from '../../pests/types';
import { wing, wingSkin } from '../../pests/wings';
import type { JointDef, Make } from '../make';
import { paint } from '../paint';
import { BUILD_T, UPGRADE_T, type Rig } from '../rig';

export interface Hide { body: string; back: string; belly: string; line: string; /** wing skin: at the arm, at the hem */ skin: [string, string]; eye: string; spine: string }
export const HIDE = {
  /** warm violet with wings of sunset: the roost's own */ dusk: { body: '#9a63e8', back: '#5b35b8', belly: '#ffe6bd', line: '#f2b98a', skin: ['#8f2f9a', '#ff9f4a'], eye: '#ffae1c', spine: '#ffcf8a' },
  /** sea green, its quicker sister */ tide: { body: '#2fc4b4', back: '#137a9c', belly: '#fff3cf', line: '#a8dcb8', skin: ['#1f62b4', '#8af0c0'], eye: '#ff8f2e', spine: '#e6ffd0' },
  /** red and gold, for the great old ones */ flame: { body: '#f0563c', back: '#9c1f4a', belly: '#ffe2a4', line: '#f0a468', skin: ['#a01c48', '#ffb43a'], eye: '#ffd23a', spine: '#ffd98a' },
} satisfies Record<string, Hide>;
/** how far along in life: size of the head, length of the horns, spread of the wings, girth */
export interface Kin { hide: Hide; head: number; horns: number; wing: number; /** wears a thin gold collar, has a second pair of horns and a beard of spines */ old?: boolean }
export const KIN = {
  cub: { hide: HIDE.dusk, head: 1.3, horns: 0.42, wing: 0.72 }, young: { hide: HIDE.dusk, head: 1.14, horns: 0.72, wing: 0.9 }, grown: { hide: HIDE.dusk, head: 1.0, horns: 1, wing: 1.06 }, old: { hide: HIDE.dusk, head: 0.94, horns: 1.35, wing: 1.2, old: true }, tide: { hide: HIDE.tide, head: 1.06, horns: 0.85, wing: 1.0 }, flame: { hide: HIDE.flame, head: 0.94, horns: 1.35, wing: 1.2, old: true },
} satisfies Record<string, Kin>;
export type KinName = keyof typeof KIN;

const BODY = 1, CHEST = 2, NECK = 3, HEAD = 6, JAW = 7, TAIL = 8, FORE = 13, HIND = 15, SIDE = 17, FIRE = 19, WING = 23, BONES = WING + 10;
/** what the pose needs to know about one kind */
interface Kit { model: PestModel; mouth: V3; k: number }
const kits = new Map<string, Kit>();
function kit(name: KinName): Kit { const key = name + detail.name; let m = kits.get(key); if (!m) { const q = DETAIL.q; DETAIL.q = detail.name === 'low' ? 0.7 : 1; try { m = make(name, KIN[name]); } finally { DETAIL.q = q; } kits.set(key, m); } return m; }

/** a soft foot: three round toes, each with a small blunt claw. `turn` = outward */
function toes(s: Sculpt, at: V3, turn: number, k: number, col: Col, claw: Skin, bone: number): void {
  for (let i = -1; i < 2; i++) { const a = turn + i * 0.42, X = Math.sin(a), Z = Math.cos(a), p = (f: number, y: number): V3 => [at[0] + i * 0.3 * k + X * f * k, at[1] + y * k, at[2] + Z * f * k]; s.ball(p(0.34, -0.06), [k * 0.28, k * 0.29, k * 0.48], { col, bone }, 6, 4); horn(s, [p(0.7, 0.04), p(0.95, 0.0), p(1.1, -0.3)], k * 0.15, claw, bone, { n: 5, m: 3, pow: 0.7 }); }
}
function make(name: string, o: Kin): Kit {
  const s = new Sculpt(), H = o.hide, body = hex(H.body), back = hex(H.back), pale = hex(H.belly), line = hex(H.line), arm = hex(H.skin[0]), hem = hex(H.skin[1]), ivory = SKY.bone, spine = hex(H.spine), maw = hex('#6a1638'), tongue = hex('#ff7f8e');
  const hide = (lo: number, hi: number) => (p: Pt): Col => mixc(body, back, ss(lo, hi, p.y * 0.55 - p.z * 0.83));
  // ---- the body: a pear that sits
  const tp = ((): ((t: number) => V3) => { const P: V3[] = [[0, 0.17, -0.5], [0, 0.25, -0.26], [0, 0.42, -0.02], [0, 0.66, 0.1], [0, 0.9, 0.12]]; return (t) => { const f = clamp01(t) * 4, i = Math.min(3, Math.floor(f)), k = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(4, i + 2)], r: V3 = [0, 0, 0]; for (let j = 0; j < 3; j++) r[j] = 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k * k * k); return r; }; })();
  const ts = (t: number): [number, number, number] => { const q = prof([[0, 0.12], [0.2, 0.25], [0.42, 0.335], [0.66, 0.31], [0.86, 0.235], [1, 0.19]])(t); return [q, q * 0.94, q * prof([[0, 1], [0.45, 1.06], [0.7, 1.0], [1, 0.95]])(t)]; }, tb = (p: { v: number }): [number, number, number] => [BODY, CHEST, ss(0.4, 0.68, p.v)];
  s.loft({ path: tp, sec: ts, n: 12, m: 11, ts: 'lin' }, { col: hide(-0.02, 0.3), bone: tb }); belly(s, tp, ts, { from: 0.1, to: 1, wide: 0.98, bands: 7, col: pale, line, bone: (p) => tb(p), nv: 10, nu: 5, out: 0.014 });
  const N = chain([[0, 0.84, 0.12], [0, 1.04, 0.13], [0, 1.2, 0.19], [0, 1.3, 0.29]], NECK, 3, CHEST), ns = (t: number): [number, number, number] => { const q = prof([[0, 0.215], [0.4, 0.165], [1, 0.145]])(t); return [q, q, q]; };
  s.loft({ path: N.path, sec: ns, n: 10, m: 8, ts: 'lin' }, { col: hide(0.3, 0.62), bone: N.bone }); belly(s, N.path, ns, { from: 0, to: 0.95, wide: 0.9, bands: 5, col: pale, line, bone: N.bone as never, nv: 7, nu: 4, out: 0.014 });
  if (o.old) collar(s, [0, 0.93, 0.125], [0, 1, 0.1], 0.218, 0.218, 0.015, SKIN.gold(), NECK, { n: 16, tall: 1.3 });
  const T = chain([[0, 0.17, -0.44], [0, 0.1, -0.76], [0, 0.07, -1.12], [0, 0.08, -1.48], [0, 0.12, -1.84]], TAIL, 5, BODY), tsec = (t: number): [number, number, number] => { const q = prof([[0, 0.17], [0.3, 0.125], [0.65, 0.082], [1, 0.03]])(t); return [q, q, q]; };
  s.loft({ path: T.path, sec: tsec, n: 8, m: 12, ts: 'lin' }, { col: (p) => mixc(mixc(body, back, ss(-0.02, 0.2, p.y)), back, ss(-1.1, -1.8, p.z)), bone: T.bone }); belly(s, T.path, tsec, { from: 0, to: 0.7, wide: 0.85, bands: 7, col: pale, line, bone: T.bone as never, nv: 8, nu: 3, out: 0.01 });
  // one row of soft spines from the neck to the tail, and a leaf of wing skin at the end of it
  const coat = { col: spine, rim: pale, under: back, flare: 0.34 }; backRow(s, N.path, ns, [[0.86, 0.19, 0.075], [0.46, 0.22, 0.09]], { ...coat, back: -1, bone: N.bone as never }); backRow(s, tp, ts, [[0.96, 0.25, 0.108], [0.76, 0.27, 0.118], [0.56, 0.27, 0.118], [0.36, 0.25, 0.108], [0.17, 0.22, 0.09]], { ...coat, back: -1, bone: tb as never }); backRow(s, T.path, tsec, [[0.04, 0.24, 0.08], [0.2, 0.21, 0.07], [0.35, 0.19, 0.06], [0.49, 0.17, 0.05], [0.63, 0.15, 0.04]], { ...coat, bone: T.bone as never });
  { const e = T.path(0.96), leaf = (u: number, v: number): V3 => { const q = (u - 0.5) * 2, w = 0.15 * Math.sin(Math.PI * Math.pow(v, 0.62)) * (1 - 0.16 * Math.sin(v * 9)); return [e[0] + q * w, e[1] + 0.03 + 0.05 * v - Math.abs(q) * 0.03, e[2] + 0.05 - v * 0.4]; }, sk: Skin = { col: arm, col2: hem, pat: PAT.membrane, a2: 0.8, uv: (p) => [Math.abs(p.u - 0.5) * 1.999, p.v], bone: T.last }; s.film(leaf, 4, 5, sk, true); s.film(leaf, 4, 5, { ...sk, shade: 0.86 }, false); }
  // ---- legs: soft, short, with clean small claws
  for (const d of [1, -1]) {
    const F = FORE + (d > 0 ? 0 : 1), B = HIND + (d > 0 ? 0 : 1), claw: Skin = { col: ivory }; s.limb([0.17 * d, 0.68, 0.14], [0.235 * d, 0.36, 0.27], 0.105, 0.07, { col: body, bone: (p) => [CHEST, F, ss(0.02, 0.3, p.v)] }, { n: 8, m: 5 }); s.limb([0.235 * d, 0.37, 0.265], [0.2 * d, 0.07, 0.3], 0.072, 0.06, { col: body, bone: F }, { n: 8, m: 4 }); toes(s, [0.2 * d, 0.055, 0.31], 0.06 * d, 0.13, body, claw, F);
    s.ball([0.255 * d, 0.2, -0.1], [0.155, 0.215, 0.25], { col: (p) => mixc(body, back, ss(0.28, 0.44, p.y - p.z * 0.3)), bone: B }, 11, 8); s.limb([0.29 * d, 0.07, -0.06], [0.3 * d, 0.055, 0.2], 0.07, 0.062, { col: body, bone: B }, { n: 7, m: 3 }); toes(s, [0.3 * d, 0.052, 0.21], 0.2 * d, 0.14, body, claw, B);
  }
  // ---- the head, sculpted round its own joint
  const Q: V3 = [0, 1.31, 0.3], v0 = s.count, top = (p: Pt): Col => mixc(p.y < -0.03 + 0.12 * ss(0.1, 0.4, p.z) ? mixc(pale, body, ss(-0.05, 0.02, p.y)) : body, back, ss(0.16, 0.3, p.y - p.z * 0.35)), skin = { col: top, bone: HEAD };
  const P: SdfPrim[] = [{ d: sd.ell([0, 0.09, 0], [0.265, 0.235, 0.255]), skin }, { d: sd.ell([0, 0.02, 0.25], [0.16, 0.115, 0.2]), k: 0.14, skin }, { d: sd.ell([0, 0.052, 0.4], [0.092, 0.06, 0.06]), k: 0.07, skin }, { d: sd.mirror(sd.ball([0.15, -0.015, 0.09], 0.115)), k: 0.09, skin }, { d: sd.mirror(sd.ell([0.135, 0.235, 0.12], [0.1, 0.045, 0.09], 0.5)), k: 0.05, skin: { col: back, bone: HEAD } }];
  s.sdf(P, 0.052, [[-0.36, -0.22, -0.34], [0.36, 0.38, 0.54]]);
  s.ball([0, -0.06, 0.21], [0.112, 0.03, 0.17], { col: maw, shade: 0.8, bone: HEAD }, 8, 4); s.ball([0, -0.085, 0.19], [0.124, 0.055, 0.19], { col: pale, bone: JAW }, 10, 6); s.ball([0, -0.062, 0.2], [0.1, 0.036, 0.165], { col: maw, shade: 0.9, bone: JAW }, 8, 4); s.ball([0, -0.045, 0.2], [0.056, 0.026, 0.13], { col: tongue, bone: JAW }, 7, 4);
  for (const d of [1, -1]) {
    const e = onSkin(P, [0.9 * d, 0.3, 1.0], [0.02 * d, 0.075, 0.04]); s.lens([e.p[0] - e.n[0] * 0.012, e.p[1] - e.n[1] * 0.012, e.p[2] - e.n[2] * 0.012], [0.098, 0.112, 0.042], 0.66 * d, 0.16, { col: hex(H.eye), col2: body, pat: PAT.eye, a2: 0, gloss: 0.12 * d, bone: HEAD }, 16, 3);
    s.ball([0.05 * d, 0.094, 0.43], [0.017, 0.013, 0.014], { col: back, shade: 0.6, bone: HEAD }, -6, -3);
    const h = o.horns; horn(s, [[0.115 * d, 0.27, -0.06], [0.17 * d, 0.3 + 0.1 * h, -0.08 - 0.13 * h], [0.205 * d, 0.3 + 0.19 * h, -0.1 - 0.3 * h], [0.19 * d, 0.3 + 0.33 * h, -0.12 - 0.42 * h]], 0.05 + 0.014 * h, { col: (p) => mixc(SKY.boneDeep, ivory, ss(-0.05, -0.14, p.z)) }, HEAD, { n: 8, m: 7, pow: 0.62 }); if (o.old) horn(s, [[0.2 * d, 0.13, -0.12], [0.3 * d, 0.14, -0.26], [0.34 * d, 0.2, -0.42]], 0.045, { col: ivory }, HEAD, { n: 7, m: 5 });
    // ears: fans of the same skin as the wings
    const ear = (u: number, v: number): V3 => { const a = -0.25 + 1.15 * u, R = 0.05 + v * (0.3 - 0.07 * Math.abs(Math.sin(u * 6.283 + 0.4))); return [(0.185 + 0.62 * R) * d, 0.06 + Math.sin(a) * R * 1.05, 0.0 - Math.cos(a) * R * 0.8]; }, sk: Skin = { col: arm, col2: hem, pat: PAT.membrane, a2: 0.8, uv: (p) => [(p.u * 2) % 1.0001, p.v], bone: HEAD }; s.film(ear, 5, 3, sk, d < 0); s.film(ear, 5, 3, { ...sk, shade: 0.88 }, d > 0);
    horn(s, [[0.078 * d, -0.05, 0.36], [0.08 * d, -0.1, 0.362]], 0.017, { col: ivory }, HEAD, { n: 5, m: -2 }); if (o.old) for (const [y, z] of [[-0.12, 0.06], [-0.13, 0.17]]) horn(s, [[0.06 * d, y, z], [0.08 * d, y - 0.07, z - 0.04], [0.08 * d, y - 0.11, z - 0.1]], 0.026, { col: spine }, JAW, { n: 5, m: 3 });
  }
  horn(s, [[0, 0.1, 0.4], [0, 0.145 + 0.03 * o.horns, 0.415], [0, 0.17 + 0.05 * o.horns, 0.39]], 0.03, { col: ivory }, HEAD, { n: 6, m: 3 }); for (let i = 0; i < 2; i++) horn(s, [[0, 0.3 - i * 0.05, -0.05 - i * 0.12], [0, 0.4 - i * 0.05, -0.12 - i * 0.13], [0, 0.42 - i * 0.07, -0.19 - i * 0.13]], 0.038, { col: spine }, HEAD, { n: 5, m: 3, flat: 1.5 });
  const on = (p: V3): V3 => [Q[0] + p[0] * o.head, Q[1] + p[1] * o.head, Q[2] + p[2] * o.head]; for (let i = v0; i < s.count; i++) { const k = i * 3, p = on([s.pos[k], s.pos[k + 1], s.pos[k + 2]]); s.pos[k] = p[0]; s.pos[k + 1] = p[1]; s.pos[k + 2] = p[2]; }
  const hinge = on([0, -0.055, 0.02]), mouth = on([0, -0.045, 0.36]);
  // ---- wings: modelled flat and spread, as all wings are. At rest the pose stands them up behind the shoulders
  const k = o.wing, root: V3 = [0.15, 0.82, -0.02], W = wing({ root, elbow: [root[0] + 0.44 * k, 0.84, -0.14 * k], wrist: [root[0] + 0.86 * k, 0.84, 0.2 * k], tips: [[root[0] + 1.76 * k, 0.82, -0.2 * k], [root[0] + 1.46 * k, 0.8, -0.82 * k], [root[0] + 0.86 * k, 0.8, -1.02 * k]], heel: [root[0] + 0.38 * k, 0.8, -0.84 * k], hip: [0.1, 0.74, -0.44], bow: 0.15 }, WING);
  wingSkin(s, W, { r: [0.125, 0.078, 0.064, 0.034, 0.012], bone: { col: (p) => mixc(body, back, ss(0.5, 1.7, Math.abs(p.x))) }, skin: { col: arm, col2: hem, pat: PAT.membrane, a2: 0.9 }, body: CHEST, scallop: 0.2, sag: 0.13, nu: 5, nv: 5, claw: { col: ivory }, n: 7 });
  // ---- fire, kept behind the teeth until it is called
  const m0 = mouth, tongue_ = (x: number, h: number, w: number, bone: number, blow: number, sweep: [number, number]): Tongue => ({ at: [m0[0] + x, m0[1], m0[2]], h, w, bone: FIRE + bone, n: 7, m: 7, blow, sweep }), B: Tongue[] = [tongue_(0, 1.5, 0.3, 1, 0.16, [0.2, -1]), tongue_(0.07, 1.22, 0.25, 2, 0.42, [0.9, -0.5]), tongue_(-0.07, 1.06, 0.24, 3, 0.46, [-0.9, -0.3]), tongue_(0.03, 0.92, 0.22, 2, 0.5, [0.5, 1]), tongue_(-0.04, 0.8, 0.2, 3, 0.62, [-0.5, -1])]; blaze(s, B, { sweep: [0.1, -1] });
  return { mouth, k: o.head, model: {
    type: `drake-${name}` as EnemyId, bones: BONES, body: s.build(), top: 1.7, head: [HEAD, 0, 1.5, 0.3], foot: [0.6, 0.6], dieDur: 1, dust: '#c8b0ff', dust2: '#ff9f4a', half: 1,
    pose(r, v0) {
      const v = v0 as DrakeView, o = v.p, t = v.clock, sd = (o.seed ?? 0) * 1.7, F = clamp01(o.fly ?? 0), S = (1 - F) * (o.sleep ?? 0), A = (1 - F) * (1 - S), br = Math.sin(t * 1.9 + sd), cr = (o.crouch ?? 0) * (1 - F), ph = o.flap ?? 0, TAU = 6.28318, fire = clamp01(o.fire ?? 0), am = 1 - 0.5 * fire, beat = Math.cos(ph * TAU), late = Math.cos((ph - 0.1) * TAU), later = Math.cos((ph - 0.2) * TAU);
      r.root(0, v.x, v.y, v.z, v.yaw, 0, 0, v.scale);
      // level in the air, upright on its seat
      r.joint(BODY, 0, 0, 0.32, -0.06, (o.pitch ?? 0) + 0.62 * F + 0.2 * cr + 0.1 * S, 0, o.bank ?? 0, 0, -0.1 * cr - 0.05 * S - 0.1 * F * beat, 0, 1 + 0.02 * cr, 1 - 0.07 * cr + 0.01 * br * A, 1 + 0.02 * cr); r.joint(CHEST, BODY, 0, 0.55, 0.06, 0.42 * F + 0.012 * br * A + 0.2 * S, 0, 0, 0, 0, 0, 1 + 0.012 * br);
      const gl = A * (glance(t, 3.1, sd) * 0.8 + (o.look ?? 0)), lk = gl / 3; N.bend(r, (i) => [-0.3 * F + 0.02 * br * A + 0.08 * cr + 0.4 * S + (i === 0 ? -0.1 * A : 0.02 * A) + 0.03 * late * F, lk * 0.7, -lk * 0.25]);
      r.joint(HEAD, N.last, Q[0], Q[1], Q[2], A * (-0.1 + 0.1 * glance(t, 4.3, sd + 5)) - 0.16 * F - 1.1 * S + (o.nod ?? 0) - 0.05 * cr, lk * 0.9, A * 0.15 * glance(t, 5.7, sd + 9)); r.joint(JAW, HEAD, hinge[0], hinge[1], hinge[2], 0.05 + 0.6 * Math.max(o.jaw ?? 0, fire) + 0.05 * Math.max(0, br) * A, 0, 0);
      const wr = o.wrap ?? 0, side = sd % 2 < 1 ? 1 : -1; T.bend(r, (i, u) => { const w = Math.sin(t * 1.3 + sd - u * 2.4), air = -0.3 * (i === 0 ? 1.6 : 0.3) - 0.08 * Math.cos((ph - 0.2 - u * 0.3) * TAU); return [F * air + (1 - F) * (lerp(HANG[i], WRAP[i], wr) + 0.06 * w * u), (1 - F) * side * (lerp(HANG_Y[i], WRAP_Y[i], wr) + 0.08 * w * (0.4 + u)) + F * 0.12 * Math.sin(t * 3 - u * 2), 0]; });
      for (const d of [1, -1]) { const e = d > 0 ? 0 : 1; r.joint(FORE + e, CHEST, 0.19 * d, 0.64, 0.14, 0.78 * F - 0.1 * cr - 0.2 * S, 0, d * 0.12 * F, 0, 0, -0.03 * F); r.joint(HIND + e, BODY, 0.24 * d, 0.24, -0.16, 0.95 * F - 0.14 * cr - 0.1 * S, d * 0.05, 0, 0, 0.05 * cr, -0.06 * F); }
      // wings: `open` 0 = folded at the back, 1 = spread like on a coat of arms. Now and then it stretches
      const st = A * Math.pow(Math.max(0, Math.sin(t * 0.42 + sd * 1.7)), 10), open = clamp01(Math.max(o.open ?? 0.3, st) + 0.35 * cr) * (1 - 0.7 * S), sway = A * (0.05 * Math.sin(t * 1.1 + sd) + st * 0.1 * Math.sin(t * 7));
      for (const q of [1, -1]) {
        const e = q > 0 ? 0 : 1; r.joint(SIDE + e, CHEST, root[0] * q, root[1], root[2], 0, 0, q * lerp(lerp(lerp(-0.5, 0.58, open), -0.85, S), 0, F)); r.joint(W.arm(q), SIDE + e, root[0] * q, root[1], root[2], lerp(lerp(-1.18, -0.7, S) + sway, -1.02 - 0.16 * Math.sin(ph * TAU), F), q * lerp(lerp(1.0, 0.3, open) + sway, 0.02, F), q * lerp(0, 0.14 + 0.62 * beat * am, F));
        r.joint(W.fore(q), W.arm(q), (root[0] + 0.44 * k) * q, 0.84, -0.14 * k, 0, -q * lerp(lerp(1.05, 0.02, open) + sway, 0.05, F), q * lerp(lerp(0.1, 0.16, open), 0.34 * late * am, F));
        for (let i = 0; i < 3; i++) { const u = i / 2; r.joint(W.finger(q, i), W.fore(q), (root[0] + 0.86 * k) * q, 0.84, 0.2 * k, 0, q * lerp(lerp(lerp(2.0, 0.95, u), lerp(0.42, 0.1, u), open) - sway * 1.5, 0.05 + 0.16 * (1 - later) * (1 - u), F), q * lerp(0.1 * open, 0.3 * later, F)); }
      }
      if (fire > 0.02) { r.joint(FIRE, HEAD, mouth[0], mouth[1], mouth[2], 1.72, 0, 0, 0, 0, 0, 0.6 + 0.5 * fire, 0.25 + 0.95 * fire, 0.6 + 0.5 * fire); flicker(r, v, B, FIRE, { k: 1 }); } else for (let i = 0; i < 4; i++) r.hide(FIRE + i);
    },
  } };
}
/** the tail over the edge of the nest, or round the feet */
const HANG = [0.42, -0.1, -1.2, -0.3, 0.6], WRAP = [0.1, -0.05, -0.05, 0.0, 0.12], HANG_Y = [0.72, 0.5, 0.12, 0.0, -0.25], WRAP_Y = [1.0, 0.76, 0.7, 0.62, 0.5];
/** looks somewhere for a while, then somewhere else: a stepped wander with soft changes */
const glance = (t: number, every: number, seed: number): number => { const q = t / every + seed, i = Math.floor(q), h = (n: number): number => { const s = Math.sin(n * 127.1 + seed * 31.7) * 43758.5; return (s - Math.floor(s)) * 2 - 1; }; return lerp(h(i - 1), h(i), ease((q - i) * 6)); };

export interface DrakePose { t: number; dt?: number; seed?: number; /** 0 sits, 1 flies */ fly?: number; /** wing beats, counted */ flap?: number; /** sitting: how far the wings are open, 0..1 */ open?: number; /** where the head turns, radians, added to its own looking about */ look?: number; nod?: number; /** 0..1 */ jaw?: number; /** 0..1: fire out of its mouth, opens the jaw by itself */ fire?: number; /** units of the tower, from its seat */ x?: number; y?: number; z?: number; yaw?: number; pitch?: number; bank?: number; /** 0..1 asleep, head down: out of action */ sleep?: number; /** 0..1 gathers itself before it jumps */ crouch?: number; /** 0 = the tail hangs over the edge of the seat, 1 = it lies round the feet */ wrap?: number }
class DrakeView extends PestView { p: DrakePose = { t: 0 }; }
const FLAT = { ground: (): number => 0, time: 0 }, _o = new THREE.Vector3(), _u = new THREE.Vector3(), _z = new THREE.Vector3(), _i = new THREE.Matrix4();
/** one living dragon under one tower */
export class Drake {
  readonly crowd = new Crowd(new Bones(), 1); readonly view = new DrakeView(); /** where the fire comes out, and where it points, in the world */ readonly mouth = new THREE.Vector3(); readonly ahead = new THREE.Vector3(0, 0, 1); private kit: Kit;
  constructor(r: Rig, kind: KinName, private k: number) {
    this.kit = kit(kind); const v = this.view, g = this.crowd.group; v.model = this.kit.model; v.type = v.model.type; v.age = 9; r.root.add(g); g.matrixWorldNeedsUpdate = true;
    // freed with the tower. Everything uploads again by itself should somebody only have moved it to another parent
    r.root.addEventListener('removed', () => { const c = this.crowd; c.tex.dispose(); for (const b of c.batches.values()) b.play.geometry.dispose(); c.mats.body.dispose(); c.mats.depth.dispose(); });
  }
  pose(r: Rig, n: string, o: DrakePose): this {
    const v = this.view, J = r.d.joints.find((q) => q.name === n)!, A = r.d.anchors, moving = r.age < Math.max(BUILD_T, UPGRADE_T) + 0.1 || r.gone >= 0 || r.lean !== 0;
    // where the seat is: as it was built, or wherever the building and the folding have it at this moment
    if (moving) { _i.copy(r.root.matrixWorld).invert(); r.at(n + '0', _o).applyMatrix4(_i); r.at(n + 'u', _u).applyMatrix4(_i); r.at(n + 'z', _z).applyMatrix4(_i); } else { _o.copy(A[n + '0'].pos).applyMatrix4(J.rest); _u.copy(A[n + 'u'].pos).applyMatrix4(J.rest); _z.copy(A[n + 'z'].pos).applyMatrix4(J.rest); }
    const k = r.age <= 0 ? 0 : _u.distanceTo(_o), yaw = Math.atan2(_z.x - _o.x, _z.z - _o.z), c = Math.cos(yaw), s = Math.sin(yaw), x = o.x ?? 0, z = o.z ?? 0; this.crowd.group.visible = k > 0.03; v.scale = Math.max(1e-3, k * this.k); v.x = _o.x + (x * c + z * s); v.y = _o.y + (o.y ?? 0); v.z = _o.z + (-x * s + z * c); v.yaw = yaw + (o.yaw ?? 0);
    v.p = o; v.seed = ((o.seed ?? 0) * 0.37) % 1; v.clock = o.t; v.dt = o.dt ?? 0.016; v.sleep = (o.sleep ?? 0) > 0.6 ? 1 : 0; face(v, v.dt); v.fresh = false; if ((o.fire ?? 0) > 0.05) { v.blink = 0; v.pupil = 0.8; v.angry = 0.5; } else v.pupil = 1.12;
    this.crowd.begin(); this.crowd.add(v, FLAT); this.crowd.end(); const B = this.crowd.rig, m = this.kit.mouth; B.pt(HEAD, m[0], m[1], m[2]); this.mouth.set(B.px, B.py, B.pz).applyMatrix4(r.root.matrixWorld); B.dir(HEAD, 0, -0.15, 1); this.ahead.set(B.px, B.py, B.pz).normalize().transformDirection(r.root.matrixWorld); return this;
  }
}
const GRAIN = paint('#9a63e8', 0), seats = new WeakMap<JointDef, { kind: KinName; k: number }>();
/** In a builder: a seat for a dragon of that kind, `k` = its size. Also makes the anchor `<n>mouth` for a light. */
export function drake(b: Make, n: string, k: number, kind: KinName): void { b.part(n, [0, 0, 0], () => { b.anchor(n + '0', 0, 0, 0); b.anchor(n + 'u', 0, 1, 0); b.anchor(n + 'z', 0, 0, 1); b.anchor(n + 'mouth', 0, 1.3 * k, 0.9 * k); /* a grain of dust where its head is: the height of a tower is measured on its own solid */ b.ball(GRAIN, 0.004, 0, 1.55 * k, 0.2 * k, { seg: 4 }); seats.set(b.joints[b.anchors[n + '0'].joint], { kind, k }); kit(kind); }); }
/** the dragon on seat `n`; the first call brings it to life */
export function poseDrake(r: Rig, n: string, o: DrakePose): Drake { const D = (r.root.userData.drakes ??= {}) as Record<string, Drake>; let d = D[n]; if (!d) { const s = seats.get(r.d.joints.find((q) => q.name === n)!)!; d = D[n] = new Drake(r, s.kind, s.k); } return d.pose(r, n, o); }
