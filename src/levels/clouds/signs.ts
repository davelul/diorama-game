/** Everything with letters on it, painted on one sheet, in the language of whoever is looking. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { onLang, tr, type L } from '@/core/i18n';
import type { Batch } from '@/kit';

const PX = 300, SIZE = 1024, FONT = '"Besley Variable", "Besley", Georgia, serif';
/** size is a share of the board's height, y from the top */
export interface Line { t: L; y: number; size: number; weight?: number }
interface Board { w: number; h: number; bg: string; fg: string; lines: Line[]; rect: [number, number, number, number]; edge?: string; draw?: (g: CanvasRenderingContext2D, w: number, h: number) => void }
export class Signs {
  private cv = document.createElement('canvas'); private g: CanvasRenderingContext2D; private tex: THREE.CanvasTexture; private boards: Board[] = []; private x = 4; private y = 4; private row = 0; private p: number[] = []; private n: number[] = []; private u: number[] = []; private e: number[] = []; private i: number[] = []; private off: () => void; private geo = new THREE.BufferGeometry(); private mat: THREE.MeshStandardMaterial;
  constructor() {
    this.cv.width = this.cv.height = SIZE; this.g = this.cv.getContext('2d')!; const t = (this.tex = new THREE.CanvasTexture(this.cv)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; this.off = onLang(() => this.paint());
    this.mat = patchMaterial(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), { key: 'cloud-sign', vertexPars: 'attribute float aGlowS; varying float vGlowS;', vertexPos: 'vGlowS = aGlowS;', fragPars: 'varying float vGlowS;', fragEmissive: 'totalEmissiveRadiance += diffuseColor.rgb*vGlowS*uNight;' }); this.mat.name = 'cloud-signs';
  }
  /** a board in the batch's current frame, centre at `at`, facing +Z */
  add(b: Batch, w: number, h: number, bg: string, fg: string, lines: Line[], o: { at?: [number, number, number]; rot?: number | [number, number, number]; glow?: number; edge?: string; draw?: Board['draw'] } = {}): void {
    const pw = Math.ceil(w * PX), ph = Math.ceil(h * PX); if (this.x + pw + 4 > SIZE) { this.x = 4; this.y += this.row + 6; this.row = 0; } if (this.y + ph > SIZE) { console.warn('[v] clouds: sign sheet is full'); return; } const r: Board['rect'] = [this.x, this.y, pw, ph]; this.x += pw + 6; this.row = Math.max(this.row, ph); this.boards.push({ w, h, bg, fg, lines, rect: r, edge: o.edge, draw: o.draw });
    b.at(o.at ?? [0, 0, 0], o.rot ?? 0, () => { const m = b.matrix, v = new THREE.Vector3(), n = new THREE.Vector3(m.elements[8], m.elements[9], m.elements[10]).normalize(), k = this.p.length / 3; for (const [x, y, s, t] of [[-w / 2, -h / 2, r[0], r[1] + ph], [w / 2, -h / 2, r[0] + pw, r[1] + ph], [w / 2, h / 2, r[0] + pw, r[1]], [-w / 2, h / 2, r[0], r[1]]]) { v.set(x, y, 0).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(s / SIZE, t / SIZE); this.e.push(o.glow ?? 0.12); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  }
  private paint(): void {
    const g = this.g; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const b of this.boards) { const [x, y, w, h] = b.rect; g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip(); g.translate(x, y); g.fillStyle = b.bg; g.fillRect(-2, -2, w + 4, h + 4); if (b.edge) { g.strokeStyle = b.edge; g.lineWidth = 2.5; g.strokeRect(6, 6, w - 12, h - 12); } b.draw?.(g, w, h); g.fillStyle = b.fg; for (const l of b.lines) { const s = tr(l.t); let px = l.size * h; g.font = `${l.weight ?? 600} ${px}px ${FONT}`; const m = g.measureText(s).width, room = w * 0.82; if (m > room) { px *= room / m; g.font = `${l.weight ?? 600} ${px}px ${FONT}`; } g.fillText(s, w / 2, l.y * h); } g.restore(); } this.tex.needsUpdate = true;
  }
  build(): THREE.Mesh {
    this.paint(); void document.fonts?.load(`600 40px ${FONT}`).then(() => this.paint()).catch(() => undefined);
    const g = this.geo; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aGlowS', new THREE.Float32BufferAttribute(this.e, 1)); g.setIndex(this.i); const o = new THREE.Mesh(g, this.mat); o.name = 'signs'; o.receiveShadow = true; return o;
  }
  dispose(): void { this.off(); this.geo.dispose(); this.tex.dispose(); this.mat.dispose(); }
}
