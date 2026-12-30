/** What it all stands on: a star chart of deep blue enamel let into the plinth, slim brass rods, and the stars themselves, on pins below the edge of the clouds. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { Rng } from '@/core/rng';
import type { LevelDef } from '@/levels/types';
import { patchMaterial } from '@/render/patch';
import { U } from '@/render/shared';
import { SKY_GLSL, SKY_UNIFORMS } from '@/render/sky';
import { buildPlinth } from '@/kit/plinth';
import { Batch, lathe, type V2 } from '@/kit';
import { ISLES, ISLETS, R, ground, shore } from './land';
import { CHART_Y, SPAN, type CloudSea } from './sea';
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

/** colour, metal/roughness and light of the chart, drawn once */
function chartMaps(n: number, rng: Rng): { col: THREE.CanvasTexture; orm: THREE.CanvasTexture; em: THREE.CanvasTexture } {
  const mk = (bg: string): CanvasRenderingContext2D => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; x.fillStyle = bg; x.fillRect(0, 0, n, n); return x; };
  const C = mk('#12265c'), M = mk('#003800'), E = mk('#000'), H = n / 2; const g = C.createRadialGradient(H, H, H * 0.2, H, H, H); g.addColorStop(0, '#1a3578'); g.addColorStop(0.7, '#152c69'); g.addColorStop(1, '#0c1b47'); C.fillStyle = g; C.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { const a = rng.next() * 6.283, d = Math.sqrt(rng.next()) * H, r = rng.range(8, 46) * (n / 2048); C.fillStyle = rng.chance(0.5) ? 'rgba(60,100,190,0.05)' : 'rgba(4,8,30,0.06)'; C.beginPath(); C.arc(H + Math.cos(a) * d, H + Math.sin(a) * d, r, 0, 7); C.fill(); }
  // everything brass is drawn in all three maps at once
  const each = (f: (x: CanvasRenderingContext2D) => void, em = 0): void => { C.strokeStyle = C.fillStyle = '#d9a94e'; f(C); M.strokeStyle = M.fillStyle = '#0052ff'; f(M); if (em) { E.strokeStyle = E.fillStyle = `rgba(255,214,140,${em})`; f(E); } };
  const circ = (r: number, w: number): void => each((x) => { x.lineWidth = w * (n / 2048); x.beginPath(); x.arc(H, H, r * H, 0, 7); x.stroke(); });
  for (const [r, w] of [[0.25, 2], [0.5, 2], [0.75, 2], [0.932, 5], [0.945, 2], [0.985, 6]] as const) circ(r, w);
  each((x) => { x.lineWidth = 1.6 * (n / 2048); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28318; x.beginPath(); x.moveTo(H + Math.cos(a) * H * 0.06, H + Math.sin(a) * H * 0.06); x.lineTo(H + Math.cos(a) * H * 0.932, H + Math.sin(a) * H * 0.932); x.stroke(); } });
  each((x) => { for (let i = 0; i < 360; i++) { const a = (i / 360) * 6.28318, b = i % 10 === 0 ? 0.951 : i % 5 === 0 ? 0.961 : 0.97; x.lineWidth = (i % 10 === 0 ? 3.4 : 1.8) * (n / 2048); x.beginPath(); x.moveTo(H + Math.cos(a) * H * b, H + Math.sin(a) * H * b); x.lineTo(H + Math.cos(a) * H * 0.985, H + Math.sin(a) * H * 0.985); x.stroke(); } });
  const star = (x0: number, y0: number, r: number, em: number): void => { each((x) => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28318, q = r * (i % 4 === 0 ? 1 : i % 2 === 0 ? 0.55 : 0.24); x.lineTo(x0 + Math.sin(a) * q, y0 - Math.cos(a) * q); } x.closePath(); x.fill(); }, em); const h = E.createRadialGradient(x0, y0, 0, x0, y0, r * 2.4); h.addColorStop(0, `rgba(255,226,170,${em * 0.8})`); h.addColorStop(1, 'rgba(120,150,255,0)'); E.fillStyle = h; E.beginPath(); E.arc(x0, y0, r * 2.4, 0, 7); E.fill(); };
  for (const F of FIGURES) { const c = Math.cos(F.rot), s = Math.sin(F.rot), P = F.s.map(([x, y]): [number, number] => [H + (F.at[0] + (x * c + y * s) * F.k) * H, H + (F.at[1] - (-x * s + y * c) * F.k) * H]); each((x) => { x.lineWidth = 3 * (n / 2048); for (const [a, b] of F.l) { const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], l = Math.hypot(dx, dy), q = 15 * (n / 2048) / l; x.beginPath(); x.moveTo(P[a][0] + dx * q, P[a][1] + dy * q); x.lineTo(P[b][0] - dx * q, P[b][1] - dy * q); x.stroke(); } }, 0.35); F.s.forEach((q, i) => star(P[i][0], P[i][1], (7 + q[2] * 5) * (n / 2048), 1)); }
  for (let i = 0; i < 520; i++) { const a = rng.next() * 6.283, d = Math.sqrt(rng.range(0.05, 0.86)) * H, m = Math.pow(rng.next(), 4); if (m > 0.25) star(H + Math.cos(a) * d, H + Math.sin(a) * d, (4 + m * 9) * (n / 2048), 0.8); else { const x0 = H + Math.cos(a) * d, y0 = H + Math.sin(a) * d; each((x) => { x.beginPath(); x.arc(x0, y0, rng.range(1.5, 3.2) * (n / 2048), 0, 7); x.fill(); }, 0.8); } }
  const T = (x: CanvasRenderingContext2D, srgb: boolean): THREE.CanvasTexture => { const t = new THREE.CanvasTexture(x.canvas); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }; return { col: T(C, true), orm: T(M, false), em: T(E, true) };
}

