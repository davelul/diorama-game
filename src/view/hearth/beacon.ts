/**
 * THE BROKEN LIGHT: a lighthouse that lost its lantern when the islands rose, and carries the Hearth instead. For Lighthouse Cove, and for any tower that is to hold a star in the open.
 *
 *     dressing.ts   b.at([x, ROCK_Y, z], turn, () => brokenLight(b));                      // the tower itself, in the level's own batch. Origin on the rock, door toward local +Z
 *     art.ts        const light = new Beacon(engine, { rock: [x, ROCK_Y, z], turn });  group.add(light.group);
 *                   update(dt, t, day, night) { light.update(dt, t, day, night); }   onLamp(hp, age) { light.health(hp, age); }   dispose() { light.dispose(); }
 * `Beacon` is the star in its crown (view/hearth), its light on the surroundings, and the two beams that sweep the night: blue-white while the star is well, ember red when it is failing. It replaces bulb, optic, glass, roof, vane, lamp light and the old beam.
 * The heart of the star stands HEART over the rock: low enough to be in the picture when the play camera looks at the last stretch of road. Not exported from view/hearth/index.ts, so only the level that wants it pays for it.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { Batch, ball, box, cyl, extrude, lathe, ring, tube, type SurfaceDef, type V2, type V3 } from '@/kit';
import { RED, WHITE, door, lantern, pane } from '@/levels/cove/parts';
import { Hearth, newTint, tintOf } from './index';

const TAU = Math.PI * 2, FOOT = 0.40, GALLERY = 2.56, RG = 2.36;
/** heart of the star over the rock, and the size of the star that fits the crown of this tower */
export const HEART = 5.16, SIZE = 1.3;
const radius = (y: number): number => 1.86 - 0.30 * ((y - FOOT) / (GALLERY - FOOT)) ** 0.7, CAST: [string, Partial<SurfaceDef>] = ['enamel', { wear: 0, edge: 0, dirt: 0, macro: 0, rough: 1.25 }], GOLD = '#e9b64e';
const around = (n: number, r: number, y: number, f: (at: V3, yaw: number, i: number) => void, a0 = 0): void => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; f([Math.sin(a) * r, y, Math.cos(a) * r], a, i); } };

