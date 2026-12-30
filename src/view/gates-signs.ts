/** The notices beside the gates: who comes out of here next, and how many. One mesh and one small atlas for all of them; redrawn only when the list changes. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import type { EnemyId } from '@/sim/types';
import { ENEMIES } from '@/content/enemies';
import { pestArt, PEST_WASH } from '@/ui/pests-art';
import { MAX_GATES } from './gates-emerge';

const CW = 384, CH = 160, COLS = 2, ROWS = 5, PX = 93 /* atlas pixels per unit: readable from the play camera */; const INK = '#17224f', PAPER = '#fffdf6', CORAL = '#ff5c4d', LAMP = '#ffc93c';
export interface Notice { enemy: EnemyId; count: number }

const pics = new Map<EnemyId, Promise<HTMLImageElement>>();
/** the ink drawing of a pest as a picture that stands on its own (its colours are CSS in the interface) */
function picture(id: EnemyId): Promise<HTMLImageElement> {
  let p = pics.get(id); if (!p) {
    const css = `svg{fill:none;stroke:${INK};stroke-width:4.2;stroke-linecap:round;stroke-linejoin:round}.w{fill:${PEST_WASH[id]};stroke:${PEST_WASH[id]};stroke-width:.5}.w2{fill:#fff6dc;stroke:none}.s{fill:${INK}}.sh,.k{display:none}.l{stroke-width:5}`;
    const svg = pestArt(id, true).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ').replace('>', `><style>${css}</style>`);
    p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); pics.set(id, p);
  } return p;
}

