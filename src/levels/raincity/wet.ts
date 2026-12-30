/**
 * Wet streets, drawn. The painted ground (paving.ts) darkens toward teal when it rains, puddles get one crisp outline with the sky and the houses standing on their heads inside,
 * and every lit window, lamp and neon sign lays a long wavy ribbon of flat colour toward the viewer, cut into strokes on rough stone and whole in the puddles.
 * The canal wears the same ribbons on longer waves.
 */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER } from '@/render/shared';
import { HX, HZ } from './plan';
import type { Mirror } from './glow';

/** needs tMirror (rgb = what glows, a = 0 sky · 0.5 house · 1 light), uMirrorVP, uMirrorK (uv per unit at distance 1) and CEL_GLSL */
export const RIBBON_GLSL = /* glsl */`
uniform sampler2D tMirror; uniform mat4 uMirrorVP; uniform vec2 uMirrorK;
/** p world point, w = sideways wave in units, reach = how far a light is drawn out. rgb flat colour of the ribbon, a = 0 sky .. 0.5 house */
vec4 ribbon(vec3 p, float w, float reach){
  vec3 v = normalize(p - cameraPosition); v.y = -v.y; vec4 c = uMirrorVP*vec4(p + v*4.0, 1.0); if (c.w < 0.1) return vec4(0.0);
  vec2 uv = c.xy/c.w*0.5 + 0.5, k = uMirrorK/c.w; uv.x += w*k.x; vec3 m = vec3(0.0);
  for (int i = 0; i < 6; i++) { float f = float(i)/5.0, o = mix(-0.9, 1.6, f)*reach; vec4 s = textureLod(tMirror, uv + vec2(0.0, o*k.y), 1.0); m = max(m, s.rgb*(1.0 - 0.55*abs(f - 0.36)/0.64)); }
  float a = textureLod(tMirror, uv, 0.0).a; vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv)*smoothstep(vec2(1.0), vec2(0.97), uv);
  float l = max(m.r, max(m.g, m.b)); if (l < 0.02) return vec4(0.0, 0.0, 0.0, a); vec3 hue = m/l; hue = mix(hue, hue*hue, 0.45);
  float s = 0.22*celStep(0.10, l, 0.02) + 0.34*celStep(0.34, l, 0.03) + 0.50*celStep(0.95, l, 0.06); return vec4(hue*s*e.x*e.y, a);
}
`;
/** The ground's own skin: opts out of the general wetness, does everything itself. */
export function streetSkin(paint: THREE.Texture, field: THREE.Texture, mirror: Mirror, ...more: Patch[]): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, name: 'street' }); Object.assign(m.userData, { ink: 0, noWet: true, noCaustics: true });
  return patchMaterial(m, { key: 'rc-street2', uniforms: { ...mirror.uniforms, tPave: { value: paint }, tField: { value: field }, uRain: U.uRain }, fragPars: /* glsl */`${RIBBON_GLSL}
      uniform sampler2D tPave, tField; uniform float uRain; vec4 rcF = vec4(0.0); float rcPool = 0.0;
      float rcHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      /** drawn rings where drops strike */
      float rcRings(vec2 p, float t){ float o = 0.0; for (int i = 0; i < 2; i++) { vec2 c = floor(p); float h = rcHash(c), q = rcHash(c + 7.7), k = fract(t*(0.8 + 0.4*q) + h); vec2 f = fract(p) - 0.5 - (vec2(h, q) - 0.5)*0.3; float d = length(f), w = max(fwidth(p.x)*1.2, 0.022); o = max(o, smoothstep(w*1.8, w*0.6, abs(d - 0.05 - 0.30*k))*step(k, 0.72)*step(q, 0.2 + 0.7*uRain)); p = p*0.77 + 11.3; t += 0.41; } return o; }`,
    fragColor: /* glsl */`
      vec2 pu_ = vec2((vWPos.x + ${HX.toFixed(1)})/${(2 * HX).toFixed(1)}, (vWPos.z + ${HZ.toFixed(1)})/${(2 * HZ).toFixed(1)}); vec3 a_ = texture2D(tPave, pu_).rgb; rcF = texture2D(tField, pu_);
      float e_ = rcF.r - 0.5 - 0.16*(1.0 - uWetness), ew_ = max(fwidth(e_)*0.8, 0.004); rcPool = smoothstep(-ew_, ew_, e_)*step(0.05, uWetness);
      vec3 wet_ = celDeep(a_)*mix(vec3(0.60, 0.80, 0.90), vec3(0.86, 0.92, 0.97), rcF.g); a_ = mix(a_, wet_, clamp(uWetness*1.15, 0.0, 1.0));
      a_ *= mix(1.0, 0.80, celStep(0.72, rcF.b, 0.01));
      float shoreW_ = celStep(-0.045, e_, 0.004)*(1.0 - rcPool)*step(0.05, uWetness); a_ *= 1.0 - 0.20*shoreW_;
      diffuseColor.rgb = mix(a_, a_*0.22 + vec3(0.012, 0.05, 0.07), rcPool);`,
    fragLight: /* glsl */`{
      float z_ = vWPos.z, x_ = vWPos.x, tn_ = uTime, w_ = sin(z_*4.3 + x_*0.7 + tn_*1.25)*0.62 + sin(z_*9.1 - x_*1.3 - tn_*1.9)*0.38; float in_ = clamp(uWetness*1.4 - 0.35, 0.0, 1.0);
      vec4 r_ = ribbon(vWPos, w_*mix(0.17, 0.10, rcPool), mix(1.0, 1.25, rcPool));
      // on stone the ribbon is laid in short strokes, on the street in fainter ones
      float st_ = sin(z_*7.6 + 1.7*sin(x_*0.9 + z_*0.35) + tn_*0.55) + 0.55*sin(z_*3.1 - x_*0.45 - tn_*0.35), dash_ = celStep(-0.35, st_, 0.05); float rough_ = dash_*mix(0.62, 0.30, rcF.g);
      reflectedLight.indirectSpecular += r_.rgb*mix(rough_, 0.95, rcPool)*in_*uNight;
      vec3 sky_ = celDeep(uCelSky)*mix(0.60, 0.42, uNight), low_ = sky_*vec3(0.34, 0.42, 0.52); float hs_ = celStep(0.28, r_.a, 0.03), sheen_ = celStep(0.55, sin(x_*0.55 + z_*0.9 + 0.5*sin(x_*0.8)), 0.02)*(1.0 - hs_);
      vec3 pool_ = mix(sky_*mix(0.84, 1.0, sheen_), low_, hs_); float edge_ = rcF.r - 0.5 - 0.16*(1.0 - uWetness), rim_ = (1.0 - celStep(0.032, edge_, 0.004));
      pool_ += uCelGlint*rim_*0.16; reflectedLight.indirectSpecular += pool_*rcPool;
      if (uRain > 0.01) { float q_ = smoothstep(0.11, 0.05, fwidth(vWPos.x) + fwidth(vWPos.z)); if (q_ > 0.0) reflectedLight.indirectSpecular += (uCelGlint*0.20 + r_.rgb*0.5)*rcRings(vWPos.xz*1.25, uTime)*q_*mix(0.22, 1.0, rcPool); }
    }` }, ...more);
}
/** The canal: a thin sheet just above the water with the same ribbons on longer waves. */
export function canalSheet(g: THREE.BufferGeometry, mirror: Mirror): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ name: 'canal-mirror', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, ...mirror.uniforms, uTime: U.uTime, uNight: U.uNight },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`${CEL_GLSL}${RIBBON_GLSL} varying vec3 vW; uniform float uTime, uNight;
      void main(){ float x = vW.x, z = vW.z, t = uTime, w = sin(z*2.9 + x*0.5 + t*0.9)*0.6 + sin(z*6.3 - x*0.9 - t*1.4)*0.4, st = sin(z*4.4 + 1.5*sin(x*0.7 + z*0.3) + t*0.7) + 0.5*sin(z*2.1 - x*0.6 - t*0.4); vec4 r = ribbon(vW, w*0.26, 1.35);
        float hs = celStep(0.28, r.a, 0.03); gl_FragColor = vec4(r.rgb*uNight*mix(0.55, 1.0, celStep(-0.25, st, 0.05)), hs*mix(0.10, 0.22, uNight)); }` });
  const o = new THREE.Mesh(g, m); o.layers.set(LAYER.FX); o.renderOrder = -2; o.name = 'canal-mirror'; return o;
}
