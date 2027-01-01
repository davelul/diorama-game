/**
 * Everything at the forge that shines: star glass, molten starlight, windows, runes, the bridge of light, the mirror basin, the white fire. One mesh, one shader, one draw call; what moves by itself (the trough, the spill) wears the same material.
 *   const s = new Shine();   s.add(geo, matrix, '#ffd27a', 'pane', { k: 1 });   group.add(s.mesh(look));
 * k: strength, or for runes which wonder they belong to (0, 1; −1 = always awake). ph: where in the pattern, for runes the place on the dial 0..1. v: 0..1 from the foot to the tip (measured if left out).
 */
import * as THREE from 'three';
import type { Geo, V3 } from '@/kit';
import type { Engine } from '@/render/engine';
import { CEL_GLSL, CEL_UNIFORMS, EXPOSURE } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { U } from '@/render/shared';

export const KINDS = ['glass', 'molten', 'pane', 'rune', 'bridge', 'pool', 'spill', 'coal', 'flame', 'spark'] as const;
export type Kind = (typeof KINDS)[number];
export interface ShineOpts { k?: number; ph?: number; /** per vertex, in the geometry's own space: [ph, v] */ at?: (x: number, y: number, z: number) => [number, number] }
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix3(), _c = new THREE.Color();

export class Shine {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private s: number[] = []; private i: number[] = [];
  get tris(): number { return this.i.length / 3; }
  add(g: Geo, m: THREE.Matrix4 | V3 | null, color: string, kind: Kind, o: ShineOpts = {}): this {
    const M = m instanceof THREE.Matrix4 ? m : m ? new THREE.Matrix4().setPosition(...m) : new THREE.Matrix4(), k0 = this.p.length / 3, P = g.p, N = g.n; _m.getNormalMatrix(M); _c.set(color); let lo = 1e9, hi = -1e9; if (!o.at) for (let k = 1; k < P.length; k += 3) { lo = Math.min(lo, P[k]); hi = Math.max(hi, P[k]); }
    for (let k = 0; k < P.length; k += 3) { const q = o.at ? o.at(P[k], P[k + 1], P[k + 2]) : [o.ph ?? 0, (P[k + 1] - lo) / Math.max(1e-4, hi - lo)]; _v.set(P[k], P[k + 1], P[k + 2]).applyMatrix4(M); _n.set(N[k], N[k + 1], N[k + 2]).applyMatrix3(_m).normalize(); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(_c.r, _c.g, _c.b); this.s.push(KINDS.indexOf(kind), q[0], o.k ?? 1, q[1]); }
    for (const t of g.i) this.i.push(t + k0); return this;
  }
  /** lines of a sign drawn flat: `to` puts the sign's plane (x, y) into the world */
  stroke(lines: [number, number][][], size: number, w: number, to: (x: number, y: number) => V3, up: V3, color: string, kind: Kind, o: { k?: number; ph?: number } = {}): this {
    _c.set(color); const K = KINDS.indexOf(kind); for (const l of lines) for (let j = 0; j + 1 < l.length; j++) { let [ax, ay] = l[j], [bx, by] = l[j + 1]; ax *= size; ay *= size; bx *= size; by *= size; const dx = bx - ax, dy = by - ay, q = Math.hypot(dx, dy) || 1, ex = (dx / q) * w * 0.4, ey = (dy / q) * w * 0.4, nx = (-dy / q) * w * 0.5, ny = (dx / q) * w * 0.5, k0 = this.p.length / 3;
      for (const [x, y] of [[ax - ex + nx, ay - ey + ny], [ax - ex - nx, ay - ey - ny], [bx + ex - nx, by + ey - ny], [bx + ex + nx, by + ey + ny]]) { const v = to(x, y); this.p.push(...v); this.n.push(...up); this.c.push(_c.r, _c.g, _c.b); this.s.push(K, o.ph ?? 0, o.k ?? 1, 0.5); } this.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); } return this;
  }
  mesh(look: Look, name = 'shine'): THREE.Mesh { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 4)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, look.material); m.name = name; m.castShadow = false; return m; }
}

