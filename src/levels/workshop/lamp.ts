/** The Lamp. Cobalt enamel, brass knuckles, springs, forty watts. Below it, where the light is best: number thirteen, unfinished. */
import * as THREE from 'three';
import { Batch, ball, beam, box, cyl, lathe, plank, ring, tube, type V3 } from '@/kit';
import type { LogicalLight } from '@/render/lights';
import { LAYER, U } from '@/render/shared';
import type { ArtContext } from '../types';
import { LAMP, PROPS } from './land';

const V = (a: V3): THREE.Vector3 => new THREE.Vector3(...a);
const BLUE = '#2a5fd8';
export interface LampRig { update(t: number, night: number): void; health(hp: number, hit: number): void; /** 0..1.2 brightness right now */ level(): number; /** true while the lamp must not cast key-light shadows (it is the key light) */ asKey(on: boolean): void }

/** what shines by itself: 0 the enamel inside the shade, in two flat tones, 1 the bulb */
const glow = (mode: number): THREE.ShaderMaterial => { const m = new THREE.ShaderMaterial({ name: 'ws-glow', side: THREE.DoubleSide, uniforms: { uI: { value: 1 }, uMode: { value: mode } },
  vertexShader: 'varying float vY; varying vec3 vN, vP; void main(){ vY = position.y; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: /* glsl */`uniform float uI, uMode; varying float vY; varying vec3 vN, vP; void main(){ float d = abs(dot(normalize(vN), normalize(vP))), w = fwidth(vY), e = fwidth(d); vec3 shade = mix(vec3(1.10, 0.66, 0.30), vec3(1.55, 1.18, 0.66), smoothstep(0.9 - w, 0.9 + w, vY)) * uI + vec3(0.05, 0.045, 0.04), bulb = mix(vec3(2.4, 1.6, 0.70), vec3(4.2, 3.7, 2.7), smoothstep(0.55 - e, 0.55 + e, d)) * uI + vec3(0.05); gl_FragColor = vec4(mix(shade, bulb, uMode), 1.0); }` }); m.userData.ink = 0; return m; };

export function lamp(ctx: ArtContext, group: THREE.Group, b: Batch): LampRig {
  const B = PROPS.lampBase, L = LAMP; const own = new Batch({ seed: 'lamp', ground: null, ao: 0.8 }); // its own batch: it stops casting shadows when it becomes the light
  // weighted foot
  b.at([B.x, 0, B.z], 0, () => {
    b.add(lathe([[0, 0], [3.86, 0], [3.95, 0.14], [3.86, 0.34], [3.4, 0.62], [2.2, 0.98], [1.2, 1.12], [0, 1.16]], 56, { bevel: 0.05 }), 'enamel', { color: BLUE, wear: 0.15 }); b.add(ring(3.9, 0.07, 56, 8), 'brass', { at: [0, 0.12, 0] }); b.add(lathe([[0, 1.0], [0.95, 1.05], [0.95, 1.3], [0.62, 1.42], [0.5, 2.1], [0.62, 2.2], [0.62, 2.42], [0, 2.46]], 24), 'brass');
    b.add(cyl(0.2, 0.16, 0.16, 12), 'brass.polished', { at: [1.9, 1.0, 1.2] }); b.add(cyl(0.34, 0.3, 0.08, 16), 'brass', { at: [1.9, 0.95, 1.2] });
  });
  // arms: two pairs of rods, springs between them, brass knuckles
  const p0: V3 = [B.x, 2.5, B.z], elbow: V3 = [B.x + 1.0, 15.2, B.z - 2.8], neck: V3 = [L.x + 1.9, L.y + 5.6, L.z - 1.7]; const side = V(elbow).sub(V(p0)).cross(V(neck).sub(V(elbow))).normalize();
  const off = (p: V3, k: number): V3 => [p[0] + side.x * k, p[1] + side.y * k, p[2] + side.z * k]; const mid = (a: V3, c: V3, t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
  for (const [a, c] of [[p0, elbow], [elbow, neck]] as [V3, V3][]) for (const s of [-1, 1]) { own.add(beam(off(a, s * 0.36), off(c, s * 0.36), 0.24, 0.42, { bevel: 0.05 }), 'steel', { color: '#c3cad6' }); own.add(tube(helix(off(mid(a, c, 0.06), s * 0.36), off(mid(a, c, 0.42), s * 0.36), 0.27, 9), 0.085, { around: 5, seg: 1, smooth: false }), 'brass'); }
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), side), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); for (const p of [p0, elbow, neck]) { own.add(cyl(0.62, 0.62, 1.1, 22, { bevel: 0.06 }), 'brass', { at: off(p, -0.55), rot: [e.x, e.y, e.z] }); for (const s of [-1, 1]) own.add(cyl(0.3, 0.24, 0.16, 6), 'brass.polished', { at: off(p, s > 0 ? 0.55 : -0.71), rot: [e.x, e.y, e.z] }); }
  for (const t of [0.52, 0.86]) own.add(box(0.24, 0.5, 1.0), 'brass', { at: mid(p0, elbow, t), rot: [e.x + Math.PI / 2, e.y, e.z] });
  // cloth flex, looping behind the arms and off the back of the desk
  own.add(tube([[B.x - 0.4, 0.5, B.z - 3.7], [B.x - 0.2, 5, B.z - 3.2], [B.x + 0.8, 10, B.z - 4.0], off(mid(p0, elbow, 0.96), 0), [B.x - 1.6, 16.6, B.z + 0.2], mid(elbow, neck, 0.72), [neck[0] + 0.7, neck[1] + 0.9, neck[2] - 0.3], [neck[0], neck[1], neck[2]]], 0.11, { seg: 8, around: 7, rope: true }), 'rope', { color: '#7c2f26' }); own.add(tube([[B.x - 0.4, 0.5, B.z - 3.7], [B.x - 1.2, 0.1, B.z - 5.2], [B.x - 1.8, -0.6, B.z - 6.4], [B.x - 2, -9, B.z - 6.8]], 0.11, { seg: 6, around: 7, rope: true }), 'rope', { color: '#7c2f26' });
  // the shade: spun steel, cobalt outside, white inside, tipped a little toward the desk
  const tilt = new THREE.Matrix4().compose(new THREE.Vector3(L.x, L.y - 0.2, L.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.30, 0.94, -0.30).normalize()), new THREE.Vector3(1, 1, 1));
  own.within(tilt, () => {
    const out: [number, number][] = [[3.62, -0.62], [3.7, -0.5], [3.62, -0.38], [3.4, 0.2], [2.9, 1.35], [2.15, 2.35], [1.45, 2.95], [1.22, 3.25], [1.2, 4.2], [1.05, 4.45], [0.5, 4.62], [0, 4.64]]; own.add(lathe(out, 48, { bevel: 0.03, crease: 40 }), 'enamel', { color: BLUE, wear: 0.1 });
    own.add(ring(3.66, 0.14, 48, 8), 'brass', { at: [0, -0.52, 0] }); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; own.add(box(0.24, 0.66, 0.05), 'matte', { at: [Math.sin(a) * 1.2, 3.75, Math.cos(a) * 1.2], rot: a, color: '#ffcf70' }); } own.add(cyl(0.42, 0.34, 0.5, 14), 'brass', { at: [0, 4.6, 0] });
    own.add(lathe([[0, 2.9], [0.55, 2.9], [0.58, 2.2], [0.5, 2.0], [0, 2.0]], 18), 'brass');
  });
  own.add(beam([L.x + 1.35, L.y + 4.2, L.z - 1.35], neck, 0.4, 0.4), 'brass');
  const inner = new THREE.Mesh(new THREE.LatheGeometry([[0.2, 3.0], [1.32, 2.86], [2.02, 2.26], [2.76, 1.28], [3.28, 0.18], [3.5, -0.4], [3.6, -0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 48), glow(0)); inner.applyMatrix4(tilt); inner.name = 'shade-inside'; group.add(inner);
  // bulb with a visible filament
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 16).scale(1, 1.18, 1), glow(1)); bulb.position.set(0, 1.05, 0).applyMatrix4(tilt); bulb.name = 'bulb'; group.add(bulb);
  // light you can see: two clean cones, one inside the other, thinning toward the table
  const H = L.y - 0.35, cone = new THREE.Group(); cone.name = 'cone'; const cu = { uI: { value: 1 } }; for (const [r0, r1, k] of [[3.35, 8.4, 0.05], [2.3, 5.2, 0.065]] as const) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, H, 56, 1, true).translate(0, -H / 2, 0), new THREE.ShaderMaterial({ name: 'ws-cone', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...cu, uK: { value: k } },
    vertexShader: 'varying float vT, vD; void main(){ vT = uv.y; vec3 p = position; p.xz += vec2(-0.24, 0.24) * -position.y; vec4 v = modelViewMatrix * vec4(p, 1.0); vD = -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float uI, uK; varying float vT, vD; void main(){ gl_FragColor = vec4(vec3(1.0, 0.70, 0.36) * uK * uI * smoothstep(0.0, 0.8, vT) * smoothstep(12.0, 32.0, vD), 1.0); /* whoever stands inside the light does not see it */ }' })); m.layers.set(LAYER.FX); m.renderOrder = 4; cone.add(m); } cone.position.set(L.x, L.y - 0.35, L.z); group.add(cone);
  const built = own.build(); group.add(built.group);
  const li: LogicalLight = ctx.engine.lights.add({ x: L.x - 0.2, y: L.y - 0.1, z: L.z + 0.2, color: '#ffb868', intensity: 240, radius: 26, night: 0, flicker: 0.015, priority: 9 } as never);
  // dust in the light: a few dozen motes, large enough to be drawn
  const n = Math.round(60 * Math.max(0.4, ctx.quality.particles)), dg = new THREE.InstancedBufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); dg.instanceCount = n;
  const dust = new THREE.Mesh(dg, new THREE.ShaderMaterial({ name: 'ws-dust', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uI: { value: 1 } }, vertexShader: /* glsl */`uniform float uTime; varying vec2 q; varying float vA; vec4 h4(float n){ vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)); p+=dot(p,p.wzxy+33.33); return fract((p.xxyz+p.yzzw)*p.zywx); }
    void main(){ vec4 h = h4(float(gl_InstanceID) + 1.0), k = h4(float(gl_InstanceID) * 3.7 + 9.0); float a = h.x * 6.283 + uTime * 0.05 * (k.x - 0.5), y = fract(h.y - uTime * 0.010 * (0.4 + k.y)), R = (2.2 + (1.0 - y) * 4.6) * sqrt(h.z); vec3 p = vec3(${L.x.toFixed(2)} - (1.0 - y) * 1.6, 0.3 + y * ${(L.y - 0.8).toFixed(2)}, ${L.z.toFixed(2)} + (1.0 - y) * 1.6) + vec3(cos(a) * R + sin(uTime * 0.3 + k.z * 9.0) * 0.4, 0.0, sin(a) * R + cos(uTime * 0.23 + k.w * 9.0) * 0.4);
      vec4 v = viewMatrix * vec4(p, 1.0); q = position.xy; vA = (0.5 + 0.5 * sin(uTime * (0.4 + k.x * 0.5) + k.z * 20.0)) * smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.85, y); v.xy += position.xy * (0.035 + 0.05 * k.y); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform float uI; varying vec2 q; varying float vA; void main(){ float r = length(q), w = fwidth(r); gl_FragColor = vec4(vec3(1.0, 0.80, 0.48) * uI * 0.8 * vA * (1.0 - smoothstep(0.9 - w, 0.9, r)), 1.0); }' })); dust.layers.set(LAYER.FX); dust.frustumCulled = false; dust.name = 'lamp-dust'; group.add(dust);

  let hp = 1, hit = 99, I = 1; const im = inner.material as THREE.ShaderMaterial, bm = bulb.material as THREE.ShaderMaterial, dm = dust.material as THREE.ShaderMaterial;
  return {
    health(h, a) { hp = h; hit = a; }, level: () => I, asKey(on) { built.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o.layers.mask & (1 << LAYER.REFRACT))) o.castShadow = !on; }); },
    update(t, night) {
      const weak = 1 - hp; let k = 0.62 + 0.38 * hp; if (hp <= 0) k = 0.02; const buzz = Math.sin(t * 47) * Math.sin(t * 31.7 + 1) * Math.sin(t * 3.1); k *= 1 - 0.12 * weak * Math.max(0, buzz); if (hp < 0.35 && hp > 0 && Math.sin(t * 2.3) + Math.sin(t * 5.9) > 1.55) k *= 0.45; if (hit < 0.5) k *= 1 - 0.55 * (1 - hit / 0.5) * (0.5 + 0.5 * Math.sin(hit * 60)); I = k;
      const day = 0.34 + 0.66 * night; cu.uI.value = k * (0.30 + 0.70 * night); im.uniforms.uI.value = k * (0.7 + 0.5 * night); bm.uniforms.uI.value = k * (0.8 + 0.4 * night); dm.uniforms.uI.value = k * day; li.intensity = 240 * k * (0.30 + 0.70 * night);
    },
  };
}
function helix(a: V3, b: V3, r: number, turns: number): V3[] { const A = V(a), d = V(b).sub(A), z = d.clone().normalize(), x = new THREE.Vector3(1, 0, 0).cross(z).normalize(), y = z.clone().cross(x), n = turns * 7, o: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, w = t * turns * Math.PI * 2; o.push(A.clone().addScaledVector(d, t).addScaledVector(x, Math.cos(w) * r).addScaledVector(y, Math.sin(w) * r).toArray() as V3); } return o; }

/** Number thirteen: a small red house, half built. The tools are where they were put down. */
export function thirteenth(b: Batch): void {
  const { x, z } = LAMP, red = '#d8483a', pine = '#f6d9a4'; b.at([x, 0.2, z], 0.35, () => {
    b.add(lathe([[0, 0], [2.0, 0], [2.08, 0.1], [1.96, 0.36], [1.8, 0.46], [0, 0.46]], 36), 'wood.varnish', { color: '#a85a34' }); b.add(lathe([[0, 0.42], [1.74, 0.44], [1.5, 0.62], [0.8, 0.72], [0, 0.74]], 22, { shape: (a) => 1 + 0.03 * Math.sin(a * 5) }), 'moss'); b.add(box(0.95, 0.34, 0.06, { bevel: 0.03 }), 'brass.polished', { at: [0, 0.22, 2.02] }); for (const [u, w, h] of [[-0.16, 0.07, 0.22], [0.1, 0.18, 0.05], [0.16, 0.06, 0.22]]) b.add(box(w, h, 0.03), 'matte', { at: [u, 0.22, 2.06], color: '#4a3a4c' }); for (const v of [0.13, 0.31]) b.add(box(0.2, 0.05, 0.03), 'matte', { at: [0.1, v, 2.06], color: '#4a3a4c' });
    b.at([-0.1, 0.66, -0.2], 0, () => {
      const W = 2.0, D = 1.5, H = 1.1; b.add(box(W + 0.16, 0.16, D + 0.16), 'stone', { at: [0, 0.02, 0] });
      for (let i = 0; i < 5; i++) b.add(plank(W * (i > 3 ? 0.6 : 1), 0.21, 0.08), 'wood.paint', { at: [i > 3 ? -W * 0.2 : 0, 0.2 + i * 0.21, D / 2], rot: [Math.PI / 2, 0, 0], color: red }); for (let i = 0; i < 5; i++) b.add(box(0.08, 0.2, D), 'wood.paint', { at: [-W / 2, 0.2 + i * 0.21, 0], color: red });
      for (const [px, pz] of [[W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]) b.add(box(0.13, H, 0.13), 'wood.light', { at: [px, 0.1 + H / 2, pz], color: pine }); b.add(box(W, 0.13, 0.13), 'wood.light', { at: [0, H + 0.1, -D / 2], color: pine }); b.add(box(0.13, 0.13, D), 'wood.light', { at: [W / 2, H + 0.1, 0], color: pine }); b.add(beam([W / 2, 0.16, -D / 2], [W / 2, H, D / 2 - 0.1], 0.1), 'wood.light', { color: pine });
      for (let i = 0; i < 5; i++) { const X = -W / 2 + (i * W) / 4; for (const s of [-1, 1]) b.add(beam([X, H + 0.06, s * (D / 2 + 0.16)], [X, H + 0.9, 0], 0.1), 'wood.light', { color: pine }); } b.add(beam([-W / 2 - 0.12, H + 0.92, 0], [W / 2 + 0.1, H + 0.92, 0], 0.1), 'wood.light', { color: pine });
      for (let q = 0; q < 4; q++) for (let i = 0; i < 5 - q; i++) b.add(box(0.29, 0.05, 0.36), 'terracotta', { at: [-W / 2 + 0.06 + i * 0.3 + (q % 2) * 0.12, H + 0.17 + q * 0.205, D / 2 + 0.06 - q * 0.215], rot: [0.77, 0, 0], color: '#6a7fc4' });
      b.add(box(0.46, 0.46, 0.03), 'glow', { at: [-0.52, 0.66, D / 2 + 0.05] }); for (const [w, h, X, Y] of [[0.6, 0.07, -0.52, 0.91], [0.6, 0.07, -0.52, 0.41], [0.07, 0.56, -0.79, 0.66], [0.07, 0.56, -0.25, 0.66], [0.045, 0.46, -0.52, 0.66]]) b.add(box(w, h, 0.07), 'wood.paint.new', { at: [X, Y, D / 2 + 0.07], color: '#fffaf0' }); b.add(box(0.44, 0.78, 0.06), 'wood.paint', { at: [0.3, 0.5, D / 2 + 0.05], color: '#3fa08a' }); b.add(ball(0.05, 7), 'brass', { at: [0.44, 0.48, D / 2 + 0.1] });
    });
    for (const [px, pz, k] of [[1.42, 0.55, 1], [1.62, 0.05, 0.72]]) b.at([px, 0.6, pz], 0, () => { for (let t = 0; t < 3; t++) b.add(lathe([[0, 0], [0.42 - t * 0.1, 0], [0, 0.62]], 10), 'moss', { at: [0, (0.12 + t * 0.32) * k, 0], scale: k, color: '#4f9a62' }); }); b.light([0, 1.3, 1.2], { color: '#ffb45a', intensity: 3, radius: 3, night: 1, priority: 0.2 });
  });
  // four roof tiles that are still waiting, and a hammer
  for (const [u, v, a] of [[2.5, -0.9, 0.2], [2.85, -0.45, 0.9], [2.55, 0.05, 0.5], [2.62, -0.02, 1.4]]) b.add(box(0.29, 0.06, 0.36), 'terracotta', { at: [x + u, 0.24 + (a > 1 ? 0.06 : 0), z + v], rot: a, color: '#6a7fc4' });
}
