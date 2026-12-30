/**
 * The one shader patch behind every kit surface: paint, not physics. Colour comes from the part (vertex colour, already with the painted gradient of its building),
 * the texture only says lighter, darker, warmer, line; light and shade are added by render/surface.ts. Preset parameters live in a small float texture (8 texels per surface row).
 */
import * as THREE from 'three';
import type { Patch } from '@/render/patch';
import { forge } from '../textures';
import { SURFACES, TOPS, TOP_KINDS, type SurfaceDef, type TopKind } from './surfaces';

export const ROWS = 256, COLS = 8, TOP_ROW = 248;
/** aEdge stores distances up to this many units */
export const EDGE_MAX = 32;
const data = new Float32Array(ROWS * COLS * 4);
export const paramTex = new THREE.DataTexture(data, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType);
paramTex.magFilter = paramTex.minFilter = THREE.NearestFilter; paramTex.generateMipmaps = false; paramTex.needsUpdate = true;

const ids = new Map<string, number>(); let next = 0;
const c = new THREE.Color();
const put = (row: number, col: number, x: number, y: number, z: number, w: number): void => { const o = (row * COLS + col) * 4; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = w; };

/** From the colour somebody asked for to the colour on the palette: a little clearer, mid-tones lighter, blacks lifted into a deep colour. Works in place on a linear colour. */
export function toPalette(q: THREE.Color): THREE.Color {
  const l = q.r * 0.2126 + q.g * 0.7152 + q.b * 0.0722, k = Math.pow(l + 0.004, 0.88) / (l + 0.004), hi = Math.max(q.r, q.g, q.b, 1e-4), lo = Math.min(q.r, q.g, q.b), h = q.r === hi && hi > lo ? (q.g - lo) / (hi - lo) : 1;
  // fired clay burns through in warm light: the reds that lean toward orange are held back
  const sm = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clay = sm(0.08, 0.15, h) * (1 - sm(0.28, 0.42, h)) * sm(0.7, 0.88, 1 - lo / hi), s = 1.03 - 0.26 * clay; const f = (x: number): number => Math.min(1, Math.max(0.004, (l + (x - l) * s) * k)); return q.setRGB(f(q.r), f(q.g), f(q.b));
}

