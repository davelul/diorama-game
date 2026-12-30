/**
 * Procedural surface recipes for the land kit. Every layer is one tileable GLSL function that paints albedo, height, roughness and cavity.
 * They are rendered once into the texture array of `LandBank` (bank.ts), so they may be as elaborate as they like.
 * `size` = world units per tile, `bump` = world height of the relief (h 0→1), used to derive the normal map.
 */
export interface LayerRecipe { size: number; bump: number; /** 0 = laid on top only, 1 = triplanar on slopes */ tri: number; /** sharpness of the height blend against neighbours (small = crisp) */ soft: number; glsl: string }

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
`;

/** body of `void layer(vec2 uv, inout vec3 c, inout float h, inout float r, inout float ao)` */
const L = (size: number, bump: number, tri: number, soft: number, glsl: string): LayerRecipe => ({ size, bump, tri, soft, glsl });
const TURF = (seed: number, soil: string, a: string, b: string, d: string, dead: string, deadAmt: number): string => /* glsl */`
  float m = fbm(uv, 4, 4, ${seed}); vec3 soil = ${soil}*(0.8+0.5*fbm(uv, 32, 3, ${seed + 1}));
  c = soil; h = 0.10 + 0.10*fbm(uv, 24, 3, ${seed + 2}); r = 0.95;
  for (int i = 0; i < 7; i++){ float f = float(i)/6.0; vec4 s = strand(uv, 26 + i*3, 0.95, 0.13, float(i)*1.7, 1.0, 1.4, ${seed + 10} + i*13); if (s.x > 0.0){ float hh = mix(0.12, 0.62, f) + s.x*0.34 + m*0.10; if (hh > h){ h = hh;
    vec3 g = mix(${a}, ${b}, sat(f*0.75 + (s.y-0.5)*0.6 + 0.15 + m*0.5)); g = mix(g, ${d}, sat(s.y*1.6-1.0)*0.7); if (fract(s.y*37.0) < ${deadAmt.toFixed(3)}) g = ${dead}*(0.7+0.5*s.y); c = g*(0.55+0.55*s.z)*(0.82 + 0.25*s.w); r = 0.72 + 0.2*s.y; } } }
  ao = mix(0.35, 1.0, ss(0.1, 0.75, h));`;

export const LAYERS = {
  grass: L(4.5, 0.10, 0, 0.35, TURF(11, 'C(58.,46.,28.)', 'C(48.,66.,24.)', 'C(112.,138.,54.)', 'C(146.,160.,74.)', 'C(168.,146.,86.)', 0.05)),
  dryGrass: L(4.5, 0.10, 0, 0.35, TURF(211, 'C(92.,70.,44.)', 'C(120.,104.,52.)', 'C(188.,166.,96.)', 'C(214.,194.,130.)', 'C(108.,120.,58.)', 0.12)),
  /** short velvety cushion moss */
  moss: L(3.6, 0.16, 1, 0.4, /* glsl */`
    vec4 v = vor(uv + 0.02*vec2(gn(uv*9.0, 9, 3), gn(uv*9.0, 9, 4)), 11, 0.95, 21); vec4 v2 = vor(uv, 23, 0.9, 22); float cush = sqrt(sat(1.0 - v.x*v.x*1.5))*0.6 + sqrt(sat(1.0-v2.x*v2.x*1.6))*0.25;
    float fz = vor(uv, 150, 1.0, 23).x; float f2 = fbm(uv, 64, 3, 24); h = cush + (1.0-fz)*0.12 + f2*0.06;
    c = mix(C(38.,50.,16.), C(98.,116.,38.), sat(h*1.05 + (v.z-0.5)*0.3)); c = mix(c, C(158.,164.,66.), sat((1.0-fz)*1.7-0.75)*ss(0.45, 0.95, h)); c = mix(c, C(122.,96.,44.), ss(0.86, 0.97, v2.z)*0.5);
    r = 0.96; ao = mix(0.35, 1.0, ss(0.15, 0.7, h));`),
  /** crumbly garden earth */
  dirt: L(4.2, 0.10, 1, 0.3, /* glsl */`
    float m = fbm(uv, 5, 5, 31); vec4 v = vor(uv, 34, 1.0, 32); vec4 v2 = vor(uv, 78, 1.0, 33); float clod = sqrt(sat(1.0-v.x*v.x*1.9))*ss(0.25, 0.7, v.z) ; float cr = sqrt(sat(1.0-v2.x*v2.x*2.0));
    h = 0.35 + m*0.35 + clod*0.28 + cr*0.12 + fbm(uv, 90, 2, 34)*0.08; c = mix(C(66.,50.,37.), C(136.,111.,85.), sat(h*0.95 + (v.z-0.5)*0.25)); c *= 0.9 + 0.25*fbm(uv, 120, 2, 35);
    vec3 p = peb(uv, 17, 0.35, 0.10, 0.24, 36); if (p.x > 0.0 && p.x*0.4+0.45 > h){ h = p.x*0.4+0.45; c = mix(C(128.,116.,100.), C(176.,160.,138.), p.y)*(0.75+0.3*p.x); }
    r = 0.94; ao = mix(0.5, 1.0, ss(0.2, 0.6, h));`),
  /** hard-packed road surface: fine grit pressed into clay, small worn stones flush with the ground */
  road: L(5, 0.055, 0, 0.3, /* glsl */`
    float m = fbm(uv, 4, 5, 41); float g = fbm(uv, 110, 2, 42); vec4 v = vor(uv, 120, 1.0, 43); h = 0.45 + m*0.25 + g*0.10 + (0.5-v.x)*0.10;
    c = mix(C(136.,108.,78.), C(190.,162.,124.), sat(0.5 + m*0.9 + g*0.35)); c = mix(c, C(112.,86.,60.), sat(-m*1.3)*0.5);
    vec3 p = peb(uv, 20, 0.62, 0.10, 0.34, 44); vec3 q = peb(uv, 46, 0.6, 0.12, 0.36, 45);
    if (q.x > 0.0){ float e = ss(0.0, 0.25, q.z); h = mix(h, 0.52+0.22*q.x, e); c = mix(c, mix(C(148.,130.,108.), C(206.,190.,164.), q.y), e*0.75); }
    if (p.x > 0.0){ float e = ss(0.0, 0.14, p.z); h = mix(h-0.12*(1.0-e), 0.56+0.34*min(p.x, 0.72), e); c = mix(c*0.72, mix(C(140.,128.,114.), C(204.,190.,168.), p.y)*(0.86+0.2*fbm(uv, 60, 3, 46)+0.1*p.x), e); r = 0.8; } else r = 0.93;
    ao = mix(0.55, 1.0, ss(0.25, 0.6, h));`),
  /** rounded setts, laid in rows; made for road-aligned uvs (u across, v along) but tiles anywhere */
  cobble: L(3.2, 0.15, 0, 0.18, /* glsl */`
    vec3 e = cellEdge(uv + 0.006*vec2(gn(uv*14.0, 14, 5), gn(uv*14.0, 14, 6)), ivec2(8, 9), 0.52, 51); float d = ss(0.02, 0.30, e.x); float dome = pow(d, 0.55); float n = fbm(uv, 28, 4, 52);
    float bed = 0.10 + 0.10*fbm(uv, 70, 3, 53); h = max(bed, 0.12 + dome*0.75 + (e.y-0.5)*0.14 + n*0.10*d); float st = ss(0.03, 0.09, e.x);
    vec3 s = mix(C(96.,94.,96.), C(168.,160.,148.), e.y); s = mix(s, C(150.,122.,104.), ss(0.72, 0.8, fract(e.y*7.3))*0.6); s *= 0.80 + 0.35*n + 0.25*dome; s = mix(s, s*1.35, ss(0.75, 1.0, dome)*0.35);
    c = mix(C(74.,60.,44.)*(0.8+0.6*fbm(uv, 90, 2, 54)), s, st); r = mix(0.96, 0.62 + 0.22*n, st); ao = mix(0.32, 1.0, ss(0.12, 0.6, h));`),
  /** cut paving slabs in running bond */
  paver: L(4, 0.08, 0, 0.15, /* glsl */`
    vec2 g = vec2(4.0, 6.0); vec2 p = uv*g; float row = floor(p.y); p.x += 0.5*mod(row, 2.0); ivec2 id = ivec2(int(mod(floor(p.x), 4.0)), int(mod(row, 6.0))); vec2 f = fract(p); vec3 q = h3(id, 61); vec2 d2 = min(f, 1.0-f)/g*4.0; float wob = 0.012*gn(uv*22.0, 22, 62); float e = min(d2.x, d2.y) + wob; float rc = length(max(0.09-d2, 0.0)); float d = min(e, 0.09-rc+wob);
    float n = fbm(uv, 12, 5, 63), n2 = fbm(uv, 80, 2, 64); float st = ss(0.012, 0.05, d); h = st*(0.62 + (q.x-0.5)*0.16 + n*0.12 + n2*0.05 + 0.10*ss(0.03, 0.2, d) + dot(f-0.5, q.yz-0.5)*0.12) + (1.0-st)*(0.12+0.1*n2);
    vec3 s = mix(C(140.,130.,114.), C(190.,178.,156.), q.y)*(0.9+0.3*n+0.15*n2); s = mix(s, C(122.,126.,110.), ss(0.1, 0.5, -n)*0.35); c = mix(C(84.,72.,52.)*(0.8+0.5*n2), s, st); r = mix(0.96, 0.7+0.2*n, st); ao = mix(0.35, 1.0, ss(0.1, 0.5, h));`),
  sand: L(5, 0.055, 0, 0.45, /* glsl */`
    float w = fbm(uv, 3, 4, 71); float a = uv.y*22.0 + w*3.2 + 0.6*gn(uv*8.0, 8, 72); float rip = pow(0.5+0.5*sin(a*6.2832), 1.5)*ss(-0.35, 0.35, fbm(uv, 3, 2, 73)+0.1); float g = h3(ivec2(uv*512.0), 74).x; float g2 = vor(uv, 170, 1.0, 75).x;
    h = 0.4 + w*0.35 + rip*0.22 + (0.5-g2)*0.06; c = mix(C(196.,166.,118.), C(236.,212.,168.), sat(h*0.9+0.1)); c *= 0.93 + 0.12*g; c = mix(c, C(146.,112.,82.), step(0.975, g)*0.6); c = mix(c, C(252.,244.,226.), step(g, 0.03)*0.7);
    vec3 p = peb(uv, 26, 0.10, 0.08, 0.2, 76); if (p.x > 0.0){ h += p.x*0.2; c = mix(C(170.,150.,130.), C(240.,226.,206.), p.y); } r = 0.92; ao = mix(0.75, 1.0, ss(0.2, 0.6, h));`),
  wetSand: L(5, 0.03, 0, 0.5, /* glsl */`
    float w = fbm(uv, 3, 4, 71); float g = h3(ivec2(uv*512.0), 74).x; h = 0.4 + w*0.35 + fbm(uv, 40, 3, 78)*0.08; c = mix(C(128.,100.,68.), C(166.,136.,98.), sat(h)); c *= 0.95+0.08*g; vec3 p = peb(uv, 22, 0.12, 0.08, 0.22, 79); if (p.x > 0.0){ h += p.x*0.3; c = mix(C(96.,88.,80.), C(196.,180.,160.), p.y); } r = 0.28 + 0.25*sat(w+0.4); ao = 1.0;`),
  coralSand: L(5, 0.05, 0, 0.45, /* glsl */`
    float w = fbm(uv, 3, 4, 271); float rip = pow(0.5+0.5*sin((uv.y*16.0 + w*3.0 + 0.7*gn(uv*6.0, 6, 272))*6.2832), 1.6); float g = h3(ivec2(uv*512.0), 274).x; h = 0.35 + w*0.3 + rip*0.3; c = mix(C(214.,194.,168.), C(250.,240.,220.), sat(h)); c = mix(c, C(232.,150.,130.), step(0.965, g)*0.6); c *= 0.95+0.08*fract(g*31.0);
    vec3 p = peb(uv, 24, 0.22, 0.08, 0.26, 276); if (p.x > 0.0){ h += p.x*0.25; c = p.y > 0.7 ? C(228.,132.,112.) : mix(C(226.,214.,196.), C(255.,250.,240.), p.y); } r = 0.85; ao = mix(0.7, 1.0, ss(0.2, 0.55, h));`),
  /** beach shingle / river gravel, three sizes */
  pebbles: L(3.6, 0.16, 0, 0.2, /* glsl */`
    c = C(92.,80.,66.)*(0.8+0.5*fbm(uv, 60, 3, 81)); h = 0.08; r = 0.9; for (int i = 0; i < 4; i++){ int n = 40 - i*8; vec3 p = peb(uv, n, 0.95, 0.30, 0.62, 82 + i*5); float hh = p.x*(0.35+0.16*float(i)) + 0.06*float(i); if (p.x > 0.0 && hh > h){ h = hh; vec3 k = mix(C(118.,114.,112.), C(196.,186.,172.), p.y); k = mix(k, C(164.,128.,104.), ss(0.7, 0.75, fract(p.y*5.0))*0.7); k = mix(k, C(84.,90.,100.), ss(0.8, 0.84, fract(p.y*11.0))*0.8);
      float band = ss(0.93, 1.0, sin(uv.x*90.0*(p.y+0.3) + uv.y*70.0 + p.y*40.0)); k = mix(k, C(236.,230.,220.), band*step(0.55, fract(p.y*17.0))*0.7); c = k*(0.62+0.5*p.x); r = 0.55 + 0.25*p.y; } } ao = mix(0.25, 1.0, ss(0.08, 0.55, h));`),
  gravel: L(3.4, 0.09, 0, 0.25, /* glsl */`
    c = C(112.,100.,84.)*(0.8+0.5*fbm(uv, 60, 3, 281)); h = 0.1; r = 0.92; for (int i = 0; i < 3; i++){ vec4 v = vor(uv, 64 - i*14, 1.0, 282+i*3); float k = sat(1.0-v.x*2.1); if (v.z > 0.3 && k*0.7+0.1*float(i) > h){ h = k*0.7+0.1*float(i); c = mix(C(120.,114.,106.), C(204.,196.,182.), v.w)*(0.72+0.4*k); } } ao = mix(0.4, 1.0, ss(0.1, 0.5, h));`),
  /** weathered stratified cliff: chiselled planes, bedding lines, lichen */
  rock: L(7, 0.55, 1, 0.22, /* glsl */`
    vec2 q = uv + 0.035*vec2(fbm(uv, 4, 4, 91), fbm(uv, 4, 4, 92)); vec3 a = facet(q, ivec2(4, 7), 0.95, 0.9, 93), b = facet(q, ivec2(9, 17), 0.95, 1.0, 94), d = facet(q, ivec2(23, 38), 0.95, 1.1, 195); float n = fbm(uv, 14, 5, 96);
    float wv = fbm(uv, 3, 3, 95)*0.06; float y = (uv.y + wv)*9.0; float bid = h3(ivec2(3, int(mod(floor(y), 9.0))), 90).x; float ly = fract(y); float seam = 1.0 - (1.0-ss(0.0, 0.10, ly))*step(0.35, bid); float fine = gna(vec2(uv.x*3.0, (uv.y + wv + 0.01*n)*72.0), ivec2(3, 72), 99);
    float cr = 1.0-(1.0-ss(0.0, 0.055, a.z))*step(0.45, a.y); h = 0.04 + a.x*0.42 + b.x*0.27 + d.x*0.10 + n*0.13 + fine*0.05 + (bid-0.5)*0.12; h *= mix(0.62, 1.0, cr)*mix(0.72, 1.0, seam);
    float w = fbm(uv, 4, 4, 97); vec3 k = mix(C(92.,88.,85.), C(172.,165.,155.), sat(h*1.05 + n*0.30 + fine*0.10)); k = mix(k, C(150.,130.,108.), ss(0.0, 0.45, w)*0.45); k = mix(k, C(104.,108.,116.), ss(0.0, 0.4, -w)*0.4); k *= mix(0.50, 1.0, cr)*mix(0.62, 1.0, seam); k *= 0.92 + 0.16*b.y;
    vec4 lv = vor(uv + 0.02*n, 13, 1.0, 98); float li = ss(0.30, 0.22, lv.x + 0.25*fbm(uv, 40, 3, 100))*step(0.72, lv.z)*ss(0.35, 0.5, h); k = mix(k, mix(C(178.,182.,160.), C(186.,160.,92.), step(0.93, lv.z)), li*0.55); c = k; r = 0.90 - 0.14*sat(h); ao = mix(0.42, 1.0, ss(0.10, 0.5, h));`),
  /** warm layered sandstone */
  sandstone: L(6.5, 0.30, 1, 0.25, /* glsl */`
    float wv = fbm(uv, 3, 4, 301)*0.07; float y = uv.y + wv; float n = fbm(uv, 14, 5, 302); vec3 id = h3(ivec2(0, int(mod(floor(y*13.0), 13.0))), 303); float ly = fract(y*13.0); float led = ss(0.0, 0.16, ly)*ss(1.0, 0.72, ly); vec4 v = vor2(uv, ivec2(6, 13), 0.9, 304); float jn = ss(0.0, 0.05, v.y-v.x);
    h = 0.2 + id.x*0.34 + led*0.26 + n*0.22; h *= mix(0.8, 1.0, jn); c = mix(C(176.,112.,70.), C(228.,178.,122.), sat(id.y*0.8+0.2+n*0.5)); c = mix(c, C(240.,212.,168.), ss(0.8, 0.9, id.z)*0.6); c *= 0.78 + 0.35*led; float fine = 0.5+0.5*sin(y*6.2832*78.0); c *= 0.94+0.08*fine; h += fine*0.02; r = 0.92; ao = mix(0.5, 1.0, ss(0.2, 0.6, h));`),
  basalt: L(5, 0.30, 1, 0.2, /* glsl */`
    vec3 e = cellEdge(uv, ivec2(6, 6), 0.62, 101); float st = ss(0.02, 0.12, e.x); float n = fbm(uv, 18, 5, 102); float pit = 1.0 - ss(0.12, 0.3, vor(uv, 46, 1.0, 103).x)*1.0; h = st*(0.45 + e.y*0.4 + n*0.12 - pit*0.10) + 0.05*n; c = mix(C(38.,37.,42.), C(88.,86.,92.), sat(h*0.9+n*0.3)); c = mix(c, C(104.,82.,70.), ss(0.15, 0.5, fbm(uv, 5, 3, 104))*0.3); c *= mix(0.45, 1.0, st); r = 0.72 + 0.15*n; ao = mix(0.3, 1.0, ss(0.05, 0.5, h));`),
  snow: L(7, 0.10, 0, 0.6, /* glsl */`
    float w = fbm(uv, 3, 5, 111); float w2 = fbm(uv, 24, 4, 112); float g = h3(ivec2(uv*512.0), 113).x; h = 0.55 + w*0.5 + w2*0.10; c = mix(C(206.,220.,240.), C(250.,252.,255.), sat(h)); r = 0.62 - 0.35*step(0.985, g) + 0.1*w2; ao = mix(0.85, 1.0, sat(h));`),
  ice: L(7, 0.05, 1, 0.3, /* glsl */`
    float w = fbm(uv, 4, 5, 121); vec3 e = cellEdge(uv + 0.05*vec2(fbm(uv, 5, 4, 122), fbm(uv, 5, 4, 123)), ivec2(4), 1.0, 124); vec3 e2 = cellEdge(uv + 0.03*vec2(fbm(uv, 9, 4, 125), fbm(uv, 9, 4, 126)), ivec2(11), 1.0, 127); float cr = 1.0-ss(0.0, 0.035, e.x), c2 = 1.0-ss(0.0, 0.05, e2.x); float bub = ss(0.16, 0.05, vor(uv, 38, 1.0, 128).x)*ss(0.0, 0.4, w);
    h = 0.6 + w*0.15 - cr*0.4 - c2*0.08; c = mix(C(96.,152.,184.), C(190.,222.,236.), sat(0.45+w*0.9)); c = mix(c, C(244.,250.,254.), sat(cr*0.9 + c2*0.35 + bub*0.8)); r = 0.10 + 0.4*cr + 0.18*sat(w) + bub*0.2; ao = 1.0;`),
  mud: L(5, 0.09, 0, 0.45, /* glsl */`
    float w = fbm(uv, 4, 5, 131), n = fbm(uv, 30, 4, 132); vec4 v = vor(uv, 9, 1.0, 133); float dent = ss(0.5, 0.1, v.x)*step(0.55, v.z); h = 0.5 + w*0.45 + n*0.10 - dent*0.22; c = mix(C(56.,42.,30.), C(108.,84.,60.), sat(h*0.9)); float wet = ss(0.52, 0.34, h); c *= mix(1.0, 0.66, wet); r = mix(0.82, 0.16, wet); ao = mix(0.7, 1.0, sat(h*1.4));`),
  /** spruce floor: needles, twigs, cone scales over dark humus */
  needles: L(4, 0.09, 0, 0.35, /* glsl */`
    float m = fbm(uv, 5, 4, 141); c = C(52.,36.,24.)*(0.8+0.6*fbm(uv, 40, 3, 142)); h = 0.12 + 0.1*m; r = 0.95;
    for (int i = 0; i < 8; i++){ float f = float(i)/7.0; vec4 s = strand(uv, 30 + i*3, 0.7, 0.055, float(i)*2.1, 1.0, 0.5, 143 + i*11); if (s.x > 0.0){ float hh = 0.1 + f*0.45 + s.x*0.3 + m*0.12; if (hh > h){ h = hh; vec3 k = mix(C(96.,58.,32.), C(176.,118.,66.), s.y); k = mix(k, C(92.,98.,44.), step(0.86, fract(s.y*13.0))); c = k*(0.5+0.6*s.z)*(0.65+0.45*f); r = 0.75; } } }
    vec4 t = strand(uv, 7, 0.9, 0.05, 0.3, 1.0, 0.7, 149); if (t.x > 0.62){ h = 0.75 + 0.2*t.z; c = mix(C(78.,62.,50.), C(132.,112.,92.), t.z)*(0.85+0.3*fbm(uv, 80, 2, 150)); r = 0.85; } ao = mix(0.35, 1.0, ss(0.1, 0.6, h));`),
  /** broadleaf litter */
  leaves: L(4, 0.10, 0, 0.3, /* glsl */`
    float m = fbm(uv, 5, 4, 161); c = C(60.,42.,28.)*(0.8+0.6*fbm(uv, 40, 3, 162)); h = 0.1; r = 0.95;
    for (int i = 0; i < 7; i++){ int n = 13 + i; vec2 p = uv*float(n); ivec2 g0 = ivec2(floor(p)); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ ivec2 g = g0 + ivec2(x, y); vec3 q = h3(wr(g, n), 163+i*3), q2 = h3(wr(g, n), 190+i*3); float a = q.z*6.2832; vec2 v = p - vec2(g) - q.xy; v = mat2(cos(a), -sin(a), sin(a), cos(a))*v; float L2 = 0.52; float t = v.x/L2; if (abs(t) > 1.0) continue; float w = 0.27*pow(1.0-t*t, 0.75)*(1.0-0.25*t); float e = 1.0-abs(v.y)/w; if (e <= 0.0) continue; float hh = 0.12*float(i) + 0.1 + 0.16*q2.x + 0.08*sqrt(sat(e)) + t*0.08*(q2.y-0.5); if (hh > h){ h = hh; vec3 k = mix(C(122.,74.,38.), C(196.,130.,62.), q2.y); k = mix(k, C(172.,62.,34.), step(0.78, q2.z)); k = mix(k, C(208.,170.,80.), step(q2.z, 0.14)); float vein = ss(0.10, 0.0, abs(v.y)/w) + 0.5*ss(0.8, 1.0, sin((t*7.0+abs(v.y)*16.0)*3.0)); c = k*(0.68+0.3*sqrt(e)+0.14*vein)*(0.55+0.075*float(i)); r = 0.72; } } } ao = mix(0.4, 1.0, ss(0.1, 0.65, h));`),
  /** damp jungle floor: dark humus, big leaves, tiny ferns of green */
  jungle: L(4.5, 0.12, 0, 0.35, /* glsl */`
    float m = fbm(uv, 5, 5, 171); c = mix(C(40.,30.,20.), C(70.,52.,34.), sat(0.5+m)); h = 0.16 + 0.12*m + 0.08*fbm(uv, 40, 3, 172); r = 0.85;
    for (int i = 0; i < 5; i++){ vec4 s = strand(uv, 9 + i*4, 0.85, 0.24, float(i)*1.9, 1.0, 0.8, 173 + i*7); if (s.x > 0.3){ float hh = 0.14+0.11*float(i) + s.x*0.2; if (hh > h){ h = hh; vec3 k = mix(C(92.,62.,36.), C(150.,108.,58.), s.y); k = mix(k, C(56.,86.,36.), step(0.55, fract(s.y*9.0))); c = k*(0.55+0.5*s.z)*(0.7+0.1*float(i)); r = 0.55+0.2*s.y; } } }
    vec4 v = vor(uv, 60, 1.0, 177); float g = ss(0.05, 0.35, m)*ss(0.45, 0.1, v.x); c = mix(c, C(76.,104.,34.), g*0.75); h += g*0.1; ao = mix(0.35, 1.0, ss(0.12, 0.6, h));`),
  /** ploughed furrows running along u */
  tilled: L(4, 0.34, 0, 0.3, /* glsl */`
    float n = fbm(uv, 6, 4, 181); float y = uv.y*5.0 + n*0.18; float f = 0.5+0.5*cos(y*6.2832); vec4 v = vor(uv, 30, 1.0, 182); float cl = sqrt(sat(1.0-v.x*v.x*1.8)); h = 0.12 + pow(f, 0.8)*0.6 + cl*0.18*ss(0.2, 0.8, v.z) + fbm(uv, 60, 3, 183)*0.08; c = mix(C(48.,33.,22.), C(112.,80.,54.), sat(h*1.05)); c *= 0.88+0.24*v.w; vec4 s = strand(uv, 18, 0.7, 0.05, 0.0, 0.5, 0.6, 184); if (s.x > 0.72){ c = mix(c, C(198.,168.,104.), 0.7); h += 0.05; } r = 0.95; ao = mix(0.4, 1.0, ss(0.12, 0.6, h));`),
  /** craft felt: matted wool fibres */
  felt: L(4, 0.035, 1, 0.3, /* glsl */`
    float m = fbm(uv, 6, 4, 191); h = 0.4 + m*0.2; float t = 0.0; for (int i = 0; i < 6; i++){ vec4 s = strand(uv, 40 + i*6, 0.98, 0.05, float(i), 1.0, 2.6, 192 + i*5); t = max(t, s.x*(0.6+0.08*float(i))*s.z); } float n = fbm(uv, 128, 2, 198); h += t*0.4 + n*0.12; c = C(150.,150.,150.)*(0.72 + 0.4*t + 0.14*n + 0.12*m); r = 1.0; ao = mix(0.75, 1.0, h);`),
  /** planed boards along v, satin oil */
  wood: L(6, 0.05, 1, 0.2, /* glsl */`
    float bx = uv.x*6.0; float id = floor(bx); vec3 q = h3(ivec2(int(id), 3), 201); vec2 p = vec2(fract(bx), fract(uv.y + q.x)); float gap = ss(0.0, 0.018, p.x)*ss(1.0, 0.982, p.x);
    float wob = fbm(vec2(uv.x, uv.y), 3, 3, 202)*0.8; float cx = p.x - 0.5 + (q.y-0.5)*0.7; float rad = sqrt(cx*cx*6.0 + 0.12*pow(sin((uv.y + q.z)*6.2832)*0.5 + wob, 2.0)); float ring = fract(rad*(8.0 + q.x*4.0) + 0.10*gna(vec2(uv.x*24.0, uv.y*4.0), ivec2(24, 4), 203)); ring = ss(0.2, 0.92, ring)*ss(1.0, 0.94, ring); float gr = gna(vec2(uv.x*128.0, uv.y*8.0), ivec2(128, 8), 204)*0.6 + gna(vec2(uv.x*64.0, uv.y*4.0), ivec2(64, 4), 206)*0.5; float pore = gna(vec2(uv.x*200.0, uv.y*16.0), ivec2(200, 16), 205);
    h = 0.62*gap + 0.10*(1.0-ring) + 0.08*gr + 0.06*pore; c = mix(C(186.,138.,90.), C(122.,80.,48.), ring*0.75); c = mix(c, C(206.,164.,114.), sat(gr*0.8)*0.5); c *= 0.90 + 0.22*(q.z-0.5) + 0.10*pore; c *= mix(0.25, 1.0, gap); r = 0.50 + 0.12*ring + 0.1*sat(pore); ao = mix(0.4, 1.0, gap);`),
  // ---- strata and bark, used by plinth, rocks and trees ----
  soil: L(4, 0.16, 1, 0.3, /* glsl */`
    float m = fbm(uv, 5, 5, 311); vec4 v = vor(uv, 22, 1.0, 312), v2 = vor(uv, 60, 1.0, 313); h = 0.3 + m*0.3 + sqrt(sat(1.0-v.x*v.x*1.9))*0.3*ss(0.1, 0.8, v.z) + sqrt(sat(1.0-v2.x*v2.x*2.0))*0.14; c = mix(C(40.,30.,22.), C(96.,74.,54.), sat(h)); vec3 p = peb(uv, 12, 0.4, 0.08, 0.24, 314); if (p.x > 0.0 && p.x*0.5+0.4 > h){ h = p.x*0.5+0.4; c = mix(C(116.,106.,94.), C(178.,166.,148.), p.y)*(0.7+0.35*p.x); }
    vec4 s = strand(uv, 9, 0.95, 0.035, 0.2, 0.8, 1.8, 315); if (s.x > 0.45){ h = max(h, 0.6+0.2*s.z); c = mix(C(124.,92.,62.), C(176.,140.,100.), s.z); } r = 0.95; ao = mix(0.4, 1.0, ss(0.15, 0.6, h));`),
  clay: L(5, 0.12, 1, 0.3, /* glsl */`
    float wv = fbm(uv, 3, 4, 321)*0.09; float n = fbm(uv, 14, 5, 323); float y = uv.y + wv + n*0.006; vec3 q = h3(ivec2(1, int(mod(floor(y*13.0), 13.0))), 322); float ly = fract(y*13.0); float led = ss(0.0, 0.2, ly); float fine = gna(vec2(uv.x*4.0, y*96.0), ivec2(4, 96), 325);
    vec3 e = cellEdge(uv + 0.03*vec2(fbm(uv, 9, 3, 326), 0.0), ivec2(7, 3), 0.95, 324); float cr = (1.0-ss(0.0, 0.022, e.x))*step(0.55, e.y); h = 0.42 + q.x*0.22 + n*0.22 + fine*0.07 + led*0.08 - cr*0.30; c = mix(C(142.,108.,80.), C(204.,172.,134.), sat(q.y*0.75 + 0.18 + n*0.5 + fine*0.12)); c = mix(c, C(164.,112.,80.), ss(0.72, 0.8, q.z)*0.55); c *= (1.0-0.4*cr)*mix(0.86, 1.0, led);
    vec3 p = peb(uv, 13, 0.16, 0.08, 0.26, 327); if (p.x > 0.0){ float k = ss(0.0, 0.2, p.z); h = mix(h, 0.6+0.35*p.x, k); c = mix(c, mix(C(130.,122.,112.), C(188.,178.,162.), p.y), k); } r = 0.90; ao = mix(0.6, 1.0, ss(0.2, 0.55, h));`),
  barkPine: L(2.6, 0.16, 0, 0.2, /* glsl */`
    vec2 q = uv + 0.03*vec2(fbm(uv, 6, 3, 331), fbm(uv, 6, 3, 332)); vec3 e = cellEdge(q, ivec2(9, 5), 0.95, 333); float d = ss(0.0, 0.16, e.x); float n = fbm(uv*vec2(1.0, 1.0), 20, 5, 334); float fl = 0.5+0.5*sin((e.x*30.0+n*3.0)); h = 0.1 + pow(d, 0.7)*0.62 + (e.y-0.5)*0.15 + n*0.16 + fl*0.05*d; c = mix(C(84.,62.,50.), C(152.,116.,90.), sat(h*0.95)); c = mix(c, C(180.,148.,118.), ss(0.7, 0.95, h)*0.5); c = mix(c, C(112.,112.,84.), ss(0.2, 0.45, fbm(uv, 7, 4, 335))*0.35); r = 0.92; ao = mix(0.3, 1.0, ss(0.1, 0.6, h));`),
  barkOak: L(2.6, 0.16, 0, 0.2, /* glsl */`
    float wv = fbm(uv, 5, 3, 341)*0.05; vec2 q = vec2(uv.x + wv, uv.y); float a = abs(gna(q*vec2(16.0, 3.0), ivec2(16, 3), 342)), b = abs(gna(q*vec2(30.0, 7.0), ivec2(30, 7), 346)); float rd = ss(0.0, 0.26, a)*mix(0.62, 1.0, ss(0.0, 0.30, b)); float n = fbm(uv, 18, 5, 343); float str = gna(vec2(uv.x*64.0, uv.y*8.0), ivec2(64, 8), 344); h = 0.10 + rd*0.62 + n*0.20 + str*0.08; c = mix(C(76.,64.,54.), C(146.,130.,112.), sat(h*0.95)); c = mix(c, C(116.,120.,88.), ss(0.12, 0.45, fbm(uv, 6, 4, 345))*0.4); r = 0.94; ao = mix(0.5, 1.0, ss(0.08, 0.6, h));`),
  barkBirch: L(2.4, 0.05, 0, 0.2, /* glsl */`
    float n = fbm(uv, 12, 5, 351); c = mix(C(206.,198.,186.), C(246.,242.,232.), sat(0.55+n)); h = 0.6 + n*0.12; r = 0.68; vec4 s = strand(uv*vec2(1.0, 1.0), 9, 0.75, 0.055, 0.0, 0.03, 0.4, 352); if (s.x > 0.4){ c = mix(c, C(62.,54.,50.), 0.85*ss(0.0, 0.5, s.z)); h -= 0.16; }
    vec4 v = vor2(uv, ivec2(4, 5), 1.0, 353); float d = v.x + fbm(uv, 16, 3, 354)*0.35; float sc = step(0.62, v.z)*ss(0.30, 0.16, d); c = mix(c, C(40.,34.,32.), sc); h = mix(h, 0.25+0.5*n, sc); r = mix(r, 0.92, sc); vec4 l = strand(uv, 40, 0.5, 0.05, 0.0, 0.02, 0.0, 355); if (l.x > 0.7) c *= 0.86; ao = 1.0-0.3*sc;`),
  barkPalm: L(2.2, 0.16, 0, 0.2, /* glsl */`
    float n = fbm(uv, 14, 5, 361); float y = uv.y*9.0 + 0.12*sin(uv.x*6.2832*3.0) + n*0.15; float f = fract(y); h = 0.2 + 0.6*pow(1.0-f, 0.6)*ss(0.0, 0.08, f) + n*0.12; float str = gna(vec2(uv.x*96.0, uv.y*18.0), ivec2(96, 18), 362); h += str*0.06; c = mix(C(92.,72.,54.), C(172.,146.,114.), sat(h + 0.1)); r = 0.92; ao = mix(0.4, 1.0, ss(0.15, 0.5, h));`),
  barkSmooth: L(2.6, 0.07, 0, 0.2, /* glsl */`
    float n = fbm(uv, 9, 5, 371), s = gna(vec2(uv.x*10.0, uv.y*40.0 + n*2.0), ivec2(10, 40), 372); vec4 l = strand(uv, 16, 0.6, 0.05, 0.0, 0.05, 0.2, 373); h = 0.55 + n*0.25 + s*0.06; c = mix(C(78.,66.,58.), C(142.,124.,110.), sat(h)); if (l.x > 0.55){ c = mix(c, C(168.,142.,120.), 0.6*l.z); h += 0.08; } c = mix(c, C(120.,128.,96.), ss(0.15, 0.4, fbm(uv, 5, 4, 374))*0.35); r = 0.82; ao = mix(0.7, 1.0, h);`),
  coral: L(3, 0.14, 1, 0.3, /* glsl */`
    float n = fbm(uv, 10, 4, 381); vec4 v = vor(uv, 26, 0.9, 382); float pol = ss(0.42, 0.18, v.x); float rim = ss(0.10, 0.0, abs(v.x-0.34)); h = 0.4 + n*0.2 + rim*0.35 - pol*0.2; c = C(200.,200.,200.)*(0.66 + rim*0.36 - pol*0.18 + n*0.15); r = 0.8; ao = mix(0.55, 1.0, ss(0.2, 0.6, h));`),
} satisfies Record<string, LayerRecipe>;
export type LayerName = keyof typeof LAYERS;
