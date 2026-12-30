/**
 * What happens to the whole picture: the room changes tone around somebody's great moment, speed lines run in from the edge,
 * the edge tears red on the side where the Lamp was hit, rays of dawn stand behind the Lamp when it is over.
 * Two quads over the whole screen, below and above the other effects, asleep (not drawn) nearly all the time.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, col, fxUniforms, vfxSettings, len2 } from './common';

const VERT = /* glsl */`varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = vec4(position.xy, 0., 1.); }`;
const LOW = /* glsl */`
varying vec2 vQ; ${FX_PARS}${FX_FRAG}
uniform mat4 uUnproj; uniform vec4 uTone, uHole, uRays; uniform vec3 uRayC; uniform vec4 uAt; uniform float uAspect;
void main(){
  vec4 o = vec4(0.);
  if (uTone.a > 0.) { // the room takes one colour; a hard circle round the one who acts keeps its own
    float dz = sceneDepth(); vec4 h = uUnproj * vec4(vQ, 1., 1.); vec3 dir = h.xyz / h.w - cameraPosition, fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vec3 P = cameraPosition + dir * (dz / dot(dir, fwd));
    vec2 q = P.xz - uHole.xz; float an = atan(q.y, q.x), d = uHole.w * (1. + .035 * sin(an * 9. + uFx * 3.) + .02 * sin(an * 23. - uFx * 5.)) - length(q), in_ = clamp(d / max(fwidth(length(q)), .002) + .5, 0., 1.); // only the ground and the room take it: whatever stands on the board (heroes, pests, towers, the Lamp) keeps its own colours
    vec3 gr = ground3(P.xz); float stands = step(0., boundD(P.xz)) * step(.3, P.y - max(gr.r, gr.g)), a = uTone.a * (1. - in_) * (1. - stands); o = vec4(celGlow(uTone.rgb) * a, a); }
  if (uRays.x > 0.) { vec2 d = (vQ - uAt.xy) * vec2(uAspect, 1.); float r = length(d), an = atan(d.y, d.x), N = 14., u = (an / TAU + .5) * N + uFx * .10, f = abs(fract(u) - .5), w = mix(.05, .15, h11(mod(floor(u), N) + 3.)), aa = N / TAU / max(r, .05) * fwidth(r) , ray = clamp((w - f) / max(aa, .002) + .5, 0., 1.) * step(r, uRays.y) * step(.06, r); float a = ray * uRays.x * .30 * (1. - smoothstep(.10, 1.05, r)); vec4 l = vec4(celGlow(uRayC) * a, a); o = o * (1. - a) + l; }
  if (o.a < .003) discard; gl_FragColor = o;
}`;
const TOP = /* glsl */`
varying vec2 vQ; ${FX_PARS}${FX_FRAG}
uniform vec4 uLines, uAt2, uAt3, uEdge, uEdgeC; uniform vec3 uLineC; uniform float uAspect;
void main(){
  vec4 o = vec4(0.); float tw = floor(uFx * 12.);
  float e = max(abs(vQ.x), abs(vQ.y)), px = fwidth(vQ.y);                              // e = 1 at the edge of the picture; widths are measured across the line, so nothing swells with distance
  if (uLines.x > 0.) { // lines run in from the edge toward the one who acts, never across the middle
    vec2 d = (vQ - uAt2.xy) * vec2(uAspect, 1.); float r = length(d), u = (atan(d.y, d.x) / TAU + .5) * 110., id = floor(u), h = h11(id + tw * 7.3), h2 = h11(id * 1.7 + tw * 3.1), e0 = .80 + .16 * h2 + uLines.y * .22, t = clamp((e - e0) / max(1.03 - e0, .01), 0., 1.);
    float a = clamp(((.0025 + .016 * h) * t - abs(fract(u) - .5) * TAU / 110. * r) / px + .5, 0., 1.) * step(.001, t) * step(.4, h11(id * 3.3 + tw)) * uLines.x; o = vec4(celGlow(uLineC) * a, a); }
  if (uEdge.z > 0.) { // spikes from the edge that all point at the Lamp, deepest on its side
    vec2 d = (vQ - uAt3.xy) * vec2(uAspect, 1.); float r = length(d), u = (atan(d.y, d.x) / TAU + .5) * 72., id = floor(u), h = h11(id + uEdge.w * 5.1), h2 = h11(id * 1.9 + uEdge.w * 2.3), side = dot(normalize(vQ * vec2(uAspect, 1.) + 1e-4), uEdge.xy) * .5 + .5, s = mix(.62, .22 + 1.15 * side * side, uAt3.z);
    float e0 = 1. - uEdge.z * s * (.05 + .16 * h2 * h2), t = clamp((e - e0) / max(1. - e0, .001), 0., 1.), w = TAU / 72. * r * (.12 + .46 * t) * step(.001, t) * (.6 + .4 * h), f = abs(fract(u) - .5) * TAU / 72. * r;
    float a = clamp((w - f) / px + .5, 0., 1.) * step(.001, t), b = clamp((w * .62 - f) / px + .5, 0., 1.) * step(.45, t); vec4 l = vec4(celGlow(mix(uEdgeC.rgb, uEdgeC.rgb * vec3(.42, .12, .35), b)) * a, a) * uEdgeC.a; o = o * (1. - l.a) + l; }
  if (o.a < .003) discard; gl_FragColor = o;
}`;

