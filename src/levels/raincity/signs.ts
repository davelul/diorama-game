/** Everything with letters on it: shop signs, posters, the clock faces, street names. Painted once on one sheet, one draw call. */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import { shrink } from '@/core/detail';
import type { Batch } from '@/kit';

export const PX = 150; // pixels per unit
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export const FONT = '"Besley Variable", "Besley", Georgia, serif';
export class Signs {
  private cv = document.createElement('canvas'); private g: CanvasRenderingContext2D; private x = 4; private y = 4; private row = 0; private p: number[] = []; private n: number[] = []; private u: number[] = []; private e: number[] = []; private i: number[] = []; private known = new Map<string, number[]>();
  constructor(private size = 2048) { this.cv.width = this.cv.height = size; this.g = this.cv.getContext('2d')!; }
  async ready(): Promise<void> { try { await Promise.race([Promise.all([400, 700, 900].map((k) => document.fonts.load(`${k} 48px ${FONT}`))), new Promise((r) => setTimeout(r, 1500))]); } catch { /* the fallback serif will do */ } }
  /** paint (once per key) and return the uv rectangle */
  art(key: string, w: number, h: number, draw: Draw, px = PX): number[] { const W = this.size, H = this.size;
    const old = this.known.get(key); if (old) return old; const pw = Math.ceil(w * px), ph = Math.ceil(h * px); if (this.x + pw + 4 > W) { this.x = 4; this.y += this.row + 8; this.row = 0; } if (this.y + ph + 4 > H) { console.warn('[v] raincity: sign sheet is full'); return [0, 0, 0.01, 0.01]; }
    const g = this.g; g.save(); g.beginPath(); g.rect(this.x - 3, this.y - 3, pw + 6, ph + 6); g.clip(); g.translate(this.x, this.y); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round'; draw(g, pw, ph); g.restore(); const r = [this.x / W, this.y / H, (this.x + pw) / W, (this.y + ph) / H]; this.x += pw + 8; this.row = Math.max(this.row, ph); this.known.set(key, r); return r;
  }
  /** a flat board in the batch's current frame: centre at `at`, facing +Z. glow: 0 lit by the street … 1 lit from inside at night */
  add(b: Batch, key: string, w: number, h: number, draw: Draw, o: { at?: [number, number, number]; rot?: number | [number, number, number]; glow?: number; px?: number; both?: boolean } = {}): void {
    const r = this.art(key, w, h, draw, o.px); const face = (yaw: number): void => { b.at(o.at ?? [0, 0, 0], o.rot ?? 0, () => b.at([0, 0, 0], yaw, () => { const m = b.matrix, v = new THREE.Vector3(), nn = new THREE.Vector3(m.elements[8], m.elements[9], m.elements[10]).normalize(), z = o.both ? 0.022 : 0; const k = this.p.length / 3; for (const [x, y, s, t] of [[-w / 2, -h / 2, r[0], r[3]], [w / 2, -h / 2, r[2], r[3]], [w / 2, h / 2, r[2], r[1]], [-w / 2, h / 2, r[0], r[1]]]) { v.set(x, y, z).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(nn.x, nn.y, nn.z); this.u.push(s, t); this.e.push(o.glow ?? 0); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); })); }; face(0); if (o.both) face(Math.PI);
  }
  texture(): THREE.CanvasTexture { const t = new THREE.CanvasTexture(shrink(this.cv)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
  build(...patches: Patch[]): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aGlowS', new THREE.Float32BufferAttribute(this.e, 1)); g.setIndex(this.i);
    const m = new THREE.MeshStandardMaterial({ map: this.texture(), roughness: 0.55, alphaTest: 0.4 }); patchMaterial(m, { key: 'rc-sign1', vertexPars: 'attribute float aGlowS; varying float vGlowS;', vertexPos: 'vGlowS = aGlowS;', fragPars: 'varying float vGlowS;', fragEmissive: 'totalEmissiveRadiance += diffuseColor.rgb*vGlowS*(0.12 + 2.4*uNight);' }, ...patches);
    const o = new THREE.Mesh(g, m); o.name = 'signs'; o.receiveShadow = true; return o;
  }
}
/** a painted shop board: ground colour, gold keyline, one or two lines */
export const board = (text: string, bg: string, fg: string, sub?: string, line = true): Draw => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(-4, -4, w + 8, h + 8); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,.10)'); q.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); if (line) { g.strokeStyle = fg; g.lineWidth = Math.max(2, h * 0.035); g.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8); }
  g.fillStyle = fg; let s = h * (sub ? 0.5 : 0.62); g.font = `700 ${s}px ${FONT}`; const mw = w - h * 0.5, tw = g.measureText(text).width; if (tw > mw) { s *= mw / tw; g.font = `700 ${s}px ${FONT}`; } g.fillText(text, w / 2, h * (sub ? 0.4 : 0.54)); if (sub) { let z = h * 0.2; g.font = `500 ${z}px ${FONT}`; const sw = g.measureText(sub).width; if (sw > mw) { z *= mw / sw; g.font = `500 ${z}px ${FONT}`; } g.fillText(sub, w / 2, h * 0.75); }
};
/** paper poster with free lines: [text, size as a share of the width, y share] */
export const poster = (bg: string, fg: string, lines: [string, number, number][], pic?: Draw): Draw => (g, w, h) => { g.fillStyle = bg; g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = fg; g.strokeStyle = fg; g.lineWidth = w * 0.02; g.strokeRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12); pic?.(g, w, h); g.fillStyle = fg; for (const [t, s, y] of lines) { let z = w * s; g.font = `800 ${z}px ${FONT}`; const tw = g.measureText(t).width; if (tw > w * 0.8) { z *= (w * 0.8) / tw; g.font = `800 ${z}px ${FONT}`; } g.fillText(t, w / 2, h * y); } };
