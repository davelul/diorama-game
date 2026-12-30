/** The room, as far as one can see it: the gable wall with its round window, beams where the floor stops, the light that comes in, and the dust that has been waiting for it. */
import * as THREE from 'three';
import { Batch, ball, box, extrude, lathe, log, ring, sheet, tube, type V2, type V3 } from '@/kit';
import { LAYER, U } from '@/render/shared';
import { noise2 } from '@/core/math';
import { MOUSE } from './land';
import { BOARD, JOIST, type Floor } from './floor';
import { WINDOW } from './light';
import type { Prints } from './prints';

const T = 6.2832, BIG = { tex: 3.2 };
/** the gable wall: planks, a skirting as high as a house, and a door for mice */
export function gable(b: Batch, pr: Prints): void {
  const R = b.rng, z = -60.4, W = 78; for (let k = 0; k < 34; k++) { const w = (W * 2) / 34, x = -W + (k + 0.5) * w, H = 78 - Math.abs(x) * 0.82; b.add(box(w - 0.14, H, 0.8, { grain: 'y', bevel: 0.10 }), 'wood.old', { at: [x, H / 2 - 1, z - 0.5 - 0.12 * R.next()], color: ['#87707a', '#7c6874', '#907880'][R.int(0, 2)], jitter: 0.08, ...BIG }); }
  // skirting, with the hole
  const hole: V2[] = []; for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI; hole.push([Math.cos(a) * 1.55, 1.6 + Math.sin(a) * 1.7]); } const S = '#d8cbc4'; for (const [x0, x1] of [[-W, MOUSE.x - 6], [MOUSE.x + 6, W]]) { b.add(box(x1 - x0, 5.2, 0.8, { grain: 'x', bevel: 0.12 }), 'wood.paint', { at: [(x0 + x1) / 2, 2.6, z + 0.4], color: S, ...BIG }); }
  b.add(extrude([[-6, 0], [-1.55, 0], ...[...hole].reverse(), [1.55, 0], [6, 0], [6, 5.2], [-6, 5.2]] as V2[], 0.8, { bevel: 0.08 }), 'wood.paint', { at: [MOUSE.x, 0, z + 0.4], color: S, ...BIG });
  b.add(box(W * 2, 0.5, 1.1, { grain: 'x', bevel: 0.14 }), 'wood.paint', { at: [0, 5.35, z + 0.5], color: '#efe2d6', ...BIG }); b.add(box(W * 2, 0.7, 1.0, { grain: 'x', bevel: 0.2 }), 'wood.paint', { at: [0, 0.3, z + 0.95], color: '#c4b4b0', ...BIG }); b.add(box(3.9, 1.0, 1.4, { bevel: 0.05 }), 'wood.dark', { at: [MOUSE.x, 0.1, z + 0.7], color: '#8a6450' });
  // behind the door it is evening, and somebody is in
  b.add(sheet(8, 1, (u, v) => [MOUSE.x + (u - 0.5) * 3.2, 0.02 + v * 3.4, z + 0.12]), 'glow', { color: '#ffb866' }); b.at([MOUSE.x, 0, z + 0.9], () => { b.add(box(0.7, 1.1, 0.12, { bevel: 0.04 }), 'wood.varnish', { at: [-0.75, 0.55, -0.3], color: '#8a5a3c' }); b.add(ball(0.42, 10), 'enamel', { at: [0.8, 0.42, -0.25], color: '#d8604a' }); for (const s of [-1, 1]) b.add(sheet(6, 8, (u, v) => { const q = 1.5 * (1 - 0.75 * v * (1 - v) * 1.6 * u); return [s * (1.5 - u * 1.1 * (1 - v * 0.65)) * (q / 1.5), 3.0 - v * 2.6, -0.18 + 0.06 * Math.sin(u * 16)]; }, { sway: (_u, v) => [0.01, 0, 0.01, v] }), 'canvas', { color: '#c8564a' }); });
  b.light([MOUSE.x, 1.6, z + 2.6], { color: '#ffa850', intensity: 20, radius: 11, night: 0.8, priority: 2.2 });
  // marks on the plank by the door: 3, 4, 5, 6 years
  void pr;
  // the window: a ring of wood, a cross, and the whole night in it
  b.at([WINDOW.x, WINDOW.y, z + 0.4], [Math.PI / 2, 0, 0], () => { b.add(ring(WINDOW.r + 0.7, 0.9, 40, 8), 'wood.paint', { color: '#e8dccc', ...BIG }); }); b.add(box(0.8, WINDOW.r * 2 + 0.6, 0.6, { bevel: 0.08 }), 'wood.paint', { at: [WINDOW.x, WINDOW.y, z + 0.4], color: '#e8dccc' }); b.add(box(WINDOW.r * 2 + 0.6, 0.8, 0.6, { bevel: 0.08 }), 'wood.paint', { at: [WINDOW.x, WINDOW.y, z + 0.4], color: '#e8dccc' }); b.at([WINDOW.x, WINDOW.y, z + 0.4], [Math.PI / 2, 0, 0], () => { b.add(ring(WINDOW.r * 0.52, 0.32, 32, 6), 'wood.paint', { color: '#e8dccc' }); });
  // the roof line covers where the planks were cut; two rafters meet under it
  for (const s of [-1, 1]) b.add(tube([[s * 82, 10.4, z + 0.3], [0, 78.6, z + 0.3]], 2.9, { around: 4 }), 'wood.old', { color: '#5f4c58', ...BIG });
  for (const s of [-1, 1]) for (const zz of [z + 1.4]) b.add(tube([[s * 80, -6, zz], [s * 2, 62, zz]], 1.7, { around: 4 }), 'wood.old', { color: '#7a5f60', ...BIG }); b.add(box(100, 3.2, 3, { grain: 'x', bevel: 0.2 }), 'wood.old', { at: [0, 47, z + 1.4], color: '#7a5f60', ...BIG });
}
/** where the boards end: beams going out into the dark, and what has gathered between them */
export function under(b: Batch): void {
  const dim = (d: number): V3 => { const k = Math.max(0.035, 1 - d / 21) ** 1.5; return [k, k * 0.96, k * (1 + 0.4 * (1 - k))]; }, over = (x: number, z: number): number => Math.max(Math.abs(x) - 57, z - 58, 0), X = BOARD * 7.5;
  for (let k = -4; k < 7; k++) { const z = (k + 0.41) * JOIST; for (const s of z > 58 ? [0] : [-1, 1]) { const L = s ? 34 : 190, n = s ? 8 : 24, x0 = s ? s * X - (s < 0 ? L : 0) : -L / 2; for (let i = 0; i < n; i++) { const w = L / n, x = x0 + (i + 0.5) * w; b.add(box(w, 3.4, 2.7, { grain: 'x', bevel: 0.0 }).paint((px) => dim(over(x + px, z))), 'wood.old', { at: [x, -2.75, z], color: '#a89484', jitter: 0, ...BIG }); } } }
  const bump = (x: number, z: number): number => -5.2 + 1.5 * noise2(x * 0.10 + 4, z * 0.10) + 0.7 * noise2(x * 0.33, z * 0.33 + 7), field = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number): void => { b.add(sheet(nx, nz, (u, v) => { const x = x1 + (x0 - x1) * u, z = z0 + (z1 - z0) * v; return [x, bump(x, z), z]; }).paint((x, _y, z) => dim(over(x, z) * 0.9 + 2)), 'dirt', { color: '#b4a08a', jitter: 0, tex: 2 }); };
  field(X - 1, -62, 92, 92, 18, 60); field(-92, -62, -X + 1, 92, 18, 60); field(-X + 1, 56, X - 1, 92, 48, 14);
  // things that rolled under and were given up
  const c = (x: number, z: number, s: string, col: string, r: number): void => { b.add(ball(r, 16), s, { at: [x, bump(x, z) + r * 0.6, z], color: col }); }; c(61.5, 24, 'lacquer', '#5f98b0', 1.1); c(-60.6, -4, 'lacquer', '#b8604c', 0.9); c(22, 65.5, 'lacquer', '#7fa070', 1.0);
  for (const [x, z, a] of [[60.8, -12, 0.4], [-61.4, 27, 2.0], [-20, 66, 1.1]] as const) b.at([x, bump(x, z) + 0.3, z], [0.4, a, 0.2], () => { b.add(ring(0.72, 0.2, 18, 7), 'bone', { color: '#d8c8b0' }); b.add(lathe([[0, 0], [0.62, 0], [0.62, 0.1], [0, 0.1]], 18), 'bone', { color: '#c8b49c' }); }); b.at([60.4, bump(60.4, 40) + 0.5, 40], [0, 0.5, 0.35], () => { b.add(log(4.6, 0.32, 0.32, { around: 6, wob: 0 }), 'wood.paint', { color: '#d8a03c' }); b.add(lathe([[0, 0], [0.32, 0], [0, 0.9]], 6), 'wood', { at: [2.3, 0, 0], rot: [0, 0, -Math.PI / 2] }); });
  // round one lamp in the ceiling below there is a gap
  for (const [x, z, r] of [[-34, 67.4, 1.5], [63.8, 6.4, 1.2]] as const) { b.add(lathe([[r * 0.8, 0], [r, 0]], 28, { bevel: 0 }), 'glow', { at: [x, bump(x, z) + 0.7, z], color: '#ffb45c' }); b.add(ring(r * 1.05, 0.16, 28, 6), 'dirt', { at: [x, bump(x, z) + 0.62, z], color: '#8a6c54' }); b.light([x, bump(x, z) + 2.2, z], { color: '#ff9c48', intensity: 20, radius: 9, night: 0.6, priority: 0.8 }); }
}

