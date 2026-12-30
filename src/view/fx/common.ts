/** Shared state of all effects: own clock, ground height map, flash lights, GLSL helpers. One set per page (runs reuse it). */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { BLACK_TEX, U } from '@/render/shared';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { CEL_UNIFORMS, EXPOSURE } from '@/render/cel';
import { clamp } from '@/core/math';

export const MAX_FLASH = 4;

/** Player-facing switches, set by the settings menu. */
export const vfxSettings = {
  /** 'all' = every hit (aggregated), 'crits' = crits only, 'off' */
  damageNumbers: 'all' as 'all' | 'crits' | 'off',
  /** multiplies camera shake, 0..1 */
  shake: 1,
  /** softens flashes and lightning for photosensitive players */
  reduceFlashes: false,
};

export const FX = {
  /** effect clock: follows the view's dt, so it freezes with the game and never drifts from the particles */
  uFx: { value: 0 },
  /** r = ground y, g = visible surface y (ground or water), b = signed distance to the diorama's edge (>0 inside) */
  tGround: { value: BLACK_TEX as THREE.Texture },
  /** xy = min corner, zw = 1/size */
  uGround: { value: new THREE.Vector4(-32, -32, 1 / 64, 1 / 64) },
  /** rect: hx,hz,r,0 — circle: r,r,r,1 */
  uBound: { value: new THREE.Vector4(30, 26, 3, 0) },
  tFxN: { value: BLACK_TEX as THREE.Texture },
  tFlake: { value: BLACK_TEX as THREE.Texture },
  uFlashP: { value: Array.from({ length: MAX_FLASH }, () => new THREE.Vector4(0, -999, 0, 1)) },
  uFlashC: { value: Array.from({ length: MAX_FLASH }, () => new THREE.Vector3()) },
  /** 1 / screen exposure: a colour times this comes out of the lens exactly as it was written down */
  uInvExp: { value: 1 },
};

/** Everything a fx ShaderMaterial normally needs. Extra uniforms are merged in by identity. */
export function fxUniforms(extra: Record<string, THREE.IUniform> = {}): Record<string, THREE.IUniform> {
  return {
    ...SUN_SHADOW_UNIFORMS, ...FX, uTime: U.uTime, uWind: U.uWind, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uNight: U.uNight, uDay: U.uDay,
    tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar,
    uSkyTop: U.uSkyTop, uSkyMid: U.uSkyMid, uSkyLow: U.uSkyLow,
    uCelKey: CEL_UNIFORMS.uCelKey, uCelShade: CEL_UNIFORMS.uCelShade, uCelAir: CEL_UNIFORMS.uCelAir, uCelGlint: CEL_UNIFORMS.uCelGlint, ...extra,
  };
}

