/** The desk itself: walnut top with everything that has been spilled on it, the drawers, and the room behind — window, rain, moon, shelf, cat. */
import * as THREE from 'three';
import { Batch, ball, box, cyl, lathe, mat, tube, type V3 } from '@/kit';
import { PAINTED_SKY_GLSL, PAINTED_SKY_UNIFORMS } from '@/render/painted';
import { LAYER, U } from '@/render/shared';
import type { ArtContext } from '../types';
import { BOUNDS, PROPS } from './land';
import { SANS, canvas, paperMat, put, skin, texture } from './print';
import { cap, clay, ell, smax, smin } from './sculpt';

/** how far down the floor is: a desk is 75 cm high */
export const FLOOR = -46.5;

/** six boards in three honey browns, the grain drawn with a brush: long lines that open like flames, and never where the eye wants rest */
function boards(): THREE.MeshStandardMaterial {
  const c = PROPS.saucer; return skin(new THREE.MeshStandardMaterial({ roughness: 0.62 }), { key: 'wsBoards', fragPars: `float wsH(float n){ return fract(sin(n * 91.345) * 47453.5453); }
      float wsRing(vec2 p, vec2 c, float r, float w, float from, float to){ vec2 d = p - c; float k = abs(length(d) - r), a = fract(atan(d.y, d.x) / 6.28318), e = fwidth(k); return (1.0 - smoothstep(w - e, w + e, k)) * step(from, a) * step(a, to); }`,
    fragColor: /* glsl */`vec3 P = vWPos; float bw = 8.75, bz = (P.z + 26.25) / bw, id = floor(bz), fz = fract(bz), jd = (0.5 - abs(fz - 0.5)) * bw, side = P.y < -0.25 ? 1.0 : 0.0; float t = wsH(id + 4.0);
      vec3 col = t < 0.34 ? vec3(0.450, 0.205, 0.088) : t < 0.67 ? vec3(0.510, 0.245, 0.108) : vec3(0.400, 0.178, 0.082);
      float n = texture2D(tNoise, vec2(P.x * 0.0052 + id * 0.37, (P.z + P.y) * 0.030 + id * 0.21)).r * 9.0, w = fwidth(n), k = abs(fract(n) - 0.5), on = smoothstep(0.42, 0.50, texture2D(tNoise, vec2(P.x * 0.011 + 0.4, P.z * 0.05 + id * 0.3)).r);
      float ln = (1.0 - smoothstep(0.055 * on, 0.055 * on + w * 1.4, k)) * on * smoothstep(0.7, 0.2, w); col = mix(col, vec3(0.235, 0.088, 0.055), ln * 0.55); float tone = smoothstep(0.5 - w, 0.5 + w, fract(n * 0.5)); col *= 1.0 + 0.05 * (tone * 2.0 - 1.0);
      vec2 X = P.xz; float up = 1.0 - side; vec2 c0 = vec2(${(c.x - 7.4).toFixed(2)}, ${(c.z + 2.6).toFixed(2)}); float cof = max(wsRing(X, c0, 2.3, 0.13, 0.08, 0.93), wsRing(X, vec2(-24.6, 11.9), 2.0, 0.12, 0.2, 1.0)); col = mix(col, vec3(0.205, 0.075, 0.045), cof * 0.7 * up);
      col = mix(col, vec3(0.155, 0.058, 0.045), 1.0 - smoothstep(0.045, 0.045 + fwidth(P.z) * 1.4, jd)); diffuseColor.rgb = col;` });
}

