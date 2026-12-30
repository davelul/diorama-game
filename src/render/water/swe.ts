/**
 * GPU shallow-water solver.
 *
 * Staggered (Arakawa C) grid, momentum-conserving upwind advection after Stelling & Duinmeijer (2003) with van Leer limiting,
 * forward-backward time stepping. Handles bores, wet/dry fronts, reflection off walls and flow over sills; exact lake-at-rest.
 *
 * State texel: (e, u, w, b)
 *   e  surface height relative to `y0` (on dry cells e == b)
 *   u  x-velocity at the cell's +x face,  w  z-velocity at its +z face
 *   b  bed height relative to `y0`
 */
import * as THREE from 'three';
import { MeshPass, Pass, PingPong, simType, target, type Uniforms } from './gpu';

export type EdgeKind = 'wall' | 'open' | 'swell';
export interface SweConfig {
  x: number; z: number; w: number; d: number;   // world rect (x,z = min corner)
  nx: number; nz: number; dx: number;
  y0: number; gravity: number; friction: number;
  bed: Float32Array;                             // nx*nz world heights
  edges: [EdgeKind, EdgeKind, EdgeKind, EdgeKind]; // -x +x -z +z
  zone: number;                                  // relaxation zone width at open edges
  maxDepth: number;
}
export const MAX_WAVES = 6;
const MAX_SPLATS = 96;

const COMMON = /* glsl */`
uniform sampler2D tS, tF; uniform ivec2 uN; uniform float uDt, uDx, uG, uLevel, uRise, uFric, uHasF, uHCap; uniform vec4 uRect; uniform vec4 uSwell, uOpen, uEdgeFlow; uniform float uZone, uUMax; uniform vec4 uWave[${MAX_WAVES}];
out vec4 o;
#define EPS 0.0015
vec4 S(ivec2 p){ return texelFetch(tS, clamp(p, ivec2(0), uN-1), 0); }
float lim(float a, float b){ float p = a*b; return p > 0.0 ? 2.0*p/(a+b) : 0.0; }
/** relaxation at open edges: xyz = target (e,u,w), w = weight */
vec4 relax(vec2 p, float bed, float h){
  vec4 d = vec4(p.x-uRect.x, uRect.x+uRect.z-p.x, p.y-uRect.y, uRect.y+uRect.w-p.y)/uZone;
  vec4 k = clamp(1.0-d, 0.0, 1.0); k *= k;
  vec4 ks = k*uSwell, ko = k*uOpen;
  float w = max(max(max(ks.x,ks.y),max(ks.z,ks.w)), max(max(ko.x,ko.y),max(ko.z,ko.w)));
  if (w <= 0.0) return vec4(0.0);
  float s = dot(ks, vec4(1.0)), a = s/(s+dot(ko, vec4(1.0))+1e-5);
  float h0 = uLevel - bed;
  if (h0 < 0.08) return vec4(0.0);
  vec3 t = vec3(0.0);
  for (int i=0;i<${MAX_WAVES};i++){ vec4 q = uWave[i]; float A = q.w; float ph = dot(q.xy,p)-q.z; float c = A*(cos(ph)+0.18*cos(2.0*ph)); t.x += c; t.yz += c*normalize(q.xy+1e-6); }
  float amax = 0.55*h0; t *= a*(amax/(amax+abs(t.x)));
  t.yz *= sqrt(uG/max(h0,0.3));
  t.yz += (k.x*uEdgeFlow.x*vec2(1,0) + k.y*uEdgeFlow.y*vec2(-1,0) + k.z*uEdgeFlow.z*vec2(0,1) + k.w*uEdgeFlow.w*vec2(0,-1))/max(w,1e-4);
  t.x += uLevel;
  return vec4(t, 1.0-exp(-uDt*9.0*w));
}
vec2 cellPos(ivec2 c){ return uRect.xy + (vec2(c)+0.5)*uDx; }
`;

