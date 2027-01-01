/**
 * Thunder Spire (`leyden`): a thin stem of rain-washed stone that carries hoops of copper, each smaller than the one below, and a crystal that hangs in the middle of them. The hoops are the silhouette: seen from above, a cone of rings that turn. Nothing else on the board is made of copper.
 * 1 a stub with a tuning fork and one hoop · 2 a gate, a coil wound round the mast, two hoops, a lightning rod on its left shoulder · 3 a house whose roof has opened in four like a flower, three hoops that float, the crystal between them
 * 4a Stormcaller: a tall mast, five hoops and a small dark cloud that lives on top · 4b Ring of Thunder: broad and low, a wheel lying flat with eight rods that point outward · 5 awakened: the cloud is three units wide, lights up from within and rains a little.
 * The roof shuts when it is jammed. The rods of 4b spark the more the longer nobody has come: `ramp`.
 */
import type { Make, V3 } from '../make';
import { cloth, hot, metal, paint } from '../paint';
import { Q, R as RB, type TowerFx } from '../fx';
import type { Build, Frame, Rig } from '../rig';
import { hex, mixc, sd, ss, type SdfPrim } from '../../pests/sculpt';
import { TAU, back, boing, clamp01, droop, ease, kick } from './common';
import { COL, _a, _b, _c, on } from './play';
import { AWAKE, GOLD, LIGHT, ROOF, archWindow, awaken, awakenAnim, beacon, branchOf, breathe, buttress, crystal, face, foot, gate, glaze, lit, out, prism, sculpt, shaft, slab, streamer, tierOf, vein, type Light, type Quarry } from './masonry';

const C = LIGHT.storm, /** the heart: the same light, nearer to white, so that the top of the tower is its brightest spot */ BOLT: Light = { ...C, deep: '#8a70ff', mid: '#cdc2ff', tip: '#ffffff' };
/** stone that has been rained on for a thousand years: pearl grey, deep violet toward the ground */
const RAIN: Quarry = { hi: paint('#f6f3f4'), mid: paint('#d9d5de'), lo: paint('#a29db6'), dark: paint('#3a3466'), foot: paint('#87839d'), foot2: paint('#757190'), glaze: '#413c8c' };
/** copper, and what the weather makes of it */
const COPPER = metal('#d9693c', 0.78), PATINA = '#5fd0ae', CABLE = paint('#a24a34', 0.2), ROYAL = cloth('#3550dc', 0.5), HEM = cloth('#ff9a5c', 0.5);
/** what the view tells an awakened one beside the usual (contracts.md B9): `waking` 1 → 0 while it winds up. `acted` = seconds since the act landed; if nobody says, it is counted from the moment `waking` runs out */
export type Act = Frame & { waking?: number; acted?: number };
/** 0 → 1 while the great act winds up */
export const wound = (f: Act): number => (f.waking && f.waking > 0 ? ease(1 - f.waking) : 0);
const acts = new WeakMap<Rig, { w: number; a: number }>();
/** seconds since the great act landed. Ask once a frame */
export function landed(r: Rig, f: Act): number { let s = acts.get(r); if (!s) { s = { w: 0, a: 99 }; acts.set(r, s); } const w = f.waking ?? 0; if (s.w > 0 && w <= 0) s.a = 0; else s.a += f.dt; s.w = w; return f.acted ?? s.a; }

