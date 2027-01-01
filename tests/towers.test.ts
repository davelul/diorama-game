import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { towersBuilt } from '../src/content/towers';
import type { GameState, Tower } from '../src/sim/types';
import { design, stillFrame, Rig, type Variant } from '../src/view/towers/rig';
import type { ViewCtx } from '../src/view/types';
import type { LevelDef } from '../src/levels/types';

const V: Variant[] = [1, 2, 3, 4, 5];
describe('contraption models', () => {
  it('builds all fifty within budget, with finite geometry and valid indices', () => {
    for (const t of towersBuilt()) for (const v of V) {
      const d = design(t, v), p = d.solid.attributes.position, ix = d.solid.index!; expect(d.tris, d.key).toBeLessThan(7000); expect(d.joints.length, d.key).toBeLessThan(64);
      let bad = 0, r = 0; for (let i = 0; i < p.count; i++) { if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) bad++; if (p.getY(i) < 1) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); } for (let i = 0; i < ix.count; i++) if (ix.getX(i) >= p.count) bad++; expect(bad, d.key).toBe(0); expect(r, d.key + ' footprint').toBeLessThan(2);
      if (v > 1 && v < 4) expect(d.height, d.key + ' grows').toBeGreaterThan(design(t, (v - 1) as Variant).height);
    }
  }, 60000);
  it('poses at any moment without NaN', () => {
    for (const t of towersBuilt()) for (const v of V) { const r = new Rig(design(t, v)); for (const f of [{ shot: 0 }, { shot: 0.07, ramp: 1 }, { dis: 1, boost: 1.8 }, { hp: 0.05, chew: 0.1 }, { event: 0.3, wealth: 1 }]) for (const age of [0, 0.4, 99]) { r.age = age; r.resetPose(); r.d.anim(r, stillFrame({ live: true, ...f, targets: [new THREE.Vector3(3, 0, 3)], nt: 1 }), null); r.update(); const m = (r.solid.skeleton.boneMatrices as Float32Array); expect(m.every(Number.isFinite), `${r.d.key} ${JSON.stringify(f)}`).toBe(true); } r.dispose(); }
  }, 60000);
});

describe('tower and plot views', () => {
  it('follow the sim through build, upgrade, every kind of jam, preview, Lamp, sell and leave nothing behind', async () => {
    const g = new Proxy({}, { get: (_t, k) => (/create.*Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }); const old = (globalThis as { document?: unknown }).document; (globalThis as { document?: unknown }).document = { createElement: () => ({ width: 1, height: 1, getContext: () => g }) };
    const { createTowers } = await import('../src/view/towers'), { createPlots, setPlotPreview } = await import('../src/view/plots');
    const plots = [{ x: 0, z: 0, kind: 'std' }, { x: 6, z: 0, kind: 'std', bonus: 'high' }, { x: 0, z: 9, rot: 0.4, kind: 'path' }], def = { bounds: { type: 'circle', r: 20 }, plots, camera: { yaw: 0 }, lamp: { x: 0, z: -9, y: 3 } } as unknown as LevelDef, lights = new Set<object>(), scene = new THREE.Scene();
    const tower = (id: number, plot: number, type: string, level: number): Tower => ({ id, plot, type, level, branch: '', x: plots[plot].x, z: plots[plot].z, hp: 100, maxHp: 100, aim: 0, pitch: 0, targetId: 0, shotT: 0, period: 1, ramp: 0, disabledT: 0, boost: 1, range: 8, builtT: 0, invested: 50, kills: 0, damage: 0, beams: [] }) as unknown as Tower;
    const state = { tick: 0, time: 0, speed: 1, towers: [] as Tower[], enemies: [], soldiers: [], heroes: [{ nearPlot: 0, pourP: 0, x: 0, z: 1, px: 0, pz: 1 }], plots: plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 0 })), unlocked: ['watch'], lamp: { level: 0, poured: 0, cost: 110, r: 0, spare: false }, gold: 100, prices: { build: 1, upgrade: 1, sell: 0.7 }, mutators: [] } as unknown as GameState;
    const engine = { scene, camera: new THREE.PerspectiveCamera(), night: 0.5, time: 0, lights: { add: (o: { x: number; y: number; z: number }) => { const l = { ...o, pos: new THREE.Vector3(), enabled: true }; lights.add(l); return l; }, remove: (l: object) => lights.delete(l), flash() {} } };
    const ctx = { engine, def, y: () => 0, state, alpha: 1, now: 0, dt: 0.05, localSlots: [0], vfx: { init() {}, burst() {} } } as unknown as ViewCtx, P = createPlots(ctx), T = createTowers(ctx), run = (n: number): void => { for (let i = 0; i < n; i++) { state.tick++; ctx.now += 0.05; engine.time += 0.05; P.update(ctx); T.update(ctx); } };
    const rigs = (): number => scene.getObjectByName('towers')!.children.length;
    state.plots[0] = { want: 'watch', branch: '', up: false, poured: 40, cost: 60, by: 0 }; run(5); state.plots[0].poured = 0; state.towers = [tower(1, 0, 'lens', 1), tower(2, 2, 'pins', 1)]; run(40); expect(rigs()).toBe(2); expect(lights.size).toBe(0);
    setPlotPreview({ plot: 1, tower: 'musicbox', level: 4, branch: 'b' }); run(3); state.towers = [{ ...state.towers[0], level: 2, builtT: ctx.now, disabledT: 1, jam: 'glue', boost: 1.5 }, { ...state.towers[1], hp: 40 }]; run(40); expect(rigs()).toBe(2); expect(lights.size).toBe(1);
    for (const jam of ['web', 'sting', 'dust', 'knock'] as const) { state.towers[0].jam = jam; run(6); } for (let level = 1; level < 4; level++) { state.lamp = { level, poured: 5, cost: level < 3 ? 100 : 0, r: 8, spare: level === 3 }; T.onEvent!({ e: 'lampup', level, by: 0 } as never, ctx); run(20); } expect(rigs()).toBe(2) /* what the Lamp has learned is the Hearth's own business, and hangs no toy of its own here */; state.lamp = { level: 0, poured: 0, cost: 110, r: 0, spare: false }; run(1); expect(rigs()).toBe(2);
    setPlotPreview(null); state.towers = []; run(1); expect(rigs()).toBe(2); expect(lights.size).toBe(0); run(40); expect(rigs()).toBe(0); T.dispose!(); P.dispose!(); let left = 0; scene.traverse(() => left++); expect(left).toBe(1); (globalThis as { document?: unknown }).document = old;
  }, 60000);
});
