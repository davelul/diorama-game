/** createLava(): molten rock, drawn. Dark plates with a lighter rim drift on the current, tear at the seams, sink and re-form; between them the melt lies in flat bands from red to white-yellow. A Standard material, so lamps, shadows and fog all apply. */
import * as THREE from 'three';
import type { Bounds } from '@/levels/types';
import { clamp, lerp, smooth } from '@/core/math';
import type { Engine } from '../engine';
import { patchMaterial, type Patch } from '../patch';
import { LAYER, U } from '../shared';
import { perimeter, pull, sdf } from './bounds';
import { Pass, guarded, target } from './gpu';
import { laceTexture } from './lace';
import { MOLTEN_GLSL } from './molten';
import { Motes } from './motes';
import { ribbonGeometry, sampleRibbon, toRibbon, type PathPoint, type RibbonSample } from './ribbon';

export interface LavaOptions {
  /** river: source to mouth, [x,z] with `bed`, or [x, surfaceY, z] */
  path?: PathPoint[]; width?: number | ((s01: number) => number);
  /** lake: everything inside `bounds` where bed < y. Gets a glowing cut face at the slab's edge */
  bounds?: Bounds; y?: number;
  bed?: (x: number, z: number) => number; depth?: number;
  /** 0 = open incandescent melt … 1 = almost frozen over */
  crust?: number;
  /** brightness/temperature multiplier, default 1 */
  heat?: number;
  /** u/s; lava is slow: 0.1 lake … 0.8 steep river */
  speed?: number;
  /** plates per unit of length; bigger = smaller plates. default 0.5 */
  scale?: number;
  embers?: number; shimmer?: number;
  /** point lights along it. default 2–4; 0 = none */
  lights?: number; lightIntensity?: number;
  /** gas bubbles bursting per minute, default 14 */
  bubbles?: number;
}
const plates = new WeakMap<THREE.WebGLRenderer, THREE.WebGLRenderTarget>();
/** tileable: r = distance to the nearest seam, g = plate id, b = ropy wrinkles, a = vesicles and grain */
function plateTexture(r: THREE.WebGLRenderer, size: number): THREE.Texture {
  let rt = plates.get(r); if (rt) return rt.texture;
  rt = target(size, size, { type: THREE.UnsignedByteType, repeat: true, mips: true }); rt.texture.anisotropy = 8;
  const p = new Pass('lava-plates', /* glsl */`out vec4 o;
    vec2 h2(vec2 p){ uvec2 q=uvec2(ivec2(p)+ivec2(7919)); q=q*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; uint m=n*3812015801u; return vec2(n>>8u,(m^(m>>13u))>>8u)/16777215.0; }
    float vn(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(mod(i,n)).x,h2(mod(i+vec2(1,0),n)).x,f.x),mix(h2(mod(i+vec2(0,1),n)).x,h2(mod(i+vec2(1,1),n)).x,f.x),f.y); }
    float fbm(vec2 uv,float n){ float s=0.0,a=0.5,t=0.0; for(int i=0;i<6;i++){ s+=a*vn(uv*n+float(i)*17.0,n); t+=a; a*=0.5; n*=2.0; } return s/t; }
    vec2 cell(vec2 uv,float n,float seed){ vec2 p=uv*n,i=floor(p),f=fract(p); float m=9.0,id=0.0; vec2 mg,mr; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),h=h2(mod(i+g,n)+seed),d=g+0.5+(h-0.5)*0.9-f; float l=dot(d,d); if(l<m){m=l;mg=g;mr=d;id=h.y;} }
      float e=9.0; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y),d=g+0.5+(h2(mod(i+g,n)+seed)-0.5)*0.9-f; if(dot(mr-d,mr-d)>1e-5) e=min(e,dot(0.5*(mr+d),normalize(d-mr))); } return vec2(e,id); }
    void main(){ vec2 uv=vUv, w=vec2(fbm(uv,6.0),fbm(uv.yx+0.37,6.0))-0.5, w2=vec2(fbm(uv+0.13,28.0),fbm(uv.yx+0.71,28.0))-0.5; vec2 a=cell(uv+w*0.13+w2*0.028,6.0,3.0), b=cell(uv+w*0.05+w2*0.02,17.0,29.0);
      // secondary seams only cross some plates
      float e=min(a.x, b.x*0.55+0.10+0.30*step(0.45,a.y)); float rope=0.5+0.5*sin((uv.x*a.y+uv.y*(1.0-a.y)+w.x*0.35+w2.x*0.05)*150.0); rope=mix(rope,fbm(uv+0.21,40.0),0.35);
      vec2 v=cell(uv,64.0,51.0); o=vec4(clamp(e*1.7,0.0,1.0),fract(a.y*7.3+b.y*0.35),rope,clamp(fbm(uv+0.6,48.0)*0.75+0.35*smoothstep(0.0,0.35,v.x)*step(0.35,v.y),0.0,1.0)); }`, {});
  guarded(r, () => p.render(r, rt!)); p.dispose(); plates.set(r, rt); return rt.texture;
}
const NHOT = 6, GLOW = new THREE.Color('#ff7a2a');
export class Lava {
  readonly group = new THREE.Group(); private uT = { value: 0 }; private hot = Array.from({ length: NHOT }, () => new THREE.Vector4(0, 0, 0, 9)); private hotI = 0; private glow: { x: number; y: number; z: number; i: number; t: number } | null = null; private t = 0; private motes: Motes[] = []; private lamps: { l: ReturnType<Engine['lights']['add']>; i: number; seed: number }[] = [];
  private S: RibbonSample[] | null = null; private mats: THREE.Material[] = []; private next = 2; private spots: [number, number, number][] = []; private uAmt: THREE.IUniform<THREE.Vector4>; private seed = 1; private rnd = (): number => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  constructor(private engine: Engine, readonly o: LavaOptions) {
    this.group.name = 'lava'; this.group.userData.water = this; const q = engine.quality, river = !!o.path, crust = o.crust ?? (river ? 0.55 : 0.68), heat = o.heat ?? 1, speed = o.speed ?? (river ? 0.45 : 0.12), depth = o.depth ?? 0.5; let geo: THREE.BufferGeometry;
    this.uAmt = { value: new THREE.Vector4(crust, heat, o.scale ?? 0.5, speed) };
    if (o.path) {
      const S = this.S = sampleRibbon({ path: o.path, width: o.width ?? 2, bed: o.bed, depth, step: 0.22 }); const w = S.reduce((a, p) => Math.max(a, p.w), 0);
      // convex: surface tension and drag heap it up in the middle
      geo = ribbonGeometry(S, clamp(Math.round(w / 0.16), 8, 40), (p) => speed * (0.7 + 1.6 * Math.sqrt(p.slope)), (x, z, y, l) => (o.bed ? y - o.bed(x, z) : depth * (1 - l * l)), (_s, lat, p) => 0.10 * p.w ** 0.5 * (1 - ((2 * lat) / p.w) ** 2) - 0.05); const K = geo.attributes.aK, A = geo.attributes.aL; for (let i = 0; i < K.count; i++) K.setX(i, A.getX(i)); const n = Math.min(80, S.length); for (let i = 0; i < n; i++) { const p = S[Math.floor((i / n) * S.length)], l = (this.rnd() - 0.5) * p.w * 0.6; this.spots.push([p.x - p.tz * l, p.y + 0.05, p.z + p.tx * l]); }
    } else geo = this.lake(o.bounds!, o.y ?? 0, o.bed ?? (() => (o.y ?? 0) - depth), speed);
    const tP = { value: plateTexture(engine.renderer, q.name === 'low' ? 512 : 1024) }, tL = { value: laceTexture(engine.renderer, q.name === 'low' ? 512 : 1024) }, uniforms = { tPlate: tP, tLaceL: tL, uTL: this.uT, uLava: this.uAmt, uHot: { value: this.hot } };
    const flow = /* glsl */`attribute vec2 aS, aV, aK; varying vec2 lvS, lvV, lvK;`;
    const patch: Patch = { key: 'lava' + (river ? 'R' : 'L') + (q.name === 'low' ? '0' : '1'), uniforms, vertexPars: flow, vertexPos: 'lvS=aS; lvV=aV; lvK=aK;',
      fragPars: /* glsl */`varying vec2 lvS, lvV, lvK; uniform sampler2D tPlate, tLaceL; uniform float uTL; uniform vec4 uLava, uHot[${NHOT}]; ${MOLTEN_GLSL} float gT, gH;
        // height of the crust above the melt; x = height, y = seam distance used for temperature, z = plate id
        vec3 crustAt(vec2 q, vec2 v, float ph, float edge){ float per=${river ? '9.0' : '16.0'}; float p0=fract(uTL/per+ph), p1=fract(p0+0.5); vec4 a=texture2D(tPlate,(q-v*(p0-0.5)*per)*uLava.z*0.1667), b=texture2D(tPlate,(q-v*(p1-0.5)*per)*uLava.z*0.1667+vec2(0.37,0.61));
          // each generation forms as a skin, thickens, then founders
          float ea=smoothstep(0.0,0.28,p0)*smoothstep(1.0,0.72,p0), eb=smoothstep(0.0,0.28,p1)*smoothstep(1.0,0.72,p1); float grow=mix(-0.60,0.66,uLava.x)+edge*0.55;
          float ha=a.r+grow*0.9-(1.0-ea)*1.15-a.g*0.16, hb=b.r+grow*0.9-(1.0-eb)*1.15-b.g*0.16; bool w=ha>hb; vec4 c=w?a:b; float s=max(ha,hb); return vec3(s, c.b*0.6+c.a*0.4, c.g); }`,
      fragColor: /* glsl */`
        float sp=length(lvV); vec2 v=lvV; float ph=texture2D(tLaceL,vWPos.xz*0.017).a*0.55; float bank=${river ? 'smoothstep(0.55,1.0,abs(lvK.x))' : 'smoothstep(0.55,0.0,lvK.y)'}; float hs=0.0;
        for(int i=0;i<${NHOT};i++){ vec4 h=uHot[i]; if(h.w<4.0){ float d=length(vWPos.xz-h.xy), R=h.z*(0.35+0.65*min(1.0,h.w*2.2)); hs=max(hs,smoothstep(R*1.25,R*0.2,d)*smoothstep(4.0,0.2,h.w)*smoothstep(0.0,0.08,h.w)); } }
        vec2 q=vWPos.xz; vec3 c=crustAt(q,v,ph,bank-hs*1.7); float melt=texture2D(tLaceL,q*0.085-v*sin(uTL*0.05)*0.4+vec2(uTL*0.004,-uTL*0.006)).a, w=max(fwidth(c.x)*0.8,0.012);
        // temperature falls off in steps from the open seam to the plate; under the plates it is dark
        float seam=1.0-smoothstep(-0.02,0.17,c.x); gT=seam*(0.80+0.55*(melt-0.5))+(1.0-seam)*0.30*(1.0-smoothstep(0.17,0.24,c.x))+hs*0.22; gT*=mix(1.0,0.66,bank*(1.0-hs)); gH=smoothstep(0.20-w,0.20+w,c.x);
        // the plate: a lighter rim where the skin has just frozen, a calm middle in two tones, a few ropes
        float rim=1.0-smoothstep(0.30-w,0.30+w,c.x), top=smoothstep(0.46-w,0.46+w,c.x+(c.z-0.5)*0.16), rope=smoothstep(0.62,0.70,c.y)*top*smoothstep(0.10,0.03,fwidth(q.x)+fwidth(q.y));
        diffuseColor.rgb=mix(mix(vec3(0.075,0.050,0.066),vec3(0.115,0.082,0.100),top),vec3(0.30,0.115,0.085),rim*0.75)+rope*vec3(0.035,0.026,0.030); diffuseColor.rgb*=0.86+0.28*c.z; diffuseColor.rgb=mix(vec3(0.05,0.012,0.004),diffuseColor.rgb,gH);`,
      fragEmissive: 'totalEmissiveRadiance=molten(gT+0.02*sin(uTL*0.9+vWPos.x*0.6+vWPos.z*0.4),0.012+fwidth(gT)*0.7)*uLava.y*(1.0-gH);' };
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }); m.userData.noWet = true; m.userData.noCaustics = true; m.userData.ink = 0; patchMaterial(m, patch); this.mats.push(m);
    const top = new THREE.Mesh(geo, m); top.receiveShadow = true; top.layers.set(LAYER.OPAQUE); top.name = 'lava-top'; this.group.add(top);
    if (o.bounds && !river) this.group.add(this.side(o.bounds, o.y ?? 0, o.bed ?? (() => (o.y ?? 0) - depth), uniforms));
    // light, embers, shimmer live on spots over the melt
    const N = this.spots.length, pick = (k: number, n: number): [number, number, number] => this.spots[Math.floor(((k + 0.5) / n) * N) % N]; if (!N) return;
    const nl = o.lights ?? (river ? 3 : 4); for (let i = 0; i < nl; i++) { const p = pick(i, nl); this.lamps.push({ l: engine.lights.add({ x: p[0], y: p[1] + 1.1, z: p[2], color: '#ff5a1c', intensity: (o.lightIntensity ?? 7) * heat * (1.25 - crust * 0.5), radius: 11, night: 0, priority: 2 }), i, seed: this.rnd() * 50 }); }
    const em = o.embers ?? 1; if (em > 0) for (let i = 0; i < 5; i++) { const a = pick(i, 5), b = this.spots[Math.min(N - 1, Math.floor(((i + 0.9) / 5) * N))]; this.addMotes(new Motes(engine, { kind: 'embers', count: 16 * em, from: a, to: b, jitter: river ? 0.6 : 1.6 })); }
    if ((o.shimmer ?? 1) > 0 && q.name !== 'low') this.group.add(this.haze(tL, o.shimmer ?? 1));
  }
  private addMotes(m: Motes): void { this.motes.push(m); this.group.add(m.object); }
  private lake(b: Bounds, y: number, bed: (x: number, z: number) => number, speed: number): THREE.BufferGeometry {
    const R = b.type === 'rect' ? [b.hx, b.hz] : [b.r, b.r], st = Math.max(0.3, (Math.max(...R) * 2) / 110), nx = Math.ceil((R[0] * 2) / st), nz = Math.ceil((R[1] * 2) / st), pos: number[] = [], aS: number[] = [], aV: number[] = [], aK: number[] = [], idx: number[] = [], id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), g = (i: number, j: number): [number, number] => [-R[0] + (i / nx) * R[0] * 2, -R[1] + (j / nz) * R[1] * 2];
    // slow convection cells: divergence-free swirl from a stream function
    const psi = (x: number, z: number): number => Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27 - 0.4) + 0.6 * Math.sin(x * 0.17 - z * 0.23 + 2.1), e = 0.1; let n = 0;
    const wet = (i: number, j: number): boolean => { const [x, z] = g(i, j); return bed(x, z) < y + 0.25; };
    const vert = (i: number, j: number): number => { const k = i + j * (nx + 1); if (id[k] >= 0) return id[k]; const [x0, z0] = g(i, j), [x, z] = pull(b, x0, z0), d = y - bed(x, z), v = speed * 3.2 * smooth(0, 0.8, d); pos.push(x, y, z); aS.push(x, z); aV.push(((psi(x, z + e) - psi(x, z - e)) / (2 * e)) * v, (-(psi(x + e, z) - psi(x - e, z)) / (2 * e)) * v); aK.push(0, d); return (id[k] = n++); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [cx, cz] = [g(i, j)[0] + st / 2, g(i, j)[1] + st / 2]; if (sdf(b, cx, cz) > st) continue; if (!(wet(i, j) || wet(i + 1, j) || wet(i, j + 1) || wet(i + 1, j + 1))) continue; const a = vert(i, j), c = vert(i + 1, j), d = vert(i, j + 1), f = vert(i + 1, j + 1); idx.push(a, d, c, c, d, f); if (bed(cx, cz) < y - 0.3 && sdf(b, cx, cz) < -0.8 && this.rnd() < 0.25) this.spots.push([cx, y + 0.05, cz]); }
    for (let i = this.spots.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.spots[i], this.spots[j]] = [this.spots[j], this.spots[i]]; } this.spots.length = Math.min(80, this.spots.length);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); G.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 2)); G.setAttribute('aV', new THREE.Float32BufferAttribute(aV, 2)); G.setAttribute('aK', new THREE.Float32BufferAttribute(aK, 2)); G.setIndex(idx); G.computeBoundingSphere(); return G;
  }
  /** the cut: dark skin on top, incandescent core, cooling toward the bed */
  private side(b: Bounds, y: number, bed: (x: number, z: number) => number, uniforms: Record<string, THREE.IUniform>): THREE.Mesh {
    const P = perimeter(b, 0.25), pos: number[] = [], nor: number[] = [], aD: number[] = [], idx: number[] = []; let s = 0;
    P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); const h = Math.max(0, y - bed(p.x, p.z)); pos.push(p.x, y, p.z, p.x, y - h - 0.03, p.z); nor.push(p.nx, 0, p.nz, p.nx, 0, p.nz); aD.push(s, 0, h, s, h, h); if (i < P.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 3)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, side: THREE.DoubleSide }); m.userData.noWet = m.userData.noCaustics = true;
    patchMaterial(m, { key: 'lava-side', uniforms, vertexPars: 'attribute vec3 aD; varying vec3 lvD;', vertexPos: 'lvD=aD;', fragPars: `varying vec3 lvD; uniform sampler2D tLaceL; uniform float uTL; uniform vec4 uLava; ${MOLTEN_GLSL} float gT;`,
      fragColor: /* glsl */`if(lvD.z<0.01) discard; float n=texture2D(tLaceL,vec2(lvD.x*0.05-uTL*0.004,lvD.y*0.22)).a, n2=texture2D(tLaceL,vec2(lvD.x*0.19+uTL*0.006,lvD.y*0.5+uTL*0.004)).a; float skin=0.05+0.16*uLava.x*n; float top=smoothstep(skin*0.6,skin*1.6,lvD.y), bot=smoothstep(0.0,0.9,lvD.z-lvD.y+n2*0.3); gT=top*(0.34+0.58*bot)*(0.90+0.40*(n-0.5)+0.28*(n2-0.5)); diffuseColor.rgb=mix(vec3(0.085,0.058,0.072),vec3(0.05,0.012,0.004),top);`,
      fragEmissive: 'totalEmissiveRadiance=molten(gT,0.012+fwidth(gT)*0.7)*uLava.y*0.9*step(0.12,gT);' }); this.mats.push(m); const o = new THREE.Mesh(g, m); o.layers.set(LAYER.OPAQUE); o.name = 'lava-side'; return o;
  }
  /** columns of hot air bending what is behind them */
  private haze(tL: THREE.IUniform, k: number): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(), n = Math.min(10, this.spots.length), off = new Float32Array(n * 3); for (let i = 0; i < n; i++) off.set(this.spots[Math.floor(((i + 0.5) / n) * this.spots.length)], i * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('aO', new THREE.InstancedBufferAttribute(off, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ name: 'heat-haze', transparent: true, depthWrite: false, uniforms: { tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, tLaceL: tL, uTL: this.uT, uK: { value: k } },
      vertexShader: `attribute vec3 aO; varying vec2 q; varying vec3 vO; varying float vZ; void main(){ vec4 c=viewMatrix*vec4(aO,1.0), t=viewMatrix*vec4(aO+vec3(0.0,position.y*3.2,0.0),1.0); t.x+=position.x*1.7; q=position.xy; vO=aO; vZ=-t.z; gl_Position=projectionMatrix*t; }`,
      fragmentShader: /* glsl */`#include <packing>
        uniform sampler2D tOpaque,tOpaqueDepth,tLaceL; uniform vec2 uResolution,uCamNearFar; uniform float uTL,uK; varying vec2 q; varying vec3 vO; varying float vZ;
        float Z(vec2 u){ return -perspectiveDepthToViewZ(texture2D(tOpaqueDepth,u).r,uCamNearFar.x,uCamNearFar.y); }
        void main(){ float a=(1.0-q.x*q.x)*smoothstep(0.0,0.2,q.y)*smoothstep(1.0,0.4,q.y); vec2 p=vec2(q.x*0.16,q.y*0.20-uTL*0.11)+vO.xz*0.13; vec2 n=vec2(texture2D(tLaceL,p).a,texture2D(tLaceL,p+0.41).a)-0.5; vec2 s=gl_FragCoord.xy/uResolution, u=s+n*a*uK*vec2(0.10,0.06)/vZ; if(Z(u)<vZ-0.2) u=s; gl_FragColor=vec4(textureLod(tOpaque,u,0.0).rgb,smoothstep(0.0,0.35,a)); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.REFRACT); o.renderOrder = 6; o.name = 'heat-haze'; this.mats.push(m); return o;
  }
  /** Break the crust: a gas bubble, a boulder, a boss stamping. Fresh melt glows, then skins over in ~4 s. */
  splash(x: number, z: number, r = 0.8, strength = 1): void { if (this.heightAt(x, z) === null) return; this.hot[this.hotI].set(x, z, r * (0.7 + 0.5 * strength), 0); this.hotI = (this.hotI + 1) % NHOT; this.glow = { x, y: (this.heightAt(x, z) ?? this.o.y ?? 0) + 0.6, z, i: 34 * strength, t: 0 }; }
  heightAt(x: number, z: number): number | null { const o = this.o; if (!this.S) { const b = o.bounds!; return sdf(b, x, z) <= 0 && (!o.bed || o.bed(x, z) < (o.y ?? 0)) ? (o.y ?? 0) : null; } const a = toRibbon(this.S, x, z), p = this.S[a.i]; return Math.abs(a.lat) < p.w * 0.5 ? p.y : null; }
  /** animate eruptions: crust 0..1, heat multiplier */
  setHeat(heat: number, crust = this.uAmt.value.x): void { this.uAmt.value.y = heat; this.uAmt.value.x = crust; }
  update(dt: number, _t = 0): void {
    this.t += dt; this.uT.value = this.t; for (const h of this.hot) h.w += dt;
    if (this.glow) { const g = this.glow; g.t += dt; if (g.t > 1.2) this.glow = null; else this.engine.lights.flash(g.x, g.y, g.z, GLOW, g.i * (1 - g.t / 1.2) ** 2, 8, 2.5); }
    const bpm = this.o.bubbles ?? 14; if (bpm > 0 && this.spots.length && this.t > this.next) { this.next = this.t + (60 / bpm) * (0.4 + 1.2 * this.rnd()); const p = this.spots[Math.floor(this.rnd() * this.spots.length)]; this.hot[this.hotI].set(p[0], p[2], 0.22 + 0.4 * this.rnd() ** 2, 0); this.hotI = (this.hotI + 1) % NHOT; }
    const base = (this.o.lightIntensity ?? 7) * this.uAmt.value.y * (1.25 - this.uAmt.value.x * 0.5); for (const a of this.lamps) a.l.intensity = base * (0.9 + 0.1 * Math.sin(this.t * 1.3 + a.seed) + 0.05 * Math.sin(this.t * 4.1 + a.seed * 2));
  }
  dispose(): void { for (const m of this.motes) m.dispose(); for (const a of this.lamps) this.engine.lights.remove(a.l); this.group.removeFromParent(); this.group.traverse((c) => (c as THREE.Mesh).geometry?.dispose()); for (const m of this.mats) m.dispose(); }
}
