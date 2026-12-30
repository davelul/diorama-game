/**
 * The road of the forge: packed ash and slag, and still the lightest, warmest and calmest strip in the picture.
 * Drawn on top of the kit's ground: a pale crown between two cart ruts, plates of slag where the ash is worn through, blue kerb stones broken out of the basalt, soot along the edges.
 * Where it runs past the melt the joints between the plates glow. One patch on the terrain's own material: no meshes, two texture reads.
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';

const C = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const patch: Patch = {
  key: 'forge-road2', uniforms: { uFrGlow: { value: new THREE.Color('#ff7a22') } },
  fragPars: /* glsl */`uniform vec3 uFrGlow; float frGlow = 0.0;
    float frHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }`,
  fragColor: /* glsl */`
    // everything that needs neighbours is asked for before the first branch
    vec2 fuv_ = (vWPos.xz - uRect.xy)/uRect.zw, dx_ = dFdx(vWPos.xz), dy_ = dFdy(vWPos.xz); float jump_ = max(abs(dFdx(vRoad.y)), abs(dFdy(vRoad.y))), skip_ = max(abs(dFdx(abs(vRoad.x))), abs(dFdy(abs(vRoad.x))));
    vec4 f_ = texture2D(tField, fuv_); if (f_.x < 0.95) {
      vec4 n1_ = textureLod(tLandNoise, vWPos.xz*0.031 + 0.17, 0.0), n2_ = textureLod(tLandNoise, vWPos.xz*0.13 + 0.43, 0.0); float a_ = max(gdPx, 0.004), e_ = f_.x + (n1_.g - 0.5)*0.30 + (n2_.r - 0.5)*0.24, site_ = smoothstep(-0.02, 0.02, f_.y), melt_ = forgeField(vWPos + vec3(0.0, 0.3, 0.0)).w;
      // soot beside the road, one hard edge, wider in places
      gdC = mix(gdC, ${C('#3d3a63')}, 0.62*smoothstep(a_, -a_, e_ - 0.20 - 0.55*smoothstep(0.42, 0.70, n2_.g))*site_);
      if (e_ < a_) {
        float across_ = vRoad.x, al_ = abs(across_); float whole_ = 1.0 - step(a_*2.5, max(jump_, skip_));
        vec3 c_ = mix(${C('#d9b68e')}, ${C('#c39a7b')}, smoothstep(-0.46 - a_, -0.46 + a_, e_ + (n2_.b - 0.5)*0.30));            // crown, then a browner shoulder
        // slag plates where the ash is thin, and everywhere beside the melt
        float j_ = textureGrad(tLandA, vec3(vWPos.xz*0.225 + 0.31, uLayL[1].x), dx_*0.225, dy_*0.225).a, hot_ = smoothstep(0.80, 0.86, melt_ + (n2_.g - 0.5)*0.3), bare_ = max(smoothstep(0.560, 0.575, n1_.r + (n2_.r - 0.5)*0.10), hot_);
        c_ *= mix(1.0, j_ > 0.74 ? 1.09 : j_ > 0.62 ? 1.0 : 0.90, bare_); float joint_ = smoothstep(0.36, 0.24, j_)*bare_; c_ = mix(c_, ${C('#855f58')}, joint_*0.62);
        // two ruts that wander together, with a lit lip on the outer side; the wheels lift now and then
        float w_ = 0.135 + 0.05*(n2_.b - 0.5) - 0.20*smoothstep(0.60, 0.68, n1_.b), t_ = al_ - 0.70 - (n1_.r - 0.5)*0.34*sign(across_); float rut_ = smoothstep(w_ + a_, w_ - a_, abs(t_))*step(0.02, w_)*whole_, lip_ = smoothstep(a_, -a_, abs(t_ - w_ - 0.035) - 0.030)*step(0.02, w_)*whole_;
        c_ = mix(c_, ${C('#f0d5ab')}, lip_*0.85); c_ = mix(c_, ${C('#a27c66')}, rut_*0.80);
        // cinders: small dark lozenges with a light top
        { vec2 q_ = vWPos.xz*1.35, i_ = floor(q_); float h_ = frHash(i_); if (h_ > 0.80) { vec2 o_ = fract(q_) - 0.5 - (vec2(frHash(i_ + 3.1), frHash(i_ + 7.7)) - 0.5)*0.5; float r_ = 0.06 + 0.07*fract(h_*37.0), d_ = abs(o_.x)*0.8 + abs(o_.y)*1.25 - r_; c_ = mix(c_, o_.y < -0.18*r_ ? ${C('#a58f97')} : ${C('#6d5a6a')}, smoothstep(a_*1.35, -a_*1.35, d_)); } }
        c_ *= mix(vec3(1.0), vec3(0.72, 0.62, 0.70), smoothstep(-0.13 - a_, -0.13 + a_, e_));                            // soot has crept in over the edge
        c_ = mix(c_, c_*vec3(1.16, 0.90, 0.72), hot_);                                                                    // the melt's own colour on the stone
        float ft_ = textureLod(tExtra, fuv_, 0.0).b; c_ *= mix(vec3(0.74, 0.77, 0.88), vec3(1.0), 0.5*(smoothstep(0.62, 0.66, ft_) + smoothstep(0.80, 0.86, ft_)));
        gdC = c_; gdGlow = 0.0; frGlow = joint_*smoothstep(0.92, 1.25, melt_)*(1.0 - rut_);
      }
      // kerb: broken basalt set on its side, two out of three still there
      { float side_ = sign(vRoad.x), u_ = vRoad.y/0.92 + side_*0.23, i_ = floor(u_); float h_ = frHash(vec2(i_, side_)), k_ = frHash(vec2(i_, side_ + 5.0));
        if (h_ > 0.34 && jump_ < a_*2.5) { float hl_ = 0.27 + 0.13*k_, hh_ = 0.125 + 0.06*fract(h_*17.0), x_ = (fract(u_) - 0.5)*0.92, y_ = f_.x - 0.02 - (k_ - 0.5)*0.16 + x_*(h_ - 0.67)*0.5; float d_ = max(max(abs(x_) - hl_, abs(y_) - hh_), (abs(x_) + abs(y_))*0.7071 - (hl_ + hh_)*0.60);
          if (k_ > 0.62) d_ = max(d_, 0.022 - abs(x_ + 0.06 + y_*0.5)); vec3 s_ = y_ < -0.25*hh_ ? ${C('#93a0cf')} : ${C('#6f7bad')}; s_ *= 0.92 + 0.16*fract(h_*53.0);
          gdC = mix(gdC, ${C('#38355c')}, smoothstep(a_, -a_, d_ - 0.055)); gdC = mix(gdC, s_, smoothstep(a_, -a_, d_)); frGlow *= smoothstep(-a_, a_, d_ - 0.055); } }
      diffuseColor.rgb = gdC;
    }`,
  fragEmissive: 'totalEmissiveRadiance += uFrGlow*frGlow*(0.85 + 0.15*sin(uTime*0.6 + vWPos.x*0.5 + vWPos.z*0.7));',
};
/** paints the road onto a finished terrain; call before its first frame */
export function dressRoad(mesh: THREE.Mesh): void { const m = mesh.material as THREE.MeshStandardMaterial; patchMaterial(m, ...(m.userData.patches as Patch[]), patch); }
