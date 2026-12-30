/** Window panes with a fake room behind them, and refractive glass for jars, lenses and lanterns (REFRACT layer). */
import * as THREE from 'three';
import type { Patch } from '@/render/patch';
import { U } from '@/render/shared';
import { forge } from '../textures';
import { macroLayer } from './uber';

/** Pane data: aLoc.xy = position in the window (units, 0,0 = centre bottom), aLoc.z = seed; aLN.xy = half-size/4; color = light/curtain tint; aSurf.x = brightness 0..255, aSurf.y = 1, aSurf.z = style (0 curtains, 1 plain, 2 shop, 3 church), aSurf.w = flicker */
export function windowPatch(): Patch {
  return {
    key: 'kitwin1', uniforms: { ...forge.uniforms, uKitMacro: { value: macroLayer() } },
    vertexPars: /* glsl */`attribute vec4 color; attribute vec3 aLoc; attribute vec4 aLN; attribute vec4 aSurf; varying vec3 vKLoc; varying vec3 vWT; flat varying vec4 vWH; flat varying vec4 vWS; varying vec4 vKCol;`,
    vertexPos: /* glsl */`vKLoc = aLoc; vWH = vec4(aLN.xy*4.0, 0.0, 0.0); vWS = aSurf; vKCol = color; vec3 on_ = normalize(normal); vec3 ot_ = abs(on_.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), on_)); vWT = mat3(modelMatrix)*ot_;
      #ifdef USE_INSTANCING
        vWT = mat3(modelMatrix)*mat3(instanceMatrix)*ot_; vKLoc.z += fract(instanceMatrix[3].x*3.17 + instanceMatrix[3].z*7.31);
      #endif
`,
    fragPars: /* glsl */`
      uniform highp sampler2DArray tKitA, tKitB; uniform float uKitMacro; varying vec3 vKLoc; varying vec3 vWT; flat varying vec4 vWH; flat varying vec4 vWS; varying vec4 vKCol; vec3 kWEm; float kWR; vec2 kWN;
      float wh(float n){ return fract(sin(n*91.345)*47453.5); }
      void kitWindow(inout vec4 dc){
        vec3 N = normalize(vWNrm), T = normalize(vWT), B = cross(N, T), V = normalize(vWPos - cameraPosition); vec3 d = vec3(dot(V, T), dot(V, B), max(-dot(V, N), 0.05)); vec2 hs = max(vWH.xy, vec2(0.05)); float seed = fract(vKLoc.z), s1 = wh(seed + 1.0), s2 = wh(seed + 2.0), s3 = wh(seed + 3.0), s4 = wh(seed + 4.0);
        vec2 p = vec2(vKLoc.x, vKLoc.y - hs.y); float style = vWS.z; vec3 tint = vKCol.rgb*vKCol.rgb;
        // a little room: box deeper and wider than the window
        vec3 R = vec3(hs.x*1.9 + 0.35, hs.y*1.35 + 0.25, 1.5); vec3 td = (sign(d)*R - vec3(p, 0.0))/d; td.z = R.z/d.z; float t = min(min(td.x, td.y), td.z); vec3 q = vec3(p, 0.0) + d*t;
        vec3 wall = mix(vec3(0.85, 0.62, 0.4), mix(vec3(0.5, 0.6, 0.55), vec3(0.8, 0.45, 0.35), s2), 0.55); vec3 lp = vec3((s1 - 0.5)*hs.x*1.4, hs.y*0.55, 0.85); float ld = length(q - lp); float lamp = 0.35 + 1.5/(0.35 + ld*ld*2.2);
        vec3 room = wall*lamp; if (t == td.y) room *= d.y < 0.0 ? vec3(0.55, 0.42, 0.32) : vec3(1.15); if (t == td.z){ vec2 f = abs(q.xy - vec2((s3 - 0.5)*R.x*1.2, hs.y*0.1)) - vec2(0.2, 0.24); float fr = max(f.x, f.y); room *= mix(1.0, 0.45, smoothstep(0.03, 0.0, abs(fr))); room = mix(room, room*vec3(0.5, 0.8, 0.9), step(fr, -0.03)*0.6); room *= q.y < -hs.y*0.45 ? 0.6 : 1.0; }
        vec2 lq = vec3(p + d.xy/d.z*lp.z, 0.0).xy - lp.xy; room += vec3(1.6, 1.05, 0.55)*2.2*smoothstep(0.16, 0.06, length(lq*vec2(1.0, 1.25)));
        // silhouettes on the sill: pots, a cat, books
        vec2 sq = p + d.xy/d.z*0.14; float sil = 0.0; if (style < 1.5 && s4 > 0.3){ vec2 o = vec2(sq.x - (s1 - 0.5)*hs.x*1.1, sq.y + hs.y); float pot = step(abs(o.x), 0.09 + o.y*0.18)*step(o.y, 0.17); float lf = smoothstep(0.02, 0.0, length(o - vec2(0.0, 0.29)) - 0.13 - 0.035*sin(atan(o.y - 0.29, o.x)*7.0 + s2*6.0)); sil = max(pot, lf);
          if (s4 > 0.86){ float cat = smoothstep(0.02, 0.0, length((o - vec2(0.0, 0.14))*vec2(1.0, 0.75)) - 0.12); cat = max(cat, smoothstep(0.02, 0.0, length(o - vec2(0.02, 0.33)) - 0.075)); cat = max(cat, step(abs(abs(o.x - 0.02) - 0.045), 0.028 - (o.y - 0.38)*0.35)*step(0.36, o.y)*step(o.y, 0.45)); sil = cat; } }
        room *= 1.0 - 0.85*sil;
        // curtains
        float cur = 0.0; vec2 cq = p + d.xy/d.z*0.05; if (style < 0.5){ float open = mix(0.42, 0.72, s3); float sag = (cq.y + hs.y)/(2.0*hs.y); float ed = open + 0.22*pow(abs(sag - 0.35), 1.5); cur = smoothstep(ed - 0.02, ed + 0.02, abs(cq.x)/hs.x); float top = smoothstep(0.8, 0.84, sag + 0.02*sin(cq.x*34.0)); cur = max(cur, top*step(0.35, s2)); }
        float fold = 0.72 + 0.28*sin(cq.x*58.0 + 2.0*sin(cq.x*17.0 + seed*9.0)); vec3 cc = mix(vec3(0.95, 0.9, 0.8), tint, 0.35)*fold;
        if (style > 2.5){ cur = 0.0; vec2 c = floor(vec2(p.x*7.0, p.y*7.0 + 0.5*floor(p.x*7.0))); float cs = wh(dot(c, vec2(1.7, 9.1)) + seed*3.0); room = mix(vec3(0.95, 0.65, 0.28), mix(vec3(0.75, 0.16, 0.12), vec3(0.16, 0.38, 0.6), step(0.6, cs)), step(0.45, cs))*1.5; }
        float lit = vWS.x/255.0; float on = smoothstep(s2*0.45 + 0.1, s2*0.45 + 0.35, uNight)*step(0.001, lit)*(0.6 + 0.65*s3)*lit; on *= 1.0 - vWS.w/255.0*(0.5 + 0.5*sin(uTime*(9.0 + 4.0*s1) + seed*40.0)*sin(uTime*5.7 + seed*11.0));
        vec3 glow = tint*mix(vec3(1.0), wall*1.4, 0.4); vec3 inside = mix(room, cc*(0.85 + 0.4*lamp), cur*0.92); kWEm = inside*glow*on*1.9;
        // by day: dim interior + pale curtains; reflections come from the environment
        vec4 mc = texture(tKitA, vec3(vWPos.xy*0.35 + vWPos.z*0.3, uKitMacro)); dc.rgb = mix(vec3(0.035, 0.04, 0.045) + room*0.035*(1.0 - on), cc*0.42, cur); dc.rgb += vec3(0.02)*mc.r; dc.rgb *= vKCol.a; kWR = 0.06 + 0.12*mc.g*mc.g; kWN = (mc.ba - 0.5)*0.05;
      }`,
    fragColor: `kitWindow(diffuseColor);`, fragRough: `roughnessFactor = kWR;`,
    fragNormal: `normal = normalize(normal + vec3(kWN, 0.0));`, fragEmissive: `totalEmissiveRadiance += kWEm;`,
  };
}

