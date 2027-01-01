/**
 * GLO: Embla's dragon. The same blood as the wyvern (smooth painted hide, horns laid back in a V, ONE row of ivory plates with a gold edge, light under the skin), only young: a head too big for it, round eyes, short legs,
 * ears of wing skin that say what it thinks. It eats a light and keeps it: throat, belly, tail and the hems of wings and ears take the colour of `petEl`, so that everybody sees from above what it will breathe next.
 *
 *   const flock = new GloFlock(); scene.add(flock.group);                     // every player's dragon in ONE draw (and one more while somebody breathes)
 *   const glo = new Glo(seed);                                                // one per Embla: what the sim says in, what is seen out
 *   each frame: flock.begin(camera, heightInPixels); glo.step(dt, { petX, petZ, petDir, petS, petEl, perch, nest, … }); flock.put(glo); flock.end();
 *   glo.bite()  glo.pardon()  glo.yawn()                                      // events; everything else follows from petS
 *   glo.seat                                                                 // world: where she sits while petS is 5, written by put()
 *
 * For the great ability it does not become another dragon: the same mesh grows through its bones (head smaller, neck and tail longer, horns and wings out), from something for the shoulder to something to ride.
 */
import * as THREE from 'three';
import { clamp, clamp01, damp, lerp, smooth, wrapAngle } from '@/core/math';
import { patchMaterial, type Patch } from '@/render/patch';
import { belly, chain } from '../pests/chain';
import { Crowd } from '../pests/crowd';
import { backRow } from '../pests/dragon';
import { horn, SKY } from '../pests/kit';
import { Rig } from '../pests/rig';
import { DETAIL, far, hex, mixc, PAT, prof, Sculpt, ss, type BoneW, type Col, type Pt, type Skin, type V3 } from '../pests/sculpt';
import { EYES } from '../pests/shader';
import { PestView, type PestModel, type PoseEnv } from '../pests/types';
import { flap, wing, wingSkin } from '../pests/wings';

/** What it may have eaten (`petEl`): points, body, light and heart of the flame. 0 = its own warm breath */
export const ELEMENT = [
  { name: 'none', edge: '#d6244e', mid: '#ff7350', light: '#ffd28a', heart: '#fff6dc' }, { name: 'fire', edge: '#e8200f', mid: '#ff8a12', light: '#ffe45e', heart: '#fffbd1' },
  { name: 'frost', edge: '#2f55e6', mid: '#38bcff', light: '#a8f4ff', heart: '#ffffff' }, { name: 'storm', edge: '#7a3cf0', mid: '#ffc91f', light: '#fff28a', heart: '#ffffff' }, { name: 'wild', edge: '#128a4a', mid: '#5bdc3c', light: '#d4ff6e', heart: '#fbffe0' },
] as const;
export interface GloHide { /** dark below, light above */ lo: string; hi: string; /** belly and jaw */ cream: string; /** skin of wings and ears: at the arm, at the hem */ skin: string; hem: string; horn: string; iris: string }
/** her own colours, and those of the two other outfits */
export const HIDES = {
  coral: { lo: '#b02347', hi: '#fb6650', cream: '#ffe9c6', skin: '#8e1c52', hem: '#ffae45', horn: '#fff0d2', iris: '#ffb01f' },
  moss: { lo: '#1f6a4a', hi: '#5fa84a', cream: '#fff0c0', skin: '#1d5a5c', hem: '#e8d84a', horn: '#fff0d2', iris: '#ff8f2a' },
  night: { lo: '#231f5c', hi: '#4a3f9a', cream: '#d9d4ff', skin: '#3a1a6e', hem: '#ff7ab8', horn: '#e6e9ff', iris: '#ffd23f' },
} satisfies Record<string, GloHide>;
/** model units → figure units: as it sits on her shoulder, smaller than her head */ export const GLO = 0.41;
/** in the air nothing stands beside it: it may be as large as it must be to be seen */ export const ALOFT = 1.45;
/** how much larger it is when she rides it (its wings grow by another third): 4.6 units from tip to tip */ export const GROWN = 2.25;

// ------------------------------------------------------------------------------------------------ the sculpture
const BODY = 1, HIPS = 2, NECK = 3, HEAD = 5, JAW = 6, TAIL = 7, FORE = 11, HIND = 13, EAR = 15, HORN = 17, WROOT = 19, WING = 20;
const W = wing({ root: [0.135, 0.130, 0.085], elbow: [0.420, 0.205, -0.050], wrist: [0.740, 0.225, 0.170], tips: [[1.420, 0.160, -0.100], [1.180, 0.105, -0.640], [0.730, 0.060, -0.870]], heel: [0.390, 0.045, -0.660], hip: [0.080, 0.035, -0.320], bow: 0.13 }, WING);
const N = chain([[0, 0.040, 0.170], [0, 0.145, 0.290], [0, 0.245, 0.350], [0, 0.320, 0.380]], NECK, 2, BODY), T = chain([[0, -0.005, -0.270], [0, -0.020, -0.470], [0, -0.035, -0.690], [0, -0.005, -0.910], [0, 0.055, -1.110]], TAIL, 4, HIPS);
/** the joints of the neck */ const NJ = [N.path(0), N.path(0.5)];
/** where the head turns, where the jaw does, and where the breath leaves it */ const Q: V3 = [0, 0.320, 0.380], HS = 1.14, hp = (x: number, y: number, z: number): V3 => [Q[0] + x * HS, Q[1] + y * HS, Q[2] + z * HS], HINGE = hp(0, -0.030, 0.060), MOUTH = hp(0, -0.010, 0.430);
const tp = (t: number): V3 => [0, 0.012 * Math.sin(t * 3.1), lerp(0.300, -0.340, t)], tw = prof([[0, 0.080], [0.12, 0.165], [0.44, 0.236], [0.74, 0.204], [1, 0.100]]), ts = (t: number): V3 => [tw(t), tw(t) * 0.94, tw(t) * 1.06];
const nw = prof([[0, 0.172], [0.35, 0.134], [0.75, 0.112], [1, 0.116]]), ns = (t: number): [number, number] => [nw(t), nw(t) * 1.04], tq = prof([[0, 0.118], [0.35, 0.082], [0.75, 0.048], [1, 0.022]]), tsec = (t: number): [number, number] => [tq(t), tq(t) * 1.04];

