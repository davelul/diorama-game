/**
 * The visible surface of any water, simulated or authored, as a painter would put it down:
 *   bottom through clear shallows · flat tones by depth · one lighter and one darker tone on the faces of the waves · light through the crests ·
 *   sky in lens-shaped patches that close up toward the horizon · white foam with hard edges and holes · a thin line where water ends · stars in the path of the sun.
 */
export const RIPPLE_PARS = /* glsl */`
uniform sampler2D tRipA, tRipB; uniform vec2 uRip, uTile; uniform float uT, uAmp;
const mat2 ROT = mat2(0.8,0.6,-0.6,0.8);
float ripAmp(float h){ return uRip.x*mix(0.35,1.0,smoothstep(0.03,0.8,h)); }
`;
export const TOPSIDE_GLSL = /* glsl */`
vec2 rainRings(vec2 p, float t){ vec2 g = vec2(0.0); for (int i=0;i<2;i++){ vec2 c = floor(p), H = hash2(c+float(i)*31.0); vec2 q = fract(p)-0.5-(H-0.5)*0.4; float k = fract(t*(0.8+0.4*H.y)+H.x), d = length(q)+1e-4, x = d-k*0.45; g += q/d*sin(x*55.0)*smoothstep(0.10,0.0,abs(x))*(1.0-k)*step(H.y,0.35+uRain*0.65); p = p*1.43+17.3; t += 0.41; } return g; }
/** four-pointed stars where the ripples can throw the sun at the eye. They stand still in the world and open and close softly */
float stars(vec2 P, float y0, float z){
  float px = pixel(z), cs = 1.15; vec2 g = P/cs, id = floor(g), h = hash2(id), c = (id+0.28+0.44*h)*cs; vec3 C = vec3(c.x,y0,c.y);
  vec3 H = normalize(uCelDir+normalize(cameraPosition-C)); vec2 need = H.xz/H.y; float sg = uRip.x*1.5+0.06, path = exp(-dot(need,need)/(2.0*sg*sg)); if (path < 0.03) return 0.0;
  float t = uTime*(0.42+0.35*h.y)+h.x*23.0, tw = sin(fract(t)*PI); tw *= tw; vec2 r = hash2(id*1.7+floor(t)*7.0); if (r.x > path*0.75) return 0.0;
  float R = min(11.0*uResolution.y/1080.0*(0.6+0.7*r.y), 0.26*cs/px)*tw; if (R < 1.6) return 0.0;
  float zc; vec2 d = abs((projUv(C,zc)-gl_FragCoord.xy/uResolution)*uResolution)/R; return smoothstep(1.0+0.9/R, 1.0-0.9/R, pow(d.x+1e-4,0.52)+pow(d.y+1e-4,0.52))*smoothstep(1.6,3.2,R);
}
/** P2 = world xz (undisplaced), f = (slope.xy, velocity.xy), h = depth, foam = (fresh, lace), crestH = height above rest, dr = two offsets that let patterns ride on the water, wt = share of the second */
void topside(vec2 P2, vec4 f, float h, vec2 foam, float crestH, vec4 dr, float wt){
  vec2 suv = gl_FragCoord.xy/uResolution; float fz = -vV.z, px = pixel(fz), zo = sceneZ(suv), gap = zo-fz;
  float tol = 1.0-smoothstep(0.12,0.4,h); if (h < 0.0015 || gap < -0.09*tol-0.004) discard;
  vec3 V = normalize(cameraPosition-vW); float hw = fwidth(h)+1e-5, front = h/hw;      // pixels to the end of the water
  // --- ripples ride on the water
  vec2 q0 = P2-dr.xy, q1 = P2-dr.zw; vec4 a = mix(texture(tRipA,q0/uTile.x), texture(tRipA,q1/uTile.x), wt);
  #ifdef FANCY
    vec4 b = mix(texture(tRipB,ROT*q0/uTile.y), texture(tRipB,ROT*q1/uTile.y), wt); b.yz = b.yz*ROT;
  #else
    vec4 b = vec4(0.0);
  #endif
  float R = ripAmp(h); vec2 rn = (a.yz+b.yz*0.5)/(0.82+0.18*abs(wt*2.0-1.0)), rip = rn*R; float lost = sqrt(max(0.0, a.w-dot(a.yz,a.yz)));   // lost: ripples too small to be drawn at this distance
  if (uRain > 0.01) { vec2 rr = rainRings(P2*1.7, uTime)*uRain*smoothstep(0.10,0.03,px); rip += rr*0.32; rn += rr*3.0; }
  vec3 N = normalize(vec3(-(f.xy+rip)*vec2(1.0,1.0),1.0).xzy), Nb = normalize(vec3(-(f.xy*1.25+rip*0.30),1.0).xzy);
  // --- light
  float vis = sunShadow(vW), lit = celRamp(vis);
  // --- what lies below, once, a little displaced
  vec3 rd = refract(-V,N,0.7502); float zq, zs; vec2 q = projUv(slabFold(vW+rd*(h/max(-rd.y,0.3))), zq); zs = sceneZ(q);
  if (zs < fz-0.02 || q.x<0.001 || q.y<0.001 || q.x>0.999 || q.y>0.999) { q = suv; zs = zo; }
  float d = clamp(vW.y-seenY(q,zs), 0.0, h*1.25+0.25)*smoothstep(-0.05,0.06,gap); vec3 bg = min(textureLod(tOpaque,q,0.0).rgb, vec3(6.0));
  vec4 l0 = texture(tLace,q0*0.215), l1 = texture(tLace,q1*0.215+0.37), l = mix(l0,l1,wt);
  #ifdef FAKE_CAUSTICS
    { vec2 cp = (vW.xz+rd.xz/max(-rd.y,0.3)*d)*0.30; float n1 = texture(tLace,cp+uT*vec2(0.021,0.013)).r, n2 = texture(tLace,cp*1.23+0.41-uT*vec2(0.017,0.023)).r; bg *= 1.0+0.55*lit*smoothstep(0.03,0.2,h)*(1.0-uNight)*smoothstep(0.16,0.10,min(n1+n2*0.35,n2+n1*0.35)); }
  #endif
  float wob = (l.a-0.5)*0.30+dot(rn,vec2(0.05)); float dw = max(d*(1.0+wob),0.0); vec3 tone = toneAt(dw, max(px*0.35,0.035));
  // milk: air under the skin around whitewater lightens the water by a tone
  float milk = clamp(foam.x*0.9+foam.y*0.35-0.12,0.0,1.0)*smoothstep(0.05,0.3,h); milk = 0.5*(edge(0.16,milk+wob*0.2,0.03)+edge(0.42,milk+wob*0.2,0.03)); tone = mix(tone, mix(uTone[0],vec3(1.0),0.18), milk*0.5);
  // --- faces of the waves: toward the sun they borrow the tone of shallower water, away from it that of deeper
  float sw = smoothstep(0.03,0.30,h), form = (dot(Nb,uCelDir)-uCelDir.y)/max(0.35,length(uCelDir.xz)), bw = 0.010+0.4*lost*R, up = edge(0.045,form,bw)*0.6+edge(0.13,form,bw*1.5)*0.4, dn = edge(0.05,-form,bw)*0.6+edge(0.15,-form,bw*1.5)*0.4, tw = max(px*0.35,0.035);
  tone = mix(tone, toneAt(dw*0.50,tw)*1.04, up*sw*0.62); tone = mix(tone, toneAt(dw*1.7+0.25,tw)*0.90, dn*sw*0.75); vec3 body = paintLight(tone, lit);
  vec3 col = mix(bg*mix(vec3(1.0),uTone[0]/max(uTone[0].r,max(uTone[0].g,uTone[0].b)),min(1.0,0.16+d*1.2)), body, clamp(1.0-exp(-(d+0.05*milk)/uClear)+0.20*smoothstep(0.012,0.09,d)*exp(-d*2.2)+0.10*(up+dn)*sw,0.0,1.0));   // even a hand of water has its own pale colour, or wet sand turns olive
  // --- crests glow: the light comes through where they are thin
  float crest = clamp(crestH/uAmp,0.0,1.7)*(0.45+0.75*smoothstep(0.06,0.6,length(f.xy)))+(l.a-0.5)*0.35+dot(rn,vec2(0.04)); float back = 0.55+0.45*clamp(dot(normalize(V.xz+1e-4),-normalize(uCelDir.xz+1e-4)),0.0,1.0);
  float cr = (edge(0.62,crest,0.03)*0.6+edge(0.98,crest,0.03)*0.4)*smoothstep(0.1,0.45,h); col = mix(col, uCrest*mix(uCelShade*1.7,uCelKey*1.05,lit), cr*back*0.80);
  // --- the sky, in patches where the ripples lean away; they grow and join toward the horizon
  vec2 Vh = normalize(V.xz+1e-4); float F = smoothstep(0.12,0.90,1.0-V.y), lean = -dot(rn,Vh)*0.95-dot(f.xy,Vh)*3.0, ew = max(fwidth(lean)*0.7,0.05)+0.9*lost;
  float s1 = edge(mix(1.75,-1.4,F),lean,ew), s2 = edge(mix(3.0,0.1,F),lean,ew); vec3 sky = uCelSky*mix(vec3(1.0),uTone[1]/max(max(uTone[1].r,uTone[1].g),uTone[1].b),0.35);
  #ifdef MIRROR
    // things that stand by the water: their image, broken into waves
    if (F > 0.05 && foam.x < 0.6) { vec3 Rm = reflect(-V, normalize(vec3(-(f.xy*0.35+rip*0.55),1.0).xzy)); Rm.y = abs(Rm.y)+0.03; float t = 0.10, st = 0.22, pt = 0.0, zz; vec2 u; bool hit = false;
      for (int i=0;i<MIRROR;i++){ u = projUv(vW+Rm*t,zz); if (u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0||zz<uCamNearFar.x) break; float o = zz-sceneZ(u); if (o > 0.0 && o < st*1.5+0.3) { hit = true; break; } pt = t; t += st; st *= 1.55; }
      if (hit) { u = projUv(vW+Rm*mix(pt,t,0.6),zz); vec3 im = min(textureLod(tOpaque,u,0.0).rgb,vec3(4.0)); col = mix(col, im*mix(vec3(0.9),uTone[1]/max(uTone[1].g,uTone[1].b),0.45), (0.22+0.40*F)*smoothstep(0.02,0.2,h)*edge(-1.1,lean,0.25)*smoothstep(12.0,5.0,t)); s1 *= 0.4; s2 *= 0.4; } }
  #endif
  col = mix(col, sky*mix(0.55,1.0,lit), s1*(0.16+0.42*F)*sw); col = mix(col, sky*1.18*mix(0.55,1.0,lit), s2*(0.20+0.40*F)*sw);
  // --- the sun itself, on ripples that happen to face it
  vec3 H = normalize(uCelDir+V); vec2 miss = (f.xy+rip+H.xz/H.y)/(R+0.02); float gd = dot(miss,miss), gw = 0.05+fwidth(gd)*0.5, gl = smoothstep(0.17+gw,0.17-gw,gd)*(1.0-smoothstep(0.35,0.8,lost)); gl += 0.10*exp(-dot(H.xz,H.xz)/(H.y*H.y)/(5.0*R*R+0.01))*smoothstep(0.35,0.8,lost);
  col += uCelGlint*gl*lit*0.75*sw; vec3 spark, pool; lamps(N,V,uRip.x,spark,pool); col += tone*pool*0.9+spark*sw;
  // --- foam
  float far = smoothstep(0.035,0.12,px), D = clamp(foam.y*0.92+foam.x*0.95,0.0,1.25), w = clamp(px*1.1,0.03,0.4)+0.02; vec3 fo = foamShape(l, D, w); fo = mix(fo, vec3(1.0,0.7,0.5)*smoothstep(0.25,1.0,D)*0.85, far);
  float ff = celRamp(min(celForm(dot(Nb,uCelDir)),vis)); vec3 fl = paintLight(uFoamTint, ff)+uFoamTint*pool*1.1, fs = mix(paintLight(uFoamTint*mix(vec3(1.0),uTone[0],0.55), ff*0.75), col, 0.25)+uFoamTint*pool*0.5;
  col = mix(col, fs, fo.y*0.62*(1.0-fo.x)); col = mix(col, mix(fs,fl,0.35+0.65*max(fo.z,edge(0.55,D+0.4*l.b,0.05))), fo.x*0.96);
  // --- where water ends
  float lineW = clamp(0.035/px,1.0,3.5), rim = smoothstep(lineW+1.0,lineW,front)*smoothstep(0.0,0.6,h/0.004), dS = max(vW.y-seenY(suv,zo),0.0), gp = fwidth(dS)+1e-5;
  rim = max(rim, smoothstep(1.9,0.9,dS/gp)*smoothstep(0.20,0.10,dS)*step(0.0,gap)*step(gp,0.25)); col = mix(col, fl, rim*0.85);
  #ifdef STARS
    if (lit > 0.4) col += uCelGlint*1.6*stars(P2, uLevel+min(crestH,0.1), fz)*sw;
  #endif
  float al = clamp(front*0.8,0.0,1.0)*smoothstep(-0.07*tol-0.003,0.0,gap); gl_FragColor = vec4(col*al, al);
}
`;
