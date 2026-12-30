/**
 * The sea of clouds, painted: big round cumulus with one light side, one middle tone and one lilac shade side, blue depth between them, and four towers behind the observatory.
 * A cloud is an instance of one of four domes. The dome is only a silhouette; what is drawn on it (billows on billows) is modelled once into a small atlas of normals, so the edge of light stays crisp at any distance.
 * Opaque, one draw call, no targets of its own. Everything moves on slow closed curves; the storm only makes the clock run faster.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { PAINTED_SKY_UNIFORMS } from '@/render/painted';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { R as SLAB } from './land';

/** the sky below everything */
export const CHART_Y = -6.7;
const N_GLOW = 12, KINDS = 4, CELL = 256, SPREAD = 116 * Math.PI / 180;

type V3 = [number, number, number];
/** four domes: a ball, billows on the ball, small billows on those. cell = kind; rgb = normal, a = how far out this billow stands (creases are low) */
function domes(): { atlas: THREE.DataTexture; geo(seg: number, rings: number): THREE.BufferGeometry } {
  const balls: { c: V3; r: number; up: V3; deep: number }[][] = [];
  for (let k = 0; k < KINDS; k++) {
    const R = new Rng('cumulus' + k), L: typeof balls[0] = [{ c: [0, 0, 0], r: 0.80, up: [0, 0, 0], deep: 0 }], n = 13 + k * 2;
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.35) / n) * 1.32, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + R.range(-0.35, 0.35), d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], r = R.range(0.34, 0.52) * lerp(0.82, 1.08, clamp01(y)), at = 0.98 - r * R.range(0.62, 0.86), c: V3 = [d[0] * at, d[1] * at, d[2] * at]; L.push({ c, r, up: d, deep: 1 });
      const m = 5; for (let j = 0; j < m; j++) { const b = (j / m) * 6.283 + R.next() * 1.2, tx: V3 = [-Math.sin(a), 0, Math.cos(a)], ty: V3 = [-y * Math.cos(a), q, -y * Math.sin(a)], s = R.range(0.55, 0.85), e: V3 = [0, 1, 2].map((o) => d[o] + (tx[o] * Math.cos(b) + ty[o] * Math.sin(b)) * s) as V3, l = Math.hypot(...e), r2 = r * R.range(0.34, 0.52); L.push({ c: [0, 1, 2].map((o) => c[o] + (e[o] / l) * (r - r2 * 0.35)) as V3, r: r2, up: d, deep: 2 }); }
    }
    balls.push(L);
  }
  const N = new THREE.Vector3(); const cast = (k: number, x: number, y: number, z: number, n: THREE.Vector3 | null): number => {
    let best = 0.1, hit = 0, next = 0.1, other = 0; const L = balls[k]; for (let i = 0; i < L.length; i++) { const { c, r } = L[i], b = c[0] * x + c[1] * y + c[2] * z, h = b * b - (c[0] * c[0] + c[1] * c[1] + c[2] * c[2] - r * r); if (h < 0) continue; const t = b + Math.sqrt(h); if (t > best) { next = best; other = hit; best = t; hit = i; } else if (t > next) { next = t; other = i; } }
    // every billow keeps its own round light and shade; where two meet the seam is three texels wide, so that no staircase shows
    if (n) { n.set(0, 0, 0); const s = clamp01((best - next) / 0.045), one = (i: number, t: number, v: number): void => { if (v <= 0) return; const { c, r, up, deep } = L[i], w = (deep === 2 ? 0.80 : 1.0) * v, a = 0.20 * v, f = 0.20 * v; n.x += (x * t - c[0]) / r * w + up[0] * a + x * f; n.y += (y * t - c[1]) / r * w + up[1] * a + y * f; n.z += (z * t - c[2]) / r * w + up[2] * a + z * f; }; one(hit, best, 0.5 + 0.5 * s); one(other, next, 0.5 - 0.5 * s); n.normalize(); }
    return best;
  };
  const W = CELL * 2, px = new Uint8Array(W * W * 4); for (let k = 0; k < KINDS; k++) for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) {
    const u = ((i + 0.5) / CELL) * 2 - 1, v = ((j + 0.5) / CELL) * 2 - 1, q = Math.min(1.04, Math.hypot(u, v)), th = q * SPREAD, s = Math.sin(th) / Math.max(1e-5, Math.hypot(u, v)), t = cast(k, u * s, Math.cos(th), v * s, N), o = ((j + (k >> 1) * CELL) * W + i + (k & 1) * CELL) * 4;
    px[o] = (N.x * 0.5 + 0.5) * 255; px[o + 1] = (N.y * 0.5 + 0.5) * 255; px[o + 2] = (N.z * 0.5 + 0.5) * 255; px[o + 3] = clamp01((t - 0.78) / 0.30) * 255;
  }
  const atlas = new THREE.DataTexture(px, W, W); atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = 2; atlas.needsUpdate = true;
  return { atlas, geo(seg, rings) {
    // one topology for all four, the shader picks the radius
    const p: number[] = [], rad: number[] = [], idx: number[] = []; for (let j = 0; j <= rings; j++) for (let i = 0; i < (j ? seg : 1); i++) { const q = (j / rings) * 0.93, th = q * SPREAD, a = ((i + (j % 2) * 0.5) / seg) * 6.28318, x = Math.sin(th) * Math.cos(a), y = Math.cos(th), z = Math.sin(th) * Math.sin(a); p.push(x, y, z); for (let k = 0; k < KINDS; k++) rad.push(cast(k, x, y, z, null)); }
    const at = (j: number, i: number): number => (j ? 1 + (j - 1) * seg + ((i % seg) + seg) % seg : 0); for (let i = 0; i < seg; i++) idx.push(0, at(1, i + 1), at(1, i)); for (let j = 1; j < rings; j++) for (let i = 0; i < seg; i++) { const o = j % 2; const a = at(j, i), b = at(j, i + 1), c = at(j + 1, i + o), d = at(j + 1, i + o + 1), e = at(j + 1, i + o - 1); void d; idx.push(a, b, c, a, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aRad', new THREE.Float32BufferAttribute(rad, 4)); g.setIndex(idx); return g;
  } };
}

/** [x, z, height of the crown, half width] */
const TOWERS: [number, number, number, number][] = [[-24, -29.5, 13, 7.2], [-6.5, -34, 9.5, 6.6], [15.5, -34, 20, 8.6], [30, -21.5, 8.5, 5.4], [-32.5, -11, 3, 3.6]];

export interface Glow { x: number; y: number; z: number; r: number; color: THREE.Color; /** 0 = off */ k: number }
export class CloudSea {
  readonly mesh: THREE.Mesh; readonly glows: Glow[] = [];
  /** 0 calm … 1 the whole sea heaves and darkens */
  swell = 0;
  /** how fast its clock runs */
  pace = 1;
  private clock = 0; private atlas: THREE.DataTexture; private mat: THREE.ShaderMaterial;
  /** wells: [x, z, r], places that stay open so that one can look down */
  constructor(engine: Engine, wells: readonly (readonly [number, number, number])[]) {
    const q = engine.quality.name, low = q === 'low', D = domes(); this.atlas = D.atlas; const geo = q === 'high' || q === 'ultra' ? D.geo(30, 11) : low ? D.geo(18, 7) : D.geo(24, 9);
    for (let i = 0; i < N_GLOW; i++) this.glows.push({ x: 0, y: -90, z: 0, r: 1, color: new THREE.Color(), k: 0 });
    // ---- where they lie. Big ones first, smaller ones into the gaps, crumbs along the shores
    const R = new Rng('cloudsea'), I: number[][] = []; const add = (x: number, y: number, z: number, r: number, flat: number, move: number): void => { I.push([x, y, z, r, R.next() * 6.283, flat, R.next(), move, R.int(0, KINDS - 1)]); };
    const placed: V3[] = []; const lay = (r: number, tries: number, gap: number, edge: number): void => { for (let t = 0; t < tries; t++) {
      const a = R.next() * 6.283, d = Math.sqrt(R.next()) * edge, x = Math.cos(a) * d, z = Math.sin(a) * d, s = r * R.range(0.85, 1.18); if (wells.some(([wx, wz, wr]) => Math.hypot(x - wx, z - wz) < wr + s * 0.72)) continue;
      const open = noise2(x * 0.075 + 4.2, z * 0.075 + 1.7); if (open < 0.36 && d < SLAB - 5) continue;   // wide channels of blue
      if (placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < (s + pr) * gap)) continue; placed.push([x, z, s]);
      const rim = smooth(20, 29.5, d), front = smooth(6, 24, z); const high = lerp(0.84, 1.0, R.next()) - 0.12 * smooth(3.0, 4.4, s); add(x, -5.45 + 0.5 * rim + 0.35 * front * rim + (noise2(x * 0.2, z * 0.2 + 9) - 0.5) * 0.9, z, s, high, 1);
    } };
    lay(4.0, 700, 0.60, 27.5); lay(2.8, 900, 0.54, 28.8); lay(1.9, low ? 500 : 1100, 0.56, 30.2); lay(1.15, low ? 0 : 900, 0.62, 30.6);
    // a wreath over the edge of the piece, so that it does not end like a cake
    for (let i = 0, n = 34; i < n; i++) { const a = (i / n) * 6.283 + R.range(-0.05, 0.05), s = R.range(1.5, 2.5), d = SLAB + R.range(-0.4, 0.7); add(Math.sin(a) * d, -5.0 + R.range(-0.2, 0.35), Math.cos(a) * d, s, 0.8, 1); }
    for (const [x, z, h, w] of TOWERS) {
      const foot = 7; for (let i = 0; i < foot; i++) { const t = (i / (foot - 1)) * 2 - 1, r = w * (0.46 - 0.16 * t * t); add(x + t * w * 1.05, -4.4 + r * 0.25, z + 1.6 * (1 - t * t) + R.range(-0.5, 0.5), r, 0.9, 0.5); }
      const up = Math.max(2, Math.round((h + 4) / (w * 0.42))); for (let i = 0; i < up; i++) {   // storey by storey: a big one, a middling one to each side, and at the top it swells once more before it ends
        const t = (i + 0.6) / up, girth = 1.02 - 0.42 * t + 0.30 * Math.exp(-(((t - 0.72) / 0.13) ** 2)), r = w * 0.52 * girth, y = lerp(-3.4, h - r * 0.92, t), s = i % 2 ? 1 : -1, lean = t * t * w * 0.34; add(x + s * w * 0.14 + lean, y, z - 0.5 * t, r, 0.96, 0.4);
        if (t < 0.93) { add(x - s * r * 0.92 + lean, y - r * 0.18, z + 0.5 * r, r * 0.66, 0.95, 0.4); add(x + s * r * 1.05 + lean, y - r * 0.42, z + 0.2 * r, r * 0.54, 0.95, 0.4); }
      }
    }
    // and small ones that travel with the wind, under the bridges
    const run = low ? 9 : 16; for (let i = 0; i < run; i++) add((i / run) * 62, -3.7 + R.range(-0.4, 0.5), lerp(-26, 26, ((i * 0.618) % 1)), R.range(0.7, 1.35), 0.72, 2);
    const n = I.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); I.forEach((s, i) => { A.set([s[0], s[1], s[2], s[3]], i * 4); B.set([s[4], s[5], s[6] * 0.98 + s[8], s[7]], i * 4); });
    geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(A, 4)); geo.setAttribute('aHow', new THREE.InstancedBufferAttribute(B, 4));
    this.mat = new THREE.ShaderMaterial({
      name: 'cloudSea', uniforms: { ...CEL_UNIFORMS, ...PAINTED_SKY_UNIFORMS, ...SUN_SHADOW_UNIFORMS, tDome: { value: this.atlas }, uClock: { value: 0 }, uSwell: { value: 0 }, uGlowAt: { value: this.glows.map(() => new THREE.Vector4()) }, uGlowCol: { value: this.glows.map(() => new THREE.Vector3()) } }, toneMapped: false,
      vertexShader: /* glsl */`
        attribute vec4 aRad, aAt, aHow; uniform float uClock, uSwell; uniform vec4 uGlowAt[${N_GLOW}]; uniform vec3 uGlowCol[${N_GLOW}];
        varying vec3 vP, vGlow; varying vec2 vUv; varying vec4 vRot; varying float vH;
        void main(){
          float kind = floor(aHow.z), ph = fract(aHow.z)*6.2832, t = uClock; float r = kind < 0.5 ? aRad.x : kind < 1.5 ? aRad.y : kind < 2.5 ? aRad.z : aRad.w;
          float th = acos(clamp(position.y, -1.0, 1.0)), q = th/${SPREAD.toFixed(5)}; vec2 d = position.xz/max(length(position.xz), 1e-4)*q; vUv = (d*0.5 + 0.5 + vec2(mod(kind, 2.0), floor(kind*0.5)))*0.5;
          float s = aAt.w*(1.0 + 0.035*sin(t*0.23 + ph) + 0.10*uSwell*sin(t*0.9 + ph*3.0)); vec3 k = vec3(s, s*aHow.y*(1.0 + 0.22*uSwell), s), at = aAt.xyz; float move = min(aHow.w, 1.0);
          at.xz += move*0.42*vec2(sin(t*0.071 + ph), cos(t*0.083 + ph*1.7)); at.y += move*0.10*sin(t*0.19 + ph*2.3);
          if (aHow.w > 1.5) { float u = fract(aAt.x/62.0 + t*0.0062); vec2 w = vec2(0.940, 0.342); at.xz = w*(u*62.0 - 31.0) + vec2(-w.y, w.x)*aAt.z; k *= smoothstep(0.02, 0.16, u)*smoothstep(0.98, 0.84, u)*step(abs(aAt.z), sqrt(max(0.0, 900.0 - pow(u*62.0 - 31.0, 2.0))) + 1.0); }
          float a = aHow.x + 0.05*sin(t*0.05 + ph); vec2 cs = vec2(cos(a), sin(a)); vec3 o = position*r; o.xz = vec2(o.x*cs.x - o.z*cs.y, o.x*cs.y + o.z*cs.x); vec3 p = at + o*k; vH = o.y; vRot = vec4(cs, k.x/max(k.y, 1e-3), move);
          vP = p; vGlow = vec3(0.0); for (int i = 0; i < ${N_GLOW}; i++) { float g = max(0.0, 1.0 - distance(p, uGlowAt[i].xyz)/uGlowAt[i].w); vGlow += uGlowCol[i]*g*g; }
          gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`precision highp float; varying vec3 vP, vGlow; varying vec2 vUv; varying vec4 vRot; varying float vH; uniform sampler2D tDome; uniform float uSwell; uniform vec3 uPkTop, uPkMid, uPkLit, uPkShade; uniform vec4 uPkAir;
        ${CEL_GLSL}${SUN_SHADOW_GLSL}
        /** the shade of the islands on the sea: nine texels under a round weight, so that its edge can be drawn as one smooth line */
        float seaShade(vec3 p){
          ${low ? 'return sunShadow(p);' : `vec3 c = (uShadowMat*vec4(p, 1.0)).xyz; if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return cloudShadow(p);
          vec2 q = c.xy/uShadowInfo.x - 0.5, i = floor(q + 0.5), f = q - i; vec3 wx = vec3(0.5*(0.5 - f.x)*(0.5 - f.x), 0.75 - f.x*f.x, 0.5*(0.5 + f.x)*(0.5 + f.x)), wy = vec3(0.5*(0.5 - f.y)*(0.5 - f.y), 0.75 - f.y*f.y, 0.5*(0.5 + f.y)*(0.5 + f.y)); float z = c.z - 0.15/uShadowInfo.y, v = 0.0;
          for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) v += wx[x]*wy[y]*step(z, textureLod(tShadowLo, (i + vec2(float(x), float(y)) - 0.5)*uShadowInfo.x, 0.0).g*0.5 + 0.5); return v*cloudShadow(p);`}
        }
        void main(){
          vec4 t = texture2D(tDome, vUv); vec3 n = t.rgb*2.0 - 1.0; n.xz = vec2(n.x*vRot.x - n.z*vRot.y, n.x*vRot.y + n.z*vRot.x); n.y *= vRot.z; n = normalize(n);
          // light on the big form, wobbled by a slow hand; creases fall into shade first. Clouds are always painted with the light from the side: seen from above they would be flat paper otherwise
          // and never quite from behind the painter: when the sun stands at his back the light swings round to the side it is on, one turn for the whole picture
          float lh = max(length(uCelDir.xz), 1e-3); vec2 S = uCelDir.xz/lh, F = -vec2(viewMatrix[0][2], viewMatrix[2][2]); F /= max(length(F), 1e-3); vec2 side = vec2(-F.y, F.x); side *= dot(side, S) < 0.0 ? -1.0 : 1.0; S = normalize(mix(S, side, 0.75*smoothstep(0.15, 0.95, -dot(S, F))));
          vec3 L = normalize(vec3(S, min(uCelDir.y/lh, 0.46)).xzy);
          float hand = textureLod(tNoise, vP.xz*0.045 + vP.y*0.06, 1.0).r - 0.5, d = dot(n, L)*0.86 + 0.30*(t.a - 0.55) + 0.14*(vH - 0.45) + 0.08*hand, vis = seaShade(vP); d = min(d, mix(-0.4, 1.0, vis));
          float w = max(fwidth(d)*0.8, 0.012), a = smoothstep(0.60 - w, 0.60 + w, d), b = smoothstep(0.24 - w, 0.24 + w, d);
          float gold = uPkAir.w, night = uPkAir.x; vec3 lit = vec3(0.90, 0.905, 0.92)*uCelKey, low = mix(celShade(vec3(0.84, 0.83, 0.95), 0.3), uPkShade*vec3(0.93, 0.90, 1.04), 0.35);
          vec3 mid = mix(low, lit, 0.62)*mix(vec3(1.02, 0.965, 1.02), vec3(1.10, 0.91, 0.94), gold);   // cream and lilac meet in a rosy half-tone
          low = mix(low, uPkMid*0.86, 0.40*smoothstep(-2.4, -5.4, vP.y)); vec3 c = mix(low, mix(mid, lit, a), b); c *= 1.0 - 0.10*smoothstep(0.42, 0.16, t.a);
          // the storm takes the cream out of it
          c = mix(c, c*vec3(0.52, 0.54, 0.74), uSwell);
          float l = max(vGlow.r, max(vGlow.g, vGlow.b)); if (l > 0.003) c += mix(lit, low, 0.4)*vGlow*(0.55 + 0.45*smoothstep(0.02, 0.3, t.a));
          gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
        }`,
    });
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'aRad', 'aAt', 'aHow']) g.setAttribute(k, geo.getAttribute(k)); g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'cloud sea'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.userData.noFit = true; this.mesh.matrixAutoUpdate = false;
  }
  update(dt: number): void {
    this.clock += dt * this.pace; const u = this.mat.uniforms; u.uClock.value = this.clock; u.uSwell.value = this.swell;
    for (let i = 0; i < N_GLOW; i++) { const g = this.glows[i]; (u.uGlowAt.value[i] as THREE.Vector4).set(g.x, g.y, g.z, Math.max(0.1, g.r)); (u.uGlowCol.value[i] as THREE.Vector3).set(g.color.r, g.color.g, g.color.b).multiplyScalar(g.k); }
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); this.atlas.dispose(); }
}