export function gloModel(hide: GloHide = HIDES.coral): PestModel {
  const s = new Sculpt(), lo = hex(hide.lo), hi = hex(hide.hi), cream = hex(hide.cream), skin = hex(hide.skin), hem = hex(hide.hem), ivory = hex(hide.horn), line = mixc(cream, hi, 0.55), dark = mixc(lo, SKY.ink, 0.55), maw = hex('#5a1030'), light = hex('#ffb347');
  const coat = (y0: number, y1: number) => (p: Pt): Col => mixc(lo, hi, ss(y0, y1, p.y)), tb = (p: { z: number }): BoneW => [BODY, HIPS, ss(0.00, -0.26, p.z)];
  // ---- one pear of a body, a short neck, a tail: all of it with the light under the belly
  s.loft({ path: tp, sec: ts, n: 9, m: 7, ts: 'lin' }, { col: (p) => (p.v < 0.30 && p.y < 0.05 && Math.abs(p.x) < 0.10 ? cream : coat(-0.17, 0.09)(p)), bone: tb }); belly(s, tp, ts, { from: 0.02, to: 0.96, wide: (t) => 1.0 + 0.75 * ss(0.22, 0.02, t), bands: 5, col: cream, line, bone: (p) => tb(p), nv: 7, nu: 4 });
  s.loft({ path: N.path, sec: ns, n: 8, m: 5, ts: 'lin' }, { col: coat(0.0, 0.34), bone: N.bone }); belly(s, N.path, ns, { from: 0.04, to: 0.90, wide: 0.95, bands: 3, col: cream, line, bone: N.bone as never, nv: 4, nu: 4 });
  s.loft({ path: T.path, sec: tsec, n: 6, m: 8, ts: 'lin' }, { col: (p) => mixc(coat(-0.11, 0.05)(p), lo, ss(-0.75, -1.10, p.z) * 0.7), bone: T.bone }); belly(s, T.path, tsec, { from: 0.0, to: 0.72, wide: 0.9, bands: 6, col: cream, line, bone: T.bone as never, nv: 5, nu: 2 });
  { // the end of the tail is a leaf of light, lying flat: that is the side the player sees
    const e = T.path(0.965), leaf = (k: number) => (u: number, v: number): V3 => { const a = (u - 0.5) * 2, w = 0.150 * Math.sin(Math.PI * Math.pow(v, 0.62)) * (1 - 0.22 * v) + 0.014 * (1 - v); return [a * w, e[1] + k + 0.035 * v - 0.030 * Math.abs(a) * v, e[2] + 0.050 - 0.400 * (v * (1 - 0.10 * Math.abs(a)))]; }, sk: Skin = { col: skin, col2: light, pat: PAT.lit, a2: 0.24, uv: (p) => [0, (1 - Math.abs(p.u - 0.5) * 2) * ss(0, 0.2, p.v) * (1.1 - 0.5 * p.v)], bone: T.last };
    s.film(leaf(0.006), 4, 5, sk, true); s.film(leaf(-0.006), 4, 5, sk);
  }
  const plates = { col: ivory, rim: SKY.gold, under: mixc(dark, lo, 0.5), lift: 0.014 };
  backRow(s, N.path, ns, [[0.86, 0.150, 0.066], [0.52, 0.180, 0.084], [0.16, 0.200, 0.104]], { ...plates, bone: N.bone as never, back: -1 }); backRow(s, tp, ts, [[0.16, 0.220, 0.122], [0.40, 0.210, 0.116], [0.64, 0.190, 0.100]], { ...plates, bone: (p) => tb(p) }); backRow(s, T.path, tsec, [[0.04, 0.165, 0.076], [0.21, 0.145, 0.060], [0.37, 0.125, 0.046], [0.52, 0.105, 0.034]], { ...plates, bone: T.bone as never });

  // ---- the head: a round skull, a stop, a short blunt snout that turns up at the corners
  const v0 = s.count, H = HEAD, J = JAW, hg: V3 = [HINGE[0] - Q[0], HINGE[1] - Q[1], HINGE[2] - Q[2]], L0 = -0.190, L1 = 0.420, hc = (p: Pt): Col => mixc(mixc(lo, hi, ss(-0.07, 0.06, p.y)), cream, 0);
  const ax = prof([[0, 0.070], [0.34, 0.125], [0.58, 0.072], [0.80, 0.040], [1, 0.036]]), wd = prof([[0, 0.060], [0.12, 0.180], [0.36, 0.258], [0.48, 0.238], [0.62, 0.166], [0.76, 0.142], [0.90, 0.130], [0.97, 0.088], [1, 0.030]]), up = prof([[0, 0.060], [0.12, 0.165], [0.36, 0.228], [0.54, 0.182], [0.70, 0.104], [0.88, 0.086], [0.97, 0.056], [1, 0.018]]), dn = prof([[0, 0.050], [0.15, 0.110], [0.36, 0.140], [0.56, 0.096], [0.75, 0.060], [0.92, 0.050], [1, 0.014]]);
  s.loft({ path: (t) => [0, ax(t), lerp(L0, L1, t)], sec: (t) => [wd(t), up(t), dn(t)], n: 11, m: 10, ts: 'lin', e: 2.15, up: [0, 1, 0] }, { col: hc, bone: H });
  s.loft({ path: [[0, -0.022, 0.07], [0, -0.014, 0.22], [0, -0.010, 0.36]], sec: (t) => [prof([[0, 0.120], [0.6, 0.112], [1, 0.078]])(t), 0.010, 0.016], n: 6, m: 3, ts: 'lin', up: [0, 1, 0] }, { col: maw, shade: 0.85, bone: H });
  const jz = (t: number): number => lerp(0.060, 0.376, t), jw = prof([[0, 0.090], [0.25, 0.136], [0.60, 0.122], [0.90, 0.094], [1, 0.032]]), jy = (t: number): number => -0.014 - 0.026 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 0.004 * t;
  s.loft({ path: (t) => [0, jy(t), jz(t)], sec: (t) => [jw(t), 0.014, prof([[0, 0.040], [0.4, 0.058], [0.85, 0.042], [1, 0.014]])(t)], n: 8, m: 6, ts: 'lin', up: [0, 1, 0] }, { col: cream, bone: J });
  s.loft({ path: (t) => [0, jy(0.08 + t * 0.84) + 0.013, jz(0.08 + t * 0.84)], sec: (t) => [jw(0.08 + t * 0.84) * 0.80, 0.010, 0.004], n: 6, m: 3, ts: 'lin', up: [0, 1, 0] }, { col: maw, shade: 0.8, bone: J });
  s.loft({ path: [[0, -0.036, 0.07], [0, -0.030, 0.20], [0, -0.022, 0.335]], sec: (t) => { const q = prof([[0, 0.070], [0.6, 0.068], [1, 0.020]])(t); return [q, 0.018, 0.010]; }, n: 6, m: 4, ts: 'lin', up: [0, 1, 0] }, { col: hex('#ff6a7c'), bone: J });
  s.ball([0, -0.030, 0.085], [0.118, 0.050, 0.062], { col: light, col2: light, pat: PAT.lit, a2: 0.20, uv: (p) => [0, Math.max(0, (p.z - 0.07) / 0.062) * (1 - Math.abs(p.x) * 4)], bone: () => [H, J, 0.5] }, 8, 4);
  for (const d of [1, -1]) {
    const fold = (u: number, v: number): V3 => { const z = 0.050 + 0.230 * u * (1 - 0.25 * Math.sin(Math.PI * v)), x = Math.min(0.128, wd((z - L0) / (L1 - L0)) * 0.72) - 0.030 * Math.sin(Math.PI * v) * (1 - u); return [x * d, -0.016 - 0.030 * v, z]; }, fs: Skin = { col: maw, bone: (p) => [H, J, ss(0.1, 0.9, p.v)] }; s.film(fold, 3, 2, fs, d > 0); s.film(fold, 3, 2, { ...fs, shade: 0.7 }, d < 0);
    // the eyes are most of the face: round, wet, with a dark rim so that they stay eyes from far away
    s.lens([0.172 * d, 0.126, 0.152], [0.116, 0.126, 0.040], 0.86 * d, 0.12, { col: dark, bone: H }, 12, 1, 0.12 * d); s.lens([0.179 * d, 0.126, 0.159], [0.098, 0.110, 0.052], 0.86 * d, 0.12, { col: hex(hide.iris), col2: mixc(lo, hi, 0.55), pat: PAT.eye, gloss: 0.16 * d, bone: H }, 14, 2, 0.12 * d);
    // two pale spots for brows, and freckles of the same on the cheeks
    s.lens([0.118 * d, 0.262, 0.128], [0.044, 0.022, 0.014], 0.60 * d, 0.95, { col: cream, bone: H }, 7, 1, -0.28 * d); s.ball([0.052 * d, 0.090, 0.386], [0.019, 0.015, 0.020], { col: dark, bone: H }, -5, -3);
    horn(s, [[0.084 * d, -0.012, 0.335], [0.086 * d, -0.072, 0.338]], 0.019, { col: ivory }, H, { n: 4, m: -2, pow: 0.6 });
    horn(s, [[0.110 * d, 0.290, 0.000], [0.165 * d, 0.345, -0.085], [0.200 * d, 0.375, -0.190], [0.196 * d, 0.425, -0.285]], 0.054, { col: (p) => mixc(mixc(SKY.boneDeep, hi, 0.25), ivory, ss(0.31, 0.37, p.y)) }, HORN + (d > 0 ? 0 : 1), { n: 6, m: 6, pow: 0.62 });
    // ears: three rays and two sails of wing skin
    const ear = (u: number, v: number): V3 => { const a = 0.78 - 1.18 * u, R = 0.030 + v * 0.300 * (1 - 0.20 * Math.abs(Math.sin(u * 6.28318)) - 0.16 * u); return [(0.212 + Math.cos(a) * R * 0.80) * d, 0.062 + Math.sin(a) * R, -0.018 - Math.cos(a) * R * 0.62 + 0.030 * Math.sin(Math.PI * v)]; }, es: Skin = { col: skin, col2: hem, pat: PAT.membrane, a2: 0.75, uv: (p) => [(p.u * 2) % 1.0001, p.v], bone: EAR + (d > 0 ? 0 : 1) }; s.film(ear, 4, 3, es, d < 0); s.film(ear, 4, 3, { ...es, shade: 0.86 }, d > 0);
    if (!far()) for (const u of [0, 0.5, 1]) { const a = ear(u, 0), b = ear(u, 0.55), c = ear(u, 1.03); s.loft({ path: [a, b, c], sec: (t) => [0.017 - 0.011 * t, 0.017 - 0.011 * t], n: 4, m: -3, ts: 'lin' }, { col: lo, bone: EAR + (d > 0 ? 0 : 1) }); }
  }
  for (let i = v0; i < s.count; i++) { const q = i * 3, p = hp(s.pos[q], s.pos[q + 1], s.pos[q + 2]); s.pos[q] = p[0]; s.pos[q + 1] = p[1]; s.pos[q + 2] = p[2]; }

  // ---- legs and wings. Feet are soft, with three blunt little claws
  const foot = (x: number, y: number, z: number, k: number, bone: number, sole: Col): void => { s.ball([x, y, z], [k * 0.62, k * 0.48, k * 0.86], { col: sole, bone }, 6, 4); if (DETAIL.q > 0.9) for (const q of DETAIL.q > 1.3 ? [-1, 0, 1] : [-0.6, 0.6]) horn(s, [[x + q * k * 0.34, y - k * 0.10, z + k * (0.62 - 0.12 * Math.abs(q))], [x + q * k * 0.44, y - k * 0.14, z + k * (1.00 - 0.12 * Math.abs(q))], [x + q * k * 0.48, y - k * 0.34, z + k * (1.18 - 0.12 * Math.abs(q))]], k * 0.20, { col: ivory }, bone, { n: DETAIL.q > 1.3 ? -6 : -4, m: DETAIL.q > 1.3 ? -4 : -2, pow: 0.55 }); };
  for (const d of [1, -1]) {
    const F = FORE + (d > 0 ? 0 : 1), K = HIND + (d > 0 ? 0 : 1), sole = mixc(lo, hi, 0.45);
    s.limb([0.135 * d, -0.050, 0.165], [0.165 * d, -0.235, 0.190], 0.074, 0.050, { col: coat(-0.26, 0.02), bone: (p) => [BODY, F, ss(0.05, 0.35, p.v)] }, { n: 6, m: 4 }); foot(0.166 * d, -0.262, 0.215, 0.088, F, sole);
    s.limb([0.140 * d, -0.045, -0.195], [0.185 * d, -0.245, -0.170], 0.118, 0.056, { col: coat(-0.26, 0.02), bone: (p) => [HIPS, K, ss(0.0, 0.35, p.v)] }, { n: 7, m: 5, belly: 0.012 }); foot(0.190 * d, -0.275, -0.140, 0.100, K, sole);
  }
  wingSkin(s, W, { r: [0.066, 0.046, 0.038, 0.021, 0.007], bone: { col: (p) => mixc(hi, lo, ss(0.25, 1.1, Math.abs(p.x))) }, skin: { col: skin, col2: hem, pat: PAT.membrane, a2: 0.95 }, body: BODY, scallop: 0.17, sag: 0.10, nu: 3, nv: 3, claw: { col: ivory }, n: 4 });
  return { type: 'glo' as never, bones: WING + W.bones, body: s.build(), top: 1, head: [HEAD, 0, 0.75, 0.45], foot: [0.3, 0.5], dieDur: 1, dust: '#ffd28a', dust2: '#ff7350', half: 0.5, flying: true, pose: (r, v) => pose(r, v as GloView) };
}

