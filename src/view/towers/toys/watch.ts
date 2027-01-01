/**
 * Ballista tower (`watch`): a slender keep that carries a bow twice as wide as itself. The bow is the silhouette: from above, where the player is, it is a pair of spread wings. Below it the stone is dark and calm.
 * 1 a stub with a timber stair round its side and a wooden bow · 2 a keep with a gate, a banner and a leaning buttress, a red bow · 3 a castle with a turret on its shoulder, a winged bow
 * 4a Dragonbane: one lance the length of the tower, thrown by the wings of a dragon; its skull looks out under the deck and its spine winds down round the wall · 4b Storm of Bolts: seven bolts in a fan, a revolving crown of bolts behind them, an arming balcony · 5 awakened.
 */
import type { Make, V2, V3 } from '../make';
import { type Surf } from '../paint';
import type { Build, Frame, Rig } from '../rig';
import { hex, mixc, sd, ss, type SdfPrim } from '../../pests/sculpt';
import { horn } from '../../pests/kit';
import { Q } from '../fx';
import { TAU, back, boing, clamp01, droop, ease, kick, wob } from './common';
import { COL, _a, bang, on } from './play';
import { AWAKE, BEAM, CLOTH, GOLD, IRON, IVORY, LIGHT, ROCK, ROOF, STEEL, TIMBER, archWindow, awaken, awakenAnim, banner, bartizan, beacon, branchOf, breathe, buttress, claw, crystal, deck, embers, face, flyer, foot, gate, gem, glaze, lit, mast, out, sculpt, shaft, slab, stairs, streamer, tierOf, vein, type Light } from './masonry';

