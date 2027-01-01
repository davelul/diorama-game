/**
 * The star script, cut into stone and filled with light: one mesh, one draw call, for everything in a level that is written.
 *   const r = new Runes({ hue: '#5ff0e0' });
 *   r.ring(x, y, z, 1.1, 0);                 the wheel of ten signs at every wonder: where you stand to use it. Channel 0 = how ready it is, filling clockwise
 *   r.glyph(3, 0.3, place, { ch: 1, t: 0.4 }) one sign; `place` lays a flat x/y on the stone; it lights up when its channel passes t
 *   group.add(r.build());    each frame: r.fill[0] = 0..1; r.tick(t, night)
 * Out, it is a cut in the stone: dark and calm. The light that fills it runs ahead with a bright front and then burns evenly.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { GLYPHS } from '@/view/hearth';
import type { V3 } from '@/kit';
export { GLYPHS } from '@/view/hearth';

type V2 = [number, number];
type Place = (x: number, y: number) => V3;
export interface Sign { /** which of the four channels lights it */ ch?: number; /** 0..1: when it lights up; a pair runs along the stroke */ t?: number | [number, number]; /** width of the stroke */ w?: number; /** how bright, default 1. Below 0 it is the glow round a stroke: soft at the edges, and nothing at all until it is lit */ k?: number }
export class Runes {
  /** how far the light has come in each channel, 0..1 */ readonly fill = new THREE.Vector4(0, 0, 0, 0);
  /** a surge of brightness over a whole channel, 0..1 */ readonly surge = new THREE.Vector4(0, 0, 0, 0);
  private p: number[] = []; private a: number[] = []; private m: THREE.ShaderMaterial | null = null; private mesh: THREE.Mesh | null = null;
  constructor(private o: { /** colour of the light */ hue?: string; /** the cut when it is dark */ cut?: string; /** how far the light of each channel rises out of its stone when it burns: over a flood it floats */ lift?: [number, number, number, number] } = {}) {}
  private quad(A: V2, B: V2, w: number, place: Place, s: Sign): void {
    const d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, h = w * 0.5, ux = ((B[0] - A[0]) / d) * h, uy = ((B[1] - A[1]) / d) * h, t = s.t ?? 0, t0 = typeof t === 'number' ? t : t[0], t1 = typeof t === 'number' ? t : t[1], ch = s.ch ?? 0, k = s.k ?? 1;
    const q: [V3, number, number][] = [[place(A[0] - ux - uy, A[1] - uy + ux), 1, t0], [place(A[0] - ux + uy, A[1] - uy - ux), -1, t0], [place(B[0] + ux + uy, B[1] + uy - ux), -1, t1], [place(B[0] + ux - uy, B[1] + uy + ux), 1, t1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[i][0]); this.a.push(q[i][1], q[i][2], ch, k); }
  }
  /** lines through points, flat, laid down by `place` */
  line(pts: V2[], place: Place, s: Sign = {}): this { const n = pts.length - 1, t = s.t ?? 0; for (let i = 0; i < n; i++) this.quad(pts[i], pts[i + 1], s.w ?? 0.05, place, typeof t === 'number' ? s : { ...s, t: [t[0] + ((t[1] - t[0]) * i) / n, t[0] + ((t[1] - t[0]) * (i + 1)) / n] }); return this; }
  glyph(n: number, size: number, place: Place, s: Sign = {}): this { for (const l of GLYPHS[((n % 10) + 10) % 10]) this.line(l.map(([x, y]): V2 => [x * size, y * size]), place, { w: size * 0.13, ...s }); return this; }
  /** ten signs in a wheel between two hoops, flat on the ground. The first stands away from the viewer, and it fills clockwise as seen from above */
  ring(x: number, y: number, z: number, R: number, ch = 0, from = 0): this {
    const at = (r: number, a: number): V3 => [x + Math.sin(a) * r, y, z - Math.cos(a) * r], n = 48; for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * 6.2832, c = Math.cos(a), q = Math.sin(a), r = R * 0.70; this.glyph(i + from, R * 0.36, (u, v) => [x + q * (r + v) + c * u, y, z - c * (r + v) + q * u], { ch, t: (i + 0.5) / 10 * 0.92, w: R * 0.055 }); }
    for (const [r, w] of [[0.95, 0.045], [0.46, 0.035]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; this.quad([a * r, 0], [b * r, 0], w * R, (u, v) => at(R * r + v, u / r), { ch, t: [(i / n) * 0.92, ((i + 1) / n) * 0.92] }); }
    return this.glyph(0, R * 0.44, (u, v) => [x + u, y, z - v], { ch, t: 0.97, w: R * 0.05 });
  }
  get empty(): boolean { return !this.p.length; }
  build(): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(this.a, 4)); g.computeBoundingSphere(); const c = (s: string): THREE.IUniform => ({ value: new THREE.Color(s) });
    this.m = new THREE.ShaderMaterial({ name: 'runes', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      uniforms: { uTime: U.uTime, uNight: U.uNight, uFill: { value: this.fill }, uSurge: { value: this.surge }, uHue: c(this.o.hue ?? '#58ecdc'), uCut: c(this.o.cut ?? '#3c5a5e'), uLift: { value: new THREE.Vector4(...(this.o.lift ?? [0, 0, 0, 0])) } },
      vertexShader: /* glsl */`attribute vec4 aR; uniform vec4 uFill, uSurge, uLift; varying vec4 vR; varying float vS, vF; void main(){ vR = aR; int c = int(aR.z + 0.5); vF = c == 0 ? uFill.x : c == 1 ? uFill.y : c == 2 ? uFill.z : uFill.w; vS = c == 0 ? uSurge.x : c == 1 ? uSurge.y : c == 2 ? uSurge.z : uSurge.w; vec3 p = position; p.y += (c == 0 ? uLift.x : c == 1 ? uLift.y : c == 2 ? uLift.z : uLift.w) * smoothstep(aR.y, aR.y + 0.10, vF * 1.04); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`uniform vec3 uHue, uCut; uniform float uTime, uNight; varying vec4 vR; varying float vS, vF;
        void main(){ float e = abs(vR.x), px = fwidth(vR.x) * 1.2, body = smoothstep(1.0, 1.0 - px, e), t = vR.y; float on = smoothstep(t - 0.005, t + 0.035, vF * 1.04), front = on * smoothstep(0.16, 0.0, vF * 1.04 - t) * step(vF, 0.999);
          float heart = smoothstep(0.55 + px, 0.55 - px, e), beat = 0.9 + 0.1 * sin(uTime * 1.7 - t * 9.0), gain = mix(1.25, 0.95, uNight) * abs(vR.w) * beat * (1.0 + 1.3 * vS + 1.2 * front);
          vec3 lit = mix(uHue, mix(uHue, vec3(1.0), 0.72), heart) * gain, cut = uCut * mix(0.62, 0.16, uNight); float a = body * mix(0.42, 0.96, on); if (vR.w < 0.0) { a = on * (1.0 - e) * (1.0 - e) * 0.62; lit = uHue * gain; } gl_FragColor = vec4(mix(cut, lit, on) * a, a); }` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.name = 'runes'; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 2; this.mesh.userData.noFit = true; return this.mesh;
  }
  dispose(): void { this.mesh?.geometry.dispose(); this.m?.dispose(); }
}
/** How ready a wonder is, for its ring of signs. The game tells a level when it warns, works and rests, not how long it has left, so the rest is counted here; should `p` ever come as 0..1 in rest, it is taken as it stands. */
export class Ready {
  /** 0..1 */ k: number; private was: 'warn' | 'active' | 'idle' = 'idle'; private left = 0; private told = false;
  constructor(private cd: number, first = 0) { this.left = first; this.k = cd > 0 ? 1 - first / cd : 1; }
  on(phase: 'warn' | 'active' | 'idle', p: number): void { if (phase === 'idle') { if (this.was === 'active') this.left = this.cd; if (p >= 0) { this.told = true; this.k = p; } } else this.told = false; this.was = phase; }
  update(dt: number): number { if (this.was !== 'idle') this.k = Math.max(0, this.k - dt * 1.6); else if (!this.told) { this.left = Math.max(0, this.left - dt); this.k = this.cd > 0 ? 1 - this.left / this.cd : 1; } return this.k; }
}
