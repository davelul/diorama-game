/** What is painted on the ground around a hero (one draw call for the whole party) and the little museum labels above co-op friends. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';

export interface MarkerState { x: number; z: number; show: number; aim: number; steady: number; dash: number /* 0..1 ready */; hp: number; hpLag: number; hpShow: number; shield: number /* share of max hp */; revive: number; down: number /* 0..1 time left */; isDown: number; ult: number; local: number; hurt: number }
export const markerState = (): MarkerState => ({ x: 0, z: 0, show: 0, aim: 0, steady: 0, dash: 1, hp: 1, hpLag: 1, hpShow: 0, shield: 0, revive: 0, down: 0, isDown: 0, ult: 0, local: 0, hurt: 0 });

/** world size of the drawing: follows the size heroes are shown at */
const SIZE = 1.35;
const VS = /* glsl */`
#define SIZE ${SIZE.toFixed(2)}
uniform vec4 uA[4], uB[4], uC[4], uD[4]; uniform vec3 uCol[4]; uniform sampler2D tGround; uniform vec4 uGround; varying vec2 vP; flat varying int vI; varying float vYaw;
void main(){ int i = gl_InstanceID; vI = i; vP = position.xz * 1.12; vec2 w = uA[i].xy + vP * SIZE; float y = texture2D(tGround, (w - uGround.xy) * uGround.zw).g + 0.045; vYaw = atan(viewMatrix[0][2], viewMatrix[2][2]); vec4 v = viewMatrix * vec4(w.x, y, w.y, 1.0); gl_Position = projectionMatrix * v; v.z += 0.42; vec4 near = projectionMatrix * v; gl_Position.z = near.z / near.w * gl_Position.w; /* in front of the grass blades, never in front of the boots */ if (uA[i].z < 0.01) gl_Position = vec4(0.0, 0.0, 9.0, 1.0); }`;
const FS = /* glsl */`
uniform vec4 uA[4], uB[4], uC[4], uD[4]; uniform vec3 uCol[4]; uniform float uInvExp, uTime, uNight; varying vec2 vP; flat varying int vI; varying float vYaw;
#define TAU 6.2831853
float ln(float d, float w, float aa){ return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }
float wrap(float a){ return a - TAU * floor(a / TAU + 0.5); }
void main(){
  vec4 A = uA[vI], B = uB[vI], C = uC[vI], D = uD[vI]; vec3 pc = uCol[vI]; float r = length(vP), a = atan(vP.x, vP.y), aa = max(fwidth(r), 0.004) * 0.75;
  vec4 o = vec4(0.0); vec3 ivory = vec3(0.98, 0.92, 0.80), ink = vec3(0.035, 0.024, 0.018);
  #define PUT(col, al) { float k = clamp(al, 0.0, 1.0); o = vec4(mix(o.rgb, col, k), o.a + (1.0 - o.a) * k); }
  float down = D.x, R = mix(0.66, 0.60, B.x), da = wrap(a - A.w), up = 1.0 - down;
  /* soft ink under everything: keeps the ring legible on snow and sand */
  PUT(ink, (1.0 - smoothstep(0.0, 0.11, abs(r - R))) * 0.42);
  PUT(pc * 1.1, (1.0 - smoothstep(R - 0.05, R, r)) * smoothstep(0.05, R, r) * mix(0.16, 0.42, B.w) * up);
  /* the ring doubles as the dash gauge: it refills from behind the archer */
  float fr = abs(wrap(a - A.w + 3.14159)) / 3.14159, rdy = step(fr, B.y), gap = smoothstep(0.17, 0.20, abs(da)) ; float ring = ln(r - R, mix(0.020, 0.031, B.w), aa);
  PUT(mix(pc * 0.55, pc * 1.35, rdy), ring * mix(0.42, 1.0, rdy) * mix(gap, 1.0, down)); PUT(ivory, ln(r - R + 0.034, 0.005, aa) * 0.5 * rdy * gap * up);
  /* aim notch: a small arrowhead leaning out of the gap */
  vec2 q = vec2(sin(da), cos(da)) * r; float ah = (q.y - (R + 0.115 + 0.03 * B.x)), tri = max(abs(q.x) * 1.35 + ah * 0.9, -ah - 0.10 + abs(q.x) * 0.45); PUT(ink, (1.0 - smoothstep(0.0, 0.05, tri)) * 0.35 * up); PUT(pc * 1.35, (1.0 - smoothstep(-aa, aa, tri)) * up); PUT(ivory, (1.0 - smoothstep(-aa, aa, tri + 0.045)) * 0.75 * B.x * up);
  /* steady aim: four fine ticks close in */
  if (B.x > 0.02) { float t = abs(wrap(da * 4.0 + 3.14159)) / 4.0; PUT(ivory, (1.0 - smoothstep(0.010 - aa, 0.010 + aa, t * r)) * ln(r - mix(0.50, R - 0.085, B.x), 0.035, aa) * B.x * 0.85 * up); }
  /* great ability charged: a hairline of gold that breathes */
  float g = smoothstep(0.985, 1.0, B.z); PUT(vec3(1.0, 0.74, 0.26) * 1.25, ln(r - 0.735 , 0.0065, aa) * g * (0.65 + 0.35 * sin(uTime * 3.0)) * gap * up);
  /* health: an arc on the viewer's side */
  float cy = wrap(a - vYaw), half_ = 1.12, hp = C.x, sh = C.w; if (C.z > 0.01) {
    float inA = 1.0 - smoothstep(half_ - 0.01, half_ + 0.01, abs(cy)), u = (cy + half_) / (2.0 * half_), band = ln(r - 0.875, 0.034, aa); PUT(ink, ln(r - 0.875, 0.050, aa) * (1.0 - smoothstep(half_ + 0.015, half_ + 0.035, abs(cy))) * 0.72 * C.z);
    vec3 hc = mix(vec3(0.86, 0.13, 0.07), mix(ivory, pc, 0.12), smoothstep(0.25, 0.45, hp)); PUT(vec3(1.0, 0.45, 0.28), band * inA * step(u, C.y) * 0.9 * C.z); PUT(hc * (1.0 + D.w * 1.2), band * inA * step(u, hp) * C.z); PUT(vec3(0.55, 0.80, 0.98), ln(r - 0.935, 0.014, aa) * inA * step(u, sh) * C.z);
    float seg = abs(fract(u * 4.0 + 0.5) - 0.5) / 4.0; PUT(ink, band * inA * (1.0 - smoothstep(0.003, 0.006, seg)) * 0.55 * C.z);
  }
  /* knocked over: time left as a thin circle, a friend's help as a thick one */
  if (down > 0.01) { float u = fract((cy + 3.14159) / TAU); PUT(ink, ln(r - 0.875, 0.055, aa) * 0.6 * down); PUT(pc, ln(r - 0.875, 0.012, aa) * step(u, D.y) * down); PUT(vec3(1.0, 0.80, 0.42) * 1.2, ln(r - 0.875, 0.036, aa) * step(u, D.z) * down); }
  float al = o.a * A.z; if (al < 0.004) discard; gl_FragColor = vec4(o.rgb * uInvExp * mix(0.78, 0.60, uNight) * al, al);
}`;
export class Markers {
  readonly mesh: THREE.InstancedMesh; readonly s = Array.from({ length: 4 }, markerState); private a = V4(); private b = V4(); private c = V4(); private d = V4(); readonly col = Array.from({ length: 4 }, () => new THREE.Color());
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2, 22, 22).rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uA: { value: this.a }, uB: { value: this.b }, uC: { value: this.c }, uD: { value: this.d }, uCol: { value: this.col }, tGround: FX.tGround, uGround: FX.uGround, uInvExp: FX.uInvExp, uTime: U.uTime, uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    this.mesh = new THREE.InstancedMesh(g, m, 4); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -40;
  }
  sync(): void { let any = false; this.s.forEach((s, i) => { if (s.show > 0.01) any = true; this.a[i].set(s.x, s.z, s.show, s.aim); this.b[i].set(s.steady, s.dash, s.ult, s.local); this.c[i].set(s.hp, s.hpLag, s.hpShow * (1 - s.isDown), s.shield); this.d[i].set(s.isDown, s.down, s.revive, s.hurt); }); this.mesh.visible = any; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
const V4 = (): THREE.Vector4[] => Array.from({ length: 4 }, () => new THREE.Vector4());

/** A cream card on a pin: the friend's name in letterpress, a wax dot in their colour. */
export class NameTag {
  readonly mesh: THREE.Mesh; private tex: THREE.CanvasTexture; private uK = { value: 0 }; private asp: number;
  constructor(name: string, color: string) {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, F = '600 60px Georgia, "Iowan Old Style", "Times New Roman", serif'; g.font = F; const label = name.length > 14 ? name.slice(0, 13) + '…' : name, w = Math.ceil(g.measureText(label).width); c.width = Math.min(1024, w + 150); c.height = 104; this.asp = c.width / c.height;
    const W = c.width, H = c.height; g.beginPath(); g.roundRect(4, 6, W - 8, H - 16, 12); g.fillStyle = '#f4e9d0'; g.fill(); g.save(); g.clip(); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${120 + (i * 37) % 60},${90 + (i * 53) % 50},50,${0.03 + ((i * 7) % 5) * 0.012})`; g.fillRect((i * 97.3) % W, (i * 41.7) % H, 1 + (i % 4), 1 + (i % 3)); } g.restore();
    g.strokeStyle = 'rgba(90,60,34,.55)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(13, 15, W - 26, H - 34, 7); g.stroke();
    const gr = g.createRadialGradient(44, 42, 3, 50, 48, 23); gr.addColorStop(0, '#fff'); gr.addColorStop(0.28, color); gr.addColorStop(1, color); g.fillStyle = gr; g.beginPath(); g.arc(50, 48, 19, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,20,10,.5)'; g.lineWidth = 2; g.stroke();
    g.font = F; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(label, 88, 53); g.fillStyle = '#2d1d14'; g.fillText(label, 88, 51);
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const m = new THREE.ShaderMaterial({ uniforms: { tMap: { value: this.tex }, uK: this.uK, uAsp: { value: this.asp }, uInvExp: FX.uInvExp }, transparent: true, depthWrite: false, depthTest: false, vertexShader: /* glsl */`varying vec2 vUv; uniform float uAsp, uK; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = 0.0185 * -c.z * mix(0.7, 1.0, uK); c.xy += position.xy * vec2(uAsp, 1.0) * s; gl_Position = projectionMatrix * c; }`, fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform float uK, uInvExp; void main(){ vec4 t = texture2D(tMap, vUv); gl_FragColor = vec4(t.rgb * uInvExp * 0.82, t.a * uK * 0.96); }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 60;
  }
  set(x: number, y: number, z: number, k: number): void { this.mesh.position.set(x, y, z); this.uK.value = k; this.mesh.visible = k > 0.01; }
  dispose(): void { this.tex.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
