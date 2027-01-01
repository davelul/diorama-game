/** Signs of light: runes and pictures bent out of bright glass with a flat band of colour round them, one mesh for the whole town. They wake one after the other at dusk. Pink and blue, a little amber. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { LAYER } from '@/render/shared';
import { box, tube, type Batch, type V3 } from '@/kit';
import { CORNER, HOUSES, TERRACES, pavement } from './plan';
import type { Glow, Proxy } from './glow';
import { arc, lines, type Mark } from './runes';

export const CORAL = '#ff4f9a', TEAL = '#35c8ff', AMBER = '#ffb040', ROSE = '#ff7ac8';
type P = [number, number];
export class Neon {
  private p: number[] = []; private c: number[] = []; private q: number[] = []; private i: number[] = []; private fp: number[] = []; private fc: number[] = []; private fq: number[] = []; private fi: number[] = [];
  constructor(private b: Batch, private proxy: Proxy, private glow: Glow[]) {}
  /** a bent tube in the batch's current frame, drawn in its xy plane. wake 0..1 = when at dusk it comes on; beat 0 = steady, else its place in a cycle */
  line(pts: P[], color: string, wake = 0.4, beat = 0, r = 0.045): void {
    const m = this.b.matrix, col = new THREE.Color(color), v = new THREE.Vector3(), g = tube(pts.map(([x, y]): V3 => [x, y, 0.06]), r, { around: 6, smooth: false }) as unknown as { p: number[]; i: number[] }, n0 = this.p.length / 3;
    for (let k = 0; k < g.p.length; k += 3) { v.set(g.p[k], g.p[k + 1], g.p[k + 2]).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b); this.q.push(wake, beat); } for (const k of g.i) this.i.push(k + n0);
    // the band of light round it, and what the wet street sees
    const w = r * 4.6; for (let k = 0; k < pts.length - 1; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], L = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / L, ty = (by - ay) / L, n = this.fp.length / 3; const e = w * 0.5; for (const [x, y, s] of [[ax - tx * e - ty * w, ay - ty * e + tx * w, 1], [ax - tx * e + ty * w, ay - ty * e - tx * w, -1], [bx + tx * e + ty * w, by + ty * e - tx * w, -1], [bx + tx * e - ty * w, by + ty * e + tx * w, 1]]) { v.set(x, y, 0.05).applyMatrix4(m); this.fp.push(v.x, v.y, v.z); this.fc.push(col.r, col.g, col.b); this.fq.push(wake, beat, s); } this.fi.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const c = [[x0 - 0.05, y0 - 0.05], [x1 + 0.05, y0 - 0.05], [x1 + 0.05, y1 + 0.05], [x0 - 0.05, y1 + 0.05]].map(([x, y]) => v.set(x, y, 0.08).applyMatrix4(m).toArray()); if (x1 - x0 + y1 - y0 > 0.25) this.proxy.quad(c[0], c[1], c[2], c[3], color, 1.5);
  }
  /** one mark of the star script or a picture (runes.ts), h high, middle at x, y */
  mark(m: Mark, x: number, y: number, h: number, color: string, wake = 0.4, r = h * 0.06): void { for (const l of lines(m)) this.line(l.map(([u, v]): P => [x + u * h, y + v * h]), color, wake, 0, r); }
  lamp(color: string, i: number, r: number, n?: V3, at: V3 = [0, 0, 0.6]): void { const p = this.b.point(at); this.glow.push({ x: p[0], y: p[1], z: p[2], color, i, r, n }); }
  build(): THREE.Group {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.q, 2)); g.setIndex(this.i); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(this.fp, 3)); f.setAttribute('aCol', new THREE.Float32BufferAttribute(this.fc, 3)); f.setAttribute('aQ', new THREE.Float32BufferAttribute(this.fq, 3)); f.setIndex(this.fi);
    const on = 'float on(vec2 q){ float k = smoothstep(q.x, q.x + 0.05, uNight); if (q.y > 0.0) { float f = fract(uTime*0.45 - q.y); k *= 0.12 + 0.88*smoothstep(0.0, 0.06, f)*smoothstep(0.62, 0.45, f); } return k; }', uniforms = { uNight: U.uNight, uTime: U.uTime };
    const glass = new THREE.ShaderMaterial({ name: 'neon', uniforms, vertexShader: `attribute vec3 aCol; attribute vec2 aQ; uniform float uNight, uTime; varying vec3 vC; ${on} void main(){ float k = on(aQ); vC = mix(mix(aCol, vec3(0.75), 0.55)*0.62, mix(aCol, vec3(1.0), 0.45)*1.9, k); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }' });
    const band = new THREE.ShaderMaterial({ name: 'neon-band', uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `attribute vec3 aCol; attribute vec3 aQ; uniform float uNight, uTime; varying vec3 vC; varying float vS; ${on} void main(){ vC = aCol*on(aQ.xy); vS = aQ.z; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`, fragmentShader: 'varying vec3 vC; varying float vS; void main(){ float r = abs(vS), w = max(fwidth(vS), 0.01); gl_FragColor = vec4(vC*(0.34*smoothstep(1.0, 1.0 - w*2.0, r) + 0.42*smoothstep(0.52 + w, 0.52 - w, r)), 0.0); }' });
    const a = new THREE.Mesh(g, glass), o = new THREE.Mesh(f, band); o.layers.set(LAYER.FX); a.name = 'neon'; o.name = 'neon-band'; const G = new THREE.Group(); G.add(a, o); return G;
  }
}

/** every sign in town */
export function neon(b: Batch, proxy: Proxy, glow: Glow[]): Neon {
  const n = new Neon(b, proxy, glow), dark = '#1f2848', trim = '#c89a4a', back = (w: number, h: number): void => { b.add(box(w, h, 0.16, { bevel: 0.05 }), 'lacquer', { at: [0, 0, -0.06], color: dark }); b.add(box(w + 0.14, h + 0.14, 0.1, { bevel: 0.05 }), 'gold', { at: [0, 0, -0.1], color: trim }); for (const s of [-1, 1]) b.add(box(w + 0.34, 0.09, 0.2, { bevel: 0.03 }), 'lacquer', { at: [0, s * (h / 2 + 0.08), -0.08], color: '#8c2c3c' }); };
  // over the corner house: the dragon that brought the rain, chasing its pearl along the roof
  b.at([CORNER.x + 0.5, CORNER.h + 0.95, CORNER.z + CORNER.d / 2 - 0.55], [-0.34, 0, 0], () => {
    for (const x of [-2.9, -1.1, 0.7, 2.5]) b.add(box(0.1, 2.0, 0.1, { bevel: 0.02 }), 'iron', { at: [x, 0.3, -0.14], color: '#2c3a5c' }); b.add(box(6.4, 0.08, 0.08, { bevel: 0.02 }), 'iron', { at: [-0.2, 0.1, -0.16], color: '#2c3a5c' });
    const C = (t: number): P => [-3.5 + 5.2 * t + 0.26 * Math.sin(t * 12.6), 0.78 + (0.30 + 0.34 * t) * Math.sin(t * 13.2 + 0.6)], W = (t: number): number => 0.05 + 0.23 * Math.sin(Math.PI * Math.min(1, 0.10 + t * 0.72)), side = (s: number, k = 1): P[] => Array.from({ length: 41 }, (_, i): P => { const t = i / 40, [x, y] = C(t), [u, v] = C(t + 0.01), L = Math.hypot(u - x, v - y); return [x - ((v - y) / L) * W(t) * s * k, y + ((u - x) / L) * W(t) * s * k]; });
    n.line(side(1), CORAL, 0.3, 0, 0.062); n.line(side(-1), CORAL, 0.3, 0, 0.062); // a crest of flames along the back
    for (let i = 2; i < 19; i++) { const t = i / 20, [x, y] = side(1)[i * 2], [u, v] = C(t + 0.02), [q, r] = C(t), L = Math.hypot(u - q, v - r), tx = (u - q) / L, ty = (v - r) / L, h = 0.15 + 0.14 * t; n.line([[x - tx * 0.05, y - ty * 0.05], [x - ty * h - tx * 0.17, y + tx * h - ty * 0.17], [x + tx * 0.11, y + ty * 0.11]], TEAL, 0.33, 0, 0.036); }
    for (const t of [0.34, 0.72]) { const [x, y] = side(-1)[Math.round(t * 40)]; n.line([[x - 0.1, y + 0.05], [x + 0.06, y - 0.26], [x + 0.34, y - 0.30]], CORAL, 0.32, 0, 0.05); for (const q of [0.16, 0, -0.16]) n.line([[x + 0.34, y - 0.30], [x + 0.52, y - 0.30 + q]], CORAL, 0.32, 0, 0.034); }
    { const [x, y] = C(1); b.at([x + 0.16, y + 0.02, 0], [0, 0, 0.16], () => { // the head, mouth open
      n.line([[-0.2, 0.28], [0.06, 0.42], [0.34, 0.40], [0.52, 0.24], [0.84, 0.20], [0.98, 0.28], [1.04, 0.12], [0.88, 0.02], [0.46, 0.0], [0.34, -0.10], [0.52, -0.20], [0.82, -0.14], [0.90, -0.24], [0.56, -0.38], [0.16, -0.34], [-0.16, -0.18]], CORAL, 0.28, 0, 0.062);
      n.line(arc(0.36, 0.22, 0.06, 0.05, 0, 360, 8), AMBER, 0.28, 0, 0.04); for (const q of [0, 0.17]) n.line([[0.04 - q, 0.44], [-0.20 - q, 0.78], [-0.54 - q, 0.90]], TEAL, 0.3, 0, 0.05); n.line([[0.94, 0.08], [1.22, -0.06], [1.20, -0.36], [1.42, -0.44]], TEAL, 0.31, 0, 0.034); n.line([[0.88, 0.24], [1.16, 0.46], [1.42, 0.40], [1.56, 0.56]], TEAL, 0.31, 0, 0.034);
      for (const [y2, l] of [[0.22, 0.52], [0.0, 0.66], [-0.2, 0.5]]) n.line([[-0.1, y2], [-0.1 - l * 0.5, y2 + 0.13], [-0.1 - l, y2 - 0.03]], TEAL, 0.31, 0, 0.038); }); }
    b.at([3.95, 1.05, 0], 0, () => { n.line(arc(0, 0, 0.27, 0.27, 0, 360, 16), AMBER, 0.26, 0, 0.06); n.line(arc(0.02, 0.02, 0.11, 0.11, 30, 250, 8), AMBER, 0.26, 0, 0.034); for (const [q, h] of [[-0.2, 0.34], [0, 0.52], [0.2, 0.34]]) n.line([[q - 0.05, 0.34], [q * 1.25, 0.34 + h]], TEAL, 0.3, 0.1 + Math.abs(q), 0.04); });
    for (const [x, y, f] of [[-3.3, -0.35, 1], [0.1, -0.42, -1], [3.0, -0.3, 1]]) n.line([[x - 0.55 * f, y - 0.16], ...arc(x - 0.12 * f, y, 0.28, 0.22, f > 0 ? 200 : -20, f > 0 ? 0 : 180, 8), ...arc(x + 0.06 * f, y, 0.11, 0.1, f > 0 ? 0 : 180, f > 0 ? -220 : 400, 7)], TEAL, 0.36, 0, 0.042);
    n.lamp(CORAL, 24, 12, [0, 0, 1], [0, 0.9, 0.8]); n.lamp(TEAL, 12, 9, [0, 0, 1], [3.4, 0.9, 0.8]);
  });
  // a fish on the front of the fish hall
  { const t = TERRACES[0]; b.at([t.x + 1.15, 1.2, t.z + t.hz + 0.09], 0, () => { n.mark('fish', 0.1, 0, 1.5, TEAL, 0.32, 0.042); n.lamp(TEAL, 9, 6, [0, 0, 1]); }); }
  // standing signs on the east side look down the street, toward the viewer: the observatory and the inn
  { const y = pavement(27, -3); for (const [z, marks, c, f, h, yy] of [[-2.55, ['star', 3, 8, 'moon'], CORAL, TEAL, 0.66, 3.0], [-11.0, ['moon', 1, 'key', 5, 'bowl'], TEAL, CORAL, 0.60, 3.9]] as [number, Mark[], string, string, number, number][]) { const H = marks.length * h * 1.24 + 0.3; b.at([26.55, y + yy, z], 0, () => { back(0.86, H); marks.forEach((m, k) => n.mark(m, 0, ((marks.length - 1) / 2 - k) * h * 1.24, h * 0.9, k % 2 ? f : c, 0.38 + k * 0.02)); const e = 0.36, q = H / 2 - 0.06; n.line([[-e, -q], [e, -q], [e, q], [-e, q], [-e, -q]], f, 0.42, 0, 0.026); for (const s of [-1, 1]) b.add(box(0.5, 0.07, 0.07, { bevel: 0 }), 'iron', { at: [0.55, s * (q - 0.3), -0.08], color: '#2c3a5c' }); n.lamp(c, 14, 9, [0, 0, 1]); }); } }
  // the bath house by the canal: a tub and its steam between two drops
  { const h = HOUSES.find((q) => q.id === 'w4')!, z = h.z + h.d / 2 + 0.1; b.at([h.x, 3.15, z], 0, () => { back(2.5, 0.92); n.mark('bowl', 0, 0.03, 0.8, ROSE, 0.36, 0.045); for (const s of [-1, 1]) n.mark('drop', s * 0.84, 0, 0.58, TEAL, 0.4, 0.036); n.lamp(ROSE, 12, 8, [0, 0, 1]); }); }
  return n;
}
