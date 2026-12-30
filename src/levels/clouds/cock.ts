/** The weathercock. Taller than any reason for it. Turn the wheel and it finds out where the weather is; the weather then comes to look. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { Batch, ball, cyl, extrude, lathe, ring, sweep, tube, type V2, type V3 } from './kit';
import { Rng } from '@/core/rng';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { PLACES, ground, shore } from './land';
import type { CloudSea } from './sea';

const P = PLACES.cock, Y = ground(P.x, P.z), PI = Math.PI, TOP = Y + 4.35;
export interface CockState { a: number; v: number; wheel: number }

export function weathercock(b: Batch, st: CockState): void {
  b.at([P.x, Y, P.z], () => {
    b.add(lathe([[0.92, -0.3], [0.92, 0.12], [0.8, 0.2], [0.8, 0.34], [0.62, 0.42], [0.56, 1.05], [0.66, 1.12], [0.66, 1.24], [0.3, 1.34], [0, 1.34]], 8, { crease: 20, bevel: 0.025 }), 'limestone', { color: '#dccfb8' }); b.add(lathe([[0.3, 1.32], [0.34, 1.38], [0.2, 1.48], [0.1, 1.6], [0.085, 1.72], [0.13, 1.78], [0.075, 1.86], [0.06, 3.5], [0.045, TOP - Y]], 18), 'brass.polished');
    // engraved dial and the wheel
    b.at([0, 0.76, 0.6], [-0.05, 0, 0], () => { b.add(cyl(0.33, 0.33, 0.05, 30).rot(PI / 2, 0, 0), 'brass', { at: [0, 0, -0.02] }); b.node('wheel', [0, 0, 0.12], 0, (w) => { w.add(ring(0.36, 0.034, 32, 8).rot(PI / 2, 0, 0), 'brass.polished'); w.add(ball(0.075, 12), 'brass.polished'); for (let i = 0; i < 5; i++) w.add(tube([[0, 0, 0], [Math.sin((i / 5) * 2 * PI) * 0.36, Math.cos((i / 5) * 2 * PI) * 0.36, 0]], 0.02, { around: 6 }), 'brass'); w.add(lathe([[0.03, 0], [0.045, 0.05], [0.05, 0.16], [0.03, 0.22], [0, 0.23]], 10).rot(PI / 2, 0, 0), 'wood.varnish', { at: [0, 0.36, 0], color: '#e9806a' }); }, (o) => { o.rotation.z = -st.wheel; }); });
    // the four winds, spelled the way they are spelled here
    const s = 0.24, L: Record<string, V2[][]> = { N: [[[-0.5, -0.7], [-0.5, 0.7], [0.5, -0.7], [0.5, 0.7]]], S: [[[0.5, 0.5], [0.2, 0.72], [-0.25, 0.7], [-0.5, 0.42], [-0.2, 0.06], [0.25, -0.08], [0.5, -0.42], [0.2, -0.72], [-0.25, -0.7], [-0.5, -0.48]]], V: [[[-0.55, 0.7], [0, -0.7], [0.55, 0.7]]], O: [Array.from({ length: 15 }, (_, i): V2 => [Math.sin((i / 14) * 2 * PI) * 0.52, Math.cos((i / 14) * 2 * PI) * 0.7]), [[-0.62, -0.78], [0.62, 0.78]]] };
    ([['N', PI], ['O', PI / 2], ['S', 0], ['V', -PI / 2]] as const).forEach(([c, a]) => { const e: V3 = [Math.sin(a) * 0.86, 2.55, Math.cos(a) * 0.86]; b.add(tube([[0, 2.55, 0], e], 0.022, { around: 6 }), 'brass.polished'); b.add(tube([[Math.sin(a) * 0.1, 2.3, Math.cos(a) * 0.1], [Math.sin(a) * 0.3, 2.36, Math.cos(a) * 0.3], [Math.sin(a) * 0.4, 2.54, Math.cos(a) * 0.4]], 0.014, { around: 5 }), 'brass'); for (const l of L[c]) b.add(tube(l.map(([x, y]): V3 => [e[0] * 1.1 + x * s, 2.55 + 0.26 + y * s, e[2] * 1.1]), 0.03, { around: 6, smooth: c !== 'N' && c !== 'V' }), 'brass.polished'); }); b.add(ball(0.12, 14), 'brass.polished', { at: [0, 2.55, 0] }); b.add(ball(0.09, 12), 'copper', { at: [0, 3.35, 0] });
  });
  b.node('cock', [P.x, TOP, P.z], 0, (c) => {
    const G = 'copper.patina', E = 'brass.polished'; c.add(tube([[-1.25, -0.2, 0], [1.45, -0.2, 0]], 0.035, { around: 7 }), E); c.add(extrude([[1.4, -0.36], [1.86, -0.2], [1.4, -0.04], [1.5, -0.2]], 0.06, { bevel: 0.012 }), E, { at: [0, 0, 0] }); c.add(cyl(0.055, 0.07, 0.35, 12), E, { at: [0, -0.32, 0] });
    // body: a swelling keel, breast forward
    const body: V3[] = [[-0.62, 0.62, 0], [-0.4, 0.46, 0], [-0.08, 0.4, 0], [0.24, 0.5, 0], [0.45, 0.78, 0], [0.55, 1.1, 0], [0.6, 1.32, 0]], rad = [0.05, 0.25, 0.36, 0.35, 0.24, 0.155, 0.12]; const at = (t: number): number => { const f = t * (rad.length - 1), i = Math.min(rad.length - 2, Math.floor(f)); return lerp(rad[i], rad[i + 1], f - i); };
    c.add(sweep(Array.from({ length: 16 }, (_, i): V2 => { const a = (i / 16) * 2 * PI; return [Math.cos(a) * 0.72, Math.sin(a)]; }), body, { smooth: true, seg: 22, scale: (t) => at(t), up: [0, 0, 1], crease: 160 }), G); c.add(ball(0.16, 14, 1.05), G, { at: [0.63, 1.38, 0], scale: [1.1, 1, 0.85] });
    c.add(lathe([[0.07, 0], [0.05, 0.1], [0, 0.24]], 9, { bevel: 0 }).rot(0, 0, -PI / 2 - 0.15), E, { at: [0.76, 1.38, 0] }); for (const s of [-1, 1]) { c.add(ball(0.032, 9), 'lacquer', { at: [0.69, 1.43, s * 0.12], color: '#15100c' }); c.add(ring(0.042, 0.01, 14, 5).rot(PI / 2, 0, 0), E, { at: [0.69, 1.43, s * 0.125] }); }
    c.add(extrude([[0.7, 1.5], [0.8, 1.44], [0.86, 1.6], [0.78, 1.56], [0.77, 1.76], [0.68, 1.64], [0.6, 1.8], [0.56, 1.6], [0.46, 1.68], [0.5, 1.5], [0.44, 1.42]], 0.07, { bevel: 0.014 }), 'enamel', { at: [0, 0, 0], color: '#cf4a38' }); for (const s of [-1, 1]) c.add(ball(0.07, 9, 1.5), 'enamel', { at: [0.75, 1.2, s * 0.045], color: '#cf4a38' });
    // neck hackles and wing, laid like shingles
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = ((i + (r % 2) * 0.5) / 9) * 2 * PI, y = 1.16 - r * 0.15, w = 0.145 + r * 0.052, x = 0.575 - r * 0.05; c.add(extrude([[-0.045, 0], [-0.05, -0.12], [0, -0.21], [0.05, -0.12], [0.045, 0]], 0.014, { bevel: 0.003 }), r % 2 ? 'copper' : G, { at: [x + Math.sin(a) * w * 0.95, y, Math.cos(a) * w * 0.72], rot: [0.2, a, 0] }); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 6 - k; i++) { const x = 0.22 - i * 0.12 - k * 0.05, y = 0.78 - k * 0.1 - i * 0.025; c.add(extrude([[-0.16, 0.0], [-0.22 - k * 0.06, -0.12], [0.05, -0.09], [0.09, 0.03], [-0.02, 0.05]], 0.02, { bevel: 0.004 }), k === 1 ? E : k ? 'copper' : G, { at: [x, y, s * (0.265 - k * 0.018 + i * -0.008)], rot: [s * 0.1, 0, 0] }); }
    // sickle feathers
    for (let i = 0; i < 9; i++) { const f = i / 8, L2 = lerp(1.25, 0.75, Math.abs(f - 0.35) * 1.4), sd = ((i % 3) - 1) * 0.07; const pts: V3[] = []; let x = -0.46, y = 0.66, a = PI - lerp(1.25, 0.1, f); for (let k = 0; k < 9; k++) { pts[k] = [x, y, sd * (1 + k * 0.25)]; x += Math.cos(a) * L2 / 8; y += Math.sin(a) * L2 / 8; a += lerp(0.27, 0.2, f); } c.add(sweep([[-0.5, -0.12], [0, -0.2], [0.5, -0.12], [0, 0.12]], pts, { smooth: true, seg: 14, up: [0, 0, 1], scale: (t) => 0.13 * Math.sin(PI * lerp(0.18, 0.97, t)) + 0.012, crease: 40 }), i % 3 === 1 ? 'copper' : i % 3 === 2 ? E : G); }
    for (const s of [-1, 1]) { c.add(tube([[0.05, 0.36, s * 0.12], [0.02, 0.1, s * 0.12], [0.08, -0.16, s * 0.07]], 0.032, { around: 7 }), E); for (let k = 0; k < 3; k++) c.add(tube([[0.08, -0.15, s * 0.07], [0.2 + 0.02 * k, -0.15, s * 0.07 + (k - 1) * 0.07]], 0.016, { around: 5 }), E); c.add(tube([[0.03, 0.12, s * 0.12], [-0.1, 0.13, s * 0.12]], (t) => 0.02 * (1 - t), { around: 5 }), E); }
  }, (o) => { o.rotation.y = st.a; o.scale.setScalar(1.35); });
}

/** Lightning: a few bolts drawn once, thrown again and again. */
export class Storm {
  readonly mesh: THREE.Mesh; phase: 'warn' | 'active' | 'idle' = 'idle'; p = 0; power = 0; private mat: THREE.ShaderMaterial; private r = new Rng('storm'); private next = 0; private flashK = 0; private at = new THREE.Vector3(); private white = new THREE.Color('#cfe0ff'); private slot = 0; private bolts: { x: number; z: number }[] = []; private cur = 0;
  constructor(private engine: Engine, private sea: CloudSea, private firstGlow: number, private st: CockState) {
    const pos: number[] = [], nxt: number[] = [], dat: number[] = [], idx: number[] = []; const r = new Rng('bolts'), N = 7; const ribbon = (pts: V3[], w0: number, w1: number, id: number): void => { const b0 = pos.length / 3; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], w = lerp(w0, w1, i / (pts.length - 1)); for (const s of [-1, 1]) { pos.push(...p); nxt.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); dat.push(s, w, id); } if (i) { const a = b0 + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); };
    const jag = (a: V3, b: V3, n: number, amp: number): V3[] => { let P2: V3[] = [a, b]; for (let k = 0; k < n; k++) { const o: V3[] = [P2[0]]; for (let i = 1; i < P2.length; i++) { const p = P2[i - 1], q = P2[i], m = amp * Math.pow(0.52, k); o.push([(p[0] + q[0]) / 2 + r.range(-m, m), (p[1] + q[1]) / 2 + r.range(-m, m) * 0.5, (p[2] + q[2]) / 2 + r.range(-m, m)], q); } P2 = o; } return P2; };
    const tip: V3 = [P.x - 0.8, TOP + 2.3, P.z]; for (let i = 0; i < N; i++) { let x = 0, z = 0, g = 0; do { const a = r.next() * 2 * PI, d = r.range(7, 25); x = Math.sin(a) * d; z = Math.cos(a) * d; } while (shore(x, z) < 1.4 && g++ < 99); this.bolts.push({ x, z }); const sky: V3 = [x * 0.55 + r.range(-5, 5), 24, z * 0.55 - 6]; const main = i < 3 ? jag(sky, tip, 5, 2.6) : jag(sky, [x, -2.6, z], 5, 3.0); ribbon(main, 0.13, 0.07, i); for (let k = 0; k < 4; k++) { const j = r.int(6, main.length - 6), s = main[j]; ribbon(jag(s, [s[0] + r.range(-4, 4), s[1] - r.range(2, 5), s[2] + r.range(-4, 4)], 4, 0.9), 0.06, 0.008, i); } if (i < 3) ribbon(jag(tip, [x, -2.6, z], 5, 1.8), 0.09, 0.04, i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(nxt, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(dat, 3)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ name: 'bolts', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uCur: { value: 0 }, uK: { value: 0 }, uTime: U.uTime },
      vertexShader: `attribute vec3 aDir, aB; uniform float uCur; varying float vS; void main(){ vec3 v = cameraPosition - position; vec3 s = normalize(cross(aDir, v)); vS = aB.x; vec3 p = position + s*aB.x*aB.y*5.0*(length(v)/50.0*0.5 + 0.5); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); if (abs(aB.z - uCur) > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform float uK; varying float vS; void main(){ float d = abs(vS), c = smoothstep(0.24, 0.10, d), h = exp(-d*d*7.0)*(1.0 - d); gl_FragColor = vec4((vec3(1.0, 0.98, 1.0)*c*14.0 + vec3(0.36, 0.50, 1.0)*h*1.5)*uK, 0.0); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; this.mesh.userData.noFit = true; this.mesh.name = 'lightning';
  }
  /** t = clock; idle weather mutters by itself at night, far down in the clouds */
  update(dt: number, t: number, night: number): void {
    const w = this.phase, st = this.st, target = w === 'warn' ? 0.55 * smooth(0, 1, this.p) : w === 'active' ? 1 : 0; this.power = damp(this.power, target, w === 'idle' ? 0.8 : 5, dt);
    // it looks into the wind, swings a little, and spins when somebody turns the wheel
    const home = Math.atan2(-U.uWind.value.y, U.uWind.value.x) + PI + 0.22 * Math.sin(t * 0.43) + 0.1 * Math.sin(t * 1.21); if (this.power > 0.03) { st.v = damp(st.v, 14 * this.power, 3, dt); st.a += st.v * dt; st.wheel += st.v * 0.35 * dt; } else { st.v = damp(st.v, 0, 1.2, dt); let d = ((home - st.a) % (2 * PI) + 3 * PI) % (2 * PI) - PI; if (!Number.isFinite(d)) d = 0; st.a += st.v * dt + d * Math.min(1, dt * 1.1) * clamp01(1 - st.v / 3); }
    this.next -= dt; if (this.next <= 0) { if (w === 'active' || (w === 'warn' && this.p > 0.45)) { this.next = this.r.range(0.07, 0.24); this.flashK = w === 'active' ? 1 : 0.45; this.cur = this.r.int(0, w === 'active' ? 6 : 2); const b = this.bolts[this.cur]; this.at.set(b.x, -2.4, b.z); this.light(b.x, b.z); } else { this.next = this.r.range(2.5, 7); if (night > 0.45 && this.r.chance(0.6)) { const b = this.bolts[this.r.int(3, 6)]; this.light(b.x, b.z, 0.35 * night); } } }
    this.flashK = Math.max(0, this.flashK - dt * 6.5); const f = this.flashK * (0.6 + 0.4 * Math.sin(t * 90)); this.mesh.visible = w === 'active' && f > 0.02; this.mat.uniforms.uCur.value = this.cur; this.mat.uniforms.uK.value = f;
    if (this.flashK > 0.02 && w !== 'idle') { this.engine.lights.flash(P.x, TOP + 3, P.z, this.white, 260 * f, 38, 9); this.engine.lights.flash(this.at.x, 1.5, this.at.z, this.white, 130 * f, 24, 6); }
    for (let i = 0; i < 3; i++) { const g = this.sea.glows[this.firstGlow + i]; g.k = Math.max(0, g.k - dt * (2.2 + g.k * 5)); }
    this.sea.swell = 0.75 * this.power; this.sea.pace = 1 + 3.2 * this.power;
  }
  private light(x: number, z: number, k = 1): void { const g = this.sea.glows[this.firstGlow + this.slot]; this.slot = (this.slot + 1) % 3; g.x = x; g.z = z; g.y = -3; g.r = 7.5; g.k = 5.5 * k; g.color.copy(this.white); }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
