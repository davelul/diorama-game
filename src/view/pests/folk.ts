/**
 * Monsters on two legs: one skeleton, one way of moving with a handful of knobs for character, and a wardrobe. Goblins, trolls, knights, golems: change the measures, the gait and the clothes.
 *
 *   const F = folk({ hip: [0.10, 0.34, 0], knee: [0.13, 0.19, 0.05], ankle: [0.13, 0.06, 0], shoulder: [0.17, 0.56, 0], elbow: [0.30, 0.44, 0], hand: [0.36, 0.30, 0.06], neck: [0, 0.60, 0.03] });
 *   s.ball(…, { bone: B.HEAD }); leg(s, F, { … }); arm(s, F, { … });                      // sculpt in the rest pose: arms a little out, feet on y = 0, facing +z
 *   pose(r, v) { stride(r, v, F, { stride: 0.8, lean: 0.35, swing: 1.0, … }); … }            // writes bones 0…14; your own begin at B.FREE
 *
 * Gait in one breath: a foot is planted for `duty` of the round and does not slide, the other kicks up behind and reaches; hips drop onto the planted leg and turn with it, the chest turns against the hips, the head stays level.
 */
import { clamp01, lerp } from '@/core/math';
import { blow, cycle, ease, flinch, fract, outBack, popping } from './anim';
import { Leg, type Rig } from './rig';
import { DETAIL, far, PAT, prof, type Col, type Sculpt, type Skin, type V3 } from './sculpt';
import type { PestView } from './types';

/** bones. L = the side of +x (its own left), R = -x */
export const B = { GROUND: 0, HIPS: 1, CHEST: 2, HEAD: 3, ARM_L: 4, FORE_L: 5, ARM_R: 6, FORE_R: 7, THIGH_L: 8, SHIN_L: 9, FOOT_L: 10, THIGH_R: 11, SHIN_R: 12, FOOT_R: 13, /** what the right hand holds */ TOOL: 14, FREE: 15 } as const;
export interface FolkDef { hip: V3; knee: V3; ankle: V3; shoulder: V3; elbow: V3; hand: V3; neck: V3; /** where the back bends */ waist?: V3 }
export interface Folk { d: Required<FolkDef>; legs: [Leg, Leg]; /** mirrored point: side 1 = left */ m(p: V3, side: number): V3 }
export function folk(d: FolkDef): Folk {
  const m = (p: V3, q: number): V3 => [p[0] * q, p[1], p[2]], mk = (q: number, bone: number, ph: number): Leg => new Leg({ hip: m(d.hip, q), knee: m(d.knee, q), foot: m(d.ankle, q), bone, ph });
  return { d: { waist: [0, d.hip[1] + 0.04, 0], ...d }, legs: [mk(1, B.THIGH_L, 0), mk(-1, B.THIGH_R, 0.5)], m };
}

