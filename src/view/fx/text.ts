/** Numbers and words over the fight. The numerals are drawn here with a slanted pen, words come in the interface's face. Glyph quads, one draw call. Hits on the same pest add up instead of piling up. */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { PREMUL, fxUniforms, rnd } from './common';

const CHARS = ' 0123456789+-−×%.,!?:;/&\'()ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅabcdefghijklmnopqrstuvwxyzæøå★♥•…–—éöäü';
const PX = 64, PAD = 9, W = 1024, H = 1024, FACE = 'Dela Gothic One';
interface Glyph { u: number; v: number; w: number; adv: number }
let sheet: { tex: THREE.CanvasTexture; map: Map<string, Glyph> } | null = null;

type P = readonly [number, number];
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): P[] => Array.from({ length: n + 1 }, (_, i): P => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy - Math.sin(a) * ry]; });
/** strokes in a box 0..w by 0 (top)..1 (bottom); every stroke is one pull of the pen */
const NUM: Record<string, { w: number; s: P[][] }> = {
  0: { w: 0.66, s: [arc(0.33, 0.5, 0.25, 0.42, 80, 445, 26)] },
  1: { w: 0.46, s: [[[0.06, 0.27], [0.27, 0.08], [0.27, 0.93]]] },
  2: { w: 0.64, s: [[...arc(0.31, 0.31, 0.23, 0.23, 165, -35, 14), [0.07, 0.9], [0.6, 0.9]]] },
  3: { w: 0.63, s: [[...arc(0.29, 0.28, 0.22, 0.2, 150, -70, 14), [0.27, 0.47]], arc(0.29, 0.68, 0.25, 0.23, 82, -158, 16)] },
  4: { w: 0.68, s: [[[0.42, 0.07], [0.06, 0.68], [0.64, 0.68]], [[0.47, 0.42], [0.45, 0.95]]] },
  5: { w: 0.63, s: [[[0.56, 0.1], [0.14, 0.1], [0.11, 0.47], ...arc(0.3, 0.65, 0.25, 0.25, 110, -150, 16)]] },
  6: { w: 0.65, s: [[[0.5, 0.07], [0.2, 0.36], ...arc(0.33, 0.67, 0.25, 0.24, 170, 530, 22)]] },
  7: { w: 0.6, s: [[[0.05, 0.1], [0.56, 0.1], [0.23, 0.94]]] },
  8: { w: 0.65, s: [arc(0.33, 0.28, 0.19, 0.19, 90, 450, 18), arc(0.33, 0.69, 0.25, 0.23, 90, 450, 20)] },
  9: { w: 0.65, s: [[...arc(0.32, 0.32, 0.24, 0.24, -10, 350, 22), [0.55, 0.42], [0.31, 0.95]]] },
  '+': { w: 0.6, s: [[[0.3, 0.3], [0.3, 0.8]], [[0.06, 0.55], [0.55, 0.55]]] },
  '-': { w: 0.5, s: [[[0.06, 0.56], [0.44, 0.56]]] }, '−': { w: 0.56, s: [[[0.06, 0.56], [0.5, 0.56]]] },
  '×': { w: 0.56, s: [[[0.09, 0.36], [0.47, 0.78]], [[0.47, 0.36], [0.09, 0.78]]] },
  '%': { w: 0.86, s: [[[0.66, 0.1], [0.2, 0.92]], arc(0.18, 0.28, 0.11, 0.15, 90, 450, 12), arc(0.68, 0.74, 0.11, 0.15, 90, 450, 12)] },
  z: { w: 0.56, s: [[[0.08, 0.42], [0.48, 0.42], [0.08, 0.9], [0.5, 0.9]]] },
};
/** a broad nib held at an angle: thick down, thin across, sheared forward like fast handwriting */
function pen(g: CanvasRenderingContext2D, ch: string, x: number, y: number, grow: number): void {
  const d = NUM[ch], a = -0.62, hx = Math.cos(a) * 0.055, hy = Math.sin(a) * 0.055, r = 0.058 + grow, X = (p: P): number => x + (p[0] + (0.5 - p[1]) * 0.17 + 0.07) * PX, Y = (p: P): number => y + p[1] * PX * 0.98;
  for (const s of d.s) for (let i = 0; i + 1 < s.length; i++) for (let k = -4; k <= 4; k++) { const t = k / 4; g.lineWidth = r * 2 * PX; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(s[i]) + hx * t * PX, Y(s[i]) + hy * t * PX); g.lineTo(X(s[i + 1]) + hx * t * PX, Y(s[i + 1]) + hy * t * PX); g.stroke(); }
}
function drawSheet(cv: HTMLCanvasElement, map: Map<string, Glyph>): void {
  const g = cv.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.font = `400 ${PX * 0.86}px "${FACE}", "M PLUS 1", "Trebuchet MS", sans-serif`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  let x = 0, y = 0; const rh = PX + PAD * 2 + 12;
  for (const ch of CHARS) {
    const own = NUM[ch], adv = own ? (own.w + 0.06) * PX : g.measureText(ch).width, w = Math.ceil(adv) + PAD * 2 + 6; if (x + w > W) { x = 0; y += rh; }
    // green = ink all round, red = the figure itself
    if (own) { g.strokeStyle = '#0f0'; pen(g, ch, x + PAD, y + PAD, 0.095); g.strokeStyle = '#f00'; pen(g, ch, x + PAD, y + PAD, 0.012); }
    else { g.strokeStyle = '#0f0'; g.lineWidth = 13; g.strokeText(ch, x + PAD, y + PAD + PX * 0.86); g.fillStyle = '#ff0'; g.fillText(ch, x + PAD, y + PAD + PX * 0.86); }
    map.set(ch, { u: x, v: y, w, adv }); x += w;
  }
}
function getSheet(): NonNullable<typeof sheet> {
  if (sheet) return sheet; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const map = new Map<string, Glyph>(); drawSheet(cv, map);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.flipY = false; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 2; sheet = { tex, map };
  document.fonts?.load(`400 ${PX}px "${FACE}"`, 'Aø').then(() => { map.clear(); drawSheet(cv, map); tex.needsUpdate = true; }).catch(() => { /* fallback face stays */ });
  return sheet;
}
const CAP = 640, ST = 16, RH = PX + PAD * 2 + 12;
const VERT = /* glsl */`
attribute vec4 g0, g1, g2, g3; varying vec2 vT; varying vec4 vC; varying float vI, vY; uniform vec2 uResolution;
void main(){ vec4 c = viewMatrix * vec4(g0.xyz, 1.); float upx = projectionMatrix[1][1] * uResolution.y * .5 / -c.z, h = g2.w * upx, k = clamp(h, 21. * uResolution.y / 720. * g3.y, 50. * uResolution.y / 720. * g3.y) / h;
  vec2 q = vec2(g1.x + position.x * g1.z, g1.y + position.y * g1.w) * g2.w * k; c.xy += q; vC = vec4(g2.rgb, g0.w); vT = (vec2(g3.z, g3.w) + vec2(position.x * g1.z, 1. - position.y) * vec2(${PX}., ${RH}.)) / vec2(${W}., ${H}.); vI = g3.x; vY = position.y; c.z += .8; gl_Position = projectionMatrix * c; }`;
