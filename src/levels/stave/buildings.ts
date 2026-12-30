/** Everything else that has been built, stacked, carved or dragged into the clearing. World frame unless noted; `ground` tells feet where to stand. */
import { Batch, ball, beam, box, chain, coil, cyl, extrude, gableRoof, lathe, log, ring, rope, rowboat, sheet, stone, sweep, rrect, tube, tuft, walk, type V2, type V3 } from '@/kit';
import { lerp, noise2, smooth } from '@/core/math';
import { BELFRY, BOULDERS, BRIDGE, GATE, ROPE, RUNE, STABBUR, TROLL, WALLS, churchPt, ground, plots, roads } from './land';
import { HONEY, TAR, TAR_DARK, TAR_WARM, archHole, column, crest, dragon, interlace } from './carving';
import { bell, cross, gable, lantern, plane, post, staves } from './church';

const G = (x: number, z: number, y = 0): V3 => [x, ground(x, z) + y, z];
const MOSS = { top: 'moss' as const };

/** Støpul: the big bell lives in its own house, because the church was already full of dragons. Skirted, tarred, open at the top. */
export function belfry(b: Batch): void {
  const y0 = ground(BELFRY.x, BELFRY.z); b.at([BELFRY.x, y0, BELFRY.z], BELFRY.rot, () => {
    const R = b.rng, w = 1.55, h1 = 2.5, w2 = 1.2;
    for (let i = 0; i < 4; i++) b.at([0, 0, 0], (i * Math.PI) / 2, () => {
      for (let k = 0; k < 4; k++) b.add(stone(0.86, 0.6, 0.6, { rng: R, round: 0.65, detail: 2 }), 'granite', { at: [(k - 1.5) * 0.82, 0.08, w + 0.02], ...MOSS, topAmount: 0.6 });
      staves(b, [-w, w - 0.02], [w, w - 0.02], 0.3, h1, { w: 0.27 }); for (const y of [0.42, 1.4, h1 - 0.05]) b.add(box(w * 2 + 0.16, 0.14, 0.15, { bevel: 0.03, rng: R, wobble: 0.01 }), 'wood.tar', { at: [0, y, w + 0.04], color: TAR_WARM, wear: 0.1 });
      if (i % 2) for (const s of [1, -1]) b.add(beam([s * (w - 0.1), 0.45, w + 0.06], [-s * (w - 0.1), 1.36, w + 0.06], 0.06, 0.13), 'wood.tar', { color: HONEY, wear: 0.1 });
      // shingled skirt, then the open chamber
      plane(b, { a: [-w - 0.5, h1 - 0.08, w + 0.5], b: [w + 0.5, h1 - 0.08, w + 0.5] }, { a: [-w2, h1 + 1.0, w2], b: [w2, h1 + 1.0, w2] }, { moss: 0.6, tw: 0.3, tl: 0.28 });
      const y = h1 + 0.95, H = 1.75; b.add(box(w2 * 2 + 0.2, 0.16, 0.18, { bevel: 0.03 }), 'wood.tar', { at: [0, y, w2], color: HONEY, wear: 0.1 }); staves(b, [-w2, w2], [w2, w2], y, y + 0.5, { w: 0.2 }); b.add(box(w2 * 2 + 0.16, 0.1, 0.2), 'wood.tar', { at: [0, y + 0.52, w2], color: TAR_WARM });
      const U = (w2 * 2) / 3; b.add(extrude([[-w2, 0.6], [w2, 0.6], [w2, H], [-w2, H]], 0.1, { bevel: 0.025, holes: [-1, 0, 1].map((k) => archHole(k * U, 0.68, U * 0.74, H - 0.82)) }), 'wood.tar', { at: [0, y, w2 - 0.02], color: TAR_WARM, wear: 0.1 }); for (const k of [-0.5, 0.5]) column(b, H - 0.95, 0.055, { at: [k * U, y + 0.57, w2 + 0.04], seg: 8, color: HONEY });
      for (const s of [1, -1]) b.add(beam([s * (w2 + 0.02), h1 + 0.8, w2 + 0.02], [s * (w2 + 0.02), y + H + 0.1, w2 + 0.02], 0.2, 0.2, { rng: R }), 'wood.tar', { color: TAR_WARM });
      // pyramid roof, slightly bell-shaped, in two tiers
      const y2 = y + H; plane(b, { a: [-w2 - 0.52, y2 - 0.12, w2 + 0.52], b: [w2 + 0.52, y2 - 0.12, w2 + 0.52] }, { a: [-0.42, y2 + 1.45, 0.42], b: [0.42, y2 + 1.45, 0.42] }, { moss: 0.4, hollow: 0.2, tw: 0.28, tl: 0.27 });
      plane(b, { a: [-0.62, y2 + 1.38, 0.62], b: [0.62, y2 + 1.38, 0.62] }, { a: [-0.04, y2 + 3.3, 0.04], b: [0.04, y2 + 3.3, 0.04] }, { hollow: 0.1, tw: 0.22, tl: 0.23, rafters: 1 });
      const hip = (a: V3, c: V3, r: number): void => { b.add(tube([a, [lerp(a[0], c[0], 0.5), lerp(a[1], c[1], 0.5) - 0.12, lerp(a[2], c[2], 0.5)], c], (t) => r * (1 - 0.4 * t), { around: 6 }), 'wood.tar', { color: TAR_WARM }); }; hip([w + 0.5, h1 + 0.02, w + 0.5], [w2, h1 + 1.08, w2], 0.08); hip([w2 + 0.52, y2, w2 + 0.52], [0.42, y2 + 1.55, 0.42], 0.08); hip([0.62, y2 + 1.46, 0.62], [0.04, y2 + 3.36, 0.04], 0.06);
      dragon(b, { at: [w2 + 0.42, y2 + 0.04, w2 + 0.42], rot: -Math.PI / 4, s: 0.5, lod: 1 });
    });
    const top = h1 + 0.95 + 1.75; cross(b, [0, top + 3.25, 0], 1.0);
    b.add(box(w2 * 2.2, 0.16, 0.2), 'wood.tar', { at: [0, top - 0.06, 0], color: TAR_WARM });
    b.node('bell', [0, top - 0.14, 0], 0, (n) => bell(n, 0.62));
    lantern(b, [0, h1 - 0.62, w + 0.42], 1.05); b.add(beam([0, h1 - 0.18, w], [0, h1 - 0.18, w + 0.5], 0.07, 0.08), 'wood.tar', { color: TAR_WARM }); b.light([0, h1 - 0.7, w + 0.6], { color: '#ffae58', intensity: 9, radius: 6.5, flicker: 0.12, priority: 1.2 });
    // plank door with long iron straps
    for (let k = 0; k < 4; k++) b.add(box(0.23, 1.72, 0.07, { grain: 'y', bevel: 0.015 }), 'wood.tar', { at: [-0.36 + k * 0.24, 1.35, w + 0.1], color: HONEY, wear: 0.08 }); for (const y of [0.8, 1.85]) b.add(tube([[-0.5, y, w + 0.15], [0.2, y, w + 0.15], [0.36, y + 0.1, w + 0.15], [0.28, y + 0.18, w + 0.15]], 0.022, { around: 5 }), 'iron'); b.add(ring(0.08, 0.016), 'iron', { at: [0.28, 1.3, w + 0.17], rot: [Math.PI / 2, 0, 0] });
  });
  // the rope: out through the arch on an outrigger, down to where you can reach it
  const by = y0 + 5.0, gy = ground(ROPE.x, ROPE.z); b.add(beam([13.15, by - 0.1, -10.2], [12.6, by + 0.12, ROPE.z - 0.05], 0.13, 0.17), 'wood.tar', { color: HONEY, wear: 0.1 }); b.add(beam([13.02, y0 + 3.5, -8.25], [12.72, by - 0.02, -7.2], 0.09, 0.11), 'wood.tar', { color: TAR_WARM });
  b.at([ROPE.x, by - 0.12, ROPE.z], 0.2, () => { b.add(ring(0.13, 0.03, 12, 6).rot(0, 0, Math.PI / 2), 'iron'); b.add(cyl(0.12, 0.12, 0.05, 12), 'wood', { at: [-0.025, 0, 0], rot: [0, 0, Math.PI / 2] }); });
  b.add(rope([12.62, by, ROPE.z - 0.1], [13.3, y0 + 5.0, -9.4], 0.03, 0.12), 'rope');
  b.node('rope', [ROPE.x, by - 0.16, ROPE.z], 0, (n) => { const L = by - 0.16 - gy - 0.55; n.add(rope([0, 0, 0], [0.02, -L, 0], 0.034, 0, { seg: 4 }), 'rope'); n.add(lathe([[0, 0], [0.05, 0.02], [0.075, 0.1], [0.06, 0.32], [0.075, 0.5], [0.04, 0.58], [0, 0.58]].map(([r, y]): V2 => [r, y - L - 0.1]), 10), 'wood.paint', { color: '#a5281c', wear: 0.2 }); n.add(ball(0.07, 8), 'rope', { at: [0.02, -L - 0.16, 0] }); n.add(tube([[0.02, -L - 0.16, 0], [0.03, -L - 0.42, 0]], (t) => 0.02 + 0.03 * t, { around: 6, rope: true }), 'rope'); });
  // a worn stone to stand on
  b.add(stone(1.15, 0.24, 1.0, { rng: b.rng, round: 0.4, detail: 3 }), 'granite', { at: [ROPE.x, gy + 0.03, ROPE.z + 0.1], rot: 0.4, ...MOSS, topAmount: 0.15 });
}

