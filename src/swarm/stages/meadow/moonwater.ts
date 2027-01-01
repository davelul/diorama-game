/** The night sky, lying on the water: a few stars that open and close, and a moon the ripples have drawn out into a column of soft strokes. Flat quads just above the surface, one draw call, only there at night. Both arenas use it. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';

/** `at`: x, height of the water, z of every star · `moons`: x, height, z, radius */
export function skyOnWater(at: [number, number, number][], moons: [number, number, number, number][] = []): THREE.Mesh {
  const R = new Rng('skywater'), n = at.length + moons.length, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), s = new Float32Array(n * 2); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  at.forEach(([x, y, z], i) => { a.set([x, y + 0.05, z, 0.2 + 0.34 * R.next() ** 3], i * 4); s.set([R.next(), 0], i * 2); }); moons.forEach((m, i) => { a.set([m[0], m[1] + 0.05, m[2], m[3]], (at.length + i) * 4); s.set([i * 0.37, 1], (at.length + i) * 2); });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({ name: 'sky-on-water', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uNight: U.uNight },
    vertexShader: 'attribute vec4 aO; attribute vec2 aS; varying vec2 vP; varying vec3 vS; void main(){ vP = position.xz; vS = vec3(aS, aO.w); gl_Position = projectionMatrix*viewMatrix*vec4(aO.xyz + vec3(position.x, 0.0, position.z*1.25)*aO.w*(aS.y > 0.5 ? 1.9 : 1.0), 1.0); }',
    // every stroke is a lens: thickest in the middle, drawn out to nothing at both ends. How soft its edge is comes from the quad itself, never from a value that jumps where one stroke ends and the next begins
    fragmentShader: /* glsl */`uniform float uTime, uNight; varying vec2 vP; varying vec3 vS;
      float h11(float p){ return fract(sin(p*12.9898 + vS.x*7.0 + 1.0)*43758.5); }
      void main(){ float on = smoothstep(0.88, 0.99, uNight); vec2 px = fwidth(vP); if (on < 0.01) discard;
      if (vS.y > 0.5) { const float N = 9.0; float y = (vP.y*0.5 + 0.5)*N, d = 0.0, glow = smoothstep(1.0, 0.0, length(vP*vec2(1.25, 1.0)));
        for (float k = -1.0; k <= 1.0; k += 1.0) { float row = floor(y) + k; if (row < 0.0 || row > N - 1.0) continue; float c = (row + 0.5)/N*2.0 - 1.0, h1 = h11(row), h2 = h11(row + 31.0), t = uTime*(0.45 + 0.4*h1) + h2*6.28, open = 0.5 + 0.5*sin(t);
          float w = (0.58*(1.0 - c*c) + 0.07)*(0.45 + 0.55*h2)*(0.6 + 0.4*open), x0 = clamp(0.5*(h1 - 0.5)*(0.35 + abs(c)) + 0.04*sin(t*1.7), w - 0.94, 0.94 - w), u = (vP.x - x0)/w; if (abs(u) > 1.0) continue;
          float th = (0.16 + 0.14*(1.0 - abs(c)))*(0.35 + 0.65*open)*(1.0 - u*u)*(0.82 + 0.18*sin(u*9.0 + t)), dy = abs(y - row - 0.5 - 0.10*sin(u*2.6 + t*0.8)), e = px.y*N*0.5 + 0.012; d = max(d, smoothstep(th + e, th - e, dy)*smoothstep(0.02, 0.10, th)*(0.45 + 0.55*open)); }
        gl_FragColor = vec4((vec3(0.44, 0.60, 0.72)*d + vec3(0.045, 0.085, 0.15)*glow*glow)*on, d*0.42*on); return; }
      float b = smoothstep(0.1, 0.9, sin(uTime*(0.5 + vS.x*0.9) + vS.x*90.0)); vec2 q = abs(vP); float c = max(smoothstep(0.10, 0.0, q.x)*pow(max(0.0, 1.0 - q.y), 2.0), smoothstep(0.10, 0.0, q.y)*pow(max(0.0, 1.0 - q.x), 2.0)) + smoothstep(0.34, 0.1, length(vP)); gl_FragColor = vec4(vec3(0.95, 1.15, 1.45)*min(c, 1.3)*b*on, 0.0); }` });
  const o = new THREE.Mesh(g, m); o.name = 'sky-on-water'; o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 2; o.userData.noFit = o.userData.noContact = true; return o;
}
