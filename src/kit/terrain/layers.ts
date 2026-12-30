/**
 * Painted surface recipes for the land kit: flat, calm colour with a few drawn marks, one tileable GLSL function each.
 * They are rendered once into the texture array of `LandBank` (bank.ts) with four samples per texel, so `step` gives clean edges.
 * What a recipe paints:
 *   c   flat colours in display values through C(r,g,b): one base, two or three marks a tone apart. Large variation comes from the ground shader, not from here
 *   h   the SHAPE of the layer's border against its neighbours (0..1, mean about 0.5): round lobes for turf, facets for rock, waves for sand. Low (< 0.2) in cracks and joints, where light can seep through (`glow`)
 *   r   roughness   ao   crevices
 * `size` = world units per tile, `bump` = relief for materials that still read the normal map: small everywhere.
 * On top projections v runs toward the camera (drawn tufts point to -v); on walls v runs up.
 */
export interface LayerRecipe { size: number; bump: number; /** 0 = laid on top only, 1 = also on slopes */ tri: number; /** how far the lobes of its border reach, 1 = normal */ lobe: number; /** how high it lies over its neighbours 0..1: the higher one throws a drawn shade on the lower */ lift: number; glsl: string; /** recipe used where it lies flat (cliffs: slabs instead of beds) */ top?: string; /** recipe for modelled stones, whose shape already is the drawing */ face?: string }