// ------------------------------------------------------------------------------------------------ how it moves
/** What is asked of the body, all 0..1 unless it says otherwise */
export class GloView extends PestView {
  /** 0 sits … 1 flies */ fly = 0; /** lies on her head */ nap = 0; /** sits beside her hair: the wing on that side drawn in, the tail down the other way */ hug = 0; /** 0 on the shoulder … 1 carries her */ grow = 0; /** beats of the wings so far */ beat = 0; /** how deep the strokes are */ amp = 1;
  jaw = 0; /** neck out, chest up, wings held against the push */ breath = 0; /** filling its lungs first */ gasp = 0; /** wings back, claws first */ dive = 0; /** holding something in its hind claws */ grip = 0; /** the belly is full of light */ swell = 0; /** snaps: −1 drawn back … 1 struck */ snap = 0;
  /** head against the body, radians */ look = 0; nod = 0; tilt = 0; /** ears: −1 flat … 1 up */ ear = 0.3; /** tail */ wag = 0; /** nose up, radians */ climb = 0; /** the whole animal to its left (−) or right, radians */ lean = 0; /** filled by pose(): mouth and where it points, seat */ readonly muzzle = new THREE.Vector3(); readonly aim = new THREE.Vector3(); readonly saddle = new THREE.Vector3(); readonly claws = new THREE.Vector3();
}
function pose(r: Rig, v: GloView): void {
  const t = v.clock, sd = v.seed, f = v.fly, q = 1 - f, sc = v.nap, st = q * (1 - sc), g = v.grow, br = v.breath, di = v.dive, sn = v.snap, back = Math.max(0, -sn), hit = Math.max(0, sn), air = f * (1 - 0.55 * g), lift = W.lift(v.beat) * f, breathe = Math.sin(t * 2.3 + sd * 9), full = 1 + 0.02 * breathe * q + 0.30 * v.swell + 0.10 * v.gasp, hang = v.grip;
  // the body: a loaf when it sits, level in the air, upright when it holds itself against its own breath
  const pitch = st * -0.62 + sc * 0.16 + f * (lerp(-0.34, -0.06, v.run) + lerp(0, 0.10, g)) - v.climb - 0.30 * br * (1 - g) - 0.20 * v.gasp - 0.55 * di * (1 - g) - 0.16 * back + 0.20 * hit - 0.16 * hang, roll = v.roll * f + Math.sin(t * 1.3 + sd * 5) * 0.05 * air, yaw = Math.sin(t * 1.1 + sd * 3) * 0.05 * air;
  const y = st * 0.300 + sc * 0.150 + lift * lerp(0.085, 0.06, g) + Math.sin(t * 2.1 + sd * 9) * 0.03 * air, z = -0.12 * back * f + 0.24 * hit * f - 0.05 * br * f;
  r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.lean, v.scale); r.joint(BODY, 0, 0, 0, 0, pitch, yaw, roll, 0, y, z, lerp(full, 1, 0.3), full, 1);
  r.joint(HIPS, BODY, 0, 0.02, -0.10, 0.34 * st - 0.30 * sc + f * (0.10 + 0.14 * (1 - v.run) + 0.06 * lift) - 0.10 * br, 0.16 * sc + 0.10 * st * Math.sin(t * 0.7) - v.turn * 0.04, 0, 0, 0, -0.10 * g);
  // the neck takes up what the body does, so that the head stays where it looks
  const say = v.look, w = (1 - 0.7 * sc), n1 = -0.10 * st + 0.62 * sc + f * (0.16 + 0.10 * lift + 0.10 * g) + 0.34 * br - 0.34 * v.gasp - 0.40 * back + 0.50 * hit + 0.24 * di; // (grown: each joint moves out along the neck and the skin follows; on her shoulder it draws the neck in)
  const gx = g * 0.085, gz = g * 0.070; for (let i = 0; i < 2; i++) { const J = NJ[i]; r.joint(NECK + i, i ? NECK : BODY, J[0], J[1], J[2], (i ? n1 * 0.7 + 0.05 * breathe * q : n1) + (i ? 0.26 : 0.40) * g, say * 0.32 * w - 0.10 * sc * (1 - g) + Math.sin(t * 0.9 + i + sd) * 0.03, 0, 0, i ? gx - 0.030 * st : gx * 0.4 - 0.045 * st, i ? gz - 0.030 * st : gz * 0.5 - 0.060 * st); }
  const level = -pitch - n1 * 1.7 - 0.46 * g; r.joint(HEAD, NECK + 1, Q[0], Q[1], Q[2], level * lerp(1, 0.86, sc) + v.nod - v.climb * 0.5 - 0.42 * v.jaw * (1 - br) * (1 - 0.5 * hit), say * 0.42 * w - 0.06 * sc, v.tilt + 0.10 * sc - roll * 0.7, 0, gx * 1.2 - 0.030 * st, gz * 0.8 - 0.020 * st, lerp(1, 0.66, g)); const jaw = v.jaw * 0.66; r.joint(JAW, HEAD, HINGE[0], HINGE[1], HINGE[2], jaw, 0, 0);
  for (const d of [1, -1]) {
    const e = d > 0 ? 0 : 1, m = v.ear - (d < 0 ? 0.9 * st : 0) /* the one on the side of her hair lies back */, fl = Math.sin(t * 9 + sd * 3 + e) * 0.05 * f; r.joint(EAR + e, HEAD, Q[0] + 0.205 * HS * d, Q[1] + 0.062 * HS, Q[2] - 0.018 * HS, -0.10 * m, d * (0.25 * (1 - m) + 0.18 * v.run * f + 0.4 * br) + fl, d * (0.34 * m - 0.14 * v.run * f), 0, 0, 0, lerp(1, 1.25, g));
    r.joint(HORN + e, HEAD, Q[0] + 0.110 * HS * d, Q[1] + 0.285 * HS, Q[2], -0.20 * g, d * 0.12 * g, 0, 0, -0.02 * g, 0, lerp(1, 1.55, g), lerp(1, 1.7, g), lerp(1, 2.1, g));
  }
  // the tail says the rest
  const k = lerp(1, 1.5, v.wag); T.bend(r, (_i, u) => { const a = t * lerp(1.7, 3.0, v.wag) - u * 1.7 + sd * 6.28; return [st * lerp(-0.62, 0.52, u) * (1 - 0.3 * u) - sc * (0.10 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1))) + f * (-W.lift(v.beat - 0.10 - u * 0.2) * 0.10 - 0.04 + 0.16 * br - 0.20 * di + 0.1 * hang), Math.sin(a) * (0.08 + 0.13 * u) * k * (1 - 0.6 * sc) - 0.72 * (1 - 0.8 * u) * sc - v.turn * 0.07 * f + st * 0.10 - v.hug * 0.19, 0]; });
  if (g > 0.001) for (let i = 1; i < 4; i++) shift(r, TAIL + i, TAIL + i - 1, 0, 0, -0.07 * g);
  for (const d of [1, -1]) {
    const e = d > 0 ? 0 : 1, kick = Math.sin(t * 5.3 + d) * 0.06 * air, big = lerp(1, 1.12, g);
    r.joint(FORE + e, BODY, 0.135 * d, -0.050, 0.165, 0.52 * st - 1.15 * sc + f * (1.00 + 0.20 * v.run) - 0.5 * br * (1 - g) - 0.7 * back - 0.9 * hit + kick, 0, d * (0.10 * f + 0.10 * br + 0.55 * sc), 0, -0.055 * st, 0, big); r.joint(HIND + e, HIPS, 0.140 * d, -0.045, -0.195, -0.98 * st - 0.5 * sc + f * (0.95 + 0.25 * v.run) * (1 - hang) - 1.25 * di + 0.10 * hang - kick, d * 0.25 * st, d * (0.16 * st + 0.12 * hang + 0.85 * sc), 0, 0, 0, big);
  }
  const wg = lerp(1, 1.36, g); r.joint(WROOT, BODY, 0, 0.120, 0.060, 0, 0, 0, 0, 0.01 * g, 0, wg);
  sail(r, v.beat, { amp: f * (0.80 - 0.16 * v.run + 0.14 * hang) * v.amp * (1 - 0.72 * br) * (1 - 0.8 * di), rise: 0.30 + 0.30 * br + 0.66 * di, fold: 0.60 * (1 - br), twist: 0.40, lag: 0.085, sweep: 0.9 * di + 0.1 * v.run, tilt: -clamp(v.turn, -2, 2) * 0.06, shut: clamp01(q - 0.06 * breathe * st) }, v.hug);
  r.pt(HEAD, MOUTH[0], MOUTH[1], MOUTH[2]); v.muzzle.set(r.px, r.py, r.pz); r.dir(HEAD, 0, 0, 1); v.aim.set(r.px, r.py, r.pz).normalize(); r.pt(BODY, 0, 0.215, -0.050); v.saddle.set(r.px, r.py, r.pz); r.pt(HIPS, 0, -0.34, -0.10); v.claws.set(r.px, r.py, r.pz);
}
// the stroke is the kit's; folded, a wing stands against the flank: upper arm back and up, forearm forward to a high wrist, fingers swept back from it
const FOLDED = [1, -1].map((q) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.72, q * 1.36, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q * -0.92)), 'YXZ'); return [e.x, e.y, e.z] as V3; }), FINGER = [1.80, 1.24, 0.90];
function sail(r: Rig, ph: number, o: Parameters<typeof flap>[4], hug: number): void {
  const sh = o.shut ?? 0; flap(r, W, WROOT, ph, { ...o, shut: 0 }); if (sh < 0.01) return; const k = sh * sh * (3 - 2 * sh), d = W.d, A = W.arm(1), M = r.M, keep = SAVE; // blend between two finished poses, bone by bone: what is halfway between them is a wing being shaken out
  const n = W.bones * 12, o0 = r.o + A * 12; if (k < 0.99) for (let i = 0; i < n; i++) keep[i] = M[o0 + i];
  for (const q of [1, -1]) { const F = FOLDED[q > 0 ? 0 : 1]; r.joint(W.arm(q), WROOT, d.root[0] * q, d.root[1], d.root[2], F[0], F[1], F[2], q < 0 ? 0.03 * hug : 0, 0, 0, q < 0 ? 1 - 0.40 * hug : 1); r.joint(W.fore(q), W.arm(q), d.elbow[0] * q, d.elbow[1], d.elbow[2], 0, q * -1.02, 0); for (let i = 0; i < 3; i++) r.joint(W.finger(q, i), W.fore(q), d.wrist[0] * q, d.wrist[1], d.wrist[2], 0, q * FINGER[i], 0); }
  if (k < 0.99) for (let i = 0; i < n; i++) M[o0 + i] = keep[i] + (M[o0 + i] - keep[i]) * k;
}
const SAVE = new Float64Array(W.bones * 12);
/** moves a bone that has already been written: (x, y, z) in the rest space of its parent */
function shift(r: Rig, i: number, parent: number, x: number, y: number, z: number): void { r.dir(parent, x, y, z); const M = r.M, o = r.o + i * 12; M[o + 3] += r.px; M[o + 7] += r.py; M[o + 11] += r.pz; }

