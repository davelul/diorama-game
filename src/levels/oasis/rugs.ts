/** Woven and painted things that need a picture: rugs from the market and one hand-lettered sign. One atlas, one draw call. */
import * as THREE from 'three';
import { getLang } from '@/core/i18n';
import { Rng } from '@/core/rng';
import { patchMaterial, type Patch } from '@/render/patch';
import type { V3 } from '@/kit';
import { LAID, ground } from './land';

const W = 256, H = 512, COLS = 4;                                                             // 4 × 2 cells
const DYES = [['#7c2230', '#e8d3a4', '#1f2f63', '#c97a35'], ['#22356f', '#efe0bd', '#a83a32', '#d69a45'], ['#b7652f', '#f0e2c4', '#5d1f2b', '#2d5b62'], ['#1f5a5c', '#ecdcb6', '#8a2a33', '#d9a24e'], ['#4a1d2d', '#e3c48d', '#b5482f', '#31508c'], ['#c2a26a', '#6d2430', '#24376e', '#f3e7cf']];
function paint(): THREE.Texture | null {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = W * COLS; c.height = H * 2; const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); const R = new Rng('rugs');
  DYES.forEach(([field, light, dark, warm], n) => {
    g.save(); g.translate((n % COLS) * W, Math.floor(n / COLS) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const px = 8, cx = W / px, cy = H / px;                    // drawn knot by knot, so diagonals become steps
    const at = (x: number, y: number): string | null => {
      if (y < 2 || y >= cy - 2) return (x & 1) ? light : null; const e = Math.min(x, cx - 1 - x, y - 2, cy - 3 - y); const mx = Math.abs(x - (cx - 1) / 2), my = Math.abs(y - (cy - 1) / 2);
      if (e < 1) return dark; if (e < 2) return light; if (e < 5) { const s = Math.min(x, cx - 1 - x) < 5 ? y : x; return e === 3 ? ((s % 4) < 2 ? warm : light) : (s % 4 === 1 ? light : dark); } if (e < 6) return light;
      const v = (y - cy / 2) / 1; if (n % 3 === 0) { const d = mx + Math.abs(((v + 40) % 20) - 10); return d < 2 ? warm : d < 4 ? dark : d < 5 ? light : d < 8 ? field : d < 9 ? light : (Math.floor(d) % 5 === 1 ? warm : field); }
      if (n % 3 === 1) { const w = Math.round(2.4 * Math.sin(x * 0.55)); const q = ((y + w) % 9 + 9) % 9; return q === 0 ? light : q === 1 ? warm : q === 5 && x % 4 < 2 ? dark : field; }       // water, for people who seldom see it
      const d = Math.max(mx * 1.15, my * 0.62); if (d < 2) return light; if (d < 5) return warm; if (d < 6) return light; if (d < 9) return dark; if (d < 10) return light; const k = (x * 3 + y * 5) % 11; return k === 0 ? light : k === 1 ? warm : field;
    };
    for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) { const q = at(x, y); if (!q) continue; g.fillStyle = q; g.fillRect(x * px, y * px, px, px); }
    for (let y = 0; y < H; y += 2) { g.fillStyle = `rgba(${R.chance(0.5) ? '0,0,0' : '255,240,210'},${R.range(0, 0.10)})`; g.fillRect(0, y < px * 2 || y >= H - px * 2 ? -9 : y, W, 2); } for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(255,236,200,${R.range(0.02, 0.09)})`; g.fillRect(0, R.range(20, H - 30), W, R.range(3, 14)); }   // abrash: the dyer never gets two vats alike
    g.restore();
  });
  // the sign
  g.save(); g.translate(2 * W, H); g.fillStyle = '#e9d9b8'; g.fillRect(0, 0, W, 256); g.strokeStyle = '#2c3f82'; g.lineWidth = 7; g.strokeRect(12, 12, W - 24, 232); g.fillStyle = '#2c3f82'; g.textAlign = 'center'; const no = getLang() === 'no'; g.font = 'italic 600 50px "Besley Variable", "EB Garamond", Georgia, serif'; g.fillText(no ? 'Vann' : 'Water', W / 2, 66); g.font = '600 34px Georgia, serif'; g.fillStyle = '#5a3a26'; g.fillText(no ? 'gratis' : 'free', W / 2, 104); g.strokeStyle = '#b5482f'; g.lineWidth = 3; g.beginPath(); for (let x = 60; x <= W - 60; x += 4) g.lineTo(x, 126 + 5 * Math.sin(x * 0.16)); g.stroke(); g.fillStyle = '#2c3f82'; g.font = 'italic 600 50px "Besley Variable", "EB Garamond", Georgia, serif'; g.fillText(no ? 'Skygge' : 'Shade', W / 2, 178); g.font = '600 34px Georgia, serif'; g.fillStyle = '#5a3a26'; g.fillText(no ? '2 øre' : '2 pence', W / 2, 216); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const SIGN = 6;
export class Rugs {
  private p: number[] = []; private uv: number[] = []; private i: number[] = []; private s: number[] = [];
  /** fn maps (u, v) 0..1 to a point; the rug's length runs along v. free = how much the point may move in the wind */
  add(design: number, fn: (u: number, v: number) => V3, nu = 6, nv = 12, free: (u: number, v: number) => number = () => 0): void {
    const o = this.p.length / 3, sign = design === SIGN, u0 = (design % COLS) / COLS, v0 = 1 - Math.floor(design / COLS) * 0.5; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { this.p.push(...fn(a / nu, b / nv)); this.s.push(free(a / nu, b / nv)); this.uv.push(u0 + (0.004 + (0.992 * a) / nu) / COLS, v0 - (0.002 + (0.996 * b) / nv) * (sign ? 0.25 : 0.5)); } for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const k = o + b * (nu + 1) + a; this.i.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
  }
  /** spread on the sand: rests on the highest grain within reach, so nothing pokes through (the terrain's sand layer is 0.03 thick) */
  lay([design, x, z, w, l, rot]: (typeof LAID)[number]): void {
    const c = Math.cos(rot), s = Math.sin(rot), e = 0.15;
    this.add(design, (u, v) => { const p = (u - 0.5) * w, q = (v - 0.5) * l, X = x + p * c + q * s, Z = z - p * s + q * c; return [X, Math.max(ground(X, Z), ground(X + e, Z), ground(X - e, Z), ground(X, Z + e), ground(X, Z - e)) + 0.065 + 0.012 * Math.sin(q * 7 + x) * Math.sin(p * 3), Z]; }, 8, 14);
  }
  build(...extra: Patch[]): { mesh: THREE.Mesh; dispose(): void } {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aFree', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); g.computeVertexNormals(); const map = paint(), m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.5 });
    patchMaterial(m, { key: 'oasis-rug', vertexPars: 'attribute float aFree;', vertexPos: 'if (aFree > 0.0) { float a = uTime*1.9 + position.x*1.7 + position.z*1.1; transformed += vec3(uWind.x, 0.0, uWind.y)*aFree*uWind.z*(0.10*sin(a) + 0.05*sin(a*2.3 + position.y*3.0)); }', fragPars: '', fragNormal: '{ vec2 k = vMapUv*vec2(1024.0, 1024.0)*0.25*6.2831853; float f = smoothstep(0.35, 0.10, length(fwidth(vMapUv))*110.0); normal = normalize(normal + (viewMatrix*vec4(sin(k.x), 0.0, sin(k.y), 0.0)).xyz*0.22*f); }' }, ...extra);
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'rugs'; return { mesh, dispose() { g.dispose(); map?.dispose(); m.dispose(); } };
  }
}
