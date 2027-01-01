/** Woven things that need a picture: the caravan's carpets, knot by knot, eight designs in one atlas. One draw call for all of them. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { patchMaterial } from '@/render/patch';
import type { V3 } from '@/kit';
import { height } from './land';

const W = 256, H = 512, COLS = 4, DYES = [['#8a2b36', '#ecd8ac', '#26386f', '#d0843a'], ['#27407c', '#f1e2c0', '#b0423a', '#dba04a'], ['#c0703a', '#f2e4c6', '#662434', '#2f6a72'], ['#23686a', '#eedfba', '#9a3340', '#dca650'], ['#5a2440', '#e8cb96', '#c05538', '#3a5c9c'], ['#c8a870', '#7c2c38', '#2a4078', '#f4e8d0'], ['#9c3a5c', '#f3dfc0', '#2f4f86', '#e0a848'], ['#3a5a48', '#f0e0b8', '#a8433a', '#d8a04c']];
function paint(): THREE.Texture | null {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = W * COLS; c.height = H * 2; const g = c.getContext('2d')!, R = new Rng('dune rugs');
  DYES.forEach(([field, light, dark, warm], n) => {
    g.save(); g.translate((n % COLS) * W, Math.floor(n / COLS) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const px = 8, cx = W / px, cy = H / px;
    const at = (x: number, y: number): string | null => {
      if (y < 2 || y >= cy - 2) return x & 1 ? light : null; const e = Math.min(x, cx - 1 - x, y - 2, cy - 3 - y), mx = Math.abs(x - (cx - 1) / 2), my = Math.abs(y - (cy - 1) / 2);
      if (e < 1) return dark; if (e < 2) return light; if (e < 6) { const s = Math.min(x, cx - 1 - x) < 6 ? y : x, k = ((s % 6) + 6) % 6; return e === 2 || e === 5 ? warm : Math.abs(k - 2.5) + Math.abs(e - 3.5) < 2 ? light : dark; } if (e < 7) return light;
      if (n % 4 === 0) { const d = mx + Math.abs(((y - cy / 2 + 40) % 20) - 10); return d < 2 ? warm : d < 4 ? dark : d < 5 ? light : d < 8 ? field : d < 9 ? light : Math.floor(d) % 5 === 1 ? warm : field; }
      if (n % 4 === 1) { const w = Math.round(2.4 * Math.sin(x * 0.55)), q = (((y + w) % 9) + 9) % 9; return q === 0 ? light : q === 1 ? warm : q === 5 && x % 4 < 2 ? dark : field; }                                          // water, for people who seldom see it
      if (n % 4 === 2) { const d = Math.max(mx * 1.15, my * 0.62); if (d < 2) return light; if (d < 5) return warm; if (d < 6) return light; if (d < 9) return dark; if (d < 10) return light; const k = (x * 3 + y * 5) % 11; return k === 0 ? light : k === 1 ? warm : field; }
      const a = Math.abs((x % 10) - 4.5), b = Math.abs(((y + (Math.floor(x / 10) % 2) * 5) % 10) - 4.5); return a + b < 1.6 ? warm : a + b < 3 ? dark : a + b < 4 ? light : field;                                                                  // stars
    };
    for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) { const q = at(x, y); if (!q) continue; g.fillStyle = q; g.fillRect(x * px, y * px, px, px); }
    for (let y = 16; y < H - 16; y += 2) { g.fillStyle = `rgba(${R.chance(0.5) ? '30,10,20' : '255,240,210'},${R.range(0, 0.09)})`; g.fillRect(0, y, W, 2); } for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(255,236,200,${R.range(0.02, 0.09)})`; g.fillRect(0, R.range(20, H - 36), W, R.range(3, 14)); }   // the dyer never gets two vats alike
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class Carpets {
  private p: number[] = []; private uv: number[] = []; private i: number[] = []; private s: number[] = [];
  /** fn maps (u, v) 0..1 to a point; the length runs along v. free = how far a point may move in the wind */
  add(design: number, fn: (u: number, v: number) => V3, nu = 6, nv = 12, free: (u: number, v: number) => number = () => 0): void {
    const o = this.p.length / 3, u0 = (design % COLS) / COLS, v0 = 1 - Math.floor(design / COLS) * 0.5; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { this.p.push(...fn(a / nu, b / nv)); this.s.push(free(a / nu, b / nv)); this.uv.push(u0 + (0.004 + (0.992 * a) / nu) / COLS, v0 - (0.002 + (0.996 * b) / nv) * 0.5); } for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const k = o + b * (nu + 1) + a; this.i.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
  }
  /** spread on the sand: rests on the highest grain within reach, so nothing pokes through */
  lay(design: number, x: number, z: number, w: number, l: number, rot: number): void {
    const c = Math.cos(rot), s = Math.sin(rot), e = 0.25; this.add(design, (u, v) => { const p = (u - 0.5) * w, q = (v - 0.5) * l, X = x + p * c + q * s, Z = z - p * s + q * c; return [X, Math.max(height(X, Z), height(X + e, Z), height(X - e, Z), height(X, Z + e), height(X, Z - e)) + 0.075 + 0.012 * Math.sin(q * 5 + x) * Math.sin(p * 3), Z]; }, 8, 14);
  }
  /** one that will not lie down: hangs in the air at `y`, waves run through it, it rises and sinks (free 3 = all of it does) */
  hover(design: number, x: number, y: number, z: number, w: number, l: number, rot: number): void { const c = Math.cos(rot), s = Math.sin(rot); this.add(design, (u, v) => { const p = (u - 0.5) * w, q = (v - 0.5) * l; return [x + p * c + q * s, y + 0.10 * Math.sin(v * 7 + x) + 0.16 * Math.max(0, Math.abs(v - 0.5) * 2 - 0.72) * 4, z - p * s + q * c]; }, 6, 16, () => 3); }
  build(): { mesh: THREE.Mesh; dispose(): void } {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aFree', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); g.computeVertexNormals(); const map = paint(), m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.5 });
    patchMaterial(m, { key: 'dunes-rug', vertexPars: 'attribute float aFree;', vertexPos: 'if (aFree > 2.0) { transformed.y += .22*sin(uTime*.9 + floor(position.x*.25)*2.1) + .09*sin(uTime*2.6 + position.x*1.9 + position.z*1.6); } else if (aFree > 0.0) { float a = uTime*1.9 + position.x*1.7 + position.z*1.1; transformed += vec3(uWind.x, 0.0, uWind.y)*aFree*uWind.z*(0.10*sin(a) + 0.05*sin(a*2.3 + position.y*3.0)); }' });
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'carpets'; return { mesh, dispose() { g.dispose(); map?.dispose(); m.dispose(); } };
  }
}
