/** Everything derived from the solver state each frame: smooth render fields, advected foam & wetness, caustics, CPU readback. */
import * as THREE from 'three';
import { MeshPass, Pass, PingPong, target, type Uniforms } from './gpu';
import type { Swe } from './swe';

/** surface.tex  = (surface y, depth, foam, wetness)   flow.tex = (slope x, slope z, vel x, vel z) */
export class Fields {
  readonly surface: THREE.WebGLRenderTarget; readonly flow: THREE.WebGLRenderTarget; readonly foam: PingPong;
  private p1: Pass; private p2: Pass; private pf: Pass; readonly u: Uniforms;
  constructor(readonly swe: Swe, foamScale: number, lace: THREE.Texture) {
    const c = swe.cfg; this.surface = target(c.nx, c.nz); this.flow = target(c.nx, c.nz);
    this.foam = new PingPong(() => target(Math.round(c.nx * foamScale), Math.round(c.nz * foamScale)));
    const rect = swe.u.uRect;
    this.p1 = new Pass('water-surface', /* glsl */`uniform sampler2D tS, tFoam; uniform ivec2 uN; uniform float uY0; out vec4 o;
      vec4 S(ivec2 p){ return texelFetch(tS, clamp(p, ivec2(0), uN-1), 0); }
      void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 C = S(c); float h = C.x-C.w; vec4 F = texture(tFoam, vUv);
        // deep: light smoothing of the surface. thin: smooth the film THICKNESS instead, which rounds stair-stepped wet/dry fronts. dry: continue the surface below ground.
        float s = 0.0, w = 0.0, hs = 0.0, hw = 0.0, ex = 0.0, ew = 0.0, lo = 1e3;
        for (int y=-2;y<=2;y++) for (int x=-2;x<=2;x++) { vec4 q = S(c+ivec2(x,y)); float qh = q.x-q.w, d2 = float(x*x+y*y);
          float k = exp(-d2*0.42); if (abs(q.w-C.w) < 0.35) { hs += k*qh; hw += k; }
          if (d2 < 2.5) { float j = (d2 < 0.5 ? 4.0 : d2 < 1.5 ? 2.0 : 1.0)*smoothstep(0.0,0.12,qh); if (d2 < 0.5) j = max(j,0.5); s += j*q.x; w += j; }
          if (qh > 0.003) { float j = 1.0/max(d2,0.5); ex += j*q.x; ew += j; lo = min(lo,q.x); } }
        hs /= hw; s = w > 0.0 ? s/w : C.x; float thin = 1.0-smoothstep(0.35,0.9,max(h,hs));
        float e;
        if (h > 0.003) { e = mix(mix(C.x,s,smoothstep(0.02,0.12,h)), C.w+hs, thin); h = mix(h,hs,thin); }
        else if (hs > 0.004) { e = C.w+hs; h = hs; }
        else { h = 0.0; e = ew > 0.0 ? min(mix(ex/ew,lo,0.35), C.w-0.035) : C.w-0.3; }
        o = vec4(e+uY0, h, clamp(F.r+F.g*0.75,0.0,1.0), h > 0.004 ? F.b : F.b*0.8); }`,
      { tS: swe.u.tS, tFoam: { value: null }, uN: swe.u.uN, uY0: { value: c.y0 } });
    this.p2 = new Pass('water-flow', /* glsl */`uniform sampler2D tS, tW; uniform ivec2 uN; uniform float uDx; out vec4 o;
      vec4 S(ivec2 p){ return texelFetch(tS, clamp(p, ivec2(0), uN-1), 0); } float E(ivec2 p){ return texelFetch(tW, clamp(p, ivec2(0), uN-1), 0).r; }
      void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 C=S(c); float h=C.x-C.w;
        vec2 g = vec2(E(c+ivec2(1,0))-E(c-ivec2(1,0)), E(c+ivec2(0,1))-E(c-ivec2(0,1)))*0.25;
        g += 0.125*vec2(E(c+ivec2(1,1))-E(c+ivec2(-1,1))+E(c+ivec2(1,-1))-E(c+ivec2(-1,-1)), E(c+ivec2(1,1))-E(c+ivec2(1,-1))+E(c+ivec2(-1,1))-E(c+ivec2(-1,-1)));
        vec2 v = 0.5*vec2(C.y+S(c-ivec2(1,0)).y, C.z+S(c-ivec2(0,1)).z);
        o = vec4(clamp(g/uDx, -2.5, 2.5), v*smoothstep(0.002,0.02,h)); }`,
      { tS: swe.u.tS, tW: { value: this.surface.texture }, uN: swe.u.uN, uDx: swe.u.uDx });
    this.u = { tW: { value: this.surface.texture }, tV: { value: this.flow.texture }, tP: { value: null }, tF: { value: swe.force.texture }, tLace: { value: lace }, uRect: rect, uDt: { value: 0 }, uTx: { value: new THREE.Vector2(1 / c.nx, 1 / c.nz) }, uDx: swe.u.uDx, uAmt: { value: 1 }, uHasF: { value: 0 }, uTime: { value: 0 }, uLife: { value: new THREE.Vector3(1.1, 6.5, 14) } };
    // foam texel: r = fresh whitewater, g = lingering lace, b = wetness, a = breaking intensity (drives spray)
    this.pf = new Pass('water-foam', /* glsl */`uniform sampler2D tW, tV, tP, tF, tLace; uniform vec4 uRect; uniform vec2 uTx; uniform float uDt, uDx, uAmt, uHasF, uTime; uniform vec3 uLife; out vec4 o;
      vec3 Q(vec2 uv){ return texture(tV,uv).zwx*vec3(1,1,0) + vec3(0,0,texture(tW,uv).g); }
      void main(){
        vec4 w=texture(tW,vUv), v=texture(tV,vUv); float h=w.g; vec2 vel=v.zw;
        vec4 n=texture(tLace, vUv*uRect.zw*0.045+vec2(uTime*0.013,-uTime*0.009));
        vec4 n2=texture(tLace, vUv.yx*uRect.wz*0.11-vec2(uTime*0.021,uTime*0.017));
        vec4 here=texture(tP,vUv);
        vec2 jit=(vec2(n.a,n2.a)-0.5)*(0.35+0.8*here.r)*smoothstep(0.02,0.3,h);
        vec2 b=vUv-(vel+jit)*uDt/uRect.zw; vec4 p=texture(tP,b);
        if (h<0.004) p.rg=here.rg;                                             // stranded foam stays put
        vec3 E=Q(vUv+vec2(uTx.x,0)),W=Q(vUv-vec2(uTx.x,0)),N=Q(vUv+vec2(0,uTx.y)),S=Q(vUv-vec2(0,uTx.y));
        float rise=-(E.x*E.z-W.x*W.z+N.y*N.z-S.y*S.z)/(2.0*uDx);                 // d(surface)/dt
        float conv=-(E.x-W.x+N.y-S.y)/(2.0*uDx);
        float wet=step(0.004,h), sp=length(vel), st=length(v.xy);
        float fr=sp/sqrt(7.0*max(h,0.02));
        // a wave breaks when its face climbs faster than a fraction of the local wave speed (Kennedy et al. 2000); open water stays clean
        float cw=sqrt(7.0*max(h,0.05)), brk=smoothstep(0.34,0.95,(rise+0.3*max(conv,0.0)*min(h,1.0))/cw)*smoothstep(0.03,0.15,h);
        float slap=step(min(min(E.z,W.z),min(N.z,S.z)),0.004)*smoothstep(0.25,0.6,h)*smoothstep(0.45,1.7,rise); brk=max(brk,slap);
        float run=smoothstep(0.55,0.05,h)*smoothstep(0.015,0.05,h)*smoothstep(0.45,1.5,sp)*smoothstep(0.0,0.6,conv+0.35);
        float rapid=smoothstep(0.9,1.8,fr)*smoothstep(0.05,0.2,h)*smoothstep(0.6,2.0,sp);
        float src=(brk*7.0+run*1.6+rapid*1.8+smoothstep(0.7,1.3,st)*wet*2.0)*uAmt*(0.45+1.1*n2.a);
        if(uHasF>0.5) src+=texelFetch(tF, ivec2(vUv/uTx),0).a/max(uDt,1e-3)*wet;
        float r=p.r*exp(-uDt/uLife.x)+src*uDt;
        float g=p.g*exp(-uDt/(uLife.y*(h<0.004?1.6:mix(1.0,0.5,smoothstep(0.5,1.8,h)))))-0.42*p.g*p.g*uDt*smoothstep(0.02,0.2,h)+(r*1.5+brk*2.6)*uDt*(1.0-p.g);
        // on still, deep water lace thins out faster than in the swash
        g-=uDt*0.05*smoothstep(0.5,2.0,h);
        float we=h>0.004?1.0:max(0.0,here.b-uDt/uLife.z);
        o=vec4(clamp(r,0.0,1.6),clamp(g,0.0,1.0),we,brk*clamp(0.25+rise*0.22,0.0,1.4));
        if(!(o.r<10.0)||!(o.g<10.0)) o=vec4(0,0,0,0);
      }`, this.u);
  }
  update(r: THREE.WebGLRenderer, dt: number, hasForce: boolean, time: number): void {
    this.p1.u.tFoam.value = this.foam.read.texture; this.swe.u.tS.value = this.swe.state.read.texture;
    this.p1.render(r, this.surface); this.p2.render(r, this.flow);
    this.u.tP.value = this.foam.read.texture; this.u.uDt.value = dt; this.u.uHasF.value = hasForce ? 1 : 0; this.u.uTime.value = time; this.pf.render(r, this.foam.write); this.foam.swap();
  }
  dispose(): void { this.surface.dispose(); this.flow.dispose(); this.foam.dispose(); this.p1.dispose(); this.p2.dispose(); this.pf.dispose(); }
}

