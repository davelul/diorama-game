/**
 * Render engine. One frame:
 *   GPU sims (preRender) → sky IBL (only when the air changed) → sun shadow map (what stands still is kept, see shadows.ts) + low-res copy → OPAQUE (HDR, MSAA) → resolve/copy → depth-derived normals
 *   → AO + colour bleeding (used by materials next frame, reprojected) → REFRACT + FX → volumetrics → composite → bokeh → bloom → develop (film, grade) → AA, sharpen, grain → screen
 * Public surface: scene, camera, renderer, quality, sun, lights, focus, sceneRadius, dof, day/night/atmo/air, setAtmosphere/setDay/setQuality, update, render, resize,
 *   warmup, stats, autoScale, rain, setContent, backdrop, debug, clearLevel, dispose.
 */
import { setDetail } from '@/core/detail';
import * as THREE from 'three';
import type { AtmoKey } from '@/levels/types';
import { DEG, clamp, damp, lerp, lerpAngle } from '@/core/math';
import { LAYER, U } from './shared';
import { LightPool } from './lights';
import { QUALITY, type Quality, type QualityName } from './quality';
import { Atmosphere, type AirState } from './atmo';
import { SkyEnv } from './sky';
import { SunShadow } from './shadows';
import { Backdrop } from './backdrop';
import { SURFACE, refreshMaterials } from './surface';
import './patch'; // installs the surface core on plain Standard/Physical materials
import { makeBlueNoise, makeNoise2D, makeNoise3D } from './noise';
import { Pass, makeRT, type Uniforms } from './fsq';
import { GTAO } from './post/gtao';
import { Fog } from './post/fog';
import { Bloom } from './post/bloom';
import { Dof } from './post/dof';
import { makeComposite, makeDevelop, makeOutput } from './post/final';

