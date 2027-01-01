/**
 * Two lights that came down with the star: blue fire in the bowls of the wind towers, and nine stars on the floor of the pool.
 *   skyFire([[x, y, z, height], ...], hearths)   one mesh, one draw call, whatever the number of flames
 *   WellStars                                    lying on the sand under the water: bright at noon, out at night, when they are up in the sky with the others
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { WATER_Y, ground } from './land';

type P4 = [number, number, number, number];
const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
/** at = blue fire, warm = the ordinary kind that people made themselves */
export function skyFire(at: P4[], warm: P4[] = []): THREE.Mesh & { dispose(): void } {
  const all = [...at, ...warm];
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -0.5, 0, 1, -0.5, 0, 1, 1.5, 0, -1, 1.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(all.flat()), 4)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(new Float32Array(all.map((_, i) => (i < at.length ? 0 : 1))), 1)); g.instanceCount = all.length;
  const m = new THREE.ShaderMaterial({ name: 'sky fire', ...over, uniforms: { uTime: U.uTime, uNight: U.uNight },
    vertexShader: /* glsl */`attribute vec4 aF; attribute float aW; varying vec2 vQ; varying float vP, vW; void main(){ vQ = position.xy; vW = aW; vP = fract(dot(aF.xz, vec2(0.37, 0.61))) * 6.28; vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), up = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) + vec3(0.0, 1.2, 0.0)); vec3 p = aF.xyz + (r * position.x + up * position.y) * aF.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    // a tongue with two smaller ones beside it, cut in three clean tones; round it a soft breath of light
    fragmentShader: /* glsl */`uniform float uTime, uNight; varying vec2 vQ; varying float vP, vW;
      float tongue(vec2 q, float w, float h, float s){ float y = q.y / h; q.x += (0.16 * sin(uTime * 5.3 + s + y * 4.5) + 0.07 * sin(uTime * 9.1 + s * 2.0 - y * 7.0)) * y; float f = w * pow(max(0.0, 1.0 - y), 0.62) * smoothstep(-0.14, 0.16, y) * (0.78 + 0.22 * smoothstep(0.45, 0.1, y)); return y > 1.0 ? -1.0 : 1.0 - abs(q.x) / max(f, 1e-3); }
      void main(){ float j = 1.0 + 0.10 * sin(uTime * 7.3 + vP), d = tongue(vQ, 0.34, 1.05 * j, vP); d = max(d, tongue(vQ - vec2(0.20, 0.0), 0.20, 0.62 * (2.0 - j), vP + 2.0)); d = max(d, tongue(vQ + vec2(0.21, 0.0), 0.20, 0.55 * j, vP + 4.0)); float px = fwidth(d) * 0.8 + 0.01;
        float a = smoothstep(-px, px, d), b = smoothstep(0.30 - px, 0.30 + px, d - vQ.y * 0.10), c = smoothstep(0.62 - px, 0.62 + px, d - vQ.y * 0.22); vec3 col = mix(mix(vec3(0.07, 0.24, 1.15), vec3(1.25, 0.24, 0.04), vW), mix(vec3(0.16, 0.86, 1.6), vec3(1.6, 0.68, 0.10), vW), b); col = mix(col, mix(vec3(1.5, 1.75, 1.8), vec3(1.9, 1.55, 0.75), vW), c);
        float r = length((vQ - vec2(0.0, 0.36)) * vec2(1.0, 0.86)), halo = pow(clamp(1.0 - r, 0.0, 1.0), 2.0) * mix(0.16, 0.42, uNight); gl_FragColor = vec4(col * a + mix(vec3(0.14, 0.52, 1.0), vec3(1.0, 0.42, 0.10), vW) * halo * (1.0 - a), a); }` });
  const o = new THREE.Mesh(g, m) as unknown as THREE.Mesh & { dispose(): void }; o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 6; o.name = 'sky fire'; o.userData.noFit = true; o.dispose = (): void => { g.dispose(); m.dispose(); }; return o;
}

/** [x, z, size] from the middle of the well: a jug with its handle, if you are thirsty */
const STARS: [number, number, number][] = [[-1.9, -1.2, 0.95], [-0.75, -1.75, 0.66], [0.7, -1.5, 0.8], [1.75, -0.7, 1.1], [1.5, 0.75, 0.72], [0.55, 1.7, 0.95], [-0.75, 1.45, 0.66], [-1.5, 0.35, 0.8], [0.05, 0.0, 1.4]], LINES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [1, 8], [8, 5]];
export class WellStars {
  readonly mesh: THREE.Mesh; /** 0..1 */ readonly k = { value: 1 };
  constructor(x = -9.5, z = 20) {
    const P: number[] = [], Q: number[] = [], I: number[] = [], y = (a: number, b: number): number => WATER_Y - (WATER_Y - ground(a, b)) * 0.72;
    const quad = (c: [number, number][], kind: number, ph: number): void => { const o = P.length / 3, uv = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; c.forEach(([a, b], i) => { P.push(a, y(a, b), b); Q.push(uv[i][0], uv[i][1], kind, ph); }); I.push(o, o + 2, o + 1, o, o + 3, o + 2); };
    for (const [i, j] of LINES) { const a = STARS[i], b = STARS[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, s0 = 0.34 * a[2], s1 = 0.34 * b[2], w = 0.05, A = [x + a[0] + ux * s0, z + a[1] + uz * s0], B = [x + b[0] - ux * s1, z + b[1] - uz * s1]; quad([[A[0] - uz * w, A[1] + ux * w], [B[0] - uz * w, B[1] + ux * w], [B[0] + uz * w, B[1] - ux * w], [A[0] + uz * w, A[1] - ux * w]], 1, 0); }
    STARS.forEach(([a, b, s], i) => { const q = 0.35 * Math.sin(i * 2.1), c = Math.cos(q) * s, n = Math.sin(q) * s, X = x + a, Z = z + b; quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): [number, number] => [X + u * c - v * n, Z + u * n + v * c]), 0, i * 1.7); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'stars in the well', ...over, uniforms: { uTime: U.uTime, uCam: U.uCamPos, uY: { value: WATER_Y + 0.05 }, uK: this.k }, // drawn where the line of sight meets the water, so that they lie deep and still come after the water in the picture; the ripples rock them
      vertexShader: /* glsl */`attribute vec4 aQ; uniform vec3 uCam; uniform float uTime, uY; varying vec4 vQ; void main(){ vQ = aQ; vec3 p = position; p.xz += 0.05 * vec2(sin(uTime * 1.3 + p.z * 2.1), cos(uTime * 1.1 + p.x * 1.9)); float t = (uY - uCam.y) / min(p.y - uCam.y, -0.01); p = uCam + (p - uCam) * clamp(t, 0.0, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`uniform float uTime, uK; varying vec4 vQ; void main(){ vec2 q = vQ.xy; if (vQ.z > 0.5) { float a = smoothstep(1.0, 0.3, abs(q.y)) * 0.42 * uK; gl_FragColor = vec4(vec3(0.85, 1.0, 0.95) * a, 0.0); return; }
        float tw = 0.86 + 0.14 * sin(uTime * 1.6 + vQ.w * 3.0), r = length(q), s = pow(abs(q.x) + 1e-4, 0.52) + pow(abs(q.y) + 1e-4, 0.52), px = fwidth(s) * 0.9 + 0.01; float a = smoothstep(0.94 + px, 0.94 - px, s / tw), b = smoothstep(0.66 + px, 0.66 - px, s / tw), d = smoothstep(0.27, 0.25, r);
        float h = pow(clamp(1.0 - r, 0.0, 1.0), 2.2) * 0.75; vec3 c = mix(vec3(1.5, 1.25, 0.62), vec3(2.3, 2.3, 2.1), max(b, d)); a = max(a, d); gl_FragColor = vec4((c * a + vec3(0.75, 0.95, 0.72) * h * (1.0 - a)) * uK, a * uK * 0.85); }` }));
    this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 1; this.mesh.name = 'stars in the well'; this.mesh.userData.noFit = true; this.mesh.frustumCulled = false;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