const A = LIGHT.amber, E = LIGHT.ember, S = LIGHT.storm;
/** outline of the right half of a bow, root at x 0, +y = forward; `n` feathers along the back edge */
const PLAIN: V2[] = [[0.02, 0.26], [0.42, 0.34], [0.84, 0.27], [1.18, 0.02], [1.38, -0.36], [1.56, -0.5], [1.46, -0.66], [1.22, -0.48], [1.0, -0.1], [0.72, 0.1], [0.4, 0.14], [0.02, 0.06]];
const WING: V2[] = [[0.02, 0.3], [0.44, 0.44], [0.9, 0.42], [1.28, 0.18], [1.52, -0.24], [1.62, -0.78], [1.44, -0.56], [1.36, -0.94], [1.16, -0.56], [1.06, -0.82], [0.88, -0.36], [0.76, -0.56], [0.58, -0.14], [0.4, -0.2], [0.02, 0.0]];
const grow = (p: V2[], s: number, e = 0): V2[] => { const c: V2 = [0.75, -0.02]; return p.map(([x, y]) => { const dx = x - c[0], dy = y - c[1], l = Math.hypot(dx, dy) || 1; return [(x + (dx / l) * e) * s, (y + (dy / l) * e) * s]; }); };
/** one half of a bow lying flat; sx mirrors it. Colour plate over a plate of the edge, of which only a thin line is seen */
function limb(b: Make, p: V2[], k: number, sx: 1 | -1, top: Surf, edge: Surf, lo: string, hi: string): void {
  const m = (q: V2[]): V2[] => q.map(([x, y]) => [x * sx, y]); b.at([0, 0, 0], () => { b.ext(edge, m(grow(p, k, 0.034)), 0.09 * k, { b: 0.02 * k }); glaze(b, { lo, hi, k: 0.55, kh: 0.5, dir: [sx, 0, 0] }, () => b.at([0, 0, -0.045 * k], () => b.ext(top, m(p.map(([x, y]) => [x * k, y * k] as V2)), 0.1 * k, { b: 0.025 * k }))); }, [Math.PI / 2, 0, 0]);
  if (p === WING) for (const [x0, y0, x1, y1] of [[1.4, 0.0, 1.5, -0.42], [1.16, 0.2, 1.28, -0.56], [0.88, 0.32, 0.98, -0.44], [0.6, 0.34, 0.68, -0.22]]) b.stick(CLOTH.ember, 0.045 * k, [x0 * k * sx, 0.1 * k, y0 * k], [x1 * k * sx, 0.1 * k, y1 * k], { d: 0.03 * k, roll: 0, edge: false });
}
/** a bolt lying along +Z, its middle at the origin: shaft, crystal head, three fins */
function bolt(b: Make, c: Light, l: number, r: number, head: number, fin: Surf | null = CLOTH.crimson): void {
  b.at([0, 0, 0], () => { const big = l > 1.5; if (big) b.lathe(STEEL, [[0, -l * 0.5], [r, -l * 0.5], [r, l * 0.34], [r * 1.9, l * 0.36], [r * 1.5, l * 0.42], [0, l * 0.42]], 0, 0, 0, { seg: 7 }); else b.facets(STEEL, 5, [[r, -l * 0.5], [r, l * 0.34], [r * 1.9, l * 0.37], [r * 1.6, l * 0.43]]); b.at([0, l * 0.4, 0], () => crystal(b, c, head, r * 2.7, { n: big ? 6 : 5, glow: 0.2, idle: 0.75, tw: 0 })); if (fin) for (let i = 0; i < 3; i++) b.at([0, -l * 0.5, 0], () => b.ext(fin, [[r * 0.5, 0.0], [r * 4.2, -l * 0.07], [r * 4.2, l * 0.09], [r * 0.5, l * 0.2]], 0.03, { b: 0 }), [0, (i * TAU) / 3 + Math.PI / 2, 0]); }, [Math.PI / 2, 0, 0]);
}
interface Bow { k: number; wing: boolean; top: Surf; /** the thin line round the bow */ edge: Surf; lo: string; hi: string; c: Light; /** extra, smaller pairs of limbs under the first */ pairs?: number; /** what lies on the bow, made in the frame of the barrel */ load?: () => void }
/** The engine: turntable and yoke at the origin, the bow on a joint `barrel` .5k above. Joints limbs(1), str, arrow, crank; anchor muzzle. Timber and iron; only the bow itself has colour */
function engine(b: Make, o: Bow): void {
  const k = o.k; slab(b, BEAM, 8, 0.46 * k, 0.1 * k); slab(b, IRON, 8, 0.36 * k, 0.05 * k, 0.1 * k, 0.02);
  for (const s of [1, -1]) b.at([s * 0.25 * k, 0.1 * k, 0], () => b.at([0, 0, 0], () => b.ext(BEAM, [[-0.34 * k, 0], [0.34 * k, 0], [0.16 * k, 0.44 * k], [0, 0.54 * k], [-0.16 * k, 0.44 * k]], 0.12 * k, { b: 0.025 }), [0, Math.PI / 2, 0]));
  b.part('barrel', [0, 0.48 * k, 0], () => {
    const body: V2[] = [[-1.06, -0.02], [-0.98, -0.16], [-0.5, -0.13], [0.3, -0.17], [0.66, -0.2], [0.78, -0.05], [0.72, 0.1], [-1.0, 0.1]]; b.at([0, 0, 0], () => glaze(b, { lo: '#4a1f5e', k: 0.35 }, () => b.ext(TIMBER, body.map(([x, y]) => [x * k, y * k] as V2), 0.3 * k, { grain: 'x', b: 0.03 })), [0, -Math.PI / 2, 0]);
    for (const z of [-0.72, -0.1]) b.box(IRON, 0.35 * k, 0.3 * k, 0.1 * k, 0, -0.18 * k, z * k); b.box(IRON, 0.42 * k, 0.28 * k, 0.26 * k, 0, -0.16 * k, 0.62 * k, { b: 0.03, taper: 0.9 }); b.at([0, -0.02 * k, 0.75 * k], () => gem(b, o.c, 0.14 * k, IRON));
    const pairs = o.pairs ?? 1; for (let q = pairs - 1; q >= 0; q--) b.part('limbs' + (q || ''), [0, (0.05 - q * 0.17) * k, (0.6 - q * 0.1) * k], () => { for (const s of [1, -1] as const) limb(b, o.wing ? WING : PLAIN, k * (1 - q * 0.2), s, o.top, o.edge, o.lo, o.hi); });
    const tip = o.wing ? 1.5 : 1.44, tz = o.wing ? -0.5 : -0.52; b.part('str', [0, 0.12 * k, (0.6 + tz) * k], () => { for (const s of [1, -1]) b.rod(CLOTH.cream, 0.024 * k, [s * tip * k, 0, 0], [0, 0.75 * k, 0], { seg: 4 }); }, [-Math.PI / 2, 0, 0]);
    b.at([0, -0.05 * k, -0.78 * k], () => b.part('crank', [0, 0, 0], () => { b.rod(IRON, 0.05 * k, [-0.3 * k, 0, 0], [0.3 * k, 0, 0], { seg: 6 }); for (const s of [1, -1]) b.at([s * 0.3 * k, 0, 0], () => { b.torus(BEAM, 0.2 * k, 0.045 * k, 0, 0, 0, { seg: 10 }); b.box(BEAM, 0.38 * k, 0.05 * k, 0.06 * k, 0, -0.02 * k, 0, { edge: false }); b.box(BEAM, 0.06 * k, 0.05 * k, 0.38 * k, 0, -0.02 * k, 0, { edge: false }); }, [0, 0, Math.PI / 2]); })); o.load?.();
  });
}
function animBow(r: Rig, f: Frame, k: number, draw: number, pairs = 1): void {
  const load = f.shot < 0.06 ? 0 : ease((f.shot - 0.12) / Math.max(0.14, f.period * 0.55)), rec = kick(f.shot, 0.02, 0.09), a = r.j('arrow'), bl = r.j('barrel'), pull = load + f.ant * 0.1;
  r.j('turret').ry = f.aim + f.dis * wob(f.t, 2) * 0.5; bl.rx = -f.pitch + droop(f) * 0.4 - rec * 0.16 + f.ant * 0.04 + 0.012 * Math.sin(f.t * 1.3); bl.z = -rec * 0.26 * k - f.ant * 0.06; r.j('str').ly = 0.03 + pull * 0.97; r.j('crank').rx = -load * 9 + f.whirl * 0.4;
  a.z = (1 - pull) * draw * 0.9; a.s = f.shot < 0.16 ? 0.001 : back((f.shot - 0.16) / 0.2, 2.2);
  for (let q = 0; q < pairs; q++) { const l = r.j('limbs' + (q || '')); l.rx = (f.shot < 1 ? boing(f.shot, 8, 8) : 0) * 0.16; l.sy = 1; l.z = -0.05 * pull; }
}
/** Skull of a dragon looking toward +Z: brow, deep sockets with an ember far inside, a long snout, a row of teeth, horns swept back. About 1.5 long without the horns */
function skull(b: Make): void {
  const bone = hex('#fff0d4'), shade = hex('#b98676'), deep = hex('#3a1436'), ember = hex('#ff6a28'), hot = hex('#ffe08a');
  sculpt(b, (q) => {
    const skin = { col: (p: { x: number; y: number; z: number }) => mixc(shade, bone, ss(-0.3, 0.16, p.y - Math.abs(p.x) * 0.22)) }, hole = { col: deep }, P: SdfPrim[] = [
      { d: sd.ell([0, 0.1, -0.12], [0.38, 0.3, 0.36]), skin }, { d: sd.cone([0, 0.1, 0.1], [0, -0.05, 0.9], 0.26, 0.14), k: 0.14, skin }, { d: sd.ell([0, -0.03, 0.92], [0.21, 0.14, 0.18]), k: 0.1, skin },
      { d: sd.mirror(sd.cone([0.08, 0.3, 0.2], [0.46, 0.36, -0.14], 0.06, 0.1)), k: 0.05, skin }, { d: sd.mirror(sd.cone([0.43, -0.08, -0.04], [0.19, -0.14, 0.6], 0.1, 0.065)), k: 0.05, skin },
      { d: sd.mirror(sd.ell([0.29, 0.17, 0.25], [0.17, 0.17, 0.2], 0.45)), cut: true, k: 0.02, skin }, { d: sd.mirror(sd.ell([0.25, -0.02, 0.56], [0.07, 0.075, 0.17], 0.18)), cut: true, k: 0.03, skin }, { d: sd.mirror(sd.ell([0.1, 0.07, 1.0], [0.06, 0.06, 0.12], 0.3, -0.5)), cut: true, k: 0.02, skin } ];
    q.sdf(P, 0.09, [[-0.66, -0.36, -0.58], [0.66, 0.54, 1.2]]);
    for (const d of [1, -1]) {
      q.ball([0.21 * d, 0.13, 0.17], [0.17, 0.15, 0.16], hole, 7, 4); q.ball([0.16 * d, 0.02, 0.56], [0.085, 0.07, 0.15], hole, 5, 3); q.ball([0.275 * d, 0.17, 0.29], [0.055, 0.055, 0.045], { col: (p) => mixc(ember, hot, ss(0.3, 0.335, p.z)) }, 7, 4);
      horn(q, [[0.24 * d, 0.3, -0.18], [0.42 * d, 0.5, -0.42], [0.62 * d, 0.56, -0.82], [0.66 * d, 0.78, -1.16]], 0.13, { col: (p) => mixc(shade, bone, ss(-0.2, -0.7, p.z)) }, 0, { n: 6, m: 6, pow: 0.66 }); horn(q, [[0.42 * d, 0.02, -0.16], [0.6 * d, 0.04, -0.36], [0.66 * d, 0.14, -0.62]], 0.085, skin, 0, { n: 6, m: 4 });
      for (const [z, l] of [[0.96, 0.17], [0.8, 0.22], [0.63, 0.17], [0.47, 0.15], [0.32, 0.12]] as const) { const x = 0.2 + (0.95 - z) * 0.1; horn(q, [[x * 0.86 * d, -0.13, z], [x * 0.98 * d, -0.15 - l, z + 0.02]], 0.05, { col: bone }, 0, { n: 4, m: -2 }); }
    }
    for (const d of [1, -1]) q.ball([0.082 * d, 0.05, 1.035], [0.04, 0.045, 0.06], hole, 6, 3); for (let i = 0; i < 3; i++) horn(q, [[0, 0.36 - i * 0.02, -0.02 - i * 0.18], [0, 0.56 - i * 0.05, -0.2 - i * 0.22]], 0.07, skin, 0, { n: 5, m: 3 });
  });
}
/** the spine of the same beast, wound down round the wall: vertebrae with a thorn each, from angle a0 to a1 and from y1 down to y0. rad = the wall there */
function spine(b: Make, n: number, a0: number, a1: number, y1: number, y0: number, rad: (t: number) => number): void {
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = a0 + (a1 - a0) * t, k = 1.24 - 0.6 * t, r = rad(t) + 0.05 * k; if (t > 0.5 && Math.cos(a) > 0.72) continue; /* not across the gate */ b.at([Math.sin(a) * r, y1 + (y0 - y1) * (t * 0.85 + 0.15 * t * t), Math.cos(a) * r], () => { glaze(b, { lo: '#a06a72', k: 0.45 }, () => { b.at([0, 0, 0], () => b.facets(IVORY, 5, [[0.1 * k, -0.13 * k], [0.17 * k, -0.02 * k], [0.15 * k, 0.07 * k], [0.08 * k, 0.13 * k]], 0, 0, 0), [0, 0, Math.PI / 2 - 0.2]); b.at([0, 0.02, 0.1 * k], () => b.facets(IVORY, 4, [[0.075 * k, 0], [0.008, 0.3 * k]]), [1.05, 0, -0.25]); for (const s of i % 2 ? [] : [1, -1]) b.at([0, s * 0.11 * k, 0.05 * k], () => b.facets(IVORY, 4, [[0.05 * k, 0], [0.008, 0.16 * k]]), [s > 0 ? 0.5 : Math.PI - 0.5, 0, 0]); }); }, [0, a, 0]); }
}
/** wing of the dragon: three long bones and the skin between them, flat, root at the origin, +x outward (s mirrors) */
function dragonLimb(b: Make, k: number, s: 1 | -1): void {
  const P = (x: number, z: number): V3 => [x * k * s, 0, z * k], lead: V3[] = [P(0.05, 0.1), P(0.6, 0.42), P(1.15, 0.34), P(1.62, -0.06), P(1.9, -0.74)], skin: V2[] = [[0.05, 0.14], [0.6, 0.42], [1.15, 0.34], [1.6, -0.06], [1.9, -0.74], [1.58, -0.56], [1.36, -1.02], [1.06, -0.6], [0.78, -0.96], [0.56, -0.4], [0.3, -0.5], [0.05, -0.1]];
  glaze(b, { lo: '#5a1252', hi: '#ff9a4a', k: 0.6, kh: 0.55, dir: [s, 0, -0.35] }, () => b.at([0, -0.02, 0], () => b.ext(CLOTH.crimson, skin.map(([x, y]) => [x * k * s, y * k] as V2), 0.035, { b: 0 }), [Math.PI / 2, 0, 0]));
  claw(b, IVORY, lead, 0.105 * k, { lo: '#c08a72', n: 9 }); for (const [x, z] of [[1.36, -1.0], [0.78, -0.94]]) b.tube(IVORY, (t) => (0.055 - 0.035 * t) * k, [P(1.08, 0.34), P((1.08 + x) / 2 + 0.04, (0.34 + z) / 2 + 0.06), P(x, z)], { n: 4, seg: 5 }); b.at([1.08 * k * s, 0.05 * k, 0.36 * k], () => b.facets(IVORY, 4, [[0.1 * k, 0], [0.006, 0.26 * k]]), [0.5, 0, -s * 0.5]);
}

