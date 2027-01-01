/** Behind the forge: the ring the sky was once hung in, as wide as the island is deep, a quarter of it torn out and floating beside it; over it at night one constellation that has the shape of a cat; now and then a star falls. */
import * as THREE from 'three';
import { Batch, type V3 } from '@/kit';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { hoopPart } from './crown';
import { C } from './stuff';

const AT: V3 = [-2, 11, -46], RADIUS = 16;
const CAT: [number, number][] = [[-6.2, 0.2], [-5.6, 2.6], [-6.4, 4.6], [-6.0, 6.6], [-4.9, 5.5], [-3.9, 5.6], [-3.1, 6.8], [-2.7, 4.7], [-2.2, 3.1], [1.8, 3.6], [4.2, 3.0], [5.4, 4.6], [5.0, 6.6], [6.2, 7.8], [4.6, 0.2], [2.9, 1.3], [-2.0, 1.0], [-3.9, 0.1]];
const LINKS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [10, 14], [14, 15], [15, 16], [16, 17], [17, 8]];

const VERT = /* glsl */`attribute vec4 aQ; attribute vec3 aD; attribute float aT; uniform float uTime, uNight; varying vec3 vQ; varying float vA;
void main(){ vec3 p = position; vec4 w; float k = aQ.w; vA = 1.0; if (k < 0.5) { w = viewMatrix * vec4(p, 1.0); w.xy += aQ.xy * aQ.z; vA = (0.75 + 0.25 * sin(uTime * (1.1 + aT) + aT * 40.0)) * smoothstep(0.35, 0.8, uNight); }
  else if (k < 1.5) { vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(aD, 1.0); vec2 d = normalize(b.xy - a.xy); w = aQ.x > 0.0 ? b : a; w.xy += vec2(-d.y, d.x) * aQ.y * aQ.z - d * sign(aQ.x) * 0.55; vA = 0.38 * smoothstep(0.45, 0.9, uNight); }
  else { float c = fract(uTime / (30.0 + 8.0 * aT) + aT), t = c * (30.0 + 8.0 * aT) / 1.7; vec3 h = p + aD * t; vec4 a = viewMatrix * vec4(h, 1.0), b = viewMatrix * vec4(h - aD * 0.24 * min(1.0, t * 3.0), 1.0); vec2 d = normalize(a.xy - b.xy + 1e-4); w = aQ.x > 0.0 ? a : b; w.xy += vec2(-d.y, d.x) * aQ.y * aQ.z; vA = t < 1.0 ? sin(t * 3.14159) * (0.55 + 0.45 * uNight) : 0.0; if (t > 1.0) w = vec4(0.0, 0.0, 10.0, 1.0); }
  vQ = vec3(aQ.xy, k); gl_Position = projectionMatrix * w; }`;
const FRAG = /* glsl */`precision highp float; varying vec3 vQ; varying float vA; void main(){ vec2 q = vQ.xy; float a; vec3 c = vec3(1.0, 0.93, 0.72); if (vQ.z < 0.5) { float d = length(q), s = max(0.0, 1.0 - (abs(q.x) + abs(q.y)) * 0.9 - 2.6 * min(abs(q.x), abs(q.y))); a = smoothstep(0.02, 0.4, s) + 0.35 * pow(max(0.0, 1.0 - d), 3.0); } else if (vQ.z < 1.5) { a = smoothstep(1.0, 0.3, abs(q.y)); c = vec3(0.66, 0.76, 1.0); } else { a = smoothstep(1.0, 0.0, abs(q.y)) * pow(q.x * 0.5 + 0.5, 1.6) * 1.3; c = mix(vec3(0.66, 0.74, 1.0), vec3(1.0, 0.96, 0.8), q.x * 0.5 + 0.5); } a *= vA; if (a < 0.004) discard; gl_FragColor = vec4(c * a * 1.5, 0.0); }`;

export interface Sky { group: THREE.Group; update(t: number): void; dispose(): void }
export function sky(): Sky {
  const group = new THREE.Group(); group.name = 'sky'; group.userData.noFit = group.userData.noContact = true; const b = new Batch({ seed: 'ring', ground: null }); b.node('ring', AT, 0, (b) => { hoopPart(b, [0, 0, 0], [0, 0, 1], RADIUS, -0.2, Math.PI * 1.5, 1.5, 0.9, { step: 0.07, inner: C.slate }); hoopPart(b, [0, 0, 0], [0, 0, 1], RADIUS - 2.1, 0.5, Math.PI * 1.12, 0.5, 0.5, { step: 0.08, inner: C.white }); });
  b.node('piece', [0, 0, 0], 0, (b) => { hoopPart(b, [0, 0, 0], [0, 0, 1], RADIUS, -0.95, 0.72, 1.5, 0.9, { step: 0.07, inner: C.slate }); }); const built = b.build(); group.add(built.group); const ring = built.nodes.ring, piece = built.nodes.piece, holder = new THREE.Group(); group.traverse((o) => { o.castShadow = false; o.userData.noFit = o.userData.noContact = true; }); void holder;
  const P: number[] = [], Q: number[] = [], D: number[] = [], T: number[] = [], I: number[] = [], R = new Rng('cat'), put = (p: V3, d: V3, size: number, kind: number, t: number): void => { const k = T.length; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...p); D.push(...d); Q.push(x, y, size, kind); T.push(t); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const star = ([x, y]: [number, number]): V3 => [17 + x * 2.6, 24 + y * 2.6, -92]; CAT.forEach((c, i) => put(star(c), [0, 0, 0], [1.5, 1.05, 1.25][i % 3] * (i === 3 || i === 6 || i === 13 ? 1.35 : 1), 0, R.next())); for (const [a, c] of LINKS) put(star(CAT[a]), star(CAT[c]), 0.09, 1, 0);
  for (const [p, d, t] of [[[-70, 52, -110], [58, -24, 6], 0.1], [[20, 60, -130], [52, -30, 0], 0.43], [[84, 46, -100], [-50, -22, 4], 0.77]] as [V3, V3, number][]) put(p, d, 0.34, 2, t);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ name: 'far stars', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight } }), stars = new THREE.Mesh(g, mat); stars.name = 'far stars'; stars.frustumCulled = false; stars.layers.set(LAYER.FX); stars.userData.noFit = stars.userData.noContact = true; group.add(stars);
  return { group, update(t) { ring.position.set(AT[0], AT[1] + 0.5 * Math.sin(t * 0.21), AT[2]); ring.rotation.set(-0.30, 0.34, (t / 360) * Math.PI * 2 + 0.9, 'YXZ'); piece.position.set(AT[0] + 10.5, AT[1] + 7.5 + 0.9 * Math.sin(t * 0.17 + 1), AT[2] - 2); piece.rotation.set(0.25, -0.4, 1.2 + 0.05 * Math.sin(t * 0.13), 'YXZ'); }, dispose() { built.dispose(); g.dispose(); mat.dispose(); } };
}
