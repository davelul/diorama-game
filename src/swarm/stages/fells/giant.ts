/**
 * Who lies under the ice. The glacier is his blanket: his face looks out of its edge, and the cave is his mouth. He sleeps, and when he breathes out the whole plain hears of it (the trick, see air.ts).
 * And his small cousin in the south-west, whom everybody takes for a boulder until it snores.
 */
import { Batch, ball, lathe, tube, type V3 } from '@/kit';
import { cap, egg, skin, smaxd, smin, type Sdf } from '@/levels/oasis/sdf';
import { lerp, noise2, smooth } from '@/core/math';
import { rune } from '../kit/runes';
import { BOULDER, GLACIER, at3, ground, onGlacier } from './land';

const SKIN = '#8f9ce6', PALE = '#c4d2fa', DEEP = '#6876c4', EYE = '#a8fbff';
/** how wide awake he is, 0..1: set by art.ts */ export const giant = { wake: 0 };
/** half the width of his head along the wall, and where the face lies behind the front of the ice */
export const HEAD = { half: 7.4, lean: -0.30 } as const;
export const YAW = Math.atan2(GLACIER.n[0], GLACIER.n[1]);
const root = (): V3 => { const [x, z] = onGlacier(GLACIER.cave, 0), [gx, gz] = onGlacier(GLACIER.cave, 1.5); return [x, ground(gx, gz), z]; };
/** from his own frame (x along the brow, y up, z out of the face) to the world, leaning back with him */
export const ofGiant = (x: number, y: number, z: number): V3 => { const [ox, oy, oz] = root(), c = Math.cos(HEAD.lean), s = Math.sin(HEAD.lean), y1 = y * c - z * s, z1 = y * s + z * c, a = Math.cos(YAW), b = Math.sin(YAW); return [ox + x * a + z1 * b, oy + y1, oz - x * b + z1 * a]; };

