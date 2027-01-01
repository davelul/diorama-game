/** Linnea's rules: rain on one spot, and a hunt that runs the whole road the wrong way. */
import { CHARMS } from '@/content/charms';
import { addSoldier } from '../soldiers';
import { Q, TICK, type HeroX, type SoldierX, type World } from '../world';
import type { Cast } from '../cast';
import type { HeroSim } from './index';

function rain(w: World, x: HeroX, c: Cast): void {
  const C = CHARMS, wide = x.m.qe === 'cloudburst', along = x.m.qe === 'followingrain';
  w.addZone('rainarrows', c.l.x, c.l.z, c.n('r') * (wide ? C.cloudburst.v.r : 1), c.n('dur') * (wide ? 1 + C.cloudburst.v.dur : 1), x.h.id, { chase: along ? C.followingrain.v.speed : 0, dps: c.B * c.n('mul') * (along ? 1 + C.followingrain.v.dmg : 1), slow: c.n('slow'), tick: 0.35, src: 'arrow' });
}
/** how wide the stag runs */
const WIDE = 2.6;
/** One down the busiest road, or the whole herd. */
function hunt(w: World, x: HeroX, c: Cast): void {
  const h = x.h; let here = 0, hd = 1e9; w.paths.forEach((p, i) => { const q = p.nearest(h.x, h.z); if (q.d < hd) { hd = q.d; here = i; } });
  const busy = w.paths.map((_, i) => ({ i, n: w.mobs.reduce((a, m) => a + (!m.dead && !w.safe(m) && !m.air && m.e.path === i ? m.d.cost : 0), 0) + (i === here ? 0.5 : 0) })).sort((a, b) => b.n - a.n || a.i - b.i); const H = CHARMS.herd.v, herd = x.m.re === 'herd', rime = x.m.re === 'frostriders';
  for (let k = 0; k < (herd ? H.n : 1); k++) { const p = w.paths[busy[k % busy.length].i], q = p.at(p.length); addSoldier(w, 'stag', q.x, q.z, q.x, q.z, 1, { owner: h.id, by: h.id, dmg: c.B * c.n('mul') * (herd ? H.mul : 1), ttl: 20, src: x, run: { path: p, s: p.length, hits: new Set(), width: WIDE, stun: c.n('stun'), wait: Math.floor(k / busy.length) * 0.7, rime } }); }
}
/** The Wild Hunt: gallops against the traffic, from the Lamp to the edge of the world. */
function gallop(w: World, x: SoldierX): void {
  const s = x.s, r = x.run!; if (r.wait > 0) { r.wait -= TICK; return; } r.s -= 15 * TICK; if (r.s <= 0) { s.hp = 0; return; } const p = r.path.at(r.s, 0); s.x = p.x; s.z = p.z; s.dir = Math.atan2(-p.tx, -p.tz); s.moving = 1;
  for (const m of [...w.query(s.x, s.z, r.width, Q.heroes)]) { if (r.hits.has(m.e.id)) continue; if (w.isAir(m) && !m.boss && m.e.alt > 3.2) continue; r.hits.add(m.e.id); s.shotT = w.time; w.stun(m, r.stun, 'stun'); w.knock(m, 2.5); w.damage(m, x.dmg, 'melee', x.by, 8); if (r.rime && !m.dead) { const F = CHARMS.frostriders.v; w.stun(m, F.dur, 'freeze'); m.brittle = Math.max(m.brittleT > w.time ? m.brittle : 0, F.brittle); m.brittleT = w.time + F.brittleT; } }
}
export const sim: HeroSim = {
  cast: { b: rain, r: hunt },
  zones: {
    rainarrows: { step: (w, x) => {
      if (x.tick > 0) return; x.tick = 0.26; const z = x.z; for (const m of [...w.query(z.x, z.z, z.r, Q.zones)]) { w.slow(m, x.slow, 0.6); w.damage(m, x.dps, 'arrow', x.by, 2); }
      for (let i = 0; i < 2; i++) { const a = w.rng.range(0, 6.283), d = Math.sqrt(w.rng.next()) * z.r, ix = z.x + Math.sin(a) * d, iz = z.z + Math.cos(a) * d; w.emit({ e: 'impact', kind: 'rainarrow', x: ix, y: w.ground(ix, iz), z: iz, r: 0 }); }
    } },
  },
  soldiers: { stag: { think: gallop } },
};
