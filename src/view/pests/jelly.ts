/**
 * Everything made of jelly: one skin you can look into, and one way to hop. For slimes of any kind, size and colour.
 *
 *   const s = new Sculpt(), body = jellySkin({ col: AQUA, deep: BLUE, star: [0.22, 0.08], hue: 0.12 });
 *   const b = blob(s, { rad: [[0, 0.27], [0.14, 0.30], [0.34, 0.17], [0.62, 0]], bend: { from: 0.38, turn: 1.9 } }, body);     // a drop: one lathed surface whose tip curls over
 *   jellyFace(s, b, { eye: {…}, mouth: {…} }, body);
 *   pose(r, v) { const h = hop(r, v, { stride: 0.72, leap: 0.3, top: 0.2 }); wag(r, v, 3, 2, b.neck, h); }                       // writes bones 0 ground, 1 body, 2 upper half, 3 tip
 *
 * The splinter of a star inside is not geometry: the shader (PAT.jelly) follows the ray of sight into the body, so it turns, glows and lies deep inside from every angle, for the price of one surface.
 */
import { clamp01, lerp } from '@/core/math';
import { chomp, cycle, ease, flinch, fract, popping } from './anim';
import type { Rig } from './rig';
import { far, PAT, prof, ss, type BoneW, type Col, type Sculpt, type Skin, type V3 } from './sculpt';
import type { PestView } from './types';

export interface JellyOpts { col: Col; /** the same colour where it is thick: darker, more saturated, a step toward blue */ deep: Col; /** height and size of the star inside */ star: [number, number]; /** hue of the star 0..1 (gold 0.12, ice 0.52, rose 0.92) */ hue?: number; /** small ones circle the big one: it will split */ brood?: boolean; /** how far individuals drift in hue, radians up to 0.9 */ vary?: number }
export const jellySkin = (o: JellyOpts): Skin => ({ col: o.col, col2: o.deep, pat: PAT.jelly, uv: () => o.star, a2: (o.brood ? 0.5 : 0) + 0.49 * clamp01(o.vary ?? 0), gloss: o.hue ?? 0.12 });
export interface Blob { /** the skin in front at x and height y: where it is and how it faces */ at(x: number, y: number): { p: V3; n: V3; yaw: number; pitch: number }; /** which bones a height hangs on */ bones(y: number): BoneW; /** where the tip is joined on */ neck: V3; /** end of the tip */ tip: V3 }
/** A drop of jelly: `rad` = [way along the middle line from the ground, half width]. From `bend.from` on the middle line turns over (`turn` radians, backwards; `side` leans it to the left). Bones 1 body, 2 upper half, 3 tip. */
export function blob(s: Sculpt, o: { rad: [number, number][]; bend: { from: number; turn: number; side?: number; pow?: number }; n?: number; m?: number; /** how far up the lower half reaches, as shares of bend.from */ mix?: [number, number] }, skin: Skin): Blob {
  const L = o.rad[o.rad.length - 1][0], B = o.bend, rad = prof(o.rad), N = 64, pts: V3[] = [[0, B.from, 0]], [m0, m1] = o.mix ?? [0.30, 0.92]; for (let i = 1; i <= N; i++) { const a = B.turn * Math.pow((i - 0.5) / N, B.pow ?? 1.3), h = (L - B.from) / N, q = pts[i - 1]; pts.push([q[0] + Math.sin(a) * h * (B.side ?? 0), q[1] + Math.cos(a) * h, q[2] - Math.sin(a) * h]); }
  const line = (l: number): V3 => { if (l <= B.from) return [0, l, 0]; const f = ((l - B.from) / (L - B.from)) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }, bones = (l: number): BoneW => (l < B.from ? [1, 2, ss(B.from * m0, B.from * m1, l)] : [2, 3, ss(B.from, lerp(B.from, L, 0.7), l)]);
  const fold = (t: number): number => L * (t < 0.06 ? (t / 0.06) * 0.006 : lerp(0.006, 1, (t - 0.06) / 0.94)); // the first ring is the sole
  s.loft({ path: (t) => line(fold(t)), sec: (t) => { const q = t < 0.06 ? rad(0) * lerp(0.55, 0.93, t / 0.06) : rad(fold(t)) * (t < 0.1 ? 0.97 : 1); return [q, q]; }, n: o.n ?? 18, m: o.m ?? 18, up: [0, 0, 1], ts: 'lin' }, { ...skin, bone: (p) => bones(fold(p.v)) });
  return { at: (x, y) => { const r = rad(y), z = Math.sqrt(Math.max(1e-4, r * r - x * x)), e = 1e-3, k = (rad(y + e) - rad(y - e)) / (2 * e), l = Math.hypot(r, r * k), n: V3 = [x / l, (-r * k) / l, z / l]; return { p: [x, y, z], n, yaw: Math.atan2(n[0], n[2]), pitch: Math.asin(n[1]) }; }, bones, neck: [0, B.from, 0], tip: pts[N] };
}
/** A lock of jelly that grows out of a body: wide where it leaves, a point where it ends. For ears, horns, drips and waves. */
export function lock(s: Sculpt, path: V3[], r: number, skin: Skin, from: number, bone: number, o: { n?: number; m?: number; flat?: number } = {}): void {
  s.loft({ path, sec: (t) => { const q = r * (1.55 * Math.exp(-t * 7) + 0.98 * Math.pow(1 - t, 0.85)); return [q, q * (o.flat ?? 1)]; }, n: o.n ?? 9, m: o.m ?? 9, ts: 'lin' }, { ...skin, bone: (p) => [from, bone, ss(0.12, 0.55, p.v)] });
}