/** Light-mesh caustics: a grid of sun rays is refracted at the simulated + rippled surface and splatted where it lands on the bed;
 *  brightness is the ratio of ray-tube areas, so folds add up into real caustic webs. */
export class Caustics {
  readonly rt: THREE.WebGLRenderTarget; private acc: THREE.WebGLRenderTarget; private mp: MeshPass; private post: Pass; readonly u: Uniforms; private geo: THREE.BufferGeometry;
  constructor(f: Fields, rip: { texA: THREE.Texture; texB: THREE.Texture; tileA: number; tileB: number }, o: { size: number; grid: number; sunDir: THREE.IUniform; ripple: THREE.IUniform; strength: number; disperse: number }) {
    const c = f.swe.cfg, a = c.w / c.d, W = Math.round(a >= 1 ? o.size : o.size * a), H = Math.round(a >= 1 ? o.size / a : o.size);
    this.acc = target(W, H); this.rt = target(W, H, { mips: true });
    const gx = Math.round(a >= 1 ? o.grid : o.grid * a), gz = Math.round(a >= 1 ? o.grid / a : o.grid);
    const pos = new Float32Array((gx + 1) * (gz + 1) * 3), idx = new Uint32Array(gx * gz * 6); let k = 0;
    for (let j = 0; j <= gz; j++) for (let i = 0; i <= gx; i++) { pos[k++] = i / gx; pos[k++] = j / gz; pos[k++] = 0; } k = 0;
    for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { const p = j * (gx + 1) + i, q = p + 1, s = p + gx + 1, t = s + 1; if ((i + j) & 1) { idx.set([p, q, s, q, t, s], k); } else idx.set([p, q, t, p, t, s], k); k += 6; }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.u = { tW: { value: f.surface.texture }, tV: { value: f.flow.texture }, tA: { value: rip.texA }, tB: { value: rip.texB }, uTile: { value: new THREE.Vector2(rip.tileA, rip.tileB) }, uRect: f.swe.u.uRect, uSun: o.sunDir, uRip: o.ripple, uTexel: { value: new THREE.Vector2(c.w / W, c.d / H) }, uFocus: { value: 1 } };
    this.mp = new MeshPass(new THREE.Mesh(this.geo, new THREE.RawShaderMaterial({ name: 'caustic-rays', glslVersion: THREE.GLSL3, uniforms: this.u, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: /* glsl */`precision highp float; precision highp sampler2D; in vec3 position; uniform sampler2D tW,tV,tA,tB; uniform vec4 uRect; uniform vec3 uSun; uniform vec2 uTile, uRip; uniform float uFocus; out vec2 vOld; out vec2 vNew; out float vF;
        void main(){ vec2 uv=position.xy; vec4 w=textureLod(tW,uv,0.0),f=textureLod(tV,uv,0.0); vec2 p=uRect.xy+uv*uRect.zw;
          float sh=smoothstep(0.0,0.5,w.g); float R=uRip.x*mix(0.35,1.0,sh);
          vec2 s=clamp(f.xy,-0.7,0.7)*0.8 + textureLod(tA,p/uTile.x,0.0).yz*R + textureLod(tB,mat2(0.8,0.6,-0.6,0.8)*p/uTile.y,0.0).yz*mat2(0.8,0.6,-0.6,0.8)*R*0.35;
          float D=min(w.g,5.0);
          vec3 L=normalize(vec3(uSun.x,max(uSun.y,0.28),uSun.z)); vec3 r0=refract(-L,vec3(0,1,0),0.75), r=refract(-L,normalize(vec3(-s.x,1.0,-s.y)),0.75);
          vec2 a=p+r0.xz/-r0.y*D, b=p+r.xz/-min(r.y,-0.2)*D*uFocus+(uFocus-1.0)*-r0.xz/-r0.y*D;
          float edge=min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y)); b=mix(a,b,smoothstep(0.0,0.03,edge)); 
          vec2 back=mix(vec2(0),a-p,1.0-smoothstep(0.0,0.03,edge)); a-=back; b-=back;
          vOld=a; vNew=b; vF=w.b; vec2 c=(b-uRect.xy)/uRect.zw; gl_Position=vec4(c*2.0-1.0,0,1); }`,
      fragmentShader: /* glsl */`precision highp float; in vec2 vOld, vNew; in float vF; out vec4 o; uniform vec2 uTexel;
        void main(){ vec2 x=dFdx(vOld),y=dFdy(vOld); float I=min(abs(x.x*y.y-x.y*y.x)/(uTexel.x*uTexel.y),9.0)*(1.0-0.72*clamp(vF,0.0,1.0)); o=vec4(I,I*(vNew-vOld),1.0); }`,
    })));
    this.post = new Pass('caustic-post', /* glsl */`uniform sampler2D tI; uniform vec2 uPx; uniform vec4 uRect; uniform float uStr, uDis; out vec4 o;
      float I(vec2 uv){ return texture(tI,uv).r; }
      float B(vec2 uv){ return I(uv)*0.4+0.15*(I(uv+vec2(uPx.x,0))+I(uv-vec2(uPx.x,0))+I(uv+vec2(0,uPx.y))+I(uv-vec2(0,uPx.y))); }
      void main(){ vec4 c=texture(tI,vUv); vec2 d=c.r>0.01?c.yz/c.r/uRect.zw:vec2(0); d*=uDis;
        vec3 i=vec3(B(vUv-d),B(vUv),B(vUv+d)); i=max(vec3(0),1.0+(i-1.0)*uStr);
        i=i/(1.0+max(i-3.0,0.0)*0.16);
        float e=min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)); o=vec4(mix(vec3(1),i,smoothstep(0.004,0.03,e)),1.0); }`,
      { tI: { value: this.acc.texture }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) }, uRect: f.swe.u.uRect, uStr: { value: o.strength }, uDis: { value: o.disperse } });
  }
  set strength(v: number) { this.post.u.uStr.value = v; }
  render(r: THREE.WebGLRenderer): void { this.mp.render(r, this.acc, BLACK, 0); this.post.render(r, this.rt); }
  dispose(): void { this.rt.dispose(); this.acc.dispose(); this.geo.dispose(); this.post.dispose(); }
}
const BLACK = new THREE.Color(0, 0, 0);

