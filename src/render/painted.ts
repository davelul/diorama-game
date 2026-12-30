/**
 * The painted sky outside the window: a big soft gradient, towering cumulus in two tones, sun, moon, stars that are stars, aurora, and hills in the haze.
 * The clouds are modelled once, out of a few hundred balls, into a strip of normals; at run time two or three reads per layer give crisp shapes that follow the light through the whole day.
 *   uniforms: { ...PAINTED_SKY_UNIFORMS }      shader: `${PAINTED_SKY_GLSL} … vec3 c = paintedSky(dir);`     linear HDR
 */
import * as THREE from 'three';
import { U } from './shared';
import { CEL_UNIFORMS, EXPOSURE } from './cel';
import type { AirState } from './atmo';

const grey = new THREE.DataTexture(new Uint8Array([128, 128, 255, 0]), 1, 1); grey.needsUpdate = true;
const col = (): THREE.IUniform<THREE.Color> => ({ value: new THREE.Color() });
export const PAINTED_SKY_UNIFORMS = {
  tPuff: { value: grey as THREE.Texture }, uPkTop: col(), uPkMid: col(), uPkLow: col(), uPkLit: col(), uPkShade: col(), uPkSun: col(), uPkAir: { value: new THREE.Vector4(0, 0, 0, 0) } /* night, cover, aurora, golden */,
  uPkSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() }, uPkMoon: { value: 1 }, uTime: U.uTime, tNoise: U.tNoise,
};
export const PAINTED_SKY_GLSL = /* glsl */`
#ifndef VIT_PAINTED_SKY
#define VIT_PAINTED_SKY
uniform sampler2D tPuff; uniform vec3 uPkTop, uPkMid, uPkLow, uPkLit, uPkShade, uPkSun, uPkSunDir; uniform vec4 uPkAir; uniform float uPkMoon;
float pkHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
// one bank of clouds. uv: x along the horizon, y up, rows lo..hi of the strip. l = light in the picture plane, z toward the viewer
vec4 pkBank(vec2 uv, float lo, float hi, vec3 l, float soft){
  if (uv.y <= 0.0 || uv.y >= 1.0) return vec4(0.0);
  vec4 t = texture2D(tPuff, vec2(uv.x, mix(lo, hi, uv.y))); float a = smoothstep(0.42 - soft, 0.58 + soft, t.a); if (a < 0.003) return vec4(0.0);
  vec3 q = t.rgb / max(t.a, 0.2); vec2 n = q.xy * 2.0 - 1.0; float d = dot(vec3(n, sqrt(max(0.0, 1.0 - dot(n, n)))), l) + 0.55 * (q.z - 0.42), w = max(fwidth(d) * 0.7, 0.025 + soft * 0.2);
  float lit = 0.35 * smoothstep(0.16 - w, 0.16 + w, d) + 0.65 * smoothstep(0.42 - w, 0.42 + w, d);
  return vec4(mix(uPkShade * mix(0.90, 1.0, smoothstep(0.0, 0.35, q.z)), uPkLit, lit), a);
}
// the house stands on a hill: the horizon lies a good way below the eye, so a camera that looks down at the diorama still has sky behind it
vec3 paintedSky(vec3 d){
  d = normalize(vec3(d.x, d.y + 0.17, d.z)); float y = d.y, az = atan(d.x, -d.z), night = uPkAir.x, cover = uPkAir.y;
  vec3 c = mix(uPkLow, uPkMid, smoothstep(0.02, 0.36, y)); c = mix(c, uPkTop, smoothstep(0.24, 0.80, y));
  float m = dot(d, uPkSunDir); c += uPkSun * (0.20 * pow(max(m, 0.0), 6.0) + 0.35 * pow(max(m, 0.0), 60.0)) * (1.0 - 0.75 * night);
  if (night > 0.2) {
    // stars: two sizes, a few with four points; a pale river of them across the sky
    vec2 g = vec2(az * 34.0, y * 38.0); vec3 st = vec3(0.0);
    for (int k = 0; k < 2; k++) { vec2 id = floor(g), f = fract(g) - 0.5; float h = pkHash(id + float(k) * 7.7); vec2 o = (vec2(pkHash(id + 3.1), pkHash(id + 8.3)) - 0.5) * 0.7; f -= o; float r = length(f), s = 0.05 + 0.09 * fract(h * 71.0), w = max(fwidth(g.x), 0.02);
      float on = step(0.80 + float(k) * 0.10, h), tw = 0.8 + 0.2 * sin(uTime * (0.6 + h) + h * 90.0), star = smoothstep(s + w, s - w, r + 0.0) + (k == 1 ? smoothstep(0.30, 0.0, abs(f.x) * abs(f.y) * 90.0 + r) : 0.0); st += on * tw * smoothstep(0.25, 0.75, night) * (1.0 - smoothstep(0.45, 0.8, cover)) * star * mix(vec3(0.75, 0.88, 1.15), vec3(1.15, 1.0, 0.75), fract(h * 37.0)); g = g * 0.41 + 11.0; }
    float river = smoothstep(0.30, 0.0, abs(y - 0.42 - 0.35 * sin(az * 0.8 + 0.6))) * (0.4 + 0.6 * texture2D(tNoise, vec2(az * 0.16, y * 0.5)).r);
    c += (st * 0.75 + vec3(0.10, 0.12, 0.22) * river) * night * smoothstep(0.02, 0.25, y);
    // the moon stands where the window shows it
    vec3 md = normalize(vec3(-0.40, 0.42, -0.90)); float q = dot(d, md), w = max(fwidth(q), 2e-5); vec3 mc = vec3(1.0, 0.97, 0.86); float disc = smoothstep(0.99885 - w, 0.99885 + w, q), bite = texture2D(tNoise, (d.xy - md.xy) * 2.4 + 0.3).a;
    c = mix(c, mc * (0.92 - 0.14 * smoothstep(0.50, 0.56, bite)), disc * smoothstep(0.2, 0.6, night) * uPkMoon); c += vec3(0.30, 0.38, 0.62) * night * uPkMoon * (0.30 * smoothstep(0.985, 0.9985, q) + 0.16 * smoothstep(0.93, 0.99, q)) * (1.0 - disc);
    if (uPkAir.z > 0.0) for (int k = 0; k < 2; k++) { // aurora: hanging curtains with a sharp lower hem
      float fk = float(k), cu = 0.20 + 0.14 * fk + 0.07 * sin(az * (2.3 + fk) + uTime * 0.05 + fk * 2.0) + 0.03 * sin(az * 7.0 - uTime * 0.08), up = (y - cu) / (0.30 + 0.10 * fk), fold = texture2D(tNoise, vec2(az * (0.55 + 0.2 * fk) + uTime * 0.004, 0.2 + fk * 0.3)).g;
      float b = smoothstep(-0.03, 0.02, up) * exp(-max(up, 0.0) * 2.4) * (0.35 + 0.9 * smoothstep(0.35, 0.65, fold)); c += uPkAir.z * night * b * mix(vec3(0.10, 0.95, 0.55), vec3(0.45, 0.28, 0.95), smoothstep(0.1, 0.8, up)) * (0.50 - 0.16 * fk);
    }
  }
  // clouds: far towers on the horizon, then nearer and smaller ones drifting faster above
  vec3 r = normalize(vec3(-d.z, 0.0, d.x)), h = normalize(vec3(d.x, 0.0, d.z)); vec3 l = normalize(vec3(dot(uPkSunDir, r), uPkSunDir.y * 0.8 + 0.35, -dot(uPkSunDir, h) * 0.45 + 0.15));
  float k1 = 0.4775; // three turns of the strip make the horizon
  vec4 b = pkBank(vec2(az * k1 + uTime * 0.00012, (y + 0.015) * 1.85), 0.0, 0.6667, l, 0.02); vec3 far = mix(b.rgb, uPkMid, 0.28); c = mix(c, mix(uPkLow, far, smoothstep(-0.02, 0.16, y)), b.a * (0.55 + 0.45 * smoothstep(0.0, 0.10, y)));
  b = pkBank(vec2(az * k1 * 1.35 + 0.37 + uTime * 0.00035, (y - 0.43 + 0.06 * sin(az * 3.0)) * 5.8), 0.6667, 1.0, l, 0.04); c = mix(c, b.rgb, b.a * 0.94 * smoothstep(0.05, 0.3, cover + 0.12));
  float ci = texture2D(tNoise, vec2(az * 0.32 + uTime * 0.0006, y * 1.7 + 0.06 * sin(az * 3.0))).r * smoothstep(0.42, 0.60, texture2D(tNoise, vec2(az * 0.10, y * 0.35 + 0.5)).a); c = mix(c, mix(uPkMid, uPkLit, 0.7), 0.45 * smoothstep(0.50, 0.62, ci) * smoothstep(0.30, 0.5, y));
  // the land outside: two washes of far hills thinning into the air, then treetops in the same two tones as everything else
  if (y < 0.16) { vec3 green = uPkShade * vec3(0.34, 0.62, 0.50) + uPkLit * vec3(0.03, 0.07, 0.01);
    for (int k = 0; k < 2; k++) { float fk = float(k), n = texture2D(tNoise, vec2(az * (0.15 + 0.13 * fk) + fk * 0.37, 0.13 + fk * 0.21)).r, e = 0.050 - 0.030 * fk + (n - 0.5) * (0.15 - 0.07 * fk), w = max(fwidth(y), 0.0012);
      c = mix(c, mix(mix(uPkMid, uPkLow, 0.25 - 0.2 * fk), green, 0.22 + 0.33 * fk), smoothstep(e + w, e - w, y)); }
    for (int k = 0; k < 2; k++) { float fk = float(k); vec2 uv = vec2(az * k1 * (2.6 + 0.9 * fk) + 0.21 + 0.4 * fk, (y + 0.085 + 0.075 * fk) * (6.5 + 1.5 * fk)); if (uv.y < 0.10) { c = mix(green, uPkShade * vec3(0.20, 0.44, 0.36), fk); continue; }
      if (uv.y > 0.98) continue; uv.y *= 0.6667; vec4 t = texture2D(tPuff, uv); vec2 n = t.rg / max(t.a, 0.2) * 2.0 - 1.0; float q = dot(vec3(n, sqrt(max(0.0, 1.0 - dot(n, n)))), l), w = max(fwidth(q) * 0.8, 0.04), lt = 0.4 * smoothstep(0.12 - w, 0.12 + w, q) + 0.6 * smoothstep(0.42 - w, 0.42 + w, q);
      vec3 tr = mix(mix(green, uPkShade * vec3(0.20, 0.44, 0.36), 0.35 + 0.4 * fk), uPkLit * vec3(0.36, 0.60, 0.22), lt * (0.55 + 0.25 * fk)); c = mix(c, mix(tr, uPkMid, 0.22 - 0.16 * fk), smoothstep(0.4, 0.6, t.a)); }
  }
  return c;
}
#endif
`;

