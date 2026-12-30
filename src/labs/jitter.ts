/**
 * What trembles? Drives a diorama frame by frame at a chosen refresh rate and measures it: `/?lab=jitter&level=cove`. Used by tools/jitter.mjs.
 * "Unrest" is the change of velocity from one frame to the next times the frame time, i.e. the second difference of a position corrected for uneven frames.
 * A swell of 0.25 units and 4 seconds has about 0.0002 at 120 Hz; something that shakes by a millimetre every frame has 0.004.
 */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { loadArt, loadDef } from '@/levels';
import { Rng } from '@/core/rng';
import { U } from '@/render/shared';
import type { LevelId } from '@/sim/types';
import type { Water } from '@/render/water';

/** running second difference of many numbers at once */
class Unrest {
  private a: Float32Array; private b: Float32Array; readonly sum: Float32Array; readonly max: Float32Array; private n = 0; private dtB = 1; count = 0;
  constructor(readonly size: number) { this.a = new Float32Array(size); this.b = new Float32Array(size); this.sum = new Float32Array(size); this.max = new Float32Array(size); }
  add(v: ArrayLike<number>, dt: number): void {
    const { a, b, sum, max } = this;
    if (this.n >= 2) { const m = 0.5 * (dt + this.dtB); for (let i = 0; i < this.size; i++) { const d = Math.abs((v[i] - b[i]) / dt - (b[i] - a[i]) / this.dtB) * m; if (d !== d) continue; /* dry in one of the three */ sum[i] += d * d; if (d > max[i]) max[i] = d; } this.count++; }
    for (let i = 0; i < this.size; i++) { a[i] = b[i]; b[i] = v[i]; } this.dtB = dt; this.n++;
  }
  rms(i: number): number { return Math.sqrt(this.sum[i] / Math.max(1, this.count)); }
}
const num = (a: Uint16Array | Float32Array, i: number): number => (a instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat(a[i]) : a[i]);

