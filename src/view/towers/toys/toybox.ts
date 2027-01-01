/**
 * Knights' Hall (`toybox`): the only house among the towers. Everything else stands; this one sits, broad and low, under one steep blue roof, and it has the largest door on the island. From above it is that roof and the light that falls out of the door.
 * 1 a guardhouse with its gable to the road, a chimney, a shield over the door · 2 a long hall with a tall and a small tower, a rack of spears, a flag · 3 a great hall with a window of coloured glass, horses' heads on the ridge, the crest loose in the air
 * 4a Iron Champion: over the door sits a giant in full plate on a throne that the hall has become; while he is out on the road the helmet is dark · 4b War Drums: the roof has given way to two great drums that lie back and face the sky · 5 awakened: a bridge of light out of the door, the stone horses look up when the riders go.
 */
import * as THREE from 'three';
import type { Make, V2, V3 } from '../make';
import { metal, paint, type Surf } from '../paint';
import type { Build, Frame, Rig } from '../rig';
import { Q, R as RB, type TowerFx } from '../fx';
import { TAU, back, clamp01, droop, ease, kick } from './common';
import { COL, _a, _b, on } from './play';
import { AWAKE, BEAM, CLOTH, GOLD, IRON, IVORY, LIGHT, ROCK, ROOF, STEEL, TIMBER, archWindow, awaken, awakenAnim, beacon, branchOf, breathe, face, foot, gem, glaze, lit, marks, mast, roof, shaft, streamer, tierOf } from './masonry';

const A = LIGHT.amber, R = ROCK.moon, BLUE = ROOF.royal, DEEP = '#1d1a78', SKY = '#8fb8ff', NIGHTBLUE = paint('#2a3796'), PLATE = metal('#8d9abf', 0.72), PLATE2 = metal('#66719c', 0.6), SKIN = paint('#fff1d6', 0.15);

// ------------------------------------------------------------------ the great act, for all three halls (also used by musicbox.ts and moneybox.ts)
/** what the view tells a tower about its great act: `waking` runs 1 → 0 while it winds up (0 = it does not), `act` 0..1 = how near the next one is, `acted` = seconds since the last one went off (left out: remembered here) */
export interface Great { waking?: number; act?: number; acted?: number;
  /** toybox: where the road is, angle in radians from the front of the tower (+ = toward its +X); the bridge of light turns that way */ road?: number;
  /** toybox 4a/5a: 1 = the champion sits at home, 0 = he is out and his helmet is dark */ home?: number;
  /** musicbox: world positions of the towers that hear the bell; a line of light runs to each at the stroke */ links?: readonly { x: number; y: number; z: number }[] }
const G = { /** 0 → 1 during the wind-up, 0 otherwise */ up: 0, /** seconds since it went off, 99 = long ago */ since: 99, near: 0 };
export function great(r: Rig, f: Frame): typeof G { const g = f as Frame & Great, m = r.root.userData as { upT?: number; wentT?: number }, w = g.waking ?? 0; if (w > 0) { m.upT = f.t; m.wentT = undefined; } else if (m.upT !== undefined) { m.wentT = m.upT; m.upT = undefined; } G.up = w > 0 ? 1 - w : 0; G.since = g.acted ?? (m.wentT === undefined || f.t < m.wentT ? 99 : f.t - m.wentT); G.near = g.act ?? f.tower?.act ?? 0; return G; }

