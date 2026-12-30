/** The visible surface of any simulated or authored water: ripples, refraction, absorption, crest translucency, mirror, glints, foam. Shared by createWater and createStream. */
export const RIPPLE_PARS = /* glsl */`
uniform sampler2D tRipA, tRipB; uniform vec2 uRip, uTile; uniform float uT, uAmp;
const mat2 ROT = mat2(0.8,0.6,-0.6,0.8);
float ripAmp(float h){ return uRip.x*mix(0.35,1.0,smoothstep(0.03,0.8,h)); }
`;
export const TOPSIDE_GLSL = /* glsl */`
uniform vec3 uFoamTint;
vec2 rainRings(vec2 p, float t){ vec2 g = vec2(0.0); for (int i=0;i<2;i++){ vec2 c = floor(p), H = fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453); vec2 q = fract(p)-0.5-(H-0.5)*0.4; float k = fract(t*(0.8+0.4*H.y)+H.x), d = length(q)+1e-4, x = d-k*0.45; g += q/d*sin(x*55.0)*smoothstep(0.10,0.0,abs(x))*(1.0-k)*step(H.y,0.35+uRain*0.65); p = p*1.43+17.3; t += 0.41; } return g; }
/** P2 = world xz (undisplaced), f = (slope.xy, velocity.xy), h = depth, foam = (fresh, lace), crestH = height above rest */
void topside(vec2 P2, vec4 f, float h, vec2 foam, float crestH){
        float pxw = fwidth(P2.x)+fwidth(P2.y);
        vec2 suv = gl_FragCoord.xy/uResolution; float fz = -vV.z, zo = sceneZ(suv), gap = zo-fz;
        float film = smoothstep(0.001,0.022,h);
        float tol = 1.0-smoothstep(0.12,0.4,h); if (film <= 0.0 || gap < -0.09*tol-0.004) discard;
        vec3 V = normalize(cameraPosition-vW);
        // --- small waves, carried by the current (two overlapping resets hide the stretch)
        vec4 lo = texture(tLace, P2*0.021+uT*0.004*uWind.xy);
        float ph = uT*0.42+lo.a*1.7, p0 = fract(ph), p1 = fract(ph+0.5), wt = abs(p0*2.0-1.0); vec2 vel = f.zw;
        vec2 o0 = vel*(p0-0.5)*2.38, o1 = vel*(p1-0.5)*2.38;
        float coh = mix(1.0, sqrt(wt*wt+(1.0-wt)*(1.0-wt)), smoothstep(0.1,0.9,length(o0-o1)));
        vec4 a0 = texture(tRipA,(P2-o0)/uTile.x), a1 = texture(tRipA,(P2-o1)/uTile.x), b0 = texture(tRipB,ROT*(P2-o0)/uTile.y), b1 = texture(tRipB,ROT*(P2-o1)/uTile.y);
        vec2 as = mix(a0.yz,a1.yz,wt)/coh, bs = mix(b0.yz,b1.yz,wt)/coh; vec2 vr = mix(vec2(a0.w-dot(a0.yz,a0.yz),b0.w-dot(b0.yz,b0.yz)), vec2(a1.w-dot(a1.yz,a1.yz),b1.w-dot(b1.yz,b1.yz)), wt);
        float gust = mix(0.55,1.45,smoothstep(0.30,0.72, texture(tLace, P2*0.013-uT*0.011*uWind.xy).a));
        float R = ripAmp(h)*gust; float RB = R*1.15;
        vec2 s = f.xy + as*R + (bs*ROT)*RB;
      #ifdef FANCY
        vec4 c0 = texture(tRipB,(P2-mix(o0,o1,step(0.5,wt)))*2.6/uTile.y+0.3); s += c0.yz*RB*0.75; vr.y += max(0.0,c0.w-dot(c0.yz,c0.yz))*0.56;
      #endif
        if (uRain > 0.01) s += rainRings(P2*1.7, uT)*uRain*0.32*smoothstep(0.3,0.1,pxw);
        float var = max(0.0,vr.x)*R*R + max(0.0,vr.y)*RB*RB + 0.012*(1.0-smoothstep(0.0,0.22,h)) + uRain*0.004; // swash is never a mirror
        vec3 N = normalize(vec3(-s.x,1.0,-s.y)); float nv = dot(N,V); if (nv < 0.03) { N = normalize(N+V*(0.03-nv)); nv = 0.03; }
        float sh = getShadowMask()*cloudShadow(vW); vec3 skyAmb = skyFloor(); float a2 = sq(sq(uRough+0.22*clamp(foam.x+foam.y*0.4,0.0,1.0)))+var*2.0; a2 = clamp(a2, 1e-5, 0.35);
        vec3 lg, ld; lamps(N,V,a2,lg,ld);
        // --- through the surface
        vec3 rd = refract(-V,N,0.7502); vec2 hit; float path = refractTrace(vW, rd, clamp(h/max(-rd.y,0.25)*1.5+0.2,0.0,14.0), h/max(-rd.y,0.3), suv, fz, hit);
        path *= smoothstep(-0.05,0.06,gap); vec3 bg = textureLod(tOpaque,hit,0.0).rgb;
      #ifdef FAKE_CAUSTICS
        { vec2 cp = (P2+rd.xz/max(-rd.y,0.3)*h)*0.33; float c1 = texture(tLace,cp+uT*vec2(0.021,0.013)-vel*0.0).r, c2 = texture(tLace,cp*1.23+0.41-uT*vec2(0.017,0.023)).r; float k = min(c1,c2); bg *= 1.0+(k*k*2.7-0.17)*sh*smoothstep(0.02,0.3,h)*smoothstep(0.05,0.4,uSunDir.y)*(1.0-0.6*uNight); }
      #endif
        vec3 col = body(bg, path, path*max(-rd.y,0.0), V, mix(0.35,1.0,sh), skyAmb, ld);
        // --- light carried through thin crests toward the eye, strongest looking into the sun
        float crest = clamp(crestH/uAmp,0.0,1.6); float steep = smoothstep(0.08,0.75,length(f.xy));
        vec3 Lf = normalize(uSunDir+N*0.45); float back = pow(clamp(dot(V,-normalize(vec3(Lf.x,Lf.y*0.35,Lf.z))),0.0,1.0),2.5);
        float thin = crest*(0.35+0.65*steep)*smoothstep(0.1,0.5,h);
        col += uSss*uSunColor*RECIPROCAL_PI*(back*1.5+0.16)*thin*mix(0.3,1.0,sh)*(1.0-0.5*nv) + uSss*skyAmb*0.35*thin;
        // --- mirror
        vec3 Rr = reflect(-V,N); Rr.y = abs(Rr.y)+0.015; Rr = normalize(Rr); float rough = sqrt(sqrt(a2));
        float fr = 0.02+0.98*pow(1.0-nv,5.0)/(1.0+rough*3.0); vec3 env = skyRad(Rr, rough);
      #ifdef SSR
        if (foam.x < 0.9) { vec4 sr = ssr(vW, Rr, fz); env = mix(env, sr.rgb, sr.a); }
      #endif
        col = mix(col, env, fr);
        vec3 H = normalize(uSunDir+V); col += uSunColor*sh*min(ggx(N,H,uSunDir,V,max(a2,mix(0.00008,0.0004,uNight))),16.0)*smoothstep(0.0,0.05,h)*mix(1.0,0.5,uNight)*mix(1.0,0.42,smoothstep(0.0015,0.03,a2)) + min(lg,vec3(12.0));
        // --- foam: lace that thins into filaments, froth where it is fresh
        vec2 q0 = (P2-o0)*0.215, q1 = (P2-o1)*0.215+0.37; vec4 l0 = texture(tLace,q0), l1 = texture(tLace,q1); vec4 l = mix(l0,l1,wt);
        float D = lacePattern(l); vec4 fine = texture(tLace, mix(q0,q1,step(0.5,wt))*3.7+0.11);
        D = clamp(D+(fine.b-0.4)*0.16, 0.0, 1.0);
        float soft = 0.09+0.12*smoothstep(25.0,90.0,length(vV));
        float th = mix(0.93,0.10,pow(clamp(foam.y,0.0,1.0),0.75)); float cov = smoothstep(th-soft*0.4,th+soft,D)*smoothstep(0.02,0.16,foam.y);
        float froth = smoothstep(0.62-0.72*clamp(foam.x,0.0,1.25), 1.02-0.62*clamp(foam.x,0.0,1.25), 0.35*D+0.45*fine.b+0.35*fine.g)*smoothstep(0.02,0.2,foam.x);
        // milky bubbles below the surface around whitewater
        float milk = clamp(foam.x*0.55+foam.y*0.16,0.0,0.7);
        vec3 fl = uSunColor*sh*(0.30+0.70*clamp(dot(N,uSunDir),0.0,1.0))*RECIPROCAL_PI + skyAmb*1.05 + ld*1.4;
        col = mix(col, uFoamTint*mix(vec3(1.0),uSss*1.1+0.35,0.55)*fl*0.75, milk*smoothstep(0.02,0.25,h));
        float fo = clamp(max(cov*0.92,froth),0.0,1.0);
        vec2 qq = mix(q0,q1,step(0.5,wt)); vec4 lm = mix(l0,l1,step(0.5,wt)); float body0 = lm.r*0.6+lm.g*0.3+fine.b*0.35;
      #ifdef FANCY
        vec4 lx = texture(tLace,qq+vec2(0.006,0.0)), lz = texture(tLace,qq+vec2(0.0,0.006)); vec4 fx = texture(tLace,(qq+vec2(0.006,0.0))*3.7+0.11), fy = texture(tLace,(qq+vec2(0.0,0.006))*3.7+0.11);
        vec2 gr = vec2(lx.r*0.6+lx.g*0.3+fx.b*0.35, lz.r*0.6+lz.g*0.3+fy.b*0.35)-body0; vec3 Nf = normalize(N-vec3(gr.x,0.0,gr.y)*mix(0.75,1.7,clamp(foam.x,0.0,1.0)));
      #else
        vec3 Nf = N;
      #endif
        float wrap = clamp((dot(Nf,uSunDir)+0.25)/1.25,0.0,1.0); float ao = mix(0.42,1.0,smoothstep(0.02,0.75,body0));
        vec3 through = uSss*uSunColor*sh*RECIPROCAL_PI*0.35*(1.0-wrap);             // light bleeding through the froth
        vec3 fc = uFoamTint*(uSunColor*sh*wrap*RECIPROCAL_PI*(0.62+0.30*ao) + skyAmb*ao + ld*1.4) + through;
        float thinF = mix(0.72,0.97,clamp(foam.x*1.5+smoothstep(th,th+soft*2.0,D),0.0,1.0));
        col = mix(col, fc, fo*thinF);
        float al = max(film*smoothstep(-0.07*tol-0.002,0.0,gap), fo*film);
        gl_FragColor = vec4(col*al, al);
}
`;
