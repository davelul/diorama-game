/**
 * What both arenas change on the stone under them, in `dress` of kit/island. An arena is so wide that the kit's rule for the rim (a fifth of the width) gives it a saw of equally long teeth; here the rim is short, comes in crowds, and only the named points, the veins and the outcrops reach deep.
 * And a fall as wide as a beach leaves its bed inside the water, not at the stone in front of it.
 */
import * as THREE from 'three';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import type { IslandKit, Peak } from '@/kit/island';
import { LAYER } from '@/render/shared';
import type { InView } from '../kit/cull';

interface Stone { planes: number[]; c: [number, number, number]; moss: number }
/** `half`: half width of the arena · `keep`: places on the edge whose stone stays as long as it was (crystal runs there) · `short`: shortest and longest share of its length that is left elsewhere */
export function skirt(k: IslandKit, o: { half: number; peaks: Peak[]; keep: [number, number][]; short?: [number, number]; seed?: number }): void {
  const H = o.half, [s0, s1] = o.short ?? [0.34, 0.66], top = -1.6, sd = o.seed ?? 3, all = (k.rocks as unknown as { blocks?: Stone[] }).blocks ?? [];
  for (const b of all) { const [x, y, z] = b.c; if (y > -4.4 || b.moss === 1) continue; const ax = Math.abs(x), az = Math.abs(z), inl = H - Math.max(ax, az); if (inl > 17 || inl < -3) continue;
    let pk = 0; for (const p of o.peaks) { const q = 1 - Math.hypot(x - p.x, z - p.z) / (p.r * 1.25); if (q > 0) pk = Math.max(pk, p.h * Math.pow(q, 1.25)); } let near = smooth(0.55, 1.15, pk / (0.3 * H)); for (const p of o.keep) near = Math.max(near, smooth(9, 5, Math.hypot(p[0] - x, p[1] - z)));
    const wave = smooth(0.34, 0.68, noise2(x * 0.055 + sd, z * 0.055 + sd * 1.7)), s = lerp(lerp(s0, s1, wave), 1, near); if (s > 0.98) continue;
    // squeezed upward and stood up again: y' = top + s (y - top), and the lean it had over its old length is taken back with it
    const ix = ax > az ? -Math.sign(x) : 0, iz = ax > az ? 0 : -Math.sign(z), c = 0.62 - 0.5 * s, P = b.planes;
    for (let i = 0; i < P.length; i += 4) { const nx = P[i], ny = P[i + 1], nz = P[i + 2], m = (ny - c * (nx * ix + nz * iz)) / s, d = P[i + 3] - ny * top + m * top, l = Math.hypot(nx, m, nz); P[i] = nx / l; P[i + 1] = m / l; P[i + 2] = nz / l; P[i + 3] = d / l; }
    b.c[0] += ix * c * (y - top); b.c[2] += iz * c * (y - top); b.c[1] = top + s * (y - top); }
}

/** the i-th fall of the island starts `back` units inside the edge and a hand over the water, so that no stone of the lip shows through it; its foot is wrapped in `n` clouds */
export function pour(k: IslandKit, i: number, o: { back?: number; up?: number; n?: number; size?: number } = {}): void {
  const f = k.spill.falls[i]; if (!f) return; const b = 0.75 + (o.back ?? 0.5); f.x -= f.nx * b; f.z -= f.nz * b; f.y += o.up ?? 0.05; f.lead = 0.95 * (f.speed ?? 1.3) /* begins as a few pale strands on the water and gathers */;
  const n = o.n ?? Math.max(3, Math.round(f.width * 0.5)), v = f.speed ?? 1.3, H = f.y - f.bottomY; for (let j = 0; j < n; j++) { const u = ((j + 0.5) / n - 0.5) * (f.width + 3) + k.rng.range(-0.8, 0.8), q = 0.62 + 0.30 * clamp01(noise2(j * 0.9, i * 3.1) * 1.2), t = Math.sqrt((2 * H) / 6.5) * Math.sqrt(q), s = (o.size ?? 3.2) * k.rng.range(0.75, 1.25); k.air.mist(f.x + f.nx * (v * t + 0.8) - f.nz * u, f.y - H * q, f.z + f.nz * (v * t + 0.8) + f.nx * u, s, 0.95); }
}
/** Over the lip the sheet is still the sea: it gathers out of the water without an edge, in its blue, and only what falls breaks into white. Call when the island has been built; changes the falls below `root` */
export function lip(root: THREE.Object3D): void {
  root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial; if (o.name !== 'island-spill' || !m?.isShaderMaterial) return; let f = m.fragmentShader;
    for (const [from, to] of [
      ['smoothstep(-0.85, -0.12, vF.y + (n1 - 0.5) * 0.7)', 'smoothstep(-0.92, -0.06, vF.y + (texture2D(tLace, vec2(u * 0.11 + L * 0.3, 0.37 + uTime * 0.02)).a - 0.5) * 0.5)'],
      // nor has it sides before it falls: the ruled white edge belongs to the drop
      ['* smoothstep(-px, px, fray) *', '* mix(smoothstep(0.0, min(2.4, hw * 0.8), side - 1.1 * (1.0 - texture2D(tLace, vec2(vF.y * 0.21 + L * 0.3, 0.61 + uTime * 0.02)).a) * min(1.0, hw * 0.4)), smoothstep(-px, px, fray), smoothstep(-0.05, 0.40, vF.y)) *'],
      ['smoothstep(px * 2.5, px * 0.5, fray) * 0.6', 'smoothstep(px * 2.5, px * 0.5, fray) * 0.6 * smoothstep(0.12, 0.85, vF.y)'],
      ['vec3 foam = vec3(0.97, 0.985, 1.0)', 'white = mix(0.0, white, smoothstep(-0.20, 0.42, vF.y + (n0 - 0.5) * 0.3)); vec3 foam = vec3(0.97, 0.985, 1.0)'],
    ] as const) if (f.includes(from)) f = f.replace(from, to);
    m.fragmentShader = f; });
}
/**
 * InView puts everything on the edge of an arena into the pass of solid things. Falls, mist and halos do not belong there: they were drawn twice, and the falls hid the water they run out of.
 * They are taken out of its hands here and follow the wall of rock instead. Call `update` after that of `seen`.
 */
export function spare(seen: InView): { update(): void } {
  const rim = (seen as unknown as { rim?: THREE.Object3D[] }).rim ?? [], solid = 1 << LAYER.OPAQUE, mine = rim.filter((o) => !(o.layers.mask & solid)), wall = rim.find((o) => o.name === 'strata');
  for (const o of mine) rim.splice(rim.indexOf(o), 1);
  return { update() { const on = !wall || (wall.layers.mask & solid) !== 0; for (const o of mine) o.visible = on; } };
}
/** Plants and stones have stand-ins that only cast shadows. They have no colours per instance, and for that alone the warm-up would make one more shader of each kind that nobody ever sees. White ones for all of them, from one list. Call after `InView.add`. */
export function thrift(root: THREE.Object3D): void {
  const all: THREE.InstancedMesh[] = []; let n = 0; root.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh && !m.instanceColor && m.name.endsWith('-shadow') && !m.name.startsWith('batch:')) { all.push(m); n = Math.max(n, m.instanceMatrix.count); } });
  const white = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); for (const m of all) m.instanceColor = white;
}
/** Birds of the kit are instances that move: InView must not take them over (it would put them back where they were built, and show them only while the middle of the island is in the picture). Call before `InView.add`. */
export function wild(root: THREE.Object3D): void { root.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && o.parent?.name === 'flock') { o.userData.keep = o.userData.noContact = true; o.castShadow = false; } }); }
