/** The painted paper horizon that stands behind the fjord: far mountains, a gradient of cold air, pinholes for stars. It keeps the brown room out of the polar night. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { AURORA_GLSL, AURORA_UNIFORMS } from './aurora';

const TOP = 48, LOW = -9;
/** a horseshoe open toward the viewer; only its inner face is drawn, so nobody looking from behind loses the view */
export function paperHorizon(): THREE.Mesh {
  const N = 72, p: number[] = [], q: number[] = [], ix: number[] = []; let s = 0, px = 0, pz = 0;
  for (let i = 0; i <= N; i++) { const a = -Math.PI * 0.5 - Math.PI * 0.62 * (i / N * 2 - 1) * -1, c = Math.cos(a), k = Math.sin(a), e = 0.72; const x = Math.sign(c) * Math.abs(c) ** e * 47, z = 2 + Math.sign(k) * Math.abs(k) ** e * 41; if (i) s += Math.hypot(x - px, z - pz); px = x; pz = z; for (const y of [LOW, TOP]) { p.push(x, y, z); q.push(s, y); } if (i < N) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
  for (let i = 0; i < q.length; i += 2) q[i] -= s / 2; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix); const L = (s / 2).toFixed(2);
  const m = new THREE.ShaderMaterial({ name: 'paper-horizon', side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...AURORA_UNIFORMS, uTime: U.uTime, uNight: U.uNight, uSkyTop: U.uSkyTop, uSkyMid: U.uSkyMid, uSkyLow: U.uSkyLow, uSunColor: U.uSunColor },
    vertexShader: 'attribute vec2 aS; varying vec2 vS; varying vec3 vP; void main(){ vS = aS; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }',
    fragmentShader: /* glsl */`uniform float uTime, uNight; uniform vec3 uSkyTop, uSkyMid, uSkyLow, uSunColor; ${AURORA_GLSL} varying vec2 vS; varying vec3 vP;
      vec3 h33(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
      float ridge(float s, float f, float o){ return texture2D(tNoiseA, vec2(s*f + o, o*.7)).r*.7 + texture2D(tNoiseA, vec2(s*f*3.1 + o*2., o)).r*.3 + (texture2D(tNoiseA, vec2(s*f*9., o*1.3)).g - .5)*.10; }
      void main(){ vec2 p = vS; if (dot(cameraPosition.xz - vP.xz, -normalize(vP.xz + vec2(0., 4.))) < 0.) discard; // seen from behind: not there
        float br = texture2D(tNoiseA, p*vec2(.013, .075)).g, br2 = texture2D(tNoiseA, p*vec2(.05, .21) + .3).g; float y = p.y + (br - .5)*3.4 + (br2 - .5)*.9;
        vec3 c = mix(uSkyLow, uSkyMid, smoothstep(-1., 9., y)); c = mix(c, uSkyTop, smoothstep(6., 24., y)); c *= mix(.60, .40, uNight)*(.90 + .20*br2);
        // two ranges, wet on wet, the nearer one with snow in its gullies
        for (int i = 0; i < 3; i++){ float f = i == 0 ? .0061 : i == 1 ? .0094 : .0142, o = float(i)*.37 + .11; float h = (i == 0 ? 14.5 : i == 1 ? 9.0 : 5.0)*(.30 + 1.05*ridge(p.x, f, o)) - (i == 2 ? .8 : 0.); float d = h - p.y; float k = smoothstep(-.05, .22, d); float light = ridge(p.x + .8, f, o) - ridge(p.x - .8, f, o);
          float gully = texture2D(tNoiseA, vec2(p.x*.021 + p.y*.017, p.y*.011 + o)).r*.6 + texture2D(tNoiseA, vec2(p.x*.062 - p.y*.040, p.y*.028 + o)).g*.4; float sn = smoothstep(.40, .56, gully + light*1.6)*mix(.72, 1., uNight); vec3 air = mix(uSkyLow, uSkyMid, .55)*mix(.60, .36, uNight); vec3 dark = mix(vec3(.10, .15, .28), vec3(.05, .08, .17), uNight)*(uSkyMid + .15), snow = (uSkyMid*.72 + uSunColor*mix(.075, .035, uNight)); vec3 rk = mix(dark, snow*(i == 0 ? vec3(1.) : i == 1 ? vec3(.84, .89, 1.) : vec3(.74, .82, 1.)), sn*.85); float far = i == 0 ? .72 : i == 1 ? .40 : .18; c = mix(c, mix(rk, air, clamp(far + smoothstep(4., -2., p.y)*.35, 0., 1.)), k*(.96 - .06*br2)); if (i < 2) continue; }
        // pinholes with a lamp behind them
        float sky = smoothstep(9., 15., y); vec2 g = p*.62; for (int o = 0; o < 2; o++){ vec2 id = floor(g), f = fract(g) - .5; vec3 h = h33(id + float(o)*31.); if (h.z > .62){ float r = length(f - (h.xy - .5)*.7)/(o == 0 ? .62 : 1.7); float b = pow(h.z, 9.); float tw = .8 + .2*sin(uTime*(.7 + h.x*2.) + h.y*40.); c += vec3(.85, .92, 1.)*sky*uNight*tw*b*(smoothstep(.075, .045, r)*1.9 + .10*exp(-r*11.)); } g = p*1.7 + 9.; }
        // the curtains colour the paper behind them
        float v = clamp((p.y - 7.)/16., 0., 1.); float pt = aurPatch(1, clamp(vP.x, -40., 40.), 3.); c += aurRamp(v, 0.)*pt*uAur.x*uAur.y*.050*exp(-v*1.5)*smoothstep(-2., 9., p.y);
        c *= .95 + .10*texture2D(tNoiseA, p*.9).g; float a = smoothstep(${TOP}., 38., p.y + (br - .5)*5.)*smoothstep(${L}, ${L} - 22., abs(p.x))*smoothstep(${LOW}., -6.5, p.y); gl_FragColor = vec4(c, a); }` });
  const o = new THREE.Mesh(g, m); o.name = 'paper-horizon'; o.frustumCulled = false; o.renderOrder = -20; o.userData.noFit = true; return o;
}
