/** Letterpress numerals floating over the fight. Glyph quads, one draw call. Hits on the same pest add up instead of piling up. */
import * as THREE from 'three';
import '@fontsource-variable/besley';
import { LAYER } from '@/render/shared';
import { PREMUL, fxUniforms, rnd } from './common';

const CHARS = ' 0123456789+-−×%.,!?:;/&\'()ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅabcdefghijklmnopqrstuvwxyzæøå★♥•…–—éöäü';
const PX = 64, PAD = 9, W = 1024, H = 1024;
interface Glyph { u: number; v: number; w: number; adv: number }
let sheet: { tex: THREE.CanvasTexture; map: Map<string, Glyph> } | null = null;
function drawSheet(cv: HTMLCanvasElement, map: Map<string, Glyph>): void {
  const g = cv.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.font = `800 ${PX}px "Besley Variable", Georgia, "Times New Roman", serif`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  let x = 0, y = 0; const rh = PX + PAD * 2 + 12;
  for (const ch of CHARS) { const adv = g.measureText(ch).width, w = Math.ceil(adv) + PAD * 2; if (x + w > W) { x = 0; y += rh; } g.strokeStyle = '#0f0'; g.lineWidth = 13; g.strokeText(ch, x + PAD, y + PAD + PX * 0.86); g.fillStyle = '#0f0'; g.fillText(ch, x + PAD, y + PAD + PX * 0.86); g.fillStyle = '#f00'; g.fillText(ch, x + PAD, y + PAD + PX * 0.86); map.set(ch, { u: x, v: y, w, adv }); x += w; }
}
function getSheet(): NonNullable<typeof sheet> {
  if (sheet) return sheet; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const map = new Map<string, Glyph>(); drawSheet(cv, map);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.flipY = false; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 2; sheet = { tex, map };
  document.fonts?.load(`800 ${PX}px "Besley Variable"`, '0Aø').then(() => { map.clear(); drawSheet(cv, map); tex.needsUpdate = true; }).catch(() => { /* fallback face stays */ });
  return sheet;
}
const CAP = 640, ST = 16, RH = PX + PAD * 2 + 12;
const VERT = /* glsl */`
attribute vec4 g0, g1, g2, g3; varying vec2 vT; varying vec4 vC; varying float vI; uniform vec2 uResolution; varying vec2 vPx;
void main(){ vec4 c = viewMatrix * vec4(g0.xyz, 1.); float upx = projectionMatrix[1][1] * uResolution.y * .5 / -c.z, h = g2.w * upx, k = clamp(h, 15. * uResolution.y / 720. * g3.y, 46. * uResolution.y / 720. * g3.y) / h;
  vec2 q = vec2(g1.x + position.x * g1.z, g1.y + position.y * g1.w) * g2.w * k; c.xy += q; vC = vec4(g2.rgb, g0.w); vT = (vec2(g3.z, g3.w) + vec2(position.x * g1.z, 1. - position.y) * vec2(${PX}., ${RH}.)) / vec2(${W}., ${H}.); vI = g3.x; c.z += .8; gl_Position = projectionMatrix * c; }`;
const FRAG = /* glsl */`
varying vec2 vT; varying vec4 vC; varying float vI; uniform sampler2D tGlyph; uniform float uInvExp;
void main(){ vec2 t = texture(tGlyph, vT).rg; float up = texture(tGlyph, vT - vec2(0., 2.6 / ${H}.)).r, f = smoothstep(.35, .65, t.r), o = smoothstep(.3, .7, t.g);
  vec3 ink = vec3(.035, .022, .018); vec3 c = vC.rgb * mix(1., .62, f * (1. - smoothstep(.2, .8, up))); c = mix(ink, c * vI, f); float a = max(f, o * .82) * vC.a; if (a < .01) discard; gl_FragColor = vec4(c * uInvExp * a, a); }`;

