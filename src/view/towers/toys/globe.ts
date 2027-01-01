/**
 * Frost spire (`globe`): an old tower that froze through, and the ice has burst it. Nothing holds the ice and nothing is set in gold: it grows, jagged and leaning, through broken masonry.
 * 1 a stump of a ruin with one lance of ice leaning out of it · 2 a taller ruin with a gate and one wall that still stands with its window, a bigger lance · 3 a whole tower whose roof the lance has split in two
 * 4a Blizzard: the roof is gone, six blades of ice bend outward round a turning star of snow · 4b Glass Ice: the whole spire has frozen into one huge crystal, its windows still lit inside · 5 awakened.
 */
import type { Make, V2 } from '../make';
import { hex, type Surf } from '../paint';
import { glassS } from '../glass';
import { Q } from '../fx';
import type { Build, Frame, Rig } from '../rig';
import { K, TAU, boing, droop, kick } from './common';
import { COL, _a, glint, on } from './play';
import { AWAKE, LIGHT, ROCK, ROOF, SNOWY, archWindow, awaken, awakenAnim, beacon, branchOf, breathe, buttress, crystal, deck, face, foot, gate, glaze, glazeUp, goldRing, icicles, lit, out, prism, roof, shaft, slab, tierOf, type Light, type Quarry } from './masonry';

