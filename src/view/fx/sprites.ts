/**
 * The particle pool: one instanced draw call, animated entirely on the GPU in closed form (drag, gravity, wind, bounce, settling).
 * Spawning writes 28 floats; nothing is touched afterwards. Two rings in one buffer: matter first, light on top.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { FX, FX_FRAG, FX_PARS, PREMUL, col, fxUniforms, rnd } from './common';
import { FLAKE_COLS, FLAKE_ROWS, SMOKE_COLS, SMOKE_ROWS } from './atlas';

export const M = { SMOKE: 0, CARD: 1, SPARK: 2, GLOW: 3, FLAME: 4, SPRITE: 5 } as const;
/** what happens at the ground */
export const G = { NONE: 0, SLIDE: 1, BOUNCE: 2, LIE: 3 } as const;

/** A material + motion recipe. Ranges are [min,max]. Everything is in world units and seconds. */
export interface SpriteDef {
  mode: number;
  /** frames to pick from: FL.* for cards/sprites, 0..7 for smoke (0-3 billow, 4-7 wisp) */
  frames?: readonly number[];
  life: readonly [number, number];
  size: readonly [number, number];
  /** end size / start size */
  grow?: number;
  gravity?: number; drag?: number;
  color?: string; color2?: string;
  opacity?: number;
  /** HDR multiplier; 0 = lit by the scene */
  glow?: number;
  wind?: number; turb?: number; spin?: number;
  ground?: number;
  /** SPARK: seconds of motion smear. CARD/SPRITE: aspect. SMOKE: 1 cotton wool .. 0 dry powder. */
  stretch?: number;
}

