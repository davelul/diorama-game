/**
 * Everything at the forge that shines: star glass, molten starlight, windows, runes, the bridge of light, the mirror basin, the white fire. One mesh, one shader, one draw call; what moves by itself (the trough, the spill) wears the same material.
 *   const s = new Shine();   s.add(geo, matrix, '#ffd27a', 'pane', { k: 1 });   group.add(s.mesh(look));
 * All molten starlight is ONE stuff with three tones (MOLTEN below, and the same numbers in the channels of floor.ts): orange where it cools, star gold, and near white only where it is hottest.
 * k: strength, or for runes which wonder they belong to (0, 1; −1 = always awake). ph: where in the pattern, for runes the place on the dial 0..1. v: 0..1 from the foot to the tip (measured if left out).
 */
import * as THREE from 'three';
import type { Geo, V3 } from '@/kit';
import type { Engine } from '@/render/engine';
import { CEL_GLSL, CEL_UNIFORMS, EXPOSURE } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { U } from '@/render/shared';

export const KINDS = ['glass', 'molten', 'pane', 'rune', 'bridge', 'pool', 'spill', 'coal', 'flame', 'spark', 'ingot', 'etch', 'furnace'] as const;
export type Kind = (typeof KINDS)[number];
export interface ShineOpts { k?: number; ph?: number; /** instead of a colour: three numbers for the shader (furnace: width / 8, height / 8, what stands in it) */ raw?: V3; /** per vertex, in the geometry's own space: [ph, v] */ at?: (x: number, y: number, z: number) => [number, number] }
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix3(), _c = new THREE.Color();

/** the three tones of molten starlight. On the screen they are #f08a1e, #ffd04a, #fff4cc: these numbers are what the developer (render/post/final.ts) makes those of */
export const MOLTEN = { low: 'vec3(1.145, 0.394, 0.101)', mid: 'vec3(1.47, 0.99, 0.254)', hot: 'vec3(1.56, 1.42, 1.00)' } as const;
/** the crossing under the trough: how far the spill reaches, and its edge as a part of that. `uPour` x reach, y heat, z cover, w seed; `uPourAt` xy the middle of the pool, zw where the stream comes down. Shared with the floor, which takes the light of it */
export const SPILL_R = 4.4, SPILL_GLSL = /* glsl */`uniform vec4 uPour, uPourAt; float spillIn(vec2 p){ return (uPour.x * (0.915 + 0.125 * texture2D(tNoise, p * 0.045 + uPour.w).r) - length(p - uPourAt.xy) / ${SPILL_R.toFixed(1)}) * ${SPILL_R.toFixed(1)} - 1.5 * (1.0 - uPour.z); }`;

