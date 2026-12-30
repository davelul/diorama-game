/** The one shader patch behind every kit surface. Preset parameters live in a small float texture (8 texels per surface row). */
import * as THREE from 'three';
import type { Patch } from '@/render/patch';
import { forge } from '../textures';
import { SURFACES, TOPS, TOP_KINDS, type SurfaceDef, type TopKind } from './surfaces';

export const ROWS = 256, COLS = 8, TOP_ROW = 248;
const data = new Float32Array(ROWS * COLS * 4);
export const paramTex = new THREE.DataTexture(data, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType);
paramTex.magFilter = paramTex.minFilter = THREE.NearestFilter; paramTex.generateMipmaps = false; paramTex.needsUpdate = true;

const ids = new Map<string, number>(); let next = 0;
const c = new THREE.Color();
const put = (row: number, col: number, x: number, y: number, z: number, w: number): void => { const o = (row * COLS + col) * 4; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = w; };

/** Register (or look up) a surface; returns its row in the parameter table. Overrides create a derived surface. */
export function surfaceId(name: string, over?: Partial<SurfaceDef>): number {
  const key = over && Object.keys(over).length ? name + JSON.stringify(over) : name;
  const old = ids.get(key); if (old !== undefined) return old;
  const base = SURFACES[name]; if (!base) throw new Error(`kit: unknown surface "${name}". Known: ${Object.keys(SURFACES).join(', ')}`);
  const s: SurfaceDef = { ...base, ...over }; const id = next++; if (id >= TOP_ROW) throw new Error('kit: too many surface variants (use part colour/wear/top options instead of overrides)');
  const t = forge.def(s.tex), k = s.tile ?? 1; const end = s.end ? forge.layer(s.end) : -1;
  put(id, 0, forge.layer(s.tex), end, 1 / (t.tile[0] * k), 1 / (t.tile[1] * k));
  put(id, 1, (t.range ?? 1) * (s.normal ?? 1), s.metal ?? 0, s.coreMetal ?? 0, s.rough ?? 1);
  c.set(s.core ?? s.color); put(id, 2, c.r, c.g, c.b, s.coreRough ?? 0.8);
  put(id, 3, s.wear ?? 0, s.edge ?? 0, s.dirt ?? 0.3, s.sheen ?? 0);
  put(id, 4, s.emissive ?? 0, s.night ?? 0, s.flicker ?? 0, s.translucent ?? 0);
  c.set(s.dirtColor ?? '#4a4034'); put(id, 5, c.r, c.g, c.b, s.macro ?? 0.2);
  c.set(s.color); put(id, 6, c.r, c.g, c.b, s.roughAdd ?? 0);
  forge.need('macro'); paramTex.needsUpdate = true; ids.set(key, id); return id;
}
TOP_KINDS.forEach((k, i) => { const t = TOPS[k]; const row = TOP_ROW + i; put(row, 0, -1, 0, 0, 0); c.set(t.color); put(row, 1, c.r, c.g, c.b, t.sheen); put(row, 2, t.lo, t.hi, t.crevice, 0); });
/** kind → index used in vertex data (0 = follow the world default, 255 = never) */
export function topId(k: TopKind): number {
  if (k === 'none') return 255; const i = TOP_KINDS.indexOf(k); const t = TOPS[k]; const d = forge.def(t.tex);
  put(TOP_ROW + i, 0, forge.layer(t.tex), 1 / (d.tile[0] * t.tile), d.range ?? 1, t.rough); paramTex.needsUpdate = true; return i + 1;
}
/** World default dusting: x = kind id, y = amount, rgb override in uKitTopTint (a = use it) */
export const worldTop = { uKitTop: { value: new THREE.Vector4(0, 0, 0, 0) }, uKitTopTint: { value: new THREE.Vector4(1, 1, 1, 0) } };
/**
 * Dust every kit surface in the scene (including towers) that doesn't say otherwise — call once from `buildArt`.
 * Reset it in `dispose` with `setWorldTop('none')`.
 */
