/** Stateless GPU particles for steady emitters: waterfall mist, droplets, embers, steam. Everything is a function of time and instance id, so they cost no simulation. FX layer. */
import * as THREE from 'three';
import type { Engine } from '../engine';
import { LAYER, U } from '../shared';
import { SKY_GLSL, SKY_UNIFORMS } from '../sky';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '../sunshadow';
import { laceTexture } from './lace';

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
    const d = DEF[o.kind], n = Math.max(1, Math.round(o.count * Math.max(0.35, engine.quality.particles))), hot = o.kind === 'embers', soft = o.kind === 'mist' || o.kind === 'steam';
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    const a = new THREE.Vector3(...o.from), b = new THREE.Vector3(...(o.to ?? o.from)); g.boundingSphere = new THREE.Sphere(a.clone().lerp(b, 0.5), a.distanceTo(b) / 2 + 8);
    this.mat = new THREE.ShaderMaterial({ name: 'motes-' + o.kind, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: hot ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, defines: { [hot ? 'HOT' : soft ? 'SOFT' : 'DROPS']: 1 },
      uniforms: { ...SKY_UNIFORMS, ...SUN_SHADOW_UNIFORMS, uSunColor: U.uSunColor, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, tLace: { value: laceTexture(engine.renderer, engine.quality.name === 'low' ? 512 : 1024) },
        uA: { value: a }, uB: { value: b }, uV: { value: new THREE.Vector3(...(o.vel ?? d.vel)) }, uP: { value: new THREE.Vector4(o.jitter ?? 0.2, o.spread ?? d.spread, o.gravity ?? d.gravity, o.life ?? d.life) }, uS: { value: new THREE.Vector2(o.size ?? d.size, o.opacity ?? d.opacity) }, uTint: { value: new THREE.Color(o.color ?? '#ffffff') }, uAmt: { value: 1 } },
      vertexShader: /* glsl */`${SUN_SHADOW_GLSL} ${SKY_GLSL} uniform vec3 uA,uB,uV; uniform vec4 uP; uniform vec2 uS,uResolution; uniform float uAmt; varying vec2 q; varying vec4 vS; varying vec3 vP,vAmb; varying float vZ,vPx,vSh;
        vec4 h4(float n){ vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)); p+=dot(p,p.wzxy+33.33); return fract((p.xxyz+p.yzzw)*p.zywx); }
        void main(){ float id=float(gl_InstanceID)+1.0; vec4 r=h4(id*1.37); float life=uP.w*(0.6+0.8*r.x), cyc=uTime/life+r.y*13.0, k=fract(cyc), age=k*life; vec4 h=h4(id*7.1+floor(cyc)*19.7), h2=h4(id*3.3+floor(cyc)*5.9+91.0);
          if(r.w>uAmt){ gl_Position=vec4(2,2,2,1); return; }
          vec3 p=mix(uA,uB,h.x)+(vec3(h.y,h.z,h.w)-0.5)*2.0*uP.x*vec3(1,0.3,1); float an=h2.x*6.2832; vec3 v=uV*(0.5+h2.y)+vec3(cos(an),0.0,sin(an))*uP.y*sqrt(h2.z);
          #if defined(SOFT)
            float dr=1.4; vec3 wnd=vec3(uWind.x,0.0,uWind.y)*uWind.z*1.2; p+=v*(1.0-exp(-dr*age))/dr+wnd*(age-(1.0-exp(-dr*age))/dr); p.y-=0.5*uP.z*age*age; vec3 vv=vec3(0); float size=uS.x*(0.35+0.9*k)*(0.7+0.6*r.z);
          #elif defined(HOT)
            p+=v*age; p.y-=0.5*uP.z*age*age; p.xz+=vec2(sin(age*2.3+r.x*40.0),cos(age*1.9+r.z*40.0))*0.16*age+vec2(uWind.x,uWind.y)*uWind.z*0.5*age; vec3 vv=vec3(0); float size=uS.x*(0.5+r.z)*(1.0-k*0.6);
          #else
            p+=v*age; p.y-=0.5*uP.z*age*age; vec3 vv=v-vec3(0,uP.z*age,0); float size=uS.x*(0.5+1.1*r.z*r.z)*mix(0.8,1.5,k);
          #endif
          vec4 m=viewMatrix*vec4(p,1.0); vec3 w=(viewMatrix*vec4(vv,0.0)).xyz; vec2 d=length(w.xy)>0.05?normalize(w.xy):vec2(0,1); float st=1.0+min(1.8,length(w.xy)*0.24); m.xy+=(d*position.y*st+vec2(d.y,-d.x)*position.x)*size;
          gl_Position=projectionMatrix*m; q=position.xy; vS=vec4(k,r.z,h2.w,size); vP=p; vZ=-m.z; vPx=size*projectionMatrix[1][1]*uResolution.y*0.5/vZ; vSh=1.0; vAmb=vec3(0);
          #ifndef HOT
            vSh=sunShadow(p); vAmb=skyIrradiance(vec3(0,1,0))*0.3183;
          #endif
        }`,
      fragmentShader: /* glsl */`#include <packing>
        uniform sampler2D tLace,tOpaqueDepth; uniform vec2 uS,uResolution,uCamNearFar; uniform vec3 uSunDir,uSunColor,uTint; uniform float uTime; varying vec2 q; varying vec4 vS; varying vec3 vP,vAmb; varying float vZ,vPx,vSh;
        void main(){ float r=dot(q,q); if(r>1.0) discard; float zs=-perspectiveDepthToViewZ(texture(tOpaqueDepth,gl_FragCoord.xy/uResolution).r,uCamNearFar.x,uCamNearFar.y);
          #ifdef HOT
            float a=(1.0-r)*(1.0-r); float t=1.0-vS.x; float fl=0.65+0.35*sin(uTime*(9.0+vS.y*14.0)+vS.z*50.0); vec3 c=mix(vec3(2.2,0.20,0.02),vec3(9.0,3.6,0.7),t*t)*fl; gl_FragColor=vec4(c*uTint*a*smoothstep(0.0,0.25,t)*uS.y,0.0); return;
          #else
            vec3 d=normalize(vP-cameraPosition); float m=max(dot(d,uSunDir),0.0); vec3 sun=uSunColor*0.3183*vSh; float a; vec3 c;
            #ifdef SOFT
              float n=texture(tLace,q*0.05+vS.yz*3.0).a; float soft=clamp((zs-vZ)/0.8,0.0,1.0)*clamp((vZ-2.0)*0.5,0.0,1.0); a=(1.0-r)*(1.0-r)*(0.35+1.3*n)*smoothstep(0.0,0.18,vS.x)*smoothstep(1.0,0.45,vS.x)*uS.y*soft; c=vAmb*1.1+sun*(0.42+2.0*pow(m,5.0));
              // a hand's breadth of rainbow, where geometry allows it
              float deg=acos(clamp(-dot(d,uSunDir),-1.0,1.0))*57.2958, x=(deg-40.0)/2.6; c+=sun*vec3(smoothstep(0.55,0.85,x)*smoothstep(1.2,0.9,x),smoothstep(0.25,0.55,x)*smoothstep(0.85,0.55,x),smoothstep(-0.1,0.2,x)*smoothstep(0.5,0.25,x))*0.9;
            #else
              vec2 g=q*vec2(2.4,1.7)+vS.y*37.0, id=floor(g), H=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453); vec2 f=fract(g)-0.5-(H-0.5)*0.5; float R=(0.12+0.30*H.x*H.x)*mix(1.0,0.6,vS.x);
              float dots=smoothstep(R,R*0.45,length(f))*step(0.3,H.y+0.3*(1.0-vS.x))*smoothstep(1.0,0.6,r), blob=(1.0-r)*(1.0-r)*0.42; a=mix(blob,dots,smoothstep(5.0,13.0,vPx))*smoothstep(1.0,0.8,vS.x)*uS.y*clamp((zs-vZ)/0.1,0.0,1.0); c=vAmb*1.15+sun*(0.7+3.0*pow(m,8.0));
            #endif
            gl_FragColor=vec4(c*uTint*a,a);
          #endif
        }` });
    this.object = new THREE.Mesh(g, this.mat); this.object.layers.set(LAYER.FX); this.object.name = 'motes-' + o.kind; this.object.renderOrder = 4;
  }
  /** 0..1 share of particles alive */
  set amount(v: number) { this.mat.uniforms.uAmt.value = v; this.object.visible = v > 0; }
  dispose(): void { this.object.removeFromParent(); this.object.geometry.dispose(); this.mat.dispose(); }
}
