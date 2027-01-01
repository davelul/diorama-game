/**
 * Everything drawn as ONE flat shape in the air: the sweep of a blade, the cone of a musket, golden waves, the streak behind whatever flies, the whirl of a top, beams of a chest.
 * Instanced quads, one draw call. Lying ones are horizontal (the camera looks down, so a sweep covers exactly what it hits), standing ones turn to the viewer round the vertical, facing ones altogether.
 */
import * as THREE from 'three';
import { GUARD, uGuard } from './guard';
import { LAYER } from '@/render/shared';
import { FX_FRAG, FX_PARS, PREMUL, fxUniforms } from '@/view/fx/common';

export const FK = {
  /** p = half opening, side it starts from ±1, thickness 0..1, smear lines */ SWEEP: 0, /** flying crescent; p0 = tails */ CRESCENT: 1, /** blast; p = half opening, spikes */ CONE: 2, /** tapered, head at +y; p0 = how white the heart is */ STREAK: 3, /** p = arms, speed, thickness, width of an ink edge */ WHIRL: 4,
  /** standing light, p0 = width at the top / foot, p1 = rays in it */ COLUMN: 5, /** ring in the air; p0 = thickness, p1 = dashes (0 = whole) */ RING: 6, /** rays from the middle, p = n, inner radius, turn */ FAN: 7, /** crescent of closing blades */ SNIP: 8, /** round shot of the others: dark heart, hot rim, tail */ FOE: 9, /** a bubble with a window */ BUBBLE: 10, /** burst of a level: ring, spikes, second ring */ NOVA: 11, /** arrow over the ground (rush) */ CHEVRON: 12, /** a slash through the air, p0 = bend */ SLASH: 13,
} as const;
/** how it stands */
export const FO = { LYING: 0, STANDING: 1, FACING: 2, /** facing the viewer, and part of the figure: never thinned out over it */ OWN: 3 } as const;

const VERT = /* glsl */`
attribute vec4 f0, f1, f2, f3, f4; varying vec2 vUv; flat varying vec4 vA, vC, vC2, vP; flat varying vec2 vS; ${FX_PARS}
void main(){ float o = floor(fract(f0.w) * 4. + .01), s = sin(f1.x), c = cos(f1.x); vec2 q = position.xy * f1.yz; vec3 w = f0.xyz;
  if (o < .5) w += vec3(q.x * c + q.y * s, 0., -q.x * s + q.y * c);
  else if (o < 1.5) w += normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])) * (q.x * c + (q.y + f1.z) * s) + vec3(0., 1., 0.) * ((q.y + f1.z) * c - q.x * s);
  else { vec2 t = vec2(q.x * c + q.y * s, -q.x * s + q.y * c); w += vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * t.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * t.y; }
  vUv = position.xy; vA = vec4(floor(f0.w + .01), f1.w, f3.w, step(2.5, o)); vC = f2; vC2 = f3; vP = f4; vS = f1.yz; vec4 vp = viewMatrix * vec4(w, 1.); if (o > .5) vp.z += .4; gl_Position = projectionMatrix * vp; }`;