export function setWorldTop(kind: TopKind, amount = 0.7, color?: THREE.ColorRepresentation): void {
  const v = worldTop.uKitTop.value; v.set(kind === 'none' ? 0 : topId(kind), kind === 'none' ? 0 : amount, 0, 0);
  if (color !== undefined) { c.set(color); worldTop.uKitTopTint.value.set(c.r, c.g, c.b, 1); } else worldTop.uKitTopTint.value.w = 0;
}

export const macroLayer = (): number => forge.layer('macro');

/** Vertex attributes written by Batch (all optional; plain meshes fall back to `material.defaultAttributeValues`):
 *  color u8×4n  tint (√ encoded) + baked AO     aLoc f32×3  part-space texture coordinates (metric)
 *  aLN  i8×4n   part-space normal + wear offset aSurf u8×4   surface id, mode (0 plain,1 uv,2 triplanar,3 centred cap), top kind, top amount */
export function uberPatch(o: { sway?: boolean; cut?: boolean }, own: { uKitPlain: THREE.IUniform<THREE.Vector4>; uKitTint: THREE.IUniform<THREE.Vector4>; uKitPlainTop: THREE.IUniform<THREE.Vector4> }): Patch {
  return {
    key: `kit1${o.sway ? 's' : ''}${o.cut ? 'c' : ''}`,
    uniforms: { ...forge.uniforms, tKitP: { value: paramTex }, uKitMacro: { value: macroLayer() }, ...worldTop, ...own },
    vertexPars: /* glsl */`
      attribute vec4 color; attribute vec3 aLoc; attribute vec4 aLN; attribute vec4 aSurf; ${o.sway ? 'attribute vec4 aSway; vec3 kSwN; ' : ''}
      varying vec3 vKLoc; varying vec4 vKLN; varying vec4 vKCol; flat varying vec4 vKSurf;
      uniform vec4 uKitPlain, uKitTint, uKitPlainTop;
      ${o.sway ? /* glsl */`
      /** cloth: aSway.xyz = direction the waves travel × amplitude, w = freedom (0 pinned … 1 loose) */
      vec3 kitSway(vec3 p, vec3 n, out vec3 nn){
        float A = length(aSway.xyz) * aSway.w; vec3 T = normalize(aSway.xyz + 1e-5); vec3 wp = (modelMatrix * vec4(p, 1.0)).xyz; float g = 0.25 + uWind.z + uWind.w*(0.5 + 0.5*sin(uTime*0.9 + wp.x*0.13 + wp.z*0.1));
        float x = dot(p, T), ph = dot(floor(wp*0.2), vec3(1.7, 2.3, 0.9)), t = uTime*(2.2 + 2.6*g); float a = x*4.2 - t + ph, b = x*7.1 - t*1.63 + ph*1.3;
        float d = (sin(a) + 0.42*sin(b))*g, dd = (4.2*cos(a) + 0.42*7.1*cos(b))*g; nn = normalize(n - T*dd*A*0.8);
        vec3 wdir = (vec4(uWind.x, 0.0, uWind.y, 0.0)*modelMatrix).xyz; return p + n*d*A + wdir*A*g*0.5 - vec3(0.0, 1.0, 0.0)*A*A*0.4; }` : ''}`,
    vertexNormal: o.sway ? /* glsl */`kitSway(position, objectNormal, kSwN); objectNormal = kSwN;` : undefined,
    vertexPos: /* glsl */`
      ${o.sway ? 'transformed = kitSway(position, normal, kSwN);' : ''}
      if (aSurf.y < 0.5){ vKSurf = vec4(uKitPlain.x, uKitPlain.y, uKitPlainTop.xy); vKCol = vec4(sqrt(uKitTint.rgb*color.rgb), 1.0); vKLN = vec4(normal, uKitPlain.w); vKLoc = uKitPlain.y < 1.5 ? vec3(uv, 0.0)*uKitPlain.z : position*uKitPlain.z; }
      else { vKSurf = aSurf; vKCol = color; vKLN = aLN; vKLoc = aLoc; }
      #ifdef USE_INSTANCING
        vec3 io_ = instanceMatrix[3].xyz; if (vKSurf.y < 2.5) vKLoc += fract(sin(vec3(dot(io_, vec3(12.98, 78.23, 37.71)), dot(io_, vec3(39.34, 11.13, 83.15)), dot(io_, vec3(73.15, 52.23, 9.15))))*437.58)*7.0;
      #endif
`,
    fragPars: (o.cut ? '#define KIT_CUT\n' : '') + FRAG_PARS,
    fragColor: /* glsl */`kitSurface(diffuseColor);`,
    fragRough: /* glsl */`roughnessFactor = kR; metalnessFactor = kM;`,
    fragNormal: /* glsl */`
      vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
      #ifdef DOUBLE_SIDED
        det *= gl_FrontFacing ? 1.0 : -1.0;
      #endif
      vec3 sg = sign(det)*(kDH.x*r1 + kDH.y*r2); normal = normalize(abs(det)*normal - sg);`,
    fragEmissive: /* glsl */`totalEmissiveRadiance += kEm;`,
    fragLight: /* glsl */`
      float kao = kAO; reflectedLight.indirectDiffuse *= kao; float nvk = saturate(dot(normal, normalize(vViewPosition)));
      reflectedLight.indirectSpecular *= saturate(pow(nvk + kao, exp2(-16.0*kR - 1.0)) - 1.0 + kao); reflectedLight.directDiffuse *= mix(1.0, kao, 0.35); reflectedLight.directSpecular *= mix(1.0, kao, 0.6);
      float fz = pow(1.0 - nvk, 3.0)*kSh; reflectedLight.indirectDiffuse *= 1.0 + 2.5*fz; reflectedLight.directDiffuse *= 1.0 + 1.6*fz;
      if (kTr > 0.0){ float bk = saturate(-dot(normal, (viewMatrix*vec4(uSunDir, 0.0)).xyz)); reflectedLight.directDiffuse += diffuseColor.rgb*diffuseColor.rgb*uSunColor*bk*kTr*0.31831*1.6; }`,
  };
}