/** The tower: three broad bands of white and red on a granite foot, a gallery whose rail is torn open toward the road, the stump of the lantern room, and plates of the old tower that never came down. */
export function brokenLight(b: Batch): void {
  const R = b.rng;
  // --- footing: one course of dressed granite on the living rock, two steps up to the door
  for (const [y, h, r, n] of [[0.0, 0.42, 2.34, 16]]) around(n, r - 0.24, y + h / 2 - 0.06, (at, yaw) => b.add(box((TAU * r) / n - 0.02, h, 0.54, { rng: R, bevel: 0.05, wobble: 0.02 }), 'granite', { at, rot: yaw + R.range(-0.02, 0.02), color: '#b9b4c4', jitter: 0.12 }), y);
  b.add(cyl(2.20, 2.16, 0.1, 40), 'granite', { at: [0, FOOT - 0.09, 0], color: '#a8a3b4' });
  for (let i = 0; i < 2; i++) b.add(box(1.5 + i * 0.2, 0.25, 0.5, { rng: R, bevel: 0.04, wobble: 0.02 }), 'granite', { at: [0, FOOT - 0.12 - i * 0.2, 2.22 + i * 0.38], jitter: 0.08, color: '#c2bdcc' });
  // --- three bands of cast iron, flanged
  const N = 3, dh = (GALLERY - FOOT) / N, band = [WHITE, RED, WHITE];
  for (let k = 0; k < N; k++) { const y0 = FOOT + k * dh, y1 = y0 + dh, r0 = radius(y0), r1 = radius(y1), c = band[k];
    b.add(lathe([[r0, y0 + 0.03], [(r0 + r1) / 2 - 0.006, (y0 + y1) / 2], [r1, y1 - 0.03]], 48, { bevel: 0 }), CAST, { color: c, jitter: 0.02 }); b.add(lathe([[r1 - 0.02, y1 - 0.06], [r1 + 0.07, y1 - 0.065], [r1 + 0.07, y1 + 0.065], [r1 - 0.02, y1 + 0.06]], 48, { bevel: 0.012 }), CAST, { color: c }); }
  for (const a of [1.35, -1.5, 2.9]) { const y = 1.18, r = radius(y + 0.3); b.at([Math.sin(a) * r, y, Math.cos(a) * r], [-0.1, a, 0], () => { b.add(box(0.56, 0.94, 0.14, { bevel: 0.03 }), CAST, { at: [0, 0.38, -0.02], color: a === 1.35 ? WHITE : WHITE }); pane(b, 0.36, 0.72, [0, 0.02, 0.06], { style: 1, light: 0.95, tint: '#8fd8ff' }); b.add(box(0.045, 0.74, 0.06), CAST, { at: [0, 0.38, 0.07], color: WHITE }); b.add(box(0.44, 0.045, 0.06), CAST, { at: [0, 0.42, 0.07], color: WHITE }); }); }
  // --- the door the road leads to: as high as whoever comes through it
  b.at([0, FOOT - 0.02, radius(FOOT) - 0.1], 0, () => {
    b.add(box(1.34, 1.84, 0.36, { bevel: 0.05 }), CAST, { at: [0, 0.91, 0], color: WHITE }); door(b, 0.9, 1.58, [0, 0.02, 0.18], { color: '#2f5fc4', pane: false });
    b.add(extrude([[-0.84, 0], [0.84, 0], [0.62, 0.17], [-0.62, 0.17]], 0.56, { bevel: 0.03 }), CAST, { at: [0, 1.82, 0.06], color: RED }); b.add(box(1.62, 0.035, 0.03), 'gold', { at: [0, 1.845, 0.35], color: GOLD });
    b.add(tube([[0.78, 1.50, 0.12], [0.82, 1.68, 0.26], [0.82, 1.66, 0.44]], 0.02, { around: 6 }), 'iron'); lantern(b, [0.82, 1.67, 0.44], { s: 1.05, power: 12, radius: 6, priority: 2 });
  });
  // --- gallery on brackets, its rail torn open toward the road
  const rt = radius(GALLERY), open = (a: number): boolean => { const d = Math.abs(((a + Math.PI) % TAU + TAU) % TAU - Math.PI - 0.5); return d < 0.72; };
  around(14, rt - 0.02, GALLERY - 0.56, (at, yaw) => { if (Math.cos(yaw) < 0.86) b.add(extrude([[0, 0], [0.12, 0.06], [0.3, 0.24], [0.56, 0.38], [0.84, 0.44], [0.84, 0.55], [0, 0.55]], 0.09, { bevel: 0.015, smooth: 50 }), CAST, { at, rot: yaw - Math.PI / 2, color: WHITE }); }, TAU / 28);
  b.add(lathe([[rt - 0.1, GALLERY - 0.03], [RG - 0.06, GALLERY - 0.03], [RG, GALLERY + 0.01], [RG, GALLERY + 0.10], [RG - 0.05, GALLERY + 0.13], [0.6, GALLERY + 0.13]], 48, { bevel: 0.015 }), CAST, { color: WHITE }); b.add(ring(RG, 0.022, 48, 5), 'gold', { at: [0, GALLERY + 0.055, 0], color: GOLD });
  around(14, RG - 0.1, GALLERY + 0.11, (at, yaw, i) => { if (open(yaw)) { if (i % 2) b.add(cyl(0.045, 0.04, 0.34, 7), CAST, { at, rot: [0.5, yaw, 0.2], color: WHITE }); return; } b.add(cyl(0.05, 0.042, 0.72, 7), CAST, { at, rot: yaw, color: WHITE }); b.add(ball(0.085, 8), CAST, { at: [at[0], at[1] + 0.74, at[2]], color: RED }); });
  for (const [h, r, bend] of [[0.36, 0.028, 0.16], [0.70, 0.044, 0.3]]) { const a0 = 0.5 + 0.80, a1 = TAU + 0.5 - 0.80, P: V3[] = []; for (let i = 0; i <= 30; i++) { const k = i / 30, a = a0 + (a1 - a0) * k, e = Math.max(0, 1 - Math.min(k, 1 - k) * 14), q = RG - 0.1 + bend * e * e; P.push([Math.sin(a) * q, GALLERY + 0.11 + h - 0.22 * e * e, Math.cos(a) * q]); } b.add(tube(P, r, { around: 6 }), CAST, { color: WHITE }); }
  // --- the stump of the lantern room: a drum under the crown, and round it what is left of the wall, every piece broken at its own height
  const top = HEART - 1.75 * SIZE; b.add(lathe([[1.46, GALLERY + 0.1], [1.46, GALLERY + 0.18], [1.36, GALLERY + 0.24], [1.34, top + 0.02], [0, top + 0.02]], 40, { bevel: 0.015 }), CAST, { color: WHITE });
  const H = [0.34, 0.62, 0.48, 0.86, 0.70, 0.98, 0.58, 0.90, 0.66, 0.38, 0.52, 0.26]; for (let i = 0; i < 12; i++) { const a = 0.95 + (i / 12) * (TAU - 0.9), h = H[i]; b.add(lathe([[1.62, 0], [1.60, h], [1.48, h + (i % 2 ? 0.06 : -0.06)], [1.50, 0]], 48, { bevel: 0.02, arc: (TAU - 0.9) / 12 - 0.015, start: a }), CAST, { at: [0, GALLERY + 0.12, 0], color: RED, jitter: 0.04 }); }
  // --- plates of the old tower that stayed in the air when the rest fell
  const bits: [number, number, number, number, number, string, number][] = [[2.35, 3.35, 2.65, 0.80, 0.60, RED, 0.95], [-0.95, 3.25, 2.2, 0.62, 0.46, WHITE, 0.3], [-1.35, 3.5, 3.35, 0.74, 0.54, RED, 0.5]];   // angle · distance · height · tall · how much of the round · paint · which way it has turned
  bits.forEach(([a, r, y, h, arc, c, yaw], i) => { let y0 = NaN, a0 = 0; b.node(`plate${i}`, [Math.sin(a) * r, y, Math.cos(a) * r], [0.2 * Math.sin(i * 2.1), yaw, 0.34 * Math.cos(i * 1.7)], (v) => { const q = 1.5; v.add(lathe([[q, -h / 2], [q - 0.04, h / 2], [q - 0.16, h / 2 - 0.04], [q - 0.12, -h / 2 + 0.05]], 40, { bevel: 0.02, arc: arc * 1.2, start: -arc * 0.6 }), CAST, { at: [0, 0, -q], color: c, jitter: 0.03 }); v.add(ring(q + 0.012, 0.02, 24, 5, arc * 1.1).rot(0, -arc * 0.55, 0), 'gold', { at: [0, h * 0.34, -q], color: GOLD }); },
    (o, t) => { if (!(y0 === y0)) { y0 = o.position.y; a0 = o.rotation.y; } o.position.y = y0 + 0.14 * Math.sin(t * 0.7 + i * 1.9); o.rotation.y = a0 + 0.12 * Math.sin(t * 0.31 + i); }); });   // nodes live in the level's space: remember where this one was put
}

