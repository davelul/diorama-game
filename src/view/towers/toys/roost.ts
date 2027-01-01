/**
 * Dragon roost: a stand of six-sided basalt that a dragon has chosen, fire deep between its columns, and the builders' masonry that has been grafted on in thanks. Above it lives a dragon (drake.ts), and it grows: so do the perch, the wings and the hoard.
 * 1 a few columns, a nest of branches, a cub and an egg · 2 a gate in the rock, a taller stand, a young dragon · 3 a tower with a banner whose top has split into columns, a grown one with its wings open
 * 4a the old one on its hoard, behind it columns that fan out like the pipes of an organ · 4b two sisters, violet and sea green, on a high and a low perch, who fly in turn · 5 awakened.
 * Not in the game yet. `shot` = seconds since it took off: it is back on its nest after FLIGHT seconds. In play the flight will follow the sim; `flightPath` is the only thing to replace.
 */
import * as THREE from 'three';
import type { Make, V3 } from '../make';
import { paint, wood } from '../paint';
import { Q, type TowerFx } from '../fx';
import type { Build, Frame, Rig } from '../rig';
import { TAU, clamp01, ease, kick } from './common';
import { COL, _a, _b, on } from './play';
import { HIDE, drake, poseDrake, type Drake, type Hide } from './drake';
import { AWAKE, CLOTH, GOLD, LIGHT, ROCK, archWindow, awaken, awakenAnim, banner, beacon, branchOf, breathe, buttress, claw, cluster, crystal, embers, face, foot, gate, glaze, lit, shaft, slab, stairs, tierOf, vein } from './masonry';

const E = LIGHT.ember, R = ROCK.basalt, COIN = paint('#e9b64e', 0.5), HEAP = paint('#b9783a', 0.3), TWIG = [wood('#a06a40'), wood('#7c4a32'), wood('#c08c54')];
/** seconds in the air */
export const FLIGHT = 4.2;