const FRAG_PARS = /* glsl */`
uniform highp sampler2DArray tKitA, tKitB; uniform highp sampler2D tKitP; uniform vec4 uKitTop, uKitTopTint; uniform float uKitMacro;
varying vec3 vKLoc; varying vec4 vKLN; varying vec4 vKCol; flat varying vec4 vKSurf;
float kR, kM, kAO, kSh, kTr; vec2 kDH; vec3 kEm;
void kitTap(vec2 uv, vec2 dx, vec2 dy, float layer, inout vec4 A, inout vec2 rh, out vec2 sl, float w){
  vec4 a = textureGrad(tKitA, vec3(uv, layer), dx, dy), b = textureGrad(tKitB, vec3(uv, layer), dx, dy); A += vec4(a.rgb*a.rgb*1.3, a.a)*w; rh += b.zw*w; sl = (b.xy*2.0 - 1.0)*w; }
void kitSurface(inout vec4 dc){
  int row = int(vKSurf.x + 0.5); vec4 P0 = texelFetch(tKitP, ivec2(0, row), 0), P1 = texelFetch(tKitP, ivec2(1, row), 0), P2 = texelFetch(tKitP, ivec2(2, row), 0), P3 = texelFetch(tKitP, ivec2(3, row), 0), P4 = texelFetch(tKitP, ivec2(4, row), 0), P5 = texelFetch(tKitP, ivec2(5, row), 0), P6 = texelFetch(tKitP, ivec2(6, row), 0);
  vec3 lx = dFdx(vKLoc), ly = dFdy(vKLoc), wx = dFdx(vWPos), wy = dFdy(vWPos), gn = normalize(vWNrm);
  vec4 A = vec4(0.0); vec2 rh = vec2(0.0), sl; vec3 g = vec3(0.0); vec2 T = P0.zw;
  if (vKSurf.y < 1.5){ kitTap(vKLoc.xy*T, lx.xy*T, ly.xy*T, P0.x, A, rh, sl, 1.0); g.xy = sl; }
  else {
    vec3 w = abs(normalize(vKLN.xyz)); w = w*w; w = w*w*w; w /= w.x + w.y + w.z; w = max(w - 0.04, 0.0); w /= w.x + w.y + w.z;
    if (w.z > 0.0){ kitTap(vKLoc.xy*T, lx.xy*T, ly.xy*T, P0.x, A, rh, sl, w.z); g.xy += sl; }
    if (w.y > 0.0){ kitTap(vKLoc.xz*T + vec2(0.37, 0.61), lx.xz*T, ly.xz*T, P0.x, A, rh, sl, w.y); g.xz += sl; }
    if (w.x > 0.0){ bool e = P0.y >= 0.0; vec2 Te = e ? vec2(1.0) : T.yx; vec4 A2 = vec4(0.0); kitTap(e ? vKLoc.zy + 0.5 : vKLoc.zy*Te + vec2(0.13, 0.29), lx.zy*Te, ly.zy*Te, e ? P0.y : P0.x, A2, rh, sl, w.x); A += A2; g.zy += e ? sl*(0.7/max(P1.x, 0.01)) : sl; }
  }
  // slope → screen-space height derivative, compensating for texture/mesh scale
  float ks = sqrt((dot(wx, wx) + dot(wy, wy))/max(dot(lx, lx) + dot(ly, ly), 1e-12)); kDH = vec2(dot(g, lx), dot(g, ly))*ks*P1.x;
  float h = rh.y, ao = vKCol.a; vec4 mc = texture(tKitA, vec3(vWPos.xz*0.043 + vWPos.y*vec2(0.031, 0.047), uKitMacro)); mc.rgb = mc.rgb*mc.rgb*1.3; vec4 mc2 = texture(tKitA, vec3((vWPos.xz + vWPos.yy)*0.21 + 0.3, uKitMacro)); mc2.rgb = mc2.rgb*mc2.rgb*1.3;
  // convex edges from the change of normal over the surface (bevels ≈ 25-60 per unit)
  vec3 nx = dFdx(gn), ny = dFdy(gn); float curv = (dot(nx, wx) + dot(ny, wy))/max(dot(wx, wx) + dot(wy, wy), 1e-9); float edge = smoothstep(5.0, 20.0, curv);
  float wt = P3.x + vKLN.w + edge*P3.y*(0.55 + 0.9*mc2.r) + (mc.g - 0.5)*0.5*min(P3.x*4.0, 1.0); wt = max(wt, 0.0);
  float m = P3.x + P3.y + max(vKLN.w, 0.0) > 0.001 ? smoothstep(wt - 0.05, wt + 0.05, A.a + 0.02) : 1.0; m = max(m, step(wt, 0.001));
  vec3 tint = vKCol.rgb*vKCol.rgb; tint = mix(vec3(dot(tint, vec3(0.3, 0.55, 0.15))), tint, P1.y > 0.5 ? 0.92 : 0.84) + 0.006; float lum = dot(A.rgb, vec3(0.33));
  float mv = (mc.r - 0.5)*0.75 + (mc2.g - 0.5)*0.5; vec3 coat = tint*A.rgb*(1.0 + mv*P5.a*1.1)*(1.0 + vec3(0.35, 0.02, -0.4)*(mc.b - 0.5)*P5.a);
  vec3 col = mix(P2.rgb*(0.45 + 0.62*lum)*(0.75 + 0.5*h), coat, m);
  float rgh = mix(P2.a*(0.7 + 0.6*rh.x), rh.x*P1.w + P6.a, m); rgh += (mc2.b - 0.5)*0.14*step(rgh, 0.95); kM = mix(P1.z, P1.y, m);
  float dirt = P3.z*saturate(smoothstep(0.46, 0.12, h)*0.75 + smoothstep(0.95, 0.35, ao)*(0.35 + 0.9*mc2.a) + smoothstep(0.62, 0.85, mc.a)*0.25)*(1.0 - 0.6*edge);
  col = mix(col, col*0.35 + P5.rgb*0.5*(0.4 + lum), dirt*0.85); rgh = mix(rgh, max(rgh, 0.8), dirt); kM *= 1.0 - 0.75*dirt;
  kSh = P3.w; kTr = P4.w; kAO = ao*mix(1.0, smoothstep(0.0, 0.5, h), 0.45);
  // paint/patina film has thickness: give chips a rim
  if (P1.y < 0.5 || P1.z != P1.y){ kDH += vec2(dFdx(m), dFdy(m))*0.006*step(0.02, wt); }
  // things lying on top: snow, moss, sand, dust…
  float tk = vKSurf.z, ta = vKSurf.w/255.0; if (tk < 0.5){ tk = uKitTop.x; ta = uKitTop.y; } if (tk > 0.5 && tk < 200.0 && ta > 0.0 && P4.x < 0.01){
    int tr = ${TOP_ROW} + int(tk + 0.5) - 1; vec4 T0 = texelFetch(tKitP, ivec2(0, tr), 0), T1 = texelFetch(tKitP, ivec2(1, tr), 0), T2 = texelFetch(tKitP, ivec2(2, tr), 0);
    float up = gn.y + (0.5 - h)*T2.z*0.6 + (mc2.r - 0.5)*0.55 + (1.0 - ao)*T2.z*0.35 - edge*0.12; float th = mix(1.25, T2.x, ta); float cov = smoothstep(th, th + (T2.y - T2.x)*0.7, up);
    if (cov > 0.0){ vec2 tuv = vWPos.xz*T0.y; vec4 a = textureGrad(tKitA, vec3(tuv, T0.x), wx.xz*T0.y, wy.xz*T0.y), b = textureGrad(tKitB, vec3(tuv, T0.x), wx.xz*T0.y, wy.xz*T0.y);
      cov = smoothstep(0.25, 0.6, cov*(0.75 + 0.5*b.w)); vec3 tc = a.rgb*a.rgb*1.3*(uKitTopTint.a > 0.5 && vKSurf.z < 0.5 ? uKitTopTint.rgb : T1.rgb)*(0.9 + 0.35*(mc2.g - 0.5) + 0.2*(mc.r - 0.5)); vec2 ts = (b.xy*2.0 - 1.0)*T0.z;
      col = mix(col, tc, cov); rgh = mix(rgh, b.z*T0.w, cov); kM *= 1.0 - cov; kSh = mix(kSh, T1.a, cov); kDH = mix(kDH, vec2(dot(ts, wx.xz), dot(ts, wy.xz)), cov*0.85) + vec2(dFdx(cov), dFdy(cov))*0.02; kAO = mix(kAO, sqrt(ao), cov); } }
  #ifdef KIT_CUT
    if (A.a < 0.5) discard;
  #endif
  kR = clamp(rgh, 0.04, 1.0); float fl = 1.0 - P4.z*(0.5 + 0.5*sin(uTime*11.0 + vKLoc.z*3.0 + vWPos.x*2.7)*sin(uTime*7.3 + vWPos.z*3.1)); kEm = tint*lum*P4.x*mix(1.0, uNight, P4.y)*fl;
  if (P4.x > 0.0) kEm *= 0.55 + 0.75*pow(saturate(dot(gn, normalize(cameraPosition - vWPos))), 1.5); dc.rgb *= col; }
`;
