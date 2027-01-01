/** The notices beside the gates: who comes out of here next, and how many. One mesh and one small atlas for all of them; redrawn only when the list changes. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import type { EnemyId } from '@/sim/types';
import { ENEMIES } from '@/content/enemies';
import { icon } from '@/ui/icons';
import { pestArt, PEST_WASH } from '@/ui/pests-art';
import { NOTICE_DOWN, NOTICE_H, NOTICE_LEAN, NOTICE_PX as PX, noticeCell, noticeWidth } from '@/ui/notice';
import { MAX_GATES } from './gates-emerge';
import { READABLE, cardBox, type Growth, type Room } from './gates-notice';

const CW = 416, CH = 160, COLS = 2, ROWS = 5; const INK = '#17224f', PAPER = '#fffdf6', CORAL = '#ff5c4d', LAMP = '#ffc93c', /** the air: as in ui/style/sky.css */ AIR = '#ff5f9e', AIR_2 = '#9c2358', AIR_3 = '#ffe3ee';
export interface Notice { enemy: EnemyId; count: number }
/** where a card is on screen, in clip space (−1…1, y up) */
export interface CardOnScreen { x0: number; y0: number; x1: number; y1: number; behind: boolean }
/** units: so far in front of what stands there a card is drawn that hangs from a gate in the sky. Those sit in roofs, cliffs and ruins, and the card would be cut in half by them */ const SKY_FRONT = 2.4;
const REST: Growth = { x: 0, y: 0, k: 1 }, v = new THREE.Vector3();