export class Overlay {
  private low: THREE.Mesh; private top: THREE.Mesh; private at = new THREE.Vector3(); private v = new THREE.Vector3();
  private u = { uUnproj: { value: new THREE.Matrix4() }, uTone: { value: new THREE.Vector4() }, uHole: { value: new THREE.Vector4() }, uRays: { value: new THREE.Vector4() }, uRayC: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector4() }, uAspect: { value: 1.78 }, uLines: { value: new THREE.Vector4() }, uAt2: { value: new THREE.Vector4() }, uAt3: { value: new THREE.Vector4() }, uLineC: { value: new THREE.Vector3() }, uEdge: { value: new THREE.Vector4() }, uEdgeC: { value: new THREE.Vector4() } };
  private kept = new THREE.Vector4(); private keepC = new THREE.Color(); private keepA = 0; private beat = false; private toneT = 9; private toneD = 1; private toneA = 0; private hole = 5; private lineT = 9; private lineD = 1; private lineA = 0; private lineP = new THREE.Vector3(); private edgeT = 9; private edgeD = 1; private edgeA = 0; private edgeP = new THREE.Vector3(); private rayT = 9; private rayD = 1; private rayP = new THREE.Vector3();
  constructor(scene: THREE.Scene, private cam: THREE.PerspectiveCamera) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mk = (f: string, order: number, name: string): THREE.Mesh => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: fxUniforms(this.u), vertexShader: VERT, fragmentShader: f, name })); m.name = name; m.frustumCulled = false; m.renderOrder = order; m.layers.set(LAYER.FX); m.visible = false; scene.add(m); return m; };
    this.low = mk(LOW, 5, 'fx-tone'); this.top = mk(TOP, 88, 'fx-edge'); this.low.onBeforeRender = () => { this.u.uUnproj.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); }; // the camera may have moved since update()
  }
  /**
   * The room takes one colour, except `hole` units round (x,y,z). A stronger one that is still running wins.
   * dur = 0: a beat. Full for 0.15 s, below 15 % of that after 0.35 s, gone after 0.6 s; not shown at all with reduced effects. dur > 0: stays that long (a boss at its gate, the Lamp going out).
   */
  tone(x: number, y: number, z: number, color: string, strength: number, dur: number, hole = 5): void { const beat = dur <= 0; if (beat && vfxSettings.reduceFlashes || this.toneT < this.toneD && this.toneA > strength) return; this.beat = beat; const c = col(color); this.at.set(x, y, z); this.toneA = strength * (vfxSettings.reduceFlashes ? 0.5 : 1); this.toneT = 0; this.toneD = beat ? 0.6 : dur; this.hole = hole; this.u.uTone.value.set(c.r, c.g, c.b, 0); }
  /** a darkness that stays: to be called every frame, with the hole wherever somebody carries a light (Night Swarm's lights-out). Shorter tones go over it while they are stronger. */
  keep(x: number, y: number, z: number, color: string, strength: number, hole: number): void { this.kept.set(x, y, z, hole); this.keepC.copy(col(color)); this.keepA = strength; }
  /** speed lines from the edge of the picture toward (x,y,z) */
  lines(x: number, y: number, z: number, color: string, strength: number, dur: number): void { if (vfxSettings.reduceFlashes) return; const c = col(color); this.lineP.set(x, y, z); this.lineA = strength; this.lineT = 0; this.lineD = dur; this.u.uLineC.value.set(c.r, c.g, c.b); }
  /** the edge of the picture tears, deepest toward (x,y,z). Repeated calls refresh instead of piling up. */
  edge(x: number, y: number, z: number, color: string, strength: number, dur = 0.55): void { const c = col(color); if (this.edgeT < this.edgeD * 0.5 && this.edgeA >= strength) { this.edgeT = Math.min(this.edgeT, this.edgeD * 0.3); return; } this.edgeP.set(x, y, z); this.edgeA = strength; this.edgeT = 0; this.edgeD = dur; this.u.uEdgeC.value.set(c.r, c.g, c.b, vfxSettings.reduceFlashes ? 0.55 : 0.95); this.u.uEdge.value.w += 1; }
  /** rays of dawn standing behind (x,y,z) */
  rays(x: number, y: number, z: number, color: string, dur: number): void { const c = col(color); this.rayP.set(x, y, z); this.rayT = 0; this.rayD = dur; this.u.uRayC.value.set(c.r, c.g, c.b); }
  /** on screen, −1..1; behind the camera it is thrown to the edge */
  private scr(p: THREE.Vector3): THREE.Vector3 { const v = this.v.copy(p).applyMatrix4(this.cam.matrixWorldInverse), back = v.z > -0.1; v.z = Math.min(v.z, -0.1); v.applyMatrix4(this.cam.projectionMatrix); if (back) v.multiplyScalar(3); return v; }
  update(dt: number): void {
    const u = this.u; u.uAspect.value = this.cam.aspect; let low = false, top = false;
    if (this.toneT < this.toneD) { this.toneT += dt; const k = this.toneT / this.toneD, t = this.toneT, a = this.beat ? (t < 0.15 ? Math.min(1, t / 0.03) : t < 0.35 ? 0.12 + 0.88 * (1 - (t - 0.15) / 0.2) ** 2 : 0.12 * Math.max(0, (0.6 - t) / 0.25)) : Math.min(1, t / 0.07) * (1 - Math.max(0, (k - 0.6) / 0.4) ** 2); u.uTone.value.w = Math.max(0, this.toneA * a); u.uHole.value.set(this.at.x, this.at.y, this.at.z, this.hole * (0.55 + 0.45 * (1 - Math.pow(1 - Math.min(1, k * 2.5), 3)))); low = u.uTone.value.w > 0.004; } else u.uTone.value.w = 0;
    if (this.keepA > u.uTone.value.w) { const c = this.keepC, q = this.kept; u.uTone.value.set(c.r, c.g, c.b, this.keepA); u.uHole.value.copy(q); low = true; this.toneT = this.toneA > this.keepA ? this.toneT : 9; } this.keepA = 0;
    if (this.rayT < this.rayD) { this.rayT += dt; const k = this.rayT / this.rayD, s = this.scr(this.rayP); u.uAt.value.set(s.x, s.y, 0, 0); u.uRays.value.set(1 - Math.max(0, (k - 0.75) / 0.25), 0.2 + 3.2 * (1 - Math.pow(1 - Math.min(1, this.rayT / 0.9), 3)), 0, 0); low = true; } else u.uRays.value.x = 0;
    if (this.lineT < this.lineD) { this.lineT += dt; const k = this.lineT / this.lineD, s = this.scr(this.lineP); u.uAt2.value.set(s.x, s.y, 0, 0); u.uLines.value.set(k < 1 ? this.lineA : 0, Math.max(0, (k - 0.4) / 0.6), 0, 0); top = k < 1; } else u.uLines.value.x = 0;
    if (this.edgeT < this.edgeD) { this.edgeT += dt; const k = Math.min(1, this.edgeT / this.edgeD), s = this.scr(this.edgeP), x = s.x * this.cam.aspect, y = s.y, l = len2(x, y) || 1, off = Math.min(1, Math.max(0, (Math.max(Math.abs(s.x), Math.abs(s.y)) - 0.5) / 0.5)); u.uAt3.value.set(s.x, s.y, off, 0); u.uEdge.value.x = x / l; u.uEdge.value.y = y / l; u.uEdge.value.z = this.edgeA * (1 - k) * (1 - k); top = true; } else u.uEdge.value.z = 0;
    this.low.visible = low; this.top.visible = top;
  }
  dispose(): void { for (const m of [this.low, this.top]) { m.removeFromParent(); (m.material as THREE.Material).dispose(); } this.low.geometry.dispose(); }
}
