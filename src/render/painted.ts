/**
 * The painted sky the islands hang in: a big soft gradient, towering cumulus in two tones along the horizon, sun, moon, stars that are stars, aurora.
 * The clouds are modelled once, out of a few hundred balls: a strip of normals seen from the side (bakePuffs) and a tile of billows seen from above (bakeBillows). At run time a few reads give crisp shapes that follow the light through the whole day.
 *   uniforms: { ...PAINTED_SKY_UNIFORMS }      shader: `${PAINTED_SKY_GLSL} … vec3 c = paintedSky(dir);`     linear HDR, looking up
 *   pkAir(dir)          the air alone, without clouds and stars: what distance fades into. Anything far away ends with `c = mix(c, pkAir(dir), pkHaze(distance));`
 *   pkCloud(n, h, sh)   the paint of every cloud in the game, near or far: n = normal in the world, h = 0 low … 1 high in its cloud, sh = 1 in the sun … 0 in somebody's shade (forms stay)
 * Below the horizon lies the sea of clouds (backdrop.ts).
 */
import * as THREE from 'three';
import { U } from './shared';
import { CEL_UNIFORMS, EXPOSURE } from './cel';
import type { AirState } from './atmo';

const grey = new THREE.DataTexture(new Uint8Array([128, 128, 255, 0]), 1, 1); grey.needsUpdate = true;
const col = (): THREE.IUniform<THREE.Color> => ({ value: new THREE.Color() });
export const PAINTED_SKY_UNIFORMS = {
  tPuff: { value: grey as THREE.Texture }, tBillow: { value: grey as THREE.Texture }, uPkTop: col(), uPkMid: col(), uPkLow: col(), uPkLit: col(), uPkShade: col(), uPkSun: col(), uPkAir: { value: new THREE.Vector4(0, 0, 0, 0) } /* night, cover, aurora, golden */,
  uPkSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() }, uPkMoon: { value: 1 }, uTime: U.uTime, tNoise: U.tNoise,
};
/** the uniforms alone, for vertex shaders */
export const PAINTED_SKY_PARS = 'uniform sampler2D tPuff, tBillow; uniform vec3 uPkTop, uPkMid, uPkLow, uPkLit, uPkShade, uPkSun, uPkSunDir; uniform vec4 uPkAir; uniform float uPkMoon;';
export const PAINTED_SKY_GLSL = /* glsl */`
#ifndef VIT_PAINTED_SKY
#define VIT_PAINTED_SKY
${PAINTED_SKY_PARS}
float pkHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
// one bank of clouds. uv: x along the horizon, y up, rows lo..hi of the strip. l = light in the picture plane, z toward the viewer
vec4 pkBank(vec2 uv, float lo, float hi, vec3 l, float soft){
  if (uv.y <= 0.0 || uv.y >= 1.0) return vec4(0.0);
  vec4 t = texture2D(tPuff, vec2(uv.x, mix(lo, hi, uv.y))); float a = smoothstep(0.42 - soft, 0.58 + soft, t.a); if (a < 0.003) return vec4(0.0); t = texture2D(tPuff, vec2(uv.x, mix(lo, hi, uv.y)), 2.6);   // sharp outline, broad forms inside
  vec3 q = t.rgb / max(t.a, 0.2); vec2 n = q.xy * 2.0 - 1.0; float d = dot(vec3(n, sqrt(max(0.0, 1.0 - dot(n, n)))), l) + 0.55 * (q.z - 0.42), w = max(fwidth(d) * 0.7, 0.025 + soft * 0.2);
  float lit = 0.35 * smoothstep(0.16 - w, 0.16 + w, d) + 0.65 * smoothstep(0.46 - w, 0.46 + w, d); lit = max(lit, 0.35 * smoothstep(0.18, 0.42, q.z));   // only the foot of a cloud is as blue as the sky. Higher up it would be a hole
  return vec4(mix(uPkShade * mix(0.90, 1.0, smoothstep(0.0, 0.35, q.z)), uPkLit, lit), a);
}
/** the air: what is left when everything is far away */
vec3 pkAir(vec3 d){
  float y = max(d.y, 0.0), m = max(dot(d, uPkSunDir), 0.0);
  vec3 c = mix(uPkLow, uPkMid, smoothstep(-0.02, 0.19, y)); c = mix(c, uPkTop, smoothstep(0.10, 0.58, y));
  return c + uPkSun * (0.16 * pow(m, 5.0) + 0.30 * pow(m, 48.0)) * (1.0 - 0.75 * uPkAir.x);
}
/** how much of a thing the air has taken at this distance */
float pkHaze(float dist){ float k = dist / 300.0; return 1.0 - exp(-k * k * (1.0 + k)); }
/** clouds are always painted with the light from the side: seen from above with the sun high they would be flat paper otherwise. And never from behind the painter: then the light swings round to the side it is on, one turn for the whole picture */
vec3 pkSide(vec3 fwd){
  float lh = max(length(uPkSunDir.xz), 1e-3); vec2 S = uPkSunDir.xz / lh, F = fwd.xz / max(length(fwd.xz), 1e-3), side = vec2(-F.y, F.x); side *= dot(side, S) < 0.0 ? -1.0 : 1.0;
  S = normalize(mix(S, side, 0.75 * smoothstep(0.15, 0.95, -dot(S, F)))); return normalize(vec3(S.x, min(uPkSunDir.y / lh, 0.62), S.y));
}
vec3 pkCloud(vec3 n, vec3 L, float h, float sh){
  float d = dot(n, L) + 0.30 * (h - 0.45) - 0.50 * (1.0 - sh), w = max(fwidth(d) * 0.8, 0.022), gold = uPkAir.w, night = uPkAir.x;
  float a = smoothstep(0.50 - w, 0.50 + w, d), b = max(smoothstep(0.16 - w * 1.6, 0.16 + w * 1.6, d), 0.85 * smoothstep(0.10, 0.60, h)), soft = smoothstep(-0.5, 0.9, d);
  vec3 low = mix(uPkShade * vec3(0.90, 0.93, 1.06), mix(uPkMid, uPkTop, 0.35), 0.45 * smoothstep(0.55, 0.0, h)), lit = uPkLit * mix(vec3(0.965, 0.985, 1.0), vec3(1.0), soft);
  vec3 mid = mix(low, lit, 0.46) * mix(vec3(1.0, 0.985, 1.03), vec3(1.10, 0.92, 0.95), gold) * (1.0 - 0.03 * night);
  return mix(mix(low * mix(0.92, 1.06, soft), mid, b), lit, a);
}
vec3 paintedSky(vec3 d){
  d = normalize(d); float y = d.y, az = atan(d.x, -d.z), night = uPkAir.x, cover = uPkAir.y; vec3 c = pkAir(d);
  if (night > 0.2) {
    // stars: three sizes, the largest with four points; a pale river of them across the sky
    vec2 g = vec2(az * 46.0, y * 52.0); vec3 st = vec3(0.0);
    for (int k = 0; k < 3; k++) { float fk = float(k); vec2 id = floor(g), f = fract(g) - 0.5; float h = pkHash(id + fk * 7.7); f -= (vec2(pkHash(id + 3.1), pkHash(id + 8.3)) - 0.5) * 0.6; float r = length(f), w = max(fwidth(g.x), 0.02), s = (k == 0 ? 0.045 : k == 1 ? 0.060 : 0.045) * (0.8 + 0.5 * fract(h * 71.0));
      float on = step(k == 0 ? 0.72 : k == 1 ? 0.80 : 0.74, h), tw = 0.82 + 0.18 * sin(uTime * (0.6 + h) + h * 90.0), star = smoothstep(s + w, s - w, r) * (k == 0 ? 0.6 : 1.0); if (k == 2) { vec2 q = abs(f); float arm = min(q.x, q.y) * 7.0 + max(q.x, q.y); star = max(star, smoothstep(0.20 * tw + w * 1.5, 0.20 * tw - w * 1.5, arm)); }
      st += on * tw * smoothstep(0.25, 0.75, night) * (1.0 - smoothstep(0.45, 0.8, cover)) * star * mix(vec3(0.75, 0.88, 1.15), vec3(1.15, 1.0, 0.75), fract(h * 37.0)); g = g * 0.47 + 11.0; }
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
  vec3 r = normalize(vec3(-d.z, 0.0, d.x)), h = normalize(vec3(d.x, 0.0, d.z)); float sx = dot(uPkSunDir, r); vec3 l = normalize(vec3((abs(sx) * 0.7 + 0.24) * (sx < 0.0 ? -1.0 : 1.0) * 0.72, 0.74, 0.12 - dot(uPkSunDir, h) * 0.20));   // always from above and from one side, never straight from the front: every cloud has a belly and a shady flank
  float k1 = 0.4775; // three turns of the strip make the horizon
  vec4 b = pkBank(vec2(az * k1 + uTime * 0.00012, (y + 0.015) * 1.85), 0.0, 0.6667, l, 0.02); vec3 far = mix(b.rgb, uPkMid, 0.16); c = mix(c, mix(uPkLow, far, smoothstep(-0.02, 0.16, y)), b.a * (0.55 + 0.45 * smoothstep(0.0, 0.10, y)));
  b = pkBank(vec2(az * k1 * 1.35 + 0.37 + uTime * 0.00035, (y - 0.43 + 0.06 * sin(az * 3.0)) * 5.8), 0.6667, 1.0, l, 0.04); c = mix(c, b.rgb, b.a * 0.94 * smoothstep(0.05, 0.3, cover + 0.12));
  float ci = texture2D(tNoise, vec2(az * 0.32 + uTime * 0.0006, y * 1.7 + 0.06 * sin(az * 3.0))).r * smoothstep(0.42, 0.60, texture2D(tNoise, vec2(az * 0.10, y * 0.35 + 0.5)).a); c = mix(c, mix(uPkMid, uPkLit, 0.7), 0.45 * smoothstep(0.50, 0.62, ci) * smoothstep(0.30, 0.5, y));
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
    const c = u.uPkTop.value, L = lum(c), blue = Math.min(1, Math.max(0, (c.b - c.r) / Math.max(1e-4, c.b) - 0.25) * 2.5) * (1 - n) * (1 - gold) * Math.min(1, Math.max(0, (0.75 - a.clouds) / 0.3)); G.setRGB(0.30, 0.92, 3.1).multiplyScalar(Math.min(L, 0.30 / X)); c.lerp(G, 0.5 * blue); G.setRGB(0.62, 1.03, 1.85).multiplyScalar(lum(u.uPkMid.value) * 0.96); u.uPkMid.value.lerp(G, 0.4 * blue); G.setRGB(0.90, 1.02, 1.16).multiplyScalar(lum(u.uPkLow.value)); u.uPkLow.value.lerp(G, 0.72 * blue); }
  if (gold > 0) { const m = u.uPkMid.value, w = u.uPkLow.value, L = lum(m); G.setRGB(2.05, 0.70, 0.86).multiplyScalar(L * 1.02); m.lerp(G, 0.86 * gold); G.setRGB(1.66, 0.97, 0.46).multiplyScalar(Math.max(L * 2.9, lum(w) * 1.9)); w.lerp(G, 0.92 * gold); G.setRGB(0.72, 0.82, 2.5).multiplyScalar(lum(u.uPkTop.value) * 1.3); u.uPkTop.value.lerp(G, 0.55 * gold); }
  S.copy(a.sunColor).lerp(W, 0.55 - 0.3 * gold); u.uPkLit.value.copy(S).multiplyScalar((Math.min(1.2, 0.33 + T * 0.66) * (1 + 0.55 * gold) * (1 + 0.22 * (1 - gold) * (1 - n))) / X);
  S.copy(a.skyMid).lerp(a.skyTop, 0.18).lerp(a.skyLow, 0.18 + 0.2 * gold); rich(u.uPkShade.value, S, 1.05); u.uPkShade.value.multiplyScalar(0.92); if (gold > 0) { G.setRGB(1.16, 0.84, 1.50).multiplyScalar(lum(u.uPkShade.value) * 1.06); u.uPkShade.value.lerp(G, 0.6 * gold); }   // bellies of lilac under gold
  u.uPkSun.value.copy(a.sunColor).multiplyScalar(T / X); u.uPkAir.value.set(n, a.clouds, a.aurora, gold); u.uPkSunDir.value.copy(a.sunDir);
}

/** what stands where in the strip, 4 wide and 1.5 high: towers [middle, width, height] on the lower two thirds, small fair-weather clouds [middle, width] above */
const TALL: [number, number, number][] = [[0.56, 0.90, 0.84], [1.54, 0.64, 0.44], [2.43, 0.76, 0.70], [3.42, 0.80, 0.54]], SMALL: [number, number][] = [[0.34, 0.34], [1.00, 0.50], [1.66, 0.28], [2.30, 0.54], [2.98, 0.40], [3.64, 0.36]];
/** single clouds cut from the strip: [u from, u to, v from, v to, width over height] */
export const PUFF_CELLS: [number, number, number, number, number][] = [...TALL.map(([x, w, h]) => [x - w * 0.5 - 0.10, x + w * 0.5 + 0.10, 0.0, Math.min(0.99, h + 0.16)]), ...SMALL.map(([x, w]) => [x - w * 0.5 - 0.10, x + w * 0.5 + 0.10, 1.03, 1.36])].map(([a, b, c, d]) => [a / 4, b / 4, c / 1.5, d / 1.5, (b - a) / (d - c)]);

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
  for (const [cx, w, h] of TALL) {
    const b = 0.05, L: Lobe[] = [], n = Math.round(w * 6); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, R = 0.115 * (1.25 - 0.62 * t * t) * (0.85 + 0.4 * rnd()); L.push([cx + t * w * 0.46, b + R * 0.42, 0.25 + 0.1 * rnd() - 0.2 * Math.abs(t), R]); }
    const up = Math.max(2, Math.round(h * 5)); for (let i = 0; i < up; i++) { const t = (i + 0.6) / up, R = h * (0.27 - 0.09 * t) * (0.9 + 0.25 * rnd()), y = b + 0.10 + t * (h - 0.10 - R * 0.8), side = (i % 2 ? 1 : -1) * w * 0.13 * (1 - t * 0.8); L.push([cx + side + t * 0.10, y, -0.12 * t, R]); if (t < 0.6) L.push([cx - side * 1.7, y - 0.03, -0.06, R * 0.78]); }
    cloud(L, b, h, cx, 1);
  }
  SMALL.forEach(([x, w], k) => { const n = 3 + (k % 3), b = 1.10, L: Lobe[] = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, R = 0.078 * (1.2 - 0.7 * t * t) * (0.75 + 0.55 * rnd()); L.push([x + t * w * 0.5, b + R * 0.45, 0.1 * rnd(), R]); } cloud(L, b, 0.20, x, 0.5); });
  const N = at.length / 4, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aLobe', new THREE.InstancedBufferAttribute(new Float32Array(lobe), 4)); g.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(base), 3)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ name: 'puffs', toneMapped: false, vertexShader: 'attribute vec4 aAt, aLobe; attribute vec3 aBase; varying vec2 vQ; varying vec3 vBase; varying vec4 vAt, vLobe; void main(){ vQ = position.xy; vAt = aAt; vLobe = aLobe; vBase = aBase; vec2 p = aAt.xy + position.xy*aAt.w; gl_Position = vec4(p.x/2.0 - 1.0, p.y/0.75 - 1.0, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying vec3 vBase; varying vec4 vAt, vLobe; void main(){ float r = dot(vQ, vQ); if (r > 1.0) discard; vec3 q = vec3(vQ, sqrt(1.0 - r)), p = vAt.xyz + q*vAt.w; float h = p.y - vBase.x; if (h < 0.006*sin(p.x*23.0) + 0.004*sin(p.x*61.0)) discard;
      vec3 l = (p - vLobe.xyz)/vLobe.w; l.z = max(l.z, 0.32); l.y = max(l.y, -0.12); /* a belly belongs to the whole cloud, not to every lobe: it would look like a hole */ vec3 n = normalize(q*0.20 + normalize(l)*0.90 + vec3((p.x - vBase.z)*1.6, (h/vBase.y - 0.34)*2.2, 0.45)*0.50); gl_FragDepth = 0.5 - p.z*0.4; gl_FragColor = vec4(n.xy*0.5 + 0.5, clamp(h/vBase.y, 0.0, 1.0), 1.0); }` });
  const half = new THREE.ShaderMaterial({ name: 'halve', toneMapped: false, depthTest: false, depthWrite: false, uniforms: { t: { value: big.texture } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }' });
  const cam = new THREE.Camera(), sc = new THREE.Scene(), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g, m); mesh.frustumCulled = false; sc.add(mesh); const quad = new THREE.PlaneGeometry(2, 2);
  const old = r.getRenderTarget(), c = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(new THREE.Color(0, 0, 0), 0); r.setRenderTarget(big); r.clear(); r.render(sc, cam);
  mesh.geometry = quad; mesh.material = half; r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(old); r.setClearColor(c, al);
  big.dispose(); g.dispose(); quad.dispose(); m.dispose(); half.dispose(); return rt;
}

