/** Specimen lab.  `show=all` board · `type=beetle&flags=burning,elite` close-up · `show=crowd` 200 walkers.
 *  extras: `die=1.2` kills everything at t · `act=eat` · `alt=2` · `day=0..1` · `bg=paper|grass|sand|snow|dark` · `walk=0` · `spin=30` yaw deg · `hp=0.5` */
import * as THREE from 'three';
import type { LabFactory } from './index';
import { camFromParams } from './index';
import { ENEMIES } from '@/content/enemies';
import { patchMaterial } from '@/render/patch';
import { DEFAULT_ATMO } from '@/render/engine';
import { Path } from '@/sim/path';
import { EF, ENEMY_IDS, TICK, type Enemy, type EnemyId, type SimEvent } from '@/sim/types';
import { createEnemies } from '@/view/enemies';
import { Vfx } from '@/view/vfx';
import type { ViewCtx } from '@/view/types';
import type { AtmoKey } from '@/levels/types';

const BG: Record<string, string> = { paper: '#e9e0cd', grass: '#6d8a45', sand: '#d9bd86', snow: '#e8eef4', dark: '#3a3430' };
const lab: LabFactory = (engine, p) => {
  const show = p.get('show') ?? (p.has('type') ? 'one' : 'all'), day = Number(p.get('day') ?? 0), walk = p.get('walk') !== '0'; const bg = BG[p.get('bg') ?? 'paper'] ?? '#' + p.get('bg');
  const d0 = DEFAULT_ATMO; const keys: AtmoKey[] = [d0, { ...d0, t: 0.45, sunAz: 100, sunEl: 14, sunColor: '#ff9a52', sunI: 3, skyMid: '#f1b58a' }, { ...d0, t: 0.75, sunAz: -60, sunEl: 42, sunColor: '#8fb0ff', sunI: 1.1, skyTop: '#0b1430', skyMid: '#22345c', skyLow: '#2f3b58', skyI: 0.6, night: 1, back: { top: '#0a0c14', low: '#141a28' } }, { ...d0, t: 1 }];
  engine.setAtmosphere(keys);
  const hilly = show === 'crowd'; const height = hilly ? (x: number, z: number): number => 0.5 * Math.sin(x * 0.25) * Math.cos(z * 0.22) : (): number => 0;
  const g = new THREE.PlaneGeometry(90, 90, hilly ? 160 : 1, hilly ? 160 : 1).rotateX(-Math.PI / 2); const gp = g.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, height(gp.getX(i), gp.getZ(i))); g.computeVertexNormals();
  const floor = new THREE.Mesh(g, patchMaterial(new THREE.MeshStandardMaterial({ color: bg, roughness: 0.95 }))); floor.receiveShadow = true; engine.scene.add(floor);
  const enemies: Enemy[] = []; const base: { x: number; z: number; yaw: number; pr?: Path }[] = [];
  let flags = 0; for (const f of (p.get('flags') ?? '').split(',').filter(Boolean)) flags |= (EF as Record<string, number>)[f.toUpperCase()] ?? 0;
  const mk = (type: EnemyId, x: number, z: number, yaw: number, pr?: Path): void => {
    const D = ENEMIES[type], alt = D.alt ? Number(p.get('alt') ?? (show === 'one' ? 0.9 : D.alt)) : 0, hp = Number(p.get('hp') ?? 1); base.push({ x, z, yaw, pr });
    enemies.push({ id: enemies.length + 1, type, x, z, px: x, pz: z, dir: yaw, pdir: yaw, alt, hp: D.hp * hp, maxHp: D.hp, shield: p.get('shield') ? D.shield * +p.get('shield')! : D.shield, maxShield: D.shield, path: 0, s: pr ? (enemies.length * 7.3) % pr.length : 20, lane: 0, speed: walk ? D.speed : 0, walk: enemies.length * 0.37, flags, scale: flags & EF.ELITE ? 1.32 : 1, hitT: -9, bornT: Number(p.get('born') ?? -9), act: (p.get('act') ?? '') as Enemy['act'], actT: 0, actD: 1.2 });
  };
  const spin = Number(p.get('spin') ?? 35) * Math.PI / 180;
  if (show === 'one') { mk((p.get('type') ?? 'beetle') as EnemyId, 0, 0, spin); const L = ENEMIES[enemies[0].type]; camFromParams(engine, p, [0, 28, 5 + L.radius * 5.5, 0, 0.35 * L.height + (L.alt ? 0.9 : 0), 0, 26]); }
  else if (show === 'set') { const l = (p.get('types') ?? 'silverfish,beetle,ant').split(',') as EnemyId[], gap = Number(p.get('gap') ?? 2.2), per = Number(p.get('per') ?? 4); l.forEach((t, i) => mk(t, (i % per - (Math.min(per, l.length) - 1) / 2) * gap, (Math.floor(i / per) - (Math.ceil(l.length / per) - 1) / 2) * gap * 0.9, spin)); camFromParams(engine, p, [0, 38, 13, 0, 0.2, 0, 26]); }
  else if (show === 'crowd') { const n = Number(p.get('n') ?? 200); const ps = [11, 14, 17, 20].map((r, i) => new Path(Array.from({ length: 33 }, (_, k) => { const a = (k / 32) * Math.PI * 2 + i; return [Math.sin(a) * r * 1.25, Math.cos(a) * r * 0.8] as [number, number]; }), 3)); const small = ENEMY_IDS.filter((t) => !ENEMIES[t].boss); for (let i = 0; i < n; i++) mk(small[i % small.length], 0, 0, 0, ps[i % 4]); camFromParams(engine, p, [0, 48, 46, 0, 0, 0, 30]); }
  else { // board, roughly by size
    const rows: EnemyId[][] = [['silverfish', 'ant', 'beetle', 'spiderling', 'dustling', 'dustbunny', 'moth'], ['pillbug', 'earwig', 'larva', 'woodworm', 'weevil', 'mold', 'hornet', 'stag'], ['mouse', 'spider', 'hawkmoth'], ['centipede']]; const Z = [8.5, 5, -1.5, -8.5];
    rows.forEach((r, j) => { const w = j === 2 ? 9.5 : j === 1 ? 3.1 : 2.6; r.forEach((t, i) => mk(t, (i - (r.length - 1) / 2) * w, Z[j], j === 3 ? Math.PI / 2 : 0.5)); }); camFromParams(engine, p, [0, 42, 46, 0, 0, 0.5, 30]);
  }
  const state = { enemies, time: 0, heroes: [] } as unknown as ViewCtx['state'];
  const ctx = { engine, def: { roster: { intro: [], miniboss: { enemy: enemies[0].type, wave: 6 }, boss: { enemy: enemies[0].type }, threat: 1 }, height }, art: null, y: height, state, alpha: 1, now: 0, dt: 0, localSlots: [], vfx: new Vfx() } as unknown as ViewCtx;
  const t0 = performance.now(); const sys = createEnemies(ctx); const boot = performance.now() - t0; const dieAt = Number(p.get('die') ?? 1e9); let t = 0, acc = 0, dead = false, frames = 0, cpu = 0;
  (window as unknown as Record<string, unknown>).__pests = { ctx, get stats() { return { bootMs: Math.round(boot), cpuMs: +(cpu / Math.max(1, frames)).toFixed(3) }; } };
  return {
    update(dt) {
      t += dt; acc += dt; engine.setDay(day); state.time = t; ctx.now = t; ctx.dt = dt;
      while (acc >= TICK - 1e-6) { acc -= TICK; for (let i = 0; i < enemies.length; i++) { const e = enemies[i], b = base[i]; const still = e.flags & (EF.FROZEN | EF.ASLEEP | EF.STUNNED | EF.ATTACKING) ? 0 : 1; e.px = e.x; e.pz = e.z; e.pdir = e.dir; const st = e.speed * TICK * still; e.walk += st; if (b.pr) { e.s += st; if (e.s > b.pr.length - 0.6) { e.s = 0; } const q = b.pr.at(e.s); e.x = q.x; e.z = q.z; e.dir = Math.atan2(q.tx, q.tz); } else if (still && walk) { /* walk on the spot: keep `moved` honest */ e.px = e.x - 1e-9; } if (e.act) { if (t - e.actT > e.actD + 0.6) e.actT = t; } } }
      if (!hilly && walk) for (const e of enemies) { const f = e.flags & (EF.FROZEN | EF.ASLEEP | EF.STUNNED | EF.ATTACKING) ? 0 : 1; e.px = e.x - Math.sin(e.dir) * e.speed * TICK * f; e.pz = e.z - Math.cos(e.dir) * e.speed * TICK * f; }
      if (!dead && t >= dieAt) { dead = true; for (const e of enemies) sys.onEvent!({ e: 'die', id: e.id, type: e.type, x: e.x, y: e.alt, z: e.z, dir: e.dir, scale: e.scale, by: 0 } as SimEvent, ctx); enemies.length = 0; }
      if (p.has('hit')) for (const e of enemies) e.hitT = t - Number(p.get('hit'));
      const s0 = performance.now(); sys.update(ctx); cpu += performance.now() - s0; frames++;
    },
  };
};
export default lab;
