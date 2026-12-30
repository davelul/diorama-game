/** Textures painted once on the GPU: the inside of the ice (tiling), and the tracks everyone left in the snow (one map for the whole slab). */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import { Pass, makeRT } from '@/render/fsq';
import { landOf } from '@/kit/terrain';
import { contact } from '@/kit/terrain/contact';
import { Path } from '@/sim/path';
import { Rng } from '@/core/rng';
import { BOUNDS } from './land';

/** Few shapes, big ones: r = distance to the nearest long fracture (0 on it, 1 at ICE_REACH), g = the same for a wider net that lies deeper, b = frozen air (flat discs, 1 in the middle), a = large blobs. Tiles every 1 uv. */
const ICE_FRAG = /* glsl */`
vec2 h22(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p)*43758.5453); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = h22(mod(i, per)).x, b = h22(mod(i + vec2(1,0), per)).x, c = h22(mod(i + vec2(0,1), per)).x, d = h22(mod(i + 1., per)).x; return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float fb(vec2 u, float p){ return vn(u*p, p)*.5 + vn(u*p*2. + 3., p*2.)*.27 + vn(u*p*4. + 7., p*4.)*.15 + vn(u*p*8. + 1., p*8.)*.08; }
/** distance to the border between voronoi cells, periodic */
float edge(vec2 u, float per, float seed, float keep){
  vec2 x = u*per, n = floor(x), f = fract(x), mg, mr; float md = 8.; vec2 id0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j), o = h22(mod(n + g, per) + seed)*.86 + .07, r = g + o - f; float d = dot(r, r); if (d < md){ md = d; mr = r; mg = g; } }
  id0 = mod(n + mg, per); md = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){ vec2 g = mg + vec2(i, j), o = h22(mod(n + g, per) + seed)*.86 + .07, r = g + o - f; if (dot(mr - r, mr - r) > 1e-5){ vec2 id1 = mod(n + g, per); float k = h22(vec2(dot(id0, vec2(1., 57.)) + dot(id1, vec2(1., 57.)), seed)).x; float e = dot(.5*(mr + r), normalize(r - mr)); md = min(md, e + step(keep, k)*.5); } }
  return md/per;
}
void main(){
  vec2 u = vUv, w = vec2(fb(u + .17, 3.), fb(u.yx + .61, 3.)) - .5, w2 = vec2(fb(u + .4, 8.), fb(u.yx + .9, 8.)) - .5;
  float big = min(edge(u*vec2(1., 2.) + w*.20 + w2*.035, 2., 3., .60), edge(u*vec2(2., 1.) + w.yx*.10 + w2*.05 + .5, 2., 19., .24)*1.4), net = edge(u.yx + w*.12 + .37, 3., 11., .55);
  float bub = 0.; for (int L = 0; L < 2; L++){ float per = L == 0 ? 8. : 14.; vec2 x = u*per + float(L)*.37, n = floor(x), f = fract(x);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j), id = mod(n + g, per), o = h22(id + float(L)*17.), q = h22(id*1.7 + 5. + float(L)); if (q.y > .30 || fb(id/per + .2, 3.) < .52) continue;
      vec2 d = g + .2 + o*.6 - f; float a = atan(d.y, d.x); bub = max(bub, clamp(1. - length(d)*(1. + .08*sin(a*3. + o.x*9.))/mix(.14, .34, q.x), 0., 1.)); } }
  o = vec4(clamp(big*9., 0., 1.), clamp(net*9., 0., 1.), bub, smoothstep(.30, .72, fb(u + w*.2, 3.)));
}`;
export function iceTexture(engine: Engine): THREE.WebGLRenderTarget {
  const n = engine.quality.name === 'low' ? 512 : 1024, rt = makeRT({ type: THREE.UnsignedByteType, name: 'aurora-ice' }); rt.setSize(n, n);
  rt.texture.wrapS = rt.texture.wrapT = THREE.RepeatWrapping; rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; rt.texture.anisotropy = 4;
  const p = new Pass('aurora-ice', ICE_FRAG), old = engine.renderer.getRenderTarget(); p.render(engine.renderer, rt); engine.renderer.setRenderTarget(old); p.dispose(); return rt;
}

