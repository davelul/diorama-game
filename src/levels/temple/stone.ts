/** Everything that is built rather than grown, poured into one Batch. Free of the engine, so it can be looked at (and counted) on its own. */
import * as THREE from 'three';
import { extrude, tube, type Batch, type V3 } from '@/kit';
import { HEADS, SUNKEN, TEMPLE, ground, toWorld } from './land';
import { JADE, JADE_TINT, dropShape, face, head } from './carve';
import { paving } from './masonry';
import { temple } from './temple';
import { sluice } from './sluice';
import { yawn } from './gates';
import { cascade, glowcaps, lamps, relics, tapir, type Trickle } from './props';
import { boat, wonders } from './wonders';
import { ELDER } from './isle';

/** where the tapir sleeps, and the little boat with a light in it that has been going round the front of the lagoon for longer than anybody remembers */
export const TAPIR = { x: -14.7, z: 6.9, yaw: 0.75 }, BOAT = { x: -10.3, z: 23.1, yaw: 1.25 };

export function build(b: Batch): { solids: V3[]; lips: Trickle[] } {
  const solids = paving(b); let lips: Trickle[] = []; b.at([TEMPLE.x, 0, TEMPLE.z], TEMPLE.rot, () => { temple(b); lips = cascade(b, TEMPLE.rot); }); sluice(b); yawn(b); relics(b); lamps(b);
  for (const k of HEADS) b.at([k.x, k.y, k.z], [k.tilt[0], k.yaw, k.tilt[1]], () => b.within(new THREE.Matrix4().makeScale(k.s, k.s, k.s), () => head(b, { moss: k.s > 1.5 ? 0.24 : 0.4, detail: k.s > 1.5 ? [140, 104] : [92, 68] })));
  b.at([SUNKEN.x, ground(SUNKEN.x, SUNKEN.z) - 0.25, SUNKEN.z], [SUNKEN.tilt[0], SUNKEN.yaw, SUNKEN.tilt[1]], () => b.within(new THREE.Matrix4().makeScale(SUNKEN.s, SUNKEN.s, SUNKEN.s), () => head(b, { moss: 0, color: '#9fb8a4', detail: [80, 60] })));
  b.at([TAPIR.x, ground(TAPIR.x, TAPIR.z) - 0.04, TAPIR.z], TAPIR.yaw, () => tapir(b)); b.node('boat', [BOAT.x, 0, BOAT.z], BOAT.yaw, boat); wonders(b);
  const w = (lx: number, lz: number, y: number): V3 => { const [x, z] = toWorld(lx, lz); return [x, y, z]; }, g0 = (x: number, z: number): V3 => [x, ground(x, z) - 0.02, z]; glowcaps(b, [w(-5.6, 3.3, 3.42), w(-3.4, 4.6, 3.42), w(-6.9, 2.6, 3.42), w(-4.3, 1.9, 6.02), w(-7.4, 6.4, 0.9), w(-3.5, 6.2, 0.9), w(7.6, 3.6, 3.42), w(8.9, 6.6, 0.72), g0(-8.4, -9.6), g0(-20.8, -2.0), g0(-22.6, 9.8), g0(-15.2, 5.4), g0(22.4, 6.6), g0(19.3, 0.6), g0(23.8, -10.4), g0(-23.4, 14.2), g0(9.0, 5.6), g0(24.8, 21.0), g0(-20.6, 21.0)]); return { solids, lips };
}
/** the eldest of them, as tall as the temple, in the flank of the island under the front of the lagoon. The shelf over its brow is its hat. A batch of its own: it hangs under the ground and casts no shadow on it */
export function elder(b: Batch): void {
  const { x, y, z, s } = ELDER; b.at([x, y, z], [0.10, 0, 0], () => b.within(new THREE.Matrix4().makeScale(s, s * 1.02, s * 0.92), () => { b.add(face(150, 110), 'limestone', { color: '#c3bea0', jitter: 0, top: 'moss', topAmount: 0.5 }); head(b, { moss: 0.9, cap: true, ears: true, face: false, color: '#b9b798' });
    // the third eye, let into the brow, and a fillet of gold under the hat: what is left of what they gave it
    b.at([0, 1.79, 0.80], [-0.20, 0, 0], () => { b.add(extrude(dropShape(0.30, 0.46, 16), 0.13, { bevel: 0.03 }), 'gold', { color: '#e9c063', jitter: 0 }); b.add(extrude(dropShape(0.21, 0.34, 16), 0.13, { bevel: 0.04 }), JADE, { at: [0, 0.03, 0.045], color: JADE_TINT, jitter: 0 }); });
    b.add(tube(Array.from({ length: 13 }, (_, i): V3 => { const q = (i / 6 - 1) * 0.74, h = 0.90 - 0.10 * (1 - (q / 0.74) ** 2); return [q, h + 1.18, 0.9 * Math.pow(Math.max(0, 1 - Math.abs(q) ** 3.1 - (h / 1.18) ** 3.1), 1 / 3.1) + 0.012]; }), 0.034, { around: 8 }), 'gold', { color: '#e9c063', jitter: 0 }); }));
}
