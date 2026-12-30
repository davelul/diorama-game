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
/** p world point, w = sideways wave in units, cut = the brush strokes -1 .. 1 (2 = never lifts). rgb flat colour of the ribbon, a = 0 sky .. 0.5 house. The tails are in the picture already (glow.ts, Proxy). */
vec4 ribbon(vec3 p, float w, float cut){
  vec3 v = normalize(p - cameraPosition); v.y = -v.y; vec4 c = uMirrorVP*vec4(p + v*4.0, 1.0); if (c.w < 0.1) return vec4(0.0);
  vec2 uv = c.xy/c.w*0.5 + 0.5, k = uMirrorK/c.w; uv.x += w*k.x; vec3 m = max(textureLod(tMirror, uv, 0.6).rgb, textureLod(tMirror, uv + vec2(0.0, 0.3*k.y), 1.6).rgb);
  float a = textureLod(tMirror, uv, 0.0).a; vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv)*smoothstep(vec2(1.0), vec2(0.97), uv);
  float l = max(m.r, max(m.g, m.b)); if (l < 0.02) return vec4(0.0, 0.0, 0.0, a); vec3 hue = m/l; hue = mix(hue, hue*hue, 0.45);
  // two flat tones that pale along the tail; near the light the brush never lifts, far out it leaves a few long gaps
  float near = smoothstep(0.10, 1.25, l), s = (0.36*celStep(0.10, l, 0.03) + 0.50*celStep(0.80, l, 0.06))*mix(0.30, 1.0, near)*celStep(mix(0.15, -1.6, near), cut, 0.05); return vec4(hue*s*e.x*e.y, a);
}
`;
/** The ground's own skin: opts out of the general wetness, does everything itself. */
export function streetSkin(paint: THREE.Texture, field: THREE.Texture, mirror: Mirror, ...more: Patch[]): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, name: 'street' }); Object.assign(m.userData, { ink: 0, noWet: true, noCaustics: true });
  return patchMaterial(m, { key: 'rc-street7', uniforms: { ...mirror.uniforms, tPave: { value: paint }, tField: { value: field }, uRain: U.uRain }, fragPars: /* glsl */`${RIBBON_GLSL}
      uniform sampler2D tPave, tField; uniform float uRain; vec4 rcF = vec4(0.0); float rcPool = 0.0;
      float rcHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      /** drawn rings where drops strike */
      float rcRings(vec2 p, float t){ float o = 0.0; for (int i = 0; i < 2; i++) { vec2 c = floor(p); float h = rcHash(c), q = rcHash(c + 7.7), k = fract(t*(0.8 + 0.4*q) + h); vec2 f = fract(p) - 0.5 - (vec2(h, q) - 0.5)*0.3; float d = length(f), w = max(fwidth(p.x)*1.2, 0.022); o = max(o, smoothstep(w*1.8, w*0.6, abs(d - 0.05 - 0.30*k))*step(k, 0.72)*step(q, 0.2 + 0.7*uRain)); p = p*0.77 + 11.3; t += 0.41; } return o; }`,
    fragColor: /* glsl */`
      vec2 pu_ = vec2((vWPos.x + ${HX.toFixed(1)})/${(2 * HX).toFixed(1)}, (vWPos.z + ${HZ.toFixed(1)})/${(2 * HZ).toFixed(1)}); vec3 a_ = texture2D(tPave, pu_).rgb; rcF = texture2D(tField, pu_);
      float e_ = rcF.r - 0.5 - 0.16*(1.0 - uWetness), ew_ = max(fwidth(e_)*0.8, 0.004); rcPool = smoothstep(-ew_, ew_, e_)*step(0.05, uWetness);
      vec3 wet_ = celDeep(a_)*mix(vec3(0.50, 0.70, 0.82), vec3(0.90, 0.94, 0.97), rcF.g); a_ = mix(a_, wet_, clamp(uWetness*1.15, 0.0, 1.0));
      a_ *= mix(1.0, 0.80, celStep(0.72, rcF.b, 0.01));
      // what stands here has a foot: a shallow pool, and right beside it a deeper one
      { float ft_ = 1.0 - rcF.a; a_ = mix(a_, celDeep(a_)*vec3(0.44, 0.47, 0.58), 0.34*celStep(0.27, ft_, 0.012) + 0.56*celStep(0.42, ft_, 0.012)); }
      float shoreW_ = celStep(-0.045, e_, 0.004)*(1.0 - rcPool)*step(0.05, uWetness); a_ *= 1.0 - 0.20*shoreW_;
      diffuseColor.rgb = mix(a_, a_*0.22 + vec3(0.012, 0.05, 0.07), rcPool);`,
    fragLight: /* glsl */`{
      float z_ = vWPos.z, x_ = vWPos.x, tn_ = uTime, w_ = sin(z_*2.7 + x_*0.5 + tn_*0.95)*0.68 + sin(z_*5.9 - x_*0.9 - tn_*1.5)*0.32; float in_ = clamp(uWetness*1.4 - 0.35, 0.0, 1.0);
      // on stone the far end of a ribbon breaks into long strokes, on the street everything is fainter, in a puddle it is whole
      float st_ = 0.72*sin(z_*2.6 + 1.5*sin(x_*0.8 + z_*0.25) + tn_*0.4) + 0.28*sin(z_*1.3 - x_*0.4 - tn_*0.25);
      vec4 r_ = ribbon(vWPos, w_*mix(0.15, 0.10, rcPool), mix(st_, 2.0, rcPool));
      reflectedLight.indirectSpecular += r_.rgb*mix(mix(0.72, 0.27, rcF.g), 1.0, rcPool)*in_*uNight;
      vec3 sky_ = celDeep(uCelSky)*mix(0.60, 0.30, uNight), low_ = sky_*vec3(0.34, 0.42, 0.52); float hs_ = celStep(0.28, r_.a, 0.03), sheen_ = celStep(0.55, sin(x_*0.55 + z_*0.9 + 0.5*sin(x_*0.8)), 0.02)*(1.0 - hs_);
      vec3 pool_ = mix(sky_*mix(0.84, 1.0, sheen_), low_, hs_); float edge_ = rcF.r - 0.5 - 0.16*(1.0 - uWetness), rim_ = (1.0 - celStep(0.032, edge_, 0.004));
      pool_ += uCelGlint*rim_*0.16;
      // by day a puddle is told by its highlights: a crescent along the shore that faces the light, and two or three long strokes on the still middle
      { float day_ = 1.0 - uNight, in2_ = texture2D(tField, vec2((x_ + 0.30 + ${HX.toFixed(1)})/${(2 * HX).toFixed(1)}, (z_ + 0.34 + ${HZ.toFixed(1)})/${(2 * HZ).toFixed(1)})).r - rcF.r; float cr_ = celStep(0.045, in2_, 0.006)*celStep(0.030, edge_, 0.004)*(1.0 - celStep(0.085, edge_, 0.006));
        float br_ = z_*3.4 + 0.45*sin(x_*0.9 + tn_*0.3), row_ = abs(fract(br_/3.0) - 0.5), len_ = sin(x_*1.35 + floor(br_/3.0)*2.3) - 0.25; float lens_ = celStep(0.0, len_*0.075 - row_, 0.006)*celStep(0.10, edge_, 0.01);
        pool_ += uCelGlint*max(cr_*0.62, lens_*0.50)*day_; }
      reflectedLight.indirectSpecular += pool_*rcPool;
      if (uRain > 0.01) { float q_ = smoothstep(0.11, 0.05, fwidth(vWPos.x) + fwidth(vWPos.z)); if (q_ > 0.0) reflectedLight.indirectSpecular += (uCelGlint*0.20 + r_.rgb*0.5)*rcRings(vWPos.xz*1.25, uTime)*q_*mix(0.22, 1.0, rcPool); }
    }` }, ...more);
}
/** The canal: a thin sheet just above the water with the same ribbons on longer waves. */
export function canalSheet(g: THREE.BufferGeometry, mirror: Mirror): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ name: 'canal-mirror', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, ...mirror.uniforms, uTime: U.uTime, uNight: U.uNight },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`${CEL_GLSL}${RIBBON_GLSL} varying vec3 vW; uniform float uTime, uNight;
      void main(){ float x = vW.x, z = vW.z, t = uTime, w = sin(z*2.3 + x*0.4 + t*0.8)*0.66 + sin(z*5.1 - x*0.8 - t*1.2)*0.34, st = 0.7*sin(z*2.4 + 1.4*sin(x*0.6 + z*0.3) + t*0.5) + 0.3*sin(z*1.2 - x*0.5 - t*0.3); vec4 r = ribbon(vW, w*0.27, st);
        float hs = celStep(0.28, r.a, 0.03); gl_FragColor = vec4(r.rgb*uNight, hs*mix(0.10, 0.22, uNight)); }` });
  const o = new THREE.Mesh(g, m); o.layers.set(LAYER.FX); o.renderOrder = -2; o.name = 'canal-mirror'; return o;
}
