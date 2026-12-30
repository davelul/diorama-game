/** The Lamp. Cobalt enamel, brass knuckles, springs, forty watts. Below it, on the bench where the light is best: number thirteen, unfinished. */
import * as THREE from 'three';
import { Batch, ball, beam, box, coil, cyl, lathe, plank, prism, ring, tube, type V3 } from '@/kit';
import type { LogicalLight } from '@/render/lights';
import { LAYER, U } from '@/render/shared';
import type { ArtContext } from '../types';
import { LAMP, PROPS } from './land';

const V = (a: V3): THREE.Vector3 => new THREE.Vector3(...a);
const BLUE = '#0e47a6';
export interface LampRig { update(t: number, night: number): void; health(hp: number, hit: number): void; /** 0..1.2 brightness right now */ level(): number; /** true while the lamp must not cast key-light shadows (it is the key light) */ asKey(on: boolean): void }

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
  for (const [a, c] of [[p0, elbow], [elbow, neck]] as [V3, V3][]) for (const s of [-1, 1]) { own.add(beam(off(a, s * 0.36), off(c, s * 0.36), 0.17, 0.34, { bevel: 0.05 }), 'steel', { wear: -0.2 }); own.add(tube(helix(off(mid(a, c, 0.06), s * 0.36), off(mid(a, c, 0.42), s * 0.36), 0.2, 20), 0.045, { around: 5, seg: 1, smooth: false }), 'steel'); }
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), side), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); for (const p of [p0, elbow, neck]) { own.add(cyl(0.62, 0.62, 1.1, 22, { bevel: 0.06 }), 'brass', { at: off(p, -0.55), rot: [e.x, e.y, e.z] }); for (const s of [-1, 1]) own.add(cyl(0.3, 0.24, 0.16, 6), 'brass.polished', { at: off(p, s > 0 ? 0.55 : -0.71), rot: [e.x, e.y, e.z] }); }
  for (const t of [0.52, 0.86]) own.add(box(0.24, 0.5, 1.0), 'brass', { at: mid(p0, elbow, t), rot: [e.x + Math.PI / 2, e.y, e.z] });
  // cloth flex, looping behind the arms and off the back of the desk
  own.add(tube([[B.x - 0.4, 0.5, B.z - 3.7], [B.x - 0.2, 5, B.z - 3.2], [B.x + 0.8, 10, B.z - 4.0], off(mid(p0, elbow, 0.96), 0), [B.x - 1.6, 16.6, B.z + 0.2], mid(elbow, neck, 0.72), [neck[0] + 0.7, neck[1] + 0.9, neck[2] - 0.3], [neck[0], neck[1], neck[2]]], 0.11, { seg: 8, around: 7, rope: true }), 'rope', { color: '#7c2f26' }); own.add(tube([[B.x - 0.4, 0.5, B.z - 3.7], [B.x - 1.2, 0.1, B.z - 5.2], [B.x - 1.8, -0.6, B.z - 6.4], [B.x - 2, -9, B.z - 6.8]], 0.11, { seg: 6, around: 7, rope: true }), 'rope', { color: '#7c2f26' });
  // the shade: spun steel, cobalt outside, white inside, tipped a little toward the desk
  const tilt = new THREE.Matrix4().compose(new THREE.Vector3(L.x, L.y - 0.2, L.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.30, 0.94, -0.30).normalize()), new THREE.Vector3(1, 1, 1));
  own.within(tilt, () => {
    const out: [number, number][] = [[3.62, -0.62], [3.7, -0.5], [3.62, -0.38], [3.4, 0.2], [2.9, 1.35], [2.15, 2.35], [1.45, 2.95], [1.22, 3.25], [1.2, 4.2], [1.05, 4.45], [0.5, 4.62], [0, 4.64]]; own.add(lathe(out, 48, { bevel: 0.03, crease: 40 }), 'enamel', { color: BLUE, wear: 0.1 });
    own.add(ring(3.66, 0.07, 56, 8), 'brass', { at: [0, -0.52, 0] }); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; own.add(box(0.12, 0.62, 0.05), 'coal', { at: [Math.sin(a) * 1.2, 3.75, Math.cos(a) * 1.2], rot: a }); } own.add(cyl(0.42, 0.34, 0.5, 14), 'brass', { at: [0, 4.6, 0] });
    own.add(lathe([[0, 2.9], [0.55, 2.9], [0.58, 2.2], [0.5, 2.0], [0, 2.0]], 18), 'brass');
  });
  own.add(beam([L.x + 1.35, L.y + 4.2, L.z - 1.35], neck, 0.4, 0.4), 'brass');
  const inner = new THREE.Mesh(new THREE.LatheGeometry([[0.2, 3.0], [1.32, 2.86], [2.02, 2.26], [2.76, 1.28], [3.28, 0.18], [3.5, -0.4], [3.6, -0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 48), new THREE.ShaderMaterial({ name: 'ws-shade', side: THREE.DoubleSide, uniforms: { uI: { value: 1 } }, vertexShader: 'varying float vY; varying vec3 vN, vP; void main(){ vY = position.y; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uI; varying float vY; varying vec3 vN, vP; void main(){ float k = smoothstep(-0.9, 2.4, vY); float f = abs(dot(normalize(vN), normalize(vP))); gl_FragColor = vec4(mix(vec3(1.0, 0.70, 0.38), vec3(1.0, 0.84, 0.60), k) * (0.30 + 1.35 * k * k) * (0.75 + 0.35 * f) * uI + vec3(0.045, 0.042, 0.038), 1.0); }' })); inner.applyMatrix4(tilt); inner.name = 'shade-inside'; group.add(inner);
  // bulb with a visible filament
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 16).scale(1, 1.18, 1), new THREE.ShaderMaterial({ name: 'ws-bulb', uniforms: { uI: { value: 1 }, uTime: U.uTime }, vertexShader: 'varying vec3 vN, vP; void main(){ vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uI; varying vec3 vN, vP; void main(){ float f = max(dot(normalize(vN), -normalize(vP)), 0.0); gl_FragColor = vec4(mix(vec3(1.0, 0.55, 0.2) * 1.6, vec3(1.0, 0.86, 0.62) * 9.0, pow(f, 1.6)) * uI + vec3(0.05), 1.0); }' })); bulb.position.set(0, 1.05, 0).applyMatrix4(tilt); bulb.name = 'bulb'; group.add(bulb);
  // light you can see: a cone of lit dust
  const H = L.y - 0.55, cone = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 9.2, H, 64, 1, true).translate(0, -H / 2, 0), new THREE.ShaderMaterial({ name: 'ws-cone', transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { uI: { value: 1 }, uTime: U.uTime, tNoise: U.tNoise, tD: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar, uA: { value: new THREE.Vector3(L.x, L.y + 1.2, L.z) }, uAx: { value: new THREE.Vector3(-0.22, -0.95, 0.22).normalize() } },
    vertexShader: 'varying vec3 vW; varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 v = viewMatrix * w; vZ = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: /* glsl */`precision highp float; varying vec3 vW; varying float vZ; uniform float uI, uTime; uniform sampler2D tNoise, tD; uniform vec2 uRes, uNF; uniform vec3 uA, uAx;
      void main(){ vec3 ro = cameraPosition, rd = vW - ro; float L = length(rd); rd /= L; float d = texture2D(tD, gl_FragCoord.xy / uRes).r, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); float far = min(L, z * L / vZ); // march the last stretch in front of the far wall of the cone
        float t0 = max(L - 24.0, 0.0), S = 0.0; float st = (far - t0) / 14.0; if (st <= 0.0) discard; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (int i = 0; i < 14; i++) { vec3 p = ro + rd * (t0 + (float(i) + j) * st); vec3 q = p - uA; float h = dot(q, uAx); if (h < 1.4 || p.y > ${(L.y - 0.3).toFixed(2)}) continue; float r = length(q - uAx * h), k = r / (h * 0.92 + 0.2); float e = smoothstep(1.0, 0.72, k); float n = texture2D(tNoise, p.xz * 0.05 + vec2(p.y * 0.05, -uTime * 0.012)).r; S += e * (0.55 + 0.9 * n) / (3.0 + h * h * 0.16); }
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.40) * S * st * 0.030 * uI * mix(0.32, 1.0, smoothstep(0.7, 2.2, length(ro.xz - uA.xz) / 9.2)), 1.0); }` })); cone.position.set(L.x, L.y - 0.35, L.z); cone.scale.set(1.25, 1.06, 1.25); cone.layers.set(LAYER.FX); cone.renderOrder = 4; cone.name = 'cone'; group.add(cone);
  const built = own.build(); group.add(built.group);
  const li: LogicalLight = ctx.engine.lights.add({ x: L.x - 0.2, y: L.y - 0.1, z: L.z + 0.2, color: '#ffb868', intensity: 150, radius: 24, night: 0, flicker: 0.015, priority: 9 } as never);
  // dust in the light
  const n = Math.round(420 * Math.max(0.4, ctx.quality.particles)), dg = new THREE.InstancedBufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); dg.instanceCount = n; dg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 60);
  const dust = new THREE.Mesh(dg, new THREE.ShaderMaterial({ name: 'ws-dust', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNight: U.uNight, uI: { value: 1 }, uSunColor: U.uSunColor }, vertexShader: /* glsl */`uniform float uTime, uNight; varying vec2 q; varying float vA, vSun; vec4 h4(float n){ vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)); p+=dot(p,p.wzxy+33.33); return fract((p.xxyz+p.yzzw)*p.zywx); }
    void main(){ vec4 h = h4(float(gl_InstanceID) + 1.0), k = h4(float(gl_InstanceID) * 3.7 + 9.0); float a = h.x * 6.283 + uTime * 0.05 * (k.x - 0.5), y = fract(h.y - uTime * 0.012 * (0.4 + k.y)); float R = (2.6 + (1.0 - y) * 7.0) * sqrt(h.z); vec3 p = vec3(${L.x.toFixed(2)} - (1.0 - y) * 1.6, 0.3 + y * ${(L.y - 0.8).toFixed(2)}, ${L.z.toFixed(2)} + (1.0 - y) * 1.6) + vec3(cos(a) * R + sin(uTime * 0.3 + k.z * 9.0) * 0.4, 0.0, sin(a) * R + cos(uTime * 0.23 + k.w * 9.0) * 0.4); vSun = step(0.55, k.z) * (1.0 - uNight); if (vSun > 0.01) { p = vec3(-26.0 + 44.0 * h.x, 1.5 + 13.0 * y, -20.0 + 34.0 * h.z) + vec3(sin(uTime * 0.11 + k.x * 40.0), 0.0, cos(uTime * 0.09 + k.w * 40.0)) * 1.6; } vec4 v = viewMatrix * vec4(p, 1.0); q = position.xy; float s = 0.012 + 0.022 * k.y; float tw = 0.4 + 0.6 * pow(0.5 + 0.5 * sin(uTime * (0.6 + k.x) + k.z * 20.0), 3.0); vA = tw * (0.4 + 0.9 * k.w) * smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.85, y); float px = -v.z * 0.0011; vA *= min(1.0, s * s / (px * px)); s = max(s, px); v.xy += position.xy * s; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform float uI; uniform vec3 uSunColor; varying vec2 q; varying float vA, vSun; void main(){ float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.76, 0.46) * uI * 2.6, uSunColor * 0.22, vSun) * vA * (1.0 - r), 1.0); }' })); dust.layers.set(LAYER.FX); dust.frustumCulled = false; dust.name = 'lamp-dust'; group.add(dust);

  let hp = 1, hit = 99, I = 1; const cm = cone.material as THREE.ShaderMaterial, im = inner.material as THREE.ShaderMaterial, bm = bulb.material as THREE.ShaderMaterial, dm = dust.material as THREE.ShaderMaterial;
  return {
    health(h, a) { hp = h; hit = a; }, level: () => I, asKey(on) { built.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o.layers.mask & (1 << LAYER.REFRACT))) o.castShadow = !on; }); },
    update(t, night) {
      const weak = 1 - hp; let k = 0.62 + 0.38 * hp; if (hp <= 0) k = 0.02; const buzz = Math.sin(t * 47) * Math.sin(t * 31.7 + 1) * Math.sin(t * 3.1); k *= 1 - 0.12 * weak * Math.max(0, buzz); if (hp < 0.35 && hp > 0 && Math.sin(t * 2.3) + Math.sin(t * 5.9) > 1.55) k *= 0.45; if (hit < 0.5) k *= 1 - 0.55 * (1 - hit / 0.5) * (0.5 + 0.5 * Math.sin(hit * 60)); I = k;
      const day = 0.34 + 0.66 * night; cm.uniforms.uI.value = k * (0.25 + 0.75 * night); im.uniforms.uI.value = k * (0.7 + 0.5 * night); bm.uniforms.uI.value = k * (0.8 + 0.4 * night); dm.uniforms.uI.value = k * day; li.intensity = 150 * k * (0.30 + 0.70 * night);
    },
  };
}
function helix(a: V3, b: V3, r: number, turns: number): V3[] { const A = V(a), d = V(b).sub(A), z = d.clone().normalize(), x = new THREE.Vector3(1, 0, 0).cross(z).normalize(), y = z.clone().cross(x), n = turns * 7, o: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, w = t * turns * Math.PI * 2; o.push(A.clone().addScaledVector(d, t).addScaledVector(x, Math.cos(w) * r).addScaledVector(y, Math.sin(w) * r).toArray() as V3); } return o; }

