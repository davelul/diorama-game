/**
 * Night light for a whole town.
 *  LightVolume: every gas lamp, shop front and lit window is baked once into a small 3D irradiance grid (colour + mean direction, shadowed by the houses),
 *               so all of them light walls and streets at the price of two texture reads. The engine's real point lights stay free for lamps near the hero.
 *  Mirror:      a mirrored picture of just the things that glow (panes, lamps, neon, tram) plus the shapes of the houses, redrawn every frame at low resolution.
 *               wet.ts turns it into ribbons on streets and canal. Works on every quality level and also shows what is above the frame.
 *  Halos:       flat discs of light in the drizzle round every lamp, one draw call.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { mat } from '@/kit';
import { HOUSES, HX, HZ, TOWER, pavement } from './plan';

export interface Glow { x: number; y: number; z: number; color: THREE.ColorRepresentation; /** candela-ish */ i: number; r: number; /** halo size, 0 = none */ halo?: number; /** facing (panes, shop fronts) */ n?: [number, number, number]; /** no volume contribution, halo only */ haloOnly?: boolean }

// ------------------------------------------------------------------ irradiance grid
const GX = 62, GZ = 54, GY = 18, CX = (2 * HX + 2) / GX, CZ = (2 * HZ + 2) / GZ, CY = 0.85, Y0 = -2.4;
export class LightVolume {
  readonly tex: THREE.Data3DTexture; readonly gain = { value: 1 };
  private uni = { tGlow: { value: null as unknown as THREE.Data3DTexture }, uGlowGain: this.gain };
  constructor(list: Glow[]) {
    const col = new Float32Array(GX * GY * GZ * 3), dir = new Float32Array(GX * GY * GZ * 3), c = new THREE.Color();
    // roof heights on a half-unit grid, for shadows
    const hs = 0.5, hw = Math.round((2 * HX) / hs), hd = Math.round((2 * HZ) / hs), top = new Float32Array(hw * hd).fill(-9);
    const block = (x: number, z: number, hx: number, hz: number, y: number): void => { for (let j = 0; j < hd; j++) for (let i = 0; i < hw; i++) { const px = (i + 0.5) * hs - HX, pz = (j + 0.5) * hs - HZ; if (Math.abs(px - x) < hx - 0.1 && Math.abs(pz - z) < hz - 0.1) top[j * hw + i] = Math.max(top[j * hw + i], y); } };
    for (const h of HOUSES) { const f = Math.abs(Math.sin(h.rot)) > 0.5; block(h.x, h.z, (f ? h.d : h.w) / 2, (f ? h.w : h.d) / 2, pavement(h.x, h.z) + h.h + h.roof * 0.5); } block(TOWER.x, TOWER.z, TOWER.w / 2, TOWER.w / 2, TOWER.top - 4);
    const roof = (x: number, z: number): number => { const i = Math.floor((x + HX) / hs), j = Math.floor((z + HZ) / hs); return i < 0 || j < 0 || i >= hw || j >= hd ? -9 : top[j * hw + i]; };
    for (const L of list) {
      if (L.haloOnly) continue; c.set(L.color); const R = L.r; const i0 = Math.max(0, Math.floor((L.x - R + HX + 1) / CX)), i1 = Math.min(GX - 1, Math.ceil((L.x + R + HX + 1) / CX)), j0 = Math.max(0, Math.floor((L.z - R + HZ + 1) / CZ)), j1 = Math.min(GZ - 1, Math.ceil((L.z + R + HZ + 1) / CZ)), k0 = Math.max(0, Math.floor((L.y - R - Y0) / CY)), k1 = Math.min(GY - 1, Math.ceil((L.y + R - Y0) / CY));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = (i + 0.5) * CX - HX - 1, z = (j + 0.5) * CZ - HZ - 1, dx = L.x - x, dz = L.z - z, dh2 = dx * dx + dz * dz; if (dh2 > R * R) continue; const dh = Math.sqrt(dh2), n = Math.ceil(dh / 0.6);
        for (let k = k0; k <= k1; k++) {
          const y = (k + 0.5) * CY + Y0, dy = L.y - y, d2 = dh2 + dy * dy; if (d2 > R * R) continue; const d = Math.sqrt(d2); let v = 1;
          for (let q = 1; q < n && v > 0; q++) { const t = q / n; if (roof(x + dx * t, z + dz * t) > y + dy * t) v = 0; } if (v === 0) continue;
          const w = 1 - (d / R) ** 4; let e = (L.i * w * w) / (d2 + 0.6); if (L.n) e *= Math.max(0, -(L.n[0] * dx + L.n[1] * dy + L.n[2] * dz) / (d + 0.01)) ; if (e < 1e-4) continue;
          const o = (k * GZ * GX + j * GX + i) * 3; col[o] += c.r * e; col[o + 1] += c.g * e; col[o + 2] += c.b * e; const g = (e * (c.r + c.g + c.b)) / 3 / (d + 0.05); dir[o] += dx * g; dir[o + 1] += dy * g; dir[o + 2] += dz * g;
        }
      }
    }
    // cells inside walls take the light of their neighbours so façades do not go dark at the interpolation
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < GY; k++) for (let j = 1; j < GZ - 1; j++) for (let i = 1; i < GX - 1; i++) { const o = (k * GZ * GX + j * GX + i) * 3; if (col[o] + col[o + 1] + col[o + 2] > 1e-4) continue; let n = 0; const s = [0, 0, 0, 0, 0, 0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = o + (a + b * GX) * 3; if (col[q] + col[q + 1] + col[q + 2] < 1e-3) continue; n++; for (let m = 0; m < 3; m++) { s[m] += col[q + m]; s[m + 3] += dir[q + m]; } } if (n) for (let m = 0; m < 3; m++) { col[o + m] = (s[m] / n) * 0.9; dir[o + m] = (s[m + 3] / n) * 0.9; } }
    const data = new Uint16Array(GX * GY * 2 * GZ * 4), H = THREE.DataUtils.toHalfFloat;
    for (let k = 0; k < GY; k++) for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const o = (k * GZ * GX + j * GX + i) * 3, L = (col[o] + col[o + 1] + col[o + 2]) / 3 + 1e-6; const a = (k * GZ * GX + j * GX + i) * 4, b = a + GX * GY * GZ * 4; for (let m = 0; m < 3; m++) { data[a + m] = H(col[o + m]); data[b + m] = H(dir[o + m] / L); } data[a + 3] = data[b + 3] = H(1); }
    const t = this.tex = new THREE.Data3DTexture(data, GX, GZ, GY * 2); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.uni.tGlow.value = t;
  }
  patch(): Patch {
    return { key: 'rc-glow2', uniforms: this.uni, fragPars: /* glsl */`uniform highp sampler3D tGlow; uniform float uGlowGain;
      vec3 rcGlow(vec3 p, vec3 n){ vec3 q = vec3((p.x + ${(HX + 1).toFixed(1)})/${(2 * HX + 2).toFixed(1)}, (p.z + ${(HZ + 1).toFixed(1)})/${(2 * HZ + 2).toFixed(1)}, clamp((p.y - ${Y0.toFixed(2)})/${(GY * CY).toFixed(3)}, ${(0.5 / GY).toFixed(4)}, ${(1 - 0.5 / GY).toFixed(4)})*0.5);
        vec3 e = textureLod(tGlow, q, 0.0).rgb, d = textureLod(tGlow, q + vec3(0.0, 0.0, 0.5), 0.0).rgb; return e*max(0.0, 0.10 + 0.25*(1.0 - length(d)) + 0.9*dot(n, d)); }`,
      fragLight: /* glsl */`{ vec3 gn_ = inverseTransformDirection(normal, viewMatrix); vec3 e_ = rcGlow(vWPos + vWNrm*0.55, gn_)*uGlowGain*uNight; reflectedLight.indirectDiffuse += diffuseColor.rgb*(1.0 - metalnessFactor)*celBands(e_*0.30); }` };
  }
  dispose(): void { this.tex.dispose(); }
}
/** The kit's own surface shader plus extra patches (the kit's shared material must stay untouched: towers use it too). */
export function kitWith(...extra: Patch[]): THREE.MeshStandardMaterial {
  const src = mat('stone') as THREE.MeshStandardMaterial & { defaultAttributeValues?: object }; const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); patchMaterial(m, ...(src.userData.patches as Patch[]), ...extra);
  (m as unknown as { defaultAttributeValues?: object }).defaultAttributeValues = src.defaultAttributeValues; m.onBeforeRender = src.onBeforeRender; return m;
}

