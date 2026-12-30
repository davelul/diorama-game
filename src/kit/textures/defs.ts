/**
 * TextureForge recipes. Each is a GLSL body of `void surf(vec2 u, inout S s)`; u = 0..1 over the tile, everything must wrap.
 *   s.h  height 0..1 (× amp = world units)     s.c  albedo, linear, roughly neutral & bright: it is multiplied by the tint
 *   s.r  roughness                              s.m  "integrity" 0..1: where the coat (paint, patina, polish…) breaks first — low = first
 * tile = world size of one repeat [along grain, across]. range = max slope stored (smaller = more precision).
 */
export interface TexDef { glsl: string; tile: [number, number]; amp: number; range?: number; cavity?: number; raw?: boolean; pars?: string }

const WOOD = /* glsl */`
/** grain along x. returns (height, latewood, ring tone, pores) */
vec4 wood(vec2 u, float rings, float warp, vec2 kn, float s){
  float w = fbm(u, vec2(2, 3), 3, s)*warp + fbm(u, vec2(5, 14), 3, s + 9.0)*0.35;
  float v = u.y*rings; float knot = 0.0, kr = 0.0;
  if (kn.x > 0.0){ vec2 per = kn; vec2 p = u*per, n = floor(p); float irr = fbm(u, vec2(14, 9), 2, s + 61.0);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = n + vec2(i, j); vec2 h = H2(g, per, s + 21.0); if (h.x > 0.42) continue; vec2 h2 = H2(g, per, s + 31.0);
      vec2 d = (p - g - 0.2 - 0.6*h2)*vec2(1.0/per.x*3.0, 1.0/per.y*1.5)*(8.0 + 9.0*h.y); float r2 = dot(d*vec2(0.42, 1.0), d*vec2(0.42, 1.0));
      v += exp(-r2*0.42)*1.7*d.y/(0.35 + abs(d.y)); float rr = length(d*vec2(0.72, 1.0))*(1.0 + 0.35*irr); float k = ss(1.0, 0.55, rr); if (k > knot){ knot = k; kr = rr; } } }
  v += w; float f = fract(v), id = H1(vec2(floor(v), 3.0), vec2(rings, 7.0), s);
  float late = ss(0.25, 0.88, f)*ss(1.0, 0.92, f);
  float fib = fbmg(u, vec2(7, 120), 3, 0.75, s + 40.0);
  float pore = ss(0.25, 0.6, gn(u*vec2(34, 190), vec2(34, 190), s + 50.0) + 0.2*late);
  if (knot > 0.0){ float kl = ss(0.2, 0.9, fract(kr*4.5 + fib*0.2)); late = mix(late, 0.35 + 0.65*kl + 0.3*ss(0.55, 0.9, kr), knot); }
  return vec4(0.55 + 0.28*late + 0.16*fib - 0.3*pore - 0.12*knot*ss(0.5, 1.0, kr), late, id + knot*2.0, pore);
}`;

