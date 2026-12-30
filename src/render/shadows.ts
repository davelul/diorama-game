/**
 * Key-light shadow map: tight, texel-snapped fit around the diorama, plus a small filterable copy for blocker search, volumetrics and particles.
 *
 * What stands still is kept. The ground, houses and trees are drawn into a map of their own, a share per frame, and that map is changed for the next once it is complete;
 * every shadow frame copies it and adds only what moves. So the still part lags the sun by `shares` shadow frames (a pixel at most) and sways a few times a second.
 * Nobody has to say what moves: whatever changes its place, instances or visibility once is a mover from then on. A bespoke `customDepthMaterial` may move things by itself, so
 * its wearer counts as a mover too, as does anything with bones, unless the mesh says `userData.sways` (small, slow things). A depth material may say that too: then it depends on `sway`, i.e. on the quality.
 */
import * as THREE from 'three';
import { LAYER, U } from './shared';
import { Pass, makeRT } from './fsq';

/** layer bits lent to casters while the map is drawn: 8… = share of the still map, 16 = movers. All above those of LAYER. */
const SHARE = 8, MOVER = 1 << 16, STILL = 0xff << SHARE, LENT = STILL | MOVER, CASTS = (1 << LAYER.OPAQUE) | (1 << LAYER.SHADOW);
/** the light as it stood when a map was drawn */
interface Fit { pos: THREE.Vector3; aim: THREE.Vector3; dir: THREE.Vector3; size: number; range: number; ht: THREE.Vector4; hr: THREE.Vector2; mat: THREE.Matrix4 }
const newFit = (): Fit => ({ pos: new THREE.Vector3(), aim: new THREE.Vector3(), dir: new THREE.Vector3(), size: 1, range: 1, ht: new THREE.Vector4(), hr: new THREE.Vector2(-1, 20), mat: new THREE.Matrix4() });
interface Caster { o: THREE.Mesh; m: Float32Array; stamp: number; moves: boolean; share: number; seen: number; tris: number }
const nothing = (): void => {};
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export class SunShadow {
  readonly lo = makeRT({ format: THREE.RGFormat, filter: THREE.NearestFilter, name: 'shadowLo' });
  private pass = new Pass('shadowLo', /* glsl */`uniform sampler2D t; uniform float k;
    float D(vec2 p){ return textureLod(t, vUv + p * k, 0.0).r; }
    void main(){ float c = D(vec2(0.0)); vec4 q = vec4(D(vec2(0.31, 0.13)), D(vec2(-0.13, 0.31)), D(vec2(-0.31, -0.13)), D(vec2(0.13, -0.31)));
      float m = min(min(min(q.x, q.y), min(q.z, q.w)), c); o = vec4(vec2(m, c) * 2.0 - 1.0, 0.0, 1.0); }`, { t: { value: null }, k: { value: 0 } });
  /** heights of the first surface the key light hits, as blurred moments (mean, mean²): "how much of the neighbourhood is in shade up here", which is what turns haze into shafts */
  readonly tall = makeRT({ format: THREE.RGFormat, name: 'sunHeights' }); private tall2 = makeRT({ format: THREE.RGFormat, name: 'sunHeights2' });
  private pTall = new Pass('sunHeights', /* glsl */`uniform sampler2D t; uniform vec4 uHt; uniform vec2 uHr;
    void main(){ vec2 px = 1.0 / vec2(128.0), m = vec2(0.0);
      for (int i = 0; i < 16; i++) { vec2 uv = vUv + (vec2(i & 3, i >> 2) * 0.25 - 0.375) * px; float z = textureLod(t, uv, 0.0).g * 0.5 + 0.5, y = z > 0.998 ? uHr.x : clamp(uHt.x + (uv.y - 0.5) * uHt.y - z * uHt.z, uHr.x, uHr.y); m += vec2(y, y * y); }
      o = vec4(m / 16.0, 0.0, 1.0); }`, { t: { value: this.lo.texture }, uHt: { value: new THREE.Vector4() }, uHr: { value: new THREE.Vector2(-1, 20) } });
  private pTallB = new Pass('sunHeightsBlur', /* glsl */`uniform sampler2D t; uniform vec2 dir;
    void main(){ vec2 s = vec2(0.0); float w = 0.0; for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) * 0.11); s += textureLod(t, vUv + dir * float(i), 0.0).rg * k; w += k; } o = vec4(s / w, 0.0, 1.0); }`, { t: { value: null }, dir: { value: new THREE.Vector2() } });
  /** set by the engine when volumetrics are on */
  shafts = true;
  private nullCam = new THREE.Camera();
  constructor(readonly sun: THREE.DirectionalLight) {
    U.tShadowLo.value = this.lo.texture; this.tall.setSize(128, 128); this.tall2.setSize(128, 128);
    const c = sun.shadow.camera; c.layers.set(0); c.layers.enable(5); // LAYER.SHADOW: invisible proxies that only cast
    this.nullCam.layers.mask = 1 << 30; sun.layers.enableAll();
    sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 1.6;
  }
  setSize(n: number): void {
    const s = this.sun.shadow; if (s.mapSize.x === n && s.map) return;
    // 16 bits are 1.5 mm of our 100 m; the colour side of the targets is never looked at: a target must have one, so all three share it
    let colour: THREE.Texture | null = null;
    const mk = (name: string, compare: boolean): THREE.WebGLRenderTarget => { const f = compare ? THREE.LinearFilter : THREE.NearestFilter, d = new THREE.DepthTexture(n, n, THREE.UnsignedShortType, undefined, undefined, undefined, f, f); d.compareFunction = compare ? THREE.LessEqualCompare : null; d.name = name; const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: d }); if (colour) t.texture = colour; else (colour = t.texture).name = 'sunShadowColour'; return t; };
    s.mapSize.set(n, n); for (const t of [s.map, this.still, this.next]) t?.dispose(); (s as { map: THREE.WebGLRenderTarget | null }).map = mk('sunShadow', true); this.still = mk('sunShadowStill', false); this.next = mk('sunShadowNext', false); this.fresh = false;
    const l = Math.max(512, Math.min(1024, n / 4)); this.lo.setSize(l, l); this.pass.u.k.value = 1 / l;
  }
  /** shadow frames it takes to draw the still map anew */
  shares = 4;
  /** things in the wind count as movers: their shadows keep step with them */
  sway = true;
  private still!: THREE.WebGLRenderTarget; private next!: THREE.WebGLRenderTarget; private at = newFit(); private then = newFit(); private step = 0; /** the still map is good */ private fresh = false; /** … but somebody has moved since */ private wrong = false; private frame = 0;
  private cast = new Map<THREE.Object3D, Caster>(); private stills: Caster[] = []; private load: number[] = [];
  /** Forget who moves: another diorama, or things have been put in their places. */
  reset(): void { for (const c of this.cast.values()) c.o.layers.mask &= ~LENT; this.cast.clear(); this.fresh = false; }

  /** Fit an orthographic frustum (square, quantised, snapped) to the content box as seen from the key light. */
  private fit(f: Fit, box: THREE.Box3, dir: THREE.Vector3): void {
    f.dir.copy(dir); Z.copy(dir); X.crossVectors(UP, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) {
      P.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const x = P.dot(X), y = P.dot(Y), z = P.dot(Z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const n = this.sun.shadow.mapSize.x, size = f.size = Math.ceil((Math.max(x1 - x0, y1 - y0) + 0.5) / 3) * 3, tx = size / n, range = f.range = Math.ceil((z1 - z0 + 6) / 4) * 4;
    const cx = Math.round((x0 + x1) / 2 / tx) * tx, cy = Math.round((y0 + y1) / 2 / tx) * tx, cz = z1 + 3;
    f.pos.set(0, 0, 0).addScaledVector(X, cx).addScaledVector(Y, cy).addScaledVector(Z, cz); f.aim.copy(f.pos).addScaledVector(Z, -10);
    f.ht.set(f.pos.y, Y.y * size, Z.y * range, 0); f.hr.set(Math.max(-3, box.min.y), Math.max(4, box.max.y));
  }
  /** Put the light where `f` says. */
  private place(f: Fit): void {
    const s = this.sun, c = s.shadow.camera, h = f.size / 2; s.position.copy(f.pos); s.target.position.copy(f.aim); s.updateMatrixWorld(); s.target.updateMatrixWorld();
    if (c.right !== h || c.far !== f.range) { c.left = -h; c.right = h; c.top = h; c.bottom = -h; c.near = 0; c.far = f.range; c.updateProjectionMatrix(); }
  }
  /** Look at every caster: who moved since last time? Returns true if one of the still ones did, so that the still map is wrong. */
  private sort(scene: THREE.Object3D): boolean {
    let wrong = false; const now = ++this.frame;
    const look = (o: THREE.Object3D): void => {
      if (!o.visible) return; const m = o as THREE.InstancedMesh;
      if (m.isMesh && m.castShadow && o.layers.mask & CASTS) {
        const g = m.geometry as THREE.InstancedBufferGeometry, e = o.matrixWorld.elements; let c = this.cast.get(o), t = m.isInstancedMesh ? m.count + m.instanceMatrix.version * 8191 : 0;
        if (g.isInstancedBufferGeometry) t += Math.min(g.instanceCount, 1e6); t += ((g.attributes.position as THREE.BufferAttribute | undefined)?.version ?? 0) * 131 + g.id * 17 + (g.drawRange.count < 1e9 ? g.drawRange.count * 3 : 0);
        if (!c) { const d = m.customDepthMaterial, n = g.index?.count ?? g.attributes.position?.count ?? 0; this.cast.set(o, (c = { o: m, m: new Float32Array(e), stamp: t, moves: this.fresh || (!o.userData.sways && (!!(m as unknown as THREE.SkinnedMesh).isSkinnedMesh || (!!d && (this.sway || !d.userData.sways)))), share: -1, seen: now, tris: (n / 3) * (m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry ? g.instanceCount : 1) })); }
        else if (!c.moves) { let same = c.stamp === t; const b = c.m; for (let i = 0; same && i < 16; i++) same = b[i] === Math.fround(e[i]); if (!same) { c.moves = true; if (c.share >= 0) wrong = true; } }
        c.seen = now;
      }
      for (const k of o.children) look(k);
    };
    look(scene);
    for (const [o, c] of this.cast) if (c.seen !== now) { if (c.moves) { if (!o.parent) { this.cast.delete(o); o.layers.mask &= ~LENT; } } else { c.moves = true; if (c.share >= 0) wrong = true; } }
    return wrong;
  }
  /** Deal the still casters out into equal shares. */
  private deal(): void {
    const L = this.stills, n = this.shares; L.length = 0; for (const c of this.cast.values()) if (!c.moves) L.push(c); else c.share = -1; L.sort((a, b) => b.tris - a.tris);
    this.load.length = 0; for (let i = 0; i < n; i++) this.load.push(0); for (const c of L) { let k = 0; for (let i = 1; i < n; i++) if (this.load[i] < this.load[k]) k = i; c.share = k; this.load[k] += c.tris + 2000; }   // a draw call costs about as much as so many triangles
  }
  /**
   * Bring the map up to date, then the low-res copy. Nothing visible is drawn. `every`: only on every nth frame, counted by `frame`; the still map is drawn in the frames between. `anew` = something jumped.
   */
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, box: THREE.Box3, dir: THREE.Vector3, frame = 0, every = 1, anew = false): void {
    const s = this.sun.shadow as THREE.DirectionalLightShadow & { map: THREE.WebGLRenderTarget }, sm = r.shadowMap, clear = r.clear, map = s.map;
    const due = frame % every === 0; this.wrong = this.sort(scene) || this.wrong; const all = anew || !this.fresh || (due && (this.wrong || dir.dot(this.at.dir) < 0.9996)), turn = all || due;
    for (const t of [map, this.still, this.next]) r.initRenderTarget(t);
    const draw = (to: THREE.WebGLRenderTarget, f: Fit, layers: number, wipe: boolean): void => {
      this.place(f); s.map = to; s.camera.layers.mask = layers; if (!wipe) r.clear = nothing;
      try { sm.autoUpdate = true; r.render(scene, this.nullCam); } finally { sm.autoUpdate = false; r.clear = clear; s.map = map; }
    };
    if (all) { this.wrong = false; this.deal(); this.step = 0; this.lend(); this.fit(this.at, box, dir); draw(this.still, this.at, STILL, true); this.at.mat.copy(s.matrix); this.fresh = true; }
    else {
      this.lend();
      if (every === 1 || !turn) {
        if (!this.step) this.fit(this.then, box, dir); draw(this.next, this.then, 1 << (SHARE + this.step), !this.step);
        if (++this.step >= this.shares) { this.then.mat.copy(s.matrix); this.step = 0; const t = this.still, f = this.at; this.still = this.next; this.next = t; this.at = this.then; this.then = f; }
      }
    }
    if (!turn) { this.place(this.at); s.matrix.copy(U.uShadowMat.value); return; }
    r.copyTextureToTexture(this.still.depthTexture!, map.depthTexture!); draw(map, this.at, MOVER, false);
    U.uShadowMat.value.copy(s.matrix); U.uShadowInfo.value.set(1 / this.lo.width, this.at.range, this.at.size, 1 / s.mapSize.x); this.pTall.u.uHt.value.copy(this.at.ht); this.pTall.u.uHr.value.copy(this.at.hr);
    this.small(r, map.depthTexture!);
  }
  private lend(): void { for (const c of this.cast.values()) c.o.layers.mask = (c.o.layers.mask & ~LENT) | (c.share >= 0 ? 1 << (SHARE + c.share) : MOVER); }
  private small(r: THREE.WebGLRenderer, dt: THREE.DepthTexture): void {
    const raw = (r.properties.get(dt) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!raw) return;
    // the depth texture is a comparison sampler for materials; read it raw for a moment
    const gl = r.getContext() as WebGL2RenderingContext, st = r.state as unknown as { bindTexture(t: number, x: WebGLTexture): void };
    st.bindTexture(gl.TEXTURE_2D, raw); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.pass.u.t.value = dt; this.pass.render(r, this.lo);
    st.bindTexture(gl.TEXTURE_2D, raw); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.shafts) { this.pTall.render(r, this.tall); const b = this.pTallB.u; b.t.value = this.tall.texture; b.dir.value.set(1 / 128, 0); this.pTallB.render(r, this.tall2); b.t.value = this.tall2.texture; b.dir.value.set(0, 1 / 128); this.pTallB.render(r, this.tall); }
  }
  dispose(): void { this.reset(); for (const x of [this.lo, this.tall, this.tall2, this.pass, this.pTall, this.pTallB, this.still, this.next]) x.dispose(); this.sun.shadow.map?.dispose(); }
}
