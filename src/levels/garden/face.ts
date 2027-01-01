/** The face of the moon by unit disc coordinates: two craters like closed eyes, a small mouth, and it has slept like this for as long as anybody can remember. GLSL, shared by the moon and by its twin in the pond. */
export const FACE = /* glsl */`
float cut(float d){ float w = max(fwidth(d)*.75, .006); return smoothstep(w, -w, d); }
float el(vec2 p, vec2 c, vec2 r, float a){ vec2 q = p - c; float s = sin(a), k = cos(a); q = vec2(k*q.x + s*q.y, -s*q.x + k*q.y)/r; return length(q) - 1.; }
/** an arc of a circle that hangs like a lid: closed, lashes down */
float lid(vec2 p, vec2 c, float r, float w){ vec2 q = p - c; float l = abs(length(q) - r) - w*smoothstep(-.02, -r, q.y)*1.2; return max(l, q.y + r*.18); }
/** pale gold, lavender hollows with clean edges, a light lip under each crater */
vec3 moonFace(vec2 p, sampler2D nz){ float r2 = dot(p, p), z = sqrt(max(0., 1. - r2)); vec2 q = p/(.60 + .40*z); float n = (texture(nz, q*.15 + .31).r - .5)*.05;
  float pit = min(el(q, vec2(-.30, .10), vec2(.25, .215), .15), el(q, vec2(.34, .12), vec2(.23, .20), -.12)) + n, lip = min(el(q, vec2(-.30, .075), vec2(.27, .235), .15), el(q, vec2(.34, .095), vec2(.25, .22), -.12)) + n;
  float small = min(min(el(q, vec2(.02, .62), vec2(.13, .105), .0), el(q, vec2(-.58, .50), vec2(.085, .07), .5)), min(el(q, vec2(.60, -.42), vec2(.12, .095), -.6), el(q, vec2(-.46, -.58), vec2(.10, .075), .6))) + n, slip = min(min(el(q, vec2(.02, .605), vec2(.145, .12), .0), el(q, vec2(-.58, .487), vec2(.10, .083), .5)), min(el(q, vec2(.60, -.435), vec2(.135, .108), -.6), el(q, vec2(-.46, -.593), vec2(.115, .088), .6))) + n;
  vec3 g = vec3(1., .885, .62), c = g; c = mix(c, vec3(1., .97, .84), max(cut(lip), cut(slip))); c = mix(c, vec3(.86, .66, .56), max(cut(pit), cut(small)*.8));
  // closed eyes, a blush, a mouth that is nearly a smile
  float eye = min(lid(q, vec2(-.30, .18), .18, .038), lid(q, vec2(.34, .20), .17, .038)), mouth = lid(q, vec2(.025, -.14), .095, .028); float blush = min(el(q, vec2(-.46, -.16), vec2(.135, .07), .0), el(q, vec2(.50, -.13), vec2(.125, .065), .0));
  c = mix(c, vec3(1., .66, .56), cut(blush)*.55); c = mix(c, vec3(.42, .26, .40), max(cut(eye), cut(mouth))*.9); return c; }
`;
