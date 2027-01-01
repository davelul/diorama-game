/** The whale that goes round the Frost Fells, from a country where all of this is sea: blue above, white below, pleats under the chin, long fins that row slowly, last winter's snow still on the back and a row of small lights down each side. */
import { Batch, ball, cyl, sheet, tube, type V3 } from '@/kit';
import { TAU, clamp01, lerp, noise2, smooth } from '@/core/math';

const Z0 = 9.4, LONG = 18.2;
/** how thick she is, t = 0 at the chin, 1 where the fluke begins */
const girth = (t: number): number => 3.05 * (t < 0.34 ? (1 - ((0.34 - t) / 0.34) ** 2.5) ** 0.56 : 0.13 + 0.87 * (1 - smooth(0.30, 1.03, t)) ** 0.92);
const spine = (t: number): V3 => [0, 0.45 * smooth(0.30, 0, t) - 0.35 * smooth(0.1, 0.35, t) * smooth(0.75, 0.4, t) + 1.9 * smooth(0.50, 1.05, t), Z0 - LONG * t];
/** a place on her skin: how far along, how far round (0 = the keel, half a turn = the back), how far off the skin */
const on = (t: number, a: number, off = 0): V3 => { const c = spine(t), r = girth(t) + off; return [c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r * 0.93, c[2]]; };
/** where the blue ends and the white begins, as an angle from the keel */
const tide = (t: number): number => 1.02 + 0.22 * Math.sin(t * 7.5) - 0.55 * smooth(0.55, 0.95, t) + 0.35 * smooth(0.16, 0.02, t);

