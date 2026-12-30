/** createStream(): a river along a path. No simulation: the current, bow waves, wakes and foam trails round its rocks are solved once on the CPU into a small flow map
 *  (potential flow + marched foam) and then carried by the same surface shader as the sea. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '@/core/math';
import type { Engine } from '../engine';
import { LAYER, U } from '../shared';
import { laceTexture } from './lace';
import { Motes } from './motes';
import { WATER_PRESETS, type WaterKind, type WaterLook } from './presets';
import { ribbonGeometry, sampleRibbon, toRibbon, type PathPoint, type RibbonSample } from './ribbon';
import { Ripples } from './ripples';
import { FRAG_PARS, VERT_PARS, fluidUniforms } from './shading';
import { RIPPLE_PARS, TOPSIDE_GLSL } from './topside';
import type { Source, Water } from './water';

export interface StreamOptions extends Partial<Omit<WaterLook, 'swell'>> {
  /** source to mouth: [x,z] (needs `bed`; the surface is bed + depth and never runs uphill) or [x, surfaceY, z] */
  path: PathPoint[];
  /** full width in units, or a function of 0..1 along the path. Make it a little wider than the visible channel: banks trim it */
  width: number | ((s01: number) => number);
  bed?: (x: number, z: number) => number;
  depth?: number; /** u/s on the flat; slopes speed it up */ speed?: number;
  kind?: WaterKind;
  /** boulders in the current: bow wave, wake and foam form around them */
  rocks?: { x: number; z: number; r: number }[];
  /** amount of whitewater, default 1 */
  white?: number;
  /** soften an end where it meets other water or leaves a spring; default both */
  fade?: { start?: number; end?: number };
  /** draw the resin cut where the path starts/ends exactly at the slab's edge */
  cut?: 'start' | 'end' | 'both';
  /** simulated water at the mouth, gets inflow and foam */
  into?: Water; rate?: number;
}
const NMAX = 1024;
/** one ripple tile serves every stream; whichever stream comes first in a frame refreshes it. Lives as long as the renderer, like the lace texture */
const shared = new WeakMap<THREE.WebGLRenderer, { r: Ripples; at: number }>();
function sharedRipples(r: THREE.WebGLRenderer): { r: Ripples; at: number } { let s = shared.get(r); if (!s) shared.set(r, s = { r: new Ripples({ size: 128, waves: 18, tileA: 12.7, tileB: 3.9, dir: [1, 0], spread: 1, depth: 0.4, gravity: 7 }), at: -1 }); return s; }
export class Stream {
  readonly group = new THREE.Group(); readonly samples: RibbonSample[]; readonly length: number;
  private u: Record<string, THREE.IUniform>; private t = 0; private hook: (r: THREE.WebGLRenderer, dt: number) => void; private tex: THREE.DataTexture; private mats: THREE.Material[] = []; private src: Source | null = null; private motes: Motes[] = [];
  private spd: (p: RibbonSample) => number;
  constructor(private engine: Engine, readonly o: StreamOptions) {
    const q = engine.quality, look: WaterLook = { ...WATER_PRESETS[o.kind ?? 'lake'], ...(Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && k in WATER_PRESETS.lake)) as Partial<WaterLook>) }; this.group.name = 'stream'; this.group.userData.stream = this;
    const depth = o.depth ?? 0.4, S = this.samples = sampleRibbon({ path: o.path, width: o.width, bed: o.bed, depth, step: 0.25 }), L = this.length = S[S.length - 1].s, meanW = S.reduce((a, p) => a + p.w, 0) / S.length, v0 = o.speed ?? 1.1;
    const spd = this.spd = (p: RibbonSample): number => v0 * clamp((meanW / p.w) * (0.75 + 1.5 * Math.sqrt(p.slope)), 0.4, 3.2);
    const maxW = S.reduce((a, p) => Math.max(a, p.w), 0), nl = clamp(Math.round(maxW / 0.1), 12, 96), ns = clamp(Math.round(L / 0.1), 16, NMAX);
    this.tex = this.solve(ns, nl, look.foam * (o.white ?? 1), look.gravity);
    const rip = sharedRipples(engine.renderer);
    const sh = Math.min(0.6, depth * 0.85);   // a preset's bands are meant for a sea: draw them in to what a brook has of depth
    this.u = fluidUniforms({ ...look, steps: o.steps ?? look.steps.map((d) => d * sh) as [number, number, number], clear: o.clear ?? look.clear * Math.max(0.25, sh * 1.2) }, laceTexture(engine.renderer, q.name === 'low' ? 512 : 1024), {
      tRipA: { value: rip.r.texA }, tRipB: { value: rip.r.texB }, tMap: { value: this.tex }, uMap: { value: new THREE.Vector4(L, 1 / ns, 1 / nl, maxW) }, uRip: { value: new THREE.Vector2(look.ripple * 1.5, 0) }, uTile: { value: new THREE.Vector2(12.7, 3.9) }, uT: { value: 0 }, uAmp: { value: 0.35 }, uFlow: { value: v0 },
      uBnd: { value: new THREE.Vector4(1e4, 1e4, 1, 0) }, uEnds: { value: new THREE.Vector2(o.cut === 'start' || o.cut === 'both' ? 0 : (o.fade?.start ?? 0.8), o.cut === 'end' || o.cut === 'both' ? 0 : (o.fade?.end ?? 0.8)) } });
    const geo = ribbonGeometry(S, clamp(Math.round(maxW / 0.22), 6, 40), spd, (x, z, y, l) => (o.bed ? Math.max(0, y - o.bed(x, z)) : depth * Math.pow(Math.max(0, 1 - l * l), 0.7)));
    const defines: Record<string, string | number> = { FAKE_CAUSTICS: 1 }; if (q.name !== 'low') { defines.FANCY = 1; defines.MIRROR = { medium: 3, high: 5, ultra: 6 }[q.name]; }
    const m = new THREE.ShaderMaterial({ name: 'stream', lights: true, uniforms: this.u, defines, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: VERT_PARS + MAP + /* glsl */`uniform sampler2D tRipA; uniform vec2 uRip,uTile; uniform float uT; attribute vec2 aS,aV,aK; varying vec2 vS,vV2,vK,vT; varying float vUp;
        void main(){ vec4 k = textureLod(tMap,mapUv(aS),0.0); vS=aS; vK=aK; vV2=aV; vT=normalize(aV+vec2(1e-6,0.0)); float sp=length(aV); vec3 p=position; float a=smoothstep(0.02,0.25,aK.y);
          // standing waves stay put in the current; only their crests shiver
          float w=textureLod(tRipA,p.xz/uTile.x*1.7,0.0).x; vUp=(k.a+w*0.05*smoothstep(0.1,0.8,aK.x)*sp)*a; p.y+=vUp; place(p,0.02); }`,
      fragmentShader: FRAG_PARS + RIPPLE_PARS + TOPSIDE_GLSL + MAP + /* glsl */`uniform vec2 uEnds; uniform float uFlow; varying vec2 vS,vV2,vK,vT; varying float vUp;
        void main(){ vec2 uv=mapUv(vS); vec4 k=texture(tMap,uv); float fade=(uEnds.x>0.0?smoothstep(0.0,uEnds.x,vS.x):1.0)*(uEnds.y>0.0?smoothstep(0.0,uEnds.y,uMap.x-vS.x):1.0); if(fade<0.01) discard;
          vec2 e=vec2(0.12/uMap.x,0.12/uMap.w), g=vec2(texture(tMap,uv+vec2(e.x,0)).a-texture(tMap,uv-vec2(e.x,0)).a,texture(tMap,uv+vec2(0,e.y)).a-texture(tMap,uv-vec2(0,e.y)).a)/0.24; vec2 n=vec2(-vT.y,vT.x);
          float sp=length(vV2); vec2 vel=(vT*k.r+n*k.g)*sp; float h=vK.y+vUp*0.5; vec2 sl=vT*(g.x-min(vK.x,1.2))+n*g.y;
          // foam travels in clumps: modulated by noise that moves with the water
          float cl=texture(tLace,vec2(vS.x-uT*uFlow,vS.y*1.6)*0.09).a, f=clamp(k.b*(0.25+1.3*cl),0.0,1.2);
          // the pattern goes with the current and starts anew before it has been pulled to threads: two copies take turns
          float ph=uT*0.42+texture(tLace,vW.xz*0.021).a*1.7, p0=fract(ph), p1=fract(ph+0.5);
          topside(vW.xz, vec4(sl,vel), h, vec2(smoothstep(0.6,1.2,f)*0.8, clamp(f*0.9,0.0,0.9)), max(vUp,0.0), vec4(vel*(p0-0.5),vel*(p1-0.5))*2.38, abs(p0*2.0-1.0)); gl_FragColor*=fade; }` });
    const mesh = new THREE.Mesh(geo, m); mesh.layers.set(LAYER.REFRACT); mesh.renderOrder = 1; mesh.name = 'stream-top'; this.group.add(mesh); this.mats.push(m);
    if (o.cut) for (const end of ['start', 'end'] as const) if (o.cut === end || o.cut === 'both') this.group.add(this.cutFace(end, depth, m));
    // spray over the worst rapids
    if (q.particles > 0.3) for (const r of o.rocks ?? []) { const a = toRibbon(S, r.x, r.z), p = S[a.i], v = spd(p); if (v * v * r.r < 0.9 || Math.abs(a.lat) > p.w * 0.5) continue; const x = r.x - p.tx * r.r * 1.05, z = r.z - p.tz * r.r * 1.05, w = r.r * 0.7, mo = new Motes(engine, { kind: 'drops', count: Math.min(50, 14 * v * v * r.r), from: [x - p.tz * w, p.y + 0.03, z + p.tx * w], to: [x + p.tz * w, p.y + 0.03, z - p.tx * w], jitter: 0.08, vel: [-p.tx * 0.2, 0.75 * v, -p.tz * 0.2], spread: 0.35 * v, life: 0.45, size: 0.06 }); this.motes.push(mo); this.group.add(mo.object); }
    if (o.into) { const p = S[S.length - 1], v = spd(p); this.src = o.into.addSource({ x: p.x, z: p.z, r: Math.max(0.5, p.w * 0.4), rate: o.rate ?? p.w * depth * v * 0.5, vx: p.tx * v, vz: p.tz * v, foam: 0.5 * (o.white ?? 1) }); }
    this.hook = (r, dt) => { if (rip.at === U.uTime.value) return; rip.at = U.uTime.value; rip.r.advance(dt); rip.r.render(r); }; engine.preRender.add(this.hook);
  }
  /** (s, lateral) grid: r,g = velocity relative to the local speed, b = foam, a = height offset */
  private solve(ns: number, nl: number, white: number, G: number): THREE.DataTexture {
    const S = this.samples, L = this.length, maxW = S.reduce((a, p) => Math.max(a, p.w), 0), D = new Uint16Array(ns * nl * 4), ds = L / ns, dl = maxW / nl, half = THREE.DataUtils.toHalfFloat;
    const rocks = (this.o.rocks ?? []).map((r) => { const a = toRibbon(S, r.x, r.z), p = S[a.i]; return { s: a.s, l: a.lat, r: r.r, v: this.spd(p) }; }).filter((r) => r.s > -2 && r.s < L + 2);
    let foam: Float32Array = new Float32Array(nl), next: Float32Array = new Float32Array(nl);
    for (let i = 0; i < ns; i++) {
      const s = (i + 0.5) * ds, p = S[Math.min(S.length - 1, Math.round((s / L) * (S.length - 1)))], v = this.spd(p), decay = Math.exp(-ds / (1.0 * v));
      const before = S[Math.max(0, Math.round((s / L) * (S.length - 1)) - 4)].slope, jump = Math.max(0, before - p.slope); // foot of a drop
      for (let j = 0; j < nl; j++) {
        const l = (j + 0.5) * dl - maxW / 2; let us = 1 - 0.65 * Math.min(1, ((2 * l) / p.w) ** 2), ul = 0, hh = 0, sf = 0;
        for (const r of rocks) {
          const x = s - r.s, y = l - r.l, d2 = x * x + y * y, R = r.r, d = Math.sqrt(d2) + 1e-4, fr = r.v * r.v / G;
          if (x < R * 9 && d < R * 12) { const k = (R * R) / Math.max(d2, R * R * 0.8); us += -k * ((x * x - y * y) / Math.max(d2, 1e-3)); ul += -2 * k * ((x * y) / Math.max(d2, 1e-3)); }
          const c = x / d, rim = Math.exp(-(((d - R) / (0.22 + 0.25 * R)) ** 2)); hh += rim * fr * (c < 0 ? 0.42 * c * c : -0.30 * c * c); sf += rim * smooth(-0.9, 0.2, -Math.abs(c) + 0.2) * fr * 4 + rim * (c < 0.1 ? 1 : 0.3) * fr * 3.4;
          if (x > 0) { const wk = Math.exp(-x / (R * 5)); us -= 0.75 * wk * Math.exp(-((y / (R * 0.8)) ** 2)); hh += fr * 0.35 * Math.exp(-x / (R * 4)) * Math.exp(-(((Math.abs(y) - R * 0.8 - x * 0.32) / (0.16 + 0.18 * R)) ** 2)) * Math.cos(x * 5.5 / Math.max(0.6, r.v)); } // Kelvin-ish V
        }
        sf += smooth(0.22, 0.75, p.slope) * 0.75 + jump * 2.6; hh += 0.05 * smooth(0.1, 0.6, p.slope) * Math.sin(s * 7 + Math.sin(l * 4) * 1.3) + 0.12 * jump;
        us = clamp(us, -0.35, 2); ul = clamp(ul, -1.2, 1.2);
        // foam: pull from upstream along the local direction, spread a little, decay, add
        const from = clamp(j - (ul / Math.max(0.25, us)) * (ds / dl), 0, nl - 1), a = Math.floor(from), b = Math.min(nl - 1, a + 1), up = lerp(foam[a], foam[b], from - a), sp = (foam[Math.max(0, j - 1)] + foam[Math.min(nl - 1, j + 1)]) * 0.5;
        const f = clamp((up * 0.86 + sp * 0.14) * decay + sf * white * ds * 1.5, 0, 1.15); next[j] = f; const k = (i + j * ns) * 4; D[k] = half(us); D[k + 1] = half(ul); D[k + 2] = half(f); D[k + 3] = half(clamp(hh, -0.22, 0.24));
      }
      [foam, next] = [next, foam];
    }
    const t = new THREE.DataTexture(D, ns, nl, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  private cutFace(end: 'start' | 'end', depth: number, top: THREE.ShaderMaterial): THREE.Mesh {
    const S = this.samples, p = end === 'start' ? S[0] : S[S.length - 1], sg = end === 'start' ? -1 : 1, n = 24, pos: number[] = [], a: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) { const l = (i / n) * 2 - 1, lat = l * p.w * 0.5, x = p.x - p.tz * lat, z = p.z + p.tx * lat, b = Math.min(p.y, this.o.bed ? this.o.bed(x, z) : p.y - depth * Math.pow(Math.max(0, 1 - l * l), 0.7)); pos.push(x, p.y, z, x, b - 0.02, z); a.push(0, p.y - b, p.y - b, p.y - b); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ name: 'stream-cut', lights: true, uniforms: this.u, defines: { ...top.defines }, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: VERT_PARS + `attribute vec2 aD; varying vec2 vD; void main(){ vD=aD; place(position,0.02); }`,
      fragmentShader: FRAG_PARS + /* glsl */`varying vec2 vD; void main(){ if(vD.y<0.004) discard; vec3 N=vec3(${(p.tx * sg).toFixed(4)},0.0,${(p.tz * sg).toFixed(4)}), V=normalize(cameraPosition-vW); vec2 suv=gl_FragCoord.xy/uResolution; float px=pixel(-vV.z), lit=celRamp(max(0.35,sunShadow(vW)));
        vec3 bg=min(textureLod(tOpaque,suv,0.0).rgb,vec3(6.0)), tone=toneAt(vD.x+uSteps.x*0.4,max(px*0.8,0.02)), spark, pool; lamps(N,V,0.05,spark,pool); float net=texture(tLace,vec2(dot(vW.xz,vec2(-N.z,N.x))*0.30+uTime*0.02,vD.x*0.10+uTime*0.01)).r;
        vec3 c=mix(bg*mix(vec3(1.0),uTone[0],0.4),paintLight(tone,lit),0.78)+uTone[0]*uCelKey*0.14*lit*edge(0.7,1.0-net,0.05)*exp(-vD.x*1.6)+tone*pool*0.6; vec3 fl=paintLight(uFoamTint,lit)+uFoamTint*pool; float aa=max(px*0.8,0.006); c=mix(c,fl,smoothstep(max(0.04,px*1.6)+aa,max(0.04,px*1.6)-aa,vD.x)); gl_FragColor=vec4(c,1.0); }` });
    const f = new THREE.Mesh(g, m); f.layers.set(LAYER.REFRACT); f.renderOrder = 2; f.name = 'stream-cut'; this.mats.push(m); return f;
  }
  /** surface y, or null outside the stream */
  heightAt(x: number, z: number): number | null { const a = toRibbon(this.samples, x, z), p = this.samples[a.i]; return Math.abs(a.lat) < p.w * 0.5 && a.s > -0.3 && a.s < this.length + 0.3 ? p.y : null; }
  /** current in u/s, for drifting things */
  velocityAt(x: number, z: number, out = new THREE.Vector2()): THREE.Vector2 { const a = toRibbon(this.samples, x, z), p = this.samples[a.i]; if (Math.abs(a.lat) > p.w * 0.5) return out.set(0, 0); const v = this.spd(p) * (1 - 0.65 * ((2 * a.lat) / p.w) ** 2); return out.set(p.tx * v, p.tz * v); }
  update(dt: number, _t = 0): void { this.t += dt; this.u.uT.value = this.t; }
  dispose(): void { this.engine.preRender.delete(this.hook); if (this.src) this.o.into?.sources.delete(this.src); for (const m of this.motes) m.dispose(); this.group.removeFromParent(); this.group.traverse((c) => (c as THREE.Mesh).geometry?.dispose()); for (const m of this.mats) m.dispose(); this.tex.dispose(); }
}
const MAP = /* glsl */`
uniform sampler2D tMap; uniform vec4 uMap; // length, 1/ns, 1/nl, max width
vec2 mapUv(vec2 s){ return vec2(s.x/uMap.x, s.y/uMap.w+0.5); }
`;