// ------------------------------------------------------------------ parts
/** hoop of copper lying flat round the origin; part of it has gone green. `balls` = knobs it can spark from */
function hoop(b: Make, r: number, w = 0.085, balls = 0): void {
  glaze(b, { lo: PATINA, k: 0.9, dir: [0.9, 0.1, 0.45], pow: 0.34 }, () => { b.lathe(COPPER, [[r - w, -w * 0.62], [r + w * 0.7, -w * 0.62], [r + w, 0], [r + w * 0.7, w * 0.62], [r - w, w * 0.62], [r - w, -w * 0.62]], 0, 0, 0, { seg: r > 1.2 ? 22 : r > 0.8 ? 19 : 15 }); });
  for (let i = 0; i < balls; i++) { const a = (i / balls) * TAU + 0.4; const k = w * 1.5; b.lathe(COPPER, [[0, -k], [k * 0.82, -k * 0.58], [k, 0], [k * 0.82, k * 0.58], [0, k]], Math.sin(a) * (r + w * 0.4), w * 0.2, Math.cos(a) * (r + w * 0.4), { seg: 7 }); }
}
/** hoops on joints h0… from below; [radius, height, width, knobs]. With `spoke` they are held, without they float */
function hoops(b: Make, L: readonly (readonly [number, number, number, number])[], spoke = 0): void { L.forEach(([r, y, w, n], i) => b.at([0, y, 0], () => b.part('h' + i, [0, 0, 0], () => { hoop(b, r, w, n); if (spoke) for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + i; b.stick(COPPER, 0.07, [Math.sin(a) * spoke, -0.1, Math.cos(a) * spoke], [Math.sin(a) * (r - 0.03), 0, Math.cos(a) * (r - 0.03)], { d: 0.06, edge: false }); } }))); }
/** collar where stone ends and copper begins */
const collar = (b: Make, r: number, y: number, h = 0.16): void => { b.facets(COPPER, 8, [[r, 0, 0.5], [r * 1.16, h * 0.35, 0.5], [r * 1.16, h * 0.75, 0.5], [r * 0.9, h, 0.5]], 0, y, 0); };
/** mast of stone with copper wound round it, from y up */
function wound_(b: Make, y: number, h: number, r0: number, r1: number, turns: number): void { glaze(b, { lo: RAIN.glaze, hi: '#fff4dc', k: 0.4, kh: 0.2 }, () => b.facets(RAIN.mid, 6, [[r0, 0], [r1, h]], 0, y, 0)); if (turns) b.coil(COPPER, (t) => r0 + (r1 - r0) * t + 0.02, 0.045, turns, h * 0.86, 0, y + h * 0.07, 0, { seg: 8 }); }
/** lightning rod on a shoulder of its own, stands on y 0: stone pier, three plates of glazed clay, a knob. Anchor `rod` */
function rod(b: Make, h: number, w = 0.2): void {
  const p = h * 0.56; glaze(b, { lo: RAIN.glaze, k: 0.66 }, () => { b.box(RAIN.foot, w * 2.1, 0.3, w * 2.1, 0, -0.08, 0, { b: 0.04, taper: 0.9 }); b.box(RAIN.mid, w * 1.5, p - 0.2, w * 1.5, 0, 0.2, 0, { b: 0.035, taper: 0.8 }); }); b.box(RAIN.hi, w * 1.62, 0.09, w * 1.62, 0, p - 0.02, 0, { b: 0.025 });
  b.rod(COPPER, 0.05, [0, p, 0], [0, h, 0], { seg: 6 }); for (let i = 0; i < 3; i++) b.lathe(ROOF.royal, [[0.04, 0], [0.19 - i * 0.03, 0.02], [0.19 - i * 0.03, 0.06], [0.05, 0.13]], 0, p + 0.1 + i * 0.15, 0, { seg: 9 }); b.ball(COPPER, 0.14, 0, h + 0.06, 0, { seg: 9 }); b.anchor('rod', 0, h + 0.1, 0);
}
/** cable that sags from a to e */
const cable = (b: Make, a: V3, e: V3, sag = 0.3): void => { const P: V3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (e[2] - a[2]) * t]); } b.tube(CABLE, 0.04, P, { raw: true, seg: 5 }); };
/** the crystal on its joint `ball`, middle at the origin */
const heart = (b: Make, h: number, r: number): void => { b.part('ball', [0, 0, 0], () => { crystal(b, BOLT, h, r, { float: true, glow: 0.36, idle: 0.82 }); b.anchor('ball', 0, h * 0.1, 0); b.anchor('muzzle', 0, h * 0.5, 0); }); };
/** two boards of a roof with eight sides, hinged at the eaves: q = which quarter. The hinge is the joint r0…r3, the boards lean to the middle when it is shut */
function petal(b: Make, q: number, r: number, h: number): void {
  const a = ((q + 0.5) / 4) * TAU, ap = r * Math.cos(Math.PI / 8), w = 2 * r * Math.sin(Math.PI / 8), l = Math.hypot(h, ap), lean = Math.atan(ap / h); // the middle of a quarter lies on a corner between two walls
  b.at([Math.sin(a) * r * 0.98, 0, Math.cos(a) * r * 0.98], () => b.part('r' + q, [0, 0, 0], () => b.at([0, 0, -r * 0.98], () => { for (const s of [1, -1]) out(b, [Math.sin((s * TAU) / 16) * ap, 0, Math.cos((s * TAU) / 16) * ap], (s * TAU) / 16, -lean, () => {
    glaze(b, { lo: '#2a1f96', hi: '#8fb6ff', k: 0.5, kh: 0.5 }, () => b.ext(ROOF.royal, [[-w / 2, 0], [w / 2, 0], [w * 0.46, l * 0.4], [s > 0 ? w * 0.16 : w * 0.3, l * 0.84], [s > 0 ? -w * 0.5 : w * 0.5, l * 1.06], [s > 0 ? -w * 0.3 : -w * 0.16, l * 0.84], [-w * 0.46, l * 0.4]], 0.085, { b: 0.025 })); b.box(COPPER, w * 1.06, 0.09, 0.13, 0, -0.045, 0.01, { b: 0.02 }); }); })), [0, a, 0]);
}
/** a small thundercloud, flat below, heaped above, slate on top and deep violet with a light in it underneath. About 1.8 k wide, its flat side at the origin. `eye` = a ring of cloud with a hole in the middle instead */
function cloud(b: Make, k: number, sx = 1, cell = 0.1, eye = false): void {
  const top = hex('#8d88bb'), mid = hex('#494282'), low = hex('#2c2066'), glow = hex('#8068ff'), skin = { col: (p: { x: number; y: number; z: number }) => mixc(mixc(mixc(glow, low, ss(-0.02, 0.1, p.y / k)), mid, ss(0.08, 0.34, p.y / k)), top, ss(0.34, eye ? 0.56 : 0.74, p.y / k)) };
  const E = (x: number, y: number, z: number, a: number, h: number, c: number): SdfPrim => ({ d: sd.ell([x * k * sx, y * k, z * k], [a * k * sx, h * k, c * k]), k: 0.03 * k, skin }), P: SdfPrim[] = [];
  if (eye) for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = [0.3, 0.2, 0.16, 0.25, 0.15, 0.2, 0.28, 0.17, 0.2, 0.27, 0.14, 0.19][i]; P.push(E(Math.sin(a) * 0.68, 0.13, Math.cos(a) * 0.68, 0.29, 0.13, 0.27), E(Math.sin(a) * 0.66, 0.12 + q * 0.7, Math.cos(a) * 0.66, q * 1.1, q, q)); if (i % 3 === 0) P.push(E(Math.sin(a + 0.4) * 0.97, 0.11, Math.cos(a + 0.4) * 0.97, 0.15, 0.1, 0.15)); }
  else P.push(E(0, 0.18, 0, 0.62, 0.18, 0.46), E(-0.52, 0.18, 0.08, 0.34, 0.19, 0.3), E(0.56, 0.16, -0.04, 0.3, 0.16, 0.28), E(0.1, 0.44, -0.06, 0.34, 0.36, 0.34), E(-0.3, 0.38, 0.04, 0.27, 0.27, 0.28), E(0.42, 0.32, 0.1, 0.23, 0.22, 0.23), E(0.02, 0.18, 0.36, 0.3, 0.17, 0.19), E(-0.34, 0.17, 0.3, 0.2, 0.15, 0.17), E(0.34, 0.16, 0.3, 0.19, 0.14, 0.15), E(-0.08, 0.2, -0.36, 0.36, 0.2, 0.2), E(0.16, 0.36, 0.24, 0.17, 0.17, 0.14));
  const w = eye ? 1.14 : 0.94; sculpt(b, (s) => { s.sdf(P, cell, [[-w * k * sx, -0.06 * k, -(eye ? w : 0.66) * k], [w * k * sx, (eye ? 0.66 : 0.86) * k, (eye ? w : 0.62) * k]]); }, 1, hot('#ffffff', 0.3, 0.06));
}
/** point of the crown: a stroke of lightning, cut from crystal */
const stroke = (b: Make) => (_i: number, big: boolean): void => { const s = big ? 0.36 : 0.23; glaze(b, { lo: C.mid, hi: C.tip, k: 0.6, kh: 0.8 }, () => b.ext(lit(C.mid, 0.3, 0.75), ([[-0.1, -0.1], [0.34, 0.95], [0.02, 0.86], [0.3, 1.9], [-0.42, 0.62], [-0.06, 0.7], [-0.34, -0.1]] as [number, number][]).map(([x, y]) => [x * s, y * s] as [number, number]), 0.1, { b: 0.02 })); };