const STRIDE = 28;
const VERT = /* glsl */`
attribute vec4 a0, a1, a2, a3, a4, a5, a6;
uniform vec2 uResolution;
varying vec2 vUv, vFr; varying vec4 vC; varying vec4 vC2; varying vec3 vL, vUp, vF, vFc, vSun; varying vec4 vQ;
${FX_PARS}
vec3 axisRot(vec3 v, vec3 k, float a){ float s = sin(a), c = cos(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
void main(){
  float age = uFx - a0.w, life = a1.w, k = age / life;
  if (age < 0. || k >= 1.) { gl_Position = vec4(3., 3., 3., 1.); return; }
  float mode = a5.x, seed = a5.z, g = a2.z, dr = a2.w; int gm = int(a6.w + .5);
  float ex = exp(-dr * age), e = dr > .001 ? (1. - ex) / dr : age;
  vec3 p = a0.xyz + a1.xyz * e, v = a1.xyz * ex; 
  if (gm == 2) { // ballistic with real bounces on the terrain (no vertical drag)
    float g0 = groundY(p.xz) + a2.x * .5, h = max(a0.y - g0, 0.), vy = a1.y, disc = sqrt(max(vy * vy + 2. * g * h, 0.)), t1 = (vy + disc) / max(g, .01), tt = age;
    if (tt < t1) { p.y = a0.y + vy * tt - .5 * g * tt * tt; v.y = vy - g * tt; }
    else { tt -= t1; float u = disc * .42; p.y = g0; v.y = 0.; for (int i = 0; i < 3; i++) { float T = 2. * u / g; if (tt < T) { p.y = g0 + u * tt - .5 * g * tt * tt; v.y = u - g * tt; break; } tt -= T; u *= .38; } }
  } else { float dy = dr > .001 ? g / dr * (age - e) : .5 * g * age * age; p.y -= dy; v.y -= g * e; }
  vec3 r3 = h31(seed * 91.7 + 1.3);
  float drift = a6.x * (age - e * .5);
  p.xz += uWind.xy * uWind.z * drift * (1. + uWind.w * .5 * sin(uTime * .9 + p.x * .11 + p.z * .07));
  float tb = a6.y * min(age * 1.5, 1.); vec3 ph = r3 * TAU;
  p += tb * vec3(sin(age * (1.3 + r3.x) + ph.x) + .5 * sin(age * 3.1 + ph.y), .4 * sin(age * (1.7 + r3.y) + ph.z), cos(age * (1.1 + r3.z) + ph.y) + .5 * sin(age * 2.7 + ph.x)) - tb * vec3(sin(ph.x) + .5 * sin(ph.y), .4 * sin(ph.z), cos(ph.y) + .5 * sin(ph.x));
  float size = mix(a2.x, a2.y, mode < .5 ? 1. - pow(1. - k, 2.6) : k), land = 0.; vec3 gn = vec3(0., 1., 0.);
  if (gm == 1) { float gy = groundY(p.xz) + size * .32; float under = gy - p.y; if (under > -size) p.y = mix(p.y, gy, smoothstep(-size * .6, size * .2, under)); p.y = max(p.y, gy); }
  if (gm == 3) { float gy = ground3(p.xz).g + .035; land = 1. - smoothstep(0., .45, p.y - gy); p.y = max(p.y, gy); if (land > 0.) gn = groundN(p.xz); }
  vec2 c = position.xy; vUv = c; vQ = vec4(k, mode, seed, 1.);
  float fr = a5.y; vec4 vp;
  vC = a3; vC2 = a4;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), F = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  if (mode > .5) vFr = vec2(mod(fr, ${FLAKE_COLS}.), floor(fr / ${FLAKE_COLS}. + .001)); else vFr = vec2(mod(fr, ${SMOKE_COLS}.), floor(fr / ${SMOKE_COLS}. + .001));
  if (mode > 1.5 && mode < 2.5) { // spark: a smear between where it was and where it is
    vec4 h = viewMatrix * vec4(p, 1.), t = viewMatrix * vec4(p - v * min(a6.z, age), 1.);
    float px = -2. * h.z / (projectionMatrix[1][1] * uResolution.y), w = size * (1. - k * .6), w2 = max(w, px * 1.1);
    vec2 d = h.xy - t.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0., 1.); vQ.w = w / w2;
    vp = c.y > 0. ? h : t; vp.xy += d * c.y * w2 + vec2(-d.y, d.x) * c.x * w2;
  } else if (mode > .5 && mode < 1.5) { // cut-out card tumbling in 3D, lies down flat when it lands
    float s = size * smoothstep(0., .06, k) * (1. - smoothstep(.82, 1., k)), yaw = seed * TAU * 7.;
    vec3 ax = normalize(r3 - .5 + 1e-3); float an = seed * 40. + a5.w * age;
    vec3 r = axisRot(vec3(1., 0., 0.), ax, an), u = axisRot(vec3(0., 0., 1.), ax, an);
    if (land > 0.) { vec3 fr2 = normalize(cross(gn, vec3(cos(yaw), 0., sin(yaw)))), fu = cross(fr2, gn); r = normalize(mix(r, fr2, land)); u = normalize(mix(u, fu, land)); }
    vec3 n = normalize(cross(u, r)); vec3 wp = p + (r * c.x * a6.z + u * c.y) * s; vp = viewMatrix * vec4(wp, 1.);
    // light arrives on whichever side faces it; the far side glows through a little
    float nl = dot(n, uSunDir), fc = dot(n, F) > 0. ? 1. : -1.; vL = n * fc; vUp = vec3(max(nl * fc, 0.) + .45 * max(-nl * fc, 0.), n.y * fc, 0.);
    vec3 hv = normalize(uSunDir + F); vUp.z = pow(abs(dot(n, hv)), 60.) + .35 * pow(abs(dot(n, normalize(vec3(.3, .8, .5)))), 24.);
  } else { // billboards
    float rs = mode > 3.5 && mode < 4.5 ? 0. : seed * TAU * (mode < .5 ? 1. : a5.w == 0. ? 0. : 1.) + a5.w * age, cs = cos(rs), sn = sin(rs);
    vec3 r = R * cs + Up * sn, u = Up * cs - R * sn; float s = size;
    if (mode > 4.5) s *= smoothstep(0., .08, k) * (1. - smoothstep(.8, 1., k));
    vec3 wp = p + (r * c.x * (mode > 3.5 ? a6.z : 1.) + u * c.y) * s;
    if (mode > 3.5 && mode < 4.5) wp = p + (R * c.x * a6.z + vec3(0., 1., 0.) * (c.y + .75)) * s;
    vp = viewMatrix * vec4(wp, 1.);
    vL = vec3(dot(uSunDir, r), dot(uSunDir, u), dot(uSunDir, F)); vUp = vec3(r.y, u.y, F.y);
    if (mode < .5) { vQ.w = a6.z; vec3 fd; vFc = flashAt(p, fd); vF = vec3(dot(fd, r), dot(fd, u), dot(fd, F)); }
  }
  if (mode > .5 && mode < 1.5 || mode > 4.5) { vec3 fd; vFc = flashAt(p, fd); vF = fd; }
  vSun = uSunColor * (mode < 1.5 || mode > 4.5 ? sunVis(p + vec3(0., .15, 0.)) : 1.) / PI;
  gl_Position = projectionMatrix * vp;
}`;
const FRAG = /* glsl */`
varying vec2 vUv, vFr; varying vec4 vC; varying vec4 vC2; varying vec3 vL, vUp, vF, vFc, vSun; varying vec4 vQ;
uniform sampler2D tSmokeA, tSmokeB, tFlake;
${FX_PARS}${FX_FRAG}
float six(vec4 A, vec4 B, vec3 d){ vec3 w = d * d; return w.x * (d.x > 0. ? A.r : A.g) + w.y * (d.y > 0. ? A.b : A.a) + w.z * (d.z > 0. ? B.r : B.g); }
void main(){
  float k = vQ.x, mode = vQ.y, seed = vQ.z; vec3 c; float a;
  if (mode < .5) {
    vec2 uv = (vFr + clamp(vUv * .5 + .5, .02, .98)) / vec2(${SMOKE_COLS}., ${SMOKE_ROWS}.);
    vec4 A = texture(tSmokeA, uv), B = texture(tSmokeB, uv);
    float n = texture(tFxN, vUv * .19 + seed * 7. + vec2(0., -k * .12)).g, fib = texture(tFxN, vUv * .62 + seed * 3.).r;
    float pw = 1. - vQ.w, grain = texture(tFxN, vUv * 1.7 + seed * 5.).a; // pw: 0 cotton wool, 1 dry powder
    float e = k * k * (.8 - .25 * pw) + .02, d = B.a * (.5 + .55 * n + .34 * fib); a = smoothstep(e, e + .72 - .3 * k + .55 * pw, d * mix(1., .72 + .56 * grain, pw)); a *= vC.a * smoothstep(0., .05, k) * (1. - smoothstep(.62, 1., k));
    if (a < .004) discard;
    vec3 L = normalize(vL); float s = six(A, B, L); s *= mix(.42, 1.12, B.b) * mix(1., .82 + .36 * fib, .8); s = mix(s, .34 + .34 * s + .16 * grain, pw * .8); s *= 1. + 2.2 * pow(max(-L.z, 0.), 3.) * (1. - B.a);
    vec3 U = normalize(vUp + 1e-4); float au = six(A, B, U), ad = six(A, B, -U);
    vec3 alb = mix(vC2.rgb, vC.rgb, smoothstep(.05, .7, s)), amb = (uSkyMid * .34 + uSkyTop * .5 * au + uSkyLow * .22 * ad) * mix(.55, 1.05, B.b); amb = mix(vec3(dot(amb, vec3(.3, .5, .2))), amb, .48);
    float fl = length(vF); vec3 fc = vFc * (fl > .01 ? six(A, B, vF / fl) : .5) * .55;
    c = alb * (vSun * s * 1.7 + amb * .8 + fc);
    if (vC2.a > 0.) { float hot = smoothstep(.55, 0., k) * smoothstep(.3, .95, n * mix(1.5, .75, B.b) * B.a * 1.25); c += vec3(3.2, .85, .14) * vC2.a * hot; } // still burning inside
    a *= softFade(.7); gl_FragColor = vec4(c * a, a); return;
  }
  if (mode < 1.5 || mode > 4.5) {
    vec2 q = vec2(vUv.x, -vUv.y) * .5 + .5; vec4 t = texture(tFlake, (vFr + clamp(q, .01, .99)) / vec2(${FLAKE_COLS}., ${FLAKE_ROWS}.));
    a = t.a; if (a < .02) discard; vec3 m = t.rgb / a; vec3 alb = mix(vC.rgb, vC2.rgb, m.g) * m.r;
    if (vC2.a > 0.) { c = alb * vC2.a; a *= vC.a; float add = mode > 4.5 ? 1. : 0.; a *= softFade(.25); gl_FragColor = vec4(c * a, a * (1. - add)); return; }
    if (mode < 1.5) c = alb * (vSun * vUp.x * 1.15 + (uSkyMid * .55 + uSkyTop * .4 * max(vUp.y, 0.) + uSkyLow * .25) * .8 + vFc * .3) + alb * m.b * vUp.z * (vSun * 9. + uSkyMid * 2.2 + vFc);
    else c = alb * (vSun * (.7 + .4 * m.b) + uSkyMid * .9 + vFc * .3) + m.b * m.r * m.r * vSun * .5;
    a *= vC.a; gl_FragColor = vec4(c * a, a); return;
  }
  if (mode < 2.5) { // spark
    float y = vUv.y * .5 + .5, x = abs(vUv.x), taper = mix(.18, 1., smoothstep(0., .92, y)); float w = x / taper; if (w > 1.) discard;
    float b = (1. - w * w) * smoothstep(0., .25, y) * (.35 + .65 * y) * (1. - smoothstep(.92, 1., y)) ; float cool = k * k;
    c = mix(vC.rgb, vC2.rgb, clamp(k * 1.4 - .1, 0., 1.)) * vC2.a; c += vC2.a * .8 * vC.rgb * smoothstep(.55, 0., w) * (1. - k);
    float tw = .72 + .28 * sin(uFx * 60. + seed * 90.); gl_FragColor = vec4(c * b * (1. - cool) * tw * vC.a * vQ.w, 0.); return;
  }
  if (mode < 3.5) { float r2 = dot(vUv, vUv); if (r2 > 1.) discard; float f = 1. - r2; f = f * f * f * .6 + .4 * pow(f, 9.); c = mix(vC.rgb, vC2.rgb, k) * vC2.a; gl_FragColor = vec4(c * f * (1. - k) * (1. - k) * vC.a * softFade(.6), 0.); return; }
  { // flame tongue: a teardrop torn by upward-scrolling noise. Coloured by its own heat, so it keeps a drawn shape instead of blooming to white
    vec2 p = vUv; float y = p.y * .5 + .5; float n1 = texture(tFxN, vec2(p.x * .12 + seed * 3.7, y * .17 - uFx * .36 - seed)).r, n2 = texture(tFxN, vec2(p.x * .26 - seed * 5.1, y * .3 - uFx * .7)).g;
    p.x += (n1 - .5) * 1.5 * y + sin(uFx * 5. + seed * 40.) * .12 * y; float yb = (y - .2) / .2; float w = y < .2 ? .74 * sqrt(max(0., 1. - yb * yb)) : .74 * pow(max(0., 1. - (y - .2) / .8), .85) * (1. + .16 * sin(y * 7. + seed * 30. - uFx * 9.));
    float d = 1. - abs(p.x) / max(w, .001); d = d * (1. - y * .25) - (n2 - .36) * (.25 + 1.25 * y) - k * k * 1.15; float body = smoothstep(.0, .2, d) * smoothstep(0., .1, k); if (body < .01) discard;
    float heat = clamp(d * 1.05 - y * .28 + .12 - k * .3, 0., 1.); vec3 lo = vC2.rgb, hi = vC.rgb;
    c = mix(lo * .55, lo * 1.6, smoothstep(0., .25, heat)); c = mix(c, hi * 2.4, smoothstep(.2, .55, heat)); c = mix(c, vec3(1., .86, .52) * 3.8, smoothstep(.55, .95, heat));
    a = body * vC.a * softFade(.22); gl_FragColor = vec4(c * vC2.a * a, a * .62); return; }
}`;

