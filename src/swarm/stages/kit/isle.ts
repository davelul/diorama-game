/**
 * What the arenas add to the floating island of kit/island.
 *   GOLD                                   a hue for crystals the kit does not have: amber with a white-gold tip
 *   const g = new Gems('fells', 'frost');  g.grow([x, y, z], 3);  g.halo(…);  group.add(g.build());     crystals on the land itself. They are meshes of their own, because whatever belongs to the island is left out while the camera cannot see past the edge (cull.ts)
 *   dress: (k) => sculpt(k, 0.7, [{ x: 18, z: 56, r: 30, k: 1.9 }], VEINS)                                  the fringe of stone under the edge in long waves: nearly bare here, twice as deep there, so that the root gathers toward its keel and is no comb
 *   const p = new Passer(built.group, { … });  p.update(t)                                              somebody large who goes by outside, lower than the rim. Nobody friendly ever flies over the land
 */
import * as THREE from 'three';
import type { V3 } from '@/kit';
import { Air, CRYSTAL_HUES, Crystals, type CrystalHue, type IslandKit, type IslandOpts } from '@/kit/island';
import { lerp, noise2, smooth } from '@/core/math';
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

type Peak = NonNullable<IslandOpts['peaks']>[number];
/** the points you name, and between them as many short ones as it takes to leave no flat ceiling to look at from below (a level of 112 units has a lot of underside) */
export function under(main: Peak[], seed: string, o: { h?: number; step?: number; half?: number } = {}): Peak[] {
  const R = new Rng(seed), P = [...main], step = o.step ?? 17, half = o.half ?? 38, n = Math.floor(half / step); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = i * step + (j % 2 ? step * 0.25 : -step * 0.25) + R.range(-2.4, 2.4), z = j * step + R.range(-2.4, 2.4), h = (o.h ?? 17) * R.range(0.72, 1.18), r = step * R.range(0.86, 1.06); if (!main.some((k) => Math.hypot(k.x - x, k.z - z) < k.r * 0.52 + 3)) P.push({ x, z, h, r }); } return P;
}
export interface Wave { /** a place near the edge */ x: number; z: number; /** how far it is felt */ r: number; /** how deep the stones hang there, as a share of what the kit gives them */ k: number }
/**
 * Call it from `dress`: every stone that hangs under the edge (not the lip, not the points of the root further in) is drawn out or shortened from its own top, `all` everywhere and the waves on top of it. Short ones are set upright, so that no slab sticks out.
 * `veins`: where crystal runs through the flank (IslandOpts.veins): there the stones stay as they are, for the crystals have been set in them already
 */
export function sculpt(kit: IslandKit, all: number, waves: Wave[], veins: readonly [number, number][] = [], half = 56): void {
  const B = (kit.rocks as unknown as { blocks?: { planes: number[]; c: V3; R: number; lid: number; bob: number }[] }).blocks; if (!B) return; const tops = new Map<V3, number>(), new0 = new Map<V3, V3>(); for (const b of B) tops.set(b.c, Math.max(tops.get(b.c) ?? -99, b.lid));
  const share = (x: number, z: number): number => { let k = all * (0.78 + 0.44 * noise2(x * 0.055 + 3, z * 0.055 + 8)); for (const w of waves) k = lerp(k, w.k, smooth(w.r, w.r * 0.3, Math.hypot(x - w.x, z - w.z))); for (const [vx, vz] of veins) k = lerp(k, 1, smooth(11, 6, Math.hypot(x - Math.max(-half, Math.min(half, vx)), z - Math.max(-half, Math.min(half, vz))))); return lerp(k, 1, smooth(11, 17, half - Math.max(Math.abs(x), Math.abs(z)))); };
  for (const b of B) {
    const y0 = tops.get(b.c)!, [x, y, z] = b.c, inn = half - Math.max(Math.abs(x), Math.abs(z)); if (y0 > -0.8 || b.bob || inn < -3 || inn > 17) continue;
    // y is stretched by k from the top of the stone; what leans in under the island leans as much as before for every unit it still has
    const k = share(x, z), u = Math.sign(x) * (Math.abs(x) / half) ** 8, v = Math.sign(z) * (Math.abs(z) / half) ** 8, l = Math.hypot(u, v) || 1, nx = u / l, nz = v / l, s = k < 1 ? 0.85 * (1 / k - 1) : 0, P = b.planes;
    for (let i = 0; i < P.length; i += 4) { const a = P[i], n = P[i + 1] / k, c = P[i + 2], q = s * (a * nx + c * nz), d = P[i + 3] - P[i + 1] * y0 + n * y0 + q * y0, m = 1 / Math.hypot(a, n + q, c); P[i] = a * m; P[i + 1] = (n + q) * m; P[i + 2] = c * m; P[i + 3] = d * m; }
    b.R *= Math.max(1, k) * 1.08; b.lid = y0 + (b.lid - y0) * k; const t = (y0 - y) * k; new0.set(b.c, [x + nx * s * t, y0 - t, z + nz * s * t]);
  }
  for (const [c, q] of new0) { c[0] = q[0]; c[1] = q[1]; c[2] = q[2]; }
}