// ------------------------------------------------------------------ the house
/** walls of a house: battered a little, big stones at the corners, a dark course at the foot and a light one under the eaves. w along X, d along Z, standing on y */
function walls(b: Make, w: number, h: number, d: number, y: number, x = 0, z = 0): void {
  b.at([x, y, z], () => {
    glaze(b, { lo: R.glaze, hi: '#fff4dc', k: 0.62, kh: 0.14, pow: 0.62, strata: true }, () => { b.box(R.mid, w, h, d, 0, 0, 0, { b: 0.03, taper: 0.96 }); b.box(R.lo, w + 0.14, 0.24, d + 0.14, 0, -0.02, 0, { b: 0.04, taper: 0.96 });
      const g = b.rng; for (const sx of [1, -1]) for (const sz of [1]) for (let j = 0, q = 0.24; q < h - 0.16; j++) { const l = 0.25 + 0.07 * (j % 2), wx = j % 2 ? 0.38 : 0.25, wz = j % 2 ? 0.25 : 0.38, k = 1 - 0.04 * (q / h); b.box(g.next() > 0.5 ? R.hi : R.lo, wx, l, wz, sx * (w / 2 - wx / 2 + 0.035) * k, q, sz * (d / 2 - wz / 2 + 0.035) * k, { b: 0.03 }); q += l + 0.03; } });
    b.box(R.hi, w + 0.06, 0.1, d + 0.06, 0, h - 0.08, 0, { b: 0.025 });
  });
}
interface Saddle { y: number; /** half length and half depth of the walls under it */ l: number; d: number; h: number; /** overhang at the eaves, and how far the ridge reaches past the gable */ over?: number; lean?: number; S?: Surf; /** wall in the gable: both ends, only the front (+X), none */ wall?: 2 | 1 | 0; /** only this end is ever seen */ end?: 1 | -1 }
/** steep saddle roof, ridge along X: three courses of slate with flared eaves, gables that lean out like the bow of a ship, a thin gold hem. Returns the height of the ridge */
function saddle(b: Make, o: Saddle): number {
  const { y, l, d, h } = o, ov = o.over ?? 0.2, ln = o.lean ?? 0.2, P: V2[] = [[d + ov, -ov * 0.55], [d * 0.84, h * 0.2], [d * 0.45, h * 0.58], [0.0, h]], S = o.S ?? BLUE, X = (t: number): number => l + 0.1 + ln * t * t;
  glaze(b, { lo: DEEP, hi: SKY, k: 0.5, kh: 0.42, pow: 0.9 }, () => { for (const a of [0, Math.PI]) b.at([0, y, 0], () => { for (let i = 0; i < 3; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1], len = Math.hypot(z1 - z0, y1 - y0), x0 = X(Math.max(0, y0) / h), x1 = X(y1 / h); b.at([0, y0, z0], () => b.ext(S, [[-x0, -0.03], [x0, -0.03], [x1, len], [-x1, len]], 0.11, { b: 0.03 }), [-Math.atan2(z0 - z1, y1 - y0), 0, 0]); } }, [0, a, 0]); });
  for (const s of [1, -1]) { b.stick(GOLD, 0.05, [-X(0) - 0.01, y + P[0][1] - 0.02, s * (P[0][0] + 0.03)], [X(0) + 0.01, y + P[0][1] - 0.02, s * (P[0][0] + 0.03)], { edge: false }); for (const q of o.end ? [o.end] : [1, -1]) for (let i = 0; i < 3; i++) b.stick(R.hi, 0.1, [q * (X(Math.max(0, P[i][1]) / h) + 0.02), y + P[i][1] + 0.03, s * P[i][0]], [q * (X(P[i + 1][1] / h) + 0.02), y + P[i + 1][1] + 0.03, s * P[i + 1][0]], { d: 0.13 }); }
  for (const q of o.end ? [o.end] : o.wall === 0 ? [] : o.wall === 1 ? [1] : [1, -1]) b.at([q * (l - 0.08), y, 0], () => glaze(b, { lo: R.lo ? '#a892b0' : undefined, k: 0.4 }, () => b.ext(R.mid, [[-d, -0.06], [d, -0.06], [d * 0.84, h * 0.17], [d * 0.44, h * 0.55], [0, h * 0.97], [-d * 0.44, h * 0.55], [-d * 0.84, h * 0.17]], 0.14, { b: 0.02 })), [0, Math.PI / 2, 0]);
  return y + h;
}
/** ridge beam with a gentle sag, along X */
function ridge(b: Make, y: number, l: number, S: Surf = R.hi): void { const o: V2[] = []; for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; o.push([u * l, 0.06 + 0.16 * u * u * u * u]); } for (let i = 6; i >= 0; i--) { const u = i / 3 - 1; o.push([u * l, -0.1 + 0.12 * u * u * u * u]); } b.at([0, y, 0], () => b.ext(S, o, 0.16, { b: 0.03 })); }
/** head of a horse, looking toward +X, neck standing on the origin, about 1 high at k 1. Carved from one plank or one stone: a shape to be seen black against the sky */
function horse(b: Make, k: number, S: Surf = R.hi, mane: Surf = NIGHTBLUE, eye: Surf = BEAM): void {
  const m = (p: V2[]): V2[] => p.map(([x, y]) => [x * k, y * k] as V2); glaze(b, { lo: R.glaze, k: 0.4 }, () => b.ext(S, m([[-0.3, -0.06], [0.16, -0.06], [0.13, 0.3], [0.2, 0.44], [0.46, 0.27], [0.62, 0.3], [0.68, 0.43], [0.62, 0.55], [0.34, 0.8], [0.26, 0.86], [0.23, 1.08], [0.1, 0.9], [-0.06, 0.84], [-0.24, 0.62], [-0.33, 0.3]]), 0.2 * k, { b: 0.035 * k }));
  glaze(b, mane === NIGHTBLUE ? { k: 0 } : { lo: A.mid, hi: A.tip, k: 0.7, kh: 0.7 }, () => b.ext(mane, m(mane === NIGHTBLUE ? [[-0.28, 0.0], [-0.22, 0.34], [-0.12, 0.6], [0.06, 0.82], [0.12, 0.98], [-0.02, 1.0], [-0.1, 0.9], [-0.24, 0.86], [-0.24, 0.72], [-0.38, 0.64], [-0.33, 0.5], [-0.46, 0.36], [-0.38, 0.24], [-0.46, 0.06]] : [[-0.26, 0.0], [-0.2, 0.34], [-0.1, 0.6], [0.06, 0.8], [0.18, 0.92], [0.14, 1.24], [0.02, 1.06], [-0.14, 1.26], [-0.18, 1.0], [-0.42, 1.08], [-0.36, 0.84], [-0.62, 0.78], [-0.46, 0.58], [-0.68, 0.44], [-0.46, 0.32], [-0.6, 0.1], [-0.4, 0.04]]), 0.15 * k, { b: 0.02 * k })); for (const s of [1, -1]) b.ball(eye, [0.055 * k, 0.06 * k, 0.035 * k], 0.28 * k, 0.6 * k, s * 0.1 * k, { seg: 5 });
}
/** the shield of the hall, about 1 high at k 1, looking toward +Z: ivory and blue in quarters, a gold rim, a horse in the middle is left to the imagination: a star of iron */
function crest(b: Make, k: number, two = false): void {
  const H = (g: number): V2[] => [[-0.4 - g, 0.42 + g], [0, 0.5 + g], [0.4 + g, 0.42 + g], [0.4 + g, 0.0], [0.24 + g * 0.8, -0.36 - g * 0.4], [0, -0.58 - g], [-0.24 - g * 0.8, -0.36 - g * 0.4], [-0.4 - g, 0.0]], m = (p: V2[]): V2[] => p.map(([x, y]) => [x * k, y * k] as V2); b.ext(GOLD, m(H(0.055)), 0.1 * k, { b: 0.02 * k }); b.ext(SKIN, m(H(0)), 0.15 * k, { b: 0.02 * k });
  for (const s of two ? [1, -1] : [1]) b.at([0, 0, s * 0.085 * k], () => { b.ext(BLUE, m([[0, 0.48], [0.38, 0.4], [0.38, 0], [0, 0]]), 0.03 * k, { b: 0 }); b.ext(BLUE, m([[-0.38, 0], [0, 0], [0, -0.55], [-0.23, -0.34]]), 0.03 * k, { b: 0 }); }, s < 0 ? [0, Math.PI, 0] : undefined);
}
const arch = (w: number, h: number, g = 0): V2[] => { const a = w / 2 + g, t = h + g * 1.5, s = h - w * 0.62; return [[-a, -g * 1.1], [a, -g * 1.1], [a, s], [a * 0.78, s + (t - s) * 0.52], [0, t], [-a * 0.78, s + (t - s) * 0.52], [-a, s]]; };
/** the large door: two leaves of oak on joints `dl` and `dr`, warm light behind them, a stone arch round it. Stands on the origin of a wall and looks toward +Z. n = the level in lights over it */
function door(b: Make, n: number, w: number, h: number, d = 0.4): void {
  glaze(b, { lo: R.glaze, k: 0.5 }, () => { b.at([0, 0, d / 2 - 0.14], () => b.ext(R.mid, arch(w, h, 0.15), d, { b: 0.04, holes: [arch(w, h)] })); for (const s of [1, -1]) b.box(R.lo, 0.24, 0.24, d + 0.08, s * (w / 2 + 0.1), -0.08, d / 2 - 0.13, { b: 0.03 }); });
  b.at([0, 0, -0.01], () => glaze(b, { lo: A.deep, hi: A.tip, k: 0.2, kh: 0.5 }, () => b.ext(lit(A.mid, 0.34, 0.85), arch(w * 0.99, h * 0.99), 0.03, { b: 0 })));
  const o = arch(w, h); for (const s of [1, -1] as const) b.part(s > 0 ? 'dr' : 'dl', [s * w * 0.5, 0, 0.03], () => b.at([-s * w * 0.5, 0, 0], () => { const q: V2[] = [[0.02, 0.01], [w / 2 - 0.005, 0.01], [o[2][0] - 0.005, o[2][1]], [o[3][0], o[3][1]], [0.02, h * 0.98]]; b.ext(BEAM, q.map(([x, y]) => [x * s, y] as V2), 0.06, { b: 0.014 }); for (const y of [h * 0.16, h * 0.42, h * 0.66]) b.box(IRON, w * 0.4, 0.075, 0.035, s * w * 0.27, y, 0.04, { edge: false }); b.at([s * 0.1, h * 0.36, 0.07], () => b.at([0, 0, 0], () => b.torus(GOLD, 0.055, 0.018, 0, 0, 0, { seg: 8 }), [Math.PI / 2, 0, 0])); }));
  b.at([0, h + 0.32, d - 0.1], () => marks(b, R, A, n, n > 3 ? 0.066 : 0.078), [-0.12, 0, 0]); b.anchor('door', 0, h * 0.5, d); b.anchor('sill', 0, 0.02, d + 0.35);
}
/** spears and a round shield leaning in a rack, standing on the ground and looking toward +Z */
function rack(b: Make): void { for (const s of [1, -1]) b.stick(BEAM, 0.08, [s * 0.36, -0.1, 0.02], [s * 0.34, 0.72, -0.06]); for (const y of [0.3, 0.62]) b.stick(TIMBER, 0.07, [-0.42, y, 0], [0.42, y, 0], { edge: false }); for (const [x, l, q] of [[-0.24, 1.34, 0.06], [0.0, 1.5, 0], [0.24, 1.22, -0.07]]) { b.rod(TIMBER, 0.03, [x, 0, 0.1], [x + q, l, -0.02], { seg: 5 }); b.at([x + q, l, -0.02], () => b.facets(STEEL, 4, [[0.02, -0.04], [0.085, 0.08], [0.008, 0.34]])); } b.at([0.1, 0.34, 0.15], () => b.at([0, 0, 0], () => { b.lathe(BLUE, [[0, 0], [0.26, 0], [0.24, 0.05], [0, 0.09]], 0, 0, 0, { seg: 10 }); b.torus(GOLD, 0.255, 0.022, 0, 0.02, 0, { seg: 12 }); b.ball(STEEL, [0.07, 0.05, 0.07], 0, 0.09, 0, { seg: 7 }); }, [Math.PI / 2 - 0.25, 0, 0])); }