/** Lychgate: both roads have to bow their heads here. Ridge spans the road so the roof hides as little of it as possible. */
export function lychgate(b: Batch): void {
  const y = ground(GATE.x, GATE.z); b.at([GATE.x, y, GATE.z], GATE.rot, () => {
    const hx = 2.15, h = 2.75, dz = 0.62; for (const s of [-1, 1]) for (const k of [-1, 1]) { const gy = -0.25; post(b, s * hx, k * dz, gy, h, 0.15, k > 0 ? HONEY : TAR_WARM); b.add(stone(0.62, 0.42, 0.56, { rng: b.rng, round: 0.6, detail: 2 }), 'granite', { at: [s * hx, gy + 0.12, k * dz], ...MOSS, topAmount: 0.5 }); b.add(tube([[s * hx, h - 0.85, k * dz], [s * (hx - 0.24), h - 0.3, k * dz], [s * (hx - 0.8), h - 0.04, k * dz]], 0.07, { around: 6 }), 'wood.tar', { color: HONEY, wear: 0.1 }); }
    for (const k of [-1, 1]) b.add(box(hx * 2 + 0.7, 0.2, 0.17, { bevel: 0.035, rng: b.rng, wobble: 0.012 }), 'wood.tar', { at: [0, h + 0.05, k * dz], color: TAR_WARM, wear: 0.1 }); for (const s of [-1, 1]) { b.add(box(0.16, 0.16, dz * 2 + 0.5, { bevel: 0.03 }), 'wood.tar', { at: [s * hx, h + 0.2, 0], color: TAR_WARM }); b.at([s * (hx + 0.02), 0, 0], (s * Math.PI) / 2, () => { interlace(b, 1.0, 1.05, { at: [0, 0.35, 0.02], turns: 1 }); }); }
    b.at([0, 0, 0], Math.PI / 2, () => gable(b, dz + 0.05, -hx - 0.05, hx + 0.05, h + 0.24, h + 1.5, { over: 0.42, og: 0.42, dragons: [true, true], ds: 0.72, crest: 0.34, tw: 0.28, tl: 0.26, moss: 0.5 }));
    b.node('gatelamp', [0, h - 0.02, 0], 0, (n) => lantern(n, [0, -0.44, 0], 1.25), (o, t) => { o.rotation.x = Math.sin(t * 1.25) * 0.06; o.rotation.z = Math.sin(t * 0.93 + 1) * 0.05; }); b.light([0, h - 0.6, 0], { color: '#ffae58', intensity: 13, radius: 7.5, flicker: 0.12, priority: 1.6 });
  });
}

