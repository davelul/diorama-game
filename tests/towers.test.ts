import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { towersBuilt } from '../src/content/towers';
import { TOWER_IDS, type GameState, type SimEvent, type Tower, type TowerId, type Zone } from '../src/sim/types';
import { design, slim, stillFrame, Rig, type Variant } from '../src/view/towers/rig';
import { FAR, MID } from '../src/view/towers/lod';
import { setDetail } from '../src/core/detail';
import type { ViewCtx } from '../src/view/types';
import type { LevelDef } from '../src/levels/types';

const V: Variant[] = [1, 2, 3, 4, 5, 6, 7];
/** what contracts.md (D2) allows a design: an awakened one a little more than the others */
const MOST = (v: Variant): number => (v > 5 ? 9000 : 7000);
/** just enough of a game for the two view systems */
const ENGINE = (scene: THREE.Scene, lights: Set<object>): Record<string, unknown> & { time: number } => ({ scene, camera: new THREE.PerspectiveCamera(), night: 0.5, time: 0, lights: { add: (o: { x: number; y: number; z: number }) => { const l = { ...o, pos: new THREE.Vector3(), enabled: true }; lights.add(l); return l; }, remove: (l: object) => lights.delete(l), flash() {} } });
function world(plots: { x: number; z: number; kind: 'std' | 'path'; rot?: number }[]): { ctx: ViewCtx; state: GameState; scene: THREE.Scene; engine: { time: number; camera: THREE.PerspectiveCamera }; lights: Set<object> } {
  const scene = new THREE.Scene(), lights = new Set<object>(), engine = ENGINE(scene, lights), def = { bounds: { type: 'circle', r: 30 }, plots, paths: [{ pts: [[-20, 3], [20, 3]], width: 3 }], camera: { yaw: 0 }, lamp: { x: 0, z: -20, y: 3 } } as unknown as LevelDef;
  const state = { tick: 0, time: 0, speed: 1, phase: 'wave', towers: [], enemies: [], soldiers: [], zones: [], heroes: [{ nearPlot: -1, hand: 0, craft: '0'.repeat(24), color: 1, x: 0, z: 1, px: 0, pz: 1 }], plots: plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 0, by: -1 })), unlocked: [], gold: 0, lamp: { level: 0, poured: 0, cost: 110, r: 0, spare: false } } as unknown as GameState;
  (engine.camera as THREE.PerspectiveCamera).position.set(0, 20, 20); return { ctx: { engine, def, y: () => 0, state, alpha: 1, now: 0, dt: 0.05, localSlots: [0], vfx: { init() {}, burst() {} } } as unknown as ViewCtx, state, scene, engine: engine as never, lights };
}
const tower = (W: { state: GameState; ctx: ViewCtx }, id: number, plot: number, type: TowerId, level: number, branch: '' | 'a' | 'b' = ''): Tower => ({ id, plot, type, level, branch, x: W.ctx.def.plots[plot].x, z: W.ctx.def.plots[plot].z, hp: 100, maxHp: 100, aim: 0, pitch: 0, targetId: 0, shotT: -9, period: 1, ramp: 0, disabledT: 0, jam: '', boost: 1, range: 8, builtT: -9, invested: 50, kills: 0, damage: 0, beams: [], by: 0, craft: 0, mode: 0, act: 0, lent: 0 }) as Tower;
/** a document that swallows everything drawn on it */
const PAPER = { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: (_t, k) => (/create.*Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : /ImageData/.test(String(k)) ? (w: number, h: number) => ({ data: new Uint8ClampedArray(4 * Math.max(1, w * h || 1)) }) : () => undefined), set: () => true }) }) };
beforeAll(() => { (globalThis as { document?: unknown }).document ??= PAPER; });

