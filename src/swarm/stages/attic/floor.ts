/**
 * The floor of the ballroom, open to the sky: dark blue marble laid on the slant with gold in the corners, the mosaic, the silver groove the Moon Dragon runs in, the rings before the horn and the star under the fountain.
 * Everything is drawn by the shader of one ground, so whatever stands on it gets its dark foot.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { patchMaterial, type Patch } from '@/render/patch';
import { U } from '@/render/shared';
import { buildTerrain, type Terrain } from '@/kit/terrain';
import { smooth } from '@/core/math';
import { CARPET, LEAK, RUG, TRACK, floor, on } from './land';
import { mosaic } from './mosaic';

export interface Floor { terrain: Terrain; /** the groove: `head` = where she is, units from the gate (< 0 = at home), `alarm` 0..1 = how awake it is */ groove: { head: { value: number }; alarm: { value: number } }; dispose(): void }
const lin = (hex: string): string => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const f = (n: number): string => n.toFixed(3), IX = TRACK.hx - TRACK.r, IZ = TRACK.hz - TRACK.r, Q = (TRACK.r * Math.PI) / 2;
/** from the corner the sum below starts at to the mouth of the gate */ export const MOUTH = IX + 6.4;
const MARBLE = /* glsl */`
  float aGlow, aGold; vec3 aTint, aGild;
  float pHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
  /* x: distance to the middle of the groove, y: how far along it, clockwise from the start of the north side */
  vec2 groove(vec2 p){ vec2 q = p - vec2(${f(TRACK.x)}, ${f(TRACK.z)}), i = vec2(${f(IX)}, ${f(IZ)}), w = abs(q) - i; float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - ${f(TRACK.r)}, s;
    if (w.x > 0.0 && w.y > 0.0) { float a = atan(w.y, w.x); s = q.y < 0.0 ? (q.x > 0.0 ? ${f(2 * IX + Q)} - a*${f(TRACK.r)} : ${f(4 * IX + 4 * IZ + 3 * Q)} + a*${f(TRACK.r)}) : (q.x > 0.0 ? ${f(2 * IX + Q + 2 * IZ)} + a*${f(TRACK.r)} : ${f(4 * IX + 2 * Q + 2 * IZ + Q)} - a*${f(TRACK.r)}); }
    else if (w.x > w.y) s = q.x > 0.0 ? ${f(2 * IX + Q + IZ)} + q.y : ${f(4 * IX + 3 * Q + 3 * IZ)} - q.y; else s = q.y < 0.0 ? ${f(IX)} + q.x : ${f(3 * IX + 2 * Q + 2 * IZ)} - q.x; return vec2(d, s); }
  vec3 marble(vec2 p, float aa, sampler2D tn){
    vec2 q = vec2(p.x + p.y, p.y - p.x)*${f(Math.SQRT1_2 / 6.4)}, id = floor(q), c = fract(q) - 0.5; float h = pHash(id), odd = mod(id.x + id.y, 2.0), wa = aa/6.4;
    vec3 k = mix(${lin('#5266bd')}, ${lin('#3f4fa4')}, odd)*(0.94 + 0.12*h);
    // veins: two or three broad quiet ones in a slab. The small voices of the cloud are left out (a low level of the texture), or they would be handwriting; every slab was sawn from another place
    vec2 s = p*0.017 + vec2(h*3.7, h*9.1), wv = textureLod(tn, s*0.6, 3.0).rg - 0.5; float a = abs(textureLod(tn, s + wv*0.30, 3.0).r - 0.5), b = abs(textureLod(tn, s*0.8 + wv*0.4 + 0.4, 3.0).g - 0.5), va = aa*0.010; k = mix(k, k*1.10, smoothstep(0.49, 0.55, textureLod(tn, s*0.9 + 0.2, 3.0).r)); k = mix(k, ${lin('#8ea4ea')}, 0.27*smoothstep(0.034 + va, 0.022 - va, a)); k = mix(k, ${lin('#7f93de')}, 0.17*smoothstep(0.024 + va, 0.014 - va, b));
    vec2 e = 0.5 - abs(c); float g = min(e.x, e.y), dm = e.x + e.y; k *= mix(0.66, 1.0, smoothstep(0.006, 0.006 + max(wa, 0.004), g)); k = mix(k, k*1.13, smoothstep(0.020 + wa, 0.020, g)*step(c.x + c.y, 0.0)*step(0.008, g)); k = mix(k, ${lin('#3a478f')}, smoothstep(0.100 + wa, 0.100 - wa, dm)); k = mix(k, ${lin('#dbab4e')}, smoothstep(0.076 + wa, 0.076 - wa, dm)); return k; }`;
