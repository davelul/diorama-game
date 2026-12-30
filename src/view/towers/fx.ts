/** Everything on a tower that is light, spark, smoke or music, drawn as flat hard-edged frames: two instanced draw calls (ribbons and pictures) for all towers together. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { brushTexture } from './paint';
import { vfxSettings } from '../fx/common';

/** ribbons. BEAM and WIDEBEAM: colour = rim, white-hot core · ARC lightning · SMOKE a curl that breaks into holes · DASH marching strokes · RAINBOW · THREAD silk, goo (thick) */
export const R = { BEAM: 0, ARC: 1, SMOKE: 2, DASH: 3, RAINBOW: 4, THREAD: 5, WIDEBEAM: 6 } as const;
/** pictures. All face the camera except RING, SCORCH and BLOB, which lie on the ground */
export const Q = { GLOW: 0, FLARE: 1, BURST: 2, NOTE: 3, PUFF: 4, SCORCH: 5, STAR: 6, ZZZ: 7, SPARK: 8, MOTE: 9, RING: 10, FLAKE: 11, HEART: 12, BLOB: 13, PETAL: 14, SWIRL: 15, HALO: 16, WEB: 17, GAUGE: 18 } as const;
type V = { x: number; y: number; z: number };
const MAXR = 260, MAXQ = 480, SEG = 22;