interface Entry { s: string; x: number; y: number; z: number; dx: number; t: number; life: number; size: number; r: number; g: number; b: number; hdr: number; key: number; sum: number; crit: boolean; pop: number; pr: number; age: number }
export class Texts {
  readonly mesh: THREE.Mesh; private buf = new Float32Array(CAP * ST); private ib: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); private e: Entry[] = []; private pool: Entry[] = []; private map: Map<string, Glyph>;
  constructor(scene: THREE.Scene) {
    const s = getSheet(); this.map = s.map; this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.buf, ST, 1); this.ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 4; i++) this.geo.setAttribute('g' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ ...PREMUL, uniforms: fxUniforms({ tGlyph: { value: s.tex } }), vertexShader: VERT, fragmentShader: FRAG, depthTest: false, name: 'fx-text' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 90; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; scene.add(this.mesh);
  }
  add(s: string, x: number, y: number, z: number, c: THREE.Color, size: number, life = 1.1, hdr = 1, pr = 1): Entry {
    if (this.e.length >= 80) { let w = 0; for (let i = 1; i < this.e.length; i++) if (this.e[i].pr < this.e[w].pr || (this.e[i].pr === this.e[w].pr && this.e[i].t / this.e[i].life > this.e[w].t / this.e[w].life)) w = i; this.pool.push(this.e.splice(w, 1)[0]); }
    const e = this.pool.pop() ?? ({} as Entry); e.s = s; e.x = x; e.y = y; e.z = z; e.dx = rnd(-0.35, 0.35); e.t = 0; e.life = life; e.size = size; e.r = c.r; e.g = c.g; e.b = c.b; e.hdr = hdr; e.key = 0; e.sum = 0; e.crit = false; e.pop = 0; e.pr = pr; e.age = 0; this.e.push(e); return e;
  }
  /** damage on one target: grows the number already hanging over it */
  damage(id: number, x: number, y: number, z: number, dmg: number, crit: boolean, c: THREE.Color): void {
    for (const e of this.e) if (e.key === id && e.crit === crit && e.age < 1.1 && e.t < (crit ? 0.35 : 0.55)) { e.sum += dmg; e.s = String(Math.max(1, Math.round(e.sum))); e.pop = 0; e.t = Math.min(e.t, 0.1); e.r = c.r; e.g = c.g; e.b = c.b; return; }
    // a crowd hit by one blast reads as one sum, not a wall of type
    if (!crit) for (const e of this.e) if (e.pr === 0 && e.sum > 0 && e.age < 0.8 && e.t < 0.45 && (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z) < 3.2) { e.sum += dmg; e.s = String(Math.max(1, Math.round(e.sum))); e.t = Math.min(e.t, 0.18); e.y = Math.max(e.y, y); e.size = Math.min(0.78, e.size + 0.015); return; }
    const e = this.add(String(Math.max(1, Math.round(dmg))), x + rnd(-0.25, 0.25), y, z, c, crit ? 1.05 : 0.6, crit ? 0.95 : 0.7, crit ? 1.25 : 0.95, crit ? 3 : 0); e.key = id; e.sum = dmg; e.crit = crit;
  }
  flush(dt: number): void {
    let n = 0, w = 0; const f = this.buf;
    for (const e of this.e) {
      e.t += dt; e.age += dt; e.pop += dt; if (e.t >= e.life) { this.pool.push(e); continue; } this.e[w++] = e; const k = e.t / e.life, p = Math.min(1, e.pop / 0.16), sc = e.size * (1 + 0.42 * Math.sin(p * Math.PI) * (e.crit ? 1.3 : 0.7)) * (0.5 + 0.5 * Math.min(1, e.t / 0.05)), rise = (1 - Math.pow(1 - k, 2.4)) * (0.7 + e.size * 0.5), al = 1 - Math.max(0, (k - 0.66) / 0.34);
      let adv = 0; for (let i = 0; i < e.s.length; i++) adv += (this.map.get(e.s[i]) ?? this.map.get('•')!).adv / PX; let x = -adv / 2;
      for (let i = 0; i < e.s.length && n < CAP; i++) { const gl = this.map.get(e.s[i]) ?? this.map.get('•')!; if (e.s[i] !== ' ') { const o = n++ * ST; f[o] = e.x + e.dx * k; f[o + 1] = e.y + rise; f[o + 2] = e.z; f[o + 3] = al; f[o + 4] = x - PAD / PX; f[o + 5] = -0.5; f[o + 6] = gl.w / PX; f[o + 7] = RH / PX; f[o + 8] = e.r; f[o + 9] = e.g; f[o + 10] = e.b; f[o + 11] = sc * 0.72; f[o + 12] = e.hdr; f[o + 13] = sc; f[o + 14] = gl.u; f[o + 15] = gl.v; } x += gl.adv / PX; }
    }
    this.e.length = w; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; }
  }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
