/**
 * Wings of skin (bats, imps, wyverns, dragons) and a body that hangs in the air from them. Three bones of a real bat: upper arm, forearm and a fan of fingers; the skin between them folds on the way up and bulges on the way down.
 *
 *   const W = wing({ root: [0.1, 0.1, 0], elbow: […], wrist: […], tips: [leading…, …, inner], heel: […], hip: […] }, firstBone);       // rest pose: spread flat, left side (+x)
 *   wingSkin(s, W, { arm: […radii], bone: …, skin: { col, col2, pat: PAT.membrane, a2: 0.8 }, body: 1 });                            // both sides; takes W.bones bones
 *   pose(r, v) { const y = hover(r, v, { pitch: -0.3, bob: 0.1, … }); flap(r, W, 1, phase, { amp: 0.9, fold: 0.5, … }); }
 *
 * `phase` counts beats (any real number). A heavy one: amp 0.75, 0.7 beats a second, and lift the body by W.lift(phase).
 */
import { clamp01, lerp } from '@/core/math';
import { chomp, cycle, ease, flinch, popping } from './anim';
import type { Rig } from './rig';
import { far, ss, type BoneW, type Sculpt, type Skin, type V3 } from './sculpt';
import type { PestView } from './types';

export interface WingDef { /** shoulder, elbow, wrist */ root: V3; elbow: V3; wrist: V3; /** finger tips from the leading edge inwards (2 to 4) */ tips: V3[]; /** the hem behind the elbow, and where it meets the body */ heel: V3; hip: V3; /** how far fingers bow forward */ bow?: number }
export interface Wing { d: WingDef; first: number; /** bones per side */ per: number; /** both sides together */ bones: number; arm(side: number): number; fore(side: number): number; finger(side: number, i: number): number; /** how much higher the body hangs at this moment of the beat, -1..1 */ lift(ph: number): number }
// one beat in keys: 0 = top of the stroke. Down in 0.52 of the round with the wing wide, up with it folded
const UP = cycle([[0.0, 1], [0.13, 0.80], [0.33, -0.25], [0.52, -1], [0.62, -0.82], [0.80, 0.25]]), FOLD = cycle([[0.0, 0.22], [0.16, 0.0], [0.44, 0.0], [0.60, 0.62], [0.76, 1], [0.90, 0.62]]), LIFT = cycle([[0.02, -1], [0.30, 0.15], [0.55, 1], [0.80, 0.1]]);
export function wing(d: WingDef, first: number): Wing { const per = 2 + d.tips.length; return { d, first, per, bones: per * 2, arm: (q) => first + (q > 0 ? 0 : per), fore: (q) => first + (q > 0 ? 0 : per) + 1, finger: (q, i) => first + (q > 0 ? 0 : per) + 2 + i, lift: LIFT }; }

