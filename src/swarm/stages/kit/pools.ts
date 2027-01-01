/**
 * Light that lies on the ground as a drawn shape: windows thrown on the snow, the star round a fire, the fan out of a cave. Each landmark gets its own colour and its own shape, so that a player knows the way home without a map.
 * One small texture for the whole arena, painted once; the ground's shader adds it after dark (`POOL_GLSL`: `poolLight(xz)` = light to add, already in two clean tones).
 */
import * as THREE from 'three';
type P2 = [number, number];
export class Pools {
  readonly tex: THREE.CanvasTexture; readonly uniforms: { tPool: THREE.IUniform<THREE.Texture>; uPoolHalf: { value: number } }; private c: CanvasRenderingContext2D; private k: number;
  constructor(private half: number, size = 1024) { const e = document.createElement('canvas'); e.width = e.height = size; this.c = e.getContext('2d')!; this.k = size / (2 * half); this.c.fillStyle = '#000'; this.c.fillRect(0, 0, size, size); this.c.globalCompositeOperation = 'lighter'; this.tex = new THREE.CanvasTexture(e); this.tex.flipY = false; this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.uniforms = { tPool: { value: this.tex }, uPoolHalf: { value: half } }; }
  /** a closed outline in the world's x, z; `a` 0..1 strength */
  poly(pts: P2[], color: string, a = 0.5): this { const { c, k, half } = this; c.globalAlpha = a; c.fillStyle = color; c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo((x + half) * k, (z + half) * k) : c.moveTo((x + half) * k, (z + half) * k))); c.closePath(); c.fill(); return this; }
  /** round pool in two tones; `n` > 0 = a star with that many points, `deep` how deep they are cut */
  pool(x: number, z: number, r: number, color: string, a = 0.5, n = 0, deep = 0.25, turn = 0): this { for (const [q, w] of [[1, 0.45], [0.62, 0.55]]) { const p: P2[] = [], N = 72; for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2, s = n ? 1 - deep * (0.5 + 0.5 * Math.cos(t * n + turn)) : 1 + 0.03 * Math.sin(t * 3 + x) + 0.02 * Math.sin(t * 5 + z); p.push([x + Math.sin(t) * r * q * s, z + Math.cos(t) * r * q * s]); } this.poly(p, color, a * w); } return this; }
  /** a fan: from a mouth of width w at x, z along heading `yaw` (0 = +Z), `len` long, opening by `open`. One shape: full in the middle, gone at the sides and round at the far end, as light through a door is */
  fan(x: number, z: number, yaw: number, w: number, len: number, open: number, color: string, a = 0.5): this {
    const { c, k, half } = this, s = Math.sin(yaw), q = Math.cos(yaw), R = Math.hypot(len, w / 2 + open) + 1, n = Math.ceil(2 * R * k), e = document.createElement('canvas'); e.width = e.height = n; const g = e.getContext('2d')!, I = g.createImageData(n, n), m = /^#(..)(..)(..)/.exec(color)!, rgb = [1, 2, 3].map((i) => parseInt(m[i], 16)), ease = (t: number): number => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + 0.5) / k - R, Z = (j + 0.5) / k - R, v = X * s + Z * q, u = X * q - Z * s, W = w / 2 + (open * Math.max(0, v)) / len, side = Math.abs(u) / W, far = v / (len * Math.sqrt(Math.max(0.05, 1 - 0.42 * Math.min(1, side) ** 2))); const t = ease((v + 0.5) / 0.7) * ease((1 - side) / 0.34) * ease((1 - far) / 0.42) * (1 - 0.35 * Math.max(0, v / len)); I.data.set([rgb[0], rgb[1], rgb[2], Math.round(255 * t)], (j * n + i) * 4); }
    g.putImageData(I, 0, 0); c.globalAlpha = a; c.drawImage(e, (x + half) * k - n / 2, (z + half) * k - n / 2); return this;
  }
  /** a pane of window light: w wide, thrown `len` far, with its bars */
  pane(x: number, z: number, yaw: number, w: number, len: number, color: string, a = 0.6): this { const s = Math.sin(yaw), c = Math.cos(yaw), at = (u: number, v: number): P2 => [x + c * u + s * v, z - s * u + c * v]; const q = (u0: number, u1: number, v0: number, v1: number): void => { const o = (v: number): number => 1 + 0.35 * v / len; this.poly([at(u0 * o(v0), v0), at(u1 * o(v0), v0), at(u1 * o(v1), v1), at(u0 * o(v1), v1)], color, a); }; const h = w / 2, b = 0.07; q(-h, -b, 0.25, len * 0.48); q(b, h, 0.25, len * 0.48); q(-h, -b, len * 0.55, len); q(b, h, len * 0.55, len); return this; }
  done(): this { this.tex.needsUpdate = true; return this; }
  dispose(): void { this.tex.dispose(); }
}
export const POOL_GLSL = /* glsl */`uniform sampler2D tPool; uniform float uPoolHalf; vec3 poolLight(vec2 p){ return texture2D(tPool, p/(2.*uPoolHalf) + .5).rgb; }`;
