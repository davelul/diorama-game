/** Effects under fire: the real sim with four bots drives every effect system headlessly. Looks for NaN, overflowing pools, draw calls and time spent. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState, SimEvent } from '@/sim/types';
import type { ViewCtx, ViewSystem } from '@/view/types';

beforeAll(() => {
  const px = { data: new Uint8ClampedArray(4 * 1024 * 1024), width: 1024, height: 1024 }, grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : k === 'getImageData' || k === 'createImageData' ? () => px : typeof k === 'string' && k.startsWith('create') ? () => grad : () => {}), set: () => true });
  (globalThis as unknown as { document: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }), fonts: { load: async () => [], ready: Promise.resolve() } };
});

describe('vfx', () => {
  it('survives a late wave with four heroes: finite buffers, few draw calls, little time', async () => {
    const THREE = await import('three'); const { Vfx } = await import('@/view/vfx'); const { createProjectiles } = await import('@/view/projectiles'); const { createPickups } = await import('@/view/pickups'); const { createZones } = await import('@/view/zones'); const { createWeather } = await import('@/view/weather');
    const { Sim } = await import('@/sim/sim'); const { Bot, COMPETENT } = await import('@/sim/bot'); const { def } = await import('@/levels/testbed/def'); const { heroesBuilt } = await import('@/content/heroes'); const { player } = await import('@/sim/setup'); const HERO_IDS = heroesBuilt();
    const sim = new Sim({ levelId: 'testbed', mode: 'campaign', difficulty: 'proper', seed: 7, mutators: [], players: HERO_IDS.map((hero, i) => player({ playerId: `p${i}`, name: hero, hero, color: i })) }, def);
    const bots = HERO_IDS.map((_, i) => new Bot(def, i, { ...COMPETENT, early: true }, 7)); const scene = new THREE.Scene(); let lights = 0;
    const engine = { scene, quality: { particles: 1, name: 'high' }, atmo: { bounce: '#8a7a5a', exposure: 1 }, air: { bounce: '#8a7a5a', exposure: 1 }, camera: new THREE.PerspectiveCamera(30, 16 / 9, 1, 300), day: 0.3, night: 0, time: 0, focus: new THREE.Vector3(), lights: { flash: () => { lights++; } }, preRender: new Set() };
    const c = { engine, def, art: { group: new THREE.Group(), atmosphere: [], weather: [{ kind: 'rain', amount: 1 }] }, y: def.height, state: sim.state, alpha: 1, now: 0, dt: 1 / 30, localSlots: [0], vfx: new Vfx() } as unknown as ViewCtx;
    const sys: ViewSystem[] = [createProjectiles, createPickups, createZones, createWeather].map((f) => f(c)); sys.push(c.vfx); const fx = c.vfx.fx!;
    const seen: Record<string, number> = {}, errors: string[] = []; let ms = 0, worst = 0, frames = 0, maxE = 0, maxLight = 0, maxRich = 0, maxDecals = 0;
    const cmds: import('@/sim/sim').SlotCommand[] = [{ slot: 0, cmd: { t: 'cheat', what: 'wave', v: 9 } }, { slot: 0, cmd: { t: 'cheat', what: 'gold', v: 3000 } }];
    for (let f = 0; f < 30 * 150; f++) {
      const s = sim.state as GameState; bots.forEach((b, i) => { for (const q of b.think(s)) cmds.push({ slot: i, cmd: q }); }); const ev: SimEvent[] = sim.step(bots.map((b) => b.input), cmds.splice(0));
      c.state = sim.state; c.now = s.time; (engine as { time: number }).time += 1 / 30; maxE = Math.max(maxE, s.enemies.length); const t0 = performance.now();
      for (const e of ev) { seen[e.e] = (seen[e.e] ?? 0) + 1; for (const q of sys) q.onEvent?.(e, c); } for (const q of sys) q.update(c); const t = performance.now() - t0; if (f > 60) { ms += t; frames++; worst = Math.max(worst, t); }
      maxLight = Math.max(maxLight, fx.light.mesh.count); maxRich = Math.max(maxRich, fx.rich.mesh.count); maxDecals = Math.max(maxDecals, (fx.decals.mesh.geometry as import('three').InstancedBufferGeometry).instanceCount);
      if (f % 300 === 0) for (const [n, m] of [['light', fx.light.mesh], ['rich', fx.rich.mesh]] as const) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count * 16; i++) if (!Number.isFinite(a[i])) { errors.push(`${n} NaN @${f}`); break; } }
    }
    const sp = fx.sprites.mesh.geometry.getAttribute('a0') as import('three').InterleavedBufferAttribute, a = sp.data.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { errors.push(`sprite NaN at field ${i % 28}`); break; }
    // layers nobody needs just now (Saga's arcs, the tone and edge over the picture) are hidden and cost no call
    let draws = 0, layers = 0; scene.traverse((o) => { if ((o as import('three').Mesh).isMesh) { layers++; if (o.visible) draws++; } });
    if (process.env.VFX_LOG) (await import('node:fs')).writeFileSync(process.env.VFX_LOG, JSON.stringify({ seen, avg: +(ms / frames).toFixed(3), worst: +worst.toFixed(1), maxE, maxLight, maxRich, maxDecals, draws, lights: lights / frames }, null, 1));
    expect(errors).toEqual([]); expect(draws).toBeLessThanOrEqual(12); expect(layers).toBeLessThanOrEqual(13); expect(maxLight).toBeLessThan(fx.light.cap); expect(maxRich).toBeLessThan(fx.rich.cap); for (const k of ['hit', 'die', 'shot', 'pickup', 'build']) expect(seen[k], k).toBeGreaterThan(0);
  }, 120000);
});