const PANE = /* glsl */`float pane(vec2 q, float e){ float r = length(q), k = smoothstep(1.0 + e, 1.0 - e, r); k *= smoothstep(0.05 - e, 0.05 + e, abs(q.x))*smoothstep(0.05 - e, 0.05 + e, abs(q.y)); return k*(1.0 - smoothstep(0.045 + e, 0.045 - e, abs(r - 0.52))*0.95); }`;
/** Night in the window, the shaft of light under it, and the dust: three small meshes that share where the light lies. */
export class Shaft {
  readonly group = new THREE.Group(); private mats: THREE.ShaderMaterial[] = [];
  constructor(floor: Floor, low: boolean) {
    const from = { value: new THREE.Vector4(WINDOW.x, WINDOW.y, WINDOW.z, WINDOW.r) }, uni = { uFrom: from, uTo: { value: floor.moon.at }, uTint: { value: floor.moon.tint }, uTime: U.uTime, tN: U.tNoise }; const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    // shells, one inside the other
    const N = low ? 3 : 6, A = 40, P: number[] = [], I: number[] = []; for (let s = 0; s < N; s++) { const k = (s + 0.6) / N; for (let j = 0; j <= 6; j++) for (let i = 0; i <= A; i++) { P.push(k, (i / A) * T, j / 6); if (i < A && j < 6) { const o = (s * 7 + j) * (A + 1) + i; I.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const beam = new THREE.ShaderMaterial({ ...add, uniforms: { ...uni, uN: { value: N } }, vertexShader: /* glsl */`uniform vec4 uFrom, uTo; varying vec2 vQ; varying float vT, vF; void main(){ float k = position.x, a = position.y, t = position.z; vec2 q = k*vec2(cos(a), sin(a)); vQ = q; vT = t; vec3 w = vec3(uFrom.x + q.x*uFrom.w, uFrom.y - q.y*uFrom.w, uFrom.z), f = vec3(uTo.x + q.x*uTo.z, 0.35, uTo.y + q.y*uTo.w); vec3 p = mix(w, f, t); vec3 ax = normalize(vec3(uTo.x, 0.0, uTo.y) - uFrom.xyz), v = normalize(cameraPosition - p); vF = 1.0 - pow(abs(dot(ax, v)), 3.0); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`uniform vec3 uTint; uniform float uTime, uN; uniform sampler2D tN; varying vec2 vQ; varying float vT, vF; ${PANE} void main(){ float n = texture2D(tN, vec2(atan(vQ.x, vQ.y)*0.35 + 0.1, length(vQ)*0.4 + uTime*0.004)).r, d = texture2D(tN, vec2(vQ.x*0.3 + uTime*0.006, vT*0.5 - uTime*0.01)).g; float k = pane(vQ, 0.03 + 0.05*vT)*(0.35 + 1.0*smoothstep(0.35, 0.7, n))*(0.6 + 0.6*d)*mix(1.0, 0.35, smoothstep(0.55, 1.0, vT)); gl_FragColor = vec4(uTint*k*vF*0.17/uN*6.0*0.5, 1.0); }` });
    const bm = new THREE.Mesh(g, beam); bm.name = 'moonbeam'; bm.renderOrder = 9;
    // dust
    const M = low ? 140 : 420, Q: number[] = []; for (let i = 0; i < M; i++) Q.push(Math.sqrt((i * 0.6180339) % 1), (i * 2.399963) % T, (i * 0.754877) % 1); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
    const dust = new THREE.ShaderMaterial({ ...add, uniforms: { ...uni, uPx: { value: 1 } }, vertexShader: /* glsl */`uniform vec4 uFrom, uTo; uniform float uTime; varying float vK; ${PANE} void main(){ float s = position.z*61.0; float t = fract(position.z + uTime*0.0035*(0.6 + fract(s))); vec2 q = position.x*vec2(cos(position.y), sin(position.y)) + 0.05*vec2(sin(uTime*0.13 + s), cos(uTime*0.17 + s*1.7)); vec3 w = vec3(uFrom.x + q.x*uFrom.w, uFrom.y - q.y*uFrom.w, uFrom.z), f = vec3(uTo.x + q.x*uTo.z, 0.3, uTo.y + q.y*uTo.w); vec3 p = mix(w, f, t); vK = pane(q, 0.05)*smoothstep(0.0, 0.1, t)*smoothstep(1.0, 0.92, t)*(0.35 + 0.65*pow(0.5 + 0.5*sin(uTime*(0.4 + fract(s*3.1)) + s), 3.0)); vec4 v = viewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*v; gl_PointSize = clamp((0.10 + 0.12*fract(s*7.7))*projectionMatrix[1][1]*620.0/max(1.0, -v.z), 1.5, 14.0); }`,
      fragmentShader: /* glsl */`uniform vec3 uTint; varying float vK; void main(){ float r = length(gl_PointCoord - 0.5)*2.0; float k = smoothstep(1.0, 0.55, r)*vK; if (k < 0.01) discard; gl_FragColor = vec4((uTint*0.7 + 0.25*length(uTint))*k*1.3, 1.0); }` }); const pts = new THREE.Points(dg, dust); pts.name = 'dust'; pts.renderOrder = 10;
    for (const o of [bm, pts]) { o.layers.set(LAYER.FX); o.frustumCulled = false; o.userData = { noFit: true, noContact: true }; }
    // what one sees through it
    const sky = new THREE.ShaderMaterial({ uniforms: { uTint: uni.uTint, uTime: U.uTime, uNight: U.uNight }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: /* glsl */`uniform vec3 uTint; uniform float uTime, uNight; varying vec2 vP; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2)))*43758.5); } void main(){ vec2 p = vP; float up = p.y*0.5 + 0.5; vec3 c = mix(mix(vec3(1.6, 0.85, 0.5), vec3(0.75, 0.75, 1.15), up), mix(vec3(0.13, 0.20, 0.46), vec3(0.04, 0.07, 0.24), up), uNight); vec2 g = floor(p*13.0), f = fract(p*13.0) - 0.5; float s = step(0.78, h(g)); vec2 o = (vec2(h(g + 3.0), h(g + 7.0)) - 0.5)*0.7; c += s*uNight*smoothstep(0.13, 0.05, length(f - o))*vec3(1.2, 1.25, 1.5)*(0.7 + 0.3*sin(uTime*1.3 + h(g)*40.0)); vec2 m = p - vec2(0.28, 0.24); float r = length(m), w = fwidth(r); float moon = smoothstep(0.26 + w, 0.26 - w, r); c = mix(c, vec3(2.0, 2.05, 1.9)*(1.0 - 0.14*smoothstep(0.10, 0.08, length(m - vec2(0.07, 0.05))) - 0.12*smoothstep(0.07, 0.05, length(m + vec2(0.09, 0.04)))), moon*uNight); c += vec3(0.30, 0.38, 0.7)*exp(-r*3.2)*uNight; gl_FragColor = vec4(c, 1.0); }` });
    const cg = new THREE.CircleGeometry(1, 48), win = new THREE.Mesh(cg, sky); win.position.set(WINDOW.x, WINDOW.y, WINDOW.z - 0.65); win.scale.setScalar(WINDOW.r + 0.2); win.name = 'window'; win.userData = { noFit: true, noContact: true }; this.group.add(win, bm, pts); this.mats.push(beam, dust, sky);
  }
  dispose(): void { this.group.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); }); for (const m of this.mats) m.dispose(); }
}
/** No garden, no curtains, no desk: the attic ends in the dark, a little less of it towards the window. */
export function dark(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(310, 24, 16), new THREE.ShaderMaterial({ name: 'dark', side: THREE.BackSide, depthWrite: false, uniforms: { uNight: U.uNight }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform float uNight; varying vec3 vD; void main(){ vec3 d = normalize(vD); float k = smoothstep(0.3, 1.0, -d.z)*smoothstep(-0.5, 0.2, d.y); gl_FragColor = vec4(mix(mix(vec3(0.022, 0.010, 0.024), vec3(0.070, 0.032, 0.056), k), mix(vec3(0.003, 0.004, 0.022), vec3(0.008, 0.013, 0.060), k), uNight), 1.0); }` }));
  m.renderOrder = 1001; m.frustumCulled = false; m.name = 'dark'; m.userData = { noFit: true, noContact: true }; return m;
}