const LAY = /* glsl */`{
      vec2 wp = vWPos.xz; float foot = max(length(dFdx(vWPos)), length(dFdy(vWPos))), aa = foot*0.8; aGlow = 0.0; aTint = vec3(0.45, 0.70, 1.0);
      vec2 rd = wp - uMatPos.xy, ru = vec2(rd.x*uMatPos.z - rd.y*uMatPos.w, rd.x*uMatPos.w + rd.y*uMatPos.z), ra = abs(ru) - uMatHalf; float dR = max(ra.x, ra.y); vec2 kq = wp - vec2(${f(RUG.x)}, ${f(RUG.z)}), fq = wp - vec2(${f(LEAK.x)}, ${f(LEAK.z)}); float kr = length(kq), kd = kr - ${f(RUG.r)}, fr = length(fq); vec2 gr = groove(wp); float gd = abs(gr.x);
      if (dR < 0.0) { vec3 mo = texture2D(tMosaic, vec2(ru.x/uMatHalf.x, 0.5 - ru.y/(2.0*uMatHalf.y))).rgb; diffuseColor.rgb *= mo*mix(1.0, mix(0.76, 1.0, uEve), smoothstep(0.22, 0.62, dot(mo, vec3(0.3, 0.5, 0.2)))); /* in the sun its white and gold would shout down whoever fights on it */ }
      else if (kd < 0.0) { // the rings before the horn: every one a note, and now and then one of them still goes out
        float n = kr/1.27, r = (fract(n) - 0.5)*1.27, i = floor(n); vec3 c = mix(${lin('#4a5cb6')}, ${lin('#5f74cc')}, mod(i, 2.0)); c *= 0.95 + 0.10*pHash(vec2(i, floor((atan(kq.x, kq.y) + i*0.7)*(i + 1.0)*1.3))); c = mix(c, ${lin('#dfe7ff')}, smoothstep(0.07 + aa, 0.07 - aa, abs(r))*step(0.9, n)); c = mix(c, ${lin('#dbab4e')}, smoothstep(-0.34 - aa, -0.34 + aa, kd)); float st = abs(atan(kq.x, kq.y))*1.2732; float a8 = abs(fract(st + 0.5) - 0.5)*kr*0.785; c = mix(c, ${lin('#dbab4e')}, smoothstep(0.20 + aa, 0.20 - aa, a8 - 0.30*(1.0 - kr/3.2))*step(kr, 3.2)); diffuseColor.rgb *= c; aGlow = 0.55*exp(-3.0*abs(kr - fract(uTime*0.16)*9.0))*smoothstep(7.6, 5.0, kr); }
      else { diffuseColor.rgb *= marble(wp, aa, tLandNoise);
        vec2 ab = abs(wp); float ed = 56.0 - max(ab.x, ab.y); { vec3 b = mix(${lin('#6f83d4')}, ${lin('#5a6dc2')}, step(0.5, fract((ab.x > ab.y ? wp.y : wp.x)/3.2))); float k = smoothstep(2.9 + aa, 2.9 - aa, ed); diffuseColor.rgb = mix(diffuseColor.rgb, b, k); diffuseColor.rgb = mix(diffuseColor.rgb, ${lin('#dbab4e')}, smoothstep(0.13 + aa, 0.13 - aa, abs(ed - 2.9)) + smoothstep(0.08 + aa, 0.08 - aa, abs(ed - 0.9))); }
        if (fr < 4.6) { float a = atan(fq.x, fq.y)*1.2732, sp = abs(fract(a) - 0.5)*2.0, l = mix(1.5, 4.1, pow(1.0 - sp, 1.6)); vec3 c = mix(${lin('#dfe7ff')}, ${lin('#aebdf2')}, step(0.5, fract(a))); float k = smoothstep(l + aa, l - aa, fr); diffuseColor.rgb = mix(diffuseColor.rgb, ${lin('#34418f')}, smoothstep(4.5 + aa, 4.5 - aa, fr)); diffuseColor.rgb = mix(diffuseColor.rgb, c, k); diffuseColor.rgb = mix(diffuseColor.rgb, ${lin('#dbab4e')}, smoothstep(0.12 + aa, 0.12 - aa, abs(fr - 4.4))); aGlow = 0.5*exp(-5.0*abs(fr - fract(uTime*0.30)*4.4)); }
        float ld = min(dR, kd); diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.24 - aa, 0.24 + aa, ld)); }
      if (gd < 2.0) { // the groove: two rails of silver, scales between them
        float s = gr.y, sc = s/0.84 + abs(gr.x)*0.95; vec3 c = mix(${lin('#3a489e')}, ${lin('#4b5cb8')}, smoothstep(0.5 - aa, 0.5 + aa, abs(fract(sc) - 0.5)*2.0)); c = mix(c, ${lin('#aebdf2')}, smoothstep(0.10 + aa, 0.10 - aa, gd)); c = mix(c, ${lin('#f0f4ff')}, smoothstep(1.34 - aa, 1.34 + aa, gd)); c = mix(c, ${lin('#8b9cd8')}, smoothstep(1.60 - aa, 1.60 + aa, gd)); float in_ = smoothstep(1.76 + aa, 1.76 - aa, gd); diffuseColor.rgb = mix(diffuseColor.rgb*mix(0.72, 1.0, smoothstep(1.76, 1.98, gd)), c, in_); diffuseColor.rgb *= mix(1.0, 0.60, smoothstep(0.16 + aa, 0.16 - aa, abs(gd - 1.24)));
          float at = mod(s - ${f(MOUTH)}, uLen), ahead = mod(at - uHead, uLen), behind = mod(uHead - at, uLen), run = step(0.0, uHead), body = smoothstep(1.3, 0.9, gd), near_ = max(pow(smoothstep(16.0, 0.0, ahead), 1.3), exp(-behind*0.075)); /* brightest under her, and it dies away both ways without a step */ float pf = fract((at - uTime*16.0)/10.0), pulse = smoothstep(0.62, 0.92, pf)*smoothstep(1.0, 0.93, pf); aGlow = in_*((0.10 + 0.05*sin(at*0.5 - uTime))*body + uAlarm*(0.30 + 1.15*pulse*body + 0.35*smoothstep(1.30, 1.40, gd)) + run*1.35*near_*body); aTint = mix(aTint, mix(vec3(0.55, 0.85, 1.25), vec3(1.25, 0.95, 0.70), max(smoothstep(15.0, 0.0, ahead), exp(-behind*0.20))*run), max(uAlarm, run)); }
      // moonlight makes gold grey; this gold keeps some of the day
      aGold = smoothstep(0.015, 0.16, diffuseColor.r - diffuseColor.b); aGild = smoothstep(0.42, 0.80, diffuseColor.r)*0.20*(1.0 - aGold)*diffuseColor.rgb + aGold*diffuseColor.r*vec3(1.05, 0.60, 0.10); diffuseColor.rgb *= 1.0 - 0.55*aGold*uEve; // gold keeps its own light when the sky goes blue
    }`;
