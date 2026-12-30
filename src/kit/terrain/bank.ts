/** GPU-painted texture array shared by every land material (terrain, strata, rocks, bark). Layers are rendered the first time somebody asks for them. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { layerRecipe, NOISE_GLSL, type LayerName, type LayerRecipe } from './layers';

const VS = /* glsl */`out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const paint = (body: string): string => /* glsl */`precision highp float; precision highp int; in vec2 vUv; uniform float uPx; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${NOISE_GLSL}
void layer(vec2 uv, inout vec3 c, inout float h, inout float r, inout float ao){ ${body} }
void main(){ o0 = o1 = vec4(0.0); for (int i = 0; i < 4; i++){ vec2 o = vec2(float(i) - 1.5, i == 0 ? 0.5 : i == 1 ? -1.5 : i == 2 ? 1.5 : -0.5)*0.25; vec3 c = vec3(0.5); float h = 0.5, r = 0.9, ao = 1.0; layer(fract(vUv + o*uPx), c, h, r, ao); o0 += vec4(max(c, 0.0), clamp(h, 0.0, 1.0))*0.25; o1 += vec4(clamp(r, 0.04, 1.0), ao, 0.0, 1.0)*0.25; } }`;
const PACK_A = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t0; void main(){ vec4 a = texture(t0, vUv); float l = max(a.r, max(a.g, a.b)); /* the sun lifts every colour by a sixth: the recipes are written as seen, the paint lies that much lower */ a.rgb *= mix(0.76, 0.86, smoothstep(0.65, 0.95, l)); o = vec4(sqrt(clamp(a.rgb, 0.0, 1.0)), a.a); }`;
const PACK_B = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t0, t1; uniform float px, k;
void main(){ float l = texture(t0, vUv-vec2(px,0)).a, r = texture(t0, vUv+vec2(px,0)).a, d = texture(t0, vUv-vec2(0,px)).a, u = texture(t0, vUv+vec2(0,px)).a, h = texture(t0, vUv).a;
  vec3 n = normalize(vec3((l-r)*k, (d-u)*k, 1.0)); float s = 0.0; for (int i = 0; i < 12; i++){ float a = float(i)*2.39996; float q = (1.5+float(i)*0.9)*px*(1.0/(px*512.0)); s += max(0.0, texture(t0, vUv+vec2(cos(a), sin(a))*q).a - h); }
  vec2 m = texture(t1, vUv).xy; o = vec4(n.xy*0.5+0.5, m.x, m.y*clamp(1.0-s*0.03, 0.7, 1.0)); }`;

const isSoft = (r: THREE.WebGLRenderer): boolean => { try { const gl = r.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return !!e && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL))); } catch { return false; } };

export class LandBank {
  /** the two arrays; the uniform objects stay, the textures inside them are replaced when the bank grows */
  readonly uA: THREE.IUniform<THREE.Texture | null> = { value: null }; readonly uB: THREE.IUniform<THREE.Texture | null> = { value: null };
  private names: LayerName[] = []; private done = 0; private cap = 0; private pending = false;
  private rtA: THREE.WebGLArrayRenderTarget | null = null; private rtB: THREE.WebGLArrayRenderTarget | null = null;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private aniso: number;
  /** pixels per tile: colour, and the little relief that is left (normals, roughness, crevices) */
  readonly size: number; readonly small: number;
  constructor(readonly r: THREE.WebGLRenderer, quality: string) {
    this.size = { low: 256, medium: 512, high: 512, ultra: 1024 }[quality] ?? 512; this.small = quality === 'ultra' ? 256 : 128;
    this.aniso = isSoft(r) ? 1 : Math.min(8, r.capabilities.getMaxAnisotropy()); this.quad.frustumCulled = false; this.room(4);
  }
  /** Array index of a layer. It is painted before the next frame. */
  layer(name: LayerName): number {
    let i = this.names.indexOf(name); if (i >= 0) return i; i = this.names.push(name) - 1;
    if (!this.pending) { this.pending = true; void Promise.resolve().then(() => this.flush()); } return i;
  }
  has(name: LayerName): boolean { return this.names.includes(name); }
  /** exactly as many layers as are used, in steps of four */
  private room(n: number): void {
    n = Math.ceil(n / 4) * 4; if (n <= this.cap) return; this.rtA?.dispose(); this.rtB?.dispose(); this.cap = n; this.done = 0;
    const make = (S: number): THREE.WebGLArrayRenderTarget => new THREE.WebGLArrayRenderTarget(S, S, n, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.aniso });
    this.rtA = make(this.size); this.rtB = make(this.small); this.uA.value = this.rtA.texture; this.uB.value = this.rtB.texture;
  }
  /** Paint what is missing and build the mip chains. Runs by itself in a microtask; call it when you render synchronously right after building. */
  flush(): void {
    this.pending = false; if (this.done >= this.names.length) return; this.room(this.names.length);
    const r = this.r, S = this.size, tmp = new THREE.WebGLRenderTarget(S, S, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), t = tmp.textures;
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; in vec3 position; in vec2 uv; ' + VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const go = (m: THREE.RawShaderMaterial, rt: THREE.WebGLRenderTarget, layer = 0): void => { this.quad.material = m; r.setRenderTarget(rt, layer); r.render(this.quad, this.cam); };
    const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; const pa = mk(PACK_A, { t0: { value: t[0] } }), pb = mk(PACK_B, { t0: { value: t[0] }, t1: { value: t[1] }, px: { value: 1 / this.small }, k: { value: 0 } });
    for (; this.done < this.names.length; this.done++) { const L: LayerRecipe = layerRecipe(this.names[this.done]), m = mk(paint(L.glsl), { uPx: { value: 1 / S } }); go(m, tmp); m.dispose(); go(pa, this.rtA!, this.done); pb.uniforms.k.value = (L.bump * this.small) / (2 * L.size); go(pb, this.rtB!, this.done); }
    r.setRenderTarget(old); r.autoClear = ac; pa.dispose(); pb.dispose(); tmp.dispose();
    const gl = r.getContext() as WebGL2RenderingContext;
    for (const rt of [this.rtA!, this.rtB!]) { const tex = (r.properties.get(rt.texture) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!tex) continue; r.state.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture(); }
  }
  /** the card has forgotten everything (lost context) */
  repaint(): void { this.done = 0; this.flush(); }
  /** Forget everything (between levels) to bound memory. */
  reset(): void { this.names.length = 0; this.done = this.cap = 0; this.room(4); }
}
const banks = new WeakMap<THREE.WebGLRenderer, LandBank>();
export function landBank(engine: Engine): LandBank { let b = banks.get(engine.renderer); if (!b) { banks.set(engine.renderer, b = new LandBank(engine.renderer, engine.quality.name)); const again = b; engine.onRestore.add(() => again.repaint()); } return b; }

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
