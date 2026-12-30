/** The night sky, lying on the water: a few stars that open and close, and a moon the ripples have broken into a few strokes. Flat quads just above the surface, one draw call, only there at night. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';

/** `at`: x, height of the water, z of every star · `moon`: x, height, z, radius */
export function skyOnWater(at: [number, number, number][], moon?: [number, number, number, number]): THREE.Mesh {
  const R = new Rng('skywater'), n = at.length + (moon ? 1 : 0), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), s = new Float32Array(n * 2); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  at.forEach(([x, y, z], i) => { a.set([x, y + 0.05, z, 0.2 + 0.34 * R.next() ** 3], i * 4); s.set([R.next(), 0], i * 2); }); if (moon) { a.set([moon[0], moon[1] + 0.05, moon[2], moon[3]], at.length * 4); s.set([0, 1], at.length * 2); }
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({ name: 'sky-on-water', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uNight: U.uNight },
    vertexShader: 'attribute vec4 aO; attribute vec2 aS; varying vec2 vP; varying vec3 vS; void main(){ vP = position.xz; vS = vec3(aS, aO.w); gl_Position = projectionMatrix*viewMatrix*vec4(aO.xyz + vec3(position.x, 0.0, position.z*1.25)*aO.w*(aS.y > 0.5 ? 1.7 : 1.0), 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime, uNight; varying vec2 vP; varying vec3 vS; void main(){ float on = smoothstep(0.88, 0.99, uNight); if (on < 0.01) discard;
      if (vS.y > 0.5) { // seven short strokes, never all at once
        float y = (vP.y*0.5 + 0.5)*7.0, row = min(floor(y), 6.0), c = (row + 0.5)/3.5 - 1.0, h1 = fract(sin(row*12.9 + 1.0)*437.5), h2 = fract(sin(row*78.2 + 3.0)*437.5), t = uTime*(0.55 + 0.5*h1) + h2*6.28;
        float open = smoothstep(-0.75, 0.6, sin(t)), half_ = (0.62*(1.0 - c*c) + 0.10)*(0.35 + 0.65*h2)*(0.45 + 0.55*open); vec2 q = vec2((vP.x - 0.55*(h1 - 0.5)*(0.4 + abs(c)) - 0.05*sin(t*1.7))/half_, (y - row - 0.5)/0.30); float r = dot(q, q), e = fwidth(r)*0.8 + 0.12, d = smoothstep(1.0 + e, 1.0 - e, r)*open, h = smoothstep(1.0, 0.0, length(vP)); gl_FragColor = vec4((vec3(0.80, 0.93, 0.98)*d*0.85 + vec3(0.05, 0.09, 0.15)*h*h)*on, d*0.62*on); return; }
      float b = smoothstep(0.1, 0.9, sin(uTime*(0.5 + vS.x*0.9) + vS.x*90.0)); vec2 q = abs(vP); float c = max(smoothstep(0.10, 0.0, q.x)*pow(1.0 - q.y, 2.0), smoothstep(0.10, 0.0, q.y)*pow(1.0 - q.x, 2.0)) + smoothstep(0.34, 0.1, length(vP)); gl_FragColor = vec4(vec3(0.95, 1.15, 1.45)*min(c, 1.3)*b*on, 0.0); }` });
  const o = new THREE.Mesh(g, m); o.name = 'sky-on-water'; o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 2; o.userData.noFit = o.userData.noContact = true; return o;
}