export interface Gait2 {
  /** way covered in one round (two steps) */ stride: number; /** share of the round a foot stands. Below 0.5 it leaves the ground: a run */ duty?: number; lift?: number; /** how high the heel comes up behind */ kick?: number; /** body rises and falls */ bob?: number;
  /** lean forward when running, and always */ lean?: number; hunch?: number; /** arms */ swing?: number; /** elbow bend, running and idle */ bend?: number; /** hips and chest turn against each other */ twist?: number; /** side to side, the swagger */ sway?: number;
  /** the weapon arm: 'swing' like the other, 'shoulder' = tool held up behind the shoulder, 'low' = dragged */ tool?: 'swing' | 'shoulder' | 'low'; /** 1 quick and light … 0.5 a giant */ snap?: number; /** width of the stance */ wide?: number;
}
const KICK = cycle([[0.0, 0], [0.12, 1], [0.45, 0.35], [0.80, -0.35], [0.95, -0.2]]); // pitch of a foot in the air: heel up, then toes up for the landing
/** Poses the whole skeleton. Afterwards add ears, hoods and tails on bones from B.FREE. Returns the phase of the step (0..1) for them. */
export function stride(r: Rig, v: PestView, F: Folk, g: Gait2): number {
  const d = F.d, t = v.clock, sd = v.seed * 9, run = v.run, born = v.age < 0.36 ? 0.35 + 0.65 * outBack(v.age / 0.36) : 1, duty = g.duty ?? 0.42, c = fract(v.walk / (g.stride * v.scale)), TAU = 6.28318, w = c * TAU, still = (1 - run) * (1 - v.attack); r.root(B.GROUND, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale * born);
  const s1 = blow(v) * v.attack, back = Math.max(0, -s1), hit = Math.max(0, s1), f = flinch(v), sl = v.sleep, st = v.stun, breath = Math.sin(t * 2.2 + sd), stab = v.act && v.act !== 'steal' ? v.actW : 0;
  // hips: lowest in the middle of a stance, turned with the leg in front
  let y = -Math.cos((c - duty * 0.5) * 2 * TAU) * (g.bob ?? 0.045) * run + breath * 0.008 * still - 0.10 * back * g.stride * 0.5, tz = (-0.55 * back + 1.15 * hit) * 0.16, sy = 1, sx = 1; const yaw = Math.cos(w) * (g.twist ?? 0.28) * run, lean = (g.hunch ?? 0.08) + (g.lean ?? 0.3) * run + 0.35 * hit - 0.22 * back - 0.30 * f + 0.10 * stab;
  let rz = Math.sin(w + 0.6) * (g.sway ?? 0.09) * run + Math.sin(t * 1.1 + sd) * 0.03 * still, ry = -yaw + v.confuse * Math.sin(t * 3.1) * 0.5; y -= 0.10 * f * F.d.hip[1] * 2; sy -= 0.16 * f; sx += 0.09 * f;
  if (st > 0) { rz += Math.sin(t * 6) * 0.20 * st; y -= 0.03 * st; } if (sl > 0) y -= (0.52 * d.hip[1] - 0.012 * Math.sin(t * 3)) * sl;
  let pitch = lean * 0.35; if (v.death >= 0) { const p = popping(v.death); sx = p.sx; sy = p.sy; y = p.y + d.hip[1] * (p.sy - 1); rz = 0.3 * v.deathDir * clamp01(v.death / 0.12); pitch = -0.25; tz = 0; }
  const W = d.waist; r.joint(B.HIPS, B.GROUND, 0, d.hip[1], 0, pitch, ry, rz, 0, y, tz, sx, sy, sx);
  r.joint(B.CHEST, B.HIPS, W[0], W[1], W[2], lean * 0.65 + 0.55 * sl + breath * 0.02 * still, 2 * yaw + (0.55 * back - 0.75 * hit), -rz * 0.7 + Math.cos(t * 6) * 0.10 * st, 0, 0, 0, 1 + breath * 0.012 * still);
  const N = d.neck; r.joint(B.HEAD, B.CHEST, N[0], N[1], N[2], -lean * 0.80 + Math.sin(t * 1.7 + sd) * 0.05 * still + 0.45 * sl - 0.25 * back + 0.20 * hit - 0.35 * f + Math.cos((c - duty * 0.5 - 0.06) * 2 * TAU) * 0.055 * run, -yaw * 0.9 + Math.sin(t * 0.9 + sd) * 0.28 * still - 0.3 * back + 0.35 * hit + v.turn * 0.06, -rz * 0.3 + Math.sin(t * 0.63 + sd * 2) * 0.07 * still + Math.sin(t * 6 - 0.8) * 0.22 * st);
  // arms hang from the shoulders: swing forward and back, elbows bent more the faster it goes
  const amp = (g.swing ?? 0.9) * run, eb = lerp(0.35, 1, run) * (g.bend ?? 1.1);
  for (const q of [1, -1]) {
    const S = F.m(d.shoulder, q), E = F.m(d.elbow, q), a = q > 0 ? B.ARM_L : B.ARM_R, tool = q < 0 ? g.tool ?? 'swing' : 'swing', sw = -q * Math.cos(w) * amp; let rx = -sw - lean * 0.35, rzA = q * (0.10 * run + Math.sin(t * 2.2 + sd - 0.5) * 0.03 * still), ryA = 0, el = eb * (0.75 + 0.35 * -Math.min(0, sw) + 0.25 * Math.max(0, sw));
    if (tool === 'shoulder') { rx = -1.05 - sw * 0.28; rzA = -0.55; el = 1.75 + 0.20 * Math.cos(w * 2) * run; ryA = -0.15; } else if (tool === 'low') { rx = 0.45 - sw * 0.2; el = 0.25; rzA = -0.25; }
    if (q < 0) { const k = Math.max(back, hit); rx = lerp(rx, -2.75 * back - 0.62 * hit, k); el = lerp(el, 1.15 * back + 0.10 * hit, k); rzA = lerp(rzA, -0.35 * back + 0.20 * hit, k); ryA *= 1 - k; } else { rx += 0.9 * back * -0.6 + 0.8 * hit; rzA += 0.5 * (back + hit); }
    rx = lerp(rx, -0.35, sl); el = lerp(el, 0.5, sl); rzA = lerp(rzA, q * 0.05, sl) + q * (0.75 * f + 0.25 * st + (v.death >= 0 ? 1.1 : 0)); if (st > 0) rx += Math.sin(t * 6 + q) * 0.3 * st;
    r.joint(a, B.CHEST, S[0], S[1], S[2], rx, ryA, rzA); r.joint(a + 1, a, E[0], E[1], E[2], -el, 0, 0);
  }
  // legs
  const up = Math.min(1, run * 2.5), dead = v.death >= 0;
  for (let i = 0; i < 2; i++) {
    const L = F.legs[i], A = L.d.foot, q = i ? -1 : 1, h = fract(c + L.d.ph), foot = i ? B.FOOT_R : B.FOOT_L, wide = (g.wide ?? 1) * (1 + 0.35 * sl + 0.25 * st + 0.3 * Math.max(0, f)); let z: number, ly = 0, tp = 0;
    if (dead) { r.pt(B.HIPS, A[0] * 1.3, A[1] + 0.10, A[2] + 0.05); r.leg(L, B.HIPS, r.px, r.py, r.pz, v.scale); r.joint(foot, B.HIPS, A[0], A[1], A[2], 0.5, 0, 0, A[0] * 0.3, 0.10, 0.05); continue; }
    if (h < duty) { const k = h / duty; z = (0.5 - k) * duty * g.stride; tp = k < 0.18 ? -0.35 * (1 - k / 0.18) : k > 0.62 ? 0.75 * ((k - 0.62) / 0.38) ** 1.5 : 0; ly = k > 0.62 ? 0.35 * A[1] * ((k - 0.62) / 0.38) : 0; } else { const k = (h - duty) / (1 - duty), e = ease(k * 0.92 + 0.04); z = lerp(-duty * 0.5, duty * 0.5, e) * g.stride; ly = Math.sin(Math.PI * Math.pow(k, 0.8)) * (g.lift ?? 0.14) + 0.35 * A[1] * (1 - k); tp = lerp(0.75, 1.15 * (g.kick ?? 1), Math.min(1, k * 5)) * Math.max(0, 1 - k * 1.6) + KICK(k) * 0.35 * (g.kick ?? 1); }
    z = z * up + (i ? -0.25 : 0.25) * A[1] * (1 - up) + (q > 0 ? 0.9 : -0.5) * (back + hit) * 0.10; ly *= up; tp *= up; if (st > 0) ly += Math.max(0, Math.sin(t * 9 + i * 3.1)) * 0.05 * st; z += 0.16 * sl;
    const dx = A[0] * (wide - 1), px = A[0] + dx, py = A[1] + ly, pz = A[2] + z; r.pt(B.GROUND, px, py, pz); r.leg(L, B.HIPS, r.px, r.py, r.pz, v.scale); r.joint(foot, B.GROUND, A[0], A[1], A[2], tp - 0.5 * sl, q * 0.16 * (g.wide ?? 1), 0, dx, ly, z);
  }
  r.copy(B.TOOL, B.FORE_R); return c;
}