const RV = /* glsl */`
attribute vec4 iA, iB, iC, iD, iE; varying vec2 vUv; varying vec4 vD, vE; varying float vLen; uniform float uTime; uniform sampler2D tBrush;
float hs(float n){ return fract(sin(n)*43758.5453); }
vec3 bez(float t){ float u = 1. - t; return iA.xyz*u*u + iC.xyz*2.*u*t + iB.xyz*t*t; }
vec3 disp(float t, float st){
  vec3 d = vec3(0.), ax = normalize(iB.xyz - iA.xyz + 1e-4), s = normalize(cross(ax, vec3(.31,.9,.29))), q = cross(ax, s);
  if (st > .5 && st < 1.5) { // straight strokes between corners, a new drawing twelve times a second
    float k = floor(uTime*12. + iE.y*7.), n = 7., f = t*n, i = floor(f), u = fract(f), a = hs(i + k*3.1 + iE.y*17.) - .5, b = hs(i + 1. + k*3.1 + iE.y*17.) - .5, a2 = hs(i*2.7 + k*1.9 + iE.y) - .5, b2 = hs(i*2.7 + 2.7 + k*1.9 + iE.y) - .5; if (i < .5) a = a2 = 0.; if (i > n - 1.5) b = b2 = 0.; d = (s*mix(a, b, u) + q*mix(a2, b2, u))*2.*iE.w; }
  else if (st > 1.5 && st < 2.5) { float g = t*t, a = uTime*1.1 + iE.y*6.28; d = vec3(sin(a - t*5.2 + iE.y*3.), 0., cos(a*.8 - t*4.3))*g*iE.w; }
  return d;
}
void main(){
  float t = position.x, side = position.y; vec3 p = bez(t) + disp(t, iE.x), p2 = bez(min(1., t + .02)) + disp(min(1., t + .02), iE.x), p1 = bez(max(0., t - .02)) + disp(max(0., t - .02), iE.x);
  vec3 T = normalize(p2 - p1 + 1e-5), W = normalize(cross(T, cameraPosition - p)); float w = mix(iC.w, iE.z, t); if (iE.x > 1.5 && iE.x < 2.5) w = mix(iC.w, iE.z, t*t*(3. - 2.*t));
  p += W*side*w; vUv = vec2(t, side); vD = iD; vE = iE; vLen = distance(iA.xyz, iB.xyz); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
const RF = /* glsl */`
${CEL_GLSL}
varying vec2 vUv; varying vec4 vD, vE; varying float vLen; uniform float uTime; uniform sampler2D tBrush;
float in_(float e, float x){ return 1. - celStep(e, x, .01); }
void main(){
  float t = vUv.x, s = vUv.y, a = abs(s), I = vD.a, tw = floor(uTime*12.)/12.; int k = int(vE.x + .5); vec3 c = vec3(0.); float al = 0.;
  if (k == 0 || k == 6) { // body, white core, notches that run toward the target
    float n = texture2D(tBrush, vec2(s*.12 + vE.y, t*vLen*.10 - tw*1.9)).g, body = in_(.78 + .20*n, a), core = in_(k == 6 ? .50 : .40 + .10*n, a), ends = smoothstep(0., .03, t); al = body*ends; vec3 rim = mix(vD.rgb, vec3(1., .95, .75), in_(.66, a)*.35);
    if (k == 6) { float st = celStep(.62, texture2D(tBrush, vec2(s*.45, t*vLen*.05 - tw*.9)).g, .02); rim = mix(rim, vec3(1., .96, .72), st*.6); } c = mix(rim*1.15, vec3(1.35, 1.28, 1.05), core); al *= min(1., I*1.4); }
  else if (k == 1) { float body = in_(.95, a), core = in_(.45, a); al = body*min(1., I); c = mix(vD.rgb*1.1, vec3(1.35, 1.35, 1.4), core); }
  else if (k == 2) { // a tongue of smoke: solid near the bowl, torn at the end, shade on one side
    vec4 n = texture2D(tBrush, vec2(s*.10 + vE.y, t*.42 - uTime*.13)); float hole = n.r*.75 + n.b*.25, m = (1. - a) - smoothstep(.10, .85, t)*(.75 + .9*hole)*(1.25*t) - .05; al = celStep(.0, m, .012)*min(1., I)*celStep(.02, t, .01); float lit = celStep(.05, s*.8 + (n.r - .5)*.9 - .1, .02); c = celPaint(vD.rgb, lit, .5) + vD.rgb*uCelSky*.10; }
  else if (k == 3) { float d = fract(t*vLen*1.1 - uTime*1.2 + vE.y); al = in_(.62, max(a, abs(d - .5)*2.2 - .3))*I; c = vD.rgb*1.1; }
  else if (k == 4) { float q = floor((s*.5 + .5)*6.*.999); vec3 h = q < .5 ? vec3(1., .22, .30) : q < 1.5 ? vec3(1., .56, .18) : q < 2.5 ? vec3(1., .88, .25) : q < 3.5 ? vec3(.30, .86, .42) : q < 4.5 ? vec3(.25, .62, 1.) : vec3(.60, .38, 1.); al = I*(1. - smoothstep(.55, 1., t))*in_(.98, a); c = h; }
  else { al = in_(.92, a)*I; float hi = in_(.22, abs(s + .35)); c = celPaint(vD.rgb, step(.45, 1. - a*.5 + s*.3), .4)*(1. + hi*.35); }
  if (al < .004) discard; gl_FragColor = vec4(c*al, al);
}`;
const QV = /* glsl */`
attribute vec4 iP, iC, iS; varying vec2 vUv, vS2; varying vec4 vC, vS;
void main(){ vUv = position.xy; vC = iC; vS = iS; vec4 mv; float r = iS.z, cs = cos(r), sn = sin(r); vec2 q = mat2(cs, sn, -sn, cs)*position.xy*iP.w; vS2 = mat2(cs, sn, -sn, cs)*position.xy;
  bool flat_ = (iS.x > 4.5 && iS.x < 5.5) || (iS.x > 9.5 && iS.x < 10.5) || (iS.x > 12.5 && iS.x < 13.5);
  if (flat_) mv = viewMatrix*vec4(iP.xyz + vec3(q.x, 0., q.y), 1.); else { mv = viewMatrix*vec4(iP.xyz, 1.); mv.xy += q; mv.z += iS.w; }
  gl_Position = projectionMatrix*mv; }`;
const QF = /* glsl */`
${CEL_GLSL}
varying vec2 vUv, vS2; varying vec4 vC, vS; uniform float uTime; uniform sampler2D tBrush, tGl;
float in_(float e, float x){ return 1. - celStep(e, x, .01); }
/** star of n points, r2 = inner radius share: <0 inside */
float star(vec2 p, float n, float r2){ float a = atan(p.x, p.y), q = 6.2831853/n, d = length(p); a = abs(mod(a + q*.5, q) - q*.5); vec2 v = d*vec2(cos(a), sin(a)), A = vec2(1., 0.), B = r2*vec2(cos(q*.5), sin(q*.5)), e = B - A; return (e.x*(v.y - A.y) - e.y*(v.x - A.x))/length(e)*-1.; }
void main(){
  int k = int(vS.x + .5); float d = length(vUv), I = vC.a, al = 0., sd = vS.y; vec3 c = vC.rgb; if (d > 1. && k != 3 && k != 7) discard;
  if (k == 0) { float q = in_(.42, d)*.55 + in_(.70, d)*.28 + in_(.98, d)*.17; al = q*min(I, 1.); c *= al; gl_FragColor = vec4(c, al*.25); return; }                 // halo in three flat steps
  if (k == 1) { float s = star(vUv, 4., .20), s2 = star(mat2(.7071, .7071, -.7071, .7071)*vUv*1.5, 4., .26); al = max(1. - celStep(0., s, .01), 1. - celStep(0., s2, .01)); float core = max(1. - celStep(0., star(vUv*1.55, 4., .24), .01), in_(.24, d)); c = mix(c, vec3(1.35, 1.32, 1.2), core); al *= min(I, 1.); }
  else if (k == 2) { float f = floor(uTime*12. + sd*9.), an = f*1.9, n = 7. + mod(f, 3.); vec2 p = mat2(cos(an), -sin(an), sin(an), cos(an))*vUv; float w = .82 + .18*sin(atan(p.y, p.x)*3. + f), s = star(p/w, n, .46); al = (1. - celStep(0., s, .01))*min(I, 1.); c = mix(c, vec3(1.35, 1.3, 1.2), 1. - celStep(0., star(p/w*1.7, n, .5), .01)); }
  else if (k == 3 || k == 7) { float col = k == 3 ? mod(floor(sd*7.), 2.) : 2.; vec2 uv = vUv*.5 + .5; vec4 g = texture2D(tGl, vec2((clamp(uv.x, .01, .99) + col)*.25, uv.y)); al = smoothstep(.40, .60, g.a)*min(I, 1.); c = mix(c*vec3(.30, .22, .42), c*1.1, smoothstep(.40, .60, g.r)); }
  else if (k == 4) { // round cel puff: a few lobes, a light top, a shaded belly, holes eat it from inside as it ages (I)
    float D = 9.; vec2 hp = vec2(0.); for (int i = 0; i < 6; i++) { float q = float(i)*1.047 + sd*6., rr = .34 + .13*fract(sin(q*7.7 + sd)*43.7); vec2 o = vec2(cos(q), sin(q))*(.46 - .06*fract(q*3.1)); if (i == 5) { o *= .1; rr = .52; } float x = length(vUv - o) - rr; if (x < D) { D = x; hp = (vUv - o)/rr; } }
    vec2 up = vec2(vS2.x, vS2.y); al = 1. - celStep(0., D, .01); float ho = celStep(I*1.25, texture2D(tBrush, vUv*.22 + sd).r + .25*(1. - d), .02); al *= 1. - ho; float cs = cos(vS.z), sn = sin(vS.z); vec2 hs = mat2(cs, sn, -sn, cs)*hp; float lit = celStep(-.12, dot(hs, vec2(-.38, .72)) + .25*vS2.y, .02); c = celPaint(c, lit, .5); }
  else if (k == 5) { float n = texture2D(tBrush, vUv*.4 + sd).r, w = .72 + .22*n; al = in_(w, d)*min(I, 1.); c = mix(c, vec3(1.3, 1.2, .8), in_(w*.45, d)); }
  else if (k == 6) { al = (1. - celStep(0., star(vUv, 5., .46), .01))*min(I, 1.); c = mix(c*.8, c*1.2 + .1, 1. - celStep(0., star(vUv*1.35 + vec2(.05, .06), 5., .46), .01)); }
  else if (k == 8) { float s = star(vUv, 4., .14); al = (1. - celStep(0., s, .01))*min(I, 1.); c = mix(c, vec3(1.35), 1. - celStep(0., star(vUv*1.6, 4., .2), .01)); }
  else if (k == 9) { al = in_(.92, d)*min(I, 1.); c = mix(c, vec3(1.25), in_(.45, d)*.8); }
  else if (k == 10) { float w = max(.03, .30*vS.w), n = texture2D(tBrush, vec2(atan(vUv.y, vUv.x)*.32 + sd, .4)).r; al = in_(w*.5*(.7 + .6*n), abs(d - .97 + w*.5))*min(I, 1.); }
  else if (k == 11) { float a = atan(vUv.y, vUv.x), q = 1.0472; a = abs(mod(a + q*.5, q) - q*.5); vec2 p = d*vec2(cos(a), sin(a)); float s = min(p.y, min(abs(p.y - (p.x - .55)*1.), abs(p.y - (p.x - .28)*1.)) + step(.26, p.y)); al = in_(.075, s)*in_(.95, d)*min(I, 1.); }
  else if (k == 12) { vec2 p = vUv*1.22 + vec2(0., -.10); float q = dot(p, p) - 1., s = q*q*q - p.x*p.x*p.y*p.y*p.y; al = (1. - celStep(0., s, .01))*min(I, 1.); c = mix(c, c*1.3 + .12, in_(.13, length(vUv - vec2(-.38, .36)))); }
  else if (k == 13) { float n = texture2D(tBrush, vUv*.3 + sd).r; al = in_(.62 + .36*n, d)*min(I, 1.); c = celPaint(c, 1., 1.)*(1. + .3*in_(.16, length(vUv - vec2(-.25, .28)))); }
  else if (k == 14) { float s = length(vec2(vUv.x*1.9, vUv.y)) - .9; al = (1. - celStep(0., s, .01))*min(I, 1.); c = celPaint(c, step(0., vUv.x + .1), .5); }
  else if (k == 17) { float q = .7854, a = atan(vUv.y, vUv.x) + sd, b = abs(mod(a + q*.5, q) - q*.5), r = d*(1. + .5*b/(q*.5)), g = (abs(fract(r*3.1 - .1) - .5) - .0)/3.1; g = .16 - g; al = in_(.034, min(d*sin(b), g))*in_(1.0, r)*min(I, 1.); }
  else if (k == 18) { float u = fract(atan(vUv.x, vUv.y)/6.2831853), g = in_(.115, abs(d - .86)), body = step(u, sd)*step(.001, sd), hi = step(d, .92)*step(.88, d); vec2 hp = vec2(sin(sd*6.2831853), cos(sd*6.2831853))*.86; float head = in_(.125, length(vUv - hp))*step(.001, sd); c = mix(mix(vec3(.09, .06, .18), c*vec3(1., .82, .35), body), vec3(1.3, 1.25, 1.), max(body*hi*.7, head)); al = max(g*mix(.8, 1., body), head)*min(I, 1.); }
  else if (k == 16) { float a = atan(vUv.y, vUv.x)/6.2831853*sd, i = mod(floor(a), 2.), f = abs(fract(a) - .5)*2., len = i < .5 ? 1. : .74; float w = 1. - celStep(.86*(1. - .86*d/len), f, .02); al = max(w*in_(len*.97, d), in_(.36, d))*(d < .36 ? 1. : .75)*I; }
  else { float a = atan(vUv.y, vUv.x), s = sin(a + d*13. - uTime*7.); al = celStep(.15, s, .02)*in_(.95, d)*celStep(.12, d, .02)*min(I, 1.); }
  if (al < .004) discard; gl_FragColor = vec4(c*al, al);
}`;
/** glyphs ♪ ♫ z: red channel = body, alpha = body + contour */
function glyphs(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round';
  for (const [w, col] of [[14, '#000'], [0, '#fff']] as const) {
    g.fillStyle = g.strokeStyle = col; const head = (x: number, y: number): void => { g.beginPath(); g.ellipse(x, y, 18, 13.5, -0.45, 0, 7); g.fill(); if (w) { g.lineWidth = w; g.stroke(); } }, st = (lw: number, f: () => void): void => { g.lineWidth = lw + w; g.beginPath(); f(); g.stroke(); };
    head(48, 94); st(8, () => { g.moveTo(63, 90); g.lineTo(63, 24); }); st(10, () => { g.moveTo(65, 26); g.bezierCurveTo(72, 48, 102, 46, 92, 74); });
    head(128 + 34, 96); head(128 + 86, 86); st(8, () => { g.moveTo(128 + 49, 92); g.lineTo(128 + 49, 34); g.moveTo(128 + 101, 82); g.lineTo(128 + 101, 24); }); st(15, () => { g.moveTo(128 + 52, 37); g.lineTo(128 + 99, 26); });
    st(15, () => { g.moveTo(256 + 34, 32); g.lineTo(256 + 94, 32); g.lineTo(256 + 34, 98); g.lineTo(256 + 96, 98); });
  }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const blend = { transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide } as const;

export class TowerFx {
  readonly group = new THREE.Group(); private rb: THREE.Mesh; private qd: THREE.Mesh; private ra: THREE.InstancedBufferAttribute[]; private qa: THREE.InstancedBufferAttribute[]; private rn = 0; private qn = 0; private gl = glyphs();
  constructor() {
    const pos: number[] = [], ix: number[] = []; for (let i = 0; i <= SEG; i++) { pos.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const mk = (g: THREE.InstancedBufferGeometry, names: string[], n: number): THREE.InstancedBufferAttribute[] => names.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); this.ra = mk(g, ['iA', 'iB', 'iC', 'iD', 'iE'], MAXR);
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.qa = mk(q, ['iP', 'iC', 'iS'], MAXQ);
    const un = { ...CEL_UNIFORMS, uTime: U.uTime, tBrush: { value: brushTexture() } };
    this.rb = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'tower-ribbons', vertexShader: RV, fragmentShader: RF, uniforms: un, ...blend })); this.qd = new THREE.Mesh(q, new THREE.ShaderMaterial({ name: 'tower-pictures', vertexShader: QV, fragmentShader: QF, uniforms: { ...un, tGl: { value: this.gl } }, ...blend }));
    for (const m of [this.rb, this.qd]) { m.frustumCulled = false; m.renderOrder = 5; m.layers.set(LAYER.FX); this.group.add(m); }
  }
  begin(): void { this.rn = this.qn = 0; }
  /** ribbon A→B with bezier control C; w0/w1 half widths; amp = wobble */
  ribbon(style: number, a: V, b: V, c: V | null, w0: number, w1: number, col: THREE.Color, I: number, seed = 0, amp = 0): void {
    if (this.rn >= MAXR || I <= 0.003) return; const i = this.rn++ * 4, r = this.ra, A = r[0].array, B = r[1].array, C = r[2].array, D = r[3].array, E = r[4].array;
    A[i] = a.x; A[i + 1] = a.y; A[i + 2] = a.z; B[i] = b.x; B[i + 1] = b.y; B[i + 2] = b.z; C[i] = c ? c.x : (a.x + b.x) / 2; C[i + 1] = c ? c.y : (a.y + b.y) / 2; C[i + 2] = c ? c.z : (a.z + b.z) / 2; C[i + 3] = w0; D[i] = col.r; D[i + 1] = col.g; D[i + 2] = col.b; D[i + 3] = I; E[i] = style; E[i + 1] = seed; E[i + 2] = w1; E[i + 3] = amp;
  }
  /** `lift` pulls the picture toward the camera so that it is not cut by its source; for RING it is the width of the line (share of the radius) */
  sprite(style: number, p: V, size: number, col: THREE.Color, I: number, seed = 0, rot = 0, lift = 0): void {
    if (this.qn >= MAXQ || I <= 0.003 || size <= 0.001) return; if (vfxSettings.reduceFlashes && (style === Q.FLARE || style === Q.BURST)) I = Math.min(I * 0.5, 0.5); const i = this.qn++ * 4, q = this.qa, P = q[0].array, C = q[1].array, S = q[2].array;
    P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; P[i + 3] = size; C[i] = col.r; C[i + 1] = col.g; C[i + 2] = col.b; C[i + 3] = I; S[i] = style; S[i + 1] = seed; S[i + 2] = rot; S[i + 3] = lift;
  }
  private flush(m: THREE.Mesh, l: THREE.InstancedBufferAttribute[], n: number): void { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n; m.visible = n > 0; if (n) for (const a of l) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  end(): void { this.flush(this.rb, this.ra, this.rn); this.flush(this.qd, this.qa, this.qn); }
  dispose(): void { this.gl.dispose(); for (const m of [this.rb, this.qd]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