/** Glass: bends what is behind (tOpaque), tints by thickness, keeps environment reflections and highlights. In a Batch the tint comes from `color`. */
export function glassPatch(own: { uKitGlass: THREE.IUniform<THREE.Vector4>; uKitBend: THREE.IUniform<number> }): Patch {
  return {
    key: 'kitglass1', uniforms: { ...forge.uniforms, tOpaqueK: U.tOpaque, uResK: U.uResolution, uKitSmudge: { value: forge.layer('smudge') }, ...own },
    vertexPars: `attribute vec4 color; attribute vec4 aSurf; varying vec4 vKCol; varying vec3 vKP; uniform vec4 uKitGlass;`,
    vertexPos: `vKCol = aSurf.y < 0.5 ? uKitGlass : vec4(color.rgb*color.rgb, aSurf.w/255.0); vKP = position;\n`,
    fragPars: /* glsl */`uniform highp sampler2DArray tKitA, tKitB; uniform sampler2D tOpaqueK; uniform vec2 uResK; uniform float uKitSmudge, uKitBend; varying vec4 vKCol; varying vec3 vKP; float kGl;`,
    fragColor: /* glsl */`vec3 an = abs(normalize(vWNrm)); vec2 uv = an.y > 0.6 ? vKP.xz : an.x > an.z ? vKP.zy : vKP.xy; kGl = texture(tKitB, vec3(uv*0.7, uKitSmudge)).z; diffuseColor.rgb = vec3(0.0);`,
    fragRough: `roughnessFactor = 0.03 + kGl*0.35; metalnessFactor = 0.0;`,
    fragOut: /* glsl */`
      vec3 V = normalize(vViewPosition); float nv = saturate(dot(normal, V)); float th = 1.0/max(nv, 0.18); vec2 suv = gl_FragCoord.xy/uResK; float dist = length(vViewPosition);
      vec2 off = -normal.xy*uKitBend*(1.0 - nv*0.6)*2.2/dist; vec3 bg = vec3(texture2D(tOpaqueK, suv + off*0.97).r, texture2D(tOpaqueK, suv + off).g, texture2D(tOpaqueK, suv + off*1.03).b);
      vec3 absb = pow(max(vKCol.rgb, vec3(0.02)), vec3(vKCol.a*th)); float F = 0.04 + 0.96*pow(1.0 - nv, 5.0); vec3 haze = (uSkyMid*0.05 + 0.0)*kGl; outgoingLight = bg*absb*(1.0 - F) + outgoingLight*1.35 + haze + vKCol.rgb*uSkyMid*0.10*pow(1.0 - nv, 2.0);`,
  };
}