/** hides what sticks out past the slab (the tram in its tunnels). Same shader for everyone: buildings simply get a limit nothing reaches. */
export const cutAt = (x: number): Patch => ({ key: 'rc-cut', uniforms: { uCutX: { value: x } }, fragPars: 'uniform float uCutX;', fragColor: 'if (abs(vWPos.x) > uCutX) discard;' });

// ------------------------------------------------------------------ mirror
/**
 * Quads and boxes that stand in for the town in reflections. Colour is linear; glow is multiplied by night.
 * Whatever glows also throws a tail: a long tapering strip that rises from it and goes out, which on the wet ground lies toward the viewer. So a ribbon is one unbroken shape that costs no extra samples.
 */
export class Proxy {
  p: number[] = []; c: number[] = []; g: number[] = []; i: number[] = []; private k = new THREE.Color(); private tails: { p: number[]; c: number[]; g: number[]; i: number[] } = { p: [], c: [], g: [], i: [] };
  /** a, b = the foot of the light, d = above a; len = how long the tail is, in units of height */
  private tail(a: number[], b: number[], d: number[], color: THREE.ColorRepresentation, glow: number, len: number): void {
    const T = this.tails, n = T.p.length / 3, h = d[1] - a[1], m = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2]; this.k.set(color);
    for (const [y, w, g] of [[a[1] - 0.25 * h, 0.8, 0.25], [a[1] + 0.5 * h, 0.86, 1], [d[1] + len * 0.4, 0.66, 0.46], [d[1] + len, 0.16, 0]] as const) for (const e of [a, b]) { T.p.push(m[0] + (e[0] - m[0]) * w, y, m[1] + (e[2] - m[1]) * w); T.c.push(this.k.r, this.k.g, this.k.b); T.g.push(Math.max(0.001, glow * g)); }
    for (let r = 0; r < 3; r++) T.i.push(n + r * 2, n + r * 2 + 1, n + r * 2 + 3, n + r * 2, n + r * 2 + 3, n + r * 2 + 2);
  }
  quad(a: number[], b: number[], c: number[], d: number[], color: THREE.ColorRepresentation, glow = 0, len = 4.4): void { if (glow > 0 && len > 0) this.tail(a, b, d, color, Math.min(glow, 2), len); this.face(a, b, c, d, color, glow); }
  private face(a: number[], b: number[], c: number[], d: number[], color: THREE.ColorRepresentation, glow = 0): void { const n = this.p.length / 3; this.k.set(color); for (const v of [a, b, c, d]) { this.p.push(v[0], v[1], v[2]); this.c.push(this.k.r, this.k.g, this.k.b); this.g.push(glow); } this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, color: THREE.ColorRepresentation, glow = 0): void { const P = (a: number, b: number, c: number): number[] => [x + a * hx, y + b * hy, z + c * hz]; if (glow > 0) this.tail(P(-1, -1, 1), P(1, -1, 1), P(-1, 1, 1), color, Math.min(glow, 1.7), 6.2); for (const s of [-1, 1]) { this.face(P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s), color, glow); this.face(P(s, -1, -1), P(s, -1, 1), P(s, 1, 1), P(s, 1, -1), color, glow); } this.face(P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1), color, glow); }
  mesh(m: THREE.Material): THREE.Mesh {
    const make = (d: { p: number[]; c: number[]; g: number[]; i: number[] }, mt: THREE.Material): THREE.Mesh => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(d.c, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(d.g, 1)); g.setIndex(d.i); const o = new THREE.Mesh(g, mt); o.frustumCulled = false; o.matrixAutoUpdate = true; return o; };
    const o = make(this, m); if (this.tails.i.length) { const t = (m.userData.tail ??= tailOf(m as THREE.ShaderMaterial)) as THREE.Material, q = make(this.tails, t); q.renderOrder = 1; o.add(q); } return o;
  }
}
/** the same light, laid over what is there: the brighter one wins, so tails never fight each other */
const tailOf = (m: THREE.ShaderMaterial): THREE.ShaderMaterial => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader.replace(/0\.5\)/g, '0.0)'), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
export class Mirror {
  readonly scene = new THREE.Scene(); readonly rt: THREE.WebGLRenderTarget; private cam = new THREE.PerspectiveCamera();
  readonly material: THREE.ShaderMaterial; get uniforms(): Record<string, THREE.IUniform> { return this.uni; }
  private uni: Record<string, THREE.IUniform>; private hook: (r: THREE.WebGLRenderer) => void; private flip = new THREE.Matrix4().makeScale(1, -1, 1); private clear = new THREE.Color();
  constructor(private engine: Engine) {
    this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    this.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uNight: U.uNight }, vertexShader: `attribute vec3 aCol; attribute float aGlow; varying vec3 vC; varying float vG; varying float vY; void main(){ vC = aCol; vG = aGlow; vec4 w = modelMatrix*vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vC; varying float vG; varying float vY; uniform float uNight; void main(){ if (vY < -0.02) discard; gl_FragColor = vG > 0.0 ? vec4(vC*(vG*uNight + 0.03), 0.5) : vec4(0.0, 0.0, 0.0, 0.5); }` });
    this.uni = { tMirror: { value: this.rt.texture }, uMirrorVP: { value: new THREE.Matrix4() }, uMirrorK: { value: new THREE.Vector2(1, 1) } };
    this.hook = (r) => this.render(r); engine.preRender.add(this.hook);
  }
  private render(r: THREE.WebGLRenderer): void {
    const main = this.engine.camera, W = U.uResolution.value.x, H = U.uResolution.value.y, k = this.engine.quality.name === 'low' ? 0.33 : 0.5, w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k)); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    main.updateMatrixWorld(); const c = this.cam; c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.projectionMatrix.copy(main.projectionMatrix); c.projectionMatrixInverse.copy(main.projectionMatrixInverse); c.matrixWorld.multiplyMatrices(this.flip, main.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    (this.uni.uMirrorVP.value as THREE.Matrix4).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); { const k = 1 / (2 * Math.tan((main.fov * Math.PI) / 360)); (this.uni.uMirrorK.value as THREE.Vector2).set(k / main.aspect, k); }
    const old = r.getRenderTarget(), a = r.getClearAlpha(); r.getClearColor(this.clear); const cc = this.clear.getHex(); r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear(); const su = r.shadowMap.needsUpdate; r.render(this.scene, c); r.shadowMap.needsUpdate = su; r.setClearColor(cc, a); r.setRenderTarget(old);
  }
  dispose(): void { this.engine.preRender.delete(this.hook); this.rt.dispose(); this.material.dispose(); (this.material.userData.tail as THREE.Material | undefined)?.dispose(); this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
}