// ------------------------------------------------------------------ movement
/** the door swings open when somebody goes out (`f.event`, or a shot) and shuts again slowly; light falls over the steps, dust under the boots */
function swing(r: Rig, f: Frame, fx: TowerFx | null, k = 1, wide = 0): number {
  const t = Math.min(f.event, f.shot), o = t < 2.4 ? back(t / 0.28, 1.6) * (1 - ease((t - 1.3) / 0.9)) : 0, w = Math.max(o, f.ant * 0.35, wide) * (1 - f.dis), q = 0.16 * (1 - f.dis) + w * 1.5 + 0.02 * Math.sin(f.t * 1.3); r.j('dr').ry = q; const dl = r.j('dl'); dl.ry = -q - (0.62 + 0.05 * Math.sin(f.t * 21) * Math.max(0, Math.sin(f.t * 1.7))) * f.dis; dl.rz = -0.11 * f.dis; // jammed: one leaf has sunk on its hinge and rattles
  r.data.heat = Math.max(r.data.heat, w);
  if (on(r, f, fx)) { r.at('sill', _a); if (w > 0.05) for (let i = 0; i < 3; i++) fx.sprite(Q.GLOW, _a, (1.15 - i * 0.28) * k * w, A.c, (0.12 + 0.2 * f.night) * w, 0, 0, 0.2); if (t < 0.9) for (let i = 0; i < 3; i++) { const u = clamp01((t - 0.18 - i * 0.16) / 0.5); if (u > 0 && u < 1) { _b.set(_a.x + Math.sin(i * 2.4 + f.seed) * 0.3 * k, _a.y + 0.1 + u * 0.3, _a.z + 0.12 * i); fx.sprite(Q.PUFF, _b, (0.14 + 0.2 * u) * k, COL.dust, 1 - u, i * 0.3, i, 0.2); } } }
  return w;
}
const fly = (r: Rig, f: Frame, n = 2): void => { for (let i = 0; i < n; i++) { const p = r.j('pen' + i); p.ry = 0.14 + 0.2 * Math.sin(f.t * 1.1 + i * 1.7); p.rz = -0.1 - droop(f) * 0.9 + 0.05 * Math.sin(f.t * 1.7 + i); } };
const flag = (b: Make, i: number, l: number, w: number): void => { b.part('pen' + i, [0, 0, 0], () => streamer(b, CLOTH.royal, l, w), [0, 0.5, 0]); };

/** window of coloured glass in the gable: blue, ivory and amber panes between stone ribs. Standing on the origin, looking toward +Z */
function stained(b: Make, w: number, h: number): void {
  b.at([0, 0, 0.02], () => b.ext(R.hi, arch(w, h, 0.08), 0.18, { b: 0.03, holes: [arch(w, h)] })); const o = arch(w * 1.02, h * 1.01), P = [A.mid, '#5f8cff', '#fff2c8', A.mid, '#ff8a3a', '#5f8cff']; b.at([0, 0, 0.0], () => b.ext(lit('#ffd27a', 0.2, 0.8), o, 0.05, { b: 0 }));
  for (let j = 0; j < 3; j++) for (const s of [1, -1]) { const y0 = h * (0.05 + j * 0.29), y1 = h * (0.3 + j * 0.29), x1 = w * 0.44 * (j > 1 ? 0.72 : 1); b.at([0, 0, 0.04], () => b.ext(lit(P[(j * 2 + (s > 0 ? 0 : 1)) % 6], 0.2, 0.8), [[s * w * 0.05, y0], [s * w * 0.44, y0], [s * x1, y1], [s * w * 0.05, y1 + (j > 1 ? h * 0.06 : 0)]], 0.03, { b: 0 })); }
  b.box(R.hi, w + 0.26, 0.09, 0.22, 0, -0.13, 0.07, { b: 0.025 });
}
/** the corner tower of the hall: a round shaft with a window, a lip of stone and a tall blue cap */
function spire(b: Make, y: number, h: number, r: number, cap: number, win: number[], tip: (q: number) => void): void {
  shaft(b, R, { y, h, r0: r * 1.14, r1: r * 0.92, skip: win }); b.facets(R.hi, 8, [[r * 0.93, 0, 0.5], [r * 1.08, 0.05, 0.5], [r * 1.08, 0.15, 0.5], [r * 0.96, 0.17, 0.5]], 0, y + h - 0.14, 0); for (const i of win) face(b, r * 0.97, i, y + h - 0.82, () => archWindow(b, r * 0.5, 0.44, A, R.hi)); tip(roof(b, BLUE, { y: y + h, r: r * 1.06, h: cap, lo: DEEP, hi: SKY, tip: null }));
}
/** a brand in an iron basket on a wall: three flat tongues, white-yellow at the root */
function torch(b: Make): void { b.stick(IRON, 0.06, [0, -0.3, 0.02], [0, 0, 0.2], { edge: false }); b.at([0, -0.04, 0.2], () => { b.facets(IRON, 6, [[0.05, 0], [0.12, 0.12], [0.09, 0.13]]); for (const [x, h, a] of [[0, 0.44, 0], [0.05, 0.3, 0.9], [-0.05, 0.34, -0.8]]) b.at([x, 0.1, 0], () => glaze(b, { lo: A.tip, hi: '#f0481e', k: 0.9, kh: 0.9 }, () => b.ext(lit('#ffb03a', 0.4, 0.85), [[-0.07, 0], [0.07, 0], [0.11, h * 0.4], [0.02, h], [-0.09, h * 0.45]], 0.05, { b: 0 })), [0, a, 0]); }); }

