/** Stand-in dioramas for balance runs: one, two or three roads, automatic plots. Real defs are used instead where they exist. */
import { Path, type P2 } from '@/sim/path';
import type { LevelDef, MechDef, PlotDef } from '@/levels/types';
import { CAMPAIGN } from '@/content/rosters';
import type { LevelId } from '@/sim/types';

const ROADS: { paths: P2[][]; air: P2[][]; lamp: P2; spawn: P2 }[] = [
  { paths: [[[-30.4, -20], [-16, -18], [-6, -8], [-12, 2], [-4, 10], [6, 6], [8, -4], [2, -14]]], air: [[[-30.4, 10], [-10, 14], [2, -14]]], lamp: [2, -14], spawn: [-2, 0] },
  { paths: [[[-30.4, -16], [-18, -14], [-14, -2], [-20, 8], [-8, 14], [2, 6], [0, -4], [8, -10], [4, -18]], [[30.4, 18], [20, 14], [14, 4], [20, -6], [10, 14], [2, 6], [0, -4], [8, -10], [4, -18]]], air: [[[30.4, -4], [18, 6], [4, -18]], [[-30.4, 14], [-10, 4], [4, -18]]], lamp: [4, -18], spawn: [-4, -2] },
  { paths: [[[-30.4, 14], [-18, 16], [-8, 8], [-16, -2], [-8, -8], [0, 0], [6, -8], [0, -18]], [[30.4, 12], [20, 16], [10, 10], [16, 0], [8, 2], [0, 0], [6, -8], [0, -18]], [[2, 26.4], [4, 18], [-2, 12], [4, 6], [0, 0], [6, -8], [0, -18]]], air: [[[-30.4, -6], [-14, 2], [0, -18]], [[30.4, -8], [14, 4], [0, -18]]], lamp: [0, -18], spawn: [0, -6] },
];
const LAYOUT: Record<string, number> = { cove: 0, mill: 1, stave: 1, aurora: 1, garden: 1, temple: 1, oasis: 2, raincity: 2, forge: 1, aquarium: 1, clouds: 1, workshop: 2 };
const none = { en: '', no: '' };
const MECHS: MechDef[][] = [
  [{ id: 'tide', name: none, desc: none, kind: 'periodic', x: 0, z: 0, cd: 34, warn: 4, dur: 4, shapes: [{ path: 0, from: 45, to: 58 }], effect: { burst: 30, slow: 0.5, push: 1.6, air: false } }],
  [{ id: 'bell', name: none, desc: none, kind: 'interact', x: 4, z: 0, cd: 40, warn: 0.8, dur: 0.5, shapes: ['all'], effect: { stun: 2.2 } }],
  [{ id: 'storm', name: none, desc: none, kind: 'periodic', x: 0, z: 0, cd: 32, warn: 3, dur: 6, shapes: ['all'], effect: { dps: 4, slow: 0.6 } }],
];
export function standIn(id: Exclude<LevelId, 'testbed'>, index: number): LevelDef {
  const R = ROADS[LAYOUT[id]], P = R.paths.map((p) => new Path(p, 3)); const plots: PlotDef[] = []; const far = (x: number, z: number): number => Math.min(...P.map((p) => p.nearest(x, z).d));
  // greedy: best covered free spots beside the road, spread out in neighbourhoods
  const cand: { x: number; z: number; v: number }[] = [];
  for (let x = -26; x <= 26; x += 1) for (let z = -22; z <= 22; z += 1) { const d = far(x, z); if (d < 3 || d > 4.6 || Math.hypot(x - R.lamp[0], z - R.lamp[1]) < 3) continue; let v = 0; for (const p of P) for (let s = 8; s < p.length; s += 1) { const c = p.at(s); if ((c.x - x) ** 2 + (c.z - z) ** 2 < 81) v += 1 / P.length; } cand.push({ x, z, v }); }
  while (plots.length < 13 && cand.length) {
    let b = 0; for (let i = 1; i < cand.length; i++) if (cand[i].v > cand[b].v) b = i; const c = cand[b]; plots.push({ x: c.x, z: c.z, kind: 'std', bonus: plots.length % 5 === 4 ? 'high' : undefined });
    for (const o of cand) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < 4) o.v = -1; else if (d < 9) o.v *= 0.85; } for (let i = cand.length - 1; i >= 0; i--) if (cand[i].v < 0) cand.splice(i, 1);
  }
  for (const p of P) for (const f of P.length === 1 ? [0.35, 0.72] : [0.4]) { const q = p.at(p.length * f); plots.push({ x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' }); }
  return { id, index, name: { en: id, no: id }, place: none, blurb: none, bounds: { type: 'rect', hx: 30, hz: 26, r: 3 }, height: () => 0, waterY: null, colliders: [], paths: R.paths.map((pts) => ({ pts, width: 3 })), airPaths: R.air.map((pts) => ({ pts, width: 4 })), plots, lamp: { x: R.lamp[0], z: R.lamp[1], y: 3 }, spawn: { x: R.spawn[0], z: R.spawn[1] }, mechs: MECHS[LAYOUT[id]], ...CAMPAIGN[id], camera: { yaw: 0, pitch: 48, dist: 46 } };
}