function top(): THREE.BufferGeometry {
  const B = BOUNDS as { hx: number; hz: number; r: number }; const out: [number, number, number, number][] = []; const n = 10; for (const [sx, sz, a0] of [[1, 1, 0], [1, -1, Math.PI / 2], [-1, -1, Math.PI], [-1, 1, Math.PI * 1.5]]) for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); out.push([sx * (B.hx - B.r) + Math.sin(a) * B.r * 1, sz * (B.hz - B.r) + Math.cos(a) * B.r, Math.sin(a), Math.cos(a)]); }
  const pr: [number, number, number, number][] = [[-0.6, 0, 0, 1]]; const arc = (cx: number, cy: number, r: number, a0: number, a1: number, k: number): void => { for (let i = 0; i <= k; i++) { const a = a0 + ((a1 - a0) * i) / k; pr.push([cx + Math.sin(a) * r, cy + Math.cos(a) * r, Math.sin(a), Math.cos(a)]); } }; arc(0.05, -0.62, 0.62, 0, Math.PI * 0.5, 8); arc(0.35, -1.28, 0.32, Math.PI * 0.5, Math.PI, 6); pr.push([-1.2, -1.6, 0, -1]);
  const P: number[] = [], N: number[] = [], I: number[] = []; const C = out.length, R = pr.length; for (const [x, z, nx, nz] of out) for (const [o, y, a, b] of pr) { P.push(x + nx * o, y, z + nz * o); N.push(nx * a, b, nz * a); } for (let i = 0; i < C; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = ((i + 1) % C) * R + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const c0 = P.length / 3; P.push(0, 0, 0); N.push(0, 1, 0); for (let i = 0; i < C; i++) I.push(c0, i * R, ((i + 1) % C) * R); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return g;
}

/** drawers with the kind of labels one writes at the end of a long day */
function carcass(b: Batch, g: THREE.Group): void {
  const W = 'wood.walnut'; b.add(box(56, 10.6, 0.8, { skip: ['-z'] }), W, { at: [0, -6.9, 24.2] }); for (const s of [-1, 1]) b.add(box(0.8, 10.6, 47), W, { at: [s * 27.8, -6.9, 0.6] }); b.add(box(56, 10.6, 0.8), W, { at: [0, -6.9, -22.6] });
  const L = ['ØYNE, GLASS', 'SNØ, ASSORTERT', 'TRÆR, RESERVE'], [cv, c] = canvas(512, 384, '#efe4c8'); L.forEach((s, i) => { c.save(); c.translate(0, i * 128); c.strokeStyle = '#4a3a2a'; c.lineWidth = 3; c.strokeRect(12, 12, 488, 104); put(c, s, 256, 78, { size: 44, align: 'center', weight: 600, fit: 450, color: '#2d231b' }); put(c, `N° ${i + 1}`, 256, 104, { size: 18, align: 'center', font: SANS, color: '#7e2a1e' }); c.restore(); });
  const m = paperMat(texture(cv)); const open = [0, 0.0, 6.4];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 18.4, z = 24.9 + open[i]; b.at([x, -6.7, z], 0, () => {
      b.add(box(17.4, 8.4, 0.9, { bevel: 0.16 }), W, { color: '#6a4630', top: 'none' }); b.add(box(15.6, 6.6, 0.14, { bevel: 0.12 }), W, { at: [0, 0, 0.44], color: '#5a3a27' });
      b.at([0, 1.35, 0.52], 0, () => { b.add(box(5.0, 1.9, 0.12, { bevel: 0.05 }), 'brass'); for (const e of [-2.25, 2.25]) b.add(ball(0.11, 8), 'brass.polished', { at: [e, 0, 0.07] }); });
      b.at([0, -1.4, 0.5], 0, () => { b.add(lathe([[0, 0], [2.1, 0], [2.2, 0.12], [2.05, 0.5], [1.5, 0.95], [0, 1.15]], 26, { arc: Math.PI, start: -Math.PI / 2 }), 'brass', { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.55] }); });
      if (open[i]) { for (const s of [-1, 1]) b.add(box(0.5, 7.0, 12), 'wood', { at: [s * 8.0, -0.4, -6.3] }); b.add(box(15.6, 0.4, 12), 'wood', { at: [0, -3.8, -6.3] }); for (let k = 0; k < 30; k++) { const X = -6.9 + (k % 10) * 1.52 + b.rng.range(-0.2, 0.2), Z = -1.6 - Math.floor(k / 10) * 1.7 + b.rng.range(-0.2, 0.2), h = b.rng.range(3.2, 5.4); b.at([X, -3.6, Z], b.rng.range(0, 6), () => { b.add(cyl(0.16, 0.1, h * 0.4, 7), 'bark'); for (let t = 0; t < 4; t++) b.add(lathe([[0.02, 0], [0.95 - t * 0.2, 0], [0, 1.5 - t * 0.12]], 11, { shape: (a) => 1 + 0.12 * Math.sin(a * 7 + t) }), 'felt', { at: [0, h * (0.22 + t * 0.19), 0], color: k % 7 === 3 ? '#e9ecf0' : '#3f5f3c', jitter: 0.2 }); }); } }
    });
    const q = new THREE.PlaneGeometry(4.2, 1.35); const uv = q.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < 4; k++) uv.setY(k, (2 - i + uv.getY(k)) / 3); const l = new THREE.Mesh(q, m); l.position.set(x, -5.35, z + 0.6); g.add(l);
  }
  // legs, down into the dark
  const lg = new THREE.Group(); lg.userData.noFit = true; const wm = mat('wood.walnut'); for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const l = new THREE.Mesh(lathe([[0, FLOOR + 12], [1.0, FLOOR + 12], [1.25, FLOOR + 15], [0.95, FLOOR + 17], [1.9, -14], [2.1, -12.6], [2.1, -10], [0, -10]], 20).toBuffer(), wm); l.position.set(sx * 26.2, 0, sz > 0 ? 22.6 : -21); lg.add(l); } lg.traverse((o) => { o.userData.noFit = true; }); g.add(lg);
}

