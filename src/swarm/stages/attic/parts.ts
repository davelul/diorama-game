/** What the whole palace is built of: its colours, columns, crescents, and the one shader behind everything that is a mirror or a way through. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { Batch, ball, box, cyl, extrude, lathe, ring, sheet, stone, type V2, type V3 } from '@/kit';
import { Rng } from '@/core/rng';
import { smooth } from '@/core/math';
import type { Skin } from '../kit/runes';

/** moonlight is blue, and would make white stone blue and gold grey: so both keep a little light of their own after dark */
export const PALE: Skin = ['marble', { emissive: 0.26, night: 0.9 }], GLD: Skin = ['gold', { emissive: 0.62, night: 0.85 }], ARGENT: Skin = ['steel', { emissive: 0.30, night: 0.9 }];
export const MARBLE = '#efe9fb', SHADE = '#c6bfe6', NIGHT = '#4657b4', ROOF = '#4a62d6', GOLD = '#f0c25c', WARM = '#ffd488', SILVER = '#e2e8ff', ROSE = '#f0a8d8', VIOLET = '#7a62d8';
const N = { top: 'none' } as const;
/** a waxing moon with its points up, standing on y = 0, facing ±Z */
export function crescent(b: Batch, s: number, surface: Skin = GLD, color = GOLD): void { const o: V2[] = [], n = 14, a0 = 0.62; for (let k = 0; k <= n; k++) { const a = Math.PI / 2 + a0 + (k / n) * (2 * Math.PI - 2 * a0); o.push([Math.cos(a), Math.sin(a) + 1]); } for (let k = n - 1; k > 0; k--) { const a = Math.PI / 2 + 0.98 + (k / n) * (2 * Math.PI - 1.96); o.push([Math.cos(a) * 0.74, Math.sin(a) * 0.74 + 1.28]); } b.add(extrude(o, 0.26, { bevel: 0.05 }).scale(s, s, s), surface, { color, ...N }); }
export interface Shaft { /** full height, and how much of it is left standing */ h: number; left?: number; r?: number; color?: string }
/** a column: fluted, with a gold collar and a flower of a capital; or what is left of one */
export function column(b: Batch, at: V3, o: Shaft): void {
  const r = o.r ?? 1.0, whole = (o.left ?? 1) >= 1, H = o.h * Math.min(1, o.left ?? 1), col = o.color ?? MARBLE, R = new Rng('col' + at[0] + at[2]), cut = R.range(0, 6.28); b.at(at, 0, () => {
    b.add(box(r * 2.9, 0.5, r * 2.9, { bevel: 0.07 }), PALE, { at: [0, 0.25, 0], color: SHADE, ...N }); b.add(lathe([[0, 0], [r * 1.34, 0], [r * 1.38, 0.18], [r * 1.16, 0.36], [r * 1.22, 0.56], [r * 1.04, 0.74], [0, 0.74]], 18), PALE, { at: [0, 0.5, 0], color: col, ...N }); b.add(ring(r * 1.10, 0.09 * r, 20, 6), GLD, { at: [0, 1.28, 0], color: GOLD, ...N });
    const y0 = 1.2, y1 = whole ? H - 1.9 * r : H, rad = (v: number): number => r * (1 - 0.14 * v * (y1 / o.h)); b.add(sheet(48, whole ? 5 : 8, (u, v) => { const a = -u * 6.2832, fl = 1 - 0.055 * (0.5 + 0.5 * Math.cos(a * 12)), q = rad(v) * fl, top = whole ? y1 : y1 - 0.9 * r * (0.5 + 0.5 * Math.cos(a - cut)) - 0.35 * r * Math.abs(Math.sin(a * 2.5)); return [Math.cos(a) * q, y0 + (top - y0) * v, Math.sin(a) * q]; }, { closedU: true }), PALE, { color: col, ...N });
    if (!whole) { b.add(ball(r * 0.90, 12, 0.5), PALE, { at: [0, y1 - 0.75 * r, 0], rot: [0.35 * Math.sin(cut), 0, -0.35 * Math.cos(cut)], color: SHADE, ...N }); for (let k = 0; k < 3; k++) { const a = cut + k * 1.3; b.add(stone(r * 0.9, r * 0.6, r * 0.7, { rng: R, round: 0.15 }), PALE, { at: [Math.cos(a) * r * 1.9, 0.14, Math.sin(a) * r * 1.9], rot: a, color: k % 2 ? MARBLE : SHADE, ...N }); } return; }
    b.add(ring(rad(1) * 1.06, 0.11 * r, 20, 6), GLD, { at: [0, y1, 0], color: GOLD, ...N }); capital(b, [0, y1 + 0.02, 0], r); });
}
/** the flower on top: eight petals that carry a slab. 1.9 r high */
export function capital(b: Batch, at: V3, r: number): void { b.at(at, 0, () => { b.add(lathe([[0, 0], [r * 0.84, 0], [r * 0.92, r * 0.5], [r * 1.30, r * 1.15], [r * 1.50, r * 1.35], [0, r * 1.35]], 16), PALE, { color: MARBLE, ...N }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.2832; b.add(sheet(4, 5, (u, v) => { const w = 0.40 * r * Math.sin(Math.min(1, v * 0.95 + 0.25) * 2.9), q = r * (0.98 + 0.66 * v * v), x = (u - 0.5) * 2 * w; return [x, r * (0.08 + 1.18 * v - 0.25 * v * v * v), q - 0.25 * Math.abs(x)]; }, { thick: 0.06 * r }), GLD, { rot: a, color: GOLD, bucket: 'solid', ...N }); } b.add(box(r * 2.9, r * 0.5, r * 2.9, { bevel: 0.08 }), PALE, { at: [0, r * 1.62, 0], color: MARBLE, ...N }); }); }
/** crystal lamp on a foot */
export function lamp(b: Batch, at: V3, h: number, color = '#cfe2ff', o: { light?: number } = {}): void { b.at(at, 0, () => { b.add(lathe([[0, 0], [0.5, 0], [0.5, 0.14], [0.3, 0.2], [0.16, 0.5], [0.11, h - 0.5], [0.3, h - 0.3], [0, h - 0.3]], 12), ARGENT, { color: SILVER, ...N }); b.add(ball(0.36, 12, 1.15), 'glow', { at: [0, h + 0.06, 0], color, ...N }); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.78; b.add(cyl(0.05, 0.03, 0.9, 5), GLD, { at: [Math.sin(a) * 0.36, h - 0.36, Math.cos(a) * 0.36], color: GOLD, ...N }); } b.add(lathe([[0.44, 0], [0.30, 0.16], [0.08, 0.34], [0, 0.62]], 10), GLD, { at: [0, h + 0.44, 0], color: GOLD, ...N }); }); if (o.light) b.light([at[0], at[1] + h + 0.2, at[2] + 0.7], { color, intensity: o.light, radius: 11, night: 1, priority: 1.6 }); }