export const NOISE_GLSL = /* glsl */`
uvec3 pcg3(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 h3(ivec2 p, int s){ return vec3(pcg3(uvec3(ivec3(p, s) + 32768))) * (1.0/4294967295.0); }
ivec2 wr(ivec2 p, int n){ return ivec2(((p.x % n) + n) % n, ((p.y % n) + n) % n); }
ivec2 wr2(ivec2 p, ivec2 n){ return ivec2(((p.x % n.x) + n.x) % n.x, ((p.y % n.y) + n.y) % n.y); }
/** periodic gradient noise -1..1; x = uv*n */
float gna(vec2 x, ivec2 n, int s){ vec2 i = floor(x), f = x - i; ivec2 c = ivec2(i); vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0);
  vec2 a = h3(wr2(c, n), s).xy*2.0-1.0, b = h3(wr2(c+ivec2(1,0), n), s).xy*2.0-1.0, d = h3(wr2(c+ivec2(0,1), n), s).xy*2.0-1.0, e = h3(wr2(c+ivec2(1,1), n), s).xy*2.0-1.0;
  return 1.45*mix(mix(dot(a, f), dot(b, f-vec2(1,0)), u.x), mix(dot(d, f-vec2(0,1)), dot(e, f-vec2(1,1)), u.x), u.y); }
float gn(vec2 x, int n, int s){ return gna(x, ivec2(n), s); }
float fbm(vec2 uv, int n, int o, int s){ float a = 0.5, r = 0.0; for (int i = 0; i < o; i++){ r += a*gn(uv*float(n), n, s+i*7); n *= 2; a *= 0.5; } return r; }
float rfbm(vec2 uv, int n, int o, int s){ float a = 0.5, r = 0.0; for (int i = 0; i < o; i++){ r += a*(1.0-abs(gn(uv*float(n), n, s+i*7))); n *= 2; a *= 0.5; } return r; }
/** x = F1, y = F2, z,w = cell id hashes. Anisotropic cells through ns */
vec4 vor2(vec2 uv, ivec2 n, float jit, int s){ vec2 p = uv*vec2(n); ivec2 c = ivec2(floor(p)); vec4 r = vec4(9.0, 9.0, 0.0, 0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); ivec2 w = ivec2(((g.x % n.x)+n.x)%n.x, ((g.y % n.y)+n.y)%n.y); vec3 h = h3(w, s); vec2 q = vec2(g) + 0.5 + (h.xy-0.5)*jit - p; float d = length(q);
    if (d < r.x){ r.y = r.x; r.x = d; r.zw = vec2(h.z, h.x); } else if (d < r.y) r.y = d; } return r; }
vec4 vor(vec2 uv, int n, float jit, int s){ return vor2(uv, ivec2(n), jit, s); }
/** exact distance to the cell border */
vec3 cellEdge(vec2 uv, ivec2 n, float jit, int s){ vec2 p = uv*vec2(n); ivec2 c = ivec2(floor(p)); float md = 9.0; vec2 mr = vec2(0); ivec2 mg = ivec2(0); float id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); ivec2 w = ivec2(((g.x % n.x)+n.x)%n.x, ((g.y % n.y)+n.y)%n.y); vec3 h = h3(w, s); vec2 q = vec2(g) + 0.5 + (h.xy-0.5)*jit - p; float d = dot(q, q); if (d < md){ md = d; mr = q; mg = ivec2(x, y); id = h.z; } }
  float e = 9.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ ivec2 g = c + mg + ivec2(x, y); ivec2 w = ivec2(((g.x % n.x)+n.x)%n.x, ((g.y % n.y)+n.y)%n.y); vec3 h = h3(w, s); vec2 q = vec2(g) + 0.5 + (h.xy-0.5)*jit - p; if (dot(mr-q, mr-q) > 1e-4) e = min(e, dot(0.5*(mr+q), normalize(q-mr))); }
  return vec3(e, id, sqrt(md)); }
/** chiselled facets: x = height of a randomly tilted plane per cell, y = cell id, z = F2-F1 (0 at the joints) */
vec3 facet(vec2 uv, ivec2 n, float jit, float tilt, int s){ vec2 p = uv*vec2(n); ivec2 c = ivec2(floor(p)); float d1 = 9.0, d2 = 9.0; vec2 mr = vec2(0); vec3 mh = vec3(0), mk = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); ivec2 w = wr2(g, n); vec3 h = h3(w, s); vec2 q = vec2(g) + 0.5 + (h.xy-0.5)*jit - p; float d = length(q); if (d < d1){ d2 = d1; d1 = d; mr = q; mh = h; mk = h3(w, s+77); } else if (d < d2) d2 = d; }
  return vec3(mh.z*0.55 + 0.225 + dot(mr, mk.xy-0.5)*tilt, mk.z, d2-d1); }
/** scattered fibres: x = top height 0..1, y = id, z = profile across, w = t along (-1..1). dir = mean direction, spread 0..1 */
vec4 strand(vec2 uv, int n, float len, float wid, float dir, float spread, float curl, int s){ vec2 p = uv*float(n); ivec2 c = ivec2(floor(p)); vec4 b = vec4(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); vec3 r = h3(wr(g, n), s), q = h3(wr(g, n), s+91); float a = dir + (r.z-0.5)*6.2832*spread; vec2 d = vec2(cos(a), sin(a)); vec2 v = p - vec2(g) - r.xy; float L = len*(0.65+0.5*q.x);
    float t = dot(v, d)/L; float k = dot(v, vec2(-d.y, d.x)) - curl*(q.y-0.5)*(t*t-0.3)*L; float w = wid*(1.0-t*t)*(0.7+0.6*q.z); float e = 1.0 - abs(k)/max(w, 1e-4);
    if (abs(t) < 1.0 && e > 0.0){ float hh = 0.25 + 0.6*q.z + 0.15*sqrt(e) ; if (hh > b.x) b = vec4(hh, q.x, sqrt(e), t); } } return b; }
/** scattered rounded pebbles: x = height 0..1 (0 = none), y = id, z = rim distance */
vec3 peb(vec2 uv, int n, float dens, float rmin, float rmax, int s){ vec2 p = uv*float(n); ivec2 c = ivec2(floor(p)); vec3 b = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); vec3 r = h3(wr(g, n), s), q = h3(wr(g, n), s+53); if (q.z > dens) continue; float R = mix(rmin, rmax, q.x*q.x); float a = r.z*6.2832; vec2 v = p - vec2(g) - r.xy; v = mat2(cos(a), -sin(a), sin(a), cos(a))*v; v.y *= 1.15 + 0.5*q.y;
    float ang = atan(v.y, v.x); float d = length(v)/(R*(1.0 + 0.09*sin(ang*3.0+r.x*20.0) + 0.06*sin(ang*5.0+r.y*20.0))); if (d < 1.0){ float hh = pow(1.0-d*d*d, 0.55)*(0.55+0.45*q.x); if (hh > b.x) b = vec3(hh, fract(r.z*7.7+q.y), 1.0-d); } } return b; }
vec3 C(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }
float sat(float x){ return clamp(x, 0.0, 1.0); }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }
/** drawn tufts: fans of tapered strokes pointing up the picture. x = 1 inside, y = id of the fan, z = 0 root .. 1 tip, w = soft dome round every tuft (borders made of it are scalloped) */
vec4 fan(vec2 uv, int n, float dens, float len, float wid, int s){ vec2 p = uv*float(n); ivec2 c = ivec2(floor(p)); vec4 b = vec4(0.0);
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); vec3 r = h3(wr(g, n), s), q = h3(wr(g, n), s+53); vec2 v = p - vec2(g) - 0.15 - 0.7*r.xy; v.y = -v.y; b.w = max(b.w, 1.0 - length(v - vec2(0.0, 0.2)));
    if (q.z > dens) continue; float L = len*(0.75+0.5*q.x); for (int i = 0; i < 4; i++){ float k0 = float(i)-1.5, a = k0*0.40 + (r.z-0.5)*0.5, l = L*(1.0-0.17*abs(k0))*(0.85+0.3*fract(q.y*float(7+i*5))); vec2 d = vec2(sin(a), cos(a)), o = v - vec2(k0*wid*1.1, 0.0); float t = dot(o, d)/l; if (t < 0.0 || t > 1.0) continue;
      float k = dot(o, vec2(d.y, -d.x)) - k0*0.16*t*t*l, w = wid*(1.0-t)*(0.6+1.7*t); if (abs(k) < w) b.xyz = vec3(1.0, q.x, t); } }
  return b; }
/** short brush dashes: 1 inside. dir 0 = along u */
float dash(vec2 uv, int n, float dens, float len, float wid, float dir, float spread, int s){ vec2 p = uv*float(n); ivec2 c = ivec2(floor(p)); float b = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = c + ivec2(x, y); vec3 r = h3(wr(g, n), s), q = h3(wr(g, n), s+91); if (q.z > dens) continue; float a = dir + (r.z-0.5)*6.2832*spread; vec2 d = vec2(cos(a), sin(a)), v = p - vec2(g) - r.xy; float L = len*(0.6+0.6*q.x), t = dot(v, d)/L, k = dot(v, vec2(-d.y, d.x)) - 0.25*(q.y-0.5)*t*t*L; if (abs(t) < 1.0 && abs(k) < wid*(1.0-t*t)*(0.7+0.5*q.y)) b = 1.0; }
  return b; }
/** flat stones with a lit crown and a shade side: x = 0 none, 1 shade side, 2 body, 3 light; y = id; z = 1 in the drawn shadow underneath */
vec3 cob(vec2 uv, int n, float dens, float rmin, float rmax, int s){ vec3 a = peb(uv, n, dens, rmin, rmax, s); float e = 0.10/float(n); if (a.x <= 0.0) return vec3(0.0, 0.0, peb(uv + vec2(-0.35, -1.0)*e*0.9, n, dens, rmin, rmax, s).x > 0.0 ? 1.0 : 0.0);
  vec3 lo = peb(uv + vec2(0.5, 1.0)*e*1.3, n, dens, rmin, rmax, s), hi = peb(uv - vec2(0.7, 1.0)*e*1.6, n, dens, rmin, rmax, s); return vec3(lo.x <= 0.0 || lo.y != a.y ? 1.0 : hi.x <= 0.0 || hi.y != a.y ? 3.0 : 2.0, a.y, 0.0); }
/** laid stones: x = 0 joint, 1 shade side, 2 body, 3 lit rim; y = id. j = joint width, r = rim width, both in cells */
vec2 laid(vec2 uv, ivec2 n, float jit, float j, float r, int s){ vec3 e = cellEdge(uv, n, jit, s); if (e.x < j) return vec2(0.0, e.y); vec2 q = 1.0/vec2(n); vec3 lo = cellEdge(uv + vec2(0.45, 1.0)*q*r, n, jit, s), hi = cellEdge(uv - vec2(0.45, 1.0)*q*r, n, jit, s); bool a = lo.y != e.y || lo.x < j, b = hi.y != e.y || hi.x < j; return vec2(a && !b ? 1.0 : b && !a ? 3.0 : 2.0, e.y); }
/** bed of rock blocks for walls. x = 0 crack, 1 foot in shade, 2 face, 3 lit upper edge, 4 bright face; y = id; z = height in the bed 0..1. beds per tile, blocks per tile, wav = waviness */
vec3 beds(vec2 uv, int rows, int blocks, float wav, int s){ float w = wav*fbm(uv, 2, 2, s+1); float y = (uv.y + w)*float(rows); float row = floor(y), f = y - row; int ri = int(mod(row, float(rows))); vec3 q = h3(ivec2(5, ri), s+2), q1 = h3(ivec2(5, int(mod(row+1.0, float(rows)))), s+2); float lo = 0.02 + 0.44*q.x, hi = 1.02 + 0.44*q1.x; if (f < lo){ row -= 1.0; ri = int(mod(row, float(rows))); f += 1.0; q1 = q; q = h3(ivec2(5, ri), s+2); lo = 0.02 + 0.44*q.x; hi = 1.02 + 0.44*q1.x; } float t = (f - lo)/(hi - lo);
  float u = uv.x*float(blocks) + q.y*7.0 + (q.z-0.5)*0.34*(t-0.5) + 0.03*sin(t*7.0 + q.z*20.0); float ci = floor(u), g = u - ci; vec3 a = h3(ivec2(int(mod(ci, float(blocks))), ri), s+3), b = h3(ivec2(int(mod(ci+1.0, float(blocks))), ri), s+3); float l0 = 0.45*a.x, l1 = 1.0 + 0.45*b.x; if (g < l0){ ci -= 1.0; g += 1.0; b = a; a = h3(ivec2(int(mod(ci, float(blocks))), ri), s+3); l0 = 0.45*a.x; l1 = 1.0 + 0.45*b.x; }
  float H = float(blocks)/float(rows)*(hi - lo), x0 = (g - l0)/H, x1 = (l1 - g)/H; bool open = a.y > 0.38; float gap = 0.035 + 0.03*a.z; // widths as shares of the bed's height
  if (t < gap*0.9 || (open && x0 < gap*0.8)) return vec3(0.0, a.z, t); if (t > 0.86 + 0.05*sin(uv.x*37.0 + a.z*9.0)) return vec3(3.0, a.z, t); if (t < 0.20 + 0.06*sin(uv.x*29.0 + a.z*20.0) || (open && x1 < 0.10)) return vec3(1.0, a.z, t); return vec3(a.z > 0.62 ? 4.0 : 2.0, a.z, t); }
`;