/** What the window shows: the painted sky of the hour, three rows of roofs, a moon, and light that slides down the glass. */
function pane(): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({ name: 'ws-window', uniforms: { ...PAINTED_SKY_UNIFORMS, uNight: U.uNight, uLow: U.uSkyLow, uMid: U.uSkyMid, uCamPos: U.uCamPos, uMoon: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`varying vec3 vW; uniform vec3 uLow, uMid, uCamPos; uniform float uMoon, uNight; ${PAINTED_SKY_GLSL}
      float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
      float roofs(float x, float s, float o){ float i = floor(x * s), f = fract(x * s), h = h1(i + o), g = 0.5 - abs(f - 0.5); return 0.35 * h + (h1(i + o + 5.0) > 0.45 ? g * 0.7 : 0.12) + (step(0.62, f) * step(f, 0.74)) * step(0.5, h) * 0.32; }
      void main(){ vec3 d = normalize(vW - uCamPos); vec2 v = vec2((vW.x + 22.0) / 48.0, (vW.y - 3.0) / 48.0) + 0.10 * vec2(d.x, d.y) / max(-d.z, 0.3); vec3 c = paintedSky(normalize(vec3(v.x * 0.9, 0.02 + v.y * 0.62, -1.0)));
        vec2 mo = v - vec2(0.22, 0.60); float r = length(mo), w = fwidth(r); c += uMoon * vec3(0.95, 0.92, 0.72) * (1.6 * (1.0 - smoothstep(0.062 - w, 0.062 + w, r)) + 0.10 * (1.0 - smoothstep(0.105 - w, 0.105 + w, r)));
        for (int k = 0; k < 3; k++) { float s = 7.0 - float(k) * 1.6, top_ = 0.24 - 0.07 * float(k) + 0.10 * roofs(v.x + float(k) * 0.37, s, float(k) * 17.0), w2 = fwidth(v.y); vec3 day = mix(vec3(0.42, 0.50, 0.72), vec3(0.62, 0.26, 0.22), float(k) * 0.5), roof = mix(mix(uLow, day, 0.45 + 0.25 * float(k)), mix(uMid * 0.55, vec3(0.03, 0.035, 0.09), 0.35 + 0.3 * float(k)), smoothstep(0.1, 0.8, uNight)); c = mix(c, roof, 1.0 - smoothstep(top_ - w2, top_ + w2, v.y));
          vec2 q = vec2(v.x * 34.0 + float(k) * 3.0, v.y * 26.0), i = floor(q), f = abs(fract(q) - 0.5); float on = step(0.66, h1(i.x * 3.1 + i.y * 17.7 + float(k) * 5.0)) * step(v.y, top_ - 0.05); c = mix(c, vec3(1.5, 0.86, 0.34), on * step(f.x, 0.22) * step(f.y, 0.28) * smoothstep(0.3, 0.7, uNight)); }
        float g = vW.x * 0.8 + vW.y, s1 = fract((g + 6.0) / 26.0), w3 = fwidth(g) / 26.0; float gl = smoothstep(0.30 - w3, 0.30 + w3, s1) * (1.0 - smoothstep(0.46 - w3, 0.46 + w3, s1)) + smoothstep(0.50 - w3, 0.50 + w3, s1) * (1.0 - smoothstep(0.53 - w3, 0.53 + w3, s1)); c += gl * (uMid * 0.10 + 0.015);
        gl_FragColor = vec4(c, 1.0); }` }); m.userData.ink = 0; return m;
}

