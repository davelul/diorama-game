/**
 * Where a river of melt goes over the edge. On its last metres the crust breaks into smaller and smaller floes and the glow opens between them; the lip is rounded and uneven, stones stand in it and the flow bends round them; a few dark floes ride down the first metres before they are swallowed.
 * It lies over the last stretch of the river and over the head of the kit's fall, in the same molten tones as both. All lips of an island are one mesh.
 */
import * as THREE from 'three';
import { HANG_FRAG, HANG_VERT, hangUniforms } from '@/kit/island';
import type { Engine } from '@/render/engine';
import { LAYER } from '@/render/shared';
import { MOLTEN_GLSL } from '@/render/water/molten';
import { laceTexture } from '@/render/water/lace';

export interface Lip { /** the edge, and the way out */ x: number; y: number; z: number; nx: number; nz: number; width: number; /** how far inside it begins */ lead: number; /** how far down it covers the fall */ drop: number; /** stones in it: along the edge, outward, half width */ stones: [number, number, number][]; seed: number }
const G = 6.5;
export function lips(engine: Engine, list: Lip[], heat: THREE.IUniform<number>): { mesh: THREE.Mesh; dispose(): void } {
  const pos: number[] = [], nor: number[] = [], aq: number[] = [], ar: number[] = [], idx: number[] = [];
  for (const L of list) {
    const hw = L.width / 2, nu = Math.max(10, Math.round(L.width / 0.26)), k0 = pos.length / 3, V = 0.85 + 0.1 * Math.min(1, L.width / 5), T = Math.sqrt((2 * L.drop) / G), uneven = Math.min(1, L.width / 4.5), rows: [number, number][] = []; // (distance before the edge, time after it)
    const ni = Math.max(6, Math.round(L.lead / 0.24)), nd = 18; for (let i = 0; i <= ni; i++) rows.push([-L.lead * (1 - i / ni), 0]); for (let i = 1; i <= nd; i++) rows.push([0, (i / nd) * T]);
    const edge = (w: number): number => uneven * (0.42 * Math.sin(w * 1.15 + L.seed) + 0.26 * Math.sin(w * 2.9 + L.seed * 2.3)) - 0.10 * (w / hw) ** 2, sill = (w: number): number => uneven * (0.16 * Math.sin(w * 1.7 + L.seed * 3.1) + 0.10 * Math.sin(w * 3.7 + L.seed)) - 0.05;
    rows.forEach(([q, a], j) => { for (let i = 0; i <= nu; i++) {
      const w = ((i / nu) * 2 - 1) * hw, e = edge(w), near = Math.max(0, 1 + q / 1.1), out = q * (1 + e / L.lead) + e + V * a, along = q + e; let y = L.y + 0.12 + (a > 0 ? sill(w) - 0.16 - V * 0.55 * a - 0.5 * G * a * a : (sill(w) - 0.16) * near * near), lift = 0, bend = 0, rim = 9;
      for (const [su, so, sr] of L.stones) { const du = w - su, dq = (a > 0 ? e + 0.9 * a * 3 : along) - so, d = dq < 0 ? Math.hypot(du, dq) - sr : Math.abs(du) - sr * Math.max(0.1, 1 - 0.34 * dq), f = Math.exp(-Math.max(0, d) / 0.45) * (dq < 0 ? Math.exp(-((dq / (sr * 1.6)) ** 2)) : Math.exp(-dq / 2.4)); rim = Math.min(rim, d); lift = Math.max(lift, 0.16 * f); bend -= Math.sign(du || 1) * 0.5 * sr * f; }
      y += lift; const x = L.x + L.nx * out + L.nz * w, z = L.z + L.nz * out - L.nx * w, sl = a > 0 ? V * 0.55 + G * a : 0.5 * near, l = Math.hypot(V, sl); pos.push(x, y, z); nor.push((L.nx * sl) / l, V / l, (L.nz * sl) / l); aq.push(w + bend, a > 0 ? a : along / 0.5, a > 0 ? 0.5 * G * a * a : 0, q + L.lead); ar.push(rim, hw - Math.abs(w), L.drop, L.seed); } void j; });
    const n = rows.length; for (let j = 0; j < n - 1; j++) for (let i = 0; i < nu; i++) { const a = k0 + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(aq, 4)); g.setAttribute('aL', new THREE.Float32BufferAttribute(ar, 4)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ name: 'forge-lip', toneMapped: false, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: hangUniforms({ tLace: { value: laceTexture(engine.renderer, engine.quality.name === 'low' ? 512 : 1024) }, uHot: heat }),
    vertexShader: /* glsl */`${HANG_VERT} attribute vec4 aQ, aL; varying vec3 vW; varying vec4 vQ, vL; void main(){ vQ = aQ; vL = aL; vW = position; vW.y += 0.03 * sin(uTime * 0.8 + position.x * 1.7) * step(aQ.z, 0.01); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`${HANG_FRAG} ${MOLTEN_GLSL} uniform sampler2D tLace; uniform float uHot; varying vec3 vW; varying vec4 vQ, vL;
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      void main(){
        float down = vQ.z / vL.z, on = vQ.w, edge = smoothstep(0.0, 3.4, on), e = vQ.y - uTime; vec2 p = vec2(vQ.x, e * 0.5) + vL.w * 7.0;   // what lies on the melt goes with it, and is drawn out as it falls
        float n0 = texture2D(tLace, vec2(vQ.x * 0.13 + vL.w, e * 0.045)).a, n1 = texture2D(tLace, vec2(vQ.x * 0.55 + vL.w * 0.3, e * 0.085)).a;
        // floes: shards with a seam between them that opens toward the edge; more and more of them are gone
        vec2 s = (p + (n0 - 0.5) * 0.5) * vec2(1.15, 1.35), c = floor(s), f = s - c; float a = 9.0, b = 9.0, id = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), r = h2(c + o), q = o + 0.12 + 0.76 * r - f; float d = dot(q, q); if (d < a) { b = a; a = d; id = r.x * 0.7 + r.y * 0.3; } else b = min(b, d); } a = sqrt(a); b = sqrt(b);
        float gap = mix(0.05, 0.27, edge) + 0.45 * down, left = 1.0 - smoothstep(0.16, 0.0, 1.0 - 0.34 * edge - 0.62 * down - fract(id * 17.3)), w = max(fwidth(b - a), 0.012), body = (b - a) - gap - left * 2.0 - (n1 - 0.5) * 0.12, floe = smoothstep(-w, w, body) * step(0.06, vL.x), crust = smoothstep(0.16 - w, 0.16 + w, body);
        // the melt itself: orange, with yellow strands along the way it runs; hottest where it is pressed past a stone, red where it cools beside a floe
        float t = 0.64 + 0.62 * (n1 - 0.5) + 0.30 * (n0 - 0.5) + 0.06 * edge - 0.16 * smoothstep(0.16, 0.02, abs(body)) * step(body, 0.0) - 0.10 * down; t += 0.26 * smoothstep(0.42, 0.06, vL.x) * smoothstep(-0.1, 0.05, vL.x); t = clamp(t, 0.36, 0.88);
        vec3 hot = molten(t, 0.015 + fwidth(t) * 0.7) * uHot * mix(1.0, 0.70, smoothstep(0.0, 0.5, down)), col = mix(hot, mix(vec3(0.34, 0.060, 0.030), mix(vec3(0.080, 0.050, 0.072), vec3(0.13, 0.088, 0.115), step(0.5, id)), crust), floe);
        float cov = smoothstep(0.0, 0.10, on - 1.3 * n0 - 0.5 * n1 + 0.35) * smoothstep(0.0, 0.08, vL.y - 0.30 * n1 - down * (0.55 + 1.5 * n0)) * smoothstep(-0.03, 0.03, 1.12 - down - 1.05 * n1 - 0.25 * n0 * down - 0.35 * smoothstep(0.75, 1.0, down)); if (cov < 0.04) discard;
        gl_FragColor = vec4(hangFar(col, vW) * cov, cov); }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lips of the melt'; mesh.layers.set(LAYER.REFRACT); mesh.renderOrder = 7; mesh.castShadow = false; mesh.userData.noFit = true; return { mesh, dispose() { g.dispose(); m.dispose(); } };
}