export interface WingLook { /** radii: shoulder, elbow, wrist, finger root, finger tip */ r: [number, number, number, number, number]; bone: Skin; skin: Skin; /** under side, darker by itself */ under?: Skin; /** the bone the inner edge is sewn to */ body: number; /** how deep the hem is cut between the fingers, share of a finger */ scallop?: number; /** how much the skin sags */ sag?: number; /** density across and along */ nu?: number; nv?: number; /** claw on the wrist */ claw?: Skin; n?: number }
/** Sculpts both wings. */
export function wingSkin(s: Sculpt, W: Wing, o: WingLook): void {
  const d = W.d, N = d.tips.length, bow = d.bow ?? 0.10;
  for (const q of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * q, p[1], p[2]], root = m(d.root), elbow = m(d.elbow), wrist = m(d.wrist), A = W.arm(q), F = W.fore(q), mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    /** rib i: fingers, then elbow → heel, then shoulder → hip */
    const rib = (i: number, t: number): V3 => { if (i < N) { const e = m(d.tips[i]), p = mix(wrist, e, t), l = Math.hypot(e[0] - wrist[0], e[2] - wrist[2]), b = bow * l * 4 * t * (1 - t); return [p[0] + q * b * 0.45 * (i / Math.max(1, N - 1)), p[1] + b * 0.25, p[2] + b * (1 - 0.6 * (i / Math.max(1, N - 1)))]; } return i === N ? mix(elbow, m(d.heel), t) : mix(root, m(d.hip), t); };
    for (let i = 0; i <= N; i++) {
      const sc = (o.scallop ?? 0.16) * (i === N ? 0.7 : 1), L = Math.hypot(...([0, 1, 2].map((k) => rib(i, 1)[k] - rib(i, 0)[k]) as V3)), f = (u: number, v: number): V3 => { const t = v * (1 - sc * Math.sin(Math.PI * u)), p = mix(rib(i, t), rib(i + 1, t), u); p[1] -= (o.sag ?? 0.06) * L * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, 0.15 + 0.8 * v)); return p; };
      const bone = (p: { u: number; v: number }): BoneW => { const near = p.u < 0.01 ? 1 /* a shared rib hangs on ONE bone in both panels, or the skin tears along it */ : ss(0, 0.35, p.v); if (i < N - 1) return [W.finger(q, i), W.finger(q, i + 1), p.u]; if (i === N - 1) return [W.finger(q, i), F, lerp(1, p.u, near)]; return p.u < 0.5 ? [F, A, lerp(1, p.u * 2, near)] : [A, o.body, (p.u * 2 - 1) * ss(0, 0.3, p.v)]; };
      const nu = far() ? 2 : i === N ? Math.max(4, o.nu ?? 4) : o.nu ?? 4, nv = far() ? 2 : o.nv ?? 4; s.film(f, nu, nv, { ...o.skin, bone }, q < 0); s.film(f, nu, nv, { shade: 0.86, ...(o.under ?? o.skin), bone }, q > 0);
    }
    const n = o.n ?? 6, R = o.r; s.limb(root, elbow, R[0], R[1], { ...o.bone, bone: A }, { n, m: 4 }); s.limb(elbow, wrist, R[1], R[2], { ...o.bone, bone: F }, { n, m: 4 });
    for (let i = 0; i < N; i++) s.loft({ path: (t) => rib(i, t * 1.02), sec: (t) => { const k = lerp(R[3], R[4], t); return [k, k]; }, n: Math.max(4, n - 2), m: 4, ts: 'lin' }, { ...o.bone, bone: W.finger(q, i) });
    if (o.claw && !far()) s.loft({ path: [[wrist[0], wrist[1] + R[2] * 0.4, wrist[2] + R[2] * 0.4], [wrist[0] + q * R[2] * 0.6, wrist[1] + R[2] * 1.6, wrist[2] + R[2] * 2.2], [wrist[0] + q * R[2] * 2.2, wrist[1] + R[2] * 1.7, wrist[2] + R[2] * 3.4]], sec: (t) => { const k = R[2] * 0.72 * (1 - t) + 0.001; return [k, k]; }, n: 5, m: 4, ts: 'lin' }, { ...o.claw, bone: F });
  }
}
export interface Flap { /** how far up and down, radians at the shoulder */ amp: number; /** raises the whole stroke (positive = a V) */ rise?: number; /** how much the wing folds on the way up 0..1 */ fold?: number; /** leading edge down on the way down */ twist?: number; /** how late forearm and fingers follow, in beats */ lag?: number; /** 0 flapping … 1 held folded against the body */ shut?: number; /** swept back while diving, radians */ sweep?: number; /** one side more than the other: turning */ tilt?: number }
/** Writes all bones of both wings; `parent` is the bone the shoulders sit on. */
export function flap(r: Rig, W: Wing, parent: number, ph: number, o: Flap): void {
  const d = W.d, N = d.tips.length, lag = o.lag ?? 0.07, sh = o.shut ?? 0, k = 1 - sh, u0 = UP(ph), u1 = UP(ph - lag), u2 = UP(ph - lag * 2.1), fo = lerp(FOLD(ph) * (o.fold ?? 0.6), 1.25, sh), f2 = lerp(FOLD(ph - lag) * (o.fold ?? 0.6), 1.3, sh), tw = (u0 - UP(ph - 0.12)) * (o.twist ?? 0.5) * k, sw = (o.sweep ?? 0) * k;
  for (const q of [1, -1]) {
    const E = (p: V3): V3 => [p[0] * q, p[1], p[2]], R = E(d.root), L = E(d.elbow), H = E(d.wrist), a = o.amp * k * (1 + q * (o.tilt ?? 0)), rise = (o.rise ?? 0.15) * k + 0.55 * sh;
    r.joint(W.arm(q), parent, R[0], R[1], R[2], tw, q * (0.34 * fo + 0.5 * sw), q * (rise + a * u0 * 0.72)); r.joint(W.fore(q), W.arm(q), L[0], L[1], L[2], tw * 0.4, -q * (0.55 * fo - 0.35 * sw), q * (a * 0.42 * u1 - 0.35 * fo * k - 0.15 * sh));
    for (let i = 0; i < N; i++) { const e = i / Math.max(1, N - 1); r.joint(W.finger(q, i), W.fore(q), H[0], H[1], H[2], tw * 0.5, q * (lerp(1.15, 0.30, e) * f2 + lerp(0.35, 0.1, e) * sw), q * (a * 0.40 * u2 - 0.28 * f2 * k - (u2 - u1) * 0.5 * a)); }
  }
}
export interface Hover { /** nose down (+) or up (-) */ pitch: number; bob: number; wob: number; lift?: number; /** big ones do not tumble when hit */ big?: boolean; /** leans into its flight */ lean?: number }
/** Airborne body: bone 0 at flight height, bone 1 rests round the origin. Hangs, banks, dives, tumbles when dead. */
export function hover(r: Rig, v: PestView, o: Hover): void {
  const born = ease(clamp01(v.age / 0.5)), t = v.clock, sd = v.seed; let y = Math.sin(t * 2.1 + sd * 9) * o.bob + Math.sin(t * 3.7 + sd * 4) * o.bob * 0.35 + (o.lift ?? 0), p = o.pitch + v.run * (o.lean ?? 0.12) + Math.sin(t * 1.7 + sd * 7) * o.wob, rl = v.roll + Math.sin(t * 1.4 + sd * 5) * o.wob * 1.6, yw = Math.sin(t * 1.1 + sd * 3) * o.wob * 1.4, sx = 1, sy = 1;
  if (v.attack > 0.01) { const s = chomp(v); y += (s < 0 ? -0.16 * s : -0.30 * s) * v.attack; p += (s < 0 ? 0.30 * s : 0.45 * s) * v.attack; }
  const f = flinch(v); if (f) { const k = o.big ? 0.35 : 1; p -= f * 0.40 * k; rl += f * 0.45 * v.deathDir * k; sy -= 0.22 * f * k; sx += 0.12 * f * k; }
  if (v.sleep > 0) { y -= 0.35 * v.sleep; p += 0.35 * v.sleep; } if (v.stun > 0) rl += Math.sin(t * 7) * 0.4 * v.stun; if (v.confuse > 0) yw += Math.sin(t * 3) * 0.6 * v.confuse;
  if (v.death >= 0 && !o.big) { const q = popping(v.death); sx = q.sx; sy = q.sy; rl += v.deathDir * 2.2 * ease(v.death / 0.24); y += q.y * 0.4; }
  r.root(0, v.x, v.y, v.z, v.yaw, 0, 0, v.scale * (0.5 + 0.5 * born)); r.joint(1, 0, 0, 0, 0, p, yw, rl, 0, y, 0, sx, sy, sx);
}
