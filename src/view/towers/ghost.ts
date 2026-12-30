/** A tower that is only being considered: drawn like an engraver's pencil study, gold where the edges turn away. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import type { TowerId } from '@/sim/types';
import { Rig, design, stillFrame, type Variant } from './rig';

const VERT = /* glsl */`
attribute vec4 aCol; varying vec3 vN, vW; varying vec4 vC; varying vec3 vO;
#include <common>
#include <skinning_pars_vertex>
void main(){ vec3 objectNormal = normal; vec3 transformed = position; vC = aCol;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vO = transformed; vec4 w = modelMatrix*vec4(transformed, 1.); vW = w.xyz; vN = mat3(modelMatrix)*objectNormal; gl_Position = projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */`
uniform float uA, uTime, uH, uP, uS; uniform vec3 uSkyMid, uSunColor, uTint; varying vec3 vN, vW, vO; varying vec4 vC;
void main(){
  float show = smoothstep(0., .12, uA*1.15 - vO.y/uH); if (show < .01) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N; float e = 1. - abs(dot(N, V)); float hatch = sin((gl_FragCoord.x + gl_FragCoord.y)*1.1)*.5 + .5;
  float sh = dot(N, normalize(vec3(.4,.8,.45)))*.5 + .5, edge = smoothstep(.45, .95, e); vec3 lc = uSkyMid*.55 + uSunColor*.2 + .12;
  vec3 c = mix(vec3(dot(vC.rgb, vec3(.33))), vC.rgb, .55); c = c*c*lc*(.55 + .7*sh); c *= mix(.72, 1., mix(hatch, 1., smoothstep(.3,.7,sh)));
  float band = fract(vW.y*.22 - uTime*.22); band = smoothstep(.86,.98,band)*smoothstep(1.,.98,band);
  float yy = vO.y/uH, made = uP > .001 ? smoothstep(.015, -.015, yy - uP) : 0., rim = uP > .001 ? exp(-abs(yy - uP)*uH*9.) : 0.; c = mix(c, uTint*(.25 + .7*sh)*lc*1.5, made*.55); float a = (.38 + .42*edge + .25*band + .3*made)*show*uA; a = min(a, .95); gl_FragColor = vec4(c*a + uTint*(edge*.55 + band*.7 + rim*1.4)*uA*show, a)*uS;
}`;
const pre = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'uniform float uA, uH; varying vec3 vO; void main(){ if (uA*1.15 - vO.y/uH < .02) discard; gl_FragColor = vec4(0.); }', colorWrite: false, uniforms: { uA: { value: 0 }, uH: { value: 4 } } });

export class Ghost {
  readonly group = new THREE.Group(); private rig: Rig | null = null; private key = ''; private a = 0; private u = { uA: { value: 0 }, uH: { value: 4 }, uP: { value: 0 }, uS: { value: 1 }, uTint: { value: new THREE.Color('#ffc46a') } }; private m: THREE.ShaderMaterial; private p: THREE.ShaderMaterial;
  constructor() {
    this.p = pre.clone(); this.p.uniforms = { uA: this.u.uA, uH: this.u.uH };
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...this.u, uTime: U.uTime, uSkyMid: U.uSkyMid, uSunColor: U.uSunColor } });
  }
  /** 0..1 how much of it has been paid for */ progress = 0; strength = 1;
  /** `over`: drawn on top of a standing tower, so only the parts that are new show */
  show(type: TowerId, v: Variant, x: number, y: number, z: number, yaw: number, over = false): void {
    for (const m of [this.m, this.p]) { m.polygonOffset = over; m.polygonOffsetFactor = 1.5; m.polygonOffsetUnits = 24; }
    const k = `${type}${v}@${x.toFixed(1)},${z.toFixed(1)}`; if (k === this.key) return; this.clear(); this.key = k; this.a = 0.02;
    const d = design(type, v), r = (this.rig = new Rig(d, false)); this.u.uH.value = Math.max(1, d.height); r.solid.material = this.m; r.solid.layers.set(LAYER.FX); r.solid.renderOrder = -2;
    const q = r.solid.clone(); q.material = this.p; q.skeleton = r.solid.skeleton; q.bindMode = r.solid.bindMode; q.renderOrder = -3; q.layers.set(LAYER.FX); r.root.add(q); if (r.glass) { r.glass.layers.set(LAYER.FX); r.glass.material = this.m; r.glass.renderOrder = -1; }
    r.root.position.set(x, y, z); r.root.rotation.y = yaw; r.root.updateMatrixWorld(true); this.group.add(r.root);
  }
  clear(): void { this.rig?.dispose(); this.rig = null; this.key = ''; }
  update(dt: number, t: number, night: number): void { const r = this.rig; if (!r) return; this.a = Math.min(1, this.a + dt * 4.5); this.u.uA.value = this.a; this.u.uS.value = this.strength; this.u.uP.value = this.progress; r.resetPose(); r.d.anim(r, stillFrame({ t, spin: t, aim: 0, night, dt }), null); r.update(); }
  dispose(): void { this.clear(); this.m.dispose(); this.p.dispose(); }
}