// ------------------------------------------------------------------ the Iron Champion
const limbRod = (b: Make, S: Surf, a: V3, e: V3, r0: number, r1: number): void => { b.span(a, e, (l) => { b.facets(S, 6, [[r0, 0, 0.5], [r0 * 1.06, l * 0.25, 0.5], [r1, l, 0.5]]); }); };
/** a giant in full plate, seated: soles on y 0, back toward -Z, about 2.4 to the top of the helmet. Sword upright in the one hand, shield by the other knee. Joints helm, arm (sword and the hand that holds it) */
function champion(b: Make): void {
  glaze(b, { lo: '#3a3478', hi: '#dfe8ff', k: 0.5, kh: 0.3, from: 0, to: 2.2 }, () => {
    for (const s of [1, -1]) { limbRod(b, PLATE2, [s * 0.24, 0.66, 0.02], [s * 0.38, 0.74, 0.8], 0.24, 0.19); limbRod(b, PLATE, [s * 0.38, 0.14, 0.84], [s * 0.38, 0.74, 0.82], 0.15, 0.2); b.at([s * 0.38, 0.72, 0.86], () => b.facets(PLATE, 6, [[0.25, -0.1, 0.5], [0.24, 0.06, 0.5], [0.13, 0.2, 0.5], [0.01, 0.23, 0.5]]), [0.55, 0, 0]); b.at([s * 0.4, 0, 0.98], () => b.box(PLATE, 0.3, 0.2, 0.56, 0, 0, 0, { b: 0.05, taper: 0.8 }), [0, s * 0.14, 0]); }
    b.at([0, 0, 0], () => { b.facets(PLATE2, 8, [[0.5, 0.56, 0.5], [0.52, 0.74, 0.5], [0.4, 0.98, 0.5]]); b.facets(PLATE, 8, [[0.4, 0.94, 0.5], [0.58, 1.26, 0.5], [0.6, 1.5, 0.5], [0.42, 1.72, 0.5], [0.22, 1.78, 0.5]]); }, undefined, [1, 1, 0.78]);
    for (const s of [1, -1]) for (const [x, l] of [[0.14, 0.34], [0.38, 0.3]]) b.at([s * x, 0.86, 0.4], () => b.ext(PLATE, [[-0.13, 0], [0.13, 0], [0.11, -l], [-0.11, -l]], 0.07, { b: 0.025 }), [-0.75, s * 0.3, 0]);
  });
  b.facets(GOLD, 8, [[0.35, 0, 0.5], [0.375, 0.02, 0.5], [0.34, 0.06, 0.5]], 0, 0.955, 0.0); for (const s of [1, -1]) b.stick(GOLD, 0.045, [s * 0.05, 1.62, 0.42], [s * 0.3, 1.4, 0.48], { edge: false }); gemStar(b);
  // shield arm, shield
  const sh = (s: number): void => { b.at([s * 0.64, 1.52, 0], () => { for (const [q, y] of [[0.44, 0], [0.37, -0.17]]) glaze(b, { lo: '#4a4688', hi: '#eaf0ff', k: 0.4, kh: 0.4 }, () => b.facets(PLATE, 6, [[q * 0.94, -0.16, 0.5], [q, 0.0, 0.5], [q * 0.72, 0.2, 0.5], [0.02, 0.3, 0.5]], 0, y, 0)); b.facets(GOLD, 6, [[0.42, -0.02, 0.5], [0.455, 0.0, 0.5], [0.425, 0.04, 0.5]], 0, -0.14, 0); }, [0, 0, -s * 0.34]); };
  sh(1); limbRod(b, PLATE2, [0.7, 1.4, 0.02], [0.8, 0.96, 0.32], 0.16, 0.15); limbRod(b, PLATE, [0.8, 0.96, 0.3], [0.74, 0.92, 0.84], 0.17, 0.13); b.box(PLATE2, 0.22, 0.2, 0.24, 0.72, 0.84, 0.94, { b: 0.05 }); b.at([0.86, 0.5, 0.98], () => crest(b, 0.98), [-0.14, 0.34, 0]);
  // sword arm: the whole of it is one joint at the shoulder
  sh(-1); b.part('arm', [-0.7, 1.4, 0.02], () => { limbRod(b, PLATE2, [0, 0, 0], [-0.34, -0.42, 0.22], 0.16, 0.15); limbRod(b, PLATE, [-0.34, -0.42, 0.2], [-0.62, -0.26, 0.6], 0.17, 0.13); b.box(PLATE2, 0.24, 0.24, 0.24, -0.68, -0.34, 0.7, { b: 0.05 });
    b.at([-0.68, -0.26, 0.72], () => { b.rod(BEAM, 0.06, [0, -0.44, 0], [0, 0.3, 0], { seg: 6 }); b.facets(GOLD, 6, [[0.01, -0.06], [0.1, 0], [0.01, 0.1]], 0, -0.5, 0); b.at([0, 0.28, 0], () => b.ext(IRON, [[-0.46, 0.1], [-0.36, 0], [0.36, 0], [0.46, 0.1], [0.36, 0.13], [-0.36, 0.13]], 0.14, { b: 0.03 })); glaze(b, { lo: '#7c86c8', hi: '#ffffff', k: 0.5, kh: 0.7 }, () => b.ext(STEEL, [[-0.15, 0.38], [0.15, 0.38], [0.17, 1.7], [0, 2.14], [-0.17, 1.7]], 0.1, { b: 0.04 })); b.at([0, 0.5, 0], () => b.ext(lit(A.mid, 0.24, 0.5), [[-0.03, 0], [0.03, 0], [0.03, 1.0], [0, 1.1], [-0.03, 1.0]], 0.13, { b: 0 })); b.anchor('point', 0, 2.1, 0); }, [0.16, 0.1, 0.4]); });
  b.part('helm', [0, 1.74, 0.04], () => { glaze(b, { lo: '#4a4688', hi: '#f2f6ff', k: 0.45, kh: 0.5 }, () => { b.facets(PLATE, 8, [[0.24, -0.04, 0.5], [0.36, 0.06, 0.5], [0.37, 0.42, 0.5], [0.29, 0.6, 0.5], [0.12, 0.72, 0.5], [0.01, 0.74, 0.5]]); b.at([0, 0, 0.3], () => b.ext(PLATE2, [[-0.2, 0.02], [0.2, 0.02], [0.24, 0.26], [0, 0.3], [-0.24, 0.26]], 0.14, { b: 0.04 })); });
    const slit: V2[] = [[-0.22, 0.05], [0, 0.0], [0.22, 0.05], [0.22, -0.04], [0, -0.09], [-0.22, -0.04]]; b.at([0, 0.35, 0.325], () => b.ext(NIGHTBLUE, slit, 0.05, { b: 0 })); b.part('visor', [0, 0.35, 0.335], () => b.ext(lit('#ffc24a', 0.5, 0.35), slit, 0.05, { b: 0 })); b.stick(GOLD, 0.05, [0, 0.4, 0.38], [0, 0.72, 0.16], { edge: false }); b.anchor('eyes', 0, 0.35, 0.5);
    b.at([0, 0.6, -0.04], () => glaze(b, { lo: DEEP, hi: '#9cc0ff', k: 0.5, kh: 0.5 }, () => b.ext(CLOTH.royal, [[-0.3, -0.02], [-0.2, 0.22], [0.06, 0.44], [0.44, 0.48], [0.84, 0.24], [1.02, -0.2], [0.96, -0.62], [0.8, -0.3], [0.62, -0.08], [0.3, 0.06], [0.0, 0.08]], 0.17, { b: 0.05 })), [0, Math.PI / 2, 0]); });
}
const gemStar = (b: Make): void => { b.at([0, 1.42, 0.49], () => b.at([0, 0, 0], () => gem(b, A, 0.11, IRON), [-0.16, 0, 0])); };
/** what the hall becomes for him: seat, arms and a tall back of stone with a gold line in it */
function throne(b: Make): void {
  const B0: V2[] = [[-0.72, 0], [0.72, 0], [0.8, 1.9], [0.5, 2.18], [0.3, 2.56], [0, 2.84], [-0.3, 2.56], [-0.5, 2.18], [-0.8, 1.9]], q = (k: number): V2[] => B0.map(([x, y]) => [x * k, 1.3 + (y - 1.3) * k] as V2);
  b.at([0, 0, -0.56], () => { glaze(b, { lo: R.glaze, hi: '#fff6e2', k: 0.55, kh: 0.2 }, () => b.ext(R.mid, B0, 0.3, { b: 0.05 })); b.at([0, 0, 0.12], () => b.ext(GOLD, q(0.86), 0.08, { b: 0.01 })); b.at([0, 0, 0.13], () => glaze(b, { lo: DEEP, hi: '#6a8cff', k: 0.6, kh: 0.3 }, () => b.ext(BLUE, q(0.81), 0.1, { b: 0.01 }))); });
  glaze(b, { lo: R.glaze, k: 0.5 }, () => { b.box(R.lo, 1.4, 0.54, 0.86, 0, 0, -0.1, { b: 0.04 }); for (const s of [1, -1]) { b.box(R.mid, 0.3, 1.0, 0.94, s * 0.78, 0, -0.06, { b: 0.05, taper: 0.96 }); b.box(R.hi, 0.38, 0.12, 1.02, s * 0.78, 0.98, -0.04, { b: 0.035 }); } });
}

