/** Tileable procedural-noise GLSL shared by every TextureForge recipe. All noises take an integer period so the result wraps. */
export const NOISE_GLSL = /* glsl */`
#define PI 3.14159265359
#define TAU 6.28318530718
#define sat(x) clamp(x, 0.0, 1.0)
#define ss smoothstep
vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b), vec3(2.2)); }
uvec2 pcg2(uvec2 v){ v = v*1664525u + 1013904223u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v >> 16u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v >> 16u; return v; }
/** two randoms for wrapped lattice cell c */
vec2 H2(vec2 c, vec2 per, float s){ vec2 i = mod(c, per); return vec2(pcg2(uvec2(i) + uvec2(uint(s*13.0)*7919u, uint(s*7.0)*104729u + 17u))) / 4294967295.0; }
float H1(vec2 c, vec2 per, float s){ return H2(c, per, s).x; }
vec2 qz(vec2 f){ return f*f*f*(f*(f*6.0 - 15.0) + 10.0); }
/** value noise 0..1 */
float vn(vec2 p, vec2 per, float s){
  vec2 i = floor(p), f = qz(p - i);
  return mix(mix(H1(i, per, s), H1(i + vec2(1, 0), per, s), f.x), mix(H1(i + vec2(0, 1), per, s), H1(i + vec2(1, 1), per, s), f.x), f.y);
}
float gd(vec2 c, vec2 d, vec2 per, float s){ float a = H1(c, per, s)*TAU; return dot(vec2(cos(a), sin(a)), d); }
/** gradient noise ~ -0.7..0.7 */
float gn(vec2 p, vec2 per, float s){
  vec2 i = floor(p), f = p - i, u = qz(f);
  return mix(mix(gd(i, f, per, s), gd(i + vec2(1, 0), f - vec2(1, 0), per, s), u.x), mix(gd(i + vec2(0, 1), f - vec2(0, 1), per, s), gd(i + vec2(1, 1), f - vec2(1, 1), per, s), u.x), u.y) * 1.4;
}
/** fractal gradient noise ~ -1..1; u in 0..1 tile space, per = cells of the first octave */
float fbm(vec2 u, vec2 per, int oct, float s){
  float a = 0.5, r = 0.0; for (int i = 0; i < oct; i++){ r += a*gn(u*per, per, s + float(i)); per *= 2.0; a *= 0.5; } return r*1.25;
}
float fbmg(vec2 u, vec2 per, int oct, float gain, float s){
  float a = 1.0, r = 0.0, n = 0.0; for (int i = 0; i < oct; i++){ r += a*gn(u*per, per, s + float(i)); n += a; per *= 2.0; a *= gain; } return r/n*1.3;
}
float ridge(vec2 u, vec2 per, int oct, float s){
  float a = 0.5, r = 0.0, n = 0.0; for (int i = 0; i < oct; i++){ float g = 1.0 - abs(gn(u*per, per, s + float(i))); r += a*g*g; n += a; per *= 2.0; a *= 0.5; } return r/n;
}
struct Vo { float f1; float f2; vec2 id; vec2 d; float edge; };
/** Worley: f1, f2, random id of nearest cell, vector to it, exact distance to the cell border */
Vo voro(vec2 p, vec2 per, float jit, float s){
  Vo o; o.f1 = 9.0; o.f2 = 9.0; vec2 n = floor(p), f = p - n, mg = vec2(0), mr = vec2(0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j); vec2 h = H2(n + g, per, s); vec2 r = g + 0.5 + (h - 0.5)*jit - f; float d = dot(r, r);
    if (d < o.f1){ o.f2 = o.f1; o.f1 = d; mr = r; mg = g; } else if (d < o.f2) o.f2 = d; }
  o.edge = 9.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){ vec2 g = mg + vec2(i, j); vec2 h = H2(n + g, per, s); vec2 r = g + 0.5 + (h - 0.5)*jit - f;
    if (dot(mr - r, mr - r) > 1e-5) o.edge = min(o.edge, dot(0.5*(mr + r), normalize(r - mr))); }
  o.f1 = sqrt(o.f1); o.f2 = sqrt(o.f2); o.id = H2(n + mg, per, s + 3.0); o.d = mr; return o;
}
/** cheap Worley without borders */
vec4 voroF(vec2 p, vec2 per, float jit, float s){
  float f1 = 9.0, f2 = 9.0; vec2 n = floor(p), f = p - n, id = vec2(0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j); vec2 h = H2(n + g, per, s); vec2 r = g + 0.5 + (h - 0.5)*jit - f; float d = dot(r, r);
    if (d < f1){ f2 = f1; f1 = d; id = h; } else if (d < f2) f2 = d; }
  return vec4(sqrt(f1), sqrt(f2), id);
}
/** scattered short strokes (straw, fibres, scratches): p in cells; returns (height 0..1, random id, coverage). len/wid in cell units */
vec3 strokes(vec2 u, vec2 per, float ang, float spread, float len, float wid, float s){
  vec2 p = u*per, n = floor(p), f = p - n; vec3 o = vec3(0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j); vec2 h = H2(n + g, per, s), h2 = H2(n + g, per, s + 5.0);
    vec2 r = f - g - h; float a = ang + (h2.x - 0.5)*spread; vec2 t = vec2(cos(a), sin(a)); float al = dot(r, t), ac = dot(r, vec2(-t.y, t.x)) + al*al*(h2.y - 0.5)*0.5;
    float w = wid*(0.6 + 0.8*h2.y); float q = sat(1.0 - abs(ac)/w)*ss(len, len*0.7, abs(al)); float z = q > 0.0 ? 0.25 + 0.75*h2.y + 0.0001 : 0.0; float hh = sqrt(q)*z;
    if (hh > o.x) o = vec3(hh, h2.y*0.5 + h.x*0.5, 1.0); }
  return o;
}
`;