const pics = new Map<EnemyId, Promise<HTMLImageElement>>();
const marks = new Map<boolean, Promise<HTMLImageElement>>();
/** wing or foot: by what way they come */
function mark(air: boolean): Promise<HTMLImageElement> {
  let p = marks.get(air); if (!p) {
    const svg = icon(air ? 'wing' : 'ground', 'sm').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ').replace('>', `><style>svg{fill:none;stroke:${air ? AIR_2 : INK};stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.f{fill:${air ? '#fff' : '#c3cde0'};stroke:none}.k{display:none}</style>`);
    p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); marks.set(air, p);
  } return p;
}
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
  /** size now, shift right and down, how far it is drawn in front of what stands there */ private readonly size = { value: Array.from({ length: MAX_GATES }, () => new THREE.Vector4(1, 0, 0, 0.7)) };
  private readonly grow: Growth[]; private readonly wide: number[]; /** height of its smallest count, units */ private readonly tall: number[];
  /** at: where the card's nail is, world space; yaw: the way the audience sits; rooms: how each may grow; roads: so many are on the ground, those after them in the sky */
  constructor(private readonly at: (THREE.Vector3 | null)[], private readonly yaw: number, private readonly rooms: (Room | null)[] = [], private readonly roads = at.length) {
    this.grow = at.map(() => REST); this.wide = at.map(() => noticeWidth(1)); this.tall = at.map(() => 0.45);
    this.cv.width = CW * COLS; this.cv.height = CH * ROWS; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    const w = CW / PX / 2, h = CH / PX, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, -h, 0, w, -h, 0, w, 0, 0, -w, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(at.length * 4); at.forEach((p, i) => { if (p) A.set([p.x, p.y, p.z, i], i * 4); else A.set([0, -99, 0, i], i * 4); }); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = at.length;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uMap: { value: this.tex }, uSign: this.state, uSize: this.size, uYaw: { value: new THREE.Vector2(Math.sin(yaw), Math.cos(yaw)) }, uTime: U.uTime, uNight: U.uNight },
      vertexShader: /* glsl */`attribute vec4 iAt; uniform vec4 uSign[${MAX_GATES}], uSize[${MAX_GATES}]; uniform vec2 uYaw; uniform float uTime; varying vec2 vUv; varying float vH;
        void main(){ int i = int(iAt.w + 0.5); vec4 S = uSign[i]; float a = 0.05 * sin(uTime * 1.7 + iAt.w * 2.1) * S.x + S.y; vec4 G = uSize[i]; vec2 p = position.xy * G.x; p = (vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)) + vec2(G.y, -G.z)) * S.x;
          /* leans back so that it can be read from the seats */ float ly = p.y * ${NOTICE_DOWN}, lz = -p.y * ${NOTICE_LEAN} + 0.12; vec3 w = iAt.xyz + vec3(uYaw.y * p.x + uYaw.x * lz, ly, -uYaw.x * p.x + uYaw.y * lz);
          vUv = (uv + vec2(float(i % ${COLS}), float(${ROWS} - 1 - i / ${COLS}))) / vec2(${COLS}.0, ${ROWS}.0); vH = uv.y; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
          /* it lies on top of the grass and stones around it, also when it hangs lower than its post is tall */ vec4 q = projectionMatrix * viewMatrix * vec4(w + normalize(cameraPosition - w) * G.w, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`,
      fragmentShader: /* glsl */`uniform sampler2D uMap; uniform float uNight; varying vec2 vUv; varying float vH; void main(){ vec4 t = texture2D(uMap, vUv); if (t.a < 0.5) discard; gl_FragColor = vec4(t.rgb / max(t.a, 0.01) * mix(vec3(0.98, 0.97, 0.95), vec3(0.62, 0.60, 0.74), uNight) * (0.93 + 0.07 * vH), 1.0); }` });
    m.userData.ink = 0; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.name = 'gates:signs'; this.mesh.visible = false; this.mesh.userData.card = (i: number, cam: THREE.Camera) => this.card(i, cam);
  }
  /** show = 0 gone … 1 hangs there (a little more while it springs), tilt in radians */
  pose(i: number, show: number, tilt: number): void { this.state.value[i].set(show < 0.02 ? 0 : show, tilt, 0, 0); }
  /** Far away the cards are drawn larger, so that a count is never less than READABLE pixels tall, as far as there is room. `high`: height of the picture in CSS pixels. */
  fit(cam: THREE.PerspectiveCamera, high: number): void {
    const e = cam.matrixWorldInverse.elements, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), lean = Math.abs(e[1] * sy * NOTICE_LEAN - e[5] * NOTICE_DOWN + e[9] * cy * NOTICE_LEAN);
    for (let i = 0; i < this.at.length; i++) { const p = this.at[i], g = this.grow[i]; if (!p || !this.state.value[i].x) continue; const far = -v.copy(p).applyMatrix4(cam.matrixWorldInverse).z, px = far > 0.1 ? (this.tall[i] * lean * cam.projectionMatrix.elements[5] * high) / (2 * far) : READABLE, k = Math.min(g.k, Math.max(1, READABLE / Math.max(1, px))); this.size.value[i].set(k, g.x * (1 - k), g.y * (1 - k), (i < this.roads ? 0.7 : SKY_FRONT) + (k - 1) * 2.2); }
  }
  /** where card i is on screen (as it hangs when it has come to rest), null if the gate has none */
  card(i: number, cam: THREE.Camera): CardOnScreen | null {
    const p = this.at[i]; if (!p) return null; const b = cardBox(this.wide[i], this.grow[i], this.size.value[i].x), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), o: CardOnScreen = { x0: 9, y0: 9, x1: -9, y1: -9, behind: false };
    for (const x of [b[0], b[2]]) for (const y of [b[1], b[3]]) { const z = y * NOTICE_LEAN + 0.12; v.set(p.x + cy * x + sy * z, p.y - y * NOTICE_DOWN, p.z - sy * x + cy * z).project(cam); if (v.z > 1) o.behind = true; o.x0 = Math.min(o.x0, v.x); o.x1 = Math.max(o.x1, v.x); o.y0 = Math.min(o.y0, v.y); o.y1 = Math.max(o.y1, v.y); }
    return o;
  }
  refresh(): void { this.mesh.visible = this.state.value.some((s) => s.x > 0); }
  /** What a card says. Cheap to call with the same list again. */
  say(i: number, list: readonly Notice[]): void {
    const key = list.map((n) => n.enemy + n.count).join(); if (this.said[i] === key || !list.length) return; this.said[i] = key; const n = Math.min(3, list.length); this.wide[i] = noticeWidth(n); this.grow[i] = this.rooms[i]?.grow(this.wide[i]) ?? REST;
    const fonts = document.fonts?.load('40px "Dela Gothic One"', '0123456789').catch(() => []) ?? Promise.resolve([]); void Promise.all([fonts, mark(i >= this.roads), ...list.slice(0, 3).map((n) => picture(n.enemy))]).then(([, by, ...im]) => { if (!this.gone && this.said[i] === key) this.draw(i, list.slice(0, 3), im as HTMLImageElement[], by as HTMLImageElement); }).catch(() => { /* a card without a picture is no reason to stop */ });
  }
  private draw(i: number, list: readonly Notice[], im: HTMLImageElement[], by: HTMLImageElement): void {
    const air = i >= this.roads;
    const c = this.cv.getContext('2d')!, ox = (i % COLS) * CW, oy = Math.floor(i / COLS) * CH; c.save(); c.beginPath(); c.rect(ox, oy, CW, CH); c.clip(); c.clearRect(ox, oy, CW, CH); c.translate(ox + CW / 2, oy);
    const each = noticeCell(list.length), w = list.length * each + 14, x0 = -w / 2, y0 = 12, h = CH - 20, boss = !!ENEMIES[list[0].enemy].boss; const card = (d: number): void => { c.beginPath(); c.moveTo(x0 + 12 + d, y0 + d); c.lineTo(x0 + w - 16 - d, y0 + 3 + d); c.lineTo(x0 + w - d, y0 + 17 + d); c.lineTo(x0 + w - 3 - d, y0 + h - 12 - d); c.lineTo(x0 + w - 15 - d, y0 + h - d); c.lineTo(x0 + 14 + d, y0 + h - 2 - d); c.lineTo(x0 + d, y0 + h - 15 - d); c.lineTo(x0 + 3 + d, y0 + 13 + d); c.closePath(); };
    c.lineJoin = 'round'; card(3); c.fillStyle = boss ? CORAL : air ? AIR_3 : PAPER; c.strokeStyle = INK; c.lineWidth = 7; c.fill(); c.stroke(); c.save(); card(5); c.clip(); c.fillStyle = boss ? '#e23d3d' : air ? '#ffc4da' : '#efe6d2'; c.fillRect(x0, y0 + h - 34, w, 40); if (air) { c.fillStyle = AIR; c.fillRect(x0, y0, w, 17); } c.restore();
    c.textBaseline = 'alphabetic'; let low = 60; list.forEach((n, k) => {
      const cx = x0 + 7 + each * (k + 0.5), b = !!ENEMIES[n.enemy].boss, s = b ? 114 : 94; c.fillStyle = b ? LAMP : PEST_WASH[n.enemy] + '55'; c.beginPath(); c.arc(cx, y0 + 49, b ? 50 : 41, 0, 7); c.fill(); if (b) { c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); } c.save(); c.translate(cx, y0 + 48); c.rotate(k % 2 ? 0.16 : -0.14); c.drawImage(im[k], -s / 2, -s / 2, s, s); c.restore();
      if (n.count > 1) {
        const F = 72, t = String(n.count); c.font = `400 ${F}px "Dela Gothic One", "Arial Black", Impact, sans-serif`; const M = c.measureText(t), q = Math.min(1, (each - 12) / M.width); low = Math.min(low, (M.actualBoundingBoxAscent || F * 0.74) * q);
        c.save(); c.translate(cx, y0 + h - 9); c.scale(q, q); c.textAlign = 'center'; c.lineWidth = 15; c.strokeStyle = PAPER; c.strokeText(t, 0, 0); c.fillStyle = c.strokeStyle = INK; c.lineWidth = 2; c.strokeText(t, 0, 0); c.fillText(t, 0, 0); c.restore();
      } }); this.tall[i] = low / PX;
    c.fillStyle = LAMP; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(0, y0 + 2, 8, 0, 7); c.fill(); c.stroke();
    /* by what way: a wing or a foot on the corner */ const bx = x0 + 17, bz = y0 + 19; c.fillStyle = air ? AIR : '#dfe5f2'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(bx, bz, 27, 0, 7); c.fill(); c.stroke(); c.drawImage(by, bx - 20, bz - 20, 40, 40); c.restore(); this.tex.needsUpdate = true;
  }
  dispose(): void { this.gone = true; this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.tex.dispose(); this.cv.width = this.cv.height = 0; }
}