/** Two eyes and a mouth on the skin of a blob. */
export function jellyFace(s: Sculpt, b: Blob, o: { eye: { x: number; y: number; r: [number, number]; iris: Col; lid: Col; slant?: number; kind?: number }; mouth?: { y: number; r: [number, number]; /** 1 or 2 */ fangs?: number }; blush?: Col }, skin: Skin): void {
  const star = skin.uv!({ x: 0, y: 0, z: 0, u: 0, v: 0 }), vary = ((skin.a2 as number) * 2) % 1 > 0.02, e = o.eye, sink = (q: { p: V3; n: V3 }, k: number): V3 => [q.p[0] + q.n[0] * k, q.p[1] + q.n[1] * k, q.p[2] + q.n[2] * k];
  for (const d of [1, -1]) { const q = b.at(e.x * d, e.y), bone = (): BoneW => b.bones(e.y); s.lens(sink(q, -e.r[0] * 0.10), [e.r[0], e.r[1], e.r[0] * 0.40], q.yaw * 0.85, q.pitch * 0.8, { col: e.iris, col2: e.lid, gloss: Math.max(0.02, e.slant ?? 0.15) * d, pat: e.kind ?? PAT.bead, bone }, 14, 2);
    if (o.blush) { const k = b.at((e.x + e.r[0] * 1.15) * d, e.y - e.r[1] * 1.02); s.lens(sink(k, -0.004), [e.r[0] * 0.52, e.r[0] * 0.26, 0.012], k.yaw, k.pitch, { col: o.blush, bone: () => b.bones(k.p[1]) }, 9, 1); } }
  if (o.mouth) { const m = o.mouth, q = b.at(0, m.y), v0 = s.count; s.lens(sink(q, -m.r[1] * 0.02), [m.r[0], m.r[1], m.r[1] * 0.16], q.yaw, q.pitch, { col: skin.col, col2: skin.col2, /* the skin round the mouth goes on: see PAT.mouth */ gloss: star[0], a2: (m.fangs === 2 ? 1 : 0.5) + (vary ? (m.fangs === 2 ? -0.1 : 0.1) : 0), pat: PAT.mouth, bone: () => b.bones(m.y) }, 12, 2);
    const out = (far() ? 0.08 : 0.04) * m.r[0]; for (let i = v0; i < s.count; i++) { const k = i * 3, w = b.at(s.pos[k], s.pos[k + 1]); for (let j = 0; j < 3; j++) { s.pos[k + j] = w.p[j] + w.n[j] * out; s.nrm[k + j] = w.n[j]; } } /* wrapped round the body like a drawing on the skin: it never sticks out, from no side */ }
}

