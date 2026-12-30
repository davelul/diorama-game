/** Small things for people who lean in: the owl in the hollow, the roof fund, and housing for smaller congregations. */
import { Batch, ball, beam, box, cyl, extrude, lathe, log, ring, stone, tube, type V2, type V3 } from '@/kit';
import { GIANTS, ground } from './land';
import { HONEY, TAR, TAR_WARM, dragon } from './carving';

/** A knot-hole four metres up (at 1:1 forty) with a tenant who has seen the church built and is not impressed. */
export function owl(b: Batch): void {
  const g = GIANTS[1], y = ground(g.x, g.z) + 4.35, yaw = 0.5, R = b.rng, d = 0.74 * (g.r / 1.05); b.at([g.x, y, g.z], yaw, () => {
    b.add(cyl(0.36, 0.36, 0.12, 18).rot(Math.PI / 2, 0, 0), 'coal', { at: [0, 0, d], scale: [0.95, 1.2, 1] }); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, k = R.range(0.9, 1.1); b.add(stone(0.24 * k, 0.17, 0.2, { rng: R, round: 0.8, detail: 2 }), 'bark.dark', { at: [Math.cos(a) * 0.38, Math.sin(a) * 0.47, d + 0.07], rot: [0, 0, a + Math.PI / 2], color: '#7d6d5e', top: 'moss', topAmount: 0.55 }); }
    b.add(lathe([[0, -0.36], [0.15, -0.34], [0.2, -0.18], [0.19, 0.0], [0.14, 0.12], [0, 0.14]], 14), 'felt', { at: [0, -0.02, d + 0.12], color: '#8a6a48' }); for (let i = 0; i < 9; i++) b.add(ball(0.022, 5), 'felt', { at: [((i % 3) - 1) * 0.07, -0.12 - Math.floor(i / 3) * 0.06, d + 0.31 - Math.abs((i % 3) - 1) * 0.03], color: '#4d3826' });
    b.node('owl', [0, 0.14, d + 0.13], 0, (n) => { n.add(ball(0.19, 14, 0.86), 'felt', { color: '#94724e' }); for (const s of [-1, 1]) { n.add(ball(0.105, 12), 'felt', { at: [s * 0.078, 0.0, 0.115], scale: [1, 1.05, 0.5], color: '#d9c39c' }); n.add(ball(0.05, 12), ['glow', { emissive: 2.2, night: 0.88 }], { at: [s * 0.075, 0.005, 0.158], scale: [1, 1, 0.55], color: '#ffb52e' }); n.add(ball(0.023, 8), 'coal', { at: [s * 0.075, 0.005, 0.184], scale: [1, 1, 0.5] }); n.add(tube([[s * 0.1, 0.11, 0.03], [s * 0.14, 0.24, 0.02]], (t) => 0.035 * (1 - t) + 0.003, { around: 5, smooth: false }), 'felt', { color: '#6d5136' }); } n.add(tube([[0, 0.0, 0.17], [0, -0.05, 0.19], [0, -0.08, 0.17]], (t) => 0.022 * (1 - t * 0.8), { around: 5 }), 'bone', { color: '#c9a24a' });
      n.node('lids', [0, 0.05, 0], 0, (l) => { for (const s of [-1, 1]) l.add(ball(0.056, 10), 'felt', { at: [s * 0.075, -0.045, 0.158], scale: [1.05, 1.05, 0.62], color: '#b0905f' }); }, (o, t) => { const c = t % 7.3; o.scale.y = c < 0.16 || (c > 0.4 && c < 0.52) ? 1 : 0.02; }); }, (o, t) => { const k = Math.floor(t / 3.1), f = Math.min(1, (t / 3.1 - k) * 5), q = (i: number): number => Math.sin(i * 12.9) * 0.95; o.rotation.y = q(k) + (q(k + 1) - q(k)) * f * f * (3 - 2 * f); o.rotation.z = 0.12 * Math.sin(k * 5.1); });
  });
}

