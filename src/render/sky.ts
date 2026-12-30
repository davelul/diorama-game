/**
 * Procedural sky → image-based light.
 * Instead of rendering a sky and convolving it (slow, hitches), the sky function itself takes a roughness and is evaluated straight into every mip of a
 * small cube laid out like three's PMREM; the roughest mip holds spherical-harmonic irradiance integrated on the CPU. A full refresh is 30 tiny quads.
 */
import * as THREE from 'three';
import { U } from './shared';
import { Pass } from './fsq';
import type { AirState } from './atmo';

/** Sample the sky / IBL from any shader: `uniforms: { ...SKY_UNIFORMS }`, then `skyRadiance(worldDir, roughness)` or `skyIrradiance(worldNormal)`. Linear HDR radiance, matches scene.environment. */
export const SKY_UNIFORMS = { tEnv: U.tEnv, uEnvLod: U.uEnvLod };
export const SKY_GLSL = /* glsl */`
#ifndef VIT_SKY
#define VIT_SKY
uniform samplerCube tEnv; uniform float uEnvLod;
vec3 skyRadiance(vec3 dir, float rough){ float r = clamp(rough, 0.0, 1.0); return textureLod(tEnv, dir, uEnvLod * r * (2.0 - r)).rgb; }
vec3 skyIrradiance(vec3 n){ return textureLod(tEnv, n, uEnvLod).rgb * 3.14159265; }
#endif
`;

/** Sky luminance per unit of AtmoKey.skyI (sun irradiance is sunI). Sets the key:fill ratio of the whole game. */
export const SKY_K = 0.42;
const SIZE = 128, LODS = 5, WARM = new THREE.Color(1, 0.72, 0.42);