const head: Sdf = (x0, y, z) => {
  const x = Math.abs(x0); let d = egg(x, y, z, [0, 6.0, -6.2], [6.6, 6.8, 5.6]); d = smin(d, egg(x, y, z, [3.9, 2.6, -2.9], [3.3, 3.6, 2.7]), 1.6);                                             // skull, jowls
  d = smin(d, egg(x, y, z, [0, 4.6, -1.9], [4.0, 1.5, 1.9]), 0.9);                                                                                                                         // the lip over the cave
  d = smin(d, egg(x, y, z, [3.7, 5.7, -1.7], [1.5, 1.1, 1.3]), 0.7);                                                                                                                       // cheekbones
  d = smaxd(d, -egg(x, y, z, [2.55, 7.15, -0.55], [1.85, 1.0, 1.35]), 0.5); d = smin(d, egg(x, y, z, [2.5, 7.0, -1.75], [1.25, 0.72, 0.8]), 0.2);                                           // sockets, and what is in them
  d = smin(d, cap(x, y, z, [0, 7.9, -1.5], [0, 5.35, 0.55], 0.72, 1.18), 0.5); d = smin(d, egg(x, y, z, [0.95, 5.1, 0.15], [0.72, 0.62, 0.80]), 0.3); d = smaxd(d, -egg(x, y, z, [0.55, 4.55, 0.75], [0.34, 0.34, 0.5]), 0.14); // nose
  d = smin(d, cap(x, y, z, [0.5, 8.15, -0.95], [3.2, 8.75, -1.25], 0.78, 0.95), 0.42); d = smin(d, cap(x, y, z, [3.2, 8.75, -1.25], [5.3, 7.7, -2.9], 0.95, 0.5), 0.42);                      // brow: one heavy shelf
  d = smaxd(d, -egg(x, y, z, [0, 0.3, -1.2], [3.15, 3.75, 6.4]), 0.28);                                                                                                                     // the mouth
  const f = y - 10.1 - 0.05 * x * x; d = smaxd(d, -(Math.abs(f) - 0.10), 0.16);                                                                                                            // a furrow across the forehead
  return Math.max(d, -y - 1.2, -z - 9.2);
};
export function sleeper(b: Batch): void {
  const [ox, oy, oz] = root();
  b.at([ox, oy, oz], [0, YAW, 0], () => b.at([0, 0, 0], [HEAD.lean, 0, 0], () => {
    b.add(skin(head, [-7.6, -1.1, -9.1], [7.6, 13.2, 2.4], 0.30).paint((x, y, z) => { const n = noise2(x * 0.35 + 4, y * 0.5 + z * 0.2) - 0.5, d = smooth(-0.5, 5, y) * 0.14, cold = smooth(0.15, 0.30, noise2(x * 0.22 + 9, y * 0.18 + 3) - 0.30) * 0.10; return [0.86 + d + n * 0.06 - cold, 0.88 + d + n * 0.05, 0.96 + d * 0.4]; }), 'granite', { color: SKIN, jitter: 0, top: 'snow', topAmount: 0.85 });
    // eyes: a slit of light under each lid, that opens when he draws breath
    for (const s of [-1, 1]) b.node('eye' + s, [s * 2.45, 6.92, -0.92], [0.10, s * 0.30, s * 0.10], (q) => q.add(ball(1, 14, 1).scale(0.98, 0.40, 0.26), 'glow.always', { color: EYE, top: 'none' }), (o, t) => { o.scale.y = 0.16 + 0.03 * Math.sin(t * 0.7) + 0.95 * giant.wake; });
    // the sign on his forehead: who put it there, and whether it holds him, nobody knows
    b.at([0, 9.55, -1.05], [-0.50, 0, 0], () => rune(b, 2, 2.0, { color: '#8fe8ff', w: 0.15, deep: 0.5 }));
    // teeth: some his, some ice
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, x = u * 2.5, y = 3.55 - 0.9 * u * u, l = i % 3 === 1 ? 1.5 : 0.85; b.add(lathe([[0, 0.5], [0.34, 0.3], [0.30, -0.1 * l], [0.12, -0.75 * l], [0, -l]].reverse() as [number, number][], 7), i % 3 === 1 ? 'ice' : 'bone', { at: [x, y, -0.35 - 0.3 * u * u], color: i % 3 === 1 ? '#d8f6ff' : '#e6ecff', top: 'none' }); }
    // moustache and beard, frozen into ropes that run down over the snow on both sides of the cave
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const o = i % 3 === 2, k = Math.min(1, i / 7.4), q = Math.abs(Math.sin(i * 12.9 + s * 3.1)), x0 = 0.35 + 4.5 * k, y0 = 4.35 + 0.5 * Math.sin(k * 3.1) - 1.1 * k + (o ? 0.25 : 0), z0 = 0.35 - 1.5 * k + (o ? 0.35 : 0), x1 = 3.35 + 4.1 * k + 0.35 * (q - 0.5), l = o ? 0.52 + 0.2 * q : 0.86 + 0.3 * q, yE = lerp(y0, -0.5, l), cu = o ? 0.9 : 0.35 * q; b.add(tube([[s * x0, y0, z0], [s * lerp(x0, x1, 0.55), y0 - 1.1, z0 + 0.95], [s * x1, lerp(y0, yE, 0.72), 0.75 - 0.8 * k + (o ? 0.5 : 0)], [s * (x1 + 0.2 + cu), yE, 1.0 - 0.6 * k + (o ? 0.5 : 0)]], (t) => [0.66, 0.46, 0.36][i % 3] * (0.30 + 0.80 * Math.sin(Math.min(1, t * 1.15 + 0.10) * 2.2)) * (1 - 0.92 * smooth(0.60, 1, t)), { around: 8, seg: 16 }), 'snow', { color: ['#e6eeff', '#ccdafc', '#ffffff'][i % 3], top: 'none' }); }
    for (const s of [-1, 1]) b.add(tube([[s * 0.9, 9.0, -0.35], [s * 2.8, 9.7, -0.45], [s * 5.0, 8.9, -1.9], [s * 5.9, 7.7, -3.0]], (t) => 0.22 + 0.40 * Math.sin(Math.min(1, t * 1.1 + 0.1) * 2.9), { around: 8, seg: 14 }), 'snow', { color: '#eef3ff', top: 'none' });
  }));
  // one hand, over the edge of the ice as over the edge of a quilt
  const S0 = GLACIER.cave + 12.6, at = (s: number, d: number, y: number): V3 => { const [x, z] = onGlacier(s, d), [gx, gz] = onGlacier(s, 1.5); return [x, ground(gx, gz) + y, z]; };
  for (let i = 0; i < 4; i++) { const s = S0 + i * 1.62, l = [0.86, 1.0, 0.96, 0.78][i], r = [0.80, 0.86, 0.84, 0.72][i], top = 6.7 - 0.25 * Math.abs(i - 1.4); b.add(tube([at(s * 0.985 + 0.6, -4.6, top - 0.1), at(s, -1.6, top + 0.55), at(s + 0.05, 0.25, top - 0.3), at(s + 0.1, 0.75, top - 1.9 * l), at(s + 0.1, 0.5, top - 3.5 * l)], (t) => r * (1 + 0.10 * Math.cos(t * 12.5)) * (1 - 0.30 * smooth(0.82, 1, t)), { around: 10, seg: 20 }), 'granite', { color: i % 2 ? SKIN : '#98a5ec', top: 'snow', topAmount: 0.75 }); b.add(ball(0.52 * r, 9, 0.5).scale(1, 1.5, 1), 'ice', { at: at(s + 0.1, 0.5 + r * 0.66, top - 3.2 * l), rot: [0.2, YAW, 0], color: '#dff6ff', top: 'none' }); }
  b.add(ball(2.6, 14, 0.55).scale(1.45, 1, 1), 'granite', { at: at(S0 + 2.3, -5.2, 6.1), rot: [0, YAW, 0], color: DEEP, top: 'snow', topAmount: 1 });
  const [lx, , lz] = ofGiant(0, 0, -1.6), m = at(GLACIER.cave, 1.6, 2.0); void lx; void lz; b.light(m, { color: '#54e8ee', intensity: 24, radius: 13, night: 0.75, flicker: 0.02, priority: 2 }); b.light(at(GLACIER.cave, 2.4, 8.2), { color: '#86d8ff', intensity: 12, radius: 9, night: 1, priority: 1.1 });
  void PALE;
}