/** Call it from `dress`: of the tufts and little flowers the kit sets on everything green only a share `keep` stays; on snow (or sand) they are specks that flicker, and the cap under them is a calm shape without */
export function calmTurf(kit: IslandKit, keep = 0): void { const p = kit.paint as unknown as { col?: number[]; idx?: number[] }; if (!p.col || !p.idx) return; const c = p.col, a = p.idx, out: number[] = [], tuft = (i: number): boolean => Math.abs(c[i * 4 + 3] - 0.18) < 1e-6; for (let i = 0; i < a.length; i += 3) if (!(tuft(a[i]) || tuft(a[i + 1]) || tuft(a[i + 2])) || ((a[i] >> 4) * 0.618) % 1 < keep) out.push(a[i], a[i + 1], a[i + 2]); a.length = 0; for (const i of out) a.push(i); }

/** Call it from `dress` of an island where nothing green grows: takes the creepers off the rock again and gives back where each one hung [place, outward x, outward z, how long], so that something else can hang there */
export function takeVines(kit: IslandKit): [V3, number, number, number][] {
  const p = kit.paint as unknown as { pos?: number[]; nor?: number[]; col?: number[]; how?: number[]; idx?: number[] }, out: [V3, number, number, number][] = []; if (!p.pos || !p.nor || !p.col || !p.how || !p.idx) return out;
  // in the kit a creeper is the only thing of leaf whose faces look out and a third up; its stem starts with two points that do not sway, and its faces look a fifth up
  const P = p.pos, N = p.nor, n = P.length / 3, leaf = (i: number): boolean => p.how![i * 2 + 1] === 0 && p.col![i * 4 + 3] <= 0.3501, stem = (i: number): boolean => leaf(i) && Math.abs(N[i * 3 + 1] - 0.19612) < 1e-3, blade = (i: number): boolean => leaf(i) && N[i * 3 + 1] > 0.33 && N[i * 3 + 1] < 0.38, gone = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (stem(i) || blade(i)) { gone[i] = 1; if (stem(i) && Math.abs(p.col[i * 4 + 3] - 0.05) < 1e-6 && i + 1 < n && stem(i + 1) && Math.abs(p.col[i * 4 + 7] - 0.05) < 1e-6) { let low = P[i * 3 + 1]; for (let j = i + 2; j < n && p.col[j * 4 + 3] > 0.05 && leaf(j); j++) if (stem(j)) low = P[j * 3 + 1]; const l = Math.hypot(N[i * 3], N[i * 3 + 2]) || 1; out.push([[(P[i * 3] + P[i * 3 + 3]) / 2, P[i * 3 + 1], (P[i * 3 + 2] + P[i * 3 + 5]) / 2], N[i * 3] / l, N[i * 3 + 2] / l, P[i * 3 + 1] - low]); i++; gone[i] = 1; } }
  const a = p.idx, keep: number[] = []; for (let i = 0; i < a.length; i += 3) if (!gone[a[i]] && !gone[a[i + 1]] && !gone[a[i + 2]]) keep.push(a[i], a[i + 1], a[i + 2]); a.length = 0; for (const i of keep) a.push(i); return out;
}