// ------------------------------------------------------------------ the War Drums
/** a great drum standing on the origin with its skin up, radius r, depth h. Joint `skin`+n is the skin, `mal`+n+a/b the two beaters that hang in the air by themselves */
function drum(b: Make, n: number, r: number, h: number): void {
  glaze(b, { lo: DEEP, hi: '#7c9cff', k: 0.5, kh: 0.35 }, () => b.facets(BLUE, 12, [[r * 0.86, 0], [r * 1.0, h * 0.3], [r * 1.03, h * 0.55], [r * 0.96, h * 0.94]])); for (const [y, q] of [[0.05, 0.9], [0.86, 1.0]]) b.facets(IVORY, 12, [[r * q, -0.05], [r * q + 0.05, -0.02], [r * q + 0.05, 0.05], [r * q, 0.08]], 0, h * y, 0); b.facets(GOLD, 12, [[r * 0.99, -0.02], [r * 1.02, 0], [r * 0.98, 0.035]], 0, h * 0.97, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, z = ((i + 0.5) / 12) * TAU, P = (q: number, y: number, k: number): V3 => [Math.sin(q) * r * k, h * y, Math.cos(q) * r * k]; b.stick(IVORY, 0.035, P(a, 0.84, 1.05), P(z, 0.12, 0.97), { edge: false }); b.stick(IVORY, 0.035, P(z, 0.12, 0.97), P(a + TAU / 12, 0.84, 1.05), { edge: false }); }
  b.part('skin' + n, [0, h, 0], () => { glaze(b, { lo: '#d9b48a', hi: '#fff8e6', k: 0.3, kh: 0.3, dir: [0, 0.6, -0.8] }, () => b.lathe(SKIN, [[0, 0], [r * 0.95, 0], [r * 0.93, 0.05], [0, 0.06]], 0, -0.02, 0, { seg: 16, edge: false })); b.facets(BLUE, 16, [[r * 0.74, 0], [r * 0.73, 0.03], [r * 0.67, 0.03], [r * 0.66, 0]], 0, 0.035, 0);
    for (let i = 0; i < 3; i++) b.at([0, 0.06, 0], () => b.at([0, 0, 0], () => b.ext(BLUE, [[0.02, 0.05], [0.24, 0.02], [0.44, 0.12], [0.54, 0.32], [0.5, 0.5], [0.4, 0.34], [0.26, 0.26], [0.1, 0.24]].map(([x, y]) => [x * r, y * r] as V2), 0.03, { b: 0 }), [-Math.PI / 2, 0, 0]), [0, (i / 3) * TAU + 0.5, 0]); });
  for (const [q, a] of [['a', 2.15], ['b', -2.15]] as const) b.at([0, h + 0.1, 0], () => b.part('mal' + n + q, [0, 0.16, -r * 1.35], () => { b.rod(TIMBER, 0.06, [0, 0, -0.3], [0, 0, r * 1.02], { seg: 5 }); b.at([0, 0, r * 1.1], () => b.at([0, 0, 0], () => { b.facets(CLOTH.cream, 6, [[0.01, -0.2], [0.15, -0.17], [0.21, 0], [0.15, 0.17], [0.01, 0.2]]); b.facets(CLOTH.crimson, 6, [[0.1, -0.24], [0.16, -0.21], [0.1, -0.16]]); }, [Math.PI / 2, 0, 0])); }), [0, a - Math.PI, 0]);
}
/** beaters and skins of drum n; `q` = beats so far, `hit` = how hard */
function beat(r: Rig, f: Frame, n: number, q: number, hit: number): number {
  const u = q % 1, k = Math.floor(q) % 2, d = droop(f), h = kick(u * 0.7, 0.02, 0.12); r.j('skin' + n).y = -0.09 * h * hit * (1 - f.dis); for (const [s, i] of [['a', 0], ['b', 1]] as const) { const m = r.j('mal' + n + s), up = i === k ? 1 - Math.pow(1 - Math.min(1, u * 1.35), 3) : Math.pow(Math.max(0, 1 - u), 0.55); m.rx = (-0.12 - 0.95 * up * (0.5 + 0.5 * hit)) * (1 - f.dis) + d * 0.25; m.y = 0.06 * Math.sin(f.t * 1.6 + i * 2) + 0.1 * up - d * 0.3; } return h;
}

