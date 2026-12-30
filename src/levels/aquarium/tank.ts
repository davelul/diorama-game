/** The thing itself: a brass-framed glass tank from 1911, with a painted panorama somebody taped to the outside of three of its panes. */
import * as THREE from 'three';
import { Batch, box, ball, cyl, lathe, mat, rrect, sweep } from '@/kit';
import type { Geo, V2, V3 } from '@/kit/geo';
import { patchMaterial, type Patch } from '@/render/patch';
import { LAYER, U, setLayer } from '@/render/shared';
import { damp, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { TANK } from './deep';
import { FRAME_Y, SURFACE_Y } from './land';

const X = 30.35, Z = 26.35;
/** a kit material with something extra in the shader */
export function kitWith(...extra: Patch[]): THREE.MeshStandardMaterial {
  const src = mat('stone'); const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); patchMaterial(m, ...(src.userData.patches as Patch[]), ...extra);
  (m as unknown as { defaultAttributeValues?: object }).defaultAttributeValues = (src as unknown as { defaultAttributeValues?: object }).defaultAttributeValues; m.onBeforeRender = src.onBeforeRender; return m;
}
export const solidOf = (g: THREE.Object3D): THREE.Mesh | undefined => { let r: THREE.Mesh | undefined; g.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name === 'batch:solid') r ??= o as THREE.Mesh; }); return r; };

const rail = (a: V3, b: V3, w = 0.7, h = 0.8): Geo => { const p: V2[] = [[w / 2 - 0.1, -h / 2], [w / 2, -h / 2 + 0.1], [w / 2, -0.12], [w / 2 + 0.09, -0.02], [w / 2 + 0.09, 0.1], [w / 2, 0.2], [w / 2, h / 2 - 0.1], [w / 2 - 0.1, h / 2], [-w / 2 + 0.1, h / 2], [-w / 2, h / 2 - 0.1], [-w / 2, 0.2], [-w / 2 - 0.09, 0.1], [-w / 2 - 0.09, -0.02], [-w / 2, -0.12], [-w / 2, -h / 2 + 0.1], [-w / 2 + 0.1, -h / 2]]; return sweep(p, [a, b], { caps: true, smooth: false }); };