/** a stand of basalt: columns [x, z, radius, height], six sides, in drums, with flat light heads that are easy to tell apart from above. `lean` tips the whole stand, `fire` = how high the light stands between them */
function columns(b: Make, y: number, C: readonly (readonly [number, number, number, number])[], o: { lean?: V3; fire?: number; fr?: number } = {}): void {
  b.at([0, y, 0], () => {
    if (o.fire) glaze(b, { lo: E.tip, hi: E.deep, k: 0.5, kh: 0.5 }, () => b.facets(lit(E.mid, 0.34, 0.7), 8, [[o.fr ?? 0.6, 0], [(o.fr ?? 0.6) * 0.8, o.fire!]]));
    C.forEach(([x, z, r, h], i) => { const t = 0.5 + 0.06 * Math.sin(i * 2.3), m = Math.max(1, Math.round(h / 0.95)), q = h / m; b.at([x, 0, z], () => { glaze(b, { lo: R.glaze, hi: '#ffe4cc', k: 0.66, kh: 0.14, pow: 0.66 }, () => { for (let j = 0; j < m; j++) { const a = r * (1 - 0.05 * (j / m)); b.facets((i + j) % 3 ? R.mid : R.lo, 6, [[a, 0, t], [a * 0.985, q - 0.05, t], [a * 0.9, q, t]], 0, j * q, 0, 0.03); } }); b.facets(R.hi, 6, [[r * 0.9, -0.03, t], [r * 0.95, 0.0, t], [r * 0.9, 0.05, t], [0.01, 0.055, t]], 0, h, 0); }, [0.05 * Math.sin(i * 1.7), 0, 0.05 * Math.cos(i * 2.9)]); });
  }, o.lean);
}
/** the back of a throne: columns like the pipes of an organ, fanned out, short behind the head and tall behind the wings */
function pipes(b: Make, y: number, z: number, k = 1): void {
  const C: [number, number, number][] = [[0, 0.33, 1.5], [1, 0.32, 2.25], [2, 0.32, 3.05], [3, 0.3, 2.55], [4, 0.27, 1.7]];
  for (const [i, r, h] of C) for (const s of i ? [1, -1] : [1]) b.at([s * i * 0.29 * k, y, z + (i % 2) * 0.16 + 0.05 * i * i * 0.5], () => columns(b, 0, [[0, 0, r * k, h * k * (s > 0 ? 1 : 0.93)]]), [-0.1, 0, -s * i * 0.115]);
}
/** branches woven to a bowl of radius r; the floor of it is .1 above y */
function nest(b: Make, y: number, r: number): void {
  b.at([0, y, 0], () => { b.lathe(TWIG[1], [[0, -0.02], [r * 0.7, 0], [r * 0.98, 0.16], [r * 0.8, 0.2], [r * 0.5, 0.1], [0, 0.1]], 0, 0, 0, { seg: 14, edge: false }); for (let k = 0; k < 3; k++) { const p: V3[] = [], n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = r * (0.86 + k * 0.05) + (((i + k) % 2) - 0.5) * 0.1; p.push([Math.sin(a) * q, 0.08 + k * 0.1 + ((i + k) % 2) * 0.07, Math.cos(a) * q]); } b.tube(TWIG[k], 0.085, p, { closed: true, n: 14, seg: 4 }); }
    for (let i = 0; i < 11; i++) { const a = i * 0.571 * 1.9, q = r * 0.92; b.at([Math.sin(a) * q, 0.14 + 0.05 * (i % 3), Math.cos(a) * q], () => b.facets(TWIG[i % 3], 4, [[0.045, -0.22], [0.035, 0.12], [0.006, 0.34]]), [0.5 + 0.3 * Math.sin(i * 2), a + 1.1, 0.9]); } });
}
/** gold in a heap: coins that slid down it, a cup, a few gems. `h` = how high, `n` coins */
function hoard(b: Make, y: number, r: number, h: number, n: number, cup = false): void {
  const g = b.rng, sl = Math.atan(h / r), high = (q: number): number => y + h * Math.pow(Math.max(0, 1 - q / r), 0.8); glaze(b, { lo: '#8a4a2a', hi: '#e9b64e', k: 0.7, kh: 0.6 }, () => b.facets(HEAP, 9, [[r, 0], [r * 0.7, h * 0.42], [r * 0.36, h * 0.74], [0.01, h * 0.96]], 0, y, 0, 0.16));
  for (let i = 0; i < n; i++) { const a = i * 2.4 + g.range(-0.3, 0.3), q = r * (0.3 + 0.68 * Math.sqrt((i + 0.6) / n)), s = g.range(0.1, 0.14); b.at([Math.sin(a) * q, high(q) - 0.005, Math.cos(a) * q], () => b.at([0, 0, 0], () => b.facets(COIN, 7, [[s, 0], [s * 0.96, 0.045], [0.01, 0.05]]), [sl + g.range(-0.3, 0.5), 0, g.range(-0.3, 0.3)]), [0, a, 0]); }
  for (let i = 0; i < 2 + Math.round(n / 7); i++) { const a = i * 1.9 + 0.5, q = r * 0.72; b.at([Math.sin(a) * q, high(q) + 0.05, Math.cos(a) * q], () => crystal(b, [LIGHT.frost, LIGHT.rose, LIGHT.wild, LIGHT.storm][i % 4], 0.26, 0.095, { float: true, n: 4 }), [0.5, a, 0.4]); }
  if (cup) b.at([r * 0.72, high(r * 0.72) - 0.06, r * 0.5], () => { b.lathe(GOLD, [[0.1, 0], [0.03, 0.06], [0.035, 0.16], [0.14, 0.26], [0.15, 0.4], [0.11, 0.38], [0.02, 0.24]], 0, 0, 0, { seg: 7 }); }, [0.3, 0, -0.45]);
}
const egg = (b: Make, H: Hide, x: number, y: number, z: number, s: number): void => { b.at([x, y, z], () => { glaze(b, { lo: H.back, hi: H.belly, k: 0.6, kh: 0.6 }, () => b.lathe(paint(H.body, 0.25), [[0, 0], [s * 0.62, s * 0.12], [s * 0.78, s * 0.6], [s * 0.6, s * 1.2], [s * 0.28, s * 1.6], [0, s * 1.7]], 0, 0, 0, { seg: 10, edge: false })); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3, q = i % 2; b.ball(paint(H.spine, 0.2), [s * 0.16, s * 0.18, s * 0.07], Math.sin(a) * s * (q ? 0.68 : 0.56), s * (q ? 0.62 : 1.15), Math.cos(a) * s * (q ? 0.68 : 0.56), { seg: 6 }); } }, [0.2, 0, -0.16]); };

