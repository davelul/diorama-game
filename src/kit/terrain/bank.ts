/** GPU-painted texture array shared by every land material (terrain, strata, rocks, bark). Layers are rendered the first time somebody asks for them. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYERS, NOISE_GLSL, type LayerName, type LayerRecipe } from './layers';

const VS = /* glsl */`out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const paint = (body: string): string => /* glsl */`precision highp float; precision highp int; in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${NOISE_GLSL}
void main(){ vec2 uv = vUv; vec3 c = vec3(0.5); float h = 0.5, r = 0.9, ao = 1.0; { ${body} } o0 = vec4(max(c, 0.0), clamp(h, 0.0, 1.0)); o1 = vec4(clamp(r, 0.04, 1.0), ao, 0.0, 1.0); }`;
const PACK_A = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t0; void main(){ vec4 a = texture(t0, vUv); o = vec4(sqrt(clamp(a.rgb, 0.0, 1.0)), a.a); }`;
const PACK_B = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t0, t1; uniform float px, k;
void main(){ float l = texture(t0, vUv-vec2(px,0)).a, r = texture(t0, vUv+vec2(px,0)).a, d = texture(t0, vUv-vec2(0,px)).a, u = texture(t0, vUv+vec2(0,px)).a, h = texture(t0, vUv).a;
  vec3 n = normalize(vec3((l-r)*k, (d-u)*k, 1.0)); float s = 0.0; for (int i = 0; i < 12; i++){ float a = float(i)*2.39996; float q = (1.5+float(i)*0.9)*px*(1.0/(px*512.0)); s += max(0.0, texture(t0, vUv+vec2(cos(a), sin(a))*q).a - h); }
  vec2 m = texture(t1, vUv).xy; o = vec4(n.xy*0.5+0.5, m.x, m.y*clamp(1.0-s*0.28, 0.25, 1.0)); }`;

const isSoft = (r: THREE.WebGLRenderer): boolean => { try { const gl = r.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return !!e && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL))); } catch { return false; } };

export class LandBank {
  /** A: sqrt(albedo) rgb, height a. B: normal xy, roughness, occlusion. Bind by identity. */
  readonly uA: THREE.IUniform<THREE.Texture | null> = { value: null };
  readonly uB: THREE.IUniform<THREE.Texture | null> = { value: null };
  readonly size: number;
  private cap = 0; private names: LayerName[] = [];
  private rtA: THREE.WebGLArrayRenderTarget | null = null; private rtB: THREE.WebGLArrayRenderTarget | null = null;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private tmp: THREE.WebGLRenderTarget | null = null; private dirty = false; private aniso: number;
  constructor(readonly r: THREE.WebGLRenderer, quality: string) {
    this.size = quality === 'ultra' ? 1024 : 512;
    this.aniso = isSoft(r) ? 1 : Math.min(8, r.capabilities.getMaxAnisotropy());
    this.grow(16);
  }
  /** Array index of a layer; paints it on first use. */
  layer(name: LayerName): number {
    const i = this.names.indexOf(name); if (i >= 0) return i;
    if (this.names.length >= this.cap) this.grow(this.cap + 6);
    this.names.push(name); this.paint(name, this.names.length - 1);
    return this.names.length - 1;
  }
  has(name: LayerName): boolean { return this.names.includes(name); }
  private make(): THREE.WebGLArrayRenderTarget {
    const t = new THREE.WebGLArrayRenderTarget(this.size, this.size, this.cap, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.aniso });
    return t;
  }
  private grow(cap: number): void {
    this.rtA?.dispose(); this.rtB?.dispose(); this.cap = cap; this.rtA = this.make(); this.rtB = this.make();
    this.uA.value = this.rtA.texture; this.uB.value = this.rtB.texture;
    this.names.forEach((n, i) => this.paint(n, i));
  }
  private paint(name: LayerName, slot: number): void {
    const L: LayerRecipe = LAYERS[name], r = this.r, S = this.size;
    this.tmp ??= new THREE.WebGLRenderTarget(S, S, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; in vec3 position; in vec2 uv; ' + VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const go = (m: THREE.RawShaderMaterial, rt: THREE.WebGLRenderTarget, layer = 0): void => { this.quad.material = m; r.setRenderTarget(rt, layer); r.render(this.quad, this.cam); m.dispose(); };
    const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false;
    const t = this.tmp.textures;
    go(mk(paint(L.glsl), {}), this.tmp);
    go(mk(PACK_A, { t0: { value: t[0] } }), this.rtA!, slot);
    go(mk(PACK_B, { t0: { value: t[0] }, t1: { value: t[1] }, px: { value: 1 / S }, k: { value: (L.bump * S) / (2 * L.size) } }), this.rtB!, slot);
    r.setRenderTarget(old); r.autoClear = ac;
    if (!this.dirty) { this.dirty = true; void Promise.resolve().then(() => this.flush()); }
  }
  /** Build mip chains. Runs by itself in a microtask after painting; call it when you render synchronously right after building. */
  flush(): void {
    if (!this.dirty) return; this.dirty = false;
    const gl = this.r.getContext() as WebGL2RenderingContext;
    for (const rt of [this.rtA!, this.rtB!]) { const tex = (this.r.properties.get(rt.texture) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!tex) continue; this.r.state.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); this.r.state.unbindTexture(); }
    this.tmp?.dispose(); this.tmp = null;
  }
  /** Forget everything (between levels) to bound memory. */
  reset(): void { this.names.length = 0; this.grow(16); }
}
const banks = new WeakMap<THREE.WebGLRenderer, LandBank>();
export function landBank(engine: Engine): LandBank { let b = banks.get(engine.renderer); if (!b) banks.set(engine.renderer, b = new LandBank(engine.renderer, engine.quality.name)); return b; }

/** small tileable RGBA noise (r,g = smooth value noise at 8/16 cells, b = 32, a = white) for macro variation, wind and wobble */
let noise: THREE.DataTexture | null = null;
export function noiseTex(): THREE.DataTexture {
  if (noise) return noise;
  const S = 256, d = new Uint8Array(S * S * 4);
  const h = (x: number, y: number, s: number): number => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (u: number, v: number, n: number, s: number): number => { const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), X = (xi + 1) % n, Y = (yi + 1) % n; return (h(xi % n, yi % n, s) * (1 - a) + h(X, yi % n, s) * a) * (1 - b) + (h(xi % n, Y, s) * (1 - a) + h(X, Y, s) * a) * b; };
  const f = (u: number, v: number, n: number, s: number): number => (vn(u, v, n, s) * 0.5 + vn(u, v, n * 2, s + 1) * 0.27 + vn(u, v, n * 4, s + 2) * 0.15 + vn(u, v, n * 8, s + 3) * 0.08);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, u = x / S, v = y / S; const st = (q: number): number => Math.max(0, Math.min(255, ((q - 0.5) * 1.7 + 0.5) * 255)); d[i] = st(f(u, v, 6, 1)); d[i + 1] = st(f(u, v, 11, 9)); d[i + 2] = st(f(u, v, 24, 17)); d[i + 3] = h(x, y, 77) * 255; }
  noise = new THREE.DataTexture(d, S, S); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.magFilter = THREE.LinearFilter; noise.generateMipmaps = true; noise.needsUpdate = true;
  return noise;
}
export const uNoise: THREE.IUniform<THREE.Texture | null> = { get value() { return noiseTex(); }, set value(_v) { /* constant */ } };
