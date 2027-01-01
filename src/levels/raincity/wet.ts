/**
 * Wet streets, drawn. The painted ground (paving.ts) darkens toward teal when it rains, puddles get one crisp outline with the sky and the houses standing on their heads inside,
 * and every lit window, lamp and neon sign lays a long wavy ribbon of flat colour toward the viewer, cut into strokes on rough stone and whole in the puddles.
 * The canal wears the same ribbons on longer waves.
 */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER } from '@/render/shared';
import { HX, HZ } from './plan';
import { RIBBON_GLSL, air } from './fx';
import type { Mirror } from './glow';

/** The ground's own skin: opts out of the general wetness, does everything itself. */
export function streetSkin(paint: THREE.Texture, field: THREE.Texture, mirror: Mirror, ...more: Patch[]): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, name: 'street' }); Object.assign(m.userData, { ink: 0, noWet: true, noCaustics: true });
  return patchMaterial(m, { key: 'rc-street9', uniforms: { ...mirror.uniforms, tPave: { value: paint }, tField: { value: field }, uRain: U.uRain }, fragPars: /* glsl */`${RIBBON_GLSL}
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
      // on stone a ribbon is short and breaks into strokes, in a puddle it is whole. On the road and round a place to build there is none: what walks and what is built there must be the clearest thing in the picture
      float st_ = 0.72*sin(z_*2.6 + 1.5*sin(x_*0.8 + z_*0.25) + tn_*0.4) + 0.28*sin(z_*1.3 - x_*0.4 - tn_*0.25);
      vec4 r_ = ribbon(vWPos, w_*mix(0.15, 0.10, rcPool), mix(st_, 2.0, rcPool), 1.0 - rcPool);
      reflectedLight.indirectSpecular += r_.rgb*mix(0.27*(1.0 - smoothstep(0.02, 0.5, rcF.g))*smoothstep(0.06, 0.27, rcF.r), 1.0, rcPool)*in_*uNight;
      // a pool is a piece of blue let into the street, always deeper than the road beside it: the sky in one tone and a half, a house upside down darker, one thin line along the shore that faces the light and one short stroke in the middle
      vec3 sky_ = mix(celDeep(uCelSky)*vec3(0.17, 0.27, 0.36), celDeep(uCelSky)*0.30, uNight), low_ = sky_*vec3(0.52, 0.58, 0.66); float hs_ = celStep(0.28, r_.a, 0.03), sheen_ = celStep(0.62, sin(x_*0.55 + z_*0.9 + 0.5*sin(x_*0.8)), 0.02)*(1.0 - hs_);
      vec3 pool_ = mix(sky_*mix(0.86, 1.0, sheen_), low_, hs_); float edge_ = rcF.r - 0.5 - 0.16*(1.0 - uWetness), day_ = 1.0 - uNight; pool_ += uCelGlint*(1.0 - celStep(0.030, edge_, 0.004))*0.06;
      { float in2_ = texture2D(tField, vec2((x_ + 0.30 + ${HX.toFixed(1)})/${(2 * HX).toFixed(1)}, (z_ + 0.34 + ${HZ.toFixed(1)})/${(2 * HZ).toFixed(1)})).r - rcF.r; float cr_ = celStep(0.070, in2_, 0.006)*celStep(0.028, edge_, 0.004)*(1.0 - celStep(0.060, edge_, 0.005));
        float br_ = z_*1.9 + 0.35*sin(x_*0.9 + tn_*0.3), row_ = abs(fract(br_/3.0) - 0.5), len_ = sin(x_*1.9 + floor(br_/3.0)*2.3) - 0.62; float lens_ = celStep(0.0, len_*0.055 - row_, 0.005)*celStep(0.18, edge_, 0.01);
        pool_ += uCelGlint*max(cr_*0.30, lens_*0.26)*day_; }
      reflectedLight.indirectSpecular += pool_*rcPool;
      if (uRain > 0.01) { float q_ = smoothstep(0.11, 0.05, fwidth(vWPos.x) + fwidth(vWPos.z)); if (q_ > 0.0) reflectedLight.indirectSpecular += (uCelGlint*0.20 + r_.rgb*0.5)*rcRings(vWPos.xz*1.25, uTime)*q_*mix(0.22, 0.7, rcPool)*mix(1.0, 0.35, rcF.g); }
    }` }, ...more);
}
/** The canal: a thin sheet just above the water with the same ribbons on longer waves (fx.ts draws it). */
export function canalSheet(g: THREE.BufferGeometry, mirror: Mirror): THREE.Mesh {
  g.deleteAttribute('normal'); const o = new THREE.Mesh(g, air('canal', { mirror: mirror.uniforms }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); o.layers.set(LAYER.FX); o.renderOrder = -2; o.name = 'canal-mirror'; return o;
}
