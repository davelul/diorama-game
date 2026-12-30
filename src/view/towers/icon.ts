/** Little studio portraits of the contraptions for menus: transparent, cached. Uses its own lights and render target, never touches the running scene. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import type { Branch, TowerId } from '@/sim/types';
import { Rig, design, stillFrame, variantOf } from './rig';
import { uberPatch } from './surf';
import { GLASS_ICON, glassFov, glassMaterial } from './glass';

const cache = new Map<string, HTMLCanvasElement>(); let studio: { scene: THREE.Scene; cam: THREE.PerspectiveCamera; mat: THREE.MeshPhysicalMaterial } | null = null;
function setup(): NonNullable<typeof studio> {
  if (studio) return studio; const scene = new THREE.Scene(), key = new THREE.DirectionalLight('#ffe6c0', 4.2), rim = new THREE.DirectionalLight('#9fc0ff', 1.8); key.position.set(-3, 5, 4); rim.position.set(4, 3, -4); scene.add(key, rim, new THREE.HemisphereLight('#fff4e0', '#5a4632', 1.6));
  const mat = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.1 }); mat.userData.noGlobal = true; patchMaterial(mat, uberPatch); return (studio = { scene, cam: new THREE.PerspectiveCamera(22, 1, 0.5, 60), mat });
}
/** Returns a canvas (cached per type/state/size; clone it with drawImage if you need it twice). */
export function renderTowerIcon(gl: THREE.WebGLRenderer, type: TowerId, level = 1, branch: Branch = '', size = 128): HTMLCanvasElement {
  const v = variantOf(level, branch), k = `${type}${v}@${size}`, hit = cache.get(k); if (hit) return hit;
  const { scene, cam, mat } = setup(), d = design(type, v), r = new Rig(d, false); r.solid.material = mat; r.d.anim(r, stillFrame({ aim: 0.35, wealth: 1 }), null); r.update(); scene.add(r.root); scene.environment = U.tEnv.value ?? null;
  const h = d.height, w = type === 'pins' ? 3.6 : 2.5, fit = Math.max(h * 1.12, w * 1.06), dist = fit / (2 * Math.tan((22 * Math.PI) / 360)) + 1; cam.position.set(Math.sin(0.5) * dist * 0.93, h * 0.5 + dist * 0.34, Math.cos(0.5) * dist * 0.93); cam.lookAt(0, h * 0.51, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const o = { type: THREE.HalfFloatType, samples: 4 }, rt = new THREE.WebGLRenderTarget(size, size, o), bg = new THREE.WebGLRenderTarget(size, size, { ...o, samples: 0 }), out = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType });
  const keep = { rt: gl.getRenderTarget(), clear: gl.getClearColor(new THREE.Color()), alpha: gl.getClearAlpha(), auto: gl.autoClear, tone: gl.toneMapping, sh: gl.shadowMap.autoUpdate, o: U.tOpaque.value, d: U.tOpaqueDepth.value, res: U.uResolution.value.clone(), nf: U.uCamNearFar.value.clone(), night: U.uNight.value };
  try {
    gl.shadowMap.autoUpdate = false; gl.autoClear = false; gl.toneMapping = THREE.NoToneMapping; gl.setClearColor(0, 0); U.uResolution.value.set(size, size); U.uCamNearFar.value.set(cam.near, cam.far); U.uNight.value = 0.35;
    gl.setRenderTarget(bg); gl.clear(); cam.layers.set(LAYER.OPAQUE); gl.render(scene, cam); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam);
    if (r.glass) { U.tOpaque.value = bg.texture; U.tOpaqueDepth.value = white(); GLASS_ICON.value = 1; glassMaterial(); glassFov(cam); cam.layers.set(LAYER.REFRACT); gl.render(scene, cam); GLASS_ICON.value = 0; }
    develop(gl, rt.texture, out); const px = new Uint8Array(size * size * 4); gl.readRenderTargetPixels(out, 0, 0, size, size, px); const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d')!, im = g.createImageData(size, size); for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); g.putImageData(im, 0, 0); cache.set(k, cv); return cv;
  } finally {
    GLASS_ICON.value = 0; U.tOpaque.value = keep.o; U.tOpaqueDepth.value = keep.d; U.uResolution.value.copy(keep.res); U.uCamNearFar.value.copy(keep.nf); U.uNight.value = keep.night; gl.setRenderTarget(keep.rt); gl.setClearColor(keep.clear, keep.alpha); gl.autoClear = keep.auto; gl.toneMapping = keep.tone; gl.shadowMap.autoUpdate = keep.sh; scene.environment = null; r.dispose(); rt.dispose(); bg.dispose(); out.dispose();
  }
}
let wt: THREE.DataTexture | null = null; const white = (): THREE.Texture => { if (!wt) { wt = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); wt.needsUpdate = true; } return wt; };
let q: { s: THREE.Scene; c: THREE.Camera; m: THREE.ShaderMaterial } | null = null;
/** filmic curve, sRGB, straight alpha */
function develop(gl: THREE.WebGLRenderer, t: THREE.Texture, to: THREE.WebGLRenderTarget): void {
  if (!q) { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ vec4 a = texture2D(t, v); vec3 x = a.rgb/max(a.a, .001)*.85; x = (x*(2.51*x + .03))/(x*(2.43*x + .59) + .14); gl_FragColor = vec4(pow(clamp(x, 0., 1.), vec3(1./2.2)), clamp(a.a, 0., 1.)); }' }); const s = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; s.add(mesh); q = { s, c: new THREE.Camera(), m }; }
  q.m.uniforms.t.value = t; gl.setRenderTarget(to); gl.clear(); gl.render(q.s, q.c);
}