const F = LIGHT.frost, R = ROCK.frost, V: Light = { ...LIGHT.storm, deep: '#2c2f9c', mid: '#6f86f4', tip: '#eef6ff', lamp: '#9fb4ff' }, FLAKE: Surf = { kind: K.FLAKE, c: hex('#ffffff'), gloss: 0.2, metal: 0, p: 0 }, ICE = lit('#d4f6f6', 0.06, 0.6), DEEPICE = lit('#3fc4d6', 0.07, 0.6);
/** soft caps of snow: n in a ring, or at the angles given (keep them off the steps) */
const drifts = (b: Make, n: number | readonly number[], r: number, y: number, s: number, a0 = 0): void => { const A = typeof n === 'number' ? Array.from({ length: n }, (_, i) => a0 + (i / n) * TAU) : n; A.forEach((a, i) => { const q = s * (0.75 + 0.5 * ((i * 0.618) % 1)); b.at([Math.sin(a) * r, y, Math.cos(a) * r], () => b.ball(SNOWY, [q * 1.15, q * 0.42, q * 0.8], 0, -q * 0.06, 0, { seg: 8, yr: [0.35, 1] }), [0, a, 0]); }); };
/** a lance of ice that grew: five uneven sides, widest low down, a smaller twin fused to its side. Indigo at the root, teal, white at the point */
function lance(b: Make, h: number, r: number, c: Light = F, twin = 1): void {
  const S = lit(c.mid, 0.11, 0.62), one = (H: number, q: number, n: number, t: number): void => glazeUp(b, c, 0, H, () => b.facets(S, n, [[q * 0.7, 0, t], [q, H * 0.2, t + 0.02], [q * 0.86, H * 0.58, t - 0.02], [q * 0.5, H * 0.84, t], [0.012, H, t]], 0, 0, 0, 0.1), 0.72), v = b.vary; b.vary = 0; one(h, r, 5, 0.32);
  if (twin) { b.at([r * 0.72, -0.05, r * 0.3], () => one(h * 0.58, r * 0.6, 5, 0.1), [0.05, 0, -0.13]); b.at([-r * 0.62, -0.05, r * 0.42], () => one(h * 0.36, r * 0.46, 4, 0.2), [0.12, 0, 0.2]); } b.vary = v;
}
/** splinters that broke through: [angle, height, radius where they come out, length, thickness, lean outward] */
function splinters(b: Make, L: readonly (readonly [number, number, number, number, number, number])[], c: Light = F): void { for (const [a, y, q, l, r, lean] of L) b.at([Math.sin(a) * q, y, Math.cos(a) * q], () => b.at([0, 0, 0], () => lance(b, l, r, c, 0), [lean, 0, 0]), [0, a, 0]); }
/** rime: frost that has run down a wall from height y on face i, in teeth of different length */
function rime(b: Make, r: number, i: number, y: number, l: number, lean = 0, k = 1): void { const w = r * 2 * Math.sin(Math.PI / 8) * 0.98 * k, n = 5, o: V2[] = [[w / 2, 0.05], [-w / 2, 0.05]]; for (let j = 0; j < n; j++) { const x = -w / 2 + (w * j) / n, q = l * (0.35 + 0.65 * ((j * 0.618 + i * 0.37) % 1)); o.push([x, -q * 0.22], [x + w / n / 2, -q]); } o.push([w / 2, -l * 0.15]); face(b, r, i, y, () => glaze(b, { lo: '#7fd8e6', hi: '#ffffff', k: 0.7, kh: 0.6 }, () => b.ext(SNOWY, o, 0.085, { b: 0.02 })), lean); }
/** what still stands of a wall: eight pieces, each as high as `h` says, broken in steps. `win` = a piece that has kept its window */
function ruin(b: Make, Q0: Quarry, o: { y: number; r: number; h: number[]; th?: number; win?: number }): void {
  const th = o.th ?? 0.17, w = o.r * 2 * Math.sin(Math.PI / 8) * 1.03, H = o.h, at = (i: number): number => H[(i + 8) % 8]; glaze(b, { lo: Q0.glaze, hi: '#e6fbff', k: 0.3, kh: 0.42, strata: true }, () => { for (let i = 0; i < 8; i++) { const h = at(i), l = Math.min(h, (h + at(i - 1)) / 2), q = Math.min(h, (h + at(i + 1)) / 2); if (h < 0.06) continue; const hole: V2[] = [[-0.15, 0.24], [0.15, 0.24], [0.15, 0.62], [0, 0.86], [-0.15, 0.62]]; face(b, o.r, i, o.y, () => b.at([0, 0, -th / 2], () => b.ext(i % 2 ? Q0.mid : Q0.hi, [[-w / 2, 0], [w / 2, 0], [w / 2, q], [w * 0.26, q * 1.02], [w * 0.2, h], [-w * 0.12, h * 1.04], [-w * 0.2, h * 0.93], [-w * 0.3, l], [-w / 2, l]], th, { b: 0.03, holes: i === o.win && h > 0.98 ? [hole] : undefined }))); } });
}
/** one half of a roof that has been split: four boards of slate from the eaves to where the tip was. side 1 = right, -1 = left */
function halfRoof(b: Make, S: Surf, side: 1 | -1, r: number, h: number): void {
  const ap = r * Math.cos(Math.PI / 8), w = r * 2 * Math.sin(Math.PI / 8), l = Math.hypot(h, ap), lean = Math.atan(ap / h); glaze(b, { lo: '#1b1f86', hi: '#c6fbff', k: 0.45, kh: 0.5, pow: 1.1 }, () => { for (let i = 0; i < 4; i++) { const a = side * (i + 0.5) * (TAU / 8), cut = l * [0.9, 0.97, 0.94, 0.82][i]; out(b, [Math.sin(a) * ap, 0, Math.cos(a) * ap], a, -lean, () => b.ext(S, [[-w / 2, 0], [w / 2, 0], [(w / 2) * (1 - cut / l) + 0.02, cut], [-(w / 2) * (1 - cut / l) - 0.02, cut * 0.97]], 0.11, { b: 0.03 })); } });
  for (let i = 0; i < 4; i++) { const a = side * (i + 0.5) * (TAU / 8); b.at([Math.sin(a) * (ap + 0.03), -0.02, Math.cos(a) * (ap + 0.03)], () => b.box(R.hi, w * 1.06, 0.1, 0.13, 0, 0, 0, { b: 0.025 }), [0, a, 0]); }
}
/** small splinters circling on a joint */
function shards(b: Make, name: string, n: number, r: number, y: number, h: number, c: Light = F, tilt = 0.12): void { b.at([0, y, 0], () => b.part(name, [0, 0, 0], () => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.at([Math.sin(a) * r, 0.12 * Math.sin(i * 2.1), Math.cos(a) * r], () => crystal(b, c, h * (i % 2 ? 0.7 : 1), h * 0.2, { float: true, n: 4, glow: 0.18 }), [0.25, a, 0.35]); } }, [tilt, 0, tilt * 0.6])); }
/** star of snow standing in the XY plane, six arms */
function snowstar(b: Make, r: number, S: Surf, d: number): void { for (let i = 0; i < 6; i++) b.at([0, 0, 0], () => { b.ext(S, [[-0.05 * r, 0.1 * r], [0.05 * r, 0.1 * r], [0.085 * r, 0.62 * r], [0, r], [-0.085 * r, 0.62 * r]], d, { b: 0.02 }); for (const s of [1, -1]) for (const [q, l] of [[0.36, 0.3], [0.62, 0.22]]) b.at([0, q * r, 0], () => b.ext(S, [[-0.035 * r, 0], [0.035 * r, 0], [0.035 * r, l * 0.7 * r], [0, l * r], [-0.035 * r, l * 0.7 * r]], d * 0.8, { b: 0 }), [0, 0, s * 0.95]); }, [0, 0, (i / 6) * TAU]); }


