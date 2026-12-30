/** Volumetric medium of the diorama: height fog with drifting wisps, sun shafts through the shadow map, halos around the lamps. Outside the glass box the air is clear. */
import * as THREE from 'three';
import { Pass, makeRT, type Uniforms } from '../fsq';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '../sunshadow';
import { GLSL_GEO } from './gtao';
import type { AirState } from '../atmo';
import type { LightPool } from '../lights';
import { SKY_K } from '../sky';

export const MAX_GLOW = 12;
/** Closed-form height fog along a ray inside the box: used by the raymarch for bounds and by `low` quality instead of it. */
export const GLSL_FOGBOX = /* glsl */`
uniform vec3 uBoxMin, uBoxMax; uniform vec4 uFog /* density, y, h, g */; uniform vec3 uFogSun, uFogAmb;
vec2 fogBox(vec3 ro, vec3 rd){ vec3 a = (uBoxMin - ro) / rd, b = (uBoxMax - ro) / rd, n = min(a, b), f = max(a, b); return vec2(max(max(n.x, n.y), max(n.z, 0.0)), min(f.x, min(f.y, f.z))); }
float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / (12.566 * pow(max(1e-3, 1.0 + g2 - 2.0 * g * c), 1.5)); }
float fogPhase(float c){ return mix(min(hg(c, uFog.w), 0.32), 0.085 + 0.045 * c * c, 0.55); }
`;
export class Fog {
  private a = makeRT({ name: 'fogA' }); private b = makeRT({ name: 'fogB' });
  private march: Pass; private blur: Pass; private div = 2;
  readonly u: Uniforms;
  get texture(): THREE.Texture { return this.a.texture; }
  constructor(shared: Uniforms, geo: THREE.Texture, noise3: THREE.Texture, blue: THREE.Texture, tall: THREE.Texture) {
    this.u = {
      uBoxMin: { value: new THREE.Vector3(-30, -4, -26) }, uBoxMax: { value: new THREE.Vector3(30, 24, 26) }, uFog: { value: new THREE.Vector4() }, uFogSun: { value: new THREE.Color() }, uFogAmb: { value: new THREE.Color() },
      uFoot: { value: new THREE.Vector4(30, 26, 2.5, 0) }, uNoiseAmt: { value: 0.5 }, uShaft: { value: 0 }, uGlowN: { value: 0 }, uGlowP: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Vector4()) }, uGlowC: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Vector3()) },
      uCamPos: shared.uCamPos, uInvView: shared.uInvView,
    };
    const g = { tGeo: { value: geo }, uProj: shared.uProj, uZRef: shared.uZRef };
    this.march = new Pass('fogMarch', /* glsl */`${GLSL_GEO}${SUN_SHADOW_GLSL}${GLSL_FOGBOX}
      uniform sampler3D tN3; uniform sampler2D tBlue; uniform mat4 uInvView; uniform vec3 uCamPos; uniform vec4 uFoot; uniform float uNoiseAmt; uniform int uGlowN; uniform vec4 uGlowP[${MAX_GLOW}]; uniform vec3 uGlowC[${MAX_GLOW}];
      uniform float uShaft; uniform sampler2D tTall; float gN, gE;
      // sunlit air counts as a shaft where its surroundings are in shade: gaps between trees, windows, broken roofs. Streaks run along the light.
      float shaft(vec3 p){
        vec2 c = (uShadowMat * vec4(p, 1.0)).xy, m = textureLod(tTall, c, 0.0).rg; float sd = sqrt(max(m.y - m.x * m.x, 0.0) + 0.35), k = 1.0 / (1.0 + exp(-1.7 * (m.x - p.y) / sd));
        vec2 q = c * uShadowInfo.z * 0.021; float s = textureLod(tNoise, q + uTime * 0.0011, 1.0).r * 0.6 + textureLod(tNoise, q * 3.1 - uTime * 0.0017, 1.0).a * 0.4;
        return smoothstep(0.08, 0.62, k) * (0.45 + 1.3 * smoothstep(0.3, 0.72, s));
      }
      float dens(vec3 p){
        float h = exp(-max(p.y - uFog.y, 0.0) / uFog.z);
        vec3 q = p * vec3(0.036, 0.062, 0.036) - vec3(uWind.x, 0.12, uWind.y) * uTime * 0.011;
        float n = textureLod(tN3, q, 0.0).r * 0.65 + textureLod(tN3, q * 2.6 + 0.4, 0.0).g * 0.35;
        vec2 e = abs(p.xz) - uFoot.xy + uFoot.z; float sd = length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - uFoot.z, edge = smoothstep(0.0, 5.0, -sd) * smoothstep(0.0, 7.0, uBoxMax.y - p.y);
        gN = n; gE = edge; return uFog.x * h * edge * mix(1.0, smoothstep(0.22, 0.85, n) * 2.1, uNoiseAmt);
      }
      void main(){
        float z = textureLod(tGeo, vUv, 0.0).a + uZRef; vec3 vd = vec3((vUv * 2.0 - 1.0) * uProj.xy, -1.0); float vl = length(vd); vec3 rd = mat3(uInvView) * (vd / vl); float t1 = z * vl;
        vec2 bx = fogBox(uCamPos, rd); bx.y = min(bx.y, t1);
        vec3 S = vec3(0.0); float T = 1.0;
        if (bx.y > bx.x && uFog.x > 0.0) {
          float ds = (bx.y - bx.x) / float(STEPS), j = texelFetch(tBlue, ivec2(gl_FragCoord.xy) & 63, 0).r; float cs = dot(rd, uSunDir); vec3 sun = uFogSun * fogPhase(cs), dust = uFogSun * uShaft * (0.06 + 0.10 * pow(0.5 + 0.5 * cs, 4.0));
          for (int i = 0; i < STEPS; i++) {
            vec3 p = uCamPos + rd * (bx.x + (float(i) + j) * ds); float d = dens(p); if (gE < 1e-4) continue;
            float v = sunShadowHard(p) * cloudShadow(p), a = 1.0 - exp(-d * ds); S += T * (a * (sun * v + uFogAmb) + (v > 0.01 ? dust * v * shaft(p) * gE * ds : vec3(0.0))); T *= 1.0 - a;
          }
        }
        for (int i = 0; i < uGlowN; i++) { // lamps: closed-form in-scatter along the ray
          vec3 L = uGlowP[i].xyz - uCamPos; float b = dot(L, rd), R = uGlowP[i].w, h2 = max(dot(L, L) - b * b, 0.12); if (h2 > R * R) continue;
          float h = sqrt(h2), hw = sqrt(R * R - h2), a0 = max(b - hw, 0.0), a1 = min(b + hw, t1); if (a1 <= a0) continue;
          float k = (atan((a1 - b) / h) - atan((a0 - b) / h)) / h, f = 1.0 - h2 / (R * R); S += uGlowC[i] * k * f * f;
        }
        o = vec4(S, T);
      }`, { ...SUN_SHADOW_UNIFORMS, ...g, ...this.u, tN3: { value: noise3 }, tTall: { value: tall }, tBlue: { value: blue } }, { STEPS: 28 });
    this.blur = new Pass('fogBlur', /* glsl */`${GLSL_GEO} uniform sampler2D t; uniform vec2 dir;
      void main(){ float z = textureLod(tGeo, vUv, 0.0).a; vec2 px = dir / vec2(textureSize(t, 0)); vec4 s = textureLod(t, vUv, 0.0); float w = 1.0;
        for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 uv = vUv + px * float(i); float d = abs(textureLod(tGeo, uv, 0.0).a - z), k = exp(-float(i * i) * 0.13) / (1.0 + d * d * 0.5); s += textureLod(t, uv, 0.0) * k; w += k; } o = s / w; }`, { ...g, t: { value: null }, dir: { value: new THREE.Vector2() } });
  }
  configure(steps: number, div: number): void { this.march.def('STEPS', steps); this.div = div; }
  setSize(w: number, h: number): void { const a = Math.max(1, Math.ceil(w / this.div)), b = Math.max(1, Math.ceil(h / this.div)); this.a.setSize(a, b); this.b.setSize(a, b); }
  /** low 0..1: how much of the golden-hour treatment applies (low sun, daylight): haze then takes its light from the sky more than from the sun, so it veils without dyeing */
  sync(a: AirState, lights: LightPool, low = 0): void {
    const u = this.u; u.uFog.value.set(a.fogDensity, a.fogY, a.fogH, a.fogG); u.uNoiseAmt.value = a.fogNoise;
    const c = a.sunColor, f = u.uFogSun.value as THREE.Color, y = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, d = 0.45 * low, gain0 = 1.7 - 1.05 * low;
    f.setRGB(c.r + (y - c.r) * d, c.g + (y - c.g) * d, c.b + (y - c.b) * d).multiply(a.fogColor).multiplyScalar(a.sunI * gain0);
    u.uShaft.value = 0.022 * a.rays * (1.7 / gain0) * (1 - 0.2 * low); // fine dust above the mist: catches light, hides nothing. Keeps its strength when the haze is held back
    u.uFogAmb.value.copy(a.skyMid).lerp(a.skyLow, 0.4 - 0.25 * low).multiply(a.fogColor).multiplyScalar(a.skyI * SKY_K * (0.55 + 0.2 * low));
    const gain = 0.004 + 0.32 * Math.min(0.03, a.fogDensity); let n = 0;
    for (const p of lights.active) { if (n >= MAX_GLOW) break; if (p.intensity <= 0.01) continue; u.uGlowP.value[n].set(p.position.x, p.position.y, p.position.z, p.distance); const k = p.intensity * gain; u.uGlowC.value[n].set(p.color.r * k, p.color.g * k, p.color.b * k); n++; }
    u.uGlowN.value = n;
  }
  render(r: THREE.WebGLRenderer): void {
    this.march.render(r, this.a);
    const u = this.blur.u; u.t.value = this.a.texture; u.dir.value.set(1, 0); this.blur.render(r, this.b); u.t.value = this.b.texture; u.dir.value.set(0, 1); this.blur.render(r, this.a);
  }
  passes(): Pass[] { return [this.march, this.blur]; }
  dispose(): void { this.a.dispose(); this.b.dispose(); this.march.dispose(); this.blur.dispose(); }
}