const H_FRAG = COMMON + /* glsl */`
float flux(float v, vec4 A, vec4 L, vec4 R, vec4 Z){ // volume flux through the face between L and R (A left of L, Z right of R)
  if (v == 0.0) return 0.0;
  float hu = v > 0.0 ? L.x-L.w : R.x-R.w; if (hu <= 0.0) return 0.0;
  float k = smoothstep(0.03, 0.15, hu)*0.5, s = R.x-L.x;
  float e = v > 0.0 ? L.x + k*lim(L.x-A.x, s) : R.x - k*lim(Z.x-R.x, s);
  return v*clamp(e - max(L.w,R.w), 0.0, 1.5*hu);
}
void main(){
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 C=S(c), E=S(c+ivec2(1,0)), W=S(c-ivec2(1,0)), N=S(c+ivec2(0,1)), Q=S(c-ivec2(0,1));
  vec4 EE=S(c+ivec2(2,0)), WW=S(c-ivec2(2,0)), NN=S(c+ivec2(0,2)), QQ=S(c-ivec2(0,2));
  float fE = c.x==uN.x-1 ? 0.0 : flux(C.y, W, C, E, EE);
  float fW = c.x==0 ? 0.0 : flux(W.y, WW, W, C, E);
  float fN = c.y==uN.y-1 ? 0.0 : flux(C.z, Q, C, N, NN);
  float fQ = c.y==0 ? 0.0 : flux(Q.z, QQ, Q, C, N);
  float h = max(0.0, C.x-C.w) - uDt/uDx*(fE-fW+fN-fQ);
  if (h > 0.03) h += uRise*uDt;
  if (uHasF > 0.5) { vec4 F = texelFetch(tF, c, 0); h += h > EPS || F.x > 0.0 ? F.x : 0.0; }
  if (h < 0.02) h -= uDt*0.0035;             // thin films soak into the ground
  h = clamp(h, 0.0, uHCap);
  float e = C.w + h;
  vec4 t = relax(cellPos(c), C.w, h); e += (t.x-e)*t.w;
  if (!(abs(e) < 1e4) || !(abs(C.y)+abs(C.z) < 1e4)) { e = max(uLevel, C.w); C.y = C.z = 0.0; } // heal
  o = vec4(max(e, C.w), C.yzw);
}`;

const V_FRAG = COMMON + /* glsl */`
/** net advective change across a control volume; values f along the axis, transport velocities at both sides */
float adv(float qm, float qp, float fmm, float fm, float f, float fp, float fpp){
  float a = lim(f-fm, fp-f);
  float Fm = qm > 0.0 ? fm + 0.5*lim(fm-fmm, f-fm) : f - 0.5*a;
  float Fp = qp > 0.0 ? f + 0.5*a : fp - 0.5*lim(fpp-fp, fp-f);
  return qp*(Fp-f) - qm*(Fm-f);
}
float drive(vec4 L, vec4 R, out float hf, float v){
  float bm = max(L.w,R.w), up = v > 0.0 ? L.x : v < 0.0 ? R.x : max(L.x,R.x);
  hf = max(0.0, max(up, min(L.x,R.x)) - bm);
  float lo = bm - 0.45*uDx - 0.5*hf;            // over sills and walls only the head above the crest pushes
  return max(R.x,lo) - max(L.x,lo);
}
void main(){
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 C=S(c), E=S(c+ivec2(1,0)), W=S(c-ivec2(1,0)), N=S(c+ivec2(0,1)), Q=S(c-ivec2(0,1));
  vec4 EE=S(c+ivec2(2,0)), WW=S(c-ivec2(2,0)), NN=S(c+ivec2(0,2)), QQ=S(c-ivec2(0,2));
  vec4 SE=S(c+ivec2(1,-1)), NW=S(c+ivec2(-1,1));
  if (c.x==0) { W.y = 0.0; WW.y = 0.0; } if (c.y==0) { Q.z = 0.0; QQ.z = 0.0; }
  float hC=C.x-C.w, hE=E.x-E.w, hN=N.x-N.w;
  float r = uDt/uDx, u = C.y, w = C.z, hf, un = 0.0, wn = 0.0;
  // --- x face
  float dE = drive(C, E, hf, u);
  if (c.x < uN.x-1 && hf > EPS) {
    float hb = 0.5*(hC+hE), k = hb > 0.02 ? 1.0/hb : 0.0;
    float a = adv(0.5*(W.y+u)*(k>0.0?hC*k:1.0), 0.5*(u+E.y)*(k>0.0?hE*k:1.0), WW.y, W.y, u, E.y, EE.y)
            + adv(0.5*(Q.z+SE.z), 0.5*(C.z+E.z), QQ.y, Q.y, u, N.y, NN.y);
    float wa = 0.25*(C.z+E.z+Q.z+SE.z);
    un = u - r*a - uG*r*dE;
    un /= 1.0 + uDt*uFric*length(vec2(u,wa))/max(hf,0.03);
  }
  // --- z face
  float dN = drive(C, N, hf, w);
  if (c.y < uN.y-1 && hf > EPS) {
    float hb = 0.5*(hC+hN), k = hb > 0.02 ? 1.0/hb : 0.0;
    float a = adv(0.5*(Q.z+w)*(k>0.0?hC*k:1.0), 0.5*(w+N.z)*(k>0.0?hN*k:1.0), QQ.z, Q.z, w, N.z, NN.z)
            + adv(0.5*(W.y+NW.y), 0.5*(C.y+N.y), WW.z, W.z, w, E.z, EE.z);
    float ua = 0.25*(C.y+N.y+W.y+NW.y);
    wn = w - r*a - uG*r*dN;
    wn /= 1.0 + uDt*uFric*length(vec2(w,ua))/max(hf,0.03);
  }
  if (uHasF > 0.5) { vec4 F = texelFetch(tF, c, 0); if (hC > EPS) { un += F.y; wn += F.z; } }
  vec4 t = relax(cellPos(c)+0.25*uDx, C.w, hC); un += (t.y-un)*t.w; wn += (t.z-wn)*t.w;
  float m = length(vec2(un,wn)); if (!(m < 1e4)) { un = wn = 0.0; m = 0.0; }
  float s = m > uUMax ? uUMax/m : 1.0;
  o = vec4(C.x, un*s, wn*s, C.w);
}`;

