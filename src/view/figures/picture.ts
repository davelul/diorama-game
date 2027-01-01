/**
 * Drawn pictures of heroes with a transparent background: busts for lists and cards, strips for the moment an ability is called. Own light, own lines, independent of the level that is running.
 * `heroPicture(renderer, 'linnea', PICTURES.linnea.face)` → canvas. Takes a few milliseconds plus the reading back, so do it once and keep the result.
 */
import * as THREE from 'three';
import { CEL_UNIFORMS, EXPOSURE } from '@/render/cel';
import { GLSL_PAINT } from '@/render/post/final';
import { LAYER, U } from '@/render/shared';
import { PLAYER_COLORS } from '@/core/palette';
import type { HeroId } from '@/sim/types';
import { Act, type ActPose } from './act';
import type { Expression } from './face';
import { HeroFigure } from './figure';
import { heroes } from './specs';
import { perHero } from '@/content/standins';

export interface PictureOpts {
  w: number; h: number; /** player colour 0–3 or a CSS colour */ color?: number | string; pose?: ActPose; /** seconds into the pose */ t?: number; expr?: Expression; /** eyes, −1..1; 0, 0 = straight ahead */ gaze?: [number, number];
  /** degrees: the way the figure faces (positive = to the viewer's right), camera above the horizon, camera tilt, aim relative to the body */ yaw?: number; pitch?: number; roll?: number; turn?: number;
  /** where the middle of the eyes ends up, as a share of the picture from the top left */ eyes?: [number, number]; /** picture height in figure units at the eyes; the head is about 0.5 tall */ span?: number; fov?: number;
  /** width of the outer line in pixels */ line?: number;
}
const face = (o: Partial<PictureOpts>): PictureOpts => ({ w: 320, h: 320, pose: 'idle', t: 0.8, yaw: 26, pitch: 4, span: 0.86, eyes: [0.51, 0.56], fov: 20, line: 3, gaze: [-0.35, 0.1], expr: 'happy', ...o }), cut = (o: Partial<PictureOpts>): PictureOpts => ({ w: 1080, h: 360, yaw: 24, pitch: -10, roll: -7, span: 0.62, eyes: [0.30, 0.50], fov: 34, line: 4, expr: 'determined', ...o });
/** The pictures the interface uses. `face` looks to the right; `q` and `r` are the strips, eyes in the left third. */
export const PICTURES: Record<HeroId, { face: PictureOpts; q: PictureOpts; r: PictureOpts }> = perHero({
  linnea: { face: face({ expr: 'happy' }), q: cut({ pose: 'r', t: 1.4, yaw: 24, roll: -5 }), r: cut({ pose: 'q', t: 0.9, expr: 'shout' }) },
  tinn: { face: face({ expr: 'proud', span: 1.02, eyes: [0.49, 0.66] }), q: cut({ pose: 'q', t: 0.8, eyes: [0.30, 0.56], expr: 'shout' }), r: cut({ pose: 'r', t: 0.6, eyes: [0.30, 0.56], expr: 'determined' }) },
  flint: { face: face({ expr: 'smirk', span: 1.02, eyes: [0.49, 0.64] }), q: cut({ pose: 'q', t: 0.8, span: 0.70, eyes: [0.30, 0.58], expr: 'joy' }), r: cut({ pose: 'r', t: 0.9, span: 0.70, eyes: [0.30, 0.58], expr: 'shout' }) },
  naal: { face: face({ expr: 'smirk', span: 0.90, eyes: [0.51, 0.58] }), q: cut({ pose: 'q', t: 0.2 }), r: cut({ pose: 'r', t: 1.3, pitch: -4, expr: 'smirk' }) },
  // hers turns a little the other way: the mended side belongs in the picture
  saga: { face: face({ expr: 'happy', t: 0.6, yaw: -6, gaze: [0.6, 0.1], span: 0.88, eyes: [0.50, 0.57] }), q: cut({ pose: 'q', t: 0.17, yaw: 32, pitch: -8, span: 0.78, turn: 0, eyes: [0.30, 0.46], expr: 'shout' }), r: cut({ pose: 'idle', t: 5.0, yaw: -12, pitch: -4, span: 0.72 }) },
  rune: { face: face({ expr: 'smirk', t: 0.6, yaw: 18, span: 1.14, eyes: [0.53, 0.70] }), q: cut({ pose: 'q', t: 0.8, yaw: 22, pitch: -8, span: 0.80, eyes: [0.30, 0.60] }), r: cut({ pose: 'r', t: 0.66, yaw: 28, pitch: -6, span: 0.78, eyes: [0.30, 0.60], expr: 'shout' }) },
});