export function layFloor(engine: Engine, def: LevelDef, len: number): Floor {
  const T = buildTerrain(engine, def, { ground: floor, ledge: null, step: 0.25, road: null, plot: null, macro: { a: '#ffffff', b: '#e6e4f6', amount: 0.3 }, layers: [
    { tex: 'felt', color: '#ffffff' }, { tex: 'felt', color: '#ffffff', mask: (x, z) => smooth(0.12, -0.02, on(CARPET, x, z).d) }, { tex: 'felt', color: '#ffffff', mask: (x, z) => smooth(0.1, -0.05, Math.hypot(x - RUG.x, z - RUG.z) - RUG.r) },
  ] });
  const map = mosaic(), head = { value: -1 }, alarm = { value: 0 }, mat = T.mesh.material as THREE.MeshStandardMaterial;
  const lay: Patch = { key: 'palace-floor2', uniforms: { uTime: U.uTime, tMosaic: { value: map }, uHead: head, uAlarm: alarm, uEve: U.uNight, uLen: { value: len }, uMatPos: { value: new THREE.Vector4(CARPET.x, CARPET.z, Math.cos(CARPET.rot), Math.sin(CARPET.rot)) }, uMatHalf: { value: new THREE.Vector2(CARPET.hx, CARPET.hz) } },
    fragPars: /* glsl */`uniform sampler2D tMosaic; uniform float uHead, uAlarm, uLen, uEve; uniform vec4 uMatPos; uniform vec2 uMatHalf; ${MARBLE}`, fragColor: LAY, fragEmissive: 'totalEmissiveRadiance += aTint*aGlow + aGild*uEve;' };
  patchMaterial(mat, ...(mat.userData.patches as Patch[]), lay); return { terrain: T, groove: { head, alarm }, dispose() { map.dispose(); T.dispose(); } };
}
