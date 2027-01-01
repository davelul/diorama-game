/** The thunderbird: hammered copper on a pillar with a wheel of gold. Turn the wheel and it finds out where the weather is; it beats its wings once, its eyes go white, and the weather comes to look. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { Batch, ball, lathe, ring, sheet, sweep, tube, type V2, type V3 } from './kit';
import { Rng } from '@/core/rng';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { PLACES, ground, shore } from './land';
import { FROST, GLYPHS, GOLD, PI, gem, rune } from './craft';

const P = PLACES.cock, Y = ground(P.x, P.z), TOP = Y + 3.9, COPPER = '#d07a48', DEEP = '#a8563a', TEAL = '#55b3a4', TEAL2 = '#7fd0ba';
/** a = heading, v = its speed, wheel = turn of the wheel, flap 0 at rest … 1 wings high … −1 beaten down, white = how white the eyes are */
export interface BirdState { a: number; v: number; wheel: number; flap: number; white: number }
export const bird = (): BirdState => ({ a: 2.8, v: 0, wheel: 0, flap: 0, white: 0 });

/** one feather: a blade with a ridge, rounded at the end. side = across it */
const feather = (b: Batch, from: V3, dir: V3, side: V3, len: number, w: number, color: string, surf: string, curl = 0): void => {
  const l = Math.hypot(...dir), d = dir.map((v) => v / l) as V3, n: V3 = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
  b.add(sheet(2, 6, (u, v): V3 => { const s = (u - 0.5) * 2, k = w * (v < 0.12 ? 0.55 + v * 3.2 : v > 0.72 ? Math.sqrt(Math.max(0.02, 1 - ((v - 0.72) / 0.29) ** 2)) : 0.934 + 0.066), h = 0.16 * w * (1 - Math.abs(s)) - curl * v * v * len; return [0, 1, 2].map((c) => from[c] + d[c] * v * len + side[c] * s * k + n[c] * h) as V3; }, { thick: 0.022 }), surf, { color, jitter: 0.05 });
};

