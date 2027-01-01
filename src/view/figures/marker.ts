/** What is painted on the ground around a hero (one draw call for the whole party), the little arrow over your own head, and the name labels of co-op friends. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { aimUi } from '../boards';
import { FX } from '../fx/common';

/** Every player has a colour AND a shape: circle, square, triangle, diamond. The interface may draw the same four. */
export const PLAYER_SHAPES = ['circle', 'square', 'triangle', 'diamond'] as const;
export interface MarkerState { x: number; z: number; show: number; aim: number; steady: number; dash: number /* 0..1 ready */; ult: number; local: number; /** 0..1: an ability is in the hand, the tip stands further out */ hold: number }
export const markerState = (): MarkerState => ({ x: 0, z: 0, show: 0, aim: 0, steady: 0, dash: 1, ult: 0, local: 0, hold: 0 });

/** signed distance to shape i with 'radius' R; y = up on the screen */
export const SHAPE_GLSL = /* glsl */`
float shapeSd(int i, vec2 p, float R){
  if (i == 0) return length(p) - R;
  if (i == 2) { p.y += R * 0.10; float r = R * 0.26; R *= 1.16; const float k = 1.7320508; p.x = abs(p.x) - (R - r); p.y = p.y + (R - r) / k; if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * (R - r), 0.0); return -length(p) * sign(p.y) - r; }
  if (i == 3) p = vec2(p.x + p.y, p.y - p.x) * 0.7071068; float h = R * (i == 3 ? 0.88 : 0.90), r = R * 0.22; vec2 q = abs(p) - (h - r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}`;
