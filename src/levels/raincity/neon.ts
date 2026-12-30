/** Neon, bent by hand: glass tubes with a flat band of colour round them, one mesh for all signs. They come on one after the other at dusk; raindrops fall in turn. Teal and coral, a little amber. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { LAYER } from '@/render/shared';
import { box, tube, type Batch, type V3 } from '@/kit';
import { CORNER, HOUSES, TERRACES, pavement } from './plan';
import type { Glow, Proxy } from './glow';

export const CORAL = '#ff5546', TEAL = '#25e6cf', AMBER = '#ffb040', ROSE = '#ff6aa8';
type P = [number, number];
const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number, n = 12): P[] => Array.from({ length: n + 1 }, (_, k): P => { const t = ((a + ((b - a) * k) / n) * Math.PI) / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
/** letters on a 0..1 by 0..1 field, y up */
const ABC: Record<string, P[][]> = {
  K: [[[0.12, 0], [0.12, 1]], [[0.86, 1], [0.14, 0.44]], [[0.36, 0.6], [0.88, 0]]], I: [[[0.5, 0], [0.5, 1]]], N: [[[0.12, 0], [0.12, 1], [0.88, 0], [0.88, 1]]], O: [arc(0.5, 0.5, 0.4, 0.5, 90, 450, 20)], H: [[[0.12, 0], [0.12, 1]], [[0.88, 0], [0.88, 1]], [[0.12, 0.5], [0.88, 0.5]]],
  T: [[[0.06, 1], [0.94, 1]], [[0.5, 1], [0.5, 0]]], E: [[[0.86, 1], [0.14, 1], [0.14, 0], [0.86, 0]], [[0.14, 0.52], [0.72, 0.52]]], L: [[[0.14, 1], [0.14, 0], [0.84, 0]]], S: [[...arc(0.5, 0.74, 0.35, 0.26, 20, 270, 10), ...arc(0.5, 0.24, 0.37, 0.24, 90, -160, 10)]], U: [[[0.12, 1], [0.12, 0.36], ...arc(0.5, 0.36, 0.38, 0.36, 180, 360, 10), [0.88, 1]]], P: [[[0.14, 0], [0.14, 1], [0.5, 1], ...arc(0.52, 0.74, 0.34, 0.26, 90, -90, 8), [0.14, 0.48]]],
  B: [[[0.14, 0], [0.14, 1], [0.5, 1], ...arc(0.5, 0.76, 0.32, 0.24, 90, -90, 8), [0.14, 0.52]], [[0.5, 0.52], ...arc(0.52, 0.26, 0.36, 0.26, 90, -90, 8), [0.14, 0]]], A: [[[0.06, 0], [0.5, 1], [0.94, 0]], [[0.24, 0.36], [0.76, 0.36]]], D: [[[0.14, 0], [0.14, 1], [0.4, 1], ...arc(0.4, 0.5, 0.48, 0.5, 90, -90, 12), [0.14, 0]]],
};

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
  /** a word, letters side by side or one below the other; x, y = middle */
  word(t: string, x: number, y: number, h: number, color: string, o: { down?: boolean; wake?: number; gap?: number } = {}): void { const w = h * 0.72, step = o.down ? h * (1 + (o.gap ?? 0.28)) : w * (1 + (o.gap ?? 0.34)), n = t.length; [...t].forEach((ch, k) => { const cx = o.down ? x : x + (k - (n - 1) / 2) * step, cy = o.down ? y - (k - (n - 1) / 2) * step : y; for (const s of ABC[ch] ?? []) this.line(s.map(([u, v]): P => [cx + (u - 0.5) * w, cy + (v - 0.5) * h]), color, (o.wake ?? 0.4) + k * 0.02, 0, h * 0.062); }); }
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
  const n = new Neon(b, proxy, glow), dark = '#23304a', back = (w: number, h: number, frame: string): void => { b.add(box(w, h, 0.16, { bevel: 0.05 }), 'wood.paint', { at: [0, 0, -0.06], color: dark }); b.add(box(w + 0.12, h + 0.12, 0.1, { bevel: 0.04 }), 'wood.paint', { at: [0, 0, -0.1], color: frame }); };
  // the umbrella over the corner house: the town's own sign, on a scaffold on the roof
  b.at([CORNER.x + 0.2, CORNER.h + 0.75, CORNER.z + CORNER.d / 2 - 0.55], [-0.30, 0, 0], () => {
    for (const x of [-1.5, 0, 1.5]) { b.add(box(0.1, 2.3, 0.1, { bevel: 0.02 }), 'iron', { at: [x, 0.35, -0.12], color: '#3a4a60' }); } for (const y of [-0.35, 0.85]) b.add(box(4.0, 0.08, 0.08, { bevel: 0.02 }), 'iron', { at: [0, y, -0.14], color: '#3a4a60' });
    const R = 1.75, y0 = 0.62, rim: P[] = []; for (let k = 0; k < 4; k++) { const a = -R + (k * R) / 2; rim.push(...arc(a + R / 4, y0, R / 4, 0.17, 180, 0, 6)); } n.line([...arc(0, y0, R, 1.2, 0, 180, 20), ...rim.slice(1)], CORAL, 0.3, 0, 0.07);
    for (const s of [-1, 1]) n.line(Array.from({ length: 9 }, (_, k): P => { const t = k / 8; return [s * (R / 2) * Math.sin((t * Math.PI) / 2), y0 + 1.2 - 1.14 * (1 - Math.cos((t * Math.PI) / 2))]; }), CORAL, 0.3, 0, 0.05); n.line([[0, y0 + 1.42], [0, -0.55], ...arc(-0.24, -0.55, 0.24, 0.26, 0, -180, 8)], TEAL, 0.34, 0, 0.065);
    [[-2.35, 1.5], [-2.0, 0.55], [2.05, 0.6], [2.4, 1.55], [-1.15, -0.25], [1.2, -0.3]].forEach(([x, y], k) => n.line([[x, y + 0.36], [x + 0.13, y + 0.06], ...arc(x, y, 0.13, 0.13, 0, -180, 6), [x, y + 0.36]], TEAL, 0.36, 0.1 + k * 0.16, 0.04)); n.lamp(CORAL, 22, 11, [0, 0, 1], [0, 0.9, 0.8]);
  });
  // a fish on the front of the fish hall
  { const t = TERRACES[0]; b.at([t.x + 1.15, 1.2, t.z + t.hz + 0.09], 0, () => { n.line([...arc(0, 0, 0.62, 0.3, 158, -158, 20), [-0.98, -0.3], [-0.86, 0], [-0.98, 0.3], [-0.575, 0.11]], TEAL, 0.32, 0, 0.045); n.line(arc(0.3, 0.07, 0.05, 0.05, 0, 360, 8), AMBER, 0.34, 0, 0.03); n.line(arc(0.05, 0, 0.12, 0.2, 60, -60, 6), TEAL, 0.32, 0, 0.03); n.lamp(TEAL, 9, 6, [0, 0, 1]); }); }
  // blade signs on the east side look down the street, toward the viewer
  { const y = pavement(27, -3); for (const [z, word, c, f, h, yy] of [[-2.55, 'KINO', CORAL, TEAL, 0.62, 3.0], [-11.0, 'HOTELL', TEAL, CORAL, 0.52, 3.9]] as [number, string, string, string, number, number][]) { const H = word.length * h * 1.28 + 0.36; b.at([26.55, y + yy, z], 0, () => { back(0.86, H, '#3f5878'); n.word(word, 0, 0, h, c, { down: true, wake: 0.38 }); const e = 0.36, q = H / 2 - 0.08; n.line([[-e, -q], [e, -q], [e, q], [-e, q], [-e, -q]], f, 0.42, 0, 0.03); for (const s of [-1, 1]) b.add(box(0.5, 0.07, 0.07, { bevel: 0 }), 'iron', { at: [0.55, s * (q - 0.3), -0.08], color: '#3a4a60' }); n.lamp(c, 14, 9, [0, 0, 1]); }); } }
  // the bath house by the canal, with its three curls of steam
  { const h = HOUSES.find((q) => q.id === 'w4')!, z = h.z + h.d / 2 + 0.1; b.at([h.x, 3.15, z], 0, () => { back(2.5, 0.86, '#3f5878'); n.word('BAD', 0.42, 0, 0.5, ROSE, { wake: 0.36 }); for (const k of [-1, 0, 1]) n.line(Array.from({ length: 9 }, (_, j): P => [-0.82 + k * 0.17 + 0.05 * Math.sin(j * 0.85), -0.24 + j * 0.06]), TEAL, 0.4, 0, 0.032); n.lamp(ROSE, 12, 8, [0, 0, 1]); }); }
  // soup on the front
  b.at([-4.3, 2.55, 22.05], 0, () => { back(2.0, 0.66, '#3f5878'); n.word('SUPPE', 0, 0, 0.38, AMBER, { wake: 0.35, gap: 0.24 }); for (const s of [-1, 1]) b.add(box(0.07, 0.9, 0.07, { bevel: 0 }), 'iron', { at: [s * 0.8, -0.6, -0.1], color: '#3a4a60' }); n.lamp(AMBER, 8, 6, [0, 0, 1]); });
  return n;
}