// ink outline, flat body, a paler upper half with a hard slanted border: like lettering in a comic
const FRAG = /* glsl */`
varying vec2 vT; varying vec4 vC; varying float vI, vY; uniform sampler2D tGlyph; uniform float uInvExp;
void main(){ vec2 t = texture(tGlyph, vT).rg; float w = clamp(fwidth(vT.x) * ${W}. * .12, .06, .5), f = smoothstep(.5 - w, .5 + w, t.r), o = smoothstep(.45 - w, .45 + w, t.g);
  float up = smoothstep(-.02, .02, vY - .52 - (fract(vT.x * ${(W / 48).toFixed(1)}) - .5) * .06); vec3 c = mix(vC.rgb, mix(vC.rgb, vec3(1.), .55), up); c = mix(vC.rgb * .012 + vec3(.016, .008, .026), c * vI * 1.2, f); float a = max(f, o * .94) * vC.a; if (a < .01) discard; gl_FragColor = vec4(c * uInvExp * a, a); }`;

interface Entry { s: string; x: number; y: number; z: number; dx: number; t: number; life: number; size: number; r: number; g: number; b: number; hdr: number; key: number; sum: number; crit: boolean; pop: number; pr: number; age: number }
export class Texts {
  readonly mesh: THREE.Mesh; private buf = new Float32Array(CAP * ST); private ib: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); private e: Entry[] = []; private pool: Entry[] = []; private map: Map<string, Glyph>;
  constructor(scene: THREE.Scene) {
    const s = getSheet(); this.map = s.map; this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 4; i++) this.geo.setAttribute('g' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms({ tGlyph: { value: s.tex } }), vertexShader: VERT, fragmentShader: FRAG, depthTest: false, name: 'fx-text' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 90; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  add(s: string, x: number, y: number, z: number, c: THREE.Color, size: number, life = 1.1, hdr = 1, pr = 1): Entry {
    if (this.e.length >= 80) { let w = 0; for (let i = 1; i < this.e.length; i++) if (this.e[i].pr < this.e[w].pr || (this.e[i].pr === this.e[w].pr && this.e[i].t / this.e[i].life > this.e[w].t / this.e[w].life)) w = i; const last = this.e.length - 1, old = this.e[w]; this.e[w] = this.e[last]; this.e.length = last; this.pool.push(old); }
    const e = this.pool.pop() ?? ({} as Entry); e.s = s; e.x = x; e.y = y; e.z = z; e.dx = rnd(-0.35, 0.35); e.t = 0; e.life = life; e.size = size; e.r = c.r; e.g = c.g; e.b = c.b; e.hdr = hdr; e.key = 0; e.sum = 0; e.crit = false; e.pop = 0; e.pr = pr; e.age = 0; this.e.push(e); return e;
  }
  /** damage on one target: grows the number already hanging over it */
  damage(id: number, x: number, y: number, z: number, dmg: number, crit: boolean, c: THREE.Color): void {
    for (const e of this.e) if (e.key === id && e.crit === crit && e.age < 1.1 && e.t < (crit ? 0.35 : 0.55)) { this.sum(e, dmg); if (crit) e.pop = 0; e.t = Math.min(e.t, 0.1); e.r = c.r; e.g = c.g; e.b = c.b; return; }
    // a crowd hit by one blast reads as one sum, not a wall of type
    if (!crit) for (const e of this.e) if (e.pr === 0 && e.sum > 0 && e.age < 0.8 && e.t < 0.45 && (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z) < 3.2) { this.sum(e, dmg); e.t = Math.min(e.t, 0.18); e.y = Math.max(e.y, y); e.size = Math.min(0.78, e.size + 0.015); return; }
    if (crit) for (const e of this.e) if (e.crit && e.key !== 0 && e.age < 0.9 && e.t < 0.4 && (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z) < 6) { this.sum(e, dmg); if (e.pop > 0.15) e.pop = 0; e.t = Math.min(e.t, 0.12); e.size = Math.min(1.45, e.size + 0.04); return; }
    const e = this.add(String(Math.max(1, Math.round(dmg))), x + rnd(-0.25, 0.25), y, z, c, crit ? 1.15 : 0.6, crit ? 0.85 : 0.6, 1, crit ? 3 : 0); e.key = id; e.sum = dmg; e.crit = crit;
  }
  private sum(e: Entry, d: number): void { const a = Math.max(1, Math.round(e.sum)); e.sum += d; const b = Math.max(1, Math.round(e.sum)); if (a !== b) e.s = String(b); }
  flush(dt: number): void {
    let n = 0, w = 0; const f = this.buf;
    for (const e of this.e) {
      // slams in larger than it stays (two drawings), hangs, then leaves by shrinking: nothing fades to mush
      e.t += dt; e.age += dt; e.pop += dt; if (e.t >= e.life) { this.pool.push(e); continue; } this.e[w++] = e; const k = e.t / e.life, slam = e.crit ? (e.pop < 0.05 ? 1.7 : e.pop < 0.1 ? 0.88 : e.pop < 0.15 ? 1.1 : 1) : 1 + 0.3 * Math.max(0, 1 - e.pop / 0.09), out = 1 - Math.max(0, (k - 0.8) / 0.2), sc = e.size * slam * (0.35 + 0.65 * out), rise = (1 - Math.pow(1 - k, 2.4)) * (0.6 + e.size * 0.45);
      let adv = 0; for (let i = 0; i < e.s.length; i++) adv += (this.map.get(e.s[i]) ?? this.map.get('•')!).adv / PX; let x = -adv / 2;
      for (let i = 0; i < e.s.length && n < CAP; i++) { const gl = this.map.get(e.s[i]) ?? this.map.get('•')!; if (e.s[i] !== ' ') { const o = n++ * ST; f[o] = e.x + e.dx * k; f[o + 1] = e.y + rise; f[o + 2] = e.z; f[o + 3] = out > 0 ? 1 : 0; f[o + 4] = x - PAD / PX; f[o + 5] = -0.5; f[o + 6] = gl.w / PX; f[o + 7] = RH / PX; f[o + 8] = e.r; f[o + 9] = e.g; f[o + 10] = e.b; f[o + 11] = sc * 0.72; f[o + 12] = e.hdr; f[o + 13] = sc; f[o + 14] = gl.u; f[o + 15] = gl.v; } x += gl.adv / PX; }
    }
    this.e.length = w; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; }
  }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