/** An arming balcony of timber on a wall, where spare bolts stand ready. Origin on the wall at its floor, +Z outward */
function balcony(b: Make, c: Light, w = 1.0, d = 0.56): void {
  b.box(TIMBER, w, 0.08, d, 0, -0.08, d / 2, { grain: 'x', b: 0.02 }); b.box(BEAM, w + 0.08, 0.09, 0.08, 0, -0.1, d, { edge: false }); for (const s of [1, -1]) { b.stick(BEAM, 0.085, [s * w * 0.36, -0.66, 0.0], [s * w * 0.4, -0.1, d * 0.86]); b.stick(BEAM, 0.07, [s * w * 0.47, 0, d * 0.95], [s * w * 0.47, 0.42, d * 0.95]); } b.stick(BEAM, 0.06, [-w * 0.5, 0.36, d * 0.95], [w * 0.5, 0.36, d * 0.95], { edge: false });
  for (let i = 0; i < 4; i++) b.at([(i - 1.5) * w * 0.22, 0.42, d * 0.5 + (i % 2) * 0.05], () => b.at([0, 0, 0], () => bolt(b, c, 0.86, 0.045, 0.4, null), [-Math.PI / 2, 0, 0]), [0.1 - i * 0.03, 0, (i - 1.5) * -0.07]);
}