/** Register (or look up) a surface; returns its row in the parameter table. Overrides create a derived surface. */
export function surfaceId(name: string, over?: Partial<SurfaceDef>): number {
  const key = over && Object.keys(over).length ? name + JSON.stringify(over) : name;
  const old = ids.get(key); if (old !== undefined) return old;
  const base = SURFACES[name]; if (!base) throw new Error(`kit: unknown surface "${name}". Known: ${Object.keys(SURFACES).join(', ')}`);
  const s: SurfaceDef = { ...base, ...over }; const id = next++; if (id >= TOP_ROW) throw new Error('kit: too many surface variants (use part colour/wear/top options instead of overrides)');
  const t = forge.def(s.tex), k = s.tile ?? 1; const end = s.end ? forge.layer(s.end) : -1;
  put(id, 0, forge.layer(s.tex), end, 1 / (t.tile[0] * k), 1 / (t.tile[1] * k));
  put(id, 1, s.tone ?? 1, s.line ?? 1, s.edge ?? 0.7, s.ink ?? 0.5);
  toPalette(c.set(s.core ?? s.color)); put(id, 2, c.r, c.g, c.b, s.coreMetal ?? 0);
  put(id, 3, s.rough ?? 1, s.metal ?? 0, s.wear ?? 0, s.macro ?? 1);
  put(id, 4, s.emissive ?? 0, s.night ?? 0, s.flicker ?? 0, s.translucent ?? 0);
  forge.need('wash'); paramTex.needsUpdate = true; ids.set(key, id); return id;
}
TOP_KINDS.forEach((k, i) => { const t = TOPS[k]; const row = TOP_ROW + i; put(row, 0, -1, 0, 0, 0); c.set(t.color); put(row, 1, c.r, c.g, c.b, t.tone); put(row, 2, t.lo, t.hi, t.drip, t.shade); });
/** kind → index used in vertex data (0 = follow the world default, 255 = never) */
export function topId(k: TopKind): number {
  if (k === 'none') return 255; const i = TOP_KINDS.indexOf(k); const t = TOPS[k]; const d = forge.def(t.tex);
  put(TOP_ROW + i, 0, forge.layer(t.tex), 1 / (d.tile[0] * t.tile), 0, 0); paramTex.needsUpdate = true; return i + 1;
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

export const washLayer = (): number => forge.layer('wash');

/** Vertex attributes written by Batch (all optional; plain meshes fall back to `material.defaultAttributeValues`):
 *  color u8×4n  tint (√ encoded) + baked AO     aLoc f32×3  part-space texture coordinates (metric)
 *  aLN  i8×4n   part-space normal + wear offset aSurf u8×4   surface id, mode (0 plain,1 uv,2 triplanar,3 centred cap), top kind, top amount
 *  aEdge u16×4n distance (units / EDGE_MAX) to the edges of the flat face: upper (light stroke), lower (dark stroke), both sides (faint); 1 = none */
export function uberPatch(o: { sway?: boolean; cut?: boolean }, own: { uKitPlain: THREE.IUniform<THREE.Vector4>; uKitTint: THREE.IUniform<THREE.Vector4>; uKitPlainTop: THREE.IUniform<THREE.Vector4> }): Patch {
  return {
    key: `kit2${o.sway ? 's' : ''}${o.cut ? 'c' : ''}`,
    uniforms: { ...forge.uniforms, tKitP: { value: paramTex }, uKitWash: { value: washLayer() }, ...worldTop, ...own },
    vertexPars: /* glsl */`
      attribute vec4 color; attribute vec3 aLoc; attribute vec4 aLN; attribute vec4 aSurf; attribute vec4 aEdge; ${o.sway ? 'attribute vec4 aSway; vec3 kSwN; ' : ''}
      varying vec3 vKLoc; varying vec4 vKLN; varying vec4 vKCol; varying vec4 vKEdge; varying vec2 vKW; flat varying vec4 vKSurf;
      uniform vec4 uKitPlain, uKitTint, uKitPlainTop;
      ${o.sway ? /* glsl */`
      /** cloth: aSway.xyz = direction the waves travel × amplitude, w = freedom (0 pinned … 1 loose). Gusts change how far it swings, never how fast: time × something that varies would shake a little more every minute */
      vec3 kitSway(vec3 p, vec3 n, out vec3 nn){
        float A = length(aSway.xyz) * aSway.w; vec3 T = normalize(aSway.xyz + 1e-5); vec3 wp = (modelMatrix * vec4(p, 1.0)).xyz; float g = 0.25 + uWind.z + uWind.w*(0.5 + 0.5*sin(uTime*0.9 + wp.x*0.13 + wp.z*0.1));
        float x = dot(p, T), ph = dot(wp, vec3(0.34, 0.46, 0.18)), t = uTime*4.2;
        #ifdef USE_INSTANCING
          ph += float(gl_InstanceID)*2.4;
        #endif
        float a = x*4.2 - t + ph, b = x*7.1 - t*1.63 + ph*1.3, c = x*11.3 - t*2.7 + ph*1.7, h = smoothstep(0.9, 2.0, g)*0.30;
        float d = (sin(a) + 0.42*sin(b) + h*sin(c))*g, dd = (4.2*cos(a) + 0.42*7.1*cos(b) + h*11.3*cos(c))*g; nn = normalize(n - T*dd*A*0.8);
        vec3 wdir = (vec4(uWind.x, 0.0, uWind.y, 0.0)*modelMatrix).xyz; return p + n*d*A + wdir*A*g*0.5 - vec3(0.0, 1.0, 0.0)*A*A*0.4; }` : ''}`,
    vertexNormal: o.sway ? /* glsl */`kitSway(position, objectNormal, kSwN); objectNormal = kSwN;` : undefined,
    vertexPos: /* glsl */`
      ${o.sway ? 'transformed = kitSway(position, normal, kSwN);' : ''}
      vec3 wp0 = position; vKEdge = aEdge*${EDGE_MAX.toFixed(1)};
      if (aSurf.y < 0.5){ vKSurf = vec4(uKitPlain.x, uKitPlain.y, uKitPlainTop.xy); vKCol = vec4(sqrt(uKitTint.rgb*color.rgb), 1.0); vKLN = vec4(normal, uKitPlain.w); vKLoc = uKitPlain.y < 1.5 ? vec3(uv, 0.0)*uKitPlain.z : position*uKitPlain.z; wp0 *= uKitPlain.z; }
      else { vKSurf = aSurf; vKCol = color; vKLN = aLN; vKLoc = aLoc; }
      #ifdef USE_INSTANCING
        /* by index, not position: moving instances must keep their texture */ vec3 ofs = fract(vec3(0.754878, 0.569840, 0.381966)*float(gl_InstanceID))*7.0; if (vKSurf.y < 2.5) vKLoc += ofs; wp0 += ofs*3.0;
      #endif
      // the washes lie on the thing, not in the world: what moves takes them along
      vKW = vec2(dot(wp0, vec3(-0.5145, 0.0, 0.8575)), dot(wp0, vec3(0.6381, -0.6676, 0.3828)))*0.055;
`,
    fragPars: (o.cut ? '#define KIT_CUT\n' : '') + FRAG_PARS,
    fragColor: /* glsl */`kitSurface(diffuseColor);`,
    fragRough: /* glsl */`roughnessFactor = kR; metalnessFactor = kM;`,
    fragEmissive: /* glsl */`totalEmissiveRadiance += kEm;`,
    fragLight: /* glsl */`
      // corners and eaves: the same coloured shade as everywhere, with its own soft edge
      float open = smoothstep(0.30, 0.56, kAO), shut = 1.0 - open; reflectedLight.directDiffuse *= open; reflectedLight.directSpecular *= open; reflectedLight.indirectDiffuse += celShade(diffuseColor.rgb, kUp)*gLit*shut;
      reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.72, 0.74, 0.84), smoothstep(0.42, 0.14, kAO)); reflectedLight.indirectSpecular *= 0.4 + 0.6*open;
      if (kTr > 0.0){ float bk = celStep(0.12, -dot(normalize((vec4(normal, 0.0)*viewMatrix).xyz), uCelDir), 0.05)*gSun*open; reflectedLight.directDiffuse += diffuseColor.rgb*uCelKey*bk*kTr; }`,
  };
}

const FRAG_PARS = /* glsl */`
uniform highp sampler2DArray tKit; uniform highp sampler2D tKitP; uniform vec4 uKitTop, uKitTopTint; uniform float uKitWash;
varying vec3 vKLoc; varying vec4 vKLN; varying vec4 vKCol; varying vec4 vKEdge; varying vec2 vKW; flat varying vec4 vKSurf;
float kR, kM, kAO, kTr, kUp; vec3 kEm;
/** t: lighter or darker, w: warmer or cooler. Darker means deeper and bluer, lighter a little creamier, never grey */
vec3 kitTone(vec3 a, float t, float w){
  a *= 1.0 + w*vec3(0.17, 0.02, -0.19); float d = clamp(-t, 0.0, 1.3), l = max(t, 0.0);
  return a*mix(vec3(1.0), vec3(0.40, 0.43, 0.56), d) + (a*0.72 + vec3(0.050, 0.042, 0.026))*l;
}
/** share of this pixel covered by a stroke of width w along an edge at distance x */
vec4 kitStroke(vec4 x, vec4 w){ vec4 p = max(fwidth(x), vec4(1e-5)); return clamp((min(x + 0.5*p, w) - max(x - 0.5*p, vec4(0.0)))/p, 0.0, 1.0); }
void kitSurface(inout vec4 dc){
  int row = int(vKSurf.x + 0.5); vec4 P0 = texelFetch(tKitP, ivec2(0, row), 0), P1 = texelFetch(tKitP, ivec2(1, row), 0), P2 = texelFetch(tKitP, ivec2(2, row), 0), P3 = texelFetch(tKitP, ivec2(3, row), 0), P4 = texelFetch(tKitP, ivec2(4, row), 0);
  vec3 lx = dFdx(vKLoc), ly = dFdy(vKLoc); vec4 A; vec2 T = P0.zw; float nn = dot(vWNrm, vWNrm); vec3 gn = vWNrm*inversesqrt(max(nn, 1e-6));
  if (vKSurf.y < 1.5) A = textureGrad(tKit, vec3(vKLoc.xy*T, P0.x), lx.xy*T, ly.xy*T);
  else {
    vec3 w = abs(vKLN.xyz); w *= w; w *= w; w *= w; w /= w.x + w.y + w.z; w = max(w - 0.06, 0.0); w /= w.x + w.y + w.z; A = vec4(0.0);
    if (w.z > 0.0) A += w.z*textureGrad(tKit, vec3(vKLoc.xy*T, P0.x), lx.xy*T, ly.xy*T);
    if (w.y > 0.0) A += w.y*textureGrad(tKit, vec3(vKLoc.xz*T + vec2(0.37, 0.61), P0.x), lx.xz*T, ly.xz*T);
    if (w.x > 0.0){ bool e = P0.y >= 0.0; vec2 Te = e ? vec2(1.0) : T.yx; A += w.x*textureGrad(tKit, vec3(e ? vKLoc.zy + 0.5 : vKLoc.zy*Te + vec2(0.13, 0.29), e ? P0.y : P0.x), lx.zy*Te, ly.zy*Te); }
  }
  vec4 W = texture(tKit, vec3(vKW, uKitWash)) - 0.5; float ao = vKCol.a;
  // brush: the layer's own strokes, then the big washes over everything
  float t = (A.r - 0.5)*2.0*P1.x + (W.r*0.62 + W.g*0.42)*P3.w, wm = (A.g - 0.5)*2.0*P1.x + W.b*0.9*P3.w;
  // edges: light along the upper one, dark along the foot, a hint on the sides; modelled bevels light up by themselves
  vec4 ed = vKEdge; float br = 1.0 + W.a*1.5; vec4 st = kitStroke(ed, vec4(0.032, 0.036, 0.018, 0.018)*br); float bev = smoothstep(0.26, 0.42, 1.0 - nn);
  t += P1.z*(0.62*st.x + 0.26*max(st.z, st.w)*(1.0 - st.y) - 0.52*st.y + 0.5*bev*smoothstep(-0.5, 0.2, gn.y));
  vec3 tint = vKCol.rgb*vKCol.rgb, col = kitTone(tint, t, wm); float ln = A.b*P1.y;
  float wt = P3.z + vKLN.w, m = wt > 0.004 ? smoothstep(wt - 0.045, wt + 0.045, A.a) : 1.0; col = mix(kitTone(P2.rgb, t*0.6 - 0.35*smoothstep(0.25, 0.75, m), wm), col, m);
  col = mix(col, col*mix(vec3(0.30, 0.27, 0.38), vec3(0.42, 0.42, 0.52), smoothstep(0.05, 0.6, tint.g)), ln);
  kR = P3.x; kM = mix(P2.a, P3.y, m)*(1.0 - 0.6*ln); kTr = P4.w; kAO = ao + W.a*0.22; kUp = gn.y; gInk = P1.w;
  // things lying on top: snow, moss, sand… one clean cap with a wandering edge, hanging a little over the rim
  float tk = vKSurf.z, ta = vKSurf.w/255.0; if (tk < 0.5){ tk = uKitTop.x; ta = uKitTop.y; }
  if (tk > 0.5 && tk < 200.0 && ta > 0.0 && P4.x < 0.01){
    int tr = ${TOP_ROW} + int(tk + 0.5) - 1; vec4 T1 = texelFetch(tKitP, ivec2(1, tr), 0), T2 = texelFetch(tKitP, ivec2(2, tr), 0); float k = min(ta*1.15, 1.0);
    float up = gn.y + (W.a*1.5 + W.g*0.35)*T2.w + (ao - 0.8)*0.35, th = mix(1.2, T2.x, k), f1 = up - th;
    // over the rim: rounded drops of different length
    float al = abs(gn.x) > abs(gn.z) ? vWPos.z : vWPos.x, q = al*2.6 + 7.0*W.r, sc = 0.55 + 0.45*abs(sin(q*3.14159 + 0.6*sin(q*1.7))), dr = T2.z*k*(0.6 + 1.6*W.a)*sc; if (abs(gn.y) < 0.75 && gn.y > -0.2 && ao > 0.45) f1 = max(f1, (dr - ed.x)*6.0);
    float fw = max(fwidth(f1), 0.004), cov = smoothstep(-fw, fw, f1), sh = smoothstep(-0.16 - fw, -0.02, f1)*(1.0 - cov);
    if (sh + cov > 0.0){
      vec4 T0 = texelFetch(tKitP, ivec2(0, tr), 0); vec3 tc = uKitTopTint.a > 0.5 && vKSurf.z < 0.5 ? uKitTopTint.rgb : T1.rgb; vec4 a = texture(tKit, vec3(vWPos.xz*T0.y, T0.x));
      tc = kitTone(tc, (a.r - 0.5)*2.0*T1.a + W.r*0.35 + 0.28*smoothstep(0.10, 0.03, f1)*step(0.0, f1), (a.g - 0.5)*T1.a + W.b*0.5); col = mix(col*mix(vec3(1.0), vec3(0.62, 0.64, 0.78), sh), tc, cov); kR = mix(kR, 1.0, cov); kM *= 1.0 - cov; gInk *= 1.0 - 0.8*cov; } }
  #ifdef KIT_CUT
    if (A.a < 0.5) discard;
  #endif
  float fl = 1.0 - P4.z*(0.5 + 0.5*sin(uTime*11.0 + vKLoc.z*3.0 + vWPos.x*2.7)*sin(uTime*7.3 + vWPos.z*3.1)); kEm = col*P4.x*mix(1.0, uNight, P4.y)*fl;
  dc.rgb *= col; }
`;