const lab: LabFactory = async (engine, p) => {
  const id = (p.get('level') ?? 'cove') as LevelId, def = await loadDef(id), art = await (await loadArt(id))({ def, rng: new Rng(id), engine, quality: engine.quality });
  engine.scene.add(art.group); engine.setAtmosphere(art.atmosphere); const b = def.bounds; engine.sceneRadius = b.type === 'rect' ? Math.hypot(b.hx, b.hz) + 2 : b.r + 2; U.uWaterY.value = def.waterY ?? -1000;
  if (art.wind) U.uWind.value.set(Math.sin(art.wind.dir * Math.PI / 180), Math.cos(art.wind.dir * Math.PI / 180), art.wind.strength, art.wind.gust);
  const c = def.camera; let day = +(p.get('day') ?? 0.1), mech: string[] | null = p.get('mech')?.split(',') ?? null; engine.dof.aperture = 0.25; camFromParams(engine, p, [c.yaw, c.pitch, c.dist * 1.5, 0, 0, 0, c.fov]);
  const update = (dt: number, t: number): void => { engine.setDay(day); const w = art.wetness; U.uWetness.value = typeof w === 'function' ? w(day) : w ?? 0; art.update?.(dt, t, day, engine.night); art.onLamp?.(1, 99); if (mech) art.onMech?.(+mech[0], mech[1] as never, +mech[2]); };
  /** late=1: hand the diorama the time of the frame before together with the length of this one, as view/gameview.ts does. With uneven frames everything that goes by t then trembles */
  const late = p.get('late') === '1';
  /** one frame; without a picture unless asked */
  const frame = (dt: number, draw = false): void => { update(dt, engine.time + (late ? 0 : dt)); engine.update(dt); if (draw) engine.render(); else for (const f of engine.preRender) f(engine.renderer, dt); };
  /** frame lengths of a screen, seconds */
  const rng = new Rng('frames'), next = (mode: string, i: number): number => mode === 'uneven' ? (rng.next() < 0.7 ? 1 / 144 : rng.pick([2, 3, 4, 6]) / 144) * rng.range(0.97, 1.03) : mode === 'dips' ? (i % 23 === 22 ? 0.05 : 1 / 60) : (1 / +mode) * rng.range(0.985, 1.015);

  /** let the diorama be `sec` seconds old: finds what goes by time × something that varies, which shakes more the longer you play */
  const age = (sec: number): void => { engine.time = sec; for (let i = 0; i < 20; i++) frame(1 / 60); };
  const waters: Water[] = []; art.group.traverse((o) => { const w = o.userData.water as Water | undefined; if (w?.fields && !waters.includes(w)) waters.push(w); });
  const settle = (sec: number): void => { for (let i = 0; i < sec * 60; i++) frame(1 / 60); };
  const run = async (mode: string, sec: number): Promise<unknown> => {
    for (let i = 0; i < 6; i++) frame(next(mode, i));
    // who moves? every object by its own matrix and every instance of an instanced mesh (the first 24), plus a point one unit out so that turning counts
    const objs: { name: string; get: (v: Float32Array, o: number) => void }[] = [], m = new THREE.Matrix4(), q = new THREE.Vector3(); const put = (e: THREE.Matrix4, v: Float32Array, o: number, r: number): void => { q.set(0, 0, 0).applyMatrix4(e); v[o] = q.x; v[o + 1] = q.y; v[o + 2] = q.z; q.set(r, r, r).applyMatrix4(e); v[o + 3] = q.x; v[o + 4] = q.y; v[o + 5] = q.z; };
    art.group.updateMatrixWorld(true);
    art.group.traverse((o) => {
      const im = o as THREE.InstancedMesh, path = [o.parent?.name, o.name].filter(Boolean).join('/') || o.type; if (o === art.group) return;
      if (im.isInstancedMesh) { if (im.instanceMatrix.version > 1) for (let k = 0; k < Math.min(24, im.count); k++) objs.push({ name: `${path}#${k}`, get: (v, at) => { im.getMatrixAt(k, m); put(m.premultiply(im.matrixWorld), v, at, 0.5); } }); }
      else objs.push({ name: path, get: (v, at) => put(o.matrixWorld, v, at, 0.5) });
    });
    const pos = new Float32Array(objs.length * 6), ob = new Unrest(pos.length);
    const W = waters.map((w) => { const t = w.fields.surface, n = t.width * t.height; return { w, t, raw: t.texture.type === THREE.FloatType ? new Float32Array(n * 4) : new Uint16Array(n * 4), e: new Float32Array(n), eta: new Unrest(n), foam: new Unrest(n), cpu: new Unrest(400), c: new Float32Array(400), wet: new Uint8Array(n), flips: new Uint16Array(n) }; });
    const n = Math.round(sec / (mode === 'uneven' ? 0.0115 : mode === 'dips' ? 0.018 : 1 / +mode));
    for (let i = 0; i < n; i++) {
      const dt = next(mode, i); frame(dt); art.group.updateMatrixWorld(true);
      objs.forEach((o, k) => o.get(pos, k * 6)); ob.add(pos, dt);
      for (const s of W) {
        engine.renderer.readRenderTargetPixels(s.t, 0, 0, s.t.width, s.t.height, s.raw); for (let k = 0; k < s.e.length; k++) { const h = s.raw[k * 4 + 1]; s.e[k] = h ? num(s.raw, k * 4) : NaN; const wet = h ? 1 : 0; if (i && wet !== s.wet[k]) s.flips[k]++; s.wet[k] = wet; } s.eta.add(s.e, dt);
        for (let k = 0; k < s.e.length; k++) s.e[k] = num(s.raw, k * 4 + 2); s.foam.add(s.e, dt);
        const R = s.w.rect; for (let k = 0; k < 400; k++) s.c[k] = s.w.heightAt(R.x + R.z * ((k % 20) + 0.5) / 20, R.y + R.w * (Math.floor(k / 20) + 0.5) / 20) ?? NaN; s.cpu.add(s.c, dt);
      }
      if (i % 8 === 7) await new Promise((r) => setTimeout(r));
    }
    const f = (x: number): number => +x.toFixed(5);
    const moving = objs.map((o, k) => { let r = 0, x = 0; for (let j = 0; j < 6; j++) { r = Math.max(r, ob.rms(k * 6 + j)); x = Math.max(x, ob.max[k * 6 + j]); } return { name: o.name, rms: f(r), max: f(x), at: [pos[k * 6], pos[k * 6 + 1], pos[k * 6 + 2]].map((v) => +v.toFixed(1)) }; }).filter((o) => o.rms > 0).sort((a, b) => b.rms - a.rms);
    const seen = new Set<string>(), top = moving.filter((o) => { const k = o.name.replace(/#.*/, ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
    const field = (u: Unrest, w: Water, t: THREE.WebGLRenderTarget): unknown => { const idx = [...Array(u.size).keys()].sort((a, b) => u.sum[b] - u.sum[a]), R = w.rect, out: string[] = []; for (const k of idx) { const x = R.x + ((k % t.width) + 0.5) / t.width * R.z, z = R.y + (Math.floor(k / t.width) + 0.5) / t.height * R.w; if (out.length < 6 && out.every((s) => { const [a, b] = s.split(' ')[0].split(',').map(Number); return Math.hypot(a - x, b - z) > 2; })) out.push(`${x.toFixed(1)},${z.toFixed(1)} ${f(u.rms(k))}/${f(u.max[k])}`); if (out.length >= 6) break; } let s = 0; for (let i = 0; i < u.size; i++) s += u.sum[i]; const lim = 0.004; let over = 0; for (let i = 0; i < u.size; i++) if (u.rms(i) > lim) over++; return { mean: f(Math.sqrt(s / u.size / Math.max(1, u.count))), over: over, p99: f(u.rms(idx[Math.floor(u.size * 0.01)])), worst: out }; };
    const res = { mode, frames: n, moving: top, waters: W.map((s) => { let cp = 0; for (let k = 0; k < 400; k++) cp = Math.max(cp, s.cpu.rms(k)); return { kind: s.w.o.kind, cells: `${s.t.width}x${s.t.height}`, step: f(s.w.swe.maxDt), surface: field(s.eta, s.w, s.t), foam: field(s.foam, s.w, s.t), heightAt: f(cp), /* cells that turned wet and dry again more often than 5 times a second */ blink: s.flips.reduce((a, v) => a + (v > 1 && v / sec > 5 ? 1 : 0), 0) }; }) };
    // heat map of the surface, for looking at
    (window as unknown as { __heat: unknown }).__heat = W.map((s) => heat(s.eta, s.t.width, s.t.height)); return res;
  };
  const heat = (u: Unrest, w: number, h: number): string => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!, d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = Math.min(1, u.rms(i) / 0.02), k = Math.sqrt(v) * 255; d.data.set([k, k * v, 40, 255], i * 4); } g.putImageData(d, 0, 0); return cv.toDataURL(); };
  /** `n` drawn frames; answers with the last picture and with a picture of what flickers: the second difference of each pixel, summed */
  const film = async (mode: string, n: number): Promise<{ still: string; flicker: string; mean: number; hot: number }> => {
    const src = engine.renderer.domElement, w = src.width, h = src.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true })!; const acc = new Float32Array(w * h); let A: Uint8ClampedArray | null = null, B: Uint8ClampedArray | null = null;
    for (let i = 0; i < 3; i++) frame(next(mode, i), true);
    for (let i = 0; i < n; i++) { frame(next(mode, i), true); g.drawImage(src, 0, 0); const D = g.getImageData(0, 0, w, h).data; if (A && B) for (let k = 0; k < w * h; k++) { const j = k * 4; acc[k] += Math.max(Math.abs(D[j] - 2 * B[j] + A[j]), Math.abs(D[j + 1] - 2 * B[j + 1] + A[j + 1]), Math.abs(D[j + 2] - 2 * B[j + 2] + A[j + 2])); } A = B; B = D; await new Promise((r) => setTimeout(r)); }
    const still = cv.toDataURL(); const d = g.createImageData(w, h); let s = 0, hot = 0; for (let k = 0; k < w * h; k++) { const v = acc[k] / Math.max(1, n - 2); s += v; if (v > 12) hot++; const q = Math.min(255, v * 6); d.data.set([q, q, q, 255], k * 4); } g.putImageData(d, 0, 0); return { still, flicker: cv.toDataURL(), mean: s / (w * h), hot };
  };
  (window as unknown as { __jit: unknown }).__jit = { settle, age, run, film, art, engine, waters, frame };
  return { update, set(q: URLSearchParams) { if (q.has('day')) day = +q.get('day')!; if (q.has('mech')) mech = q.get('mech')!.split(','); if (q.has('cam')) camFromParams(engine, q, [c.yaw, c.pitch, c.dist * 1.5, 0, 0, 0, c.fov]); } };
};
export default lab;