// One hop, drawn in keys: gather – shoot up – hang – stretch for the ground – splat – wobble.
const OFF = 0.30, ON = 0.84;
const STRETCH = cycle([[0.02, 1.10], [0.11, 0.94], [0.235, 0.66], [0.33, 1.26], [0.57, 0.97], [0.79, 1.20], [0.895, 0.58]]);
const LEAN = cycle([[0.02, 0.04], [0.20, 0.10], [0.33, -0.26], [0.57, 0.02], [0.80, 0.26], [0.92, 0.05]]);
export interface Hop { /** height of the jump 0..1 */ up: number; /** phase 0..1 */ c: number; /** stretch now and a moment ago: what hangs on it follows later */ sy: number; late: number }
const H: Hop = { up: 0, c: 0, sy: 1, late: 1 };
/** Ground, body and upper half of something soft that hops. `top` = height where the upper half begins. On the ground it stays where it landed; all the way is made in the air. */
export function hop(r: Rig, v: PestView, o: { stride: number; leap: number; top: number; /** 1 = water, 0.4 = stiff */ soft?: number }): Hop {
  const k = o.soft ?? 1, run = v.run, born = v.age < 0.36 ? 0.35 + 0.65 * ease(v.age / 0.36) : 1, t = v.clock, sd = v.seed * 9; r.root(0, v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.scale * born);
  const c = fract(v.walk / (o.stride * v.scale) + v.seed), a = clamp01((c - OFF) / (ON - OFF)), up = 4 * a * (1 - a); let y = up * o.leap * run, tz = (a - c + 0.07) * o.stride * 0.62 * run;
  const idle = (x: number): number => 1 + (0.045 * Math.sin(x * 2.5 + sd) + 0.016 * Math.sin(x * 5.0 + sd * 2)) * (1 - run); let sy = idle(t) + (STRETCH(c) - 1) * run * k, late = idle(t - 0.16) + (STRETCH(c - 0.055) - 1) * run * k, rx = LEAN(c) * run, rz = Math.sin(t * 1.6 + sd) * 0.045 * (1 - 0.5 * run) - v.turn * 0.035 * run, ry = v.confuse * Math.sin(t * 3) * 0.5;
  if (v.attack > 0.01) { const s = chomp(v) * v.attack; sy += s < 0 ? 0.34 * s : 0.30 * s; tz += s > 0 ? 0.30 * s : 0.13 * s; y += s > 0 ? 0.16 * s : 0; rx += s > 0 ? 0.34 * s : 0.20 * s; late -= 0.20 * s; }
  const f = flinch(v); sy -= 0.34 * f; late += 0.26 * f; rz += 0.16 * f * v.deathDir; tz -= 0.12 * f;
  if (v.sleep > 0) { const q = 0.26 + 0.06 * Math.sin(t * 3); sy = lerp(sy, 1 - q, v.sleep); late = lerp(late, 1 - 0.26 - 0.06 * Math.sin(t * 3 - 0.6), v.sleep); } if (v.stun > 0) { rz += Math.sin(t * 6) * 0.20 * v.stun; rx += Math.cos(t * 6) * 0.10 * v.stun; late += 0.08 * Math.sin(t * 12) * v.stun; }
  let sx = 1 / Math.sqrt(Math.max(0.42, sy)); if (v.death >= 0) { const p = popping(v.death); sx = p.sx; sy = late = p.sy; y = p.y; rx = 0; tz = 0; }
  r.joint(1, 0, 0, 0.02, 0, rx * 0.55, ry, rz, 0, y, tz, sx, sy, sx); const q = late / sy, side = 1 / Math.sqrt(Math.max(0.5, q)); r.joint(2, 1, 0, o.top, 0, rx * 0.75 + (sy - late) * 0.35 * run, 0, rz * 0.9 + Math.sin(t * 1.6 + sd - 0.7) * 0.05 * (1 - run), 0, 0, 0, side, q, side);
  H.up = up * run; H.c = c; H.sy = sy; H.late = late; return H;
}
/** A tip, curl or ear on a soft body: falls behind, whips past, settles. `at` = where it is joined on. */
export function wag(r: Rig, v: PestView, i: number, parent: number, at: V3, h: Hop, o: { amp?: number; lag?: number; side?: number; grow?: number } = {}): void {
  const amp = o.amp ?? 1, lag = o.lag ?? 0.14, d = o.side ?? 0, t = v.clock, was = STRETCH(h.c - lag) - STRETCH(h.c - lag - 0.07), c = Math.cos(v.yaw), s = Math.sin(v.yaw), wx = (c * v.swX - s * v.swZ) * 0.5, wz = (s * v.swX + c * v.swZ) * 0.5; // the spring of the live view, turned into its own frame
  const fx = (1.9 * was * v.run + 0.10 * Math.sin(t * 2.5 + v.seed * 9 + d)) * amp + 0.25 * flinch(v) + 0.35 * v.sleep + wz, g = 1 + (STRETCH(h.c - lag) - 1) * 0.5 * v.run * (o.grow ?? 1);
  r.joint(i, parent, at[0], at[1], at[2], fx, 0, -d * (0.9 * was * v.run * amp + 0.35 * v.sleep) + 0.12 * Math.sin(t * 1.9 + v.seed * 7 + d * 2) * amp - wx, 0, 0, 0, 1 / Math.sqrt(Math.max(0.6, g)), g);
}
/** A drop that leaves the body at the splat, flies and is swallowed again. `dir` = which way it is thrown, in turns. */
export function drop(r: Rig, v: PestView, i: number, rest: V3, dir: number, h: Hop, o: { out: number; high: number }): void {
  const q = fract(h.c - 0.88 - 0.03 * Math.sin(dir * 40)) / 0.50; if (q >= 1 || v.run < 0.3 || v.death >= 0) { r.hide(i); return; }
  const a = dir * 6.2832, e = o.out * (0.55 + 0.55 * q) * v.run, k = Math.min(1, q * 8) * (1 - 0.75 * q * q); r.joint(i, 0, rest[0], rest[1], rest[2], 0, 0, 0, Math.sin(a) * e - rest[0], 0.06 + o.high * 4 * q * (1 - q) - rest[1], Math.cos(a) * e - rest[2], k, k * (1 + 0.5 * Math.abs(1 - 2 * q)));
}