/** body of `void layer(vec2 uv, inout vec3 c, inout float h, inout float r, inout float ao)` */
const L = (size: number, tri: number, lift: number, glsl: string, o: { lobe?: number; bump?: number; top?: string; face?: string } = {}): LayerRecipe => ({ size, bump: o.bump ?? 0.012, tri, lobe: o.lobe ?? 1, lift, glsl, top: o.top, face: o.face });
/** meadow ground: base, darker tufts, lighter tufts. Everything between them stays empty */
const TURF = (seed: number, base: string, dark: string, light: string, n: number, dens: number): string => /* glsl */`
  vec4 a = fan(uv, ${n}, ${dens.toFixed(2)}, 0.62, 0.070, ${seed}), b = fan(uv + 0.37, ${n + 2}, ${(dens * 0.9).toFixed(2)}, 0.60, 0.066, ${seed + 9});
  c = ${base}; if (a.x > 0.0) c = ${dark}; if (b.x > 0.0) c = b.z > 0.35 ? ${light} : mix(${base}, ${light}, 0.5); h = 0.12 + 0.62*sat(max(a.w, b.w*0.95)) + 0.30*max(a.x, b.x); r = 0.95;`;
const BARK = (n: string, seed: number, dark: string, base: string, light: string, wid: number): string => /* glsl */`
  float w = 0.035*fbm(uv, 3, 2, ${seed + 5}); float a = abs(gna(vec2(uv.x + w, uv.y)*vec2(${n}), ivec2(${n}), ${seed})), b = gna(vec2(uv.x + w, uv.y)*vec2(${n}), ivec2(${n}), ${seed + 3}); c = ${base}; if (b > 0.16) c = ${light}; if (a < ${wid.toFixed(3)}) c = ${dark}; h = a < ${wid.toFixed(3)} ? 0.15 : 0.6; r = 0.95;`;