// ------------------------------------------------------------------ flight
const P = { x: 0, y: 0, z: 0, yaw: 0, bank: 0, fly: 0, crouch: 0, fire: 0, pitch: 0 };
/** out toward the aim, a low pass over the road with fire, and home in a loop. u 0..1, aim in the tower's frame */
export function flightPath(u: number, aim: number, d = 3.6, side = 1.5): typeof P {
  const at = (w: number): [number, number, number] => { const q = w * TAU, f = (d * (1 - Math.cos(q))) / 2, s = side * Math.sin(q); return [Math.sin(aim) * f + Math.cos(aim) * s, 1.25 * Math.sin(Math.min(1, w * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - w) * 5) * Math.PI * 0.5) - 1.5 * Math.pow(Math.sin(w * Math.PI), 6), Math.cos(aim) * f - Math.sin(aim) * s]; };
  const g = clamp01((u - 0.07) / 0.9), w = ease(g) * 0.35 + g * 0.65, a = at(w), b = at(Math.min(1, w + 0.02)), c = at(Math.max(0, w - 0.02)), yaw = Math.atan2(b[0] - c[0], b[2] - c[2]); P.x = a[0]; P.y = a[1]; P.z = a[2]; P.fly = clamp01(g * 9) * clamp01((1 - g) * 7); P.crouch = u < 0.07 ? Math.sin((u / 0.07) * Math.PI * 0.5) : u > 0.95 ? (1 - u) * 8 : 0; P.yaw = yaw * P.fly; P.bank = P.fly * -0.5 * Math.cos(w * TAU) * (w > 0.5 ? 1 : 0.6); P.pitch = P.fly * clamp01((c[1] - b[1]) * 8 + 0.1) * 0.5; P.fire = clamp01((w - 0.28) * 14) * clamp01((0.66 - w) * 10); return P;
}
const _e = new THREE.Vector3();
/** where the fire meets the road: light on the ground, sparks that jump up. The flame itself is part of the dragon (fire.ts) */
function scorch(r: Rig, f: Frame, fx: TowerFx, D: Drake, I: number, k: number, c: THREE.Color): void {
  const len = 1.55 * k * I, o = r.root.position; _e.copy(D.mouth).addScaledVector(D.ahead, len); _e.y = Math.max(o.y + 0.12, _e.y - 0.5 * k); for (let i = 0; i < 3; i++) fx.sprite(Q.GLOW, _e, (1.15 - i * 0.3) * k * I, c, 0.13 + 0.2 * f.night, 0, 0, 0.1 + i * 0.02);
  for (let i = 0; i < 8; i++) { const u = (f.t * 1.7 + i / 8) % 1, a = i * 2.4 + Math.floor(f.t * 1.7 + i / 8) * 1.3; _b.set(_e.x + Math.sin(a) * u * 0.9 * k, _e.y + u * (1.5 - u) * 1.3 * k, _e.z + Math.cos(a) * u * 0.9 * k); fx.sprite(Q.GLOW, _b, 0.3 * k * (1 - u), i % 3 ? c : E.pale, I, 0, 0, 0.4); }
}
/** one dragon of a roost: on the nest, or `s` seconds into a flight */
function living(r: Rig, f: Frame, fx: TowerFx | null, n: string, s: number, k: number, open: number, seed: number, wrap = 0): void {
  const away = s < FLIGHT && f.dis < 0.5; if (!away) { const land = s < FLIGHT + 0.5 ? kick(s - FLIGHT, 0.05, 0.14) : 0; poseDrake(r, n, { t: f.t, dt: f.dt, seed, open: open + 0.4 * land + 0.35 * f.ant, sleep: f.dis, wrap, crouch: Math.max(land, f.ant * 0.9), jaw: f.ant * 0.5, look: f.ant > 0.02 ? f.aim * 0.4 : 0 }); return; }
  const q = flightPath(s / FLIGHT, f.aim), D = poseDrake(r, n, { t: f.t, dt: f.dt, seed, fly: q.fly, flap: s * (q.fire > 0.3 ? 1.1 : 1.8), x: q.x, y: q.y, z: q.z, yaw: q.yaw, bank: q.bank, pitch: q.pitch, crouch: q.crouch, fire: q.fire, open: 0.5, nod: q.fire * 0.35 });
  if (q.fire > 0.05 && on(r, f, fx)) scorch(r, f, fx, D, q.fire, k, COL.hot);
}
/** horns for the crown of an awakened roost */
const horns = (b: Make) => (_i: number, big: boolean): void => { claw(b, R.mid, [[0, -0.1, 0], [0, 0.14, 0.12], [0, big ? 0.56 : 0.3, big ? 0.1 : 0.08]], big ? 0.085 : 0.06, { lo: E.tip, hi: '#ffe9d0', k: 0.9, kh: 0.3, n: 4, seg: 5 }); };

