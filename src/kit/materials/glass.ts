/** Window panes with a drawn room behind them, and glass for jars, lenses and lanterns (REFRACT layer). */
import * as THREE from 'three';
import type { Patch } from '@/render/patch';
import { U } from '@/render/shared';

/** Pane data: aLoc.xy = position in the window (units, 0,0 = centre bottom), aLoc.z = seed (handed over flat: a seed that is interpolated differs in the last bits from pixel to pixel and the hashes turn to noise); aLN.xy = half-size/4; color = light tint; aSurf.x = brightness 0..255, aSurf.y = 1, aSurf.z = style (0 curtains, 1 plain, 2 shop, 3 church), aSurf.w = flicker */
export function windowPatch(): Patch {
  return {
    key: 'kitwin2',
    vertexPars: /* glsl */`attribute vec4 color; attribute vec3 aLoc; attribute vec4 aLN; attribute vec4 aSurf; varying vec3 vKLoc; varying vec3 vWT; flat varying vec4 vWH; flat varying vec4 vWS; varying vec4 vKCol;`,
    vertexPos: /* glsl */`vKLoc = aLoc; vWH = vec4(aLN.xy*4.0, aLoc.z, 0.0); vWS = aSurf; vKCol = color; vec3 on_ = normalize(normal); vec3 ot_ = abs(on_.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), on_)); vWT = mat3(modelMatrix)*ot_;
      #ifdef USE_INSTANCING
        vWT = mat3(modelMatrix)*mat3(instanceMatrix)*ot_; vWH.z += float(gl_InstanceID)*0.618034;
      #endif
`,
    fragPars: /* glsl */`
      varying vec3 vKLoc; varying vec3 vWT; flat varying vec4 vWH; flat varying vec4 vWS; varying vec4 vKCol; vec3 kWEm;
      float wh(float n){ return fract(sin(n*91.345)*47453.5); }
      void kitWindow(inout vec4 dc){
        vec3 N = normalize(vWNrm), T = normalize(vWT), B = cross(N, T), V = normalize(vWPos - cameraPosition); vec2 par = vec2(dot(V, T), dot(V, B))/max(-dot(V, N), 0.3); vec2 hs = max(vWH.xy, vec2(0.05));
        float seed = floor(fract(vWH.z)*4096.0)/4096.0, s1 = wh(seed + 1.0), s2 = wh(seed + 2.0), s3 = wh(seed + 3.0), s4 = wh(seed + 4.0); vec2 p = vec2(vKLoc.x, vKLoc.y - hs.y); float style = vWS.z, px = max(length(fwidth(p))*0.6, 0.002);
        #define IN(d) smoothstep(px, -px, d)
        // what is behind the glass, each in one flat tone; things further in slide a little when one looks from the side
        vec2 lq = p + par*0.5 - vec2((s1 - 0.5)*hs.x*0.9, hs.y*0.25); float ld = length(lq*vec2(1.0, 1.15)), tone = 0.78 + 0.20*IN(ld - 0.55 - 0.5*hs.y) + 0.26*IN(ld - 0.24);
        float sil = 0.0; vec2 sq = p + par*0.14;
        if (style < 1.5 && s4 > 0.3){ vec2 o = vec2(sq.x - (s1 - 0.5)*hs.x*1.1, sq.y + hs.y);
          if (s4 > 0.92){ sil = max(IN(length((o - vec2(0.0, 0.14))*vec2(1.0, 0.75)) - 0.12), IN(length(o - vec2(0.02, 0.33)) - 0.078)); sil = max(sil, IN(max(abs(abs(o.x - 0.02) - 0.045) - 0.030 + (o.y - 0.38)*0.35, 0.36 - o.y))); }
          else sil = max(IN(max(abs(o.x) - 0.09 - o.y*0.18, o.y - 0.17)), IN(length(o - vec2(0.0, 0.30)) - 0.13 - 0.035*sin(atan(o.y - 0.30, o.x)*5.0 + s2*6.0))); }
        else if (style > 1.5 && style < 2.5){ vec2 o = vec2(sq.x*3.4 + s1, (sq.y + hs.y)/max(hs.y*0.8, 0.3)); float r = wh(floor(o.x) + 7.0*floor(o.y) + seed), w = 0.16 + 0.2*r; vec2 f = fract(o) - vec2(0.5, 0.0); sil = max(IN((abs(f.y - 0.03) - 0.05)*0.3), IN(max((abs(f.x) - w)*0.3, (f.y - 0.35 - 0.4*wh(r*9.0))*0.3))*step(0.12, r)); }
        float cur = 0.0, fold = 1.0; vec2 cq = p + par*0.04; if (style < 0.5){ float sag = (cq.y + hs.y)/(2.0*hs.y), ed = hs.x*(mix(0.42, 0.70, s3) + 0.24*pow(abs(sag - 0.3), 1.5)); cur = IN(ed - abs(cq.x)); if (s2 > 0.35) cur = max(cur, IN((0.80 + 0.025*abs(sin(cq.x*17.0)) - sag)*2.0*hs.y)); float fw = sin(cq.x*44.0 + 2.0*sin(cq.x*13.0 + seed*9.0)); fold = mix(0.80, 1.0, smoothstep(-0.15 - px*30.0, 0.15 + px*30.0, fw)); }
        vec3 lamp = vKCol.rgb*vKCol.rgb, room = lamp*tone; room = mix(room, lamp*vec3(0.34, 0.20, 0.18), sil); room = mix(room, lamp*vec3(1.0, 0.72, 0.52)*fold, cur);
        // by day: deep cool glass, pale curtains, and the sky drawn across it as two slanted bands
        vec3 day = mix(vec3(0.075, 0.125, 0.18), vec3(0.05, 0.07, 0.10), sil); day = mix(day, mix(vec3(0.62, 0.61, 0.58), lamp, 0.12)*fold*0.85, cur);
        if (style > 2.5){ vec2 g = vec2(p.x*5.5, p.y*5.5), id = floor(vec2(g.x, g.y + 0.5*mod(floor(g.x), 2.0))), f = fract(vec2(g.x, g.y + 0.5*mod(floor(g.x), 2.0))); float cs = wh(dot(id, vec2(1.7, 9.1)) + seed*3.0), k = px*5.5; vec3 c = cs < 0.4 ? vec3(1.0, 0.70, 0.26) : cs < 0.65 ? vec3(0.80, 0.16, 0.14) : cs < 0.88 ? vec3(0.16, 0.38, 0.72) : vec3(0.24, 0.56, 0.34); float lead = smoothstep(0.05 - k, 0.05 + k, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y))); room = c*mix(0.25, 1.15, lead)*mix(0.9, 1.15, IN(length(p) - hs.x*0.8)); day = c*0.30*mix(0.35, 1.0, lead); }
        float sl = p.x*0.80 + p.y*0.60 + (s2 - 0.5)*hs.x + dot(par, vec2(0.10, 0.06)), bd = max(IN(abs(sl) - 0.085), IN(abs(sl - 0.17) - 0.022)); day = mix(day, vec3(0.42, 0.56, 0.66), bd*(0.55 - 0.3*cur));
        float lit = vWS.x/255.0, on = smoothstep(s2*0.45 + 0.1, s2*0.45 + 0.35, uNight)*step(0.001, lit)*(0.72 + 0.4*s3)*lit; on *= 1.0 - vWS.w/255.0*(0.5 + 0.5*sin(uTime*(9.0 + 4.0*s1) + seed*40.0)*sin(uTime*5.7 + seed*11.0));
        kWEm = room*on*1.7; dc.rgb = day*(1.0 - 0.8*min(on, 1.0))*mix(0.7, 1.0, vKCol.a);
      }`,
    fragColor: `kitWindow(diffuseColor); gInk = 0.3;`, fragRough: `roughnessFactor = 0.2;`, fragEmissive: `totalEmissiveRadiance += kWEm;`,
  };
}

