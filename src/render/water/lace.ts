/** Procedural tileable pattern shared by all fluids, generated once on the GPU.
 *  r = large foam web and g = fine web, both 0 on the threads and about 1 in the middle of the holes, b = 0 on small bubbles .. 1 between them, a = broad noise. All periodic on uv 0..1. */
import * as THREE from 'three';
import { Pass, guarded, target } from './gpu';

const cache = new WeakMap<THREE.WebGLRenderer, THREE.WebGLRenderTarget>();
export function laceTexture(r: THREE.WebGLRenderer, size = 1024): THREE.Texture {
  let rt = cache.get(r);
  if (!rt) {
    rt = target(size, size, { type: THREE.UnsignedByteType, repeat: true, mips: true });
    rt.texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    const p = new Pass('lace', /* glsl */`out vec4 o;
      vec2 h2(vec2 p){ uvec2 q = uvec2(ivec2(p)+ivec2(7919)); q = q*uvec2(1597334677u,3812015801u); uint n = (q.x^q.y)*1597334677u; uint m = n*3812015801u; return vec2(n>>8u, (m^(m>>13u))>>8u)/16777215.0; }
      float vn(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
        float a=h2(mod(i,n)).x,b=h2(mod(i+vec2(1,0),n)).x,c=h2(mod(i+vec2(0,1),n)).x,d=h2(mod(i+vec2(1,1),n)).x; return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      float fbm(vec2 uv, float n){ float s=0.0,a=0.5,t=0.0; for(int i=0;i<6;i++){ s+=a*vn(uv*n+float(i)*17.0,n); t+=a; a*=0.52; n*=2.0; } return s/t; }
      vec3 wor(vec2 uv, float n, float seed){ vec2 p=uv*n,i=floor(p),f=fract(p); float a=9.0,b=9.0,id=0.0;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 h=h2(mod(i+g,n)+seed); vec2 d=g+0.5+(h-0.5)*0.92-f; float l=dot(d,d); if(l<a){b=a;a=l;id=h.x;}else if(l<b)b=l; }
        return vec3(sqrt(a),sqrt(b),id); }
      // distance to the nearest cell wall: gives clean filaments
      float wall(vec2 uv, float n, float seed){ vec2 p=uv*n,i=floor(p),f=fract(p); float m=9.0; vec2 mg,mr;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 d=g+0.5+(h2(mod(i+g,n)+seed)-0.5)*0.92-f; float l=dot(d,d); if(l<m){m=l;mg=g;mr=d;} }
        float e=9.0; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y); vec2 d=g+0.5+(h2(mod(i+g,n)+seed)-0.5)*0.92-f; if(dot(mr-d,mr-d)>1e-5) e=min(e,dot(0.5*(mr+d),normalize(d-mr))); }
        return e; }
      void main(){
        vec2 uv=vUv;
        vec2 w1=vec2(fbm(uv,5.0),fbm(uv.yx+0.31,5.0))-0.5, w2=vec2(fbm(uv+0.17,16.0),fbm(uv.yx+0.53,16.0))-0.5;
        float a=wall(uv+w1*0.15+w2*0.012,9.0,11.0), b=wall(uv+w1*0.08+w2*0.010,22.0,23.0); vec3 bub=wor(uv+w2*0.004,54.0,41.0);
        o=vec4(clamp(a*2.0,0.0,1.0),clamp(b*2.0,0.0,1.0),smoothstep(0.10,0.55,bub.x-0.12*bub.z),clamp((fbm(uv+0.7,4.0)-0.5)*1.9+0.5,0.0,1.0));
      }`, {});
    guarded(r, () => p.render(r, rt!)); p.dispose(); cache.set(r, rt);
  }
  return rt.texture;
}