export class Sprites {
  readonly mesh: THREE.Mesh;
  private buf: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry;
  private nA: number; private nB: number; private hA = 0; private hB = 0;
  /** dirty span per ring, in instances */
  private dA0 = 0; private dB0 = 0;
  /** density multiplier from quality */
  k: number;
  constructor(scene: THREE.Scene, density: number) {
    this.k = density; this.nA = Math.round(5000 * Math.max(0.5, density)); this.nB = Math.round(2600 * Math.max(0.5, density)); const n = this.nA + this.nB;
    this.buf = new Float32Array(n * STRIDE); for (let i = 0; i < n; i++) this.buf[i * STRIDE + 3] = 1e9;
    this.geo = new THREE.InstancedBufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, STRIDE, 1); this.ib.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 7; i++) this.geo.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4));
    this.geo.instanceCount = n;
    const mat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, name: 'fx-sprites' });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; this.mesh.layers.set(LAYER.FX); scene.add(this.mesh);
  }
  /** `size`, `life` scale the recipe; colours override it. `delay` seconds. */
  emit(d: SpriteDef, x: number, y: number, z: number, vx: number, vy: number, vz: number, size = 1, c1?: THREE.Color | null, c2?: THREE.Color | null, delay = 0, life = 1): void {
    const light = d.mode === M.SPARK || d.mode === M.GLOW; let i: number;
    if (light) { i = this.nA + this.hB++; if (this.hB >= this.nB) { this.range(this.nA + this.dB0, this.nA + this.nB); this.hB = this.dB0 = 0; } }
    else { i = this.hA++; if (this.hA >= this.nA) { this.range(this.dA0, this.nA); this.hA = this.dA0 = 0; } }
    const b = this.buf, o = i * STRIDE, s = rnd(d.size[0], d.size[1]) * size, c = c1 ?? col(d.color ?? '#ffffff'), e = c2 ?? (d.color2 ? col(d.color2) : c);
    b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = FX.uFx.value + delay;
    b[o + 4] = vx; b[o + 5] = vy; b[o + 6] = vz; b[o + 7] = rnd(d.life[0], d.life[1]) * life;
    b[o + 8] = s; b[o + 9] = s * (d.grow ?? 1); b[o + 10] = d.gravity ?? 0; b[o + 11] = d.drag ?? 0;
    b[o + 12] = c.r; b[o + 13] = c.g; b[o + 14] = c.b; b[o + 15] = d.opacity ?? 1;
    b[o + 16] = e.r; b[o + 17] = e.g; b[o + 18] = e.b; b[o + 19] = d.glow ?? 0;
    const f = d.frames; b[o + 20] = d.mode; b[o + 21] = f ? f[(Math.random() * f.length) | 0] : (Math.random() * 4) | 0; b[o + 22] = Math.random(); b[o + 23] = (d.spin ?? 0) * (Math.random() < 0.5 ? -1 : 1) * rnd(0.6, 1.3);
    b[o + 24] = d.wind ?? 0; b[o + 25] = d.turb ?? 0; b[o + 26] = d.stretch ?? (d.mode === M.SPARK ? 0.05 : 1); b[o + 27] = d.ground ?? 0;
  }
  /** how many particles to spawn for a nominal count at this quality (stochastic rounding) */
  count(n: number): number { const v = n * this.k, f = Math.floor(v); return f + (Math.random() < v - f ? 1 : 0); }
  private range(a: number, b: number): void { if (b > a) { this.ib.addUpdateRange(a * STRIDE, (b - a) * STRIDE); this.ib.needsUpdate = true; } }
  /** upload what was spawned since the last call */
  flush(): void { this.range(this.dA0, this.hA); this.range(this.nA + this.dB0, this.nA + this.hB); this.dA0 = this.hA; this.dB0 = this.hB; }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
