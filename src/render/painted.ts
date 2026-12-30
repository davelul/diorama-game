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
  uPkSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() }, uTime: U.uTime, tNoise: U.tNoise,
};
export const PAINTED_SKY_GLSL = /* glsl */`
#ifndef VIT_PAINTED_SKY
#define VIT_PAINTED_SKY
uniform sampler2D tPuff; uniform vec3 uPkTop, uPkMid, uPkLow, uPkLit, uPkShade, uPkSun, uPkSunDir; uniform vec4 uPkAir;
float pkHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
// one bank of clouds. uv: x along the horizon, y up. l = light in the picture plane, z toward the viewer
vec4 pkBank(vec2 uv, vec3 l, float soft){
  if (uv.y <= 0.0 || uv.y >= 1.0) return vec4(0.0);
  vec4 t = texture2D(tPuff, uv); float a = smoothstep(0.42 - soft, 0.58 + soft, t.a); if (a < 0.003) return vec4(0.0);
  vec2 n = t.rg / max(t.a, 0.2) * 2.0 - 1.0; float d = dot(vec3(n, sqrt(max(0.0, 1.0 - dot(n, n)))), l), w = max(fwidth(d) * 0.8, 0.03 + soft * 0.2);
  float lit = 0.45 * smoothstep(0.10 - w, 0.10 + w, d) + 0.55 * smoothstep(0.38 - w, 0.38 + w, d); lit *= 0.55 + 0.45 * smoothstep(0.02, 0.30, uv.y);
  return vec4(mix(uPkShade, uPkLit, lit), a);
}
vec3 paintedSky(vec3 d){
  float y = d.y, az = atan(d.x, -d.z), night = uPkAir.x, cover = uPkAir.y;
  vec3 c = mix(uPkLow, uPkMid, smoothstep(-0.02, 0.24, y)); c = mix(c, uPkTop, smoothstep(0.14, 0.78, y));
  float m = dot(d, uPkSunDir); c += uPkSun * (0.20 * pow(max(m, 0.0), 6.0) + 0.35 * pow(max(m, 0.0), 60.0)) * (1.0 - 0.75 * night);
  if (night > 0.02) {
    // stars: two sizes, a few with four points; a pale river of them across the sky
    vec2 g = vec2(az * 34.0, y * 38.0); vec3 st = vec3(0.0);
    for (int k = 0; k < 2; k++) { vec2 id = floor(g), f = fract(g) - 0.5; float h = pkHash(id + float(k) * 7.7); vec2 o = (vec2(pkHash(id + 3.1), pkHash(id + 8.3)) - 0.5) * 0.7; f -= o; float r = length(f), s = 0.05 + 0.09 * fract(h * 71.0), w = max(fwidth(g.x), 0.02);
      float on = step(0.80 + float(k) * 0.10, h), tw = 0.8 + 0.2 * sin(uTime * (0.6 + h) + h * 90.0), star = smoothstep(s + w, s - w, r + 0.0) + (k == 1 ? smoothstep(0.30, 0.0, abs(f.x) * abs(f.y) * 90.0 + r) : 0.0); st += on * tw * star * mix(vec3(0.75, 0.88, 1.15), vec3(1.15, 1.0, 0.75), fract(h * 37.0)); g = g * 0.41 + 11.0; }
    float river = smoothstep(0.30, 0.0, abs(y - 0.42 - 0.35 * sin(az * 0.8 + 0.6))) * (0.4 + 0.6 * texture2D(tNoise, vec2(az * 0.16, y * 0.5)).r);
    c += (st * 0.75 + vec3(0.10, 0.12, 0.22) * river) * night * smoothstep(0.02, 0.25, y);
    // the moon stands where the window shows it
    vec3 md = normalize(vec3(-0.40, 0.34, -0.90)); float q = dot(d, md), w = max(fwidth(q), 2e-5); vec3 mc = vec3(1.0, 0.97, 0.86); float disc = smoothstep(0.99885 - w, 0.99885 + w, q), bite = texture2D(tNoise, (d.xy - md.xy) * 2.4 + 0.3).a;
    c = mix(c, mc * (0.92 - 0.14 * smoothstep(0.50, 0.56, bite)), disc * night); c += vec3(0.30, 0.38, 0.62) * night * (0.30 * smoothstep(0.985, 0.9985, q) + 0.16 * smoothstep(0.93, 0.99, q)) * (1.0 - disc);
    if (uPkAir.z > 0.0) for (int k = 0; k < 2; k++) { // aurora: hanging curtains with a sharp lower hem
      float fk = float(k), cu = 0.20 + 0.14 * fk + 0.07 * sin(az * (2.3 + fk) + uTime * 0.05 + fk * 2.0) + 0.03 * sin(az * 7.0 - uTime * 0.08), up = (y - cu) / (0.30 + 0.10 * fk), fold = texture2D(tNoise, vec2(az * (0.55 + 0.2 * fk) + uTime * 0.004, 0.2 + fk * 0.3)).g;
      float b = smoothstep(-0.03, 0.02, up) * exp(-max(up, 0.0) * 2.4) * (0.35 + 0.9 * smoothstep(0.35, 0.65, fold)); c += uPkAir.z * night * b * mix(vec3(0.10, 0.95, 0.55), vec3(0.45, 0.28, 0.95), smoothstep(0.1, 0.8, up)) * (0.50 - 0.16 * fk);
    }
  }
  // clouds: far towers on the horizon, then nearer and smaller ones drifting faster above
  vec3 r = normalize(vec3(-d.z, 0.0, d.x)), h = normalize(vec3(d.x, 0.0, d.z)); vec3 l = normalize(vec3(dot(uPkSunDir, r), uPkSunDir.y * 0.8 + 0.35, -dot(uPkSunDir, h) * 0.45 + 0.15));
  float k1 = 0.4775; // three turns of the strip make the horizon
  vec4 b = pkBank(vec2(az * k1 + uTime * 0.00012, (y + 0.015) * 1.75), l, 0.02); vec3 far = mix(b.rgb, uPkMid, 0.28); c = mix(c, mix(uPkLow, far, smoothstep(-0.02, 0.16, y)), b.a * (0.55 + 0.45 * smoothstep(0.0, 0.10, y)));
  b = pkBank(vec2(az * k1 * 1.7 + 0.37 + uTime * 0.00035, (y - 0.30 + 0.06 * sin(az * 2.0)) * 3.6), l, 0.05); c = mix(c, b.rgb, b.a * 0.92 * smoothstep(0.05, 0.3, cover + 0.12));
  float ci = texture2D(tNoise, vec2(az * 0.32 + uTime * 0.0006, y * 1.7 + 0.06 * sin(az * 3.0))).r * smoothstep(0.42, 0.60, texture2D(tNoise, vec2(az * 0.10, y * 0.35 + 0.5)).a); c = mix(c, mix(uPkMid, uPkLit, 0.7), 0.45 * smoothstep(0.50, 0.62, ci) * smoothstep(0.30, 0.5, y));
  // the land outside, three washes thinning into the air
  if (y < 0.14) for (int k = 0; k < 3; k++) { float fk = float(k), n = texture2D(tNoise, vec2(az * (0.16 + 0.12 * fk) + fk * 0.37, 0.13 + fk * 0.21)).r, e = 0.075 - 0.038 * fk + (n - 0.5) * (0.10 - 0.02 * fk) + 0.004 * abs(sin(az * (60.0 + 50.0 * fk))), w = max(fwidth(y), 0.0012);
    vec3 land = mix(mix(uPkMid, uPkShade, 0.45), uPkTop * 0.55 + uPkShade * vec3(0.10, 0.26, 0.14), 0.30 + 0.28 * fk); c = mix(c, land, smoothstep(e + w, e - w, y)); }
  return c;
}
#endif
`;

