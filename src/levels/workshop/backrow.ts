/** The row along the back: the beacon, the crucible of molten starlight with its fall, and four columns of star glass, one for each hue a star can have. */
import type { Batch, V3 } from '@/kit';
import { Geo } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import { PROPS } from './land';
import { CHANNEL } from './floor';
import type { Shine } from './shine';
import { C, M, TAU, belt, box, emblem, facet, frame, gem, lathe, merlons, paw, ring, rose, sheet, tube, windowed } from './stuff';

/** white fire: three tongues, one in the other */
export function flame(s: Shine, at: V3, k: number, color = '#ffd98a'): void { for (const [x, z, h, r, p] of [[0, 0, 1.9, 0.5, 0], [0.3, 0.14, 1.25, 0.33, 0.37], [-0.3, 0.1, 1.05, 0.3, 0.71], [0.05, -0.28, 1.35, 0.32, 0.55]] as const) s.add(lathe([[0, 0], [r * 0.8, 0.14 * h], [r, 0.3 * h], [r * 0.72, 0.55 * h], [r * 0.3, 0.82 * h], [0, h]], 12), frame(at[0] + x * k, at[1], at[2] + z * k).scale({ x: k, y: k, z: k } as never), color, 'flame', { ph: p }); }

export function backrow(b: Batch, s: Shine): { fall: V3; rim: V3 } {
  // ---- beacon
  { const q = PROPS.candle; b.at([q.x, 0, q.z], () => { b.add(facet([[1.85, -0.1], [1.85, 0.2], [1.7, 0.26], [1.5, 0.3], [1.5, 0.5]], 8), M.stone, { color: C.pale, jitter: 0 }); b.add(facet([[1.36, 0.5], [1.1, 1.0], [0.86, 2.6], [0.8, 4.3], [1.0, 4.7], [1.42, 4.98], [1.42, 5.2]], 8), M.stone, { color: C.white, jitter: 0 }); belt(b, 0.92, 2.1, 8, { h: 0.18 }); belt(b, 1.42, 5.02, 8, { h: 0.14, out: 0.07 });
    for (let k = 0; k < 8; k += 2) { const a = (k / 8) * TAU; windowed(b, s, [Math.sin(a) * 0.8, 2.75, Math.cos(a) * 0.8], a, 0.36, 1.0, { deep: 0.08, bars: false }); } emblem(b, [0, 1.35, 1.0], [-0.14, 0, 0], 0.36);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.785; b.add(tube([[1.2, 5.15, 0], [1.5, 5.75, 0], [1.28, 6.5, 0], [0.86, 6.95, 0]].map(([r, y]): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]), (t) => 0.13 * (1 - 0.6 * t), { around: 5, seg: 8 }), M.stone, { color: C.white }); b.add(tube([[1.3, 5.16, 0], [1.6, 5.75, 0], [1.38, 6.5, 0], [0.95, 6.97, 0]].map(([r, y]): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]), 0.035, { around: 4, seg: 8 }), M.gold, { color: C.gold }); }
    b.add(lathe([[0, 5.2], [0.5, 5.2], [1.0, 5.5], [1.1, 5.72], [1.02, 5.74], [0.8, 5.5], [0, 5.42]], 20), M.gold, { color: C.gold }); flame(s, b.point([0, 5.5, 0]), 1.0); }); }
  // ---- crucible
  const q = PROPS.mug; let fall: V3 = [0, 0, 0], rim: V3 = [0, 0, 0]; b.at([q.x, 0, q.z], () => {
    b.add(facet([[2.75, -0.1], [2.75, 0.18], [2.6, 0.24], [2.3, 0.26], [2.3, 0.46], [2.2, 0.5]], 12), M.stone, { color: C.pale, jitter: 0 }); s.add(facet([[1.5, 0.5], [1.2, 0.86], [0, 0.9]], 12, { cap: false }), b.matrix, '#ff9a3c', 'coal', { at: (x, _y, z) => [0, 0.05 + Math.hypot(x, z) * 0.34] });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.785; b.add(tube([[1.3, 2.0, 0], [2.0, 1.75, 0], [2.02, 1.1, 0], [1.78, 0.6, 0]].map(([r, y]): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]), (t) => 0.34 - 0.14 * t, { around: 7, seg: 8 }), M.bronze, { color: C.bronze }); paw(b, [Math.sin(a) * 1.78, 0.46, Math.cos(a) * 1.78], a, 0.95); }
    const P: [number, number][] = [[0, 1.15], [0.9, 1.2], [1.7, 1.62], [2.16, 2.3], [2.22, 3.0], [2.0, 3.62], [1.86, 3.9], [1.96, 4.12], [2.2, 4.28], [2.22, 4.46], [2.04, 4.5], [1.86, 4.34], [1.72, 4.1]]; b.add(lathe(P, 32, { crease: 50 }), M.bronze, { color: C.bronze, jitter: 0 });
    for (const [r, y, w] of [[2.24, 2.94, 0.1], [1.9, 3.88, 0.07], [1.86, 1.78, 0.07]]) b.add(ring(r, w, 32, 6), M.gold, { at: [0, y, 0], color: C.gold }); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; s.stroke(GLYPHS[(k * 3) % GLYPHS.length], 0.62, 0.085, (x, y) => b.point([Math.sin(a + x / 2.26) * 2.27, 2.52 + y, Math.cos(a + x / 2.26) * 2.27]), [Math.sin(a), 0, Math.cos(a)], '#ffe08a', 'rune', { k: -1, ph: k / 8 }); }
    s.add(facet([[1.86, 4.3], [0, 4.32]], 32, { cap: false }), b.matrix, C.star, 'molten', { at: (x, _y, z) => [x * 1.6, 0.5 + 0.28 * (Math.hypot(x, z) / 1.9) * Math.sign(z || 1)], k: 1.08 });
    // the lip, and the fall from it into a small basin: here the channel begins
    b.add(tube([[0, 4.24, 1.5], [0, 4.3, 2.1], [0, 4.2, 2.5]], (t) => 0.42 - 0.1 * t, { around: 8 }), M.bronze, { color: C.bronze }); const G = new Geo(); { const N = 12; for (let i = 0; i <= N; i++) { const t = i / N, y = 4.5 - 4.32 * t * t, z = 2.28 + 0.62 * Math.sqrt(t), w = 0.28 + 0.06 * Math.sin(t * 9); for (const e of [-1, 1]) G.v(e * w, y, z, 0, 0.2, 1, e, t, 0); } for (let i = 0; i < N; i++) { const a = i * 2; G.quad(a + 2, a + 3, a + 1, a); } } s.add(G, b.matrix, C.star, 'molten', { at: (x, y) => [(4.5 - y) * -2.2, 0.5 + x * 1.3], k: 1.1 });
    fall = b.point([0, 0.3, 2.9]); rim = b.point([0, 4.5, 0]);
  }); { const [x, z] = CHANNEL[0]; b.at([x, 0, z], () => { b.add(facet([[0.86, -0.05], [0.86, 0.2], [0.78, 0.26], [0.6, 0.26], [0.58, 0.1]], 8, { cap: false }), M.stone, { color: C.white }); b.add(facet([[0.8, 0.24], [0.74, 0.29], [0.66, 0.24]], 8, { cap: false }), M.gold, { color: C.gold }); s.add(facet([[0.62, 0.14], [0, 0.15]], 8, { cap: false }), b.matrix, C.star, 'molten', { at: (u, _y, v) => [u * 2, v * 0.5 + 0.5] }); }); }
  // ---- the four columns
  const HUES = ['#4fa8ff', '#56dca0', '#ff86b8', '#ffc24e'], TALL = [3.4, 4.2, 5.0, 3.8]; PROPS.jars.slice(0, 4).forEach((p, i) => { const h = TALL[i]; b.at([p.x, 0, p.z], () => {
    b.add(facet([[1.2, -0.1], [1.2, 0.2], [1.1, 0.26], [0.98, 0.28], [0.98, 0.62], [1.06, 0.7], [1.06, 0.82], [0.94, 0.86]], 6), M.stone, { color: C.white, jitter: 0 }); b.add(facet([[0.99, 0.44], [1.03, 0.47], [1.03, 0.54], [0.99, 0.57]], 6, { cap: false }), M.gold, { color: C.gold }); s.add(gem(0.72, h - 0.86, 6, { foot: 0.85, shoulder: 0.76 }), b.matrix.multiply(frame(0, 0.84, 0)), HUES[i], 'glass', { k: 1.08, ph: 0.2 + i * 0.13 });
    for (let k = 0; k < 3; k++) { const a = ((k + 0.5) / 3) * TAU, g = gem(0.24, 0.9 + 0.25 * ((k + i) % 2), 6, { foot: 0.7 }); b.at([Math.sin(a) * 0.74, 0.8, Math.cos(a) * 0.74], [0.3 * Math.cos(a), 0, -0.3 * Math.sin(a)], () => s.add(g, b.matrix, HUES[i], 'glass', { ph: k * 0.3 })); }
    const y = 0.84 + (h - 0.86) * 0.62; b.add(facet([[0.76, y - 0.07], [0.82, y - 0.02], [0.82, y + 0.08], [0.76, y + 0.12]], 6, { cap: false }), M.gold, { color: C.gold }); for (let k = 0; k < 6; k++) { const a = ((k + 0.5) / 6) * TAU; b.add(tube([[0.92, 0.84, 0], [0.84, y * 0.55, 0], [0.8, y, 0]].map(([r, v]): V3 => [Math.sin(a) * r, v, Math.cos(a) * r]), 0.045, { around: 4 }), M.gold, { color: C.gold }); } b.light([0, 2.4, 0.6], { color: HUES[i], intensity: 5, radius: 4.5, night: 1, flicker: 0.03, priority: 0.6 }); }); });
  return { fall, rim };
}
void box; void merlons; void rose; void sheet;