/** Number thirteen: a small house, half built. The tools are where they were put down. */
export function thirteenth(b: Batch): void {
  const { x, z } = LAMP; b.at([x, 0.2, z], 0.35, () => {
    b.add(lathe([[0, 0], [1.95, 0], [2.0, 0.08], [1.9, 0.3], [1.72, 0.42], [0, 0.42]], 40), 'wood.walnut'); b.add(lathe([[0, 0.42], [1.66, 0.42], [1.5, 0.56], [0, 0.6]], 26, { shape: (a) => 1 + 0.03 * Math.sin(a * 5) }), 'cork'); b.add(lathe([[0, 0.5], [1.2, 0.5], [0.9, 0.62], [0, 0.66]], 18, { shape: (a) => 1 + 0.18 * Math.sin(a * 2 + 1) }), 'moss', { at: [0.2, 0, 0.1] });
    b.at([-0.1, 0.62, -0.15], 0, () => {
      const W = 1.5, D = 1.15, H = 0.82; b.add(box(W + 0.12, 0.1, D + 0.12), 'stone', { at: [0, 0.02, 0] });
      for (let i = 0; i < 7; i++) b.add(plank(W * (i > 4 ? 0.62 : 1), 0.115, 0.05), 'wood.paint', { at: [i > 4 ? -W * 0.19 : 0, 0.13 + i * 0.115, D / 2], rot: [Math.PI / 2, 0, 0], color: '#a3301f' }); for (let i = 0; i < 7; i++) b.add(box(0.05, 0.11, D), 'wood.paint', { at: [-W / 2, 0.13 + i * 0.115, 0], color: '#a3301f' });
      for (const [px, pz] of [[W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2], [W / 2, 0], [0.2, -D / 2]]) b.add(box(0.075, H, 0.075), 'wood.light', { at: [px, 0.07 + H / 2, pz] }); b.add(box(W, 0.075, 0.075), 'wood.light', { at: [0, H + 0.07, -D / 2] }); b.add(box(0.075, 0.075, D), 'wood.light', { at: [W / 2, H + 0.07, 0] }); b.add(beam([W / 2, 0.12, -D / 2], [W / 2, H, 0], 0.05), 'wood.light');
      for (let i = 0; i < 6; i++) { const X = -W / 2 + (i * W) / 5; for (const s of [-1, 1]) b.add(beam([X, H + 0.06, s * (D / 2 + 0.1)], [X, H + 0.62, 0], 0.055), 'wood.light'); } b.add(beam([-W / 2 - 0.08, H + 0.64, 0], [W / 2 + 0.05, H + 0.64, 0], 0.055), 'wood.light'); for (let r = 0; r < 5; r++) for (let i = 0; i < 8 - r; i++) b.add(box(0.13, 0.02, 0.16), 'shingle', { at: [-W / 2 + 0.02 + i * 0.128 + (r % 2) * 0.05, H + 0.10 + r * 0.108, D / 2 + 0.05 - r * 0.125], rot: [0.75, 0, 0] });
      b.add(box(0.24, 0.3, 0.02), 'glow', { at: [-0.42, 0.46, D / 2 + 0.035] }); for (const [w, h, X, Y] of [[0.32, 0.035, -0.42, 0.62], [0.32, 0.035, -0.42, 0.3], [0.03, 0.32, -0.55, 0.46], [0.03, 0.32, -0.29, 0.46], [0.02, 0.3, -0.42, 0.46]]) b.add(box(w, h, 0.05), 'wood.paint.new', { at: [X, Y, D / 2 + 0.045] }); b.add(box(0.28, 0.52, 0.03), 'wood.paint', { at: [0.16, 0.34, D / 2 + 0.035], color: '#3d6b62' });
    });
    b.add(cyl(0.05, 0.03, 0.5, 6), 'bark', { at: [1.15, 0.55, 0.3] }); b.add(ball(0.3, 10), 'moss', { at: [1.15, 1.15, 0.3] }); b.add(ball(0.2, 8), 'moss', { at: [1.3, 0.98, 0.42] }); b.light([0, 1.1, 0.9], { color: '#ffb45a', intensity: 3, radius: 3, night: 1, priority: 0.2 });
  });
  // spare shingles and a pair of tweezers
  for (let i = 0; i < 11; i++) b.add(box(0.13, 0.02, 0.16), 'shingle', { at: [x + 2.6 + b.rng.range(-0.5, 0.6), 0.215, z - 0.6 + b.rng.range(-0.7, 0.7)], rot: b.rng.range(0, 6) }); void coil; void prism;
}