export const watch: Build = (b, v) => {
  const t = tierOf(v), R = ROCK.moon;
  if (t <= 3) {
    const y0 = foot(b, v, R, A, { steps: t > 1, marks: t === 1, rock: 1.9 }), H = [1.35, 1.85, 2.3][t - 1], r0 = [0.76, 0.8, 0.82][t - 1], r1 = [0.52, 0.54, 0.56][t - 1], k = [1.0, 1.1, 1.22][t - 1], top = y0 + H, lean = Math.atan((r0 - r1) / H), wall = (q: number): number => r0 + (r1 - r0) * q; let fl = 0;
    b.drop(1, () => {
      shaft(b, R, { y: y0, h: H, r0, r1, bands: t > 1 ? 1 : 0, gold: false, skip: t === 1 ? [0, 4, 5, 6, 7] : [0, 1, 2, 6, 7] });
      if (t === 1) { face(b, wall(0.42), 0, y0 + 0.5, () => archWindow(b, 0.27, 0.5, A, R.hi), lean); stairs(b, { a0: -0.52, a1: -3.5, y0: 0.02, y1: top + 0.1, rad: (q) => wall(q) * 0.97 + 0.02, w: 0.38, ground: 0 }); }
      else { face(b, r0, 0, y0, () => gate(b, R, A, t)); face(b, wall(0.5), t === 2 ? 7 : 1, y0 + H * 0.46, () => archWindow(b, 0.26, 0.52, A, R.hi), lean); }
      if (t === 2) b.at([-wall(0.5) * 0.9, 0, 0.1], () => flyer(b, R, 0.34, y0 + H * 0.84, 0.66), [0, -Math.PI / 2, 0]); if (t === 3) for (const i of [3, 5]) b.at([Math.sin((i / 8) * TAU) * r0 * 0.88, y0, Math.cos((i / 8) * TAU) * r0 * 0.88], () => buttress(b, R, 0.26, H * 0.6, 0.3), [0, (i / 8) * TAU, 0]);
    });
    b.drop(2, () => {
      if (t === 1) { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.stick(BEAM, 0.09, [Math.sin(a) * r1 * 0.9, top - 0.34, Math.cos(a) * r1 * 0.9], [Math.sin(a) * 0.76, top + 0.04, Math.cos(a) * 0.76]); } slab(b, BEAM, 8, 0.84, 0.1, top, 0.02); slab(b, TIMBER, 8, 0.8, 0.07, top + 0.1, 0.02); fl = top + 0.17; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, a2 = ((i + 1.5) / 8) * TAU, P = (q: number, h: number): V3 => [Math.sin(q) * 0.78, fl + h, Math.cos(q) * 0.78]; b.stick(BEAM, 0.08, P(a, -0.05), P(a, 0.3)); if (i !== 3) b.stick(BEAM, 0.055, P(a, 0.24), P(a2, 0.24), { edge: false }); } }
      else fl = deck(b, R, { y: top - 0.06, r: t === 2 ? 0.88 : 0.94, r0: r1, h: 0.26, merlons: 8, gold: t === 3, tooth: 0.24, gaps: t === 3 ? [5, 6] : [] });
      if (t === 2) face(b, 0.87, 1, top + 0.28, () => banner(b, CLOTH.crimson, 0.44, 1.02, { sign: 'bolt', lift: 0.05 })); if (t === 3) face(b, 0.93, 0, top + 0.28, () => banner(b, CLOTH.crimson, 0.46, 0.84, { sign: 'bolt', lift: 0.05 }));
    });
    if (t === 3) b.drop(3, () => face(b, 0.72, 6, y0 + 0.9, () => b.at([0, 0, 0.1], () => bartizan(b, R, ROOF.crimson, 1.45, A, undefined, (y) => b.at([0, y, 0], () => b.part('pen0', [0, 0, 0], () => b.at([0, 0.34, 0], () => streamer(b, CLOTH.crimson, 1.35, 0.34)), [0, Math.PI * 0.75, 0]))))));
    b.at([0, fl, 0], () => b.drop(4, () => b.part('turret', [0, 0, 0], () => engine(b, { k, wing: t === 3, top: t === 1 ? TIMBER : CLOTH.crimson, edge: t === 1 ? IRON : GOLD, lo: t === 1 ? '#5a2c5a' : '#6a1466', hi: t === 1 ? '#f0b070' : '#ff8a5a', c: A, load: () => { b.part('arrow', [0, 0.17 * k, 0.02 * k], () => bolt(b, A, (t === 1 ? 1.25 : 1.4) * k, 0.055 * k, (t === 1 ? 0.44 : 0.58) * k)); b.anchor('muzzle', 0, 0.17 * k, 1.1 * k); } }))));
    b.anchor('lamp', 0, y0 + 0.8, 0.9); if (t > 1) b.light = { anchor: 'lamp', color: A.lamp, intensity: t === 3 ? 5 : 3.5, radius: 5, night: 1 };
    return (r, f, fx) => { breathe(r, f); animBow(r, f, k, 0.75 * k); pennon(r, f); beacon(r, f, fx, 'lamp', A, t === 1 ? 0.9 : 1.5); bang(r, f, fx, 'muzzle', 0.55 * k, COL.gold); };
  }
  const br = branchOf(v), K = t === 5 ? AWAKE : 1, c = br === 1 ? E : S, crown = (_i: number, big: boolean): void => { b.at([0, big ? 0.16 : 0.06, 0], () => bolt(b, c, big ? 0.62 : 0.4, 0.045, big ? 0.42 : 0.3, null), [-Math.PI / 2, 0, 0]); };
  if (br === 1) { // ---- Dragonbane
    const y0 = foot(b, v, R, c, { steps: true }), H = 2.45, r0 = 0.84, r1 = 0.58, wall = (q: number): number => r0 + (r1 - r0) * q; let fl = 0;
    b.at([0, 0, 0], () => {
      b.drop(1, () => { shaft(b, { ...R, mid: R.lo }, { y: y0, h: H, r0, r1, skip: [0, 1, 2, 3, 4, 5, 6, 7], sink: 0.72 }); face(b, r0, 0, y0, () => gate(b, R, c, t)); if (t === 5) for (const i of [1, 6, 3]) vein(b, c, r0, r1, i, y0 + 0.2, H * 0.8, i); });
      b.drop(2, () => spine(b, 14, 0.75, 0.75 + TAU * 1.02, y0 + H - 0.1, y0 + 0.16, (q) => wall(1 - q)));
      b.drop(2, () => { fl = deck(b, R, { y: y0 + H - 0.04, r: 0.98, r0: r1, h: 0.28, merlons: 8, gold: true, tooth: 0.2, gaps: [0, 7] }); });
      b.drop(3, () => b.at([0, y0 + H + 0.16, 0.84], () => skull(b), [0.86, 0, 0], 1.04));
      b.at([0, fl, 0], () => b.drop(4, () => b.part('turret', [0, 0, 0], () => {
        slab(b, BEAM, 8, 0.66, 0.12); slab(b, IRON, 8, 0.52, 0.06, 0.12, 0.02); for (const s of [1, -1]) b.at([s * 0.34, 0.14, 0], () => { b.at([0, 0, 0], () => b.ext(R.mid, [[-0.5, 0], [0.5, 0], [0.24, 0.66], [0, 0.82], [-0.24, 0.66]], 0.17, { b: 0.035 }), [0, Math.PI / 2, 0]); b.at([s * 0.085, 0.56, 0], () => gem(b, c, 0.15, IRON), [0, (s * Math.PI) / 2, 0]); });
        b.part('barrel', [0, 0.72, 0], () => {
          b.at([0, 0, 0], () => glaze(b, { lo: '#3f1a5a', k: 0.45 }, () => b.ext(BEAM, [[-1.5, -0.06], [-1.36, -0.24], [-0.6, -0.2], [0.4, -0.26], [0.92, -0.3], [1.1, -0.06], [1.0, 0.12], [-1.42, 0.12]], 0.44, { grain: 'x', b: 0.04 })), [0, -Math.PI / 2, 0]); for (const z of [-1.1, -0.45, 0.3]) b.box(IRON, 0.5, 0.4, 0.13, 0, -0.26, z);
          b.box(IRON, 0.62, 0.42, 0.36, 0, -0.26, 0.86, { b: 0.05, taper: 0.88 }); b.part('limbs', [0, 0.1, 0.84], () => { for (const s of [1, -1] as const) b.at([s * 0.14, 0, 0], () => dragonLimb(b, 1.12, s), [0, 0, s * 0.3]); });
          b.part('str', [0, 0.24, 0.03], () => { for (const s of [1, -1]) b.rod(lit(c.tip, 0.4, 0.8), 0.03, [s * 2.12, 0, 0.48], [0, 1.05, 0.06], { seg: 4 }); }, [-Math.PI / 2, 0, 0]);
          b.part('arrow', [0, 0.3, 0.12], () => bolt(b, c, 2.6, 0.1, 1.3, CLOTH.crimson));
          b.at([0, -0.08, -1.16], () => b.part('crank', [0, 0, 0], () => { b.rod(IRON, 0.07, [-0.42, 0, 0], [0.42, 0, 0], { seg: 6 }); for (const s of [1, -1]) b.at([s * 0.42, 0, 0], () => { b.torus(BEAM, 0.3, 0.055, 0, 0, 0, { seg: 12 }); b.box(BEAM, 0.58, 0.06, 0.08, 0, -0.03, 0, { edge: false }); b.box(BEAM, 0.08, 0.06, 0.58, 0, -0.03, 0, { edge: false }); }, [0, 0, Math.PI / 2]); })); b.anchor('muzzle', 0, 0.3, 2.35);
        });
        b.at([0, 0.1, -0.7], () => mast(b, 1.7, 0.05, () => b.at([0.02, 0, 0], () => b.part('pen0', [0, 0, 0], () => streamer(b, CLOTH.crimson, 1.7, 0.42), [0, Math.PI / 2, 0]))), [-0.34, 0, 0]);
      })));
    }, undefined, K);
    b.anchor('lamp', 0, (y0 + H) * K, 1.4); if (t === 5) awaken(b, c, R, { y: 6.1, r: 0.7, waist: 2.0, wr: 1.8, crown }); else b.light = { anchor: 'muzzle', color: c.lamp, intensity: 7, radius: 6, night: 0.7 };
    return (r, f, fx) => { breathe(r, f, 0.5); animBow(r, f, 1.5, 1.1); pennon(r, f); embers(r, f, fx, c, 5, 0.6, 1.3, 1.6); beacon(r, f, fx, 'lamp', c, 1.9); bang(r, f, fx, 'muzzle', 1.3, COL.hot); if (on(r, f, fx) && f.ant > 0.02) { r.at('muzzle', _a); fx.sprite(Q.FLARE, _a, 0.9 * f.ant, c.pale, 1, 0, f.t * 2, 0.4); } if (t === 5) awakenAnim(r, f, fx, c); };
  }
  // ---- Storm of Bolts
  const y0 = foot(b, v, R, c, { steps: true }), H = 2.05, N = 7, B = 8, r0 = 0.86, r1 = 0.62, lean = Math.atan((r0 - r1) / H); let fl = 0;
  b.at([0, 0, 0], () => {
    b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0, r1, bands: 1, skip: [0, 1, 6, 7] }); face(b, r0, 0, y0, () => gate(b, R, c, t)); face(b, 0.75, 1, y0 + 1.0, () => archWindow(b, 0.27, 0.54, c, R.hi), lean); for (const i of [3, 5]) b.at([Math.sin((i / 8) * TAU) * 0.76, y0, Math.cos((i / 8) * TAU) * 0.76], () => buttress(b, R, 0.28, H * 0.66, 0.32), [0, (i / 8) * TAU, 0]); if (t === 5) for (const i of [2, 7, 4]) vein(b, c, r0, r1, i, y0 + 0.2, H * 0.75, i); });
    b.drop(3, () => face(b, 0.74, 6, y0 + 1.06, () => balcony(b, c)));
    b.drop(2, () => { fl = deck(b, R, { y: y0 + H - 0.04, r: 1.04, r0: r1, h: 0.3, merlons: 8, gold: true, tooth: 0.2 }); face(b, 1.03, 2, y0 + H + 0.3, () => banner(b, CLOTH.crimson, 0.5, 1.1, { sign: 'bolt' })); });
    b.at([0, fl, 0], () => b.drop(4, () => b.part('turret', [0, 0, 0], () => {
      engine(b, { k: 1.24, wing: true, top: CLOTH.crimson, edge: GOLD, lo: '#5a1a90', hi: '#ff8a6a', c, pairs: 2 });
      // the fan: seven bolts on an arc of iron, and the crown of bolts that feeds it
      b.at([0, 0.5 * 1.24, 0], () => b.part('fan', [0, 0.28, 0], () => { const p: V2[] = []; for (let i = 0; i <= 8; i++) { const a = -0.8 + (i / 8) * 1.6; p.push([Math.sin(a) * 1.2, Math.cos(a) * 1.2]); } for (let i = 8; i >= 0; i--) { const a = -0.8 + (i / 8) * 1.6; p.push([Math.sin(a) * 1.02, Math.cos(a) * 1.02]); } b.at([0, 0, 0], () => b.ext(IRON, p, 0.08, { b: 0.025 }), [Math.PI / 2, 0, 0]); for (let i = 0; i < N; i++) { const a = (i - 3) * 0.235; b.at([0, 0.09, 0], () => b.part('q' + i, [0, 0, 1.0], () => bolt(b, c, 1.0, 0.055, 0.6, CLOTH.crimson)), [0, a, 0]); } }));
      b.at([0, 0.52, -0.66], () => { b.cyl(IRON, 0.3, 0.3, 0.3, 0, -0.42, 0, { seg: 8 }); b.part('drum', [0, 0, 0], () => { slab(b, IRON, 8, 0.5, 0.12, -0.1, 0.03); b.cyl(BEAM, 0.24, 0.2, 0.62, 0, 0, 0, { seg: 8 }); slab(b, GOLD, 8, 0.44, 0.05, 0.58, 0.02); for (let i = 0; i < B; i++) { const a = (i / B) * TAU; out(b, [Math.sin(a) * 0.36, 0.5, Math.cos(a) * 0.36], a, 0.14, () => b.at([0, 0, 0], () => bolt(b, c, 1.1, 0.05, 0.5, null), [-Math.PI / 2, 0, 0])); } }); });
      b.anchor('muzzle', 0, 0.95, 1.5);
    })));
  }, undefined, K);
  b.anchor('lamp', 0, (y0 + H) * K, 1.0); if (t === 5) awaken(b, c, R, { y: 5.7, r: 0.66, waist: 1.8, wr: 1.85, crown }); else b.light = { anchor: 'muzzle', color: c.lamp, intensity: 6, radius: 6, night: 0.7 };
  return (r, f, fx) => {
    breathe(r, f); animBow(r, f, 1.24, 0.9, 2); r.j('drum').ry = f.whirl * (TAU / B) * 3 + f.spin * 0.25; const F = r.j('fan'); F.rx = r.j('barrel').rx; F.z = r.j('barrel').z;
    for (let i = 0; i < N; i++) { const q = r.j('q' + i), u = f.shot - 0.1 - i * 0.03; q.s = u < 0 ? 0.001 : back(u / 0.16, 2.4); q.z = -0.5 * (1 - clamp01(u / 0.2)) - f.ant * 0.08; }
    if (on(r, f, fx) && f.shot < 0.16) { r.at('muzzle', _a); fx.sprite(Q.BURST, _a, 1.1, c.c, 1, f.seed, 0, 0.5); } embers(r, f, fx, c, 4, 0.6, 1.3, 1.6); beacon(r, f, fx, 'lamp', c, 1.8); if (t === 5) awakenAnim(r, f, fx, c);
  };
};
function pennon(r: Rig, f: Frame): void { const p = r.j('pen0'); p.ry = 0.16 + 0.22 * Math.sin(f.t * 1.1 + 1) + kick(f.shot, 0.03, 0.2) * 0.3; p.rz = -0.12 - droop(f) * 0.9 + 0.05 * Math.sin(f.t * 1.7 + 1); }
