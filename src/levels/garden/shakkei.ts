/** Borrowed scenery. Six panels of a coloured woodcut stand in for a mountain that was too far away to fit; the lender would like it back. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { box, tube, type Batch, type V3 } from '@/kit';

/** panel hinges along the back rim, front to the garden */
const N = 6, H = 6.9, Y0 = 0.95; const HINGE: [number, number][] = Array.from({ length: N + 1 }, (_, i) => { const a = (-0.415 + i * 0.106), r = 27.25 + (i % 2 ? 0.36 : -0.36); return [Math.sin(a) * r, -Math.cos(a) * r]; });
export function shakkei(b: Batch, ground: (x: number, z: number) => number): THREE.Mesh {
  const P: number[] = [], Nn: number[] = [], Uv: number[] = [], I: number[] = []; let s0 = 0;
  for (let i = 0; i < N; i++) {
    const [x0, z0] = HINGE[i], [x1, z1] = HINGE[i + 1], L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L, k = P.length / 3; for (const [t, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x0 + (x1 - x0) * t + nx * 0.05, Y0 + y * H, z0 + (z1 - z0) * t + nz * 0.05); Nn.push(nx, 0, nz); Uv.push(s0 + t * L, y * H); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); s0 += L;
    const a = Math.atan2(-(z1 - z0), x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; b.at([mx, 0, mz], a, () => { b.add(box(L - 0.04, H + 0.1, 0.07, { bevel: 0.01 }), 'wood', { at: [0, Y0 + H / 2, 0], color: '#5a3a44' }); for (const e of [-1, 1]) { b.add(box(0.1, H + 0.16, 0.14, { bevel: 0.02 }), 'lacquer', { at: [e * (L / 2 - 0.06), Y0 + H / 2, 0.02], color: '#3a2536' }); for (const y of [0.02, 0.98]) b.add(box(0.2, 0.2, 0.155, { bevel: 0.02 }), 'brass', { at: [e * (L / 2 - 0.1), Y0 + y * H, 0.02] }); const gx = mx + Math.cos(a) * e * (L / 2 - 0.1), gz = mz - Math.sin(a) * e * (L / 2 - 0.1), g = ground(gx, gz); b.add(box(0.12, Math.max(0.1, Y0 - g + 0.2), 0.12, { bevel: 0.01 }), 'lacquer', { at: [e * (L / 2 - 0.1), (Y0 + g) / 2 - 0.05, 0], color: '#3a2536' }); } for (const y of [0, 1]) b.add(box(L - 0.06, 0.12, 0.14, { bevel: 0.02 }), 'lacquer', { at: [0, Y0 + y * H, 0.02], color: '#3a2536' }); });
  }
  // the loan slip
  { const [x0, z0] = HINGE[N], [x1, z1] = HINGE[N - 1], x = x0 + (x1 - x0) * 0.12, z = z0 + (z1 - z0) * 0.12 + 0.14; b.node('slip', [x, Y0 + H * 0.62, z], 0, (q) => { q.add(tube([[0, 0, 0], [0.01, -0.2, 0.02], [0, -0.42, 0.02]] as V3[], 0.012, { around: 5 }), 'rope', { color: '#b8332a' }); q.add(box(0.46, 0.74, 0.014, { bevel: 0.004 }), 'paper', { at: [0, -0.8, 0.02], color: '#f4ead2' }); for (let i = 0; i < 5; i++) q.add(box(i === 0 ? 0.3 : 0.22 + ((i * 37) % 11) * 0.01, 0.026, 0.004, { bevel: 0 }), 'matte', { at: [-0.01, -0.62 - i * 0.075, 0.03], color: '#2c2a30' }); q.add(box(0.13, 0.13, 0.005, { bevel: 0.01 }), 'matte', { at: [0.1, -1.06, 0.03], color: '#b8332a' }); }, (o, t) => { o.rotation.z = 0.05 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 2.3); o.rotation.x = 0.04 * Math.sin(t * 1.3); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(I);
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ name: 'shakkei', color: '#ffffff', roughness: 0.9 }), { key: 'shakkei2', uniforms: { uLen: { value: s0 } }, vertexPars: 'attribute vec2 aUv; varying vec2 vI;', vertexPos: 'vI = aUv;',
    fragPars: /* glsl */`uniform float uLen; varying vec2 vI;
      float st(float e, float x){ float w = max(fwidth(x)*0.75, 0.004); return smoothstep(e - w, e + w, x); }
      float zig(float x){ return abs(fract(x) - 0.5)*2.0 - 0.5; }
      float hump(float x, float s){ return sin(x*0.61 + s)*0.5 + sin(x*1.37 + s*2.3)*0.28 + sin(x*2.9 + s*4.1)*0.10; }
      float bar(vec2 p, float x, float y, float hl, float r){ return length(vec2(max(abs(p.x - x) - hl, 0.0), p.y - y)) - r; }`,
    fragColor: /* glsl */`{ float L = uLen, x = vI.x, y = vI.y;
      // sky as printers do it: one wipe of blue from above, one of rose from below
      vec3 c = mix(vec3(0.94, 0.70, 0.66), vec3(0.95, 0.88, 0.76), smoothstep(1.6, 4.0, y)); c = mix(c, vec3(0.38, 0.58, 0.86), smoothstep(4.9, 6.9, y)*0.9);
      c = mix(vec3(0.90, 0.27, 0.18), c, st(0.74, length(vI - vec2(L*0.74, 4.9))));
      // the mountain: a light side and a shaded one, and snow cut out with a knife
      float px = x - L*0.40, pk = 6.25 - 0.92*pow(abs(px) + 0.02, 0.86)*(px < 0.0 ? 1.06 : 0.92) + 0.05*sin(x*5.0); float side = st(0.0, px + 0.5*zig(y*0.55 + 0.1)*(6.6 - y)*0.45);
      float sn = st(0.0, y - 4.3 - 0.75*zig(x*0.9) - 0.32*zig(x*2.1 + 0.3)); vec3 mt = mix(mix(vec3(0.42, 0.54, 0.84), vec3(0.28, 0.37, 0.70), side), mix(vec3(0.95, 0.94, 0.94), vec3(0.72, 0.78, 0.95), side), sn); c = mix(c, mix(vec3(0.84, 0.72, 0.78), mt, smoothstep(1.4, 3.4, y)), st(0.0, pk - y));
      // two nearer ranges with mist at their feet
      float r2 = 2.5 + 0.9*hump(x, 1.0); c = mix(c, mix(vec3(0.76, 0.78, 0.84), vec3(0.36, 0.58, 0.74), smoothstep(0.9, 2.9, y)), st(0.0, r2 - y));
      float r3 = 1.5 + 0.75*hump(x*1.25, 4.0) + 0.16*abs(sin(x*5.2)); c = mix(c, vec3(0.20, 0.44, 0.50), st(0.0, r3 - y));
      // bands of gold cloud
      float g = min(min(bar(vI, L*0.10, 0.75, 1.6, 0.40), bar(vI, L*0.26, 0.38, 2.6, 0.40)), min(bar(vI, L*0.80, 0.52, 2.6, 0.46), bar(vI, L*0.68, 1.15, 1.2, 0.30))); g = min(g, min(min(bar(vI, L*0.13, 6.15, 1.5, 0.32), bar(vI, L*0.19, 5.62, 1.1, 0.24)), bar(vI, L*0.94, 6.2, 1.4, 0.36)));
      c = mix(c, vec3(0.94, 0.73, 0.30), st(0.0, -g)); c = mix(c, vec3(0.76, 0.48, 0.18), st(0.0, 0.028 - abs(g + 0.05)));
      // a string of geese, and the seal
      for (int i = 0; i < 5; i++){ float k = float(i); vec2 q = vI - vec2(L*0.58 + k*0.46, 5.85 - abs(k - 1.0)*0.2); float w = 0.17; float v = abs(q.y - (0.02 + 0.075*sin(min(abs(q.x)/w, 1.0)*3.14))); c = mix(c, vec3(0.16, 0.17, 0.34), smoothstep(0.034, 0.018, v)*step(abs(q.x), w)); }
      { vec2 q = vI - vec2(L - 0.8, 1.75); float se = step(max(abs(q.x), abs(q.y)), 0.24); float hole = step(abs(abs(q.x) - 0.08), 0.022) + step(abs(q.y - 0.07), 0.018) + step(abs(q.y + 0.085), 0.018); c = mix(c, vec3(0.80, 0.16, 0.12), se*(1.0 - 0.9*clamp(hole, 0.0, 1.0)*step(max(abs(q.x), abs(q.y)), 0.185))); }
      diffuseColor.rgb = c; }` });
  mat.userData.ink = 0.2;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'shakkei'; return m;
}