function animIce(r: Rig, f: Frame): void { const h = r.j('ice'), d = droop(f), k = kick(f.shot, 0.05, 0.25); h.s = 1 + k * 0.035; for (const [n, s, w] of [['orb', -0.5, 1.1], ['orb2', 0.4, 0.9]] as const) { const o = r.j(n); o.ry = f.spin * s; o.y = 0.05 * Math.sin(f.t * w + 2) - d * 0.3; } }
/** flakes that sink round the tower, more of them the colder it is */
function snowfall(r: Rig, f: Frame, fx: Parameters<ReturnType<Build>>[2], n: number, top: number, rad: number, size = 0.17): void { if (!on(r, f, fx)) return; const o = r.root.position; for (let i = 0; i < n; i++) { const q = f.t * 0.15 + i / n + f.seed * 0.13, u = q % 1, a = Math.floor(q) * 2.4 + i * 2.1 + u * 1.5, d = rad + u * 0.5, k = Math.sin(u * Math.PI); _a.set(o.x + Math.sin(a) * d, o.y + top - u * (top - 0.3), o.z + Math.cos(a) * d); fx.sprite(Q.FLAKE, _a, size * k, i % 2 ? COL.white : COL.ice, 1 - f.dis, 0, u * 2.5 + i, 0); } }

/** what the crown of an awakened one is made of */
const crownOf = (b: Make, c: Light) => (i: number, big: boolean): void => { b.at([0, -0.08, 0], () => lance(b, big ? 0.86 : 0.5, big ? 0.13 : 0.1, c, 0), [0.1 * (i % 3), 0, 0.12 * ((i % 3) - 1)]); };