/** Every mirror and gate there is, one mesh. Kind 0: a mirror that shows another sky; 1: a way through, turning */
export class Portals {
  private P: number[] = []; private Q: number[] = []; private I: number[] = []; readonly bright = { value: 0 }; private mesh?: THREE.Mesh;
  /** an outline in its own plane (x right, y up), facing +Z turned by `yaw` */
  shape(at: V3, yaw: number, poly: V2[], r: number, kind: number, c: V2 = [0, 0]): void { const o = this.P.length / 3, s = Math.sin(yaw), k = Math.cos(yaw), put = (x: number, y: number): void => { this.P.push(at[0] + x * k, at[1] + y, at[2] - x * s); this.Q.push((x - c[0]) / r, (y - c[1]) / r, kind); }; put(c[0], c[1]); for (const p of poly) put(p[0], p[1]); for (let i = 0; i < poly.length; i++) this.I.push(o, o + 1 + i, o + 1 + ((i + 1) % poly.length)); }
  disc(at: V3, yaw: number, r: number, kind: number): void { this.shape(at, yaw, Array.from({ length: 36 }, (_, i): V2 => [Math.cos(i * 0.17453) * r, Math.sin(i * 0.17453) * r]), r, kind); }
  build(): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.Q, 3)); g.setIndex(this.I); g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({ name: 'portal', side: THREE.DoubleSide, toneMapped: false, uniforms: { uTime: U.uTime, uBright: this.bright }, vertexShader: 'attribute vec3 aQ; varying vec3 vQ; void main(){ vQ = aQ; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
      fragmentShader: /* glsl */`uniform float uTime, uBright; varying vec3 vQ; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); } float w(vec2 p){ return sin(p.x*1.7 + 0.6*sin(p.y*2.3 + uTime*0.21)) + 0.6*sin(p.x*3.1 - p.y*2.2 + uTime*0.33) + 0.35*sin(p.y*6.3 + p.x*4.1 - uTime*0.27); }
        void main(){ vec2 q = vQ.xy; float r = length(q), a = atan(q.y, q.x), e = fwidth(r)*1.5; vec3 c;
          if (vQ.z > 0.5) { float s = sin(3.0*(a + 2.6*log(r + 0.10) - uTime*(0.55 + 0.9*uBright))) + 0.35*sin(7.0*a - 9.0*r + uTime*1.7), f = fwidth(s); c = mix(vec3(0.05, 0.07, 0.42), vec3(0.20, 0.16, 0.85), smoothstep(-0.2 - f, -0.2 + f, s)); c = mix(c, vec3(0.42, 0.75, 1.7), smoothstep(0.55 - f, 0.55 + f, s + 0.35*(1.0 - r))); c = mix(c, vec3(1.5, 1.7, 2.2), smoothstep(1.02 - f, 1.02 + f, s + 0.55*(1.0 - r) + 0.3*uBright)); c = mix(c, vec3(1.2, 1.5, 2.3), smoothstep(0.90 - e, 0.90 + e, r)); c *= 1.0 + 0.5*uBright; }
          else { float y = q.y + 0.10*w(q*1.3), f = fwidth(y)*1.5; c = mix(vec3(0.95, 0.42, 0.95), vec3(0.34, 0.26, 1.05), smoothstep(-0.62 - f, -0.62 + f, y)); c = mix(c, vec3(0.13, 0.15, 0.72), smoothstep(-0.18 - f, -0.18 + f, y)); c = mix(c, vec3(0.055, 0.075, 0.42), smoothstep(0.26 - f, 0.26 + f, y)); vec2 g = q*7.0, i = floor(g), d = fract(g) - 0.5; float n = h(i); d -= (vec2(h(i + 3.1), h(i + 7.7)) - 0.5)*0.6; float l = length(d) , st = step(0.70, n)*step(-0.5, y)*(0.6 + 0.4*sin(uTime*(1.0 + 2.0*n) + n*40.0)); c += vec3(1.3, 1.4, 1.9)*st*smoothstep(0.13, 0.05, l + 0.5*min(abs(d.x), abs(d.y)));
            float b = q.x*0.8 + q.y - 0.25 + 0.15*sin(uTime*0.13), k = fwidth(b); c += vec3(0.16, 0.18, 0.30)*(smoothstep(0.13 + k, 0.13 - k, abs(b)) + smoothstep(0.03 + k, 0.03 - k, abs(b - 0.24))); }
          gl_FragColor = vec4(c, 1.0); }` });
    const o = new THREE.Mesh(g, m); o.name = 'portals'; o.userData.noFit = o.userData.noContact = true; this.mesh = o; return o;
  }
  dispose(): void { this.mesh?.geometry.dispose(); (this.mesh?.material as THREE.Material | undefined)?.dispose(); void smooth; }
}
