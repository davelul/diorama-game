/** The observatory: a round plaster drum under a brass dome that opens when the light goes, a telescope with a glass eye, and the porch where the Lamp burns. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { patchMaterial } from '@/render/patch';
import { Batch, ball, box, cyl, lantern, lathe, ring, sheet, tube, window as pane, type V2, type V3 } from './kit';
import { clamp01, damp, lerp, smooth } from '@/core/math';
import { LAMP, PLACES, ground } from './land';

const O = PLACES.obs, Q = PLACES.porch, PI = Math.PI;
export const FLOOR = ground(O.x, O.z) + 0.1, FACE = Math.atan2(Q.x - O.x, Q.z - O.z);
const RD = 3.28, WALL = 2.75, DOME = FLOOR + WALL + 0.62, SLIT = 0.62;
const DAYLIGHT = '#f4e3cf', TRIM = '#e9dcc6';

export interface Obs { update(dt: number, t: number, night: number): void; open: number }
/** a strip of the dome from the front horizon over the top: a0..a1 = angle from the slit's middle plane, e0..e1 = along the slit (0 front … π back) */
const strip = (r: number, a0: number, a1: number, e0: number, e1: number, nu: number, nv: number, thick = 0.045) => sheet(nu, nv, (u, v): V3 => { const a = lerp(a0, a1, u), e = lerp(e0, e1, v); return [Math.sin(a) * r, Math.cos(a) * Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r]; }, { thick });

