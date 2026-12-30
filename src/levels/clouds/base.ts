/** What it all stands on: a pane of sky let into the plinth, with pale clouds very far down and our own constellations drawn on it in gold; and the slim brass rods nobody is supposed to mention. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { Rng } from '@/core/rng';
import type { LevelDef } from '@/levels/types';
import { buildPlinth } from '@/kit/plinth';
import { Batch, lathe, type V2 } from '@/kit';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { PAINTED_SKY_UNIFORMS } from '@/render/painted';
import { ISLES, ISLETS, R, ground, shore } from './land';
import { CHART_Y } from './sea';
import { depthAt } from './isles';

/** Our own sky. No bears, no hunters: [name, stars [x, y, magnitude] in a unit square, lines] */
const FIGURES: { at: [number, number]; k: number; rot: number; s: [number, number, number][]; l: [number, number][] }[] = [
  // the Moth
  { at: [0.0, 0.905], k: 0.105, rot: 0, s: [[0, -0.1, 3], [0, 0.5, 2], [-0.9, 0.7, 2], [-1.15, 0.05, 1], [-0.6, -0.55, 2], [0.9, 0.7, 2], [1.15, 0.05, 1], [0.6, -0.55, 2], [-0.25, 0.95, 1], [0.25, 0.95, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 3], [1, 5], [5, 6], [6, 0], [0, 7], [7, 6], [1, 8], [1, 9]] },
  // the Thimble
  { at: [0.62, 0.66], k: 0.085, rot: -0.7, s: [[-0.7, -0.7, 2], [0.7, -0.7, 2], [0.45, 0.55, 1], [0, 0.9, 3], [-0.45, 0.55, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  // the Mouse
  { at: [-0.63, 0.65], k: 0.095, rot: 0.7, s: [[-1.0, -0.1, 2], [-0.6, 0.35, 1], [-0.45, 0.8, 2], [0.2, 0.5, 1], [0.75, 0.1, 3], [0.4, -0.4, 1], [-0.4, -0.4, 1], [1.25, 0.3, 1], [1.6, -0.2, 1]], l: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 0], [4, 7], [7, 8]] },
  // the Teapot nobody asked for
  { at: [0.905, 0.05], k: 0.095, rot: -1.57, s: [[-0.7, -0.6, 2], [0.6, -0.6, 2], [0.75, 0.4, 1], [-0.75, 0.4, 1], [0, 0.95, 3], [1.35, 0.55, 2], [-1.3, 0.1, 1]], l: [[0, 1], [1, 2], [2, 4], [4, 3], [3, 0], [1, 5], [5, 2], [3, 6], [6, 0]] },
  // the Umbrella
  { at: [-0.905, 0.05], k: 0.1, rot: 1.57, s: [[-1.1, 0.1, 1], [-0.5, 0.65, 2], [0.3, 0.75, 1], [1.0, 0.2, 2], [0, 0.15, 1], [-0.1, -0.8, 2], [0.25, -1.0, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6]] },
  { at: [0.4, -0.8], k: 0.09, rot: 2.7, s: [[-1, 0, 1], [-0.4, 0.4, 2], [0.2, -0.1, 1], [0.8, 0.5, 3], [1.3, -0.3, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { at: [-0.4, -0.8], k: 0.09, rot: -2.7, s: [[-0.8, -0.6, 2], [0, 0.8, 3], [0.8, -0.6, 2], [0, -0.2, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { at: [0.06, 0.44], k: 0.12, rot: 0.2, s: [[-1.0, 0.2, 2], [-0.4, -0.1, 1], [0.2, 0.15, 2], [0.8, -0.2, 1], [1.0, 0.5, 3], [0.45, 0.8, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]] },
];

/** the drawing, once: r = gold line, g = far clouds, b = stars that shine at night */
function drawing(n: number, rng: Rng): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d')!, H = n / 2, k = n / 2048; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter';
  // clouds seen from above, so far down that they are only shapes
  x.fillStyle = '#00ff00'; for (let i = 0; i < 15; i++) { const a = i * 2.39996 + 0.7, d = Math.sqrt((i + 0.6) / 15) * H * 0.90, cx = H + Math.cos(a) * d, cy = H + Math.sin(a) * d, w = rng.range(90, 190) * k; x.beginPath(); for (let j = 0; j < 9; j++) { const t = (j / 8) * 2 - 1, r = w * (0.46 - 0.26 * t * t) * rng.range(0.85, 1.2), px = cx + t * w * 1.25, py = cy + rng.range(-0.18, 0.18) * w; x.moveTo(px + r, py); x.arc(px, py, r, 0, 7); } x.fill(); }
  const gold = '#ff0000', star = '#ff00ff'; const ring = (r: number, w: number): void => { x.strokeStyle = gold; x.lineWidth = w * k; x.beginPath(); x.arc(H, H, r * H, 0, 7); x.stroke(); }; 
  ring(0.945, 6); ring(0.975, 12); ring(0.52, 4); x.strokeStyle = gold; for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.28318, b = i % 6 === 0 ? 0.915 : 0.932; x.lineWidth = (i % 6 === 0 ? 7 : 4) * k; x.beginPath(); x.moveTo(H + Math.cos(a) * H * b, H + Math.sin(a) * H * b); x.lineTo(H + Math.cos(a) * H * 0.945, H + Math.sin(a) * H * 0.945); x.stroke(); }
  const spark = (x0: number, y0: number, r: number): void => { x.fillStyle = star; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28318, q = i % 2 ? r * 0.30 : r; x.lineTo(x0 + Math.sin(a) * q, y0 - Math.cos(a) * q); } x.closePath(); x.fill(); };
  for (const F of FIGURES) { const c = Math.cos(F.rot), s = Math.sin(F.rot), K = F.k * 1.25, P = F.s.map(([u, v]): [number, number] => [H + (F.at[0] * 0.94 + (u * c + v * s) * K) * H, H + (F.at[1] * 0.94 - (-u * s + v * c) * K) * H]); x.strokeStyle = gold; x.lineWidth = 5 * k; for (const [a, b] of F.l) { const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], l = Math.hypot(dx, dy), q = 24 * k / l; x.beginPath(); x.moveTo(P[a][0] + dx * q, P[a][1] + dy * q); x.lineTo(P[b][0] - dx * q, P[b][1] - dy * q); x.stroke(); } F.s.forEach((q, i) => spark(P[i][0], P[i][1], (14 + q[2] * 9) * k)); }
  for (let i = 0; i < 110; i++) { const a = rng.next() * 6.283, d = Math.sqrt(rng.range(0.03, 0.80)) * H, X = H + Math.cos(a) * d, Y = H + Math.sin(a) * d; if (i % 5 === 0) spark(X, Y, rng.range(16, 28) * k); else { x.fillStyle = star; x.beginPath(); x.arc(X, Y, rng.range(3.5, 6) * k, 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t;
}

export interface Base { group: THREE.Group; update(t: number, night: number): void; dispose(): void }
export function buildBase(engine: Engine, def: LevelDef, rng: Rng): Base {
  const group = new THREE.Group(); group.name = 'base'; const H0 = CHART_Y + 2.4, flat: LevelDef = { ...def, height: () => H0, paths: [], airPaths: [], plots: [], colliders: [] };
  const pl = buildPlinth(engine, flat, { wood: 'mahogany', metal: 'brass', embed: false }); { const wall = pl.group.children[0]; pl.group.remove(wall); } group.add(pl.group);
  const map = drawing(engine.quality.name === 'low' ? 1024 : 2048, rng.fork('chart'));
  // it takes its colours from the sky outside the window, so it is always the same hour above and below
  const mat = new THREE.ShaderMaterial({
    name: 'sky below', toneMapped: false, uniforms: { ...CEL_UNIFORMS, ...PAINTED_SKY_UNIFORMS, tMap: { value: map } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`precision highp float; varying vec2 q; uniform sampler2D tMap; uniform vec3 uPkTop, uPkMid, uPkLow, uPkLit, uPkShade; uniform vec4 uPkAir; uniform float uTime; ${CEL_GLSL}
      void main(){
        float r = length(q)/${(R + 0.36).toFixed(2)}, night = uPkAir.x; vec2 uv = q/${(2 * (R + 0.36)).toFixed(2)} + 0.5; vec3 m = texture2D(tMap, uv).rgb; float far = texture2D(tMap, (uv - 0.5)*mat2(0.9995, 0.03, -0.03, 0.9995) + 0.5 + 0.004*vec2(sin(uTime*0.03), cos(uTime*0.023))).g;
        vec3 deep = uPkTop*mix(vec3(0.62, 0.80, 1.02), vec3(0.75, 0.78, 1.05), night), c = mix(deep, mix(uPkTop, uPkMid, 0.45), 0.5*smoothstep(0.30, 0.34, r) + 0.5*smoothstep(0.66, 0.70, r));
        c = mix(c, mix(uPkMid, uPkLit, 0.35*(1.0 - night)), 0.62*smoothstep(0.35, 0.65, far));
        vec3 gold = vec3(1.0, 0.74, 0.32); c = mix(c, gold*uCelKey*0.95, smoothstep(0.25, 0.6, m.r)); c += gold*vec3(1.1, 1.0, 0.9)*smoothstep(0.3, 0.7, m.b)*(0.12 + 1.9*night);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const disc = new THREE.CircleGeometry(R + 0.36, 96).rotateX(-Math.PI / 2), chart = new THREE.Mesh(disc, mat); chart.position.y = CHART_Y; chart.name = 'chart'; group.add(chart);

  const b = new Batch({ seed: 'rods', ground: null, ao: 0.6 });
  // raised ring that holds the pane
  const prof: V2[] = [[R - 0.02, 0], [R - 0.02, 0.16], [R + 0.1, 0.24], [R + 0.3, 0.24], [R + 0.38, 0.16], [R + 0.38, -0.05]]; b.add(lathe(prof, 96, { bevel: 0 }), 'brass.polished', { at: [0, CHART_Y, 0] });
  const foot: V2[] = [[0, 0], [0.42, 0], [0.42, 0.09], [0.2, 0.16], [0.14, 0.3], [0, 0.3]], collar: V2[] = [[0, 0], [0.13, 0], [0.18, 0.1], [0.27, 0.3], [0, 0.34]];
  const rod = (x: number, z: number, top: number, r: number): void => { b.at([x, CHART_Y, z], () => { b.add(lathe(foot, 14, { bevel: 0 }), 'brass.polished', { scale: r / 0.12 }); b.add(lathe([[r, 0.1], [r, top - CHART_Y]], 10), 'brass.polished'); b.add(lathe(collar, 12, { bevel: 0 }), 'brass.polished', { at: [0, top - CHART_Y - 0.34, 0], scale: r / 0.12 }); }); };
  for (const i of ISLES) { const big = i.id === 'hub' || i.id === 'obs' || i.id === 'front', n = big ? 4 : 3, rr = i.blobs[0]; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + i.c[0] * 0.3 + 0.5, x = i.c[0] + Math.cos(a) * rr.rx * 0.5, z = i.c[1] + Math.sin(a) * rr.rz * 0.52, s = -shore(x, z); rod(x, z, ground(x, z) - depthAt(i.drop, s) + 0.45, 0.12); } }
  for (const t of ISLETS) rod(t.x, t.z, t.y - t.drop * 0.8, 0.09);
  const built = b.build(); group.add(built.group);
  return { group, update() { /* the sky does it */ }, dispose() { pl.dispose(); built.dispose(); map.dispose(); mat.dispose(); disc.dispose(); } };
}
