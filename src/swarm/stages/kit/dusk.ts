/**
 * Night for the scenery, evening for the figures. The ground, the houses and the trees get their own set of light colours: darker, and with the pigments drained toward moon-blue,
 * while pests, heroes, shots and crates stay in the light of the atmosphere and therefore stand out. Lamps are untouched: where one shines, the grass is green again.
 *   const dusk = new Dusk(engine, { … }).add(group);   …   update: dusk.update(day);   …   dispose: dusk.dispose();
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { CEL_UNIFORMS } from '@/render/cel';
import { smooth } from '@/core/math';

export interface DuskLook { /** when it falls, when it lifts (day 0..1) */ from: [number, number]; to: [number, number]; /** full light and shade as shares of what the figures get */ light: number; shade: number; /** what pigments drain into, linear, and how far */ hue: [number, number, number]; wash: number; /** colour of the moon on scenery */ moon: [number, number, number] }
export const DUSK: DuskLook = { from: [0.09, 0.25], to: [0.79, 0.87], light: 0.5, shade: 0.4, hue: [0.46, 1.0, 1.62], wash: 0.6, moon: [0.9, 1.0, 1.06] };
const KEYS = ['uCelKey', 'uCelShade', 'uCelLow', 'uCelAir', 'uCelGlint', 'uCelWash', 'uCelSky', 'uCelGround'] as const;
const mats = (o: THREE.Object3D): Set<THREE.Material> => { const all = new Set<THREE.Material>(); o.traverse((c) => { const m = (c as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) all.add(x); }); return all; };

export class Dusk {
  readonly look: DuskLook; private light: Record<string, THREE.IUniform> = {}; /** the table under the diorama: darker still, a lamp-lit wood would outshine the moon */ private room: Record<string, THREE.IUniform> = {}; private mats: THREE.Material[] = []; private table: THREE.Material[] = []; private frame = 0; /** 0 evening … 1 night */ k = 0;
  constructor(private engine: Engine, look: Partial<DuskLook> = {}) { this.look = { ...DUSK, ...look }; for (const n of KEYS) { this.light[n] = { value: (CEL_UNIFORMS[n].value as THREE.Color).clone() }; this.room[n] = { value: (CEL_UNIFORMS[n].value as THREE.Color).clone() }; } this.table = [...mats(engine.backdrop.group)]; }
  /** everything under `o` belongs to the scenery */
  add(o: THREE.Object3D): this { this.mats = [...new Set([...this.mats, ...mats(o)])]; o.userData.dusk = this; return this; }
  private lit(list: THREE.Material[], to: Record<string, THREE.IUniform>): void { // built-in materials get their uniforms when they are first compiled, so this is asked again now and then
    for (const m of list) { const u = (m as THREE.ShaderMaterial).isShaderMaterial ? (m as THREE.ShaderMaterial).uniforms : (this.engine.renderer.properties.get(m) as { uniforms?: Record<string, THREE.IUniform> }).uniforms; if (u?.uCelShade && u.uCelShade !== to.uCelShade) for (const n of KEYS) u[n] = to[n]; }
  }
  update(day: number): void {
    const L = this.look, k = this.k = smooth(L.from[0], L.from[1], day) * (1 - smooth(L.to[0], L.to[1], day)), put = (n: (typeof KEYS)[number], s: number): void => { const c = this.light[n].value as THREE.Color, r = this.room[n].value as THREE.Color, f = 1 + (s - 1) * k; c.copy(CEL_UNIFORMS[n].value as THREE.Color); c.r *= f * (1 + (L.moon[0] - 1) * k); c.g *= f * (1 + (L.moon[1] - 1) * k); c.b *= f * (1 + (L.moon[2] - 1) * k); r.setRGB(c.r * (1 - 0.72 * k), c.g * (1 - 0.6 * k), c.b * (1 - 0.3 * k)); };
    put('uCelKey', L.light); put('uCelShade', L.shade); put('uCelLow', L.shade); put('uCelAir', L.shade); put('uCelGlint', 0.9); put('uCelSky', 0.6); put('uCelGround', L.shade); for (const l of [this.light, this.room]) (l.uCelWash.value as THREE.Vector4).set(...L.hue, L.wash * k);
    if (this.frame++ < 90 || this.frame % 40 === 0) { this.lit(this.mats, this.light); this.lit(this.table, this.room); }
  }
  /** materials are shared with the other games: hand them back as they were */
  dispose(): void { const day = CEL_UNIFORMS as unknown as Record<string, THREE.IUniform>; this.lit(this.mats, day); this.lit(this.table, day); this.mats.length = this.table.length = 0; }
}