export function observatory(b: Batch): Obs {
  const st: Obs = { open: 0, update: () => undefined }, state = { turn: 0, aim: 0, blink: 0, look: 0 }; const y0 = FLOOR;
  b.at([O.x, y0, O.z], FACE, () => {
    // drum
    b.add(lathe([[RD + 0.22, -0.9], [RD + 0.22, 0.24], [RD + 0.12, 0.34], [RD + 0.12, 0.42]], 56, { bevel: 0.02 }), 'limestone', { color: '#d8cbb4' });
    b.add(lathe([[RD, 0.4], [RD, WALL]], 56), 'plaster', { color: DAYLIGHT });
    b.add(lathe([[RD, WALL - 0.02], [RD + 0.1, WALL + 0.02], [RD + 0.1, WALL + 0.12], [RD + 0.2, WALL + 0.2], [RD + 0.34, WALL + 0.26], [RD + 0.34, WALL + 0.38], [RD + 0.05, WALL + 0.42], [RD + 0.05, WALL + 0.5]], 56, { bevel: 0.015 }), 'limestone', { color: TRIM });
    b.add(lathe([[RD - 0.08, WALL + 0.42], [RD + 0.06, WALL + 0.44], [RD + 0.06, WALL + 0.52], [RD - 0.02, WALL + 0.58]], 56, { bevel: 0.01 }), 'brass.polished');
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; b.at([Math.sin(a) * RD, 0, Math.cos(a) * RD], a, () => { b.add(box(0.32, WALL - 0.4, 0.16, { bevel: 0.02 }), 'limestone', { at: [0, WALL / 2 + 0.2, 0.03], color: TRIM }); b.add(box(0.42, 0.12, 0.22, { bevel: 0.02 }), 'limestone', { at: [0, WALL - 0.1, 0.04], color: TRIM }); b.add(box(0.42, 0.14, 0.22, { bevel: 0.02 }), 'limestone', { at: [0, 0.49, 0.04], color: TRIM }); }); }
    for (let i = 1; i < 12; i++) { const a = (i / 12) * 2 * PI; if (i > 4 && i < 8) continue; b.at([Math.sin(a) * (RD - 0.02), 0.95, Math.cos(a) * (RD - 0.02)], a, () => pane(b, { w: 0.62, h: 1.25, arch: true, panes: [2, 3], frame: '#5f8ea8', proud: true, style: i % 2 ? 'plain' : 'curtains', lit: 0.95, light: i === 1 || i === 11 })); }
    // zodiac plaques between cornice and windows: twelve small brass phases of the moon
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * PI, r = RD + 0.345; b.add(cyl(0.075, 0.075, 0.03, 14).rot(PI / 2, 0, 0), i % 3 ? 'brass.polished' : 'brass', { at: [Math.sin(a) * r, WALL + 0.32, Math.cos(a) * r], rot: a }); }
    // steps round the front
    b.add(lathe([[RD + 1.0, -0.9], [RD + 1.0, -0.02], [RD + 0.2, 0.0]], 40, { bevel: 0.02 }), 'limestone', { color: '#cfc2ab' });
  });
  // ---- dome, turning on its rail
  b.node('dome', [O.x, DOME, O.z], FACE, (d) => {
    const R = RD + 0.02, a0 = Math.asin(SLIT / R), B1 = '#c9a052'; d.add(ring(R - 0.28, 0.055, 40, 6), 'glow', { at: [0, 0.32, 0] });   // the night watch reads its charts by this
    for (const s of [-1, 1]) {
      const n = 7; for (let k = 0; k < n; k++) { const e0 = (k / n) * PI, e1 = ((k + 1) / n) * PI; d.add(s > 0 ? strip(R, a0, PI / 2, e0, e1, 9, 4) : strip(R, -PI / 2, -a0, e0, e1, 9, 4), 'brass', { color: B1, jitter: 0.05, wear: -0.1 }); }
      // seams
      for (let k = 0; k <= n; k++) { const e = (k / n) * PI; d.add(tube(Array.from({ length: 9 }, (_, i): V3 => { const a = lerp(a0, PI / 2, i / 8) * s; return [Math.sin(a) * (R + 0.03), Math.cos(a) * Math.sin(e) * (R + 0.03), Math.cos(a) * Math.cos(e) * (R + 0.03)]; }), 0.035, { around: 5, caps: false }), 'brass.polished'); }
      for (const a of [a0, 0.62, 1.02]) d.add(tube(Array.from({ length: 25 }, (_, i): V3 => { const e = (i / 24) * PI; return [Math.sin(a) * s * (R + 0.03), Math.cos(a) * Math.sin(e) * (R + 0.03), Math.cos(a) * Math.cos(e) * (R + 0.03)]; }), a === a0 ? 0.06 : 0.032, { around: 6, caps: false }), 'brass.polished');
      d.add(ball(0.12, 12), 'brass.polished', { at: [s * (R + 0.08), 0.12, 0] });
    }
    d.add(strip(R - 0.01, -a0, a0, PI * 0.62, PI, 3, 7), 'brass', { color: B1 });
    d.add(lathe([[R + 0.09, -0.06], [R + 0.13, 0], [R + 0.13, 0.14], [R + 0.05, 0.2]], 56, { bevel: 0.012 }), 'brass.polished'); d.add(lathe([[R - 0.12, -0.02], [R - 0.12, 0.1]], 48).flip(), 'wood.dark', { color: '#3a2a22' });
    // inside: dark blue with small lights, seen through the slit
    d.add(sheet(24, 10, (u, v): V3 => { const a = -u * 2 * PI, e = v * PI * 0.5; return [Math.sin(a) * Math.cos(e) * (R - 0.12), Math.sin(e) * (R - 0.12), Math.cos(a) * Math.cos(e) * (R - 0.12)]; }, { closedU: true }), 'enamel', { color: '#14224f' }); d.add(cyl(R - 0.15, R - 0.15, 0.05, 36), 'wood.walnut', { at: [0, -0.1, 0] });
    d.add(lathe([[0.0, 0], [0.11, 0.0], [0.13, 0.06], [0.05, 0.14], [0.05, 0.3], [0.1, 0.38], [0.02, 0.62], [0, 0.63]], 14), 'brass.polished', { at: [0, R - 0.02, -0.55] });
    // two shutters that part
    for (const s of [-1, 1]) d.node('shutter', [0, 0, 0], 0, (q) => { q.add(s > 0 ? strip(R + 0.07, 0, a0 + 0.03, 0.05, PI * 0.63, 3, 14) : strip(R + 0.07, -a0 - 0.03, 0, 0.05, PI * 0.63, 3, 14), 'brass', { color: '#d4ab5a' }); for (let k = 0; k < 6; k++) { const e = 0.16 + k * 0.33; q.add(tube([0.02, 0.5, 0.98].map((f): V3 => { const a = a0 * f * s; return [Math.sin(a) * (R + 0.11), Math.cos(a) * Math.sin(e) * (R + 0.11), Math.cos(a) * Math.cos(e) * (R + 0.11)]; }), 0.026, { around: 5 }), 'brass.polished'); } }, (o) => { o.position.x = s * st.open * (SLIT + 0.03); });
    // ---- the telescope: a retired taxidermist ground the lens
    d.node('scope', [0, 0.35, -0.2], 0, (q) => {
      q.add(lathe([[0, -1.3], [0.2, -1.3], [0.24, -1.22], [0.24, -0.9], [0.33, -0.86], [0.33, 0.5], [0.38, 0.54], [0.38, 0.62], [0.44, 0.66], [0.44, 2.2], [0.5, 2.24], [0.5, 2.34], [0.47, 2.36], [0.47, 3.3], [0.56, 3.36], [0.58, 3.44], [0.58, 3.6], [0.52, 3.66]], 28, { bevel: 0.012 }).rot(PI / 2, 0, 0), 'brass.polished', { color: '#dfb05a' });
      for (const z of [0.0, 1.4, 2.9]) q.add(ring(z < 1 ? 0.345 : z < 2 ? 0.455 : 0.485, 0.022, 26, 6).rot(PI / 2, 0, 0), 'copper', { at: [0, 0, z] }); q.add(tube([[0.42, 0.18, 0.3], [0.52, 0.22, 0.3], [0.52, 0.22, 2.0], [0.42, 0.18, 2.0]], 0.05, { around: 7, smooth: false }), 'brass'); for (const s of [-1, 1]) q.add(cyl(0.2, 0.2, 0.22, 18).rot(0, 0, PI / 2), 'brass', { at: [s * 0.45, 0, 0.1] });
      q.node('eye', [0, 0, 3.42], 0, (e) => { e.add(ball(0.5, 24), 'ceramic', { color: '#f4eee2', jitter: 0, wear: -0.5 }); e.add(lathe([[0, 0.505], [0.12, 0.492], [0.255, 0.437]], 28, { bevel: 0, crease: 120 }).rot(PI / 2, 0, 0), 'lacquer', { color: '#3f86a6', jitter: 0, wear: -1 }); for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * PI; e.add(tube([[Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0.497], [Math.sin(a) * 0.235, Math.cos(a) * 0.235, 0.452]], 0.011, { around: 4, smooth: false }), 'lacquer', { color: i % 2 ? '#7cc0d0' : '#245c80', wear: -1 }); } e.add(lathe([[0, 0.52], [0.09, 0.512], [0.128, 0.499]], 24, { bevel: 0, crease: 120 }).rot(PI / 2, 0, 0), 'lacquer', { color: '#0b0a10', wear: -1, jitter: 0 }); e.add(ball(0.03, 8), 'glow.always', { at: [0.075, 0.09, 0.51], color: '#ffffff' }); }, (o, t) => { o.rotation.y = 0.22 * Math.sin(t * 0.31) + 0.12 * Math.sin(t * 0.83); o.rotation.x = 0.14 * Math.sin(t * 0.43 + 1); });
      for (const s of [1, -1]) q.node('lid', [0, 0, 3.42], 0, (e) => { e.add(sheet(16, 7, (u, v): V3 => { const a = lerp(-PI / 2, PI / 2, u), p = lerp(0.0, 1.35, v); return [Math.sin(a) * Math.cos(p) * 0.54, Math.sin(p) * 0.54 * s, Math.cos(a) * Math.cos(p) * 0.54]; }, { thick: 0.02 }), 'copper', { color: '#c9825c' }); if (s > 0) for (let i = 0; i < 9; i++) { const a = lerp(-1.1, 1.1, i / 8); e.add(tube([[Math.sin(a) * 0.54, 0, Math.cos(a) * 0.54], [Math.sin(a * 1.1) * 0.66, 0.06, Math.cos(a) * 0.66], [Math.sin(a * 1.15) * 0.74, 0.15, Math.cos(a) * 0.72]], (q2) => 0.013 * (1 - q2 * 0.8), { around: 5 }), 'iron', { color: '#2b2320' }); } }, (o) => { o.rotation.x = -s * lerp(0.62, 0.0, state.blink); });
    }, (o) => { const e = 0.55 + 0.32 * state.aim, k = lerp(-1.25, 0.55, smooth(0.35, 1, st.open)); o.rotation.x = -e; o.position.set(0, 0.35 + Math.sin(e) * k, -0.2 + Math.cos(e) * k); });
  }, (o) => { o.rotation.y = FACE + state.turn; });
  // ---- porch: a lighthouse lantern that ended up on dry land, or the opposite
  const py = ground(Q.x, Q.z);
  b.at([Q.x, py, Q.z], FACE, () => {
    b.add(lathe([[1.12, -0.6], [1.12, 0.16], [1.0, 0.24], [1.0, 0.44], [1.06, 0.5], [1.06, 0.56], [0, 0.56]], 8, { crease: 20 }), 'limestone', { color: '#dccfb8', rot: PI / 8 }); const oct = (i: number, r: number): V2 => [Math.sin((i / 8) * 2 * PI + PI / 8) * r, Math.cos((i / 8) * 2 * PI + PI / 8) * r];
    for (let i = 0; i < 8; i++) { const [x, z] = oct(i, 0.96), [x2, z2] = oct(i + 1, 0.96), a = ((i + 0.5) / 8) * 2 * PI + PI / 8, w = Math.hypot(x2 - x, z2 - z); b.add(lathe([[0.055, 0], [0.055, 0.08], [0.036, 0.12], [0.036, 1.5], [0.055, 1.54], [0.055, 1.62]], 8, { bevel: 0.006 }), 'brass.polished', { at: [x, 0.56, z] }); b.at([(x + x2) / 2, 0.56, (z + z2) / 2], a, () => { b.add(box(w, 0.05, 0.05), 'brass.polished', { at: [0, 0.4, 0] }); b.add(box(w, 0.04, 0.04), 'brass.polished', { at: [0, 1.22, 0] }); for (const s of [-0.17, 0.17]) b.add(box(0.022, 0.82, 0.028), 'brass', { at: [s * w, 0.81, 0] }); b.add(box(w - 0.06, 0.38, 0.03, { bevel: 0.01 }), 'enamel', { at: [0, 0.2, 0], color: '#2f5f86' }); b.add(box(w - 0.07, 1.16, 0.012, { bevel: 0 }), 'matte', { at: [0, 1.0, 0], bucket: 'glass', color: '#f2fbff', data: [0, 1, 0, 26] }); }); }
    b.add(lathe([[1.0, 2.16], [1.14, 2.18], [1.14, 2.26], [1.0, 2.34], [0.86, 2.62], [0.52, 2.95], [0.36, 3.02], [0.36, 3.16], [0.44, 3.2], [0.4, 3.32], [0.14, 3.46], [0.08, 3.62], [0.16, 3.72], [0.08, 3.84], [0.02, 4.12], [0, 4.13]], 8, { crease: 20, bevel: 0.012 }), 'brass', { rot: PI / 8, color: '#cfa353' }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; b.add(ball(0.045, 8), 'brass.polished', { at: [Math.sin(a) * 1.1, 2.24, Math.cos(a) * 1.1] }); }
    // burner
    b.add(lathe([[0, 0.56], [0.34, 0.56], [0.36, 0.62], [0.2, 0.7], [0.1, 0.8], [0.1, 0.94], [0.2, 1.0], [0.27, 1.06], [0.27, 1.14], [0.12, 1.18], [0, 1.18]], 24, { bevel: 0.01 }), 'brass.polished'); b.add(ring(0.3, 0.018, 28, 6), 'brass', { at: [0, 1.12, 0] });
    for (const s of [-1, 1]) lantern(b, { at: [s * 1.75, 0, 0.35], kind: 'post', h: 1.55, light: 0.9 });
  });
  st.update = (dt, t, night) => { st.open = damp(st.open, smooth(0.30, 0.62, night), 0.9, dt); state.turn = 0.26 * Math.sin(t * 0.045) * (0.35 + 0.65 * st.open) + 0.1; state.aim = 0.5 + 0.5 * Math.sin(t * 0.07 + 1); const c = t % 6.7, w = Math.min(Math.abs(c - 0.5), Math.abs(c - 4.1), Math.abs(c - 4.45)); state.blink = clamp01(1 - w / 0.13); };
  return st;
}