// ------------------------------------------------------------------------------------------------ what it breathes
const TONGUES = 22, h1 = (n: number): number => { const x = Math.sin(n * 91.7) * 4375.85; return x - Math.floor(x); }, LEAF = prof([[0, 0.25], [0.12, 0.72], [0.32, 1], [0.52, 0.80], [0.74, 0.40], [0.90, 0.13], [1, 0]]);
/** One length of fire along +z, from the mouth (0) to where it is spent (1): a white core and tongues that run out along it, each its own drawing twelve times a second. Scaled by whoever breathes. */
function breathModel(): PestModel {
  const s = new Sculpt(), c: Skin = { col: hex('#ff8a12'), col2: hex('#ef2414'), pat: PAT.flame };
  s.loft({ path: (t) => [0, 0, 0.90 * t], sec: (t) => { const k = prof([[0, 0.010], [0.25, 0.042], [0.60, 0.096], [0.82, 0.090], [0.94, 0.050], [1, 0]])(t); return [k, k * 0.75]; }, n: 7, m: 9, ts: 'lin' }, { ...c, uv: (p) => [p.u, p.v * 0.46 - 0.10], bone: 1 });
  for (let i = 0; i < TONGUES; i++) { const a = i / (TONGUES - 1), l = 0.20 + 0.22 * a, w = 0.022 + 0.056 * a; s.loft({ path: (t) => [0, w * (0.5 * t * t + 0.35 * Math.sin(t * 3.1)), l * t], sec: (t) => [w * LEAF(t), w * LEAF(t) * 0.66], n: 6, m: 6, ts: 'lin', up: [0, 1, 0] }, { ...c, uv: (p) => [p.u, 0.16 + 0.26 * a + p.v * (0.86 - 0.14 * a)], bone: 2 + i }); }
  return {
    type: 'glo-breath' as never, bones: 2 + TONGUES, body: s.build(), top: 1, head: [0, 0, 0, 0], foot: [0, 0], dieDur: 1, dust: '#fff', dust2: '#fff', half: 0.5, flying: true,
    pose(r, v) { // scale = length, sleep = how much of it there is yet, poison is not used
      const b = v as BreathView, k = Math.floor(b.clock * 12), on = b.on; r.root(0, b.x, b.y, b.z, b.yaw, b.pitch, 0, b.scale); r.joint(1, 0, 0, 0, 0, 0, 0, (h1(k) - 0.5) * 2, 0, 0, 0, (0.90 + 0.25 * h1(k + 3)) * lerp(0.22, 1, on), (0.90 + 0.25 * h1(k + 5)) * lerp(0.22, 1, on), on * (0.94 + 0.10 * h1(k + 9)));
      for (let i = 0; i < TONGUES; i++) { const a = i / (TONGUES - 1), life = (b.clock * (1.9 + 0.5 * h1(i)) + h1(i + 20)) % 1, n = Math.floor(b.clock * (1.9 + 0.5 * h1(i)) + h1(i + 20)), turn = i * 2.39996 + h1(n + i * 3.3) * 1.6, z = (0.03 + 0.56 * a + 0.20 * life) * on, out = 0.012 + z * (0.17 + 0.07 * h1(n + i)), e = Math.pow(Math.sin(Math.PI * clamp01(0.10 + life * 0.90)), 0.7) * smooth(0, 0.3, on * 1.3 - a), lean = 0.20 + 0.16 * h1(k + i * 1.7); r.joint(2 + i, 0, 0, 0, 0, -lean * Math.cos(turn), lean * Math.sin(turn), turn, Math.sin(turn) * out * 1.25, Math.cos(turn) * out * 0.9, z, e * 1.1, e * 1.1, e * (0.8 + 0.5 * life)); }
    },
  };
}
class BreathView extends PestView { on = 0 }
/** What it swallows: three arms of light that wind down into its mouth (at the origin, from +z 1) */
function swirlModel(): PestModel {
  const s = new Sculpt(), c: Skin = { col: hex('#ff8a12'), col2: hex('#ef2414'), pat: PAT.flame };
  for (let i = 0; i < 4; i++) { const a0 = i * 1.5708, l = i % 2 ? 1 : 0.78; s.loft({ path: (t) => { const q = Math.pow(t, 1.25) * l, R = 0.02 + 0.30 * Math.pow(t, 1.1), a = a0 + 3.9 * t; return [Math.cos(a) * R, Math.sin(a) * R * 0.9, q]; }, sec: (t) => { const k = 0.010 + 0.034 * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - 0.3 * t) - 0.010 * t; return [Math.max(0, k), Math.max(0, k * 0.5)]; }, n: 5, m: 12, ts: 'lin' }, { ...c, uv: (p) => [p.u, 0.16 + p.v * 0.84], bone: 1 }); }
  return { type: 'glo-swirl' as never, bones: 2, body: s.build(), top: 1, head: [0, 0, 0, 0], foot: [0, 0], dieDur: 1, dust: '#fff', dust2: '#fff', half: 0.5, flying: true, pose(r, v) { const b = v as BreathView, k = Math.floor(b.clock * 16) / 16; r.root(0, b.x, b.y, b.z, b.yaw, b.pitch, 0, b.scale); r.joint(1, 0, 0, 0, 0, 0, 0, k * 15, 0, 0, 0, b.on, b.on, 0.25 + 0.75 * b.on); } };
}

