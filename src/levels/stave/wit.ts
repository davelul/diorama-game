/** A small thing for people who lean in: the owl in the hollow. */
import { Batch, ball, beam, box, cyl, extrude, lathe, log, ring, stone, tube, type V2, type V3 } from '@/kit';
import { GIANTS, ground } from './land';
import { HONEY, TAR, TAR_WARM, dragon } from './carving';

/** A knot-hole four metres up with a tenant who has seen the church built and is not impressed. */
export function owl(b: Batch): void {
  const g = GIANTS[1], y = ground(g.x, g.z) + 4.35, yaw = 0.5, R = b.rng, d = 0.74 * (g.r / 1.05); b.at([g.x, y, g.z], yaw, () => {
    b.add(cyl(0.36, 0.36, 0.12, 18).rot(Math.PI / 2, 0, 0), 'coal', { at: [0, 0, d], scale: [0.95, 1.2, 1] }); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, k = R.range(0.9, 1.1); b.add(stone(0.24 * k, 0.17, 0.2, { rng: R, round: 0.8, detail: 2 }), 'bark.dark', { at: [Math.cos(a) * 0.38, Math.sin(a) * 0.47, d + 0.07], rot: [0, 0, a + Math.PI / 2], color: '#7d6d5e', top: 'moss', topAmount: 0.55 }); }
    b.add(lathe([[0, -0.36], [0.15, -0.34], [0.2, -0.18], [0.19, 0.0], [0.14, 0.12], [0, 0.14]], 14), 'felt', { at: [0, -0.02, d + 0.12], color: '#8a6a48' }); for (let i = 0; i < 9; i++) b.add(ball(0.022, 5), 'felt', { at: [((i % 3) - 1) * 0.07, -0.12 - Math.floor(i / 3) * 0.06, d + 0.31 - Math.abs((i % 3) - 1) * 0.03], color: '#4d3826' });
    b.node('owl', [0, 0.14, d + 0.13], 0, (n) => { n.add(ball(0.19, 14, 0.86), 'felt', { color: '#94724e' }); for (const s of [-1, 1]) { n.add(ball(0.105, 12), 'felt', { at: [s * 0.078, 0.0, 0.115], scale: [1, 1.05, 0.5], color: '#d9c39c' }); n.add(ball(0.05, 12), ['glow', { emissive: 2.2, night: 0.88 }], { at: [s * 0.075, 0.005, 0.158], scale: [1, 1, 0.55], color: '#ffb52e' }); n.add(ball(0.023, 8), 'coal', { at: [s * 0.075, 0.005, 0.184], scale: [1, 1, 0.5] }); n.add(tube([[s * 0.1, 0.11, 0.03], [s * 0.14, 0.24, 0.02]], (t) => 0.035 * (1 - t) + 0.003, { around: 5, smooth: false }), 'felt', { color: '#6d5136' }); } n.add(tube([[0, 0.0, 0.17], [0, -0.05, 0.19], [0, -0.08, 0.17]], (t) => 0.022 * (1 - t * 0.8), { around: 5 }), 'bone', { color: '#c9a24a' });
      n.node('lids', [0, 0.05, 0], 0, (l) => { for (const s of [-1, 1]) l.add(ball(0.056, 10), 'felt', { at: [s * 0.075, -0.045, 0.158], scale: [1.05, 1.05, 0.62], color: '#b0905f' }); }, (o, t) => { const c = t % 7.3; o.scale.y = c < 0.16 || (c > 0.4 && c < 0.52) ? 1 : 0.02; }); }, (o, t) => { const k = Math.floor(t / 3.1), f = Math.min(1, (t / 3.1 - k) * 5), q = (i: number): number => Math.sin(i * 12.9) * 0.95; const e = f * f * (3 - 2 * f), z = (i: number): number => 0.12 * Math.sin(i * 5.1); o.rotation.y = q(k) + (q(k + 1) - q(k)) * e; o.rotation.z = z(k) + (z(k + 1) - z(k)) * e; });
  });
}

export type { V2, V3 };
