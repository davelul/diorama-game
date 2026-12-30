/** Fullscreen pass helper: one shared triangle, GLSL3 materials, no allocations per frame. */
import * as THREE from 'three';

const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(geo, undefined as unknown as THREE.Material);
mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.matrixWorldAutoUpdate = false;
const cam = new THREE.Camera(); cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;

const VERT = /* glsl */`out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export type Uniforms = Record<string, THREE.IUniform>;
export class Pass {
  readonly mat: THREE.ShaderMaterial;
  readonly u: Uniforms;
  constructor(name: string, frag: string, uniforms: Uniforms = {}, defines: Record<string, string | number> = {}, blending: THREE.Blending = THREE.NoBlending) {
    this.u = uniforms;
    this.mat = new THREE.ShaderMaterial({
      name, glslVersion: THREE.GLSL3, vertexShader: VERT, uniforms, defines: { ...defines }, depthTest: false, depthWrite: false, blending, transparent: blending !== THREE.NoBlending, toneMapped: false,
      fragmentShader: `precision highp float; precision highp int; precision highp sampler3D;\nin vec2 vUv;\nlayout(location = 0) out vec4 o;\n${frag}`,
    });
  }
  /** define helper: recompiles only when the value changes */
  def(k: string, v: string | number | undefined): void { const d = this.mat.defines!; if (d[k] === v) return; if (v === undefined) delete d[k]; else d[k] = v; this.mat.needsUpdate = true; }
  render(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null, face = 0, mip = 0): void { mesh.material = this.mat; r.setRenderTarget(target, face, mip); r.render(mesh, cam); }
  compile(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null): void { mesh.material = this.mat; r.setRenderTarget(target); r.compile(mesh, cam); }
  dispose(): void { this.mat.dispose(); }
}

export interface RTOpts { type?: THREE.TextureDataType; format?: THREE.PixelFormat; filter?: THREE.MagnificationTextureFilter; count?: number; samples?: number; depth?: boolean; name?: string }
export function makeRT(o: RTOpts = {}): THREE.WebGLRenderTarget {
  const f = o.filter ?? THREE.LinearFilter;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: o.type ?? THREE.HalfFloatType, format: o.format ?? THREE.RGBAFormat, colorSpace: o.type === THREE.UnsignedByteType ? THREE.NoColorSpace : THREE.LinearSRGBColorSpace, magFilter: f, minFilter: f, depthBuffer: !!o.depth, generateMipmaps: false, count: o.count ?? 1, samples: o.samples ?? 0 });
  rt.texture.name = o.name ?? 'rt'; return rt;
}