describe('contraption models', () => {
  it('builds every look of every tower within budget, with finite geometry and valid indices', () => {
    for (const t of towersBuilt()) for (const v of V) {
      const d = design(t, v), p = d.solid.attributes.position, ix = d.solid.index!; expect(d.tris, d.key).toBeLessThan(MOST(v)); expect(d.joints.length, d.key).toBeLessThan(64);
      let bad = 0, r = 0; for (let i = 0; i < p.count; i++) { if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) bad++; if (p.getY(i) < 1) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); } for (let i = 0; i < ix.count; i++) if (ix.getX(i) >= p.count) bad++; expect(bad, d.key).toBe(0); expect(r, d.key + ' footprint').toBeLessThan(2);
      if (v > 1 && v < 4) expect(d.height, d.key + ' grows').toBeGreaterThan(design(t, (v - 1) as Variant).height);
    }
  }, 60000);
  it('poses at any moment without NaN', () => {
    for (const t of towersBuilt()) for (const v of V) { const r = new Rig(design(t, v)); for (const f of [{ shot: 0 }, { shot: 0.07, ramp: 1 }, { dis: 1, boost: 1.8 }, { hp: 0.05, chew: 0.1 }, { event: 0.3, wealth: 1 }]) for (const age of [0, 0.4, 99]) { r.age = age; r.resetPose(); r.d.anim(r, stillFrame({ live: true, ...f, targets: [new THREE.Vector3(3, 0, 3)], nt: 1 }), null); r.update(); const m = (r.solid.skeleton.boneMatrices as Float32Array); expect(m.every(Number.isFinite), `${r.d.key} ${JSON.stringify(f)}`).toBe(true); } r.dispose(); }
  }, 60000);
});