/** Low-res asynchronous copy of the surface for CPU queries (bobbing boats, wading). 1–3 frames old. */
export class Readback {
  private rt: THREE.WebGLRenderTarget; private pass: Pass; private buf: Uint8Array; private busy = false; private skip = 0;
  readonly eta: Float32Array; readonly foam: Float32Array; readonly nx: number; readonly nz: number; ready = false; dead = false;
  constructor(private f: Fields, cells: number, private lo: number, private span: number, private sync = false) {
    const c = f.swe.cfg, a = c.w / c.d; this.nx = Math.max(8, Math.round(a >= 1 ? cells : cells * a)); this.nz = Math.max(8, Math.round(a >= 1 ? cells / a : cells));
    this.rt = target(this.nx, this.nz, { type: THREE.UnsignedByteType, linear: false }); this.buf = new Uint8Array(this.nx * this.nz * 4); this.eta = new Float32Array(this.nx * this.nz).fill(c.y0); this.foam = new Float32Array(this.nx * this.nz);
    this.pass = new Pass('water-readback', /* glsl */`uniform sampler2D tW; uniform vec2 uR; out vec4 o; void main(){ vec4 w=texture(tW,vUv); float e=clamp((w.r-uR.x)/uR.y,0.0,0.99999)*255.0; o=vec4(floor(e)/255.0,fract(e),w.b,w.g>0.02?1.0:0.0); }`, { tW: { value: f.surface.texture }, uR: { value: new THREE.Vector2(lo, span) } });
  }
  tick(r: THREE.WebGLRenderer): void {
    if (this.busy || (this.skip = (this.skip + 1) % 2)) return;
    this.pass.render(r, this.rt);
    if (this.sync) { r.readRenderTargetPixels(this.rt, 0, 0, this.nx, this.nz, this.buf); this.unpack(); return; }  // headless shots never yield to the event loop
    this.busy = true;
    r.readRenderTargetPixelsAsync(this.rt, 0, 0, this.nx, this.nz, this.buf).then(() => { this.busy = false; if (!this.dead) this.unpack(); }, () => { this.busy = false; });
  }
  private unpack(): void { const b = this.buf; for (let i = 0; i < this.eta.length; i++) { this.eta[i] = this.lo + ((b[i * 4] + b[i * 4 + 1] / 255) / 255) * this.span; this.foam[i] = b[i * 4 + 2] / 255; } this.ready = true; }
  dispose(): void { this.dead = true; this.rt.dispose(); this.pass.dispose(); }
}
