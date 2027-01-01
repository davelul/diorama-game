/**
 * One dragon language: smooth painted forms, a wedge of a head, horns laid back like a V, ONE clear row of armour from the neck to the tail, calm sides, light deep in the throat. For wyverns, dragons, drakes on towers, anything of that blood.
 *
 *   const H = dragonHead(s, { at: [0, 0.72, 1.26], k: 1.45, head: HEAD, jaw: JAW, col, ivory, … });     // sculpted facing +z round its own joint, k = length of the skull
 *   pose: r.joint(HEAD, neck.last, 0, …at, pitch, yaw, roll); r.joint(JAW, HEAD, ...H.hinge, open, 0, 0);   // open 0 … 0.75
 *   backRow(s, N.path, sec, [[t, length, half width], …], { col, rim, under, bone: N.bone, back: -1 });    // overlapping plates; a list for each loft, give them one rhythm of sizes
 */
import { frame, plate } from './chain';
import { horn, SKY } from './kit';
import { DETAIL, far, hex, mixc, PAT, prof, ss, type Col, type Pt, type Sculpt, type Skin, type V3 } from './sculpt';

export interface DragonHead { /** where the neck ends: the joint of the head */ at: V3; /** length of the skull */ k: number; head: number; jaw: number; /** hide: dark below, light above */ lo: Col; hi: Col; /** under side of the jaw */ pale: Col; ivory: Col; /** skin of wings and frill */ frill: Col; frill2: Col; eye: Col; /** the light in the throat */ light: Col; rim: Col; under: Col; /** false: without the fins behind the cheeks */ fins?: boolean }
export function dragonHead(s: Sculpt, o: DragonHead): { hinge: V3; top: V3 } {
  const v0 = s.count, H = o.head, J = o.jaw, { ivory } = o, hinge: V3 = [0, -0.035, 0.05], dark = mixc(o.lo, SKY.ink, 0.35), maw = hex('#4a0f33');
  const hide = (p: Pt): Col => mixc(o.lo, o.hi, ss(-0.05, 0.13, p.y));
  /** the glow from the throat, lying on roof, floor and tongue: full at z1, gone at z0 and out by the cheeks */
  const lit = (z0: number, z1: number): Pick<Skin, 'pat' | 'col2' | 'a2' | 'uv'> => ({ pat: PAT.lit, col2: o.light, a2: 0.42, uv: (p) => [0, ss(z0, z1, p.z) * (1 - 14 * Math.max(0, Math.abs(p.x) - 0.035))] });
  // skull: broad behind the eyes, a dent before them, a blunt nose. The roof of the mouth is dark
  const axis = prof([[0, 0.0], [0.22, 0.040], [0.50, 0.018], [0.80, -0.004], [1, -0.022]]), wide = prof([[0, 0.120], [0.22, 0.190], [0.42, 0.158], [0.62, 0.104], [0.84, 0.092], [0.95, 0.070], [1, 0.030]]), high = prof([[0, 0.100], [0.24, 0.140], [0.46, 0.100], [0.66, 0.072], [0.86, 0.070], [1, 0.024]]), low = prof([[0, 0.085], [0.25, 0.072], [0.5, 0.050], [0.86, 0.040], [1, 0.014]]), L0 = -0.13, L1 = 0.56;
  s.loft({ path: (t) => [0, axis(t), L0 + (L1 - L0) * t], sec: (t) => [wide(t), high(t), low(t)], n: 10, m: 9, ts: 'lin', e: 2.35, up: [0, 1, 0] }, { col: hide, bone: H });
  s.loft({ path: [[0, -0.046, 0.06], [0, -0.030, 0.30], [0, -0.048, 0.52]], sec: (t) => [prof([[0, 0.130], [0.5, 0.096], [1, 0.060]])(t), 0.010, 0.026], n: 6, m: 3, ts: 'lin', up: [0, 1, 0] }, { ...lit(0.24, 0.06), col: maw, shade: 0.8, bone: H });
  // jaw: shorter than the snout, hinged at the cheek, a trough with a tongue in it
  const jl = (t: number): number => hinge[2] - 0.04 + 0.400 * t, jw = prof([[0, 0.140], [0.3, 0.138], [0.72, 0.082], [0.94, 0.056], [1, 0.022]]), jd = prof([[0, 0.062], [0.35, 0.058], [0.8, 0.040], [1, 0.016]]);
  s.loft({ path: (t) => [0, -0.072 + 0.030 * t * t, jl(t)], sec: (t) => [jw(t), 0.016, jd(t)], n: 8, m: 6, ts: 'lin', up: [0, 1, 0] }, { col: (p) => mixc(o.pale, o.lo, ss(-0.135, -0.085, p.y)), bone: J });
  s.loft({ path: (t) => [0, -0.058 + 0.030 * t * t, jl(0.06 + t * 0.84)], sec: (t) => { const k = jw(0.06 + t * 0.84) * 0.80; return [k, 0.012, 0.004]; }, n: 6, m: 3, ts: 'lin', up: [0, 1, 0] }, { ...lit(0.38, 0.10), col: maw, shade: 0.8, bone: J });
  s.loft({ path: [[0, -0.050, 0.06], [0, -0.030, 0.20], [0, -0.028, 0.32]], sec: (t) => { const q = prof([[0, 0.060], [0.6, 0.050], [1, 0.012]])(t); return [q, 0.016, 0.010]; }, n: 6, m: 4, ts: 'lin', up: [0, 1, 0] }, { ...lit(0.34, 0.10), col: o.frill2, bone: J });
  // the light: far back in the dark, never near the eye
  s.ball([0, -0.052, 0.070], [0.100, 0.044, 0.060], { col: maw, col2: o.light, pat: PAT.lit, a2: 0.20, uv: (p) => [0, Math.max(0, (p.z - 0.07) / 0.060) * (1 - Math.abs(p.x) * 8)], bone: () => [H, J, 0.5] }, 8, 5);
  for (const d of [1, -1]) {
    // a fold of skin from cheek to jaw: it opens like a bellows and keeps the two together
    const fold = (u: number, v: number): V3 => { const z = 0.045 + 0.235 * u * (1 - 0.25 * Math.sin(Math.PI * v)), x = wide((z - L0) / (L1 - L0)) * (0.90 - 0.02 * v) - 0.030 * Math.sin(Math.PI * v) * (1 - u); return [x * d, -0.028 - 0.050 * v, z]; }, skin: Skin = { col: maw, col2: mixc(maw, o.frill, 0.55), pat: PAT.stripe, a2: 0.40, uv: (p) => [0, p.u * 2.4], bone: (p) => [H, J, ss(0.1, 0.9, p.v)] };
    s.film(fold, 3, 2, skin, d > 0); s.film(fold, 3, 2, { ...skin, shade: 0.7 }, d < 0);
    // the eye lies in a dark hollow, so that it stays an eye whatever glows beside it
    s.lens([0.148 * d, 0.062, 0.215], [0.092, 0.062, 0.012], 0.86 * d, 0.16, { col: dark, bone: H }, 9, 1, 0.22 * d); s.lens([0.152 * d, 0.063, 0.222], [0.070, 0.054, 0.026], 0.86 * d, 0.16, { col: o.eye, col2: dark, pat: PAT.slit, gloss: 0.95 * d, bone: H }, 12, 2);
    // brow: a thin plate of armour, slanting to the nose
    plate(s, [0.098 * d, 0.084, 0.350], [0.40 * d, 0.24, -1], [0.50 * d, 1, 0.16], { l: 0.34, w: 0.063, round: 0.20, flare: 0.02, col: ivory, rim: o.rim, under: o.under, bone: H, rimW: 0.20, nu: 2, nv: 3, gloss: 0, flat: true });
    // horns laid back: a V from above
    horn(s, [[0.105 * d, 0.110, 0.020], [0.185 * d, 0.175, -0.120], [0.255 * d, 0.205, -0.310], [0.285 * d, 0.275, -0.490], [0.255 * d, 0.405, -0.620]], 0.066, { col: (p) => mixc(SKY.boneDeep, ivory, ss(0.02, -0.20, p.z)) }, H, { n: 7, m: 8, pow: 0.62 });
    horn(s, [[0.150 * d, 0.000, 0.000], [0.235 * d, -0.020, -0.130], [0.290 * d, 0.010, -0.270]], 0.040, { col: ivory }, H, { n: 5, m: 4 }); horn(s, [[0.100 * d, -0.100, 0.130], [0.135 * d, -0.165, 0.040], [0.140 * d, -0.190, -0.050]], 0.028, { col: ivory }, J, { n: 5, m: 3 });
    if (o.fins !== false) { const fin = (u: number, v: number): V3 => { const a = -0.10 + 0.85 * u, R = 0.05 + v * (0.235 - 0.055 * Math.abs(Math.sin(u * 6.283 + 0.4))); return [(0.135 + 0.55 * R) * d, 0.010 + Math.sin(a) * R * 1.05, 0.045 - Math.cos(a) * R]; }, sk: Skin = { col: o.frill, col2: o.frill2, pat: PAT.membrane, a2: 0.7, uv: (p) => [(p.u * 2) % 1.0001, p.v], bone: H }; s.film(fin, 4, 2, sk, d < 0); s.film(fin, 4, 2, { ...sk, shade: 0.86 }, d > 0); }
    // teeth: two large ones above, one below, small ones between
    horn(s, [[0.068 * d, -0.030, 0.440], [0.070 * d, -0.118, 0.428]], 0.019, { col: ivory }, H, { n: 4, m: -2 }); horn(s, [[0.050 * d, -0.045, 0.375], [0.054 * d, 0.030, 0.372]], 0.016, { col: ivory }, J, { n: 4, m: -2 });
    if (!far()) for (const [z, l] of [[0.355, 0.045], [0.285, 0.040]] as const) { const x = wide((z - L0) / (L1 - L0)) * 0.80; horn(s, [[x * d, -0.028, z], [x * d, -0.028 - l, z - 0.006]], 0.015, { col: ivory }, H, { n: -3, m: -2 }); }
    s.ball([0.048 * d, 0.046, 0.520], [0.020, 0.014, 0.022], { col: dark, bone: H }, -5, -3);
  }
  plate(s, [0, 0.072, 0.530], [0, 0.125, -1], [0, 1, 0.1], { l: 0.62, w: 0.072, round: 0.13, flare: 0.02, col: ivory, rim: o.rim, under: o.under, bone: H, rimW: 0.20, gloss: 0, flat: true }); horn(s, [[0, 0.060, 0.490], [0, 0.130, 0.505], [0, 0.190, 0.470]], 0.032, { col: ivory }, H, { n: 5, m: 3 });
  const on = (p: V3): V3 => [o.at[0] + p[0] * o.k, o.at[1] + p[1] * o.k, o.at[2] + p[2] * o.k]; for (let i = v0; i < s.count; i++) { const q = i * 3, p = on([s.pos[q], s.pos[q + 1], s.pos[q + 2]]); s.pos[q] = p[0]; s.pos[q + 1] = p[1]; s.pos[q + 2] = p[2]; }
  return { hinge: on(hinge), top: on([0, 0.20, 0.02]) };
}
/**
 * Armour along the back of a loft that lies in the plane x = 0: one unbroken row, every plate over the next. The plates are cut out of the loft itself (same path, same section, same bones),
 * so they bend with the skin and never sink into it. `list` = [where it starts 0..1, length, half width]: make a plate about 1.5 times as long as the step to the next.
 * `back` = -1 when the loft runs from the body towards the head: plates always point to the tail.
 */