/** "Roof fund": a thermometer on a board. The red has reached a point some way below the first mark. */
export function fund(b: Batch): void {
  const x = -8.2, z = -7.0; b.at([x, ground(x, z), z], 0.12, () => { for (const s of [-1, 1]) b.add(log(1.75, 0.065, 0.055, { rng: b.rng }), 'log.old', { at: [s * 0.5, 0.78, 0], rot: [0, 0, Math.PI / 2] }); b.add(box(0.92, 1.12, 0.07, { bevel: 0.02 }), 'wood.paint.new', { at: [0, 1.12, 0.05], color: '#ece4d0' }); for (const s of [-1, 1]) b.add(beam([s * 0.62, 1.68, 0.04], [0, 2.06, 0.04], 0.14, 0.07), 'wood.tar', { color: TAR_WARM });
    b.add(extrude([[-0.075, 0], [0.075, 0], [0.075, 0.72], [0.04, 0.78], [-0.04, 0.78], [-0.075, 0.72]], 0.02, { bevel: 0.006 }), 'enamel', { at: [-0.16, 0.76, 0.095], color: '#ffffff' }); b.add(ball(0.1, 12), 'enamel', { at: [-0.16, 0.74, 0.09], scale: [1, 1, 0.35], color: '#c02a1e' }); b.add(box(0.06, 0.14, 0.02), 'enamel', { at: [-0.16, 0.85, 0.108], color: '#c02a1e' }); for (let i = 0; i < 6; i++) b.add(box(i % 5 === 0 ? 0.13 : 0.08, 0.014, 0.012), 'coal', { at: [0.0, 0.92 + i * 0.105, 0.092] });
    // tiny painted church with a tiny gap in its roof
    b.add(extrude([[-0.12, 0], [0.12, 0], [0.12, 0.12], [0.06, 0.2], [0.06, 0.26], [0, 0.4], [-0.06, 0.26], [-0.06, 0.2], [-0.12, 0.12]], 0.012, { bevel: 0.003 }), 'wood.tar', { at: [0.22, 1.2, 0.092], color: TAR }); for (let i = 0; i < 3; i++) b.add(box(0.26 - i * 0.05, 0.018, 0.01), 'coal', { at: [0.2, 1.08 - i * 0.07, 0.092] });
    b.add(box(0.26, 0.22, 0.2, { bevel: 0.02 }), 'iron', { at: [0.62, 0.86, 0.1], color: '#51606a' }); b.add(box(0.14, 0.02, 0.02), 'coal', { at: [0.62, 0.95, 0.205] }); });
}

/** Birdhouse, scale 1:87 of a church in 1:87. Services daily at four in the morning. */
export function birdhouse(b: Batch): void {
  const x = -11.4, z = 8.4; b.at([x, ground(x, z), z], -0.35, () => { b.add(log(1.95, 0.075, 0.06, { rng: b.rng }), 'log.old', { at: [0, 0.92, 0], rot: [0, 0, Math.PI / 2 + 0.03] }); b.at([0.03, 1.86, 0], 0, () => {
    b.add(box(0.74, 0.05, 0.86, { bevel: 0.012 }), 'wood.old', {}); const C = '#6d4a30'; b.add(box(0.5, 0.26, 0.6), 'wood.tar', { at: [0, 0.15, 0], color: C }); const roof = (w: number, d: number, y: number, rise: number): void => { for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3; b.add(box(w / 3 / Math.cos(Math.atan2(rise, w / 2)) * 0.62, 0.03, d, { bevel: 0.006 }), 'shingle.tar', { at: [s * (w / 2) * (1 - t), y + rise * t + 0.012, 0], rot: [0, 0, -s * Math.atan2(rise, w / 2)], color: k % 2 ? '#7a6048' : '#5d4736' }); } };
    roof(0.76, 0.8, 0.27, 0.2); b.add(box(0.28, 0.2, 0.4), 'wood.tar', { at: [0, 0.48, 0], color: C }); roof(0.5, 0.6, 0.56, 0.36); b.add(box(0.12, 0.2, 0.12), 'wood.tar', { at: [0, 0.95, 0], color: C }); b.add(lathe([[0.12, 0], [0.05, 0.14], [0, 0.42]], 4, { bevel: 0 }), 'shingle.tar', { at: [0, 1.02, 0], rot: Math.PI / 4, color: '#5d4736' }); for (const [yy, zz, s] of [[0.93, 0.3, 0.13], [0.93, -0.3, 0.13]]) dragon(b, { at: [0, yy, zz], rot: zz > 0 ? -Math.PI / 2 : Math.PI / 2, s, lod: 1 });
    b.add(cyl(0.062, 0.062, 0.02, 14).rot(Math.PI / 2, 0, 0), 'coal', { at: [0, 0.18, 0.302] }); b.add(ring(0.066, 0.01, 14, 5).rot(Math.PI / 2, 0, 0), 'wood.tar', { at: [0, 0.18, 0.31], color: HONEY }); b.add(cyl(0.012, 0.012, 0.12, 5).rot(Math.PI / 2, 0, 0), 'wood', { at: [0, 0.07, 0.3] });
    // great tit, about to say something
    b.node('tit', [0, 0.085, 0.4], 0, (n) => { n.add(ball(0.05, 10, 0.95), 'felt', { at: [0, 0.05, 0], scale: [0.9, 1, 1.15], color: '#d8bd3a' }); n.add(ball(0.038, 9), 'felt', { at: [0, 0.112, 0.03], color: '#1b2028' }); for (const s of [-1, 1]) n.add(ball(0.018, 6), 'felt', { at: [s * 0.024, 0.104, 0.046], color: '#f2efe6' }); n.add(tube([[0, 0.11, 0.06], [0, 0.106, 0.09]], (t) => 0.008 * (1 - t) + 0.001, { around: 4, smooth: false }), 'coal'); n.add(box(0.034, 0.012, 0.11), 'felt', { at: [0, 0.05, -0.09], rot: [0.3, 0, 0], color: '#5a7486' }); }, (o, t) => { const h = t % 4.7; o.rotation.y = 0.8 * Math.sin(Math.floor(t * 1.4) * 2.7); o.position.y = 0.085 + (h < 0.24 ? Math.sin((h / 0.24) * Math.PI) * 0.05 : 0); });
  }); });
}
export type { V2, V3 };
