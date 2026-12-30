/** Small tiling noise textures shared by the whole pipeline, plus GLSL helpers. All procedural. */
import * as THREE from 'three';

/** Deterministic lattice hash → 0..1 */
const h3 = (x: number, y: number, z: number, s: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * 256² tiling utility noise, mipmapped. One sampler serves clouds, puddles, shore wobble and fog on the surface shader:
 *   r = soft fbm (clouds, 4 octaves from period 4)   g = fine fbm (period 16)   b = ridged/veiny   a = low-frequency blobs (period 3)
 */
export function makeNoise2D(n = 256): THREE.DataTexture {
  const d = new Uint8Array(n * n * 4);
  const lat = new Map<number, Float32Array>();
  const L = (p: number, s: number): Float32Array => { const k = p * 100 + s; let a = lat.get(k); if (!a) { a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = h3(i % p, (i / p) | 0, 7, s); lat.set(k, a); } return a; };
  const vn = (u: number, v: number, p: number, s: number): number => {
    const a = L(p, s), x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), fx = fade(x - xi), fy = fade(y - yi), x0 = xi % p, x1 = (xi + 1) % p, y0 = (yi % p) * p, y1 = ((yi + 1) % p) * p;
    const t = a[y0 + x0] + (a[y0 + x1] - a[y0 + x0]) * fx, b = a[y1 + x0] + (a[y1 + x1] - a[y1 + x0]) * fx; return t + (b - t) * fy;
  };
  const st = (x: number, k: number): number => Math.max(0, Math.min(1, (x - 0.5) * k + 0.5));
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const r = vn(u, v, 4, 1) * 0.5 + vn(u, v, 8, 2) * 0.27 + vn(u, v, 16, 3) * 0.15 + vn(u, v, 32, 4) * 0.08;
    const g = vn(u, v, 16, 5) * 0.5 + vn(u, v, 32, 6) * 0.3 + vn(u, v, 64, 7) * 0.2;
    const b = 1 - Math.abs(vn(u, v, 7, 8) * 0.65 + vn(u, v, 15, 9) * 0.35 - 0.5) * 2.6;
    const a = vn(u, v, 3, 10) * 0.7 + vn(u, v, 7, 11) * 0.3;
    d[i++] = st(r, 1.7) * 255; d[i++] = st(g, 1.7) * 255; d[i++] = Math.max(0, b) * 255; d[i++] = st(a, 1.5) * 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
