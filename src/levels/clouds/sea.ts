/**
 * The cloud sea. A slowly boiling heightfield of cotton puffs, lit once in texture space (long soft self-shadows, hollows, the islands' shadows, lamps buried inside),
 * then ray-marched as a real volume at half resolution and laid over the picture with a depth-aware upsample.
 *   per frame: heights (320²) → light (320², 2 targets) → march (½ res) → composite. Constant cost, one draw call in the scene.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { Pass, makeRT } from '@/render/fsq';
import { SKY_GLSL, SKY_UNIFORMS } from '@/render/sky';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { damp } from '@/core/math';
import { ISLETS, shore } from './land';

/** world half-size covered by the cloud textures */
export const SPAN = 31;
/** underside of the cloud, the enamel star chart below it, and the highest any puff can reach */
export const CLOUD_LOW = -5.35, CHART_Y = -6.7, CLOUD_TOP = 0.15;
const N_GLOW = 12, N_WELL = 6;

const HEAD = /* glsl */`
#define SPAN ${SPAN.toFixed(1)}
#define LOW ${CLOUD_LOW.toFixed(3)}
#define TOP ${CLOUD_TOP.toFixed(3)}
#define sat(x) clamp(x, 0.0, 1.0)
vec2 cuv(vec2 p){ return p/(2.0*SPAN) + 0.5; }
`;