// ------------------------------------------------------------------ life
/** hoops breathe: they sink while it draws breath, spring up one after the other when it lets go, and lie askew when it is stuck */
function animHoops(r: Rig, f: Frame, n: number, k = 1): void {
  const d = droop(f), w = wound(f); for (let i = 0; i < n; i++) { const h = r.j('h' + i), s = f.shot - 0.02 - i * 0.035, q = (i + 1) / n; h.ry = f.spin * (0.5 + i * 0.16) * (i % 2 ? -1 : 1); h.rx = (0.05 + 0.02 * i) * Math.sin(f.t * 0.8 + i * 1.9) * k + d * 0.16 * (i % 2 ? 1 : -1); h.rz = 0.05 * Math.cos(f.t * 0.7 + i * 1.3) * k + d * 0.13; h.y = k * 0.03 * Math.sin(f.t * 1.3 + i) - (f.ant * 0.13 + w * 0.2) * q - d * 0.24 * q * k + (s > 0 && s < 1 ? 0.3 * Math.sin(Math.min(1, s / 0.1) * 1.57) * boing(Math.max(0, s - 0.1), 7, 2.6) : 0) * (0.6 + 0.5 * q); h.s = 1 - 0.05 * (f.ant + w) + 0.1 * kick(s, 0.05, 0.12); }
}
/** the crystal: hangs, turns, shakes before it strikes */
function animHeart(r: Rig, f: Frame, k = 1): void { const c = r.j('ball'), d = droop(f), w = wound(f), a = Math.max(f.ant, w); c.ry = f.spin * 0.8; c.y = k * (0.06 * Math.sin(f.t * 1.5) - d * 0.3) + 0.14 * kick(f.shot, 0.04, 0.2); c.s = 1 + 0.16 * kick(f.shot, 0.03, 0.16) - 0.06 * a; c.x = a * 0.03 * Math.sin(f.t * 61); c.z = a * 0.03 * Math.cos(f.t * 53); c.rz = d * 0.25; }
/** four boards of the roof; 0 = shut, 1 = as open as it stands, more when it strikes, shut when it is stuck */
function animRoof(r: Rig, f: Frame, open: number): void { for (let i = 0; i < 4; i++) { const q = r.j('r' + i), s = f.shot - 0.01 - i * 0.012; q.rx = (open * (1 - clamp01(f.dis * 1.15)) + 0.03 * Math.sin(f.t * 1.1 + i * 1.6)) * (1 - 0.3 * Math.max(f.ant, wound(f))) + (s > 0 && s < 1.2 ? 0.5 * boing(s, 6, 3) * Math.min(1, s / 0.03) : 0); } }
/** sparks that jump between the knobs of the copper now and then, all of them together when it strikes */
function crackle(r: Rig, f: Frame, fx: TowerFx | null, tips: readonly string[], k: number): void {
  if (!on(r, f, fx)) return; const w = 1 - f.dis, ch = clamp01(f.shot / Math.max(0.3, f.period)), hit = f.shot < 0.17 ? 1 - f.shot / 0.17 : 0, a = Math.max(f.ant, wound(f)); r.at('ball', _a);
  if (hit > 0) { for (let i = 0; i < 3; i++) fx.sprite(Q.GLOW, _a, (2.1 - i * 0.6) * k * (0.8 + 0.4 * (1 - hit)), i > 1 ? C.pale : C.c, (0.3 + 0.2 * i) * hit * w, 0, 0, 0.3 + i * 0.05); for (let i = 0; i < 7; i++) { const q = i * 0.898 + f.seed * 2, l = (0.7 + 1.0 * (1 - hit)) * k; _b.set(_a.x + Math.sin(q) * l, _a.y + (i % 2 ? 0.35 : -0.15) * l, _a.z + Math.cos(q) * l); fx.ribbon(RB.ARC, _a, _b, null, 0.075 * k, 0.012, i % 2 ? C.pale : C.c, w, i * 0.31, 0.2 * k); } }
  tips.forEach((n, i) => { const tk = Math.floor(f.t * 8 + i * 1.7 + f.seed * 3), h = Math.abs(Math.sin(tk * 127.1 + i * 31.7) * 43758.5) % 1; if (h > 0.1 + 0.16 * ch + 0.7 * a && hit <= 0) return; r.at(n, _b); fx.ribbon(RB.ARC, _a, _b, null, 0.042 * k, 0.03 * k, i % 2 ? C.pale : C.c, w, i * 0.27 + f.seed, 0.15 * k); fx.sprite(Q.SPARK, _b, 0.24 * k, C.pale, w, 0, tk, 0.2); });
  if (a > 0.03) for (let i = 0; i < 6; i++) { const q = i * 1.05 + f.t * 6, u = (f.t * 2.6 + i / 6) % 1, d = (1 - u) * 1.3 * k; _b.set(_a.x + Math.sin(q) * d, _a.y + Math.cos(q * 1.3) * d * 0.5, _a.z + Math.cos(q) * d); fx.sprite(Q.MOTE, _b, 0.075 * k * Math.min(1, a * 2), i % 2 ? C.c : COL.white, w, 0, 0, 0.2); }
}
function wind(r: Rig, f: Frame, name = 'pen0', k = 1): void { const p = r.j(name); p.ry = 0.25 * Math.sin(f.t * 0.9 + k) + kick(f.shot, 0.03, 0.2) * 0.3; p.rz = 0.05 - droop(f) * 1.0 + 0.07 * Math.sin(f.t * 2.1 + k); }
/** the cloud: drifts on its tether, swells and sinks before the great act, flickers when it strikes. Lights from within through the heat of the tower */
function animCloud(r: Rig, f: Act, k: number): number { const c = r.j('cloud'), d = droop(f), w = wound(f), a = landed(r, f), blow = a < 2.2 ? Math.pow(Math.max(0, Math.sin(a * 25.13 + 0.5)), 4) * (1 - a / 2.6) : 0; c.x = 0.07 * k * Math.sin(f.t * 0.6); c.z = 0.05 * k * Math.cos(f.t * 0.47); c.y = 0.05 * k * Math.sin(f.t * 0.9) - d * 0.22 * k - w * 0.3; c.s = (1 - 0.16 * f.dis) * (1 + 0.22 * w + 0.06 * blow + 0.05 * kick(f.shot, 0.03, 0.2)); c.sy = 1 + 0.03 * Math.sin(f.t * 1.4) - 0.1 * f.ant; r.data.heat = Math.max(r.data.heat * 0.08, blow, w * 0.9) * (1 - f.dis); return a; }
/** sheet lightning inside the cloud: three places in its belly that flare up by turns, while it gathers and while it strikes */
function within(r: Rig, f: Frame, fx: TowerFx | null, k: number): void {
  const h = clamp01(r.data.heat * 1.15 - 0.15); if (!on(r, f, fx) || h < 0.02) return; const q = r.j('cloud').ry; for (let i = 0; i < 3; i++) { const s = Math.pow(0.5 + 0.5 * Math.sin(f.t * (13 + i * 4.3) + i * 2.1), 1.5), a = q + (i - 1) * 1.15; r.at('rain', _b); _b.x += Math.sin(a) * 0.8 * k; _b.z += Math.cos(a) * 0.55 * k; _b.y += (0.3 + 0.12 * i) * k; for (let j = 0; j < 2; j++) fx.sprite(Q.GLOW, _b, (j ? 0.5 : 0.95) * k * (0.8 + 0.3 * s), j ? C.pale : C.c, h * (0.2 + 0.6 * s), 0, 0, 0.7 * k + j * 0.05); }
}
/** the great act: eight bolts within two seconds, one after the other, from the belly of the cloud down to `targets` */
function bolts(r: Rig, f: Frame, fx: TowerFx | null, a: number): void {
  const i = Math.floor(a * 4), u = (a * 4 - i) / 0.7; if (!on(r, f, fx) || a >= 2 || u >= 1 || !f.nt) return; const g = f.targets[i % f.nt], k = (1 - u) * (1 - f.dis); r.at('rain', _a); _a.x += 0.8 * Math.sin(i * 2.4); _a.z += 0.4 * Math.cos(i * 2.4);
  fx.ribbon(RB.ARC, _a, g, null, 0.2, 0.09, C.c, k, i * 0.37 + 0.1, 0.6); fx.ribbon(RB.ARC, _a, g, null, 0.07, 0.04, C.pale, k, i * 0.53 + 0.3, 0.9); for (let j = 0; j < 3; j++) { const q = j * 2.1 + i; _b.set(g.x + Math.sin(q) * (0.6 + u), g.y + 0.25, g.z + Math.cos(q) * (0.6 + u)); fx.ribbon(RB.ARC, g, _b, null, 0.06, 0.01, C.pale, k, q, 0.2); }
  _b.set(g.x, g.y - 0.4, g.z); fx.sprite(Q.RING, _b, 0.4 + 1.5 * u, C.c, k, 0, 0, 0.3 * (1 - u) + 0.04); fx.sprite(Q.GLOW, g, 1.5, C.c, 0.5 * k, 0, 0, 0.3);
}
/** a little rain under it, w wide, from y down */
function rain(r: Rig, f: Frame, fx: TowerFx | null, n: number, y: number, w: number, l: number): void { if (!on(r, f, fx)) return; const o = r.root.position; for (let i = 0; i < n; i++) { const q = f.t * 1.35 + i * 0.618, u = q % 1, g = i * 2.4 + Math.floor(q) * 1.9, e = w * Math.sqrt(((i * 0.37 + Math.floor(q) * 0.21) % 1)); _b.set(o.x + Math.sin(g) * e, o.y + y - u * l, o.z + Math.cos(g) * e * 0.7); _c.copy(_b); _c.y -= 0.34; _c.x += 0.05; fx.ribbon(RB.THREAD, _b, _c, null, 0.022, 0.012, C.pale, 0.75 * Math.sin(u * Math.PI) * (1 - f.dis), i); } }

