/** Stateless GPU particles for steady emitters: waterfall mist, droplets, embers, steam, drawn as cel puffs, drops and sparks. Everything is a function of time and instance id, so they cost no simulation. FX layer. */
import * as THREE from 'three';
import type { Engine } from '../engine';
import { LAYER, U } from '../shared';
import { CEL_GLSL, CEL_UNIFORMS } from '../cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '../sunshadow';
import { PUFF_GLSL } from './puffs';

export type MoteKind = 'mist' | 'drops' | 'embers' | 'steam';
export interface MoteOptions {
  kind: MoteKind; count: number;
  /** emitters sit along this segment, `jitter` units around it */
  from: [number, number, number]; to?: [number, number, number]; jitter?: number;
  /** mean velocity and random spread, u/s */
  vel?: [number, number, number]; spread?: number; gravity?: number;
  life?: number; size?: number; opacity?: number; color?: string;
}
const DEF: Record<MoteKind, { vel: [number, number, number]; spread: number; gravity: number; life: number; size: number; opacity: number }> = {
  mist: { vel: [0, 0.7, 0], spread: 0.8, gravity: 0.15, life: 2.8, size: 0.9, opacity: 0.10 },
  drops: { vel: [0, 2.2, 0], spread: 1.3, gravity: 8.5, life: 0.75, size: 0.10, opacity: 0.8 },
  embers: { vel: [0, 0.9, 0], spread: 0.45, gravity: -0.25, life: 3.4, size: 0.035, opacity: 1 },
  steam: { vel: [0, 0.8, 0], spread: 0.3, gravity: -0.1, life: 4, size: 0.8, opacity: 0.09 },
};
export class Motes {
  readonly object: THREE.Mesh; private mat: THREE.ShaderMaterial;
  constructor(engine: Engine, o: MoteOptions) {
    const d = DEF[o.kind], hot = o.kind === 'embers', soft = o.kind === 'mist' || o.kind === 'steam', n = Math.max(1, Math.round(o.count * (soft ? 0.55 : 1) * Math.max(0.35, engine.quality.particles)));
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    const a = new THREE.Vector3(...o.from), b = new THREE.Vector3(...(o.to ?? o.from)); g.boundingSphere = new THREE.Sphere(a.clone().lerp(b, 0.5), a.distanceTo(b) / 2 + 8);
    this.mat = new THREE.ShaderMaterial({ name: 'motes-' + o.kind, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: hot ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, defines: { [hot ? 'HOT' : soft ? 'SOFT' : 'DROPS']: 1 },
      uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, uResolution: U.uResolution,
        uA: { value: a }, uB: { value: b }, uV: { value: new THREE.Vector3(...(o.vel ?? d.vel)) }, uP: { value: new THREE.Vector4(o.jitter ?? 0.2, o.spread ?? d.spread, o.gravity ?? d.gravity, o.life ?? d.life) }, uS: { value: new THREE.Vector2(o.size ?? d.size, o.opacity ?? d.opacity) }, uTint: { value: new THREE.Color(o.color ?? '#ffffff') }, uAmt: { value: 1 } },
      vertexShader: /* glsl */`${SUN_SHADOW_GLSL} uniform vec3 uA,uB,uV,uCelDir; uniform vec4 uP; uniform vec2 uS,uResolution; uniform float uAmt; varying vec2 q; varying vec4 vS,vL;
        vec4 h4(float n){ vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)); p+=dot(p,p.wzxy+33.33); return fract((p.xxyz+p.yzzw)*p.zywx); }
        void main(){ float id=float(gl_InstanceID)+1.0; vec4 r=h4(id*1.37); float life=uP.w*(0.6+0.8*r.x), cyc=uTime/life+r.y*13.0, k=fract(cyc), age=k*life; vec4 h=h4(id*7.1+floor(cyc)*19.7), h2=h4(id*3.3+floor(cyc)*5.9+91.0);
          if(r.w>uAmt){ gl_Position=vec4(2,2,2,1); return; }
          vec3 p=mix(uA,uB,h.x)+(vec3(h.y,h.z,h.w)-0.5)*2.0*uP.x*vec3(1,0.3,1); float an=h2.x*6.2832; vec3 v=uV*(0.5+h2.y)+vec3(cos(an),0.0,sin(an))*uP.y*sqrt(h2.z);
          #if defined(SOFT)
            float dr=1.4; vec3 wnd=vec3(uWind.x,0.0,uWind.y)*uWind.z*1.2; p+=v*(1.0-exp(-dr*age))/dr+wnd*(age-(1.0-exp(-dr*age))/dr); p.y-=0.5*uP.z*age*age; vec3 vv=vec3(0); float size=uS.x*(0.34+0.34*k)*(0.6+0.8*r.z);
          #elif defined(HOT)
            p+=v*age; p.y-=0.5*uP.z*age*age; p.xz+=vec2(sin(age*2.3+r.x*40.0),cos(age*1.9+r.z*40.0))*0.16*age+vec2(uWind.x,uWind.y)*uWind.z*0.5*age; vec3 vv=vec3(0); float size=uS.x*(0.5+r.z)*(1.0-k*0.6);
          #else
            p+=v*age; p.y-=0.5*uP.z*age*age; vec3 vv=v-vec3(0,uP.z*age,0); float size=uS.x*(0.5+1.1*r.z*r.z)*mix(0.8,1.5,k);
          #endif
          vec4 m=viewMatrix*vec4(p,1.0); vec3 w=(viewMatrix*vec4(vv,0.0)).xyz; vec2 d=length(w.xy)>0.05?normalize(w.xy):vec2(0,1), e=vec2(d.y,-d.x); float st=1.0+min(1.4,length(w.xy)*0.2), K=projectionMatrix[1][1]*uResolution.y*0.5/-m.z; size=max(size,1.4/K); m.xy+=(d*position.y*st+e*position.x)*size;
          gl_Position=projectionMatrix*m; q=position.xy; vec2 l=normalize((viewMatrix*vec4(uCelDir,0.0)).xy+1e-4); vS=vec4(k,r.z,h2.w,size*K); vL=vec4(dot(l,e),dot(l,d),1.0,smoothstep(1.0,2.5,-m.z));
          #ifndef HOT
            vL.z=sunShadow(p);
          #endif
        }`,
      fragmentShader: /* glsl */`${CEL_GLSL} ${PUFF_GLSL} uniform vec2 uS; uniform vec3 uTint; uniform float uTime; varying vec2 q; varying vec4 vS,vL;
        void main(){
          #ifdef HOT
            // a spark: white-hot heart in a coloured diamond, going out from the rim
            float d=abs(q.x)+abs(q.y), t=1.0-vS.x, R=0.35+0.6*smoothstep(0.0,0.35,t), aa=1.2/max(vS.w,1.0), a=smoothstep(R+aa,R-aa,d); if(a<0.02) discard; float fl=0.8+0.2*sin(uTime*(5.0+vS.y*6.0)+vS.z*50.0);
            vec3 c=mix(vec3(1.9,0.22,0.03),mix(vec3(2.6,1.0,0.16),vec3(3.2,2.6,1.4),step(d,R*0.4)),smoothstep(0.25,0.4,t))*fl; gl_FragColor=vec4(c*uTint*a*uS.y,a*0.0); return;
          #else
            #ifdef SOFT
              vec2 s=puffShape(q,vS.y,vS.x,vS.w,vL.xy); float al=min(1.0,uS.y*5.0+0.12)*vL.w; vec3 a=mix(uTint*vec3(0.70,0.80,0.90),uTint,s.y);
            #else
              vec2 s=dropShape(q,vS.y,vS.x,vS.w,vL.xy); float al=min(1.0,uS.y*1.2)*vL.w; vec3 a=mix(uTint*vec3(0.55,0.86,0.92),uTint,s.y);
            #endif
            s.x*=al; if(s.x<0.02) discard; vec3 c=mix(celShade(a,1.0)*1.12,a*uCelKey,celRamp(vL.z)*mix(0.62,1.0,s.y)); gl_FragColor=vec4(c*s.x,s.x);
          #endif
        }` });
    this.object = new THREE.Mesh(g, this.mat); this.object.layers.set(LAYER.FX); this.object.name = 'motes-' + o.kind; this.object.renderOrder = 4;
  }
  /** 0..1 share of particles alive */
  set amount(v: number) { this.mat.uniforms.uAmt.value = v; this.object.visible = v > 0; }
  dispose(): void { this.object.removeFromParent(); this.object.geometry.dispose(); this.mat.dispose(); }
}
