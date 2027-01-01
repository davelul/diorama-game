/**
 * What the arenas add to the floating island of kit/island.
 *   GOLD                                   a hue for crystals the kit does not have: amber with a white-gold tip
 *   const g = new Gems('fells', 'frost');  g.grow([x, y, z], 3);  g.halo(…);  group.add(g.build());     crystals on the land itself. They are meshes of their own, because whatever belongs to the island is left out while the camera cannot see past the edge (cull.ts)
 *   const p = new Passer(built.group, { … });  p.update(t)                                              somebody large who goes by outside, lower than the rim. Nobody friendly ever flies over the land
 */
import * as THREE from 'three';
import type { V3 } from '@/kit';
import { Air, CRYSTAL_HUES, Crystals, type CrystalHue, type IslandKit } from '@/kit/island';
import { Rng } from '@/core/rng';

const HUES = CRYSTAL_HUES as unknown as Record<string, { deep: string; body: string; tip: string; glow: string }>;
HUES.gold ??= { deep: '#b05a10', body: '#ffb92e', tip: '#fff6c8', glow: '#ffcf5a' };
export const GOLD = 'gold' as CrystalHue;
export const glowOf = (h: CrystalHue): string => HUES[h].glow;

export class Gems {
  readonly crystals: Crystals; readonly air = new Air(); readonly rng: Rng; private made: THREE.Mesh[] = [];
  constructor(seed: string, readonly hue: CrystalHue) { this.rng = new Rng('gems ' + seed); this.crystals = new Crystals(this.rng); }
  /** a family that has come up through the ground. `h` = height of the tallest, `light` = its halo */
  grow(at: V3, h: number, o: { dir?: V3; r?: number; n?: number; spread?: number; light?: number } = {}): this { const r = o.r ?? h * 0.15; this.crystals.cluster({ at: [at[0], at[1] - 0.12 * h, at[2]], dir: o.dir ?? [0, 1, 0], r, len: h, n: o.n ?? 6, spread: o.spread ?? 0.55, glow: 0 }); if (o.light !== 0) this.air.halo(at[0], at[1] + h * 0.45, at[2], h * 1.1, glowOf(this.hue), o.light ?? 0.7); return this; }
  one(at: V3, dir: V3, r: number, len: number, hot = 1): this { this.crystals.one(at, dir, r, len, 0, hot); return this; }
  halo(x: number, y: number, z: number, size: number, k = 0.7, color = glowOf(this.hue)): this { this.air.halo(x, y, z, size, color, k); return this; }
  build(): THREE.Group { const g = new THREE.Group(); g.name = 'gems'; const c = this.crystals.build(this.hue); c.frustumCulled = true; this.made.push(c); g.add(c); if (this.air.count) { const a = this.air.build(); this.made.push(a); g.add(a); } for (const m of this.made) m.userData.noContact = true; return g; }
  dispose(): void { for (const m of this.made) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.made.length = 0; }
}
/** the same from `dress(kit)`, for what stands outside on the rock */
export function stand(k: IslandKit, at: V3, h: number, r = 1, dir: V3 = [0, 1, 0]): void { k.crystals.cluster({ at: [at[0], at[1] - 0.25, at[2]], dir, r: 0.16 * h * r, len: h, n: 6, spread: 0.5 }); k.air.halo(at[0], at[1] + h * 0.45, at[2], h * 1.1, k.glow, 0.7); }

export interface Way { /** half axes of its way round the island, units */ rx: number; rz: number; /** height, and how much it rises and sinks */ y: number; lift?: number; /** seconds for one round; negative = the other way */ every: number; /** where on the way it is at the start, 0..1 */ from?: number; /** how far it leans into the turn */ bank?: number }
/** goes round the island on an ellipse, head first (+Z of its group), well outside and under the rim */
export class Passer {
  constructor(readonly group: THREE.Object3D, private w: Way) { group.userData.noFit = group.userData.noContact = true; group.traverse((o) => { o.castShadow = false; o.userData.noFit = o.userData.noContact = true; }); group.rotation.order = 'YXZ'; }
  update(t: number): void { const w = this.w, a = (t / w.every + (w.from ?? 0)) * 6.2832, s = Math.sign(w.every), x = Math.sin(a) * w.rx, z = Math.cos(a) * w.rz, dx = Math.cos(a) * w.rx * s, dz = -Math.sin(a) * w.rz * s, b = t * 0.21; this.group.position.set(x, w.y + (w.lift ?? 1.5) * Math.sin(b), z); this.group.rotation.set(-0.05 * (w.lift ?? 1.5) * Math.cos(b), Math.atan2(dx, dz), (w.bank ?? 0.12) * -s); }
}
/** where a node of a batch stood before anything moved it: nodes carry the place of the frame they were made in, so an animation has to add to it */
export const rest = (o: THREE.Object3D): THREE.Vector3 => (o.userData.rest as THREE.Vector3 | undefined) ?? (o.userData.rest = o.position.clone());