const S = new THREE.Color(), G = new THREE.Color(), W = new THREE.Color(1, 1, 1), lum = (c: THREE.Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
/** The sky colours of an AtmoKey are taken as they would look on paper; brightness follows the key light. */
export function syncPainted(a: AirState): void {
  const u = PAINTED_SKY_UNIFORMS, X = Math.max(0.05, a.exposure * EXPOSURE), n = a.night, T = lum(CEL_UNIFORMS.uCelKey.value) * X, k = ((1.12 + 0.12 * Math.min(1, T)) * (1 - 0.42 * n * (1 - 0.4 * n))) / X, t = Math.min(1, Math.max(0, (0.62 - a.sunColor.b / Math.max(1e-3, a.sunColor.r)) / 0.34)), gold = t * t * (3 - 2 * t) * (1 - n);   // a warm lamp makes a golden sky
  const rich = (c: THREE.Color, s: THREE.Color, q: number): void => { const l = lum(s); c.setRGB(Math.max(0, l + (s.r - l) * q), Math.max(0, l + (s.g - l) * q), Math.max(0, l + (s.b - l) * q)).multiplyScalar(k); };
  rich(u.uPkTop.value, a.skyTop, 1.18); rich(u.uPkMid.value, a.skyMid, 1.25); rich(u.uPkLow.value, a.skyLow, 1.1);
  { // a clear day sky is blue at the top, whatever the level's haze is; skies that are not blue at all (forge, storm) stay what they are
    const c = u.uPkTop.value, L = lum(c), blue = Math.min(1, Math.max(0, (c.b - c.r) / Math.max(1e-4, c.b) - 0.25) * 2.5) * (1 - n) * (1 - gold) * Math.min(1, Math.max(0, (0.75 - a.clouds) / 0.3)); G.setRGB(0.30, 0.92, 3.1).multiplyScalar(Math.min(L, 0.30 / X)); c.lerp(G, 0.5 * blue); G.setRGB(0.62, 1.03, 1.85).multiplyScalar(lum(u.uPkMid.value) * 0.96); u.uPkMid.value.lerp(G, 0.4 * blue); }
  if (gold > 0) { const m = u.uPkMid.value, w = u.uPkLow.value, L = lum(m); G.setRGB(1.95, 0.92, 0.78).multiplyScalar(L * 1.05); m.lerp(G, 0.78 * gold); G.setRGB(1.75, 0.94, 0.34).multiplyScalar(Math.max(L * 1.3, lum(w))); w.lerp(G, 0.88 * gold); G.setRGB(0.92, 0.98, 1.55).multiplyScalar(lum(u.uPkTop.value) * 1.25); u.uPkTop.value.lerp(G, 0.5 * gold); }
  S.copy(a.sunColor).lerp(W, 0.55 - 0.3 * gold); u.uPkLit.value.copy(S).multiplyScalar(Math.min(1.12, 0.30 + T * 0.62) / X);
  S.copy(a.skyMid).lerp(a.skyTop, 0.18).lerp(a.skyLow, 0.18 + 0.2 * gold); rich(u.uPkShade.value, S, 1.05); u.uPkShade.value.multiplyScalar(0.92);
  u.uPkSun.value.copy(a.sunColor).multiplyScalar(T / X); u.uPkAir.value.set(n, a.clouds, a.aurora, gold); u.uPkSunDir.value.copy(a.sunDir);
}

/**
 * Model the strip: a row of towering cumulus (v 0..2/3) and above it a row of small fair-weather puffs. Every cloud is a few big lobes, every lobe is covered in billows, every billow in smaller ones;
 * the normal leans on the lobe, so light falls on big forms and only the edges are cauliflower. Drawn as discs with their own depth at double size, then halved. Periodic in x. rg = normal x alpha, b = height in the cloud x alpha.
 */
export function bakePuffs(r: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const wide = 2048, tall = 768, W0 = 4, opt = { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping } as const;
  const big = new THREE.WebGLRenderTarget(wide * 2, tall * 2, { ...opt, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), rt = new THREE.WebGLRenderTarget(wide, tall, { ...opt, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 });
  let seed = 7; const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const at: number[] = [], lobe: number[] = [], base: number[] = [];
  type Lobe = [number, number, number, number];
  const put = (x: number, y: number, z: number, R: number, L: Lobe, b: number, h: number, cx: number): void => { for (const o of [-W0, 0, W0]) if (x + o + R > 0 && x + o - R < W0) { at.push(x + o, y, z, R); lobe.push(L[0] + o, L[1], L[2], L[3]); base.push(b, h, cx + o); } };
  const cloud = (L: Lobe[], b: number, h: number, cx: number, fine: number): void => { for (const l of L) {
    put(l[0], l[1], l[2], l[3] * 0.96, l, b, h, cx);
    const n = Math.round(15 + 90 * l[3] * fine);
    for (let i = 0; i < n; i++) {   // billows over the front and the rim of the lobe, evenly spread by the golden angle
      const c = 1 - (i + 0.5) / n * 1.12, q = Math.sqrt(Math.max(0, 1 - c * c)), an = i * 2.39996 + rnd() * 0.5, nx = Math.cos(an) * q, ny = Math.sin(an) * q, R = l[3] * (0.24 + 0.20 * rnd()) * (0.75 + 0.35 * ny), x = l[0] + nx * l[3] * 0.92, y = l[1] + ny * l[3] * 0.92, z = l[2] + c * l[3] * 0.62;
      put(x, y, z, R, l, b, h, cx); if (q < 0.55) continue;
      for (let j = 0; j < 3; j++) { const e = an + (rnd() - 0.5) * 2.2, k = R * (0.34 + 0.26 * rnd()); put(x + Math.cos(e) * R * 0.85, y + Math.sin(e) * R * 0.85, z + R * 0.2, k, l, b, h, cx); }
    } } };
  // towers: a broad foot, shoulders, a head that leans with the wind
  for (const [cx, w, h] of [[0.52, 1.12, 0.84], [1.56, 0.78, 0.44], [2.42, 0.92, 0.70], [3.36, 0.96, 0.54]] as [number, number, number][]) {
    const b = 0.05, L: Lobe[] = [], n = Math.round(w * 6); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, R = 0.115 * (1.25 - 0.62 * t * t) * (0.85 + 0.4 * rnd()); L.push([cx + t * w * 0.46, b + R * 0.42, 0.25 + 0.1 * rnd() - 0.2 * Math.abs(t), R]); }
    const up = Math.max(2, Math.round(h * 5)); for (let i = 0; i < up; i++) { const t = (i + 0.6) / up, R = h * (0.27 - 0.09 * t) * (0.9 + 0.25 * rnd()), y = b + 0.10 + t * (h - 0.10 - R * 0.8), side = (i % 2 ? 1 : -1) * w * 0.13 * (1 - t * 0.8); L.push([cx + side + t * 0.10, y, -0.12 * t, R]); if (t < 0.6) L.push([cx - side * 1.7, y - 0.03, -0.06, R * 0.78]); }
    cloud(L, b, h, cx, 1);
  }
  for (let k = 0, x = 0.2; k < 6; k++, x += 0.52 + 0.24 * rnd()) { const w = 0.24 + 0.34 * rnd(), n = 3 + (k % 3), b = 1.10, L: Lobe[] = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, R = 0.078 * (1.2 - 0.7 * t * t) * (0.75 + 0.55 * rnd()); L.push([x + t * w * 0.5, b + R * 0.45, 0.1 * rnd(), R]); } cloud(L, b, 0.20, x, 0.5); }
  const N = at.length / 4, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aLobe', new THREE.InstancedBufferAttribute(new Float32Array(lobe), 4)); g.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(base), 3)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ name: 'puffs', toneMapped: false, vertexShader: 'attribute vec4 aAt, aLobe; attribute vec3 aBase; varying vec2 vQ; varying vec3 vBase; varying vec4 vAt, vLobe; void main(){ vQ = position.xy; vAt = aAt; vLobe = aLobe; vBase = aBase; vec2 p = aAt.xy + position.xy*aAt.w; gl_Position = vec4(p.x/2.0 - 1.0, p.y/0.75 - 1.0, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying vec3 vBase; varying vec4 vAt, vLobe; void main(){ float r = dot(vQ, vQ); if (r > 1.0) discard; vec3 q = vec3(vQ, sqrt(1.0 - r)), p = vAt.xyz + q*vAt.w; float h = p.y - vBase.x; if (h < 0.006*sin(p.x*23.0) + 0.004*sin(p.x*61.0)) discard;
      vec3 l = (p - vLobe.xyz)/vLobe.w; l.z = max(l.z, 0.15); vec3 n = normalize(q*0.26 + normalize(l)*0.62 + vec3((p.x - vBase.z)*2.2, (h/vBase.y - 0.30)*1.5, 0.55)*0.55); gl_FragDepth = 0.5 - p.z*0.4; gl_FragColor = vec4(n.xy*0.5 + 0.5, clamp(h/vBase.y, 0.0, 1.0), 1.0); }` });
  const half = new THREE.ShaderMaterial({ name: 'halve', toneMapped: false, depthTest: false, depthWrite: false, uniforms: { t: { value: big.texture } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }' });
  const cam = new THREE.Camera(), sc = new THREE.Scene(), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g, m); mesh.frustumCulled = false; sc.add(mesh); const quad = new THREE.PlaneGeometry(2, 2);
  const old = r.getRenderTarget(), c = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(new THREE.Color(0, 0, 0), 0); r.setRenderTarget(big); r.clear(); r.render(sc, cam);
  mesh.geometry = quad; mesh.material = half; r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(old); r.setClearColor(c, al);
  big.dispose(); g.dispose(); quad.dispose(); m.dispose(); half.dispose(); return rt;
}
