/**
 * The first way in: a rift. Two slabs lean on one another over a crack in the air; it is violet inside, it goes on up where there is nothing left to crack, and splinters of sky hang round it.
 * Frame: origin on the threshold, +z = the way out, like every gate of kit/gates. Only the dark inside, the eyes and the sign come from there (`own` in gates.ts). Could become a style of the kit as it stands: it asks for w, h and the depth of the passage.
 */
import { extrude, hexa, type Batch, type V2, type V3 } from '@/kit';
import { FROST, gem } from './craft';
import type { GatePlan } from '@/kit/gates';

/** edge of the crack: left foot, over the tip, right foot. Shares of half the width and of the height of the opening */
const EDGE: V2[] = [[-1, 0], [-0.86, 0.24], [-0.97, 0.44], [-0.70, 0.66], [-0.74, 0.86], [-0.42, 1.10], [-0.37, 1.32], [-0.04, 1.58], [0.17, 2.00], [0.26, 1.66], [0.20, 1.42], [0.50, 1.20], [0.44, 0.98], [0.74, 0.76], [0.70, 0.56], [0.95, 0.34], [0.88, 0.14], [1, 0]];
export const riftHole = (w: number, h: number): V2[] => EDGE.map(([x, y]) => [x * w * 0.5, y * h]);
/** the passage behind it is only as high as what walks through it; the crack above that is painted shut */
export const riftTube = (w: number, h: number): V2[] => [...EDGE.filter(([, y]) => y < 1.05).map(([x, y]): V2 => [x * w * 0.5, y * h])];
/** a convex stone from four corners of its front and how far back it goes; the back is narrower and lower */
const slab = (f: V2[], z0: number, z1: number, k = 0.86): V3[] => [...f.map(([x, y]): V3 => [x, y, z0 - 0.05 * y]), ...f.map(([x, y]): V3 => [x * (y > 1 ? k + 0.06 : 1), y > 0 ? y * k : y, z1])];