const S = new THREE.Color(), W = new THREE.Color(1, 1, 1), lum = (c: THREE.Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
/** The sky colours of an AtmoKey are taken as they would look on paper; brightness follows the key light. */
export function syncPainted(a: AirState): void {
  const u = PAINTED_SKY_UNIFORMS, X = Math.max(0.05, a.exposure * EXPOSURE), n = a.night, T = lum(CEL_UNIFORMS.uCelKey.value) * X, k = (1.12 + 0.12 * Math.min(1, T)) / X, gold = Math.max(0, 1 - Math.abs(a.sunDir.y - 0.25) / 0.2) * (1 - n);
  const rich = (c: THREE.Color, s: THREE.Color, q: number): void => { const l = lum(s); c.setRGB(Math.max(0, l + (s.r - l) * q), Math.max(0, l + (s.g - l) * q), Math.max(0, l + (s.b - l) * q)).multiplyScalar(k); };
  rich(u.uPkTop.value, a.skyTop, 1.18); rich(u.uPkMid.value, a.skyMid, 1.25); rich(u.uPkLow.value, a.skyLow, 1.1);
  S.copy(a.sunColor).lerp(W, 0.55 - 0.3 * gold); u.uPkLit.value.copy(S).multiplyScalar(Math.min(1.12, 0.30 + T * 0.62) / X);
  S.copy(a.skyMid).lerp(a.skyTop, 0.18).lerp(a.skyLow, 0.18 + 0.2 * gold); rich(u.uPkShade.value, S, 1.05); u.uPkShade.value.multiplyScalar(0.92);
  u.uPkSun.value.copy(a.sunColor).multiplyScalar(T / X); u.uPkAir.value.set(n, a.clouds, a.aurora, gold); u.uPkSunDir.value.copy(a.sunDir);
}

/** Model the strip of cumulus: balls in towers with a flat base, drawn once from the side. Periodic in x. */
export function bakePuffs(r: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const wide = 2048, tall = 512, W0 = wide / tall, rt = new THREE.WebGLRenderTarget(wide, tall, { type: THREE.UnsignedByteType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: true });
  let seed = 7; const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const at: number[] = [], bulk: number[] = [], put = (x: number, y: number, z: number, R: number, cx: number, cy: number, sx: number, sy: number): void => { for (const o of [-W0, 0, W0]) if (x + o + R > 0 && x + o - R < W0) { at.push(x + o, y, z, R); bulk.push((x - cx) / sx, (y - cy) / sy); } };
  const towers: [number, number, number][] = [[0.42, 0.74, 0.80], [1.12, 0.46, 0.40], [1.72, 0.62, 0.62], [2.32, 0.36, 0.28], [2.86, 0.70, 0.88], [3.52, 0.54, 0.46]];
  for (const [cx, w, h] of towers) {
    const base = 0.05, n = Math.round(46 * (w + h));
    for (let i = 0; i < n; i++) {
      const t = Math.pow(rnd(), 0.8), wy = w * 0.5 * Math.pow(1 - t, 0.62) * (0.80 + 0.28 * Math.sin(t * 9 + cx * 7)), s = rnd() * 2 - 1, x = cx + s * wy + (t - 0.4) * 0.10 * Math.sin(cx * 5), y = base + t * h * 0.90, rim = Math.abs(s);
      const R = (0.115 - 0.055 * t) * (1.05 - 0.55 * rim * rim) * (0.65 + 0.6 * rnd()) * (0.75 + 0.45 * h); put(x, y + R * 0.2, (rnd() - 0.5) * 0.10 - rim * 0.12 + R * 0.2, R, cx, base + h * 0.38, w * 0.62, h * 0.66);
    }
  }
  const N = at.length / 4, g = new THREE.InstancedBufferGeometry(), ball = new THREE.SphereGeometry(1, 28, 18); g.index = ball.index; g.setAttribute('position', ball.attributes.position); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aBulk', new THREE.InstancedBufferAttribute(new Float32Array(bulk), 2)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ name: 'puffs', toneMapped: false, vertexShader: 'attribute vec4 aAt; attribute vec2 aBulk; varying vec3 vN; varying vec2 vB, vP; void main(){ vec3 p = position*aAt.w*vec3(1.0, 0.92, 1.0) + aAt.xyz; vN = position; vB = aBulk; vP = p.xy; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }',
    fragmentShader: 'varying vec3 vN; varying vec2 vB, vP; void main(){ if (vP.y < 0.055 + 0.010*sin(vP.x*31.0) + 0.006*sin(vP.x*67.0)) discard; vec3 n = normalize(vN), b = normalize(vec3(vB, 0.75)); n = normalize(n*0.62 + b*0.78); gl_FragColor = vec4(n.xy*0.5 + 0.5, vP.y, 1.0); }' });
  const cam = new THREE.OrthographicCamera(0, W0, 1, 0, 0, 4); cam.position.z = 2; const sc = new THREE.Scene(), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; sc.add(mesh); cam.updateMatrixWorld();
  const old = r.getRenderTarget(), c = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(new THREE.Color(0, 0, 0), 0); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(old); r.setClearColor(c, al); g.dispose(); ball.dispose(); m.dispose(); return rt;
}