export interface Room { update(dt: number, t: number, day: number, night: number): void }
/** Wall, window and sill, a shelf with a cabinet on it, and someone asleep in the window. All of it out of focus, none of it in the way: front faces only. */
export function room(ctx: ArtContext, g: THREE.Group): Room {
  const r = new THREE.Group(); r.name = 'room'; const Z = -33.5, X0 = -46, X1 = 2, Y0 = 3.2, Y1 = 50; const b = new Batch({ seed: 'room', ground: null, castShadow: false, ao: 0.7 });
  const wall = skin(new THREE.MeshStandardMaterial({ color: '#5f9488', roughness: 0.95 }), { key: 'wsWall', fragColor: /* glsl */`vec2 w = vWPos.xy, k = vec2(w.x / 9.0, w.y / 12.0); k.x += 0.5 * mod(floor(k.y), 2.0); vec2 f = (fract(k) - 0.5) * vec2(9.0, 12.0); float a = atan(f.y, f.x), l = length(f), e = l - 2.3 * abs(cos(a * 2.0)) - 0.35, aa = fwidth(l); diffuseColor.rgb *= 1.0 + 0.20 * (1.0 - smoothstep(-aa, aa, e)); if (w.y < 0.6) diffuseColor.rgb = vec3(0.62, 0.52, 0.38); ` }); wall.userData.ink = 0;
  const quad = (x0: number, x1: number, y0: number, y1: number, z: number, m: THREE.Material): THREE.Mesh => { const q = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); return q; };
  const S = 130; r.add(quad(-S, X0 - 1, FLOOR, 95, Z, wall), quad(X1 + 1, S, FLOOR, 95, Z, wall), quad(X0 - 1, X1 + 1, FLOOR, Y0 - 1, Z, wall), quad(X0 - 1, X1 + 1, Y1 + 1, 95, Z, wall));
  const pm = pane(), P = 'wood.paint.new', w = '#fff4de', cx = (X0 + X1) / 2, W = X1 - X0; r.add(quad(X0, X1, Y0, Y1, Z - 2.6, pm));
  // casing, two sashes of six, the sill that carries the cat
  for (const [x, y, sx, sy, sz, z] of [[X0 - 1.6, 26, 3.4, 52, 1.6, 0.2], [X1 + 1.6, 26, 3.4, 52, 1.6, 0.2], [cx, Y1 + 1.6, W + 8, 3.6, 2.0, 0.4], [cx, 26, 2.6, 48, 2.4, -1.2], [X0 + 0.7, 26, 1.6, 48, 2, -1.6], [X1 - 0.7, 26, 1.6, 48, 2, -1.6]]) b.add(box(sx, sy, sz, { bevel: 0.25 }), P, { at: [x, y, Z + z], color: w });
  for (const s of [-1, 1]) for (const y of [18.4, 33.8]) b.add(box(W / 2 - 2, 0.9, 1.1, { bevel: 0.2 }), P, { at: [cx + (s * W) / 4, y, Z - 1.7], color: w }); for (const s of [-1, 1]) b.add(box(0.8, 46, 1.0, { bevel: 0.2 }), P, { at: [cx + (s * W) / 4, 26, Z - 1.7], color: w });
  b.add(box(W + 12, 1.5, 11.5, { bevel: 0.3 }), P, { at: [cx, 1.9, Z + 2.6], color: w }); b.add(box(W + 9, 2.4, 1.0, { bevel: 0.2 }), P, { at: [cx, 0.2, Z + 0.5], color: w }); b.add(box(0.9, 4.2, 1.1, { bevel: 0.25 }), 'brass', { at: [cx + 0.2, 24, Z + 0.5] }); b.add(tube([[cx, 23, Z + 1.0], [cx + 0.4, 21.5, Z + 2.0], [cx + 3.6, 20.9, Z + 2.2]], 0.42, { around: 10 }), 'brass');
  // the shelf, and on it a very small cabinet with twelve very small lights
  const sx = 23, sy = 4.6; b.add(box(35, 1.1, 8.5, { bevel: 0.2 }), 'wood.walnut', { at: [sx, sy, Z + 4.4] }); for (const x of [-13, 13]) b.add(box(0.9, 6, 6, { bevel: 0.2 }), 'wood.walnut', { at: [sx + x, sy - 3.4, Z + 3.2] });
  cabinet(b, [11.6, sy + 0.55, Z + 4.8], 0.84); const cols = ['#5b2f28', '#33473f', '#8a6a35', '#2c3a55', '#6b2f33', '#b9a98a', '#3b4a3a', '#7a4a2a']; let bx = 18.6; for (let k = 0; k < 14; k++) { const t = b.rng.range(1.0, 2.1), h = b.rng.range(7, 11.5); b.add(box(t, h, 6.4, { bevel: 0.12 }), 'linen', { at: [bx + t / 2, sy + 0.55 + h / 2, Z + 3.9], color: cols[(k * 5) % 8], rot: [0, 0, k === 8 ? -0.2 : 0] }); bx += t + (k === 8 ? 1.4 : 0.08); }
  theCat(b, [-21.0, 2.6, Z + 3.2]); const built = b.build(); r.add(built.group);
  r.traverse((o) => { o.userData.noFit = true; o.castShadow = false; }); g.add(r); built.install(ctx.engine);
  return { update(dt, t, day, night) { built.update(dt, t, night); pm.uniforms.uMoon.value = Math.max(0, night * 1.6 - 0.6); void day; } };
}