/** noon in a bright room */
const STUDIO: Partial<Record<keyof typeof CEL_UNIFORMS, readonly number[]>> = { uCelKey: [1.24, 1.20, 1.12], uCelShade: [0.52, 0.50, 0.78], uCelLow: [0.46, 0.42, 0.62], uCelAir: [0.012, 0.010, 0.030], uCelGlint: [1.2, 1.15, 1.05], uCelDir: [-0.34, 0.52, 0.78], uCelSky: [0.62, 0.80, 1.05], uCelGround: [0.40, 0.32, 0.34] };
const SS = 2;
/** the colour of the ribbon when nobody says which */ const TIE = perHero({ linnea: 0, tinn: 1, flint: 2, naal: 3, saga: 1, rune: 2 });
export function heroPicture(r: THREE.WebGLRenderer, id: HeroId, o: PictureOpts): HTMLCanvasElement {
  const W = o.w * SS, H = o.h * SS, f = new HeroFigure(heroes[id], typeof o.color === 'string' ? o.color : PLAYER_COLORS[o.color ?? TIE[id]]), scene = new THREE.Scene(), D = Math.PI / 180, act = new Act(f, 0); f.material.userData.noClouds = true; if (o.expr) f.faceLock = o.expr; f.lookUp = 0;
  // the figure stays where it is and the camera walks around it: springs and feet behave as in the game
  scene.add(f.object); act.to(o.t ?? 0.8, o.pose ?? 'idle', (o.turn ?? 14) * D); if (o.gaze) { f.uniforms.uFaceB.value.x = o.gaze[0] * 0.011; f.uniforms.uFaceB.value.y = o.gaze[1] * 0.009; } if (o.expr && o.expr !== 'joy') f.uniforms.uFaceA.value.setX(f.uniforms.uFaceA.value.x);
  const fov = o.fov ?? 24, cam = new THREE.PerspectiveCamera(fov, o.w / o.h, 0.05, 30), hd = f.bi.head, eye = new THREE.Vector3(0, f.d.eyeY, 0.06).applyQuaternion(f.rig.quat[hd]).add(f.rig.pos[hd]); f.object.updateWorldMatrix(true, true); eye.applyMatrix4(f.pivot.matrixWorld);
  const span = o.span ?? 0.9, dist = span / 2 / Math.tan(fov * D / 2), a = f.hipYaw - (o.yaw ?? 0) * D, p = (o.pitch ?? 0) * D; cam.position.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)).multiplyScalar(dist).add(eye); cam.lookAt(eye); cam.rotateZ((o.roll ?? 0) * D);
  const [ex, ey] = o.eyes ?? [0.5, 0.5]; cam.setViewOffset(W, H, (0.5 - ex) * W, (0.5 - ey) * H, W, H); cam.updateMatrixWorld(); cam.layers.set(LAYER.OPAQUE);
  // ---- borrow the light
  const keep: [THREE.Color | THREE.Vector3, number[]][] = []; const C = CEL_UNIFORMS as unknown as Record<string, { value: THREE.Color & THREE.Vector3 }>; for (const [k, v] of Object.entries(STUDIO)) { const q = C[k].value; keep.push([q, q.toArray() as number[]]); q.fromArray(v as number[]); } { const v = new THREE.Vector3(...STUDIO.uCelDir!).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).normalize(); C.uCelDir.value.copy(v as THREE.Vector3 & THREE.Color); }
  const night = U.uNight.value, wet = U.uWetness.value, wy = U.uWaterY.value; U.uNight.value = 0; U.uWetness.value = 0; U.uWaterY.value = -1000; const t0 = r.getRenderTarget(), auto = r.autoClear, col = new THREE.Color(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.getClearColor(col); r.shadowMap.autoUpdate = false; r.autoClear = true;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }), out = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
  const post = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: rt.texture }, d: { value: rt.depthTexture }, nf: { value: new THREE.Vector2(cam.near, cam.far) }, R: { value: (o.line ?? 3) * SS }, X: { value: EXPOSURE } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`precision highp float; layout(location = 0) out vec4 o; uniform sampler2D t, d; uniform vec2 nf; uniform float R, X; ${GLSL_PAINT}
      float D(ivec2 p){ return texelFetch(d, clamp(p, ivec2(0), textureSize(d, 0) - 1), 0).r; } float Z(ivec2 p){ return nf.x * nf.y / (nf.y - D(p) * (nf.y - nf.x)); } float A(ivec2 p){ return texelFetch(t, clamp(p, ivec2(0), textureSize(t, 0) - 1), 0).a * 7.2165; }
      void main(){ ivec2 p = ivec2(gl_FragCoord.xy); float d0 = D(p); vec4 c = texelFetch(t, p, 0); float out_ = 1e9; vec3 nc = vec3(0.0); int n = int(ceil(R));
        if (d0 >= 1.0) { for (int y = -n; y <= n; y++) for (int x = -n; x <= n; x++) { float l = length(vec2(x, y)); if (l < out_ && l <= R + 1.0 && D(p + ivec2(x, y)) < 1.0) { out_ = l; nc = texelFetch(t, p + ivec2(x, y), 0).rgb; } } if (out_ > R + 1.0) { o = vec4(0.0); return; } vec3 k = mix(vec3(0.030, 0.016, 0.055), nc * 0.10, 0.45); o = vec4(paint(k * X, 1.0, 1.1), clamp(R + 1.0 - out_, 0.0, 1.0)); return; }
        float z = Z(p), a = 0.0; const int s = 2; vec4 q = vec4(Z(p + ivec2(s, 0)), Z(p - ivec2(s, 0)), Z(p + ivec2(0, s)), Z(p - ivec2(0, s))); vec2 lap = vec2(q.x + q.y, q.z + q.w) - 2.0 * z; a = smoothstep(0.014, 0.040, -min(lap.x, lap.y)); a = max(a, smoothstep(0.014, 0.040, max(lap.x, lap.y)) * step(max(max(q.x, q.y), max(q.z, q.w)), 20.0));
        float c0 = A(p); vec4 g = vec4(A(p + ivec2(s, 0)), A(p - ivec2(s, 0)), A(p + ivec2(0, s)), A(p - ivec2(0, s))), b = floor(g); if (all(equal(b, vec4(floor(c0)))) && floor(c0) > 2.0) { vec4 f = fract(g); vec2 l2 = vec2(f.x + f.y, f.z + f.w) - 2.0 * fract(c0); a = max(a, smoothstep(0.13, 0.30, max(l2.x, l2.y)) * 0.75); }
        float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)); vec3 deep = max(vec3(0.0), mix(vec3(l), c.rgb, 1.45)) * 0.17 + l * vec3(0.012, 0.006, 0.030); a *= step(0.03, c.a); o = vec4(paint(mix(c.rgb, deep, a) * X, 1.0, 1.0), 1.0); }` });
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), post); quad.frustumCulled = false; const s2 = new THREE.Scene(); s2.add(quad);
  const px = new Uint8Array(W * H * 4);
  try { r.setClearColor(0x000000, 0); r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(out); r.clear(); r.render(s2, new THREE.Camera()); r.readRenderTargetPixels(out, 0, 0, W, H, px); }
  finally { r.setRenderTarget(t0); r.setClearColor(col, al); r.autoClear = auto; r.shadowMap.autoUpdate = sh; for (const [q, v] of keep) (q as THREE.Vector3).fromArray(v); U.uNight.value = night; U.uWetness.value = wet; U.uWaterY.value = wy; f.dispose(); rt.depthTexture!.dispose(); rt.dispose(); out.dispose(); post.dispose(); quad.geometry.dispose(); }
  const big = document.createElement('canvas'); big.width = W; big.height = H; const g = big.getContext('2d')!, im = g.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); g.putImageData(im, 0, 0);
  const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const k = c.getContext('2d')!; k.imageSmoothingQuality = 'high'; k.drawImage(big, 0, 0, o.w, o.h); return c;
}
