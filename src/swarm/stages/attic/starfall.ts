/**
 * Starlight that runs over the edge of the palace: a white core, gold round it, lilac where it frays, and a glow half as wide again; stars go down in it, and where it ends it is a bank of lilac mist with nothing under it.
 * It is its own lamp: the darker the night, the brighter it is against the rock. The places come from root.ts (the island leaves a gap there); one mesh, one draw call.
 */
import * as THREE from 'three';
import type { Fall, IslandKit } from '@/kit/island';
import { HANG_FRAG, hangUniforms } from '@/kit/island/hang';
import { noiseTex } from '@/kit/terrain/bank';
import { LAYER } from '@/render/shared';
import { PUFF_CELLS } from '@/render/painted';

export const FALLS: Fall[] = [];
/** takes the falls of the island kit over, with their mist, and lets them shine on the stones beside them */
export function takeFalls(k: IslandKit): void {
  FALLS.length = 0; FALLS.push(...k.spill.falls.splice(0)); const a = k.air as unknown as { how?: number[]; col?: number[]; at?: number[] };
  if (a.how && a.col && a.at) for (let i = 0; i * 4 < a.how.length; i++) if (a.how[i * 4] === 2) a.col[i * 4 + 3] = a.at[i * 4 + 3] = 0;
  for (const f of FALLS) for (let i = 0; i < 4; i++) { const y = f.y - 0.5 - i * 2.6; k.crystals.glows.push({ x: f.x + f.nx * 1.2, y, z: f.z + f.nz * 1.2, r: f.width * 0.5 + 4.4 - i * 0.5 } as (typeof k.crystals.glows)[number]); }
}
const G = 6.5, WIDE = 1.75, LONG = 1.34;
export class Starfall {
  readonly mesh: THREE.Mesh;
  constructor(low: boolean) {
    const P: number[] = [], A: number[] = [], B: number[] = [], I: number[] = [];
    FALLS.forEach((f, n) => {
      const H = (f.y - f.bottomY) * LONG, v0 = 0.75, tm = Math.sqrt((2 * H) / G), nu = low ? 6 : 10, nv = low ? 14 : 24, hw = f.width / 2, k0 = P.length / 3; let run = 0, oh = 0, oy = 0;
      for (let j = 0; j <= nv; j++) { const e = j / nv, t = e < 0.12 ? -(1 - e / 0.12) * 1.9 : ((e - 0.12) / 0.88) ** 1.1 * tm, a = Math.max(0, t), h = v0 * t, y = f.y + 0.05 - 0.5 * G * a * a; if (j) run += Math.hypot(h - oh, y - oy); oh = h; oy = y;
        for (let i = 0; i <= nu; i++) { const u = ((i / nu) * 2 - 1) * WIDE, x = u * hw, bow = -0.26 * Math.min(1, u * u) * Math.min(1, a * 1.5); P.push(f.x + f.nx * (h + bow) - f.nz * x, y, f.z + f.nz * (h + bow) + f.nx * x); A.push(u, run, a / tm, hw); B.push(t, n * 0.37 + 0.11, 0, 0); } }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k0 + j * (nu + 1) + i; I.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
      // the mist: small clouds of the kind the sky has, that turn to whoever looks
      const t = Math.sqrt((2 * (f.y - f.bottomY)) / G) * 0.97, m = low ? 3 : 5; for (let i = 0; i < m; i++) { const q = (i / (m - 1) - 0.5) * f.width * 1.25, c = PUFF_CELLS[4 + (i * 5 + n * 2) % 6], s = (i % 2 ? 2.1 : 2.9) * (0.8 + 0.06 * f.width), k = P.length / 3, x = f.x + f.nx * (v0 * t + 0.7 + (i % 2) * 0.6) - f.nz * q, z = f.z + f.nz * (v0 * t + 0.7 + (i % 2) * 0.6) + f.nx * q, y = f.bottomY + 0.4 + (i % 2) * 0.7;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); A.push(a, b, s, c[4] * 0.9); B.push(c[0], c[1], c[2], 1 + ((i * 0.618 + n * 0.3) % 1)); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aG', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ name: 'starfall', toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: hangUniforms({ tN: { value: noiseTex() } }),
      vertexShader: /* glsl */`uniform float uTime; uniform vec3 uCamPos; attribute vec4 aF, aG; varying vec4 vF, vG; varying vec3 vW;
        void main(){ vF = aF; vG = aG; vec3 p = position;
          if (aG.w > 0.5) { float s = fract(aG.w), t = fract(s * 3.77 + uTime * 0.03); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); p += vec3(0.35 * sin(uTime * 0.23 + s * 40.0), 0.25 * sin(uTime * 0.31 + s * 23.0), 0.0) + (X * aF.x * aF.w + Y * aF.y) * aF.z * (0.94 + 0.06 * sin(uTime * 0.4 + s * 30.0)) + normalize(uCamPos - p) * aF.z * 1.1; }
          else p.x += 0.12 * sin(uTime * 0.7 + aF.y * 0.5 + aG.y * 9.0) * aF.z;
          vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`${HANG_FRAG} uniform sampler2D tN; varying vec4 vF, vG; varying vec3 vW; const vec3 WHITE = vec3(1.0, 0.995, 0.92), GOLD = vec3(1.0, 0.74, 0.30), LILAC = vec3(0.80, 0.42, 1.0);
        float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        /** stars in cells w wide that go down with the stream; sharp, with four points */
        float falling(vec2 p, float w, float v, float some, float px, float seed){ vec2 g = vec2(p.x / w, (p.y - uTime * v) / (w * 1.7)); g.x += seed; g.y += h1(vec2(floor(g.x), seed)) * 7.0; vec2 id = floor(g); float r = h1(id + seed), q = h1(id + 5.1); if (r < some) return 0.0; vec2 o = abs((fract(g) - vec2(0.28 + 0.44 * q, 0.3 + 0.4 * h1(id + 9.7))) * vec2(w, w * 1.7)); float R = w * (0.20 + 0.20 * q) * (0.75 + 0.25 * sin(uTime * 3.0 + r * 60.0)); return smoothstep(1.0 + 0.8 * px / R, 1.0 - 0.8 * px / R, sqrt(o.x / R) + sqrt(o.y / R)) * smoothstep(px * 0.7, px * 1.8, R); }
        void main(){ float own = mix(0.72, 1.35, uNight);
          if (vG.w > 0.5) { // lit from above by what falls into it, and gone before it has a lower side
            vec4 t = texture2D(tPuff, vec2(mix(vG.x, vG.y, vF.x * 0.5 + 0.5), vG.z + 0.22 * (vF.y * 0.5 + 0.5))); float a = smoothstep(0.30, 0.70, t.a) * smoothstep(-0.95, 0.35, vF.y) * 0.80; if (a < 0.01) discard; vec3 q = t.rgb / max(t.a, 0.2); float up = q.y * 0.5 + q.z * 0.6, e = fwidth(up) + 0.02;
            vec3 c = mix(mix(uPkShade, LILAC, 0.45) * 0.78, mix(uPkLit, vec3(0.90, 0.74, 1.0), 0.65), smoothstep(0.50 - e, 0.50 + e, up)); c += mix(LILAC, WHITE, 0.35) * 0.34 * own * smoothstep(0.62 - e, 0.62 + e, up) * uNight; gl_FragColor = vec4(hangFar(c, vW) * a, a); return; }
          float u = vF.x, au = abs(u), hw = vF.w, x = u * hw, s = vF.y, k = vF.z, px = fwidth(x) + fwidth(s) * 0.3 + 0.003, e = uTime * 0.62 - vG.x, ks = k / 0.88;
          float n0 = texture2D(tN, vec2(x * 0.135 + vG.y, e * 0.085)).r, n1 = texture2D(tN, vec2(x * 0.30 - vG.y, e * 0.15)).g, sway = (n0 - 0.5) * 0.5 * ks;
          float d = (n0 - 0.5) * 0.80 + (n1 - 0.5) * 0.86, body = 1.0 - smoothstep(0.10, 1.06, au + sway), end = smoothstep(0.62, 1.0, ks), w = max(fwidth(d + body) * 0.8, 0.02), lip = smoothstep(-1.5, -0.2, vG.x + (n1 - 0.5) * 0.9);
          float D = d + body * 0.92 - 0.16 * ks - end * 0.85 - 1.8 * smoothstep(0.90, 1.05, ks) - 2.0 * smoothstep(0.98, 1.20, au), veil = smoothstep(0.16 - w, 0.16 + w + end * 0.10, D) * lip, gold = smoothstep(0.36 - w, 0.36 + w, D) * lip, fine = texture2D(tN, vec2(x * 0.62 + 0.3, e * 0.11 + 0.4)).b, core = smoothstep(0.90 - w, 0.90 + w, D + (fine - 0.5) * 1.15) * lip;
          float glow = pow(max(0.0, 1.0 - au / ${WIDE.toFixed(2)}), 1.7) * (1.0 - 0.75 * ks) * smoothstep(-1.2, 0.3, vG.x) * smoothstep(1.13, 0.9, k * 1.13);
          vec3 c = mix(mix(LILAC * 0.92, GOLD * mix(vec3(1.0), vec3(1.0, 1.08, 1.30), smoothstep(0.58, 0.60 + w, D)), gold), WHITE, core) * mix(own, mix(min(own, 1.10), 1.0, core), gold); float a = max(veil * 0.62, max(gold * 0.88, core)) ; c = c * a + mix(LILAC, WHITE, 0.25) * glow * 0.42 * own * (1.0 - core);
          float room = smoothstep(1.35, 0.9, au) * smoothstep(0.1, 0.8, s) * smoothstep(1.0, 0.72, k); vec2 P = vec2(x, s); float st = max(falling(P, 1.45, 1.5, 0.45, px, 0.0), falling(P, 0.62, 2.1, mix(0.72, 0.45, end), px, 3.7)) * room;
          c = mix(c, vec3(1.3, 1.2, 0.95) * own, st * (1.0 - 0.75 * core)); a = max(a, st); if (a + glow < 0.01) discard; vec3 far = hangFar(vec3(0.0), vW); gl_FragColor = vec4(hangFar(c, vW) - far * (1.0 - a), a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'starfall'; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 2; this.mesh.frustumCulled = false; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
