/**
 * Ink lines. One full-screen triangle that is the first thing drawn on top of the finished opaque picture, before water, glass and smoke, so those cover the lines like everything else.
 *   where:  silhouettes = a jump in depth that no flat surface explains (second difference of the depth buffer, which is zero on any plane, however slanted);
 *           inner edges = a jump of the shading normal between two pixels of the same solid. Both are read from the resolved picture, so lines are as steady as the edges themselves.
 *   whose:  the nearer thing owns the line and lies underneath it: its strength (alpha, see celInk) and a deep version of its colour. Foliage, grass, ground: strength 0, no line, also not against each other.
 *   width:  screen pixels, thinner and fainter with distance. No line is ever thinner than a pixel: it fades instead, so nothing crawls.
 *   detail: figures (ink >= 0.72: heroes, pests, towers) always get all of their lines. Scenery gets a line only round what stands out by about six pixels or more, and inner edges only when one comes close:
 *           a line on every shingle of a distant roof is not drawing, it is flicker.
 */
import * as THREE from 'three';
import { LAYER, U } from '../shared';
import type { Uniforms } from '../fsq';

export class Ink {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** x tap distance in texels, y weight of the inner half of a silhouette, z distance (units) at which lines start to fade, w overall strength 0..1 */
  readonly line = new THREE.Vector4(1, 0, 50, 1);
  constructor(shared: Uniforms) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = new THREE.ShaderMaterial({
      name: 'ink', glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uProj: shared.uProj, uLine: { value: this.line } },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`precision highp float; precision highp int; layout(location = 0) out vec4 o;
        uniform sampler2D tOpaque, tOpaqueDepth; uniform vec4 uProj, uLine; const float STAND = 6.0;   /* pixels a part of the scenery must stand out before it gets a line */
        float inkOf(float a){ return a < 0.004 || a > 0.985 ? 0.0 : (floor(a * 7.2165) + 1.0) / 7.0; }
        float codeOf(float a){ return fract(a * 7.2165); }
        void main(){
          ivec2 p = ivec2(gl_FragCoord.xy), hi = textureSize(tOpaqueDepth, 0) - 1; int r = int(uLine.x + 0.5);
          ivec2 pe = min(p + ivec2(r, 0), hi), pw = max(p - ivec2(r, 0), ivec2(0)), pn = min(p + ivec2(0, r), hi), ps = max(p - ivec2(0, r), ivec2(0));
          float d = texelFetch(tOpaqueDepth, p, 0).r; vec4 q = vec4(texelFetch(tOpaqueDepth, pe, 0).r, texelFetch(tOpaqueDepth, pw, 0).r, texelFetch(tOpaqueDepth, pn, 0).r, texelFetch(tOpaqueDepth, ps, 0).r);
          vec4 x = vec4(texelFetch(tOpaqueDepth, ivec2(pe.x, pn.y), 0).r, texelFetch(tOpaqueDepth, ivec2(pw.x, ps.y), 0).r, texelFetch(tOpaqueDepth, ivec2(pw.x, pn.y), 0).r, texelFetch(tOpaqueDepth, ivec2(pe.x, ps.y), 0).r);
          float pxw = 2.0 * uProj.y / float(hi.y + 1), N = uProj.z, F = uProj.w, z = N * F / (F - d * (F - N)), k = (F - N) / (N * F);
          vec2 lap = vec2(q.x + q.y, q.z + q.w) - 2.0 * d, lad = vec2(x.x + x.y, x.z + x.w) - 2.0 * d; vec4 c = texelFetch(tOpaque, p, 0);
          // --- silhouettes
          vec2 near2 = vec2(min(q.x, q.y), min(q.z, q.w)); float dx = min(min(x.x, x.y), min(x.z, x.w)), dn = min(min(near2.x, near2.y), dx), zn = N * F / (F - min(dn, d) * (F - N));
          float in_ = max(max(lap.x, lap.y), 0.0) * k * z * z;      // step in units, seen from the thing behind and from the thing itself
          float s0 = 0.06 + zn * 0.0022, a = 0.0; vec3 col = c.rgb; float zl = z;
          // four directions vote, straight ones twice: a full line beside a straight edge, a quarter where the edge only touches a corner. That is what keeps slanted lines from breaking into dashes
          vec4 v = smoothstep(vec4(s0), vec4(s0 * 2.6), -vec4(lap, lad) * k * zn * zn); float so = min(1.0, dot(v, vec4(0.5, 0.5, 0.25, 0.25))), fig = floor(c.a * 7.2165) > 4.5 ? 1.0 : 0.0;
          if (so > 0.0) { ivec2 e = dn == q.x ? pe : dn == q.y ? pw : dn == q.z ? pn : dn == q.w ? ps : dn == x.x ? ivec2(pe.x, pn.y) : dn == x.y ? ivec2(pw.x, ps.y) : dn == x.z ? ivec2(pw.x, pn.y) : ivec2(pe.x, ps.y); vec4 h = texelFetch(tOpaque, e, 0);
            if (h.a * 7.2165 < 5.0) { float s = max(s0, STAND * pxw * zn); v = smoothstep(vec4(s), vec4(s * 2.6), -vec4(lap, lad) * k * zn * zn); so = min(1.0, dot(v, vec4(0.5, 0.5, 0.25, 0.25))); }
            a = so * min(1.0, inkOf(h.a) * 1.3); col = h.rgb; zl = zn; }
          float ic = inkOf(c.a);
          if (ic > 0.0) {
            float s1 = fig > 0.5 ? s0 : max(s0, STAND * pxw * z), si = smoothstep(s1, s1 * 2.6, in_) * uLine.y * ic; if (si > a) { a = si; col = c.rgb; zl = z; }
            // --- inner edges: only where all of it is the same solid
            float big = max(fig, 1.0 - smoothstep(0.018, 0.034, pxw * z));   // units per pixel: a shingle is about 0.4
            if (so < 0.3 && big > 0.0) {
              vec4 g = vec4(texelFetch(tOpaque, pe, 0).a, texelFetch(tOpaque, pw, 0).a, texelFetch(tOpaque, pn, 0).a, texelFetch(tOpaque, ps, 0).a), b = floor(g * 7.2165), nc = fract(g * 7.2165); float c0 = codeOf(c.a), b0 = floor(c.a * 7.2165);
              vec2 same = vec2(b.x == b0 && b.y == b0 ? 1.0 : 0.0, b.z == b0 && b.w == b0 ? 1.0 : 0.0), l2 = (vec2(nc.x + nc.y, nc.z + nc.w) - 2.0 * c0) * same * step(abs(lap) * k * z * z, vec2(s0 * 2.0));
              float cr = smoothstep(0.13, 0.30, max(l2.x, l2.y)) * 0.62 * ic * big; if (cr > a) { a = cr; col = c.rgb; zl = z; }
            }
          }
          a *= uLine.w * clamp(uLine.z / zl, 0.0, 1.0); if (a < 0.02) discard;
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); vec3 deep = max(vec3(0.0), mix(vec3(l), col, 1.45)) * 0.17 + l * vec3(0.012, 0.006, 0.030);   // a deep, slightly violet version of the paint below
          o = vec4(deep * a, a);
        }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'ink'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -1e9; this.mesh.layers.set(LAYER.REFRACT); this.mesh.userData.noFit = this.mesh.userData.backdrop = true; this.mesh.matrixAutoUpdate = false;
  }
  /** h = height of the internal picture in pixels; scale = dynamic resolution */
  resize(h: number): void { this.line.x = Math.max(1, Math.round(h / 1080)); this.line.y = Math.min(1, Math.max(0, (h - 620) / 500)); }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