const COMMON = /* glsl */`uniform sampler2D tDepth; uniform vec2 uRes, uNF; float eye(float d){ float z = d*2.0 - 1.0; return 2.0*uNF.x*uNF.y/(uNF.y + uNF.x - z*(uNF.y - uNF.x)); } float softK(float vz, float r){ return clamp((eye(texture2D(tDepth, gl_FragCoord.xy/uRes).r) - vz)/r, 0.0, 1.0); }`;
/** The star in the crown of the broken light, and its two beams. */
export class Beacon {
  readonly group = new THREE.Group(); readonly hearth: Hearth; private beam: THREE.Mesh; private sweep: THREE.SpotLight | null = null; private tint = newTint(); private col = new THREE.Color(); private hp = 1; private want = 1; private turn: number;
  private u = { uDir: { value: new THREE.Vector3(0, 0, 1) }, uO: { value: new THREE.Vector3() }, uK: { value: 0 }, uLow: { value: 0 }, uCol: { value: this.col }, uCam: U.uCamPos, uTime: U.uTime, tDepth: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar };
  constructor(private engine: Engine, o: { /** where the tower stands on its rock */ rock: V3; turn?: number; size?: number; /** reach of the beams */ length?: number }) {
    const at: V3 = [o.rock[0], o.rock[1] + HEART, o.rock[2]], len = o.length ?? 44; this.turn = o.turn ?? 0; this.hearth = new Hearth(engine, { at, cradle: 'crown', size: o.size ?? SIZE, turn: 0, reach: 11,
      extra: (c, R) => { for (const [a, r, h, n, s] of [[2.2, 1.62, 0.95, 4, 1], [3.7, 1.60, 1.2, 5, 2], [-0.75, 1.56, 0.62, 3, 3]]) c.at([Math.sin(a) * r, R - HEART / SIZE + (GALLERY + 0.06) / SIZE, Math.cos(a) * r], () => c.cluster(n, h, 0.15, 0.6, s), [0, a, 0]); } });
    this.u.uO.value.set(...at); this.group.add(this.hearth.group); this.group.name = 'beacon';
    // two ribbons that turn to the eye: x = along 0..1, y = across -1..1, z = which beam. A pale veil with a brighter core; they start outside the sun's disc and keep clear of the ground
    const N = 20, p: number[] = [], id: number[] = []; for (const s of [1, -1]) for (let i = 0; i <= N; i++) for (const y of [-1, 1]) p.push((i / N) ** 1.5, y, s); for (let q = 0; q < 2; q++) for (let i = 0; i < N; i++) { const a = q * (N + 1) * 2 + i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id);
    this.beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'star beam', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: /* glsl */`uniform vec3 uDir, uO, uCam; varying float vX, vY, vZ, vF; void main(){ vec3 D = normalize(uDir*position.z + vec3(0., .012, 0.)); float x = ${(SIZE * 0.4).toFixed(2)} + position.x*${len.toFixed(1)}; vec3 P = uO + D*x, V = normalize(uCam - P), S = normalize(cross(D, V)); P += S*position.y*(.55 + x*.062); vX = position.x; vY = position.y; float c = dot(D, V); vF = .55 + 1.5*pow(max(0., c), 5.) + .45*(1. - abs(c)); vec4 mv = viewMatrix*vec4(P, 1.); vZ = -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform vec3 uCol; uniform float uK, uLow, uTime; varying float vX, vY, vZ, vF; ${COMMON} void main(){ float y = abs(vY), w = max(fwidth(vY)*1.2, .012), edge = smoothstep(.94, .94 - w*2., y), core = smoothstep(.46, .46 - w*2., y), a = (.11*edge + .13*core)*smoothstep(.03, .16, vX)*(.94 + .06*sin(vX*9. - uTime*.5))*vF*(1. - smoothstep(.22, 1., vX))*softK(vZ, 2.6)*uK; gl_FragColor = vec4(mix(uCol, vec3(1.), .35*core*(1. - uLow))*a, a*mix(.30, .85, uLow)); }` }));
    this.beam.name = 'star beam'; this.beam.frustumCulled = false; this.beam.layers.set(LAYER.FX); this.beam.renderOrder = 2; this.group.add(this.beam);
    // the beams also touch what they pass over: one real spotlight, no shadow
    if (engine.quality.name !== 'low') { const s = (this.sweep = new THREE.SpotLight('#cfe8ff', 0, 64, 0.3, 1, 0.6)); s.position.set(...at); s.layers.enableAll(); this.group.add(s, s.target); }
  }
  /** the level's onLamp */
  health(hp: number, age = 99): void { this.want = hp; this.hearth.health(hp, age); }
  update(dt: number, t: number, day: number, night: number): void {
    this.hp += (this.want - this.hp) * (1 - Math.exp(-5 * dt)); if (!dt) this.hp = this.want; const hp = this.hp; this.hearth.update(dt); tintOf(hp, this.tint); this.col.copy(this.tint.light).lerp(WHITE_, 0.22 * hp); void day;
    const gut = hp < 0.34 ? 0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7.3) : 1, yaw = this.turn + t * 0.36, k = Math.max(night, 0.02) * (hp <= 0.001 ? 0 : 1) * gut; const low = Math.min(1, Math.max(0, (0.6 - hp) / 0.3)); this.u.uLow.value = low;   // failing: the beam turns to ember and covers what is behind it, or red on a blue night would only look purple
    this.u.uDir.value.set(Math.sin(yaw), 0, Math.cos(yaw)); this.u.uK.value = k * (1.15 + 1.1 * low); this.beam.visible = k > 0.03;
    if (this.sweep) { const q = this.sweep, o = this.u.uO.value, s = Math.cos(yaw + 0.75) > 0 ? 1 : -1; q.target.position.set(o.x + Math.sin(yaw) * s * 26, 0.5, o.z + Math.cos(yaw) * s * 26); q.intensity = 52 * night * k * Math.min(1, Math.abs(Math.cos(yaw + 0.75)) * 3); q.color.copy(this.col); } // whichever of the two points into the picture gets the light
  }
  dispose(): void { this.hearth.dispose(); this.beam.geometry.dispose(); (this.beam.material as THREE.Material).dispose(); this.sweep?.dispose(); this.group.removeFromParent(); }
}
const WHITE_ = new THREE.Color(1, 1, 1);
