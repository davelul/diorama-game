/**
 * Water, warm air and light without a body: drops from gutters, awnings and umbrellas with their little rings, drawn puffs of steam from grates, pots and chimneys, bent neon and the band of light round it, discs of light in the drizzle, the beam and the panes of the tram, the ribbons on the canal.
 * They are eight drawings but ONE shader program (`air`): what it draws is a number (uKind), so the town costs the game one program for all of them. Every drawing uses the same two attributes, aA (vec4) and aB (vec3).
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import type { V3 } from '@/kit';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { PUFF_GLSL } from '@/render/water/puffs';
import { INSIDE } from './cloud';

/** needs tMirror (rgb = what glows, a = 0 sky · 0.5 house · 1 light), uMirrorVP, uMirrorK (uv per unit at distance 1) and CEL_GLSL */
export const RIBBON_GLSL = /* glsl */`
uniform sampler2D tMirror; uniform mat4 uMirrorVP; uniform vec2 uMirrorK;
/** p world point, w = sideways wave in units, cut = the brush strokes -1 .. 1 (2 = never lifts), soft 0 .. 1 = how early the tail fades. rgb flat colour of the ribbon, a = 0 sky .. 0.5 house. The tails are in the picture already (glow.ts, Proxy). */
vec4 ribbon(vec3 p, float w, float cut, float soft){
  vec3 v = normalize(p - cameraPosition); v.y = -v.y; vec4 c = uMirrorVP*vec4(p + v*4.0, 1.0); if (c.w < 0.1) return vec4(0.0);
  vec2 uv = c.xy/c.w*0.5 + 0.5, k = uMirrorK/c.w; uv.x += w*k.x; vec3 m = max(textureLod(tMirror, uv, 0.6).rgb, textureLod(tMirror, uv + vec2(0.0, 0.3*k.y), 1.6).rgb);
  float a = textureLod(tMirror, uv, 0.0).a; vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv)*smoothstep(vec2(1.0), vec2(0.97), uv);
  float l = max(m.r, max(m.g, m.b)); if (l < 0.02) return vec4(0.0, 0.0, 0.0, a); vec3 hue = m/l; hue = mix(hue, hue*hue, 0.45);
  // two flat tones that pale along the tail; near the light the brush never lifts, far out it leaves a few long gaps
  float near = smoothstep(0.10, 1.25, l), s = (0.36*celStep(0.10, l, 0.03) + 0.50*celStep(0.80, l, 0.06))*mix(0.30, 1.0, near)*celStep(mix(0.15, -1.6, near), cut, 0.05)*mix(1.0, smoothstep(0.16, 0.90, l), soft); return vec4(hue*s*e.x*e.y, a);
}
`;
const AIR_V = /* glsl */`attribute vec4 aA; attribute vec3 aB; uniform int uKind; uniform float uTime, uNight, uAmt; uniform vec2 uW; varying vec4 vP; varying vec3 vC, vN, vV;
  float on(vec2 q){ float k = smoothstep(q.x, q.x + 0.05, uNight); if (q.y > 0.0) { float f = fract(uTime*0.45 - q.y); k *= 0.12 + 0.88*smoothstep(0.0, 0.06, f)*smoothstep(0.62, 0.45, f); } return k; }
  void main(){ vP = vec4(0.0); vC = vN = vV = vec3(0.0); vec4 v;
    if (uKind == 0) { float k = on(aA.xy); vC = mix(mix(aB, vec3(0.75), 0.55)*0.62, mix(aB, vec3(1.0), 0.45)*1.9, k); v = modelViewMatrix*vec4(position, 1.0); } // glass of a neon tube
    else if (uKind == 1) { vC = aB*on(aA.xy); vP.x = aA.z; v = modelViewMatrix*vec4(position, 1.0); } // the band of light round it
    else if (uKind == 2) { vP.xy = position.xy; float f = 0.94 + 0.06*sin(uTime*7.0 + aA.x*3.0)*sin(uTime*4.3 + aA.z*5.0); v = viewMatrix*vec4(aA.xyz, 1.0); vC = aB*uNight*f*(0.18 + 0.82*smoothstep(5.0, 22.0, length(v.xyz))); v.xyz *= 1.0 - 0.6/length(v.xyz); v.xy += position.xy*aA.w; } // a disc round a lamp
    else if (uKind == 3) { float ph = fract(uTime/aB.y + aB.x), t = ph*aB.y, h = aA.y - aA.w, tf = sqrt(2.0*h/9.8); vec3 p = aA.xyz; vC = position; vP.x = step(aB.x*0.7, uAmt); // a drop and its ring
      if (position.z < 0.5) { float f = max(0.0, t - 0.25), y = aA.y - 4.9*f*f; vP.x *= step(aA.w, y); v = viewMatrix*vec4(p.x, y, p.z, 1.0); v.xyz += (viewMatrix*vec4(0.0, 1.0, 0.0, 0.0)).xyz*position.y*(0.05 + 0.34*min(1.0, f*3.0)); v.x += position.x*0.013; }
      else { float f = t - 0.25 - tf; vP.x *= step(0.0, f)*max(0.0, 1.0 - f*2.6); float r = 0.04 + f*0.42; v = viewMatrix*vec4(p.x + position.x*r, aA.w + 0.045, p.z + position.y*r, 1.0); } }
    else if (uKind == 4) { float life = aA.w > 0.5 ? 6.5 : 3.6, t = fract(uTime/life + aB.x), h = aA.w > 0.5 ? 2.6 : 1.5; vec3 p = aA.xyz; p.y += h*aB.y*(t*1.3 - 0.35*t*t); p.xz += uW*t*t*(aA.w > 0.5 ? 3.0 : 1.2)*aB.y + 0.12*vec2(sin(t*7.0 + aB.z), cos(t*5.0 + aB.z))*t; // steam, smoke
      float r = aB.y*(aA.w > 0.5 ? mix(0.16, 0.62, t) : mix(0.2, 0.72, sqrt(t))); vP = vec4(position.xy, aA.w, aB.z + aB.x*17.0); vC.x = t; v = viewMatrix*vec4(p, 1.0); v.xy += position.xy*r; }
    else { vP.xyz = position; vec4 w = modelMatrix*vec4(position, 1.0); vC = w.xyz; vV = normalize(cameraPosition - w.xyz); v = viewMatrix*w; if (uKind == 5) vN = normalize(mat3(modelMatrix)*vec3(aB.xy, 0.0)); } // the beam of the tram, its panes, the canal
    gl_Position = projectionMatrix*v; }`;
