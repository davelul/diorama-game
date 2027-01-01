/**
 * The Sand Spirit: a face twelve units wide that rises out of the dunes behind the island, leans in over the rim, breathes in, and lets go. One relief, one draw call, made of nothing but sand:
 * the form is solved once (hooded brow, closed eyes that open, cheeks, a mouth that grows), the surface runs all the time, and toward the edge it is only grains.
 * It is there during the warning and the first breath of the storm; otherwise it is not drawn at all.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { noiseTex } from '@/kit/terrain/bank';
import { clamp01, lerp, smooth } from '@/core/math';
import { ground } from './land';

const W = 7.4, H = 8.0, sm = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; }, bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; return q < 1 ? Math.sqrt(1 - q) : 0; }, hill = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
/** how far the relief stands out at (x, y); g = how far the mouth has opened */
function relief(x0: number, y: number, g: number): number {
  const x = Math.abs(x0); let z = 3.4 * bump(x, y, 0, 0.3, 6.5, 7.0);
  z += 0.85 * hill(x, y, 2.0, 2.95 - 0.06 * x, 2.2, 0.60) + 0.4 * hill(x, y, 3.4, 3.3, 1.2, 0.7);                                        // brows, drawn together
  z -= 0.90 * hill(x, y, 2.15, 1.30, 1.55, 0.95); z = sm(z, 2.45 * bump(x, y, 2.15, 1.20, 1.55, 1.05) + 0.72, 0.5);                         // the sockets, and the eyeballs in them
  z += 1.5 * hill(x, y, 0, lerp(0.2, 0.2, g), 0.42, 1.5) + 0.85 * hill(x, y, 0, -0.95, 0.62, 0.42) + 0.5 * hill(x, y, 0.55, -1.05, 0.3, 0.26);   // the nose
  z += 0.75 * hill(x, y, 3.1, -0.9 + 0.2 * g, 1.25, 1.0) - 0.45 * g * hill(x, y, 3.2, -2.4, 1.0, 1.3);                                      // cheeks, sucked in as it breathes
  const mw = lerp(1.75, 1.45, g), mh = lerp(0.10, 1.70, g), my = -2.75 - 0.55 * g, q = Math.hypot((x / (mw + 0.5)), (y - my) / (mh + 0.5)); z += 0.75 * Math.exp(-((q - 1) ** 2) / 0.07); const inn = Math.hypot(x / mw, (y - my) / mh); z -= (0.6 + 3.0 * g) * smooth(1.05, 0.55, inn);
  return z + 0.5 * hill(x, y, 0, -5.3, 1.3, 0.8);
}
export class Spirit {
  readonly mesh: THREE.Mesh; private u = { ...CEL_UNIFORMS, uTime: U.uTime, uCamAt: U.uCamPos, tN: { value: noiseTex() }, uRise: { value: 0 }, uOpen: { value: 0 }, uGone: { value: 0 }, uStare: { value: 0 } };
  constructor(fine: number) {
    const nx = Math.round(56 * fine), ny = Math.round(64 * fine), P: number[] = [], Q: number[] = [], A: number[] = [], B: number[] = [], I: number[] = [], e = 0.06; const nrm = (x: number, y: number, g: number): number[] => { const a = (relief(x + e, y, g) - relief(x - e, y, g)) / (2 * e), b = (relief(x, y + e, g) - relief(x, y - e, g)) / (2 * e), l = Math.hypot(a, b, 1); return [-a / l, -b / l, 1 / l]; };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-W, W, i / nx), y = lerp(-H, H, j / ny), z0 = relief(x, y, 0), z1 = relief(x, y, 1); P.push(x, y, z0); Q.push(z1); A.push(...nrm(x, y, 0)); B.push(...nrm(x, y, 1)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aZ', new THREE.Float32BufferAttribute(Q, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ name: 'sand spirit', transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: this.u,
      vertexShader: /* glsl */`attribute float aZ; attribute vec3 aN; uniform float uRise, uOpen, uTime; varying vec3 vN, vW; varying vec2 vF; void main(){ vF = position.xy; vec3 p = vec3(position.xy, mix(position.z, aZ, uOpen)); p.z += 0.10*sin(position.y*1.3 + uTime*2.1 + position.x*0.7); p *= mix(0.72, 1.0, uRise); p.z += uOpen*0.35*max(0.0, p.y + 2.0); vec4 w = modelMatrix*vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*mix(normal, aN, uOpen)); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform sampler2D tN; uniform float uRise, uOpen, uGone, uStare, uTime; uniform vec3 uCamAt; varying vec3 vN, vW; varying vec2 vF; ${CEL_GLSL}
        void main(){ vec2 f = vec2(abs(vF.x), vF.y); vec2 mouth = vec2(0.0, -2.75 - 0.55*uOpen); // the surface runs: down the face while it rises, into the mouth when it breathes in
          vec2 d = vF - mouth; float an = atan(d.x, d.y), ra = length(d); vec2 run = mix(vec2(vF.x*0.16, vF.y*0.05 + uTime*0.10), vec2(an*0.55, ra*0.07 + uTime*0.42), uOpen); float n = texture2D(tN, run).r, n2 = texture2D(tN, vF*0.11 + vec2(0.0, uTime*0.05)).g, n3 = texture2D(tN, vF*0.36 - vec2(uTime*0.12, 0.0)).r;
          // what is left of it: a hard body, torn edges, loose grains outside
          float r = length(vec2(vF.x/6.6, (vF.y - 0.1)/7.3)), q = r + (n2 - 0.5)*0.34 + (n3 - 0.5)*0.16 + uGone*1.25 + (1.0 - uRise)*0.55*smoothstep(-8.0, 6.0, vF.y); float px = fwidth(q)*0.8 + 0.004, a = smoothstep(0.90 + px, 0.90 - px, q); float veil = 0.45*smoothstep(1.06, 0.90, q)*step(0.52, n3); a = max(a, veil); a *= smoothstep(-7.6, -5.2, vF.y + (n2 - 0.5)*3.0)*smoothstep(0.0, 0.15, uRise); if (a < 0.01) discard;
          vec3 N = normalize(vN + vec3((n - 0.5)*0.5, (n2 - 0.5)*0.4, 0.0)); float band = fwidth(n)*0.8 + 0.01; vec3 c = mix(vec3(0.82, 0.44, 0.22), vec3(0.92, 0.59, 0.30), smoothstep(0.5 - band, 0.5 + band, n)); c = mix(c, vec3(0.62, 0.27, 0.16), smoothstep(0.66 - band, 0.66 + band, n)*0.28); float face = dot(normalize(vN), normalize(uCamAt - vW)); vec3 L = celLight(c, N, smoothstep(0.24, 0.30, face))*mix(0.62, 1.0, smoothstep(0.40, 0.46, face)); L = mix(L, c*1.05, 0.10); L = mix(L, vec3(0.30, 0.09, 0.07), smoothstep(0.055, 0.02, abs(q - 0.90))*0.55*(1.0 - uGone));
          // the inside of the mouth, and the eyes: a seam of shadow while they are shut, a star in each when they open
          float mw = mix(1.75, 1.45, uOpen), mh = mix(0.10, 1.70, uOpen), m = length((vF - mouth)/vec2(mw, mh)), me = fwidth(m) + 0.02; float deep = smoothstep(0.96 + me, 0.96 - me, m); L = mix(L, mix(vec3(0.34, 0.12, 0.10), vec3(0.14, 0.03, 0.06), smoothstep(0.9, 0.2, m)) + vec3(0.9, 0.42, 0.16)*0.35*smoothstep(0.62, 0.66, texture2D(tN, vec2(an*0.55, ra*0.10 + uTime*0.6)).r), deep);
          vec2 y = (f - vec2(2.15, 1.20))/vec2(1.42, 1.45); float open = smoothstep(0.03, -0.03, abs(y.y + 0.05*y.x - 0.06 + 0.22*y.x*y.x) - 0.05 - 0.58*uStare*max(0.0, 1.0 - y.x*y.x*1.10))*smoothstep(1.06, 1.0, abs(y.x)); L = mix(L, vec3(0.22, 0.07, 0.10), open); float st = sqrt(abs(y.x)*0.80 + 1e-4) + sqrt(abs(y.y - 0.10)*0.62 + 1e-4), se = fwidth(st) + 0.02; L = mix(L, mix(vec3(2.6, 0.55, 0.85), vec3(3.0, 2.6, 1.9), smoothstep(0.52 + se, 0.52 - se, st)), open*smoothstep(0.80 + se, 0.80 - se, st)*smoothstep(0.2, 0.5, uStare));
          gl_FragColor = vec4(L*a, a); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 19; o.name = 'sand spirit'; o.userData.noFit = true; this.mesh = o; o.visible = true; this.place(0);
  }
  /** it stands behind the back edge, a little to the right, and looks at the middle of the market */
  private place(k: number): void { const o = this.mesh, x = 12.2, z = -32.0; o.position.set(x, lerp(-10.5, ground(13, -25) + 6.4, k), z + 5.2 * k); o.rotation.set(lerp(-0.25, 0.24, k), -0.32, 0.02); o.scale.setScalar(1.14); }
  /** warn: 0..1 through the warning (−1 otherwise); blow: seconds since the storm let go (−1 otherwise) */
  update(warn: number, blow: number): void {
    const u = this.u, o = this.mesh; if (warn < 0 && (blow < 0 || blow > 1.7)) { o.visible = false; return; } o.visible = true; const p = warn >= 0 ? warn : 1, b = blow >= 0 ? blow : 0;
    const rise = smooth(0.0, 0.42, p); u.uRise.value = rise; u.uOpen.value = smooth(0.46, 0.80, p) * (1 - 0.25 * smooth(0, 0.3, b)); u.uStare.value = smooth(0.36, 0.48, p); u.uGone.value = clamp01(b / 1.6) ** 1.5; this.place(rise); o.position.z += 7 * (b / 1.7) ** 2; o.position.x -= 2.6 * (b / 1.7) ** 2;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