// ------------------------------------------------------------------ awakened
/** the bridge: plates of light that hang in a row from the sill out to the road, each on a joint `br`i */
const PLANKS = 7, B0 = 1.72, STEP = 0.5;
function bridge(b: Make): void { for (let i = 0; i < PLANKS; i++) b.at([0, 0.16, 1.6], () => b.part('br' + i, [0, 0, 0], () => { const w = 0.72 - i * 0.02; b.at([0, 0, 0], () => { b.ext(GOLD, [[-w - 0.05, -0.235], [w + 0.05, -0.235], [w + 0.05, 0.235], [-w - 0.05, 0.235]], 0.05, { b: 0 }); glaze(b, { lo: '#e8781e', hi: '#ffdf90', k: 0.6, kh: 0.5, dir: [0, 0, 1] }, () => b.ext(lit('#ffb640', 0.32, 0.7), [[-w, -0.2], [w, -0.2], [w, 0.2], [-w, 0.2]], 0.09, { b: 0 })); }, [-Math.PI / 2, 0, 0]); })); }
function bridgeAnim(r: Rig, f: Frame, fx: TowerFx | null, g: ReturnType<typeof great>, road: number): void {
  const d = droop(f), act = g.up > 0 ? clamp01(g.up * 1.3) : g.since < 1.8 ? 1 - ease((g.since - 1.1) / 0.7) : 0; for (let i = 0; i < PLANKS; i++) { const p = r.j('br' + i), u = i / (PLANKS - 1), on1 = clamp01(act * (PLANKS + 1) - i), rest = Math.max(0.16, 0.62 - 0.2 * i + 0.25 * g.near), k = rest + (1 - rest) * back(on1, 1.6), a = road * ease(u * 1.1), run = g.since < 0.9 ? kick(g.since * 6 - i * 0.8, 0.3, 0.6) : 0, z = B0 + i * STEP * (0.66 + 0.34 * on1); p.x = Math.sin(a) * z; p.z = Math.cos(a) * z - 1.6; p.ry = a; p.y = (0.3 + 0.34 * Math.sin(Math.min(1, u * 1.5) * Math.PI) * on1) * (1 - u * 0.6) + 0.05 * Math.sin(f.t * 1.5 - i * 0.9) * (1 - 0.6 * on1) - 0.14 * run - d * 0.25; p.s = Math.max(0.001, k * (1 - f.dis * 0.8)); p.rz = 0.14 * Math.sin(f.t * 1.1 + i * 1.3) * (1 - on1); }
  if (on(r, f, fx) && act > 0.3) { const o = r.root.position, c = Math.cos(r.root.rotation.y), s = Math.sin(r.root.rotation.y), at = (z: number, y: number, v: THREE.Vector3, off = 0): THREE.Vector3 => { const a = road * ease(clamp01((z - B0) / 3) * 1.1), X = Math.sin(a) * z + Math.cos(a) * off, Z = Math.cos(a) * z - Math.sin(a) * off; return v.set(o.x + X * c + Z * s, o.y + y, o.z - X * s + Z * c); }; for (const q of [-1, 1]) { at(1.35, 0.6, _a, q * 0.8); at(B0 + PLANKS * STEP * act, 0.34, _b, q * 0.72); at(3, 1.25, _bend, q * 0.8); fx.ribbon(RB.WIDEBEAM, _a, _b, _bend, 0.05, 0.012, A.c, (0.7 + 0.3 * f.night) * act, f.seed + q); } at(2.2, 0.4, _a); fx.sprite(Q.GLOW, _a, 1.1, A.c, (0.04 + 0.18 * f.night) * act, 0, 0, -0.1); for (let i = 0; i < 4; i++) { const u = (g.since < 1.8 ? g.since * 1.6 : f.t * 1.4) + i / 4, q = u % 1; fx.sprite(Q.SPARK, at(1.5 + q * 3.4, 0.9 - q * 0.3, _a), 0.36 * Math.sin(q * Math.PI) * act, i % 2 ? A.pale : A.c, 1, 0, q * 3, 0.3); } }
}
const _bend = new THREE.Vector3();
/** a sword standing on its guard: a point of the crown */
const blade = (b: Make) => (_i: number, big: boolean): void => { const k = big ? 1.25 : 0.8; b.ext(IRON, [[-0.13 * k, 0.02], [0.13 * k, 0.02], [0.13 * k, 0.08], [-0.13 * k, 0.08]], 0.07, { b: 0 }); glaze(b, { lo: A.mid, hi: '#ffffff', k: 0.7, kh: 0.6 }, () => b.ext(STEEL, [[-0.075 * k, 0.07], [0.075 * k, 0.07], [0.095 * k, 0.52 * k], [0, 0.78 * k], [-0.095 * k, 0.52 * k]], 0.05, { b: 0.015 })); b.facets(GOLD, 4, [[0.01, -0.16 * k], [0.05 * k, -0.1 * k], [0.03 * k, 0.02]]); };

