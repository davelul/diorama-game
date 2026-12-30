/** Water in the air, drawn: drops, torn sickles of water and round puffs, all with a hard edge, a light side and a shade side. Shared by spray and motes. */
export const PUFF_GLSL = /* glsl */`
/** q = -1..1 in the sprite; seed 0..1; age 0 born .. 1 gone; px = radius of the sprite in pixels; L = direction of the light in the sprite. Returns (coverage, 1 light .. 0 shade) */
vec2 puffShape(vec2 q, float seed, float age, float px, vec2 L){
  float g = 0.55+0.45*smoothstep(0.0,0.14,age), gone = smoothstep(0.42,1.0,age), best = -9.0, tone = 0.0, aa = 1.0/max(px,1.0);
  for (int i=0;i<4;i++){ float f = float(i), an = seed*6.2832+f*2.05+0.5*sin(seed*40.0+f*3.0); vec2 c = i == 0 ? vec2(0.0) : vec2(cos(an),sin(an))*0.44*g; float r = (i == 0 ? 0.56 : 0.29+0.17*fract(seed*7.3+f*0.37))*g*(1.0-0.35*gone), b = r-length(q-c); if (b > best) { best = b; tone = dot(q-c,L)/r; } }
  best = min(best, length(q+L*0.62)-gone*1.45);                                    // the lee side goes first: it ends as a sickle
  return vec2(smoothstep(-aa,aa,best), smoothstep(-0.10-aa*2.0,-0.10+aa*2.0,tone));
}
/** y runs along the flight */
vec2 dropShape(vec2 q, float seed, float age, float px, vec2 L){
  float aa = 1.0/max(px,1.0);
  if (seed > 0.80) { // a torn piece of the sheet
    float r = length(q*vec2(1.0,1.15)+vec2(0.0,0.45)), an = atan(q.x,q.y+0.45), t = 0.20*(1.0-age*0.7)*(1.0-smoothstep(0.35,1.05,abs(an)))*(0.75+0.35*sin(an*9.0+seed*60.0)); return vec2(smoothstep(-aa,aa,t-abs(r-0.95)), step(0.0,r-0.93)); }
  float w = 0.66*sqrt(max(0.0,1.0-q.y*q.y))*(0.62+0.38*q.y)*(1.0-0.45*smoothstep(0.6,1.0,age)); return vec2(smoothstep(-aa,aa,w-abs(q.x))*step(abs(q.y),1.0), smoothstep(-0.12-aa,-0.12+aa,dot(q,L)));
}
`;
