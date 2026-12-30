/** Borrowed scenery. Six panels of ink on paper stand in for a mountain that was too far away to fit; the lender would like it back. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { box, tube, type Batch, type V3 } from '@/kit';

/** panel hinges along the back rim, front to the garden */
const N = 6, H = 6.9, Y0 = 0.95; const HINGE: [number, number][] = Array.from({ length: N + 1 }, (_, i) => { const a = (-0.415 + i * 0.106), r = 27.25 + (i % 2 ? 0.36 : -0.36); return [Math.sin(a) * r, -Math.cos(a) * r]; });
export function shakkei(b: Batch, ground: (x: number, z: number) => number): THREE.Mesh {
  const P: number[] = [], Nn: number[] = [], Uv: number[] = [], I: number[] = []; let s0 = 0;
  for (let i = 0; i < N; i++) {
    const [x0, z0] = HINGE[i], [x1, z1] = HINGE[i + 1], L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L, k = P.length / 3; for (const [t, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x0 + (x1 - x0) * t + nx * 0.05, Y0 + y * H, z0 + (z1 - z0) * t + nz * 0.05); Nn.push(nx, 0, nz); Uv.push(s0 + t * L, y * H); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); s0 += L;
    const a = Math.atan2(-(z1 - z0), x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; b.at([mx, 0, mz], a, () => { b.add(box(L - 0.04, H + 0.1, 0.07, { bevel: 0.01 }), 'wood.tar', { at: [0, Y0 + H / 2, 0], color: '#2a211d' }); for (const e of [-1, 1]) { b.add(box(0.1, H + 0.16, 0.14, { bevel: 0.02 }), 'lacquer', { at: [e * (L / 2 - 0.06), Y0 + H / 2, 0.02], color: '#17120f' }); for (const y of [0.02, 0.98]) b.add(box(0.2, 0.2, 0.155, { bevel: 0.02 }), 'brass', { at: [e * (L / 2 - 0.1), Y0 + y * H, 0.02] }); const gx = mx + Math.cos(a) * e * (L / 2 - 0.1), gz = mz - Math.sin(a) * e * (L / 2 - 0.1), g = ground(gx, gz); b.add(box(0.12, Math.max(0.1, Y0 - g + 0.2), 0.12, { bevel: 0.01 }), 'lacquer', { at: [e * (L / 2 - 0.1), (Y0 + g) / 2 - 0.05, 0], color: '#17120f' }); } for (const y of [0, 1]) b.add(box(L - 0.06, 0.12, 0.14, { bevel: 0.02 }), 'lacquer', { at: [0, Y0 + y * H, 0.02], color: '#17120f' }); });
  }
  // the loan slip
  { const [x0, z0] = HINGE[N], [x1, z1] = HINGE[N - 1], x = x0 + (x1 - x0) * 0.12, z = z0 + (z1 - z0) * 0.12 + 0.14; b.node('slip', [x, Y0 + H * 0.62, z], 0, (q) => { q.add(tube([[0, 0, 0], [0.01, -0.2, 0.02], [0, -0.42, 0.02]] as V3[], 0.012, { around: 5 }), 'rope', { color: '#b8332a' }); q.add(box(0.46, 0.74, 0.014, { bevel: 0.004 }), 'paper', { at: [0, -0.8, 0.02], color: '#f4ead2' }); for (let i = 0; i < 5; i++) q.add(box(i === 0 ? 0.3 : 0.22 + ((i * 37) % 11) * 0.01, 0.026, 0.004, { bevel: 0 }), 'matte', { at: [-0.01, -0.62 - i * 0.075, 0.03], color: '#2c2a30' }); q.add(box(0.13, 0.13, 0.005, { bevel: 0.01 }), 'matte', { at: [0.1, -1.06, 0.03], color: '#b8332a' }); }, (o, t) => { o.rotation.z = 0.05 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 2.3); o.rotation.x = 0.04 * Math.sin(t * 1.3); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(I);
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'shakkei', color: '#ffffff', roughness: 0.82 }), { key: 'shakkei', uniforms: { tNz: U.tNoise, uLen: { value: s0 } }, vertexPars: 'attribute vec2 aUv; varying vec2 vI;', vertexPos: 'vI = aUv;',
    fragPars: /* glsl */`uniform sampler2D tNz; uniform float uLen; varying vec2 vI; float n1(float x, float s){ return texture(tNz, vec2(x, s)).r; }
      float ridge(float x, float s, float f){ float q = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ q += a*(1.0 - abs(n1(x*f, s + float(i)*0.137)*2.0 - 1.0)); a *= 0.5; f *= 2.03; } return q; }`,
    fragColor: /* glsl */`{ float L = uLen, x = vI.x, y = vI.y; float fib = texture(tNz, vI*vec2(0.9, 0.12)).g - 0.5, blot = texture(tNz, vI*0.06 + 0.4).r - 0.5; vec3 paper = vec3(0.83, 0.785, 0.68)*(1.0 + fib*0.07 + blot*0.10); float ink = 0.0;
      // far peak with snow, off centre; then two nearer ranges dissolving into mist
      float px = (x - L*0.40); float peak = 6.15 - 0.92*pow(abs(px), 0.86)*(px < 0.0 ? 1.06 : 0.92) + 0.30*(ridge(x, 0.21, 0.05) - 0.6); peak = max(peak, 3.3 + 0.5*n1(x*0.03, 0.6)); float d1 = peak - y; if (d1 > 0.0) { float snow = smoothstep(0.35, 0.95, d1 + (n1(x*0.35, y*0.05) - 0.5)*1.5 + (n1(x*1.1, 0.7) - 0.5)*0.9); float str = texture(tNz, vec2(x*0.22 + sign(px)*y*0.07, y*0.045)).r; ink = max(ink, mix(0.07, 0.50 + 0.30*str, snow)*smoothstep(1.3, 3.9, y)); ink = max(ink, 0.45*smoothstep(0.07, 0.0, d1)*smoothstep(3.2, 4.6, y)); }
      float r2 = 2.75 + 1.9*ridge(x + 31.0, 0.43, 0.030) - 0.35*abs(x - L*0.82)*0.35; float d2 = r2 - y; if (d2 > 0.0) ink = mix(ink, (0.50 + 0.16*(texture(tNz, vI*vec2(0.25, 0.10)).r - 0.5))*smoothstep(1.7, 3.7, y) + 0.03, smoothstep(0.0, 0.05, d2));
      float r3 = 1.7 + 1.7*ridge(x + 77.0, 0.81, 0.045) + 0.5*smoothstep(L*0.3, 0.0, x); float d3 = r3 - y; if (d3 > 0.0) { float tr = n1(x*1.6, 0.33)*0.35 + n1(x*4.1, 0.13)*0.16; ink = mix(ink, 0.78*smoothstep(1.0, 2.8, y + 0.4) + 0.05, smoothstep(0.0, 0.03, d3 - tr*0.55)); }
      vec3 c = mix(paper, vec3(0.055, 0.065, 0.095), clamp(ink, 0.0, 0.92));
      // clouds of gold dust along the top and the foot
      float cl = smoothstep(0.50, 0.60, n1(x*0.028, 0.93)*0.55 + 0.32*smoothstep(5.0, 6.9, y) + 0.26*smoothstep(1.2, 0.0, y) + 0.12*n1(x*0.11, y*0.03)); float du = texture(tNz, vI*2.7).b; float gold = cl*smoothstep(0.34, 0.62, du + cl*0.22); c = mix(c, vec3(0.80, 0.56, 0.20), gold*0.85);
      // a string of geese, and the seal
      for (int i = 0; i < 7; i++){ float k = float(i); vec2 q = vI - vec2(L*0.66 + k*0.34, 5.75 - abs(k - 2.0)*0.15); float w = 0.12; float v = abs(q.y - (0.35*w - pow(abs(q.x)/w, 0.7)*0.02 + 0.045*sin(abs(q.x)/w*3.14))); c = mix(c, vec3(0.07, 0.075, 0.10), 0.85*smoothstep(0.022, 0.008, v)*step(abs(q.x), w)); }
      { vec2 q = vI - vec2(L - 0.75, 1.55); float se = step(max(abs(q.x), abs(q.y)), 0.17); float hole = step(abs(abs(q.x) - 0.055), 0.014) + step(abs(q.y - 0.05), 0.012) + step(abs(q.y + 0.06), 0.012); c = mix(c, vec3(0.62, 0.07, 0.04), se*(1.0 - 0.85*clamp(hole, 0.0, 1.0)*step(max(abs(q.x), abs(q.y)), 0.13))); }
      diffuseColor.rgb = c; }`,
    fragRough: /* glsl */`{ float cl = smoothstep(0.50, 0.60, n1(vI.x*0.028, 0.93)*0.55 + 0.32*smoothstep(5.0, 6.9, vI.y) + 0.26*smoothstep(1.2, 0.0, vI.y) + 0.12*n1(vI.x*0.11, vI.y*0.03)); roughnessFactor = mix(roughnessFactor, 0.38, cl*0.7); }` });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'shakkei'; return m;
}