export const leyden: Build = (b, v) => {
  const t = tierOf(v), br = branchOf(v), R = RAIN;
  if (t === 1) {
    const y0 = foot(b, v, R, C, { marks: true, rock: 2.1 }), H = 1.06, top = y0 + H; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.68, r1: 0.38, skip: [0, 1, 7] }); face(b, 0.57, 0, y0 + 0.4, () => archWindow(b, 0.25, 0.46, C, R.hi), 0.22); });
    b.drop(2, () => { collar(b, 0.38, top); // a tuning fork: two straight prongs that end in knobs, one longer than the other
      for (const [s, h] of [[1, 0.98], [-1, 1.34]] as const) { b.stick(COPPER, 0.13, [s * 0.12, top + 0.08, 0], [s * 0.46, top + 0.4, 0]); b.stick(COPPER, 0.11, [s * 0.46, top + 0.34, 0], [s * 0.46, top + h, 0]); b.ball(COPPER, 0.155, s * 0.46, top + h + 0.05, 0, { seg: 9 }); b.anchor(s > 0 ? 'k0' : 'k1', s * 0.46, top + h + 0.06, 0); } });
    b.drop(3, () => hoops(b, [[0.74, top + 0.3, 0.085, 3]], 0.36)); b.drop(4, () => b.at([0, top + 0.84, 0], () => heart(b, 0.96, 0.19))); b.light = { anchor: 'ball', color: C.lamp, intensity: 3, radius: 5, night: 1 };
    return (r, f, fx) => { breathe(r, f); animHoops(r, f, 1, 0.5); r.j('h0').rx *= 0.3; animHeart(r, f, 0.7); crackle(r, f, fx, ['k0', 'k1'], 0.8); beacon(r, f, fx, 'ball', C, 1.2); };
  }
  if (t === 2) {
    const y0 = foot(b, v, R, C, { steps: true }), H = 1.66, top = y0 + H, m = 1.1; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.8, r1: 0.46, skip: [0, 1, 7] }); face(b, 0.8, 0, y0, () => gate(b, R, C, t)); });
    b.drop(2, () => { collar(b, 0.46, top, 0.2); wound_(b, top + 0.16, m, 0.25, 0.15, 7); }); b.drop(3, () => hoops(b, [[0.92, top + 0.42, 0.1, 4], [0.6, top + 0.94, 0.085, 3]], 0.2)); b.drop(4, () => b.at([0, top + m + 0.56, 0], () => heart(b, 1.0, 0.2)));
    b.drop(3, () => { b.at([-1.08, 0, 0.12], () => rod(b, 1.95)); cable(b, [-1.06, 2.0, 0.1], [-0.46, top + 0.1, 0.04], 0.24); b.at([-1.08, 1.72, 0.12], () => b.part('pen0', [0, 0, 0], () => streamer(b, ROYAL, -1.05, 0.4, HEM))); });
    b.part('spark', [0, 0, 0], () => b.ball(lit(C.tip, 0.5, 0.9), 0.11, 0, 0, 0, { seg: 8 })); b.anchor('k0', 0.9, top + 0.42, 0.2); b.anchor('k1', -0.2, top + 0.94, 0.58); b.light = { anchor: 'ball', color: C.lamp, intensity: 4, radius: 5, night: 1 };
    const Y = [top + 0.42, top + 0.94, top + m + 0.5]; return (r, f, fx) => {
      breathe(r, f); animHoops(r, f, 2, 0.35); animHeart(r, f, 0.7); wind(r, f); crackle(r, f, fx, ['rod', 'k0', 'k1'], 0.9); beacon(r, f, fx, 'ball', C, 1.6);
      // a ball of light climbs from hoop to hoop while it loads, and is in the crystal when it strikes
      const u = f.shot < f.period + 0.5 ? clamp01(f.shot / f.period) : (f.t * 0.35) % 1, q = u * 2, i = Math.min(1, Math.floor(q)), e = ease(q - i), s = r.j('spark'), rad = [0.92, 0.6, 0.02], a = f.spin * 2.2, d = rad[i] + (rad[i + 1] - rad[i]) * e; s.x = Math.sin(a) * d; s.z = Math.cos(a) * d; s.y = Y[i] + (Y[i + 1] - Y[i]) * e + 0.06; s.s = (1 - f.dis) * Math.min(1, u * 9) * (1 - 0.8 * clamp01((u - 0.93) * 14)) + 0.001;
    };
  }
  if (t === 3) {
    const y0 = foot(b, v, R, C, { steps: true }), H = 1.68, top = y0 + H, yr = top + 0.66; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.82, r1: 0.6, skip: [0, 1, 7] }); face(b, 0.82, 0, y0, () => gate(b, R, C, t)); });
    b.drop(2, () => { glaze(b, { lo: R.glaze, k: 0.4 }, () => b.facets(R.lo, 8, [[0.58, 0, 0.5], [0.78, 0.2, 0.5]], 0, top - 0.16, 0)); slab(b, R.hi, 8, 0.82, 0.1, top + 0.02); glaze(b, { lo: R.glaze, k: 0.25 }, () => prism(b, R.mid, 8, 0.7, 0.7, 0.62, top + 0.08)); for (const i of [0, 1, 7, 2, 6]) face(b, 0.7, i, top + 0.16, () => archWindow(b, 0.24, 0.42, C, R.hi, false)); b.lathe(lit(C.deep, 0.2, 0.7), [[0, 0], [0.62, 0]], 0, yr + 0.02, 0, { seg: 8, edge: false }); });
    b.at([0, yr, 0], () => b.drop(3, () => { for (let q = 0; q < 4; q++) petal(b, q, 0.86, 0.82); })); b.drop(4, () => hoops(b, [[1.26, yr + 0.3, 0.1, 4], [0.94, yr + 1.16, 0.09, 4], [0.6, yr + 1.66, 0.08, 3]])); b.drop(5, () => b.at([0, yr + 1.16, 0], () => heart(b, 1.7, 0.3)));
    b.drop(3, () => { b.at([-1.14, 0, 0.1], () => rod(b, 2.7, 0.22)); cable(b, [-1.12, 2.74, 0.08], [-0.72, top + 0.56, 0.04], 0.34); b.at([-1.14, 2.3, 0.1], () => b.part('pen0', [0, 0, 0], () => streamer(b, ROYAL, -1.3, 0.46, HEM))); });
    b.anchor('k0', 1.24, yr + 0.3, 0.3); b.anchor('k1', -0.4, yr + 1.16, 0.84); b.anchor('k2', 0.3, yr + 1.66, 0.5); b.light = { anchor: 'ball', color: C.lamp, intensity: 7, radius: 6, night: 0.7 };
    return (r, f, fx) => { breathe(r, f); animHoops(r, f, 3); animHeart(r, f); animRoof(r, f, 0.82); wind(r, f); crackle(r, f, fx, ['rod', 'k0', 'k1', 'k2'], 1); beacon(r, f, fx, 'ball', C, 1.9); };
  }
  const K = t === 5 ? AWAKE : 1;
  if (br === 1) { // ---- Stormcaller
    const y0 = foot(b, v, R, C, { steps: true }), H = 1.86, top = y0 + H, m = 1.96, yc = top + m + 0.34; b.at([0, 0, 0], () => {
      b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.82, r1: 0.48, skip: [0, 1, 7], bands: 1 }); face(b, 0.82, 0, y0, () => gate(b, R, C, t)); for (const i of [3, 5]) b.at([Math.sin((i / 8) * TAU) * 0.74, y0, Math.cos((i / 8) * TAU) * 0.74], () => buttress(b, R, 0.28, H * 0.78, 0.36), [0, (i / 8) * TAU, 0]); if (t === 5) for (const i of [1, 6, 7]) vein(b, C, 0.82, 0.48, i, y0 + 0.2, H * 0.78, i); });
      b.drop(2, () => { collar(b, 0.48, top, 0.2); wound_(b, top + 0.16, m - 0.2, 0.27, 0.12, 10); }); b.drop(3, () => hoops(b, [[1.3, top + 0.3, 0.11, 5], [1.08, top + 0.72, 0.1, 4], [0.86, top + 1.12, 0.09, 4], [0.65, top + 1.5, 0.08, 3], [0.46, top + 1.84, 0.07, 3]])); b.drop(4, () => b.at([0, yc - 0.3, 0], () => heart(b, 0.9, 0.2)));
      b.drop(5, () => b.at([0, yc, 0], () => b.part('cloud', [0, 0, 0], () => { b.anchor('rain', 0, 0.05, 0); if (t === 5) cloud(b, 1.5, 1.08, 0.14); else cloud(b, 1.1, 1, 0.1); })));
      b.drop(3, () => { b.at([-1.16, 0, 0.1], () => rod(b, 2.5, 0.22)); cable(b, [-1.14, 2.5, 0.08], [-0.46, top + 0.1, 0.04], 0.3); b.at([-1.16, 2.1, 0.1], () => b.part('pen0', [0, 0, 0], () => streamer(b, ROYAL, -1.3, 0.46, HEM))); });
    }, undefined, K); [[1.28, 0.3, 0.3], [-0.5, 0.72, 0.95], [0.3, 1.12, 0.8], [-0.6, 1.5, 0.2]].forEach(([x, y, z], i) => b.anchor('k' + i, x * K, (top + y) * K, z * K));
    if (t === 5) awaken(b, C, R, { y: (yc + 1.12) * K, r: 0.66, waist: 1.86, wr: 1.85, crown: stroke(b), ring: COPPER }); else b.light = { anchor: 'ball', color: C.lamp, intensity: 7, radius: 7, night: 0.7 };
    return (r, f, fx) => { breathe(r, f, 0.5); animHoops(r, f, 5); animHeart(r, f, 0.6); const a = animCloud(r, f, t === 5 ? 1.5 : 1); wind(r, f); crackle(r, f, fx, ['rod', 'k0', 'k1', 'k2', 'k3'], 1.1); beacon(r, f, fx, 'ball', C, t === 5 ? 1.6 : 2.0); if (t === 5) { within(r, f, fx, 1.2); bolts(r, f, fx, a); rain(r, f, fx, 11, yc * K + 0.05, 1.25, 2.2); awakenAnim(r, f, fx, C); } };
  }
  // ---- Ring of Thunder
  const y0 = foot(b, v, R, C, { steps: true }), H = 1.86, top = y0 + H, yw = top + 1.16, N = 8; b.at([0, 0, 0], () => {
    b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.88, r1: 0.7, skip: [0, 1, 2, 7], bands: 1 }); face(b, 0.88, 0, y0, () => gate(b, R, C, t)); face(b, 0.8, 7, y0 + 1.0, () => archWindow(b, 0.27, 0.52, C, R.hi), 0.1); for (const i of [2, 3, 5, 6]) b.at([Math.sin((i / 8) * TAU) * 0.8, y0, Math.cos((i / 8) * TAU) * 0.8], () => buttress(b, R, 0.28, H * 0.86, 0.34), [0, (i / 8) * TAU, 0]); if (t === 5) for (const i of [1, 4, 7]) vein(b, C, 0.88, 0.7, i, y0 + 0.2, H * 0.78, i); });
    b.drop(2, () => { glaze(b, { lo: R.glaze, k: 0.4 }, () => b.facets(R.lo, 8, [[0.68, 0, 0.5], [1.0, 0.28, 0.5]], 0, top - 0.12, 0)); slab(b, R.hi, 8, 1.06, 0.12, top + 0.14, 0.04); b.facets(GOLD, 8, [[1.06, 0, 0.5], [1.085, 0.015, 0.5], [1.06, 0.045, 0.5]], 0, top + 0.18, 0);
      glaze(b, { lo: '#2a1f96', hi: '#8fb6ff', k: 0.5, kh: 0.5 }, () => b.facets(ROOF.royal, 8, [[1.0, 0, 0.5], [0.72, 0.2, 0.5], [0.42, 0.52, 0.5], [0.27, 0.74, 0.5]], 0, top + 0.26, 0)); b.facets(COPPER, 8, [[1.0, -0.03, 0.5], [1.05, 0, 0.5], [1.0, 0.08, 0.5]], 0, top + 0.26, 0); collar(b, 0.27, top + 0.96, 0.14); });
    b.drop(4, () => b.at([0, yw + 0.5, 0], () => heart(b, 1.9, 0.36)));
    b.drop(3, () => b.at([0, yw, 0], () => b.part('wheel', [0, 0, 0], () => { hoop(b, 1.16, 0.13, 0); b.at([0, 0.06, 0], () => b.part('h0', [0, 0, 0], () => hoop(b, 0.74, 0.08, 4)));
      for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * TAU, big = i % 2 === 0, l = big ? 0.62 : 0.44; out(b, [Math.sin(a) * 1.16, 0, Math.cos(a) * 1.16], a, 0, () => b.part('p' + i, [0, 0, 0], () => b.at([0, 0, 0], () => { b.facets(COPPER, 6, [[0.13, -0.16], [0.13, 0.1], [0.07, 0.16], [0.06, l]]); b.lathe(ROOF.royal, [[0.06, 0], [0.17, 0.02], [0.17, 0.07], [0.06, 0.12]], 0, 0.2, 0, { seg: 9 }); if (big) b.lathe(ROOF.royal, [[0.06, 0], [0.14, 0.02], [0.14, 0.07], [0.06, 0.12]], 0, 0.37, 0, { seg: 9 }); b.ball(COPPER, big ? 0.16 : 0.13, 0, l + 0.06, 0, { seg: 9 }); b.anchor('k' + i, 0, l + 0.2, 0); }, [1.28, 0, 0]))); } }, [0.07, 0, 0.05])));
    b.drop(5, () => b.at([-0.94, top + 0.24, 0.3], () => { b.rod(COPPER, 0.04, [0, 0, 0], [0, 0.5, 0], { seg: 5 }); b.at([0, 0.46, 0], () => b.part('pen0', [0, 0, 0], () => streamer(b, ROYAL, -1.0, 0.36, HEM))); }));
    if (t === 5) b.at([0, yw + 0.86, 0], () => b.part('cloud', [0, 0, 0], () => { b.anchor('rain', 0, 0.05, 0); cloud(b, 1.22, 1, 0.13, true); }));
  }, undefined, K);
  if (t === 5) awaken(b, C, R, { y: (yw + 1.95) * K, r: 0.66, waist: 1.6, wr: 1.85, crown: stroke(b), ring: COPPER }); else b.light = { anchor: 'ball', color: C.lamp, intensity: 7, radius: 7, night: 0.7 };
  const tips = Array.from({ length: N }, (_, i) => 'k' + i);
  return (r, f, fx) => {
    breathe(r, f, 0.5); animHoops(r, f, 1); animHeart(r, f); const a = animCloud(r, f, 1.3); wind(r, f); const w = r.j('wheel'), d = droop(f), sv = f.tower ? 0.6 * f.ramp * f.ramp : 0.35, g = wound(f); w.ry = f.spin * 0.22 + f.whirl * 0.5; w.y = 0.05 * Math.sin(f.t * 1.1) - d * 0.36 - 0.14 * Math.max(f.ant, g) + (f.shot < 1.2 ? 0.22 * boing(f.shot, 6, 2.6) * Math.min(1, f.shot / 0.04) : 0); w.rx = d * 0.16 + 0.03 * Math.sin(f.t * 0.7); w.rz = d * 0.1;
    for (let i = 0; i < N; i++) { const p = r.j('p' + i); p.rx = 0; p.s = 1 + 0.16 * kick(f.shot - (i % 2) * 0.03, 0.04, 0.14) - 0.06 * f.ant; p.rx = d * 0.3 - 0.12 * Math.max(f.ant, g); }
    crackle(r, f, fx, [], 1.2);
    if (on(r, f, fx)) { // what has been saved runs round the wheel from knob to knob, more of it the longer it has waited; then all of it at once
      const hit = f.shot < 0.2 ? 1 - f.shot / 0.2 : 0, go = Math.max(sv, f.ant, g); for (let i = 0; i < N; i++) { const tk = Math.floor(f.t * 9 + i * 0.37), h = Math.abs(Math.sin(tk * 91.7 + i * 17.3) * 43758.5) % 1; r.at(tips[i], _a); if (h < go * 0.8 || hit > 0) { r.at(tips[(i + 1) % N], _b); fx.ribbon(RB.ARC, _a, _b, null, 0.04, 0.04, i % 2 ? C.pale : C.c, 1 - f.dis, i * 0.3, 0.13); } if (go > 0.3) fx.sprite(Q.SPARK, _a, 0.2 * go + 0.3 * hit, C.pale, 1 - f.dis, 0, tk * 0.7 + i, 0.25); if (hit > 0) { const o = r.root.position; _b.set(_a.x + (_a.x - o.x) * 0.9 * (1.3 - hit), _a.y - 0.5 * (1.3 - hit), _a.z + (_a.z - o.z) * 0.9 * (1.3 - hit)); fx.ribbon(RB.ARC, _a, _b, null, 0.1, 0.02, C.c, 1, i * 0.7, 0.2); } }
      if (f.shot < 0.45) { const o = r.root.position, u = f.shot / 0.45; _a.set(o.x, o.y + 0.14, o.z); fx.sprite(Q.RING, _a, 1.5 + 4.2 * back(u, 0), C.c, 1 - u, 0, 0, 0.26 * (1 - u) + 0.04); } }
    beacon(r, f, fx, 'ball', C, 2.0); if (t === 5) { r.j('cloud').ry = -f.spin * 0.3; within(r, f, fx, 1.2); bolts(r, f, fx, a); rain(r, f, fx, 9, (yw + 0.9) * K, 1.2, 1.5); awakenAnim(r, f, fx, C); }
  };
};
