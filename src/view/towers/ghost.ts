/** A tower that is only being considered: a pale cut-out of light with a bright rim. While coins are poured, the real colours rise in it like water in a glass. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import type { TowerId } from '@/sim/types';
import { soon } from './ahead';
import { Rig, design, stillFrame, type Variant } from './rig';

const VERT = /* glsl */`
attribute vec4 aCol, aEdge; varying vec3 vN, vW, vO; varying vec4 vC, vG;
#include <common>
#include <skinning_pars_vertex>
void main(){ vec3 objectNormal = normal; vec3 transformed = position; vC = aCol; vG = aEdge*(1./4096.);
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vO = transformed; vec4 w = modelMatrix*vec4(transformed, 1.); vW = w.xyz; vN = mat3(modelMatrix)*objectNormal; gl_Position = projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */`
${CEL_GLSL}
uniform float uA, uTime, uH, uP, uS; uniform vec3 uTint; varying vec3 vN, vW, vO; varying vec4 vC, vG;
void main(){
  float show = step(vO.y/uH, uA*1.15); if (show < .5) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N; float e = 1. - abs(dot(N, V)), fw = max(fwidth(e), .02), rim = smoothstep(.62 - fw, .62 + fw, e);
  float lit = celRamp(celForm(dot(N, uCelDir))), yy = vO.y/uH, wave = uP > .001 && uP < .999 ? .012*sin(vW.x*5. + uTime*5.) + .008*sin(vW.z*7. - uTime*4.) : 0., aw = max(fwidth(yy), .001), made = uP > .001 ? 1. - smoothstep(-aw, aw, yy - uP - wave) : 0., line = uP > .001 ? 1. - smoothstep(.012, .012 + aw, abs(yy - uP - wave)) : 0.;
  vec3 c = vC.rgb*vC.rgb*(vC.rgb*.25 + .75), own = celPaint(c, lit, .5), pale = uTint*mix(uCelShade, uCelKey, .35 + .65*lit)*.8 + uCelSky*.22; float g = min(vG.z - abs(vG.x), vG.w - abs(vG.y)), gw = max(fwidth(g), .001), ln = 1. - smoothstep(.03, .03 + gw, g);
  float band = step(.90, fract(vW.y*.30 - uTime*.30)); vec3 gh = pale + uCelGlint*(rim*.55 + ln*.16 + band*.16); float a = .34 + .10*lit + .50*rim + .22*ln + .16*band;
  vec3 col = mix(gh, own + uCelGlint*rim*.25, made); a = mix(min(a, .92), .96, made); col = mix(col, uCelGlint*vec3(1.2, 1.0, .55), line); a = max(a, line); gl_FragColor = vec4(col*a, a)*uS;
}`;
const PRE = 'uniform float uA, uH; varying vec3 vO; void main(){ if (vO.y/uH > uA*1.15) discard; gl_FragColor = vec4(0.); }';

export class Ghost {
  readonly group = new THREE.Group(); private rig: Rig | null = null; private key = ''; private a = 0; private f = stillFrame(); private u = { uA: { value: 0 }, uH: { value: 4 }, uP: { value: 0 }, uS: { value: 1 }, uTint: { value: new THREE.Color('#cfeaff') } }; private m: THREE.ShaderMaterial; private p: THREE.ShaderMaterial;
  constructor() {
    this.p = new THREE.ShaderMaterial({ name: 'ghost-depth', vertexShader: VERT, fragmentShader: PRE, colorWrite: false, uniforms: { uA: this.u.uA, uH: this.u.uH } });
    this.m = new THREE.ShaderMaterial({ name: 'ghost', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...CEL_UNIFORMS, ...this.u, uTime: U.uTime } });
  }
  /** 0..1 how much of it has been paid for */ progress = 0; strength = 1;
  /** `over`: drawn on top of a standing tower, so only the parts that are new show. A design that nobody has made yet is asked for, and shows some frames later; `now` = make it on the spot */
  show(type: TowerId, v: Variant, x: number, y: number, z: number, yaw: number, over = false, now = false): void {
    for (const m of [this.m, this.p]) { m.polygonOffset = over; m.polygonOffsetFactor = 1.5; m.polygonOffsetUnits = 24; }
    const k = `${type}${v}@${x.toFixed(1)},${z.toFixed(1)}`; if (k === this.key) return; this.clear(); if (!now && !soon(type, v)) return; this.key = k; this.a = 0.02;
    const d = design(type, v), r = (this.rig = new Rig(d, false)); this.u.uH.value = Math.max(1, d.height); r.solid.material = this.m; r.solid.layers.set(LAYER.FX); r.solid.renderOrder = -2;
    const q = r.solid.clone(); q.material = this.p; q.skeleton = r.solid.skeleton; q.bindMode = r.solid.bindMode; q.renderOrder = -3; q.layers.set(LAYER.FX); r.root.add(q); if (r.glass) { r.glass.layers.set(LAYER.FX); r.glass.material = this.m; r.glass.renderOrder = -1; }
    r.root.position.set(x, y, z); r.root.rotation.y = yaw; r.root.updateMatrixWorld(true); this.group.add(r.root);
  }
  clear(): void { this.rig?.dispose(); this.rig = null; this.key = ''; }
  update(dt: number, t: number, night: number): void { const r = this.rig; if (!r) return; this.a = Math.min(1, this.a + dt * 5); this.u.uA.value = this.a; this.u.uS.value = this.strength; this.u.uP.value = this.progress; const f = this.f; f.t = f.spin = t; f.aim = 0; f.night = night; f.dt = dt; r.resetPose(); r.d.anim(r, f, null); r.update(); }
  dispose(): void { this.clear(); this.m.dispose(); this.p.dispose(); }
}
