/**
 * The trip-hammer. Everything in it does what it looks like it does: melt runs down a launder onto an overshot wheel, the wheel turns a shaft,
 * four cams on the shaft lean on the tail of a fourteen-unit beam, the beam tips over its trunnions, and eleven tonnes of head come up. Then the cam lets go.
 * The head is the fist of a giant who lost a wager with the smiths. It has never stopped being angry about it.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { ball, beam, box, chain, cyl, extrude, hexa, lathe, log, prism, ring, rrect, sweep, tube, type Batch, type Built, type V2, type V3 } from '@/kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { GLYPHS } from '@/view/hearth';
import { LAVA_Y, PLACES as P, ground } from './land';

const TIMBER = '#cf9158', TIMBER2 = '#ab7044', GREEN = '#3fb59b', IRON = '#5f749f', PALE = '#8fa2c8';
/** cam circle, lever arms, how far the head comes up (radians of the beam) */
const TIP = 3.8, TAIL = 4.0, ARM = 9.8, FULL = 0.325, Q = Math.PI / 2;
const TOP = 3.45; // working face of the anvil, world y
const PX = P.pivot.x, PY = P.pivot.y, SX = P.shaft.x, SY = P.shaft.y, Z = P.plane, WZ = P.wheelZ, WR = 4.2;

const rivets = (b: Batch, pts: V3[], r = 0.055, c = PALE): void => { for (const p of pts) b.add(ball(r, 6), 'iron', { at: p, color: c, jitter: 0 }); };
/** iron hoop round a squared timber lying along X */
const hoop = (b: Batch, x: number, y: number, w: number, h: number, d: number, c = IRON): void => {
  b.add(sweep(rrect(0.09, w, 0.025), [[0, -h / 2 - 0.02, -d / 2 - 0.02], [0, h / 2 + 0.02, -d / 2 - 0.02], [0, h / 2 + 0.02, d / 2 + 0.02], [0, -h / 2 - 0.02, d / 2 + 0.02]], { closed: true, smooth: false, up: [1, 0, 0] }), 'iron', { at: [x, y, 0], color: c });
  for (const s of [-1, 1]) rivets(b, [[x, y - h * 0.28, s * (d / 2 + 0.07)], [x, y + h * 0.28, s * (d / 2 + 0.07)]]);
};
/** two raking legs, a king post, a sill and iron shoes. Stands in the XY plane with its bearing at height h */
function trestle(b: Batch, x: number, z: number, h: number, spread: number, o: { t?: number; post?: number } = {}): void {
  const g = Math.min(ground(x - spread, z), ground(x + spread, z), ground(x, z)), t = o.t ?? 0.52;
  b.add(box(spread * 2 + 1.0, 0.7, t + 0.55, { bevel: 0.07 }), 'granite', { at: [x, g + 0.05, z], color: '#8a83b4' });
  b.add(beam([x - spread - 0.1, g + 0.55, z], [x + spread + 0.1, g + 0.55, z], t, 0.36), 'wood.rough', { color: TIMBER2 });
  for (const s of [-1, 1]) { b.add(beam([x + s * spread, g + 0.6, z], [x + s * 0.32, h - 0.15, z], t * 0.86, t * 0.86), 'wood.rough', { color: TIMBER }); b.add(box(0.62, 0.34, t + 0.12), 'iron', { at: [x + s * (spread - 0.02), g + 0.84, z], rot: [0, 0, s * 0.28], color: IRON }); }
  b.add(box(t * 0.8, h - g - 0.4, t * 0.8, { grain: 'y' }), 'wood.rough', { at: [x, (h + g) / 2, z], color: TIMBER2 });
  const m = g + (h - g) * 0.46, w = lerp(spread, 0.32, 0.46) + 0.2; b.add(beam([x - w, m, z], [x + w, m, z], t * 0.7, 0.3), 'wood.rough', { color: TIMBER }); rivets(b, [[x - w + 0.24, m, z + t * 0.4], [x + w - 0.24, m, z + t * 0.4], [x, m, z + t * 0.42]], 0.07);
  // plummer block: a split iron bearing with a green bronze cap
  b.add(box(1.25, 0.42, t + 0.22, { bevel: 0.05 }), 'iron', { at: [x, h - 0.32, z], color: IRON });
  b.add(cyl(0.56, 0.56, t + 0.1, 18).rot(Math.PI / 2, 0, 0).move(0, 0, -(t + 0.1) / 2), 'copper.patina', { at: [x, h, z], color: GREEN }); for (const s of [-1, 1]) b.add(cyl(0.1, 0.1, 0.36, 6), 'steel', { at: [x + s * 0.5, h - 0.14, z] });
  if (o.post) { b.add(box(t * 0.7, o.post - h - 0.3, t * 0.7, { grain: 'y' }), 'wood.rough', { at: [x, (o.post + h + 0.5) / 2, z], color: TIMBER }); }
}