export class Shine {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private s: number[] = []; private i: number[] = [];
  get tris(): number { return this.i.length / 3; }
  add(g: Geo, m: THREE.Matrix4 | V3 | null, color: string, kind: Kind, o: ShineOpts = {}): this {
    const M = m instanceof THREE.Matrix4 ? m : m ? new THREE.Matrix4().setPosition(...m) : new THREE.Matrix4(), k0 = this.p.length / 3, P = g.p, N = g.n; _m.getNormalMatrix(M); if (o.raw) _c.setRGB(...o.raw, THREE.LinearSRGBColorSpace); else _c.set(color); let lo = 1e9, hi = -1e9; if (!o.at) for (let k = 1; k < P.length; k += 3) { lo = Math.min(lo, P[k]); hi = Math.max(hi, P[k]); }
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
  if (aS.x > 8.5 && aS.x < 9.5) p.y += 0.12 * sin(uTime * 0.9 + aS.y * 6.2832);
  vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
precision highp float; uniform vec3 uCamPos; uniform float uNight, uInvExp; uniform vec4 uMech[2]; varying vec3 vW, vN, vC; varying vec4 vS;
${CEL_GLSL}${SUN_SHADOW_GLSL}${SPILL_GLSL}
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p){ return texture2D(tNoise, p).r; }
/** molten light, n 0..1 how hot: never more near white than a sixth of it */
vec3 hotTone(float n){ vec3 c = mix(${MOLTEN.low}, ${MOLTEN.mid}, smoothstep(0.545, 0.565, n)); return mix(c, ${MOLTEN.hot}, smoothstep(0.790, 0.810, n)); }
/** the same, running along x; edge 1 = at the wall, where it cools */
vec3 molten(vec2 q, float edge){ return hotTone(nz(q * vec2(0.11, 0.19) - vec2(uTime * 0.035, 0.0)) * 0.62 + nz(q * vec2(0.23, 0.31) - vec2(uTime * 0.075, 0.3)) * 0.38 - edge * 0.20); }
float boxd(vec2 p, vec2 c, vec2 h){ vec2 q = abs(p - c) - h; return max(q.x, q.y); }
void main(){
  int K = int(vS.x + 0.5); vec3 N = normalize(vN), V = normalize(uCamPos - vW); if (dot(N, V) < 0.0) N = -N; float nv = dot(N, V), ink = 0.0; vec3 c = vC;
  float day = 1.0 - uNight;
  if (K == 0) { // star glass: every facet one flat tone, light standing in it, a slow rise of sparks
    float vis = sunShadow(vW), k = 0.52 * dot(N, uCelDir) * mix(0.35, 1.0, vis) + 0.34 * nv + (fract(vS.y * 7.3) - 0.5) * 0.3; vec3 lo = vC * vec3(0.42, 0.46, 0.74), mi = vC, hi = mix(vC, vec3(1.0), 0.62);
    c = mix(lo, mi, smoothstep(0.10, 0.13, k)); c = mix(c, hi, smoothstep(0.47, 0.50, k)); c = mix(c, hi * 1.1, 0.75 * smoothstep(0.55, 0.0, vS.w) * smoothstep(0.35, 0.9, nv));
    float s = fract(vS.w * 1.6 + vS.y * 3.0 + dot(V.xz, vec2(0.8, -0.5))), cut = smoothstep(0.40, 0.42, s) * smoothstep(0.54, 0.52, s); c = mix(c, vec3(1.0), 0.32 * cut);
    float u = fract(vS.w * 1.1 - uTime * 0.07 + vS.y); c += vC * 0.35 * smoothstep(0.10, 0.0, abs(u - 0.5)); c = mix(c, vec3(1.05), 0.6 * smoothstep(0.62, 0.66, 1.0 - nv)); c *= (0.86 + 0.34 * uNight) * vS.z; ink = 0.5;
  } else if (K == 1) { c = molten(vec2(vS.y, vS.w * 1.3), pow(abs(vS.w * 2.0 - 1.0), 3.0)) * (0.97 + 0.06 * uNight) * vS.z; }
  else if (K == 2) { // a window with somebody at work behind it: pale by day, warm at night, darker toward the sill
    float fl = 0.96 + 0.04 * sin(uTime * 2.1 + vW.x * 1.7 + vW.z); vec3 glow = mix(vC * vec3(0.92, 0.62, 0.42), mix(vC, vec3(1.0), 0.45), smoothstep(0.05, 0.75, vS.w)); c = mix(mix(glow, vec3(0.52, 0.62, 0.98), 0.20) * 0.92, glow * 1.28, uNight) * fl * vS.z; ink = 0.35; }
  else if (K == 3) { // a sign cut in stone: asleep it is a shade, awake it is light, and it wakes clockwise
    float on = 1.0, fl = 0.0; if (vS.z > -0.5) { vec4 m = uMech[vS.z > 0.5 ? 1 : 0]; on = smoothstep(vS.y - 0.02, vS.y + 0.02, m.x * 1.06 - 0.01); fl = m.y; } float p = 0.5 + 0.5 * sin(uTime * 1.6 - vS.y * 12.566); c = mix(vC * vec3(0.20, 0.22, 0.42), vC * (0.94 + 0.22 * p * on + 0.5 * fl) * (1.0 + 0.2 * uNight), on); }
  else if (K == 4) { // slabs of glass, and light in their edges: the floor below shows through, so that a bridge is never as bright as a road. vS.y = number of the slab + 0..1 along it, vS.w across
    float i = floor(vS.y), u = vS.y - i, e = vS.w, x = (i + u) * 1.5, rim = min(min(u, 1.0 - u) * 1.35, min(e, 1.0 - e) * 2.5); vec3 deepc = mix(vec3(0.255, 0.300, 0.720), vec3(0.085, 0.110, 0.400), uNight), body = mix(vec3(0.400, 0.470, 0.850), vec3(0.150, 0.200, 0.560), uNight), edge = mix(vec3(0.80, 0.88, 1.0), vec3(0.50, 0.78, 1.15), uNight);
    c = mix(body, deepc, 0.55 * smoothstep(0.30, 0.33, rim)); float g = fract((x + e * 1.9) * 0.37 + dot(V.xz, vec2(0.6, 0.3))); c = mix(c, edge, 0.34 * smoothstep(0.0, 0.015, g) * smoothstep(0.17, 0.155, g)); c = mix(c, edge, 0.20 * smoothstep(0.22, 0.235, g) * smoothstep(0.27, 0.255, g));
    float w = fract(x * 0.11 - uTime * 0.10), run = smoothstep(0.10, 0.0, abs(w - 0.5)); c = mix(c, edge, 0.26 * run); c = mix(c, edge, smoothstep(0.075, 0.055, rim)); c = mix(c, edge, 0.32 * smoothstep(0.17, 0.15, rim)); ink = 0.5; }
  else if (K == 5 && vS.z > 1.5) { // the quench: dark teal, and rings that run out from what was white a moment ago. vC.xy = where the star stands, vS.w 1 = at the wall
    vec2 o = vW.xz - vC.xy; float d = length(o) + 0.04 * sin(atan(o.x, o.y) * 5.0 + uTime), r = fract(d * 1.45 - uTime * 0.22), ring = smoothstep(0.10, 0.07, abs(r - 0.5)) * smoothstep(1.75, 1.1, d), warm = smoothstep(0.50, 0.44, d); vec3 lo = vec3(0.012, 0.115, 0.175), hi = vec3(0.035, 0.245, 0.310); c = mix(lo, hi, smoothstep(0.60, 0.63, nz(vW.xz * 0.16 + uTime * 0.008) - 0.25 * (vS.w - 0.6)));
    c = mix(c, vec3(0.30, 0.66, 0.72), ring * 0.85); c = mix(c, vec3(1.0, 0.36, 0.05), 0.75 * warm); c = mix(c, vec3(0.28, 0.62, 0.70), smoothstep(0.93, 0.95, vS.w)); c *= mix(1.0, 0.72, uNight); c += vec3(0.5, 0.16, 0.02) * uNight * smoothstep(1.1, 0.3, d); }
  else if (K == 5) { // a basin in which the stars have stayed
    vec2 q = vW.xz; vec3 r = reflect(-V, vec3(0.0, 1.0, 0.0)); float w = texture2D(tNoise, q * 0.07 + uTime * 0.006).r; vec3 deepc = vec3(0.05, 0.10, 0.36), up = mix(vec3(0.20, 0.38, 0.86), vec3(0.10, 0.16, 0.48), uNight); c = mix(deepc, up, smoothstep(0.42, 0.47, w + mix(0.30, 1.1, vS.z - 1.0) * (vS.w - mix(0.35, 0.72, vS.z - 1.0)))); c = mix(c, vec3(0.44, 0.70, 1.0), 0.8 * smoothstep(0.93, 0.95, vS.w));
    vec2 g = q * 0.95, id = floor(g), f = fract(g) - 0.5; float h = h1(id), h2 = h1(id + 7.7); f -= (vec2(h, h2) - 0.5) * 0.5; float R = 0.20 * step(0.36, h) * (0.45 + 0.55 * h2) * (0.72 + 0.28 * sin(uTime * (0.8 + h) + h2 * 20.0)), d = (abs(f.x) + abs(f.y)) * 0.72 + 1.5 * min(abs(f.x), abs(f.y)), aa = fwidth(d) + 0.003; c = mix(c, vec3(1.0, 0.96, 0.80) * 1.12, smoothstep(R + aa, R - aa, d) * step(0.03, R)); c *= 0.95 + 0.25 * uNight; }
  else if (K == 6) { // what the trough pours out: star gold with an orange rim and a dark line round it, so that it is a danger and not a part of the road; then a dark crust with fire in the cracks, which shrinks and breaks up
    vec2 q = vW.xz - uPourAt.xy; float e = spillIn(vW.xz), gone = 1.0 - uPour.z, heat = uPour.y, aw = fwidth(e) + 0.004; if (uPour.x < 0.01 || e < -0.10) discard; if (gone > 0.0 && nz(vW.xz * 0.13 + 0.2) < 0.22 + 0.80 * gone) discard;
    // it runs away from where the stream comes down. Two waves in turn, so that there is neither a seam nor a jump
    vec2 dir = vW.xz - uPourAt.zw; dir /= max(0.6, length(dir)); float t = uTime * 0.42, p0 = fract(t), p1 = fract(t + 0.5), n0 = nz((vW.xz - dir * p0 * 2.4) * 0.085 + 0.1), n1 = nz((vW.xz - dir * p1 * 2.4) * 0.085 + 0.6), m = mix(n0, n1, abs(p0 * 2.0 - 1.0)), cr = nz(vW.xz * 0.16 + 0.4);
    vec3 hot = hotTone(m * 0.72 + 0.28 * nz(vW.xz * 0.21 - dir * uTime * 0.03) - 0.16 * smoothstep(1.3, 0.3, e) - 0.10 * (1.0 - heat)), ash = mix(vec3(0.036, 0.030, 0.105), vec3(0.060, 0.050, 0.155), smoothstep(0.66, 0.68, cr)); float cold = smoothstep(heat * 1.14 - 0.07, heat * 1.14 - 0.03, 0.84 - 0.80 * cr + 0.40 * dot(q, q) / 19.4); // from the rim inward
    vec2 cell = abs(fract(vec2(cr * 4.2, nz(vW.xz * 0.09 + 0.7) * 4.2)) - 0.5); float ck = min(cell.x, cell.y), ember = smoothstep(0.0, 0.25, heat); ash = mix(ash, vec3(1.10, 0.34, 0.06), smoothstep(0.085, 0.060, ck) * (0.25 + 0.75 * ember)); ash = mix(ash, ${MOLTEN.mid}, smoothstep(0.040, 0.020, ck) * ember);
    c = mix(hot, ash, cold); vec3 rim = mix(vec3(0.46, 0.13, 0.05), vec3(1.37, 0.45, 0.11), smoothstep(0.05, 0.45, heat)); c = mix(c, rim, smoothstep(0.35 + aw, 0.35 - aw, e + 0.14 * (cr - 0.66))); c = mix(c, vec3(0.174, 0.035, 0.012), smoothstep(aw, -aw, e)); ink = 0.0; }
  else if (K == 7) { float n = texture2D(tNoise, vec2(vW.x + vW.z, vW.y * 1.4 - uTime * 0.5) * 0.10).r, h = vS.w + (n - 0.5) * 0.35; c = mix(vec3(1.0, 0.93, 0.66), vC, smoothstep(0.06, 0.16, h)); c = mix(c, vC * vec3(0.84, 0.42, 0.42), smoothstep(0.34, 0.40, h)); c = mix(c, vec3(0.26, 0.15, 0.40), smoothstep(0.62, 0.70, h)); c *= (0.92 + 0.3 * uNight) * vS.z; }
  else if (K == 10) { // a star while it is steel: the gold of the melt in three flat tones; vS.z = how much of its lower end still burns
    float vis = sunShadow(vW), k = 0.50 * dot(N, uCelDir) * mix(0.35, 1.0, vis) + 0.30 * nv + 0.10; c = mix(vec3(0.86, 0.36, 0.06), ${MOLTEN.mid} * 0.94, smoothstep(0.14, 0.17, k)); c = mix(c, vec3(1.52, 1.12, 0.37), smoothstep(0.70, 0.73, k)); float h = vS.w + (nz(vec2(vW.x + vW.z, vW.y) * 0.3 + uTime * 0.01) - 0.66) * 0.35, z = max(0.0, vS.z - 0.001); c = mix(c, vec3(1.35, 0.40, 0.07), z * smoothstep(0.66, 0.63, h)); c = mix(c, ${MOLTEN.hot}, z * smoothstep(0.36, 0.33, h)); c *= 0.97 + 0.06 * uNight; ink = 0.7; }
  else if (K == 11) { float w = 0.5 + 0.5 * sin(uTime * 1.2 - vS.y * 12.566); c = mix(mix(vec3(0.60, 0.68, 0.96), vC, 0.34), vC * (0.95 + 0.25 * w), smoothstep(0.35, 0.9, uNight)); } // signs in the glass: hardly there by day
  else if (K == 12) { // a hearth in the cliff, seen through its arch: a dark room, in its back wall the mouth of the furnace, light from below. vS.y −½..½ across, vS.w 0..1 up, vC = width / 8, height / 8, what stands in it
    vec2 wh = vC.rg * 8.0, p = vec2(vS.y * wh.x, vS.w * wh.y), par = clamp(V.xy / max(0.30, V.z), -1.2, 1.2), b = p - par * vec2(1.1, 0.8), f = p - par * vec2(1.5, 1.1); float hw = wh.x * 0.33, hs = wh.y * 0.24, t = floor(uTime * 9.0) / 9.0, px = fwidth(p.x) + 0.003;
    float d = length(vec2(abs(b.x) + 0.5 * hw, max(0.0, b.y - hs))) - 1.5 * hw; // outside the mouth +
    c = vec3(0.030, 0.011, 0.060); c = mix(c, vec3(0.080, 0.022, 0.085), smoothstep(px, -px, d - 1.05 * hw)); c = mix(c, vec3(0.185, 0.040, 0.070), smoothstep(px, -px, d - 0.50 * hw)); c = mix(c, vec3(0.050, 0.016, 0.070), smoothstep(px, -px, abs(d - 0.19 * hw) - 0.13 * hw)); c = mix(c, vec3(0.95, 0.30, 0.03), smoothstep(px, -px, abs(d - 0.035 * hw) - 0.035 * hw)); // rings of light on the wall, the stones round the mouth, a burning edge
    { float x = f.x / hw, y = f.y / (hs + 1.41 * hw), lick = nz(vec2(x * 0.16 + 0.3 * vC.b, y * 0.10 - t * 0.16)), q = x * 1.9 + 0.35 * sin(t * 2.1 + vC.b * 9.0) * y + 1.1 * (lick - 0.66), k = floor(q), tongue = 1.0 - abs(fract(q) - 0.5) * 2.0, H = (0.62 + 0.26 * sin(k * 2.4 + t * 1.7) * 1.0) * (1.0 - 0.35 * x * x), h = y / max(0.08, H * (0.42 + 0.72 * tongue)); vec3 fire = vec3(0.110, 0.014, 0.040); fire = mix(fire, vec3(0.60, 0.060, 0.012), smoothstep(1.28, 1.24, h)); fire = mix(fire, vec3(1.0, 0.215, 0.010), smoothstep(1.00, 0.96, h)); fire = mix(fire, vec3(1.0, 0.560, 0.045), smoothstep(0.70, 0.66, h)); fire = mix(fire, vec3(1.10, 0.92, 0.55), smoothstep(0.40, 0.36, h)); c = mix(c, fire, smoothstep(px, -px, d)); }
    if (b.y < 0.0) { float s = abs(b.x) / hw; c = mix(vec3(0.060, 0.018, 0.070), vec3(0.42, 0.075, 0.03), smoothstep(1.7, 1.66, s)); c = mix(c, vec3(1.0, 0.33, 0.03), smoothstep(1.02, 0.98, s + 0.3 * b.y)); } // its light on the floor
    if (vC.b > 0.5) { vec2 a = (p - par * vec2(0.55, 0.4)) / (wh.x * 0.24); float s = min(min(boxd(a, vec2(0.0, 1.52), vec2(0.86, 0.20)), boxd(a, vec2(0.0, 1.05), vec2(0.30, 0.34))), min(boxd(a, vec2(0.0, 0.60), vec2(0.58, 0.17)), boxd(a, vec2(0.0, 0.18), vec2(0.86, 0.30)))); s = min(s, max(abs(a.y - 1.60) - 0.14 * (1.62 - a.x), max(0.80 - a.x, a.x - 1.55))); float w = px / (wh.x * 0.24); c = mix(c, vec3(1.0, 0.30, 0.02), smoothstep(w, -w, s - 0.045)); c = mix(c, vec3(0.022, 0.009, 0.050), smoothstep(w, -w, s)); }
    else if (vC.b > 0.2) { vec2 a = p - par * vec2(0.5, 0.4) - vec2(wh.x * (vC.b > 0.35 ? 0.20 : -0.20), wh.y * 0.52); float s = abs(a.x + 0.02 * sin(a.y * 18.0)) - 0.045, r = length(a + vec2(0.0, 0.16)); if (a.y < 0.0) s = 1.0; s = min(s, max(abs(r - 0.17) - 0.05, a.x - 0.10)); c = mix(c, vec3(0.022, 0.009, 0.050), smoothstep(px, -px, s)); }
    c *= (0.96 + 0.12 * uNight) * (0.97 + 0.03 * sin(t * 5.0 + vC.b * 20.0)) * vS.z; ink = 0.2; }
  else if (K == 8) { c = mix(vC, vec3(1.2, 1.17, 1.05), smoothstep(0.42, 0.50, nv - 0.30 * vS.w)); c = mix(c, vC * vec3(1.0, 0.72, 0.42), smoothstep(0.34, 0.26, nv)); }
  else { float f = 0.75 + 0.25 * sin(uTime * 2.0 + vS.y * 40.0); c = mix(vC, vec3(1.15), 0.16 * smoothstep(0.3, 0.8, nv)) * f * vS.z * 1.12; }
  gl_FragColor = vec4(max(c, vec3(0.0)) * uInvExp, celInk(ink, (viewMatrix * vec4(N, 0.0)).xyz));
}`;

export interface Look { material: THREE.ShaderMaterial; /** per wonder: x how far it has come back 0..1, y how hard it blazes */ mech: THREE.Vector4[]; /** reach, heat, cover, seed */ pour: THREE.Vector4; /** xy the middle of the pool, zw where the stream comes down */ pourAt: THREE.Vector4; tick(engine: Engine): void }
export function lookOfLight(): Look {
  const mech = [new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(1, 0, 0, 0)], pour = new THREE.Vector4(0, 1, 0, 0.3), pourAt = new THREE.Vector4();
  const material = new THREE.ShaderMaterial({ name: 'star forge light', vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, tNoise: U.tNoise, uCamPos: U.uCamPos, uNight: U.uNight, uInvExp: { value: 1 }, uMech: { value: mech }, uPour: { value: pour }, uPourAt: { value: pourAt } } });
  return { material, mech, pour, pourAt, tick(engine) { material.uniforms.uInvExp.value = 1 / Math.max(0.05, engine.air.exposure * EXPOSURE); } };
}
