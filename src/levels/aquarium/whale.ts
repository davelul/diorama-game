/** The whale under the island. Nobody has told it that the sea has moved; it heard the conch long ago, came up through the clouds, and swims its rounds below the root. When the conch sounds the marks along its side light up, and it answers. */
import * as THREE from 'three';
import { HANG_FRAG, HANG_VERT, hangUniforms } from '@/kit/island/hang';
import { damp } from '@/core/math';
import type { V3 } from '@/kit/geo';
import { lin, mixV } from './shapes';

export const ROUND = 110;
export class ReefWhale {
  readonly mesh: THREE.Mesh; private uCall = { value: 0 }; private call = 0;
  constructor() {
    const p: number[] = [], c: number[] = [], k: number[] = [], ix: number[] = []; const v = (x: number, y: number, z: number, q: V3, flap = 0, g = 0): number => { p.push(x, y, z); c.push(...q); k.push(flap, g); return p.length / 3 - 1; };
    const BACK = lin('#2c4fa8'), SIDE = lin('#4a8ad0'), BELLY = lin('#e6f2f6'), ROSE = lin('#ff8f9a'), GOLD = lin('#ffd070'), AQ = lin('#58e6ff');
    // z = 12 the chin … −10 the root of the flukes; half width, height over and under the axis, the axis itself
    const B: [number, number, number, number, number][] = [[12.0, 0.5, 0.25, 0.5, -0.5], [11.2, 1.75, 0.75, 1.3, -0.45], [9.6, 2.5, 1.35, 1.95, -0.35], [7.2, 2.95, 1.9, 2.35, -0.2], [4.4, 3.05, 2.3, 2.45, 0], [1.4, 2.8, 2.35, 2.2, 0.1], [-1.6, 2.25, 2.0, 1.7, 0.25], [-4.4, 1.55, 1.45, 1.15, 0.4], [-7.0, 0.90, 0.95, 0.75, 0.55], [-9.2, 0.42, 0.60, 0.5, 0.65], [-10.4, 0.25, 0.35, 0.3, 0.7]], S = 16;
    const rows = B.map(([z, w, up, lo, y], r) => Array.from({ length: S + 1 }, (_, i) => { const a = (i / S) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a); return v(s * w, y + (q > 0 ? q * up : q * lo), z, q < -0.30 ? BELLY : mixV(SIDE, BACK, Math.min(1, Math.max(0, (q + 0.3) * 1.1))), 0, r > 1 && r < 9 && (i === 4 || i === S - 4) ? 1 : 0); }));
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < S; i++) ix.push(rows[r][i], rows[r + 1][i], rows[r][i + 1], rows[r][i + 1], rows[r + 1][i], rows[r + 1][i + 1]); const nose = v(0, -0.6, 12.25, SIDE); for (let i = 0; i < S; i++) ix.push(nose, rows[0][i], rows[0][i + 1]);
    // fins with a little thickness: an upper and a lower skin that meet at the rim
    const blade = (mid: V3[], half: number[], thick: number, flap: (u: number) => number, tip: V3): void => { const n = mid.length - 1, up: number[][] = []; for (const s of [1, -1]) up.push(...mid.map((m, i) => { const u = i / n, q = mixV(s > 0 ? BACK : BELLY, tip, u * u * 0.6); return [v(m[0], m[1], m[2] + half[i], q, flap(u)), v(m[0], m[1] + s * thick * (1 - 0.8 * u), m[2], q, flap(u)), v(m[0], m[1], m[2] - half[i], q, flap(u))]; })); for (const s of [0, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = up[s * (n + 1) + i], b = up[s * (n + 1) + i + 1]; ix.push(a[j], a[j + 1], b[j], b[j], a[j + 1], b[j + 1]); } };
    for (const s of [-1, 1]) { blade([[s * 2.3, -1.2, 5.6], [s * 4.2, -1.9, 4.8], [s * 6.4, -2.3, 3.2], [s * 8.2, -2.2, 1.0], [s * 9.0, -2.0, -0.6]], [1.35, 1.30, 1.15, 0.75, 0.12], 0.34, (u) => u * u, lin('#a8e8ff')); blade([[0, 0.72, -10.0], [s * 1.6, 0.80, -10.9], [s * 3.3, 0.90, -12.1], [s * 4.5, 1.0, -13.3]], [0.75, 1.15, 0.80, 0.08], 0.22, () => 0, lin('#a8e8ff')); }
    // a small garden on its back, and barnacles on the chin; eyes
    const twig = (x: number, y: number, z: number, h: number, q: V3, g: number): void => { const n = 5, b = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return v(x + Math.sin(a) * h * 0.16, y, z + Math.cos(a) * h * 0.16, q); }), t = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return v(x + x * 0.10 + Math.sin(a) * h * 0.13, y + h, z + Math.cos(a) * h * 0.13, mixV(q, [1, 0.95, 0.9], 0.6), 0, g); }), e = v(x + x * 0.10, y + h * 1.1, z, [1, 0.95, 0.9], 0, g); for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(b[i], b[j], t[i], t[i], b[j], t[j], t[i], t[j], e); } };
    for (const [x, z, h, q] of [[0.1, 5.6, 1.7, ROSE], [0.7, 5.0, 1.2, ROSE], [-0.6, 4.7, 1.4, GOLD], [0.2, 3.6, 1.9, ROSE], [-0.9, 3.2, 1.0, AQ], [0.9, 2.9, 1.2, GOLD], [-0.2, 2.2, 1.3, AQ], [0.4, 1.2, 1.0, ROSE], [-0.5, 0.4, 0.9, GOLD], [0.1, -0.8, 0.8, AQ]] as [number, number, number, V3][]) twig(x, 1.95 - Math.abs(x) * 0.25 + (z > 0.5 && z < 4.5 ? 0.25 : 0), z, h, q, 0.7);
    for (const s of [-1, 1]) { const e = (r: number, o: number, q: V3, g: number): void => { const m = v(s * (2.55 + o + 0.10), -0.35, 9.0, q, 0, g), f = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283 * s; return v(s * (2.55 + o), -0.35 + Math.cos(a) * r * 0.8, 9.0 + Math.sin(a) * r, q, 0, g); }); for (let i = 0; i < 8; i++) ix.push(m, f[i], f[(i + 1) % 8]); }; e(0.42, 0, lin('#f2f8ff'), 0.2); e(0.24, 0.06, lin('#101a3c'), 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2)); g.setIndex(ix); g.computeVertexNormals(); const nn = g.attributes.normal as THREE.BufferAttribute; for (const r of rows) { const a = r[0], b = r[S], x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); }
    const m = new THREE.ShaderMaterial({ name: 'reef-whale', side: THREE.DoubleSide, toneMapped: false, uniforms: hangUniforms({ uCall: this.uCall }),
      vertexShader: `attribute vec3 color; attribute vec2 aK; varying vec3 vW, vN, vC, vQ; varying float vG; ${HANG_VERT}
        void main(){ vec3 p = position; float w = uTime*0.85, tl = clamp((3.0 - p.z)/14.0, 0.0, 1.0), nd = clamp((p.z - 5.0)/7.0, 0.0, 1.0); p.y += sin(w - tl*2.1)*tl*tl*2.4 + 0.30*nd*sin(w + 1.1) + aK.x*(2.0*sin(w*0.9 + 0.7) + 0.5); p.x *= 1.0 - 0.08*aK.x*abs(sin(w*0.9 + 0.7));
          vec4 q = modelMatrix*vec4(p, 1.0); vW = q.xyz; vN = mat3(modelMatrix)*normal; vC = color; vQ = position; vG = aK.y; gl_Position = projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `${HANG_FRAG} varying vec3 vW, vN, vC, vQ; varying float vG; uniform float uCall;
        void main(){ vec3 n = normalize(gl_FrontFacing ? vN : -vN), a = vC; float lit, body = step(abs(vQ.x), 3.3)*step(-9.5, vQ.z);
          // drawn: a clean wavy border between back and belly, the folds of the throat, and a row of marks along the side
          float s = vQ.y + 0.55 + 0.22*sin(vQ.z*1.1) + 0.10*sin(vQ.z*2.7), e = max(fwidth(s), 0.01); if (body > 0.5 && vQ.y < 1.0) { a = mix(vec3(0.79, 0.89, 0.92), a, smoothstep(-e, e, s)); float f = abs(fract(vQ.x*1.35) - 0.5), fe = max(fwidth(vQ.x*1.35), 0.01); a *= 1.0 - 0.28*smoothstep(0.07 + fe, 0.07, f)*step(s, 0.0)*step(2.0, vQ.z)*smoothstep(0.5, 0.2, fe); }
          vec2 d = vec2(fract(vQ.z*0.5) - 0.5, (vQ.y - 0.42 - 0.18*sin(vQ.z*0.8))*0.5); float m = length(d) - 0.16 - 0.05*sin(floor(vQ.z*0.5)*2.4), me = max(fwidth(m), 0.004), mark = body*smoothstep(me, -me, m)*step(-7.0, vQ.z)*step(vQ.z, 7.6)*step(0.8, abs(vQ.x));
          vec3 c = hangPaint(a, n, vW, 1.0, lit); float g = 0.35 + 0.9*uNight + 2.4*uCall; c += vec3(0.16, 0.80, 1.0)*(mark*g*(0.8 + 0.2*sin(uTime*1.3 - vQ.z*0.5))) + vC*vG*step(1.7, vQ.y)*(0.25 + 0.9*uNight + uCall); gl_FragColor = vec4(max(hangFar(c, vW), vec3(0.0)), celInk(0.4*(1.0 - 0.9*pkHaze(distance(vW, uCamPos))), (viewMatrix*vec4(n, 0.0)).xyz)); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'reefwhale'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.userData.noFit = this.mesh.userData.noContact = true; this.update(0, 0);
  }
  /** once round, always under the land: deepest where it comes past the left rim, so that one sees it below the rock */
  update(t: number, dt: number, singing = false): void {
    this.call = damp(this.call, singing ? 1 : 0, 2.2, dt); this.uCall.value = this.call;
    const a = ((t / ROUND) % 1) * Math.PI * 2 + 4.2, at = (q: number): V3 => [Math.sin(q) * 60, -20 - 6 * Math.cos(q - 4.2) + 1.2 * Math.sin(q * 5), Math.cos(q) * 54], p = at(a), n = at(a + 0.05), dx = n[0] - p[0], dy = n[1] - p[1], dz = n[2] - p[2];
    this.mesh.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), -0.16, 'YXZ'); this.mesh.position.set(...p);
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