const VERT = /* glsl */`
attribute vec4 aS; attribute vec3 color; uniform float uTime; varying vec3 vW, vN, vC; varying vec4 vS;
void main(){ vec3 p = position; vS = aS; vC = color;
  if (aS.x > 7.5 && aS.x < 8.5) { float h = aS.w, t = uTime * 2.6 + aS.y * 9.0; p.x += 0.16 * h * h * sin(t + h * 4.0) ; p.z += 0.12 * h * h * cos(t * 0.8 + h * 3.0); p.y += 0.16 * h * sin(t * 1.3 + aS.y * 3.0); }
  if (aS.x > 8.5) p.y += 0.12 * sin(uTime * 0.9 + aS.y * 6.2832);
  vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
precision highp float; uniform vec3 uCamPos; uniform float uNight, uInvExp; uniform vec4 uMech[2], uPour; varying vec3 vW, vN, vC; varying vec4 vS;
${CEL_GLSL}${SUN_SHADOW_GLSL}
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/** molten light: three clear tones that flow along x */
vec3 molten(vec2 q, float edge, vec3 tint){ float a = texture2D(tNoise, q * vec2(0.11, 0.19) - vec2(uTime * 0.035, 0.0)).r, b = texture2D(tNoise, q * vec2(0.23, 0.31) - vec2(uTime * 0.075, 0.3)).r, n = a * 0.62 + b * 0.38 - edge * 0.22;
  vec3 c = mix(tint * vec3(1.0, 0.70, 0.36), tint * vec3(1.08, 0.94, 0.66), smoothstep(0.40, 0.42, n)); return mix(c, vec3(1.15, 1.10, 0.96), smoothstep(0.53, 0.55, n)); }
void main(){
  int K = int(vS.x + 0.5); vec3 N = normalize(vN), V = normalize(uCamPos - vW); if (dot(N, V) < 0.0) N = -N; float nv = dot(N, V), ink = 0.0; vec3 c = vC;
  float day = 1.0 - uNight;
  if (K == 0) { // star glass: every facet one flat tone, light standing in it, a slow rise of sparks
    float vis = sunShadow(vW), k = 0.52 * dot(N, uCelDir) * mix(0.35, 1.0, vis) + 0.34 * nv + (fract(vS.y * 7.3) - 0.5) * 0.3; vec3 lo = vC * vec3(0.42, 0.46, 0.74), mi = vC, hi = mix(vC, vec3(1.0), 0.62);
    c = mix(lo, mi, smoothstep(0.10, 0.13, k)); c = mix(c, hi, smoothstep(0.47, 0.50, k)); c = mix(c, hi * 1.1, 0.75 * smoothstep(0.55, 0.0, vS.w) * smoothstep(0.35, 0.9, nv));
    float s = fract(vS.w * 1.6 + vS.y * 3.0 + dot(V.xz, vec2(0.8, -0.5))), cut = smoothstep(0.40, 0.42, s) * smoothstep(0.54, 0.52, s); c = mix(c, vec3(1.0), 0.32 * cut);
    float u = fract(vS.w * 1.1 - uTime * 0.07 + vS.y); c += vC * 0.35 * smoothstep(0.10, 0.0, abs(u - 0.5)); c = mix(c, vec3(1.05), 0.6 * smoothstep(0.62, 0.66, 1.0 - nv)); c *= (0.86 + 0.34 * uNight) * vS.z; ink = 0.5;
  } else if (K == 1) { c = molten(vec2(vS.y, vS.w * 1.3), pow(abs(vS.w * 2.0 - 1.0), 3.0), vC) * (0.98 + 0.16 * uNight) * vS.z; }
  else if (K == 2) { // a window with somebody at work behind it: pale by day, warm at night, darker toward the sill
    float fl = 0.96 + 0.04 * sin(uTime * 2.1 + vW.x * 1.7 + vW.z); vec3 glow = mix(vC * vec3(0.92, 0.62, 0.42), mix(vC, vec3(1.0), 0.45), smoothstep(0.05, 0.75, vS.w)); c = mix(mix(glow, vec3(0.52, 0.62, 0.98), 0.20) * 0.92, glow * 1.28, uNight) * fl * vS.z; ink = 0.35; }
  else if (K == 3) { // a sign cut in stone: asleep it is a shade, awake it is light, and it wakes clockwise
    float on = 1.0, fl = 0.0; if (vS.z > -0.5) { vec4 m = uMech[vS.z > 0.5 ? 1 : 0]; on = smoothstep(vS.y - 0.02, vS.y + 0.02, m.x * 1.06 - 0.01); fl = m.y; } float p = 0.5 + 0.5 * sin(uTime * 1.6 - vS.y * 12.566); c = mix(vC * vec3(0.20, 0.22, 0.42), vC * (0.94 + 0.22 * p * on + 0.5 * fl) * (1.0 + 0.2 * uNight), on); }
  else if (K == 4) { // slabs of light: hardly there, and one walks on them
    float a = vS.y, e = vS.w; vec3 lo = vec3(0.60, 0.80, 1.0), hi = vec3(0.98, 0.97, 0.88); float w = fract(a * 0.16 - uTime * 0.10), band = smoothstep(0.16, 0.0, abs(w - 0.5)); c = mix(lo, hi, 0.55 + 0.35 * smoothstep(0.2, 1.0, 1.0 - abs(e * 2.0 - 1.0))); c += vec3(0.16, 0.13, 0.04) * band; c *= mix(0.9, 1.0, uNight); ink = 0.5; }
  else if (K == 5) { // a basin in which the stars have stayed
    vec2 q = vW.xz; vec3 r = reflect(-V, vec3(0.0, 1.0, 0.0)); float w = texture2D(tNoise, q * 0.07 + uTime * 0.006).r; vec3 deepc = vec3(0.05, 0.10, 0.36), up = mix(vec3(0.20, 0.38, 0.86), vec3(0.10, 0.16, 0.48), uNight); c = mix(deepc, up, smoothstep(0.42, 0.47, w + mix(0.30, 1.1, vS.z - 1.0) * (vS.w - mix(0.35, 0.72, vS.z - 1.0)))); c = mix(c, vec3(0.44, 0.70, 1.0), 0.8 * smoothstep(0.93, 0.95, vS.w));
    vec2 g = q * 0.95, id = floor(g), f = fract(g) - 0.5; float h = h1(id), h2 = h1(id + 7.7); f -= (vec2(h, h2) - 0.5) * 0.5; float R = 0.20 * step(0.36, h) * (0.45 + 0.55 * h2) * (0.72 + 0.28 * sin(uTime * (0.8 + h) + h2 * 20.0)), d = (abs(f.x) + abs(f.y)) * 0.72 + 1.5 * min(abs(f.x), abs(f.y)), aa = fwidth(d) + 0.003; c = mix(c, vec3(1.0, 0.96, 0.80) * 1.12, smoothstep(R + aa, R - aa, d) * step(0.03, R)); c *= 0.95 + 0.25 * uNight; }
  else if (K == 6) { // what the trough pours out. uPour: reach 0..1, heat 1 white … 0 crust, ready to go, seed
    float r = vS.w, a = vS.y, n = texture2D(tNoise, vW.xz * 0.045 + uPour.w).r, e = uPour.x * (0.84 + 0.34 * n) - r; if (e < 0.0 || uPour.x < 0.01) discard; vec2 q = vW.xz; float heat = uPour.y, cr = texture2D(tNoise, q * 0.16 + 0.4).r, rim = smoothstep(0.045, 0.02, e);
    vec3 hot = molten(vec2(r * 9.0, a * 5.0), 0.0, vC), ash = mix(vec3(0.27, 0.24, 0.42), vec3(0.38, 0.34, 0.54), smoothstep(0.48, 0.50, cr)); float cold = smoothstep(heat * 1.1 + 0.02, heat * 1.1 + 0.06, 1.05 - cr * 1.05 + 0.25 * (r - 0.5)); vec2 cell = abs(fract(vec2(cr * 4.5, texture2D(tNoise, q * 0.09 + 0.7).r * 4.5)) - 0.5); float crack = smoothstep(0.075, 0.05, min(cell.x, cell.y));
    c = mix(hot * mix(vec3(1.0, 0.50, 0.16), vec3(1.0), smoothstep(0.45, 0.95, heat)), mix(ash, vec3(1.0, 0.56, 0.20) * (0.6 + heat), crack * smoothstep(0.0, 0.1, heat)), cold); c = mix(c, mix(vec3(1.0, 0.50, 0.18), vec3(0.36, 0.33, 0.48), smoothstep(0.35, 0.1, heat)), rim); if (h1(gl_FragCoord.xy) > uPour.z) discard; }
  else if (K == 7) { float n = texture2D(tNoise, vec2(vW.x + vW.z, vW.y * 1.4 - uTime * 0.5) * 0.10).r, h = vS.w + (n - 0.5) * 0.35; c = mix(vec3(1.0, 0.93, 0.66), vC, smoothstep(0.06, 0.16, h)); c = mix(c, vC * vec3(0.84, 0.42, 0.42), smoothstep(0.34, 0.40, h)); c = mix(c, vec3(0.26, 0.15, 0.40), smoothstep(0.62, 0.70, h)); c *= (0.92 + 0.3 * uNight) * vS.z; }
  else if (K == 8) { c = mix(vC, vec3(1.2, 1.17, 1.05), smoothstep(0.42, 0.50, nv - 0.30 * vS.w)); c = mix(c, vC * vec3(1.0, 0.72, 0.42), smoothstep(0.34, 0.26, nv)); }
  else { float f = 0.75 + 0.25 * sin(uTime * 2.0 + vS.y * 40.0); c = mix(vC, vec3(1.15), 0.16 * smoothstep(0.3, 0.8, nv)) * f * vS.z * 1.12; }
  gl_FragColor = vec4(max(c, vec3(0.0)) * uInvExp, celInk(ink, (viewMatrix * vec4(N, 0.0)).xyz));
}`;

export interface Look { material: THREE.ShaderMaterial; /** per wonder: x how far it has come back 0..1, y how hard it blazes */ mech: THREE.Vector4[]; /** reach, heat, cover, seed */ pour: THREE.Vector4; tick(engine: Engine): void }
export function lookOfLight(): Look {
  const mech = [new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(1, 0, 0, 0)], pour = new THREE.Vector4(0, 1, 0, 0.3);
  const material = new THREE.ShaderMaterial({ name: 'star forge light', vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, tNoise: U.tNoise, uCamPos: U.uCamPos, uNight: U.uNight, uInvExp: { value: 1 }, uMech: { value: mech }, uPour: { value: pour } } });
  return { material, mech, pour, tick(engine) { material.uniforms.uInvExp.value = 1 / Math.max(0.05, engine.air.exposure * EXPOSURE); } };
}