export interface Hammer { group: THREE.Group; update(dt: number, t: number, heat: number): void; mech(phase: 'warn' | 'active' | 'idle', p: number): void; /** set by the caller: the head has just met the anvil (0..1) */ onHit: (force: number) => void; readonly head: number; readonly steam: number; dispose(): void }
/** Adds the machine to the scene's batch. Call `rig(built, engine)` after b.build(). */
export function buildHammer(b: Batch): (built: Built, engine: Engine) => Hammer {
  // ---------------------------------------------------------------- frame
  for (const s of [-1, 1]) trestle(b, PX, Z + s * 1.75, PY, 1.5, { t: 0.58, post: 8.1 });
  b.add(beam([PX, 8.2, Z - 2.7], [PX, 8.2, Z + 2.7], 0.5, 0.5), 'wood.rough', { color: TIMBER }); for (const s of [-1, 1]) { b.add(beam([PX, 7.3, Z + s * 1.75], [PX, 8.0, Z + s * 0.9], 0.24, 0.24), 'wood.rough', { color: TIMBER2 }); b.add(box(0.6, 0.12, 0.6), 'copper.patina', { at: [PX, 8.5, Z + s * 2.4], color: GREEN }); }
  trestle(b, SX, Z + 1.6, SY, 1.25); trestle(b, SX, Z - 1.5, SY, 1.25);
  // back bearing stands in the melt on a bundle of basalt
  for (const [dx, dz, h] of [[0, 0, 2.6], [0.62, 0.3, 1.7], [-0.6, 0.25, 1.5], [0.2, -0.6, 1.9], [-0.35, 0.7, 1.1]]) b.add(prism(Array.from({ length: 6 }, (_, i): V2 => [Math.cos(i * 1.047) * 0.42, Math.sin(i * 1.047) * 0.42]), h + 1.6, { bevel: 0.05 }), 'basalt', { at: [SX + dx, LAVA_Y - 1.4, WZ - 1.9 + dz], color: '#554e80' });
  b.add(box(0.9, SY - 1.0, 0.7, { grain: 'y' }), 'iron', { at: [SX, (SY + 1.0) / 2 - 0.1, WZ - 1.9], color: IRON }); b.add(box(1.5, 0.5, 0.9), 'iron', { at: [SX, SY - 0.4, WZ - 1.9], color: IRON }); b.add(cyl(0.6, 0.6, 0.8, 18).rot(Math.PI / 2, 0, 0), 'copper.patina', { at: [SX, SY, WZ - 2.3], color: GREEN });
  // ---------------------------------------------------------------- anvil
  const ax = P.anvil.x, az = P.anvil.z, ag = ground(ax, az);
  b.add(box(4.5, 0.75, 2.5, { bevel: 0.09 }), 'granite', { at: [ax, ag + 0.1, az], color: '#9a93c4' });
  b.add(box(3.7, 0.5, 2.0, { bevel: 0.05 }), 'wood.rough', { at: [ax, ag + 0.68, az], color: TIMBER2 }); for (const x of [-1.5, 1.5]) b.at([ax + x, ag + 0.68, az], () => hoop(b, 0, 0, 0.26, 0.5, 2.0));
  const y0 = ag + 0.92, H = TOP - y0, out: V2[] = [[-1.7, 0], [1.7, 0], [1.72, 0.16], [1.25, 0.34], [0.92, 0.52], [0.86, 0.68], [1.15, 0.8], [1.7, 0.84], [2.45, 0.9], [2.95, 0.985], [2.9, 1.0], [-2.05, 1.0], [-2.1, 0.86], [-1.2, 0.76], [-0.9, 0.62], [-0.98, 0.46], [-1.3, 0.32], [-1.72, 0.16]];
  const anvil = extrude(out.map(([x, y]): V2 => [x, y * H]), 1.55, { bevel: 0.06 }).warp((p) => { const y = p[1] / H, w = y < 0.6 ? lerp(1.18, 0.74, smooth(0.05, 0.55, y)) : lerp(0.74, 1, smooth(0.6, 0.82, y)); p[2] *= w * (p[0] > 1.25 ? Math.sqrt(Math.max(0.02, 1 - ((p[0] - 1.25) / 1.72) ** 1.7)) : 1); if (p[0] > 1.45 && y > 0.97) p[1] -= 0.05; }).smooth(38);
  b.add(anvil, ['steel', { color: '#6c86bc', rough: 1.8, core: '#c6d6f0', edge: 0.6, dirt: 0.12, dirtColor: '#2a3050' }], { at: [ax, y0, az], wear: 0.06 }); b.add(box(3.1, 0.05, 1.5, { bevel: 0.02 }), 'steel', { at: [ax - 0.35, TOP + 0.0, az], color: '#d2e0f4' });
  // what is being made: a blade, white at the heart and red at the edge
  b.at([ax - 0.35, TOP + 0.03, az], [0, 0.34, 0], () => { b.add(hexa([[-1.5, 0, 0.17], [1.15, 0, 0.17], [1.15, 0.08, 0.1], [-1.5, 0.08, 0.1], [-1.5, 0, -0.17], [1.15, 0, -0.17], [1.15, 0.08, -0.1], [-1.5, 0.08, -0.1]], { bevel: 0.01 }), 'glow.fire', { color: '#ff8a2c' }); b.add(hexa([[1.15, 0, 0.17], [1.8, 0, 0.01], [1.8, 0.03, 0.01], [1.15, 0.08, 0.1], [1.15, 0, -0.17], [1.8, 0, -0.01], [1.8, 0.03, -0.01], [1.15, 0.08, -0.1]], { bevel: 0.01 }), 'glow.fire', { color: '#ff7a24' }); b.add(box(2.5, 0.03, 0.09, { bevel: 0.01 }), 'glow.fire', { at: [-0.15, 0.09, 0], color: '#ffe0a0' }); b.add(box(0.7, 0.07, 0.12, { bevel: 0.02 }), 'iron', { at: [-1.8, 0.04, 0], color: '#4c4868' }); });
  // ---------------------------------------------------------------- the beam and its eleven tonnes
  b.node('helve', [PX, PY, Z], 0, (n) => {
    n.add(box(12.4, 0.86, 0.95, { bevel: 0.06, grain: 'x' }), 'wood.rough', { at: [2.7, -0.04, 0], color: '#dba668' });
    n.add(box(7.4, 0.42, 0.82, { bevel: 0.06, grain: 'x', taper: [0.8, 0.9] }), 'wood.rough', { at: [1.8, 0.58, 0], color: TIMBER }); n.add(box(5.6, 0.34, 0.8, { bevel: 0.05, grain: 'x' }), 'wood.rough', { at: [0.6, -0.62, 0], color: TIMBER2 });
    for (const x of [-3.1, -2.2, 6.4, 7.6]) hoop(n, x, -0.04, 0.24, 0.86, 0.95); for (const x of [2.1, 4.2]) hoop(n, x, 0.17, 0.24, 1.3, 0.97); hoop(n, -1.35, -0.04, 0.24, 1.7, 0.97);
    // trunnion saddle
    n.add(box(1.5, 1.5, 1.24, { bevel: 0.08 }), 'iron', { color: IRON }); n.add(cyl(0.3, 0.3, 4.4, 16).rot(Math.PI / 2, 0, 0).move(0, 0, -2.2), 'steel', { color: '#9db0d4' }); for (const s of [-1, 1]) { n.add(cyl(0.5, 0.42, 0.12, 6).rot((s * Math.PI) / 2, 0, 0), 'steel', { at: [0, 0, s * 2.2] }); n.add(cyl(0.6, 0.6, 0.12, 20).rot(Math.PI / 2, 0, 0), 'copper.patina', { at: [0, 0, s * 0.68 - 0.06], color: GREEN }); rivets(n, [[-0.55, 0.55, s * 0.64], [0.55, 0.55, s * 0.64], [-0.55, -0.55, s * 0.64], [0.55, -0.55, s * 0.64]], 0.08); }
    // tail shoe, worn bright where the cams have leaned on it for years
    n.add(box(0.9, 1.05, 1.1, { bevel: 0.06 }), 'iron', { at: [-3.5, -0.02, 0], color: IRON }); n.add(box(0.62, 0.14, 1.0, { bevel: 0.03 }), 'steel', { at: [-3.72, 0.55, 0], color: '#dce8f6' });
    // the fist: knuckles to the right, the palm toward the road, the thumb locked over the fingers; a cuff of brass where the beam goes into the arm
    n.at([ARM, 0, 0], () => {
      const b0 = TOP + 0.06 - PY, SK = '#8f8ac0', SK2 = '#a29cd2', LOW = '#736da6';
      n.add(cyl(1.02, 1.16, 1.5, 12).rot(0, 0, -Math.PI / 2), 'granite', { at: [-2.5, -0.15, 0], color: LOW }); for (const [x, r] of [[-2.55, 1.10], [-1.32, 1.24]]) n.add(lathe([[r, -0.2], [r + 0.13, -0.15], [r + 0.13, 0.15], [r, 0.2]], 18, { bevel: 0 }).rot(0, 0, Math.PI / 2), 'brass', { at: [x, -0.15, 0], color: '#f0b64a' }); for (let k = 0; k < 8; k++) { const a = k * 0.785; n.add(lathe([[0.17, 0], [0.14, 0.12], [0, 0.42]], 6, { bevel: 0 }), 'brass', { at: [-1.95, -0.15 + Math.cos(a) * 1.16, Math.sin(a) * 1.16], rot: [a, 0, 0], color: '#f0b64a' }); }
      n.add(box(2.5, 3.0, 2.0, { bevel: 0.34, taper: [0.94, 0.94] }), 'granite', { at: [0.05, b0 + 1.55, -0.2], color: SK }); n.add(box(2.3, 0.34, 2.2, { bevel: 0.1 }), 'granite', { at: [0.05, b0 + 0.17, -0.05], color: LOW });
      // four fingers, one over the other: knuckle, middle joint at the front, tip tucked back into the palm
      for (let k = 0; k < 4; k++) { const y = b0 + 0.46 + k * 0.70, h = 0.64 - (k === 0 ? 0.06 : 0), o = [-0.06, 0.02, 0.06, 0][k], c = k % 2 ? SK2 : SK; n.add(box(0.98, h, 1.5, { bevel: 0.2 }), 'granite', { at: [1.06 + o, y, 0.28], color: c }); n.add(box(1.5, h, 0.74, { bevel: 0.2 }), 'granite', { at: [0.66 + o, y, 1.12], color: c }); n.add(box(0.9, h * 0.94, 0.66, { bevel: 0.18 }), 'granite', { at: [-0.34 + o * 0.5, y, 0.98], rot: [0, 0.16, 0], color: LOW }); n.add(ball(0.3, 9, 0.86), 'granite', { at: [1.5 + o, y, 0.36], color: SK2 }); n.add(ring(0.40, 0.07, 14, 6).rot(0, 0, Math.PI / 2).scale(1, 0.86, 1.08), k === 2 ? 'brass' : 'iron', { at: [0.9 + o, y, 1.12], color: k === 2 ? '#f0b64a' : IRON }); }
      n.add(tube([[-1.0, b0 + 2.5, 0.5], [-0.72, b0 + 2.75, 1.1], [-0.1, b0 + 2.55, 1.66], [0.55, b0 + 2.3, 1.72]], (t) => 0.40 - 0.07 * t, { around: 10, seg: 14 }), 'granite', { color: SK2 }); n.add(box(0.36, 0.34, 0.1, { bevel: 0.05 }), 'granite', { at: [0.6, b0 + 2.34, 2.04], rot: [0.1, 0.2, -0.3], color: '#cfc8ec' });
      n.add(ring(0.42, 0.11, 18, 8).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, b0 + 3.35, -0.2], color: IRON }); n.add(box(0.5, 0.24, 0.6), 'iron', { at: [0, b0 + 3.06, -0.2], color: IRON });
    });
  });
  // ---------------------------------------------------------------- shaft: cams in front, wheel behind
  b.node('shaft', [SX, SY, 0], 0, (n) => {
    n.add(cyl(0.34, 0.34, 9.9, 16).rot(Math.PI / 2, 0, 0), 'steel', { at: [0, 0, WZ - 2.3], color: '#8fa2c8' });
    // cam wheel
    n.at([0, 0, Z], () => {
      n.add(cyl(0.85, 0.85, 1.1, 18).rot(Math.PI / 2, 0, 0).move(0, 0, -0.55), 'iron', { color: IRON }); n.add(ring(2.15, 0.2, 40, 8).rot(Math.PI / 2, 0, 0).scale(1, 1, 2.0), 'iron', { color: IRON });
      for (let k = 0; k < 4; k++) { const a = -k * Q; n.at([0, 0, 0], [0, 0, a], () => { // cam at angle 0 points +X
        const o: V2[] = [[0.5, -0.52], [1.8, -0.46], [2.7, -0.42], [3.45, -0.32], [TIP, -0.04], [3.72, 0.2], [3.1, 0.36], [2.0, 0.5], [0.5, 0.55]]; n.add(extrude(o, 0.72, { bevel: 0.07 }), 'copper.patina', { color: GREEN, wear: 0.3 }); n.add(box(0.9, 0.1, 0.66, { bevel: 0.03 }), 'steel', { at: [3.28, -0.4, 0], rot: [0, 0, 0.16], color: '#dce8f6' }); rivets(n, [[1.2, 0.02, 0.4], [1.75, 0.02, 0.4], [2.5, 0, 0.4]], 0.1, '#c9a26a');
        n.at([0, 0, 0], [0, 0, Q / 2], () => n.add(box(1.7, 0.34, 0.34), 'iron', { at: [1.4, 0, 0], color: IRON })); }); }
    });
    // the melt wheel
    n.at([0, 0, WZ], () => {
      const W = 1.7, N = 16; for (const s of [-1, 1]) { n.add(ring(WR - 0.18, 0.16, 56, 8).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 0, s * W * 0.5], color: '#5f749f' }); n.add(ring(WR - 0.95, 0.12, 48, 6).rot(Math.PI / 2, 0, 0), 'iron', { at: [0, 0, s * W * 0.5], color: IRON }); n.add(cyl(0.95, 0.8, 0.3, 18).rot((s * Math.PI) / 2, 0, 0), 'iron', { at: [0, 0, s * 0.62], color: IRON }); }
      for (let k = 0; k < 8; k++) for (const s of [-1, 1]) { const a = (k / 8) * Math.PI * 2 + 0.2, c = Math.cos(a), d = Math.sin(a); n.add(beam([c * 0.6, d * 0.6, s * W * 0.45], [c * (WR - 0.9), d * (WR - 0.9), s * W * 0.5], 0.26, 0.2), 'copper.patina', { color: GREEN }); }
      n.add(lathe([[WR - 1.0, -W / 2], [WR - 1.0, W / 2]], 48, { bevel: 0 }).rot(Math.PI / 2, 0, 0), 'iron', { color: '#43537c' });
      for (let k = 0; k < N; k++) n.at([0, 0, 0], [0, 0, (-k / N) * Math.PI * 2], () => { n.add(beam([WR - 1.0, 0.1, 0], [WR + 0.05, -0.34, 0], W - 0.1, 0.09), 'iron', { color: '#54688f' }); });
    });
  }, (o) => { o.rotation.z = state.a; });
  // ---------------------------------------------------------------- launder: an iron trough from a hole in the wall
  const lx0 = -27.2, lx1 = SX - 0.6, ly = SY + WR + 0.62;
  b.at([0, 0, WZ], () => {
    b.add(sweep([[-0.75, 0.5], [-0.62, 0.5], [-0.5, -0.1], [0.5, -0.1], [0.62, 0.5], [0.75, 0.5], [0.6, -0.26], [-0.6, -0.26]].reverse() as V2[], [[lx0, ly + 0.5, 0], [lx1, ly - 0.05, 0]], { smooth: false }), 'iron.rusty', { color: '#8a5648' });
    for (const x of [-24.5, -21.4, -18.3, -15.2]) { const y = ly + 0.5 - 0.55 * ((x - lx0) / (lx1 - lx0)); b.add(box(0.18, 0.14, 1.85), 'iron', { at: [x, y - 0.32, 0], color: IRON }); for (const s of [-1, 1]) b.add(box(0.18, 1.0, 0.12), 'iron', { at: [x, y + 0.12, s * 0.86], color: IRON }); }
    for (const [x, x2] of [[-21.4, -21.0], [-18.3, -19.6]]) { const y = ly + 0.4 - 0.55 * ((x - lx0) / (lx1 - lx0)); void x2; for (const s of [-1, 1]) b.add(beam([x, y - 0.35, s * 0.6], [x - 1.4, Math.max(LAVA_Y - 0.4, ground(x - 1.4, WZ + s * 1.5) - 0.2), s * 1.6], 0.26, 0.26), 'iron', { color: IRON }); b.add(beam([x - 0.7, y * 0.5, -1.05], [x - 0.7, y * 0.5, 1.05], 0.16, 0.16), 'iron', { color: IRON }); }
  });
  // bell: rings when somebody pulls the lever, which is when you should have moved already
  b.node('bell', [PX, 7.92, Z], 0, (n) => { n.add(cyl(0.05, 0.05, 0.25, 6), 'iron', { at: [0, -0.22, 0] }); n.add(lathe([[0.38, 0], [0.42, 0.03], [0.3, 0.24], [0.24, 0.5], [0.16, 0.62], [0, 0.66]], 20), 'brass.polished', { at: [0, -0.86, 0] }); n.add(ball(0.1, 8), 'iron', { at: [0, -0.88, 0] }); });
  // signal lever on its quadrant
  const vx = P.lever.x, vz = P.lever.z, vg = ground(vx, vz);
  b.at([vx, vg, vz], () => { b.add(box(1.0, 0.26, 0.8, { bevel: 0.04 }), 'granite', { at: [0, 0.08, 0], color: '#9a93c4' }); for (const s of [-1, 1]) b.add(extrude([[-0.42, 0], [0.42, 0], [0.5, 0.42], [0.28, 0.72], [0, 0.8], [-0.28, 0.72], [-0.5, 0.42]], 0.07, { bevel: 0.02 }), 'copper.patina', { at: [0, 0.2, s * 0.17], color: GREEN }); });
  b.node('lever', [vx, vg + 0.36, vz], 0, (n) => { n.add(tube([[0, 0, 0], [0, 1.0, 0], [0, 1.35, 0]], 0.05, { around: 8 }), 'steel', { color: '#dce8f6' }); n.add(cyl(0.075, 0.065, 0.42, 10), 'leather', { at: [0, 1.28, 0], color: '#8a2f44' }); n.add(box(0.44, 0.1, 0.12, { bevel: 0.03 }), 'brass', { at: [0, 1.24, 0], color: '#f0b64a' }); n.add(lathe([[0, 0], [0.11, 0.06], [0.13, 0.2], [0, 0.42]], 6, { bevel: 0, crease: 10 }), 'glow.fire', { at: [0, 1.68, 0], color: '#ff8a34' }); }, (o, t, dt) => { state.lv = damp(state.lv, state.warn >= 0 || state.act >= 0 ? 0.62 : -0.5, 9, dt); o.rotation.z = -state.lv + Math.sin(t * 40) * 0.01 * (state.warn >= 0 ? 1 : 0); });
  // chains that hold the head for repairs, and a spare head face leaning on the frame
  b.add(chain([PX + 0.2, 8.0, Z + 1.2], [PX + 0.3, 6.1, Z + 1.6], { link: 0.26 }), 'iron', { color: PALE });

  const state = { a: 0.3, w: 0.4, th: 0, vth: 0, warn: -1, act: -1, rest: 99, a0: 0, a1: 0, lv: -0.5, bellV: 0, bell: 0, steam: 0, hitDone: true, heat: 0, tap: 0 };
  return (built, engine) => {
    const helve = built.nodes.helve, bell = built.nodes.bell; const bin: { dispose(): void }[] = [];
    // signs cut across the fingers: they glow when the fist means it
    const nine = new THREE.MeshStandardMaterial({ color: '#2a1c34', roughness: 0.6, emissive: '#ff6a1c', emissiveIntensity: 0 }); let all: ReturnType<typeof box> | null = null; for (let k = 0; k < 4; k++) for (const l of GLYPHS[(k * 3 + 1) % 10]) for (let i = 0; i < l.length - 1; i++) { const [ax2, ay2] = l[i], [bx2, by2] = l[i + 1], dx = (bx2 - ax2) * 0.42, dy = (by2 - ay2) * 0.42, q = box(Math.hypot(dx, dy) + 0.05, 0.075, 0.04).rot(0, 0, Math.atan2(dy, dx)).move((ax2 + bx2) * 0.21, (ay2 + by2) * 0.21 + k * 0.70, 0); all = all ? all.merge(q) : q; }
    const ng = all!.toBuffer(); const nm = new THREE.Mesh(ng, nine); nm.position.set(ARM + 0.86, TOP + 0.06 - PY + 0.46, 1.50); helve.add(nm); bin.push(ng, nine);
    // melt carried round in the buckets on the falling side
    const lm = new THREE.MeshStandardMaterial({ color: '#20100a', roughness: 0.7, emissive: '#ff9a22', emissiveIntensity: 1.8 }), lg = box(0.62, 0.3, 1.5, { bevel: 0.1 }).toBuffer(), load = new THREE.InstancedMesh(lg, lm, 8); load.frustumCulled = false; load.castShadow = false; const holder = new THREE.Group(); holder.position.set(SX, SY, WZ); holder.add(load); built.group.add(holder); bin.push(lg, lm, load);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), zAx = new THREE.Vector3(0, 0, 1), col = new THREE.Color('#ff7a2c'); let flash = 0;
    const api: Hammer = {
      group: built.group, onHit: () => { /* set by art.ts */ }, get head() { return state.th / FULL; }, get steam() { return state.steam; }, dispose() { for (const d of bin) d.dispose(); },
      mech(phase, p) {
        if (phase === 'warn') { if (state.warn < 0) { state.a0 = state.a; let n = Math.ceil((-state.a + 0.15) / Q) * Q; if (n + state.a < 0.35) n += Q; state.a1 = -n; state.bellV = 9; state.hitDone = false; state.act = -1; } state.warn = p; }
        else if (phase === 'active') { if (!state.hitDone) { state.hitDone = true; state.th = 0; state.vth = 0.9; flash = 1; api.onHit(1); state.rest = 0; } state.warn = -1; state.act = p; }
        else { if (state.warn >= 0 && !state.hitDone) { state.hitDone = true; state.rest = 0; } state.warn = -1; state.act = -1; }
      },
      update(dt, t, heat) {
        state.rest += dt; const ready = state.rest > 24 ? smooth(24, 30, state.rest) : 0;
        if (state.warn >= 0) { // find the next cam, lean on the tail, heave, let go
          const p = state.warn; if (p < 0.34) state.a = lerp(state.a0, state.a1, smooth(0, 0.34, p)); else state.a = state.a1 - 0.34 * smooth(0.3, 0.86, p) - 0.25 * clamp01((p - 0.9) / 0.1);
          const lift = Math.asin(Math.min(1, (TIP * Math.sin(Math.max(0, state.a1 - Math.max(state.a, state.a1 - 0.34)))) / TAIL)); const fall = clamp01((p - 0.9) / 0.1); state.th = Math.min(FULL, lift) * (1 - fall * fall) + (p > 0.55 && p < 0.9 ? Math.sin(t * 61) * 0.0022 : 0); state.vth = 0; state.w = 1.1; state.steam = damp(state.steam, 1, 5, dt);
        } else {
          state.w = damp(state.w, state.act >= 0 ? 0.5 : lerp(0.12, 0.42, ready), 0.9, dt); state.a -= state.w * dt; const ph = ((-state.a % Q) + Q) % Q; const engaged = ready > 0.5 && ph < 0.15;
          if (engaged) { state.th = Math.max(state.th, Math.asin((TIP * Math.sin(ph)) / TAIL)); state.vth = 0; state.tap = state.th; } else if (state.th > 0 || state.vth > 0) { state.vth -= 3.1 * dt; state.th += state.vth * dt; if (state.th <= 0) { state.th = 0; if (state.tap > 0.03) { api.onHit(0.16); state.tap = 0; } state.vth = state.vth < -0.25 ? -state.vth * 0.2 : 0; } }
          state.steam = damp(state.steam, state.act >= 0 ? 1 : 0.12 + 0.2 * ready, 1.6, dt);
        }
        helve.rotation.z = state.th; state.bellV += (-38 * state.bell - 1.5 * state.bellV) * dt; state.bell += state.bellV * dt; bell.rotation.x = state.bell * 0.6;
        const hot = state.warn >= 0 ? smooth(0.1, 0.9, state.warn) : state.act >= 0 ? 1 : Math.max(0, 1 - state.rest / 6); state.heat = damp(state.heat, hot, 8, dt); nine.emissiveIntensity = 0.5 + 0.35 * Math.sin(t * 1.3) + 13 * state.heat;
        flash = Math.max(0, flash - dt * 3.2); if (flash > 0) engine.lights.flash(P.anvil.x, TOP + 0.7, Z + 1.6, col, 420 * flash * flash, 22, 9);
        const pitch = (Math.PI * 2) / 16, f = ((-state.a % pitch) + pitch) % pitch; lm.emissiveIntensity = 1.5 + 0.8 * heat;
        for (let k = 0; k < 8; k++) { const a = Math.PI / 2 - 0.12 - f - k * pitch, amt = smooth(-0.6, 0.6, k + f / pitch) * (1 - smooth(4.6, 7.4, k + f / pitch)); v.set(Math.cos(a) * (WR - 0.46), Math.sin(a) * (WR - 0.46), 0); q.setFromAxisAngle(zAx, a * 0.35); s3.set(0.5 + 0.5 * amt, Math.max(0.001, amt), Math.max(0.001, amt > 0.02 ? 1 : 0)); load.setMatrixAt(k, M.compose(v, q, s3)); } load.instanceMatrix.needsUpdate = true;
      },
    };
    return api;
  };
}
void log;
