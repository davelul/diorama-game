/**
 * The nest in the granary's loft. Something with claws wove it, out of whole branches, and what hatched there was not a hen. The opening, its dark and its eyes belong to the gate kit (gates.ts: own); here is everything one sees round them.
 * Frame: origin in the middle of the opening, +Z the way out.
 */
import { detail } from '@/core/detail';
import { Geo, ball, lathe, mixc, sheet, stone, tuft, tube, type Batch, type V3 } from '@/kit';
import type { GatePlan } from '@/kit/gates/plan';

const TAU = Math.PI * 2, BARK = '#4a3426', WARM = '#7a5a3c', PALE = '#96785a', MOSS = '#5f8f4a';

export function nest(b: Batch, p: GatePlan): void {
  const R = b.rng, rx = p.w / 2, ry = p.h / 2, Q = rx + 0.5, lo = -ry - 0.72, hi = ry + 0.72, cz = -Q + 0.22;
  /** radius of the body at height y: a fat bowl, drawn in at the top */
  const rad = (y: number): number => { const t = Math.max(-1, Math.min(1, (y + 0.12) / (y < -0.12 ? 0.12 - lo : hi + 0.12))); return Q * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.5), 0.5) * (y > 0 ? 1 - 0.10 * t : 1.04); };
  /** nothing may lie across the opening: what would, bends round its rim. With a side (over 1, under −1) a whole branch goes the same way round */
  const clear = (q: V3, k: number, side = 0): V3 => { if (side) { if (q[2] > cz + 0.15 && Math.abs(q[0]) < k * rx) { const y = ry * Math.sqrt(k * k - (q[0] / rx) ** 2); if (side * q[1] < y) { q[1] = side * y; q[2] = Math.max(q[2], cz + Math.sqrt(Math.max(0.05, Q * Q - q[0] * q[0])) * 0.92); } } return q; } if (q[2] > cz + 0.2) { const e = Math.hypot(q[0] / rx, q[1] / ry); if (e < k) { const s = k / Math.max(0.15, e); q[0] *= s; q[1] *= s; q[2] = Math.max(q[2], cz + Math.sqrt(Math.max(0.05, Q * Q - q[0] * q[0])) * 0.9); } } return q; };
  const on = (a: number, y: number, out: number): V3 => { const r = rad(y) + out; return [Math.sin(a) * r, y, cz + Math.cos(a) * r]; };
  b.at([p.x, p.y, p.z], p.heading, () => {
    // the dark mass behind the weave
    const g = new Geo(), nu = 30, nv = 16, id: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const q = clear(on((i / nu) * TAU, lo + (hi - lo) * (j / nv), -0.05), 1.0); id.push(g.v(q[0], q[1], q[2], 0, 1, 0, q[0], q[1], q[2], 0, 1, 0, 2)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = id[j * nu + i], B = id[j * nu + ((i + 1) % nu)], C = id[(j + 1) * nu + ((i + 1) % nu)], D = id[(j + 1) * nu + i], m = on(((i + 0.5) / nu) * TAU, lo + (hi - lo) * ((j + 0.5) / nv), 0); if (m[2] > cz + 0.4 && Math.hypot(m[0] / rx, m[1] / ry) < 0.9) continue; g.tri(A, B, C); g.tri(A, C, D); }
    b.add(g.smooth(60), 'bark', { color: '#33241c', top: 'none' });
    // the weave: four loose layers. Every branch goes part of the way round, a little up or down, and its ends stand out
    const branch = (a0: number, span: number, y0: number, rise: number, out: number, r: number, col: string, far = 0): void => {
      const n = Math.max(5, Math.round(span * 5)), P: V3[] = [], over = y0 > -0.05 ? 1 : -1; for (let i = 0; i <= n; i++) { const t = i / n, e = 2 * t - 1, y = y0 + rise * (t - 0.5) + 0.05 * Math.sin(t * 9 + a0 * 3), flare = Math.pow(Math.abs(e), 5) * (e > 0 ? far : far * 0.7); P.push(clear(on(a0 + span * t, y, out + flare), 1.16 + out * 0.9, over)); }
      b.add(tube(P, (t) => r * (0.55 + 0.6 * Math.sin(Math.PI * (0.12 + 0.76 * t))), { around: low ? 4 : 5, seg: low ? n : n + 2 }), 'bark', { color: col, top: 'moss', topAmount: y0 > 0.2 ? 0.6 : 0.2, jitter: 0.1 });
    };
    const low = detail.name === 'low'; for (let L = low ? 1 : 0; L < 4; L++) { const m = (low ? [0, 12, 9, 6] : [17, 16, 13, 9])[L]; for (let i = 0; i < m; i++) { const y = lo + 0.1 + (hi - lo - 0.22) * ((i + R.range(0.1, 0.9)) / m), span = R.range(1.3, 2.9) * (L === 3 ? 0.75 : 1); branch(R.range(0, TAU), span, y, R.range(-0.75, 0.75) * (L ? 1 : 0.5), 0.02 + L * 0.085 + R.range(0, 0.05), R.range(0.045, 0.075) + (L === 2 ? 0.02 : 0), mixc(BARK, L === 3 ? PALE : WARM, R.range(0, 1)), L ? R.range(0.15, 0.55) : 0.1); } }
    // the rim: three thick ones twisted round the opening
    for (let k = 0; k < 3; k++) { const ph = k * 2.1, P: V3[] = Array.from({ length: 21 }, (_, i): V3 => { const a = (i / 20) * (TAU * 0.96) + ph, e = 1.13 + 0.06 * Math.sin(a * 3 + k * 2), z = cz + Math.sqrt(Math.max(0.1, Q * Q - (rx * e * Math.cos(a)) ** 2)) * (0.99 + 0.03 * k) + 0.07 * Math.sin(a * 4 + k * 2.1) + 0.06; return [Math.cos(a) * rx * (e + 0.07 * k), Math.sin(a) * ry * (e + 0.07 * k), z - 0.25 * Math.abs(Math.sin(a)) ** 3]; }); b.add(tube(P, (t) => 0.095 - 0.045 * Math.abs(2 * t - 1) ** 3, { around: 6, seg: 26 }), 'bark', { color: [WARM, BARK, '#67492f'][k], top: 'moss', topAmount: 0.45 }); }
    // stray ends, thin, in all directions; longer ones that hold it to the house
    for (let i = 0; i < (detail.name === 'low' ? 14 : 36); i++) { const a = R.range(0, TAU), y = R.range(lo + 0.2, hi - 0.1), q = on(a, y, 0.1); if (Math.hypot(q[0] / rx, q[1] / ry) < 1.7 && q[2] > cz) continue; const l = R.range(0.4, 0.85), up = R.range(-0.35, 0.5); b.add(tube([q, [q[0] + Math.sin(a) * l * 0.5, q[1] + up * l * 0.4, q[2] + Math.cos(a) * l * 0.5], [q[0] + Math.sin(a + 0.3) * l, q[1] + up * l, q[2] + Math.cos(a + 0.3) * l]], (t) => 0.036 * (1 - 0.75 * t), { around: 4 }), 'bark', { color: R.pick([BARK, WARM, PALE]) }); }
    for (const [x, y, x1, y1] of [[0.9, 0.9, 1.5, 0.75], [-0.95, 0.75, -1.6, 0.35], [1.0, -0.7, 1.55, -0.95], [-1.0, -0.75, -1.5, -0.9], [0.1, -1.25, 0.3, -1.35]]) b.add(tube([[x * 0.8, y, cz + 0.55], [x * 1.1, y * 1.02, cz - 0.2], [x1, y1, cz - 0.9], [x1 * 1.05, y1 + 0.05, cz - 1.8]], (t) => 0.13 - 0.05 * t, { around: 6 }), 'bark', { color: R.pick([BARK, WARM]), top: 'moss', topAmount: 0.6 });
    // a cap of moss that has crept down between the branches, with grass and a small fern
    for (const [a, d, s] of [[0.4, 0.25, 0.95], [2.3, 0.5, 0.8], [4.2, 0.45, 0.85], [-0.5, 0.62, 0.55], [1.2, 0.7, 0.5]]) b.add(stone(s * 1.25, s * 0.42, s * 1.05, { rng: R, round: 0.8, rough: 0.14, detail: 3, cuts: 2 }), 'moss', { at: [Math.sin(a) * d * 0.9, hi - 0.16 - d * 0.30, cz + Math.cos(a) * d * 0.9], rot: [Math.cos(a) * d * 0.6, R.next() * 3, -Math.sin(a) * d * 0.6], color: mixc(MOSS, '#466f3c', R.next()), top: 'none' });
    for (let i = 0, n = detail.name === 'low' ? 12 : 26; i < n; i++) { const a = i * 2.39996, d = 0.9 * Math.sqrt((i + 0.5) / n); tuft(b, [Math.sin(a) * d, hi + 0.06 - d * d * 0.55, cz + Math.cos(a) * d], { h: R.range(0.16, 0.34), color: R.pick([MOSS, '#7ba257', '#466f3c']), blades: 4 }); }
    // what its mother lost: three feathers as long as an arm
    const feather = (at: V3, rot: V3, l: number, col: string, tip: string): void => { b.at(at, rot, () => { for (const [w, c, z, q] of [[0.21, col, 0, 1], [0.10, tip, 0.014, 0.93]] as const) b.add(sheet(4, 16, (u, v) => { const e = Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.93)), 0.6) * (1 - 0.25 * v), x = (u * 2 - 1) * w * e * (1 - 0.16 * Math.max(0, Math.sin(v * 26 + (u > 0.5 ? 1 : 0))) * Math.abs(u * 2 - 1)); return [x + 0.10 * l * v * v, v * l * q, 0.10 * l * v * v + Math.abs(x) * 0.35 + z]; }, { thick: 0.008 }), 'silk', { color: c, jitter: 0.03 }); b.add(tube([[0, -0.12, 0], [0.025 * l, l * 0.5, 0.03 * l], [0.10 * l, l * 0.99, 0.10 * l]], (t) => 0.018 * (1 - 0.8 * t), { around: 4 }), 'bone', { color: '#f0e6d4' }); }); };
    feather([-0.95, -0.35, 0.05], [0.5, -0.5, 1.05], 1.15, '#2f6f86', '#7fe0d0'); feather([0.72, 0.92, -0.25], [0.15, 0.3, -0.62], 1.25, '#3b3f7c', '#8f8fe0'); feather([0.95, -0.72, 0.0], [0.7, 0.6, -1.9], 0.95, '#2f6f86', '#7fe0d0');
    // broken shells caught in the lower rim
    const shell = (at: V3, rot: V3, r: number): void => { const ph = R.next() * 6; b.add(lathe([[0.01, -r], [r * 0.55, -r * 0.86], [r * 0.93, -r * 0.4], [r, r * 0.05], [r * 0.985, r * 0.18]], 12, { bevel: 0, crease: 170, shape: (a, t) => (t > 0.9 ? 1 - 0.03 * Math.sin(a * 5 + ph) : 1) }).warp((q) => { if (q[1] > 0) q[1] += r * 0.34 * (Math.sin(Math.atan2(q[2], q[0]) * 5 + ph) > 0 ? 1 : -0.5); }).smooth(50), 'enamel', { at, rot, color: '#e9e2cf' }); b.add(ball(r * 0.94, 10, 0.9), 'matte', { at, rot, scale: [1, 0.5, 1], color: '#b9a892' }); for (let i = 0; i < 4; i++) { const a = ph + i * 1.5; b.add(ball(r * 0.10, 5, 0.4), 'matte', { at: [at[0] + Math.sin(a) * r * 0.84, at[1] - r * 0.28, at[2] + Math.cos(a) * r * 0.84], color: '#7fa79a' }); } };
    shell([-0.42, -ry - 0.27, 0.36], [0.5, 0.2, 0.5], 0.21); shell([0.3, -ry - 0.36, 0.38], [0.9, 1.4, -0.3], 0.17); shell([0.66, -ry - 0.1, 0.22], [0.3, 2.4, -0.9], 0.13);
  });
}
