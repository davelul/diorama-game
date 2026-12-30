/** Everything that is built rather than grown, poured into one Batch. Free of the engine, so it can be looked at (and counted) on its own. */
import * as THREE from 'three';
import type { Batch, V3 } from '@/kit';
import { HEADS, SUNKEN, TEMPLE, ground, toWorld } from './land';
import { head } from './carve';
import { paving } from './masonry';
import { temple } from './temple';
import { sluice } from './sluice';
import { yawn } from './gates';
import { canoe, cascade, glowcaps, lamps, plateCamera, relics, tapir, type Trickle } from './props';

/** where the tapir sleeps, and where the photographer stood: opposite the great face, waiting for it to breathe out */
export const TAPIR = { x: -14.7, z: 6.9, yaw: 0.75 }, CAM = { x: -6.5, z: 22.5 }, CANOE = { x: -10.3, z: 23.1, yaw: 1.25 };

export function build(b: Batch): { solids: V3[]; lips: Trickle[] } {
  const solids = paving(b); let lips: Trickle[] = []; b.at([TEMPLE.x, 0, TEMPLE.z], TEMPLE.rot, () => { temple(b); lips = cascade(b, TEMPLE.rot); }); sluice(b); yawn(b); relics(b); lamps(b);
  for (const k of HEADS) b.at([k.x, k.y, k.z], [k.tilt[0], k.yaw, k.tilt[1]], () => b.within(new THREE.Matrix4().makeScale(k.s, k.s, k.s), () => head(b, { moss: k.s > 1.5 ? 0.24 : 0.4, detail: k.s > 1.5 ? [140, 104] : [92, 68] })));
  b.at([SUNKEN.x, ground(SUNKEN.x, SUNKEN.z) - 0.25, SUNKEN.z], [SUNKEN.tilt[0], SUNKEN.yaw, SUNKEN.tilt[1]], () => b.within(new THREE.Matrix4().makeScale(SUNKEN.s, SUNKEN.s, SUNKEN.s), () => head(b, { moss: 0, color: '#9fb8a4', detail: [80, 60] })));
  b.at([TAPIR.x, ground(TAPIR.x, TAPIR.z) - 0.04, TAPIR.z], TAPIR.yaw, () => tapir(b)); const g = HEADS[0]; b.at([CAM.x, ground(CAM.x, CAM.z), CAM.z], Math.atan2(g.x - CAM.x, g.z - CAM.z), () => plateCamera(b)); b.node('canoe', [CANOE.x, 0, CANOE.z], CANOE.yaw, canoe);
  const w = (lx: number, lz: number, y: number): V3 => { const [x, z] = toWorld(lx, lz); return [x, y, z]; }, g0 = (x: number, z: number): V3 => [x, ground(x, z) - 0.02, z]; glowcaps(b, [w(-5.6, 3.3, 3.42), w(-3.4, 4.6, 3.42), w(-6.9, 2.6, 3.42), w(-4.3, 1.9, 6.02), w(-7.4, 6.4, 0.9), w(-3.5, 6.2, 0.9), w(7.6, 3.6, 3.42), w(8.9, 6.6, 0.72), g0(-8.4, -9.6), g0(-20.8, -2.0), g0(-22.6, 9.8), g0(-15.2, 5.4), g0(22.4, 6.6), g0(19.3, 0.6), g0(23.8, -10.4), g0(-23.4, 14.2), g0(9.0, 5.6), g0(24.8, 21.0), g0(-20.6, 21.0)]); return { solids, lips };
}