const FRAG = /* glsl */`
varying vec2 vUv; flat varying vec4 vA, vC, vC2, vP; flat varying vec2 vS; uniform float uCalm; ${FX_PARS}${FX_FRAG}${GUARD}
vec4 paint(vec3 c, float a){ return vec4(c * a, a); }
vec4 over(vec4 a, vec4 b){ return b + a * (1. - b.a); }
void main(){
  vec2 p = vUv; float k = vA.y, seed = vA.z, r = length(p); int kd = int(vA.x + .5); vec3 C1 = vC.rgb, C2 = vC2.rgb; vec4 o = vec4(0.);
  if (kd == ${FK.SWEEP}) { // the edge runs ahead, a body of three tones follows, thin lines trail inside
    float A = vP.x, sd = vP.y, an = atan(p.x, p.y) * sd, u = (an + A) / (2. * A), hd = 1. - pow(1. - min(k * 2.6 + .12, 1.), 2.), tl = pow(smoothstep(.16, 1., k), .8), v = (u - tl) / max(hd - tl, .001); if (v < 0. || v > 1. || r > 1.) discard;
    float fw = fwidth(r) * 1.1, pr = pow(max(sin(PI * pow(v, 2.2)), 0.), .75), th = vP.z * pr, x = .985 - r, a = clamp(min(x, th - x) / fw + .5, 0., 1.), lw = max(.022, fw * 1.5), body = clamp((min(x, th - x) - lw) / fw + .5, 0., 1.) /* the rest is ink: it has to read on snow as well */, core = clamp((th * .22 - abs(x - th * .16)) / fw + .5, 0., 1.), mid = clamp((th * .55 - x) / fw + .5, 0., 1.), bristle = h11(floor(x * 46.) + seed * 31.); a *= step(bristle * .42, v + .10 * (1. - k));
    o = paint(celGlow(mix(vec3(.020, .016, .085), mix(mix(C2, C1, mid), vec3(1., .97, .86), core * .9), body)), a);
    float ln_ = fract(x * vP.w), id = floor(x * vP.w), h = h11(id + seed * 13.), l = step(h * .75 + .1, v) * step(v, .98 - h * .10) * step(.35, h) * clamp((.13 * (1. - k) - abs(ln_ - .5)) / (fwidth(x * vP.w)) + .5, 0., 1.) * step(x, .62) * step(th, x); o = over(paint(celGlow(C1), l * .8), o); }
  else if (kd == ${FK.CRESCENT}) { float a1 = length(p - vec2(0., -.18)) - .98, a2 = .92 - length(p - vec2(0., -.62)), d = max(a1, a2) * -1., fw = fwidth(d) * 1.1; float a = clamp(d / fw + .5, 0., 1.), body = clamp((d - .06) / fw + .5, 0., 1.);
    o = paint(celGlow(mix(C2, C1, body)), a); o = over(o, paint(celGlow(vec3(1.)), a * clamp((.075 + a1) / fw + .5, 0., 1.) * step(abs(p.x), .72))); float u = (p.x * .5 + .5) * 9., id = floor(u), h = h11(id + seed * 31.), l = step(p.y, .30) * step(-.95 + .9 * h, p.y) * clamp((.13 * (p.y + .95) - abs(fract(u) - .5)) / fwidth(u) + .5, 0., 1.) * step(abs(p.x), .8) * step(d, 0.); o = over(paint(celGlow(C2), l * .7 * vP.x), o); }
  else if (kd == ${FK.CONE}) { // spikes of unequal length that open, then hollow out from the muzzle
    float A = vP.x, N = vP.y, an = atan(p.x, p.y); r = (r - vP.z) / (1. - vP.z); if (r < 0.) discard; float whole = step(3.1, A); if (abs(an) > A) discard; float u = (an / A * .5 + .5) * N, id = floor(u), f = abs(fract(u) - .5) * 2., h = h11(id + seed * 57.), gr = 1. - pow(1. - min(1., .30 + k * 2.4), 2.), side = mix(1. - .28 * pow(abs(an) / A, 2.), 1., whole), tip = gr * side * mix(.66, .99, h), base = tip * .66, lim = mix(tip, base, pow(f, .8)), fw = fwidth(r) * 1.2, hol = smoothstep(.22, .95, k) * 1.05;
    float d = lim - r, a = clamp(d / fw + .5, 0., 1.) * clamp((r - hol * lim) / fw + .5, 0., 1.) * clamp(lim * (1. - hol) / fw - .6, 0., 1.) /* no dotted threads at the very end */, mid = clamp((lim * .80 - r) / fw + .5, 0., 1.), hot = clamp((lim * .52 - r) / fw + .5, 0., 1.) * (1. - .4 * uCalm); o = paint(celGlow(mix(mix(C2, C1, mid), vec3(1., .985, .92), hot)), a * mix(.92, .7, uCalm));
    float us = (an / A * .5 + .5) * (N + 4.), hs = h11(floor(us) + seed * 7.), y0 = min(.96, k * 1.7 + hs * .1), sh = step(y0 - .20, r) * step(r, y0) * clamp((.16 * (1. - (y0 - r) / .20) - abs(fract(us) - .5)) / fwidth(us) + .5, 0., 1.) * step(k, .75); o = over(o, paint(celGlow(vec3(1., .96, .82)), sh * .95)); }
  else if (kd == ${FK.STREAK}) { float y = p.y * .5 + .5, hd = .10, w = y > 1. - hd ? sqrt(max(0., 1. - pow((y - 1. + hd) / hd, 2.))) : pow(y / (1. - hd), 1.25), fw = fwidth(p.x), d = w - abs(p.x), a = clamp(d / fw + .5, 0., 1.), core = clamp((w * .42 - abs(p.x)) / fw + .5, 0., 1.) * step(.35, y); o = paint(celGlow(mix(mix(C2, C1, smoothstep(.1, .5, y)), vec3(1.), core * vP.x)), a * min(1., y * 2.6)); }
  else if (kd == ${FK.WHIRL}) { float an = atan(p.y, p.x), a = 0., b = 0., fw = fwidth(r); for (int i = 0; i < 2; i++) { float f = float(i), u = an / TAU * vP.x + vP.y * uFx + r * (1.1 + f) + f * .5 + seed, v = fract(u), w = vP.z * sqrt(v) * (1. - v) * 2.6, q = w - abs(r - .90 + .30 * f); a = max(a, clamp((q + vP.w * step(.004, w)) / fw + .5, 0., 1.)); b = max(b, clamp(q / fw + .5, 0., 1.)); } o = paint(celGlow(mix(vec3(.020, .016, .085), mix(C2, C1, step(.7, r)), min(1., b / max(a, .001)))), a); }
  else if (kd == ${FK.COLUMN}) { float y = p.y * .5 + .5, w = mix(1., vP.x, y) , fw = fwidth(p.x), x = abs(p.x), born = 1. - pow(1. - min(k * 1., 1.), 3.), top = 1. - y / max(born, .01); if (top < 0.) discard; float a = clamp((w * .96 - x) / fw + .5, 0., 1.) * .20, a2 = clamp((w * .62 - x) / fw + .5, 0., 1.) * .24, a3 = clamp((w * .26 - x) / fw + .5, 0., 1.) * .42, u = y * 5. - uFx * 1.4 + x * .6, tk = step(.86, fract(u)) * clamp((w * .62 - x) / fw + .5, 0., 1.) * .3 * vP.y, out_ = step(h11(floor(p.x * 7. + 9.) + seed) * .35, top) ; o = paint(celGlow(C2), a); o = over(o, paint(celGlow(C1), a2 + tk)); o = over(o, paint(celGlow(vec3(1., .99, .93)), a3)); o *= min(1., top * 1.6) * out_; }
  else if (kd == ${FK.RING}) { float fw = fwidth(r), an = atan(p.y, p.x) / TAU + .5, n = vP.y, on = n > .5 ? step(fract(an * n + uFx * vP.z), .62) : 1., x = .97 - r, a = clamp(min(x, vP.x - x) / fw + .5, 0., 1.) * on, lead = clamp((vP.x * .4 - x) / fw + .5, 0., 1.); o = paint(celGlow(mix(C2, C1, lead)), a); }
  else if (kd == ${FK.FAN}) { float an = atan(p.y, p.x) / TAU + .5, N = vP.x, u = an * N + uFx * vP.z, id = floor(u), h = h11(mod(id, N) + seed * 11.), f = abs(fract(u) - .5), fw = N * fwidth(p.x) / TAU / max(r, .05), w = mix(.10, .30, h), tip = mix(.62, 1., h11(mod(id, N) * 3.1 + seed)); float a = clamp((w * (1. - smoothstep(.35, 1., r / tip) * .9) - f) / fw + .5, 0., 1.) * step(vP.y, r) * step(r, tip) * (1. - r * r * .7); o = paint(celGlow(mix(C2, C1, step(.5, h))), a); }
  else if (kd == ${FK.SNIP}) { float an = atan(p.x, p.y) / PI, fw = fwidth(r), th = .30 * pow(1. - abs(an), 1.4), x = .97 - r, a = clamp(min(x, th - x) / fw + .5, 0., 1.); o = paint(celGlow(mix(C2, vec3(1.), clamp((th * .35 - x) / fw + .5, 0., 1.))), a * .9); }
  else if (kd == ${FK.FOE}) { // the same for all their shots: dark heart, hot rim, short tail (+y = the way it flies)
    vec2 h = vec2(p.x * vS.x, p.y * vS.y - (vS.y - vS.x)) / vS.x; float y = h.y, rr = length(h), tail = y < 0. ? (1. + y / (2. * vS.y / vS.x - 1.)) : 1., d = y < 0. ? max(tail, 0.) * (.86 + .10 * sin(y * 5. + uFx * 22.)) - abs(h.x) : .92 - rr, fw = fwidth(h.x) * 1.1; d = max(d, .92 - rr); float a = clamp(d / fw + .5, 0., 1.), in_ = clamp((d - .30) / fw + .5, 0., 1.), heart = clamp((.56 - rr) / fw + .5, 0., 1.), key = clamp((d + .10) / fw + .5, 0., 1.);
    o = paint(vec3(.05, .008, .012) * uInvExp, key * .95); o = over(o, paint(celGlow(mix(C1, vec3(1., .80, .42), in_)), a)); o = over(o, paint(celGlow(C2), heart));  }
  else if (kd == ${FK.BUBBLE}) { float fw = fwidth(r), x = .97 - r, rim = clamp(min(x, .055 - x) / fw + .5, 0., 1.), in_ = clamp(x / fw + .5, 0., 1.), an = atan(p.y, p.x), win = clamp(min(x - .12, .20 - x) / fw + .5, 0., 1.) * step(abs(an - 2.2), .42) , win2 = clamp(min(x - .12, .20 - x) / fw + .5, 0., 1.) * step(abs(an + .9), .22); o = paint(celGlow(C2), in_ * .10); o = over(o, paint(celGlow(C1), rim * .95)); o = over(o, paint(celGlow(vec3(1.)), max(win, win2) * .85)); }
  else if (kd == ${FK.NOVA}) { float e = 1. - pow(1. - k, 2.6), fw = fwidth(r) * 1.1, an = atan(p.y, p.x) / TAU + .5, x = e * .98 - r, th = .16 * pow(1. - k, 1.4) + .006, a = clamp(min(x, th - x) / fw + .5, 0., 1.), lead = clamp((th * .3 - x) / fw + .5, 0., 1.), N = 34., u = an * N, h = h11(floor(u) + seed * 9.), sp = step(r, e * .98) * step(e * (.98 - .45 * h * (1. - k)), r) * clamp((.30 * (1. - k) - abs(fract(u) - .5)) / (N * fwidth(p.x) / TAU / max(r, .05)) + .5, 0., 1.), e2 = 1. - pow(1. - max(k - .10, 0.) / .9, 2.6), x2 = e2 * .74 - r, a2 = clamp(min(x2, th * .4 - x2) / fw + .5, 0., 1.) * step(.1, k); o = paint(celGlow(C2), max(a, max(sp * .8, a2))); o = over(o, paint(celGlow(C1), max(lead * a, 0.))); o *= 1. - smoothstep(.75, 1., k); }
  else if (kd == ${FK.CHEVRON}) { float d = min(.30 - abs(p.y + abs(p.x) * .75 - .30), .94 - abs(p.x)), fw = fwidth(d) * 1.1, a = clamp(d / fw + .5, 0., 1.), in_ = clamp((d - .07) / fw + .5, 0., 1.); o = paint(vec3(.05, .008, .012) * uInvExp, a * .8); o = over(o, paint(celGlow(C1), in_)); }
  else { float bend = p.x + vP.x * (1. - p.y * p.y), w = pow(1. - p.y * p.y, .8) * (1. - k * .6), fw = fwidth(p.x) * 1.1, tl = smoothstep(.2, 1., k) * 2. - 1., hd = min(1., k * 4.) * 2. - 1.; w *= clamp((hd + .03 - p.y) / .3, 0., 1.) * smoothstep(tl - .02, tl + .55, p.y) /* both ends run out to a point, also while it grows and goes */; float a = clamp((w * .85 - abs(bend)) / fw + .5, 0., 1.) * step(p.y, hd) * step(tl, p.y), core = clamp((w * .34 - abs(bend)) / fw + .5, 0., 1.); o = paint(celGlow(mix(mix(C2, C1, clamp((w * .6 - abs(bend)) / fw + .5, 0., 1.)), vec3(1.), core)), a); }
  o *= vC.a * mix(guard(), 1., vA.w); if (o.a < .006) discard; gl_FragColor = o;
}`;