// ------------------------------------------------------------------------------------------------ all of them together
const rgb = (h: string): string => { const c = hex(h); return `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`; };
/** the colour of what it ate, per dragon: S1.z of the crowd texture carries petEl */
const gloPatch: Patch = {
  key: 'glo-3',
  fragPars: /* glsl */`void gloHue(float el, out vec3 a, out vec3 b, out vec3 c, out vec3 d){ int e = int(el + 0.5); ${ELEMENT.map((k, i) => `${i ? 'else ' : ''}${i < ELEMENT.length - 1 ? `if (e == ${i}) ` : ''}{ a = ${rgb(k.edge)}; b = ${rgb(k.mid)}; c = ${rgb(k.light)}; d = ${rgb(k.heart)}; }`).join(' ')} }`,
  fragColor: /* glsl */`
    int gp = int(vPuv.z + 0.5); vec3 ga, gb, gc, gd; gloHue(vS1.z, ga, gb, gc, gd); vec3 gbase = vCol.rgb * vCol.rgb; float gon = step(0.5, vS1.z);
    if (gp == ${PAT.flame}) { float s = floor(vS3.x * 12.0), nv = abs(dot(normalize(vWNrm), normalize(vWPos - cameraPosition))), n = vPuv.y * 0.92 + 0.34 * (1.0 - nv) + 0.045 * sin(vPuv.x * 12.566 + s * 2.3 + vPuv.y * 9.0), w = fwidth(n) * 1.2 + 1e-3; vec3 c = mix(ga, gb, cv(n - 0.86, w)); c = mix(c, gc, cv(n - 0.60, w)); c = mix(c, gd, cv(n - 0.34, w)); diffuseColor.rgb = c; peEm = c * (0.50 + 0.40 * uNight); gInk = 0.35; gRim = 0.0; }
    else if (gp == ${PAT.stripe}) { vec3 lum = mix(gb, gc, 0.45), ln = vCol2.rgb * vCol2.rgb; peEm = vec3(0.0); diffuseColor.rgb = drawPattern(gp, mix(gbase, lum, 0.88 * gon), mix(ln, gb * 0.75, gon), vCol2.a, vPuv.xy); peEm += diffuseColor.rgb * ((0.34 + 0.06 * sin(vS3.x * 2.2)) * gon + 0.7 * vS2.w + 0.25 * uNight); }
    else if (gp == ${PAT.lit}) { peEm = vec3(0.0); diffuseColor.rgb = drawPattern(gp, gbase, mix(gb, gc, 0.35), vCol2.a + 0.10 * (1.0 - gon), vPuv.xy); }
    else if (gp == ${PAT.membrane}) { vec3 hem = vCol2.rgb * vCol2.rgb; peEm = vec3(0.0); diffuseColor.rgb = drawPattern(gp, mix(gbase, ga * 0.45, 0.55 * gon), mix(hem, mix(gb, gc, 0.25), 0.92 * gon), vCol2.a, vPuv.xy) * mix(0.84, 1.0, step(0.95, vCol.a)); peEm += diffuseColor.rgb * (0.12 * gon + 0.5 * vS2.w); }
  `,
};
const ENV: PoseEnv = { ground: () => 0, time: 0 };
const made = new Map<string, PestModel>();
const model = (k: string, q: number, f: () => PestModel): PestModel => { let m = made.get(k + q); if (!m) { DETAIL.q = q; DETAIL.crowd = q < 0.7; DETAIL.tuft = Math.min(1, q); try { m = f(); } finally { DETAIL.q = DETAIL.tuft = 1; DETAIL.crowd = false; } made.set(k + q, m); } return m; };
/** Draws every Glo there is. `coarse` = for the crowds of Night Horde. */
export class GloFlock {
  private readonly crowd: Crowd; readonly group: THREE.Group; private readonly play: PestModel; private readonly breath: PestModel; private readonly swirl: PestModel; private readonly bv: BreathView[] = []; private nb = 0;
  constructor(o: { hide?: keyof typeof HIDES; coarse?: boolean } = {}) {
    const hide = o.hide ?? 'coral', q = o.coarse ? 0.5 : 1; this.crowd = new Crowd(new Rig(), 4); this.group = this.crowd.group; this.group.name = 'glo'; this.play = model('glo ' + hide, q, () => gloModel(HIDES[hide])); this.breath = model('breath', q, breathModel); this.swirl = model('swirl', q, swirlModel);
    const fine = (t: string): PestModel => (t === 'glo' ? model('glo ' + hide, 1.8, () => gloModel(HIDES[hide])) : t === 'glo-breath' ? model('breath', 1.8, breathModel) : model('swirl', 1.8, swirlModel)); if (!o.coarse) this.crowd.fine = fine as never;
    const b = this.crowd.mats.body; patchMaterial(b, ...(b.userData.patches as Patch[]), gloPatch); for (const m of [this.play, this.breath, this.swirl]) this.crowd.ensure(m); for (const k of ['glo-breath', 'glo-swirl']) this.crowd.batches.get(k as never)!.play.castShadow = false;
  }
  /** triangles of the sculpture from the play camera, and up close */ get tris(): [number, number] { return [this.play.body.index!.count / 3, model('glo coral', 1.8, () => gloModel()).body.index!.count / 3]; }
  begin(cam?: THREE.PerspectiveCamera, height = 720): void { this.nb = 0; if (cam) { this.crowd.eye.setFromMatrixPosition(cam.matrixWorld); this.crowd.px = height / (2 * Math.tan((cam.fov * Math.PI) / 360)); } this.crowd.begin(); }
  put(g: Glo): void {
    const v = g.view; v.model = this.play; this.crowd.add(v, ENV); g.seat.copy(v.saddle); g.mouth.copy(v.muzzle);
    for (const [on, m] of [[g.flame, this.breath], [g.swirl, this.swirl]] as const) if (on > 0.01) { const b = (this.bv[this.nb] ??= new BreathView()); this.nb++; b.model = m; b.clock = v.clock; b.seed = v.seed; b.phase = v.phase; b.on = on; b.x = v.muzzle.x; b.y = v.muzzle.y; b.z = v.muzzle.z; b.yaw = m === this.breath ? g.flameYaw : g.swirlYaw; b.pitch = m === this.breath ? g.flamePitch : g.swirlPitch; b.scale = m === this.breath ? g.reach : g.swirlLen; this.crowd.add(b, ENV); const q = this.crowd.batches.get(m.type); if (q?.fine) q.fine.castShadow = false; }
  }
  end(): void { this.crowd.end(); }
  dispose(): void { this.crowd.dispose(); }
}