export const roost: Build = (b, v) => {
  const t = tierOf(v), br = branchOf(v), D = HIDE.dusk;
  if (t === 1) {
    const y0 = foot(b, v, R, E, { marks: true, rock: 2.0 }), top = y0 + 1.16; b.drop(1, () => columns(b, y0 - 0.06, [[0, 0, 0.44, 1.2], [-0.52, 0.28, 0.27, 0.62], [0.04, 0.6, 0.27, 0.34], [0.5, 0.34, 0.28, 0.8], [0.58, -0.24, 0.27, 1.02], [-0.58, -0.28, 0.28, 0.94], [0.02, -0.6, 0.28, 0.8]], { fire: 0.7, fr: 0.52 }));
    b.drop(2, () => { nest(b, top - 0.02, 0.68); egg(b, D, 0.4, top + 0.1, 0.26, 0.19); egg(b, HIDE.tide, 0.24, top + 0.1, 0.46, 0.15); }); b.drop(3, () => b.at([-0.08, top + 0.1, -0.04], () => drake(b, 'd', 0.86, 'cub'))); b.anchor('lava', 0.05, y0 + 0.5, 0.8);
    return (r, f, fx) => { breathe(r, f); living(r, f, fx, 'd', f.shot, 0.86, 0.3, f.seed); beacon(r, f, fx, 'lava', E, 1.1); };
  }
  if (t === 2) {
    const y0 = foot(b, v, R, E, { steps: true }), H = 1.2, mid = y0 + H, top = mid + 0.62; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.8, r1: 0.7, skip: [0, 1, 7] }); face(b, 0.8, 0, y0, () => gate(b, R, E, t)); face(b, 0.76, 1, y0 + 0.6, () => archWindow(b, 0.25, 0.48, E, R.hi), 0.08); });
    b.drop(1, () => columns(b, 0, [[-0.98, 0.16, 0.26, 1.15], [-0.86, -0.36, 0.3, 2.0], [-0.44, -0.84, 0.29, 1.5]])); b.drop(2, () => columns(b, mid - 0.16, [[0, 0, 0.46, 0.76], [-0.48, 0.24, 0.27, 0.56], [0.02, 0.54, 0.27, 0.38], [0.48, 0.28, 0.27, 0.5], [0.5, -0.28, 0.28, 0.62], [0, -0.55, 0.28, 0.5]], { fire: 0.5, fr: 0.5 }));
    b.drop(3, () => { nest(b, top - 0.02, 0.8); hoard(b, top + 0.04, 0.6, 0.12, 8); }); b.drop(4, () => b.at([0, top + 0.1, -0.02], () => drake(b, 'd', 1.06, 'young'))); b.anchor('lava', 0.05, mid + 0.2, 0.9); b.light = { anchor: 'lava', color: E.lamp, intensity: 3.5, radius: 5, night: 1 };
    return (r, f, fx) => { breathe(r, f); living(r, f, fx, 'd', f.shot, 1.06, 0.52, f.seed); beacon(r, f, fx, 'lava', E, 1.5); };
  }
  if (t === 3) {
    const y0 = foot(b, v, R, E, { steps: true }), H = 1.72, mid = y0 + H, top = mid + 0.7; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.82, r1: 0.64, skip: [0, 1, 2, 7] }); face(b, 0.82, 0, y0, () => gate(b, R, E, t)); face(b, 0.74, 7, y0 + 0.92, () => archWindow(b, 0.26, 0.52, E, R.hi), 0.1); stairs(b, { a0: 0.72, a1: 2.9, y0: 0.35, y1: 1.7, rad: (q) => 0.8 - 0.1 * q, w: 0.36, R, n: 9 }); });
    b.drop(1, () => columns(b, 0, [[-1.0, -0.06, 0.28, 1.5], [-0.84, -0.52, 0.32, 2.7], [-0.36, -0.94, 0.3, 2.0]])); b.drop(2, () => columns(b, mid - 0.3, [[0, 0, 0.5, 0.98], [-0.5, 0.3, 0.3, 0.74], [0.04, 0.62, 0.3, 0.6], [0.56, 0.3, 0.3, 0.84], [0.56, -0.32, 0.31, 0.72], [0, -0.62, 0.31, 0.8], [-0.56, -0.28, 0.3, 0.9]], { fire: 0.7, fr: 0.56 })); b.drop(2, () => face(b, 0.94, 0, mid + 0.34, () => banner(b, CLOTH.ember, 0.46, 0.66, { sign: 'flame', lo: '#a0104a', lift: 0.03 })));
    b.drop(3, () => { nest(b, top - 0.06, 0.94); hoard(b, top, 0.76, 0.18, 14); }); b.drop(4, () => b.at([0, top + 0.12, -0.04], () => drake(b, 'd', 1.28, 'grown'))); b.anchor('lava', 0.1, mid + 0.3, 1.05); b.light = { anchor: 'lava', color: E.lamp, intensity: 4.5, radius: 6, night: 0.9 };
    return (r, f, fx) => { breathe(r, f); living(r, f, fx, 'd', f.shot, 1.28, 0.74, f.seed); embers(r, f, fx, E, 4, mid, 0.9, 1.4); beacon(r, f, fx, 'lava', E, 1.9); };
  }
  const K = t === 5 ? AWAKE : 1;
  if (br === 1) { // ---- the old one on its throne
    const y0 = foot(b, v, R, E, { steps: true }), H = 1.7, mid = y0 + H, top = mid + 0.42; b.at([0, 0, 0], () => {
      b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.88, r1: 0.74, skip: [0, 1, 7] }); face(b, 0.88, 0, y0, () => gate(b, R, E, t)); face(b, 0.8, 1, y0 + 0.86, () => archWindow(b, 0.27, 0.54, E, R.hi), 0.08); face(b, 0.8, 7, y0 + 0.86, () => archWindow(b, 0.27, 0.54, E, R.hi), 0.08); for (const i of [3, 5]) b.at([Math.sin((i / 8) * TAU) * 0.78, y0, Math.cos((i / 8) * TAU) * 0.78], () => buttress(b, R, 0.3, H * 0.8, 0.36), [0, (i / 8) * TAU, 0]); if (t === 5) for (const i of [2, 6, 7]) vein(b, E, 0.88, 0.74, i, y0 + 0.2, H * 0.75, i); });
      b.drop(2, () => { glaze(b, { lo: R.glaze, k: 0.5 }, () => b.facets(R.lo, 8, [[0.74, 0, 0.5], [1.1, 0.32, 0.5]], 0, mid - 0.04, 0)); slab(b, R.hi, 8, 1.12, 0.13, mid + 0.28, 0.04); b.facets(GOLD, 8, [[1.12, 0, 0.5], [1.145, 0.015, 0.5], [1.12, 0.045, 0.5]], 0, mid + 0.32, 0); });
      // behind it the rock stands up like the pipes of an organ
      b.drop(3, () => pipes(b, mid - 0.3, -0.98));
      b.drop(4, () => { hoard(b, top - 0.04, 1.02, 0.34, 20, true); for (const s of [1, -1]) b.at([s * 0.86, top - 0.04, 0.5], () => cluster(b, E, 3, 0.56, 0.13, {})); }); b.drop(5, () => b.at([0, top + 0.24, 0.02], () => drake(b, 'd', 1.62, 'old'))); b.anchor('lava', 0, mid + 0.1, 1.25);
    }, undefined, K); if (t === 5) awaken(b, E, R, { y: 6.9, r: 0.72, waist: 1.9, wr: 1.9, crown: horns(b) }); else b.light = { anchor: 'lava', color: E.lamp, intensity: 3.5, radius: 7, night: 0.9 };
    return (r, f, fx) => { breathe(r, f); living(r, f, fx, 'd', f.shot, 1.62 * K, 0.86, f.seed, 1); embers(r, f, fx, E, 6, mid, 1.0, 2.0, 0.2); if (t < 5) beacon(r, f, fx, 'lava', E, 1.6); if (t === 5) awakenAnim(r, f, fx, E); };
  }
  // ---- the two sisters
  const y0 = foot(b, v, R, E, { steps: true }), H = 1.3, mid = y0 + H; b.at([0, 0, 0], () => {
    b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.88, r1: 0.76, skip: [0, 1, 7] }); face(b, 0.88, 0, y0, () => gate(b, R, E, t)); for (const i of [3, 5]) b.at([Math.sin((i / 8) * TAU) * 0.78, y0, Math.cos((i / 8) * TAU) * 0.78], () => buttress(b, R, 0.28, H * 0.75, 0.34), [0, (i / 8) * TAU, 0]); face(b, 0.82, 1, y0 + 0.62, () => archWindow(b, 0.25, 0.48, E, R.hi), 0.08); if (t === 5) for (const i of [2, 6, 7]) vein(b, E, 0.88, 0.76, i, y0 + 0.2, H * 0.75, i); });
    // a low perch and a high one, grown from one rock
    b.drop(2, () => columns(b, mid - 0.2, [[0.62, 0.18, 0.46, 0.66], [1.02, 0.44, 0.27, 0.4], [1.08, -0.14, 0.28, 0.5], [0.52, 0.66, 0.27, 0.36], [0.5, -0.4, 0.3, 0.8], [0.06, 0.56, 0.25, 0.3]], { lean: [0, 0, -0.05] })); b.drop(2, () => columns(b, mid - 0.2, [[-0.6, -0.14, 0.46, 1.72], [-0.98, 0.18, 0.28, 1.1], [-0.5, 0.36, 0.3, 0.8], [-1.06, -0.36, 0.3, 1.4], [-0.5, -0.66, 0.3, 1.2], [-0.06, -0.3, 0.3, 1.24]], { lean: [0, 0, 0.05] })); b.drop(2, () => b.at([0, mid - 0.1, 0], () => glaze(b, { lo: E.tip, hi: E.deep, k: 0.5, kh: 0.5 }, () => b.facets(lit(E.mid, 0.34, 0.7), 8, [[0.56, 0], [0.42, 0.3]]))));
    b.drop(3, () => { b.at([0.65, 0, 0.18], () => { nest(b, mid + 0.46, 0.68); hoard(b, mid + 0.5, 0.52, 0.12, 8); }); b.at([-0.68, 0, -0.14], () => nest(b, mid + 1.5, 0.66)); }); b.drop(4, () => { b.at([0.65, mid + 0.58, 0.16], () => drake(b, 'e', 1.16, 'tide'), [0, 0.35, 0]); b.at([-0.68, mid + 1.62, -0.16], () => drake(b, 'd', 1.22, 'young'), [0, -0.3, 0]); }); b.anchor('lava', 0.0, mid + 0.5, 1.0);
  }, undefined, K); if (t === 5) awaken(b, E, R, { y: 6.95, r: 0.68, waist: 1.7, wr: 1.9, crown: horns(b) }); else b.light = { anchor: 'lava', color: E.lamp, intensity: 3, radius: 6, night: 0.9 };
  return (r, f, fx) => { breathe(r, f); const turn = Math.floor(f.whirl) % 2; living(r, f, fx, 'd', f.live && turn ? 99 : f.shot, 1.22 * K, 0.72, f.seed); living(r, f, fx, 'e', f.live && turn ? f.shot : f.shot - 1.1 < 0 ? 99 : f.shot - 1.1, 1.16 * K, 0.66, f.seed + 2.3); embers(r, f, fx, E, 4, mid, 0.9, 1.6); if (t < 5) beacon(r, f, fx, 'lava', E, 1.6); if (t === 5) awakenAnim(r, f, fx, E); };
};
