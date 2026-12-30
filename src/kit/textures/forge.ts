/**
 * TextureForge: the kit's painted layers in one texture array shared by the whole game, so any mix of surfaces can share one material and one draw call.
 *   tKit[layer] = tone, warmth (both 0.5 = leave the colour alone), drawn line, coat (where paint stays on)
 * Painted with 2D canvas on first use (a few milliseconds a layer, no shaders), kept in memory, so it also comes back after a lost graphics context.
 * `forge.need(name)` marks a layer, `forge.flush()` paints what is missing (materials call it for you).
 */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { Painter } from './brush';
import { TEX, type TexDef } from './defs';

/** names of layers from before everything was painted */
const OLD: Record<string, string> = { linen: 'cloth', felt: 'calm', leather: 'calm', paper: 'calm', cork: 'earth', cedar: 'plank', slate: 'stone', terracotta: 'calm', concrete: 'calm', asphalt: 'calm', sand: 'ripple', dirt: 'earth', grass: 'turf', moss: 'turf', snow: 'calm', metal: 'calm', patina: 'drips', iron: 'calm', rust: 'drips', enamel: 'calm', lacquer: 'calm', ceramic: 'calm' };

export class TextureForge {
  /** shared uniforms; reference by identity */
  readonly uniforms = { tKit: { value: null as THREE.Texture | null }, };
  private defs = new Map<string, TexDef>(Object.entries(TEX)); private index = new Map<string, number>(); private wanted = new Set<string>(); private done = new Set<string>(); private tex?: THREE.DataArrayTexture;
  /** texels per tile; 0 = automatic: 512, or 256 at low and medium quality (from where one plays a unit is some 50 pixels). Set before the first use. */
  size = 0;

  constructor() { for (const k of this.defs.keys()) this.index.set(k, this.index.size); }

  /** Add your own layer (see defs.ts). Do it at module load, before anything is drawn. */
  define(name: string, def: TexDef): void { if (!this.index.has(name)) this.index.set(name, this.index.size); this.defs.set(name, def); this.done.delete(name); }
  has(name: string): boolean { return this.defs.has(name) || name in OLD; }
  private real(name: string): string { return this.defs.has(name) ? name : OLD[name] ?? name; }
  def(name: string): TexDef { const d = this.defs.get(this.real(name)); if (!d) throw new Error(`kit: no texture "${name}"`); return d; }
  /** layer index for shaders; also asks for the layer to be painted */
  layer(name: string): number { this.def(name); const n = this.real(name); this.need(n); return this.index.get(n)!; }
  need(...names: string[]): void { for (const n of names.map((x) => this.real(x))) if (!this.done.has(n)) this.wanted.add(n); }
  get pending(): boolean { return this.wanted.size > 0; }

  /** Paint every layer that was asked for and is missing. Costs nothing when there is nothing to do. */
  flush(): void {
    if (!this.wanted.size || typeof document === 'undefined') return;
    const asked = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('texres')) : 0; const s = (this.size ||= asked || (detail.name === 'low' || detail.name === 'medium' ? 256 : 512)), bytes = s * s * 4;
    if (!this.tex || this.tex.image.depth < this.index.size) {
      const old = this.tex, data = new Uint8Array(bytes * this.index.size).fill(128); if (old) data.set(old.image.data as Uint8Array); old?.dispose();
      const t = new THREE.DataArrayTexture(data, s, s, this.index.size); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; this.tex = t; this.uniforms.tKit.value = t;
    }
    const mk = (): CanvasRenderingContext2D => { const c = document.createElement('canvas'); c.width = c.height = s; return c.getContext('2d', { willReadFrequently: true, alpha: false })!; }; const a = mk(), b = mk(), fresh = this.done.size === 0;
    for (const name of this.wanted) {
      const d = this.def(name), i = this.index.get(name)!; a.globalAlpha = b.globalAlpha = 1; a.globalCompositeOperation = 'source-over'; const p = new Painter(s, a, b, 'kit:' + name, d.tile[0] / d.tile[1]); d.draw(p);
      const A = a.getImageData(0, 0, s, s).data, B = b.getImageData(0, 0, s, s).data, D = this.tex.image.data as Uint8Array, o = i * bytes; for (let k = 0; k < bytes; k += 4) { D[o + k] = A[k]; D[o + k + 1] = A[k + 1]; D[o + k + 2] = B[k]; D[o + k + 3] = A[k + 2]; }
      this.done.add(name); if (!fresh) this.tex.addLayerUpdate(i);
    }
    this.wanted.clear(); this.tex.needsUpdate = true;
  }
}

/** The one shared forge. */
export const forge = new TextureForge();
