/** Anatomy shared by most insects. */
import { Leg, type LegDef } from '../rig';
import { hex, PAT, Sculpt, type Skin, type V3 } from '../sculpt';

export const EYE: Skin = { col: hex('#0d0a0c'), rough: 0.06, pat: PAT.eye };
export interface LegStyle { hip: V3; knee: V3; foot: V3; ankle?: V3; r: [number, number, number, number]; femur: Skin; tibia: Skin; belly?: number; n?: number; m?: number; claw?: number; spur?: number }
/** A mirrored pair of jointed legs. Tripod phase: left = ph, right = ph + 0.5. */
export function legPair(s: Sculpt, legs: Leg[], bone: number, ph: number, o: LegStyle): number {
  for (const sd of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * sd, p[1], p[2]]; const h = m(o.hip), k = m(o.knee), f = m(o.foot), a = o.ankle && m(o.ankle);
    const [r0, r1, r2, r3] = o.r, n = o.n ?? 6, e = a ?? f;
    s.limb(h, k, r0, r1, { ...o.femur, bone }, { n, m: o.m ?? 6, belly: o.belly ?? r0 * 0.35 });
    s.limb(k, e, r1 * 1.02, r2, { ...o.tibia, bone: bone + 1 }, { n, m: o.m ?? 6, bow: [sd * 0.02, 0.01, 0] });
    if (o.spur) for (const q of [0.45, 0.62, 0.8]) { const p: V3 = [k[0] + (e[0] - k[0]) * q, k[1] + (e[1] - k[1]) * q, k[2] + (e[2] - k[2]) * q]; s.tube([p, [p[0] + sd * o.spur, p[1] - o.spur * 0.5, p[2] - o.spur * 0.35]], [r2 * 0.7, r2 * 0.12], { ...o.tibia, bone: bone + 1 }, 4, 2); }
    const last = a ? bone + 2 : bone + 1;
    if (a) s.limb(a, f, r2, r3, { ...o.tibia, bone: last }, { n, m: 5 });
    if (o.claw) { const l = Math.hypot(f[0] - k[0], f[2] - k[2]) || 1, ux = (f[0] - k[0]) / l, uz = (f[2] - k[2]) / l; s.limb([f[0] - ux * o.claw * 0.2, f[1] + r3, f[2] - uz * o.claw * 0.2], [f[0] + ux * o.claw, f[1] + r3 * 0.6, f[2] + uz * o.claw], r3 * 1.15, r3 * 0.5, { ...o.tibia, bone: last }, { n: 5, m: 4 }); }
    const def: LegDef = { hip: h, knee: k, foot: f, bone, ph: (ph + (sd > 0 ? 0 : 0.5)) % 1 }; if (a) def.ankle = a; legs.push(new Leg(def));
    bone += a ? 3 : 2;
  }
  return bone;
}
export const eyes = (s: Sculpt, c: V3, r: number | V3, bone: number, n = 10, m = 8): void => { for (const d of [1, -1]) s.ball([c[0] * d, c[1], c[2]], r, { ...EYE, bone }, n, m); };
/** Weight along a chain of bones whose joints sit at z positions (front → back, descending z). */
export const spine = (z: number[], first: number, soft = 0.5) => (p: { z: number }): [number, number, number] => {
  let i = 0; while (i < z.length - 1 && p.z < z[i + 1]) i++;
  // blend across each joint over +-soft of the spacing
  const next = z[i + 1], span = i < z.length - 1 ? z[i] - next : 1; const dn = i < z.length - 1 ? (p.z - next) / span : 1, up = i > 0 ? (z[i] - p.z) / (z[i - 1] - z[i]) : 1;
  if (dn < soft) return [first + i, first + i + 1, 0.5 * (1 - dn / soft)];
  if (up < soft) return [first + i, first + i - 1, 0.5 * (1 - up / soft)];
  return [first + i, first + i, 0];
};