// ------------------------------------------------------------------------------------------------ one of them
export interface Spot { x: number; y: number; z: number; yaw: number }
export interface GloInput {
  /** as the sim has them, between two ticks */ petX: number; petZ: number; petDir: number; /** 0 at home · 1 attacks · 2 carries · 3 breathes (or waits for the word) · 4 swallows · 5 is ridden */ petS: number; petEl: number;
  /** world: the pad on her shoulder and the top of her head, `yaw` = the way she faces */ perch: Spot; nest: Spot; /** world units per figure unit (HERO_SCALE) */ size: number; /** how long she has stood still, seconds: after a while it lies down on her head */ still: number; /** how much she runs, 0..1 */ moving: number;
  ground(x: number, z: number): number; /** it has the word: seconds into the breath (0 … 0.8), or −1 */ breathT: number; /** half angle of the sweep and its length */ breathHalf?: number; breathLen?: number; /** where what it swallows comes from */ from?: { x: number; y: number; z: number } | null;
}
/** seconds: swallow, breath, and how long it takes to grow */ export const TIMES = { swallow: 0.75, breath: 0.8, grow: 0.5, dive: 0.18 } as const;
/** how high it hangs while it bites, while it carries, while she rides */ export const ALT = { bite: 1.15, carry: 1.45, ride: 1.95 } as const;
export class Glo {
  readonly view = new GloView(); /** world, after put(): where she sits; the mouth */ readonly seat = new THREE.Vector3(); readonly mouth = new THREE.Vector3();
  flame = 0; flameYaw = 0; flamePitch = 0; reach = 6.5; swirl = 0; swirlYaw = 0; swirlPitch = 0; swirlLen = 1.6;
  /** 1 at home … 0 out */ home = 1; private s = 0; /** seconds in this state */ sT = 9; private biteT = 9; private burpT = 9; private yawnT = 9; private idle = 0; private lx = 0; private lz = 0; private alt = 1; private live = false;
  constructor(seed = 0.37) { const v = this.view; v.seed = seed; v.age = 9; v.eyes = EYES.open; v.clock = seed * 40; }
  bite(): void { this.biteT = 0; } /** a burp, and it knows */ pardon(): void { this.burpT = 0; } yawn(): void { this.yawnT = 0; }
  get growing(): number { return this.view.grow; }
  step(dt: number, i: GloInput): void {
    const v = this.view; dt = Math.min(0.05, Math.max(1e-5, dt)); v.dt = dt; v.clock += dt; if (i.petS !== this.s) { this.s = i.petS; this.sT = 0; } else this.sT += dt; this.biteT += dt; this.burpT += dt; this.yawnT += dt; v.phase = i.petEl; const S = this.s, t = this.sT, K = i.size * GLO;
    // ---- where it is: on her, or where the sim has it; between the two it hops
    const atHome = S === 0 || S === 4, wasHome = this.home; this.home = this.live ? damp(this.home, atHome ? 1 : 0, atHome ? 7 : 16, dt) : atHome ? 1 : 0; const h = this.home * this.home * (3 - 2 * this.home), lie = atHome && i.still > 4 && S !== 4 && this.burpT > 1.5 ? 1 : 0; v.nap = damp(v.nap, lie, 5, dt); const sc = v.nap; v.hug = h * (1 - sc);
    const gr = S === 5 ? smooth(0, TIMES.grow, t) : 0; v.grow = S === 5 ? gr + 0.10 * Math.sin(clamp01((t - TIMES.grow * 0.7) / 0.35) * Math.PI) : damp(v.grow, 0, 9, dt); const G = v.grow, ground = i.ground(i.petX, i.petZ), A = S === 5 ? ALT.ride : S === 2 ? lerp(0.55, ALT.carry, smooth(0.10, 0.45, t)) : S === 1 ? ALT.bite : ALT.bite + 0.15; this.alt = damp(this.alt, A, 10, dt);
    const px = lerp(i.perch.x, i.nest.x, sc), py = lerp(i.perch.y, i.nest.y, sc) + Math.sin(sc * Math.PI) * 0.16 * i.size, pz = lerp(i.perch.z, i.nest.z, sc), fx = i.petX, fy = ground + this.alt, fz = i.petZ; v.x = lerp(fx, px, h); v.y = lerp(fy, py, h) + Math.sin(h * Math.PI) * 0.35; v.z = lerp(fz, pz, h);
    const homeYaw = lerp(i.perch.yaw + 0.42, i.nest.yaw + 0.16, sc), yaw = i.petDir + wrapAngle(homeYaw - i.petDir) * h, turn = this.live ? clamp(wrapAngle(yaw - v.yaw) / dt, -9, 9) : 0; v.yaw = yaw; v.turn = damp(v.turn, turn, 9, dt) * (1 - h); v.roll = damp(v.roll, -clamp(v.turn, -4, 4) * 0.16, 9, dt); const sp = this.live ? Math.hypot(v.x - this.lx, v.z - this.lz) / dt : 0; this.lx = v.x; this.lz = v.z; v.run = damp(v.run, S === 0 ? 0 : clamp01(sp / 9), 9, dt);
    v.fly = damp(v.fly, S === 5 || !atHome || h < 0.90 ? 1 : 0, atHome ? 14 : 30, dt); if (!this.live) v.fly = atHome ? 0 : 1; v.beat += dt * lerp(lerp(3.2, 2.5, v.run), 1.15, clamp01(G)) * (1 + 0.5 * v.grip * (1 - G)) * (1 + 0.8 * Math.max(0, wasHome - this.home) * 20 * dt); v.scale = K * lerp(1, ALOFT, v.fly) * lerp(1, GROWN, G); v.amp = 1; v.lean = -0.20 * h * (1 - sc);
    // ---- what it does
    const near = (a: number, b: number): number => 1 - clamp01(Math.abs(t - a) / b); v.dive = damp(v.dive, S === 2 && t < TIMES.dive ? 1 : 0, 40, dt); v.grip = damp(v.grip, S === 2 && t > TIMES.dive * 0.7 ? 1 : 0, 26, dt); v.climb = damp(v.climb, S === 2 ? 0.28 * near(0.32, 0.22) : 0, 20, dt);
    const B = this.biteT; v.snap = B < 0.34 ? (B < 0.09 ? -smooth(0, 0.07, B) : B < 0.15 ? lerp(-1, 1, (B - 0.09) / 0.06) : 1 - smooth(0.17, 0.34, B)) : 0;
    const b = i.breathT, L = i.breathLen ?? 6.5, half = i.breathHalf ?? 0.65, dur = TIMES.breath, blow = b >= 0 ? smooth(0, 0.09, b) * (1 - smooth(dur - 0.10, dur + 0.02, b)) : 0; v.gasp = damp(v.gasp, S === 3 && b < 0 ? 1 : 0, 14, dt); v.breath = damp(v.breath, S === 3 && b >= 0 ? 1 : S === 5 && b >= 0 ? 0.7 : 0, 30, dt);
    const sweep = b >= 0 ? half * lerp(-0.72, 0.72, smooth(0.04, dur - 0.04, b)) : 0; this.flame = blow; this.reach = L; if (b >= 0) { v.look = sweep * (S === 5 ? 0.6 : 0.95); this.flameYaw = i.petDir + sweep; this.flamePitch = Math.atan2(Math.max(0.2, v.muzzle.y - ground - 0.35), L * 0.80); }
    // the light goes down: mouth wide, a gulp, the belly round and bright, and out through the ears
    const w = S === 4 ? t : 9; this.swirl = w < 0.42 ? smooth(0, 0.10, w) * (1 - smooth(0.28, 0.42, w)) : 0; v.swell = w < 2 ? smooth(0.34, 0.46, w) * (1 - smooth(0.62, 0.95, w)) : 0; if (this.swirl > 0 && i.from) { const dx = i.from.x - v.muzzle.x, dy = i.from.y - v.muzzle.y, dz = i.from.z - v.muzzle.z, l = Math.hypot(dx, dz); this.swirlYaw = Math.atan2(dx, dz); this.swirlPitch = -Math.atan2(dy, l); this.swirlLen = Math.hypot(l, dy); } else if (this.swirl > 0) { this.swirlYaw = v.yaw; this.swirlPitch = -0.25; this.swirlLen = 1.7; }
    const u = this.burpT, y = this.yawnT, burp = u < 0.5 ? smooth(0, 0.05, u) * (1 - smooth(0.20, 0.42, u)) : 0, yawn = y < 1.5 ? smooth(0, 0.45, y) * (1 - smooth(0.95, 1.35, y)) : 0, gulp = w < 0.36 ? smooth(0, 0.07, w) : 0, bitten = B < 0.34 ? (B < 0.12 ? smooth(0, 0.07, B) : 1 - smooth(0.12, 0.15, B)) : 0;
    v.jaw = Math.max(0.03 * v.fly, 0.80 * burp, yawn, 0.95 * gulp, 0.9 * bitten, blow * (0.72 + 0.05 * Math.sin(v.clock * 40)), 0.10 * v.gasp, S === 5 && t < 1.0 ? smooth(0.25, 0.4, t) * (1 - smooth(0.75, 0.95, t)) : 0); if (burp > 0.05) { this.flame = 0.16 * burp; this.flameYaw = v.yaw; this.flamePitch = -0.35; this.reach = 1.5; }
    v.glow = Math.max(blow, 0.8 * v.gasp, 1.2 * v.swell, 0.5 * burp, S === 5 ? near(0.25, 0.25) : 0); v.hit = S === 5 && t < 0.10 ? 1 : 0;
    // ---- and what it thinks. At home it looks the other way than she does
    this.idle += dt; const q = this.idle, glance = Math.sin(Math.floor(q * 0.55) * 2.4) * 0.55, calm = h * (1 - clamp01(v.swell + gulp + burp)); if (b < 0) v.look = damp(v.look, calm * (0.35 + glance) + (1 - h) * clamp(v.turn * 0.10, -0.4, 0.4), 7, dt); v.nod = damp(v.nod, calm * (0.05 + 0.12 * Math.sin(Math.floor(q * 0.37) * 1.7)) - 0.55 * yawn - 0.35 * gulp - 0.25 * burp + (S === 2 ? 0.25 * v.grip : 0) + 0.20 * v.gasp - 0.20 * v.swell, 14, dt); v.tilt = damp(v.tilt, calm * 0.22 * Math.sin(Math.floor(q * 0.55 + 0.3) * 1.9), 7, dt);
    v.ear = damp(v.ear, burp > 0.1 || u < 1.4 ? -0.5 : S === 1 || S === 5 ? 0.9 : S === 3 ? -0.2 : sc > 0.5 ? -0.9 : 0.45 + 0.35 * glance, 12, dt); v.wag = damp(v.wag, S === 4 || (S === 0 && u < 2) ? 1 : 0.15, 6, dt);
    const bl = (q * 0.31 + v.seed) % 1, shut = yawn > 0.35 || (sc > 0.8 && y > 1.5); v.eyes = shut ? EYES.asleep : v.swell > 0.3 || (S === 0 && t < 0.5 && w > 2 && v.wag > 0.6) ? EYES.star : burp > 0.5 ? EYES.hurt : EYES.open; v.blink = bl < 0.03 ? Math.sin((bl / 0.03) * Math.PI) : 0; v.angry = damp(v.angry, S === 1 || S === 3 || S === 5 ? 0.55 : 0, 12, dt); v.pupil = damp(v.pupil, S === 1 ? 0.8 : gulp > 0.2 ? 1.35 : 1.15, 12, dt); v.lookX = damp(v.lookX, clamp(v.look * 0.8 + 0.3 * Math.sin(Math.floor(q * 0.9) * 2.1), -0.8, 0.8), 14, dt); v.lookY = damp(v.lookY, S === 0 ? 0.15 * Math.sin(Math.floor(q * 0.7) * 1.3) : -0.1, 14, dt);
    this.live = true;
  }
}
