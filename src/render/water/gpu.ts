/** Small GPGPU helpers for the fluids module: fullscreen passes, float targets with fallbacks, renderer state guard. */
import * as THREE from 'three';

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
const fsScene = new THREE.Scene(); fsScene.matrixAutoUpdate = false;
const fsMesh = new THREE.Mesh(tri); fsMesh.frustumCulled = false; fsMesh.matrixAutoUpdate = false; fsScene.add(fsMesh);
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export const VERT_FS = /* glsl */`
precision highp float; in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; in vec2 vUv;
`;

export type Uniforms = Record<string, THREE.IUniform>;

/** Raw GLSL3 fullscreen pass. */
export class Pass {
  readonly mat: THREE.RawShaderMaterial;
  constructor(name: string, frag: string, readonly u: Uniforms, defines?: Record<string, string | number>) {
    this.mat = new THREE.RawShaderMaterial({ name, glslVersion: THREE.GLSL3, vertexShader: VERT_FS, fragmentShader: HEAD + frag, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, defines: defines ?? {} });
  }
  render(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null): void { fsMesh.material = this.mat; r.setRenderTarget(target); r.render(fsScene, fsCam); }
  dispose(): void { this.mat.dispose(); }
}

/** Renders an arbitrary mesh (instanced splats, caustic grids) into a target. */
export class MeshPass {
  readonly scene = new THREE.Scene();
  constructor(readonly mesh: THREE.Object3D) { this.scene.matrixAutoUpdate = false; mesh.frustumCulled = false; this.scene.add(mesh); }
  render(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, clear?: THREE.Color, alpha = 0): void {
    r.setRenderTarget(target);
    if (clear) { r.getClearColor(tmpC); const a = r.getClearAlpha(); r.setClearColor(clear, alpha); r.clear(true, false, false); r.setClearColor(tmpC, a); }
    r.render(this.scene, fsCam);
  }
}
const tmpC = new THREE.Color();

/** Best renderable float type: full float if the driver can render to it, else half. */
export function simType(r: THREE.WebGLRenderer): THREE.TextureDataType { return r.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType; }

export function target(w: number, h: number, o: { type?: THREE.TextureDataType; linear?: boolean; repeat?: boolean; count?: number; mips?: boolean; format?: THREE.PixelFormat } = {}): THREE.WebGLRenderTarget {
  const wrap = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, f = o.linear === false ? THREE.NearestFilter : THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(w, h, {
    type: o.type ?? THREE.HalfFloatType, format: o.format ?? THREE.RGBAFormat, colorSpace: THREE.NoColorSpace, depthBuffer: false, stencilBuffer: false,
    wrapS: wrap, wrapT: wrap, magFilter: f, minFilter: o.mips ? THREE.LinearMipmapLinearFilter : f, generateMipmaps: !!o.mips, count: o.count ?? 1,
  });
}

/** Two targets that swap roles. `read` is always the latest result. */
export class PingPong {
  read: THREE.WebGLRenderTarget; write: THREE.WebGLRenderTarget;
  constructor(make: () => THREE.WebGLRenderTarget) { this.read = make(); this.write = make(); }
  swap(): void { const t = this.read; this.read = this.write; this.write = t; }
  dispose(): void { this.read.dispose(); this.write.dispose(); }
}

/** Run GPU work without leaking renderer state to the engine. */
export function guarded(r: THREE.WebGLRenderer, fn: () => void): void {
  const rt = r.getRenderTarget(), ac = r.autoClear, su = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate, xr = r.xr.enabled;
  r.autoClear = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.xr.enabled = false;
  try { fn(); } finally { r.setRenderTarget(rt); r.autoClear = ac; r.shadowMap.autoUpdate = su; r.shadowMap.needsUpdate = sn; r.xr.enabled = xr; }
}
