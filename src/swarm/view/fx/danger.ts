/** What will hurt, in one language: flat red-orange on the ground that fills up until it strikes. Drawn above all of our own light, and across whoever stands on it. */
import { col, rnd } from '@/view/fx/common';
import { D } from '@/view/fx/decals';
import { P, T, groundWave } from '@/view/fx/recipes';
import { FF } from '../../types';
import type { MakeSystem } from '../types';
import { FK, FO } from './flats';
import { TAU, WHITE, kitOf, smoothstep } from './kit';
import { PK } from './paint';

interface Tell { id: number; x: number; z: number; r: number; dir: number; len: number; t0: number; dur: number; seen: boolean; off: number }
export const RED = col('#ff4320'), CREAM = col('#ffe9c0'), DEEP = col('#c81e10');

export const danger: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core, over, top } = kit, tells: Tell[] = [], pool: Tell[] = []; let noose: { x: number; z: number; t0: number; won: number } | null = null, rush: { dir: number; t0: number; dur: number } | null = null, bangs = 0;
  /** the moment it strikes: the circle goes white-hot for two drawings and the ground jumps */
  function strike(x: number, z: number, r: number, loud: boolean): void {
    if (!kit.near(x, z, r + 1) || bangs++ > 5) return; const y = core.ground.y(x, z), m = kit.ring(x, z, r * 1.12, RED, 0.38, CREAM, 1); m.over = true; core.sprites.emit(P.star, x, y + 0.5, z, 0, 0.6, 0, 1 + r * 0.45, col('#ffe0a0'), RED); groundWave(core, x, z, r * 0.95, core.dust, loud ? 0.8 : 0.4); core.toss(T.pebble, loud ? 7 : 3, x, y + 0.1, z, 3 + r * 0.4, 5, core.dustDark, core.dust, 1.1); if (loud) { core.decals.add(D.CRACK, x, z, r * 0.8, core.dustDark, 2.6); }
  }
  return {
    update(c) {
      const now = c.now; bangs = 0; let w = 0;
      for (const t of tells) {
        const age = now - t.t0; if (age < -1 || age >= t.dur + 0.12) { pool.push(t); continue; } tells[w++] = t; if (age < 0) continue;
        if (t.id > 0 && t.off === 0 && age < t.dur - 0.05) { let alive = !t.seen; for (const f of c.state.foes) if (f.id === t.id) { alive = true; t.seen = true; break; } if (!alive) t.off = 0.001; } if (t.off > 0) { t.off += c.dt; if (t.off > 0.2) { t.dur = 0; t.t0 = -99; continue; } } // whoever was about to strike has fallen
        const k = Math.min(1, age / t.dur), a = (t.off > 0 ? 1 - t.off / 0.2 : 1) * (age > t.dur ? 1 - (age - t.dur) / 0.12 : 1);
        if (t.len > 0) { const m = t.len / 2, x = t.x + Math.sin(t.dir) * m, z = t.z + Math.cos(t.dir) * m; if (kit.near(x, z, m + t.r)) over.push(PK.LANE, x, core.ground.y(x, z), z, t.r, RED, WHITE, a, k, age, 0, 0, 0, t.dir, m); }
        else if (kit.near(t.x, t.z, t.r)) over.push(PK.TELL, t.x, core.ground.y(t.x, t.z), t.z, t.r, RED, WHITE, a, k, age);
      } tells.length = w;
      // the ring of the night that closes: outside it is theirs
      // the rules let a circle of pests rise at 13.5 and another four seconds later: the noose says where, and is gone when they stand there
      if (noose) { const n = noose, t = now - n.t0, u = t < 4 ? t : t - 4; if (t > 6.4 || n.won > 0.5) noose = null; else { if (n.won > 0) n.won += c.dt; if (u < 2.3) over.push(PK.NOOSE, n.x, core.ground.y(n.x, n.z), n.z, 21, RED, WHITE, smoothstep(0, 0.2, u) * (1 - smoothstep(1.7, 2.3, u)) * (1 - n.won * 2), 0, t, 0, (18.5 - 4.8 * smoothstep(0, 1.3, u)) / 21); } }
      // a stampede: chevrons run in from the side they will come from
      if (rush) { const t = now - rush.t0, S = c.seen; if (t > rush.dur) rush = null; else { const sx = Math.sin(rush.dir), sz = Math.cos(rush.dir), reach = Math.abs(sx) * S.hx + Math.abs(sz) * S.hz, a = Math.min(1, t * 5) * Math.min(1, (rush.dur - t) * 4); for (let row = -2; row <= 2; row++) for (let i = 0; i < 3; i++) { const u = ((t * 1.1 + i / 3) % 1), d = -reach * (0.94 - u * 0.42), side = row * 5.2, x = S.x + sx * d + sz * side, z = S.z + sz * d - sx * side; top.push(FK.CHEVRON, FO.LYING, x, core.ground.y(x, z) + 0.35, z, rush.dir, 1.25, 1.05, RED, DEEP, a * Math.sin(Math.PI * u) * 0.95); } } }
      // whoever winds up for a blow shows it on himself too: a hot rim under the feet of the large ones
      for (const f of c.state.foes) if (f.flags & FF.WINDUP && f.flags & (FF.BOSS | FF.ELITE)) { const x = f.px + (f.x - f.px) * c.alpha, z = f.pz + (f.z - f.pz) * c.alpha; if (kit.near(x, z)) over.push(PK.MARK, x, core.ground.y(x, z), z, 0.9 * f.scale, RED, WHITE, 0.8, 0, now + f.id); }
    },
    onEvent(e, c) {
      if (e.e === 'tell') { if (tells.length >= 60 || e.dur <= 0) return; const t = pool.pop() ?? ({} as Tell); t.id = e.id; t.x = e.x; t.z = e.z; t.r = Math.max(0.4, e.r); t.dir = e.dir; t.len = e.len; t.t0 = c.now; t.dur = e.dur; t.seen = false; t.off = 0; tells.push(t); }
      else if (e.e === 'burst') { if (e.what === 'arena') strike(e.x, e.z, e.r, true); else { strike(e.x, e.z, e.r, e.r > 2.2); if (kit.near(e.x, e.z)) { const y = core.ground.y(e.x, e.z); core.puff(P.spark, 6, e.x, y + 0.4, e.z, 5, 4, 0.2); core.flash(e.x, y + 1, e.z, '#ff7a3c', 9, 4 + e.r, 0.24); } } }
      else if (e.e === 'event') { if (e.id === 'ring') noose = { x: e.x, z: e.z, t0: c.now, won: 0 }; else if (e.id === 'rush') { rush = { dir: e.dir, t0: c.now, dur: Math.min(3.2, e.dur || 3) }; } }
      else if (e.e === 'eventend') { if (e.id === 'ring' && noose) noose.won = 0.001; if (e.id === 'rush') rush = null; }
      else if (e.e === 'act') { const f = c.state.foes.find((q) => q.id === e.id); if (!kit.near(e.x, e.z, 2)) return; const y = core.ground.y(e.x, e.z), s = f?.scale ?? 1;
        if (e.act === 'roar') { for (let i = 0; i < 3; i++) { const m = kit.ring(e.x, e.z, 5 + i * 2.2, i ? CREAM : RED, 0.55, WHITE, 0, i * 0.1); m.a = 0.8; } core.sprites.emit(P.rays, e.x, y + 1.6 * s, e.z, 0, 0, 0, 2.4 * s, CREAM); kit.bump(e.x, e.z, 0.3); }
        else if (e.act === 'summon') { core.wheel(P.skirt, 6, e.x, e.z, 0.8 * s, 0.1, 2.4, 0.8, 1, 1, core.dust); kit.ring(e.x, e.z, 2.6 * s, RED, 0.4, CREAM).a = 0.7; }
        else if (e.act === 'spit') core.sprites.emit(P.star, e.x, y + 0.9 * s, e.z, 0, 0.5, 0, 0.7, CREAM, RED);
        else if (e.act === 'gust') { const a = f ? f.dir : 0; for (let i = 0; i < 9; i++) { const b = a + rnd(-0.5, 0.5), v = rnd(7, 12); core.sprites.emit(P.skirt, e.x + Math.sin(b), y + rnd(0.2, 1.2), e.z + Math.cos(b), Math.sin(b) * v, 0.3, Math.cos(b) * v, 1.3, core.dust, null, rnd(0, 0.2)); } }
        else if (e.act === 'burrow' || e.act === 'dive') { core.wheel(P.skirt, 8, e.x, e.z, 0.6 * s, 0.1, 2.8, 1, 0, 1.2, core.dust); core.toss(T.pebble, 5, e.x, y + 0.1, e.z, 2.6, 5, core.dustDark, core.dust); }
        else if (e.act === 'charge') { const a = f ? f.dir : 0; for (let i = 0; i < 5; i++) { const b = a + Math.PI + rnd(-0.7, 0.7), v = rnd(2, 5); core.sprites.emit(P.skirt, e.x, y + 0.15, e.z, Math.sin(b) * v, 0.7, Math.cos(b) * v, 1.3 * s, core.dust); } } }
    },
    dispose() { tells.length = 0; void TAU; },
  };
};
