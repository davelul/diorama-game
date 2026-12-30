/**
 * What moves the meadow: a wind whose fronts travel by summed steps (a change of strength never makes them jump), and the trail of whoever walks through it.
 * The trail is one small two-byte texture over the board: which way, and how far, the blades lie down. Feet press it, time lets it rise again.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { U } from '@/render/shared';
import type { LandField } from '../terrain/field';
import { noiseTex } from '../terrain/bank';
import { BEND } from '../flora/wind';

/** xy = how far the gust fronts have come along the wind, zw = the same for the small breeze */
const FLOW = { value: new THREE.Vector4() };
const flows = new WeakMap<Engine, (r: unknown, dt: number) => void>();
function flow(engine: Engine): void { // clearing a level empties the list of hooks: every meadow asks again, the set keeps one
  let f = flows.get(engine); if (!f) flows.set(engine, f = (_r, dt) => { const w = U.uWind.value, l = Math.hypot(w.x, w.y) || 1, d = Math.min(dt, 0.1) * (2.2 + 3.6 * w.z), v = FLOW.value; v.x += (w.x / l) * d; v.y += (w.y / l) * d; v.z += (w.x / l) * d * 1.7; v.w += (w.y / l) * d * 1.7; }); engine.preRender.add(f);
}

/** seconds after which a trodden blade has risen by two thirds */
const RISE = 1.5;
export class Tread {
  readonly tex: THREE.DataTexture; readonly rect: THREE.Vector4; private data: Uint8Array; private v: Float32Array; private nx: number; private nz: number; private live = false;
  private old = new Float32Array(16).fill(1e9);
  constructor(engine: Engine, private f: LandField) {
    const c = engine.quality.name === 'low' ? 0.7 : 0.5, w = f.nx * 0.125, h = f.nz * 0.125; this.nx = Math.ceil(w / c); this.nz = Math.ceil(h / c); this.v = new Float32Array(this.nx * this.nz * 2); this.data = new Uint8Array(this.nx * this.nz * 2).fill(128);
    this.rect = new THREE.Vector4(f.x0, f.z0, this.nx * c, this.nz * c); this.tex = new THREE.DataTexture(this.data as Uint8Array<ArrayBuffer>, this.nx, this.nz, THREE.RGFormat, THREE.UnsignedByteType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
  }
  /** something of radius r stands at x, y, z and moves along mx, mz (units since last time) */
  press(x: number, y: number, z: number, r: number, mx = 0, mz = 0, k = 1): void {
    const { nx, nz, rect: q, v } = this, c = q.z / nx, R = r + c * 0.6, ml = Math.hypot(mx, mz), ux = ml > 1e-4 ? mx / ml : 0, uz = ml > 1e-4 ? mz / ml : 0; if (Math.abs(this.f.height(x, z) - y) > 1.2) return;
    const i0 = Math.max(0, Math.floor((x - R - q.x) / c)), i1 = Math.min(nx - 1, Math.ceil((x + R - q.x) / c)), j0 = Math.max(0, Math.floor((z - R - q.y) / c)), j1 = Math.min(nz - 1, Math.ceil((z + R - q.y) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = q.x + (i + 0.5) * c - x, dz = q.y + (j + 0.5) * c - z, l = Math.hypot(dx, dz); if (l > R) continue; const t = 1 - l / R, a = Math.min(1, t * 1.8) * k, o = (j * nx + i) * 2, m = Math.min(1, l / (0.45 * R)); let ax = (dx / (l || 1)) * m + ux * (1 - m), az = (dz / (l || 1)) * m + uz * (1 - m); const al = Math.hypot(ax, az) || 1; ax = (ax / al) * a; az = (az / al) * a;
      if (ax * ax + az * az > v[o] * v[o] + v[o + 1] * v[o + 1]) { v[o] = ax; v[o + 1] = az; }
    } this.live = true;
  }
  update(dt: number): void {
    const { v, data } = this, B = BEND.value; for (let i = 0; i < 8; i++) { const b = B[i], ox = this.old[i * 2], oz = this.old[i * 2 + 1]; if (b.w > 0 && b.w < 3) { const mx = b.x - ox, mz = b.z - oz, near = Math.hypot(mx, mz) < 2; this.press(b.x, b.y, b.z, b.w, near ? mx : 0, near ? mz : 0); } this.old[i * 2] = b.w > 0 ? b.x : 1e9; this.old[i * 2 + 1] = b.z; }
    if (!this.live) return; const k = Math.exp(-dt / RISE); let any = false; for (let i = 0; i < v.length; i++) { let q = v[i]; if (q === 0) continue; data[i] = 128 + Math.round(q * 127); q *= k; if (q < 0.004 && q > -0.004) q = 0; else any = true; v[i] = q; if (q === 0) data[i] = 128; } this.live = any; this.tex.needsUpdate = true;
  }
}
const treads = new WeakMap<LandField, { t: Tread; step: (r: unknown, dt: number) => void }>(); let current: Tread | null = null;
/** the trail map of a level, kept up to date by the engine */
export function treadOf(engine: Engine, f: LandField): Tread {
  flow(engine); let e = treads.get(f); if (!e) { const t = new Tread(engine, f); treads.set(f, e = { t, step: (_r, dt) => t.update(Math.min(dt, 0.1)) }); } engine.preRender.add(e.step); return (current = e.t);
}
/** Anything that walks may leave a trail: call it every frame it stands on the ground. Costs a handful of cells. `mx, mz` = its step, only the direction matters */
export function tread(x: number, y: number, z: number, r: number, mx = 0, mz = 0): void { current?.press(x, y, z, r, mx, mz); }

export const meadowUniforms = (t: Tread): Record<string, THREE.IUniform> => ({ tWindN: { value: noiseTex() }, uFlow: FLOW, tTread: { value: t.tex }, uTread: { value: t.rect }, uBig: { value: BEND.value[7] } });
export const MEADOW_GLSL = /* glsl */`
uniform sampler2D tWindN, tTread; uniform vec4 uFlow, uTread, uBig;
/** xy = lean along world xz, z = 0..1 how bright the travelling band is here */
vec3 meadowWind(vec2 p){ vec2 d = normalize(uWind.xy + vec2(1e-4, 0.0)), s = vec2(-d.y, d.x), q = p - uFlow.xy, e = p - uFlow.zw;
  float a = textureLod(tWindN, vec2(dot(q, d)*0.034, dot(q, s)*0.0110), 1.5).r, b = textureLod(tWindN, vec2(dot(e, d)*0.050, dot(e, s)*0.030) + 0.37, 2.0).g; float g = smoothstep(0.50, 0.60, a*0.88 + b*0.12);
  return vec3(d*(uWind.z*(0.16 + 0.34*b) + (0.10 + uWind.w)*0.62*g) + s*(b - 0.5)*0.22*uWind.z, g); }
/** which way feet and the big gust push the blades, length 0..1 */
vec2 meadowTread(vec3 p){ vec2 v = (textureLod(tTread, (p.xz - uTread.xy)/uTread.zw, 0.0).rg - 128.0/255.0)*2.0; if (uBig.w >= 3.0){ vec2 d = p.xz - uBig.xz; float l = length(d); v += d/max(l, 0.05)*smoothstep(uBig.w, uBig.w*0.25, l); } return v; }
`;