/**
 * The same kind of clouds seen from above: one tile (periodic both ways) of cumulus heads with deep gaps between them. rg = normal.xz x alpha, b = height 0..1 x alpha, a = cloud.
 * Used for the sea of clouds (flat, two layers over each other) and wrapped round balls (the towers and drifting heads near an island). One tile is BILLOW_TILE lobes of about 0.08 across.
 */
export function bakeBillows(r: THREE.WebGLRenderer, size = 1024): THREE.WebGLRenderTarget {
  const opt = { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping } as const;
  const big = new THREE.WebGLRenderTarget(size * 2, size * 2, { ...opt, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), rt = new THREE.WebGLRenderTarget(size, size, { ...opt, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  let seed = 11; const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const at: number[] = [], lobe: number[] = [];
  const put = (x: number, y: number, z: number, R: number, L: number[]): void => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (x + i + R > 0 && x + i - R < 1 && y + j + R > 0 && y + j - R < 1) { at.push(x + i, y + j, z, R); lobe.push(L[0] + i, L[1] + j, L[2], L[3]); } };
  // heads stand apart, each a big lobe with a crowd of lower ones round its foot; over every lobe billows, over their rims smaller ones
  const heads: [number, number, number][] = []; for (let t = 0; t < 4000 && heads.length < 15; t++) { const q = 1 - heads.length / 22, x = rnd(), y = rnd(), R = (0.072 + 0.040 * rnd()) * q + 0.02; if (heads.some(([a, b, c]) => { const dx = Math.abs(a - x), dy = Math.abs(b - y); return Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy)) < (c + R) * 1.28; })) continue; heads.push([x, y, R]); }
  for (const [hx, hy, HR] of heads) {
    const L: number[][] = [[hx, hy, HR * 0.55, HR]], n = 6 + Math.floor(rnd() * 3), a0 = rnd() * 6.283, sx = 1 + 0.5 * rnd(), tw = rnd() * 3.14, c = Math.cos(tw), s = Math.sin(tw);
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283 + (rnd() - 0.5) * 0.5, d = HR * (0.85 + 0.45 * rnd()), R = HR * (0.46 + 0.28 * rnd()), x = Math.cos(a) * d * sx, y = Math.sin(a) * d; L.push([hx + x * c - y * s, hy + x * s + y * c, HR * (0.02 + 0.30 * rnd()), R]); if (rnd() < 0.55) { const k = 1.55 + 0.25 * rnd(); L.push([hx + (x * c - y * s) * k, hy + (x * s + y * c) * k, -HR * 0.12, R * 0.62]); } }
    for (const l of L) {
      put(l[0], l[1], l[2], l[3] * 0.95, l); const n2 = Math.round(13 + 130 * l[3]);
      for (let i = 0; i < n2; i++) { const z = 1 - ((i + 0.5) / n2) * 1.05, q = Math.sqrt(Math.max(0, 1 - z * z)), a = i * 2.39996 + rnd() * 0.5, R = l[3] * (0.27 + 0.19 * rnd()), k = l[3] * 0.84, x = l[0] + Math.cos(a) * q * k, y = l[1] + Math.sin(a) * q * k, h = l[2] + z * k; put(x, y, h, R, l);
        if (i % 3 === 0) for (let j = 0; j < 3; j++) { const e = rnd() * 6.283, v = R * 0.72; put(x + Math.cos(e) * v, y + Math.sin(e) * v, h + R * 0.35, R * (0.34 + 0.22 * rnd()), l); } }
    }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aLobe', new THREE.InstancedBufferAttribute(new Float32Array(lobe), 4)); g.instanceCount = at.length / 4;
  const m = new THREE.ShaderMaterial({ name: 'billows', toneMapped: false, vertexShader: 'attribute vec4 aAt, aLobe; varying vec2 vQ; varying vec4 vAt, vLobe; void main(){ vQ = position.xy; vAt = aAt; vLobe = aLobe; gl_Position = vec4((aAt.xy + position.xy*aAt.w)*2.0 - 1.0, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying vec4 vAt, vLobe; void main(){ float r = dot(vQ, vQ); if (r > 1.0) discard; vec3 q = vec3(vQ, sqrt(1.0 - r)), p = vAt.xyz + q*vAt.w; float h = clamp((p.z + 0.02)/0.21, 0.0, 1.0); if (p.z < -0.02) discard;
      vec3 l = (p - vLobe.xyz)/vLobe.w, n = normalize(q*0.34 + normalize(l)*0.72); gl_FragDepth = 0.5 - p.z; gl_FragColor = vec4(n.xy*0.5 + 0.5, h, 1.0); }` });
  const half = new THREE.ShaderMaterial({ name: 'halve', toneMapped: false, depthTest: false, depthWrite: false, uniforms: { t: { value: big.texture } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }' });
  const cam = new THREE.Camera(), sc = new THREE.Scene(), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g, m); mesh.frustumCulled = false; sc.add(mesh); const quad = new THREE.PlaneGeometry(2, 2);
  const old = r.getRenderTarget(), c = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(new THREE.Color(0, 0, 0), 0); r.setRenderTarget(big); r.clear(); r.render(sc, cam);
  mesh.geometry = quad; mesh.material = half; r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(old); r.setClearColor(c, al);
  big.dispose(); g.dispose(); quad.dispose(); m.dispose(); half.dispose(); return rt;
}
