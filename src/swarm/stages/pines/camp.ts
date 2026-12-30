/** Everything in the forest that somebody made, or left, or turned into: kiln, hut, storehouse, landing, jetty, the fallen giant, the old rune stone, the largest anthill in the parish, and a troll who stayed up too late. */
import { Batch, ball, box, cyl, extrude, firewood, house, jetty, ladder, lantern, lathe, log, ring, rowboat, sheet, stone, tool, tube, type V3 } from '@/kit';
import { ANTS, CHURCH, HUT, JETTY, JETTY_Y, KILN, LANDING, PLACES, RUNE, STORE, STRUCK, TARN, TROLL, TRUNK, WATER_Y, at3, ground, lampPosts } from './land';
import { church, yard } from './church';
import type { MakeBell } from './art';
import type { P2 } from '@/sim/path';

export type Quarter = (x: number, z: number) => Batch;
const T = Math.PI * 2, MOSS = { top: 'moss', topAmount: 0.55 } as const, C = '#a2a8b4';

/** Strokes per rune in a box one wide and two high. */
const RUNES: number[][][] = [[[0.5, 0, 0.5, 2], [0.15, 1.35, 0.85, 0.65]], [[0.2, 0, 0.2, 2], [0.2, 2, 0.8, 1.4], [0.8, 1.4, 0.8, 0]], [[0.3, 2, 0.3, 1], [0.3, 1, 0.75, 1.3], [0.75, 1.3, 0.75, 0]], [[0.25, 0, 0.25, 2], [0.25, 1, 0.8, 1.8]], [[0.5, 0, 0.5, 2], [0.5, 2, 0.1, 1.45], [0.5, 2, 0.9, 1.45]], [[0.3, 0, 0.3, 2], [0.3, 1.9, 0.8, 1.4]]];
/** The stone in the middle. It says that Tove raised it, and does not say why. `awake` 0..1 lights the letters. */
export function runestone(b: Batch, awake: () => number): void {
  const R = b.rng; b.at(at3(RUNE.x, RUNE.z), [-0.05, 0.08, 0.03], () => {
    const D = 0.62; b.add(extrude([[-0.95, -0.4], [0.95, -0.4], [1.08, 0.8], [1.02, 1.9], [0.78, 2.75], [0.28, 3.25], [-0.2, 3.32], [-0.68, 2.9], [-1.0, 2.1], [-1.1, 1.0]], D, { bevel: 0.13, smooth: 40 }), 'granite', { color: '#aab0bc', top: 'moss', topAmount: 0.6 });
    const line: V3[] = [[-0.45, 0.25, 0], [-0.74, 0.65, 0], [-0.78, 1.4, 0], [-0.68, 2.1, 0], [-0.34, 2.68, 0], [0.08, 2.86, 0], [0.5, 2.5, 0], [0.7, 1.9, 0], [0.74, 1.2, 0], [0.62, 0.5, 0], [0.28, 0.25, 0], [0.02, 0.5, 0], [0.02, 0.95, 0]];
    const draw = (t: Batch, z: number, surf: string | [string, object], color: string): void => { for (const s of [0.17, -0.17]) t.add(tube(line.map((p, i): V3 => { const q = line[Math.min(line.length - 1, i + 1)], o = line[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1; return [p[0] - (dy / l) * s, p[1] + (dx / l) * s, z]; }), 0.034, { around: 4 }), surf as string, { color });
      for (let i = 0; i < 17; i++) { const k = 0.5 + i * 0.66, j = Math.min(line.length - 2, Math.floor(k)), f = k - j, p = line[j], q = line[j + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI, u = RUNES[(i * 5 + 1) % RUNES.length], c = Math.cos(a), s = Math.sin(a), px = p[0] + (q[0] - p[0]) * f, py = p[1] + (q[1] - p[1]) * f; for (const [x0, y0, x1, y1] of u) { const g = (x: number, y: number): V3 => { const X = (x - 0.5) * 0.2, Yy = (y - 1) * 0.12; return [px + X * c - Yy * s, py + X * s + Yy * c, z]; }; t.add(tube([g(x0, y0), g(x1, y1)], 0.024, { around: 4, smooth: false }), surf as string, { color }); } }
      t.add(ball(0.17, 9, 0.8), surf as string, { at: [0.02, 1.1, z], color }); };
    draw(b, D / 2 + 0.01, 'wood.paint', '#b8402c'); b.node('letters', [0, 0, 0.03], 0, (n) => draw(n, D / 2 + 0.02, ['glow.always', { emissive: 2.6 }], '#ffc46a'), (o) => { const k = awake(); o.visible = k > 0.02; });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * T; b.add(stone(0.62, 0.42, 0.5, { rng: R, round: 0.65, detail: 2 }), 'granite', { at: [Math.cos(a) * 1.35, 0.02, Math.sin(a) * 0.95], rot: a, color: C, ...MOSS }); }
    for (const [x, z] of [[-1.0, 0.85], [0.95, 0.9], [0.1, 1.15]]) { b.add(cyl(0.09, 0.08, 0.26, 8), 'linen', { at: [x, 0, z], color: '#fff2d4' }); b.add(lathe([[0, 0], [0.05, 0.04], [0.055, 0.1], [0, 0.24]], 7), 'glow.fire', { at: [x, 0.27, z] }); }
  }); b.light(at3(RUNE.x, RUNE.z + 1.7, 1.2), { color: '#ffbc6e', intensity: 26, radius: 13, flicker: 0.12, priority: 2.6 });
}
/** The kiln: a hill of wood under turf that has to smoulder for a fortnight and must on no account burn. */
function kiln(b: Batch): void {
  const R = b.rng, r = KILN.r; b.at(at3(KILN.x, KILN.z), 0, () => {
    b.add(lathe([[r * 0.98, -0.2], [r * 0.97, 0.35], [r * 0.86, 1.3], [r * 0.66, 2.25], [r * 0.4, 2.95], [r * 0.16, 3.25], [0, 3.28]], 26, { bevel: 0, crease: 180, shape: (a, t) => 1 + 0.03 * Math.sin(a * 5 + t * 4) + 0.02 * Math.sin(a * 11) }), 'coal', { color: '#75646a', jitter: 0.02 });
    b.add(lathe([[r * 0.9, 1.05], [r * 0.7, 2.18], [r * 0.42, 3.0], [r * 0.2, 3.3]], 26, { bevel: 0, crease: 180, shape: (a, t) => 1.01 + 0.05 * Math.sin(a * 7) * (1 - t) }), 'grass', { color: '#74a864' });
    for (let k = 0; k < 11; k++) { const a = (k / 11) * T + 0.2, q = r * 0.985; b.add(ball(0.2, 8), 'coal', { at: [Math.sin(a) * q * 0.99, 0.42, Math.cos(a) * q * 0.99], color: '#2e2630' }); b.add(ball(0.14, 8), ['glow.fire', {}], { at: [Math.sin(a) * q * 1.018, 0.42, Math.cos(a) * q * 1.018] }); }
    for (let k = 0; k < 4; k++) { const a = 0.4 + k * 1.57; b.add(ball(0.17, 7), 'glow.fire', { at: [Math.sin(a) * r * 0.5, 2.78, Math.cos(a) * r * 0.5] }); } b.add(cyl(0.42, 0.34, 0.3, 10), 'glow.fire', { at: [0, 3.14, 0] });
    b.at([1.4, 0, r + 0.35], 0, () => ladder(b, { h: 3.6, w: 0.75, lean: 0.62 })); tool(b, { at: [-2.4, 0, r + 0.3], kind: 'rake', len: 2.2, lean: 0.35 }); tool(b, { at: [-2.9, 0, r + 0.1], kind: 'spade', len: 1.8, lean: 0.3 }); for (let k = 0; k < 16; k++) { const a = (k / 16) * T; if (Math.abs(a - 0.3) < 0.35) continue; b.add(log(1.5, 0.15, 0.14, { rng: R }), 'bark', { at: [Math.sin(a) * (r + 0.5), 0.1, Math.cos(a) * (r + 0.5)], rot: a, color: '#8a7068' }); }
  }); b.light(at3(KILN.x + 1.4, KILN.z + r + 1.2, 1.0), { color: '#ff8a40', intensity: 38, radius: 14, flicker: 0.3, night: 0.6, priority: 2.6 }); b.light(at3(KILN.x, KILN.z, 5.2), { color: '#ff9a50', intensity: 14, radius: 8, flicker: 0.4 });
  b.at(at3(HUT.x, HUT.z), 0.12, () => { house(b, { w: HUT.hx * 2 - 0.5, d: HUT.hz * 2 - 0.5, h: 1.9, kind: 'log', color: '#8c6e58', trim: '#c9b99c', foundation: 0.25, footing: 0.7, roof: { cover: 'turf', color: '#b4d07e', rise: 1.35, overGable: 0.45, overEave: 0.45, sag: 0.08 }, front: { door: { x: -0.8, w: 0.95, h: 1.7, color: '#5d4636', open: 0.7 }, windows: [{ x: 1.1, y: 0.75 }] }, left: { windows: 0 }, right: { windows: 1 }, back: { windows: 0 }, chimney: { x: 1.4, kind: 'stone', h: 1.6 }, lights: 1 }); });
  firewood(b, { at: at3(-42.6, 14.4), rot: 0.5, w: 3.2, h: 1.5, d: 0.8, roof: 'shingle' }); firewood(b, { at: at3(-31.4, 26.8), rot: -0.4, w: 2.8, h: 1.2, d: 0.7 }); lantern(b, { at: at3(-44.4, 13.8), kind: 'post', h: 2.2, light: 1.3 });
}
function store(b: Batch): void {
  b.at(at3(STORE.x, STORE.z), 0, () => {
    house(b, { w: STORE.hx * 2 - 0.7, d: STORE.hz * 2 - 0.7, h: 1.8, kind: 'log', color: '#7d5b48', trim: '#a8764a', stilts: { h: 0.95 }, upper: { h: 1.5, jut: 0.42, kind: 'plank', color: '#6b4c3e', front: { windows: 1 }, left: { windows: 1 }, right: { windows: 1 }, back: { windows: 0 } }, roof: { cover: 'turf', color: '#b4d07e', rise: 1.6, overGable: 0.6, overEave: 0.6 }, front: { door: { x: 0, w: 0.95, h: 1.6, color: '#8c4a30' }, windows: 0 }, left: { windows: 0 }, right: { windows: 0 }, back: { windows: 0 }, chimney: false, lights: 0 });
    for (let i = 0; i < 3; i++) b.add(box(1.5, 0.16, 0.42), 'wood.old', { at: [0, 0.24 + i * 0.28, STORE.hz + 0.75 - i * 0.36] }); lantern(b, { at: [1.35, 2.3, STORE.hz - 0.1], kind: 'wall', light: 1.6 }); lantern(b, { at: [-1.35, 2.3, STORE.hz - 0.1], kind: 'wall', light: 0 });
  }); b.light(at3(STORE.x, STORE.z + 3.6, 1.8), { color: '#ffb864', intensity: 15, radius: 8.5 });
}
/** Forty metres of pine, down since the storm in ninety-one. Which ninety-one is disputed. */
function giant(q: Quarter): void {
  const R = q(20, -22).rng, r = TRUNK.r, S = 20; const piece = (b: Batch, a: P2, e: P2, r0: number, r1: number, jag: [boolean, boolean]): void => {
    const L = Math.hypot(e[0] - a[0], e[1] - a[1]), yaw = Math.atan2(-(e[1] - a[1]), e[0] - a[0]), ya = ground(a[0], a[1]), ye = ground(e[0], e[1]), cx = (a[0] + e[0]) / 2, cz = (a[1] + e[1]) / 2; b.at([cx, (ya + ye) / 2 + r * 0.8, cz], [0, yaw, Math.atan2(ye - ya, L)], () => {
      const rad = (u: number, an: number): number => (r0 + (r1 - r0) * u) * (1 + 0.035 * Math.sin(an * 7 + u * 5) + 0.03 * Math.sin(an * 3 + u * 17)), tear = (an: number, on: boolean): number => (on ? 0.55 * Math.abs(Math.sin(an * 4 + 1)) + 0.35 * Math.abs(Math.sin(an * 9)) : 0);
      b.add(sheet(16, S, (u, v) => { const an = -v * T, x0 = -L / 2 + tear(an, jag[0]), x1 = L / 2 - tear(an, jag[1]), k = rad(u, an); return [x0 + (x1 - x0) * u, Math.cos(an) * k, Math.sin(an) * k]; }), 'bark', { color: '#ae8270', top: 'moss', topAmount: 0.7 });
      for (const [s, on] of [[-1, jag[0]], [1, jag[1]]] as const) b.add(sheet(S, 3, (u, v) => { const an = -s * u * T, k = v * rad(s < 0 ? 0 : 1, an) * 0.97, x = s * (L / 2 - tear(an, on) * v - (on ? 0.35 * (1 - v) : 0)); return [x, Math.cos(an) * k, Math.sin(an) * k]; }), 'wood.light', { color: on ? '#d8a878' : '#c89a70' });
      for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7 - 0.5, an = R.range(-1.3, 1.1); const k = r * 0.96, l = R.range(0.5, 1.5); b.add(tube([[u * L, Math.cos(an) * k, Math.sin(an) * k], [u * L + 0.3, Math.cos(an) * (k + l), Math.sin(an) * (k + l)]], (t) => 0.2 - 0.12 * t, { around: 6 }), 'bark', { color: '#b08070' }); }
      // shelves of fungus that keep their own light
      for (let i = 0; i < 9; i++) { const u = R.range(-0.46, 0.46), an = R.range(1.05, 1.75), k = r * 0.98, w = R.range(0.28, 0.5); b.add(lathe([[0, 0], [w, 0.03], [w * 0.86, 0.13], [0, 0.17]], 12, { bevel: 0 }), ['glow', { emissive: 1.0, night: 1 }], { at: [u * L, Math.cos(an) * k, Math.sin(an) * k], color: i % 3 ? '#8fe0c4' : '#ffd79a' }); }
    }); };
  piece(q(...TRUNK.a[0]), TRUNK.a[0], TRUNK.a[1], r * 0.82, r * 0.98, [false, true]); const b = q(...TRUNK.b[0]); piece(b, TRUNK.b[0], TRUNK.b[1], r, r * 1.12, [true, false]);
  const [x, z] = TRUNK.root, yaw = Math.atan2(-(TRUNK.b[1][1] - TRUNK.b[0][1]), TRUNK.b[1][0] - TRUNK.b[0][0]); b.at(at3(x, z, 1.5), [0, yaw, 0], () => { b.add(sheet(22, 4, (u, v) => { const a = u * T, k = v * 2.9 * (1 + 0.14 * Math.sin(a * 5) + 0.08 * Math.sin(a * 11)); return [-0.25 - 0.5 * v * v + 0.2 * Math.sin(a * 3) * v, Math.max(-1.6, Math.cos(a) * k), Math.sin(a) * k]; }, { thick: 0.5 }), 'dirt', { color: '#a07c68' }); for (let k = 0; k < 17; k++) { const a = (k / 17) * T + R.range(-0.15, 0.15), l = R.range(2.6, 3.9), f: V3[] = [[0.2, Math.cos(a) * 0.5, Math.sin(a) * 0.5], [0.45, Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55], [0.1 + R.range(-0.5, 0.9), Math.max(-1.4, Math.cos(a + 0.2) * l), Math.sin(a + 0.2) * l]]; b.add(tube(f, (t) => 0.27 * (1 - 0.82 * t), { around: 6, seg: 7 }), 'bark', { color: '#b48872' }); } });
  b.light(at3(30, -24.2, 1.6), { color: '#8fe6cc', intensity: 13, radius: 9 }); b.light(at3(42, -29.6, 1.4), { color: '#8fe6cc', intensity: 11, radius: 8 });
}
/** The largest anthill in the parish. It has windows. */
function anthill(b: Batch): void {
  const R = b.rng, r = ANTS.r, h = 3.0; b.at(at3(ANTS.x, ANTS.z), 0, () => {
    const prof = (t: number): number => r * Math.pow(1 - t, 0.72) * (1 + 0.12 * Math.sin(t * 3.1)); b.add(lathe(Array.from({ length: 9 }, (_, k): [number, number] => [Math.max(0.02, prof(k / 8)), -0.15 + (k / 8) * (h + 0.15)]), 24, { bevel: 0, crease: 180, shape: (a, t) => 1 + 0.035 * Math.sin(a * 6 + t * 7) + 0.025 * Math.sin(a * 13) }), 'thatch.old', { color: '#a87452' });
    const on = (a: number, t: number, out = 0): V3 => { const q = prof(t) + out; return [Math.sin(a) * q, t * h, Math.cos(a) * q]; }; for (let k = 0; k < 90; k++) { const a = R.range(0, T), t = R.next() * 0.93, p = on(a, t, 0.02); b.add(tube([p, [p[0] + R.range(-0.3, 0.3), p[1] - R.range(0.05, 0.25), p[2] + R.range(-0.2, 0.3)]], 0.03, { around: 4, smooth: false }), 'wood.old', { color: '#c08a5c', jitter: 0.2 }); }
    for (const [a, t] of [[-0.5, 0.2], [0.35, 0.36], [-0.15, 0.55], [0.9, 0.18], [-1.1, 0.42], [0.15, 0.74], [1.3, 0.5]]) { const p = on(a, t, 0.02); b.at(p, [-0.7, a, 0, ] as V3, () => { b.add(ring(0.2, 0.05, 12, 5).rot(Math.PI / 2, 0, 0), 'wood', { color: '#8a5a3c' }); b.add(cyl(0.19, 0.19, 0.04, 12).rot(Math.PI / 2, 0, 0), 'glow', { color: '#ffc45e' }); }); }
    b.at(on(-0.12, 0.03, 0.05), [-0.35, -0.12, 0], () => { b.add(extrude([[-0.3, 0], [0.3, 0], [0.3, 0.45], [0, 0.72], [-0.3, 0.45]], 0.1), 'wood', { color: '#8a4a34' }); b.add(ball(0.05, 6), 'gold', { at: [0.16, 0.32, 0.08] }); }); b.add(cyl(0.12, 0.1, 0.65, 8), 'iron.rusty', { at: [0.55, h * 0.82, -0.2] }); b.add(lathe([[0.19, 0], [0, 0.16]], 8), 'iron.rusty', { at: [0.55, h * 0.82 + 0.7, -0.2] });
  }); b.anchor('smoke', at3(ANTS.x + 0.55, ANTS.z - 0.2, h * 0.82 + 0.95)); b.light(at3(ANTS.x + 0.4, ANTS.z + 4, 1.4), { color: '#ffb45c', intensity: 13, radius: 8 });
}
/** It meant to be home before sunrise. Moss since then, and two spruces on its head. */
function troll(b: Batch): void {
  const R = b.rng, M = (k: number): object => ({ top: 'moss', topAmount: k }), S = (w: number, h: number, d: number, at: V3, rot: V3 = [0, 0, 0], round = 0.72, k = 0.5, color = '#a0a5b0'): void => { b.add(stone(w, h, d, { rng: R, round, rough: 0.05, detail: 4 }), 'rock', { at, rot, color, jitter: 0.04, ...M(k) }); };
  b.at(at3(TROLL.x, TROLL.z), 0.12, () => {
    S(6.2, 3.6, 5, [0, 1.3, -0.5], [0, 0.2, 0], 0.7, 0.6); S(4.2, 3.1, 3.4, [0, 3.6, -0.2], [0.06, 0, 0], 0.7, 0.75); S(3.6, 0.9, 1.9, [0, 4.25, 1.0], [0.2, 0, 0.02], 0.6, 0.8); // body, head, brow
    S(1.15, 1.75, 1.7, [0.05, 3.3, 1.95], [-0.3, 0, 0], 0.92, 0.2, '#a9adb6'); for (const s of [-1, 1]) { S(0.75, 0.7, 0.8, [s * 0.52, 2.8, 1.9], [0, 0, 0], 0.95, 0.1, '#a9adb6'); S(1.6, 1.25, 1.0, [s * 1.45, 2.75, 1.0], [0, s * 0.5, 0], 0.8, 0.25); S(0.8, 1.6, 0.7, [s * 2.35, 3.5, -0.1], [0, 0, -s * 0.35], 0.85, 0.4); } // nose, cheeks, ears
    S(2.9, 0.6, 1.2, [0, 2.05, 1.5], [0.1, 0, 0.04], 0.75, 0.2); b.add(box(2.2, 0.1, 0.2), 'coal', { at: [0, 2.42, 1.86], rot: [0.1, 0, 0.03], color: '#38344a' }); for (const [x, h] of [[-0.75, 0.34], [0.8, 0.26]]) b.add(stone(0.24, h, 0.2, { rng: R, round: 0.4, detail: 1 }), 'bone', { at: [x, 2.42 + h * 0.3, 1.98] });
    for (const s of [-1, 1]) { S(2.0, 1.5, 3.2, [s * 2.3, 0.6, 1.7], [0, -s * 0.12, 0], 0.75, 0.65); S(1.5, 0.9, 1.2, [s * 1.35, 1.35, 2.2], [0, s * 0.7, 0], 0.8, 0.3); } // knees, folded hands
    for (const s of [-1, 1]) b.add(ball(0.34, 12), 'coal', { at: [s * 0.88, 3.72, 1.55], scale: [1.2, 0.8, 0.6], color: '#38344a' }); b.node('eyes', [0, 3.7, 1.72], 0, (n) => { for (const s of [-1, 1]) n.add(ball(0.15, 10), ['glow', { emissive: 3, night: 0.95 }], { at: [s * 0.88, 0, 0], scale: [1, 1, 0.5], color: '#ffc23a' }); }, (o, t, _dt, night) => { const c = t % 13, k = night < 0.6 ? 0 : c < 1.5 ? c / 1.5 : c > 12.4 ? (13 - c) / 0.6 : 1, wink = c > 7 && c < 7.18 ? 0.05 : 1; o.scale.y = Math.max(0.001, k * wink); o.rotation.y = 0.12 + 0.05 * Math.sin(t * 0.37); });
  }); b.light(at3(TROLL.x + 3.6, TROLL.z + 4, 1.4), { color: '#b8d8ff', intensity: 8, radius: 8 });
}
/** Lightning has been here. It has not quite left. */
function struck(b: Batch): void { b.at(at3(STRUCK.x, STRUCK.z), 0.2, () => { for (const [a, l] of [[0.2, 2.9], [2.4, 2.2], [4.3, 2.5]]) b.add(tube([[Math.sin(a) * 0.42, 0.1, Math.cos(a) * 0.42], [Math.sin(a + 0.4) * 0.37, l * 0.5, Math.cos(a + 0.4) * 0.37], [Math.sin(a + 0.1) * 0.27, l, Math.cos(a + 0.1) * 0.27]], (t) => 0.075 * (1 - 0.8 * t), { around: 5 }), ['glow', { emissive: 2.6, night: 1, flicker: 0.4 }], { color: '#ff7a4a' }); }); b.light(at3(STRUCK.x + 0.6, STRUCK.z + 1.7, 1.4), { color: '#ff7a58', intensity: 15, radius: 8, flicker: 0.45 }); }
function landing(b: Batch): void {
  const R = b.rng, L = LANDING; b.at(at3(L.x, L.z), 0, () => { for (const [y, n] of [[0, 5], [1, 4], [2, 3], [3, 1]]) for (let i = 0; i < n; i++) b.add(log(8.4 + R.range(-0.5, 0.5), 0.36, 0.33, { rng: R, around: 11 }), 'bark', { at: [R.range(-0.2, 0.2), 0.34 + y * 0.6, (i - (n - 1) / 2) * 0.7], color: R.pick(['#a27460', '#93685a', '#ae8068']) });
    for (const s of [-1, 1]) for (const z of [-1.75, 1.75]) b.add(log(2.4, 0.12, 0.1, { rng: R }), 'log.old', { at: [s * 3, 0.9, z], rot: [0, 0, Math.PI / 2] }); }); tool(b, { at: at3(L.x - 5.6, L.z + 0.6), kind: 'pick', len: 1.9, lean: 0.4 }); lantern(b, { at: at3(L.x - 5.8, L.z - 1.4), kind: 'post', h: 2.2, light: 1.4 });
  for (const [x, z, r] of [[8.6, 47.6, 0.55], [24.8, 47.2, 0.6], [26.2, 43.4, 0.45], [12.8, 50.4, 0.6], [20.4, 50.6, 0.5], [0.6, 48.6, 0.5]]) b.at(at3(x, z), x, () => { b.add(lathe([[r * 1.6, -0.15], [r * 1.15, 0.2], [r, 0.6], [0, 0.6]], 14, { shape: (a) => 1 + 0.08 * Math.sin(a * 5) }), 'bark', { color: '#94705f', ...MOSS, topAmount: 0 }); b.add(cyl(r * 0.94, r * 0.94, 0.04, 14), 'wood.light', { at: [0, 0.59, 0], color: '#e0b488' }); });
}
/** the tarn's own things: a short jetty, the sexton's boat, and what looks up from the middle when nobody is looking down */
function tarn(b: Batch): void {
  const J = JETTY; b.at([J.x, JETTY_Y, J.z], Math.PI / 2, () => jetty(b, { len: J.len, w: 1.7, depth: (x, z) => ground(J.x + z, J.z - x) - JETTY_Y, water: WATER_Y - JETTY_Y, lantern: true, ladder: false }));
  b.node('boat', [J.x + 6.0, WATER_Y, J.z + 2.3], 0.5, (n) => rowboat(n, { len: 3.6, color: '#7a5a48', inside: '#c08c5c', stripe: '#c8b894', oars: true }), (o, t) => { o.position.y = WATER_Y - 0.06 + 0.02 * Math.sin(t * 0.8); o.rotation.y = 0.5 + 0.05 * Math.sin(t * 0.23); });
  b.node('nokken', [TARN.x + 4.4, WATER_Y, TARN.z + 0.6], -0.3, (n) => { n.add(lathe([[0.95, -0.1], [0.9, 0.12], [0.62, 0.36], [0.25, 0.46], [0, 0.47]], 16, { bevel: 0, crease: 180, shape: (a) => 1 + 0.05 * Math.sin(a * 6) }), 'moss', { color: '#3f6a62' }); for (let k = 0; k < 9; k++) { const a = (k / 9) * T; n.add(tube([[Math.sin(a) * 0.5, 0.36, Math.cos(a) * 0.5], [Math.sin(a) * 0.98, 0.06, Math.cos(a) * 0.98], [Math.sin(a + 0.2) * 1.6, 0.01, Math.cos(a + 0.2) * 1.6]], (t) => 0.07 * (1 - 0.7 * t), { around: 4 }), 'moss', { color: '#4f7f6a' }); } for (const s of [-1, 1]) n.add(ball(0.13, 10), ['glow', { emissive: 2.8, night: 1 }], { at: [s * 0.34, 0.22, 0.76], scale: [1.2, 0.8, 0.5], color: '#e8f6ff' }); }, (o, t, _dt, night) => { const c = t % 19, up = night < 0.6 ? 0 : Math.max(0, Math.min(1, (c - 3) / 2.5, (16 - c) / 1.2)); o.position.y = WATER_Y - 0.62 + 0.62 * up * up * (3 - 2 * up); });
  b.light(at3(PLACES.tarn[0] + 7.5, 22, 1.8), { color: '#ffc27a', intensity: 12, radius: 8 });
}
export function camp(q: Quarter, swing: MakeBell): void {
  const c = q(CHURCH.x, CHURCH.z); c.at(at3(CHURCH.x, CHURCH.z), 0, () => church(c, swing)); yard(c, at3, CHURCH.x, CHURCH.z);
  kiln(q(KILN.x, KILN.z)); store(q(STORE.x, STORE.z)); giant(q); anthill(q(ANTS.x, ANTS.z)); troll(q(TROLL.x, TROLL.z)); struck(q(STRUCK.x, STRUCK.z)); landing(q(LANDING.x, LANDING.z)); tarn(q(TARN.x, TARN.z));
  for (const [x, z] of lampPosts) { const b = q(x, z); lantern(b, { at: at3(x, z), kind: 'post', h: 2.2, light: 0 }); b.light(at3(x, z, 2.0), { color: '#ffb35c', intensity: 27, radius: 10.5, flicker: 0.08 }); }
  // the cairn by the scales, and a cross at the holy well
  { const b = q(-51, -9), R = b.rng; b.at(at3(-51.2, -9.6), 0, () => { for (let j = 0; j < 6; j++) { const n = Math.max(1, 7 - j * 1.4 | 0), r = 1.15 * (1 - j / 6.2); for (let k = 0; k < n; k++) { const a = (k / n) * T + j; b.add(stone(0.85 - j * 0.08, 0.42, 0.7 - j * 0.06, { rng: R, round: 0.5, detail: 2 }), 'granite', { at: [Math.sin(a) * r * 0.62, 0.16 + j * 0.34, Math.cos(a) * r * 0.62], rot: a, color: C, jitter: 0.1, ...MOSS }); } } }); }
  { const b = q(-23, -35); b.at(at3(-23.6, -34.6), [0, 0.3, 0.05], () => { b.add(box(0.26, 2.5, 0.2), 'wood.old', { at: [0, 1.15, 0], color: '#9a8a78' }); b.add(box(1.4, 0.26, 0.18), 'wood.old', { at: [0, 1.75, 0.02], color: '#9a8a78' }); b.add(ring(0.42, 0.07, 18, 5).rot(Math.PI / 2, 0, 0), 'wood.old', { at: [0, 1.75, 0.04], color: '#9a8a78' }); }); }
}