/** 32³ tiling: r = cauliflower (inverted cells, two sizes), g = soft fbm for wisps */
export function puffTexture(): THREE.Data3DTexture {
  const n = 32, d = new Uint8Array(n * n * n * 2); const h = (x: number, y: number, z: number, s: number): number => { let q = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(s, 1274126177); q = Math.imul(q ^ (q >>> 13), 1103515245); q ^= q >>> 16; return (q >>> 0) / 4294967296; };
  const cells = (p: number, s: number): ((x: number, y: number, z: number) => number) => {
    const C = new Float32Array(p * p * p * 3); for (let z = 0, i = 0; z < p; z++) for (let y = 0; y < p; y++) for (let x = 0; x < p; x++) for (let k = 0; k < 3; k++) C[i++] = 0.12 + 0.76 * h(x, y, z, s + k);
    return (x, y, z) => { const X = x * p, Y = y * p, Z = z * p, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z); let m = 9; for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = ((((zi + c + p) % p) * p + ((yi + b + p) % p)) * p + ((xi + a + p) % p)) * 3, dx = xi + a + C[i] - X, dy = yi + b + C[i + 1] - Y, dz = zi + c + C[i + 2] - Z, q = dx * dx + dy * dy + dz * dz; if (q < m) m = q; } return 1 - Math.min(1, Math.sqrt(m)); };
  };
  const a = cells(4, 1), b = cells(8, 11); const L = (p: number, s: number): ((x: number, y: number, z: number) => number) => (x, y, z) => { const X = x * p, Y = y * p, Z = z * p, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z), f = (t: number): number => t * t * (3 - 2 * t), u = f(X - xi), v = f(Y - yi), w = f(Z - zi), g = (i: number, j: number, k: number): number => h((xi + i) % p, (yi + j) % p, (zi + k) % p, s), m = (p0: number, p1: number, t: number): number => p0 + (p1 - p0) * t; return m(m(m(g(0, 0, 0), g(1, 0, 0), u), m(g(0, 1, 0), g(1, 1, 0), u), v), m(m(g(0, 0, 1), g(1, 0, 1), u), m(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  const c = L(4, 31), e = L(8, 37), k = L(16, 41); let i = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n, Y = y / n, Z = z / n; d[i++] = Math.max(0, Math.min(255, (a(X, Y, Z) * 0.68 + b(X, Y, Z) * 0.32 - 0.14) * 1.32 * 255)); d[i++] = Math.max(0, Math.min(255, ((c(X, Y, Z) * 0.5 + e(X, Y, Z) * 0.3 + k(X, Y, Z) * 0.2 - 0.5) * 1.7 + 0.5) * 255)); }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** distance to the nearest shore, for clouds lapping at the roots */
function shoreTexture(): THREE.DataTexture {
  const n = 96, d = new Float32Array(n * n), hf = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n * 2 - 1) * SPAN, z = ((j + 0.5) / n * 2 - 1) * SPAN; let v = shore(x, z); for (const q of ISLETS) v = Math.min(v, Math.hypot(x - q.x, z - q.z) - q.r); d[j * n + i] = v; }
  for (let i = 0; i < d.length; i++) hf[i] = THREE.DataUtils.toHalfFloat(d[i]); const t = new THREE.DataTexture(hf, n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const HEIGHTS = /* glsl */`${HEAD}
uniform float uT, uSwell, uThin; uniform vec2 uDrift; uniform sampler2D tNoise, tShore; uniform vec4 uWell[${N_WELL}]; uniform vec4 uTuck[4];
vec3 hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
/** a heap of soft balls: smooth maximum of caps on jittered, slowly circling centres */
float puffs(vec2 p, float t){
  vec2 c = floor(p); float s = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = c + vec2(x, y); vec3 h = hash(g); float a = 6.2832*h.z + t*(0.6 + 0.8*h.x);
    vec2 o = g + 0.5 + (h.xy - 0.5)*0.66 + 0.15*vec2(cos(a), sin(a*1.13)) - p; float r = 0.60 + 0.34*fract(h.z*7.3) + 0.05*sin(a*0.7);
    float b = max(0.0, 1.0 - dot(o, o)/(r*r)); b = sqrt(b)*r*1.1*(0.75 + 0.25*h.y); b *= b; b *= b; s += b*b;
  }
  return pow(s, 0.125);
}
void main(){
  vec2 p = (vUv*2.0 - 1.0)*SPAN; float sd = textureLod(tShore, vUv, 0.0).r;
  vec2 w = (textureLod(tNoise, p*0.011 + uT*0.0006, 0.0).rg - 0.5)*5.0; vec2 q = p + w - uDrift;
  float n0 = textureLod(tNoise, (p - uDrift*0.7)*0.0125, 1.0).r*0.6 + textureLod(tNoise, (p - uDrift*1.2)*0.027 + 0.4, 1.0).a*0.4;
  float b1 = puffs(q/6.4, uT*0.10), b2 = puffs((q + uDrift*0.12)/3.5 + 17.3, uT*0.17), b3 = puffs((q - uDrift*0.10)/1.9 - 9.1, uT*0.27);
  float h = -4.65 + 1.1*(n0 - 0.5) + 2.5*b1*(0.7 + 0.6*n0) + 2.0*b2*(0.5 + 0.55*b1) + 0.62*b3*(0.25 + 0.9*b2);
  h += uSwell*(0.35 + 0.55*b1);
  // it laps at the roots: slow rings run in toward every shore
  float nr = exp(-max(sd, 0.0)*max(sd, 0.0)/5.0); h += nr*(0.42 + 0.26*sin(sd*1.7 + uT*0.42 + n0*9.0));
  { float m = ${(CLOUD_TOP - 0.3).toFixed(2)} - 0.4*nr, k = 0.9, e = sat(0.5 + 0.5*(m - h)/k); h = mix(m, h, e) - k*e*(1.0 - e); }
  // breaks in the cover, where the chart shows through
  float wob = (b1 - 0.45)*1.9 + (b2 - 0.5)*0.8 + (b3 - 0.5)*0.3, cov = 1.0; for (int i = 0; i < ${N_WELL}; i++) { vec4 k = uWell[i]; if (k.w <= 0.0) continue; float d = length((p - k.xy)*vec2(1.0, 1.25)) + wob, R = k.z*(1.0 + 0.35*uThin); cov *= 1.0 - k.w*(1.0 - smoothstep(R*0.55, R*1.5, d)); }
  // after dark the cover thins, draws in from the rim and tears
  cov *= 1.0 - 0.9*uThin*smoothstep(0.61, 0.75, textureLod(tNoise, (p - uDrift*0.5)*0.021 + vec2(0.13, 0.7), 1.0).r - 0.05*wob);
  // tucked down where something hangs or swims in it
  for (int i = 0; i < 4; i++) { vec4 k = uTuck[i]; if (k.z <= 0.0) continue; float d = length(p - k.xy)/k.z; h -= k.w*exp(-d*d); }
  // the rolled edge
  float r = length(p) + (b1 - 0.5)*1.5 + (b2 - 0.5)*0.8 + (b3 - 0.5)*0.35, e = sat((r - 24.9 + uThin*(3.3 + 2.2*(textureLod(tNoise, p*0.02 + vec2(0.5, 0.0), 1.0).a - 0.5)))/3.1), pr = sqrt(max(0.0, 1.0 - e*e))*cov; cov = pr;
  float low = LOW + (1.0 - pr)*1.15 + 0.25*b2; h = low + (h - low)*pr;
  o = vec4(h, low, b2*0.6 + b3*0.4, e >= 1.0 ? 0.0 : cov);
}`;

const LIGHT = /* glsl */`${HEAD}${SUN_SHADOW_GLSL}
layout(location = 1) out vec4 o1;
uniform sampler2D tH; uniform float uTexel; uniform vec4 uGlowP[${N_GLOW}]; uniform vec3 uGlowC[${N_GLOW}];
float H(vec2 p){ return textureLod(tH, cuv(p), 0.0).r; }
void main(){
  vec2 p = (vUv*2.0 - 1.0)*SPAN; float h = textureLod(tH, vUv, 0.0).r;
  float lx = max(length(uSunDir.xz), 1e-3), te = max(uSunDir.y, 0.10)/lx; vec2 L = uSunDir.xz/lx;
  // how high the shade of everything sunward reaches here
  float S = h, t = 0.16; for (int i = 0; i < 20; i++) { float k = H(p + L*t) - t*te; float w = 0.10 + 0.035*t, f = sat(0.5 + 0.5*(k - S)/w); S = mix(S, k, f) + w*f*(1.0 - f); t = t*1.19 + 0.13; }
  // open sky: compare with the neighbourhood, two rings
  float hb = 0.0; for (int i = 0; i < 12; i++) { float a = float(i)*2.39996, r = i < 5 ? 0.75 : 2.1; hb += H(p + vec2(cos(a), sin(a))*r); } hb /= 12.0;
  // the islands' shadows, wide and soft
  float v = 0.0; for (int i = 0; i < 9; i++) { float a = float(i)*2.39996 + 0.7, r = 0.28*sqrt(float(i)); v += sunShadowHard(vec3(p.x + cos(a)*r, h + 0.1, p.y + sin(a)*r)); } v = v/9.0*mix(1.0, cloudShadow(vec3(p.x, h, p.y)), 0.6);
  float e = uTexel*1.5; vec2 g = vec2(H(p + vec2(e, 0.0)) - H(p - vec2(e, 0.0)), H(p + vec2(0.0, e)) - H(p - vec2(0.0, e)))/(2.0*e);
  vec3 G = vec3(0.0); for (int i = 0; i < ${N_GLOW}; i++) { vec4 k = uGlowP[i]; if (k.w <= 0.0) continue; vec2 d = p - k.xz; float q = dot(d, d)/(k.w*k.w); if (q > 6.0) continue; float a = exp(-q*1.6)*0.45 + 0.55/(1.0 + q*22.0)*exp(-q*0.8); G += uGlowC[i]*a; }
  o = vec4(S, v, -g/sqrt(1.0 + dot(g, g))); o1 = vec4(G, hb);
}`;

const MARCH = /* glsl */`${HEAD}${SKY_GLSL}
layout(location = 1) out vec4 o1;
uniform sampler2D tH, tL, tG, tOpaqueDepth; uniform highp sampler3D tPuff; uniform mat4 uInvView; uniform vec4 uProj; uniform vec3 uCamPos, uSunDir, uSunColor; uniform vec2 uDrift, uLoSize; uniform float uT, uThin, uGlowK;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float lin(float z){ float n = uProj.z, f = uProj.w; return n*f/(f - z*(f - n)); }
void main(){
  // the farthest or the nearest of the block, in a checkerboard: the upsample always finds a match
  ivec2 fs = textureSize(tOpaqueDepth, 0), px = ivec2(gl_FragCoord.xy); vec2 st = vec2(fs)/uLoSize; ivec2 a = ivec2(vec2(px)*st), m = fs - 1; ivec2 s2 = max(ivec2(st) - 1, ivec2(0));
  float z0 = texelFetch(tOpaqueDepth, min(a, m), 0).r, z1 = texelFetch(tOpaqueDepth, min(a + ivec2(s2.x, 0), m), 0).r, z2 = texelFetch(tOpaqueDepth, min(a + ivec2(0, s2.y), m), 0).r, z3 = texelFetch(tOpaqueDepth, min(a + s2, m), 0).r;
  float dz = ((px.x + px.y) & 1) == 0 ? max(max(z0, z1), max(z2, z3)) : min(min(z0, z1), min(z2, z3)); float zl = lin(dz);
  vec3 vd = vec3((vUv*2.0 - 1.0)*uProj.xy, -1.0); float vl = length(vd); vec3 rd = mat3(uInvView)*(vd/vl), ro = uCamPos; float tEnd = zl*vl;
  o = vec4(0.0); o1 = vec4(zl, 1e4, 0.0, 0.0);
  // slab and drum
  float ry = abs(rd.y) < 1e-4 ? -1e-4 : rd.y; float ta = (TOP - ro.y)/ry, tb = (LOW - ro.y)/ry, t0 = max(min(ta, tb), 0.0), t1 = max(ta, tb);
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - 29.4*29.4, D = B*B - A*C; if (D <= 0.0) return; D = sqrt(D); t0 = max(t0, (-B - D)/A); t1 = min(min(t1, (-B + D)/A), tEnd); if (t1 <= t0) return;
  float cs = dot(rd, uSunDir), fw = pow(0.5 + 0.5*cs, 5.0); vec3 sunE = uSunColor*0.3183, sky = skyIrradiance(vec3(0.0, 1.0, 0.0))*0.3183, side = skyIrradiance(normalize(vec3(-rd.x, 0.25, -rd.z)))*0.3183;
  const vec3 LW = vec3(0.3, 0.55, 0.15); float lu = dot(sky, LW), ls = dot(sunE, LW); vec3 grey = vec3(1.0, 0.98, 1.09)*lu, lean = vec3(uSunDir.xz/(max(length(uSunDir.xz), 1e-3)*1.35), 0.67).xzy;
  float hz = sqrt(A)*1.35 + abs(rd.y), pd = 0.0, pt = t0, tin = t0, fine = t0*0.0022; float t = t0 + ign(gl_FragCoord.xy)*0.10, T = 1.0, wd = 0.0, ws = 0.0, front = 1e4; vec3 c = vec3(0.0); vec3 dr = vec3(uDrift.x, uT*0.035, uDrift.y);
  for (int i = 0; i < STEPS + 14; i++) {
    if (t >= t1 || T < 0.02) break;
    vec3 p = ro + rd*t; vec2 uv = cuv(p.xz); vec4 h = textureLod(tH, uv, 0.0); float up = p.y - h.r;
    // the last strides are long, and whatever they meet is taken for solid: no holes on the far side
    bool last = i >= STEPS;
    if (last) { if (up > 0.1) { t += max(0.2 + t*0.004, up/hz*1.9); continue; } if (h.a < 0.3) break; }
    else if (up > 0.34 || p.y < h.g - 0.25 || h.a < 0.01) { pd = -max(up, 0.01); pt = t; t += max(0.12 + t*0.0022, up > 0.0 ? (up - 0.30)/hz : 0.22); continue; }
    vec3 q = (p - dr)*0.21; vec2 n = textureLod(tPuff, q, 0.0).rg; float n2 = textureLod(tPuff, q*3.1 + 0.31, 0.0).r;
    float f = n.r*0.7 + n2*0.3, dn = last ? 1.0 : min(-up, (p.y - h.g)*1.4) + (f - 0.52)*0.5 - (1.0 - h.a)*0.25 + (n.g - 0.5)*0.10;
    // step back to where the wool begins, or the strides show as contour lines
    if (!last && pd < 0.0 && dn > 0.0) { t = tin = mix(pt, t, pd/(pd - dn)) + 0.01; pd = 0.0; continue; } if (dn < -0.06) pd = dn; pt = t;
    float ds = 0.12 + fine + 0.07*min(-min(up, 0.0), 1.2);
    if (dn > 0.0) {
      float k = smoothstep(0.0, 0.20, dn), al = last ? 1.0 : 1.0 - exp(-k*18.0*ds*(0.3 + 0.7*h.a));
      vec4 l = textureLod(tL, uv, 0.0), g = textureLod(tG, uv, 0.0);
      vec3 N = vec3(l.z, 0.0, l.w); N.y = sqrt(max(0.0, 1.0 - dot(N.xz, N.xz)));
      float nl = textureLod(tPuff, q + uSunDir*0.05, 0.0).r, dl = sat(0.5 + (n.r - nl)*2.2);          // each puff has its own lit side
      float over = max(l.x - p.y, 0.0), dp = max(over + (0.5 - f)*0.22, 0.0);
      float lam = sat(dot(N, uSunDir)*0.95 + 0.05), sh = 0.55*exp(-2.0*dp) + 0.45*exp(-0.55*dp);
      float edge = exp(-3.2*dp)*(1.0 - k*0.55), cr = exp(-max(g.a - p.y + 0.05, 0.0)*1.25), ao = cr*exp(-max(-up, 0.0)*0.25);   // thin places let the light through; creases keep it out
      // even in the shade of an island a little sun gets through, and the sky is brighter on its side: that is what keeps the billows round
      vec3 s = sunE*(0.26 + 0.74*l.y)*(sh*lam*mix(0.86, 1.12, dl)*mix(0.62, 1.36, cr) + edge*fw*3.0); float dome = 0.80 + 0.42*dot(N, lean);
      // light wanders about inside a cloud, so its hollows go blue and violet, never brown and never dark
      vec3 open = mix(mix(side, sky, 0.60 + 0.40*N.y), grey, 0.35)*1.3 + sunE*(0.05 + 0.11*l.y), hollow = vec3(0.68, 0.76, 1.06)*(lu*0.95 + ls*(0.07 + 0.09*l.y));
      vec3 am = mix(hollow, open*dome, ao)*(0.92 + 0.16*f);
      vec3 gl = g.rgb*uGlowK*(0.22 + 0.95*(1.0 - exp(-over*1.5)))*mix(1.12, 0.84, f);
      vec3 col = s + am + gl; if (front > 9e3) front = t;
      c += T*al*col; ws += T*al; wd += T*al*t; T *= 1.0 - al;
    }
    t += pd < 0.0 ? ds : min(ds, 0.045 + 0.6*(t - tin));
  }
  // by day a gap looks down into pale blue air; at night it is clear, for the stars
  if (T > 0.01) { float rr = length(ro.xz + rd.xz*0.5*(t0 + t1)), a = (1.0 - exp(-0.55*(t1 - t0)*abs(rd.y)))*(1.0 - 0.65*smoothstep(24.5, 28.5, rr))*(1.0 - uThin); if (a > 0.004) { c += T*a*vec3(0.64, 0.82, 1.08)*(lu*1.25 + ls*0.13); T *= 1.0 - a; if (ws <= 0.0) { front = t1*0.998; wd = front; ws = 1.0; } } }
  float al = 1.0 - T; if (al > 0.97) { c /= al; al = 1.0; c *= al; } o = vec4(c, al); o1 = vec4(zl, ws > 0.0 ? mix(front, wd/ws, 0.5)/vl : 1e4, 0.0, 0.0);
}`;

export interface Glow { x: number; y: number; z: number; r: number; color: THREE.Color; /** 0 = off */ k: number }
export class CloudSea {
  readonly mesh: THREE.Mesh; readonly glows: Glow[] = [];
  /** breaks in the cover: [x, z, radius, 0..1] */
  readonly wells = Array.from({ length: N_WELL }, () => new THREE.Vector4()); readonly tucks = Array.from({ length: 4 }, () => new THREE.Vector4());
  /** heave of the whole sea, units */ swell = 0; /** 1 = normal pace */ pace = 1; /** 0 a full sea … 1 drawn back from the rim and torn, so that the chart shows */ thin = 0;
  /** height map for others: r = top, g = underside, a = cover; uv = xz/(2·SPAN)+0.5 */
  readonly uHeight: THREE.IUniform<THREE.Texture | null> = { value: null };
  private rtH: THREE.WebGLRenderTarget; private rtL: THREE.WebGLRenderTarget; private lo: THREE.WebGLRenderTarget; private pH: Pass; private pL: Pass; private pM: Pass; private mat: THREE.ShaderMaterial; private t = 40; private drift = new THREE.Vector2(); private off: () => void; private size = new THREE.Vector2(); private frame = 0; private eased = 0; private div: number; private textures: THREE.Texture[];
  constructor(readonly engine: Engine) {
    const q = engine.quality.name, res = q === 'low' ? 192 : q === 'medium' ? 256 : 320; this.div = q === 'ultra' ? 1.5 : 2;
    this.rtH = makeRT({ name: 'cloudH' }); this.rtH.setSize(res, res); this.rtL = makeRT({ name: 'cloudL', count: 2 }); this.rtL.setSize(res, res); this.lo = makeRT({ name: 'cloudLo', count: 2 }); this.uHeight.value = this.rtH.texture;
    this.lo.textures[1].minFilter = this.lo.textures[1].magFilter = THREE.NearestFilter; this.lo.textures[0].minFilter = this.lo.textures[0].magFilter = THREE.NearestFilter;
    const puff = puffTexture(), sh = shoreTexture(); this.textures = [puff, sh]; for (let i = 0; i < N_GLOW; i++) this.glows.push({ x: 0, y: -3, z: 0, r: 0, color: new THREE.Color(), k: 0 });
    this.pH = new Pass('cloudHeights', HEIGHTS, { uT: { value: 0 }, uSwell: { value: 0 }, uThin: { value: 0 }, uDrift: { value: this.drift }, tNoise: U.tNoise, tShore: { value: sh }, uWell: { value: this.wells }, uTuck: { value: this.tucks } });
    this.pL = new Pass('cloudLight', LIGHT, { ...SUN_SHADOW_UNIFORMS, tH: { value: this.rtH.texture }, uTexel: { value: (2 * SPAN) / res }, uGlowP: { value: this.glows.map(() => new THREE.Vector4()) }, uGlowC: { value: this.glows.map(() => new THREE.Vector3()) } });
    const cam = engine.camera; this.pM = new Pass('cloudMarch', MARCH, { ...SKY_UNIFORMS, tH: { value: this.rtH.texture }, tL: { value: this.rtL.textures[0] }, tG: { value: this.rtL.textures[1] }, tOpaqueDepth: U.tOpaqueDepth, tPuff: { value: puff }, uInvView: { value: cam.matrixWorld }, uProj: { value: new THREE.Vector4() }, uCamPos: U.uCamPos, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uDrift: { value: this.drift }, uLoSize: { value: this.size }, uT: this.pH.u.uT, uThin: this.pH.u.uThin, uGlowK: { value: 1 } }, { STEPS: q === 'low' ? 32 : q === 'medium' ? 48 : 58 });
    this.mat = new THREE.ShaderMaterial({
      name: 'cloudSea', glslVersion: THREE.GLSL3, transparent: true, depthTest: true, depthWrite: true, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
      uniforms: { t0: { value: this.lo.textures[0] }, t1: { value: this.lo.textures[1] }, tOpaqueDepth: U.tOpaqueDepth, uNF: { value: new THREE.Vector2() } },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`precision highp float; layout(location = 0) out vec4 o; uniform sampler2D t0, t1, tOpaqueDepth; uniform vec2 uNF;
        float lin(float z){ return uNF.x*uNF.y/(uNF.y - z*(uNF.y - uNF.x)); }
        void main(){
          ivec2 px = ivec2(gl_FragCoord.xy), fs = textureSize(tOpaqueDepth, 0), ls = textureSize(t0, 0); float zc = lin(texelFetch(tOpaqueDepth, px, 0).r), zf = zc;
          for (int i = 0; i < 4; i++) zf = max(zf, lin(texelFetch(tOpaqueDepth, clamp(px + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0), ivec2(0), fs - 1), 0).r));
          vec2 u = (vec2(px) + 0.5)/vec2(fs)*vec2(ls) - 0.5; ivec2 b = ivec2(floor(u)); vec2 f = u - vec2(b);
          // front of the cloud here, whatever hides it
          float fr = 1e4; for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) { vec4 d = texelFetch(t1, clamp(b + ivec2(i, j), ivec2(0), ls - 1), 0); if (d.y < 9e3) fr = min(fr, d.y); }
          if (fr > 9e3) discard; float z = zc < fr - 0.02 ? zf : zc;
          vec4 s = vec4(0.0); float w = 1e-6, dd = 0.0, dw = 1e-6;
          for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) { ivec2 c = clamp(b + ivec2(i, j), ivec2(0), ls - 1); vec4 d = texelFetch(t1, c, 0); vec2 e = vec2(i, j) - f; float g = exp(-dot(e, e)*0.85), r = min(d.x, 1e3) - min(z, 1e3);
            // what counts is whether both rays end before, inside or behind the cloud
            float k = g/(0.02 + min(abs(r), d.y < 9e3 && d.x > d.y + 1.2 && z > d.y + 1.2 ? 0.0 : 9.0)); s += texelFetch(t0, c, 0)*k; w += k; if (d.y < 9e3) { dd += d.y*k; dw += k; } }
          s /= w; if (s.a < 0.004) discard; o = s; float dz = s.a > 0.5 ? dd/dw : fr; dz = max(dz, uNF.x*1.01);
          gl_FragDepth = clamp((uNF.y - uNF.x*uNF.y/dz)/(uNF.y - uNF.x), 0.0, 1.0);
        }`,
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'cloudSea'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -20; this.mesh.layers.set(LAYER.REFRACT);
    this.mesh.onBeforeRender = (r) => this.march(r);
    const pre = (r: THREE.WebGLRenderer): void => this.simulate(r); engine.preRender.add(pre); this.off = () => engine.preRender.delete(pre);
  }
  update(dt: number): void { this.t += Math.min(dt, 0.5) * this.pace; this.eased = damp(this.eased, this.swell, 2.2, dt); const k = Math.min(dt, 0.5) * this.pace * (0.10 + 0.16 * U.uWind.value.z); this.drift.x += U.uWind.value.x * k; this.drift.y += U.uWind.value.y * k; }
  /** heights and light in texture space; the light may lag one frame */
  private simulate(r: THREE.WebGLRenderer): void {
    if (this.engine.quality.name === 'low' && this.frame++ % 2) return; const h = this.pH.u, l = this.pL.u; h.uT.value = this.t; h.uSwell.value = this.eased; h.uThin.value = this.thin; let n = 0;
    for (let i = 0; i < N_GLOW; i++) { const g = this.glows[i], P = (l.uGlowP.value as THREE.Vector4[])[i], C = (l.uGlowC.value as THREE.Vector3[])[i]; const on = g.k > 0.002; P.set(g.x, g.y, g.z, on ? g.r : 0); C.set(g.color.r * g.k, g.color.g * g.k, g.color.b * g.k); n += on ? 1 : 0; } void n;
    this.pH.render(r, this.rtH); this.pL.render(r, this.rtL);
  }
  private march(r: THREE.WebGLRenderer): void {
    const w = Math.ceil(U.uResolution.value.x / this.div), h = Math.ceil(U.uResolution.value.y / this.div); if (w !== this.lo.width || h !== this.lo.height) this.lo.setSize(w, h); this.size.set(w, h);
    const c = this.engine.camera, th = Math.tan((c.fov * Math.PI) / 360) / c.zoom; (this.pM.u.uProj.value as THREE.Vector4).set(th * c.aspect, th, c.near, c.far); (this.mat.uniforms.uNF.value as THREE.Vector2).set(c.near, c.far);
    const old = r.getRenderTarget(); this.pM.render(r, this.lo); r.setRenderTarget(old);
  }
  /** GLSL for other materials: how much of the light is taken by the cloud above a point */
  dispose(): void { this.off(); for (const x of [this.rtH, this.rtL, this.lo, this.pH, this.pL, this.pM, this.mat, this.mesh.geometry, ...this.textures]) x.dispose(); }
}