export const FX_PARS = /* glsl */`
#define VIT_SHARED
uniform float uFx, uTime, uNight, uDay, uInvExp, uCloud;
uniform sampler2D tGround, tFxN; uniform vec4 uGround, uBound, uWind;
uniform vec3 uSunDir, uSunColor, uSkyTop, uSkyMid, uSkyLow, uCelKey, uCelShade, uCelAir, uCelGlint;
uniform vec4 uFlashP[${MAX_FLASH}]; uniform vec3 uFlashC[${MAX_FLASH}];
${SUN_SHADOW_GLSL}
#define PI 3.14159265
#define TAU 6.2831853
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 h31(float p){ vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec2 rot2(vec2 v, float a){ float s = sin(a), c = cos(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
vec3 ground3(vec2 xz){ return texture(tGround, (xz - uGround.xy) * uGround.zw).rgb; }
float groundY(vec2 xz){ return ground3(xz).r; }
vec3 groundN(vec2 xz){ float e = .45; return normalize(vec3(groundY(xz - vec2(e, 0.)) - groundY(xz + vec2(e, 0.)), 2. * e, groundY(xz - vec2(0., e)) - groundY(xz + vec2(0., e)))); }
/** >0 inside the diorama */
float boundD(vec2 p){ if (uBound.w > .5) return uBound.x - length(p); vec2 q = abs(p) - uBound.xy + uBound.z; return -(length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uBound.z); }
float sunVis(vec3 p){ return sunShadow(p); }
/** matter in the same light as everything else: t = 1 in the light, 0 in the shade (render/cel.ts), never so dark that a drawing disappears at night */
vec3 celMatter(vec3 alb, float t){ return alb * (mix(uCelShade, uCelKey, t) + .035 * uInvExp) + uCelAir * (1. - t); }
/** light that is drawn, not measured: shows as exactly this colour */
vec3 celGlow(vec3 c){ return c * uInvExp; }
/** which drawing of a sequence on twos (12 a second) we are in */
float twos(float t){ return floor(t * 12. + .001); }
/** light from the four most recent flashes at p: rgb, and mean direction in dirOut (length = directionality) */
vec3 flashAt(vec3 p, out vec3 dirOut){ vec3 s = vec3(0.); dirOut = vec3(0.); for (int i = 0; i < ${MAX_FLASH}; i++) { vec3 d = uFlashP[i].xyz - p; float r = uFlashP[i].w, l2 = dot(d, d); float a = clamp(1. - l2 / (r * r), 0., 1.); a *= a / (1. + l2); vec3 c = uFlashC[i] * a; s += c; dirOut += d / sqrt(l2 + .01) * dot(c, vec3(.33)); } float m = dot(s, vec3(.33)); dirOut /= max(m, 1e-4); return s; }
`;
/** Fragment-only helpers. */
export const FX_FRAG = /* glsl */`
/** a drawn edge, one pixel wide at any size: d > 0 is inside */
float edge(float d){ return clamp(d / max(fwidth(d), 1e-5) + .5, 0., 1.); }
uniform highp sampler2D tOpaqueDepth; uniform sampler2D tOpaque; uniform vec2 uResolution, uCamNearFar;
float linDepth(float d){ float n = uCamNearFar.x, f = uCamNearFar.y; return n * f / (f - d * (f - n)); }
float sceneDepth(){ return linDepth(texture(tOpaqueDepth, gl_FragCoord.xy / uResolution).r); }
/** 0 where the fragment touches solid geometry, 1 when 'soft' units in front of it */
float softFade(float soft){ return clamp((sceneDepth() - linDepth(gl_FragCoord.z)) / soft, 0., 1.); }
`;

