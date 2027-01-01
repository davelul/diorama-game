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

describe('looks', () => {
  /** an engine that draws nothing, a Warden here, a friend there, and a Frost Bell with id 7 */
  const stage = async (): Promise<{ c: ViewCtx; sys: ViewSystem[]; tell(e: SimEvent): void }> => {
    const THREE = await import('three'), { Vfx } = await import('@/view/vfx'), { createProjectiles } = await import('@/view/projectiles'), { createZones } = await import('@/view/zones'), { def } = await import('@/levels/testbed/def');
    const engine = { scene: new THREE.Scene(), quality: { particles: 1, name: 'high' }, atmo: { bounce: '#8a7a5a', exposure: 1 }, air: { bounce: '#8a7a5a', exposure: 1 }, camera: new THREE.PerspectiveCamera(30, 16 / 9, 1, 300), day: 0.3, night: 0, time: 0, focus: new THREE.Vector3(), lights: { flash() {} }, preRender: new Set() };
    const hero = (id: number, h: string): object => ({ id, hero: h, color: id, state: 'alive', x: id, z: 0, px: id, pz: 0, dir: 0, moving: 0, flags: 0, dashT: 0 });
    const state = { time: 1, heroes: [hero(0, 'linnea'), hero(1, 'saga')], towers: [{ id: 7, type: 'globe', x: 3, z: 3, level: 4, branch: '' }], enemies: [], soldiers: [], projectiles: [], zones: [], mechs: [], plots: [], phase: 'wave' };
    const c = { engine, def, art: { group: new THREE.Group(), atmosphere: [] }, y: def.height, state, alpha: 1, now: 1, dt: 1 / 30, localSlots: [0], vfx: new Vfx() } as unknown as ViewCtx; const sys = [createProjectiles, createZones].map((f) => f(c)); sys.push(c.vfx); return { c, sys, tell: (e) => c.vfx.onEvent(e, c) };
  };
  it('everybody has a file, hands in no more than there is room for, and keeps to what it says', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs'), { join } = await import('node:path'), { LOOKS, cellsOf, solidsOf } = await import('@/view/fx/looks'), { ShapeBuilder } = await import('@/view/fx/solids'), { HERO_IDS, TOWER_IDS } = await import('@/sim/types'), { SH, RS, lightShapes, richShapes } = await import('@/view/fx/shapes');
    const view = join(__dirname, '../src/view'), walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
    expect(Object.keys(LOOKS).sort()).toEqual([...HERO_IDS, ...TOWER_IDS].sort()); expect(readdirSync(join(view, 'fx/looks')).sort()).toEqual(Object.keys(LOOKS).map((k) => k + '.ts').sort());
    for (const [id, l] of Object.entries(LOOKS)) expect(Object.keys(l.cells ?? {}).length, `small drawings of ${id}`).toBeLessThanOrEqual(2); const cells = cellsOf().map(([n]) => n), solids = solidsOf().map(([n]) => n); expect(cells.length).toBeLessThanOrEqual(24); expect(new Set(cells).size, 'two with one name').toBe(cells.length); expect(new Set(solids).size, 'two with one name').toBe(solids.length);
    for (const [n, d] of solidsOf()) { const b = new ShapeBuilder(); d.make(b); expect(b.tris, n).toBeGreaterThan(0); expect(b.tris, n).toBeLessThanOrEqual(d.tris); expect(b.v.every(Number.isFinite), n).toBe(true); }
    for (const f of walk(view).filter((p) => /\.ts$/.test(p) && /from '[^']*\/looks'/.test(readFileSync(p, 'utf8')))) for (const m of readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\b(cell|solid)\('(\w+)'/g)) expect(m[1] === 'cell' ? cells : solids, `${f} asks for ${m[1]} ${m[2]}`).toContain(m[2]);
    expect([lightShapes().length, richShapes().length], 'the numbers behind them begin here').toEqual([Object.keys(SH).length, Object.keys(RS).length]);
  });
  it('whoever has one draws it, whoever has none is drawn as before', async () => {
    const { LOOKS } = await import('@/view/fx/looks'), { c, sys, tell } = await stage(), fx = c.vfx.fx!, said: string[] = [], S = c.state as unknown as { projectiles: object[]; zones: object[]; towers: object[] }, L = LOOKS as Record<string, import('@/view/fx/looks').Look>, keep = { linnea: L.linnea, saga: L.saga, globe: L.globe, pixie: L.pixie };
    const shot = (id: number, owner: number, kind: string): object => ({ id, owner, kind, x: 0, y: 2, z: 0, px: 0, py: 2, pz: 0, vx: 0, vy: 0, vz: 9, crit: false }), zone = (id: number, owner: number, kind: string): object => ({ id, owner, kind, x: 1, z: 1, r: 2, t: 1, dur: 4, dir: 0, len: 0, path: -1, v: 0, p: 0 }), frame = (): { said: string[]; light: number } => { said.length = 0; for (const s of sys) s.update(c); return { said: [...said].sort(), light: fx.light.mesh.count }; };
    const cast = (by: number, hero: string): SimEvent => ({ e: 'cast', by, hero, slot: 'a', rank: 1, form: 0, x: 0, z: 0, tx: 1, tz: 1, dir: 0, again: false }) as SimEvent;
    S.projectiles.push(shot(1, 0, 'arrow'), shot(2, 107, 'arrow')); S.zones.push(zone(1, 107, 'sticky')); const before = frame(); expect(before.said).toEqual([]); expect(before.light).toBe(2);
    try {
      L.linnea = { shots: { arrow: (_c, p, t) => { said.push(`arrow ${p.id} ${t.z}`); } }, cast: (_c, _e, _v, loud) => { said.push('cast ' + loud); }, each: () => { said.push('linnea'); } }; L.saga = { cast: (_c, _e, _v, loud) => { said.push('cast ' + loud); } };
      L.globe = { zones: { sticky: (_c, z, k) => { said.push(`sticky ${z.id} ${k}`); } }, wake: () => { said.push('wake'); }, tower: () => { said.push('tower'); }, bursts: { star: () => { said.push('star'); } }, each: () => { said.push('globe'); } }; L.pixie = { shots: { thorn: () => { said.push('thorn'); } }, lands: { pixie: () => { said.push('landed'); } } };
      const now = frame(); expect(now.said, 'only what is its own, the tower\'s arrow stays').toEqual(['arrow 1 0', 'globe', 'linnea', 'sticky 1 0.25']); expect(now.light).toBe(1);
      S.projectiles.length = 0; S.projectiles.push(shot(3, 0, 'thorn')); S.towers.length = 0; expect(frame().said, 'a kind nobody knew before is drawn by whoever can, and a sold tower leaves its look behind').toEqual(['linnea', 'sticky 1 0.25', 'thorn']);
      said.length = 0; tell(cast(0, 'linnea')); tell(cast(1, 'saga')); tell({ e: 'wake', id: 7, t: 1, x: 0, z: 0, x2: 0, z2: 0, r: 2 }); tell({ e: 'tower', k: 'gust', id: 7, x: 0, z: 0, x2: 0, z2: 0, r: 2 }); tell({ e: 'burst', kind: 'star', x: 0, z: 0, r: 2, dir: 0, by: 107 }); tell({ e: 'impact', kind: 'pixie', x: 0, y: 1, z: 0, r: 1 }); tell({ e: 'react', k: 1, id: 1, x: 0, y: 1, z: 0, by: 0, n: 2 });
      expect(said).toEqual(['cast 1', 'cast 0.55', 'wake', 'tower', 'star', 'landed']);
    } finally { Object.assign(L, keep); }
  });
  it('small bodies and small drawings get their numbers behind those of today', async () => {
    const { LOOKS, cell, solid } = await import('@/view/fx/looks'), { FL } = await import('@/view/fx/atlas'), { Core } = await import('@/view/fx/core'), { SH, RS } = await import('@/view/fx/shapes'), THREE = await import('three'), { c } = await stage(), L = LOOKS as Record<string, import('@/view/fx/looks').Look>, was = L.tora;
    try {
      L.tora = { solids: { testcube: { tris: 12, make: (b) => { b.add(new THREE.BoxGeometry(1, 1, 1), { tint: 1 }); } } } }; const core = new Core(c), size = (s: unknown): number[] => (s as { size: number[] }).size, n = solid('testcube');
      expect(n).toBeGreaterThanOrEqual(Object.keys(SH).length); expect(size(core.light)[n]).toBe(36); expect(size(core.rich)[solid('testcube', true)]).toBe(36); expect(solid('testcube', true) - n).toBe(Object.keys(RS).length - Object.keys(SH).length);
      const f = cell('testdrawing'); expect(f).toBeGreaterThanOrEqual(Object.keys(FL).length); expect(f).toBeLessThan(64); expect(cell('testdrawing')).toBe(f); core.dispose();
    } finally { L.tora = was; }
  });
});