export function whale(b: Batch): void {
  const SKIN = ['matte', { ink: 0.55 }] as const, skin = { color: '#ffffff', top: 'none', jitter: 0 } as const, UP: V3 = [0.12, 0.19, 0.58], SIDE: V3 = [0.22, 0.34, 0.80], WHITE: V3 = [0.92, 0.95, 1.0];
  const hue = (t: number, a: number): V3 => { const w = smooth(tide(t) + 0.10, tide(t) - 0.06, a), u = smooth(1.55, 2.25, a + 0.5 * (noise2(t * 9, a * 2) - 0.5)), d: V3 = [0, 1, 2].map((i) => lerp(SIDE[i], UP[i], u)) as V3; return [0, 1, 2].map((i) => lerp(d[i], WHITE[i], w)) as V3; };
  const NU = 30, NV = 30; // one skin: along and round; the seam lies under the keel
  b.add(sheet(NV, NU, (u, v) => on(clamp01(u) ** 1.3 * 0.985, (v - 0.5) * TAU + Math.PI), { thick: 0 }).paint((x, y, z) => { const t = clamp01((Z0 - z) / LONG), c = spine(t); return hue(t, Math.abs(Math.atan2(x, -(y - c[1]) / 0.93))); }), SKIN as never, skin);
  // pleats from the chin to the belly with a little of the lights' blue in them, the long calm mouth, and an eye under a heavy lid
  for (let i = -3; i <= 3; i++) { const a = i * 0.215, t1 = 0.47 - 0.035 * Math.abs(i); b.add(tube(Array.from({ length: 9 }, (_, k) => on(lerp(0.035 + 0.01 * Math.abs(i), t1, k / 8), a * (0.75 + 0.25 * smooth(0, 0.3, k / 8)), 0.0)), (t) => 0.075 * smooth(0, 0.12, t) * smooth(1, 0.7, t) + 0.006, { around: 5, seg: 16 }), 'glow', { color: '#27609e', top: 'none' }); }
  for (const s of [-1, 1]) {
    b.add(tube([on(0.006, s * 1.30, 0.02), on(0.05, s * 1.30, 0.03), on(0.12, s * 1.34, 0.02), on(0.19, s * 1.30, 0.02), on(0.235, s * 1.12, 0.0)], (t) => 0.085 * smooth(1.02, 0.6, t) + 0.01, { around: 5, seg: 14 }), SKIN as never, { ...skin, color: '#2b3a86' });
    const e = on(0.225, s * 1.46, -0.07); b.add(ball(0.25, 10), 'lacquer', { at: e, color: '#1a2050', top: 'none' }); b.add(ball(0.07, 6), 'glow', { at: [e[0] + s * 0.20, e[1] + 0.10, e[2] + 0.09], color: '#eafcff', top: 'none' });
    b.add(tube([on(0.195, s * 1.50, 0.02), on(0.222, s * 1.60, 0.07), on(0.252, s * 1.50, 0.02)], (t) => 0.05 + 0.10 * Math.sin(Math.PI * t), { around: 6, seg: 8 }), SKIN as never, { ...skin, color: '#4a5cb8' });
    // lights down the side, smaller and closer toward the tail, and three over the brow
    for (let i = 0; i < 9; i++) { const t = 0.30 + 0.60 * (i / 8) ** 0.92, p = on(t, s * (1.56 + 0.12 * Math.sin(i * 1.3)), -0.015); b.add(ball(lerp(0.15, 0.06, i / 8), 7), 'glow', { at: p, color: '#9ff2ff', top: 'none' }); } for (let i = 0; i < 3; i++) b.add(ball(0.10 - 0.02 * i, 6), 'glow', { at: on(0.10 + 0.045 * i, s * (1.92 + 0.10 * i), -0.01), color: '#9ff2ff', top: 'none' });
    // a fin as long as a boat: blue above, white below, knuckles along its front edge; it rows
    const root = on(0.30, s * 1.02, -0.25); b.node(s < 0 ? 'finL' : 'finR', root, 0, (g) => { g.add(sheet(7, 16, (u, v) => { const w = 1.75 * (1 - 0.72 * v ** 1.3) * smooth(-0.35, 0.10, v) * (0.02 + smooth(1.0, 0.72, v)), x = s * 7.0 * v, bow = 2.9 * v ** 1.7, k = 0.11 * Math.sin(v * 24) * smooth(1, 0.3, u) * smooth(0, 0.2, v); return [x, -1.5 * v + 0.55 * v * v + 0.20 * Math.sin(u * Math.PI), 0.75 - bow - w * (u - 0.35) + k]; }, { thick: 0.13 }).paint((x, _y, z) => { const v = Math.abs(x) / 7.0, edge = smooth(0.95, 0.35, (0.75 - 2.9 * v ** 1.7 + 0.5 - z)); const w = edge * 0.75 * smooth(0.1, 0.3, v); return [lerp(0.16, 0.92, w), lerp(0.25, 0.95, w), lerp(0.68, 1, w)]; }), SKIN as never, skin); }, (o, t) => { o.rotation.z = s * (0.10 + 0.24 * Math.sin(t * 0.62)); o.rotation.x = 0.16 * Math.cos(t * 0.62); });
  }
  // the fluke: two broad wings with a notch between them
  const tail = spine(0.975); b.node('fluke', tail, 0, (g) => { for (const s of [-1, 1]) g.add(sheet(7, 12, (u, v) => { const w = 2.5 * (1 - v) ** 0.72 * (0.55 + 0.45 * smooth(0, 0.25, v)) + 0.05; return [s * 4.5 * v, 0.55 * v * v + 0.14 * Math.sin(u * Math.PI) * (1 - v), 0.5 - 2.5 * v ** 1.35 - w * u + 0.55 * u * smooth(0.25, 0, v)]; }, { thick: 0.16 }).paint((x) => { const k = smooth(0.75, 1, Math.abs(x) / 4.5); return [lerp(0.13, 0.62, k), lerp(0.20, 0.76, k), lerp(0.60, 0.96, k)]; }), SKIN as never, skin); }, (o, t) => { o.rotation.x = 0.22 * Math.sin(t * 0.62 + 1.1); });
  b.add(sheet(5, 6, (u, v) => [0, 1.0 * v, 0.75 - 1.5 * v ** 1.4 - (1.5 - 1.25 * v) * u], { thick: 0.16 }), SKIN as never, { ...skin, at: on(0.655, Math.PI, -0.14), color: '#5168cc' });
  // snow on her back with a torn edge, and the ice that has begun to grow in it
  b.add(sheet(12, 18, (u, v) => { const t = lerp(0.20, 0.60, v), e = Math.sin(Math.PI * clamp01(v * 0.96 + 0.02)) ** 0.6, a = Math.PI + (u - 0.5) * (1.35 + 0.55 * noise2(v * 6 + (u < 0.5 ? 9 : 2), 4.2)) * e; return on(t, a, -0.10 + 0.34 * Math.sin(Math.PI * clamp01(u)) ** 0.45 * e); }, { thick: 0.04 }), 'snow', { color: '#f4f8ff', top: 'none' });
  for (const [t, a, h, lean] of [[0.34, 0.06, 2.5, 0.16], [0.375, -0.20, 1.6, -0.35], [0.305, -0.08, 1.3, -0.2], [0.365, 0.24, 1.2, 0.5]] as const) { const p = on(t, Math.PI + a, -0.1); b.add(cyl(h * 0.21, 0.03, h, 5), 'ice', { at: p, rot: [-0.25, t * 9, lean], color: '#c9f2ff', top: 'none' }); }
}
