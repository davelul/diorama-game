/** GPU spray: particles are born where the solver says water is breaking or slapping a wall, fly ballistically, die on the surface. No readback. */
import * as THREE from 'three';
import { LAYER, U } from '../shared';
import { Pass, PingPong, target, type Uniforms } from './gpu';
import type { Water } from './water';
import { sdf } from './bounds';
import { CEL_GLSL, CEL_UNIFORMS } from '../cel';
import { PUFF_GLSL } from './puffs';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '../sunshadow';
import { clamp } from '@/core/math';

export class Spray {
  readonly object: THREE.Mesh; private st: PingPong; private pass: Pass; private mat: THREE.ShaderMaterial; private cand: THREE.DataTexture; private bursts: THREE.Vector4[] = []; private frame = 0;
  constructor(private w: Water, count: number) {
    const W = 64, H = Math.max(4, Math.round(count / W)), n = W * H, f = w.fields, c = w.swe.cfg;
    this.st = new PingPong(() => target(W, H, { linear: false, count: 2, type: THREE.HalfFloatType }));
    // wall-side cells, where breaking water throws the highest plumes
    const list: number[] = [], lv = w.o.waterY;
    for (let j = 1; j < c.nz - 1; j++) for (let i = 1; i < c.nx - 1; i++) { const b = c.bed[j * c.nx + i]; if (b > lv - 0.12) continue; const x1 = c.bed[j * c.nx + i + 1], x0 = c.bed[j * c.nx + i - 1], z1 = c.bed[(j + 1) * c.nx + i], z0 = c.bed[(j - 1) * c.nx + i]; if (Math.max(x0, x1, z0, z1) < lv + 0.35) continue; const wx = (x0 > lv ? 1 : 0) - (x1 > lv ? 1 : 0), wz = (z0 > lv ? 1 : 0) - (z1 > lv ? 1 : 0); if (sdf(w.o.bounds, c.x + (i + 0.5) * c.dx, c.z + (j + 0.5) * c.dx) > -0.1) continue;
      let wall = 0; for (let b1 = -3; b1 <= 3; b1++) for (let a1 = -3; a1 <= 3; a1++) if ((c.bed[clamp(j + b1, 0, c.nz - 1) * c.nx + clamp(i + a1, 0, c.nx - 1)] ?? 0) > lv + 0.3) wall++; const big = Math.min(1, wall / 16), l = Math.hypot(wx, wz) || 1; // a pile throws less than a quay
      list.push((i + 0.5) / c.nx, (j + 0.5) / c.nz, (wx / l) * big, (wz / l) * big); }
    const nc = Math.max(1, list.length / 4), cw = Math.min(256, nc), ch = Math.ceil(nc / cw), data = new Float32Array(cw * ch * 4); for (let i = 0; i < cw * ch; i++) for (let k = 0; k < 4; k++) data[i * 4 + k] = list.length ? list[(i % nc) * 4 + k] : 0;
    this.cand = new THREE.DataTexture(data, cw, ch, THREE.RGBAFormat, THREE.FloatType); this.cand.needsUpdate = true;
    const u: Uniforms = { tP: { value: null }, tV: { value: null }, tW: { value: f.surface.texture }, tFl: { value: f.flow.texture }, tFo: { value: null }, tC: { value: this.cand }, uRect: { value: w.rect }, uC: { value: new THREE.Vector4(cw, ch, list.length ? 0.6 : 0, 1 / n) }, uDt: { value: 0 }, uSeed: { value: 0 }, uAmt: { value: w.look.spray }, uWind: U.uWind, uB: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uNB: { value: 0 }, uG: { value: 8.5 }, uBnd: w.uniforms.uBnd };
    this.pass = new Pass('spray', /* glsl */`
      uniform sampler2D tP,tV,tW,tFl,tFo,tC; uniform vec4 uRect,uC,uWind,uB[8]; uniform float uDt,uSeed,uAmt,uNB,uG; layout(location=0) out vec4 oP; layout(location=1) out vec4 oV;
      vec4 h4(vec3 p){ vec4 q=fract(vec4(p.xyzx)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
      uniform vec4 uBnd; bool outside(vec2 p){ if(uBnd.w>0.5) return length(p)>uBnd.z-0.15; vec2 q=abs(p)-uBnd.xy+uBnd.z; return length(max(q,0.0))+min(max(q.x,q.y),0.0)>uBnd.z-0.15; }
      void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tP,c,0),V=texelFetch(tV,c,0);
        if(P.w>0.0){ // fly
          bool mist=V.w>0.74; float drag=mist?2.6:0.55; vec3 v=V.xyz; v.y-=(mist?1.3:uG)*uDt; vec3 air=vec3(uWind.x,0.0,uWind.y)*uWind.z*(mist?1.6:0.8); v+=(air-v)*(1.0-exp(-drag*uDt)); vec3 p=P.xyz+v*uDt; float l=P.w-uDt;
          vec2 uv=(p.xz-uRect.xy)/uRect.zw; vec4 w=texture(tW,uv); if(v.y<0.0&&p.y<w.r-0.02) l=mist?min(l,0.3):0.0; if(mist) p.y=max(p.y,w.r+0.02);
          oP=vec4(p,l); oV=vec4(v,V.w); return; }
        oP=vec4(0,-50,0,0); oV=vec4(0);
        vec4 r0=h4(vec3(gl_FragCoord.xy,uSeed));
        for(int i=0;i<int(uNB);i++) if(h4(vec3(gl_FragCoord.xy+17.0*float(i+1),uSeed+1.3)).x<(20.0+52.0*min(uB[i].w,6.0))*uC.w){ vec4 b=uB[i]; bool jet=r0.w<0.16; float a=r0.y*6.2832+0.35*sin(r0.y*50.0), q=(jet?0.18*r0.z:0.42+0.30*r0.z)*b.z; /* a crown of fingers round a central jet */ vec2 d=vec2(cos(a),sin(a)); vec2 xz=b.xy+d*q; float y=texture(tW,(xz-uRect.xy)/uRect.zw).r; vec4 r=h4(vec3(gl_FragCoord.yx,uSeed+7.0));
          float s=sqrt(b.w); oP=vec4(xz.x,y+0.03,xz.y,0.6+0.7*r.x); float o=jet?0.15*r.y:0.55+0.75*r.y, up=jet?2.3+1.9*r.z:1.2+1.5*r.z*(0.6+0.4*sin(a*7.0)); oV=vec4(d.x*o*s,up*s,d.y*o*s,r.w*0.755); return; }
        for(int i=0;i<4;i++){ vec4 r=h4(vec3(gl_FragCoord.xy+float(i)*71.0,uSeed+float(i)*3.7)); vec2 uv; vec2 n=vec2(0);
          if(r.x<uC.z){ ivec2 q=ivec2(vec2(r.y,r.z)*uC.xy); vec4 cc=texelFetch(tC,q,0); uv=cc.xy+(vec2(r.w,fract(r.x*77.7))-0.5)*0.2/uRect.zw; n=cc.zw; }
          else { uv=vec2(r.y,r.z); if(outside(uRect.xy+uv*uRect.zw)) continue; }
          vec4 fo=texture(tFo,uv); float nn=length(n); bool wall=nn>0.0; float k=fo.a*(wall?0.35+1.35*nn:0.55)*uAmt; if(k<0.05) continue;
          vec4 r2=h4(vec3(uv*913.0,uSeed+float(i))); if(r2.x>k*uDt*(wall?26.0:14.0)) continue;
          vec4 w=texture(tW,uv),f=texture(tFl,uv); if(w.g<0.03) continue; vec2 xz=uRect.xy+uv*uRect.zw; float e=clamp(k,0.0,1.4);
          vec2 hv=f.zw*(wall?-0.15:0.75)+n*(0.3+0.9*r2.y)+(vec2(r2.z,r2.w)-0.5)*(0.7+1.1*e); bool mist=r.w>0.90&&e>0.45; float up=(wall?0.8+4.4*r2.y*e:0.5+1.9*r2.y*e)*(mist?0.7:1.0);
          oP=vec4(xz.x,w.r+0.02,xz.y,mist?0.9+1.1*r2.z:0.5+0.9*r2.z); oV=vec4(hv.x,up,hv.y,mist?0.75+0.25*r2.w:r2.w*0.73); return; }
      }`, u);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    this.mat = new THREE.ShaderMaterial({ name: 'spray', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { tP: u.tP, tV: u.tV, uResolution: U.uResolution, uTone: w.uniforms.uTone, uFoamTint: w.uniforms.uFoamTint, ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS },
      vertexShader: /* glsl */`${SUN_SHADOW_GLSL} uniform vec3 uCelDir; uniform sampler2D tP,tV; uniform vec2 uResolution; varying vec2 q; varying vec4 vS; varying vec4 vL;
        void main(){ ivec2 c=ivec2(gl_InstanceID%64,gl_InstanceID/64); vec4 P=texelFetch(tP,c,0),V=texelFetch(tV,c,0); if(P.w<=0.0){ gl_Position=vec4(2,2,2,1); return; }
          bool mist=V.w>0.74; float seed=fract(V.w*131.7), age=1.0-clamp(P.w/(mist?1.7:0.9),0.0,1.0), size=mist?0.20+0.26*seed:(0.045+0.075*seed*seed)*(seed>0.80?2.4:1.0);
          vec4 m=viewMatrix*vec4(P.xyz,1.0); vec3 vv=(viewMatrix*vec4(V.xyz,0.0)).xyz; vec2 d=!mist&&length(vv.xy)>0.05?normalize(vv.xy):vec2(0,1), e=vec2(d.y,-d.x); float k=projectionMatrix[1][1]*uResolution.y*0.5/-m.z; size=max(size,1.5/k); // never thinner than a pixel and a half: no glitter
          float st=mist||seed>0.80?1.0:1.0+min(1.3,length(vv.xy)*0.22); m.xy+=(d*position.y*st+e*position.x)*size; gl_Position=projectionMatrix*m;
          vec2 l=normalize((viewMatrix*vec4(uCelDir,0.0)).xy+1e-4); q=position.xy; vS=vec4(mist?1.0:0.0,seed,age,size*k); vL=vec4(dot(l,e),dot(l,d),sunShadow(P.xyz),0.0); }`,
      fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform vec3 uTone[4],uFoamTint; varying vec2 q; varying vec4 vS; varying vec4 vL;
        void main(){ vec2 s=vS.x>0.5?puffShape(q,vS.y,vS.z,vS.w,vL.xy):dropShape(q,vS.y,vS.z,vS.w,vL.xy); if(s.x<0.02) discard; float lit=celRamp(vL.z);
          vec3 a=mix(mix(uTone[0],uFoamTint,vS.x>0.5?0.62:0.35),uFoamTint,s.y), c=mix(celShade(a,1.0)*1.12,a*uCelKey,lit*mix(0.62,1.0,s.y)); gl_FragColor=vec4(c*s.x,s.x)*(vS.x>0.5?0.92:1.0); }` });
    this.object = new THREE.Mesh(g, this.mat); this.object.frustumCulled = false; this.object.layers.set(LAYER.FX); this.object.name = 'spray'; this.object.renderOrder = 3;
  }
  update(_dt: number): void { /* CPU side has nothing to do */ }
  burst(x: number, z: number, r: number, s: number): void { if (this.bursts.length < 8) this.bursts.push(new THREE.Vector4(x, z, r, s)); }
  gpu(r: THREE.WebGLRenderer, dt: number): void {
    const u = this.pass.u; u.uDt.value = Math.min(dt, 0.05); u.uSeed.value = (this.frame++ * 1.618) % 997; u.tFo.value = this.w.fields.foam.read.texture; u.uNB.value = this.bursts.length; this.bursts.forEach((b, i) => (u.uB.value as THREE.Vector4[])[i].copy(b)); this.bursts.length = 0;
    u.tP.value = this.st.read.textures[0]; u.tV.value = this.st.read.textures[1]; this.pass.render(r, this.st.write); this.st.swap(); u.tP.value = this.st.read.textures[0]; u.tV.value = this.st.read.textures[1];
  }
  dispose(): void { this.st.dispose(); this.pass.dispose(); this.cand.dispose(); this.mat.dispose(); this.object.geometry.dispose(); }
}
