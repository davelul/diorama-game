/**
 * The dragon that carries the town about: a lacquered car in red and gold whose front is a carved dragon's head, with lamps for eyes and the pearl of light in its jaws, a crest of flames along the roof and a tail behind.
 * It comes out of the clouds on one side of the island and goes back into them on the other. Local frame: nose toward +Z, wheels on y = 0, middle of the car at the origin.
 */
import * as THREE from 'three';
import type { Patch } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { Batch, ball, box, cyl, extrude, lathe, mat, ring, shade, tube, type Built, type Geo, type V2, type V3 } from '@/kit';
import { damp } from '@/core/math';
import { GAUGE, HX, S_IN, S_OUT, S_STOP, TRAM_LEN, TRAM_T, pavement, railAt, tramS, tramTime } from './plan';
import { loft, person, plan4 } from './parts';
import { medal, runeBoard } from './runes';
import { Signs } from './signs';

const L = TRAM_LEN / 2, HW = 0.98, RED = '#c22a30', CREAM = '#f4dfae', GOLD = '#f2c14e', ROOF = '#2f4a86', TEAL = '#25a79c', LIT = 0.55;
const outline = (g: number): V2[] => { const o: V2[] = []; const hx = HW + g, hz = L + g, nose = 0.62, n = 9; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; o.push([s * Math.cos(a) * hx, s * (hz - nose + Math.pow(Math.sin(a), 0.62) * nose)]); } return o; };
const lit = (name: string, e = LIT): [string, object] => [name, { emissive: e, night: 0.75 }];