/** twelve windows, twelve weathers */
function cabinet(b: Batch, at: V3, k: number): void {
  const C = ['#ffd08a', '#ffe08a', '#ffb060', '#7dffc8', '#ffb7d0', '#7fe6c8', '#ffc074', '#ff9a50', '#ff6a30', '#58c8ff', '#ffd8c0', '#ffc27a']; const W = 11, H = 11.4, D = 3.8;
  b.within(new THREE.Matrix4().makeRotationY(0.12).scale(new THREE.Vector3(k, k, k)).setPosition(...at), () => {
    b.add(box(W + 1.2, 0.7, D + 0.9, { bevel: 0.15 }), 'wood.walnut', { at: [0, 0.35, 0] }); b.add(box(W + 1.2, 0.7, D + 0.9, { bevel: 0.15 }), 'wood.walnut', { at: [0, H + 1.0, 0] }); b.add(lathe([[0, 0], [3.6, 0], [3.0, 0.7], [0, 1.5]], 4), 'wood.walnut', { at: [0, H + 1.3, 0], rot: Math.PI / 4, scale: [1.7, 1, 0.7] }); b.add(box(W, H, 0.3), 'wood.dark', { at: [0, H / 2 + 0.7, -D / 2] });
    for (const x of [-W / 2, W / 2]) b.add(box(0.5, H, D), 'wood.walnut', { at: [x, H / 2 + 0.7, 0] }); for (let j = 1; j < 3; j++) b.add(box(W, 0.22, D), 'brass', { at: [0, 0.7 + (H * j) / 3, 0] });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 2.6, y = 0.9 + ((2 - j) * H) / 3, c = C[j * 4 + i]; b.add(box(2.1, 0.35, 2.2, { bevel: 0.06 }), 'wood.walnut', { at: [x, y + 0.1, 0.2] }); b.add(lathe([[0, 0], [0.7, 0], [0.5, 0.5 + 0.3 * ((i * 7 + j) % 3)], [0.14, 1.5 + 0.35 * ((i + j) % 3)], [0, 1.7]], 9), 'matte', { at: [x + (((i * 5 + j) % 3) - 1) * 0.3, y + 0.25, 0], color: ['#4a6a4a', '#6a5a48', '#54606e'][(i + j) % 3] }); b.add(ball(0.24, 8), 'glow.always', { at: [x + 0.35, y + 0.95, 0.75], color: c }); b.add(box(2.3, 2.7, 0.05), 'glow.paper', { at: [x, y + 1.6, -1.6], color: c }); }
    b.light([0, H * 0.55, D * 0.9], { color: '#ffc98a', intensity: 26, radius: 13, night: 0.6, flicker: 0.02, priority: 0.25 });
  });
}