/** Glass: what is behind (tOpaque) a little bent and tinted by thickness, a lighter rim, one drawn band of light. In a Batch the tint comes from `color`. */
export function glassPatch(own: { uKitGlass: THREE.IUniform<THREE.Vector4>; uKitBend: THREE.IUniform<number> }): Patch {
  return {
    key: 'kitglass2', uniforms: { tOpaqueK: U.tOpaque, uResK: U.uResolution, ...own },
    vertexPars: `attribute vec4 color; attribute vec4 aSurf; varying vec4 vKCol; uniform vec4 uKitGlass;`,
    vertexPos: `vKCol = aSurf.y < 0.5 ? uKitGlass : vec4(color.rgb*color.rgb, aSurf.w/255.0);\n`,
    fragPars: /* glsl */`uniform sampler2D tOpaqueK; uniform vec2 uResK; uniform float uKitBend; varying vec4 vKCol;`,
    fragColor: /* glsl */`diffuseColor.rgb = vec3(0.0);`, fragRough: `roughnessFactor = 0.12; metalnessFactor = 0.0;`,
    fragOut: /* glsl */`
      vec3 V = normalize(vViewPosition); float nv = saturate(dot(normal, V)), th = 1.0/max(nv, 0.25); vec2 suv = gl_FragCoord.xy/uResK; vec3 bg = texture2D(tOpaqueK, suv - normal.xy*uKitBend*(1.0 - nv*0.6)*2.2/length(vViewPosition)).rgb;
      vec3 absb = pow(max(vKCol.rgb, vec3(0.02)), vec3(vKCol.a*th)); float rimG = celStep(0.62, 1.0 - nv, 0.05); outgoingLight = bg*absb*(1.0 - 0.35*rimG) + outgoingLight*1.1 + (vKCol.rgb*0.5 + 0.5)*uCelSky*0.42*rimG;`,
  };
}
