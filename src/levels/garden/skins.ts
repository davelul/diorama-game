/**
 * The three surfaces of this garden that no kit has: koi under the water, petals on top of it, raked gravel in the court. One patched material with a switch, so that they are one program and not three.
 * Attributes: koi aK (nose 0 .. tail 1, fin), aS (kind, seed), aD (tail, bend, stroke) · petals aP (x, z, turn, size), aE (seed, how free) · gravel none.
 */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';

export const enum Skin { Koi = 1, Petal = 2, Gravel = 3 }
/** room for so many stones and plots in the gravel */
export const STONES = 10;
const NAME = { [Skin.Koi]: 'koi', [Skin.Petal]: 'raft', [Skin.Gravel]: 'raked' } as const;
export function skin(kind: Skin, own: Record<string, THREE.IUniform> = {}): THREE.MeshStandardMaterial {
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: NAME[kind], color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, ...(kind === Skin.Gravel ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}) }), {
    key: 'gardenSkins1', uniforms: { uSkin: { value: kind }, tNz: U.tNoise, uSt: { value: Array.from({ length: STONES }, () => new THREE.Vector4(999, 999, 0, 0)) }, uCo: { value: new THREE.Vector4(0, 0, 1, 1) }, uPaw: { value: new THREE.Vector4(0, 0, 1, 0) }, ...own },
    vertexPars: /* glsl */`uniform int uSkin; uniform sampler2D tNz; attribute vec2 aK, aE; attribute vec4 aS, aD, aP; varying vec3 vKo; varying vec2 vKk; varying vec4 vKs;`,
    vertexPos: /* glsl */`vKo = position; vKk = aK; vKs = aS; if (uSkin == ${Skin.Koi}) { float s = aK.x; float w = 0.012 + 0.10*s*s; float a = aD.x - s*5.2; transformed.x += sin(a)*w*aD.z + aD.y*(s - 0.35)*(s - 0.35)*0.75; transformed.z += abs(aD.y)*s*0.05; if (aK.y > 0.5 && abs(position.x) > 0.07 && s < 0.3) transformed.y += sin(aD.x*0.6 + position.x*6.0)*0.03; vKo = position; vKk = aK; vKs = aS; }
      else if (uSkin == ${Skin.Petal}) { vec2 q = aP.xy; float t = uTime; vec2 dr = (textureLod(tNz, q*0.03 + t*0.0035, 0.0).rg - 0.5)*2.2*aE.y + vec2(sin(t*0.21 + aE.x*40.0), cos(t*0.17 + aE.x*31.0))*0.10*aE.y; q += dr; vec4 w = textureLod(tWater, (q - uCausticsRect.xy)/uCausticsRect.zw, 0.0); float y = w.g > 0.01 ? w.r : uWaterY; float a = aP.z + t*0.06*(aE.x - 0.5) + dr.x; float s = sin(a), c = cos(a), k = 0.23*aP.w*step(0.012, w.g); vec3 p = transformed*k; transformed = vec3(q.x + c*p.x + s*p.z, y + 0.022 + p.y*1.4, q.y - s*p.x + c*p.z); vKs.x = aE.x; }`,
    fragPars: /* glsl */`uniform int uSkin; uniform sampler2D tNz; varying vec3 vKo; varying vec2 vKk; varying vec4 vKs; uniform vec4 uSt[${STONES}]; uniform vec4 uCo, uPaw; float kN(vec2 p){ return texture(tNz, p).r; }
      /** 0 in a furrow, 1 on the ridge between two */
      float rake(vec2 p){
        float L = uCo.w, best = 1e4; vec2 pw = p + (texture(tNz, p*0.045).rg - 0.5)*0.16;
        for (int i = 0; i < ${STONES}; i++){ float q = length(pw - uSt[i].xy) - uSt[i].z; best = min(best, q); if (uSt[i].w > 0.5 && length(p - uSt[i].xy) < uSt[i].z) discard; }
        float e = uCo.z - length(p - uCo.xy), ph = best; if (best > L*3.0) ph = dot(pw, vec2(0.309, 0.951)); if (e < L*2.0) ph = e;
        float px = fwidth(ph)/L, t = abs(fract(ph/L) - 0.5)*2.0, w = max(px*1.5, 0.05); float k = mix(1.0 - smoothstep(0.70 - w, 0.70 + w, t), 0.72, smoothstep(0.30, 0.65, px));
        vec2 a = uPaw.xy, b = uPaw.zw, u = normalize(b - a), v = vec2(-u.y, u.x); float s0 = dot(p - a, u), o0 = dot(p - a, v) - 0.35*sin(s0*0.55);
        if (s0 > -0.1 && s0 < length(b - a)) { float n = floor(s0/0.42); vec2 q = vec2(s0 - (n + 0.5)*0.42, o0 - (mod(n, 2.0) < 0.5 ? 0.12 : -0.12)); float d = length(q*vec2(1.1, 0.95) + vec2(0.026, 0.0)) - 0.066; for (int i = 0; i < 4; i++){ float an = (float(i) - 1.5)*0.52; d = min(d, length(q - vec2(cos(an), sin(an))*0.118) - 0.029); } float f = max(fwidth(p.x) + fwidth(p.y), 0.004); k = mix(k, 1.0, smoothstep(0.075 + f, 0.075 - f, d)); k = mix(k, 0.0, smoothstep(f, -f, d)); }
        return k; }`,
    fragColor: /* glsl */`if (uSkin == ${Skin.Koi}) { float s = vKk.x, sd = vKs.y, up = smoothstep(-0.02, 0.05, vKo.y); vec2 q = vec2(s*0.42 + sd*0.137, vKo.x*0.9 + sd*0.31); float n = kN(q), n2 = kN(q*1.7 + 0.37);
        vec3 wh = vec3(0.93, 0.90, 0.86), red = vec3(0.86, 0.12, 0.04), blk = vec3(0.045, 0.040, 0.10); vec3 c = wh; float k = vKs.x + 0.5; float body = 1.0 - vKk.y;
        float hi = smoothstep(0.50, 0.535, n + 0.10*sin(s*17.0 + sd*3.0))*up*smoothstep(0.80, 0.74, s)*smoothstep(0.015, 0.05, s); float su = smoothstep(0.60, 0.625, n2)*up;
        if (k < 1.0) c = mix(wh, red, hi*body); else if (k < 2.0) { c = mix(wh, red, hi*body); c = mix(c, blk, su*body*smoothstep(0.16, 0.24, s)); } else if (k < 3.0) { c = mix(blk, red, hi*body); c = mix(c, wh, smoothstep(0.54, 0.57, kN(q*1.3 + 0.71))*body); if (vKk.y > 0.5) c = mix(blk, wh, smoothstep(0.12, 0.2, abs(vKo.x))); }
        else if (k < 4.0) c = mix(vec3(0.93, 0.50, 0.07), vec3(1.0, 0.76, 0.26), smoothstep(0.050, 0.044, abs(vKo.x))*up); else if (k < 5.0) { float d = length(vec2(s - 0.115, vKo.x)); c = mix(wh, red, smoothstep(0.052, 0.045, d)*step(0.0, vKo.y)); } else { c = mix(vec3(0.20, 0.36, 0.60), vec3(0.50, 0.66, 0.82), smoothstep(0.040, 0.046, abs(vKo.x))); c = mix(c, vec3(0.90, 0.30, 0.08), smoothstep(0.012, 0.0, vKo.y)); c = mix(c, vec3(0.62, 0.68, 0.70), smoothstep(0.17, 0.11, s)); if (vKk.y > 0.5) c = vec3(0.74, 0.30, 0.12); }
        float ey = smoothstep(0.016, 0.012, length(vec2(s - 0.062, abs(vKo.x) - 0.053)))*step(-0.01, vKo.y); c = mix(c, vec3(0.01), ey*body);
        if (vKk.y > 0.5) c = mix(c, c*1.1 + 0.05, 0.5); diffuseColor.rgb = c; }
      else if (uSkin == ${Skin.Petal}) diffuseColor.rgb = mix(vec3(0.96, 0.62, 0.72), vec3(0.98, 0.84, 0.89), step(0.5, vKs.x)); else diffuseColor.rgb = mix(vec3(0.53, 0.54, 0.70), vec3(0.74, 0.71, 0.68), rake(vWPos.xz));`,
    fragEmissive: /* glsl */`if (uSkin == ${Skin.Koi}) totalEmissiveRadiance += diffuseColor.rgb*(uSkyMid*0.42 + uSunColor*0.045); else if (uSkin == ${Skin.Petal}) totalEmissiveRadiance += diffuseColor.rgb*uSkyMid*0.06;`,
  });
  Object.assign(mat.userData, { ink: kind === Skin.Koi ? 0.5 : 1, noWet: true }); return mat;
}