/** Bilinear height grid shared by CPU physics and every fx vertex shader. */
export class Ground {
  readonly n = 176;
  private h: Float32Array; private s: Float32Array;
  readonly x0: number; readonly z0: number; readonly w: number; readonly d: number;
  readonly tex: THREE.DataTexture;
  constructor(readonly def: Pick<LevelDef, 'bounds' | 'height' | 'waterY'>) {
    const b = def.bounds, m = 3, hx = (b.type === 'rect' ? b.hx : b.r) + m, hz = (b.type === 'rect' ? b.hz : b.r) + m, n = this.n;
    this.x0 = -hx; this.z0 = -hz; this.w = hx * 2; this.d = hz * 2;
    this.h = new Float32Array(n * n); this.s = new Float32Array(n * n);
    const px = new Uint16Array(n * n * 4), f = THREE.DataUtils.toHalfFloat;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      // texel centres
      let x = this.x0 + (i + 0.5) / n * this.w, z = this.z0 + (j + 0.5) / n * this.d; const e = this.edge(x, z);
      if (e < 0.2) { const k = b.type === 'rect' ? 1 : (b.r - 0.2) / len2(x, z); if (b.type === 'rect') { x = clamp(x, -b.hx + 0.2, b.hx - 0.2); z = clamp(z, -b.hz + 0.2, b.hz - 0.2); } else { x *= k; z *= k; } }
      let y = def.height(x, z); if (!Number.isFinite(y)) y = 0;
      const k = j * n + i, sy = def.waterY !== null ? Math.max(y, def.waterY) : y; this.h[k] = y; this.s[k] = sy;
      px[k * 4] = f(clamp(y, -100, 100)); px[k * 4 + 1] = f(clamp(sy, -100, 100)); px[k * 4 + 2] = f(e); px[k * 4 + 3] = f(1);
    }
    this.tex = new THREE.DataTexture(px, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    FX.tGround.value = this.tex; FX.uGround.value.set(this.x0, this.z0, 1 / this.w, 1 / this.d);
    if (b.type === 'rect') FX.uBound.value.set(b.hx, b.hz, b.r, 0); else FX.uBound.value.set(b.r, b.r, b.r, 1);
  }
  /** signed distance to the edge, >0 inside */
  edge(x: number, z: number): number {
    const b = this.def.bounds; if (b.type === 'circle') return b.r - len2(x, z);
    const qx = Math.abs(x) - b.hx + b.r, qz = Math.abs(z) - b.hz + b.r;
    return -(len2(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - b.r);
  }
  private bil(a: Float32Array, x: number, z: number): number {
    const n = this.n, u = clamp((x - this.x0) / this.w * n - 0.5, 0, n - 1.001), v = clamp((z - this.z0) / this.d * n - 0.5, 0, n - 1.001);
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * n + i;
    return (a[k] * (1 - fu) + a[k + 1] * fu) * (1 - fv) + (a[k + n] * (1 - fu) + a[k + n + 1] * fu) * fv;
  }
  /** ground height */
  y(x: number, z: number): number { return this.bil(this.h, x, z); }
  /** ground or water surface */
  surface(x: number, z: number): number { return this.bil(this.s, x, z); }
  isWater(x: number, z: number): boolean { const w = this.def.waterY; return w !== null && this.y(x, z) < w - 0.05; }
  dispose(): void { this.tex.dispose(); if (FX.tGround.value === this.tex) FX.tGround.value = BLACK_TEX; }
}

/** Short-lived lights: drives the engine's light pool and lights smoke through FX.uFlash*. */
export class Flashes {
  private a = Array.from({ length: 24 }, () => ({ x: 0, y: 0, z: 0, c: new THREE.Color(), i: 0, r: 1, t: 0, dur: 0, pr: 2, keep: false, flick: 0 }));
  private hd = 0;
  constructor(private engine: Engine) {}
  /** a light that decays over `dur` seconds. intensity ≈ candela like the engine's lights. */
  add(x: number, y: number, z: number, color: string | THREE.Color, intensity: number, radius: number, dur = 0.25, flicker = 0, priority = 2.5): void {
    const f = this.a[this.hd = (this.hd + 1) % this.a.length];
    f.x = x; f.y = y; f.z = z; if (typeof color === 'string') f.c.set(color); else f.c.copy(color); f.i = vfxSettings.reduceFlashes ? intensity * 0.35 : intensity; f.r = radius; f.t = 0; f.dur = dur; f.pr = priority; f.flick = flicker; f.keep = false;
  }
  update(dt: number): void {
    const P = FX.uFlashP.value, C = FX.uFlashC.value; let n = 0;
    for (let k = 0; k < this.a.length; k++) {
      const f = this.a[(this.hd - k + this.a.length) % this.a.length]; if (f.dur <= 0) continue;
      const p = f.t / f.dur; if (p >= 1) { f.dur = 0; continue; }
      const fl = f.flick ? 1 - f.flick * (0.5 + 0.5 * Math.sin(f.t * 90 + k * 5) * Math.sin(f.t * 57 + k)) : 1, i = f.i * (1 - p) * (1 - p) * fl;
      this.engine.lights.flash(f.x, f.y, f.z, f.c, i, f.r, f.pr);
      if (n < MAX_FLASH) { P[n].set(f.x, f.y, f.z, f.r); C[n].set(f.c.r * i, f.c.g * i, f.c.b * i); n++; }
      f.t += dt;
    }
    for (; n < MAX_FLASH; n++) { P[n].set(0, -999, 0, 1); C[n].set(0, 0, 0); }
  }
}

/** Once per frame. */
export function syncFx(engine: Engine): void { FX.uInvExp.value = 1 / Math.max(0.05, engine.air.exposure * EXPOSURE); }

export const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
const colors = new Map<string, THREE.Color>();
/** cached linear colour for a css string: no per-frame allocation */
export function col(c: string): THREE.Color { let v = colors.get(c); if (!v) { v = new THREE.Color(c); if (colors.size < 4000) colors.set(c, v); } return v; }
/** Math.hypot puts a number on the heap at every call; these do not */
export const len2 = (a: number, b: number): number => Math.sqrt(a * a + b * b);
export const len3 = (a: number, b: number, c: number): number => Math.sqrt(a * a + b * b + c * c);
export const rnd = (a: number, b: number): number => a + (b - a) * Math.random();
