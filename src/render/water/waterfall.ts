/** createWaterfall(): falling sheets whose pattern is tied to each parcel's fall time, so it stretches and tears exactly as gravity would do it. */
import * as THREE from 'three';
import type { Engine } from '../engine';
import { LAYER } from '../shared';
import { laceTexture } from './lace';
import { MOLTEN_GLSL } from './molten';
import { Motes } from './motes';
import { WATER_PRESETS, type WaterKind } from './presets';
import { FRAG_PARS, VERT_PARS, fluidUniforms } from './shading';
import type { Source, Water } from './water';

export interface WaterfallOptions {
  /** centre of the lip */
  x: number; y: number; z: number;
  /** compass degrees the water leaves the lip toward (0 = +Z) */
  dir: number; width: number; bottomY: number;
  /** horizontal speed at the lip u/s: 0.4 clings to the rock, 2.5 leaps clear */
  speed?: number;
  /** 0..1.5 amount of water: thin veil … thundering */
  flow?: number;
  /** how early it tears into strands 0..1 */
  breakup?: number;
  kind?: WaterKind | 'lava';
  /** water body it lands in: gets inflow, foam, churn */
  into?: Water; /** u³/s fed into it (default from width & flow); pair with a drain or an open edge, or set 0 */ rate?: number;
  /** foam disc at the bottom when there is no `into` (default true) */
  pool?: boolean;
  mist?: number;
  /** dissolve into mist before reaching bottomY (falls off floating islands) */
  fade?: boolean;
  gravity?: number;
}
export class Waterfall {
  readonly group = new THREE.Group(); private u: Record<string, THREE.IUniform>; private motes: Motes[] = []; private src: Source[] = []; private t = 0; private base: [number, number][] = [];
  /** where the sheet lands */
  readonly land: THREE.Vector3; private flow: number; private mats: THREE.Material[] = [];
  constructor(engine: Engine, readonly o: WaterfallOptions) {
    const q = engine.quality, a = (o.dir * Math.PI) / 180, dx = Math.sin(a), dz = Math.cos(a), G = o.gravity ?? 7, H = Math.max(0.3, o.y - o.bottomY), v0 = o.speed ?? 1.1, tm = Math.sqrt((2 * H) / G), lava = o.kind === 'lava', fl = this.flow = o.flow ?? 1; this.group.name = 'waterfall';
    const look = WATER_PRESETS[(lava ? 'sea' : (o.kind ?? 'lake')) as WaterKind]; this.land = new THREE.Vector3(o.x + dx * v0 * tm, o.bottomY, o.z + dz * v0 * tm);
    this.u = fluidUniforms(look, laceTexture(engine.renderer, q.name === 'low' ? 512 : 1024), { uT: { value: 0 }, uFall: { value: new THREE.Vector4(tm, o.width * 0.5, o.breakup ?? 0.6, fl) }, uFade: { value: o.fade ? 1 : 0 }, uBnd: { value: new THREE.Vector4(1e4, 1e4, 1, 0) }, uFoamTint: { value: new THREE.Color(0.93, 0.965, 0.975) } });
    const layers = lava ? 1 : q.name === 'low' ? 2 : 3, nu = Math.max(6, Math.min(40, Math.round(o.width / 0.22))), nv = Math.max(14, Math.min(60, Math.round((H + 1) / 0.28)));
    for (let L = 0; L < layers; L++) {
      const lead = 0.35, sp = v0 * (1 + L * 0.16), hw = o.width * 0.5 * (1 + L * 0.05), pos: number[] = [], nor: number[] = [], at: number[] = [], idx: number[] = [];
      for (let j = 0; j <= nv; j++) {
        const f = j / nv, t = f < 0.12 ? -(1 - f / 0.12) * (lead / v0) : ((f - 0.12) / 0.88) * tm, fall = Math.max(0, t), h = t < 0 ? v0 * t : sp * t, y = -0.5 * G * fall * fall + 0.03 * (L + 1), vy = -G * fall, ln = Math.hypot(sp, vy), nx = -vy / ln, ny = sp / ln;
        for (let i = 0; i <= nu; i++) { const u = ((i / nu) * 2 - 1) * hw * (1 - 0.05 * f), arc = -0.12 * (u / hw) ** 2 * Math.min(1, fall * 2); pos.push(o.x + dx * (h + arc) + dz * u, o.y + y, o.z + dz * (h + arc) - dx * u); nor.push(dx * nx, ny, dz * nx); at.push(u, t, L); }
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i; idx.push(p, p + nu + 1, p + 1, p + 1, p + nu + 1, p + nu + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.ShaderMaterial({ name: 'waterfall', lights: true, uniforms: this.u, defines: lava ? { MOLTEN: 1 } : {}, transparent: !lava, depthWrite: L === 0, side: THREE.DoubleSide, blending: lava ? THREE.NoBlending : THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: VERT_PARS + /* glsl */`attribute vec3 aF; uniform sampler2D tLace; uniform float uT; uniform vec4 uFall; varying vec3 vF; varying vec3 vN;
          void main(){ float t=max(aF.y,0.0), k=clamp(t/uFall.x,0.0,1.0), e=uT-aF.y; float b=textureLod(tLace,vec2(aF.x*0.055+aF.z*0.37,e*0.11),3.0).a-0.5, b2=textureLod(tLace,vec2(aF.x*0.17+aF.z*0.21,e*0.27),2.0).a-0.5;
            #ifdef MOLTEN
              b*=0.35; b2*=0.3;
            #endif
            vec3 p=position+normal*(b*0.42+b2*0.20)*(0.12+k); vF=aF; vN=normal; place(p,0.0,0.0); }`,
        fragmentShader: FRAG_PARS + MOLTEN_GLSL + /* glsl */`uniform float uT,uFade; uniform vec4 uFall; uniform vec3 uFoamTint; varying vec3 vF, vN;
          float dens(float u, float e, float L, out vec4 n1){ vec4 n0=texture(tLace,vec2(u*0.10+L*0.31,e*0.15)); n1=texture(tLace,vec2(u*0.37+L*0.53,e*0.33)); vec4 n2=texture(tLace,vec2(u*1.15+L*0.17,e*0.85)); return n0.a*0.55+n0.g*0.22+n1.a*0.30+n1.g*0.26+n2.b*0.16+n2.g*0.10; }
          void main(){ float k=clamp(vF.y/uFall.x,0.0,1.0), e=uT-vF.y, L=vF.z; float wob=(texture(tLace,vec2(vF.x*0.04+L*0.2,e*0.09)).a-0.5)*1.1*k; float u=vF.x+wob;
            vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.0) N=-N; vec4 n1,nn; float d=dens(u,e,L,n1), dx=dens(u+0.05,e,L,nn), dy=dens(u,e+0.03,L,nn); vec3 R=normalize(cross(vec3(0,1,0),vN)+1e-5), T=cross(vN,R); vec3 Nb=normalize(N+(R*(d-dx)*2.6-T*(d-dy)*1.3)*(0.5+0.8*k));
          #ifdef MOLTEN
            float ed=smoothstep(0.0,0.10,uFall.y-abs(vF.x)+(n1.a-0.5)*0.12); if(ed<0.5) discard; float cr=smoothstep(0.66,1.12,d+k*0.12-0.06); vec3 c=blackbody(clamp(0.78+0.14*(n1.a-0.5)-cr*0.46-k*0.08-0.30*smoothstep(0.65,1.0,abs(vF.x)/uFall.y),0.0,1.0)); float nl=max(dot(Nb,uSunDir),0.0); c+=0.04*uSunColor*nl*getShadowMask(); gl_FragColor=vec4(c,1.0);
          #else
            float br=uFall.z*k, th=(L<0.5?mix(-0.05,0.86,pow(br,0.75)):mix(0.62,0.98,br))+(1.0-uFall.w)*0.35; float cov=smoothstep(th-0.10,th+0.22,d);
            float ed=smoothstep(0.0,0.10+0.32*k,uFall.y-abs(vF.x)+(n1.g-0.45)*(0.12+0.5*k)); float a=cov*ed*smoothstep(-0.33,-0.1,vF.y);
            if(uFade>0.5) a*=smoothstep(1.0,0.35,k+(n1.a-0.5)*0.4);
            if(a<0.02) discard;
            float sh=getShadowMask()*cloudShadow(vW); vec3 amb=mix(skyFloor(),skyIrradiance(Nb)*RECIPROCAL_PI,0.6), lg,ld; lamps(Nb,V,0.02,lg,ld);
            float white=clamp(0.10+k*1.25+(d-0.75)*1.1+L*0.12,0.0,1.0);
            // clear water near the lip: you see the rock through it
            vec2 suv=gl_FragCoord.xy/uResolution; vec3 nv=(viewMatrix*vec4(Nb,0.0)).xyz; vec3 bg=textureLod(tOpaque,clamp(suv+nv.xy*0.018*vec2(uResolution.y/uResolution.x,1.0),0.001,0.999),0.0).rgb;
            float nvd=max(dot(Nb,V),0.03), fr=0.02+0.98*pow(1.0-nvd,5.0); vec3 clear=body(bg,0.35+0.5*d,0.3,V,sh,amb,ld); clear=mix(clear,skyRad(reflect(-V,Nb),0.12),fr*0.8);
            float wrap=clamp((dot(Nb,uSunDir)+0.45)/1.45,0.0,1.0), back=pow(clamp(dot(-V,uSunDir)*0.5+0.5,0.0,1.0),4.0); vec3 foam=uFoamTint*(uSunColor*sh*(wrap*0.85+back*0.55)*RECIPROCAL_PI+amb*(0.62+0.38*smoothstep(0.5,1.1,d))+ld*1.3); foam=mix(foam,foam*(uSss*0.7+0.5),0.45*(1.0-smoothstep(0.6,1.05,d)));
            vec3 c=mix(clear,foam,white); c+=uSunColor*sh*min(ggx(Nb,normalize(uSunDir+V),uSunDir,V,0.02),6.0)*0.6+min(lg,vec3(6.0));
            float al=a*mix(0.86,1.0,1.0-white)*(L<0.5?1.0:0.85); gl_FragColor=vec4(c*al,al);
          #endif
          }` });
      const mesh = new THREE.Mesh(g, m); mesh.layers.set(lava ? LAYER.OPAQUE : LAYER.REFRACT); mesh.renderOrder = 4 + L; mesh.receiveShadow = true; mesh.castShadow = lava; mesh.name = 'fall-' + L; this.group.add(mesh); this.mats.push(m);
    }
    const lx = this.land.x, lz = this.land.z, hw = o.width * 0.42, A: [number, number, number] = [lx + dz * hw, o.bottomY + 0.1, lz - dx * hw], B: [number, number, number] = [lx - dz * hw, o.bottomY + 0.1, lz + dx * hw];
    const mist = o.mist ?? 1; if (lava) { if (mist > 0) this.addMotes(new Motes(engine, { kind: 'embers', count: 40 * mist, from: A, to: B, vel: [dx * 0.3, 1.6, dz * 0.3], spread: 0.9 })); }
    else if (mist > 0) {
      const e = Math.sqrt(H / 5) * fl, up = o.fade ? o.bottomY + H * 0.35 : o.bottomY; A[1] = B[1] = up + 0.1;
      this.addMotes(new Motes(engine, { kind: 'mist', count: Math.min(110, 16 * o.width * mist + 16), from: A, to: B, jitter: 0.5, vel: [dx * 0.8 * e, 0.75 * e, dz * 0.8 * e], spread: 0.9 * e, size: 0.75 + 0.35 * e, opacity: 0.17 * mist }));
      if (!o.fade) this.addMotes(new Motes(engine, { kind: 'drops', count: Math.min(260, 45 * o.width * mist), from: A, to: B, jitter: 0.25, vel: [dx * 0.8, 2.1 * e, dz * 0.8], spread: 1.1 * e }));
    }
    const n = Math.max(1, Math.round(o.width / 0.9)); for (let i = 0; i < n; i++) { const s = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; this.base.push([lx + dz * hw * s, lz - dx * hw * s]); }
    if (o.into && !o.fade) { const rate = (o.rate ?? 0.35 * o.width * fl) / n; for (const [bx, bz] of this.base) this.src.push(o.into.addSource({ x: bx + dx * 0.2, z: bz + dz * 0.2, r: 0.75, rate, vx: dx * 1.4, vz: dz * 1.4, foam: 5 * fl })); }
    else if (o.pool !== false && !lava && !o.fade) this.group.add(this.disc(o, dx, dz));
  }
  private addMotes(m: Motes): void { this.motes.push(m); this.group.add(m.object); }
  private disc(o: WaterfallOptions, dx: number, dz: number): THREE.Mesh {
    const R = o.width * 0.5 + 1.1, g = new THREE.PlaneGeometry(R * 2.4, 2.8, 1, 1).rotateX(-Math.PI / 2).rotateY((o.dir * Math.PI) / 180); const m = new THREE.ShaderMaterial({ name: 'fall-disc', lights: true, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: VERT_PARS + `varying vec2 q; varying vec2 vR; void main(){ q=uv*2.0-1.0; vR=q*vec2(${(R * 1.2).toFixed(2)},1.4); place((modelMatrix*vec4(position,1.0)).xyz,0.03,0.05); }`,
      fragmentShader: FRAG_PARS + /* glsl */`uniform float uT; uniform vec3 uFoamTint; varying vec2 q,vR; void main(){ float r=length(q); if(r>1.0) discard; vec2 dir=normalize(vR+1e-4); float p0=fract(uT*0.5),p1=fract(uT*0.5+0.5),w=abs(p0*2.0-1.0); vec4 l=mix(texture(tLace,(vR-dir*p0*0.9)*0.24),texture(tLace,(vR-dir*p1*0.9)*0.24+0.4),w); float D=lacePattern(l), d=1.0-r; float a=smoothstep(0.95-d*1.2,1.15-d*1.0,D)*smoothstep(0.0,0.2,d); float sh=getShadowMask(); vec3 c=uFoamTint*(uSunColor*sh*max(uSunDir.y,0.1)*RECIPROCAL_PI+skyFloor()); gl_FragColor=vec4(c*a,a)*0.95; }` });
    const d = new THREE.Mesh(g, m); d.position.set(this.land.x + dx * 0.35, o.bottomY + 0.03, this.land.z + dz * 0.35); d.layers.set(LAYER.REFRACT); d.renderOrder = 3; d.receiveShadow = true; this.mats.push(m); return d;
  }
  /** 0..1.5: throttle at run time (sluice gates) */
  setFlow(f: number): void { this.flow = f; (this.u.uFall.value as THREE.Vector4).w = f; for (const m of this.motes) m.amount = Math.min(1, f); this.group.visible = f > 0.02; for (const s of this.src) s.enabled = f > 0.02; }
  update(dt: number, _t = 0): void {
    this.t += dt; this.u.uT.value = this.t; const w = this.o.into; if (!w || this.o.fade || this.flow < 0.05) return;
    // churn where it lands
    const T = Math.min(dt, 0.05) * 60;
    for (let i = 0; i < this.base.length; i++) { const k = Math.sin(this.t * (9 + i * 1.7) + i * 2.4); if (k > 0.4) w.addFoam(this.base[i][0], this.base[i][1], 1.25, 0.16 * this.flow * T); w.churn(this.base[i][0] + Math.sin(this.t * 5 + i) * 0.3, this.base[i][1] + Math.cos(this.t * 4.3 + i * 2) * 0.3, 0.6, k * 0.035 * this.flow * T); }
  }
  dispose(): void { for (const m of this.motes) m.dispose(); for (const s of this.src) this.o.into?.sources.delete(s); this.group.removeFromParent(); this.group.traverse((c) => (c as THREE.Mesh).geometry?.dispose()); for (const m of this.mats) m.dispose(); }
}
