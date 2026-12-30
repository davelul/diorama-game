/**
 * Where they come from. Left: an old road tunnel the hill has grown over. Right: a head whose people were famous for holding their breath, and who yawned, once, at the wrong moment; the road goes down its throat.
 * In the air: a hollow kapok on the right bank and a paper nest over the basin. Positions are in land.ts.
 */
import type { Engine } from '@/render/engine';
import { Batch, ball, box, prism, tube } from '@/kit';
import { placeGates, type GateSet } from '@/kit/gates';
import type { LevelDef } from '../types';
import { LIME_COOL, brow, disc, ripple, rr } from './carve';
import { MOUTHS, ground, roadY } from './land';
import { tone } from './masonry';

const W = 2.9, H = 2.3;
/** the same face as on the sluice, wide awake for once: lids shut, cheeks round, and a mouth one can drive through. Frame: threshold at the origin, +Z the way out */
export function yawn(b: Batch): void {
  const R = b.rng, M = MOUTHS[1], y = roadY(1, M.s), S = 'limestone', pale = '#d9cfb1'; b.at([M.at[0], y, M.at[1]], Math.atan2(M.out[0], M.out[1]), () => {
    // what the face is carved out of: two shoulders that stand in the lagoon, a roof over the throat
    for (const s of [-1, 1]) { b.add(box(1.5, 6.4, 2.5, { bevel: 0.16, wobble: 0.03, rng: R }), S, { at: [s * (W / 2 + 0.78), 0.55, -1.12], color: LIME_COOL, top: 'moss', topAmount: 0.5 }); b.add(box(1.05, 2.6, 1.3, { bevel: 0.14, wobble: 0.03, rng: R }), S, { at: [s * (W / 2 + 0.62), -1.32, 0.2], color: '#a7ab8d', top: 'moss', topAmount: 0.3 }); }
    for (const s of [-1, 1]) b.add(box(1.3, 1.5, 1.0, { bevel: 0.1 }), S, { at: [s * 2.12, 2.5, -0.1], color: '#a7ab8d' });
    b.add(box(W + 2.6, 1.9, 2.4, { bevel: 0.14 }), S, { at: [0, H + 1.12, -1.1], color: LIME_COOL });
    for (const s of [-1, 1]) { b.add(ball(1.28, 30), S, { at: [s * 2.56, 1.28, 0.12], scale: [0.86, 1.04, 0.78], color: pale, jitter: 0.02, top: 'moss', topAmount: 0.22 }); b.at([s * 2.66, 1.22, 1.02], [0, s * 0.16, 0], () => b.add(disc(0.56, 0.12, 24, 2), S, { color: '#cfc5a5', jitter: 0 })); }
    b.add(tube([[-1.62, -0.35, 0.22], [-1.68, 0.7, 0.36], [-1.58, 1.6, 0.46], [-1.18, 2.24, 0.54], [-0.55, 2.52, 0.6], [0, 2.58, 0.62], [0.55, 2.52, 0.6], [1.18, 2.24, 0.54], [1.58, 1.6, 0.46], [1.68, 0.7, 0.36], [1.62, -0.35, 0.22]], (t) => 0.22 + 0.09 * Math.sin(Math.PI * t), { around: 12, seg: 36 }), S, { color: '#e2d8ba', jitter: 0, top: 'none' });
    b.add(box(5.5, 2.4, 0.9, { bevel: 0.1 }), S, { at: [0, H + 1.45, 0.0], color: '#cbc1a3', jitter: 0 }); b.add(brow(5.6, 2.45, 0.9, 100, 56), S, { at: [0, H + 0.28, 0.42], color: pale, jitter: 0, top: 'moss', topAmount: 0.15 });
    for (const s of [-1, 1]) b.at([s * 2.86, H + 1.5, -0.1], [0, (s * Math.PI) / 2, 0], () => b.add(disc(0.8, 0.3, 26, 2), S, { color: '#d5cbad' }));
    [[2.95, 0.98, 0.44], [2.2, 0.78, 0.4], [1.4, 0.56, 0.38]].reduce((q, [w, d, h]) => { b.add(prism(rr(w, d, 0.24), h, { bevel: 0.09 }), S, { at: [0, q, -0.25], color: tone(R), top: 'moss', topAmount: 0.75 }); return q + h - 0.01; }, H + 2.6); b.at([0, H + 2.62, 0.74], 0, () => ripple(b, 1.1, { rings: 2, depth: 0.12 }));
  });
}
export const gates = (engine: Engine, def: LevelDef): GateSet => placeGates(engine, def, { ground, own: [1], looks: [
  { rock: '#a9ab8c', stone: '#d8cfb0', bulk: [1.7, 1.9], sign: 1, signAt: [0.3, 0, 0.6], lamp: false, seed: 5 },
  { signAt: [0.9, 0, 0.5], sign: -1, lamp: false },
  { wood: '#8a7458', signAt: [0, 0, 0], seed: 2 },
  { wood: '#6a4c34', seed: 4 },
] });