describe('a full board', () => {
  /** 22 places (levels have 18 to 22), all awake, one of each kind: nothing in the game is dearer */
  it('stays within what contracts.md (D2) gives all towers together, on every quality', async () => {
    const { createTowers, firstJobs } = await import('../src/view/towers'), kinds = TOWER_IDS.filter((t) => t !== 'pins' && t !== 'moneybox'), said: string[] = [];
    for (const [q, calls, tris] of [['low', 30, 0.12e6], ['medium', 44, 0.2e6], ['high', 60, 0.3e6]] as const) {
      setDetail(q); const W = world(kinds.map((_, i) => ({ x: (i % 6) * 6 - 15, z: Math.floor(i / 6) * 6 - 9, kind: 'std' as const }))), { ctx, state, scene } = W; state.towers = kinds.map((t, i) => tower(W, i + 1, i, t, 5, i % 2 ? 'b' : 'a')); for (const f of firstJobs(state, 0)) f();
      const T = createTowers(ctx); for (let i = 0; i < 4; i++) { state.tick++; ctx.now += 2; W.engine.time += 2; T.update(ctx); } const who = new Map<string, number>(); let n = 0, k = 0, glass = 0; const every = q === 'high' ? 1 : 2;   // on low and medium shadows are drawn every other picture (render/quality.ts)
      scene.getObjectByName('towers')!.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh || !m.visible) return; const g = m.geometry; who.set(m.name || m.parent?.name || m.type, (who.get(m.name || m.parent?.name || m.type) ?? 0) + 1); if (m.material && (m.material as THREE.Material).name === 'tower-glass') { glass++; n++; k += g.index!.count / 3; return; } m.onBeforeRender(null as never, null as never, null as never, g, null as never, null as never); n++; k += Math.min(g.index!.count, g.drawRange.count) / 3; m.onAfterRender(null as never, null as never, null as never, g, null as never, null as never); if (m.castShadow) { m.onBeforeShadow(null as never, null as never, null as never, null as never, g, null as never, null as never); n += 1 / every; k += Math.min(g.index!.count, g.drawRange.count) / 3 / every; m.onAfterShadow(null as never, null as never, null as never, null as never, g, null as never, null as never); } });
      const shade = scene.getObjectByName('tower-shade') as THREE.Mesh | undefined; if (shade?.visible) { n += 1 / every; k += shade.geometry.index!.count / 3 / every; } n += 2; /* beams and pictures */ said.push(`${q}: ${n.toFixed(1)} draws, ${(k / 1e6).toFixed(3)} M triangles, ${glass} with glass (${[...who].map((q) => q.join(' ')).join(', ')})`); expect(n, said.at(-1)).toBeLessThanOrEqual(calls); expect(k, said.at(-1)).toBeLessThanOrEqual(tris); if (q === 'low') expect(glass).toBe(0); T.dispose!();
    } setDetail('ultra'); console.log(said.join('\n'));
  }, 120000);
  it('has lighter models that keep what they promise', () => { for (const t of ['globe', 'roost', 'orrery'] as const) for (const v of [3, 7] as const) { const d = design(t, v), full = d.lod?.full ?? d.solid.index!.count; slim(d); const L = d.lod!; expect(L.full).toBe(full); expect(L.mid[1] / 3, d.key).toBeLessThanOrEqual(MID); expect(L.far[1] / 3, d.key).toBeLessThanOrEqual(FAR); expect(d.solid.drawRange.count).toBe(full); expect(Math.max(...L.shade.idx)).toBeLessThan(L.shade.joint.length); } }, 60000);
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
  it('take the nearest shape that is there, grow when the right one is made, and wake with a breath', async () => {
    const { createTowers, plotUi } = await import('../src/view/towers'), W = world([{ x: 0, z: 0, kind: 'std' }]), { state, ctx } = W; design('hex', 2); state.towers = [tower(W, 1, 0, 'hex', 3)]; const T = createTowers(ctx); plotUi.act.clear();
    const run = (n: number): void => { for (let i = 0; i < n; i++) { state.tick++; ctx.now += 0.05; state.time = ctx.now; W.engine.time += 0.05; T.update(ctx); } }, body = (): THREE.Object3D => W.scene.getObjectByName('towers')!.children[0]; run(3); state.towers[0].level = 4; state.towers[0].branch = 'a'; run(60); const four = body(); state.towers[0].level = 5; run(8); expect(body(), 'holds its breath').toBe(four); expect(plotUi.act.size).toBe(1); run(60); expect(body(), 'is up').not.toBe(four); expect(W.scene.getObjectByName('towers')!.children.length).toBe(1);
    state.towers[0].act = 0.4; run(1); expect(plotUi.act.get(0)!.k).toBeCloseTo(0.4); T.onEvent!({ e: 'wake', id: 1, t: 0.5, x: 0, z: 0, x2: 0, z2: 0, r: 3 } as SimEvent, ctx); run(5); { const A = plotUi.act.get(0)!; expect(A.k).toBe(1); expect(A.wind).toBeGreaterThan(0.3); expect(A.hit).toBe(99); } run(6); expect(plotUi.act.get(0)!.hit).toBeLessThan(0.3); expect(plotUi.act.get(0)!.wind).toBe(0); state.towers = []; run(1); expect(plotUi.act.size).toBe(0); T.dispose!();
  }, 60000);
  it('send the dragon out, over the road and home again', async () => {
    const { createTowers } = await import('../src/view/towers'), { Drake } = await import('../src/view/towers/toys/drake'), W = world([{ x: 0, z: 0, kind: 'std' }]), { state, ctx } = W, at: THREE.Vector3[] = [], old = Drake.prototype.pose; Drake.prototype.pose = function (...a) { const r = old.apply(this, a); at.push(new THREE.Vector3(this.view.x, this.view.y, this.view.z).applyMatrix4(a[0].root.matrixWorld)); return r; };
    try {
      state.towers = [tower(W, 7, 0, 'roost', 3)]; const T = createTowers(ctx), run = (n: number): void => { for (let i = 0; i < n; i++) { state.tick++; ctx.now += 1 / 30; ctx.dt = 1 / 30; state.time = ctx.now; W.engine.time += 1 / 30; const z = state.zones[0]; if (z) { z.x -= 0.3; z.t += 1 / 30; } T.update(ctx); } }; run(60); const nest = at.at(-1)!.clone(); state.towers[0].shotT = ctx.now; state.towers[0].aim = 1; run(15); expect(at.at(-1)!.distanceTo(nest), 'is on its way').toBeGreaterThan(1.5);
      state.zones = [{ id: 1, kind: 'drake', owner: 107, x: 7, z: 5, r: 1, t: 0, dur: 1.2, dir: -Math.PI / 2, len: 0, path: 0, v: -9, p: 0 } as Zone]; run(24); { const z = state.zones[0], d = at.at(-1)!; expect(Math.hypot(d.x - z.x, d.z - z.z), 'is where the game has it').toBeLessThan(0.3); } state.zones = []; run(90); expect(at.at(-1)!.distanceTo(nest), 'is home').toBeLessThan(0.05); let jump = 0; for (let i = 1; i < at.length; i++) jump = Math.max(jump, at[i].distanceTo(at[i - 1])); expect(Number.isFinite(jump)).toBe(true); T.dispose!();
    } finally { Drake.prototype.pose = old; }
  }, 60000);
});