/** Curled up in the window since page one. Thirty centimetres of indifference. */
function theCat(b: Batch, at: V3): void {
  const f = (x: number, y: number, z: number): number => {
    let d = ell(x, y, z, [-1.6, 4.5, -0.6], [8.4, 4.7, 4.3]); d = smin(d, ell(x, y, z, [-7.2, 4.2, 0.2], [4.9, 4.5, 4.7]), 2.2); d = smin(d, ell(x, y, z, [4.6, 3.9, 0.4], [4.0, 3.7, 3.9]), 1.8); // ribs, haunch, shoulders
    let h = ell(x, y, z, [8.0, 4.4, 2.6], [3.15, 2.7, 2.9]); for (const s of [-1, 1]) h = smin(h, ell(x, y, z, [8.2 + s * 1.15, 3.55, 4.6], [1.45, 1.15, 1.2]), 0.7); h = smin(h, ell(x, y, z, [8.2, 3.0, 4.7], [1.0, 0.7, 0.9]), 0.4); // skull, cheeks, chin
    for (const s of [-1, 1]) { const ax = 8.0 + s * 1.75, bx = 8.0 + s * 2.35; let e = cap(x, y, z, [ax, 5.9, 2.2], [bx, 8.0, 1.9], 1.15, 0.10); e = smax(e, -cap(x, y, z, [ax, 6.0, 3.2], [bx, 8.0, 2.55], 0.95, 0.05), 0.15); h = smin(h, e, 0.4); }
    d = smin(d, h, 0.9); d = smin(d, cap(x, y, z, [4.6, 1.15, 3.6], [9.4, 1.0, 5.4], 1.2, 1.05), 0.35); d = smin(d, cap(x, y, z, [12.2, 1.1, 1.2], [10.4, 1.0, 5.0], 1.15, 1.0), 0.35); // chin on folded paws
    let px = -11.6, py = 1.5, pz = 0.6; for (let i = 1; i <= 9; i++) { const a = 3.0 - i * 0.262, nx = -3.2 + Math.cos(a) * 9.2, nz = 0.4 + Math.sin(a) * 5.9, r = 1.32 - i * 0.055; d = smin(d, cap(x, y, z, [px, py, pz], [nx, r, nz], r + 0.055, r), 0.3); px = nx; py = r; pz = nz; } return Math.max(d, -y);
  };
  const g = clay(f, [-13, -0.4, -6], [14, 10, 8], 0.36).paint((x, y, z) => {
    if (z > 4.7 && y < 3.7 && x > 6.6 && x < 9.8 && y > 2.2) return [3.0, 2.8, 2.5]; if (y < 2.0 && x > 7.8 && z > 3.4) return [2.9, 2.7, 2.4]; // white muzzle and socks
    const head = Math.max(0, 1 - Math.hypot(x - 8, y - 5.4, z - 3) / 3.2), st = head > 0.05 ? Math.cos((x - 8) * 3.4) - 0.25 : Math.sin(x * 1.5 + 1.7 * Math.sin(y * 0.8 + x * 0.31) + y * 0.25), k = Math.max(0, Math.min(1, (st - 0.1) * 1.8)) * Math.min(1, Math.max(0, (y - 1.4) * 0.7)); const eye = Math.min(Math.hypot(x - 9.4, (y - 4.8) * 1.3, z - 5.0), Math.hypot(x - 6.7, (y - 4.8) * 1.3, z - 5.0)); if (eye < 1.0) return [2.6, 2.4, 2.05]; const lift = 1 + 0.45 * head; return [(1.3 - 0.95 * k) * lift, (1.2 - 0.9 * k) * lift, (1.08 - 0.82 * k) * lift]; });
  b.node('cat', at, 0, (q) => { q.add(g, 'felt', { color: '#7d6d5c', jitter: 0 }); q.add(ball(0.30, 10).scale(1.2, 0.8, 0.8), 'felt', { at: [8.2, 4.35, 5.78], color: '#c07a70' });
    for (const s of [-1, 1]) q.add(tube([[8.15 + s * 0.75, 4.75, 5.38], [8.1 + s * 1.2, 4.50, 5.36], [8.0 + s * 1.7, 4.62, 5.02], [8.0 + s * 2.0, 4.86, 4.66]], 0.11, { seg: 6 }), 'coal', { color: '#1c1815' }); // two contented lines
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.add(tube([[8.2 + s * 1.5, 3.7 - i * 0.18, 5.4], [8.2 + s * 3.4, 3.9 - i * 0.35, 5.9], [8.2 + s * 5.0, 3.5 - i * 0.6, 5.7]], (t) => 0.045 * (1.15 - t), { seg: 5 }), 'bone', { color: '#f2ece0' }); }, (o, t) => { o.scale.y = 1.012 + 0.014 * Math.sin(t * 1.15); });
  // once in a while, at night, it turns out not to be asleep
  for (const s of [-1, 1]) b.node('eye' + s, [at[0] + 8.05 + s * 1.38, at[1] + 4.82, at[2] + 4.98], 0, (q) => q.add(ball(0.44, 12), 'glow.always', { color: '#d8f04a' }), (o, t, _dt, night) => { const w = night > 0.8 ? Math.max(0, Math.min(1, (Math.sin(t * 0.21) - 0.55) * 6)) * (Math.sin(t * 3.1 + Math.sin(t)) > 0.985 ? 0 : 1) : 0; o.scale.set(1.25, 0.02 + 0.6 * w, 0.6); o.visible = w > 0.02; });
}

export function desk(g: THREE.Group, b: Batch): void {
  const t = new THREE.Mesh(top(), boards()); t.receiveShadow = t.castShadow = true; t.name = 'desk-top'; g.add(t); const c = new Batch({ seed: 'carcass', ground: null, ao: 0.6 }); carcass(c, g); g.add(c.build().group);
}
