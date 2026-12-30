/** Key-light shadow map: tight, texel-snapped fit around the diorama, plus a small filterable copy for blocker search, volumetrics and particles. */
import * as THREE from 'three';
import { U } from './shared';
import { Pass, makeRT } from './fsq';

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
    s.mapSize.set(n, n); s.map?.dispose(); (s as { map: THREE.WebGLRenderTarget | null }).map = null;
    const l = Math.max(512, Math.min(1024, n / 4)); this.lo.setSize(l, l); this.pass.u.k.value = 1 / l;
  }
  /** Fit an orthographic frustum (square, quantised, snapped) to the content box as seen from the key light. */
  fit(box: THREE.Box3, dir: THREE.Vector3): void {
    const s = this.sun, c = s.shadow.camera;
    Z.copy(dir); X.crossVectors(UP, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) {
      P.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const x = P.dot(X), y = P.dot(Y), z = P.dot(Z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const size = Math.ceil((Math.max(x1 - x0, y1 - y0) + 0.5) / 3) * 3, tx = size / s.shadow.mapSize.x, range = Math.ceil((z1 - z0 + 6) / 4) * 4;
    const cx = Math.round((x0 + x1) / 2 / tx) * tx, cy = Math.round((y0 + y1) / 2 / tx) * tx, cz = z1 + 3;
    s.position.set(0, 0, 0).addScaledVector(X, cx).addScaledVector(Y, cy).addScaledVector(Z, cz);
    s.target.position.copy(s.position).addScaledVector(Z, -10);
    s.updateMatrixWorld(); s.target.updateMatrixWorld();
    if (c.right !== size / 2 || c.far !== range) { c.left = -size / 2; c.right = size / 2; c.top = size / 2; c.bottom = -size / 2; c.near = 0; c.far = range; c.updateProjectionMatrix(); }
    U.uShadowInfo.value.set(1 / this.lo.width, range, size, 1 / s.shadow.mapSize.x);
    this.pTall.u.uHt.value.set(s.position.y, Y.y * size, Z.y * range, 0); this.pTall.u.uHr.value.set(Math.max(-3, box.min.y), Math.max(4, box.max.y));
  }
  /** Render the shadow map on its own (nothing visible is drawn), then the low-res copy. */
  render(r: THREE.WebGLRenderer, scene: THREE.Scene): void {
    const s = this.sun.shadow; r.shadowMap.autoUpdate = true; r.render(scene, this.nullCam); r.shadowMap.autoUpdate = false;
    U.uShadowMat.value.copy(s.matrix);
    const dt = s.map?.depthTexture; if (!dt) return;
    const raw = (r.properties.get(dt) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!raw) return;
    // the depth texture is a comparison sampler for materials; read it raw for a moment
    const gl = r.getContext() as WebGL2RenderingContext, st = r.state as unknown as { bindTexture(t: number, x: WebGLTexture): void };
    st.bindTexture(gl.TEXTURE_2D, raw); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.pass.u.t.value = dt; this.pass.render(r, this.lo);
    st.bindTexture(gl.TEXTURE_2D, raw); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.shafts) { this.pTall.render(r, this.tall); const b = this.pTallB.u; b.t.value = this.tall.texture; b.dir.value.set(1 / 128, 0); this.pTallB.render(r, this.tall2); b.t.value = this.tall2.texture; b.dir.value.set(0, 1 / 128); this.pTallB.render(r, this.tall); }
  }
  dispose(): void { for (const x of [this.lo, this.tall, this.tall2, this.pass, this.pTall, this.pTallB]) x.dispose(); this.sun.shadow.map?.dispose(); }
}