export function thunderbird(b: Batch, st: BirdState): void {
  b.at([P.x, Y, P.z], () => {
    // the pillar: weathered stone, a band of signs, a wheel somebody can turn
    b.add(lathe([[0.94, -0.3], [0.94, 0.12], [0.8, 0.2], [0.8, 0.32], [0.6, 0.40], [0.52, 1.0], [0.60, 1.08], [0.60, 1.22], [0.36, 1.34], [0.30, 1.5], [0.24, 2.9], [0.34, 3.02], [0.34, 3.14], [0.18, 3.24], [0, 3.24]], 8, { crease: 20, bevel: 0.025 }), 'limestone', { color: '#e6dccb' });
    b.add(lathe([[0.27, 1.5], [0.33, 1.54], [0.33, 1.64], [0.27, 1.68]], 8, { crease: 20 }), 'brass.polished'); b.add(lathe([[0.245, 2.66], [0.31, 2.7], [0.31, 2.8], [0.24, 2.84]], 8, { crease: 20 }), 'brass.polished'); for (let i = 0; i < 4; i++) b.at([0, 0, 0], (i * PI) / 2 + PI / 8 * 0, () => b.at([0, 2.18, 0.295], [-0.045, 0, 0], () => rune(b, GLYPHS[[7, 2, 9, 4][i]], 0.42, { w: 0.022 })));
    b.node('wheel', [0, 0.86, 0], 0, (w) => { w.add(ring(0.98, 0.05, 36, 8), 'brass.polished', { color: GOLD }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, c = Math.sin(a), s = Math.cos(a); w.add(tube([[c * 0.5, 0, s * 0.5], [c * 1.16, 0, s * 1.16]], 0.032, { around: 6 }), 'brass.polished', { color: GOLD }); gem(w, [c * 1.24, 0, s * 1.24], 0.075, 0.13, 0.13, FROST); } }, (o) => { o.rotation.y = st.wheel; });
  });
  b.node('bird', [P.x, TOP, P.z], 0, (c) => {
    c.add(ball(0.30, 16), 'brass.polished', { at: [0, -0.28, 0], color: GOLD }); c.add(ring(0.42, 0.04, 28, 7), 'brass.polished', { at: [0, -0.28, 0], rot: [0.3, 0, 0.2], color: GOLD });
    const at = (rad: number[], t: number): number => { const f = t * (rad.length - 1), i = Math.min(rad.length - 2, Math.floor(f)); return lerp(rad[i], rad[i + 1], f - i); }, oval = (k: number): V2[] => Array.from({ length: 14 }, (_, i): V2 => { const a = (i / 14) * 2 * PI; return [Math.cos(a) * k, Math.sin(a)]; });
    const rad = [0.07, 0.24, 0.36, 0.38, 0.27, 0.19, 0.15]; c.add(sweep(oval(0.84), [[-0.62, 0.40, 0], [-0.38, 0.40, 0], [-0.08, 0.46, 0], [0.20, 0.62, 0], [0.36, 0.92, 0], [0.42, 1.18, 0], [0.50, 1.34, 0]], { smooth: true, seg: 20, scale: (t) => at(rad, t), up: [0, 0, 1], crease: 160 }), 'copper', { color: COPPER });
    // ruff, breast laid in scales
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42 + (r % 2) * 0.2, y = 1.08 - r * 0.17, w = 0.20 + r * 0.055, x = 0.42 - r * 0.07; feather(c, [x + Math.cos(a) * w * 0.72, y, Math.sin(a) * w * 0.86], [Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35], [-Math.sin(a), 0, Math.cos(a)], 0.27, 0.09, r % 2 ? TEAL2 : TEAL, 'copper.patina'); }
    // head: heavy brow, hooked beak of gold, a crest like a flame
    c.add(ball(0.19, 14, 0.94), 'copper', { at: [0.55, 1.42, 0], scale: [1.18, 1, 0.9], color: COPPER }); c.add(sweep([[-0.5, -0.55], [0.5, -0.55], [0.34, 0.5], [-0.34, 0.5]], [[0.66, 1.43, 0], [0.82, 1.44, 0], [0.95, 1.38, 0], [1.0, 1.24, 0]], { smooth: true, seg: 9, up: [0, 0, 1], scale: (t) => 0.20 * (1 - 0.9 * t * t), crease: 30 }), 'brass.polished', { color: '#ffd25e' });
    for (const s of [-1, 1]) c.add(sweep([[-0.5, -0.3], [0.5, -0.3], [0, 0.6]], [[0.74, 1.5, s * 0.08], [0.60, 1.56, s * 0.15], [0.42, 1.60, s * 0.19], [0.28, 1.7, s * 0.24]], { smooth: true, seg: 7, scale: (t) => 0.085 * (1 - 0.75 * t) }), 'brass.polished', { color: GOLD });
    for (let i = 0; i < 7; i++) { const f = i / 6, z = ((i % 3) - 1) * 0.09; feather(c, [0.5 - f * 0.16, 1.57 - f * 0.16, z * 0.8], [-0.55 - 0.5 * f, 0.95 - 0.75 * f, z * 1.3], [0.1, 0, 1], 0.62 - 0.16 * f, 0.065, i % 2 ? GOLD : DEEP, i % 2 ? 'brass.polished' : 'copper', -0.14); }
    c.node('eyes', [0, 0, 0], 0, (e) => { for (const s of [-1, 1]) e.add(ball(0.045, 8), ['glow.always', { emissive: 2.2 }], { at: [0.68, 1.465, s * 0.142], color: '#ffd76a' }); }); c.node('white', [0, 0, 0], 0, (e) => { for (const s of [-1, 1]) { e.add(ball(0.07, 9), ['glow.always', { emissive: 5 }], { at: [0.69, 1.465, s * 0.145], color: '#eaf6ff' }); e.add(tube([[0.7, 1.47, s * 0.17], [0.5, 1.56, s * 0.28], [0.22, 1.66, s * 0.34]], (t) => 0.028 * (1 - t), { around: 5 }), ['glow.always', { emissive: 4 }], { color: '#bfe4ff' }); } }, (o) => { o.visible = st.white > 0.03; o.scale.setScalar(1); });
    // wings: an arm, three rows of feathers; they stand half raised, as if it had just landed or thought better of it
    for (const s of [-1, 1]) c.node('wing', [0.16, 0.78, s * 0.24], 0, (w) => {
      const arm: V3[] = [[0, 0, 0], [0.20, 0.04, s * 0.55], [0.06, 0.02, s * 1.18]], on = (t: number): V3 => { const q = t < 0.5 ? [arm[0], arm[1], t * 2] : [arm[1], arm[2], t * 2 - 1], [a, e, k] = q as [V3, V3, number]; return [0, 1, 2].map((i) => lerp(a[i], e[i], k)) as V3; };
      w.add(tube([on(0), on(0.25), on(0.5), on(0.75), on(1)], (t) => 0.105 * (1 - 0.55 * t), { around: 8 }), 'copper', { color: COPPER });
      for (let i = 0; i < 11; i++) { const f = i / 10, p = on(f), a = lerp(0.15, 1.42, f), len = lerp(0.85, 1.62, Math.sin(Math.min(1, f * 1.15) * PI * 0.62)); feather(w, [p[0] - 0.04, p[1] - 0.02, p[2]], [-Math.cos(a), -0.03, s * Math.sin(a)], [Math.sin(a), 0, s * Math.cos(a)], len, 0.118, i % 2 ? COPPER : DEEP, 'copper', s * -0.10); feather(w, [p[0] - 0.04 - Math.cos(a) * len * 0.70, p[1] - 0.032 + 0.03, p[2] + s * Math.sin(a) * len * 0.70], [-Math.cos(a), -0.12, s * Math.sin(a)], [Math.sin(a), 0, s * Math.cos(a)], len * 0.31, 0.10, GOLD, 'brass.polished', s * -0.10); }
      for (let i = 0; i < 9; i++) { const f = i / 8, p = on(f * 0.96), a = lerp(0.1, 1.25, f); feather(w, [p[0], p[1] + 0.035, p[2]], [-Math.cos(a), -0.05, s * Math.sin(a)], [Math.sin(a), 0, s * Math.cos(a)], lerp(0.52, 0.78, f), 0.115, i % 2 ? TEAL : TEAL2, 'copper.patina'); } for (let i = 0; i < 7; i++) { const f = (i + 0.3) / 7, p = on(f * 0.94), a = lerp(0.05, 1.1, f); feather(w, [p[0] + 0.04, p[1] + 0.085, p[2]], [-Math.cos(a), -0.06, s * Math.sin(a)], [Math.sin(a), 0, s * Math.cos(a)], 0.36, 0.10, i % 2 ? GOLD : '#ffd878', 'brass.polished'); }
    }, (o, t) => { const k = st.flap, rest = 0.30 + 0.035 * Math.sin(t * 0.9); o.rotation.x = -s * (k >= 0 ? lerp(rest, 1.12, k) : lerp(rest, -0.42, -k)); o.rotation.y = s * 0.12; });
    // tail: seven blades spread over the edge of the ball
    for (let i = 0; i < 7; i++) { const f = (i - 3) / 3, a = f * 0.52; feather(c, [-0.5, 0.42, f * 0.06], [-Math.cos(a), -0.42 - 0.12 * (1 - Math.abs(f)), Math.sin(a)], [Math.sin(a), 0, Math.cos(a)], 1.12 - 0.22 * Math.abs(f), 0.115, i % 2 ? TEAL : COPPER, i % 2 ? 'copper.patina' : 'copper', 0.05); feather(c, [-0.5 - Math.cos(a) * 0.74, 0.445 - 0.33 - 0.05, f * 0.06 + Math.sin(a) * 0.74], [-Math.cos(a), -0.44, Math.sin(a)], [Math.sin(a), 0, Math.cos(a)], 0.40 - 0.1 * Math.abs(f), 0.10, GOLD, 'brass.polished'); }
    for (const s of [-1, 1]) { c.add(tube([[-0.02, 0.44, s * 0.15], [-0.05, 0.2, s * 0.17], [0.02, 0.0, s * 0.12]], (t) => 0.085 - 0.04 * t, { around: 7 }), 'copper', { color: DEEP }); for (let k = 0; k < 4; k++) { const a = k < 3 ? (k - 1) * 0.6 : PI, x = Math.cos(a), z = Math.sin(a); c.add(tube([[0.02, 0.01, s * 0.12], [0.02 + x * 0.13, 0.02, s * 0.12 + z * 0.13], [0.02 + x * 0.2, -0.09, s * 0.12 + z * 0.2]], (t) => 0.03 * (1 - 0.6 * t), { around: 5 }), 'brass.polished', { color: GOLD }); } }
  }, (o) => { o.rotation.y = st.a; o.scale.setScalar(1.28); });
}