export function rift(B: Batch, p: GatePlan): void {
  const R = B.rng, { w, h } = p, a = w / 2, hole = riftHole(w, h), stone = '#b9a6cc', dark = '#9484b8', VIO = '#8a63ff';
  B.at([p.x, p.y, p.z], p.heading, () => {
    // the two that lean: the left one rests its head on the right one, and behind each a shorter one holds its heel
    const rock = (c: V3[], color: string, top = 0.55): void => { B.add(hexa(c, { bevel: 0.14 }), 'rock', { color, top: 'snow', topAmount: top, jitter: 0.04 }); };
    rock(slab([[-a - 1.25, -0.9], [-a - 0.12, -0.9], [-0.34, h * 1.28], [-a * 0.72, h * 1.42]], 0.28, -1.5), stone);
    rock(slab([[a + 0.10, -0.9], [a + 1.45, -0.9], [a * 0.80, h * 1.62], [0.30, h * 1.50]], 0.10, -1.65), '#c6b2cc');
    /* the rim of the island runs close behind the left one: it stops short of it and goes deep */ rock(slab([[-a - 0.8, -1.6], [-a - 0.05, -1.6], [-0.1, h * 1.12], [-a * 0.85, h * 1.08]], -1.35, -3.05, 0.8), dark); rock(slab([[a + 0.05, -0.9], [a + 1.3, -0.9], [a * 0.9, h * 1.16], [-0.15, h * 1.20]], -1.5, -3.6, 0.8), dark);
    // one more lies over the heels of both and shuts the roof
    rock([[-a * 1.02, h * 0.98, -0.95], [a * 1.06, h * 1.02, -0.95], [a * 0.62, h * 1.52, -1.1], [-a * 0.62, h * 1.40, -1.1], [-a * 0.95, h * 0.90, -3.5], [a * 0.98, h * 0.92, -3.5], [a * 0.50, h * 1.24, -3.3], [-a * 0.58, h * 1.18, -3.3]], stone, 0.7);
    B.add(extrude(hole.filter(([, y]) => y > h * 0.9), 0.06, { bevel: 0 }), ['glow.always', { emissive: 0.55 }], { at: [0, 0, 0.16], color: '#4a22b0', jitter: 0 });
    for (const [x, z, s, q] of [[-a - 1.35, 0.55, 0.62, 0.3], [-a - 0.75, 0.95, 0.34, 1.1], [a + 1.45, 0.5, 0.52, 0.7], [a + 1.0, 0.85, 0.28, 2.1]] as const) B.at([x, 0, z], q, () => rock([[-s, -0.5, s * 0.7], [s, -0.5, s * 0.7], [s * 0.6, s * 1.3, s * 0.4], [-s * 0.5, s * 1.0, s * 0.5], [-s * 0.9, -0.5, -s * 0.7], [s * 0.9, -0.5, -s * 0.7], [s * 0.5, s * 1.1, -s * 0.5], [-s * 0.6, s * 0.9, -s * 0.4]], s > 0.5 ? stone : dark, 0.7));
    // the edge of the crack: a broad violet lip, a thin one inside it that is nearly white, and side cracks that run out into the air
    const lit = (e: number): string => ['glow', { emissive: e, night: 0.5 }] as unknown as string, n = hole.length;
    const band = (z: number, out: number, color: string, e: number): void => { for (let i = 0; i < n - 1; i++) { const s = hole[i], t = hole[i + 1], m = (q: V2, k: number): V2 => { const cx = 0.06 * w * Math.min(1, q[1] / h), dx = q[0] - cx, l = Math.hypot(dx, 0.45); return [q[0] + (dx / l) * k, q[1] + (q[1] > h * 1.7 ? k * 2.2 : 0.25 * k)]; }, w0 = out * (0.65 + 0.5 * ((i * 7) % 5) / 4), w1 = out * (0.65 + 0.5 * (((i + 1) * 7) % 5) / 4); B.add(extrude([s, t, m(t, w1), m(s, w0)], 0.05, { bevel: 0 }), lit(e), { at: [0, 0, z], color, jitter: 0 }); } };
    band(0.36, 0.22, '#6b3fe0', 0.9); band(0.42, 0.075, '#d9c4ff', 1.5);
    const bolt = (pts: V2[], r: number, z = 0.44): void => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0), u = r * (1 - i / pts.length), v = r * (1 - (i + 1) / pts.length) * 0.9, nx = -(y1 - y0) / l, ny = (x1 - x0) / l; B.add(extrude([[x0 + nx * u, y0 + ny * u], [x0 - nx * u, y0 - ny * u], [x1 - nx * v, y1 - ny * v], [x1 + nx * v, y1 + ny * v]], 0.04, { bevel: 0 }), lit(1.35), { at: [0, 0, z], color: '#b79bff', jitter: 0 }); } };
    const T = hole[8]; bolt([T, [T[0] + 0.24, T[1] + 0.42], [T[0] + 0.02, T[1] + 0.72], [T[0] + 0.20, T[1] + 1.15]], 0.075); bolt([hole[5], [hole[5][0] - 0.45, hole[5][1] + 0.16], [hole[5][0] - 0.62, hole[5][1] + 0.52], [hole[5][0] - 1.10, hole[5][1] + 0.66]], 0.07); bolt([hole[11], [hole[11][0] + 0.40, hole[11][1] + 0.22], [hole[11][0] + 0.85, hole[11][1] + 0.16]], 0.065); bolt([hole[13], [hole[13][0] + 0.52, hole[13][1] + 0.08], [hole[13][0] + 0.78, hole[13][1] + 0.38]], 0.055);
    // frost has come out of it and grown along the feet
    for (const [x, z, s] of [[-a - 0.35, 0.62, 0.85], [-a - 0.62, 0.50, 0.55], [a + 0.42, 0.52, 1.0], [a + 0.72, 0.62, 0.6], [a + 0.24, 0.66, 0.45]] as const) gem(B, [x, 0.12, z], 0.15 * s, 0.72 * s, 0.3, FROST, ['glow', { emissive: 0.85, night: 0.4 }], [0.15, 0, x > 0 ? -0.28 : 0.28]);
    // seen from the dragon ship it is not a pile of bare stone either: it has cracked right through, and the frost stands round its heels
    bolt([[-a * 0.42, h * 0.84], [-a * 0.70, h * 0.60], [-a * 0.56, h * 0.42], [-a * 0.90, h * 0.10]], 0.10, -3.11); bolt([[-a * 0.70, h * 0.60], [-a * 0.38, h * 0.67]], 0.06, -3.12); bolt([[a * 0.34, h * 0.84], [a * 0.63, h * 0.64], [a * 0.54, h * 0.46], [a * 1.0, h * 0.22], [a * 0.9, h * 0.06]], 0.10, -3.66); bolt([[a * 0.54, h * 0.46], [a * 0.92, h * 0.52]], 0.06, -3.67);
    for (const [x, z, s, l] of [[-a - 1.1, -1.9, 1.25, 0.3], [-a - 1.5, -1.3, 0.7, 0.45], [-a - 1.6, -0.6, 0.8, 0.35], [a + 1.35, -3.0, 1.05, -0.3], [a + 0.8, -3.95, 0.6, -0.1]] as const) gem(B, [x, 0, z], 0.17 * s, 0.85 * s, 0.3, FROST, ['glow', { emissive: 0.85, night: 0.4 }], [-0.15, 0, l]);
    // splinters of sky: what the air was made of here. They turn together, slowly, and never come nearer
    B.node('splinters', [T[0], h * 1.55, 0.35], 0, (k) => { for (const [x, y, z, s, r] of [[-1.55, 0.35, 0.15, 0.50, 0.4], [1.50, 0.75, 0.0, 0.62, -0.5], [0.72, 1.62, -0.1, 0.42, 0.9], [-0.66, 1.42, 0.1, 0.36, -0.2], [2.05, -0.25, 0.25, 0.34, 1.3]] as const) { const P: V2[] = [[-0.34, -0.5], [0.22, -0.78], [0.46, 0.10], [0.06, 0.86], [-0.30, 0.34]].map(([u, v]): V2 => [u * s, v * s]); k.at([x, y, z], [0.12, 0.3 * r, r], () => { k.add(extrude(P, 0.07, { bevel: 0.02 }), lit(0.85), { color: '#9fd2ff', jitter: 0 }); k.add(extrude(P.map(([u, v]): V2 => [u * 1.16, v * 1.14]), 0.03, { bevel: 0 }), lit(0.9), { at: [0, 0, -0.03], color: VIO, jitter: 0 }); }); } }, (o, t) => { o.position.y = h * 1.55 + 0.10 * Math.sin(t * 0.9); o.rotation.y = 0.10 * Math.sin(t * 0.43); o.rotation.z = 0.035 * Math.sin(t * 0.61 + 1); });
    B.light([0, h * 0.55, 1.1], { color: '#9a74ff', intensity: 16, radius: 7.5, night: 0.6, flicker: 0.12, priority: 1.6 }); void R;
  });
}
