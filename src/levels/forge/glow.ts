/**
 * Light from below. The melt is by far the biggest lamp in this diorama and it is an area, not a point, so it gets its own light field:
 * a small 3D texture holding, for every place in the cavity, which way the melt's light arrives from and how much of it there is.
 * Every material in the scene (rock, iron, pests, heroes, towers) reads it through one global patch, so orange creeps up whatever stands near the lava.
 */
import * as THREE from 'three';
import { GLOBAL_PATCHES, type Patch } from '@/render/patch';
import { LAVA_Y, melt } from './land';

const NX = 64, NY = 12, NZ = 56, LO = [-32, -2.4, -28], SIZE = [64, 24, 56];
export interface GlowSource { x: number; y: number; z: number; /** emitting area × relative brightness */ a: number }
const black = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 0]), 1, 1, 1); black.needsUpdate = true;
export const GLOW = { tForge: { value: black as THREE.Data3DTexture }, uForgeK: { value: new THREE.Color(0, 0, 0) } };
export const GLOW_PARS = /* glsl */`uniform highp sampler3D tForge; uniform vec3 uForgeK;
  /** xyz = where the melt's light comes from × strength, w = strength regardless of direction */
  vec4 forgeField(vec3 p){ return texture(tForge, (p - vec3(${LO.map((v) => v.toFixed(1)).join(', ')}))/vec3(${SIZE.map((v) => v.toFixed(1)).join(', ')})); }`;
export const glowPatch: Patch = {
  key: 'forgeglow7', uniforms: GLOW, fragPars: GLOW_PARS,
  // two hard steps of orange on whatever turns toward the melt (the near one reaches a unit, the far one three), one on the floor beside it, and a drawn rim along silhouettes
  fragLight: /* glsl */`
    vec4 fg_ = forgeField(vWPos + vWNrm*0.15); vec3 fn_ = inverseTransformDirection(normal, viewMatrix), fv_ = normalize(cameraPosition - vWPos); float fl_ = length(fg_.xyz); vec3 fd_ = fg_.xyz/max(fl_, 1e-4);
    float fc_ = dot(fn_, fd_), fw_ = max(0.0, fc_*0.80 + 0.20), fe_ = fw_*fw_*fl_*0.95 + 0.17*max(0.0, fn_.y)*fg_.w, fp_ = clamp(uForgeK.r*0.125, 0.0, 2.0);
    float fs_ = 0.70*celStep(0.33, fe_, 0.02) + 1.30*celStep(0.64, fe_, 0.025) + 0.05*fg_.w/(fg_.w + 0.6); vec3 fa_ = mix(diffuseColor.rgb, vec3(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))), 0.55) + 0.035; fs_ *= step(${(LAVA_Y + 0.12).toFixed(2)}, vWPos.y);   // never on the crust itself: its plates stay dark
    reflectedLight.indirectDiffuse *= 1.0 - vec3(0.0, 0.10, 0.40)*min(1.0, fs_*0.8); reflectedLight.indirectDiffuse += fa_*(1.0 - 0.6*metalnessFactor)*(uForgeK/max(uForgeK.r, 1e-3))*fs_*fp_;
    float fr_ = celStep(0.60, 1.0 - max(dot(fn_, fv_), 0.0), 0.03)*celStep(0.12, fc_, 0.04)*smoothstep(0.03, 0.30, fl_)*(1.0 - 0.8*smoothstep(0.7, 0.95, fn_.y)); reflectedLight.indirectSpecular += uForgeK*fr_*0.045*(0.4 + 0.6*fg_.w/(fg_.w + 0.4));`,
};

/** Bake the field. `extra` = lava falls, furnace mouth and other glowing things that are not part of the lake. */
export function bakeGlow(extra: GlowSource[]): { dispose(): void } {
  const S: number[] = []; const st = 1.1; for (let x = -30; x <= 30; x += st) for (let z = -26; z <= 26; z += st) if (melt(x, z) < -0.2) S.push(x, LAVA_Y, z, st * st);
  for (const e of extra) S.push(e.x, e.y, e.z, e.a);
  const f = new Float32Array(NX * NY * NZ * 4), n = S.length; let top = 0;
  for (let k = 0, o = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++, o += 4) {
    const px = LO[0] + ((i + 0.5) / NX) * SIZE[0], py = LO[1] + ((j + 0.5) / NY) * SIZE[1], pz = LO[2] + ((k + 0.5) / NZ) * SIZE[2]; let vx = 0, vy = 0, vz = 0, w = 0;
    for (let q = 0; q < n; q += 4) {
      const dx = S[q] - px, dy = S[q + 1] - py, dz = S[q + 2] - pz, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 330) continue; const inv = 1 / Math.sqrt(d2 + 0.9);
      // horizontal emitter: foreshortened at grazing angles, never quite dark because the crust is lumpy
      const e = S[q + 3] * inv * inv * (0.22 + 0.78 * Math.max(0, -dy) * inv); w += e; vx += dx * inv * e; vy += dy * inv * e; vz += dz * inv * e;
    }
    f[o] = vx; f[o + 1] = vy; f[o + 2] = vz; f[o + 3] = w; top = Math.max(top, w);
  }
  const d = new Uint16Array(f.length); for (let i = 0; i < f.length; i++) d[i] = THREE.DataUtils.toHalfFloat(f[i]);
  const t = new THREE.Data3DTexture(d, NX, NY, NZ); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; void top;
  GLOW.tForge.value = t; if (!GLOBAL_PATCHES.includes(glowPatch)) GLOBAL_PATCHES.push(glowPatch);
  return { dispose() { const i = GLOBAL_PATCHES.indexOf(glowPatch); if (i >= 0) GLOBAL_PATCHES.splice(i, 1); GLOW.tForge.value = black; GLOW.uForgeK.value.setRGB(0, 0, 0); t.dispose(); } };
}
