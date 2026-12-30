/**
 * Air. Two painted things:
 *   depth: a veil of sky colour that thickens with distance and lies in the hollows, in closed form, exact per pixel, inside the develop pass on every quality level (GLSL_AIR);
 *   shafts: broad clean beams where light falls through a gap in the shade, plus a soft glow round the lamps: one small march at quarter resolution and one blur (medium and up).
 */
import * as THREE from 'three';
import { Pass, makeRT, type Uniforms } from '../fsq';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '../sunshadow';
import type { AirState } from '../atmo';
import type { LightPool } from '../lights';
import { CEL_UNIFORMS, EXPOSURE } from '../cel';

export const MAX_GLOW = 12;
/** airVeil(eye, dir, distance along dir) → rgb in-scatter, a = how much of the picture is left */
export const GLSL_AIR = /* glsl */`
uniform vec3 uBoxMin, uBoxMax; uniform vec4 uFog /* density, y, h, - */; uniform vec3 uFogSun, uFogAmb;
vec2 fogBox(vec3 ro, vec3 rd){ vec3 a = (uBoxMin - ro) / rd, b = (uBoxMax - ro) / rd, n = min(a, b), f = max(a, b); return vec2(max(max(n.x, n.y), max(n.z, 0.0)), min(f.x, min(f.y, f.z))); }
vec4 airVeil(vec3 ro, vec3 rd, float dist, vec3 sunDir){
  vec2 b = fogBox(ro, rd); b.y = min(b.y, dist); if (b.y <= b.x) return vec4(0.0, 0.0, 0.0, 1.0);
  float y0 = ro.y + rd.y * b.x - uFog.y, y1 = ro.y + rd.y * b.y - uFog.y, dy = y1 - y0, a0 = exp(-max(y0, 0.0) / uFog.z), a1 = exp(-max(y1, 0.0) / uFog.z);
  float od = uFog.x * (b.y - b.x) * (abs(dy) > 0.01 ? uFog.z * abs(a0 - a1) / abs(dy) : a0); od *= od / (od + 0.22); float T = exp(-od), s = 0.5 + 0.5 * dot(rd, sunDir);
  return vec4((1.0 - T) * mix(uFogAmb, uFogSun, s * s * s), T);
}
`;
export class Fog {
  private a = makeRT({ name: 'airA' }); private b = makeRT({ name: 'airB' });
  private march: Pass; private blur: Pass;
  readonly u: Uniforms;
  get texture(): THREE.Texture { return this.a.texture; }
  constructor(shared: Uniforms, tall: THREE.Texture) {
    this.u = {
      uBoxMin: { value: new THREE.Vector3(-30, -4, -26) }, uBoxMax: { value: new THREE.Vector3(30, 24, 26) }, uFog: { value: new THREE.Vector4() }, uFogSun: { value: new THREE.Color() }, uFogAmb: { value: new THREE.Color() },
      uFoot: { value: new THREE.Vector4(30, 26, 2.5, 0) }, uShaft: { value: new THREE.Color() }, uGlowN: { value: 0 }, uGlowP: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Vector4()) }, uGlowC: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Vector3()) },
      uCamPos: shared.uCamPos, uInvView: shared.uInvView,
    };
    this.march = new Pass('airShafts', /* glsl */`${SUN_SHADOW_GLSL}${GLSL_AIR}
      uniform sampler2D tDepth, tTall; uniform vec4 uProj; uniform mat4 uInvView; uniform vec3 uCamPos; uniform vec4 uFoot; uniform vec3 uShaft; uniform int uGlowN; uniform vec4 uGlowP[${MAX_GLOW}]; uniform vec3 uGlowC[${MAX_GLOW}];
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      // sunlit air counts as a beam where its surroundings are in shade: gaps between trees, windows, broken roofs. The beams run along the light, so they are drawn in the light's own plane
      float shaft(vec3 p){
        vec2 c = (uShadowMat * vec4(p, 1.0)).xy, m = textureLod(tTall, c, 0.0).rg; float sd = sqrt(max(m.y - m.x * m.x, 0.0) + 0.35), k = 1.0 / (1.0 + exp(-1.7 * (m.x - p.y) / sd));
        float s = textureLod(tNoise, c * uShadowInfo.z * 0.011 + uTime * 0.0006, 1.0).r; return smoothstep(0.12, 0.62, k) * smoothstep(0.42, 0.58, s);
      }
      void main(){
        float d = textureLod(tDepth, vUv, 0.0).r, z = uProj.z * uProj.w / (uProj.w - d * (uProj.w - uProj.z)); vec3 vd = vec3((vUv * 2.0 - 1.0) * uProj.xy, -1.0); float vl = length(vd), t1 = z * vl, sum = 0.0; vec3 rd = mat3(uInvView) * (vd / vl), S = vec3(0.0);
        vec2 bx = fogBox(uCamPos, rd); bx.y = min(bx.y, t1);
        if (bx.y > bx.x && uShaft.r + uShaft.g + uShaft.b > 1e-4) {
          float ds = (bx.y - bx.x) / float(STEPS), j = ign(gl_FragCoord.xy);
          for (int i = 0; i < STEPS; i++) {
            vec3 p = uCamPos + rd * (bx.x + (float(i) + j) * ds); vec2 e = abs(p.xz) - uFoot.xy + uFoot.z; float sd = length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - uFoot.z;
            float g = smoothstep(0.0, 5.0, -sd) * smoothstep(0.0, 6.0, uBoxMax.y - p.y); if (g < 1e-3) continue; sum += sunShadowHard(p) * shaft(p) * g * ds;
          }
          float c = 0.5 + 0.5 * dot(rd, uSunDir); S = uShaft * (1.0 - exp(-sum * 0.085)) * (0.7 + 0.9 * c * c);
        }
        for (int i = 0; i < uGlowN; i++) { // lamps: closed-form in-scatter along the ray
          vec3 L = uGlowP[i].xyz - uCamPos; float b = dot(L, rd), R = uGlowP[i].w, h2 = max(dot(L, L) - b * b, 0.12); if (h2 > R * R) continue;
          float h = sqrt(h2), hw = sqrt(R * R - h2), a0 = max(b - hw, 0.0), a1 = min(b + hw, t1); if (a1 <= a0) continue;
          float k = (atan((a1 - b) / h) - atan((a0 - b) / h)) / h, f = 1.0 - h2 / (R * R); S += uGlowC[i] * k * f * f;
        }
        o = vec4(S, z);
      }`, { ...SUN_SHADOW_UNIFORMS, ...this.u, uProj: shared.uProj, tDepth: { value: null }, tTall: { value: tall } }, { STEPS: 18 });
    // 13 taps on two rings: wide enough to melt the steps, keeps to its own depth
    this.blur = new Pass('airBlur', /* glsl */`uniform sampler2D t; void main(){ vec2 px = 1.0 / vec2(textureSize(t, 0)); vec4 c = textureLod(t, vUv, 0.0); vec3 s = c.rgb; float w = 1.0;
      for (int i = 0; i < 12; i++) { float a = float(i) * 1.0471976 + (i < 6 ? 0.0 : 0.5236), r = i < 6 ? 1.35 : 2.9; vec4 g = textureLod(t, vUv + vec2(cos(a), sin(a)) * r * px, 0.0); float k = (i < 6 ? 0.9 : 0.6) / (1.0 + 0.10 * abs(g.a - c.a)); s += g.rgb * k; w += k; }
      o = vec4(s / w, c.a); }`, { t: { value: null } });
  }
  configure(steps: number): void { this.march.def('STEPS', steps); }
  setSize(w: number, h: number): void { const a = Math.max(1, Math.ceil(w / 4)), b = Math.max(1, Math.ceil(h / 4)); this.a.setSize(a, b); this.b.setSize(a, b); }
  sync(a: AirState, lights: LightPool): void {
    const u = this.u, X = Math.max(0.05, a.exposure * EXPOSURE), lum = (c: THREE.Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, K = CEL_UNIFORMS.uCelKey.value, T = lum(K);
    u.uFog.value.set(a.fogDensity * 0.55, a.fogY, a.fogH, 0);
    // the veil: colour of the sky dyed by the mist, as bright as a half-lit wall; toward the light it takes the light's own colour
    const A = u.uFogAmb.value as THREE.Color, S = u.uFogSun.value as THREE.Color; A.copy(a.skyMid).lerp(a.skyLow, 0.35).multiply(a.fogColor); A.multiplyScalar((T * (0.50 - 0.16 * a.night)) / Math.max(1e-4, lum(A)));
    S.copy(a.sunColor).multiply(a.fogColor); S.multiplyScalar((T * 0.95) / Math.max(1e-4, lum(S))); S.lerp(A, 0.25 + 0.45 * a.night);
    (u.uShaft.value as THREE.Color).copy(K).multiplyScalar(0.18 * Math.min(1.6, a.rays) * (1 - 0.35 * a.night));
    const gain = (0.0022 + 0.10 * Math.min(0.03, a.fogDensity)) / X; let n = 0;
    for (const p of lights.active) { if (n >= MAX_GLOW) break; if (p.intensity <= 0.01) continue; u.uGlowP.value[n].set(p.position.x, p.position.y, p.position.z, p.distance); const k = p.intensity * gain; u.uGlowC.value[n].set(p.color.r * k, p.color.g * k, p.color.b * k); n++; }
    u.uGlowN.value = n;
  }
  render(r: THREE.WebGLRenderer, depth: THREE.Texture): void { this.march.u.tDepth.value = depth; this.march.render(r, this.b); this.blur.u.t.value = this.b.texture; this.blur.render(r, this.a); }
  passes(): Pass[] { return [this.march, this.blur]; }
  dispose(): void { this.a.dispose(); this.b.dispose(); this.march.dispose(); this.blur.dispose(); }
}