const FRAG = /* glsl */`
uniform vec3 fx, fy, fz;
uniform vec3 top, mid, low, ground, sunCol, sunDir, lamp;
uniform float rough, sunI, night, clouds, aurora, time, seed, coolK;
uniform vec3 coolLow;
uniform vec3 sh[9];
uniform sampler2D tNoise;
#define sat(x) clamp(x, 0.0, 1.0)
float fbm(vec2 p, float lod){ return textureLod(tNoise, p, lod).r * 0.62 + textureLod(tNoise, p * 2.13 + 0.37, lod).g * 0.38; }
float hash(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
vec3 shEval(vec3 n){
  return max(vec3(0.0), sh[0] * 0.282095 + 0.488603 * (sh[1] * n.y + sh[2] * n.z + sh[3] * n.x)
    + 1.092548 * (sh[4] * n.x * n.y + sh[5] * n.y * n.z + sh[7] * n.x * n.z) + sh[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) + sh[8] * 0.546274 * (n.x * n.x - n.y * n.y));
}
vec3 sky(vec3 d, float r){
  float b = 0.02 + r * 0.75;                       // softening of every edge
  float y = d.y;
  float up = smoothstep(-b, b, y + 0.02);
  // at a low sun only the sunward horizon burns; the opposite one is already in the earth's shadow, which is what keeps shaded walls cool
  float to = 0.5 + 0.5 * dot(d.xz, sunDir.xz) / max(length(d.xz) * length(sunDir.xz), 1e-4);
  vec3 lo = mix(low, coolLow, coolK * (1.0 - smoothstep(0.35 - b * 0.3, 1.0 + b * 0.3, to)));
  vec3 c = mix(lo, mid, smoothstep(-b * 0.6, 0.26 + b, y));
  c = mix(c, top, smoothstep(0.06 - b * 0.5, 0.95 + b * 0.4, y) * 0.96);
  float m = dot(d, sunDir), w = 1.0 / (1.0 + 26.0 * r * r);
  float el = sat(sunDir.y * 3.0);
  // aureole and horizon glow toward the light: broad, energy kept low because the directional light carries the sun itself
  float a1 = pow(sat(m * 0.5 + 0.5), 7.0 * w + 1.5), a2 = pow(sat(m * 0.5 + 0.5), 90.0 * w + 2.0);
  vec3 halo = sunCol * sunI * (a1 * 0.05 * (1.0 + 1.6 * (1.0 - el)) + a2 * 0.16 * w * (1.0 + (1.0 - w)));
  c += halo * mix(1.0, 0.5, night);
  // clouds: lit rims toward the sun, denser with cover
  if (r < 0.75) {
    vec2 q = d.xz / (0.16 + abs(y)) * 0.055 + seed; float lod = r * 6.0 + 1.0;
    float n = fbm(q, lod), n2 = fbm(q + sunDir.xz * 0.012, lod);
    float cov = 0.62 - 0.3 * clouds, cl = smoothstep(cov, cov + 0.26 + r * 0.4, n) * smoothstep(0.0, 0.22, y) * (0.35 + 0.65 * clouds);
    float lit = sat(0.55 + (n - n2) * 5.0);
    vec3 cc = mix(mix(top, mid, 0.6) * 0.75, mix(low, vec3(1.0) * dot(low, vec3(0.333)), 0.35) * 1.15 + sunCol * sunI * 0.10, lit);
    c = mix(c, cc, cl * (1.0 - r) * 0.85);
  }
  if (night > 0.01) {
    // moon disc, stars, milky haze: only the sharp mips
    float k = 1.0 - smoothstep(0.0, 0.3, r);
    c += sunCol * night * k * smoothstep(0.9975, 0.9990, m) * 5.0;
    vec3 g = floor(d * 42.0), f = fract(d * 42.0) - 0.5; float s = hash(g);
    vec3 off = vec3(hash(g + 1.3), hash(g + 2.7), hash(g + 4.1)) - 0.5;
    c += k * night * step(0.93, s) * smoothstep(0.32, 0.0, length(f - off * 0.5)) * (0.25 + 1.6 * fract(s * 91.7)) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.9, 0.75), fract(s * 37.1)) * up * 0.55;
    if (aurora > 0.0) {
      float az = atan(d.x, -d.z), cu = sin(az * 3.0 + time * 0.05 + 2.0 * sin(az * 1.3 + time * 0.03)) * 0.12 + 0.36;
      float band = exp(-max(0.0, y - cu) * (4.5 - 2.0 * r)) * smoothstep(cu - 0.09 - b * 0.4, cu + 0.02, y);
      float ray = mix(0.55 + 0.45 * sin(az * 70.0 + sin(az * 17.0 + time * 0.2) * 3.0), 0.7, sat(r * 5.0));
      c += aurora * night * band * ray * mix(vec3(0.10, 0.95, 0.45), vec3(0.45, 0.25, 0.9), sat((y - cu) * 2.6)) * 0.55;
    }
  }
  // two far cabinet lamps: small warm soft boxes that give varnish, brass and chitin something to glint with
  float l1 = smoothstep(0.93 - b * 0.7, 0.985, dot(d, normalize(vec3(-0.55, 0.62, 0.56)))), l2 = smoothstep(0.95 - b * 0.7, 0.99, dot(d, normalize(vec3(0.72, 0.42, 0.55))));
  c += lamp * (l1 + 0.6 * l2) * w;
  vec3 gr = ground * (0.72 + 0.28 * smoothstep(-1.0, 0.0, y));
  return mix(gr, c, up);
}
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  vec3 d = normalize(fx * p.x + fy * p.y + fz);
  vec3 c = rough > 0.99 ? shEval(d) : sky(d, rough);
  if (rough > 0.4 && rough < 0.99) c = mix(c, shEval(d), 0.45);
  o = vec4(min(c, vec3(60.0)), 1.0);
}`;

// GL cube faces: dir = fx * s + fy * t + fz
const FACES: [number, number, number][][] = [
  [[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]],
];