/** Stabbur: a storehouse on legs with waists, so that mice will reconsider. Built in 1790 against exactly the kind of guests now arriving. */
export function stabbur(b: Batch): void {
  const y = ground(STABBUR.x, STABBUR.z); b.at([STABBUR.x, y, STABBUR.z], STABBUR.rot, () => {
    const R = b.rng, hx = 1.35, hz = 1.55, f = 1.0, h1 = 1.75, ux = 1.68, uz = 1.95, h2 = 1.6;
    for (const x of [-hx + 0.1, hx - 0.1]) for (const z of [-hz + 0.1, 0, hz - 0.1]) { b.add(stone(0.56, 0.34, 0.56, { rng: R, round: 0.4, detail: 2 }), 'granite', { at: [x, 0.02, z], ...MOSS, topAmount: 0.4 }); b.add(lathe([[0, 0.1], [0.2, 0.1], [0.12, 0.42], [0.13, 0.62], [0.27, 0.7], [0.27, 0.78], [0, 0.78]], 10), 'wood.tar', { at: [x, 0, z], color: TAR_WARM }); }
    for (const x of [-hx + 0.1, hx - 0.1]) b.add(box(0.26, 0.24, hz * 2 + 0.7, { bevel: 0.05 }), 'log.tar', { at: [x, 0.88, 0], color: TAR_WARM }); b.add(box(hx * 2, 0.1, hz * 2), 'wood.tar', { at: [0, f, 0], color: TAR_WARM });
    // log box: corners cross and stick out, as they should
    const rows = 6, rh = h1 / rows; for (let i = 0; i < rows; i++) { const yy = f + rh * (i + 0.5); for (const s of [-1, 1]) { b.add(log(hz * 2 + 0.62, rh * 0.56, rh * 0.52, { rng: R, around: 10 }).rot(0, Math.PI / 2, 0), 'log.tar', { at: [s * hx, yy, 0], color: i % 2 ? '#6b4a2e' : '#5d4029', jitter: 0.12 }); b.add(log(hx * 2 + 0.62, rh * 0.56, rh * 0.52, { rng: R, around: 10 }), 'log.tar', { at: [0, yy + rh * 0.48, s * hz], color: i % 2 ? '#64452b' : '#574029', jitter: 0.12 }); } }
    b.add(box(hx * 2 - 0.1, h1, hz * 2 - 0.1), 'wood.tar', { at: [0, f + h1 / 2, 0], color: TAR_DARK });
    // door with carved planks and a very large key in it
    const dz = hz + 0.2; b.add(box(1.0, 1.42, 0.12, { bevel: 0.03 }), 'wood.tar', { at: [0, f + 0.78, dz - 0.02], color: TAR_DARK }); for (const s of [-1, 1]) interlace(b, 0.3, 1.42, { at: [s * 0.62, f + 0.08, dz + 0.06], turns: 3 }); for (let k = 0; k < 3; k++) b.add(box(0.27, 1.32, 0.06, { grain: 'y', bevel: 0.015 }), 'wood.tar', { at: [-0.28 + k * 0.28, f + 0.76, dz + 0.06], color: HONEY, wear: 0.1 }); for (const yy of [0.42, 1.1]) b.add(tube([[-0.42, f + yy, dz + 0.11], [0.14, f + yy, dz + 0.11], [0.28, f + yy + 0.09, dz + 0.11], [0.2, f + yy + 0.15, dz + 0.11]], 0.02, { around: 5 }), 'iron'); b.add(ring(0.075, 0.02), 'iron', { at: [0.3, f + 0.66, dz + 0.2], rot: [Math.PI / 2, 0, 0] }); b.add(cyl(0.02, 0.02, 0.12, 6), 'iron', { at: [0.3, f + 0.72, dz + 0.08], rot: [Math.PI / 2, 0, 0] });
    for (let k = 0; k < 3; k++) b.add(box(0.95, 0.09, 0.3, { bevel: 0.025, wobble: 0.01, rng: R }), 'wood.old', { at: [0, 0.25 + k * 0.28, dz + 1.0 - k * 0.3], ...MOSS, topAmount: 0.2 }); for (const s of [-1, 1]) b.add(beam([s * 0.42, 0.0, dz + 1.2], [s * 0.42, f - 0.05, dz + 0.1], 0.07, 0.16), 'wood.old');
    // upper storey overhangs, with a gallery front
    const u0 = f + h1 + 0.12; for (const x of [-ux + 0.1, 0, ux - 0.1]) b.add(box(0.2, 0.2, uz * 2 + 0.2, { bevel: 0.04 }), 'wood.tar', { at: [x, u0 - 0.05, 0], color: TAR_WARM }); b.add(box(ux * 2 + 0.06, 0.1, uz * 2 + 0.06), 'wood.tar', { at: [0, u0 + 0.08, 0], color: TAR_WARM });
    staves(b, [ux, uz], [ux, -uz], u0 + 0.1, u0 + h2, { w: 0.24, color: '#5a3d27' }); staves(b, [-ux, -uz], [-ux, uz], u0 + 0.1, u0 + h2, { w: 0.24, color: '#5a3d27' }); staves(b, [ux, -uz], [-ux, -uz], u0 + 0.1, (t) => u0 + h2 + 1.25 * (1 - Math.abs(t * 2 - 1)), { w: 0.24, color: '#5a3d27' });
    staves(b, [-ux, uz], [ux, uz], u0 + 0.1, u0 + 0.72, { w: 0.2, color: '#5a3d27' }); b.add(box(ux * 2 + 0.1, 0.1, 0.2), 'wood.tar', { at: [0, u0 + 0.74, uz], color: HONEY, wear: 0.1 }); const U = (ux * 2) / 5; b.add(extrude([[-ux, 0.76], [ux, 0.76], [ux, h2], [-ux, h2]], 0.1, { bevel: 0.025, holes: [-2, -1, 0, 1, 2].map((k) => archHole(k * U, 0.82, U * 0.72, h2 - 0.94)) }), 'wood.tar', { at: [0, u0, uz - 0.02], color: HONEY, wear: 0.08 }); for (let k = 0; k <= 5; k++) column(b, h2 - 0.98, 0.05, { at: [(k - 2.5) * U, u0 + 0.78, uz + 0.05], seg: 8, color: HONEY }); staves(b, [-ux, uz], [ux, uz], u0 + h2, (t) => u0 + h2 + 1.25 * (1 - Math.abs(t * 2 - 1)), { w: 0.22, color: '#5a3d27' });
    b.add(box(ux * 2 - 0.2, h2, 0.1), 'wood.tar', { at: [0, u0 + h2 / 2, uz - 0.8], color: TAR_DARK });
    b.at([0, u0 + h2, 0], Math.PI / 2, () => gableRoof(b, { w: uz * 2, d: ux * 2, rise: 1.3, cover: 'turf', overGable: 0.5, overEave: 0.5, barge: HONEY }));
    lantern(b, [0.78, f + h1 - 0.42, hz + 0.5], 0.95); b.light([0.78, f + h1 - 0.5, hz + 0.75], { color: '#ffae58', intensity: 8, radius: 6, flicker: 0.12 });
    b.anchor('stabbur', [0, u0 + h2 + 1.5, uz + 0.5]);
  });
  // what the wall is for: skis from 1911, a milk churn, a sack that something has been at
  b.at(G(24.7, -2.5), 0.4, () => { b.add(lathe([[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.42], [0.13, 0.56], [0.13, 0.64], [0.16, 0.66], [0.16, 0.7], [0, 0.72]], 16), 'tin', { color: '#b9bcb8' }); b.add(lathe([[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.42], [0.13, 0.56], [0.13, 0.64], [0.16, 0.66], [0.16, 0.7], [0, 0.72]], 16), 'tin', { at: [0.46, -0.02, 0.2], rot: [0.05, 0, 0.1], color: '#a9aca6' }); });
}

/** Log bridge over the outlet: three spruces side by side, split planks, and a handrail nobody trusts. */
export function bridge(b: Batch): void {
  b.at([BRIDGE.x, BRIDGE.y, BRIDGE.z], BRIDGE.rot, () => {
    const R = b.rng, L = BRIDGE.hz * 2 + 1.3, w = BRIDGE.hx; for (const x of [-1.15, 0, 1.15]) b.add(log(L, 0.2, 0.18, { rng: R, wob: 0.02 }).rot(0, Math.PI / 2, 0), 'log.old', { at: [x, -0.36, 0], color: '#7d6448', ...MOSS, topAmount: 0.3 });
    const n = Math.round(L / 0.25); for (let i = 0; i < n; i++) { const z = (i + 0.5 - n / 2) * (L / n), e = R.range(-0.06, 0.06); b.add(box(w * 2 + 0.12 + R.range(-0.14, 0.14), 0.1, L / n - 0.02, { bevel: 0.022, rng: R, wobble: 0.014 }), 'wood.old', { at: [e, -0.055 + R.range(-0.012, 0.012), z], rot: [R.range(-0.015, 0.015), R.range(-0.025, 0.025), 0], color: R.pick(['#a08a6c', '#8f7b62', '#b09a78', '#87745c']), wear: R.range(0, 0.15), ...MOSS, topAmount: R.next() < 0.3 ? 0.42 : 0.12 }); }
    for (const s of [-1, 1]) { const zs = [-2.6, -0.9, 0.9, 2.6]; for (const z of zs) b.add(log(1.15, 0.075, 0.06, { rng: R }), 'log.old', { at: [s * (w + 0.02), 0.22, z], rot: [0, 0, Math.PI / 2 + s * 0.05], color: '#8a7050' }); b.add(log(6.1, 0.06, 0.045, { rng: R, wob: 0.03 }).rot(0, Math.PI / 2, 0), 'log.old', { at: [s * (w + 0.05), 0.76, 0], rot: [0.02 * s, 0, 0], color: '#9a8060', ...MOSS, topAmount: 0.3 }); for (const z of [-3.0, 3.0]) b.add(stone(0.8, 0.55, 0.7, { rng: R, round: 0.6, detail: 2 }), 'granite', { at: [s * (w + 0.25), -0.34, z], ...MOSS, topAmount: 0.6 }); }
    b.add(tube([[w + 0.05, 0.72, 0.4], [w + 0.13, 0.5, 0.42], [w + 0.1, 0.28, 0.45]], 0.055, { around: 7 }), 'knit', { color: '#c23a2c' }); b.add(ball(0.09, 8), 'knit', { at: [w + 0.1, 0.26, 0.46], color: '#c23a2c' }); b.add(ball(0.045, 7), 'knit', { at: [w + 0.19, 0.4, 0.42], color: '#efe6d2' });   // one lost mitten, hung up by someone kind
  });
}

