/**
 * Render engine. Pass order: shadows → opaque (HDR, MSAA) → copy → REFRACT layer → FX layer → post → screen.
 * This is the working baseline; the render agent owns and extends it. Public surface used elsewhere:
 *   scene, camera, renderer, quality, lights, atmosphere setters, update(dt), render(), resize(), focus.
 */
import * as THREE from 'three';
import type { AtmoKey } from '@/levels/types';
import { DEG, lerp, lerpAngle } from '@/core/math';
import { LAYER, U } from './shared';
import { LightPool } from './lights';
import { QUALITY, type Quality, type QualityName } from './quality';

const FS_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  readonly hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a45, 1);
  readonly lights: LightPool;
  /** what the camera looks at: DOF focus and light priority */
  readonly focus = new THREE.Vector3();
  /** radius of the diorama for shadow frustum fitting */
  sceneRadius = 44;
  dof = { enabled: true, aperture: 0.25, focusDistance: -1 /* -1 = distance to focus */ };
  time = 0; day = 0; night = 0;
  atmosphere: AtmoKey[] = [];
  atmo!: AtmoKey;
  private rtScene: THREE.WebGLRenderTarget;
  private rtOpaque: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** called right before rendering each frame (GPU sims: water etc.) */
  readonly preRender = new Set<(r: THREE.WebGLRenderer, dt: number) => void>();
  private lastDt = 0;

  constructor(readonly container: HTMLElement, public quality: Quality = QUALITY.high, opts: { preserve?: boolean } = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(this.renderer.domElement);
    this.camera.layers.enable(LAYER.REFRACT); this.camera.layers.enable(LAYER.FX);
    this.sun.castShadow = true; this.sun.layers.enableAll(); this.hemi.layers.enableAll();
    this.sun.shadow.mapSize.set(quality.shadow, quality.shadow);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.lights = new LightPool(this.scene, quality.pointLights);
    const o = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace } as const;
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: quality.msaa, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.rtOpaque = new THREE.WebGLRenderTarget(4, 4, { ...o, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    U.tOpaque.value = this.rtOpaque.texture; U.tOpaqueDepth.value = this.rtOpaque.depthTexture!;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: FS_VERT, depthTest: false, depthWrite: false,
      uniforms: { t: { value: null }, exposure: { value: 1 } },
      fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform float exposure;
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
        void main(){ vec3 c = aces(texture2D(t, vUv).rgb*exposure*0.7); gl_FragColor = vec4(pow(c, vec3(1.0/2.2)), 1.0); }`,
    }));
    this.quadScene.add(this.quad);
    this.setAtmosphere([DEFAULT_ATMO]);
    this.resize();
  }

  setQuality(q: QualityName): void { this.quality = QUALITY[q]; this.sun.shadow.mapSize.set(this.quality.shadow, this.quality.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null as any; this.resize(); }
  setAtmosphere(keys: AtmoKey[]): void { this.atmosphere = keys; this.setDay(this.day); }

  /** Interpolate the atmosphere at day 0..1 and apply it to lights, sky and post. */
  setDay(day: number): void {
    this.day = day;
    const k = this.atmosphere; let i = 0;
    while (i < k.length - 2 && k[i + 1].t <= day) i++;
    const a = k[i], b = k[Math.min(i + 1, k.length - 1)];
    const f = b.t > a.t ? Math.min(1, Math.max(0, (day - a.t) / (b.t - a.t))) : 0;
    const m = this.atmo = mixAtmo(a, b, f);
    this.night = m.night;
    const az = m.sunAz * DEG, el = m.sunEl * DEG;
    U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    U.uSunColor.value.set(m.sunColor).multiplyScalar(m.sunI);
    U.uDay.value = day; U.uNight.value = m.night; U.uCloud.value = m.clouds ?? 0;
    U.uSkyTop.value.set(m.skyTop).multiplyScalar(m.skyI); U.uSkyMid.value.set(m.skyMid).multiplyScalar(m.skyI); U.uSkyLow.value.set(m.skyLow).multiplyScalar(m.skyI);
    this.sun.color.set(m.sunColor); this.sun.intensity = m.sunI;
    this.hemi.color.set(m.skyMid); this.hemi.groundColor.set(m.bounce); this.hemi.intensity = m.skyI;
    (this.scene.background as THREE.Color | null) ??= new THREE.Color();
    (this.scene.background as THREE.Color).set(m.back.low);
  }

  resize(): void {
    const w = Math.max(2, this.container.clientWidth), h = Math.max(2, this.container.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio);
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    const W = Math.floor(w * pr), H = Math.floor(h * pr);
    this.rtScene.setSize(W, H); this.rtOpaque.setSize(W, H);
    U.uResolution.value.set(W, H);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    this.time += dt; this.lastDt = dt; U.uTime.value = this.time;
    const s = this.sun, r = this.sceneRadius;
    s.position.copy(U.uSunDir.value).multiplyScalar(r * 2); s.target.position.set(0, 0, 0);
    const c = s.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = r * 0.5; c.far = r * 3.5; c.updateProjectionMatrix();
    this.lights.update(this.focus, this.time, this.night);
    U.uCamNearFar.value.set(this.camera.near, this.camera.far);
  }

  render(): void {
    const r = this.renderer, cam = this.camera;
    for (const f of this.preRender) f(r, this.lastDt);
    const mask = cam.layers.mask;
    r.autoClear = false;
    r.setRenderTarget(this.rtScene); r.clear();
    cam.layers.set(LAYER.OPAQUE); r.shadowMap.autoUpdate = true; r.render(this.scene, cam);
    // resolve + copy for refraction
    r.initRenderTarget(this.rtOpaque);
    r.copyTextureToTexture(this.rtScene.texture, this.rtOpaque.texture);
    r.copyTextureToTexture(this.rtScene.depthTexture!, this.rtOpaque.depthTexture!);
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rtScene);
    const bg = this.scene.background; this.scene.background = null;
    cam.layers.set(LAYER.REFRACT); r.render(this.scene, cam);
    cam.layers.set(LAYER.FX); r.render(this.scene, cam);
    this.scene.background = bg;
    cam.layers.mask = mask;
    this.quad.material.uniforms.t.value = this.rtScene.texture; this.quad.material.uniforms.exposure.value = this.atmo.exposure;
    r.setRenderTarget(null); r.render(this.quadScene, this.quadCam);
  }

  /** Remove level content between runs (keeps lights). */
  clearLevel(): void { this.lights.clear(); this.preRender.clear(); }
  dispose(): void { this.renderer.dispose(); this.renderer.domElement.remove(); }
}

const mc = (a: string, b: string, f: number): string => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString();
const N = (a: number | undefined, b: number | undefined, f: number, d: number): number => lerp(a ?? d, b ?? d, f);
export function mixAtmo(a: AtmoKey, b: AtmoKey, f: number): AtmoKey {
  if (f <= 0) return a; if (f >= 1) return b;
  return {
    t: lerp(a.t, b.t, f), sunAz: lerpAngle(a.sunAz * DEG, b.sunAz * DEG, f) / DEG, sunEl: lerp(a.sunEl, b.sunEl, f), sunColor: mc(a.sunColor, b.sunColor, f), sunI: lerp(a.sunI, b.sunI, f),
    skyTop: mc(a.skyTop, b.skyTop, f), skyMid: mc(a.skyMid, b.skyMid, f), skyLow: mc(a.skyLow, b.skyLow, f), skyI: lerp(a.skyI, b.skyI, f), bounce: mc(a.bounce, b.bounce, f),
    fog: { color: mc(a.fog.color, b.fog.color, f), density: lerp(a.fog.density, b.fog.density, f), y: lerp(a.fog.y, b.fog.y, f), h: lerp(a.fog.h, b.fog.h, f), g: N(a.fog.g, b.fog.g, f, 0.6), rays: N(a.fog.rays, b.fog.rays, f, 1), noise: N(a.fog.noise, b.fog.noise, f, 0.5) },
    exposure: lerp(a.exposure, b.exposure, f),
    grade: { sat: N(a.grade?.sat, b.grade?.sat, f, 1), contrast: N(a.grade?.contrast, b.grade?.contrast, f, 1), tint: mc(a.grade?.tint ?? '#ffffff', b.grade?.tint ?? '#ffffff', f), lift: mc(a.grade?.lift ?? '#000000', b.grade?.lift ?? '#000000', f), vignette: N(a.grade?.vignette, b.grade?.vignette, f, 0.35), bloom: N(a.grade?.bloom, b.grade?.bloom, f, 1) },
    night: lerp(a.night, b.night, f), clouds: N(a.clouds, b.clouds, f, 0), back: { top: mc(a.back.top, b.back.top, f), low: mc(a.back.low, b.back.low, f) },
  };
}
export const DEFAULT_ATMO: AtmoKey = {
  t: 0, sunAz: 40, sunEl: 48, sunColor: '#fff0d8', sunI: 3.4, skyTop: '#5a93d6', skyMid: '#b9d4ea', skyLow: '#e9e2d2', skyI: 1.1, bounce: '#7a6a50',
  fog: { color: '#dfe8ee', density: 0.006, y: 0, h: 6, g: 0.6, rays: 1, noise: 0.5 }, exposure: 1, night: 0, clouds: 0.2, back: { top: '#2a2420', low: '#4b3c30' },
};