/** Asleep since the last ice but one: knees up, chin on his arms, snow on his back. */
const troll: Sdf = (x, y, z) => {
  let d = egg(x, y, z, [0, 1.9, -0.55], [2.75, 2.75, 2.35]); d = smin(d, egg(x, y, z, [0.1, 3.6, -0.5], [1.9, 1.3, 1.6]), 1.0);                                                              // back and hump
  for (const s of [-1, 1]) { d = smin(d, egg(x, y, z, [s * 1.55, 0.9, 1.35], [0.95, 1.2, 1.0]), 0.35); d = smin(d, egg(x, y, z, [s * 1.5, 0.05, 2.25], [0.66, 0.5, 0.95]), 0.3); d = smin(d, cap(x, y, z, [s * 2.25, 2.7, 0.3], [s * 2.1, 1.55, 1.75], 0.72, 0.58), 0.4); }   // knees, feet, upper arms
  d = smin(d, cap(x, y, z, [2.1, 1.6, 1.8], [-0.9, 1.75, 2.45], 0.56, 0.44), 0.18); d = smin(d, cap(x, y, z, [-2.1, 1.6, 1.8], [0.7, 1.45, 2.65], 0.54, 0.42), 0.18);                          // arms, crossed on the knees
  let h = egg(x, y, z, [0.15, 2.85, 1.35], [1.5, 1.12, 1.25]); h = smin(h, egg(x, y, z, [0.15, 2.3, 1.95], [1.1, 0.62, 0.85]), 0.4); h = smin(h, cap(x, y, z, [-0.9, 3.15, 2.35], [1.2, 3.2, 2.35], 0.30, 0.30), 0.25); for (const s of [-1, 1]) h = smaxd(h, -egg(x, y, z, [0.15 + s * 0.62, 2.84, 2.55], [0.38, 0.17, 0.3]), 0.1);
  h = smin(h, egg(x, y, z, [0.2, 2.55, 2.85], [0.46, 0.42, 0.66]), 0.16); h = smin(h, egg(x, y, z, [0.2, 2.34, 3.20], [0.50, 0.40, 0.42]), 0.2); for (const s of [-1, 1]) h = smin(h, cap(x, y, z, [0.15 + s * 1.3, 2.95, 1.25], [0.15 + s * 2.35, 3.35, 0.75], 0.36, 0.10), 0.25);
  return Math.max(smin(d, h, 0.14), -y - 0.3);
};
/** one lock of a head of hair nobody has combed for eight hundred years */
function q0(b: Batch, q: number, sx: number, cz: number, L: number, k: number): void { void q; b.add(tube([[0.15 + sx * 0.12, 3.98, 1.15 + cz * 0.10], [0.15 + sx * 0.80 * L, 4.06, 1.20 + cz * 0.72 * L], [0.15 + sx * 1.28 * L, 3.62, 1.22 + cz * 1.12 * L], [0.15 + sx * 1.50 * L, 3.10 + 0.25 * Math.abs(cz), 1.22 + cz * 1.20 * L]], (t) => 0.34 * (1 - 0.86 * t * t), { around: 7, seg: 10 }), 'felt', { color: ['#b04c34', '#d06a40', '#8f3c38'][k % 3], top: 'snow', topAmount: 0.45 }); }
export function cousin(b: Batch): void {
  b.node('troll', at3(BOULDER.x, BOULDER.z, -0.06), [0, 0.42, 0], (q2) => {
    const q = q2; q.add(skin(troll, [-3.2, -0.25, -3.2], [3.2, 5.2, 4.0], 0.17).paint((x, y, z) => { const n = noise2(x * 0.8 + 2, z * 0.8 + y * 0.5) - 0.5, d = smooth(0, 2.4, y) * 0.16, m = smooth(0.62, 0.70, noise2(x * 0.7 + 12, z * 0.7 + y)); return [(0.84 + d + n * 0.08) * (1 - 0.22 * m), (0.84 + d + n * 0.07) * (1 + 0.06 * m), (0.88 + d * 0.8) * (1 - 0.34 * m)]; }), 'granite', { color: '#98a0c8', jitter: 0, top: 'snow', topAmount: 0.95 });
    for (const s of [-1, 1]) q.add(tube([[0.15 + s * 0.30, 2.86, 2.66], [0.15 + s * 0.62, 2.76, 2.66], [0.15 + s * 0.95, 2.86, 2.50]], 0.055, { around: 5 }), 'lacquer', { color: '#39406c', top: 'none' });
    for (const s of [-1, 1]) q.add(lathe([[0, -0.15], [0.16, -0.1], [0.12, 0.3], [0, 0.52]], 7), 'bone', { at: [0.2 + s * 0.52, 2.06, 2.68], rot: [0.25, 0, s * -0.12], color: '#fff4dc', top: 'none' });
    for (let k = 0; k < 13; k++) { const a = -2.5 + (k / 12) * 5.0, r = Math.abs(Math.sin(k * 7.7)), sx = Math.sin(a), cz = Math.cos(a), L = 1.0 + 0.35 * r; q0(q2, r, sx, cz, L, k); }
    q.add(tube([[-1.9, 0.5, -1.9], [-3.0, 0.35, -1.4], [-3.5, 0.3, -0.2], [-3.1, 0.35, 0.9]], (t) => 0.34 * (1 - 0.6 * t), { around: 8 }), 'granite', { color: '#98a0c8', top: 'snow', topAmount: 0.7 }); q.add(ball(0.42, 9, 1.2), 'felt', { at: [-3.05, 0.45, 1.15], color: '#c8643c', top: 'none' });
  }, (o, t) => { const s = Math.sin(t * 0.75); o.scale.set(1 + 0.010 * s, 1 + 0.022 * s, 1 + 0.012 * s); });
  b.anchor('snore', [BOULDER.x + 1.5, at3(BOULDER.x, BOULDER.z)[1] + 2.5, BOULDER.z + 3.2]);
}