const N_DIR = 192;
const DIRS: number[] = []; for (let i = 0; i < N_DIR; i++) { const y = 1 - (2 * (i + 0.5)) / N_DIR, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653; DIRS.push(Math.cos(a) * r, y, Math.sin(a) * r); }
const ss = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class SkyEnv {
  readonly rt: THREE.WebGLCubeRenderTarget;
  private pass: Pass;
  private last = new Float32Array(40);
  private sig = new Float32Array(40);
  private sh = Array.from({ length: 9 }, () => new THREE.Vector3());
  private ground = new THREE.Color(); private lamp = new THREE.Color(); private lowT = new THREE.Color();
  dirty = true; aurora = 0;
  /** mean downward irradiance on a flat, unoccluded floor from the sky alone (for exposure-aware effects) */
  readonly floorE = new THREE.Color();
  constructor() {
    this.rt = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
    const t = this.rt.texture as THREE.CubeTexture & { isPMREMTexture?: boolean; mipmaps: unknown[] };
    for (let l = 0; l < LODS; l++) t.mipmaps.push({ width: SIZE >> l, height: SIZE >> l });
    t.isPMREMTexture = true; t.name = 'skyEnv';
    U.tEnv.value = t as unknown as THREE.Texture; U.uEnvLod.value = LODS - 1;
    const v = (): THREE.IUniform => ({ value: new THREE.Vector3() }), c = (): THREE.IUniform => ({ value: new THREE.Color() });
    this.pass = new Pass('sky', FRAG, { fx: v(), fy: v(), fz: v(), top: c(), mid: c(), low: c(), ground: c(), coolLow: c(), coolK: { value: 0 }, sunCol: c(), sunDir: v(), lamp: c(), rough: { value: 0 }, sunI: { value: 0 }, night: { value: 0 }, clouds: { value: 0 }, aurora: { value: 0 }, time: { value: 0 }, seed: { value: 0 }, sh: { value: this.sh }, tNoise: U.tNoise });
  }
  get texture(): THREE.CubeTexture { return this.rt.texture; }
  /** Rebuild if the air has changed enough. Returns true when it did. */
  update(r: THREE.WebGLRenderer, a: AirState, time: number, adapt = 1): boolean {
    const g = this.sig; let i = 0; const put = (c: THREE.Color, k: number): void => { g[i++] = c.r * k; g[i++] = c.g * k; g[i++] = c.b * k; };
    const kSky = a.skyI * SKY_K;
    put(a.skyTop, kSky); put(a.skyMid, kSky); put(a.skyLow, kSky); put(a.bounce, 1); put(a.sunColor, a.sunI * 0.2);
    g[i++] = a.sunDir.x; g[i++] = a.sunDir.y; g[i++] = a.sunDir.z; g[i++] = a.night; g[i++] = adapt; g[i++] = a.clouds; g[i++] = a.aurora; g[i++] = a.aurora > 0 ? (time * 0.05) % 1 : 0;
    let d = 0; for (let k = 0; k < i; k++) d = Math.max(d, Math.abs(g[k] - this.last[k]) / (0.12 + Math.abs(this.last[k])));
    if (!this.dirty && d < 0.012) return false;
    this.dirty = false; this.last.set(g);
    const u = this.pass.u;
    u.top.value.copy(a.skyTop).multiplyScalar(kSky); u.mid.value.copy(a.skyMid).multiplyScalar(kSky); u.low.value.copy(a.skyLow).multiplyScalar(kSky);
    u.sunCol.value.copy(a.sunColor); u.sunI.value = a.sunI; u.sunDir.value.copy(a.sunDir); u.night.value = a.night; u.clouds.value = a.clouds; u.aurora.value = a.aurora; u.time.value = time;
    this.lamp.copy(a.backTop).lerp(WARM, 0.6).multiplyScalar(0.55 + 0.5 * a.skyI); u.lamp.value.copy(this.lamp);
    // what the ground sends back up: albedo × (sun + sky) / PI, partly self-shadowed
    const e = Math.max(0, a.sunDir.y) * a.sunI * 0.6, gr = this.ground;
    gr.setRGB(a.bounce.r * (e * a.sunColor.r + kSky * 3 * a.skyMid.r), a.bounce.g * (e * a.sunColor.g + kSky * 3 * a.skyMid.g), a.bounce.b * (e * a.sunColor.b + kSky * 3 * a.skyMid.b)).multiplyScalar(0.3);
    u.ground.value.copy(gr);
    u.coolLow.value.setRGB(u.mid.value.r * 0.75 + u.low.value.r * 0.20, u.mid.value.g * 0.75 + u.low.value.g * 0.24, u.mid.value.b * 0.75 + u.low.value.b * 0.29); u.coolK.value = adapt * (1 - ss(0.25, 0.55, a.sunDir.y));
    this.project(a);
    const ac = r.autoClear; r.autoClear = false;
    for (let l = 0; l < LODS; l++) {
      u.rough.value = l === LODS - 1 ? 1 : 1 - Math.sqrt(1 - l / (LODS - 1)); const s = SIZE >> l; this.rt.viewport.set(0, 0, s, s);
      for (let f = 0; f < 6; f++) { u.fx.value.fromArray(FACES[f][0]); u.fy.value.fromArray(FACES[f][1]); u.fz.value.fromArray(FACES[f][2]); this.pass.render(r, this.rt, f, l); }
    }
    this.rt.viewport.set(0, 0, SIZE, SIZE); r.autoClear = ac;
    return true;
  }
  /** Integrate a coarse copy of the GLSL sky into cosine-convolved SH, stored as irradiance / PI. */
  private project(a: AirState): void {
    const sh = this.sh; for (const s of sh) s.set(0, 0, 0);
    const u = this.pass.u, T = u.top.value as THREE.Color, M = u.mid.value as THREE.Color, L0 = u.low.value as THREE.Color, CL = u.coolLow.value as THREE.Color, ck = u.coolK.value as number, L = this.lowT, sl = Math.max(1e-4, Math.hypot(a.sunDir.x, a.sunDir.z)), G = this.ground, S = a.sunDir, el = Math.min(1, Math.max(0, S.y * 3)), hk = a.sunI * (1 - 0.5 * a.night);
    const cg = 0.12 * a.clouds, w = (4 * Math.PI) / N_DIR;
    for (let i = 0; i < N_DIR; i++) {
      const x = DIRS[i * 3], y = DIRS[i * 3 + 1], z = DIRS[i * 3 + 2]; let r: number, g: number, b: number;
      if (y < 0) { const k = 0.72 + 0.28 * ss(-1, 0, y); r = G.r * k; g = G.g * k; b = G.b * k; }
      else {
        L.copy(L0); if (ck > 0) L.lerp(CL, ck * (1 - ss(0.35, 1, 0.5 + (0.5 * (x * S.x + z * S.z)) / (sl * Math.max(1e-4, Math.hypot(x, z))))));
        const m1 = ss(-0.01, 0.28, y), m2 = ss(0.05, 0.95, y) * 0.96, h = Math.pow(Math.max(0, (x * S.x + y * S.y + z * S.z) * 0.5 + 0.5), 8.5) * 0.06 * (1 + 1.6 * (1 - el)) * hk;
        const gl = (cg * (M.r + M.g + M.b)) / 3;
        r = L.r + (M.r - L.r) * m1; r += (T.r - r) * m2; r += h * a.sunColor.r + gl;
        g = L.g + (M.g - L.g) * m1; g += (T.g - g) * m2; g += h * a.sunColor.g + gl;
        b = L.b + (M.b - L.b) * m1; b += (T.b - b) * m2; b += h * a.sunColor.b + gl;
      }
      // cosine lobe / PI: A0 = 1, A1 = 2/3, A2 = 1/4
      const Y = [0.282095, 0.488603 * y * 0.6667, 0.488603 * z * 0.6667, 0.488603 * x * 0.6667, 1.092548 * x * y * 0.25, 1.092548 * y * z * 0.25, 0.315392 * (3 * z * z - 1) * 0.25, 1.092548 * x * z * 0.25, 0.546274 * (x * x - y * y) * 0.25];
      for (let k = 0; k < 9; k++) { const q = Y[k] * w; sh[k].x += r * q; sh[k].y += g * q; sh[k].z += b * q; }
    }
    const f = (c: 'x' | 'y' | 'z'): number => Math.max(0, sh[0][c] * 0.282095 + 0.488603 * sh[1][c] - sh[6][c] * 0.315392 - sh[8][c] * 0.546274) * Math.PI;
    this.floorE.setRGB(f('x'), f('y'), f('z'));
  }
  dispose(): void { this.rt.dispose(); this.pass.dispose(); }
}