/** Screen exposure at AtmoKey.exposure = 1. */
const EXPOSURE = 1.62;
export type DebugView = '' | 'ao' | 'gi' | 'fog' | 'shadow' | 'depth' | 'normal' | 'nofx' | 'bloom' | 'coc' | 'raw';

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  /** kept for compatibility; the sky's image-based light replaced it, so it is not in the scene */
  readonly hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a45, 0);
  readonly lights: LightPool;
  /** what the camera looks at: DOF focus and light priority */
  readonly focus = new THREE.Vector3();
  /** radius of the diorama: camera/shadow sanity bound */
  sceneRadius = 44;
  /** aperture 0.25 = gentle miniature look with a wide sharp band, 1 = macro photograph. focusDistance -1 = depth of `focus`. band = depth of the sharp zone behind the focus in units, about two thirds of that in front (default: from aperture; at ≤ 0.32 the whole playfield stays crisp) */
  dof: { enabled: boolean; aperture: number; focusDistance: number; band?: number } = { enabled: true, aperture: 0.25, focusDistance: -1 };
  time = 0; day = 0; night = 0;
  atmosphere: AtmoKey[] = [];
  atmo!: AtmoKey;
  /** interpolated atmosphere with parsed linear colours */
  air!: AirState;
  /** rainfall 0..1 for ripples; null = derive from U.uWetness */
  rain: number | null = null;
  /** partial chromatic adaptation 0..1: under a low warm sun the picture is balanced part of the way back, shade goes to the sky's blue and haze stops dyeing everything. Fades out with night and a high sun. 0 = raw light */
  adapt = 1;
  private readonly wb = new THREE.Color(1, 1, 1); private low = 0;
  /** dynamic resolution: keeps the frame under `targetMs` by scaling the internal resolution 0.6–1 */
  autoScale = false; targetMs = 1000 / 60;
  /** smoothed timings; gpuMs is -1 where timer queries are unavailable */
  readonly stats = { fps: 60, frameMs: 16.7, cpuMs: 0, gpuMs: -1, scale: 1, calls: 0, tris: 0, programs: 0, /** shaders made since warmup; anything but 0 is a hitch somebody felt */ late: 0 };
  debug: DebugView = '';
  readonly sky: SkyEnv; readonly shadow: SunShadow; readonly backdrop: Backdrop;
  /** called right before rendering each frame (GPU sims: water etc.) */
  readonly preRender = new Set<(r: THREE.WebGLRenderer, dt: number) => void>();
  /** called when the WebGL context comes back and GPU-side state must be rebuilt */
  readonly onRestore = new Set<() => void>();
  /** world box of the diorama incl. plinth, found automatically after setAtmosphere (or give it with setContent) */
  readonly content = new THREE.Box3(new THREE.Vector3(-30, -6, -26), new THREE.Vector3(30, 14, 26));
  private atmos: Atmosphere; private keyDay = -1;
  private rtScene!: THREE.WebGLRenderTarget; private rtOpaque!: THREE.WebGLRenderTarget; private rtComp = makeRT({ name: 'composite' }); private rtLdr = makeRT({ type: THREE.UnsignedByteType, name: 'ldr' });
  private shared: Uniforms;
  private gtao: GTAO; private fog: Fog; private bloom = new Bloom(); private bokeh: Dof; private composite: Pass; private develop: Pass; private output: Pass; private dbg: Pass | null = null;
  private lastDt = 0; private frame = 0; private lost = false; private zero = false; private aoValid = false; private fitIn = 1; private nChildren = 0; private contentRoot: THREE.Object3D | null = null;
  private lastPos = new THREE.Vector3(1e9, 0, 0); private lastDir = new THREE.Vector3(); private focusZ = -1; private vp = new THREE.Matrix4(); private v = new THREE.Vector3();
  private scale = 1; private slow = 0; private fast = 0; private hold = 0; private lastT = 0; private raise = 3; private stalled = false; private shadowDirty = true; private holding = 0; /** newest program at the end of warmup, -1 = not watching */ private born = -1;
  private warming: Promise<void> = Promise.resolve(); /** what the last warmup was given: a new quality level or a restored context needs the same again */ private again: WarmOptions | null = null;
  private tq: { ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }; free: WebGLQuery[]; busy: WebGLQuery[] } | null = null;

  constructor(readonly container: HTMLElement, public quality: Quality = QUALITY.high, opts: { preserve?: boolean } = {}) {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = false; r.setClearColor(0x000000, 1);
    // glass and water first, then particles, whatever their distance
    r.setTransparentSort((a: any, b: any) => (a.object.layers.mask & (1 << LAYER.FX) ? 1 : 0) - (b.object.layers.mask & (1 << LAYER.FX) ? 1 : 0) || a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id);
    container.appendChild(r.domElement);
    const cv = r.domElement; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.sky.dirty = true; this.shadowDirty = true; this.aoValid = false; this.tq = null; this.initTimer(); for (const f of this.onRestore) f(); if (this.again) { this.born = -1; void this.warmup({ ...this.again, limit: 8000 }); } });
    this.camera.layers.enable(LAYER.REFRACT); this.camera.layers.enable(LAYER.FX);
    this.sun.castShadow = true; this.scene.add(this.sun, this.sun.target);
    this.lights = new LightPool(this.scene, quality.pointLights);
    const n2 = makeNoise2D(); n2.anisotropy = 2; U.tNoise.value = n2; const blue = makeBlueNoise();
    this.shared = { uProj: { value: new THREE.Vector4(1, 1, 1, 400) }, uZRef: { value: 0 }, uInvView: { value: this.camera.matrixWorld }, uCamPos: U.uCamPos, uSunDir: U.uSunDir, uDof: { value: new THREE.Vector4(40, 0, 1, 0) } };
    this.sky = new SkyEnv(); this.scene.environment = this.sky.texture as unknown as THREE.Texture;
    this.shadow = new SunShadow(this.sun); this.backdrop = new Backdrop(this.sky); this.scene.add(this.backdrop.group);
    this.gtao = new GTAO(this.shared); this.fog = new Fog(this.shared, this.gtao.geo.texture, makeNoise3D(), blue, this.shadow.tall.texture); this.bokeh = new Dof(this.shared);
    this.composite = makeComposite(this.shared, this.fog.u); this.develop = makeDevelop(this.shared, this.fog.u); this.output = makeOutput(blue);
    this.atmos = new Atmosphere([DEFAULT_ATMO]); this.air = this.atmos.air;
    this.applyQuality(); this.setAtmosphere([DEFAULT_ATMO]); this.initTimer(); this.resize();
    if (typeof location !== 'undefined') this.debug = (new URLSearchParams(location.search).get('dbg') ?? '') as DebugView;
  }

  private initTimer(): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext; const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (ext && !/SwiftShader/i.test(String(gl.getParameter(gl.RENDERER)))) this.tq = { ext, free: [], busy: [] };
  }
  /** Switch preset live. All shaders are made anew: during play the picture stands still meanwhile, the game goes on. */
  setQuality(q: QualityName): void { const live = this.born >= 0; this.born = -1; this.quality = QUALITY[q]; this.applyQuality(); this.lights.setCount(this.quality.pointLights); refreshMaterials(this.scene); this.resize(); if (live && this.again) void this.warmup({ ...this.again, limit: 8000 }); }
  private applyQuality(): void {
    const q = this.quality; setDetail(q.name);
    Object.assign(SURFACE, { ao: q.ao, ssr: q.ssr, taps: q.shadowTaps, search: Math.max(1, q.shadowSearch), pcss: q.shadowSearch > 0 });
    this.shadow.setSize(Math.min(q.shadow, this.renderer.capabilities.maxTextureSize)); this.shadow.shares = q.shadowShares; this.shadow.sway = q.shadowSway; this.shadow.reset(); this.shadowDirty = true;
    this.gtao.configure(...q.aoTaps); this.shadow.shafts = !!q.volumetrics; if (q.volumetrics) this.fog.configure(q.fogSteps, q.fogDiv); if (q.dof) this.bokeh.configure(q.dofTaps);
    this.composite.def('VOLUMETRIC', q.volumetrics ? 1 : undefined); this.develop.def('FOG_ANALYTIC', q.volumetrics ? undefined : 1); this.develop.def('BLOOM', q.bloom ? 1 : undefined); this.develop.def('CA', q.name === 'low' ? undefined : 1);
    this.rtScene?.dispose(); this.rtOpaque?.dispose();
    const o = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace } as const;
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: Math.min(q.msaa, this.renderer.capabilities.maxSamples), depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.rtOpaque = new THREE.WebGLRenderTarget(4, 4, { ...o, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.rtOpaque.texture.generateMipmaps = q.ssr; this.rtOpaque.texture.minFilter = q.ssr ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; // rough reflections and refractions read a blurrier mip
    U.tOpaque.value = this.rtOpaque.texture; U.tOpaqueDepth.value = this.rtOpaque.depthTexture!; this.aoValid = false;
  }
  setAtmosphere(keys: AtmoKey[]): void { this.atmosphere = keys; this.atmos.set(keys); this.keyDay = -1; this.sky.dirty = true; this.fitIn = 1; this.focusZ = -1; this.setDay(this.day); }

  /** Interpolate the atmosphere at day 0..1 and apply it to lights, sky and post. */
  setDay(day: number): void {
    this.day = day; const a = this.air = this.atmos.at(day); this.night = a.night;
    if (Math.abs(day - this.keyDay) > 0.002 || this.keyDay < 0) {
      this.keyDay = day; const k = this.atmosphere; let i = 0; while (i < k.length - 2 && k[i + 1].t <= day) i++; const p = k[i], q = k[Math.min(i + 1, k.length - 1)];
      this.atmo = mixAtmo(p, q, q.t > p.t ? clamp((day - p.t) / (q.t - p.t), 0, 1) : 0);
    }
    U.uSunDir.value.copy(a.sunDir); U.uSunColor.value.copy(a.sunColor).multiplyScalar(a.sunI);
    U.uDay.value = day; U.uNight.value = a.night; U.uCloud.value = a.clouds; U.uSunSoft.value = 0.042 + 0.05 * a.clouds + 0.03 * a.night;
    U.uSkyTop.value.copy(a.skyTop).multiplyScalar(a.skyI); U.uSkyMid.value.copy(a.skyMid).multiplyScalar(a.skyI); U.uSkyLow.value.copy(a.skyLow).multiplyScalar(a.skyI);
    this.sun.color.copy(a.sunColor); this.sun.intensity = a.sunI;
    // white balance: what a grey card half in sun, half in sky light would measure, corrected about halfway and only when it is warm
    const day01 = 1 - sstep(0.25, 0.8, a.night), S = a.sunColor, M = a.skyMid, i = a.sunI * 0.6, j = a.skyI * 1.05, r = S.r * i + M.r * j, g = S.g * i + M.g * j, b = S.b * i + M.b * j;
    const k = 0.45 * this.adapt * day01 * clamp((r / Math.max(b, 1e-4) - 1.05) / 0.6, 0, 1), wr = Math.max(r, 1e-4) ** -k, wg = Math.max(g, 1e-4) ** -k, wb = Math.max(b, 1e-4) ** -k, n = 1 / (wr * 0.2126 + wg * 0.7152 + wb * 0.0722);
    this.wb.setRGB(wr * n, wg * n, wb * n); this.low = this.adapt * day01 * (1 - sstep(0.35, 0.75, a.sunDir.y));
  }

  /** Tell the engine what the diorama is (plinth included). Optional: otherwise everything opaque in the scene at load time is measured. */
  setContent(root: THREE.Object3D | null): void { this.contentRoot = root; this.fitIn = 1; }
  private fitContent(): void {
    const b = new THREE.Box3(), t = new THREE.Box3(), lim = Math.max(6, this.sceneRadius * 1.5); (this.contentRoot ?? this.scene).updateMatrixWorld();
    (this.contentRoot ?? this.scene).traverseVisible((o) => {
      const m = o as THREE.InstancedMesh; if (!m.isMesh || !(o.layers.mask & 1) || o.userData.noFit) return;
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.backdrop || p.userData.noFit) return;
      if (m.isInstancedMesh) { m.computeBoundingBox(); t.copy(m.boundingBox!); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); t.copy(m.geometry.boundingBox!); }
      t.applyMatrix4(o.matrixWorld); if (t.isEmpty() || !Number.isFinite(t.min.x) || Math.max(-t.min.x, t.max.x, -t.min.z, t.max.z) > lim || t.min.y < -60) return; b.union(t);
    });
    if (b.isEmpty()) return;
    this.content.copy(b); this.shadowDirty = true;
    const hx = Math.max(-b.min.x, b.max.x), hz = Math.max(-b.min.z, b.max.z), round = Math.abs(hx - hz) < 0.08 * hx && this.sceneRadius < 1.25 * hx, corner = round ? hx : Math.min(2.5, hx * 0.12);
    this.backdrop.setFootprint(hx, hz, corner, b.min.y - 0.02, -b.min.y > 1 ? -b.min.y : (b.max.y - b.min.y) * 0.5, Math.max(2, b.max.y));
    this.fog.u.uBoxMin.value.set(-hx, Math.max(b.min.y, -5), -hz); this.fog.u.uBoxMax.value.set(hx, Math.max(b.max.y + 3, 14), hz); this.fog.u.uFoot.value.set(hx - 0.6, hz - 0.6, corner, 0);
  }

  resize(): void {
    const cw = this.container.clientWidth, ch = this.container.clientHeight; this.zero = cw < 2 || ch < 2;
    const w = Math.max(2, cw), h = Math.max(2, ch), pr = Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio);
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    const W = Math.max(2, Math.floor(w * pr * this.scale)), H = Math.max(2, Math.floor(h * pr * this.scale)), q = this.quality;
    this.rtScene.setSize(W, H); this.rtOpaque.setSize(W, H); this.rtComp.setSize(W, H); this.rtLdr.setSize(W, H);
    this.gtao.setSize(W, H); if (q.volumetrics) this.fog.setSize(W, H); this.bloom.setSize(W, H); if (q.dof) this.bokeh.setSize(W, H);
    U.uResolution.value.set(W, H); this.develop.u.uAspect.value = w / h; this.stats.scale = this.scale; this.aoValid = false;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    this.time += dt; this.lastDt = dt; U.uTime.value = this.time;
    // compile-time features of the surface shader follow the level: turned on once, when first needed
    const wet = SURFACE.wet || U.uWetness.value > 0.02, water = SURFACE.water || U.uWaterY.value > -999;
    if (wet !== SURFACE.wet || water !== SURFACE.water) { SURFACE.wet = wet; SURFACE.water = water; refreshMaterials(this.scene); }
    U.uRain.value = this.rain ?? clamp((U.uWetness.value - 0.6) / 0.3, 0, 1);
    this.lights.update(this.focus, this.time, this.night, dt);
  }

  private dynamicScale(now: number, cpu: number): void {
    const s = this.stats, dt = this.lastT ? now - this.lastT : 16.7; this.lastT = now; const hitch = dt > 250 && !this.stalled; this.stalled = dt > 250; if (hitch) return;   // one long frame is a hitch, two are a slow machine
    s.frameMs += (dt - s.frameMs) * 0.06; s.fps = 1000 / s.frameMs; s.cpuMs += (cpu - s.cpuMs) * 0.06;
    if (!this.autoScale) { if (this.scale !== 1) { this.scale = 1; this.resize(); } return; }
    if ((this.hold -= dt) > 0) return;
    const T = this.targetMs, gpu = s.gpuMs > 0 ? s.gpuMs : -1, over = gpu > 0 ? gpu > T * 0.94 : s.frameMs > T * 1.16, under = gpu > 0 ? gpu < T * 0.66 : s.frameMs < T * 1.04;
    this.slow = over ? this.slow + dt : 0; this.fast = under ? this.fast + dt : 0;
    let n = this.scale;
    if (this.slow > 500 && n > 0.6) { n = Math.max(0.6, n - (s.frameMs > T * 1.7 || dt > T * 3 ? 0.2 : 0.1)); this.raise = Math.min(60, this.raise * 1.8); }
    else if (this.fast > this.raise * 1000 && n < 1) n = Math.min(1, n + 0.1);
    n = Math.round(n * 10) / 10; if (n !== this.scale) { this.scale = n; this.slow = this.fast = 0; this.hold = 1500; this.resize(); }
  }
  private timerBegin(): WebGLQuery | null {
    const q = this.tq; if (!q) return null; const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (q.busy.length && gl.getQueryParameter(q.busy[0], gl.QUERY_RESULT_AVAILABLE)) { const x = q.busy.shift()!; if (!gl.getParameter(q.ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6; this.stats.gpuMs = this.stats.gpuMs < 0 ? ms : this.stats.gpuMs + (ms - this.stats.gpuMs) * 0.08; } q.free.push(x); }
    if (q.busy.length > 3) return null; const x = q.free.pop() ?? gl.createQuery(); if (!x) return null; gl.beginQuery(q.ext.TIME_ELAPSED_EXT, x); return x;
  }

  render(): void { if (!this.holding) this.draw(); }
  private draw(): void {
    if (this.lost || this.zero) return;
    const t0 = performance.now(), r = this.renderer, cam = this.camera, a = this.air, q = this.quality, sh = this.shared; r.info.reset(); const query = this.timerBegin();
    // set up before anything samples them: a depth texture first touched as a uniform after a resize would be allocated at its old size, and stay there
    r.initRenderTarget(this.rtScene); r.initRenderTarget(this.rtOpaque);
    for (const f of this.preRender) f(r, this.lastDt);
    // --- camera-dependent shared state
    cam.updateMatrixWorld(); U.uCamPos.value.setFromMatrixPosition(cam.matrixWorld); U.uCamNearFar.value.set(cam.near, cam.far);
    const th = Math.tan(cam.fov * 0.5 * DEG) / cam.zoom; sh.uProj.value.set(th * cam.aspect, th, cam.near, cam.far);
    cam.getWorldDirection(this.v); const cut = this.lastPos.distanceToSquared(U.uCamPos.value) > 25 || this.v.dot(this.lastDir) < 0.965; this.lastPos.copy(U.uCamPos.value); this.lastDir.copy(this.v);
    let fz = this.dof.focusDistance > 0 ? this.dof.focusDistance : this.v.dot(this.focus) - this.v.dot(U.uCamPos.value); fz = clamp(fz, cam.near + 0.5, cam.far * 0.8);
    this.focusZ = cut || this.focusZ < 0 ? fz : damp(this.focusZ, fz, 5, this.lastDt); sh.uZRef.value = this.focusZ;
    const ap = Math.max(0, this.dof.aperture), band = this.dof.band ?? this.focusZ * 0.30 * clamp((0.32 / Math.max(ap, 0.01)) ** 1.1, 0.08, 1), dof = q.dof && this.dof.enabled && ap > 0.001;
    sh.uDof.value.set(this.focusZ, ap * 0.075 / (1 + 0.5 * ap), band, 0.005 + 0.0145 * Math.min(ap, 1));
    // --- content bounds: measured on the first frames after a level is set
    const nc = this.scene.children.length; if (this.fitIn > 0 || (this.frame < 40 && nc !== this.nChildren)) { this.fitContent(); this.fitIn = 0; } this.nChildren = nc;
    // --- light
    this.sky.update(r, a, this.time, this.adapt); this.backdrop.sync(a, this.sky);
    const auto = this.scene.matrixWorldAutoUpdate; if (auto) this.scene.updateMatrixWorld(); this.scene.matrixWorldAutoUpdate = false;
    r.setRenderTarget(null); this.shadow.render(r, this.scene, this.content, a.sunDir, this.frame, q.shadowEvery, cut || this.shadowDirty); this.shadowDirty = false;
    // --- opaque
    const mask = cam.layers.mask; U.uAO.value.x = q.ao && this.aoValid && !cut ? 1 : 0; U.uAO.value.z = this.aoValid && !cut ? 1 : 0;
    r.setRenderTarget(this.rtScene); r.clear(); cam.layers.mask = 1 << LAYER.OPAQUE; r.render(this.scene, cam);
    r.copyTextureToTexture(this.rtScene.texture, this.rtOpaque.texture); r.copyTextureToTexture(this.rtScene.depthTexture!, this.rtOpaque.depthTexture!);
    U.uReproj.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (q.ao) { this.gtao.renderGeo(r, this.rtOpaque.depthTexture!); this.gtao.render(r, this.rtOpaque.texture, this.rtOpaque.depthTexture!, clamp(this.sceneRadius * 0.1, 1.4, 4.4)); }
    this.aoValid = true;
    // --- glass, water, particles
    U.uAO.value.x = 0; U.uAO.value.z = 1;
    r.setRenderTarget(this.rtScene); cam.layers.mask = (1 << LAYER.REFRACT) | (1 << LAYER.FX); r.render(this.scene, cam);
    cam.layers.mask = mask; this.scene.matrixWorldAutoUpdate = auto;
    // --- medium, lens, film
    this.fog.sync(a, this.lights, this.low); const depth = this.rtScene.depthTexture!; let src = this.rtScene.texture;
    if (q.volumetrics) {
      this.gtao.renderGeo(r, depth); this.fog.render(r);
      const c = this.composite.u; c.t.value = src; c.tDepth.value = depth; c.tFog.value = this.fog.texture; c.tGeo.value = this.gtao.geo.texture; this.composite.render(r, this.rtComp); src = this.rtComp.texture;
    }
    const raw = this.debug === 'nofx' || this.debug === 'raw';
    if (dof && !raw) this.bokeh.render(r, src, depth); if (q.bloom) this.bloom.render(r, src);
    const d = this.develop, u = d.u; d.def('DOF', dof && !raw ? 1 : undefined);
    u.t.value = src; u.tDepth.value = depth; u.tDof.value = this.bokeh.texture; u.tBloom.value = this.bloom.texture; u.uExposure.value = a.exposure * EXPOSURE; u.uSat.value = a.sat; u.uContrast.value = a.contrast; u.uVignette.value = a.vignette; u.uBloom.value = raw ? 0 : clamp(0.055 * a.bloom, 0, 0.4); u.uTint.value.copy(a.tint).multiply(this.wb); u.uRoll.value = this.adapt; u.uLift.value.copy(a.lift);
    d.render(r, this.rtLdr);
    const o = this.output.u; o.t.value = this.rtLdr.texture; o.uSharp.value = this.scale < 1 ? 0.15 : 0.08; o.uJit.value.set((this.frame * 23) % 64, (this.frame * 41) % 64); this.output.render(r, null);
    if (this.debug && !raw) this.debugView();
    if (query) (r.getContext() as WebGL2RenderingContext).endQuery(this.tq!.ext.TIME_ELAPSED_EXT), this.tq!.busy.push(query);
    this.frame++; const i = r.info; this.stats.calls = i.render.calls; this.stats.tris = i.render.triangles; this.stats.programs = i.programs?.length ?? 0;
    if (import.meta.env.DEV && this.born >= 0) this.midwife();
    this.dynamicScale(t0, performance.now() - t0);
  }
  private debugView(): void {
    this.dbg ??= new Pass('debug', /* glsl */`uniform sampler2D t; uniform int mode; uniform vec4 uProj; uniform float uZRef; uniform vec4 uDof;
      void main(){ vec4 c = textureLod(t, vUv, 0.0); vec3 v = c.rgb; if (mode == 1) v = c.aaa; else if (mode == 2) v = c.rgb * 2.0; else if (mode == 3) v = c.rgb * 2.0 + (1.0 - c.a) * vec3(0.2, 0.0, 0.0); else if (mode == 4) v = vec3(c.g * 0.5 + 0.5); else if (mode == 5) v = vec3(fract((c.a + uZRef) / 10.0)); else if (mode == 6) v = c.rgb * 0.5 + 0.5; o = vec4(pow(max(v, vec3(0.0)), vec3(mode == 6 || mode == 1 ? 1.0 : 1.0 / 2.2)), 1.0); }`, { t: { value: null }, mode: { value: 0 }, uProj: this.shared.uProj, uZRef: this.shared.uZRef, uDof: this.shared.uDof });
    const m = { ao: [1, this.gtao.full.texture], gi: [2, this.gtao.full.texture], fog: [3, this.fog.texture], shadow: [4, this.shadow.lo.texture], depth: [5, this.gtao.geo.texture], normal: [6, this.gtao.geo.texture], bloom: [0, this.bloom.texture], coc: [0, this.bokeh.texture] } as Record<string, [number, THREE.Texture]>;
    const e = m[this.debug]; if (!e) return; this.dbg.u.mode.value = e[0]; this.dbg.u.t.value = e[1]; this.dbg.render(this.renderer, null);
  }

  /**
   * Make every shader the scene can need, so that none is born during play (on Windows each one is a freeze of 50–300 ms). Await it behind the loading screen.
   * Everything in the scene counts, also what is hidden, empty or off camera; hand over in `extra` what is only created later (first tower, build ghost).
   * The picture stands still until it is done, so nothing forces the driver to finish early.
   */
  warmup(o: WarmOptions = {}): Promise<void> { this.again = o; return (this.warming = this.warming.catch(() => undefined).then(() => this.prepare(o))); }
  /** true while shaders are being made and the picture stands still; hold a solo game meanwhile */
  get busy(): boolean { return this.holding > 0; }
  private async prepare(o: WarmOptions): Promise<void> {
    if (this.lost || this.again !== o) return; const r = this.renderer, q = this.quality, extra = (o.extra ?? []).filter((x) => !x.parent); this.born = -1; this.holding++;
    try {
      SURFACE.wet ||= !!o.wet || U.uWetness.value > 0.02; SURFACE.water ||= U.uWaterY.value > -999; if (extra.length) this.scene.add(...extra);
      for (const p of [...(q.ao || q.volumetrics ? this.gtao.passes() : []), ...(q.volumetrics ? [...this.fog.passes(), this.composite] : []), ...(q.dof ? this.bokeh.passes() : []), ...this.bloom.passes(), this.output]) p.compile(r, p === this.output ? null : this.rtComp);
      for (const d of q.dof ? [1, undefined] : [undefined]) { this.develop.def('DOF', d); this.develop.compile(r, this.rtComp); }   // photo mode opens the lens, play may close it
      r.setRenderTarget(this.rtScene); r.compile(this.scene, this.camera); r.setRenderTarget(null);
      // the driver links in the background; asked too early it would block. Not compileAsync: that never returns if a material is disposed meanwhile
      const ready = (): boolean => (r.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady());
      for (const t = performance.now(); !ready() && performance.now() - t < (o.limit ?? 30000);) { await new Promise((f) => setTimeout(f, 12)); if (this.lost || this.again !== o) return; }
      const undo = this.rehearse(), dt = this.lastDt; this.lastDt ||= 1 / 60; try { this.draw(); } finally { this.lastDt = dt; undo(); }
      for (let i = 0; i < 3; i++) for (const f of this.preRender) f(r, 1 / 60);   // simulations: some passes take turns, some wait until their water has been seen
      this.aoValid = false; this.shadow.reset(); this.stats.late = 0; for (const p of r.info.programs ?? []) this.born = Math.max(this.born, idOf(p));
    } catch (e) { if (!r.getContext().isContextLost()) throw e;   // a dead context cannot compile; the restored one starts over
    } finally { for (const x of extra) x.removeFromParent(); this.lastT = 0; this.holding--; }
  }
  /** Dress rehearsal: for one frame everything is on stage, lens open, drawn into a single pixel. Colour and shadow programs get linked, buffers uploaded. Returns the way back. */
  private rehearse(): () => void {
    const undo: (() => void)[] = [], seen = new Set<THREE.BufferGeometry>(), lit = new Set<THREE.Object3D>(), rt = this.rtScene, lens = { ...this.dof };
    rt.scissorTest = true; rt.scissor.set(0, 0, 1, 1); this.dof.enabled = true; this.dof.aperture = 0.3; undo.push(() => { rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); Object.assign(this.dof, lens); });
    this.scene.traverseVisible((o) => { if ((o as THREE.Light).isLight) lit.add(o); });   // a hidden light stays out: the number of lights is part of every program
    this.scene.traverse((o) => {
      const m = o as THREE.InstancedMesh, l = o as THREE.LOD, on = (o as THREE.Light).isLight ? lit.has(o) : true, v = o.visible, f = o.frustumCulled, g = m.geometry as THREE.InstancedBufferGeometry | undefined;
      if (v !== on || f) { o.visible = on; o.frustumCulled = false; undo.push(() => { o.visible = v; o.frustumCulled = f; }); }
      if (l.isLOD && l.autoUpdate) { l.autoUpdate = false; undo.push(() => { l.autoUpdate = true; }); }
      if (m.boundingSphere === null) undo.push(() => { m.boundingSphere = null; });   // measured now, it would be the size of an empty pool
      if (m.isInstancedMesh && m.count === 0) { m.count = 1; undo.push(() => { m.count = 0; }); }
      if (!g || seen.has(g)) return; seen.add(g); const n = g.index?.count ?? g.attributes.position?.count ?? 0;
      if (g.boundingSphere === null && !v) undo.push(() => { g.boundingSphere = null; });
      if (g.isInstancedBufferGeometry && g.instanceCount === 0) { g.instanceCount = 1; undo.push(() => { g.instanceCount = 0; }); }
      if (g.drawRange.count === 0 && n > 2) { g.drawRange.count = 3; undo.push(() => { g.drawRange.count = 0; }); }
    });
    return () => { for (const f of undo) f(); };
  }
  /** development: name every shader that is born during play, and whoever wears it */
  private midwife(): void {
    const all = this.renderer.info.programs ?? [], now = this.born; let hi = now;
    for (const p of all) {
      const id = idOf(p); if (id <= now) continue; hi = Math.max(hi, id); this.stats.late++; const key = (p as unknown as { cacheKey: string }).cacheKey; let who = '';
      this.scene.traverse((o) => { const m = o as THREE.Mesh; if (who) return; for (const x of [m.material, m.customDepthMaterial].flat()) if (x && (this.renderer.properties.get(x) as { programs?: Map<string, unknown> }).programs?.has(key)) { who = o.name || o.parent?.name || o.type; return; } });
      console.warn(`[v] shader born during play: ${(p as unknown as { type: string }).type} "${p.name}" on ${who || 'a pass or the shadow map'} · ${key.split(',').slice(-1)[0].slice(-120)}`);
    }
    this.born = hi;
  }
  /** Remove level content between runs (keeps lights). */
  clearLevel(): void { this.shadow.reset(); this.born = -1; this.again = null; this.lights.clear(); this.preRender.clear(); this.contentRoot = null; this.fitIn = 1; this.aoValid = false; SURFACE.wet = SURFACE.water = false; U.uWetness.value = 0; U.uWaterY.value = -1000; this.rain = null; }
  dispose(): void { for (const x of [this.sky, this.shadow, this.gtao, this.fog, this.bloom, this.bokeh, this.composite, this.develop, this.output, this.rtScene, this.rtOpaque, this.rtComp, this.rtLdr]) x.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}

interface WarmOptions { /** unparented objects wearing what only appears later */ extra?: THREE.Object3D[]; /** rain or puddles may come later in the day */ wet?: boolean; /** ms to wait for the driver before going on regardless */ limit?: number }
const idOf = (p: unknown): number => (p as { id: number }).id;
const sstep = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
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