// ------------------------------------------------------------------ halos
export function halos(list: Glow[]): THREE.Mesh {
  const L = list.filter((g) => g.halo), n = L.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 4), b = new Float32Array(n * 3), c = new THREE.Color();
  L.forEach((q, k) => { a.set([q.x, q.y, q.z, q.halo!], k * 4); c.set(q.color); b.set([c.r, c.g, c.b], k * 3); }); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(b, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight, uTime: U.uTime, uWetness: U.uWetness },
    vertexShader: `attribute vec4 aAt; attribute vec3 aCol; varying vec2 vU; varying vec3 vC; uniform float uNight, uTime; void main(){ vU = position.xy; float f = 0.94 + 0.06*sin(uTime*7.0 + aAt.x*3.0)*sin(uTime*4.3 + aAt.z*5.0); vec4 v = viewMatrix*vec4(aAt.xyz, 1.0); vC = aCol*uNight*f*(0.18 + 0.82*smoothstep(5.0, 22.0, length(v.xyz))); v.xyz *= 1.0 - 0.6/length(v.xyz); v.xy += position.xy*aAt.w; gl_Position = projectionMatrix*v; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vC; uniform float uWetness; void main(){ float r = length(vU); if (r > 1.0) discard; float e = 1.0 - r, w = max(fwidth(r), 0.004), k = 0.30*smoothstep(0.17 + w, 0.17 - w, r) + 0.12*smoothstep(0.42 + w, 0.42 - w, r) + 0.055*(0.5 + 0.5*uWetness)*smoothstep(0.96 + w, 0.96 - w, r) + 0.06*exp(-r*5.0)*e; gl_FragColor = vec4(vC*k, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = 'halos'; return o;
}