/** Lightning: a few bolts drawn once, thrown again and again, and the light they throw up through the sea of clouds. */
export class Storm {
  readonly mesh: THREE.Mesh; phase: 'warn' | 'active' | 'idle' = 'idle'; p = 0; power = 0; private mat: THREE.ShaderMaterial; private r = new Rng('storm'); private next = 0; private flashK = 0; private at = new THREE.Vector3(); private white = new THREE.Color('#cfe0ff'); private bolts: { x: number; z: number }[] = []; private cur = 0; private glow = [0, 0]; private gi = 0; private beat = 0;
  constructor(private engine: Engine, private st: BirdState, sea: number) {
    const pos: number[] = [], nxt: number[] = [], dat: number[] = [], idx: number[] = []; const r = new Rng('bolts'), N = 7; const ribbon = (pts: V3[], w0: number, w1: number, id: number): void => { const b0 = pos.length / 3; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], w = lerp(w0, w1, i / (pts.length - 1)); for (const s of [-1, 1]) { pos.push(...p); nxt.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); dat.push(s, w, id); } if (i) { const a = b0 + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); };
    // two cards of light just over the clouds: they come first and lie under the bolts
    for (const id of [50, 51]) { const b0 = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(0, sea + 9.5, 0); nxt.push(0, 1, 0); dat.push(u, v, id); } idx.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2); }
    const jag = (a: V3, b: V3, n: number, amp: number): V3[] => { let P2: V3[] = [a, b]; for (let k = 0; k < n; k++) { const o: V3[] = [P2[0]]; for (let i = 1; i < P2.length; i++) { const p = P2[i - 1], q = P2[i], m = amp * Math.pow(0.52, k); o.push([(p[0] + q[0]) / 2 + r.range(-m, m), (p[1] + q[1]) / 2 + r.range(-m, m) * 0.5, (p[2] + q[2]) / 2 + r.range(-m, m)], q); } P2 = o; } return P2; };
    const low = sea + 7, tip: V3 = [P.x, TOP + 2.2, P.z]; for (let i = 0; i < N; i++) { let x = 0, z = 0, g = 0; do { const a = r.next() * 2 * PI, d = r.range(7, 25); x = Math.sin(a) * d; z = Math.cos(a) * d; } while (shore(x, z) < 1.4 && g++ < 99); this.bolts.push({ x, z }); const sky: V3 = [x * 0.55 + r.range(-5, 5), 24, z * 0.55 - 6]; const main = i < 3 ? jag(sky, tip, 5, 2.6) : jag(sky, [x, low, z], 6, 3.0); ribbon(main, 0.13, 0.07, i); for (let k = 0; k < 4; k++) { const j = r.int(6, main.length - 6), s = main[j]; ribbon(jag(s, [s[0] + r.range(-4, 4), s[1] - r.range(2, 5), s[2] + r.range(-4, 4)], 4, 0.9), 0.06, 0.008, i); } if (i < 3) ribbon(jag(tip, [x, low, z], 6, 1.8), 0.09, 0.04, i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(nxt, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(dat, 3)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ name: 'bolts', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uCur: { value: 0 }, uK: { value: 0 }, uTime: U.uTime, uG0: { value: new THREE.Vector4() }, uG1: { value: new THREE.Vector4() } },
      vertexShader: /* glsl */`attribute vec3 aDir, aB; uniform float uCur; uniform vec4 uG0, uG1; varying vec3 vS;
        void main(){ if (aB.z > 40.0) { vec4 g = aB.z < 50.5 ? uG0 : uG1; vS = vec3(aB.xy, g.w); vec3 p = vec3(g.x + aB.x*24.0, position.y, g.z + aB.y*24.0); gl_Position = g.w > 0.01 ? projectionMatrix*viewMatrix*vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec3 v = cameraPosition - position; vec3 s = normalize(cross(aDir, v)); vS = vec3(aB.x, 0.0, -1.0); vec3 p = position + s*aB.x*aB.y*5.0*(length(v)/50.0*0.5 + 0.5); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); if (abs(aB.z - uCur) > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: /* glsl */`uniform float uK; varying vec3 vS; void main(){ if (vS.z > -0.5) { float r = length(vS.xy), a = atan(vS.y, vS.x), e = r*(1.0 + 0.10*sin(a*5.0 + 1.0) + 0.06*sin(a*9.0)), k = smoothstep(1.0, 0.0, e); k = 0.55*k*k + 0.45*smoothstep(0.52, 0.44, e)*k + 0.5*smoothstep(0.22, 0.17, e); gl_FragColor = vec4(vec3(0.62, 0.74, 1.0)*k*vS.z, 0.0); return; }
        float d = abs(vS.x), c = smoothstep(0.24, 0.10, d), h = exp(-d*d*7.0)*(1.0 - d); gl_FragColor = vec4((vec3(1.0, 0.98, 1.0)*c*14.0 + vec3(0.36, 0.50, 1.0)*h*1.5)*uK, 0.0); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.userData.noFit = true; this.mesh.name = 'lightning';
  }
  /** t = clock; idle weather mutters by itself at night, far down in the clouds */
  update(dt: number, t: number, night: number): void {
    const w = this.phase, st = this.st, target = w === 'warn' ? 0.55 * smooth(0, 1, this.p) : w === 'active' ? 1 : 0; this.power = damp(this.power, target, w === 'idle' ? 0.8 : 5, dt); this.beat = w === 'active' ? this.beat + dt : 0;
    // wings go up while it gathers, come down once, and settle
    const flap = w === 'warn' ? smooth(0, 0.85, this.p) : w === 'active' ? (this.beat < 0.16 ? lerp(1, -1, smooth(0, 0.16, this.beat)) : lerp(-1, 0, smooth(0.3, 1.1, this.beat))) : 0; st.flap = w === 'active' ? flap : damp(st.flap, flap, w === 'warn' ? 9 : 3, dt); st.white = damp(st.white, w === 'idle' ? 0 : w === 'active' ? 1 : this.p > 0.25 ? 1 : 0, w === 'idle' ? 2.5 : 12, dt);
    // it looks into the wind, swings a little, and comes round when somebody turns the wheel
    const home = Math.atan2(-U.uWind.value.y, U.uWind.value.x) + PI + 0.22 * Math.sin(t * 0.43) + 0.1 * Math.sin(t * 1.21); if (w === 'warn') { st.v = damp(st.v, 7, 4, dt); st.a += st.v * dt; st.wheel += st.v * 0.6 * dt; } else { st.v = damp(st.v, 0, w === 'active' ? 9 : 1.2, dt); let d = ((home - st.a) % (2 * PI) + 3 * PI) % (2 * PI) - PI; if (!Number.isFinite(d)) d = 0; st.a += st.v * dt + (w === 'active' ? 0 : d * Math.min(1, dt * 1.1) * clamp01(1 - st.v / 3)); st.wheel += st.v * 0.6 * dt; }
    this.next -= dt; if (this.next <= 0) { if (w === 'active' || (w === 'warn' && this.p > 0.45)) { this.next = this.r.range(0.07, 0.24); this.flashK = w === 'active' ? 1 : 0.45; this.cur = this.r.int(0, w === 'active' ? 6 : 2); const b = this.bolts[this.cur]; this.at.set(b.x, -2.4, b.z); this.light(b.x, b.z, w === 'active' ? 1 : 0.5); } else { this.next = this.r.range(2.5, 7); if (night > 0.45 && this.r.chance(0.6)) { const b = this.bolts[this.r.int(3, 6)]; this.light(b.x, b.z, 0.22 * night); } } }
    this.flashK = Math.max(0, this.flashK - dt * 6.5); const f = this.flashK * (0.6 + 0.4 * Math.sin(t * 90)); this.mat.uniforms.uCur.value = w === 'active' && f > 0.02 ? this.cur : -9; this.mat.uniforms.uK.value = f; for (let i = 0; i < 2; i++) { this.glow[i] = Math.max(0, this.glow[i] - dt * 2.9 * (0.35 + this.glow[i])); (this.mat.uniforms[i ? 'uG1' : 'uG0'].value as THREE.Vector4).w = this.glow[i]; }
    this.mesh.visible = this.glow[0] + this.glow[1] + f > 0.01;
    if (this.flashK > 0.02 && w !== 'idle') { this.engine.lights.flash(P.x, TOP + 3, P.z, this.white, 190 * f, 38, 9); this.engine.lights.flash(this.at.x, 1.5, this.at.z, this.white, 100 * f, 24, 6); }
  }
  private light(x: number, z: number, k = 1): void { this.gi ^= 1; this.glow[this.gi] = k; (this.mat.uniforms[this.gi ? 'uG1' : 'uG0'].value as THREE.Vector4).set(x, 0, z, k); }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
