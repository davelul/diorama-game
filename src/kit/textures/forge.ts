/**
 * TextureForge — GPU-baked, tileable PBR texture sets in two texture arrays shared by the whole game.
 *   tKitA[layer] = albedo.rgb (gamma 2, neutral, multiply by tint) + integrity (where coats wear off first)
 *   tKitB[layer] = height slope xy (÷ range) + roughness + cavity-enhanced height
 * One pair of samplers serves every surface, so any mix of surfaces can share one material and one draw call.
 * Layers are baked lazily: `forge.need(name)` marks a layer, `forge.flush(renderer)` bakes what is missing (materials call it for you).
 */
import * as THREE from 'three';
import { NOISE_GLSL } from './noise';
import { TEX, type TexDef } from './defs';

const VERT = /* glsl */`out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const rtOpts = { depthBuffer: false, stencilBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter } as const;

export class TextureForge {
  /** shared uniforms; reference by identity */
  readonly uniforms = { tKitA: { value: null as THREE.Texture | null }, tKitB: { value: null as THREE.Texture | null } };
  private defs = new Map<string, TexDef>(Object.entries(TEX));
  private index = new Map<string, number>();
  private wanted = new Set<string>();
  private baked = new Set<string>();
  private a?: THREE.WebGLArrayRenderTarget; private b?: THREE.WebGLArrayRenderTarget;
  private busy = false; private capacity = 0;
  /** texels per tile; 0 = automatic (512, or 256 on software renderers). Set before the first bake. */
  size = 0;

  constructor() { for (const k of this.defs.keys()) this.index.set(k, this.index.size); }

  /** Add your own recipe (see defs.ts for the contract). Do it at module load, before anything is rendered. */
  define(name: string, def: TexDef): void { if (!this.index.has(name)) this.index.set(name, this.index.size); this.defs.set(name, def); this.baked.delete(name); }
  has(name: string): boolean { return this.defs.has(name); }
  def(name: string): TexDef { const d = this.defs.get(name); if (!d) throw new Error(`kit: no texture "${name}"`); return d; }
  /** layer index for shaders; also requests the bake */
  layer(name: string): number { this.def(name); this.need(name); return this.index.get(name)!; }
  need(...names: string[]): void { for (const n of names) if (!this.baked.has(n)) this.wanted.add(n); }
  get pending(): boolean { return this.wanted.size > 0; }

  /** Bake every requested layer that is missing. Cheap no-op when there is nothing to do. */
  flush(r: THREE.WebGLRenderer): void {
    if (this.busy || !this.wanted.size) return;
    this.busy = true;
    const rt0 = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), ac = r.autoClear, sh = r.shadowMap.autoUpdate, xr = r.xr.enabled;
    r.autoClear = false; r.shadowMap.autoUpdate = false; r.xr.enabled = false;
    if (!this.size) {
      const gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); const nm = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
      const q = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('texres')) : 0;
      this.size = q || (/swiftshader|llvmpipe|software/i.test(nm) ? 256 : 512);
    }
    if (!this.a || this.index.size > this.capacity) {
      this.capacity = this.index.size; for (const n of this.baked) this.wanted.add(n); this.baked.clear();
      this.a?.dispose(); this.b?.dispose();
      const mk = (): THREE.WebGLArrayRenderTarget => { const t = new THREE.WebGLArrayRenderTarget(this.size, this.size, this.capacity, { ...rtOpts, generateMipmaps: true }); t.texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); t.texture.mipmapsAutoUpdate = false; r.initRenderTarget(t); return t; };
      this.a = mk(); this.b = mk(); this.uniforms.tKitA.value = this.a.texture; this.uniforms.tKitB.value = this.b.texture;
    }
    const SS = 2, n = this.size * SS;
    const tmp = new THREE.WebGLRenderTarget(n, n, { ...rtOpts, type: THREE.HalfFloatType, count: 2, generateMipmaps: true });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); const cam = new THREE.Camera();
    const resolve = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VERT,
      uniforms: { t0: { value: tmp.textures[0] }, t1: { value: tmp.textures[1] }, px: { value: 1 / this.size }, tile: { value: new THREE.Vector2() }, amp: { value: 0 }, range: { value: 1 }, cav: { value: 0.7 }, which: { value: 0 }, isRaw: { value: 0 } },
      fragmentShader: /* glsl */`precision highp float; in vec2 vUv; layout(location=0) out vec4 o; uniform sampler2D t0, t1; uniform float px, amp, range, cav; uniform vec2 tile; uniform int which, isRaw;
        float H(vec2 u){ return texture(t0, u).x; }
        void main(){ vec4 s = texture(t0, vUv); vec3 c = texture(t1, vUv).rgb;
          float cv = clamp((s.x - textureLod(t0, vUv, 4.0).x)*1.3 + (s.x - textureLod(t0, vUv, 6.0).x)*0.8, -0.5, 0.5);
          if (which == 0){ if (isRaw == 1){ o = vec4(c, s.z); return; } c *= 1.0 + cav*min(cv, 0.0)*0.9; o = vec4(sqrt(clamp(c/1.3, 0.0, 1.0)), s.z); return; }
          float e = px*0.75; vec2 d = vec2(0.0);
          d.x = (H(vUv + vec2(e, 0)) - H(vUv - vec2(e, 0)))*2.0 + H(vUv + vec2(e, e)) - H(vUv + vec2(-e, e)) + H(vUv + vec2(e, -e)) - H(vUv - vec2(e, e));
          d.y = (H(vUv + vec2(0, e)) - H(vUv - vec2(0, e)))*2.0 + H(vUv + vec2(e, e)) - H(vUv + vec2(e, -e)) + H(vUv + vec2(-e, e)) - H(vUv - vec2(e, e));
          vec2 sl = d*amp/(8.0*e*tile); float L = length(sl); sl *= min(1.0, range*0.98/max(L, 1e-5));
          o = vec4(sl/range*0.5 + 0.5, clamp(s.y, 0.0, 1.0), clamp(0.5 + cv*0.7 + (s.x - 0.5)*0.35, 0.0, 1.0)); }`,
    });
    const todo = [...this.wanted]; const mats: THREE.Material[] = [resolve];
    const make = (name: string): THREE.ShaderMaterial => {
      const d = this.def(name); const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VERT, name: 'forge:' + name,
        fragmentShader: `precision highp float; precision highp int; in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;\n${NOISE_GLSL}\nstruct S { float h; vec3 c; float r; float m; };\n${d.pars ?? ''}\nvoid surf(vec2 u, inout S s){\n${d.glsl}\n}\nvoid main(){ S s = S(0.5, vec3(0.8), 0.8, 1.0); surf(vUv, s); o0 = vec4(s.h, s.r, clamp(s.m, 0.0, 1.0), 1.0); o1 = vec4(max(s.c, 0.0), 1.0); }` });
      mats.push(m); return m;
    };
    for (const name of todo) {
      const d = this.def(name), i = this.index.get(name)!;
      quad.material = make(name) as unknown as THREE.MeshBasicMaterial; r.setRenderTarget(tmp); r.render(sc, cam);
      const u = resolve.uniforms; u.tile.value.set(...d.tile); u.amp.value = d.amp; u.range.value = d.range ?? 1; u.cav.value = d.cavity ?? 0.7; u.isRaw.value = d.raw ? 1 : 0;
      quad.material = resolve as unknown as THREE.MeshBasicMaterial;
      u.which.value = 0; r.setRenderTarget(this.a, i); r.render(sc, cam);
      u.which.value = 1; r.setRenderTarget(this.b!, i); r.render(sc, cam);
      this.baked.add(name); this.wanted.delete(name);
    }
    // one mip rebuild for everything
    for (const t of [this.a, this.b!]) { const gl = r.getContext() as WebGL2RenderingContext; const tex = (r.properties.get(t.texture) as { __webglTexture: WebGLTexture }).__webglTexture; r.state.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture(); }
    tmp.dispose(); quad.geometry.dispose(); for (const m of mats) m.dispose();
    r.setRenderTarget(rt0, face, mip); r.autoClear = ac; r.shadowMap.autoUpdate = sh; r.xr.enabled = xr;
    this.busy = false;
  }
}

/** The one shared forge. */
export const forge = new TextureForge();
