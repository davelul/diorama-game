/**
 * Half-res ground-truth ambient occlusion with one-bounce colour bleeding, from depth only.
 *   geo:   view normal (reconstructed from depth) + linear depth relative to the focus plane (keeps half-float precision where it matters)
 *   gtao:  horizon search in screen slices; what the horizon hides from the sky is replaced by the radiance of whatever hides it
 *   blur ×2 (bilateral) → full-res upsample. Materials read the result next frame through U.uReproj and apply it to indirect light only.
 */
import * as THREE from 'three';
import { Pass, makeRT, type Uniforms } from '../fsq';
import { GLSL_IGN } from '../noise';
import { U } from '../shared';

export const GLSL_GEO = /* glsl */`
uniform sampler2D tGeo; uniform vec4 uProj; uniform float uZRef;
vec3 viewPos(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uProj.xy * z, -z); }
`;
export class GTAO {
  readonly geo = makeRT({ filter: THREE.NearestFilter, name: 'geo' });
  private lo = makeRT({ name: 'colorLo' });
  private a = makeRT({ name: 'aoA', filter: THREE.NearestFilter }); private b = makeRT({ name: 'aoB', filter: THREE.NearestFilter });
  readonly full = makeRT({ name: 'aoFull' });
  private pGeo: Pass; private pLo: Pass; private pAO: Pass; private pBlur: Pass; private pUp: Pass;
  constructor(shared: Uniforms) {
    const g = { tGeo: { value: this.geo.texture }, uProj: shared.uProj, uZRef: shared.uZRef };
    this.pGeo = new Pass('geo', /* glsl */`uniform sampler2D tDepth; uniform vec4 uProj; uniform float uZRef;
      float D(ivec2 p){ return texelFetch(tDepth, clamp(p, ivec2(0), textureSize(tDepth, 0) - 1), 0).r; }
      float Z(float d){ return uProj.z * uProj.w / (uProj.w - d * (uProj.w - uProj.z)); }
      vec3 V(ivec2 p, float d){ vec2 uv = (vec2(p) + 0.5) / vec2(textureSize(tDepth, 0)); float z = Z(d); return vec3((uv * 2.0 - 1.0) * uProj.xy * z, -z); }
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy) * 2; float c = D(p);
        float l = D(p - ivec2(1, 0)), r = D(p + ivec2(1, 0)), l2 = D(p - ivec2(2, 0)), r2 = D(p + ivec2(2, 0)), b = D(p - ivec2(0, 1)), t = D(p + ivec2(0, 1)), b2 = D(p - ivec2(0, 2)), t2 = D(p + ivec2(0, 2));
        vec3 P = V(p, c);
        // extrapolate from both sides and trust the one that lands on the centre: clean normals right up to silhouettes
        vec3 dx = abs(2.0 * l - l2 - c) < abs(2.0 * r - r2 - c) ? P - V(p - ivec2(1, 0), l) : V(p + ivec2(1, 0), r) - P;
        vec3 dy = abs(2.0 * b - b2 - c) < abs(2.0 * t - t2 - c) ? P - V(p - ivec2(0, 1), b) : V(p + ivec2(0, 1), t) - P;
        o = vec4(normalize(cross(dx, dy)), Z(c) - uZRef);
      }`, { tDepth: { value: null }, uProj: shared.uProj, uZRef: shared.uZRef });
    this.pLo = new Pass('colorLo', /* glsl */`uniform sampler2D t; void main(){ vec2 px = 1.0 / vec2(textureSize(t, 0)); vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++) { vec3 s = textureLod(t, vUv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * px, 0.0).rgb; if (!(s.r + s.g + s.b < 1e5)) continue; c += s / (1.0 + max(max(s.r, s.g), s.b) * 0.12); } o = vec4(c * 0.25, 1.0); }`, { t: { value: null } });
    this.pAO = new Pass('gtao', /* glsl */`${GLSL_GEO}${GLSL_IGN}
      uniform sampler2D tLo; uniform float uRadius, uPower;
      #define PI 3.14159265
      float fac(float x){ float a = abs(x), r = (-0.156583 * a + 1.570796) * sqrt(max(0.0, 1.0 - a)); return x >= 0.0 ? r : PI - r; }
      void main(){
        vec4 g = textureLod(tGeo, vUv, 0.0); float z = g.a + uZRef;
        if (z > uProj.w * 0.8) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
        vec2 res = vec2(textureSize(tGeo, 0)); vec3 N = g.rgb, P = viewPos(vUv, z), V = normalize(-P); P += N * z * 0.0012;
        float rpx = min(uRadius * res.y * 0.5 / (uProj.y * z), res.y * 0.16);
        float n1 = ign(gl_FragCoord.xy), n2 = fract(ign(gl_FragCoord.yx + 41.7) + 0.5 * n1);
        float vis = 0.0; vec3 gi = vec3(0.0);
        for (int s = 0; s < SLICES; s++) {
          float phi = (float(s) + n1) * PI / float(SLICES); vec2 om = vec2(cos(phi), sin(phi));
          vec3 dV = vec3(om, 0.0), od = dV - dot(dV, V) * V, ax = normalize(cross(od, V)), pn = N - ax * dot(N, ax);
          float ln = length(pn), cn = clamp(dot(pn, V) / max(ln, 1e-4), 0.0, 1.0), n = sign(dot(od, pn)) * fac(cn), sn = sin(n);
          for (int e = 0; e < 2; e++) {
            float sg = e == 0 ? 1.0 : -1.0, lowC = cos(n + sg * PI * 0.5), hc = lowC;
            // visibility of the arc between the view vector and the horizon angle h
            #define ARC(h) (0.25 * (cn + 2.0 * (h) * sn - cos(2.0 * (h) - n)))
            float arc = ARC(sg * fac(hc));
            for (int t = 0; t < STEPS; t++) {
              float q = (float(t) + n2) / float(STEPS); q = q * q * rpx + 1.2;
              vec2 uv = vUv + sg * om * q / res; if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
              float sz = textureLod(tGeo, uv, 0.0).a + uZRef; vec3 d = viewPos(uv, sz) - P; float dl = length(d) + 1e-5;
              float w = clamp((uRadius - dl) / (uRadius * 0.65), 0.0, 1.0);
              float sh = mix(lowC, dot(d, V) / dl, w);
              if (sh > hc) { hc = sh; float na = ARC(sg * fac(hc)); gi += textureLod(tLo, uv, 0.0).rgb * max(0.0, arc - na) * ln; arc = na; }
            }
            vis += arc * ln;
          }
        }
        vis /= float(SLICES); gi /= float(SLICES);
        o = vec4(min(gi, vec3(8.0)), clamp(pow(clamp(vis, 0.0, 1.0), uPower), 0.02, 1.0));
      }`, { ...g, tLo: { value: this.lo.texture }, uRadius: { value: 3.2 }, uPower: { value: 1.35 } }, { SLICES: 3, STEPS: 5 });
    this.pBlur = new Pass('aoBlur', /* glsl */`${GLSL_GEO} uniform sampler2D t; uniform vec2 dir;
      void main(){ vec4 g = textureLod(tGeo, vUv, 0.0); vec2 px = dir / vec2(textureSize(tGeo, 0)); float z = g.a + uZRef; float w = 0.3; vec4 s = textureLod(t, vUv, 0.0) * w; vec3 P = viewPos(vUv, z);   // low self weight: a lone bad normal (thin edges, grass) is outvoted by its neighbours
        for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 uv = vUv + px * float(i); vec4 h = textureLod(tGeo, uv, 0.0);
          float pd = abs(dot(viewPos(uv, h.a + uZRef) - P, g.rgb));
          float k = exp(-float(i * i) * 0.10 - pd * pd * 14.0) * pow(max(dot(g.rgb, h.rgb), 0.0), 6.0) + 0.09 / (1.0 + 16.0 * (h.a - g.a) * (h.a - g.a)); s += textureLod(t, uv, 0.0) * k; w += k; }
        o = s / w; }`, { ...g, t: { value: null }, dir: { value: new THREE.Vector2() } });
    this.pUp = new Pass('aoUp', /* glsl */`${GLSL_GEO} uniform sampler2D t, tDepth;
      void main(){ float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r, z = uProj.z * uProj.w / (uProj.w - d * (uProj.w - uProj.z)) - uZRef;
        vec2 res = vec2(textureSize(tGeo, 0)), f = gl_FragCoord.xy * 0.5 - 0.5 + 0.25; ivec2 b = ivec2(floor(f)); vec2 r = f - vec2(b); vec4 s = vec4(0.0); float w = 0.0;
        for (int i = 0; i < 4; i++) { ivec2 q = clamp(b + ivec2(i & 1, i >> 1), ivec2(0), ivec2(res) - 1); float bl = ((i & 1) == 1 ? r.x : 1.0 - r.x) * (i > 1 ? r.y : 1.0 - r.y);
          float k = (bl + 0.02) / (0.02 + abs(texelFetch(tGeo, q, 0).a - z)); s += texelFetch(t, q, 0) * k; w += k; }
        o = s / w; }`, { ...g, t: { value: null }, tDepth: { value: null } });
  }
  setSize(w: number, h: number): void { const a = w + 1 >> 1, b = h + 1 >> 1; this.geo.setSize(a, b); this.a.setSize(a, b); this.b.setSize(a, b); this.lo.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); this.full.setSize(w, h); }
  configure(slices: number, steps: number): void { this.pAO.def('SLICES', slices); this.pAO.def('STEPS', steps); }
  renderGeo(r: THREE.WebGLRenderer, depth: THREE.Texture): void { this.pGeo.u.tDepth.value = depth; this.pGeo.render(r, this.geo); }
  render(r: THREE.WebGLRenderer, color: THREE.Texture, depth: THREE.Texture, radius: number): void {
    this.pLo.u.t.value = color; this.pLo.render(r, this.lo);
    this.pAO.u.uRadius.value = radius; this.pAO.render(r, this.a);
    const u = this.pBlur.u; u.t.value = this.a.texture; u.dir.value.set(1, 0); this.pBlur.render(r, this.b); u.t.value = this.b.texture; u.dir.value.set(0, 1); this.pBlur.render(r, this.a);
    this.pUp.u.t.value = this.a.texture; this.pUp.u.tDepth.value = depth; this.pUp.render(r, this.full);
    U.tAO.value = this.full.texture;
  }
  passes(): Pass[] { return [this.pGeo, this.pLo, this.pAO, this.pBlur, this.pUp]; }
  dispose(): void { for (const t of [this.geo, this.lo, this.a, this.b, this.full]) t.dispose(); for (const p of this.passes()) p.dispose(); }
}