/** The churchyard wall and its restoration, which has a plan, a string line and no end date. */
export function walls(b: Batch): void {
  const R = b.rng; for (const w of WALLS) { const H = 0.86, W = walk(w, 0.42); for (let r = 0; r < 4; r++) W.forEach((p, i) => { const L = R.range(0.4, 0.62), hh = (H / 4) * R.range(1.0, 1.35), o = r % 2 ? 0.2 : 0; if (r === 3 && noise2(i * 0.3, 7) > 0.62) return; const x = p.x + Math.sin(p.yaw + Math.PI / 2) * (o + R.range(-0.04, 0.04)), z = p.z + Math.cos(p.yaw + Math.PI / 2) * o; for (const s of [-1, 1]) b.add(stone(L, hh, 0.34, { rng: R, round: 0.5, rough: 0.08, detail: 2 }), 'granite', { at: [x + Math.cos(p.yaw) * 0 + Math.sin(p.yaw) * s * 0.13 * (1 - r * 0.12), ground(x, z) + (H / 4) * (r + 0.42), z + Math.cos(p.yaw) * s * 0.13 * (1 - r * 0.12)], rot: [R.range(-0.08, 0.08), p.yaw + R.range(-0.12, 0.12), R.range(-0.08, 0.08)], color: R.pick(['#8b8983', '#9a968c', '#77777a', '#a09684']), jitter: 0.12, ...MOSS, topAmount: r > 1 ? 0.62 : 0.3 }); }); }
  // under repair since 1954
  const p: V3 = G(-7.0, -0.2); b.at(p, 0.9, () => { for (let i = 0; i < 16; i++) { const a = R.next() * 6.28, d = Math.sqrt(R.next()) * 0.7; b.add(stone(R.range(0.24, 0.42), R.range(0.18, 0.28), R.range(0.22, 0.34), { rng: R, round: 0.5, detail: 2 }), 'granite', { at: [Math.cos(a) * d, 0.08 + (0.7 - d) * 0.42 * R.next(), Math.sin(a) * d], rot: [R.range(-0.4, 0.4), a, R.range(-0.4, 0.4)], color: R.pick(['#a29e94', '#8b8983', '#b0a48e']), ...MOSS, topAmount: 0.55 }); } });
  // wheelbarrow, parked in the Eisenhower years; now mostly flowerbed
  b.at(G(-5.4, -1.9), -0.7, () => { const c = '#6f7f58'; b.add(extrude([[-0.36, 0.3], [0.5, 0.24], [0.62, 0.62], [-0.46, 0.62]], 0.56, { bevel: 0.03 }), 'wood.paint.worn', { color: c, wear: 0.3 }); b.add(box(0.86, 0.04, 0.46), 'dirt', { at: [0.06, 0.62, 0], color: '#4a3626' }); for (const s of [-1, 1]) { b.add(beam([0.86, 0.2, s * 0.1], [-1.05, 0.52, s * 0.3], 0.05, 0.06), 'wood.old'); b.add(beam([-0.3, 0.42, s * 0.24], [-0.4, 0.0, s * 0.27], 0.05, 0.05), 'wood.old'); } b.add(ring(0.2, 0.035, 16, 6).rot(Math.PI / 2, 0, 0), 'iron.rusty', { at: [0.88, 0.2, 0] }); b.add(cyl(0.05, 0.05, 0.16, 8), 'iron.rusty', { at: [0.88, 0.2, -0.08], rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 9; i++) tuft(b, [R.range(-0.25, 0.4), 0.63, R.range(-0.18, 0.18)], { h: R.range(0.18, 0.34), color: "#8fa552" }); });
}

/** Graves: wood for the poor, iron for the proud, one for the bell-ringer's cat. */
export function graves(b: Batch): { lights: V3[] } {
  const R = b.rng, lights: V3[] = []; type K = 'cross' | 'slab' | 'iron' | 'round' | 'cat'; const list: [number, number, K, number][] = [
    [-5.9, -13.0, 'cross', 0.35], [-7.6, -13.7, 'slab', 0.2], [-6.4, -15.6, 'cross', 0.5], [-8.5, -11.9, 'round', 0.4], [-4.7, -17.2, 'iron', 0.3], [-6.7, -17.5, 'slab', 0.45], [-3.4, -19.4, 'cross', 0.2],
    [10.2, -15.8, 'cross', -0.3], [11.6, -17.4, 'round', -0.2], [9.7, -18.2, 'iron', -0.15], [11.9, -14.8, 'slab', -0.35],
    [6.9, -4.7, 'cross', -0.1], [8.3, -5.6, 'round', -0.25], [9.9, -4.9, 'iron', 0.1], [8.9, -3.9, 'cat', 0.0],
  ];
  for (const [x, z, k, yaw] of list) b.at(G(x, z), [R.range(-0.13, 0.13), yaw + R.range(-0.2, 0.2), k === 'slab' ? R.range(-0.1, 0.1) : R.range(-0.17, 0.17)], () => {
    if (k !== 'cat') b.add(stone(0.82, 0.3, 1.5, { rng: R, round: 0.8, detail: 2, rough: 0.04 }), 'moss', { at: [0, 0.0, 0.85], color: '#7d9142' });
    if (k === 'cross' || k === 'cat') { const s = k === 'cat' ? 0.42 : R.range(0.92, 1.2), C = k === 'cat' ? '#e9e1cc' : R.pick([TAR, '#6d6354', '#5b4632']), S = k === 'cat' ? 'wood.paint' : 'wood.old'; b.add(box(0.13 * s, 1.3 * s, 0.09 * s, { grain: 'y', bevel: 0.02 }), S, { at: [0, 0.6 * s, 0], color: C }); b.add(box(0.72 * s, 0.13 * s, 0.08 * s, { bevel: 0.02 }), S, { at: [0, 0.88 * s, 0.01], color: C }); for (const q of [-1, 1]) b.add(beam([q * 0.38 * s, 0.93 * s, 0], [0, 1.36 * s, 0], 0.1 * s, 0.045 * s), S, { color: C, ...MOSS, topAmount: 0.5 }); if (k === 'cat') b.add(tube([[-0.1, 0.03, 0.22], [0.06, 0.05, 0.26], [0.2, 0.03, 0.2]], 0.03, { around: 6 }), 'knit', { color: '#3f6f8a' }); }
    if (k === 'slab') { b.add(extrude([[-0.36, -0.2], [0.36, -0.2], [0.36, 0.8], [0.2, 1.02], [0, 1.1], [-0.2, 1.02], [-0.36, 0.8]], 0.16, { bevel: 0.035, smooth: 30 }), 'granite', { color: '#8e9094', ...MOSS, topAmount: 0.6 }); b.add(ring(0.15, 0.018, 20, 5).rot(Math.PI / 2, 0, 0), 'granite', { at: [0, 0.76, 0.085], color: '#5e6064' }); for (let i = 0; i < 3; i++) b.add(box(0.42 - i * 0.08, 0.025, 0.02), 'granite', { at: [0, 0.5 - i * 0.11, 0.085], color: '#5e6064' }); }
    if (k === 'round') { b.add(lathe([[0, 0], [0.34, 0], [0.36, 0.1], [0.12, 0.2], [0.1, 0.7]], 12), 'granite', { color: '#8c8a86', ...MOSS, topAmount: 0.6 }); b.add(ring(0.28, 0.06, 22, 8).rot(Math.PI / 2, 0, 0), 'granite', { at: [0, 0.98, 0], color: '#8c8a86', ...MOSS, topAmount: 0.6 }); for (const a of [0, Math.PI / 2]) b.add(box(0.66, 0.11, 0.1, { bevel: 0.025 }), 'granite', { at: [0, 0.98, 0], rot: [0, 0, a], color: '#8c8a86' }); }
    if (k === 'iron') { b.add(box(0.36, 0.2, 0.3, { bevel: 0.04 }), 'granite', { at: [0, 0.06, 0] }); for (const [x0, y0, x1, y1] of [[0, 0.1, 0, 1.36], [-0.36, 0.95, 0.36, 0.95]]) b.add(beam([x0, y0, 0], [x1, y1, 0], 0.045, 0.045), 'iron'); for (const [cx, cy] of [[0, 1.42], [-0.42, 0.95], [0.42, 0.95]]) b.add(ring(0.055, 0.017, 10, 5).rot(Math.PI / 2, 0, 0), 'iron', { at: [cx, cy, 0] }); for (const [q, w] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(tube([[q * 0.05, 0.95 + w * 0.24, 0], [q * 0.18, 0.95 + w * 0.22, 0], [q * 0.22, 0.95 + w * 0.1, 0], [q * 0.12, 0.95 + w * 0.08, 0]], 0.014, { around: 5 }), 'iron'); }
  });
  // grave lights: little red-and-gold jars that someone still fills
  for (const [x, z] of [[-6.3, -12.0], [-7.0, -14.8], [-5.2, -16.2], [10.8, -15.0], [7.6, -3.9], [9.2, -4.4]] as V2[]) { const p = G(x, z); b.at(p, 0, () => { b.add(lathe([[0, 0], [0.085, 0], [0.1, 0.05], [0.09, 0.2], [0.1, 0.23]], 10, { bevel: 0.004 }), 'glow', { color: '#ff8a3a' }); b.add(lathe([[0.105, 0.23], [0.1, 0.27], [0.03, 0.33], [0, 0.34]], 10, { bevel: 0.004 }), 'brass'); }); lights.push([p[0], p[1] + 0.35, p[2]]); }
  return { lights };
}

/** Younger futhark, drawn with a chisel and not much patience: strokes per rune in a 1×2 box. */
const RUNES: Record<string, number[][]> = { h: [[0.5, 0, 0.5, 2], [0.15, 1.35, 0.85, 0.65], [0.15, 0.65, 0.85, 1.35]], u: [[0.2, 0, 0.2, 2], [0.2, 2, 0.8, 1.4], [0.8, 1.4, 0.8, 0]], s: [[0.3, 2, 0.3, 1.0], [0.3, 1.0, 0.75, 1.3], [0.75, 1.3, 0.75, 0]], k: [[0.25, 0, 0.25, 2], [0.25, 1.0, 0.8, 1.8]], a: [[0.5, 0, 0.5, 2], [0.15, 1.3, 0.85, 0.8]], t: [[0.5, 0, 0.5, 2], [0.5, 2, 0.1, 1.45], [0.5, 2, 0.9, 1.45]], l: [[0.3, 0, 0.3, 2], [0.3, 2, 0.85, 1.4]], i: [[0.5, 0, 0.5, 2]], ':': [[0.5, 0.55, 0.5, 0.7], [0.5, 1.3, 0.5, 1.45]] };
/** The rune stone: a serpent carrying a very long sentence. It says HUSK AT SLUKKA LIUS: "remember to put out the light". Advice that has aged badly here. */
export function runestone(b: Batch): void {
  const y = ground(RUNE.x, RUNE.z); b.at([RUNE.x, y, RUNE.z], [-0.07, RUNE.rot, 0.05], () => {
    const R = b.rng, RED = '#a8321f', T = 0.17; b.add(extrude([[-0.72, -0.35], [0.72, -0.35], [0.82, 0.6], [0.78, 1.5], [0.6, 2.15], [0.22, 2.52], [-0.12, 2.6], [-0.5, 2.3], [-0.76, 1.7], [-0.84, 0.8]], T * 2, { bevel: 0.09, smooth: 40 }), 'granite', { color: '#8d8b88', ...MOSS, topAmount: 0.62 });
    const S: V3[] = [[-0.36, 0.22, T], [-0.56, 0.5, T], [-0.58, 1.05, T], [-0.52, 1.65, T], [-0.26, 2.1, T], [0.06, 2.24, T], [0.38, 1.98, T], [0.54, 1.5, T], [0.56, 0.95, T], [0.5, 0.42, T], [0.24, 0.2, T], [0.02, 0.4, T], [0.02, 0.8, T]]; const off = (k: number): V3[] => S.map((p, i) => { const q = S[Math.min(S.length - 1, i + 1)], o = S[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1; return [p[0] - (dy / l) * k, p[1] + (dx / l) * k, T + 0.004]; });
    for (const k of [0.125, -0.125]) b.add(tube(off(k), 0.019, { around: 5, seg: 40 }), 'wood.paint', { color: RED, wear: 0.12 });
    // text on the ribbon
    const text = 'husk:at:slukka:lius', P = off(0), seg: number[] = [0]; for (let i = 1; i < P.length; i++) seg.push(seg[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = seg[seg.length - 1] * 0.93; [...text].forEach((c, i) => { const d = 0.06 + ((i + 0.3) / text.length) * L; let j = 1; while (j < P.length - 1 && seg[j] < d) j++; const f = (d - seg[j - 1]) / (seg[j] - seg[j - 1]), px = lerp(P[j - 1][0], P[j][0], f), py = lerp(P[j - 1][1], P[j][1], f), a = Math.atan2(P[j][1] - P[j - 1][1], P[j][0] - P[j - 1][0]); for (const [x0, y0, x1, y1] of RUNES[c]) { const M = (x: number, yy: number): V3 => { const u = (x - 0.5) * 0.12, v = (yy - 1) * 0.085; return [px + u * Math.cos(a) - v * Math.sin(a), py + u * Math.sin(a) + v * Math.cos(a), T + 0.006]; }; b.add(beam(M(x0, y0), M(x1, y1), 0.022, 0.02), 'wood.paint', { color: RED, wear: 0.1 }); } });
    // serpent head and a cross in the middle; the carver hedged his bets
    b.add(ball(0.13, 10, 0.75), 'wood.paint', { at: [0.02, 0.92, T], rot: [0, 0, 1.5], color: RED, wear: 0.15 }); b.add(ball(0.03, 6), 'granite', { at: [0.05, 0.96, T + 0.11] }); for (const [x0, y0, x1, y1] of [[0, 1.2, 0, 1.86], [-0.24, 1.56, 0.24, 1.56]]) b.add(beam([x0, y0, T + 0.004], [x1, y1, T + 0.004], 0.075, 0.025), 'wood.paint', { color: RED, wear: 0.2 }); b.add(ring(0.17, 0.02, 20, 5).rot(Math.PI / 2, 0, 0), 'wood.paint', { at: [0, 1.56, T + 0.004], color: RED, wear: 0.15 });
    for (let i = 0; i < 6; i++) { const a = R.next() * 6.28; b.add(stone(0.36, 0.26, 0.32, { rng: R, round: 0.6, detail: 2 }), 'granite', { at: [Math.cos(a) * 0.95, -0.02, Math.sin(a) * 0.5], ...MOSS, topAmount: 0.7 }); }
  });
}

/** A boulder that is definitely just a boulder. Local +Z is where it would be looking if it were looking. */
export function troll(b: Batch): void {
  const y = ground(TROLL.x, TROLL.z); b.at([TROLL.x, y - 0.12, TROLL.z], TROLL.rot, () => {
    const R = b.rng, C = '#8b8a84', M = (k: number) => ({ ...MOSS, topAmount: k }); const S = (w: number, h: number, d: number, at: V3, rot: V3 = [0, 0, 0], round = 0.75, k = 0.55, color = C): void => { b.add(stone(w, h, d, { rng: R, round, rough: 0.05, detail: 4 }), 'rock', { at, rot, color, jitter: 0.05, ...M(k) }); };
    S(2.6, 2.3, 2.1, [0, 1.0, -0.25], [0, 0.2, 0], 0.7, 0.75); S(2.05, 0.75, 1.2, [0, 1.62, 0.42], [0.18, 0, 0.02], 0.6, 0.85);     // head, brow
    S(0.62, 0.95, 1.0, [0.02, 1.08, 1.0], [-0.28, 0, 0], 0.9, 0.35, '#96928a'); S(0.4, 0.38, 0.44, [-0.27, 0.8, 0.98], [0, 0, 0], 0.95, 0.2, '#96928a'); S(0.4, 0.38, 0.44, [0.31, 0.8, 0.98], [0, 0, 0], 0.95, 0.2, '#96928a');   // nose
    S(1.7, 0.42, 0.7, [0, 0.36, 0.72], [0.1, 0, 0.05], 0.75, 0.4); S(0.95, 0.75, 0.6, [-0.92, 0.72, 0.55], [0, -0.5, 0], 0.8, 0.4); S(0.95, 0.75, 0.6, [0.94, 0.72, 0.52], [0, 0.5, 0], 0.8, 0.4);     // lip, cheeks
    S(0.5, 0.9, 0.42, [-1.35, 1.1, -0.1], [0, 0, 0.35], 0.85, 0.5); S(0.5, 0.9, 0.42, [1.38, 1.08, -0.12], [0, 0, -0.35], 0.85, 0.5);     // ears
    b.add(box(1.35, 0.06, 0.12), 'coal', { at: [0, 0.6, 1.04], rot: [0.1, 0, 0.03] }); for (const [x, h] of [[-0.38, 0.17], [0.42, 0.13]]) b.add(stone(0.13, h, 0.1, { rng: R, round: 0.4, detail: 1 }), 'bone', { at: [x, 0.6 + h * 0.3, 1.1], color: '#d8cfb4' });   // a tooth on either side of the argument
    for (const s of [-1, 1]) { b.add(ball(0.2, 12), 'coal', { at: [s * 0.52, 1.3, 0.83], scale: [1.15, 0.8, 0.6] }); }
    b.node('trolleyes', [0, 1.29, 0.95], 0, (n) => { for (const s of [-1, 1]) n.add(ball(0.085, 12), ['glow', { emissive: 3, night: 0.95 }], { at: [s * 0.52, 0, 0], scale: [1, 1, 0.5], color: '#ffc23a' }); }, (o, t, _dt, night) => { const c = t % 17, open = smooth(0.5, 0.95, night) * smooth(3.4, 5.8, c) * smooth(16.4, 15.4, c), b2 = c > 9 && c < 9.2 ? 0.05 : 1; o.scale.y = Math.max(0.001, open * b2); o.position.x = 0.03 * Math.sin(Math.floor(t * 0.6) * 2.1); });   // only at night, and only when it thinks nobody is looking
    b.anchor('trollhead', [0.2, 2.15, -0.3]);
    S(1.0, 0.6, 0.7, [-1.25, 0.12, 1.0], [0, 0.6, 0], 0.8, 0.7); S(0.8, 0.5, 0.7, [1.35, 0.1, 0.95], [0, -0.4, 0], 0.8, 0.7);
  });
}

export function boulders(b: Batch): void {
  const R = b.rng; BOULDERS.forEach((p, i) => { const y = ground(p.x, p.z); b.add(stone(p.r * 2.1, p.r * R.range(1.35, 1.8), p.r * 1.9, { rng: R, round: 0.62, rough: 0.1, detail: 5, cuts: 5 }), 'rock', { at: [p.x, y + p.r * 0.35, p.z], rot: [R.range(-0.15, 0.15), i * 1.7, R.range(-0.15, 0.15)], color: R.pick(['#8d8b86', '#7f8080', '#96908a']), ...MOSS, topAmount: 0.78 });
    for (let k = 0; k < 4; k++) { const a = R.next() * 6.28, d = p.r * R.range(1.05, 1.5), s = p.r * R.range(0.25, 0.55), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; b.add(stone(s * 1.4, s, s * 1.2, { rng: R, round: 0.65, detail: 2 }), 'rock', { at: G(x, z, s * 0.15), rot: a, color: '#8d8b86', ...MOSS, topAmount: 0.72 }); } });
}
/** Fallen trunks, stumps, stones in the brook, and the mess a forest makes when nobody is watching. */
export function deadwood(b: Batch): void {
  const R = b.rng; const trunk = (x: number, z: number, yaw: number, len: number, r: number): void => { const y = ground(x, z); b.at([x, y + r * 0.62, z], [0, yaw, R.range(-0.04, 0.04)], () => { b.add(log(len, r, r * 0.8, { rng: R, wob: 0.03, around: 14 }), 'bark.dark', { color: '#77685a', ...MOSS, topAmount: 0.82 }); for (let i = 0; i < 5; i++) { const u = (R.next() - 0.5) * len * 0.8, a = R.range(-1.1, 1.1); b.add(tube([[u, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7], [u + 0.12, Math.cos(a) * r * 1.9, Math.sin(a) * r * 1.9]], (t) => 0.05 * (1 - 0.6 * t), { around: 5 }), 'bark.dark', { color: '#6d5f52' }); } }); };
  trunk(-24.4, -19.6, 0.5, 5.6, 0.42); trunk(-13.2, -23.0, -0.3, 4.2, 0.34); trunk(20.2, -23.6, 0.8, 4.8, 0.38); trunk(26.2, 11.6, 1.1, 3.0, 0.26); trunk(-26.8, 13.8, -0.6, 3.2, 0.3); trunk(23.6, 21.0, 0.25, 3.4, 0.28);
  const stump = (x: number, z: number, r: number, h: number): void => { const y = ground(x, z); b.at([x, y, z], R.next() * 6, () => { b.add(lathe([[r * 1.55, -0.12], [r * 1.18, h * 0.25], [r, h * 0.7], [r * 0.98, h], [0, h]], 18, { shape: (a: number) => 1 + 0.07 * Math.sin(a * 5) + 0.05 * Math.sin(a * 9 + 1) } as never), 'bark.dark', { color: '#7a6b5c', ...MOSS, topAmount: 0.4 }); b.add(cyl(r * 0.93, r * 0.93, 0.05, 20), 'log.old', { at: [0, h - 0.02, 0], color: '#c49a68' }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + R.next() * 0.5; b.add(tube([[Math.cos(a) * r * 0.9, h * 0.3, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 1.7, 0.08, Math.sin(a) * r * 1.7], [Math.cos(a) * r * 2.4, -0.12, Math.sin(a) * r * 2.4]], (t) => r * 0.24 * (1 - 0.7 * t), { around: 6 }), 'bark.dark', { color: '#7a6b5c', ...MOSS, topAmount: 0.6 }); } }); };
  stump(-19.4, 17.9 + 3.6, 0.42, 0.55); stump(-3.8, 21.4, 0.5, 0.5); stump(24.4, 11.2, 0.36, 0.45); stump(-26.6, -10.6, 0.4, 0.5); stump(12.2, -13.4, 0.34, 0.42);
  // hiker's rest: rucksack, thermos, half an orange, a quarter of a chocolate. The hiker is "just having a look at the church".
  b.at(G(-3.8, 21.4), 0.35, () => { const y = 0.52; b.add(lathe([[0, 0], [0.07, 0], [0.075, 0.03], [0.075, 0.26], [0.05, 0.3], [0.05, 0.33], [0, 0.33]], 14), 'enamel', { at: [-0.18, y, -0.1], color: '#2f6f5a' }); b.add(lathe([[0, 0], [0.06, 0], [0.062, 0.09], [0.054, 0.1], [0.05, 0.03], [0, 0.03]], 12), 'enamel', { at: [0.05, y, 0.16], color: '#e9e1cc' }); for (let i = 0; i < 4; i++) b.add(ball(0.052, 7, 0.55), 'ceramic', { at: [0.2 + (i % 2) * 0.09, y + 0.02, -0.12 + i * 0.05], rot: i, color: '#e88a24' }); for (let i = 0; i < 6; i++) b.add(box(0.055, 0.02, 0.055, { bevel: 0.008 }), 'ceramic', { at: [-0.12 + (i % 3) * 0.06, y + 0.012, 0.2 + Math.floor(i / 3) * 0.06], color: '#3f2314' }); b.add(box(0.26, 0.006, 0.2), 'paper', { at: [-0.06, y + 0.004, 0.24], color: '#d9b23a' });
    b.at([0.86, 0, 0.3], [0.1, -0.5, -0.12], () => { b.add(stone(0.52, 0.66, 0.36, { rng: R, round: 0.75, rough: 0.03, detail: 4 }), 'canvas', { at: [0, 0.32, 0], color: '#6d7044' }); b.add(stone(0.54, 0.24, 0.42, { rng: R, round: 0.6, rough: 0.03, detail: 3 }), 'leather', { at: [0, 0.62, 0.02], color: '#8a5a34' }); for (const s of [-1, 1]) { b.add(box(0.05, 0.36, 0.03), 'leather', { at: [s * 0.13, 0.46, 0.2], color: '#5d3a20' }); b.add(ring(0.03, 0.008, 8, 4).rot(Math.PI / 2, 0, 0), 'brass', { at: [s * 0.13, 0.32, 0.22] }); } b.add(log(0.62, 0.09), 'felt', { at: [0, 0.82, 0], color: '#a8402e' }); }); });
  // three mailboxes on a rail. Nobody lives here. They still get advertising.
  b.at(G(-13.9, 19.3), 0.25, () => { for (const x of [-0.7, 0.7]) b.add(log(1.1, 0.07, 0.06, { rng: R }), 'log.old', { at: [x, 0.5, 0], rot: [0, 0, Math.PI / 2] }); b.add(box(1.9, 0.09, 0.3, { bevel: 0.02 }), 'wood.old', { at: [0, 1.04, 0] }); const c = ['#3f6b4a', '#b23a2a', '#d9b13a']; for (let i = 0; i < 3; i++) b.at([(i - 1) * 0.58, 1.09, 0.02], R.range(-0.08, 0.08), () => { b.add(extrude([[-0.2, 0], [0.2, 0], [0.2, 0.26], [0.12, 0.38], [0, 0.42], [-0.12, 0.38], [-0.2, 0.26]], 0.42, { bevel: 0.025, smooth: 50 }), 'enamel', { color: c[i], wear: 0.12 }); b.add(box(0.28, 0.035, 0.02), 'coal', { at: [0, 0.24, 0.215] }); b.add(box(0.18, 0.07, 0.012), 'paper', { at: [0, 0.12, 0.216] }); if (i === 2) { b.add(box(0.24, 0.16, 0.012), 'paper', { at: [0.02, 0.3, 0.25], rot: [0.5, 0, 0.1], color: '#efe9da' }); b.add(box(0.22, 0.14, 0.012), 'paper', { at: [-0.03, 0.29, 0.28], rot: [0.75, 0, -0.12], color: '#c9e0e8' }); } }); });
}
/** Resting benches, a hymn-board, the collection box and other churchy odds and ends round the porch. */
export function yard(b: Batch): void {
  const R = b.rng; const at = (lx: number, lz: number, y = 0): V3 => { const [x, z] = churchPt(lx, lz); return G(x, z, y); };
  b.at(at(-3.1, 6.2), -0.42, () => { for (const x of [-0.65, 0.65]) b.add(log(0.42, 0.16, 0.15, { rng: R }), 'log.old', { at: [x, 0.2, 0], rot: [0, 0, Math.PI / 2] }); b.add(log(1.9, 0.2, 0.2, { rng: R, flat: 0.5 } as never), 'log.old', { at: [0, 0.4, 0], color: '#94795a' }); });
  // tar barrel, brush and drips: the paint job that never ends
  b.at(at(4.9, 6.0), 0.3, () => { b.add(lathe([[0, 0], [0.3, 0], [0.36, 0.25], [0.37, 0.4], [0.35, 0.6], [0.31, 0.8], [0.27, 0.8], [0.27, 0.72], [0, 0.72]], 18), 'wood.tar', { color: TAR_WARM }); for (const y of [0.16, 0.6]) b.add(ring(0.355, 0.018, 22, 5), 'iron', { at: [0, y, 0] }); b.add(cyl(0.262, 0.262, 0.02, 18), 'lacquer', { at: [0, 0.72, 0], color: '#0d0907' }); b.add(beam([0.14, 0.5, 0], [0.42, 1.36, 0.1], 0.035, 0.035), 'wood'); b.add(box(0.26, 0.1, 0.1), 'straw', { at: [0.13, 0.74, 0], color: '#5a4730' }); b.add(coil(0.2, 0.03, 2, 2), 'rope', { at: [0.72, 0, 0.2] }); });
  for (const [x, z, s] of [[0, 0, 1]] as V3[]) void x, void z, void s;
  // a ladder up the south wall
  const lp = at(5.35, 1.8); b.at(lp, -0.42 + Math.PI / 2, () => { b.at([0, 0, 0], [-0.24, 0, 0], () => { for (const s of [-0.24, 0.24]) b.add(beam([s, 0, 0], [s * 0.9, 4.1, 0], 0.07, 0.05), 'wood.old'); for (let i = 0; i < 11; i++) b.add(cyl(0.022, 0.022, 0.46, 6), 'wood.old', { at: [-0.23, 0.3 + i * 0.36, 0], rot: [0, 0, -Math.PI / 2] }); }); });
}
void chain; void sheet; void sweep; void rrect; void crest;

/** The tarn's own furniture: the sexton's boat, a spruce that lost an argument with the bank, and three trout who know exactly where he fishes. */
export function tarn(b: Batch): void {
  const R = b.rng; b.node('boat', [9.6, -0.16, 2.7], 0.32, (n) => { rowboat(n, { len: 2.9, color: TAR_WARM, inside: '#a9784a', stripe: '#b23a2a', oars: true }); n.add(tube([[-0.5, 0.5, 0.1], [0.4, 0.92, 0.5], [1.0, 1.42, 1.15]], (t) => 0.018 * (1 - 0.75 * t) + 0.003, { around: 5 }), 'wood', { color: '#b98a4e' }); n.add(tube([[1.0, 1.42, 1.15], [1.08, 0.8, 1.3], [1.12, 0.16, 1.36]], 0.0035, { around: 3, smooth: false }), 'linen'); n.add(ball(0.05, 9), 'enamel', { at: [1.12, 0.18, 1.36], color: '#d23a22' }); });
  { const x = 7.7, z = 0.5, y = ground(x, z); b.add(log(1.25, 0.075, 0.065, { rng: R }), 'log.old', { at: [x, y + 0.4, z], rot: [0, 0, Math.PI / 2 + 0.08], ...MOSS, topAmount: 0.5 }); b.add(rope([x + 0.05, y + 0.72, z], [10.75, 0.22, 2.28], 0.018, 0.3), 'rope'); }
  // the drowned spruce: half bridge, half sculpture
  b.at([13.7, -0.12, 6.0], [0, -0.32, 0.15], () => { b.add(log(5.0, 0.27, 0.17, { rng: R, wob: 0.03, around: 14 }).rot(0, Math.PI, 0), 'bark.dark', { color: '#7d6d5e', ...MOSS, topAmount: 0.7 }); for (let i = 0; i < 9; i++) { const u = lerp(-2.1, 1.5, i / 8), a = R.range(-1.2, 1.2), l = R.range(0.35, 0.8); b.add(tube([[u, Math.cos(a) * 0.18, Math.sin(a) * 0.18], [u - 0.1, Math.cos(a) * (0.2 + l * 0.6), Math.sin(a) * (0.2 + l * 0.6)], [u - 0.26, Math.cos(a) * (0.2 + l), Math.sin(a) * (0.2 + l)]], (t) => 0.042 * (1 - 0.75 * t), { around: 5 }), 'bark.dark', { color: '#8a7b6b' }); } });
  for (let i = 0; i < 26; i++) { const a = R.next() * 6.28, q = R.range(0.8, 1.15), x = 9.6 + Math.cos(a) * 7.4 * q, z = 4.8 + Math.sin(a) * 4.5 * q, y = ground(x, z), r = R.range(0.16, 0.42); if (y > 0.12 || y < -0.8 || Math.hypot(x - 9.6, z - 2.7) < 1.9) continue; b.add(stone(r * 2, r * 1.2, r * 1.7, { rng: R, round: 0.75, detail: 2 }), 'rock', { at: [x, y + r * 0.2, z], rot: R.next() * 6, color: '#8a877c', top: 'moss', topAmount: y > -0.25 ? 0.5 : 0 }); }
  for (let k = 0; k < 3; k++) { const cx = [10.8, 12.4, 9.4][k], cz = [7.0, 4.4, 5.0][k], rx = [1.7, 1.5, 2.2][k], w = [0.33, -0.27, 0.22][k], s = [1, 0.8, 1.15][k]; b.node(`trout${k}`, [cx, -0.3, cz], 0, (n) => { n.add(tube([[0, 0, -0.42], [0, 0, -0.2], [0, 0, 0.1], [0, 0.0, 0.3], [0, 0, 0.42]], (t) => 0.014 + 0.085 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.02)) ** 0.8, { around: 8, seg: 10 }), 'ceramic', { color: '#6b5a34', scale: [s * 0.8, s * 1.1, s] }); n.add(extrude([[0, -0.02], [0.16, 0.12], [0.12, 0], [0.16, -0.12], [0, 0.02]], 0.012), 'ceramic', { at: [0, 0, -0.4 * s], rot: [0, Math.PI / 2, 0], color: '#8a5a2c' }); }, (o, t) => { const a = t * w + k * 2.1 + 0.5 * Math.sin(t * 0.31 + k); o.position.x = cx + Math.cos(a) * rx; o.position.z = cz + Math.sin(a) * rx * 0.62; o.position.y = -0.34 + 0.07 * Math.sin(t * 0.6 + k * 2); o.rotation.y = Math.atan2(-Math.sin(a) * rx * w, Math.cos(a) * rx * 0.62 * w) + 0.16 * Math.sin(t * 5.2 + k); }); }
}

/** Road edging: spruce poles, pegged down by parish work days. They stop wherever that year's money did. */
export function edging(b: Batch): void {
  const R = b.rng; for (const [k, road] of roads.entries()) for (const side of [-1, 1]) { let s = R.range(1.5, 4);
    while (s < road.length - 6) { const L = R.range(1.5, 2.5), run = noise2(s * 0.085 + k * 7, side * 3 + 11) > 0.42; if (!run) { s += 1.6; continue; }
      const sm = s + L / 2, q = road.at(sm), a0 = road.at(s), a1 = road.at(s + L), off = 1.62 + R.range(-0.04, 0.05), at = (p: { x: number; z: number; tx: number; tz: number }): [number, number] => [p.x - p.tz * side * off, p.z + p.tx * side * off], A = at(a0), Z = at(a1), M = at(q); s += L + 0.08;
      if (Math.hypot(Z[0] - A[0], Z[1] - A[1]) < L * 0.62) continue; if (plots.some((p) => p.kind !== 'path' && Math.hypot(p.x - M[0], p.z - M[1]) < 2.1) || (k === 1 && Math.abs(sm - BRIDGE.s) < 3.6) || Math.hypot(M[0] - GATE.x, M[1] - GATE.z) < 3.2 || Math.abs(M[0]) > 29 || Math.abs(M[1]) > 25) continue; if (roads.some((o, j) => j !== k && o.nearest(M[0], M[1]).d < 1.75) || road.nearest(M[0], M[1]).d < 1.4) continue;
      const r = R.range(0.085, 0.125), ya = ground(A[0], A[1]), yz = ground(Z[0], Z[1]), len = Math.hypot(Z[0] - A[0], Z[1] - A[1]); b.at([(A[0] + Z[0]) / 2, (ya + yz) / 2 + r * 0.45, (A[1] + Z[1]) / 2], [0, Math.atan2(-(Z[1] - A[1]), Z[0] - A[0]), Math.atan2(yz - ya, len)], () => { b.add(log(len, r, r * 0.86, { rng: R, wob: 0.015, around: 8 }), 'log.old', { color: '#8b7052', ...MOSS, topAmount: R.range(0, 0.5) }); for (const e of [-1, 1]) b.add(log(0.3, 0.04, 0.035, { around: 6 }), 'log.old', { at: [e * (len / 2 - 0.16), 0.06, r * 1.15], rot: [0, 0, Math.PI / 2 + 0.06 * e], color: '#7b6248' }); }); } }
}
