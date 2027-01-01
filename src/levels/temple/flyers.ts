/**
 * Travellers in the air round an island: one mesh, one draw call, driven by the clock alone. They keep to a wide ellipse outside the edge, lower than the ground, so they never cross a road or a plot.
 *   const f = flyers('drakes', { n: 4, c: [0, -10, -8], rx: 47, rz: 45, secs: 130 });   group.add(f);
 *   drakes    feathered serpents with long tails: the body follows the way it flew        carpets   a rug that ripples, a bundle on it, a lantern in front
 * A few hundred triangles; leave them out on low.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { HANG_FRAG, HANG_VERT, hangUniforms } from '@/kit/island';
import type { V3 } from '@/kit';

interface Form { p: number[]; n: number[]; c: number[]; /** how far it flaps, 0 stiff · 1 glows */ w: number[] }
const tri = (f: Form, q: [V3, V3, V3], col: string | [string, string, string], flap: [number, number, number] = [0, 0, 0], lit = 0): void => {
  const [a, b, c] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
  q.forEach((p, i) => { f.p.push(...p); f.n.push(n[0] / l, n[1] / l, n[2] / l); const k = new THREE.Color(typeof col === 'string' ? col : col[i]); f.c.push(k.r, k.g, k.b); f.w.push(flap[i], lit); });
};
/** a body of rings along z (head at the front, +z), a colour for the back and one for the belly */
function body(f: Form, rows: [number, number, number][], sides: number, back: (k: number) => string, belly: string): void {
  const P = (k: number, i: number): V3 => { const [z, r, y] = rows[k], a = (i / sides) * 6.2832 + 0.3; return [Math.sin(a) * r, y + Math.cos(a) * r, z]; };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < sides; i++) { const a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + 1), d = P(k + 1, i), low = Math.cos(((i + 0.5) / sides) * 6.2832 + 0.3) < -0.3, col = low ? belly : back(k); tri(f, [a, c, b], col); tri(f, [a, d, c], col); }
}
function drake(): Form {
  const f: Form = { p: [], n: [], c: [], w: [] }, jade = '#1fa58c', deep = '#137a86', gold = '#ffc54a', rose = '#f2556e', sky = '#3fc8e8';
  body(f, [[1.55, 0.03, 0.02], [1.3, 0.15, 0.05], [1.05, 0.24, 0.10], [0.8, 0.17, 0.06], [0.3, 0.27, 0], [-0.4, 0.32, 0], [-1.2, 0.24, 0], [-2.1, 0.14, 0], [-3.1, 0.07, 0], [-4.0, 0.02, 0]], 5, (k) => (k < 2 ? gold : k % 2 ? jade : deep), '#ffe6b0');
  for (const s of [-1, 1]) {
    // wings: an arm of jade, long feathers in three colours, the tips apart
    const arm: V3[] = [[s * 0.2, 0.12, 0.45], [s * 1.1, 0.2, 0.72], [s * 2.1, 0.2, 0.5], [s * 2.9, 0.14, -0.1]], w = (p: V3): number => Math.abs(p[0]) / 2.9;
    for (let k = 0; k < 3; k++) { const a = arm[k], b = arm[k + 1], m: V3[] = [[a[0], a[1] - 0.05, a[2] - 0.5], [b[0], b[1] - 0.05, b[2] - 0.42]]; tri(f, [a, b, m[1]], jade, [w(a), w(b), w(m[1])]); tri(f, [a, m[1], m[0]], jade, [w(a), w(m[1]), w(m[0])]); for (let j = 0; j < 3; j++) { const t0 = j / 3, t1 = (j + 0.92) / 3, L = (u: number): V3 => [m[0][0] + (m[1][0] - m[0][0]) * u, m[0][1], m[0][2] + (m[1][2] - m[0][2]) * u], p = L(t0), q = L(t1), e: V3 = [(p[0] + q[0]) / 2 + s * 0.22 * (k + 1), p[1] - 0.05, (p[2] + q[2]) / 2 - 1.0 + 0.12 * k]; tri(f, [p, q, e], [sky, sky, k === 2 ? rose : gold], [w(p), w(q), w(e)]); } }
    tri(f, [[s * 0.1, 0.25, 1.0], [s * 0.16, 0.16, 0.8], [s * 0.34, 0.62, 0.42]], [gold, gold, rose]);
    for (let j = 0; j < 2; j++) { const x = s * (0.1 + 0.2 * j); tri(f, [[x * 0.4, 0.02, -3.0], [x * 1.4, 0, -4.2], [x * 2.6, 0, -6.2 + j * 0.9]], [jade, sky, rose], [0, 0.1, 0.25]); tri(f, [[x * 0.4, 0.02, -3.0], [x * 2.6, 0, -6.2 + j * 0.9], [x * 0.8, 0, -4.3]], [jade, rose, sky], [0, 0.25, 0.1]); }
  }
  for (let k = 0; k < 5; k++) { const z = 0.5 - k * 0.55; tri(f, [[0, 0.24, z + 0.22], [0, 0.22, z - 0.3], [0, 0.72 - k * 0.07, z - 0.5]], [rose, rose, gold]); } return f;
}
function carpet(): Form {
  const f: Form = { p: [], n: [], c: [], w: [] }, N = 9, H = 1.0, L = 1.7, at = (i: number, x: number): V3 => [x, 0.16 * Math.max(0, i / N - 0.78) * 6, -L + (i / N) * 2 * L]; /* plum silk, a band of gold at either end, a pale star in the middle (below) */ const cols = ['#6e2a50', '#c99a4e', '#7c3158', '#843760', '#8a3b64', '#843760', '#7c3158', '#c99a4e', '#6e2a50'];
  for (let i = 0; i < N; i++) for (const [x0, x1, c] of [[-H, -0.78, '#ffcf66'], [-0.78, 0.78, cols[i]], [0.78, H, '#ffcf66']] as const) { const a = at(i, x0), b = at(i, x1), c1 = at(i + 1, x1), d = at(i + 1, x0), w = (k: number): number => 1 - k / N * 0.6; tri(f, [a, c1, b], c, [w(i), w(i + 1), w(i)]); tri(f, [a, d, c1], c, [w(i), w(i + 1), w(i + 1)]); }
  for (let j = 0; j < 8; j++) { const q = (t: number): V3 => { const r = t % 2 ? 0.13 : 0.46, a = (t / 16) * 6.2832; return [Math.sin(a) * r, 0.045, 0.55 + Math.cos(a) * r]; }; for (const t of [j * 2, j * 2 + 1]) tri(f, [[0, 0.045, 0.55], q(t), q(t + 1)], '#f0dcb0', [0.4, 0.4, 0.4]); }
  for (let j = 0; j < 7; j++) { const x = -H + 0.1 + j * 0.3; for (const [i, e] of [[0, -0.28], [N, 0.24]] as const) { const p = at(i, x), q = at(i, x + 0.16); tri(f, [p, q, [x + 0.08, p[1] - 0.05, p[2] + e]], '#fff0c8', [1, 1, 1.2]); } }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, lit = 0): void => { const P = (a: number, b: number, e: number): V3 => [x + a * w, y + b * h, z + e * d], F: [V3, V3, V3, V3][] = [[P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)]]; for (const q of F) { tri(f, [q[0], q[1], q[2]], c, [0.5, 0.5, 0.5], lit); tri(f, [q[0], q[2], q[3]], c, [0.5, 0.5, 0.5], lit); } };
  body(f, [[0.02, 0.10, 0.34], [-0.02, 0.24, 0.34], [-0.86, 0.24, 0.34], [-0.90, 0.10, 0.34]], 8, () => '#3f8f9a', '#2f6f86'); for (const z of [-0.2, -0.68]) body(f, [[z + 0.05, 0.262, 0.34], [z - 0.05, 0.262, 0.34]], 8, () => '#ffcf66', '#ffcf66'); body(f, [[-0.16, 0.06, 0.70], [-0.2, 0.15, 0.70], [-0.72, 0.15, 0.70], [-0.76, 0.06, 0.70]], 7, () => '#c8385a', '#8f2848'); body(f, [[0.55, 0.2, 0.34], [0.3, 0.28, 0.5], [0.05, 0.2, 0.9]], 5, () => '#7a4fa8', '#7a4fa8'); body(f, [[0.28, 0.02, 0.98], [0.25, 0.09, 0.98], [0.14, 0.145, 0.99], [0.02, 0.10, 1.0], [-0.03, 0.02, 1.0]], 8, () => '#ffe0b8', '#f2c49a'); body(f, [[0.27, 0.05, 1.14], [0.22, 0.15, 1.13], [0.10, 0.19, 1.14], [-0.04, 0.15, 1.16], [-0.10, 0.05, 1.18]], 8, (k) => (k % 2 ? '#fff4e0' : '#ffffff'), '#e8dcd0'); body(f, [[0.30, 0.01, 1.16], [0.27, 0.045, 1.16], [0.24, 0.01, 1.16]], 5, () => '#35c8d8', '#35c8d8');
  tri(f, [[-0.03, 0.3, 1.45], [0.03, 0.3, 1.45], [0, 1.15, 1.75]], '#8a5a34', [0.3, 0.3, 0.3]); box(0, 0.92, 1.78, 0.14, 0.18, 0.14, '#ffc860', 1); return f;
}
export function flyers(kind: 'drakes' | 'carpets', o: { n: number; /** middle of the ellipse; y = how high they fly */ c: V3; rx: number; rz: number; /** one round, seconds */ secs: number; size?: number; /** up and down */ sway?: number }): THREE.Mesh & { dispose(): void } {
  const f = kind === 'drakes' ? drake() : carpet(), V = f.p.length / 3, g = new THREE.BufferGeometry(), P = new Float32Array(V * 3 * o.n), N = new Float32Array(V * 3 * o.n), C = new Float32Array(V * 3 * o.n), A = new Float32Array(V * 4 * o.n);
  for (let i = 0; i < o.n; i++) { P.set(f.p, i * V * 3); N.set(f.n, i * V * 3); C.set(f.c, i * V * 3); const ph = i * (6.2832 / o.n) + [0, 0.5, -0.35, 0.2][i % 4], s = (o.size ?? 1) * [1, 0.8, 1.15, 0.9][i % 4]; for (let k = 0; k < V; k++) A.set([ph, s, f.w[k * 2], f.w[k * 2 + 1]], (i * V + k) * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aFl', new THREE.BufferAttribute(A, 4));
  const m = new THREE.ShaderMaterial({ name: 'sky flyers', toneMapped: false, side: THREE.DoubleSide, defines: kind === 'drakes' ? { DRAKE: 1 } : {}, uniforms: hangUniforms({ uWay: { value: new THREE.Vector4(...o.c, 6.2832 / o.secs) }, uOval: { value: new THREE.Vector3(o.rx, o.rz, o.sway ?? 4) } }),
    vertexShader: /* glsl */`${HANG_VERT} uniform vec4 uWay; uniform vec3 uOval; attribute vec3 color; attribute vec4 aFl; varying vec3 vW, vN, vC; varying float vL;
      vec3 way(float a){ return uWay.xyz + vec3(cos(a) * uOval.x, sin(a * 2.0 + aFl.x * 3.0) * uOval.z, sin(a) * uOval.y); }
      void main(){ vec3 p = position * aFl.y, n = normal; float a0 = uTime * uWay.w * (1.0 + 0.0 * aFl.x) + aFl.x, R = 0.5 * (uOval.x + uOval.y), t = uTime + aFl.x * 7.0;
        #ifdef DRAKE
          float a = a0 + p.z / R, fl = sin(t * 2.6 + 0.4 * sin(t * 0.7)) * smoothstep(-0.55, 0.25, sin(t * 0.43)); p.y += aFl.z * aFl.z * 1.5 * fl * aFl.y; p.x *= 1.0 - 0.16 * aFl.z * abs(fl); float s = -position.z; p.x += 0.30 * sin(s * 1.1 - t * 1.9) * smoothstep(0.6, 4.0, s) * aFl.y; p.y += 0.26 * sin(s * 0.9 - t * 1.6) * smoothstep(0.4, 4.0, s) * aFl.y; p.z = 0.0;
        #else
          float a = a0; p.y += aFl.z * 0.13 * sin(position.z * 2.2 + t * 3.4) * aFl.y; n.z -= aFl.z * 0.25 * cos(position.z * 2.2 + t * 3.4) * step(0.9, abs(n.y)); n = normalize(n);
        #endif
        vec3 c = way(a), d = normalize(way(a + 0.01) - c), r = normalize(cross(vec3(0.0, 1.0, 0.0), d)), u = cross(d, r); float roll = -0.30; vec3 r2 = r * cos(roll) + u * sin(roll), u2 = u * cos(roll) - r * sin(roll); vW = c + r2 * p.x + u2 * p.y + d * p.z; vN = r2 * n.x + u2 * n.y + d * n.z; vC = color; vL = aFl.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`${HANG_FRAG} varying vec3 vW, vN, vC; varying float vL; void main(){ vec3 N = normalize(vN), V = normalize(uCamPos - vW); if (dot(N, V) < 0.0) N = -N; float lit; vec3 c = mix(hangPaint(vC, N, vW, 1.0, lit), vC * (0.5 * dot(uPkLit, vec3(0.3333)) * (1.0 - 0.6 * uNight) + mix(0.3, 1.2, uNight)), vL); gl_FragColor = vec4(max(hangFar(c, vW), vec3(0.0)), celInk(0.35 * (1.0 - vL) * (1.0 - pkHaze(distance(vW, uCamPos))), (viewMatrix * vec4(N, 0.0)).xyz)); }` });
  const mesh = new THREE.Mesh(g, m) as unknown as THREE.Mesh & { dispose(): void }; mesh.name = kind; mesh.layers.set(LAYER.OPAQUE); mesh.frustumCulled = false; mesh.castShadow = false; mesh.userData.noFit = true; mesh.dispose = () => { g.dispose(); m.dispose(); }; return mesh;
}
