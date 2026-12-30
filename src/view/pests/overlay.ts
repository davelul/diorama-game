/** Two tiny instanced overlays drawn in the FX layer: soft contact shadows and enamel health bars / status glyphs. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';

const quad = (attrs: [string, number][], cap: number): { g: THREE.InstancedBufferGeometry; a: THREE.InstancedBufferAttribute[] } => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = attrs.map(([n, s]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }); g.instanceCount = 0; return { g, a };
};
export class Overlay {
  private cap = 640; private q: ReturnType<typeof quad>; n = 0; readonly mesh: THREE.Mesh;
  constructor(kind: 'contact' | 'bar') {
    this.q = quad([['iA', 4], ['iB', 4]], this.cap);
    const mat = kind === 'contact' ? new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      // iA = xyz, yaw · iB = rx, rz, pitch, strength
      vertexShader: /* glsl */`attribute vec4 iA; attribute vec4 iB; varying vec2 vP; varying float vA; void main(){ vP = position.xy; vA = iB.w; float s = sin(iA.w), c = cos(iA.w); vec2 q = position.xy * iB.xy; float y = -q.y * iB.z; vec3 w = vec3(iA.x + c * q.x + s * q.y, iA.y + y + 0.035, iA.z - s * q.x + c * q.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: /* glsl */`varying vec2 vP; varying float vA; void main(){ float d = dot(vP, vP); if (d > 1.0) discard; float a = (1.0 - d); gl_FragColor = vec4(vec3(0.012, 0.010, 0.014), a * a * vA); }`,
    }) : new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      // iA = xyz, half width · iB = hp, lagging hp, shield, kind + alpha*0.99
      vertexShader: /* glsl */`attribute vec4 iA; attribute vec4 iB; varying vec2 vP; varying vec4 vB; varying float vW; void main(){ vB = iB; float kind = floor(iB.w); vec2 hs = kind < 0.5 ? vec2(iA.w, 0.062) : vec2(iA.w); vW = hs.x / hs.y; vP = position.xy * vec2(vW, 1.0); vec4 mv = viewMatrix * vec4(iA.xyz, 1.0); mv.xy += position.xy * hs; mv.z += 0.7; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`uniform float uTime; varying vec2 vP; varying vec4 vB; varying float vW;
        float cap(vec2 p, float w, float r){ p.x = max(abs(p.x) - w + r, 0.0); return length(p) - r; }
        float seg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0.0, 1.0)); }
        float zed(vec2 p, float s){ p /= s; float d = min(seg(p, vec2(-0.5, 0.5), vec2(0.5, 0.5)), min(seg(p, vec2(0.5, 0.5), vec2(-0.5, -0.5)), seg(p, vec2(-0.5, -0.5), vec2(0.5, -0.5)))); return (d - 0.13) * s; }
        float star(vec2 p, float r){ float a = atan(p.x, p.y), k = 1.2566; a = mod(a + k * 0.5, k) - k * 0.5; p = length(p) * vec2(sin(abs(a)), cos(a)); return max(dot(p - vec2(0.0, r), normalize(vec2(0.42, 0.30))), -1.0) * 0.8; }
        void main(){ float kind = floor(vB.w), al = fract(vB.w); float px = fwidth(vP.y) * 0.9; vec4 c = vec4(0.0);
          if (kind < 0.5) {
            float d = cap(vP, vW, 1.0); float o = smoothstep(px, -px, d); float u = vP.x / (vW - 0.45) * 0.5 + 0.5; float in_ = smoothstep(px, -px, cap(vP, vW - 0.42, 0.58)); 
            vec3 good = vec3(0.24, 0.42, 0.13), midc = vec3(0.80, 0.42, 0.06), bad = vec3(0.62, 0.05, 0.035); vec3 f = vB.x > 0.5 ? mix(midc, good, (vB.x - 0.5) * 2.0) : mix(bad, midc, vB.x * 2.0);
            f *= 0.85 + 0.45 * smoothstep(-0.2, 0.6, vP.y); vec3 back = vec3(0.045, 0.030, 0.022); vec3 col = mix(back, vec3(0.95, 0.80, 0.55), step(u, vB.y)); col = mix(col, f, step(u, vB.x)); if (vB.z > 0.0) col = mix(col, vec3(0.55, 0.70, 0.88) * (0.8 + 0.5 * smoothstep(-0.2, 0.6, vP.y)), step(u, vB.z) * step(-0.05, vP.y));
            c = vec4(mix(vec3(0.030, 0.018, 0.012), col, in_), o * 0.94);
          } else if (kind < 1.5) { /* asleep */
            float t = uTime * 0.55; float a = 0.0; for (int i = 0; i < 3; i++) { float k = fract(t + float(i) / 3.0); vec2 p = vP - vec2(-0.45 + k * 0.8 + 0.12 * sin(k * 7.0), -0.75 + k * 1.4); float s = 0.22 + 0.30 * k; a = max(a, smoothstep(px, -px, zed(p, s)) * smoothstep(0.0, 0.2, k) * smoothstep(1.0, 0.7, k)); } c = vec4(vec3(0.78, 0.84, 1.0), a);
          } else if (kind < 2.5) { /* stunned: three brass stars on a tilted orbit */
            for (int i = 0; i < 3; i++) { float k = uTime * 3.4 + float(i) * 2.0944; vec2 q = vec2(sin(k) * 0.68, cos(k) * 0.24); float s = 0.8 + 0.25 * -cos(k); float d = star((vP - q) / s, 0.24); float a = smoothstep(px, -px, d); c = mix(c, vec4(vec3(1.25, 0.78, 0.22) * (0.75 - 0.35 * cos(k)), 1.0), a); }
          } else { /* confused: a lazy spiral */
            float r = length(vP), a = atan(vP.y, vP.x); float s = abs(fract(a / 6.2832 + r * 2.3 - uTime * 0.8) - 0.5); float d = smoothstep(0.36, 0.42, s) * smoothstep(0.86, 0.74, r) * smoothstep(0.03, 0.1, r); c = vec4(vec3(0.80, 0.55, 0.95), d);
          }
          if (c.a * al < 0.01) discard; gl_FragColor = vec4(c.rgb, c.a * al); }`,
      uniforms: { uTime: { value: 0 } },
    });
    this.mesh = new THREE.Mesh(this.q.g, mat); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = kind === 'contact' ? -5 : 50; this.mesh.name = 'pest:' + kind;
  }
  begin(): void { this.n = 0; }
  add(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number): void { if (this.n >= this.cap) return; const i = this.n++ * 4, A = this.q.a[0].array as Float32Array, B = this.q.a[1].array as Float32Array; A[i] = a; A[i + 1] = b; A[i + 2] = c; A[i + 3] = d; B[i] = e; B[i + 1] = f; B[i + 2] = g; B[i + 3] = h; }
  end(t: number): void { this.mesh.visible = this.n > 0; this.q.g.instanceCount = this.n; if (this.n) for (const a of this.q.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } const u = (this.mesh.material as THREE.ShaderMaterial).uniforms.uTime; if (u) u.value = t; }
  dispose(): void { this.mesh.removeFromParent(); this.q.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