// ------------------------------------------------------------------ bodies and wardrobe
export interface LegLook { /** radius at hip, knee, ankle */ r: [number, number, number]; skin: Skin; /** below the knee */ shin?: Skin; n?: number }
/** Thighs and shins (each on its own bone, the knee is a ball so that nothing opens when it bends). */
export function legs(s: Sculpt, F: Folk, o: LegLook): void {
  const d = F.d; for (const q of [1, -1]) { const H = F.m(d.hip, q), K = F.m(d.knee, q), A = F.m(d.ankle, q), b = q > 0 ? B.THIGH_L : B.THIGH_R; s.limb(H, K, o.r[0], o.r[1], { ...o.skin, bone: b }, { n: o.n ?? 6, m: 5 }); s.limb(K, A, o.r[1] * 0.98, o.r[2], { ...(o.shin ?? o.skin), bone: b + 1 }, { n: o.n ?? 6, m: 5, belly: o.r[1] * 0.12 }); }
}
/** Upper arm, forearm and a mitten of three fingers and a thumb that closes round a handle lying along z. */
export function arms(s: Sculpt, F: Folk, o: { r: [number, number, number]; skin: Skin; fore?: Skin; hand: Skin; /** size of the hand */ size: number; /** nails or claws */ nail?: Skin; n?: number }): void {
  const d = F.d; for (const q of [1, -1]) {
    const S = F.m(d.shoulder, q), E = F.m(d.elbow, q), H = F.m(d.hand, q), b = q > 0 ? B.ARM_L : B.ARM_R, k = o.size, f = b + 1; s.limb(S, E, o.r[0], o.r[1], { ...o.skin, bone: b }, { n: o.n ?? 6, m: 4 }); s.limb(E, H, o.r[1], o.r[2], { ...(o.fore ?? o.skin), bone: f }, { n: o.n ?? 6, m: 4 });
    const l = Math.hypot(H[0] - E[0], H[1] - E[1], H[2] - E[2]), D: V3 = [(H[0] - E[0]) / l, (H[1] - E[1]) / l, (H[2] - E[2]) / l], P: V3 = [H[0] + D[0] * k * 0.55, H[1] + D[1] * k * 0.55, H[2] + D[2] * k * 0.55]; s.ball(P, [k * 0.66, k * 0.72, k * 0.74], { ...o.hand, bone: f }, 6, 5);
    if (far()) { s.ball([P[0] + q * k * 0.05, P[1] - k * 0.55, P[2]], [k * 0.62, k * 0.62, k * 0.78], { ...o.hand, bone: f }, 5, 3); continue; }
    for (let i = 0; i < 3; i++) { const z = (i - 1) * k * 0.46, a: V3 = [P[0] + q * k * 0.40, P[1] - k * 0.28, P[2] + z], m: V3 = [P[0] + q * k * 0.34, P[1] - k * 0.98, P[2] + z * 1.05], e: V3 = [P[0] - q * k * 0.22, P[1] - k * 1.02, P[2] + z]; s.tube([a, m, e], [k * 0.27, k * 0.25, k * 0.17], { ...o.hand, bone: f }, 4, 3); if (o.nail && DETAIL.q > 1.3) s.lens([e[0] - q * k * 0.04, e[1] - k * 0.05, e[2]], [k * 0.15, k * 0.15, k * 0.12], -q * 1.2, -0.3, { ...o.nail, bone: f }, 5, 1); }
    s.tube([[P[0] - q * k * 0.25, P[1] - k * 0.05, P[2] + k * 0.45], [P[0] - q * k * 0.52, P[1] - k * 0.50, P[2] + k * 0.52], [P[0] - q * k * 0.34, P[1] - k * 0.86, P[2] + k * 0.40]], [k * 0.27, k * 0.25, k * 0.17], { ...o.hand, bone: f }, 4, 3);
  }
}
/** Middle of the right fist in the rest pose: put the handle of a weapon through here, along z, on bone B.TOOL. */
export function grip(F: Folk, size: number): V3 { const d = F.d, E = F.m(d.elbow, -1), H = F.m(d.hand, -1), l = Math.hypot(H[0] - E[0], H[1] - E[1], H[2] - E[2]), k = (size * 1.05) / l; return [H[0] + (H[0] - E[0]) * k - size * 0.05, H[1] + (H[1] - E[1]) * k - size * 0.15, H[2] + (H[2] - E[2]) * k]; }
/** Bare feet with three toes, or a boot when `toes` is 0. */
export function feet(s: Sculpt, F: Folk, o: { len: number; w: number; h: number; skin: Skin; toes?: number; nail?: Skin; sole?: Skin }): void {
  for (const q of [1, -1]) { const A = F.m(F.d.ankle, q), b = q > 0 ? B.FOOT_L : B.FOOT_R, n = o.toes ?? 3, L = o.len;
    s.loft({ path: [[A[0], o.h * 0.52, A[2] - L * 0.34], [A[0] + q * 0.01, o.h * 0.56, A[2] + L * 0.05], [A[0] + q * L * 0.06, o.h * 0.44, A[2] + L * 0.42], [A[0] + q * L * 0.09, o.h * 0.38, A[2] + L * (n ? 0.56 : 0.70)]], up: [0, 1, 0], sec: (t) => { const k = prof([[0, 0.50], [0.18, 0.78], [0.45, 0.86], [0.78, 1.0], [1, 0.62]])(t), c = Math.sqrt(Math.min(1, Math.min(t, 1 - t) * 7 + 0.08)); return [o.w * k * c, o.h * lerp(0.62, 0.42, t) * c, o.h * lerp(0.50, 0.40, t) * c]; }, n: 6, m: 5, ts: 'lin' }, { ...o.skin, bone: b });
    s.ball([A[0], A[1] + o.h * 0.10, A[2]], [o.w * 0.66, o.h * 0.62, o.w * 0.72], { ...o.skin, bone: b }, 5, 4);
    for (let i = 0; i < n && !far(); i++) { const x = (i - (n - 1) / 2) * o.w * 0.72; s.ball([A[0] + q * L * 0.08 + x, o.h * 0.34, A[2] + L * 0.60 - Math.abs(x) * 0.35], [o.w * 0.36, o.h * 0.34, o.w * 0.42], { ...o.skin, bone: b }, 5, 3); if (o.nail && DETAIL.q > 1.3) s.lens([A[0] + q * L * 0.08 + x, o.h * 0.44, A[2] + L * 0.60 - Math.abs(x) * 0.35 + o.w * 0.30], [o.w * 0.20, o.w * 0.18, o.w * 0.14], 0, 0.7, { ...o.nail, bone: b }, 5, 1); }
  }
}
/** A shirt, robe or coat: rings from the hem up; the hem is cut into `teeth` rags. */
export function tunic(s: Sculpt, o: { rings: [number, number, number, number][]; /** rags: how many, how deep */ teeth?: number; cut?: number; skin: Skin; bone: Skin['bone']; n?: number; lining?: Col }): void {
  const R = o.rings, k = R.length - 1, T = o.teeth ?? 0, f = (u: number, v: number): V3 => { const q = v * k, i = Math.min(k - 1, Math.floor(q)), e = q - i, a = R[i], b = R[i + 1], an = u * Math.PI * 2 + Math.PI, tooth = T ? Math.abs(fract(u * T) - 0.5) * 2 : 0, rag = v < 1 / k ? (1 - v * k) * (o.cut ?? 0) * tooth * (0.75 + 0.5 * Math.sin(u * 43)) : 0; return [Math.sin(an) * lerp(a[1], b[1], e), lerp(a[0], b[0], e) + rag, lerp(a[3], b[3], e) + Math.cos(an) * lerp(a[2], b[2], e)]; }; // ring: y, half width, half depth, z
  const n = T ? -T * 2 : o.n ?? 14; s.film(f, n, -k, { ...o.skin, bone: o.bone }); s.film((u, v) => f(u, v * 0.5), n, -1, { col: o.lining ?? [0.06, 0.03, 0.05], shade: 0.8, bone: o.bone }, true);
}
/** A hood: `mouth` = middle of the opening round the face, `path` goes back over the head from there and ends in the tip. The tip hangs on bone `tip`. */
export function hood(s: Sculpt, o: { path: V3[]; w: (t: number) => number; /** height against width */ tall?: number; skin: Skin; hem: Skin; hemR: number; head: number; tip: number; /** where the tip takes over, along the path */ flop?: [number, number]; /** how far the brim comes forward over the brow */ brim?: number; n?: number; m?: number }): void {
  const [a, b] = o.flop ?? [0.45, 0.75], T = o.tall ?? 0.94, w0 = o.w(0), C = o.path[0]; s.loft({ path: o.path, sec: (t) => { const q = o.w(t); return [q, q * T, q * T]; }, n: o.n ?? 12, m: o.m ?? 11, ts: 'lin', up: [0, 1, 0.01], disp: (t, an) => (t > 0.1 && t < 0.9 ? 0.014 * Math.sin(an * 3 + t * 9) * Math.sin(Math.PI * t) : 0) }, { ...o.skin, bone: (p) => [o.head, o.tip, smooth01((p.v - a) / (b - a))] });
  const v0 = s.count; s.ring([0, 0, 0], w0 * 0.985, o.hemR, { ...o.hem, bone: o.head }, (o.n ?? 12) + 1, 4); for (let i = v0; i < s.count; i++) { const k = i * 3, y = s.pos[k + 1]; s.pos[k] += C[0]; s.pos[k + 1] = C[1] + y * T; s.pos[k + 2] += C[2] + (y > 0 ? y * (o.brim ?? 0.22) : y * 0.08); }
}
/** A rope or strap round the waist, lying flat. */
export function belt(s: Sculpt, at: V3, rx: number, rz: number, r: number, skin: Skin, bone: number, n = 10): void { const v0 = s.count; s.ring([0, 0, 0], 1, r / Math.max(rx, rz), { ...skin, bone }, n, 4); for (let i = v0; i < s.count; i++) { const k = i * 3, x = s.pos[k], y = s.pos[k + 1], z = s.pos[k + 2], ny = s.nrm[k + 1]; s.pos[k] = at[0] + x * rx; s.pos[k + 1] = at[1] + z * Math.max(rx, rz); s.pos[k + 2] = at[2] - y * rz; s.nrm[k + 1] = s.nrm[k + 2]; s.nrm[k + 2] = -ny; } }
const smooth01 = (x: number): number => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** A square of other cloth, sewn on with big stitches. */
export function patch(s: Sculpt, at: V3, r: number, yaw: number, pitch: number, col: Col, thread: Col, bone: number, turn = 0.2): void { s.lens(at, [r, r, r * 0.16], yaw, pitch, { col, col2: thread, pat: PAT.patch, bone }, -4, 1, turn); }