const SPLAT_VERT = /* glsl */`
precision highp float; in vec3 position; in vec4 iA; in vec4 iB; in vec4 iC; uniform vec4 uRect; out vec2 q; flat out vec4 b, k;
void main(){ q = position.xy; b = iB; k = iC; vec2 p = iA.xy + q*iA.z; vec2 uv = (p-uRect.xy)/uRect.zw; gl_Position = vec4(uv*2.0-1.0, 0.0, 1.0); }`;
const SPLAT_FRAG = /* glsl */`
precision highp float; in vec2 q; flat in vec4 b, k; out vec4 o;
void main(){ float r2 = dot(q,q); if (r2 > 1.0) discard; float g = (1.0-r2)*(1.0-r2);
  float hat = (1.0-3.0*r2)*(1.0-r2)*(1.0-r2)*1.0;               // zero-mean ring for splashes
  o = vec4(b.x*mix(g, hat, k.y), b.yz*g + q*g*2.6*k.x, b.w*g); }`;

export interface Splat { x: number; z: number; r: number; dh: number; vx: number; vz: number; foam: number; radial: number; hat: number }

export class Swe {
  readonly state: PingPong; readonly force: THREE.WebGLRenderTarget;
  readonly u: Uniforms; private h: Pass; private v: Pass; private boot: Pass;
  private splatPass: MeshPass; private splatGeo: THREE.InstancedBufferGeometry; private sa: THREE.InstancedBufferAttribute; private sb: THREE.InstancedBufferAttribute; private sc: THREE.InstancedBufferAttribute;
  private queue: Splat[] = [];
  private bedTex: THREE.DataTexture; private booted = false;
  readonly maxDt: number; readonly uMax: number; private kick = 1;   /* one empty pass at birth: the splash shader is ready before the first splash */
  constructor(readonly cfg: SweConfig, renderer: THREE.WebGLRenderer) {
    const { nx, nz, dx } = cfg, type = simType(renderer);
    this.state = new PingPong(() => target(nx, nz, { type, linear: false }));
    this.force = target(nx, nz, { linear: false });
    // CFL: forward-backward needs c*dt/dx < 0.7 in 2D; the upwind flux needs |u|*dt/dx <= 0.25
    const cap = cfg.maxDepth * 1.35 + 1.0, c = Math.sqrt(cfg.gravity * cap);
    this.maxDt = Math.min(1 / 75, (0.6 * dx) / c, (0.3 * dx) / Math.max(2.4, c * 0.72));
    this.uMax = (0.3 * dx) / this.maxDt;
    const E = cfg.edges, has = (k: EdgeKind): THREE.Vector4 => new THREE.Vector4(...(E.map((e) => (e === k ? 1 : 0)) as [number, number, number, number]));
    this.u = {
      tS: { value: null }, tF: { value: this.force.texture }, uN: { value: new THREE.Vector2(nx, nz) }, uDt: { value: 0 }, uDx: { value: dx }, uG: { value: cfg.gravity }, uLevel: { value: 0 }, uRise: { value: 0 }, uFric: { value: cfg.friction },
      uHasF: { value: 0 }, uHCap: { value: cap }, uRect: { value: new THREE.Vector4(cfg.x, cfg.z, cfg.w, cfg.d) }, uSwell: { value: has('swell') }, uOpen: { value: has('open') }, uEdgeFlow: { value: new THREE.Vector4() },
      uZone: { value: cfg.zone }, uUMax: { value: this.uMax }, uWave: { value: Array.from({ length: MAX_WAVES }, () => new THREE.Vector4()) },
    };
    this.h = new Pass('swe-h', H_FRAG, this.u); this.v = new Pass('swe-v', V_FRAG, this.u);
    this.bedTex = new THREE.DataTexture(new Float32Array(nx * nz), nx, nz, THREE.RedFormat, THREE.FloatType); this.bedTex.magFilter = this.bedTex.minFilter = THREE.NearestFilter; this.uploadBed();
    // (re)load the bed, keeping the surface where it was
    this.boot = new Pass('swe-boot', /* glsl */`uniform sampler2D tS, tB; uniform float uInit, uLevel; out vec4 o;
      void main(){ ivec2 c = ivec2(gl_FragCoord.xy); float b = texelFetch(tB, c, 0).r; vec4 s = uInit > 0.5 ? vec4(uLevel,0,0,b) : texelFetch(tS, c, 0);
        bool wasDry = s.x-s.w < 0.0015; float e = uInit > 0.5 ? uLevel : (wasDry ? min(s.x, b) : s.x); o = vec4(max(e,b), b > s.x ? vec2(0) : s.yz, b); }`,
      { tS: this.u.tS, tB: { value: this.bedTex }, uInit: { value: 1 }, uLevel: this.u.uLevel });
    const g = this.splatGeo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n: string): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SPLATS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.sa = at('iA'); this.sb = at('iB'); this.sc = at('iC');
    this.splatPass = new MeshPass(new THREE.Mesh(g, new THREE.RawShaderMaterial({ name: 'swe-splat', glslVersion: THREE.GLSL3, vertexShader: SPLAT_VERT, fragmentShader: SPLAT_FRAG, uniforms: { uRect: this.u.uRect }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide })));
  }
  private uploadBed(): void { const d = this.bedTex.image.data as Float32Array, b = this.cfg.bed, y0 = this.cfg.y0; for (let i = 0; i < d.length; i++) d[i] = b[i] - y0; this.bedTex.needsUpdate = true; }
  /** call after editing cfg.bed */
  bedDirty = false;
  get level(): number { return this.u.uLevel.value as number; } set level(v: number) { this.u.uLevel.value = v; }
  splat(s: Splat): void { if (this.queue.length < MAX_SPLATS) this.queue.push(s); }

  /** Advance by dt seconds (sub-stepped). Returns the number of sub-steps. */
  step(r: THREE.WebGLRenderer, dt: number, waves: (tAdd: number) => void): number {
    if (!this.booted || this.bedDirty) {
      if (this.bedDirty) this.uploadBed();
      this.u.tS.value = this.state.read.texture; this.boot.u.uInit.value = this.booted ? 0 : 1; this.boot.render(r, this.state.write); this.state.swap(); this.booted = true; this.bedDirty = false;
    }
    const q = this.queue, n = q.length;
    if (n) {
      const a = this.sa.array as Float32Array, b = this.sb.array as Float32Array, c = this.sc.array as Float32Array, minR = this.cfg.dx * 1.6;
      for (let i = 0; i < n; i++) { const s = q[i], rr = Math.max(s.r, minR), j = i * 4; a[j] = s.x; a[j + 1] = s.z; a[j + 2] = rr; a[j + 3] = 0; b[j] = s.dh; b[j + 1] = s.vx; b[j + 2] = s.vz; b[j + 3] = s.foam; c[j] = s.radial; c[j + 1] = s.hat; }
      for (const at of [this.sa, this.sb, this.sc]) { at.clearUpdateRanges(); at.addUpdateRange(0, n * 4); at.needsUpdate = true; }
      this.splatGeo.instanceCount = n; q.length = 0; this.kick = 2;
    }
    if (this.kick > 0) { this.kick--; if (!n) this.splatGeo.instanceCount = 0; this.splatPass.render(r, this.force, BLACK, 0); }
    const steps = Math.min(12, Math.max(1, Math.ceil(dt / this.maxDt - 1e-3))), h = Math.min(dt / steps, this.maxDt);
    this.u.uDt.value = h;
    for (let i = 0; i < steps; i++) {
      waves(h); this.u.uHasF.value = i === 0 && n ? 1 : 0;
      this.u.tS.value = this.state.read.texture; this.h.render(r, this.state.write); this.state.swap();
      this.u.tS.value = this.state.read.texture; this.v.render(r, this.state.write); this.state.swap();
    }
    return steps;
  }
  dispose(): void { this.state.dispose(); this.force.dispose(); this.h.dispose(); this.v.dispose(); this.boot.dispose(); this.bedTex.dispose(); this.splatGeo.dispose(); ((this.splatPass.mesh as THREE.Mesh).material as THREE.Material).dispose(); }
}
const BLACK = new THREE.Color(0, 0, 0);