export const globe: Build = (b, v) => {
  const t = tierOf(v), br = branchOf(v);
  if (t === 1) {
    const y0 = foot(b, v, R, F, { marks: true, rock: 1.9 }), H = 0.72, top = y0 + H; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.78, r1: 0.7, skip: [0] }); slab(b, lit(F.deep, 0.05), 8, 0.66, 0.06, top - 0.03); ruin(b, R, { y: top - 0.02, r: 0.7, h: [0.16, 0.08, 0.28, 0.62, 0.86, 0.94, 0.66, 0.34] }); for (const [i, l] of [[5, 0.6], [6, 0.9], [7, 0.5]] as const) rime(b, 0.72, i, top + 0.06, l, 0.1); });
    b.drop(3, () => b.at([0.06, top - 0.5, 0], () => b.part('ice', [0, 0, 0], () => lance(b, 2.5, 0.36)), [0.05, 0, -0.24])); b.drop(2, () => splinters(b, [[-0.75, top - 0.2, 0.42, 1.0, 0.16, 0.62], [0.5, top - 0.25, 0.44, 0.74, 0.14, 0.8], [1.75, top - 0.5, 0.5, 0.95, 0.17, 1.0]])); drifts(b, [1.05, 2.1, 3.5, -1.15, -2.2], 0.96, y0 - 0.03, 0.23); b.anchor('tip', 0.56, top + 1.9, 0.1); b.anchor('lamp', 0.2, top + 0.7, 0.3);
    return (r, f, fx) => { breathe(r, f); animIce(r, f); beacon(r, f, fx, 'lamp', F, 1.2); snowfall(r, f, fx, 3, y0 + 1.9, 0.8); glint(r, f, fx, 'tip', 0.3, 3.1); };
  }
  if (t === 2) {
    const y0 = foot(b, v, R, F, { steps: true }), H = 1.5, top = y0 + H, lean = 0.1; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.8, r1: 0.66, skip: [0, 1, 7] }); face(b, 0.8, 0, y0, () => gate(b, R, F, t)); slab(b, lit(F.deep, 0.05), 8, 0.62, 0.06, top - 0.03); });
    b.drop(2, () => { ruin(b, R, { y: top - 0.02, r: 0.66, h: [0.14, 0.1, 0.16, 0.5, 0.9, 1.14, 1.3, 0.66], win: 6 }); for (const [i, l] of [[6, 1.15], [7, 0.8], [1, 0.55], [5, 0.7], [3, 0.6]] as const) rime(b, 0.68, i, top + 0.05, l, lean); });
    b.drop(3, () => b.at([0.04, top - 0.6, 0], () => b.part('ice', [0, 0, 0], () => lance(b, 3.1, 0.43)), [0.06, 0, -0.22])); b.drop(3, () => splinters(b, [[-0.5, top - 0.3, 0.4, 1.15, 0.18, 0.7], [0.7, top - 0.3, 0.42, 1.1, 0.17, 0.85], [1.75, top - 0.75, 0.52, 0.95, 0.17, 1.05], [2.6, top - 0.3, 0.44, 1.0, 0.16, 0.7], [-1.2, y0 + 0.3, 0.66, 0.6, 0.13, 0.95]])); drifts(b, [1.05, 2.1, 3.5, -1.15, -2.2], 0.94, y0 - 0.03, 0.23);
    b.anchor('tip', 0.68, top + 2.3, 0.1); b.anchor('lamp', 0.2, top + 0.9, 0.3); b.light = { anchor: 'lamp', color: F.lamp, intensity: 4, radius: 5, night: 1 }; return (r, f, fx) => { breathe(r, f); animIce(r, f); beacon(r, f, fx, 'lamp', F, 1.6); snowfall(r, f, fx, 4, top + 1.9, 1.0); glint(r, f, fx, 'tip', 0.3, 3.1); };
  }
  if (t === 3) {
    const y0 = foot(b, v, R, F, { steps: true }), H = 1.7, top = y0 + H; let fl = 0; b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.82, r1: 0.6, bands: 0, skip: [0, 1, 7] }); face(b, 0.82, 0, y0, () => gate(b, R, F, t)); face(b, 0.72, 7, y0 + 0.86, () => archWindow(b, 0.26, 0.52, F, R.hi), 0.13); });
    b.drop(2, () => { fl = deck(b, R, { y: top - 0.05, r: 0.9, r0: 0.6, h: 0.22, floor: R.lo }); icicles(b, ICE, 11, 0.84, top + 0.16, 0.3); glaze(b, { lo: R.glaze, k: 0.3 }, () => prism(b, R.mid, 8, 0.66, 0.66, 0.66, fl - 0.03)); for (const i of [0, 2, 6]) face(b, 0.66, i, fl + 0.06, () => archWindow(b, 0.24, 0.48, F, R.hi, false)); for (const [i, l] of [[1, 0.5], [7, 0.6], [3, 0.5], [5, 0.55]] as const) rime(b, 0.68, i, fl + 0.6, l); });
    const ry = fl + 0.62; b.drop(3, () => b.at([0.02, fl - 0.5, 0], () => b.part('ice', [0, 0, 0], () => lance(b, 3.5, 0.46)), [0.07, 0, -0.15]));
    b.drop(4, () => { b.at([0.2, ry, 0], () => halfRoof(b, ROOF.ice, 1, 0.86, 1.36), [0, 0, -0.3]); b.at([-0.13, ry, 0], () => halfRoof(b, ROOF.ice, -1, 0.86, 1.5), [0, 0, 0.13]); });
    b.drop(4, () => splinters(b, [[-0.35, fl + 0.3, 0.5, 1.0, 0.17, 0.95], [0.9, fl + 0.2, 0.5, 1.25, 0.19, 1.0], [1.9, top - 0.7, 0.52, 1.0, 0.18, 1.05], [-1.9, top - 0.3, 0.5, 0.9, 0.16, 1.1], [3.0, fl + 0.2, 0.5, 1.1, 0.17, 0.9]])); b.drop(5, () => shards(b, 'orb', 5, 1.34, ry + 0.95, 0.5)); drifts(b, [1.05, 2.1, 3.5, -1.15, -2.2], 0.96, y0 - 0.03, 0.23);
    b.anchor('tip', 0.5, fl + 2.8, 0.15); b.anchor('lamp', 0.1, ry + 0.4, 0.5); b.light = { anchor: 'lamp', color: F.lamp, intensity: 7, radius: 6, night: 0.7 }; return (r, f, fx) => { breathe(r, f); animIce(r, f); beacon(r, f, fx, 'lamp', F, 1.9); snowfall(r, f, fx, 5, ry + 1, 1.2); glint(r, f, fx, 'tip', 0.32, 3.1); };
  }
  const K5 = t === 5 ? AWAKE : 1;
  if (br === 1) { // ---- Blizzard
    const y0 = foot(b, v, R, F, { steps: true }), H = 2.05, top = y0 + H, ey = top + 1.66; b.at([0, 0, 0], () => {
      b.drop(1, () => { shaft(b, R, { y: y0, h: H, r0: 0.84, r1: 0.56, bands: 1, skip: [0, 1, 7] }); face(b, 0.84, 0, y0, () => gate(b, R, F, t)); face(b, 0.72, 1, y0 + 0.92, () => archWindow(b, 0.27, 0.54, F, R.hi), 0.14); for (const i of [3, 5]) b.at([Math.sin((i / 8) * TAU) * 0.74, y0, Math.cos((i / 8) * TAU) * 0.74], () => buttress(b, R, 0.28, H * 0.7, 0.34), [0, (i / 8) * TAU, 0]); });
      b.drop(2, () => { slab(b, R.hi, 8, 0.78, 0.14, top, 0.04); icicles(b, ICE, 12, 0.72, top, 0.34); for (const [i, l] of [[0, 0.34], [7, 0.8], [6, 1.1], [2, 0.7], [4, 0.9]] as const) rime(b, 0.6, i, top - 0.02, l, 0.14); drifts(b, 9, 0.58, top + 0.12, 0.2); });
      // blades of ice, bent outward by the storm: long and short in turn
      b.drop(3, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + TAU / 12, big = i % 2 === 0, h = big ? 2.1 : 1.5, e = big ? 1.62 : 1.5; b.at([0, top + 0.06, 0], () => glaze(b, { lo: F.deep, hi: '#f4ffff', k: 0.8, kh: 0.85, facet: 0.1 }, () => b.tube(DEEPICE, (q) => 0.2 * Math.pow(1 - q, 0.7) * (0.75 + q) + 0.012, [[0, -0.05, 0.42], [0, h * 0.36, 0.78], [0, h * 0.74, 1.16], [0, h, e]], { n: 6, seg: 4, flat: 1.9 })), [0, a + 0.1, 0]); } });
      b.drop(4, () => { b.at([0, ey, 0], () => b.part('eye', [0, 0, 0], () => { glaze(b, { lo: '#a8ecf2', hi: '#ffffff', k: 0.6, kh: 0.6 }, () => snowstar(b, 1.12, lit('#dff9fa', 0.12, 0.7), 0.16)); for (const s of [1, -1]) b.at([0, 0, s * 0.07], () => b.at([0, 0, 0], () => crystal(b, F, 0.22, 0.2, { n: 6, glow: 0.3, tw: 0 }), [(s * Math.PI) / 2, 0, 0])); b.anchor('eye', 0, 0, 0.3); })); shards(b, 'orb', 7, 1.5, top + 0.95, 0.44, F, 0.2); b.at([0, top + 0.95, 0], () => b.part('gale', [0, 0, 0], () => { b.flakes(FLAKE, 54, 1.5, 0.055, 1); })); });
    }, undefined, K5);
    if (t === 5) awaken(b, F, R, { y: (ey + 1.15) * AWAKE, r: 0.62, waist: 1.95, wr: 1.85, crown: crownOf(b, F), ring: ICE }); else b.light = { anchor: 'eye', color: F.lamp, intensity: 8, radius: 7, night: 0.5 };
    return (r, f, fx) => {
      breathe(r, f); animIce(r, f); beacon(r, f, fx, 'eye', F, 2.0); const s = f.shot < 1.2 ? f.shot : 9, E = r.j('eye'); E.rz = f.spin * 0.5 + (s < 1.2 ? (1 - Math.exp(-s * 4)) * TAU : 0); E.ry = 0.35 * Math.sin(f.t * 0.7); E.y = 0.07 * Math.sin(f.t * 1.4) - droop(f) * 0.5 + 0.12 * kick(f.shot, 0.06, 0.25); E.s = 1 + 0.22 * kick(f.shot, 0.06, 0.25) - 0.12 * f.ant; E.sy = 1 + (s < 0.9 ? 0.08 * boing(s, 6, 4) : 0); r.data.swirl = f.spin * 1.0;
      snowfall(r, f, fx, 8, ey + 0.6, 1.45, 0.2); if (on(r, f, fx)) { const o = r.root.position; r.at('eye', _a); if (f.shot < 0.7) { const u = f.shot / 0.7, e = 1 - (1 - u) ** 3; fx.sprite(Q.FLARE, _a, 2.4 * (1 - u), COL.ice, 1, 0, 0.4, 0.5); _a.set(o.x, o.y + 0.12, o.z); fx.sprite(Q.RING, _a, 1.3 + e * 5.8, COL.ice, 1 - u, 0, 0, 0.3 * (1 - u)); } } if (t === 5) awakenAnim(r, f, fx, F);
    };
  }
  // ---- Glass Ice: the spire stands frozen inside its crystal
  const y0 = foot(b, v, R, V, { marks: true }), H = 2.05, top = y0 + H; b.at([0, 0, 0], () => {
    b.drop(1, () => { b.facets(R.lo, 8, [[0.94, 0, 0.5], [0.84, 0.2, 0.5]], 0, y0, 0); drifts(b, 9, 0.84, y0 + 0.18, 0.2, 0.1); shaft(b, R, { y: y0 + 0.1, h: H, r0: 0.5, r1: 0.4 }); for (const [i, y] of [[0, 0.5], [1, 1.2], [3, 0.7], [5, 1.1], [7, 1.0]] as const) face(b, 0.45, i, y0 + y, () => archWindow(b, 0.22, 0.5, LIGHT.amber, R.hi, false), 0.05); roof(b, ROOF.royal, { y: top + 0.1, r: 0.46, h: 1.05, lo: '#1c1c8a', hi: '#c8f0ff', rim: R.hi, tip: null }); });
    const cr = (x: number, z: number, h: number, r: number, tilt: number, a: number, c: string, own: number): void => { b.at([x, y0 + 0.14, z], () => b.at([0, 0, 0], () => b.glass(() => glazeUp(b, { ...V, deep: '#2233b8', tip: '#e6fffb' }, 0, h, () => b.facets(glassS(c, 3, 0.34, 0, own), 6, [[r * 0.7, 0], [r, h * 0.2], [r * 0.92, h * 0.6], [0.012, h]], 0, 0, 0, 0.08))), [tilt, 0, 0]), [0, a, 0]); };
    b.drop(2, () => { cr(0, 0, 4.7, 0.78, 0, 0.26, '#37b4d0', 0.3); for (const [a, h, r, c] of [[0.9, 2.9, 0.37, '#5a64f0'], [3.0, 3.3, 0.4, '#3cc8d4'], [5.1, 2.5, 0.35, '#6a6cf4']] as const) cr(Math.sin(a) * 0.5, Math.cos(a) * 0.5, h, r, 0.2, a, c, 0.34); }); b.drop(3, () => splinters(b, [0, 1, 2, 3, 4, 5].map((i) => [(i / 6) * TAU + 0.52, y0 + 0.04, 0.66, [1.5, 1.05, 1.8, 1.1, 1.4, 1.2][i], 0.24 - (i % 2) * 0.05, 0.5 + (i % 2) * 0.16] as const)));
    b.at([0, y0 + 3.2, 0], () => b.drop(4, () => { b.part('orb', [0, 0, 0], () => goldRing(b, 1.16, 0.055, 6, V, ICE), [0.18, 0, 0.1]); b.part('orb2', [0, 0.72, 0], () => goldRing(b, 0.74, 0.045, 4, F, ICE), [-0.2, 0, -0.14]); })); b.anchor('tip', 0, y0 + 4.65, 0); b.anchor('side', 0.6, y0 + 1.8, 0.6);
  }, undefined, K5);
  if (t === 5) awaken(b, V, R, { y: (y0 + 5.0) * AWAKE, r: 0.62, waist: 0, wr: 1.85, stones: 5, crown: crownOf(b, V), ring: ICE }); else b.light = { anchor: 'side', color: V.lamp, intensity: 7, radius: 6, night: 0.6 };
  return (r, f, fx) => { breathe(r, f); animIce(r, f); beacon(r, f, fx, 'side', V, 2.1); glint(r, f, fx, 'tip', 0.36, 2.1); glint(r, f, fx, 'side', 0.3, 2.7, COL.white, 0.4); snowfall(r, f, fx, 5, y0 + 3.9, 1.25, 0.2); if (t === 5) awakenAnim(r, f, fx, V); };
};
export function moonShape(s: number): [number, number][] { const o: [number, number][] = []; for (let i = 0; i <= 18; i++) { const a = 0.75 + (i / 18) * (TAU - 1.5); o.push([Math.cos(a) * s, Math.sin(a) * s]); } for (let i = 1; i < 12; i++) { const a = TAU - 1.05 - (i / 12) * (TAU - 2.1); o.push([Math.cos(a) * s * 0.76 + s * 0.38, Math.sin(a) * s * 0.76]); } return o; }