export const LAYERS = {
  grass: L(5.6, 0, 0.6, TURF(11, 'C(142.,184.,110.)', 'C(116.,162.,102.)', 'C(174.,206.,132.)', 10, 0.42), { lobe: 1.15 }),
  dryGrass: L(5.6, 0, 0.6, TURF(211, 'C(198.,194.,122.)', 'C(172.,166.,102.)', 'C(224.,218.,150.)', 10, 0.42), { lobe: 1.15 }),
  /** calm green in wide tones, here and there a cushion with a light crown and its own shade: never a row of them */
  moss: L(7, 1, 0.7, /* glsl */`
    vec2 q = uv + 0.040*vec2(gn(uv*5.0, 5, 22), gn(uv*5.0, 5, 23)); vec4 l = vor(q, 11, 0.95, 24); float lobe = 0.55 - l.x, b = fbm(uv, 3, 2, 25) + 0.10*lobe; c = C(132.,164.,92.); if (b > 0.10) c = C(114.,150.,94.); if (b < -0.13) c = C(152.,174.,100.);
    vec4 v = vor(q, 5, 0.95, 21), u = vor(q + vec2(0.006, 0.022), 5, 0.95, 21), w = vor(q - vec2(0.004, 0.018), 5, 0.95, 21); float R = 0.18 + 0.20*fract(v.z*7.3); bool on = v.z > 0.74; if (w.z > 0.74 && w.x < 0.18 + 0.20*fract(w.z*7.3)) c = C(108.,142.,92.); if (on && v.x < R){ c = C(140.,172.,98.); if (u.z != v.z || u.x > R) c = C(160.,188.,110.); }
    vec4 t = fan(uv + 0.21, 8, 0.22, 0.5, 0.07, 28); if (t.x > 0.0 && !(on && v.x < R)) c = t.z > 0.4 ? C(162.,186.,110.) : C(112.,146.,92.); h = 0.15 + 0.55*sat(1.1 - l.x) + (on && v.x < R ? 0.25 : 0.0); r = 0.96;`),
  /** trodden earth with a few flat stones */
  dirt: L(5, 1, 0.2, /* glsl */`
    c = C(186.,146.,104.); if (dash(uv, 7, 0.45, 0.42, 0.055, 0.0, 0.10, 31) > 0.0) c = C(164.,124.,88.); if (dash(uv + 0.31, 6, 0.35, 0.36, 0.05, 0.0, 0.10, 33) > 0.0) c = C(206.,168.,124.); vec3 p = cob(uv, 9, 0.22, 0.10, 0.24, 36); if (p.z > 0.0) c = C(150.,112.,80.); if (p.x > 0.0) c = p.x > 2.5 ? C(222.,204.,178.) : p.x > 1.5 ? C(200.,180.,154.) : C(168.,146.,126.); h = 0.40 + 0.30*fbm(uv, 7, 2, 34) + (p.x > 0.0 ? 0.3 : 0.0); r = 0.94;`),
  /** the road: calm and light, a pebble here and there */
  road: L(6, 0, 0.15, /* glsl */`
    c = C(228.,200.,154.); if (dash(uv, 5, 0.40, 0.40, 0.040, 0.0, 0.12, 41) > 0.0) c = C(214.,182.,136.); vec3 p = cob(uv, 9, 0.17, 0.08, 0.22, 44); if (p.z > 0.0) c = C(198.,164.,120.); if (p.x > 0.0) c = p.x > 2.5 ? C(248.,236.,212.) : p.x > 1.5 ? C(230.,212.,184.) : C(196.,174.,150.); h = 0.45 + 0.25*fbm(uv, 6, 2, 42); r = 0.93;`),
  /** rounded setts, laid in rows; made for road-aligned uvs (u across, v along) but tiles anywhere */
  cobble: L(3.6, 0, 0.25, /* glsl */`
    vec2 k = laid(uv + 0.004*vec2(gn(uv*9.0, 9, 5), gn(uv*9.0, 9, 6)), ivec2(6, 8), 0.50, 0.075, 0.13, 51); vec3 s = k.y > 0.68 ? C(196.,190.,180.) : k.y > 0.30 ? C(180.,176.,174.) : C(166.,162.,168.); c = k.x < 0.5 ? C(120.,106.,100.) : k.x < 1.5 ? s*0.80 : k.x > 2.5 ? mix(s, C(236.,228.,212.), 0.55) : s; h = k.x < 0.5 ? 0.12 : 0.55 + 0.3*k.y; r = k.x < 0.5 ? 0.95 : 0.75; ao = k.x < 0.5 ? 0.8 : 1.0;`),
  /** cut paving slabs in running bond */
  paver: L(4.4, 0, 0.25, /* glsl */`
    vec2 g = vec2(3.0, 5.0); vec2 p = uv*g; float row = floor(p.y); p.x += 0.5*mod(row, 2.0) + 0.3*step(3.5, mod(row, 5.0)); ivec2 id = ivec2(int(mod(floor(p.x), 3.0)), int(mod(row, 5.0))); vec2 f = fract(p); vec3 q = h3(id, 61); vec2 lo = f/g*4.4, hi = (1.0-f)/g*4.4; float w = 0.008*gn(uv*14.0, 14, 62), e = min(min(lo.x, lo.y), min(hi.x, hi.y)) + w, rc = length(max(0.10-min(lo, hi), 0.0));
    vec3 s = q.y > 0.66 ? C(230.,216.,188.) : q.y > 0.28 ? C(216.,200.,172.) : C(202.,186.,162.); c = s; if (min(hi.y, hi.x) < 0.085) c = s*0.84; if (min(lo.y, lo.x) < 0.08) c = mix(s, C(250.,240.,216.), 0.6); if (dash(uv, 7, 0.22, 0.4, 0.03, 0.5, 0.3, 64) > 0.0) c = s*0.88; bool j = e < 0.032 || rc > 0.082; if (j) c = C(156.,136.,112.); h = j ? 0.12 : 0.6 + 0.2*q.x; r = j ? 0.95 : 0.8; ao = j ? 0.8 : 1.0;`),
  /** two or three wind ripples drawn with the brush, otherwise empty */
  sand: L(7, 0, 0.35, /* glsl */`
    float w = fbm(uv, 2, 2, 71); float a = uv.y*9.0 + w*1.7 + 0.18*gn(uv*4.0, 4, 72), f = fract(a), k = gna(uv*vec2(3.0, 5.0), ivec2(3, 5), 73); float wd = 0.16*ss(0.02, 0.45, k); c = C(246.,222.,176.); if (f < wd) c = C(228.,198.,150.); else if (f < wd*1.9) c = C(254.,238.,202.); h = 0.5 + 0.42*w; r = 0.95;`, { lobe: 0.8 }),
  wetSand: L(7, 0, 0.1, /* glsl */`
    float w = fbm(uv, 2, 2, 71); c = C(212.,182.,138.); if (dash(uv, 5, 0.35, 0.44, 0.040, 0.0, 0.08, 78) > 0.0) c = C(196.,164.,122.); if (dash(uv + 0.23, 4, 0.30, 0.40, 0.035, 0.0, 0.08, 79) > 0.0) c = C(228.,202.,162.); vec3 p = cob(uv, 9, 0.07, 0.08, 0.20, 77); if (p.x > 0.0) c = p.x > 2.5 ? C(240.,228.,206.) : p.x > 1.5 ? C(208.,192.,170.) : C(174.,154.,136.); h = 0.5 + 0.40*w; r = 0.62;`, { lobe: 0.8 }),
  coralSand: L(7, 0, 0.35, /* glsl */`
    float w = fbm(uv, 2, 2, 271); float a = uv.y*7.0 + w*1.8 + 0.2*gn(uv*4.0, 4, 272), f = fract(a), k = gna(uv*vec2(3.0, 4.0), ivec2(3, 4), 273); float wd = 0.17*ss(0.0, 0.4, k); c = C(254.,240.,216.); if (f < wd) c = C(238.,216.,190.); vec3 p = cob(uv, 11, 0.13, 0.10, 0.26, 276); if (p.z > 0.0) c = C(234.,210.,184.); if (p.x > 0.0){ vec3 s = p.y > 0.62 ? C(246.,158.,136.) : p.y > 0.4 ? C(250.,206.,160.) : C(255.,250.,240.); c = p.x > 2.5 ? mix(s, vec3(1.0), 0.45) : p.x > 1.5 ? s : s*0.84; } h = 0.5 + 0.42*w; r = 0.9;`, { lobe: 0.8 }),
  /** shore stones in three sizes, each a flat shape with a lit crown */
  pebbles: L(4.2, 0, 0.3, /* glsl */`
    c = C(158.,140.,120.); h = 0.15; r = 0.85; for (int i = 0; i < 3; i++){ int n = 15 - i*4; vec3 p = cob(uv + float(i)*0.29, n, 0.80 - 0.12*float(i), 0.26, 0.50, 82 + i*5); if (p.z > 0.0){ c = C(134.,118.,108.); } if (p.x > 0.0){ vec3 s = p.y > 0.75 ? C(226.,214.,196.) : p.y > 0.45 ? C(196.,190.,186.) : p.y > 0.2 ? C(178.,176.,184.) : C(204.,176.,152.); c = p.x > 2.5 ? mix(s, C(250.,244.,232.), 0.6) : p.x > 1.5 ? s : s*0.80; h = 0.55 + 0.4*p.y; } }`),
  gravel: L(4.6, 0, 0.25, /* glsl */`
    c = C(200.,186.,166.); h = 0.45 + 0.25*fbm(uv, 6, 2, 281); r = 0.92; for (int i = 0; i < 2; i++){ vec3 p = cob(uv + float(i)*0.31, 17 - i*4, 0.42, 0.16, 0.34, 282 + i*5); if (p.z > 0.0) c = C(178.,162.,142.); if (p.x > 0.0){ vec3 s = p.y > 0.5 ? C(222.,212.,196.) : C(188.,176.,162.); c = p.x > 2.5 ? mix(s, C(246.,240.,228.), 0.55) : p.x > 1.5 ? s : s*0.84; h = 0.75; } }`),
  /** cliff: beds of chunky blocks, each one flat colour with a lit upper edge and a shaded foot */
  rock: L(8, 1, 0.45, /* glsl */`
    vec3 b = beds(uv, 6, 4, 0.034, 91); vec3 s = b.x > 3.5 ? C(212.,204.,192.) : b.y > 0.30 ? C(194.,187.,180.) : C(176.,172.,174.); c = b.x < 0.5 ? C(112.,104.,112.) : b.x < 1.5 ? s*vec3(0.68, 0.69, 0.76) : b.x > 2.5 && b.x < 3.5 ? C(236.,228.,212.) : s; if (b.x > 1.5 && dash(uv, 8, 0.30, 0.36, 0.035, 1.35, 0.06, 97) > 0.0) c *= 0.80; h = b.x < 0.5 ? 0.12 : 0.40 + 0.50*b.y; r = 0.92; ao = b.x < 0.5 ? 0.8 : 1.0;`, { top: 'rockTop', face: 'rockFace', lobe: 0.9 }),
  /** the same rock seen from above: worn slabs, cracks that stop half way */
  rockTop: L(9, 0, 0.45, /* glsl */`
    vec2 q = uv + 0.018*vec2(gn(uv*7.0, 7, 191), gn(uv*7.0, 7, 192)); vec3 e = cellEdge(q, ivec2(3, 4), 0.95, 193), lo = cellEdge(q - vec2(0.002, 0.005), ivec2(3, 4), 0.95, 193); float k = smoothstep(-0.02, 0.30, gn(uv*5.0, 5, 194)); /* cracks run out thin, and half of them never start */
    c = e.y > 0.66 ? C(212.,204.,192.) : e.y > 0.30 ? C(200.,193.,184.) : C(188.,183.,180.); if (k > 0.0 && lo.x < 0.026*k) c = C(226.,218.,204.); bool cr = k > 0.0 && e.x < 0.019*k; if (cr) c = C(136.,128.,132.); if (dash(uv, 7, 0.28, 0.40, 0.035, 0.4, 0.2, 195) > 0.0) c *= 0.86; h = cr ? 0.12 : 0.40 + 0.5*e.y; r = 0.92;`),
  /** face of a modelled stone: nearly empty, a few brush strokes and a crack */
  rockFace: L(6, 1, 0.45, /* glsl */`
    c = C(198.,191.,183.); if (dash(uv, 5, 0.42, 0.46, 0.050, 1.2, 0.10, 197) > 0.0) c = C(182.,176.,172.); if (dash(uv + 0.4, 5, 0.34, 0.42, 0.045, 1.2, 0.10, 198) > 0.0) c = C(214.,207.,196.); vec2 q = uv + 0.03*vec2(gn(uv*6.0, 6, 199), gn(uv*6.0, 6, 200)); vec3 e = cellEdge(q, ivec2(3, 3), 0.95, 201); float k = gn(uv*5.0, 5, 202); bool cr = e.x < 0.016*ss(0.05, 0.35, k); if (cr) c = C(140.,132.,136.); h = cr ? 0.12 : 0.55 + 0.3*gn(uv*4.0, 4, 203); r = 0.92;`, { top: 'rockFace' }),
  /** warm beds, long and even */
  sandstone: L(8, 1, 0.45, /* glsl */`
    vec3 b = beds(uv, 8, 3, 0.022, 301); vec3 q = h3(ivec2(9, int(b.y*40.0)), 305); vec3 s = b.x > 3.5 ? C(248.,206.,150.) : b.y > 0.30 ? C(236.,184.,126.) : C(222.,164.,110.); c = b.x < 0.5 ? C(172.,112.,84.) : b.x < 1.5 ? s*vec3(0.80, 0.74, 0.74) : b.x > 2.5 && b.x < 3.5 ? C(255.,228.,180.) : s; if (b.x > 1.5 && dash(uv, 6, 0.30, 0.44, 0.030, 0.0, 0.03, 306) > 0.0) c *= 0.88; h = b.x < 0.5 ? 0.12 : 0.40 + 0.45*b.y; r = 0.93;`, { top: 'sandstoneTop' }),
  sandstoneTop: L(9, 0, 0.45, /* glsl */`
    vec2 q = uv + 0.02*vec2(gn(uv*5.0, 5, 311), gn(uv*5.0, 5, 312)); vec3 e = cellEdge(q, ivec2(3, 4), 0.9, 313), lo = cellEdge(q - vec2(0.004, 0.009), ivec2(3, 4), 0.9, 313); float k = gn(uv*5.0, 5, 314); c = e.y > 0.5 ? C(246.,204.,148.) : C(238.,190.,134.); if (lo.x < 0.045 && k > 0.0) c = C(255.,228.,180.); if (e.x < 0.018 && k > 0.0) c = C(184.,126.,92.); if (dash(uv, 6, 0.30, 0.44, 0.032, 0.1, 0.06, 315) > 0.0) c = C(226.,174.,120.); h = 0.40 + 0.5*e.y; r = 0.93;`),
  /** six-sided slabs with deep joints */
  basalt: L(5.4, 1, 0.45, /* glsl */`
    vec2 k = laid(uv, ivec2(5, 5), 0.60, 0.060, 0.10, 101); vec3 s = k.y > 0.66 ? C(122.,116.,132.) : k.y > 0.33 ? C(108.,102.,120.) : C(96.,90.,110.); c = k.x < 0.5 ? C(52.,46.,62.) : k.x < 1.5 ? s*0.78 : k.x > 2.5 ? C(152.,146.,160.) : s; if (k.x > 1.5 && dash(uv, 7, 0.22, 0.34, 0.035, 0.8, 0.2, 104) > 0.0) c *= 0.86; h = k.x < 0.5 ? 0.02 : 0.5 + 0.35*k.y; r = 0.8; ao = k.x < 0.5 ? 0.75 : 1.0;`),
  /** big soft drifts: white, with a few blue brush strokes */
  snow: L(8, 0, 0.9, /* glsl */`
    float w = fbm(uv, 2, 2, 111); vec4 v = vor(uv, 5, 0.9, 114); c = C(246.,250.,255.); if (dash(uv, 5, 0.42, 0.46, 0.042, 0.0, 0.05, 112) > 0.0) c = C(222.,234.,252.); if (dash(uv + 0.27, 4, 0.22, 0.40, 0.035, 0.0, 0.05, 113) > 0.0) c = C(255.,255.,255.); h = 0.14 + 0.72*sat(1.05-v.x) + 0.1*w; r = 0.75;`, { lobe: 1.3 }),
  /** plates, white cracks, slanted glints */
  ice: L(8, 1, 0.3, /* glsl */`
    vec2 q = uv + 0.02*vec2(gn(uv*6.0, 6, 122), gn(uv*6.0, 6, 123)); vec3 e = cellEdge(q, ivec2(4), 0.95, 124); c = e.y > 0.6 ? C(196.,232.,246.) : e.y > 0.3 ? C(178.,222.,242.) : C(160.,210.,236.); if (dash(uv, 4, 0.40, 0.50, 0.040, 0.9, 0.0, 125) > 0.0) c = C(222.,244.,252.); bool cr = e.x < 0.020; if (cr) c = C(246.,252.,255.); h = cr ? 0.15 : 0.4 + 0.4*e.y; r = cr ? 0.4 : 0.14;`),
  mud: L(6, 0, 0.1, /* glsl */`
    vec4 v = vor(uv, 5, 1.0, 133); c = C(142.,108.,78.); if (dash(uv, 6, 0.40, 0.44, 0.05, 0.0, 0.08, 131) > 0.0) c = C(122.,92.,68.); if (dash(uv + 0.3, 5, 0.30, 0.42, 0.045, 0.0, 0.08, 134) > 0.0) c = C(164.,130.,96.); h = 0.35 + 0.35*sat(1.0-v.x); r = 0.55;`),
  /** forest floor: rust-red needles in short strokes, a cone or two */
  needles: L(5, 0, 0.35, /* glsl */`
    c = C(172.,118.,78.); if (dash(uv, 13, 0.60, 0.52, 0.055, 0.6, 0.35, 143) > 0.0) c = C(146.,96.,66.); if (dash(uv + 0.17, 12, 0.55, 0.50, 0.055, 0.4, 0.35, 154) > 0.0) c = C(204.,148.,96.); if (dash(uv + 0.41, 9, 0.18, 0.40, 0.06, 1.0, 0.4, 165) > 0.0) c = C(142.,150.,82.); vec4 v = vor(uv, 9, 0.9, 149); h = 0.15 + 0.7*sat(1.0-v.x); r = 0.95;`),
  /** broadleaf litter: single drawn leaves on calm ground */
  leaves: L(5, 0, 0.45, /* glsl */`
    c = C(196.,136.,82.); h = 0.35; r = 0.92; for (int i = 0; i < 4; i++){ int n = 8 + i; vec2 p = uv*float(n); ivec2 g0 = ivec2(floor(p)); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = g0 + ivec2(x, y); vec3 q = h3(wr(g, n), 163+i*3), q2 = h3(wr(g, n), 190+i*3); if (q2.x > 0.62) continue; float a = q.z*6.2832; vec2 v = p - vec2(g) - q.xy; v = mat2(cos(a), -sin(a), sin(a), cos(a))*v; float t = v.x/0.42; if (abs(t) > 1.0) continue; float w = 0.19*pow(1.0-t*t, 0.8)*(1.0-0.3*t); if (abs(v.y) > w) continue; vec3 k = q2.z > 0.72 ? C(226.,110.,70.) : q2.z > 0.4 ? C(232.,172.,88.) : C(214.,146.,76.); c = v.y > 0.0 ? k : k*0.84; h = 0.55 + 0.1*float(i); } }`),
  /** jungle floor: warm humus under big fallen leaves and patches of green */
  jungle: L(5.6, 0, 0.5, /* glsl */`
    vec4 v = vor(uv, 6, 0.9, 177); c = C(118.,142.,78.); if (v.x > 0.56) c = C(134.,112.,72.); for (int i = 0; i < 2; i++){ vec4 s = strand(uv + float(i)*0.23, 7 + i*2, 0.52, 0.17, float(i)*1.9, 1.0, 0.8, 173 + i*7); if (s.x > 0.62) c = s.y > 0.5 ? (s.z > 0.6 ? C(166.,186.,92.) : C(140.,166.,82.)) : (s.z > 0.6 ? C(196.,152.,92.) : C(172.,126.,78.)); } h = 0.12 + 0.75*sat(1.0-v.x); r = 0.85;`),
  /** ploughed furrows running along u: a lit back and a shaded flank */
  tilled: L(4, 0, 0.2, /* glsl */`
    float y = uv.y*5.0 + 0.07*gna(uv*vec2(6.0, 5.0), ivec2(6, 5), 181), f = fract(y); c = C(156.,114.,80.); if (f > 0.62) c = C(124.,88.,66.); if (f < 0.16) c = C(180.,136.,96.); if (dash(uv, 10, 0.30, 0.34, 0.06, 0.0, 0.05, 184) > 0.0) c *= 0.86; h = 0.7 - 0.5*step(0.62, f); r = 0.95;`),
  felt: L(5, 1, 0.3, /* glsl */`
    c = C(176.,176.,176.); if (dash(uv, 8, 0.30, 0.44, 0.030, 0.5, 0.5, 191) > 0.0) c = C(186.,186.,186.); if (dash(uv + 0.3, 8, 0.25, 0.44, 0.030, 0.5, 0.5, 192) > 0.0) c = C(166.,166.,166.); h = 0.5; r = 1.0;`),
  /** boards along v with broad grain strokes */
  wood: L(6, 1, 0.3, /* glsl */`
    float bx = uv.x*5.0, id = floor(bx), f = fract(bx); vec3 q = h3(ivec2(int(id), 3), 201); vec3 s = q.y > 0.6 ? C(224.,176.,120.) : q.y > 0.3 ? C(212.,162.,108.) : C(200.,150.,100.); float g = abs(fract((f + 0.10*gna(vec2(uv.x*0.0 + q.x, uv.y*2.0 + q.z), ivec2(1, 2), 202) + 0.05*sin(uv.y*6.2832*2.0 + q.x*9.0))*3.2 + q.z) - 0.5); c = s; if (g < 0.10*(0.5 + 0.5*gna(vec2(uv.x*5.0, uv.y*4.0), ivec2(5, 4), 203) + 0.35)) c = s*0.82; if (f > 0.90) c = s*0.86; if (f < 0.07) c = mix(s, C(250.,216.,166.), 0.6); bool gap = f < 0.022 || f > 0.978; if (gap) c = C(126.,84.,58.); h = gap ? 0.12 : 0.6; r = 0.7;`),
  // ---- strata and bark, used by plinth, rocks and trees ----
  soil: L(5, 1, 0.2, /* glsl */`
    c = C(136.,98.,74.); if (dash(uv, 7, 0.45, 0.44, 0.055, 0.0, 0.06, 311) > 0.0) c = C(116.,82.,64.); if (dash(uv + 0.3, 6, 0.32, 0.40, 0.045, 0.0, 0.06, 312) > 0.0) c = C(160.,120.,90.); vec3 p = cob(vec2(uv.x, -uv.y), 8, 0.20, 0.10, 0.24, 314); if (p.x > 0.0) c = p.x > 2.5 ? C(216.,200.,178.) : p.x > 1.5 ? C(188.,170.,150.) : C(152.,134.,122.); h = 0.45 + 0.3*fbm(uv, 6, 2, 313); r = 0.95;`),
  clay: L(6, 1, 0.25, /* glsl */`
    float w = 0.03*fbm(uv, 2, 2, 321), y = (uv.y + w)*8.0; vec3 q = h3(ivec2(1, int(mod(floor(y), 8.0))), 322); float f = fract(y); c = q.x > 0.6 ? C(232.,196.,152.) : q.x > 0.25 ? C(220.,182.,138.) : C(208.,166.,126.); if (f < 0.10*(1.0 + gn(uv*6.0, 6, 323))) c = C(178.,134.,102.); if (dash(uv, 6, 0.26, 0.46, 0.028, 0.0, 0.02, 324) > 0.0) c *= 0.88; h = 0.45 + 0.4*q.x; r = 0.92;`),
  barkPine: L(2.6, 0, 0.3, /* glsl */`
    vec2 k = laid(uv, ivec2(6, 4), 0.85, 0.085, 0.12, 333); vec3 s = k.y > 0.5 ? C(196.,136.,100.) : C(178.,120.,92.); c = k.x < 0.5 ? C(116.,76.,68.) : k.x > 2.5 ? C(222.,166.,122.) : k.x < 1.5 ? s*0.84 : s; h = k.x < 0.5 ? 0.15 : 0.6; r = 0.95;`),
  barkOak: L(2.6, 0, 0.3, BARK('9.0, 2.0', 342, 'C(112.,88.,80.)', 'C(168.,140.,118.)', 'C(192.,166.,138.)', 0.075)),
  barkBirch: L(2.6, 0, 0.3, /* glsl */`
    c = C(246.,240.,230.); if (gn(uv*4.0, 4, 351) > 0.22) c = C(228.,218.,212.); if (dash(uv, 7, 0.45, 0.42, 0.055, 0.0, 0.02, 352) > 0.0) c = C(118.,102.,100.); vec4 v = vor2(uv, ivec2(3, 3), 1.0, 353); if (v.z > 0.72 && v.x < 0.15) c = C(92.,78.,80.); h = 0.6; r = 0.85;`),
  barkPalm: L(2.2, 0, 0.3, /* glsl */`
    float y = uv.y*6.0 + 0.14*sin(uv.x*6.2832*3.0), f = fract(y); c = C(192.,156.,116.); if (f > 0.80) c = C(222.,190.,146.); if (f < 0.20) c = C(142.,108.,86.); h = 0.6; r = 0.95;`),
  barkSmooth: L(2.6, 0, 0.3, /* glsl */`
    c = C(156.,130.,114.); if (gna(uv*vec2(5.0, 3.0), ivec2(5, 3), 371) > 0.20) c = C(174.,148.,128.); if (dash(uv, 6, 0.34, 0.40, 0.045, 0.0, 0.03, 373) > 0.0) c = C(126.,102.,94.); h = 0.6; r = 0.9;`),
  coral: L(3.6, 1, 0.4, /* glsl */`
    vec4 v = vor(uv, 11, 0.85, 382); c = C(214.,214.,214.); if (v.x < 0.20) c = C(180.,180.,180.); else if (v.x < 0.32) c = C(238.,238.,238.); h = 0.35 + 0.5*sat(1.0-v.x); r = 0.85;`),
} satisfies Record<string, LayerRecipe>;
export type LayerName = keyof typeof LAYERS;
/** the recipe itself, with its optional fields visible */
export const layerRecipe = (n: LayerName): LayerRecipe => LAYERS[n];