function body(b: Batch, S: Signs): void {
  const add = (g: Geo, s: string | [string, object], c?: string, at?: V3, rot?: V3): void => { b.add(g, s as never, { color: c, at, rot, jitter: 0.02 }); };
  // underframe
  add(box(1.5, 0.16, TRAM_LEN - 1.1, { bevel: 0.03 }), 'iron', '#2b2c30', [0, 0.46, 0]); for (const z of [-2.15, 2.15]) { for (const a of [-0.52, 0.52]) { for (const s of [-1, 1]) add(lathe([[0, -0.05], [0.27, -0.05], [0.27, 0.02], [0.31, 0.025], [0.31, 0.05], [0.09, 0.05], [0.07, 0.09], [0, 0.09]], 22).rot(0, 0, s * Math.PI * -0.5), 'steel', '#7d7f84', [s * (GAUGE / 2 + 0.02), 0.31, z + a]); add(cyl(0.05, 0.05, 1.5, 8).move(0, -0.75, 0).rot(0, 0, Math.PI / 2), 'iron', '#2b2c30', [0, 0.31, z + a]); } for (const s of [-1, 1]) { add(box(0.09, 0.17, 1.5, { bevel: 0.025 }), 'iron', '#33353a', [s * 0.74, 0.34, z]); for (const a of [-0.52, 0.52]) add(cyl(0.09, 0.075, 0.09, 10).rot(0, 0, -s * Math.PI / 2), 'iron', '#3c3e44', [s * 0.77, 0.32, z + a]); } }
  for (const e of [-1, 1]) { for (let k = -5; k <= 5; k++) add(box(0.035, 0.035, 0.34, { bevel: 0.006 }), 'iron', '#2b2c30', [k * 0.13, 0.16, e * (L - 0.02)], [e * 0.22, 0, 0]); add(tube([[-0.8, 0.14, e * (L + 0.05)], [0, 0.13, e * (L + 0.24)], [0.8, 0.14, e * (L + 0.05)]], 0.03, { around: 6, seg: 10 }), 'iron', '#2b2c30'); add(cyl(0.055, 0.055, 0.3, 10).rot(e * Math.PI / 2, 0, 0), 'iron', '#3c3e44', [0, 0.5, e * (L - 0.05)]); add(ball(0.1, 10), 'steel', '#8b8d92', [0, 0.5, e * (L + 0.24)]); }
  // shell: skirt, red panels, cream waist, gold lining
  add(loft(outline, [[-0.14, 0.42], [-0.06, 0.44], [-0.025, 0.56], [0, 0.72], [0.008, 0.98], [0, 1.09]]), 'enamel', RED); add(loft(outline, [[0, 1.085], [0.03, 1.1], [0.034, 1.14], [0.004, 1.16], [0.002, 1.35], [0.03, 1.37], [0.034, 1.41], [-0.03, 1.425]]), 'enamel', CREAM); for (const y of [0.6, 1.03]) add(loft(outline, [[y > 1 ? 0.0 : -0.018, y - 0.012], [y > 1 ? 0.012 : -0.004, y], [y > 1 ? 0.0 : -0.018, y + 0.012]]), 'gold', GOLD);
  // window posts, header, roof
  const NX = 7, z0 = L - 0.98, gap = (z0 * 2) / NX; for (const s of [-1, 1]) for (let k = 0; k <= NX; k++) add(box(0.075, 0.86, k % NX === 0 ? 0.15 : 0.1, { bevel: 0.016 }), 'enamel', CREAM, [s * (HW - 0.035), 1.83, z0 - k * gap]); for (const e of [-1, 1]) for (const x of [-0.36, 0.36]) add(box(0.075, 0.86, 0.075, { bevel: 0.016 }), 'enamel', CREAM, [x, 1.83, e * (L - 0.055)]); for (const e of [-1, 1]) for (const x of [-0.8, 0.8]) add(box(0.075, 0.86, 0.08, { bevel: 0.016 }), 'enamel', CREAM, [x, 1.83, e * (L - 0.27)]);
  add(loft(outline, [[-0.04, 2.2], [0.008, 2.21], [0.01, 2.44], [0.05, 2.46], [0.09, 2.5], [0.085, 2.54]]), 'enamel', CREAM); add(loft(outline, [[0.012, 2.285], [0.022, 2.3], [0.012, 2.315]]), 'gold', GOLD); add(loft(outline, [[0.085, 2.535], [-0.05, 2.64], [-0.3, 2.73], [-0.52, 2.765]], { cap: true }), 'enamel', ROOF);
  const cl = (g: number): V2[] => plan4(0.42 + g, L - 1.0 + g, 0.12 + Math.max(g, -0.1), 3); add(loft(cl, [[0, 2.72], [0, 2.93]]), 'enamel', CREAM); add(loft(cl, [[0.07, 2.92], [0.07, 2.955], [-0.12, 3.02], [-0.3, 3.04]], { cap: true }), 'enamel', ROOF); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) add(box(0.02, 0.12, 0.44, { bevel: 0.004 }), ['glow.paper', { emissive: 1.1 }], ['#ffcf88', '#ff9ac8', '#ffcf88', '#8fdcff'][k % 4], [s * 0.425, 2.825, (k - 4) * 0.58]);
  // a crest of flames down the roof, tallest behind the head; scales on the flanks
  const flame = (h: number): V2[] => [[-0.20, 0], [0.16, 0], [0.24, h * 0.30], [0.10, h * 0.52], [0.16, h], [-0.10, h * 0.66], [-0.22, h * 0.34]]; for (let k = 0; k < 11; k++) { const t = k / 10, h = 0.62 - 0.30 * t; add(extrude(flame(h), 0.09, { bevel: 0.02 }), 'lacquer', k % 2 ? TEAL : shade(TEAL, 1.25), [0, 3.0, 2.45 - k * 0.53], [0, Math.PI / 2, 0]); }
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let k = 0; k < 17; k++) { const z = (k - 8 + (r ? 0.5 : 0)) * 0.335; if (Math.abs(z) > 2.7 || Math.abs(z - s * 2.62) < 0.55) continue; add(cyl(0.175, 0.14, 0.035, 9).rot(0, 0, -s * Math.PI / 2), 'lacquer', (k + r) % 2 ? RED : shade(RED, 1.28), [s * (HW + 0.004), 0.93 - r * 0.20, z]); }
  // inside: floor, ceiling, benches, straps, people
  add(loft(outline, [[-0.1, 0.72], [-0.12, 0.74]], { cap: true }), lit('wood', 0.3), '#7a5a3c'); add(loft(outline, [[-0.05, 2.22], [-0.2, 2.42]], { cap: true }).flip().smooth(30), ['glow.paper', { emissive: 1.5 }], '#ffe6b8'); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const z = 2.15 - k * 0.86; add(box(0.62, 0.05, 0.4, { bevel: 0.015 }), lit('wood.varnish'), '#b8743a', [s * 0.6, 1.12, z]); add(box(0.62, 0.46, 0.05, { bevel: 0.015 }), lit('wood.varnish'), '#c98446', [s * 0.6, 1.4, z - 0.2], [0.12, 0, 0]); add(box(0.05, 0.36, 0.36, { bevel: 0.01 }), 'iron', '#3c3e44', [s * 0.6, 0.93, z]); }
  for (const s of [-1, 1]) { add(tube([[s * 0.36, 2.13, 2.4], [s * 0.36, 2.13, -2.4]], 0.016, { around: 5, smooth: false }), 'brass.polished'); for (let k = 0; k < 8; k++) { const z = 2.1 - k * 0.6; add(tube([[s * 0.36, 2.12, z], [s * 0.34, 2.0, z], [s * 0.36, 1.94, z]], 0.01, { around: 4, smooth: false }), 'leather'); add(ring(0.045, 0.01, 8, 4).rot(0, 0, Math.PI / 2), 'wood.light', undefined, [s * 0.36, 1.9, z]); } }
  const seat = (x: number, z: number, o: Parameters<typeof person>[1]): void => { b.at([x, 1.14, z], 0, () => person(b, { sit: true, surface: undefined, ...o, h: 1.2 })); }; seat(-0.62, 2.15, { coat: '#5a6b3f', hood: true }); seat(0.58, 1.29, { coat: '#8a3a5a', hair: '#d9d3c8', scarf: '#e6c04a' }); seat(-0.6, 0.43, { coat: '#3f6a8a', hair: '#8a4a22' }); seat(-0.48, -1.29, { coat: '#7a4a2a', hood: true }); seat(0.62, -0.43, { coat: '#d8a93a', hair: '#2a1c14', h: 0.9 }); b.at([0.02, 0.74, -0.9], Math.PI / 2, () => person(b, { coat: '#27344a', hood: true, h: 1.36 })); b.at([0.1, 0.74, L - 0.62], 0, () => person(b, { coat: '#27344a', hood: true, h: 1.36 })); b.at([0.3, 0.76, 0.75], 0.6, () => { add(lathe([[0, 0], [0.09, 0.02], [0.1, 0.16], [0.07, 0.27], [0, 0.29]], 10), lit('felt', 0.4), '#c98d4a'); add(ball(0.075, 9), lit('felt', 0.4), '#c98d4a', [0, 0.33, 0.06]); for (const s of [-1, 1]) add(box(0.03, 0.09, 0.05), 'felt', '#7a4a22', [s * 0.07, 0.33, 0.04]); });
  for (const e of [-1, 1]) { add(box(1.1, 0.5, 0.18, { bevel: 0.04 }), 'wood.walnut', '#6a4426', [0, 1.05, e * (L - 0.32)]); add(cyl(0.12, 0.12, 0.07, 14), 'brass.polished', undefined, [-0.2, 1.3, e * (L - 0.34)]); add(tube([[-0.2, 1.4, e * (L - 0.34)], [0, 1.41, e * (L - 0.3)]], 0.014, { around: 5, smooth: false }), 'brass.polished'); }
  // doors: the frames stay, the leaves are nodes
  for (const s of [-1, 1]) for (const z of [s * 2.62]) { for (const q of [-0.44, 0.44]) add(box(0.05, 1.68, 0.05, { bevel: 0.01 }), 'enamel', CREAM, [s * (HW + 0.0), 1.36, z + q]); add(box(0.34, 0.06, 0.95, { bevel: 0.015 }), 'wood.dark', '#5a4030', [s * (HW + 0.13), 0.36, z]); add(box(0.05, 0.14, 0.9, { bevel: 0.01 }), 'iron', '#33353a', [s * (HW + 0.03), 0.47, z]); add(box(0.03, 0.7, 0.86, { bevel: 0 }), 'iron', '#17181b', [s * (HW + 0.012), 0.98, z]); }
  // the two ends: a sign over the window, a star on the roof
  for (const e of [-1, 1]) b.at([0, 0, 0], e > 0 ? 0 : Math.PI, () => {
    add(box(1.02, 0.29, 0.14, { bevel: 0.03 }), 'gold', GOLD, [0, 2.63, L - 0.03]); S.add(b, 'dest', 0.92, 0.215, runeBoard([3, 0, 7, 5], '#17132c', '#ffd98c', false), { at: [0, 2.63, L + 0.043], glow: 1.1, px: 340 }); add(cyl(0.225, 0.225, 0.07, 26).rot(Math.PI / 2, 0, 0), 'gold', GOLD, [0, 2.99, L - 0.12]); S.add(b, 'nine', 0.4, 0.4, medal(0, '#2b3a78', '#ffe2a0'), { at: [0, 2.99, L - 0.045], glow: 0.7, px: 340 });
    for (const s of [-1, 1]) add(tube([[s * 0.86, 1.2, L - 0.2], [s * 0.96, 1.5, L - 0.2], [s * 0.86, 2.1, L - 0.22]], 0.016, { around: 5, seg: 8 }), 'brass.polished'); });
  for (const s of [-1, 1]) b.at([0, 0, 0], s * Math.PI / 2, () => { S.add(b, 'nine', 0.4, 0.4, medal(0, '#2b3a78', '#ffe2a0'), { at: [0, 0.8, HW + 0.03], px: 340 }); S.add(b, 'co', 2.2, 0.17, runeBoard([1, 8, 2, 9, 4, 6, 3, 7, 5], CREAM, '#8a2030', false), { at: [0, 1.255, HW + 0.014], px: 220 }); });
  head(b); tail(b);
}
/** The dragon: a broad brow, a long snout, jaws open round the pearl. All of it stands in front of the window, so that it is a face from above as well */
const head = (b: Batch): void => { b.at([0, 1.42, L - 0.02], [0.05, 0, 0], () => dragonFace(b, { skin: RED, hi: shade(RED, 1.22), mane: TEAL, gold: GOLD, mouth: '#7a1830', S: 'lacquer', goldS: 'gold', pearl: '#fff0cc', eyes: '#ffe27a' })); };
/** the face alone, looking along +Z, the back of the skull at the origin */
export function dragonFace(b: Batch, o: { skin: string; hi: string; mane: string; gold: string; mouth: string; S: string; goldS: string; /** colour of the light in its jaws, null = nothing */ pearl: string | null; eyes: string }): void {
  const A = (g: Geo, s: string | [string, object], c?: string, at?: V3, rot?: V3): void => { b.add(g, s as never, { color: c, at, rot, jitter: 0.02 }); }, X = o.S, hi = o.hi, T = o.mane, G = o.goldS, GOLD = o.gold;
  b.at([0, 0, 0], 0, () => {
    const soft = (r: number, k: V3, f?: (p: V3) => void): Geo => ball(r, 16, 1).warp((p) => { p[0] *= k[0]; p[1] *= k[1]; p[2] *= k[2]; f?.(p); }).smooth(70);
    A(soft(0.72, [1.12, 0.82, 0.92]), X, o.skin, [0, 0.16, 0.16]); // skull
    A(soft(0.5, [0.98, 0.58, 1.75], (p) => { const t = Math.max(0, p[2]); p[0] *= 1 - 0.16 * t; p[1] += 0.10 * t * t; }), X, hi, [0, 0.10, 0.86]); // snout
    A(soft(0.30, [1.5, 0.72, 0.8]), X, hi, [0, 0.26, 1.60]); for (const s of [-1, 1]) { A(ball(0.13, 10, 0.9), G, GOLD, [s * 0.27, 0.38, 1.62]); A(ball(0.065, 7), X, '#5a1420', [s * 0.28, 0.40, 1.72]); }
    A(soft(0.44, [0.94, 0.40, 1.6]), X, o.skin, [0, -0.50, 0.66], [0.26, 0, 0]); A(soft(0.36, [0.86, 0.3, 1.5]), X, o.mouth, [0, -0.37, 0.70], [0.26, 0, 0]); A(soft(0.40, [0.9, 0.3, 1.6]), X, o.mouth, [0, -0.10, 0.80]); // jaw, tongue bed, palate
    for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) A(cyl(0.05 - k * 0.003, 0.004, k === 4 ? 0.26 : 0.15, 5).rot(Math.PI, 0, 0), 'bone', '#fff6e0', [s * (0.44 - k * 0.035), -0.07, 0.62 + k * 0.22]); for (let k = 0; k < 4; k++) A(cyl(0.042, 0.004, 0.13, 5), 'bone', '#fff6e0', [s * (0.37 - k * 0.04), -0.42 - k * 0.03, 0.56 + k * 0.2]); }
    if (o.pearl) A(ball(0.21, 14), ['glow', { emissive: 13, flicker: 0, night: 0.4 }], o.pearl, [0, -0.25, 1.06]); if (o.pearl) A(ring(0.235, 0.03, 18, 5).rot(Math.PI / 2, 0, 0), G, GOLD, [0, -0.25, 1.05]);
    for (const s of [-1, 1]) { // eyes of light under heavy brows, a flame over each
      A(ball(0.2, 12, 0.9), G, GOLD, [s * 0.50, 0.44, 0.62]); A(ball(0.155, 12, 0.95), ['glow', { emissive: 8, flicker: 0, night: 0.5 }], o.eyes, [s * 0.55, 0.46, 0.70]); A(ball(0.055, 8, 1.5), X, '#2a1438', [s * 0.60, 0.47, 0.84]);
      A(extrude([[-0.34, 0], [0.30, -0.08], [0.42, 0.06], [0.18, 0.16], [0.0, 0.36], [-0.12, 0.18], [-0.40, 0.30]], 0.2, { bevel: 0.05 }), X, T, [s * 0.52, 0.58, 0.52], [0, -Math.PI / 2 + s * 0.35, -s * 0.0]);
      A(tube([[s * 0.34, 0.66, 0.16], [s * 0.52, 1.14, -0.10], [s * 0.66, 1.42, -0.52], [s * 0.62, 1.86, -0.86], [s * 0.54, 2.06, -1.20]], (t) => 0.125 * (1 - t) + 0.02, { around: 7, seg: 14 }), G, GOLD); A(tube([[s * 0.58, 1.26, -0.28], [s * 0.86, 1.52, -0.28], [s * 0.98, 1.84, -0.44]], (t) => 0.075 * (1 - t) + 0.014, { around: 6, seg: 8 }), G, GOLD); // antlers
      A(tube([[s * 0.34, 0.22, 1.50], [s * 0.76, 0.16, 1.66], [s * 1.10, 0.36, 1.34], [s * 1.18, 0.72, 0.86], [s * 1.44, 0.86, 0.42]], (t) => 0.05 * (1 - t) + 0.014, { around: 6, seg: 16 }), X, T); // whiskers
      for (let k = 0; k < 6; k++) { const a = -0.62 + k * 0.40, r = 0.98, l = 0.66 + 0.16 * (k % 2); A(extrude([[0, -0.16], [l * 0.5, -0.14], [l, 0.10], [l * 0.55, 0.10], [0, 0.20]], 0.1, { bevel: 0.025 }), X, k % 2 ? T : shade(T, 1.3), [s * Math.cos(a) * r * 0.84, 0.28 + Math.sin(a) * r * 0.78, -0.06 - 0.05 * k], [0, s > 0 ? 0.42 : Math.PI - 0.42, a]); } // mane
    }
    for (const [x, l] of [[0, 0.58], [-0.2, 0.42], [0.2, 0.42]]) A(tube([[x, -0.66, 0.74], [x * 1.3, -0.84, 0.66], [x * 1.5, -0.72 - l, 0.5]], (t) => 0.085 * (1 - t) + 0.01, { around: 6, seg: 6 }), X, T);
  });
}
function tail(b: Batch): void {
  b.add(tube([[0, 1.5, -L + 0.1], [0, 1.42, -L - 0.55], [0.08, 1.75, -L - 1.15], [0.02, 2.45, -L - 1.3], [-0.06, 2.95, -L - 0.95]], (t) => 0.36 * (1 - t) + 0.07, { around: 9, seg: 18 }), 'lacquer', { color: RED }); for (const [x, h, r] of [[0, 0.85, 0.3], [-0.16, 0.66, 0.9], [0.16, 0.66, -0.3]]) b.add(extrude([[-0.16, 0], [0.16, 0], [0.22, h * 0.42], [0.04, h], [-0.12, h * 0.5]], 0.09, { bevel: 0.025 }), 'lacquer', { at: [x * 0.5, 2.88, -L - 0.95], rot: [0, Math.PI / 2, r * 0.5], color: TEAL }); for (const [y, z, k] of [[1.72, -0.42, 0.32], [2.02, -0.92, 0.28], [2.55, -1.52, 0.24]]) b.add(extrude([[-0.15, 0], [0.15, 0], [0.1, k], [-0.14, k * 0.5]], 0.08, { bevel: 0.02 }), 'lacquer', { at: [0.04, y, -L + z], rot: [0, Math.PI / 2, 0.5], color: TEAL }); b.add(cyl(0.11, 0.11, 0.06, 12).rot(Math.PI / 2, 0, 0), ['glow', { emissive: 3, flicker: 0 }], { at: [0.62, 0.9, -L - 0.02], rot: Math.PI, color: '#ff5a5a' }).add(cyl(0.11, 0.11, 0.06, 12).rot(Math.PI / 2, 0, 0), ['glow', { emissive: 3, flicker: 0 }], { at: [-0.62, 0.9, -L - 0.02], rot: Math.PI, color: '#ff5a5a' });
}
/** when it has gone wholly into the western cloud, and when its nose breaks out of the eastern one: between the two it is nowhere, and that moment is used to bring it round */
const T_GONE = tramTime(S_OUT - 0.02), T_BACK = tramTime(S_IN + 0.02), T_TURN = (T_GONE + T_BACK) / 2;