/** Call it from `dress`: the halos of the crystals under the rim drawn in, so that no round disc hangs on the sky behind them; only the light close to the stone is left */
export function quiet(kit: IslandKit, size = 0.66, light = 0.75): void { const a = kit.air as unknown as { how?: number[]; col?: number[]; at?: number[] }; if (a.how && a.col && a.at) for (let i = 0; i * 4 < a.how.length; i++) if (a.how[i * 4] === 0 && a.at[i * 4 + 1] < -3) { a.at[i * 4 + 3] *= size; a.col[i * 4 + 3] *= light; } }

/** Call it from `dress`: the bare roots that feel their way out of the rock in other colours than the brown of a warm place */
export function rootTone(kit: IslandKit, color: string, end: string): void {
  const p = kit.paint as unknown as { col?: number[]; how?: number[] }; if (!p.col || !p.how) return; const C = p.col, a = new THREE.Color('#8d6d5e'), b = new THREE.Color('#6a5470'), x = new THREE.Color(color), y = new THREE.Color(end), dr = b.r - a.r, dg = b.g - a.g, db = b.b - a.b, l = dr * dr + dg * dg + db * db;
  for (let i = 0; i * 4 < C.length; i++) { if (p.how[i * 2 + 1] !== 1) continue; const r = C[i * 4] - a.r, g = C[i * 4 + 1] - a.g, e = C[i * 4 + 2] - a.b, t = (r * dr + g * dg + e * db) / l; if (t < -0.01 || t > 1.01 || Math.hypot(r - dr * t, g - dg * t, e - db * t) > 1e-4) continue; C[i * 4] = lerp(x.r, y.r, t); C[i * 4 + 1] = lerp(x.g, y.g, t); C[i * 4 + 2] = lerp(x.b, y.b, t); }
}

export interface Way { /** half axes of its way round the island, units */ rx: number; rz: number; /** height, and how much it rises and sinks */ y: number; lift?: number; /** seconds for one round; negative = the other way */ every: number; /** where on the way it is at the start, 0..1 */ from?: number; /** how far it leans into the turn */ bank?: number }
/** goes round the island on an ellipse, head first (+Z of its group), well outside and under the rim */
export class Passer {
  constructor(readonly group: THREE.Object3D, private w: Way) { group.userData.noFit = group.userData.noContact = true; group.traverse((o) => { o.castShadow = false; o.userData.noFit = o.userData.noContact = true; }); group.rotation.order = 'YXZ'; }
  update(t: number): void { const w = this.w, a = (t / w.every + (w.from ?? 0)) * 6.2832, s = Math.sign(w.every), x = Math.sin(a) * w.rx, z = Math.cos(a) * w.rz, dx = Math.cos(a) * w.rx * s, dz = -Math.sin(a) * w.rz * s, b = t * 0.21; this.group.position.set(x, w.y + (w.lift ?? 1.5) * Math.sin(b), z); this.group.rotation.set(-0.05 * (w.lift ?? 1.5) * Math.cos(b), Math.atan2(dx, dz), (w.bank ?? 0.12) * -s); }
}
/** where a node of a batch stood before anything moved it: nodes carry the place of the frame they were made in, so an animation has to add to it */
export const rest = (o: THREE.Object3D): THREE.Vector3 => (o.userData.rest as THREE.Vector3 | undefined) ?? (o.userData.rest = o.position.clone());