const AIR_F = /* glsl */`${CEL_GLSL}${RIBBON_GLSL}${PUFF_GLSL} varying vec4 vP; varying vec3 vC, vN, vV; uniform int uKind; uniform float uTime, uNight, uWetness, uAmt; uniform vec3 uSkyMid, uSunColor;
  float h_(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5); }
  void main(){
    if (uKind == 0) gl_FragColor = vec4(vC, 1.0);
    else if (uKind == 1) { float r = abs(vP.x), w = max(fwidth(vP.x), 0.01); gl_FragColor = vec4(vC*(0.34*smoothstep(1.0, 1.0 - w*2.0, r) + 0.42*smoothstep(0.52 + w, 0.52 - w, r)), 0.0); }
    else if (uKind == 2) { float r = length(vP.xy), w = max(fwidth(r), 0.004); if (r > 1.0) discard; float e = 1.0 - r, k = 0.30*smoothstep(0.17 + w, 0.17 - w, r) + 0.10*smoothstep(0.46, 0.34, r) + 0.06*(0.5 + 0.5*uWetness)*e*e*(1.0 + 2.0*r) + 0.06*exp(-r*5.0)*e; gl_FragColor = vec4(vC*k, 1.0); }
    else if (uKind == 3) { float a = vP.x; if (vC.z > 0.5) { float r = length(vC.xy); a *= smoothstep(0.62, 0.8, r)*smoothstep(1.0, 0.86, r)*0.5; } else a *= (1.0 - abs(vC.x))*0.75; if (a < 0.01) discard; gl_FragColor = vec4(mix(uSkyMid*1.1 + 0.15, vec3(0.62, 0.5, 0.36), uNight*0.7), a); }
    else if (uKind == 4) { float k_ = vP.z, t_ = vC.x; vec2 p = puffShape(vP.xy*1.05, fract(vP.w), t_*0.92, 1.0/max(length(fwidth(vP.xy)), 1e-4), vec2(0.42, 0.9)); if (p.x < 0.01) discard; vec3 li = mix(vec3(0.86, 0.90, 0.94), mix(vec3(0.42, 0.56, 0.68), vec3(0.95, 0.66, 0.48), 1.0 - k_), uNight), sh = li*mix(vec3(0.72, 0.78, 0.92), vec3(0.55, 0.62, 0.88), uNight); gl_FragColor = vec4(mix(sh, li, p.y), p.x*mix(0.62, 0.42, k_)*smoothstep(1.0, 0.7, t_)); }
    else if (uKind == 5) { if (abs(vC.x) > 31.5) discard; float e = pow(abs(dot(vN, vV)), 1.6), st = 0.7 + 0.6*h_(floor(vec2(vC.x*9.0 + vC.z*9.0, vC.y*2.2 + uTime*19.0))); gl_FragColor = vec4(vec3(1.0, 0.85, 0.58)*uAmt*e*st*pow(1.0 - vP.z, 2.0)*0.34, 1.0); }
    else if (uKind == 6) { float q = fract((vP.z + vP.y*0.8)*0.62 + 0.1), g = max(celStep(0.40, q, 0.01)*(1.0 - celStep(0.56, q, 0.01)), celStep(0.63, q, 0.01)*(1.0 - celStep(0.67, q, 0.01))); if (abs(vC.x) > ${INSIDE.toFixed(1)}) discard; gl_FragColor = vec4(mix(uSkyMid, vec3(1.0), 0.35 + 0.5*g)*mix(1.0, 0.7, uNight), mix(0.10, 0.34, g)*mix(1.0, 0.45, uNight)); } // clear glass with two slanted cuts of sky in it
    else { float x = vC.x, z = vC.z, t = uTime, w = sin(z*2.3 + x*0.4 + t*0.8)*0.66 + sin(z*5.1 - x*0.8 - t*1.2)*0.34, st = 0.7*sin(z*2.4 + 1.4*sin(x*0.6 + z*0.3) + t*0.5) + 0.3*sin(z*1.2 - x*0.5 - t*0.3); vec4 r = ribbon(vC, w*0.27, st, 0.0);
      float hs = celStep(0.28, r.a, 0.03); gl_FragColor = vec4(r.rgb*uNight, hs*mix(0.10, 0.22, uNight)); } }`;