const ST = 20;
export class Flats {
  readonly mesh: THREE.Mesh; private buf: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry; private n = 0;
  constructor(scene: THREE.Scene, private cap: number, order: number, calm: THREE.IUniform, name: string) {
    this.buf = new Float32Array(cap * ST); this.geo = new THREE.InstancedBufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 5; i++) this.geo.setAttribute('f' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms({ uCalm: calm, uGuard }), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, name: 'swarm-flats' }));
    this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  /** for this frame only. (sx, sy) half size across and along `rot`; what stands leans by `rot` to the right of the picture */
  push(kind: number, how: number, x: number, y: number, z: number, rot: number, sx: number, sy: number, c1: THREE.Color, c2: THREE.Color, alpha: number, k = 0, seed = 0, p0 = 0, p1 = 0, p2 = 0, p3 = 0): void {
    if (this.n >= this.cap || alpha <= 0.004) return; const b = this.buf, o = this.n++ * ST; b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = kind + how * 0.25; b[o + 4] = rot; b[o + 5] = sx; b[o + 6] = sy; b[o + 7] = k; b[o + 8] = c1.r; b[o + 9] = c1.g; b[o + 10] = c1.b; b[o + 11] = alpha; b[o + 12] = c2.r; b[o + 13] = c2.g; b[o + 14] = c2.b; b[o + 15] = seed; b[o + 16] = p0; b[o + 17] = p1; b[o + 18] = p2; b[o + 19] = p3;
  }
  get count(): number { return this.n; }
  flush(): void { const n = this.n; this.n = 0; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; } }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