/** The Lamp itself: a tall flame in a chimney of glass. */
export class CloudLamp {
  readonly group = new THREE.Group(); private light: LogicalLight; private flame: THREE.Mesh; private mat: THREE.MeshStandardMaterial; private halo: THREE.MeshStandardMaterial; private hot = new THREE.Color('#ffb861'); private cold = new THREE.Color('#ff5a30'); private u = { uK: { value: 1 } }; private hp = 1; private hit = 99; private low = 1; private y: number;
  constructor(private engine: Engine) {
    this.y = ground(Q.x, Q.z) + 1.18; this.mat = patchMaterial(new THREE.MeshStandardMaterial({ color: '#201008', emissive: '#ffb861', emissiveIntensity: 20, roughness: 1 }), { key: 'cloud-flame', uniforms: this.u, vertexPars: 'uniform float uK; varying float vFh;', vertexPos: /* glsl */`float h = position.y; vFh = h; float w = uTime*5.2; transformed.x += (sin(w - h*5.0)*0.05 + sin(w*1.7 - h*8.0)*0.025)*h; transformed.z += (sin(w*0.87 - h*4.4 + 1.0)*0.05)*h; transformed.y *= (0.92 + 0.10*sin(uTime*7.3)*sin(uTime*4.1))*mix(0.45, 1.0, uK);`, fragPars: 'varying float vFh;', fragEmissive: 'float c0 = pow(clamp(dot(normalize(vWNrm), normalize(cameraPosition - vWPos)), 0.0, 1.0), 1.2); totalEmissiveRadiance *= mix(vec3(0.45, 0.60, 1.3), vec3(1.0), smoothstep(0.02, 0.22, vFh))*(0.25 + 1.1*c0)*mix(1.2, 0.55, vFh);' });
    this.flame = new THREE.Mesh(lathe([[0, 0], [0.09, 0.02], [0.165, 0.14], [0.17, 0.26], [0.125, 0.46], [0.06, 0.68], [0.015, 0.86], [0, 0.9]], 20, { bevel: 0, crease: 170 }).toBuffer(), this.mat); this.flame.position.set(Q.x, this.y, Q.z); this.group.add(this.flame);
    this.halo = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffcf8a', emissiveIntensity: 1, roughness: 0.4 }); const cap = new THREE.Mesh(lathe([[0.2, 0.94], [0.27, 0.98], [0.2, 1.02]], 24, { bevel: 0 }).toBuffer(), this.halo); cap.position.copy(this.flame.position); this.group.add(cap);
    this.light = engine.lights.add({ x: LAMP.x, y: LAMP.y, z: LAMP.z, color: '#ffb35c', intensity: 20, radius: 13, flicker: 0.08, priority: 6 });
  }
  set(hp: number, age: number): void { this.hp = hp; if (age < this.hit) this.hit = age; }
  update(dt: number, t: number, night: number): void { this.hit += dt; this.low = damp(this.low, this.hp, 2, dt); const k = clamp01(this.low), dip = 1 - 0.65 * Math.exp(-this.hit * 3) * (0.5 + 0.5 * Math.sin(this.hit * 34)), gut = k < 0.35 ? 0.75 + 0.25 * Math.sin(t * 17) * Math.sin(t * 9.1) : 1; this.u.uK.value = lerp(0.3, 1, k) * dip; this.mat.emissive.copy(this.cold).lerp(this.hot, smooth(0, 0.7, k)); this.mat.emissiveIntensity = lerp(15, 30, night) * dip * gut * lerp(0.6, 1, k); this.halo.emissiveIntensity = 0.8 * dip; this.light.color.copy(this.mat.emissive); this.light.intensity = lerp(9, 42, clamp01(night * 1.2)) * lerp(0.35, 1, k) * dip * gut; }
  /** 0..1, for the glow in the clouds */
  get power(): number { return lerp(0.4, 1, this.low); }
  dispose(): void { this.engine.lights.remove(this.light); this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.mat.dispose(); this.halo.dispose(); }
}