// ------------------------------------------------------------------ tracks
/** kinds of mark: boot print, paw, compacted disc, swept hollow, hare track, runner end … */
export const MARK = { boot: 0, paw: 1, disc: 2, hollow: 3, hare: 4, heap: 5, tint: 6, slab: 7 } as const;
export type MarkKind = keyof typeof MARK;
/** Collects marks and ribbons, then bakes them to one RGBA8 map: rg = slope, b = packed snow, a = shade in the hollows */
export class Tracks {
  private m: number[] = []; private rib: { p: number[]; q: number[]; i: number[] } = { p: [], q: [], i: [] };
  /** half-size sx (along x of the print), sz (along its heading), heading, depth in units, tint strength */
  mark(kind: MarkKind, x: number, z: number, sx: number, sz: number, rot = 0, depth = 0.06, pack = 0.5): this { this.m.push(x, z, sx, sz, rot, MARK[kind], depth, pack); return this; }
  /** ribbon with a cross profile (taper = fade at both ends, negative = only at the far end): kind 0 = road, 1 = ski/runner pair, 2 = single drag line, 3 = trodden path */
  ribbon(pts: [number, number][], half: number, kind: number, seed = 0, taper = 0): this {
    const r = this.rib, path = new Path(pts, half * 2), n = Math.ceil(path.length / 0.25), s0 = r.p.length / 2;
    for (let i = 0; i <= n; i++) { const s = (i / n) * path.length, c = path.at(s), e = taper < 0 ? Math.min(1, (path.length - s) / -taper) : taper ? Math.min(1, s / taper, (path.length - s) / taper) : 1; for (const k of [-1, 1]) { r.p.push(c.x - c.tz * half * k, c.z + c.tx * half * k); r.q.push(k, s, kind + 0.5, e, half, seed); } if (i < n) { const a = s0 + i * 2; r.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    return this;
  }
  /** one person walking a line */
  walk(rng: Rng, pts: [number, number][], o: { kind?: 'boot' | 'paw' | 'hare'; stride?: number; gauge?: number; size?: number; depth?: number } = {}): this {
    const p = new Path(pts, 1), st = o.stride ?? 0.42, g = o.gauge ?? 0.13, k = o.size ?? 1, kind = o.kind ?? 'boot'; let side = 1;
    for (let s = 0.2; s < p.length; s += st * rng.range(0.88, 1.12)) { const c = p.at(s, side * g + rng.range(-0.03, 0.03)); side = -side; this.mark(kind, c.x, c.z, (kind === 'boot' ? 0.085 : kind === 'paw' ? 0.07 : 0.16) * k, (kind === 'boot' ? 0.17 : kind === 'paw' ? 0.07 : 0.2) * k, Math.atan2(c.tx, c.tz) + rng.range(-0.14, 0.14), o.depth ?? 0.05, 0.4); }
    return this;
  }
  bake(engine: Engine, bounds: LevelDef['bounds'] = BOUNDS): THREE.WebGLRenderTarget {
    if (bounds.type !== 'rect') throw new Error('rect only'); const { hx, hz } = bounds, W = engine.quality.name === 'low' ? 1024 : 2048, H = Math.round((W * hz) / hx), R = engine.renderer, old = R.getRenderTarget();
    const acc = makeRT({ name: 'tracks-acc' }); acc.setSize(W, H); const out = makeRT({ type: THREE.UnsignedByteType, name: 'aurora-tracks' }); out.setSize(W, H); out.texture.generateMipmaps = true; out.texture.minFilter = THREE.LinearMipmapLinearFilter; out.texture.anisotropy = 8;
    const blend = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, toneMapped: false } as const;
    const uni = { uH: { value: new THREE.Vector2(hx, hz) }, tN: { value: null as THREE.Texture | null } }; uni.tN.value = noise(engine);
    const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
    const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(this.m), 8); quad.setAttribute('aA', new THREE.InterleavedBufferAttribute(ib, 4, 0)); quad.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 4, 4)); quad.instanceCount = this.m.length / 8;
    const marks = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...blend, uniforms: uni, vertexShader: /* glsl */`attribute vec4 aA, aB; varying vec2 vP; varying vec4 vB; varying vec2 vS; uniform vec2 uH; void main(){ vP = position.xy*1.6; vB = aB; vS = aA.zw; vec2 q = vP*aA.zw; float s = sin(aB.x), c = cos(aB.x); vec2 w = aA.xy + vec2(q.x*c + q.y*s, -q.x*s + q.y*c); gl_Position = vec4(w/uH, 0., 1.); }`,
      fragmentShader: /* glsl */`varying vec2 vP; varying vec4 vB; varying vec2 vS; float sst(float a, float b, float x){ return smoothstep(a, b, x); }
        float foot(vec2 p){ p.x += .18*p.y*p.y - .08; float a = length(p*vec2(1.25 + .25*sst(-.2, -.7, p.y), 1.)); float d = sst(1.05, .8, a); d *= 1. - .55*sst(.2, .05, abs(p.y + .22)); return d; }
        float paw(vec2 p){ float d = sst(.55, .4, length(p + vec2(0., .3))); for (int i = 0; i < 4; i++){ float a = (float(i) - 1.5)*.5; d = max(d, sst(.3, .18, length(p - vec2(sin(a), cos(a)*.95)*.78))); } return d; }
        void main(){ int k = int(vB.y + .5); float l = length(vP), d = 0., rim = 0., pk = 0., sh = 0.; vec2 p = vP;
          if (k == 0){ d = foot(p); rim = sst(1.5, 1., l)*(1. - d); pk = d; } else if (k == 1){ d = paw(p); rim = .6*sst(1.3, .9, l)*(1. - d); pk = d; }
          else if (k == 2){ d = sst(1.12, .9, l)*.35; rim = sst(1.4, 1.1, l)*sst(.9, 1.05, l)*.9; pk = sst(1.14, 1.04, l); }
          else if (k == 3){ d = sst(1.3, .0, l); rim = sst(1.5, 1.2, l)*sst(1., 1.2, l)*.35; pk = d*.3; }
          else if (k == 4){ d = max(sst(.4, .25, length((p - vec2(.45, .5))*vec2(1.5, .8))), max(sst(.4, .25, length((p - vec2(-.45, .45))*vec2(1.5, .8))), max(sst(.28, .16, length(p - vec2(.1, -.3))), sst(.28, .16, length(p - vec2(-.12, -.85)))))); pk = d; }
          else if (k == 5){ d = -sst(1.2, .1, l); }
          else if (k == 7){ vec2 q = abs(p); d = sst(1.05, .95, max(q.x, q.y)); rim = sst(1.5, 1., max(q.x, q.y))*(1. - d); pk = d; }
          else { pk = 0.; sh = sst(1., .3, l); gl_FragColor = vec4(0., 0., 0., sh*vB.w); return; }
          gl_FragColor = vec4(vB.z*(.35*rim - d), pk*vB.w, 0., 0.); }` }));
    const rg = new THREE.BufferGeometry(), rn = this.rib.p.length / 2, pp = new Float32Array(rn * 3); for (let i = 0; i < rn; i++) { pp[i * 3] = this.rib.p[i * 2]; pp[i * 3 + 1] = this.rib.p[i * 2 + 1]; } rg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const qb = new THREE.InterleavedBuffer(new Float32Array(this.rib.q), 6); rg.setAttribute('aQ', new THREE.InterleavedBufferAttribute(qb, 4, 0)); rg.setAttribute('aW', new THREE.InterleavedBufferAttribute(qb, 2, 4)); rg.setIndex(this.rib.i);
    const ribs = new THREE.Mesh(rg, new THREE.ShaderMaterial({ ...blend, uniforms: uni, vertexShader: /* glsl */`attribute vec4 aQ; attribute vec2 aW; varying vec4 vQ; varying vec2 vW, vX; uniform vec2 uH; void main(){ vQ = aQ; vW = aW; vX = position.xy; gl_Position = vec4(position.xy/uH, 0., 1.); }`,
      fragmentShader: /* glsl */`varying vec4 vQ; varying vec2 vW, vX; uniform sampler2D tN; float sst(float a, float b, float x){ return smoothstep(a, b, x); }
        float groove(float x, float w){ return sst(w, w*.45, abs(x)) - .4*sst(w*2.4, w*1.1, abs(x))*sst(w*.6, w*1.1, abs(x)); }
        void main(){ float x = vQ.x*vW.x, s = vQ.y; int k = int(vQ.z); vec4 n = texture2D(tN, vX*.055), n2 = texture2D(tN, vX*.31); float h = 0., pk = 0.;
          if (k == 0){ float hw = 1.46 + (n.r - .5)*.42, a = abs(x); pk = sst(hw + .16, hw - .16, a); float berm = sst(hw + .62, hw + .12, a)*sst(hw - .24, hw + .10, a); h = -.05*pk + .10*berm;
            // one sledge went this way, long ago and in no hurry
            float c = (texture2D(tN, vec2(s*.009 + .1, .3)).r - .5)*1.3; h -= .040*(groove(x - c - .36, .085) + groove(x - c + .36, .085))*sst(hw - .1, hw - .4, a); }
          else if (k == 1){ h = -.05*(groove(x - .17, .075) + groove(x + .17, .075)); pk = .34*(sst(.09, .05, abs(abs(x) - .17))); }
          else if (k == 2){ h = -.07*groove(x, vW.x*.45); pk = .5*sst(vW.x*.5, vW.x*.2, abs(x)); }
          else { float a = abs(vQ.x) + (n2.r - .5)*.4; h = -.05*sst(.95, .5, a) + .03*sst(1.1, .85, a)*sst(.6, .85, a); pk = .36*sst(.88, .72, a); }
          gl_FragColor = vec4(h, pk, 0., 0.)*vQ.w; }` }));
    for (const m of [ribs, marks]) { m.frustumCulled = false; scene.add(m); } R.setRenderTarget(acc); R.setClearColor(0, 0); R.clear(true, true, false); R.render(scene, cam);
    const fin = new Pass('tracks', /* glsl */`uniform sampler2D tA; uniform vec2 uPx, uUn; float H(vec2 u){ return texture(tA, u).r; }
      void main(){ vec4 c = texture(tA, vUv); float dx = (H(vUv + vec2(uPx.x, 0.)) - H(vUv - vec2(uPx.x, 0.)))/uUn.x, dy = (H(vUv + vec2(0., uPx.y)) - H(vUv - vec2(0., uPx.y)))/uUn.y; float m = 0.; for (int i = 0; i < 12; i++){ float a = float(i)*2.4, r = 1.5 + float(i)*.9; m += H(vUv + vec2(cos(a), sin(a))*r*uPx); }
        float hollow = clamp((m/12. - c.r)*11., 0., 1.); o = vec4(clamp(vec2(dx, dy)*.4 + .5, 0., 1.), clamp(c.g, 0., 1.), clamp(max(hollow, c.a), 0., 1.)); }`, { tA: { value: acc.texture }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) }, uUn: { value: new THREE.Vector2((4 * hx) / W, (4 * hz) / H) } });
    fin.render(R, out); R.setRenderTarget(old); fin.dispose(); acc.dispose(); quad.dispose(); rg.dispose(); (marks.material as THREE.Material).dispose(); (ribs.material as THREE.Material).dispose(); return out;
  }
}
/** What stands on the snow and the ice sinks into it a little: once, before the first frame, the foot of everything is printed as shade into the finished tracks. */
export function settle(engine: Engine, def: LevelDef, root: THREE.Object3D, out: THREE.WebGLRenderTarget): void {
  const once = (R: THREE.WebGLRenderer): void => {
    engine.preRender.delete(once); if (def.bounds.type !== 'rect') return; const f = landOf(def), sky = contact(f, root, new Set()), px = new Uint8Array(f.nx * f.nz); for (let k = 0; k < px.length; k++) px[k] = Math.min(255, Math.max(0, (0.9 - sky[k]) * 1.4) * 255);
    const t = new THREE.DataTexture(px, f.nx, f.nz, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; const { hx, hz } = def.bounds, old = R.getRenderTarget(), ac = R.autoClear;
    const p = new Pass('aurora-feet', 'uniform sampler2D tF; uniform vec4 uM; void main(){ o = vec4(0., 0., 0., texture(tF, vUv*uM.xy + uM.zw).r); }', { tF: { value: t }, uM: { value: new THREE.Vector4((hx * 2) / (f.nx * CELL), (hz * 2) / (f.nz * CELL), (-hx - f.x0 + CELL / 2) / (f.nx * CELL), (-hz - f.z0 + CELL / 2) / (f.nz * CELL)) } }, {}, THREE.CustomBlending);
    Object.assign(p.mat, { blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); R.autoClear = false; p.render(R, out); R.autoClear = ac; R.setRenderTarget(old); p.dispose(); t.dispose();
  };
  engine.preRender.add(once);
}
import { U } from '@/render/shared';
import { CELL } from '@/kit/terrain/field';
const noise = (_e: Engine): THREE.Texture => U.tNoise.value;
export type { LevelDef };