export const AIR = { glass: 0, band: 1, disc: 2, drop: 3, puff: 4, beam: 5, pane: 6, canal: 7 } as const;
/** a material for one of the drawings; `amount` is how much it rains (drop) or shines (beam). Same side, same opacity class, same source for all, and no normals in the geometry: that is what makes them one program. */
export function air(kind: keyof typeof AIR, more: { amount?: { value: number }; wind?: { value: THREE.Vector2 }; mirror?: Record<string, THREE.IUniform> } = {}, look: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: 'raincity-air', transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: AIR_V, fragmentShader: AIR_F, ...look, uniforms: { ...CEL_UNIFORMS, tMirror: { value: null }, uMirrorVP: { value: new THREE.Matrix4() }, uMirrorK: { value: new THREE.Vector2(1, 1) }, ...more.mirror, uKind: { value: AIR[kind] }, uTime: U.uTime, uNight: U.uNight, uWetness: U.uWetness, uSkyMid: U.uSkyMid, uSunColor: U.uSunColor, uAmt: more.amount ?? { value: 1 }, uW: more.wind ?? { value: new THREE.Vector2() } } });
}
/** the brighter of the two wins: light laid over light never adds up to white */
export const BRIGHTER: Partial<THREE.ShaderMaterialParameters> = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

const quad = (): THREE.InstancedBufferGeometry => new THREE.InstancedBufferGeometry();
export function drips(list: { x: number; y: number; z: number; ground: number }[], amount: { value: number }): THREE.Mesh {
  const g = quad(), n = list.length * 2; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.instanceCount = n; const a = new Float32Array(n * 4), s = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const q = list[k % list.length]; a.set([q.x + Math.sin(k * 7.1) * 0.02, q.y, q.z + Math.cos(k * 3.7) * 0.02, q.ground], k * 4); s.set([(k * 0.618) % 1, 0.9 + ((k * 0.377) % 1) * 1.1, 0], k * 3); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(s, 3));
  const o = new THREE.Mesh(g, air('drop', { amount })); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = 'drips'; return o;
}
export interface Puff { at: V3; /** 0 = grate steam, warm-lit · 1 = chimney smoke */ kind: number; size?: number }
export function vapour(src: Puff[], wind: { value: THREE.Vector2 }): THREE.Mesh {
  const per = 6, n = src.length * per, g = quad(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 4), s = new Float32Array(n * 3); src.forEach((q, i) => { for (let k = 0; k < per; k++) { a.set([...q.at, q.kind], (i * per + k) * 4); s.set([k / per + i * 0.137, q.size ?? 1, (i * 3.7 + k * 1.93) % 6.28], (i * per + k) * 3); } }); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(s, 3));
  const o = new THREE.Mesh(g, air('puff', { wind })); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = 'vapour'; return o;
}