export function backRow(s: Sculpt, path: (t: number) => V3, sec: (t: number) => [number, number] | [number, number, number], list: readonly (readonly [number, number, number])[], o: { back?: number; col: Col; rim: Col; under: Col; bone: Skin['bone']; /** how high the points stand, as a part of the length */ flare?: number; lift?: number }): void {
  let L = 0; for (let i = 0; i < 12; i++) { const a = path(i / 12), b = path((i + 1) / 12); L += Math.hypot(a[1] - b[1], a[2] - b[2]); }
  const dir = o.back ?? 1, lift = o.lift ?? 0.022, flare = o.flare ?? 0.13, B = o.bone;
  for (const [t0, l, w] of list) {
    const at = (q: number): number => Math.min(1, Math.max(0, t0 + (dir * l * q) / L));
    const f = (k: number) => (u: number, v: number): V3 => {
      const q = (u - 0.5) * 2, half = w * (0.80 + 1.0 * v * (1 - v)) * (1 - v ** 3), t = at(v * (1 - 0.34 * Math.abs(q) * (1 - v ** 3)) /* the sides meet in the point: no fold */), F = frame(path, t), S = sec(t), a = (q * half) / S[0], out = lift + flare * l * v * v * v - k * (0.25 + 3 * Math.min(1 - Math.abs(q), 1 - v)), y = Math.cos(a) * (S[1] + out);
      return [Math.sin(a) * (S[0] + out), F.p[1] + F.n[1] * y, F.p[2] + F.n[2] * y];
    };
    const nu = w > 0.1 ? 4 : 2, bone: Skin['bone'] = typeof B === 'function' ? (p) => B({ ...p, v: at(p.v) }) : B;
    s.film(f(0), nu, 3, { col: (p) => mixc(o.under, o.col, ss(0.05, 0.62, p.v)) /* painted shade where the plate before it lies on top */, col2: o.rim, pat: PAT.trim, a2: 0.87, uv: (p) => [0, Math.max(Math.abs(p.u - 0.5) * 2, p.v)], bone }); if (DETAIL.q > 1.3) s.film(f(0.012), nu, 3, { col: o.under, shade: 0.7, bone }, true);
  }
}