export class Signs {
  readonly mesh: THREE.InstancedMesh | THREE.Mesh; private readonly cv = document.createElement('canvas'); private readonly tex: THREE.CanvasTexture; private readonly state = { value: Array.from({ length: MAX_GATES }, () => new THREE.Vector4()) };
  private readonly said: string[] = []; private gone = false;
  /** at: where the card's nail is, world space; yaw: the way the audience sits */
  constructor(at: (THREE.Vector3 | null)[], yaw: number) {
    this.cv.width = CW * COLS; this.cv.height = CH * ROWS; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    const w = CW / PX / 2, h = CH / PX, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, -h, 0, w, -h, 0, w, 0, 0, -w, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(at.length * 4); at.forEach((p, i) => { if (p) A.set([p.x, p.y, p.z, i], i * 4); else A.set([0, -99, 0, i], i * 4); }); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = at.length;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uMap: { value: this.tex }, uSign: this.state, uYaw: { value: new THREE.Vector2(Math.sin(yaw), Math.cos(yaw)) }, uTime: U.uTime, uNight: U.uNight },
      vertexShader: /* glsl */`attribute vec4 iAt; uniform vec4 uSign[${MAX_GATES}]; uniform vec2 uYaw; uniform float uTime; varying vec2 vUv; varying float vH;
        void main(){ int i = int(iAt.w + 0.5); vec4 S = uSign[i]; float a = 0.05 * sin(uTime * 1.7 + iAt.w * 2.1) * S.x + S.y; vec2 p = position.xy * S.x; p = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
          /* leans back so that it can be read from the seats */ float ly = p.y * 0.86, lz = -p.y * 0.51 + 0.12; vec3 w = iAt.xyz + vec3(uYaw.y * p.x + uYaw.x * lz, ly, -uYaw.x * p.x + uYaw.y * lz);
          vUv = (uv + vec2(float(i % ${COLS}), float(${ROWS} - 1 - i / ${COLS}))) / vec2(${COLS}.0, ${ROWS}.0); vH = uv.y; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: /* glsl */`uniform sampler2D uMap; uniform float uNight; varying vec2 vUv; varying float vH; void main(){ vec4 t = texture2D(uMap, vUv); if (t.a < 0.5) discard; gl_FragColor = vec4(t.rgb / max(t.a, 0.01) * mix(vec3(0.98, 0.97, 0.95), vec3(0.62, 0.60, 0.74), uNight) * (0.93 + 0.07 * vH), 1.0); }` });
    m.userData.ink = 0; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.name = 'gates:signs'; this.mesh.visible = false;
  }
  /** show = 0 gone … 1 hangs there (a little more while it springs), tilt in radians */
  pose(i: number, show: number, tilt: number): void { this.state.value[i].set(show < 0.02 ? 0 : show, tilt, 0, 0); }
  refresh(): void { this.mesh.visible = this.state.value.some((s) => s.x > 0); }
  /** What a card says. Cheap to call with the same list again. */
  say(i: number, list: readonly Notice[]): void {
    const key = list.map((n) => n.enemy + n.count).join(); if (this.said[i] === key || !list.length) return; this.said[i] = key;
    const fonts = document.fonts?.load('40px "Dela Gothic One"', '×0123456789').catch(() => []) ?? Promise.resolve([]); void Promise.all([fonts, ...list.slice(0, 3).map((n) => picture(n.enemy))]).then(([, ...im]) => { if (!this.gone && this.said[i] === key) this.draw(i, list.slice(0, 3), im as HTMLImageElement[]); }).catch(() => { /* a card without a picture is no reason to stop */ });
  }
  private draw(i: number, list: readonly Notice[], im: HTMLImageElement[]): void {
    const c = this.cv.getContext('2d')!, ox = (i % COLS) * CW, oy = Math.floor(i / COLS) * CH; c.save(); c.beginPath(); c.rect(ox, oy, CW, CH); c.clip(); c.clearRect(ox, oy, CW, CH); c.translate(ox + CW / 2, oy);
    const each = 112, w = list.length * each + 14, x0 = -w / 2, y0 = 12, h = CH - 20, boss = !!ENEMIES[list[0].enemy].boss; const card = (d: number): void => { c.beginPath(); c.moveTo(x0 + 12 + d, y0 + d); c.lineTo(x0 + w - 16 - d, y0 + 3 + d); c.lineTo(x0 + w - d, y0 + 17 + d); c.lineTo(x0 + w - 3 - d, y0 + h - 12 - d); c.lineTo(x0 + w - 15 - d, y0 + h - d); c.lineTo(x0 + 14 + d, y0 + h - 2 - d); c.lineTo(x0 + d, y0 + h - 15 - d); c.lineTo(x0 + 3 + d, y0 + 13 + d); c.closePath(); };
    c.lineJoin = 'round'; card(3); c.fillStyle = boss ? CORAL : PAPER; c.strokeStyle = INK; c.lineWidth = 7; c.fill(); c.stroke(); c.save(); card(5); c.clip(); c.fillStyle = boss ? '#e23d3d' : '#efe6d2'; c.fillRect(x0, y0 + h - 34, w, 40); c.restore();
    c.textBaseline = 'alphabetic'; c.font = '400 50px "Dela Gothic One", "Arial Black", Impact, sans-serif'; list.forEach((n, k) => {
      const cx = x0 + 7 + each * (k + 0.5), b = !!ENEMIES[n.enemy].boss, s = b ? 112 : 96; c.fillStyle = b ? LAMP : PEST_WASH[n.enemy] + '55'; c.beginPath(); c.arc(cx, y0 + 55, b ? 50 : 42, 0, 7); c.fill(); if (b) { c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); } c.save(); c.translate(cx, y0 + 54); c.rotate(k % 2 ? 0.16 : -0.14); c.drawImage(im[k], -s / 2, -s / 2, s, s); c.restore();
      if (n.count > 1) { const t = `×${n.count}`, tw = c.measureText(t).width, k2 = Math.min(1, (each - 14) / tw), tx = cx + Math.min(10, (each - tw * k2) / 2 - 4); c.save(); c.translate(tx, y0 + h - 9); c.scale(k2, k2); c.textAlign = 'center'; c.lineWidth = 14; c.strokeStyle = PAPER; c.strokeText(t, 0, 0); c.fillStyle = c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeText(t, 0, 0); c.fillText(t, 0, 0); c.restore(); } });
    c.fillStyle = LAMP; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(0, y0 + 2, 8, 0, 7); c.fill(); c.stroke(); c.restore(); this.tex.needsUpdate = true;
  }
  dispose(): void { this.gone = true; this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.tex.dispose(); this.cv.width = this.cv.height = 0; }
}