/** world size of the drawing: follows the size heroes are shown at */
const SIZE = 1.35;
const VS = /* glsl */`
#define SIZE ${SIZE.toFixed(2)}
uniform vec4 uA[4], uB[4]; uniform sampler2D tGround; uniform vec4 uGround; varying vec2 vP; flat varying int vI; varying float vYaw;
void main(){ int i = gl_InstanceID; vI = i; vP = position.xz * 1.05; vec2 w = uA[i].xy + vP * SIZE; float y = texture2D(tGround, (w - uGround.xy) * uGround.zw).g + 0.045; vYaw = atan(viewMatrix[0][2], viewMatrix[2][2]); vec4 v = viewMatrix * vec4(w.x, y, w.y, 1.0); gl_Position = projectionMatrix * v; v.z += 0.42; vec4 near = projectionMatrix * v; gl_Position.z = near.z / near.w * gl_Position.w; /* in front of the grass blades, never in front of the boots */ if (uA[i].z < 0.01) gl_Position = vec4(0.0, 0.0, 9.0, 1.0); }`;
const FS = /* glsl */`
uniform vec4 uA[4], uB[4], uC; uniform vec3 uCol[4]; uniform float uInvExp, uTime, uNight; varying vec2 vP; flat varying int vI; varying float vYaw;
#define TAU 6.2831853
${SHAPE_GLSL}
float wrap(float a){ return a - TAU * floor(a / TAU + 0.5); }
void main(){
  vec4 A = uA[vI], B = uB[vI]; vec3 pc = uCol[vI], white = vec3(1.0, 0.98, 0.92), ink = vec3(0.045, 0.03, 0.07); float r = length(vP), a = atan(vP.x, vP.y), aa = max(fwidth(r), 0.003) * 0.7, own = B.w;
  vec4 o = vec4(0.0); float hold = uC[vI];
  #define PUT(col, al) { float k = clamp(al, 0.0, 1.0); o = vec4(mix(o.rgb, col, k), o.a + (1.0 - o.a) * k); }
  #define LINE(d, w) (1.0 - smoothstep((w) - aa, (w) + aa, abs(d)))
  /* the shape stands upright on the screen, whatever the camera does */
  float c = cos(vYaw), s = sin(vYaw); vec2 q = vec2(vP.x * c - vP.y * s, -(vP.x * s + vP.y * c)); float d = shapeSd(vI, q, mix(0.62, 0.58, B.x)), da = wrap(a - A.w);
  float gap = smoothstep(0.24 - 0.02, 0.24 + 0.02, abs(da)), fr = abs(wrap(da + 3.14159)) / 3.14159, rdy = step(fr, B.y), w = mix(0.034, 0.052, own);
  /* a pool of the player's colour in two steps, a white line, the coloured line, a dark one outside: legible on snow, sand and at night */
  PUT(pc, step(d, 0.0) * mix(0.14, 0.24, own)); PUT(pc, step(-0.13, d) * step(d, 0.0) * mix(0.18, 0.32, own));
  PUT(ink, LINE(d, w + 0.022) * 0.62 * gap); PUT(mix(pc * 0.34, pc * 1.18, rdy), LINE(d, w) * gap); PUT(white, LINE(d + w + 0.012, 0.0095) * rdy * gap * mix(0.55, 1.0, own));
  /* ready to dash: nothing is missing. Aim: a chevron in the gap, further out while an ability is in the hand: that is how friends see that something is coming */
  vec2 e = vec2(sin(da), cos(da)) * r; float ah = e.y - (0.70 + 0.03 * B.x + 0.12 * hold), tri = max(abs(e.x) * 1.15 + ah * 0.95, -ah - 0.11 + abs(e.x) * 0.55); PUT(ink, 1.0 - smoothstep(0.026 - aa, 0.026 + aa, tri)); PUT(mix(pc * 1.18, white, 0.85 * max(B.x, hold * 0.6)), 1.0 - smoothstep(-aa, aa, tri)); PUT(white, (1.0 - smoothstep(-aa, aa, tri + 0.040)) * own);
  /* steady aim: four ticks close in */
  if (B.x > 0.02) { float t = abs(wrap(da * 4.0 + 3.14159)) / 4.0; PUT(white, (1.0 - smoothstep(0.014 - aa, 0.014 + aa, t * r)) * LINE(r - mix(0.36, 0.44, B.x), 0.045) * B.x); }
  /* the great ability is charged: a golden line around everything, turning slowly in long dashes */
  float g = smoothstep(0.985, 1.0, B.z) * mix(0.6, 1.0, own); PUT(vec3(1.0, 0.76, 0.20) * 1.15, LINE(d - 0.115, 0.013) * g * step(0.22, fract((a + uTime * 0.7) * 8.0 / TAU)) * gap);
  float al = o.a * A.z; if (al < 0.004) discard; gl_FragColor = vec4(o.rgb * uInvExp * mix(0.92, 0.78, uNight) * al, al);
}`;
const V4 = (): THREE.Vector4[] => Array.from({ length: 4 }, () => new THREE.Vector4());
export class Markers {
  readonly mesh: THREE.InstancedMesh; readonly s = Array.from({ length: 4 }, markerState); private a = V4(); private b = V4(); private c = new THREE.Vector4(); private t = 0; readonly col = Array.from({ length: 4 }, () => new THREE.Color());
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2, 14, 14).rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uA: { value: this.a }, uB: { value: this.b }, uC: { value: this.c }, uCol: { value: this.col }, tGround: FX.tGround, uGround: FX.uGround, uInvExp: FX.uInvExp, uTime: U.uTime, uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    this.mesh = new THREE.InstancedMesh(g, m, 4); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -40;
  }
  /** The own one follows the hand as it is now, not as the rules heard of it: a tick is two frames. */
  sync(): void {
    const t = U.uTime.value, k = 1 - Math.exp(-16 * Math.min(0.1, Math.max(0, t - this.t))), M = aimUi.more; this.t = t; let any = false; for (let i = 0; i < 4; i++) { const s = this.s[i], own = s.local > 0.5 && !!M; if (own && (aimUi.slot || M!.atk === 1 || M!.atk === 2)) s.aim = M!.aim; const h = own ? (aimUi.slot && M!.t > 0.09 ? 1 : 0) : s.hold; this.c.setComponent(i, this.c.getComponent(i) + (h - this.c.getComponent(i)) * k); if (s.show > 0.01) any = true; this.a[i].set(s.x, s.z, s.show, s.aim); this.b[i].set(s.steady, s.dash, s.ult, s.local); } this.mesh.visible = any;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

/** Your own hero: a small arrow over the head in your colour, in front of everything, the same size at every distance. With friends around it always shows (k); alone only while something hides the figure (`cover` = how much that counts). */
export class Pointer {
  readonly mesh: THREE.Mesh; private uK = { value: 0 }; private uI = { value: 0 }; private uC = { value: 0 };
  constructor(color: { value: THREE.Color }, slot: number) {
    this.uI.value = slot; const m = new THREE.ShaderMaterial({ uniforms: { uPlayer: color, uK: this.uK, uSlot: this.uI, uInvExp: FX.uInvExp, uTime: U.uTime, uCover: this.uC, tOpaqueDepth: U.tOpaqueDepth, uCamNearFar: U.uCamNearFar }, transparent: true, depthTest: false, depthWrite: false, vertexShader: /* glsl */`varying vec2 vP; varying float vK; uniform float uK, uTime, uCover; uniform vec2 uCamNearFar; uniform highp sampler2D tOpaqueDepth;
      float hid(float o){ vec4 p = modelViewMatrix * vec4(0.0, -o, 0.0, 1.0), q = projectionMatrix * p; float d = textureLod(tOpaqueDepth, clamp(q.xy / q.w * 0.5 + 0.5, 0.0, 1.0), 0.0).r, n = uCamNearFar.x, f = uCamNearFar.y; return smoothstep(1.2, 1.9, -p.z - n * f / (f - d * (f - n))); }
      void main(){ vP = position.xy * 2.0 - vec2(0.0, 1.0); vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vK = uK; if (uCover > 0.0) vK = max(uK, uCover * smoothstep(0.35, 0.85, (hid(0.45) + hid(0.80) + hid(1.15) + hid(1.50) + hid(1.85)) * 0.2)); float s = 0.026 * -c.z * vK; c.xy += position.xy * s; c.y += s * 0.10 * sin(uTime * 4.0); gl_Position = projectionMatrix * c; }`,
      fragmentShader: /* glsl */`varying vec2 vP; varying float vK; uniform vec3 uPlayer; uniform float uInvExp; void main(){ if (vK < 0.01) discard; vec2 p = vP; float aa = max(fwidth(p.x), fwidth(p.y)), d = max(abs(p.x) * 0.80 - p.y * 0.60 - 0.36, p.y - 0.42 + abs(p.x) * 0.18); float al = 1.0 - smoothstep(0.24 - aa, 0.24 + aa, d); if (al < 0.01) discard; vec3 c = mix(uPlayer * 1.15, mix(uPlayer, vec3(1.0), 0.5), step(0.12, p.y)); c = mix(c, vec3(1.0, 0.98, 0.93), smoothstep(-aa, aa, d)); c = mix(c, vec3(0.05, 0.03, 0.08), smoothstep(0.13 - aa, 0.13 + aa, d)); gl_FragColor = vec4(c * uInvExp * 0.92, al * min(1.0, vK * 1.5)); }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 61;
  }
  set(x: number, y: number, z: number, k: number, cover = 0): void { this.mesh.position.set(x, y, z); this.uK.value = k; this.uC.value = cover; this.mesh.visible = k > 0.01 || cover > 0; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** A friend's name: white letters with a thick ink edge, and their shape in their colour. */
export class NameTag {
  readonly mesh: THREE.Mesh; private uK = { value: 0 }; private uT = { value: null as THREE.Texture | null }; private uA = { value: 1 };
  /** write the sign again: somebody else took the seat. The material stays, so no shader is made during play */
  paint(name: string, color: string, slot = 0): void {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, F = '800 58px "M PLUS 1 Variable", "Hiragino Sans", "Segoe UI", system-ui, sans-serif'; g.font = F; const label = name.length > 14 ? name.slice(0, 13) + '…' : name, w = Math.ceil(g.measureText(label).width); c.width = Math.min(1024, w + 124); c.height = 96; this.uA.value = c.width / c.height;
    const shape = (x: number, y: number, r: number): void => { g.beginPath(); if (slot % 4 === 0) g.arc(x, y, r, 0, 7); else if (slot % 4 === 1) g.roundRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.3); else { const n = slot % 4 === 2 ? 3 : 4; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2, R = r * 1.2; g.lineTo(x + Math.cos(a) * R, y + (n === 3 ? r * 0.2 : 0) + Math.sin(a) * R); } g.closePath(); } };
    g.lineJoin = 'round'; g.strokeStyle = '#17224f'; g.lineWidth = 14; shape(46, 48, 21); g.stroke(); g.strokeStyle = '#fffdf6'; g.lineWidth = 6; g.fillStyle = color; g.stroke(); g.fill(); g.font = F; g.textBaseline = 'middle'; g.strokeStyle = '#17224f'; g.lineWidth = 15; g.strokeText(label, 90, 50); g.fillStyle = '#fffdf6'; g.fillText(label, 90, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.uT.value?.dispose(); this.uT.value = t;
  }
  constructor(name: string, color: string, slot = 0) {
    this.paint(name, color, slot); const m = new THREE.ShaderMaterial({ uniforms: { tMap: this.uT, uK: this.uK, uAsp: this.uA, uInvExp: FX.uInvExp }, transparent: true, depthWrite: false, depthTest: false, vertexShader: /* glsl */`varying vec2 vUv; uniform float uAsp, uK; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = 0.0200 * -c.z * mix(0.7, 1.0, uK); c.xy += position.xy * vec2(uAsp, 1.0) * s; gl_Position = projectionMatrix * c; }`, fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform float uK, uInvExp; void main(){ vec4 t = texture2D(tMap, vUv); if (t.a < 0.01) discard; gl_FragColor = vec4(t.rgb * uInvExp * 0.92, t.a * uK); }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 60;
  }
  set(x: number, y: number, z: number, k: number): void { this.mesh.position.set(x, y, z); this.uK.value = k; this.mesh.visible = k > 0.01; }
  dispose(): void { this.uT.value?.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
