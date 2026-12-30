/** The painted paper horizon that stands behind the fjord: three ranges cut out in flat tones, a gradient of cold air, a few long clouds, stars. It keeps the brown room out of the polar night. */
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
    vertexShader: 'attribute vec2 aS; varying vec2 vS; varying vec3 vP; void main(){ vS = aS; vP = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }',
    fragmentShader: /* glsl */`uniform float uTime, uNight; uniform vec3 uSkyTop, uSkyMid, uSkyLow, uSunColor; ${AURORA_GLSL} varying vec2 vS; varying vec3 vP;
      vec3 h33(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
      float cut(float e, float x){ float w = max(fwidth(x)*.75, .002); return smoothstep(e - w, e + w, x); }
      /** outline of a range: big peaks with straight flanks */
      float range(float s, float f, float o){ float a = abs(fract(s*f + o) - .5)*2., b = abs(fract(s*f*2.37 + o*3.1) - .5)*2., n = texture2D(tNoiseA, vec2(s*f*.31 + o, o*.7)).r; return (.30 + .75*n)*(max(a, b*.72 + .06)) + .10*(texture2D(tNoiseA, vec2(s*f*2.1, o)).g - .5); }
      void main(){ vec2 p = vS; if (dot(cameraPosition.xz - vP.xz, -normalize(vP.xz + vec2(0., 4.))) < 0.) discard; // seen from behind: not there
        float y = p.y; vec3 c = mix(uSkyLow, uSkyMid, smoothstep(-1., 11., y)); c = mix(c, uSkyTop, smoothstep(9., 30., y)); float dim = mix(.62, .40, uNight); c *= dim;
        // long flat clouds, lit from below
        for (int k = 0; k < 2; k++){ float o = float(k)*.41, n = texture2D(tNoiseA, vec2(p.x*(.0052 + .002*o) + uTime*.0006 + o, .3 + o)).r, m = texture2D(tNoiseA, vec2(p.x*.018 + uTime*.0009, .7 + o)).g, yy = 17. - 6.5*float(k), th = (n - .50)*11. + (m - .5)*2.2, d = y - yy; float body = cut(0., min(th - max(d, 0.)*.8, th*.5 + min(d, 0.)*3.)); c = mix(c, mix(uSkyLow, uSkyMid, .25 + .5*cut(.35, d))*dim*1.12, body*(1. - .55*uNight)*.8); }
        float sky = smoothstep(8., 15., y); vec2 g = p*.55; for (int o = 0; o < 2; o++){ vec2 id = floor(g), q = fract(g) - .5; vec3 h = h33(id + float(o)*31.); if (h.z > (o == 0 ? .82 : .78)){ q -= (h.xy - .5)*.7; float r = length(q)/(o == 0 ? 1. : 1.9), star = max(cut(-.055, -r), cut(-.020, -(min(abs(q.x), abs(q.y)) + max(abs(q.x), abs(q.y))*.13))*step(.965, h.z)*step(max(abs(q.x), abs(q.y)), .15)); c += vec3(.85, .92, 1.)*sky*uNight*star*(.75 + .25*sin(uTime*(.7 + h.x*2.) + h.y*40.))*(.5 + h.z*.9); } g = p*1.35 + 9.; }
        float v = clamp((y - 7.)/18., 0., 1.); c += mix(AUR_LOW, AUR_TOP, smoothstep(.1, .8, v))*aurPleat(1, clamp(vP.x, -40., 40.), 3.).x*uAur.x*uAur.y*.045*exp(-v*1.4)*smoothstep(-2., 9., y);
        // three ranges, each one sheet of paper: a lit side, a shaded side, snow above a torn line
        for (int i = 0; i < 3; i++){ float k = float(i), f = i == 0 ? .021 : i == 1 ? .031 : .046, o = k*.37 + .11, H = i == 0 ? 17. : i == 1 ? 11. : 6., h = H*range(p.x, f, o) - .6*k, d = h - y, e = cut(0., d); if (e <= 0.) continue;
          float side = range(p.x + .5 + d*.16, f, o) - range(p.x - .5 + d*.16, f, o), rib = texture2D(tNoiseA, vec2(p.x*.030 + d*.022, d*.012 + o)).r; float lit = cut(.0, side*7. + (rib - .5)*.55), snow = cut(.0, (h - H*.16) - d*1.05 + (rib - .5)*H*.55 + H*.20);
          vec3 sA = (uSkyMid*.55 + uSunColor*mix(.13, .045, uNight))*dim*1.55, sB = mix(uSkyTop, uSkyMid, .55)*dim*1.10, rA = mix(uSkyTop, vec3(.30, .28, .50), .5)*dim*.80, rB = rA*vec3(.62, .66, .82), air = mix(uSkyLow, uSkyMid, .5)*dim;
          vec3 m = mix(mix(rB, rA, lit), mix(sB, sA, lit), snow); c = mix(c, mix(m, air, clamp((i == 0 ? .52 : i == 1 ? .28 : .10) + smoothstep(4., -2., y)*.35, 0., 1.)), e); }
        float a = smoothstep(${TOP}., 38., y)*smoothstep(${L}, ${L} - 22., abs(p.x))*smoothstep(${LOW}., -6.5, y); gl_FragColor = vec4(c, a); }` });
  const o = new THREE.Mesh(g, m); o.name = 'paper-horizon'; o.frustumCulled = false; o.renderOrder = -20; o.userData.noFit = true; return o;
}