export const toybox: Build = (b, v) => {
  const t = tierOf(v), br = branchOf(v);
  if (t === 1) {
    const y0 = foot(b, v, R, A, { k: 1.06, steps: true, rock: 2.0 }), H = 1.02, w = 1.5, d = 1.44; let top = 0;
    b.drop(1, () => { walls(b, w, H, d, y0, 0, -0.06); b.at([0, y0, d / 2 - 0.04], () => door(b, t, 0.84, 1.24)); });
    b.drop(2, () => { b.box(R.lo, 0.5, 1.5, 0.42, -w / 2 - 0.1, y0 - 0.1, -0.2, { b: 0.04, taper: 0.8 }); b.box(R.mid, 0.34, 0.9, 0.3, -w / 2 - 0.1, y0 + 1.38, -0.2, { b: 0.035, taper: 0.92 }); b.box(R.hi, 0.44, 0.1, 0.4, -w / 2 - 0.1, y0 + 2.24, -0.2, { b: 0.03 }); b.anchor('chim', -w / 2 - 0.1, y0 + 2.36, -0.2); });
    b.drop(3, () => b.at([0, 0, -0.06], () => { top = saddle(b, { y: y0 + H, l: d / 2, d: w / 2, h: 1.36, over: 0.18 }); ridge(b, top, d / 2 + 0.36); }, [0, -Math.PI / 2, 0]));
    b.drop(4, () => b.at([0, y0 + H + 0.82, d / 2 + 0.28], () => crest(b, 0.58), [-0.1, 0, 0]));
    b.light = { anchor: 'sill', color: A.lamp, intensity: 2.5, radius: 4, night: 1 };
    return (r, f, fx) => { breathe(r, f); swing(r, f, fx); hearth(r, f, fx, 0.7); beacon(r, f, fx, 'door', A, 1.0); };
  }
  if (t === 2) {
    const y0 = foot(b, v, R, A, { k: 1.24, steps: true }), H = 1.06, w = 2.2, d = 1.26, zc = -0.2; let top = 0;
    b.drop(1, () => { walls(b, w, H, d, y0, 0, zc); walls(b, 1.16, H + 0.1, 0.54, y0, 0.06, d / 2 + zc); b.at([0.0, y0, d / 2 + zc + 0.3], () => door(b, t, 0.88, 1.26)); b.at([0.86, y0 + 0.44, d / 2 + zc], () => archWindow(b, 0.24, 0.42, A, R.hi)); });
    b.drop(3, () => { b.at([0.1, 0, zc], () => { top = saddle(b, { y: y0 + H, l: w / 2 - 0.1, d: d / 2, h: 1.34 }); ridge(b, top, w / 2 + 0.24); }); b.at([0, 0, 0.34], () => saddle(b, { y: y0 + H + 0.2, l: 0.42, d: 0.56, h: 1.02, over: 0.14, lean: 0.14, wall: 1 }), [0, -Math.PI / 2, 0]); b.at([0, y0 + H + 0.92, 0.94], () => crest(b, 0.58), [-0.1, 0, 0]); });
    b.drop(2, () => b.at([-1.04, 0, 0.26], () => spire(b, y0 - 0.1, 2.06, 0.43, 1.2, [0, 7], (q) => b.at([0, q - 0.14, 0], () => mast(b, 0.5, 0.035, () => flag(b, 0, 0.95, 0.3)))))); b.drop(2, () => b.at([1.1, 0, -0.66], () => spire(b, y0 - 0.1, 2.0, 0.31, 0.86, [], () => undefined)));
    b.drop(4, () => b.at([1.34, 0, 0.78], () => rack(b), [0, 0.55, 0])); b.light = { anchor: 'sill', color: A.lamp, intensity: 3.5, radius: 5, night: 1 };
    return (r, f, fx) => { breathe(r, f); swing(r, f, fx); fly(r, f, 1); beacon(r, f, fx, 'door', A, 1.5); };
  }
  if (t === 3) {
    const y0 = foot(b, v, R, A, { k: 1.28, steps: true }), H = 1.3, w = 2.36, d = 1.3, zc = -0.18; let top = 0;
    b.drop(1, () => { walls(b, w, H, d, y0, 0, zc); walls(b, 1.3, H + 0.5, 0.56, y0, 0, d / 2 + zc); b.at([0, y0, d / 2 + zc + 0.3], () => door(b, t, 0.94, 1.3)); for (const s of [1, -1]) { b.at([s * 0.92, y0 + 0.5, d / 2 + zc], () => archWindow(b, 0.26, 0.5, A, R.hi)); } });
    b.drop(2, () => b.at([-0.7, 0, -0.74], () => spire(b, y0 - 0.1, 3.02, 0.48, 1.34, [0], (q) => b.at([0, q - 0.14, 0], () => mast(b, 0.55, 0.035, () => flag(b, 0, 1.15, 0.34))))));
    b.drop(3, () => { b.at([0, 0, zc], () => { top = saddle(b, { y: y0 + H, l: w / 2, d: d / 2, h: 1.5, over: 0.22, lean: 0.24 }); ridge(b, top, w / 2 + 0.38); for (const s of [1, -1]) b.at([s * (w / 2 + 0.3), top + 0.1, 0], () => horse(b, 0.68), [0, s > 0 ? 0 : Math.PI, 0]); }); b.at([0, 0, 0.3], () => saddle(b, { y: y0 + H + 0.56, l: 0.52, d: 0.66, h: 1.24, over: 0.16, lean: 0.16, wall: 1 }), [0, -Math.PI / 2, 0]); b.at([0, y0 + H + 0.66, 0.8], () => stained(b, 0.4, 0.66)); });
    b.drop(4, () => { for (const s of [1, -1]) b.at([s * 0.6, y0 + 1.36, d / 2 + zc + 0.28], () => torch(b)); b.at([0, y0 + H + 2.16, 0.9], () => b.part('crest', [0, 0, 0], () => crest(b, 0.72, true))); }); b.light = { anchor: 'sill', color: A.lamp, intensity: 5, radius: 6, night: 0.9 };
    return (r, f, fx) => { breathe(r, f); swing(r, f, fx); fly(r, f, 1); turnCrest(r, f); beacon(r, f, fx, 'door', A, 1.8); };
  }
  const K = t === 5 ? AWAKE : 1, heads = (y: number, x: number, z: number, k: number, turn = 0): void => { for (const s of [1, -1]) b.at([s * x, y, z], () => b.part('hh' + (s > 0 ? 0 : 1), [0, 0, 0], () => (t === 5 ? horse(b, k * 1.5, R.hi, lit('#ffc65a', 0.36, 0.6), lit(A.tip, 0.5, 0.8)) : horse(b, k))), [0, s > 0 ? -turn : Math.PI + turn, 0]); };
  if (br === 1) { // ---- Iron Champion
    const y0 = foot(b, v, R, A, { k: 1.3, steps: true }), H = 1.16, w = 2.5, d = 1.3, zc = -0.2, T = y0 + 1.72;
    b.at([0, 0, 0], () => {
      b.drop(1, () => { walls(b, w, H, d, y0, 0, zc); walls(b, 1.6, T - y0, 1.1, y0, 0, 0.16); b.at([0, y0, 0.73], () => door(b, t, 0.96, 1.3)); for (const s of [1, -1]) b.at([s * 1.02, y0 + 0.44, d / 2 + zc], () => archWindow(b, 0.24, 0.44, A, R.hi)); if (t === 5) for (const s of [1, -1]) b.at([s * 0.72, y0 + 0.25, 0.72], () => crack(b, 1.2, s)); });
      b.drop(2, () => { for (const s of [1, -1] as const) b.at([s * 1.0, 0, zc], () => { const q = saddle(b, { y: y0 + H, l: 0.3, d: d / 2, h: 1.3, over: 0.2, lean: 0.2, end: s }); ridge(b, q, 0.56); }); heads(y0 + H + (t === 5 ? 1.34 : 1.4), t === 5 ? 1.5 : 1.46, zc, t === 5 ? 0.7 : 0.8); });
      b.drop(3, () => { slab4(b, 1.78, 1.5, 0.14, T, 0.12); b.at([0, T + 0.1, 0.0], () => throne(b)); });
      b.drop(4, () => b.at([0, T + 0.12, -0.08], () => champion(b)));
    }, undefined, K);
    b.anchor('lamp', 0, (T + 0.6) * K, 1.3); if (t === 5) { bridge(b); awaken(b, A, R, { y: (T + 3.55) * K, r: 0.66, waist: 0, wr: 2.0, stones: 4, crown: blade(b) }); } else b.light = { anchor: 'sill', color: A.lamp, intensity: 5, radius: 6, night: 0.9 };
    return (r, f, fx) => {
      const g = great(r, f); breathe(r, f); swing(r, f, fx, K, g.up > 0 ? ease(g.up * 2) : g.since < 1.6 ? 1 : 0); const go = Math.min(f.event, f.shot), up = Math.max(go < 1.4 ? kick(go, 0.16, 0.5) : 0, g.up > 0 ? ease(g.up) : g.since < 1.2 ? 1 - ease(g.since / 0.8) : 0), d = f.dis, hm = r.j('helm'), am = r.j('arm'), home = ((f as Frame & Great).home ?? 1) > 0.5; r.j('visor').s = home ? 1 : 0.001;
      hm.ry = (0.34 * Math.sin(f.t * 0.37 + f.seed) * (1 - up) + 0) * (1 - d); hm.rx = d * 0.5 - up * 0.14 + 0.03 * Math.sin(f.t * 0.9); am.rx = -up * 0.62 + d * 0.1 + 0.012 * Math.sin(f.t * 0.9); am.y = 0.015 * Math.sin(f.t * 0.9); am.rz = (t === 5 ? 0.34 : 0.14) * (1 - up) * (1 - d) - 0.16 * d; /* at rest the blade leans well clear of the horse's head: it has to show in the black shape */ r.data.heat = Math.max(r.data.heat, up);
      if (on(r, f, fx)) { r.at('eyes', _a); if (home) fx.sprite(Q.GLOW, _a, 0.34 * K * (1 + 0.5 * up), A.c, (0.1 + 0.25 * f.night + 0.16 * up) * (1 - d), 0, 0, 0.3); if (up > 0.1) { r.at('point', _a); fx.sprite(Q.SPARK, _a, 0.5 * up * K, A.pale, 1, 0, f.t * 2, 0.4); } } beacon(r, f, fx, 'lamp', A, 1.7); if (t === 5) { lookUp(r, f, g); bridgeAnim(r, f, fx, g, road(f)); awakenAnim(r, f, fx, A, 4); }
    };
  }
  // ---- War Drums
  const y0 = foot(b, v, R, A, { k: 1.3, steps: true }), H = 1.2, w = 2.4, d = 1.34, zc = -0.18, D = y0 + H + 0.58;
  b.at([0, 0, 0], () => {
    b.drop(1, () => { walls(b, w, H, d, y0, 0, zc); walls(b, 1.3, H + 0.26, 0.56, y0, 0, d / 2 + zc); b.at([0, y0, d / 2 + zc + 0.3], () => door(b, t, 0.94, 1.3)); for (const s of [1, -1]) b.at([s * 0.94, y0 + 0.46, d / 2 + zc], () => archWindow(b, 0.25, 0.46, A, R.hi)); });
    b.drop(2, () => { skirt(b, y0 + H, w / 2, d / 2, 0.62, zc); b.box(BEAM, 2.0, 0.12, 1.16, 0, D - 0.02, zc, { b: 0.03 }); b.box(TIMBER, 1.9, 0.07, 1.06, 0, D + 0.08, zc, { b: 0.02 }); b.at([0, 0, 0.16], () => saddle(b, { y: y0 + H + 0.3, l: 0.62, d: 0.62, h: 0.86, over: 0.14, lean: 0.12, wall: 1 }), [0, -Math.PI / 2, 0]); });
    const F = D + 0.13; b.drop(3, () => b.at([-0.5, F, zc - 0.12], () => { for (const s of [1, -1]) { b.stick(BEAM, 0.15, [s * 0.7, 0, 0.3], [s * 0.78, 0.9, -0.1]); b.stick(BEAM, 0.15, [s * 0.7, 0, -0.45], [s * 0.78, 0.95, -0.02]); } b.at([0, 0.62, -0.18], () => drum(b, 0, 0.86, 0.78), [0.72, -0.14, 0.1]); }));
    if (t === 5) b.drop(3, () => heads(y0 + H + 0.3, 1.3, 0.34, 0.66, 0.2)); b.drop(4, () => b.at([0.92, F, zc + 0.24], () => { b.cyl(BEAM, 0.42, 0.34, 0.34, 0, 0, 0, { seg: 8 }); b.at([0, 0.34, -0.08], () => drum(b, 1, 0.5, 0.56), [0.5, 0.35, 0]); })); b.drop(5, () => { for (const [x, h, i] of [[-1.16, 2.5, 0], [1.16, 1.9, 1]] as const) b.at([x, F - 0.1, zc - 0.5], () => mast(b, h, 0.045, () => flag(b, i, i ? 0.9 : 1.2, i ? 0.3 : 0.38)), [-0.08, 0, x * -0.06]); });
  }, undefined, K);
  b.anchor('boom', 0, (D + 0.9) * K, 0.6); if (t === 5) { bridge(b); awaken(b, A, R, { y: 5.9, r: 0.66, waist: 0, wr: 2.0, stones: 4, crown: blade(b) }); } else b.light = { anchor: 'sill', color: A.lamp, intensity: 5, radius: 6, night: 0.9 };
  return (r, f, fx) => {
    const g = great(r, f); breathe(r, f); swing(r, f, fx, K, g.up > 0 ? ease(g.up * 2) : g.since < 1.6 ? 1 : 0); fly(r, f); const roll = Math.max(f.event < 1.2 ? 1 - f.event / 1.2 : 0, g.up), q = f.spin * 1.15, h = beat(r, f, 0, q + (roll > 0 ? f.t * 3 * +(g.up > 0) : 0), 0.7 + 0.3 * roll); beat(r, f, 1, q * 2 + 0.5, 0.55 + 0.45 * roll);
    if (on(r, f, fx) && f.dis < 0.5) { const o = r.root.position, u = (q % 1) / 0.75; _a.set(o.x, o.y + 0.07, o.z); if (u < 1) fx.sprite(Q.RING, _a, (1.5 + u * 1.7) * K, A.c, (1 - u) * (0.5 + 0.5 * roll), 0, 0, 0.13 * (1 - u) + 0.03); r.at('boom', _a); if (h > 0.4) fx.sprite(Q.SPARK, _a, 0.3 * h, A.pale, h, 0, q, 0.5); } beacon(r, f, fx, 'boom', A, 1.9); if (t === 5) { lookUp(r, f, g); bridgeAnim(r, f, fx, g, road(f)); awakenAnim(r, f, fx, A, 4); }
  };
};
/** a floor slab, w by d, with a thin gold line under its rim */
function slab4(b: Make, w: number, d: number, h: number, y: number, z: number): void { b.box(R.hi, w, h, d, 0, y, z, { b: 0.04 }); b.box(GOLD, w + 0.02, 0.04, d + 0.02, 0, y - 0.03, z, { edge: false }); }
/** the lower half of a roof all round a house: what the drums have left of it */
function skirt(b: Make, y: number, l: number, d: number, h: number, z: number): void {
  const ov = 0.26, P = (k: number): [number, number, number] => (k === 0 ? [l + ov, d + ov, -0.12] : k === 1 ? [l + 0.02, d - 0.02, h * 0.34] : [l * 0.82, d * 0.72, h]); glaze(b, { lo: DEEP, hi: '#7c9cff', k: 0.5, kh: 0.3 }, () => { for (let k = 0; k < 2; k++) { const [x0, z0, y0] = P(k), [x1, z1, y1] = P(k + 1); for (const s of [1, -1]) { { const e = Math.hypot(z0 - z1, y1 - y0); b.at([0, 0, z], () => b.at([0, y + y0, z0], () => b.ext(BLUE, [[-x0, 0], [x0, 0], [x1, e], [-x1, e]], 0.1, { b: 0.03 }), [-Math.atan2(z0 - z1, y1 - y0), 0, 0]), [0, s > 0 ? 0 : Math.PI, 0]); } { const e = Math.hypot(x0 - x1, y1 - y0); b.at([0, 0, z], () => b.at([0, y + y0, x0], () => b.ext(BLUE, [[-z0, 0], [z0, 0], [z1, e], [-z1, e]], 0.1, { b: 0.03 }), [-Math.atan2(x0 - x1, y1 - y0), 0, 0]), [0, s * Math.PI * 0.5, 0]); } } } });
  const [x0, z0, y0] = P(0); for (const s of [1, -1]) { b.stick(GOLD, 0.05, [-x0, y + y0, z + s * z0], [x0, y + y0, z + s * z0], { edge: false }); b.stick(GOLD, 0.05, [s * x0, y + y0, z - z0], [s * x0, y + y0, z + z0], { edge: false }); for (const q of [1, -1]) b.stick(R.hi, 0.11, [s * x0, y + y0 + 0.03, z + q * z0], [s * P(2)[0], y + h + 0.03, z + q * P(2)[1]]); }
}
/** light in the joints of a flat wall */
function crack(b: Make, h: number, s: number): void { const S = lit(A.tip, 0.42, 0.55), X = [0, 0.1, -0.02, 0.12, 0.02]; for (let j = 0; j < 4; j++) b.stick(S, 0.05, [s * X[j], (h * j) / 4, 0], [s * X[j + 1], (h * (j + 1)) / 4, 0], { d: 0.05, edge: false }); }
function turnCrest(r: Rig, f: Frame): void { const c = r.j('crest'), d = droop(f), k = kick(Math.min(f.event, f.shot), 0.06, 0.4); c.ry = 0.95 * Math.sin(f.spin * 0.45 + f.seed) + TAU * ease(Math.min(f.event, f.shot) / 1.1); c.y = 0.07 * Math.sin(f.t * 1.5) - d * 0.45 + 0.14 * k; c.rz = d * 0.4; c.s = 1 + 0.12 * k; }
/** the horses of stone hear it first */
function lookUp(r: Rig, f: Frame, g: ReturnType<typeof great>): void { const k = g.up > 0 ? back(g.up * 2.2, 2) : g.since < 1.6 ? 1 - ease((g.since - 0.9) / 0.7) : 0; for (const i of [0, 1]) { const h = r.j('hh' + i); h.rz = 0.42 * k + 0.03 * Math.sin(f.t * 0.8 + i * 2) - f.dis * 0.3; h.s = 1 + 0.12 * k; } }
/** which way the road is, seen from the tower; straight ahead as long as nobody says */
const road = (f: Frame): number => (f as Frame & { road?: number }).road ?? 0;
/** a thread of smoke from the chimney: somebody is at home */
function hearth(r: Rig, f: Frame, fx: TowerFx | null, k: number): void { if (!on(r, f, fx)) return; r.at('chim', _a); _b.set(_a.x + 0.35 + 0.1 * Math.sin(f.t * 0.7), _a.y + 1.1 * k, _a.z - 0.1); fx.ribbon(RB.SMOKE, _a, _b, null, 0.06 * k, 0.26 * k, COL.smoke, 1 - f.dis, f.seed * 0.3, 0.2); }
