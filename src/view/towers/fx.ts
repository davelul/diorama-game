/** Everything on a tower that is light, spark, smoke or music: two instanced draw calls (ribbons and sprites) for all towers together. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { noiseTexture } from './surf';
import { vfxSettings } from '../fx/common';

export const R = { BEAM: 0, ARC: 1, SMOKE: 2, FIELD: 3, RAINBOW: 4, THREAD: 5, WIDEBEAM: 6 } as const;
export const Q = { GLOW: 0, FLARE: 1, CORONA: 2, NOTE: 3, PUFF: 4, SCORCH: 5, STAR: 6, ZZZ: 7, SPARK: 8, MOTE: 9 } as const;
type V = { x: number; y: number; z: number };
const MAXR = 220, MAXQ = 420, SEG = 26;

const RV = /* glsl */`
attribute vec4 iA, iB, iC, iD, iE; varying vec2 vUv; varying vec4 vD; varying vec4 vE; varying float vLen;
uniform float uTime; uniform sampler2D tNz;
float hs(float n){ return fract(sin(n)*43758.5453); }
vec3 bez(float t){ float u = 1. - t; return iA.xyz*u*u + iC.xyz*2.*u*t + iB.xyz*t*t; }
vec3 disp(float t, float st){
  vec3 d = vec3(0.); vec3 ax = normalize(iB.xyz - iA.xyz + 1e-4), s = normalize(cross(ax, vec3(.31,.9,.29))), q = cross(ax, s);
  if (st < 1.5 && st > .5) { float k = floor(uTime*22. + iE.y*7.); float env = sin(3.14159*t); vec4 n = textureLod(tNz, vec2(t*.9 + hs(k + iE.y)*3., hs(k*1.7 + iE.y)), 0.) - .5; vec4 n2 = textureLod(tNz, vec2(t*3.1 + hs(k*2.3)*3., hs(k + 9.1)), 0.) - .5; d = (s*(n.r*1.3 + n2.g*.4) + q*(n.b*1.1 + n2.r*.4))*env*iE.w; }
  else if (st > 1.5 && st < 2.5) { float g = t*t; float a = uTime*.9 + iE.y*6.28; d = vec3(sin(a*1.1 - t*5.2 + iE.y*3.), 0., cos(a*.8 - t*4.3))*g*iE.w + vec3(sin(a*2.3 - t*11.), 0., cos(a*2.1 - t*9.))*g*iE.w*.25; }
  return d;
}
void main(){
  float t = position.x, side = position.y; vec3 p = bez(t) + disp(t, iE.x), p2 = bez(min(1., t + .02)) + disp(min(1., t + .02), iE.x), p1 = bez(max(0., t - .02)) + disp(max(0., t - .02), iE.x);
  vec3 T = normalize(p2 - p1 + 1e-5), W = normalize(cross(T, cameraPosition - p)); float w = mix(iC.w, iE.z, t);
  if (iE.x > 1.5 && iE.x < 2.5) w = mix(iC.w, iE.z, t*t*(3. - 2.*t));
  p += W*side*w; vUv = vec2(t, side); vD = iD; vE = iE; vLen = distance(iA.xyz, iB.xyz); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
const RF = /* glsl */`
varying vec2 vUv; varying vec4 vD; varying vec4 vE; varying float vLen; uniform float uTime; uniform sampler2D tNz; uniform vec3 uSkyMid, uSunColor;
vec3 spec(float x){ x = clamp(x, 0., 1.); vec3 c = clamp(vec3(abs(x*6. - 3.) - 1., 2. - abs(x*6. - 2.), 2. - abs(x*6. - 4.)), 0., 1.); return mix(c, vec3(1.), .12); }
void main(){
  float t = vUv.x, s = vUv.y, a = abs(s), I = vD.a; int k = int(vE.x + .5); vec3 c = vec3(0.); float al = 0.;
  if (k == 0 || k == 6) {
    float core = exp(-a*a*(k == 6 ? 9. : 26.)), halo = exp(-a*a*3.6)*(1. - a); float n = texture2D(tNz, vec2(t*vLen*.12 - uTime*1.3, s*.35 + vE.y)).r, m = texture2D(tNz, vec2(t*vLen*.35 - uTime*.6, s*.8 + vE.y*3.)).g;
    float ends = smoothstep(0., .04, t)*smoothstep(1., .985, t); c = (vD.rgb*halo*(.55 + .6*n) + mix(vD.rgb, vec3(1.,.96,.86), .75)*core*(2.0 + .8*n))*I*ends; c += vD.rgb*halo*smoothstep(.78,.95,m)*2.2*I*ends;
  } else if (k == 1) { float core = exp(-a*a*60.), halo = exp(-a*a*5.)*(1. - a); c = (mix(vD.rgb, vec3(1.), .8)*core*5. + vD.rgb*halo*1.1)*I; }
  else if (k == 2) {
    float n = texture2D(tNz, vec2(s*.22 + vE.y, t*.55 - uTime*.16)).r, n2 = texture2D(tNz, vec2(s*.5 - vE.y, t*1.5 - uTime*.31)).r;
    float edge = 1. - smoothstep(.15, 1., a + (n2 - .5)*.7), body = smoothstep(.30, .78, n*.65 + n2*.45)*edge, sheet = exp(-pow((a - .55 + .3*n)*5., 2.))*.5; al = (body + sheet*edge)*smoothstep(0., .05, t)*pow(1. - t, 1.15)*I; al = clamp(al, 0., .92); c = vD.rgb*(uSkyMid*.75 + uSunColor*.16 + vec3(.02))*al;
  } else if (k == 3) { float d = fract(t*vLen*.9 - uTime*1.1 + vE.y); float dash = smoothstep(.0,.25,d)*smoothstep(1.,.45,d); c = vD.rgb*exp(-a*a*9.)*dash*I*sin(3.14159*t)*1.6; }
  else if (k == 4) { float ends = smoothstep(0., .1, t)*smoothstep(1., .75, t); c = spec(.02 + (s*.5 + .5)*.86)*exp(-pow(a, 6.)*3.)*ends*I*(1. - a*.4); }
  else { al = (1. - smoothstep(.55, 1., a))*I; c = vD.rgb*(uSkyMid*.8 + uSunColor*.2)*al*(1.15 - .5*a); }
  if (max(max(c.r, c.g), max(c.b, al)) < .002) discard; gl_FragColor = vec4(c, al);
}`;
const QV = /* glsl */`
attribute vec4 iP, iC, iS; varying vec2 vUv; varying vec4 vC; varying vec4 vS; varying float vZ; uniform float uTime;
void main(){ vUv = position.xy; vC = iC; vS = iS; vec4 mv; float r = iS.z, cs = cos(r), sn = sin(r); vec2 q = mat2(cs, sn, -sn, cs)*position.xy*iP.w;
  if (iS.x > 4.5 && iS.x < 5.5) mv = viewMatrix*vec4(iP.xyz + vec3(q.x, 0., q.y), 1.); else { mv = viewMatrix*vec4(iP.xyz, 1.); mv.xy += q; mv.z += iS.w; }
  vZ = -mv.z;  gl_Position = projectionMatrix*mv; }`;
const QF = /* glsl */`
varying vec2 vUv; varying vec4 vC; varying vec4 vS; varying float vZ; uniform sampler2D tOpaqueDepth; uniform vec2 uCamNearFar, uResolution; uniform float uTime; uniform sampler2D tNz, tGl; uniform vec3 uSkyMid, uSunColor;
void main(){
  int k = int(vS.x + .5); float d = length(vUv), I = vC.a; vec3 c = vec3(0.); float al = 0.; float an = atan(vUv.y, vUv.x);
  if (d > 1. && k != 3 && k != 7) discard;
  if (k == 0) c = vC.rgb*I*(exp(-d*d*7.)*1.2 + pow(1. - d, 3.)*.5);
  else if (k == 1) { float r = pow(abs(cos(an*3. + vS.y)), 40.) + .7*pow(abs(cos(an*4. + 1.3 + vS.y*2.)), 60.); c = vC.rgb*I*(exp(-d*d*40.)*3. + exp(-d*6.)*.9 + r*pow(1. - d, 2.5)*.8) + vec3(1.,.95,.85)*exp(-d*d*90.)*I*3.; }
  else if (k == 2) { float t = floor(uTime*18.) + vS.y*31.; float n = texture2D(tNz, vec2(an*.159*2. + fract(t*.37)*3., fract(t*.173) + d*.12)).r; float n3 = texture2D(tNz, vec2(an*.159*5. - fract(t*.61)*5., fract(t*.29) + d*.25)).r; float sp = smoothstep(.5, .95, n*.6 + n3*.55)*exp(-d*4.5)*smoothstep(.1, .22, d)*pow(1. - d, 1.5); c = vC.rgb*I*(sp*2.2 + exp(-pow((d - .24)*8., 2.))*.55 + exp(-d*d*9.)*.55); }
  else if (k == 3 || k == 7 || k == 6) { float col = k == 3 ? mod(floor(vS.y*7.), 2.) : k == 7 ? 2. : 3.; vec2 uv = vUv*.5 + .5; float g = texture2D(tGl, vec2((clamp(uv.x, .01, .99) + col)*.25, uv.y)).a, gs = texture2D(tGl, vec2((clamp(uv.x, .01, .99) + col)*.25, uv.y), 3.).a; al = g*I*.95; c = vC.rgb*(.30 + uSkyMid*.35 + uSunColor*.12)*al + vC.rgb*gs*I*.20; }
  else if (k == 4) { float n = texture2D(tNz, vUv*.28 + vS.y).r, n2 = texture2D(tNz, vUv*.7 - vS.y + uTime*.05).r; float rf = max(0., 1. - d*d); al = smoothstep(.95, .1, d + (n - .5)*1.0 + (n2 - .5)*.35)*rf*sqrt(rf)*I; { float n0 = uCamNearFar.x, f0 = uCamNearFar.y, z = texture2D(tOpaqueDepth, gl_FragCoord.xy/uResolution).r; al *= clamp(((n0*f0)/(f0 - z*(f0 - n0)) - vZ)*2.2, 0., 1.); } vec3 N = normalize(vec3(vUv + (n2 - .5)*.8, 1.)); c = vC.rgb*(uSkyMid*(.65 + .35*N.y) + uSunColor*.16*(.6 + .4*N.y))*al; }
  else if (k == 5) { float n = texture2D(tNz, vUv*.5 + vS.y).r; c = vC.rgb*I*(exp(-d*d*9.)*2.5 + smoothstep(.45,.8,n)*exp(-d*3.)*1.1); }
  else if (k == 8) { c = mix(vC.rgb, vec3(1.), exp(-d*d*20.))*I*(exp(-abs(vUv.x)*5. - abs(vUv.y)*30.) + exp(-abs(vUv.y)*5. - abs(vUv.x)*30.))*(1. - d)*3.; }
  else { c = vC.rgb*I*exp(-d*d*9.)*2.; }
  if (max(max(c.r, c.g), max(c.b, al)) < .002) discard; gl_FragColor = vec4(c, al);
}`;
/** glyphs: ♪ ♫ z ★ — drawn, not typed */
function glyphs(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  const head = (x: number, y: number): void => { g.beginPath(); g.ellipse(x, y, 17, 12.5, -0.45, 0, 7); g.fill(); };
  head(50, 96); g.lineWidth = 7; g.beginPath(); g.moveTo(64, 92); g.lineTo(64, 20); g.stroke(); g.beginPath(); g.moveTo(64, 18); g.bezierCurveTo(70, 44, 100, 44, 92, 78); g.bezierCurveTo(92, 58, 76, 54, 64, 48); g.fill();
  head(128 + 36, 98); head(128 + 88, 88); g.beginPath(); g.moveTo(128 + 50, 94); g.lineTo(128 + 50, 30); g.lineTo(128 + 102, 18); g.lineTo(128 + 102, 84); g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(128 + 52, 34); g.lineTo(128 + 100, 23); g.stroke();
  g.lineWidth = 13; g.beginPath(); g.moveTo(256 + 36, 34); g.lineTo(256 + 92, 34); g.lineTo(256 + 36, 96); g.lineTo(256 + 94, 96); g.stroke();
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 50; g.lineTo(384 + 64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const blend = { transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide } as const;

export class TowerFx {
  readonly group = new THREE.Group();
  private rb: THREE.Mesh; private qd: THREE.Mesh; private ra: THREE.InstancedBufferAttribute[]; private qa: THREE.InstancedBufferAttribute[]; private rn = 0; private qn = 0;
  constructor() {
    const pos: number[] = [], ix: number[] = []; for (let i = 0; i <= SEG; i++) { pos.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); this.ra = ['iA', 'iB', 'iC', 'iD', 'iE'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.qa = ['iP', 'iC', 'iS'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXQ * 4), 4); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(n, a); return a; });
    const un = { uTime: U.uTime, tNz: { value: noiseTexture() }, uSkyMid: U.uSkyMid, uSunColor: U.uSunColor };
    this.rb = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: RV, fragmentShader: RF, uniforms: un, ...blend })); this.qd = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: QF, uniforms: { ...un, tGl: { value: glyphs() }, tOpaqueDepth: U.tOpaqueDepth, uCamNearFar: U.uCamNearFar, uResolution: U.uResolution }, ...blend }));
    for (const m of [this.rb, this.qd]) { m.frustumCulled = false; m.renderOrder = 5; m.layers.set(LAYER.FX); this.group.add(m); }
  }
  begin(): void { this.rn = this.qn = 0; }
  /** ribbon A→B with bezier control C; w0/w1 half widths; amp = wobble */
  ribbon(style: number, a: V, b: V, c: V | null, w0: number, w1: number, col: THREE.Color, I: number, seed = 0, amp = 0): void {
    if (this.rn >= MAXR || I <= 0.003) return; const i = this.rn++ * 4, [A, B, C, D, E] = this.ra.map((q) => q.array as Float32Array);
    A[i] = a.x; A[i + 1] = a.y; A[i + 2] = a.z; B[i] = b.x; B[i + 1] = b.y; B[i + 2] = b.z; C[i] = c ? c.x : (a.x + b.x) / 2; C[i + 1] = c ? c.y : (a.y + b.y) / 2; C[i + 2] = c ? c.z : (a.z + b.z) / 2; C[i + 3] = w0; D[i] = col.r; D[i + 1] = col.g; D[i + 2] = col.b; D[i + 3] = I; E[i] = style; E[i + 1] = seed; E[i + 2] = w1; E[i + 3] = amp;
  }
  /** `lift` pulls the quad toward the camera so glows are not cut by their source */
  sprite(style: number, p: V, size: number, col: THREE.Color, I: number, seed = 0, rot = 0, lift = 0): void {
    if (this.qn >= MAXQ || I <= 0.003) return; if (vfxSettings.reduceFlashes && (style === Q.FLARE || style === Q.CORONA)) I = Math.min(I * 0.4, 0.5); const i = this.qn++ * 4, [P, C, S] = this.qa.map((q) => q.array as Float32Array);
    P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; P[i + 3] = size; C[i] = col.r; C[i + 1] = col.g; C[i + 2] = col.b; C[i + 3] = I; S[i] = style; S[i + 1] = seed; S[i + 2] = rot; S[i + 3] = lift;
  }
  end(): void {
    for (const [m, l, n] of [[this.rb, this.ra, this.rn], [this.qd, this.qa, this.qn]] as const) { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n; m.visible = n > 0; for (const a of l) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = n > 0; } }
  }
  dispose(): void { for (const m of [this.rb, this.qd]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