/** a bank of pale haze lying on the shelf round the slab, so that the whole piece floats. Near the slab it takes the light of the hour, far out it becomes the room */
function haze(engine: Engine): { mesh: THREE.Mesh; update(night: number): void; dispose(): void } {
  const g = new THREE.RingGeometry(R + 0.2, 190, 96, 1).rotateX(-Math.PI / 2), back = new THREE.Color(), top = new THREE.Color(), m = new THREE.ShaderMaterial({
    name: 'cloudhaze', transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...SKY_UNIFORMS, uSunColor: U.uSunColor, uSunDir: U.uSunDir, tNoise: U.tNoise, uTime: U.uTime, uBack: { value: back }, uTop: { value: top }, uLampI: { value: 0.75 }, uK: { value: 1 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`precision highp float; varying vec3 p; uniform vec3 uSunColor, uSunDir, uBack, uTop; uniform float uLampI; uniform sampler2D tNoise; uniform float uTime, uK; ${SKY_GLSL}
      void main(){
        float r = length(p.xz), d = r - ${R.toFixed(1)}; vec2 q = p.xz*0.0045 + vec2(uTime*0.0009, 0.0); float n = texture2D(tNoise, q).r*0.6 + texture2D(tNoise, q*2.7 + 0.3).a*0.4;
        vec3 sky = skyIrradiance(vec3(0.0, 1.0, 0.0))*0.3183, sun = uSunColor*0.3183*max(uSunDir.y, 0.0);
        // the wall behind, as the cabinet paints it at eye level: lamplight on the left, so that shelf and room meet without a line
        float az = atan(p.x, -p.z), w = exp(-pow((az + 0.75)*1.05, 2.0))*0.15 + exp(-pow((az - 1.7)*1.5, 2.0))*0.045; vec3 room = mix(uBack, uTop, 0.09) + vec3(1.0, 0.62, 0.32)*uLampI*w;
        // the piece hangs well clear of it: one wide soft shadow, away from the sun
        float sh = 1.0 - 0.34*smoothstep(1.25, 0.55, length(p.xz + uSunDir.xz/max(uSunDir.y, 0.35)*9.0)/${R.toFixed(1)});
        vec3 near = (sky*vec3(0.92, 0.98, 1.06) + sun*0.55)*sh*(0.60 + 0.34*n), c = mix(near, room*(0.94 + 0.12*n), smoothstep(6.0, 78.0, d));
        float a = mix((0.80 + 0.18*n)*uK, 1.0, smoothstep(10.0, 60.0, d))*(1.0 - smoothstep(88.0, 158.0, d)); gl_FragColor = vec4(c, a);
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = CHART_Y - 0.55; mesh.name = 'haze'; mesh.frustumCulled = false; mesh.renderOrder = 1002; mesh.userData.noFit = true;
  return { mesh, update(night) { back.copy(engine.air.backLow); top.copy(engine.air.backTop); m.uniforms.uLampI.value = 0.75 + 0.45 * night; m.uniforms.uK.value = 1 - 0.25 * night; }, dispose() { g.dispose(); m.dispose(); } };
}

export interface Base { group: THREE.Group; update(t: number, night: number): void; dispose(): void }
export function buildBase(engine: Engine, def: LevelDef, rng: Rng, sea: CloudSea): Base {
  const group = new THREE.Group(); group.name = 'base'; const H0 = CHART_Y + 2.4, flat: LevelDef = { ...def, height: () => H0, paths: [], plots: [], colliders: [] };
  const pl = buildPlinth(engine, flat, { wood: 'mahogany', metal: 'brass', embed: false }); { const wall = pl.group.children[0]; pl.group.remove(wall); } group.add(pl.group);
  const maps = chartMaps(engine.quality.name === 'low' ? 1024 : 2048, rng.fork('chart')); const mat = patchMaterial(new THREE.MeshPhysicalMaterial({ map: maps.col, roughnessMap: maps.orm, metalnessMap: maps.orm, roughness: 1, metalness: 1, emissive: '#ffffff', emissiveMap: maps.em, clearcoat: 0.55, clearcoatRoughness: 0.12 }), {
    key: 'cloudchart', uniforms: { tCloudH: sea.uHeight }, fragPars: 'uniform sampler2D tCloudH; float ccUnder;',
    // the clouds are drawn later than the enamel, so it has to be told it lies in their shade
    fragLight: /* glsl */`vec2 cuv = vWPos.xz/${(SPAN * 2).toFixed(1)} + 0.5; float ca = texture2D(tCloudH, cuv).a, cs = texture2D(tCloudH, cuv + uSunDir.xz/max(uSunDir.y, 0.2)*3.2/${(SPAN * 2).toFixed(1)}).a; ccUnder = 1.0 - 0.72*smoothstep(0.1, 0.8, ca); float csun = 1.0 - 0.94*smoothstep(0.05, 0.7, cs); reflectedLight.indirectDiffuse *= ccUnder; reflectedLight.indirectSpecular *= ccUnder; reflectedLight.directDiffuse *= csun; reflectedLight.directSpecular *= csun;` });
  mat.userData.noWet = true; mat.userData.noCaustics = true; mat.name = 'chart'; const disc = new THREE.CircleGeometry(R + 0.36, 128).rotateX(-Math.PI / 2); { const uv = disc.getAttribute('uv') as THREE.BufferAttribute, p = disc.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / (2 * (R + 0.36)) + 0.5, 0.5 - p.getZ(i) / (2 * (R + 0.36))); } const chart = new THREE.Mesh(disc, mat); chart.position.y = CHART_Y; chart.receiveShadow = true; chart.name = 'chart'; group.add(chart);

  const b = new Batch({ seed: 'rods', ground: null, ao: 0.6 });
  // raised ring that holds the enamel
  const prof: V2[] = [[R - 0.02, 0], [R - 0.02, 0.16], [R + 0.1, 0.24], [R + 0.3, 0.24], [R + 0.38, 0.16], [R + 0.38, -0.05]]; b.add(lathe(prof, 128, { bevel: 0.03 }), 'brass.polished', { at: [0, CHART_Y, 0] });
  const foot: V2[] = [[0, 0], [0.42, 0], [0.42, 0.07], [0.36, 0.11], [0.20, 0.13], [0.16, 0.22], [0.12, 0.26], [0, 0.26]], collar: V2[] = [[0, 0], [0.13, 0], [0.17, 0.06], [0.17, 0.16], [0.24, 0.24], [0.26, 0.34], [0, 0.34]];
  const rod = (x: number, z: number, top: number, r: number): void => { b.at([x, CHART_Y, z], () => { b.add(lathe(foot, 20), 'brass.polished', { scale: r / 0.1 }); b.add(lathe([[r, 0.1], [r, top - CHART_Y]], 12), 'brass.polished'); b.add(lathe(collar, 16), 'brass.polished', { at: [0, top - CHART_Y - 0.34, 0], scale: r / 0.1 }); }); };
  for (const i of ISLES) { const big = i.id === 'hub' || i.id === 'obs' || i.id === 'front', n = big ? 4 : 3, rr = i.blobs[0]; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + i.c[0] * 0.3 + 0.5, x = i.c[0] + Math.cos(a) * rr.rx * 0.5, z = i.c[1] + Math.sin(a) * rr.rz * 0.52, s = -shore(x, z); rod(x, z, ground(x, z) - depthAt(i.drop, s) + 0.45, 0.1); } }
  for (const t of ISLETS) rod(t.x, t.z, t.y - t.drop * 0.8, 0.065);
  const built = b.build(); group.add(built.group);

  // stars on pins: they stand round the rim, lower than the lowest cloud
  const N = engine.quality.name === 'low' ? 110 : 210, r2 = rng.fork('pins'), pts: { x: number; y: number; z: number; s: number; a: number }[] = []; let guard = 0;
  while (pts.length < N && guard++ < 9000) { const a = r2.next() * 6.28318, d = r2.range(26.9, 28.9), x = Math.sin(a) * d, z = Math.cos(a) * d; if (shore(x, z) < 0.5 || pts.some((p) => Math.hypot(p.x - x, p.z - z) < 0.42)) continue; const m = Math.pow(r2.next(), 2.2); pts.push({ x, y: CHART_Y + lerp3(0.25, 1.9, r2.next()) * (d > 28.2 ? 0.6 : 1), z, s: 0.055 + 0.10 * m, a: r2.next() * 6.28 }); }
  const sg = starGeometry(), sm = patchMaterial(new THREE.MeshStandardMaterial({ color: '#f0c56a', metalness: 1, roughness: 0.25, emissive: '#ffd890', emissiveIntensity: 0 }), { key: 'pinstar', vertexPars: 'attribute float aTw; varying float vTw;', vertexPos: 'vTw = aTw;', fragPars: 'varying float vTw;', fragEmissive: 'float tw = 0.72 + 0.28*sin(uTime*(0.7 + 1.9*fract(vTw*7.31)) + vTw*40.0); totalEmissiveRadiance *= tw*mix(vec3(1.0, 0.86, 0.62), vec3(0.72, 0.86, 1.25), step(0.66, fract(vTw*3.7)))*(0.5 + 0.9*fract(vTw*11.3)); diffuseColor.rgb *= 1.0 - 0.5*uNight;' });
  sm.userData.noWet = true; const stars = new THREE.InstancedMesh(sg, sm, pts.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(); const tw = new Float32Array(pts.length); pts.forEach((p, i) => { E.set(r2.range(-0.4, 0.2), p.a, r2.range(-0.3, 0.3)); stars.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), S.setScalar(p.s))); tw[i] = r2.next(); }); sg.setAttribute('aTw', new THREE.InstancedBufferAttribute(tw, 1)); stars.name = 'pinstars'; stars.castShadow = false; stars.receiveShadow = true; stars.computeBoundingSphere(); group.add(stars);
  const wg = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0), wm = new THREE.MeshStandardMaterial({ color: '#b98f4a', metalness: 1, roughness: 0.4 }); const wires = new THREE.InstancedMesh(wg, wm, pts.length); pts.forEach((p, i) => wires.setMatrixAt(i, M.compose(V.set(p.x, CHART_Y, p.z), Q.identity(), S.set(0.011, p.y - CHART_Y, 0.011)))); wires.name = 'pins'; wires.receiveShadow = true; wires.computeBoundingSphere(); group.add(wires);
  const hz = haze(engine); group.add(hz.mesh);
  return { group, update(_t, night) { hz.update(night); const k = Math.max(0, night - 0.15) / 0.85; mat.emissiveIntensity = 0.04 + 4.2 * k * k; sm.emissiveIntensity = 15 * k * k; }, dispose() { hz.dispose(); pl.dispose(); built.dispose(); for (const m of [maps.col, maps.orm, maps.em, mat, disc, sg, sm, wg, wm]) m.dispose(); } };
}
const lerp3 = (a: number, b: number, t: number): number => a + (b - a) * t;
/** faceted six-pointed bead */
function starGeometry(): THREE.BufferGeometry { const p: number[] = [], n = 5; const v = (i: number): [number, number] => { const a = (i / (n * 2)) * 6.28318, q = i % 2 ? 0.46 : 1.15; return [Math.sin(a) * q, Math.cos(a) * q]; }; for (let i = 0; i < n * 2; i++) { const [ax, ay] = v(i), [bx, by] = v(i + 1); p.push(0, 0, 0.42, bx, by, 0, ax, ay, 0, 0, 0, -0.42, ax, ay, 0, bx, by, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