/** Cut-outs in three layers, one per colour channel: far hills of coral, a reef with fans and columns, tall weed in front. Painted once. */
function panorama(): THREE.CanvasTexture {
  const W = 3072, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = new Rng('panorama'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  // everything is drawn twice, one width apart, so the ends meet
  const twice = (f: (x: number) => void, x: number): void => { f(x); f(x > W / 2 ? x - W : x + W); };
  const layer = (col: string, paint: () => void): void => { const k = document.createElement('canvas'); k.width = W; k.height = H; const main = g; void main; const q = k.getContext('2d')!; q.lineCap = 'round'; q.lineJoin = 'round'; q.fillStyle = q.strokeStyle = col; L = q; paint(); g.drawImage(k, 0, 0); };
  let L: CanvasRenderingContext2D = g; const Y = (v: number): number => H * (1 - v);
  const blob = (x: number, y: number, rx: number, ry: number): void => { L.beginPath(); L.ellipse(x, Y(y), rx, ry, 0, 0, 7); L.fill(); };
  const hills = (base: number, amp: number, n: number, ph: number): void => { L.beginPath(); L.moveTo(0, H); for (let i = 0; i <= 200; i++) { const t = i / 200, a = t * Math.PI * 2; L.lineTo(t * W, Y(base + amp * (0.6 * Math.sin(a * n + ph) + 0.4 * Math.sin(a * (n * 2 + 1) + ph * 2)))); } L.lineTo(W, H); L.fill(); };
  const heads = (n: number, base: number, s: number): void => { for (let i = 0; i < n; i++) { const x = ((i + r.range(0.1, 0.9)) / n) * W, k = s * r.range(0.6, 1.3), m = r.int(3, 5); twice((X) => { for (let j = 0; j < m; j++) { const a = (j / (m - 1) - 0.5) * 2; blob(X + a * k * 0.9, base + (1 - a * a) * k * 0.0011, k * (0.62 - 0.18 * Math.abs(a)), k * 0.5); } }, x); } };
  const fan = (x: number, y: number, h: number, sp: number): void => twice((X) => { const st = (px: number, py: number, a: number, l: number, w: number, d: number): void => { const ex = px + Math.sin(a) * l, ey = py - Math.cos(a) * l; L.lineWidth = w; L.beginPath(); L.moveTo(px, py); L.lineTo(ex, ey); L.stroke(); if (d) for (const k of [-1, 0, 1]) st(ex, ey, a + k * sp * (0.7 + 0.3 * d / 4), l * 0.78, w * 0.74, d - 1); }; st(X, Y(y), 0, h * 0.3, h * 0.085, 3); }, x);
  const column = (x: number, y: number, h: number, w: number): void => twice((X) => { for (let k = 0; k < 3; k++) { const q = X + (k - 1) * w * 1.15, l = h * [0.7, 1, 0.55][k]; L.lineWidth = w; L.beginPath(); L.moveTo(q, Y(y)); L.lineTo(q + (k - 1) * w * 0.3, Y(y) - l); L.stroke(); } }, x);
  const weed = (x: number, y: number, h: number, w: number): void => { const s = r.sign(), ph = r.next() * 6; twice((X) => { const p = (t: number): [number, number] => [X + Math.sin(t * 4.2 + ph) * h * 0.05 + s * t * t * h * 0.12, Y(y) - t * h]; for (let i = 0; i < 26; i++) { const t = i / 26, [a, b] = p(t), [c2, d] = p(t + 0.04), l = w * (1.25 - 0.75 * t), sd = i % 2 ? 1 : -1; L.lineWidth = w * 0.22; L.beginPath(); L.moveTo(a, b); L.lineTo(c2, d); L.stroke(); L.beginPath(); L.moveTo(a, b); L.quadraticCurveTo(a + sd * l * 0.9, b - l * 0.1, a + sd * l * 1.15, b - l * 0.95); L.quadraticCurveTo(a + sd * l * 0.2, b - l * 0.75, a, b); L.fill(); } }, x); };
  layer('#f00', () => { hills(0.40, 0.055, 3, 0.7); heads(20, 0.42, 74); for (let i = 0; i < 7; i++) column(((i + r.range(0.2, 0.8)) / 7) * W, 0.42, r.range(80, 150), r.range(17, 26)); });
  layer('#0f0', () => { hills(0.29, 0.045, 4, 2.1); heads(18, 0.29, 60); for (let i = 0; i < 12; i++) fan(((i + r.range(0.15, 0.85)) / 12) * W, 0.31, r.range(90, 170), r.range(0.36, 0.5)); for (let i = 0; i < 6; i++) column(((i + r.range(0.2, 0.8)) / 6) * W, 0.29, r.range(60, 110), r.range(15, 22)); });
  layer('#00f', () => { hills(0.20, 0.03, 5, 4.0); for (let i = 0; i < 9; i++) { const x = ((i + r.range(0.2, 0.8)) / 9) * W, n = r.int(2, 4); for (let k = 0; k < n; k++) weed(x + (k - n / 2) * 34, 0.18, r.range(170, 360) * (k % 2 ? 0.75 : 1), r.range(15, 21)); } heads(12, 0.19, 50); });
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

export interface Tank { group: THREE.Group; update(dt: number, cam: THREE.Camera, night: number): void; dispose(): void }
export function buildTank(baseY: number): Tank {
  const group = new THREE.Group(); group.name = 'tank'; const uFront = { value: 1 };
  const b = new Batch({ seed: 'tank', ground: null, ao: 0, jitter: 0.02, castShadow: false }), f = new Batch({ seed: 'tankfront', ground: null, ao: 0, jitter: 0.02, castShadow: false });
  const br = 'brass', top = FRAME_Y - 0.4;
  // the channel the panes stand in, bolted together at the corners
  const y0 = baseY + 0.42; b.add(rail([-X, y0, Z], [X, y0, Z], 0.62, 0.84), br); b.add(rail([-X, y0, -Z], [X, y0, -Z], 0.62, 0.84), br); b.add(rail([X, y0, Z], [X, y0, -Z], 0.62, 0.84), br); b.add(rail([-X, y0, Z], [-X, y0, -Z], 0.62, 0.84), br);
  // posts: angle brass outside, a turned bead up the corner
  const H = top - baseY; for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at([sx * X, baseY, sz * Z], 0, () => {
    b.add(box(0.86, H, 0.86, { bevel: 0.13 }), br, { at: [0, H / 2, 0] }); b.add(cyl(0.2, 0.2, H - 2.6, 10), 'brass.polished', { at: [sx * 0.42, 1.3, sz * 0.42] });
    for (const y of [0.2, H - 0.6]) b.add(box(1.2, 0.42, 1.2, { bevel: 0.1 }), br, { at: [0, y + 0.1, 0] });
    b.add(lathe([[0, 0], [0.62, 0], [0.62, 0.12], [0.42, 0.24], [0.3, 0.42], [0.34, 0.52], [0.2, 0.62], [0, 0.62]], 16), br, { at: [0, H + 0.36, 0] }); b.add(ball(0.42, 16), 'brass.polished', { at: [0, H + 1.28, 0] });
    for (const y of [0.3, H - 0.4]) { b.add(ball(0.09, 8), 'brass.polished', { at: [sx * 0.62, y, sz * 0.3] }); b.add(ball(0.09, 8), 'brass.polished', { at: [sx * 0.3, y, sz * 0.62] }); }
  });
  b.add(rail([-X, top, -Z], [X, top, -Z]), br); b.add(rail([X, top, Z], [X, top, -Z]), br); b.add(rail([-X, top, Z], [-X, top, -Z]), br); f.add(rail([-X + 0.4, top, Z], [X - 0.4, top, Z]), br);
  // the 1911 catalogue called this one the Neptune: a shell in the middle of the back rail, and that is that
  b.at([0, top + 0.35, -Z], 0, () => { for (let k = -3; k <= 3; k++) b.add(ball(0.42, 14).scale(0.55, 2.0 - Math.abs(k) * 0.22, 0.42).move(0, 0.75, 0).rot(0, 0, -k * 0.36), k % 2 ? br : 'brass.polished', { at: [k * 0.16, 0, 0.02 * Math.abs(k)] }); b.add(box(2.6, 0.3, 0.7, { bevel: 0.08 }), br, { at: [0, 0.05, 0] }); });
  const back = b.build(), front = f.build(); group.add(back.group, front.group);
  const fm = solidOf(front.group)!; fm.material = kitWith({ key: 'tankfront', uniforms: { uFront }, fragPars: 'uniform float uFront;', fragColor: 'if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > uFront) discard;' }); fm.castShadow = false;

  // ---- glass: two slanted strokes of light on every pane, and the line of the water behind it
  const glass = new THREE.ShaderMaterial({ name: 'tank-glass', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uFront, uBeam: TANK.uBeam, uHazeK: TANK.uHazeK, uY: { value: SURFACE_Y } },
    vertexShader: /* glsl */`varying vec3 vW, vN; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying vec3 vW, vN; uniform vec3 uBeam; uniform vec4 uHazeK; uniform float uFront, uY;
      float band(float x, float a, float b){ float w = max(fwidth(x)*0.8, 0.01); return smoothstep(a - w, a + w, x)*smoothstep(b + w, b - w, x); }
      void main(){ vec3 V = normalize(vW - cameraPosition); if (dot(V, vN) > 0.0) discard; float u = abs(vN.x) > 0.5 ? vW.z*-sign(vN.x) : vW.x*sign(vN.z), q = u + vW.y*0.62 - V.x*3.0;
        float st = (band(q, -15.5, -12.6) + band(q, -11.9, -11.2) + 0.7*band(q, 21.0, 22.6))*smoothstep(-1.0, 9.0, vW.y)*0.05, wl = band(vW.y, uY - 0.09, uY + 0.09)*0.55; float k = vN.z > 0.5 ? uFront : 1.0; vec3 c = uBeam*(st*(1.0 - uHazeK.w) + wl)*k; if (max(c.r, c.g) < 0.002) discard; gl_FragColor = vec4(c, wl*0.4*k); }` });
  const pane = (w: number, x: number, z: number, ry: number): void => { const h = FRAME_Y - 0.8 - baseY - 0.6, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, baseY + 0.7 + h / 2, z), glass); m.renderOrder = -60; group.add(m); setLayer(m, LAYER.FX); m.name = 'pane'; };
  pane(X * 2, 0, Z + 0.05, 0); pane(Z * 2, X + 0.05, 0, Math.PI / 2); pane(Z * 2, -X - 0.05, 0, -Math.PI / 2);

  // ---- the panorama round three sides: open water in clear bands, and the reef going on behind the glass in three flat layers of paper
  const pano = panorama(), paint = new THREE.ShaderMaterial({ name: 'tank-panorama', toneMapped: false, uniforms: { tP: { value: pano }, uHi: TANK.uHazeHi, uLo: TANK.uHazeLo, uBeam: TANK.uBeam, uNight: U.uNight },
    vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`varying vec2 vP; uniform sampler2D tP; uniform vec3 uHi, uLo, uBeam; uniform float uNight;
      float st(float e, float x){ float w = max(fwidth(x)*0.8, 0.003); return smoothstep(e - w, e + w, x); }
      void main(){ float x = vP.x*6.2831853, y = vP.y; vec3 m = texture2D(tP, vP).rgb;
        float wv = y + 0.020*sin(x*3.0 + 0.6) + 0.012*sin(x*7.0 + 2.0); vec3 c = mix(uLo, uHi, 0.30 + 0.22*st(0.30, wv) + 0.24*st(0.52, wv) + 0.24*st(0.72, wv)); c = mix(c, uHi + uBeam*0.30, st(0.88, wv + 0.012*sin(x*11.0)));
        float f = x + (1.0 - y)*0.34, fan = 0.0; for (int i = 0; i < 5; i++) { float a = float(i)*1.2566 + 0.35 + 0.3*sin(float(i)*2.4), d = abs(sin((f - a)*0.5)) - (0.045 + 0.030*sin(float(i)*1.9))*(1.4 - y); fan += 1.0 - st(0.0, d); } c += uBeam*min(fan, 1.0)*0.085*smoothstep(0.15, 0.95, y);
        c = mix(c, mix(uLo, uHi, 0.50), m.r); c = mix(c, mix(uLo, uHi, 0.20)*vec3(0.92, 0.97, 1.04), m.g); c = mix(c, uLo*vec3(0.62, 0.72, 0.92), m.b); gl_FragColor = vec4(c, 1.0); }` });
  const HH = SURFACE_Y - 0.1 - baseY - 0.4, wall = (w: number, x: number, z: number, ry: number, u0: number, u1: number): void => { const g = new THREE.PlaneGeometry(w, HH); const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, u0 + (u1 - u0) * q.getX(i)); const o = new THREE.Mesh(g.rotateY(ry).translate(x, baseY + 0.5 + HH / 2, z), paint); o.name = 'panorama'; group.add(o); };
  wall(Z * 2, -X + 0.24, 0, Math.PI / 2, 0, 0.32); wall(X * 2, 0, -Z + 0.24, 0, 0.32, 0.68); wall(Z * 2, X - 0.24, 0, -Math.PI / 2, 0.68, 1);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, HH).rotateY(Math.PI).translate(0, baseY + 0.5 + HH / 2, -Z + 0.2), new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.9 })); group.add(rear);
  const at = new THREE.Vector3(1e4, 0, 0);
  return {
    group,
    update(dt, cam, _night) {
      // the front rail steps aside when somebody leans over the tank to play
      cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, down = e[9]; const k = 1 - smooth(0.30, 0.46, down) * smooth(13, 18, e[13]); uFront.value = dt > 0.2 || Math.hypot(e[12] - at.x, e[13] - at.y, e[14] - at.z) > 4 ? k : damp(uFront.value, k, 7, dt); at.set(e[12], e[13], e[14]); front.group.visible = uFront.value > 0.01;
    },
    dispose() { back.dispose(); front.dispose(); glass.dispose(); paint.dispose(); pano.dispose(); rear.geometry.dispose(); (rear.material as THREE.Material).dispose(); (fm.material as THREE.Material).dispose(); },
  };
}