export class Tram {
  readonly group = new THREE.Group(); private built!: Built; private doors: THREE.Object3D[] = []; private cone!: THREE.Mesh; private light!: LogicalLight; private room!: LogicalLight; private t = 0; private running = false; private want = 0; private open = 1; private seen = -1; private q = { x: 0, z: 0, tx: 0, tz: 0 }; private q2 = { x: 0, z: 0, tx: 0, tz: 0 }; private roll = 0; private beam = 0.12; private spark = 0; private signs = new Signs(1024);
  /** world position of the nose and speed, for whoever wants to jump aside */
  nose = new THREE.Vector3(); v = 0; visible = true;
  constructor(private engine: Engine, private solid: THREE.Material, private signPatches: Patch[], private onSpark: (p: THREE.Vector3) => void) {}
  async init(): Promise<this> {
    const b = new Batch({ seed: 'nine', ground: null, ao: 0.8 }); body(b, this.signs);
    const pane = (h: number, y: number): void => { const g = loft((k) => outline(k), [[-0.045, y], [-0.05, y + h]]); b.add(g, 'matte', { bucket: 'glass', data: [0, 0, 0, 0] }); }; pane(0.82, 1.4);
    for (const s of [-1, 1]) for (const k of [-1, 1]) b.node('door', [s * (HW + 0.03), 0.5, s * 2.62 + k * 0.21], 0, (q) => { q.add(box(0.045, 0.72, 0.4, { bevel: 0.012 }), 'enamel', { at: [0, 0.4, 0], color: RED }); q.add(box(0.045, 0.1, 0.4, { bevel: 0.012 }), 'enamel', { at: [0, 0.82, 0], color: CREAM }); for (const e of [-1, 1]) q.add(box(0.045, 0.78, 0.055, { bevel: 0.01 }), 'enamel', { at: [0, 1.24, e * 0.172], color: CREAM }); q.add(box(0.045, 0.08, 0.4, { bevel: 0.012 }), 'enamel', { at: [0, 1.64, 0], color: CREAM }); q.add(tube([[s * 0.045, 0.7, -k * 0.14], [s * 0.045, 1.0, -k * 0.14]], 0.012, { around: 5, smooth: false }), 'brass.polished'); });
    this.built = b.build(); this.group.add(this.built.group); for (const [n, o] of Object.entries(this.built.nodes)) if (n.startsWith('door')) this.doors.push(o); this.doors.forEach((d) => (d.userData.z = d.position.z));
    const m = this.solid; this.group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && q.name === 'batch:solid') q.material = m; else if (q.isMesh && q.name === 'batch:glass') q.material = mat('glass', { color: '#e9f3ee', bend: 0.03, density: 0.2 }); }); this.group.add(this.signs.build(...this.signPatches));
    // the beam of the headlamp in the rain
    const cg = new THREE.CylinderGeometry(1, 0.05, 1, 28, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2); const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying float vZ; varying vec3 vN, vV, vW; void main(){ vZ = position.z; vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*vec3(normal.xy, 0.0)); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float vZ; varying vec3 vN, vV, vW; uniform float uK, uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5); } void main(){ if (abs(vW.x) > 31.5) discard; float e = pow(abs(dot(vN, vV)), 1.6); float st = 0.7 + 0.6*h(floor(vec2(vW.x*9.0 + vW.z*9.0, vW.y*2.2 + uTime*19.0))); gl_FragColor = vec4(vec3(1.0, 0.85, 0.58)*uK*e*st*pow(1.0 - vZ, 2.0)*0.34, 1.0); }' }); this.cone = new THREE.Mesh(cg, cm); this.cone.scale.set(1.7, 1.1, 8); this.cone.position.set(0, 1.12, L + 1.2); this.cone.rotation.x = 0.045; this.cone.layers.set(LAYER.FX); this.cone.frustumCulled = false; this.group.add(this.cone);
    this.light = this.engine.lights.add({ x: 0, y: 1, z: 0, color: '#ffe0a8', intensity: 26, radius: 8, night: 0.9, priority: 3 }); this.room = this.engine.lights.add({ x: 0, y: 1.6, z: 0, color: '#ffc87c', intensity: 16, radius: 6.5, night: 0.85, priority: 2.4 }); this.pose(S_STOP, 0); return this;
  }
  /** seconds since the first bell; null = no run in progress */
  set(t: number | null): void { if (t === null) { this.running = false; return; } if (!this.running) { this.running = true; this.t = t; } this.want = t; }
  update(dt: number, t: number, night: number): void {
    if (this.running) { this.t += dt; if (Math.abs(this.want - this.t) > 0.12) this.t = this.want; else this.t += (this.want - this.t) * Math.min(1, dt * 6); } else this.t = 0;
    const m = this.running ? tramS(Math.min(this.t, TRAM_T)) : { s: S_STOP, leg: 'wait' as const, v: 0 }; this.v = m.v; this.visible = true; const parked = !this.running || this.t > TRAM_T - 0.05; this.open = damp(this.open, parked ? 1 : 0, parked ? 3 : 7, dt); this.doors.forEach((d, i) => { const k = i % 2 ? 1 : -1; d.position.z = (d.userData.z as number) + k * this.open * 0.36; });
    const s = m.leg === 'away' ? (this.t < T_TURN ? S_OUT + 10.6 * (this.t - T_GONE) : S_IN - 10.6 * (T_BACK - this.t)) : m.s; if (s !== this.seen) this.pose(s, t); this.seen = s; const w = m.v > 0 ? 1 : 0; this.roll = damp(this.roll, w * Math.sin(t * 6.1) * 0.012, 8, dt); this.built.group.rotation.z = this.roll; const k = this.visible && Math.abs(this.group.position.x) < HX ? 1 : 0; const roll = m.v > 0 ? 1 : 0.12; this.beam = damp(this.beam, roll, 5, dt); this.light.intensity = 26 * k * this.beam; this.room.intensity = 16 * k; (this.cone.material as THREE.ShaderMaterial).uniforms.uK.value = k * this.beam * (0.25 + 0.75 * night); this.cone.visible = k > 0;
    if (m.v > 3 && (this.spark -= dt) < 0) { this.spark = 0.14 + 0.5 * Math.abs(Math.sin(t * 13.7)); const p = new THREE.Vector3(t % 1 > 0.5 ? 0.56 : -0.56, 0.06, -2.6).applyMatrix4(this.group.matrixWorld); if (Math.abs(p.x) < HX) this.onSpark(p); }
  }
  private pose(s: number, _t: number): void {
    const a = railAt(s - L + 2.15, this.q), b = railAt(s - L - 2.15, this.q2); const ya = pavement(a.x, a.z), yb = pavement(b.x, b.z), dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1; const o = this.group; o.position.set((a.x + b.x) / 2, (ya + yb) / 2 + 0.02, (a.z + b.z) / 2); o.rotation.set(-Math.atan2(ya - yb, d), Math.atan2(dx, dz), 0, 'YXZ'); o.updateMatrixWorld(true); this.nose.set(0, 0.9, L + 0.5).applyMatrix4(o.matrixWorld);
    this.light.pos.set(0, 1.15, L + 2.0).applyMatrix4(o.matrixWorld); this.room.pos.set(0, 1.75, 0).applyMatrix4(o.matrixWorld);
  }
  dispose(): void { this.built.dispose(); }
}