export const TEX = {
  /** four independent smooth noises in rgba — macro variation & weather masks */
  macro: { tile: [1, 1], amp: 0, raw: true, glsl: /* glsl */`
    s.c = vec3(fbm(u, vec2(3), 5, 1.0), fbm(u, vec2(4), 5, 11.0), fbm(u, vec2(6), 4, 21.0))*0.62 + 0.5; s.m = fbm(u, vec2(16), 4, 31.0)*0.6 + 0.5;` },

  // ---------- wood ----------
  wood: { tile: [3, 1.5], amp: 0.012, range: 0.5, pars: WOOD, glsl: /* glsl */`
    vec4 w = wood(u, 17.0, 1.7, vec2(2, 3), 1.0); float fine = fbmg(u, vec2(3, 90), 3, 0.7, 60.0);
    float kn = sat(w.z - 1.0);
    s.c = mix(vec3(1.0, 0.985, 0.96), vec3(0.66, 0.53, 0.42), w.y*0.8); s.c *= 0.93 + 0.1*fine + 0.08*(fract(w.z) - 0.5);
    s.c = mix(s.c, mix(vec3(0.62, 0.4, 0.26), vec3(0.24, 0.14, 0.09), w.y), kn*0.8); s.c *= 1.0 - 0.3*w.w;
    s.h = w.x; s.r = 0.62 - 0.12*w.y + 0.12*w.w + 0.05*fine; s.m = 0.5 + 0.35*fbm(u, vec2(5, 9), 4, 70.0) + 0.2*(w.y - 0.5);` },

  plank: { tile: [3, 1.5], amp: 0.03, range: 0.9, pars: WOOD, glsl: /* glsl */`
    vec4 w = wood(u, 19.0, 2.1, vec2(3, 4), 2.0); float fine = fbmg(u, vec2(4, 150), 3, 0.8, 60.0);
    // long drying checks that open and close
    float cx = fbm(u, vec2(3, 5), 3, 80.0); float cl = abs(fract(u.y*9.0 + cx*1.4) - 0.5); float gate = ss(0.1, 0.5, fbm(u, vec2(4, 9), 3, 90.0)); float ck = ss(0.075, 0.0, cl)*gate;
    float gr = fbm(u, vec2(3, 6), 4, 100.0)*0.5 + 0.5; float kn = sat(w.z - 1.0);
    s.h = w.x*0.8 + 0.12*fine - 0.75*ck;
    s.c = mix(vec3(1.0, 0.985, 0.95), vec3(0.6, 0.52, 0.45), w.y*0.75)*(0.86 + 0.2*fine + 0.14*(fract(w.z) - 0.5));
    s.c = mix(s.c, vec3(dot(s.c, vec3(0.33)))*vec3(0.96, 1.0, 1.05), gr*0.7); s.c = mix(s.c, mix(vec3(0.5, 0.36, 0.26), vec3(0.2, 0.13, 0.09), w.y), kn*0.75);
    s.c *= mix(1.0, 0.22, ck)*(1.0 - 0.35*w.w); s.r = 0.86 - 0.08*w.y + 0.05*fine; s.m = 0.5 + 0.4*fbm(u, vec2(5, 11), 4, 70.0) + 0.15*fine;` },

  endgrain: { tile: [1, 1], amp: 0.016, range: 0.7, glsl: /* glsl */`
    vec2 d = u - 0.5; float a = atan(d.y, d.x); float r = length(d)*(1.0 + 0.06*sin(a*2.0 + 1.0) + 0.05*sin(a*3.0 + 2.2)) ; r = min(r, 0.75);
    float v = r*30.0 + 0.5*fbm(u, vec2(4), 3, 1.0); float f = fract(v), late = ss(0.3, 0.85, f)*ss(1.0, 0.9, f); float g = fbmg(u, vec2(60), 3, 0.7, 5.0);
    float ck = 0.0; for (int i = 0; i < 7; i++){ vec2 h = H2(vec2(i, 1), vec2(64), 3.0); float aa = (float(i) + h.x*0.8)/7.0*TAU - PI; float da = abs(mod(a - aa + PI, TAU) - PI)*r; float len = 0.12 + 0.3*h.y;
      ck = max(ck, ss(0.012*(0.4 + r*2.0), 0.0, da + 0.004*g)*ss(len + 0.1, len, r)*ss(0.0, 0.05, r)); }
    s.h = 0.6 + 0.22*late + 0.14*g - 0.6*ck; s.c = mix(vec3(1.0, 0.96, 0.9), vec3(0.66, 0.52, 0.4), late*0.8)*(0.86 + 0.16*g); s.c = mix(s.c, s.c*vec3(0.85, 0.72, 0.62), ss(0.28, 0.0, r)); s.c *= 1.0 - 0.75*ck; s.r = 0.85; s.m = 0.5 + 0.4*g;` },

  paintwood: { tile: [3, 1.5], amp: 0.016, range: 0.55, cavity: 0.5, pars: WOOD, glsl: /* glsl */`
    vec4 w = wood(u, 15.0, 1.6, vec2(2, 3), 4.0);
    // brush strokes: long soft ridges along the grain, overlapping laps
    float b1 = fbmg(u, vec2(3, 64), 3, 0.65, 10.0), b2 = fbm(u, vec2(2, 7), 2, 14.0); float lap = ss(0.0, 0.06, fract(u.x*3.0 + 0.2*b2 + 0.12*b1)) ;
    float chips = fbm(u, vec2(7, 16), 5, 20.0)*0.55 + fbm(u, vec2(3, 5), 3, 25.0)*0.35 + 0.16*fbmg(u, vec2(12, 130), 2, 0.7, 28.0) - 0.12*w.y;
    float crz = voroF(u*vec2(30, 44), vec2(30, 44), 1.0, 3.0).x; 
    s.m = sat(0.57 + chips*0.78 - 0.05*crz);
    s.h = 0.55 + 0.2*b1 + 0.08*b2 + 0.12*(w.x - 0.55) - 0.05*(1.0 - lap);
    s.c = vec3(0.93) * (1.0 + 0.15*b1 + 0.11*b2) * (0.92 + 0.08*lap); s.c = mix(s.c, s.c*vec3(1.03, 1.0, 0.94), sat(b2 + 0.4)); s.c *= 1.0 - 0.1*w.w - 0.05*w.y;
    s.r = 0.46 + 0.12*b1 - 0.08*b2 + 0.1*(1.0 - s.m);` },

  log: { tile: [3, 1.5], amp: 0.03, range: 0.9, pars: WOOD, glsl: /* glsl */`
    vec4 w = wood(u, 9.0, 1.2, vec2(3, 3), 7.0); float fine = fbmg(u, vec2(3, 100), 3, 0.75, 60.0);
    float cx = fbm(u, vec2(2, 3), 3, 80.0); float cl = abs(fract(u.y*4.0 + cx*0.9) - 0.5); float ck = ss(0.045, 0.0, cl)*ss(0.0, 0.35, fbm(u, vec2(3, 5), 2, 90.0));
    vec3 adz = strokes(u, vec2(9, 7), PI*0.5, 0.4, 0.6, 0.55, 5.0); float kn = sat(w.z - 1.0);
    s.h = 0.55 + 0.12*(w.x - 0.5) + 0.12*fine + 0.18*adz.x - 0.8*ck; s.c = mix(vec3(1.0, 0.98, 0.94), vec3(0.72, 0.6, 0.48), w.y*0.55)*(0.88 + 0.15*fine + 0.08*adz.y);
    s.c = mix(s.c, mix(vec3(0.6, 0.42, 0.28), vec3(0.24, 0.15, 0.1), w.y), kn*0.75); s.c *= mix(1.0, 0.2, ck); s.r = 0.8 + 0.08*fine; s.m = 0.5 + 0.4*fbm(u, vec2(5, 9), 4, 70.0);` },

  bark: { tile: [2.4, 1.2], amp: 0.09, range: 2.0, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(4, 6), 3, 1.0), fbm(u, vec2(4, 6), 3, 5.0))*0.05; Vo v = voro((u + w)*vec2(8, 11), vec2(8, 11), 0.95, 2.0); Vo v2 = voro((u + w*1.5)*vec2(20, 26), vec2(20, 26), 0.9, 6.0);
    float plate = ss(0.0, 0.2, v.edge); float layer = floor(3.0*sat(fbm(u, vec2(9, 14), 3, 8.0)*0.6 + 0.5) + v.id.x*2.0)/5.0; float fib = fbmg(u, vec2(14, 60), 4, 0.7, 9.0);
    s.h = plate*(0.42 + 0.35*layer + 0.12*ss(0.0, 0.12, v2.edge)) + 0.14*fib; s.c = mix(vec3(0.35, 0.27, 0.22), mix(vec3(0.95, 0.8, 0.68), vec3(0.85, 0.84, 0.84), v.id.y), plate)*(0.8 + 0.25*fib + 0.25*layer); s.r = 0.92; s.m = 0.5 + 0.4*fib;` },

  birch: { tile: [2, 1.2], amp: 0.018, range: 0.6, glsl: /* glsl */`
    float len = 0.0, tone = 0.0; vec3 a = strokes(u, vec2(16, 4), PI*0.5, 0.12, 0.42, 0.11, 2.0); vec3 b = strokes(u, vec2(34, 7), PI*0.5, 0.16, 0.36, 0.1, 9.0); len = max(a.x, b.x*0.8);
    float peel = fbm(u, vec2(7, 3), 5, 3.0); float curl = ss(0.32, 0.36, peel); float g = fbmg(u, vec2(50, 16), 3, 0.7, 5.0); float scar = ss(0.42, 0.62, fbm(u, vec2(3, 4), 5, 14.0));
    s.c = mix(vec3(1.0, 0.985, 0.95), vec3(0.93, 0.76, 0.6), curl*0.7)*(0.93 + 0.08*g); s.c = mix(s.c, vec3(0.13, 0.1, 0.09), max(ss(0.15, 0.4, len)*0.92, scar)); 
    s.h = 0.5 + 0.12*g + 0.16*curl - 0.25*ss(0.1, 0.3, len) + scar*(0.3*fbmg(u, vec2(24), 3, 0.7, 4.0)); s.r = 0.62 + 0.25*scar + 0.1*g; s.m = 1.0 - sat(peel);` },

  cedar: { tile: [1.6, 1.6], amp: 0.03, range: 1.1, glsl: /* glsl */`
    float w = fbm(u, vec2(2, 5), 3, 1.0); float f1 = fbmg(u + vec2(0, w*0.02), vec2(2, 40), 4, 0.72, 3.0), f2 = fbmg(u, vec2(5, 110), 2, 0.7, 7.0); float sp = ss(0.35, 0.6, gn((u + vec2(0, w*0.02))*vec2(3, 30), vec2(3, 30), 12.0));
    s.h = 0.55 + 0.32*f1 + 0.12*f2 - 0.4*sp; float t = fbm(u, vec2(3, 9), 3, 20.0); s.c = mix(vec3(1.0, 0.93, 0.85), vec3(0.8, 0.84, 0.88), sat(0.5 + t))*(0.86 + 0.2*f1 + 0.1*f2); s.c *= 1.0 - 0.5*sp; s.r = 0.86 - 0.06*f1; s.m = 0.5 + 0.4*t + 0.15*f1;` },

  // ---------- masonry ----------
  plaster: { tile: [4, 4], amp: 0.035, range: 0.5, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(3), 3, 1.0), fbm(u, vec2(3), 3, 4.0)); float tr = fbm(u + w*0.05, vec2(5, 9), 4, 7.0); vec3 sw = strokes(u, vec2(7, 9), 0.5, 2.6, 0.75, 0.6, 3.0); float grit = fbmg(u, vec2(140), 2, 0.8, 9.0);
    Vo c = voro((u + w*0.06)*vec2(5), vec2(5), 1.0, 5.0); float ck = ss(0.012, 0.0, c.edge + 0.012*fbm(u, vec2(24), 2, 6.0))*ss(0.0, 0.4, fbm(u, vec2(4), 3, 13.0));
    s.h = 0.5 + 0.26*tr + 0.14*sw.x + 0.06*grit - 0.35*ck; s.c = vec3(0.95, 0.94, 0.92)*(1.0 + 0.05*tr + 0.03*grit); float st = fbm(u, vec2(3), 5, 20.0); s.c = mix(s.c, s.c*vec3(0.93, 0.87, 0.78), ss(0.05, 0.5, st)*0.6); s.c *= 1.0 - 0.55*ck;
    s.r = 0.88 + 0.06*grit - 0.05*sw.x; s.m = sat(0.6 + 0.5*fbm(u, vec2(5), 5, 30.0) - 0.4*ck);` },

  ashlar: { tile: [4, 4], amp: 0.07, range: 1.0, glsl: /* glsl */`
    float rows = 8.0, y = u.y*rows, r = floor(y); vec2 hr = H2(vec2(r, 0), vec2(rows), 2.0); float n = 4.0; float x = u.x*n + 0.5*mod(r, 2.0) + (hr.x - 0.5)*0.4, c = floor(x);
    vec2 q = vec2(x - c, y - r); vec2 id = H2(vec2(c, r), vec2(n, rows), 5.0); vec2 e = min(q, 1.0 - q)/vec2(n, rows)*4.0; float wob = 0.018*fbm(u, vec2(20), 3, 8.0);
    float ed = min(e.x, e.y) + wob; float rd = ss(0.012, 0.055, ed); float grit = fbmg(u, vec2(80), 3, 0.75, 9.0); vec3 ch = strokes(u, vec2(44, 44), 0.8 + id.x, 0.5, 0.7, 0.4, 12.0); float big = fbm(u + id*0.37, vec2(7), 4, 15.0);
    s.h = rd*(0.66 + 0.14*(id.y - 0.5)) + 0.1*grit*(0.4 + rd) + rd*(0.12*big + 0.07*ch.x) + rd*0.1*((q.x - 0.5)*(id.x - 0.5) + (q.y - 0.5)*(id.y - 0.5));
    vec3 st = mix(vec3(0.98, 0.95, 0.9), vec3(0.82, 0.83, 0.86), id.x)*(0.8 + 0.24*id.y)*(1.0 + 0.1*grit + 0.13*big); s.c = mix(vec3(0.62, 0.58, 0.52)*(0.9 + 0.2*grit), st, rd); s.r = 0.86 + 0.06*grit; s.m = sat(0.5 + 0.5*big + 0.2*grit);` },

  rubble: { tile: [4, 4], amp: 0.12, range: 1.6, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(6), 3, 1.0), fbm(u, vec2(6), 3, 4.0))*0.03; Vo v = voro((u + w)*vec2(8, 12), vec2(8, 12), 0.72, 3.0); float grit = fbmg(u, vec2(70), 3, 0.75, 9.0); float big = fbm(u + v.id*0.31, vec2(8), 4, 15.0);
    float rd = ss(0.03, 0.26, v.edge + 0.03*grit); s.h = rd*(0.72 + 0.25*(v.id.x - 0.5)) + 0.08*grit + rd*0.16*big + 0.1*rd*dot(v.d, v.id - 0.5);
    vec3 st = mix(vec3(0.95, 0.9, 0.82), vec3(0.72, 0.77, 0.84), v.id.x); st = mix(st, vec3(0.86, 0.68, 0.56), ss(0.8, 0.95, v.id.y)); st *= (0.72 + 0.4*v.id.y)*(1.0 + 0.12*grit + 0.18*big); s.c = mix(vec3(0.7, 0.65, 0.57)*(0.85 + 0.25*grit), st, ss(0.02, 0.12, v.edge)); s.r = 0.88 + 0.05*grit; s.m = sat(0.5 + 0.5*big + 0.2*grit);` },

  cobble: { tile: [3, 3], amp: 0.1, range: 1.8, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(5), 3, 1.0), fbm(u, vec2(5), 3, 4.0))*0.02; vec2 p = (u + w)*vec2(9, 10); Vo v = voro(p + vec2(0.0, 0.0), vec2(9, 10), 0.42, 3.0); float grit = fbmg(u, vec2(80), 3, 0.75, 9.0); float big = fbm(u + v.id*0.31, vec2(9), 3, 15.0);
    float rd = sat(v.edge/0.42); rd = 1.0 - pow(1.0 - rd, 2.6); float st = ss(0.03, 0.14, v.edge); s.h = st*(0.28 + 0.55*rd + 0.16*(v.id.x - 0.5)) + 0.05*grit + 0.07*big*st + 0.12*(1.0 - st)*fbmg(u, vec2(60), 2, 0.7, 22.0) + 0.12*st*dot(v.d, v.id - 0.5);
    vec3 sc = mix(vec3(0.92, 0.9, 0.88), vec3(0.68, 0.73, 0.8), v.id.x)*(0.68 + 0.45*v.id.y)*(1.0 + 0.1*grit + 0.12*big); s.c = mix(vec3(0.46, 0.4, 0.33)*(0.8 + 0.4*grit), sc, st); s.r = mix(0.95, 0.66 - 0.14*rd + 0.1*grit, st); s.m = sat(0.5 + 0.5*big);` },

  brick: { tile: [3, 3], amp: 0.04, range: 1.1, glsl: /* glsl */`
    float rows = 16.0, n = 6.0, y = u.y*rows, r = floor(y); float x = u.x*n + 0.5*mod(r, 2.0) + (H1(vec2(r, 0), vec2(rows), 2.0) - 0.5)*0.12; float c = floor(x);
    vec2 q = vec2(x - c, y - r); vec2 id = H2(vec2(c, r), vec2(n, rows), 5.0); vec2 e = min(q, 1.0 - q)/vec2(n, rows)*3.0; float grit = fbmg(u, vec2(90), 3, 0.75, 9.0); float big = fbm(u + id*0.4, vec2(10), 4, 15.0);
    float ed = min(e.x, e.y) + 0.012*fbm(u, vec2(30), 3, 8.0) - 0.012*ss(0.3, 0.6, big); float rd = ss(0.012, 0.032, ed); float pit = ss(0.4, 0.65, gn(u*70.0, vec2(70), 33.0))*rd;
    s.h = rd*(0.7 + 0.2*(id.x - 0.5)) + 0.1*grit*(0.5 + rd) + 0.08*big*rd - 0.25*pit;
    vec3 bc = mix(vec3(1.0, 0.86, 0.76), vec3(0.82, 0.7, 0.72), id.x)*(0.62 + 0.5*id.y); bc = mix(bc, vec3(0.42, 0.36, 0.4), ss(0.88, 0.97, id.x)*0.8); bc *= 1.0 + 0.14*grit + 0.16*big; s.c = mix(vec3(0.92, 0.9, 0.86)*(0.8 + 0.25*grit), bc*(1.0 - 0.3*pit), rd); s.r = 0.88 + 0.06*grit; s.m = sat(0.45 + 0.55*big + 0.2*grit)*mix(0.9, 1.0, rd);` },

  stone: { tile: [2, 2], amp: 0.035, range: 0.9, glsl: /* glsl */`
    float big = fbm(u, vec2(4), 5, 1.0), grit = fbmg(u, vec2(60), 3, 0.8, 9.0); vec3 ch = strokes(u, vec2(22, 22), 0.9, 0.7, 0.7, 0.35, 12.0); vec4 sp = voroF(u*vec2(64), vec2(64), 1.0, 4.0); float pit = ss(0.46, 0.7, gn(u*56.0, vec2(56), 33.0))*ss(-0.1, 0.35, gn(u*7.0, vec2(7), 5.0));
    s.h = 0.55 + 0.24*big + 0.12*grit + 0.13*ch.x - 0.16*pit; s.c = vec3(0.9, 0.89, 0.87)*(1.0 + 0.14*big + 0.08*grit); s.c *= mix(vec3(1.0), mix(vec3(0.6, 0.6, 0.64), vec3(1.15, 1.12, 1.08), step(0.5, sp.z)), ss(0.34, 0.2, sp.x)*step(0.55, sp.w)*0.55);
    s.c = mix(s.c, s.c*vec3(0.96, 0.88, 0.76), ss(0.1, 0.6, fbm(u, vec2(3), 4, 22.0))*0.6); s.c *= 1.0 - 0.3*pit; s.r = 0.85 + 0.08*grit; s.m = sat(0.5 + 0.45*big + 0.25*grit);` },

  rock: { tile: [6, 6], amp: 0.4, range: 1.8, cavity: 1.0, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(3), 4, 1.0), fbm(u, vec2(3), 4, 4.0)); float str = fbm(u*vec2(1, 1) + vec2(w.x*0.02, w.y*0.05), vec2(2, 13), 4, 7.0);
    // broken planes: each Worley cell is a tilted facet
    Vo a = voro((u + w*0.05)*vec2(5, 7), vec2(5, 7), 1.0, 3.0); Vo b = voro((u + w*0.04)*vec2(13, 17), vec2(13, 17), 1.0, 8.0);
    float fa = a.id.x*0.6 + dot(a.d, a.id - 0.5)*0.9, fb = b.id.x*0.5 + dot(b.d, b.id - 0.5)*0.9; float grit = fbmg(u, vec2(50), 4, 0.7, 9.0); float cr = ss(0.05, 0.0, a.edge + 0.03*w.x);
    s.h = 0.42 + 0.3*(fa - 0.3) + 0.13*(fb - 0.25) + 0.16*str + 0.05*grit - 0.22*cr - 0.06*ss(0.05, 0.0, b.edge); s.c = mix(vec3(0.94, 0.92, 0.9), vec3(0.74, 0.76, 0.8), a.id.y)*(0.9 + 0.14*b.id.y + 0.1*grit + 0.18*str); s.c = mix(s.c, s.c*vec3(0.95, 0.84, 0.7), ss(0.05, 0.5, fbm(u, vec2(4, 7), 4, 20.0))*0.55);
    s.c *= 1.0 - 0.45*cr; float li = ss(0.3, 0.42, fbm(u, vec2(9), 5, 40.0)); s.c = mix(s.c, vec3(0.85, 0.88, 0.74), li*0.5); s.r = 0.88 + 0.06*grit; s.m = sat(0.5 + 0.4*str + 0.3*grit);` },

  marble: { tile: [3, 3], amp: 0.004, range: 0.2, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(2), 5, 1.0), fbm(u, vec2(2), 5, 4.0)); float v1 = ridge(u + w*0.16, vec2(2, 3), 5, 7.0), v2 = ridge(u + w.yx*0.1, vec2(5, 4), 4, 17.0); float vein = pow(v1, 7.0)*1.3 + pow(v2, 12.0)*0.5; float cl = fbm(u + w*0.1, vec2(3), 4, 9.0);
    s.c = vec3(0.97, 0.965, 0.95)*(1.0 + 0.05*cl); s.c = mix(s.c, vec3(0.42, 0.44, 0.5), sat(vein)*0.75); s.c = mix(s.c, s.c*vec3(1.0, 0.93, 0.82), ss(0.2, 0.7, fbm(u + w*0.1, vec2(3), 4, 29.0))*0.5); s.h = 0.5 - 0.3*sat(vein) + 0.1*fbm(u, vec2(30), 3, 3.0); s.r = 0.24 + 0.14*sat(vein) + 0.08*fbm(u, vec2(7), 4, 2.0); s.m = 0.5 + 0.4*fbm(u, vec2(8), 4, 33.0);` },

  concrete: { tile: [4, 4], amp: 0.02, range: 0.6, glsl: /* glsl */`
    float big = fbm(u, vec2(3), 6, 1.0), grit = fbmg(u, vec2(110), 2, 0.8, 9.0); float bd = abs(fract(u.y*6.0) - 0.5); float line = ss(0.015, 0.0, 0.5 - bd); vec4 v = voroF(u*vec2(46), vec2(46), 1.0, 3.0); float pit = ss(0.2, 0.12, v.x)*step(0.72, v.z);
    s.h = 0.6 + 0.12*big + 0.07*grit - 0.5*pit + 0.12*line; s.c = vec3(0.87, 0.87, 0.85)*(1.0 + 0.16*big + 0.05*grit)*(1.0 - 0.4*pit); s.c *= 1.0 - 0.18*ss(0.2, 0.7, fbm(u, vec2(12, 2), 4, 19.0)); s.r = 0.86; s.m = 0.5 + 0.4*big;` },

  asphalt: { tile: [3, 3], amp: 0.022, range: 1.0, glsl: /* glsl */`
    vec4 v = voroF(u*vec2(58), vec2(58), 0.95, 3.0); vec4 v2 = voroF(u*vec2(30), vec2(30), 1.0, 7.0); float big = fbm(u, vec2(3), 5, 1.0); s.h = 0.45 + 0.4*ss(0.55, 0.1, v.x)*(0.5 + v.z) + 0.2*ss(0.4, 0.1, v2.x)*v2.z; s.c = vec3(0.62)*(0.7 + 0.5*v.w*ss(0.5, 0.2, v.x) + 0.25*big); s.c = mix(s.c, vec3(0.95, 0.9, 0.84), step(0.93, v.z)*ss(0.45, 0.3, v.x)*0.7); s.r = 0.88 - 0.1*big; s.m = 0.5 + 0.5*big;` },

  gravel: { tile: [2, 2], amp: 0.06, range: 1.8, glsl: /* glsl */`
    Vo a = voro(u*vec2(13), vec2(13), 0.9, 3.0); Vo b = voro(u*vec2(27) , vec2(27), 0.9, 8.0); float ra = 1.0 - pow(1.0 - sat(a.edge/0.4), 2.2), rb = 1.0 - pow(1.0 - sat(b.edge/0.4), 2.2); float pick = step(0.5, a.id.x); float ha = ra*(0.6 + 0.4*a.id.y), hb = rb*0.45*(0.6 + 0.4*b.id.y); float t = step(hb, ha*pick); 
    s.h = mix(hb, ha, t); vec2 id = mix(b.id, a.id, t); s.c = mix(vec3(0.95, 0.92, 0.87), vec3(0.68, 0.72, 0.78), id.x)*(0.6 + 0.5*id.y)*(0.94 + 0.1*fbmg(u, vec2(90), 2, 0.7, 2.0)); s.c *= 0.45 + 0.55*ss(0.05, 0.4, s.h); s.r = 0.8; s.m = 0.5 + 0.4*id.y;` },

  // ---------- roofing ----------
  slate: { tile: [2, 2], amp: 0.03, range: 0.8, glsl: /* glsl */`
    float w = fbm(u, vec2(3, 4), 5, 1.0); float q = w*3.2 + 0.2*fbm(u, vec2(16), 3, 4.0); float st = floor(q), f = fract(q); float terr = st + ss(0.0, 0.09, f); float fine = fbmg(u, vec2(18, 40), 4, 0.7, 9.0);
    s.h = 0.5 + 0.13*terr + 0.08*fine; float t = H1(vec2(st, 2), vec2(9), 4.0); s.c = mix(vec3(0.86, 0.9, 0.96), vec3(0.88, 0.85, 0.88), t)*(0.88 + 0.12*t + 0.09*fine + 0.06*w); s.c = mix(s.c, vec3(0.86, 0.62, 0.42), ss(0.34, 0.6, fbm(u, vec2(4, 6), 5, 15.0))*0.45); s.r = 0.6 + 0.14*fine + 0.1*t; s.m = sat(0.5 + 0.5*w + 0.2*fine);` },

  terracotta: { tile: [2, 2], amp: 0.02, range: 0.6, glsl: /* glsl */`
    float big = fbm(u, vec2(3), 5, 1.0), grit = fbmg(u, vec2(80), 3, 0.8, 9.0), ln = fbmg(u, vec2(2, 48), 3, 0.7, 5.0); float bloom = ss(0.1, 0.6, fbm(u, vec2(5), 5, 12.0)); float soot = ss(0.25, 0.7, fbm(u, vec2(3, 4), 5, 32.0));
    s.h = 0.5 + 0.16*big + 0.12*grit + 0.14*ln; s.c = vec3(0.96, 0.91, 0.87)*(1.0 + 0.16*big + 0.07*grit + 0.05*ln); s.c = mix(s.c, vec3(1.15, 1.25, 1.35), bloom*0.28); s.c = mix(s.c, vec3(0.45, 0.42, 0.45), soot*0.55); s.r = 0.82 + 0.08*grit; s.m = 0.5 + 0.4*big;` },

  thatch: { tile: [1.6, 1.6], amp: 0.06, range: 1.6, glsl: /* glsl */`
    vec3 a = strokes(u, vec2(9, 44), 0.0, 0.14, 0.9, 0.7, 1.0), b = strokes(u, vec2(7, 32), 0.0, 0.2, 0.9, 0.62, 7.0), c = strokes(u, vec2(5, 18), 0.0, 0.32, 0.8, 0.3, 13.0); float h = 0.0, id = 0.5; h = a.x*0.6; id = a.y; if (b.x*0.8 > h){ h = b.x*0.8; id = b.y; } if (c.x > h){ h = c.x; id = c.y; }
    s.h = h; float cl = fbm(u, vec2(4, 6), 3, 3.0); s.c = mix(vec3(0.82, 0.72, 0.58), vec3(1.0, 0.96, 0.86), id)*(0.42 + 0.68*ss(0.0, 0.7, h))*(1.0 + 0.2*cl); s.r = 0.78 + 0.1*id; s.m = 0.5 + 0.5*cl;` },

  straw: { tile: [1.6, 1.6], amp: 0.06, range: 1.8, glsl: /* glsl */`
    float h = 0.0, id = 0.5; for (int i = 0; i < 5; i++){ float f = float(i); vec3 a = strokes(u, vec2(9.0 + 2.0*f), f*1.37 + 0.3, 1.1, 0.95, 0.075, f*3.0 + 1.0); float hh = a.x*(0.35 + 0.16*f); if (hh > h){ h = hh; id = a.y; } }
    s.h = h; s.c = mix(vec3(0.82, 0.7, 0.54), vec3(1.0, 0.96, 0.85), id)*(0.4 + 0.75*ss(0.0, 0.8, h)); s.r = 0.75; s.m = id;` },

  // ---------- ground ----------
  sand: { tile: [4, 4], amp: 0.045, range: 0.6, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(2, 3), 3, 1.0), fbm(u, vec2(3), 3, 4.0)); float ph = u.y*24.0 + 2.6*w.x + 0.8*fbm(u, vec2(6, 8), 2, 6.0); float f = fract(ph); float rip = f < 0.68 ? ss(0.0, 0.68, f) : ss(1.0, 0.68, f); float amp = 0.45 + 0.55*ss(-0.5, 0.4, w.y); float g = fbmg(u, vec2(240), 1, 1.0, 9.0); vec4 v = voroF(u*vec2(170), vec2(170), 1.0, 3.0);
    s.h = 0.35 + 0.45*rip*amp + 0.08*g + 0.12*fbm(u, vec2(5), 3, 11.0); s.c = vec3(0.97, 0.95, 0.92)*(0.93 + 0.07*rip*amp + 0.05*g); s.c *= mix(vec3(1.0), mix(vec3(0.6, 0.5, 0.42), vec3(1.25), step(0.5, v.w)), step(0.86, v.z)*ss(0.4, 0.2, v.x)*0.6); s.r = 0.93 - 0.3*step(0.975, v.z)*ss(0.35, 0.2, v.x); s.m = 0.5 + 0.4*w.y;` },

  dirt: { tile: [4, 4], amp: 0.06, range: 1.0, glsl: /* glsl */`
    float big = fbm(u, vec2(4), 5, 1.0), mid = fbmg(u, vec2(22), 4, 0.65, 9.0); Vo v = voro(u*vec2(22), vec2(22), 1.0, 3.0); Vo v2 = voro(u*vec2(50), vec2(50), 1.0, 6.0); float pb = step(0.8, v.id.x)*(1.0 - pow(1.0 - sat(v.edge/0.3), 2.0)), pb2 = step(0.72, v2.id.x)*(1.0 - pow(1.0 - sat(v2.edge/0.3), 2.0));
    vec2 w = vec2(fbm(u, vec2(5), 3, 12.0), fbm(u, vec2(5), 3, 14.0))*0.05; Vo c = voro((u + w)*vec2(8), vec2(8), 1.0, 23.0); float ck = ss(0.035, 0.0, c.edge)*ss(0.05, 0.4, big);
    s.h = 0.4 + 0.24*big + 0.12*mid + 0.3*pb*(0.5 + v.id.y) + 0.13*pb2 - 0.2*ck; s.c = mix(vec3(0.9, 0.86, 0.82), vec3(0.74, 0.7, 0.66), sat(0.5 + big))*(1.0 + 0.16*mid); s.c = mix(s.c, mix(vec3(1.05, 1.02, 1.0), vec3(0.7, 0.74, 0.8), v.id.y), ss(0.1, 0.4, pb)*0.85); s.c = mix(s.c, vec3(1.0, 0.97, 0.92)*(0.7 + 0.5*v2.id.y), ss(0.1, 0.4, pb2)*0.6); s.c *= 1.0 - 0.35*ck; s.r = 0.94 - 0.12*pb; s.m = 0.5 + 0.4*big;` },

  grass: { tile: [3, 3], amp: 0.1, range: 1.8, glsl: /* glsl */`
    float h = 0.0, id = 0.5; for (int i = 0; i < 6; i++){ float f = float(i); vec3 a = strokes(u + 0.02*vec2(fbm(u, vec2(5), 2, f), fbm(u, vec2(5), 2, f + 3.0)), vec2(17.0 + 3.0*f), f*1.05 + 0.2, 1.6, 0.8, 0.13, f*3.0 + 1.0); float hh = a.x*(0.3 + 0.14*f); if (hh > h){ h = hh; id = a.y; } }
    float cl = fbm(u, vec2(5), 4, 40.0), cl2 = fbm(u, vec2(12), 3, 44.0); s.h = h*0.75 + 0.18*cl2; vec3 g = mix(vec3(0.82, 0.9, 0.72), vec3(1.08, 1.0, 0.8), id); g = mix(g, vec3(0.72, 0.86, 0.78), ss(0.0, 0.5, cl)*0.7); s.c = g*(0.34 + 0.72*ss(0.0, 0.8, h))*(1.0 + 0.22*cl2); s.r = 0.82 - 0.12*id; s.m = 0.5 + 0.5*cl;` },

  moss: { tile: [2, 2], amp: 0.11, range: 1.8, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(6), 3, 1.0), fbm(u, vec2(6), 3, 4.0))*0.04; vec4 a = voroF((u + w)*vec2(7), vec2(7), 1.0, 3.0), b = voroF((u + w)*vec2(17), vec2(17), 1.0, 8.0), c = voroF(u*vec2(64), vec2(64), 1.0, 18.0); float da = sqrt(sat(1.0 - a.x*1.05)), db = sqrt(sat(1.0 - b.x*1.1)), dc = ss(0.6, 0.0, c.x);
    s.h = 0.5*da + 0.28*db + 0.22*dc; float t = a.z*0.6 + b.z*0.4; s.c = mix(vec3(0.72, 0.84, 0.6), vec3(1.08, 1.02, 0.72), t)*(0.32 + 0.78*s.h)*(0.8 + 0.4*dc); s.c = mix(s.c, vec3(1.0, 0.8, 0.45), step(0.93, c.z)*dc*0.5); s.r = 0.95; s.m = 0.5 + 0.4*(a.w - 0.5);` },

  snow: { tile: [4, 4], amp: 0.09, range: 0.55, cavity: 0.35, glsl: /* glsl */`
    float big = fbm(u, vec2(3), 4, 1.0), w = fbm(u, vec2(4, 9), 3, 7.0), g = fbmg(u, vec2(150), 2, 0.8, 9.0); vec4 v = voroF(u*vec2(120), vec2(120), 1.0, 3.0); s.h = 0.5 + 0.26*big + 0.14*w + 0.05*g; s.c = mix(vec3(0.9, 0.95, 1.0), vec3(1.0), sat(0.5 + big + 0.1*g)); s.r = 0.72 + 0.08*g - 0.5*step(0.95, v.z)*ss(0.35, 0.15, v.x); s.m = 0.5 + 0.4*big;` },

  ice: { tile: [4, 4], amp: 0.02, range: 0.35, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(3), 4, 1.0), fbm(u, vec2(3), 4, 4.0)); Vo a = voro((u + w*0.05)*vec2(4), vec2(4), 1.0, 3.0), b = voro((u + w*0.05)*vec2(9), vec2(9), 1.0, 8.0); float ca = ss(0.03, 0.0, a.edge), cb = ss(0.03, 0.0, b.edge)*ss(-0.1, 0.4, w.x); float hz = ss(0.1, 0.7, fbm(u, vec2(4), 5, 12.0)); vec4 bu = voroF(u*vec2(36), vec2(36), 1.0, 17.0); float bb = ss(0.25, 0.12, bu.x)*step(0.8, bu.z)*ss(0.0, 0.3, w.y);
    s.c = mix(vec3(0.5, 0.72, 0.85), vec3(0.92, 0.98, 1.0), hz*0.7); s.c = mix(s.c, vec3(1.05), sat(ca*0.8 + cb*0.45 + 0.5*bb + 0.25*exp(-a.edge*9.0))); s.h = 0.5 + 0.2*w.x - 0.25*ca + 0.15*hz; s.r = 0.12 + 0.3*hz + 0.3*ca + 0.06*fbm(u, vec2(12), 3, 30.0); s.m = 1.0 - hz;` },

  // ---------- cloth & craft ----------
  linen: { tile: [0.8, 0.8], amp: 0.012, range: 1.2, glsl: /* glsl */`
    vec2 n = vec2(40.0); vec2 w = vec2(fbm(u, vec2(3, 6), 3, 1.0), fbm(u, vec2(6, 3), 3, 4.0))*0.006; vec2 p = (u + w)*n, c = floor(p), f = p - c - 0.5; float od = mod(c.x + c.y, 2.0); float tx = H1(vec2(c.y, 1), n, 3.0), ty = H1(vec2(c.x, 2), n, 5.0); 
    float hx = sqrt(sat(1.0 - pow(abs(f.y)/(0.42 + 0.1*tx), 2.0)))*(0.6 + 0.4*cos(f.x*PI)*(od > 0.5 ? 1.0 : -1.0)), hy = sqrt(sat(1.0 - pow(abs(f.x)/(0.42 + 0.1*ty), 2.0)))*(0.6 + 0.4*cos(f.y*PI)*(od > 0.5 ? -1.0 : 1.0)); float t = hx > hy ? tx : ty; s.h = max(hx, hy); float fz = fbmg(u, vec2(120), 2, 0.8, 9.0);
    s.c = vec3(0.95, 0.94, 0.91)*(0.6 + 0.4*ss(0.1, 0.9, s.h))*(0.9 + 0.16*t + 0.06*fz)*(1.0 + 0.06*fbm(u, vec2(3), 3, 12.0)); s.r = 0.92; s.m = 0.5 + 0.4*fbm(u, vec2(6), 4, 22.0);` },

  felt: { tile: [1, 1], amp: 0.02, range: 0.9, glsl: /* glsl */`
    float h = 0.0, id = 0.0; for (int i = 0; i < 4; i++){ float f = float(i); vec3 a = strokes(u, vec2(16.0 + 5.0*f), f*1.6, 3.0, 0.95, 0.07, f*3.0 + 1.0); h += a.x*0.3; id = max(id, a.x*a.y); } float cl = fbm(u, vec2(9), 4, 3.0), fz = fbmg(u, vec2(100), 2, 0.8, 9.0);
    s.h = 0.4 + 0.3*cl + 0.35*h + 0.1*fz; s.c = vec3(0.92)*(0.86 + 0.14*cl + 0.18*id + 0.07*fz); s.r = 0.97; s.m = 0.5 + 0.5*cl;` },

  knit: { tile: [1, 1], amp: 0.035, range: 1.8, glsl: /* glsl */`
    vec2 n = vec2(12.0, 10.0); vec2 p = u*n; float cx = floor(p.x), fx = fract(p.x); float sd = fx < 0.5 ? -1.0 : 1.0; float lx = abs(fx - 0.5)*2.0; /* 0 centre 1 edge */ float y = p.y + lx*0.62; float cy = floor(y), fy = fract(y) - 0.5; vec2 id = H2(vec2(cx*2.0 + step(0.5, fx), cy), vec2(24.0, 10.0), 3.0);
    float leg = sqrt(sat(1.0 - pow((lx - 0.5)/0.52, 2.0)))*sqrt(sat(1.0 - pow(fy/0.52, 2.0)*0.85)); float tw = 0.5 + 0.5*sin((fy*1.6 + (lx - 0.5)*2.2)*9.0 + id.x*2.0); float fz = fbmg(u, vec2(90), 2, 0.8, 9.0);
    s.h = leg*(0.82 + 0.13*tw) + 0.05*fz; s.c = vec3(0.95)*(0.38 + 0.62*ss(0.1, 0.8, leg))*(0.9 + 0.1*tw)*(0.93 + 0.12*id.y + 0.08*fz); s.r = 0.95; s.m = 0.5 + 0.4*fz;` },

  leather: { tile: [1, 1], amp: 0.016, range: 0.9, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(8), 3, 1.0), fbm(u, vec2(8), 3, 4.0))*0.03; Vo v = voro((u + w)*vec2(30), vec2(30), 1.0, 3.0); float pb = ss(0.0, 0.22, v.edge); float cr = ridge(u + w, vec2(4), 4, 9.0); float big = fbm(u, vec2(4), 4, 14.0); s.h = 0.3 + 0.45*pb + 0.12*big - 0.3*ss(0.8, 0.95, cr); s.c = vec3(0.92, 0.88, 0.84)*(0.72 + 0.28*pb)*(1.0 + 0.2*big)*(0.94 + 0.12*v.id.x); s.r = 0.55 + 0.2*(1.0 - pb) - 0.12*big; s.m = sat(0.5 + 0.5*big + 0.2*pb);` },

  rope: { tile: [0.5, 0.5], amp: 0.035, range: 2.0, glsl: /* glsl */`
    // u along, v = exactly one turn around
    float a = u.x*3.0 + u.y*3.0; float id = floor(a), f = fract(a) - 0.5; float st = sqrt(sat(1.0 - 4.0*f*f)); float fb = fbmg(vec2(u.x - u.y, a/3.0), vec2(4, 24), 3, 0.75, 3.0); float yarn = 0.5 + 0.5*sin((u.x*3.0 - u.y*5.0)*TAU*2.0);
    s.h = st*0.85 + 0.1*fb + 0.08*yarn*st; s.c = vec3(0.98, 0.93, 0.84)*(0.36 + 0.64*ss(0.05, 0.8, st))*(0.9 + 0.2*fb + 0.08*yarn); s.r = 0.9; s.m = 0.5 + 0.4*fb;` },

  wicker: { tile: [1, 1], amp: 0.05, range: 2.0, glsl: /* glsl */`
    vec2 n = vec2(8.0, 20.0); vec2 p = u*n, c = floor(p), f = p - c - 0.5; float od = mod(c.x + c.y, 2.0) > 0.5 ? 1.0 : -1.0; float t = H1(vec2(c.y, 1), n, 3.0); float hx = sqrt(sat(1.0 - pow(f.y/0.48, 2.0)))*(0.62 + 0.38*od*cos(f.x*PI)); float hy = sqrt(sat(1.0 - pow(f.x/0.2, 2.0)))*0.58; float g = fbmg(u, vec2(12, 80), 3, 0.7, 5.0); bool top = hx > hy; s.h = max(hx, hy);
    s.c = mix(vec3(0.85, 0.68, 0.46), vec3(1.0, 0.92, 0.74), top ? t : 0.4)*(0.35 + 0.65*ss(0.05, 0.8, s.h))*(0.9 + 0.2*g); s.r = 0.62 + 0.1*g; s.m = 0.5 + 0.4*g;` },

  paper: { tile: [2, 2], amp: 0.01, range: 0.35, glsl: /* glsl */`
    float h = 0.0; for (int i = 0; i < 3; i++){ float f = float(i); h = max(h, strokes(u, vec2(9.0 + 4.0*f), f*2.1, 3.1, 1.0, 0.03, f*3.0 + 1.0).x); } float big = fbm(u, vec2(4), 5, 1.0), fz = fbmg(u, vec2(120), 2, 0.8, 9.0); Vo v = voro((u + 0.03*big)*vec2(5), vec2(5), 1.0, 3.0); float fold = dot(v.d, v.id - 0.5);
    s.h = 0.5 + 0.12*big + 0.1*fz + 0.12*h + 0.22*fold; s.c = vec3(0.97, 0.955, 0.92)*(1.0 + 0.04*big + 0.025*fz - 0.12*h); s.r = 0.86; s.m = 0.5 + 0.4*big;` },

  cork: { tile: [1, 1], amp: 0.025, range: 1.2, glsl: /* glsl */`
    Vo v = voro(u*vec2(16), vec2(16), 1.0, 3.0); vec4 v2 = voroF(u*vec2(40), vec2(40), 1.0, 7.0); float big = fbm(u, vec2(5), 4, 1.0); float pit = ss(0.35, 0.55, gn(u*vec2(12, 26), vec2(12, 26), 9.0)); s.h = 0.5 + 0.2*ss(0.0, 0.1, v.edge) + 0.12*(v.id.x) + 0.08*v2.z - 0.45*pit; s.c = mix(vec3(0.98, 0.86, 0.68), vec3(0.72, 0.52, 0.34), v.id.x*0.8)*(0.86 + 0.2*v2.w + 0.1*big)*(1.0 - 0.5*pit); s.r = 0.88; s.m = 0.5 + 0.4*big;` },

  // ---------- metal & finish ----------
  metal: { tile: [1.5, 1.5], amp: 0.004, range: 0.25, glsl: /* glsl */`
    float br = fbmg(u, vec2(3, 160), 3, 0.8, 1.0); float sc = 0.0; for (int i = 0; i < 4; i++){ float f = float(i); vec3 a = strokes(u, vec2(5.0 + f), f*0.9 + 0.2, 3.0, 1.0, 0.012, f*3.0 + 1.0); sc = max(sc, a.x); } float sm = fbm(u, vec2(4), 5, 9.0), sp = fbm(u, vec2(12), 4, 19.0); float dent = fbm(u, vec2(5), 3, 25.0);
    s.h = 0.5 + 0.12*br - 0.3*sc + 0.4*dent; s.c = vec3(0.96)*(1.0 + 0.03*br + 0.05*sm - 0.05*sc); s.c = mix(s.c, s.c*vec3(0.92, 0.84, 0.76), ss(0.15, 0.6, sm)*0.5); s.r = 0.32 + 0.12*sm + 0.08*sp + 0.05*br + 0.15*sc; s.m = sat(0.5 + 0.4*sm + 0.3*sp);` },

  patina: { tile: [2, 2], amp: 0.02, range: 0.7, glsl: /* glsl */`
    float big = fbm(u, vec2(3), 6, 1.0), run = fbm(u, vec2(16, 3), 4, 5.0), sp = fbmg(u, vec2(40), 3, 0.8, 9.0); vec4 v = voroF(u*vec2(26), vec2(26), 1.0, 3.0); float crust = sat(0.5 + 0.7*big + 0.3*run); s.m = sat(0.58 + 0.6*big + 0.3*run + 0.16*sp); s.h = 0.4 + 0.25*crust + 0.14*sp + 0.1*ss(0.5, 0.1, v.x)*v.z;
    s.c = mix(vec3(0.78, 0.86, 0.8), vec3(0.95, 1.08, 1.02), crust)*(0.9 + 0.14*sp); s.c = mix(s.c, vec3(0.5, 0.42, 0.34), ss(0.46, 0.3, s.m)*0.7); s.r = 0.8 + 0.1*sp;` },

  iron: { tile: [1.5, 1.5], amp: 0.016, range: 0.7, glsl: /* glsl */`
    float g = fbmg(u, vec2(46), 3, 0.8, 1.0), big = fbm(u, vec2(4), 5, 5.0); vec4 v = voroF(u*vec2(22), vec2(22), 1.0, 3.0); float pit = ss(0.25, 0.1, v.x)*step(0.7, v.z); vec4 hm = voroF(u*vec2(7), vec2(7), 0.8, 8.0); s.h = 0.5 + 0.14*g + 0.1*big - 0.4*pit + 0.35*hm.x*hm.x; s.c = vec3(0.88, 0.89, 0.92)*(1.0 + 0.14*big + 0.1*g); s.r = 0.56 + 0.1*g + 0.12*big; s.m = sat(0.56 + 0.45*big + 0.25*g - 0.3*pit);` },

  rust: { tile: [2, 2], amp: 0.03, range: 1.0, glsl: /* glsl */`
    float big = fbm(u, vec2(3), 6, 1.0), g = fbmg(u, vec2(44), 4, 0.8, 5.0); Vo v = voro((u + 0.03*vec2(big, g))*vec2(12), vec2(12), 1.0, 3.0); float fl = ss(0.0, 0.05, v.edge)*v.id.x; s.h = 0.4 + 0.2*big + 0.2*g + 0.2*fl; s.c = mix(vec3(0.4, 0.3, 0.27), vec3(1.1, 0.85, 0.66), sat(0.5 + 0.7*big + 0.3*g))*(0.8 + 0.35*fl); s.c = mix(s.c, vec3(1.2, 0.9, 0.5), ss(0.4, 0.8, g)*0.4); s.r = 0.9; s.m = sat(0.5 + 0.6*big + 0.2*g);` },

  enamel: { tile: [2, 2], amp: 0.006, range: 0.22, glsl: /* glsl */`
    float op = fbmg(u, vec2(26), 2, 0.6, 1.0), big = fbm(u, vec2(3), 4, 5.0); float sc = 0.0; for (int i = 0; i < 3; i++){ float f = float(i); sc = max(sc, strokes(u, vec2(4.0 + f), f*1.1, 3.0, 1.0, 0.008, f*3.0 + 1.0).x); } float ch = fbm(u, vec2(6), 6, 12.0)*0.8 + 0.3*fbm(u, vec2(22), 3, 19.0); s.m = sat(0.66 + 0.55*ch); s.h = 0.5 + 0.2*op + 0.3*big - 0.2*sc; s.c = vec3(0.95)*(1.0 + 0.04*big - 0.06*sc); s.c *= 1.0 - 0.25*ss(0.5, 0.35, s.m); s.r = 0.2 + 0.05*op + 0.1*sat(big) + 0.18*sc;` },

  lacquer: { tile: [3, 3], amp: 0.004, range: 0.12, glsl: /* glsl */`
    float big = fbm(u, vec2(3, 5), 4, 1.0), ln = fbmg(u, vec2(3, 40), 2, 0.6, 5.0); vec4 v = voroF(u*vec2(44), vec2(44), 1.0, 3.0); float du = ss(0.14, 0.05, v.x)*step(0.86, v.z); s.h = 0.5 + 0.3*big + 0.12*ln + 0.3*du; s.c = vec3(0.95)*(1.0 + 0.05*big); s.r = 0.13 + 0.05*big + 0.03*ln + 0.3*du; s.m = sat(0.66 + 0.5*fbm(u, vec2(7), 5, 12.0));` },

  ceramic: { tile: [2, 2], amp: 0.006, range: 0.2, glsl: /* glsl */`
    float big = fbm(u, vec2(3), 4, 1.0); Vo v = voro((u + 0.02*big)*vec2(12), vec2(12), 1.0, 3.0), v2 = voro((u + 0.02*big)*vec2(26), vec2(26), 1.0, 5.0); float ck = max(ss(0.025, 0.0, v.edge), 0.6*ss(0.03, 0.0, v2.edge)*step(0.4, v.id.x)); s.h = 0.5 + 0.35*big - 0.18*ck; s.c = vec3(0.97, 0.965, 0.95)*(1.0 + 0.04*big); s.c = mix(s.c, vec3(0.6, 0.48, 0.36), ck*0.4); s.c = mix(s.c, vec3(0.5, 0.42, 0.36), step(0.97, v2.id.y)*ss(0.3, 0.2, v2.f1)*0.5); s.r = 0.14 + 0.05*big + 0.2*ck; s.m = sat(0.7 + 0.5*fbm(u, vec2(6), 5, 12.0));` },

  smudge: { tile: [2, 2], amp: 0.002, range: 0.1, glsl: /* glsl */`
    float wipe = fbmg(u + 0.03*fbm(u, vec2(3), 3, 2.0), vec2(4, 26), 3, 0.7, 1.0), big = fbm(u, vec2(3), 5, 4.0); vec4 v = voroF(u*vec2(4), vec2(4), 0.8, 3.0); float fp = step(0.6, v.z)*ss(0.3, 0.18, v.x)*(0.5 + 0.5*sin(v.x*150.0 + 3.0*big)); vec4 d = voroF(u*vec2(50), vec2(50), 1.0, 9.0); float du = ss(0.16, 0.06, d.x)*step(0.8, d.z); s.h = 0.5 + 0.2*wipe; s.c = vec3(0.9 + 0.1*du); s.r = 0.06 + 0.12*sat(wipe + big) + 0.2*fp + 0.3*du; s.m = sat(0.3 + 0.4*wipe + 0.4*big + fp*0.5 + du);` },

  // ---------- sea ----------
  coral: { tile: [1.5, 1.5], amp: 0.06, range: 1.8, glsl: /* glsl */`
    vec2 w = vec2(fbm(u, vec2(5), 3, 1.0), fbm(u, vec2(5), 3, 4.0))*0.03; Vo v = voro((u + w)*vec2(13), vec2(13), 0.75, 3.0); float a = atan(v.d.y, v.d.x); float r = v.f1; float rim = ss(0.12, 0.26, r)*ss(0.46, 0.3, r); float sep = 0.5 + 0.5*cos(a*8.0); float g = fbmg(u, vec2(60), 3, 0.8, 9.0); s.h = 0.4 + 0.45*rim + 0.12*sep*ss(0.32, 0.1, r) - 0.2*ss(0.18, 0.0, r) + 0.08*g; s.c = mix(vec3(0.66, 0.55, 0.55), vec3(1.05, 1.0, 0.95), ss(0.3, 0.9, s.h))*(0.92 + 0.12*v.id.x + 0.08*g); s.r = 0.7 - 0.15*rim; s.m = 0.5 + 0.4*g;` },
} satisfies Record<string, TexDef>;

export type TexName = keyof typeof TEX;
