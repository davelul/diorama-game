/** Naal's rules: what is sewn together suffers together, and everything else gets mended. */
import { CHARMS } from '@/content/charms';
import { shapeOf } from '@/content/shapes';
import { hurry } from '../bless';
import type { Cast } from '../cast';
import { mendLamp } from '../lamp';
import { releaseTower } from '../towers/core';
import { Q, type HeroX, type World } from '../world';
import type { HeroSim } from './index';

/** how far from the chosen point the thread looks for bodies */
const LOOK = 7;
function stitch(w: World, x: HeroX, c: Cast): void {
  const h = x.h, { x: qx, z: qz } = c.at, reach = shapeOf('stitch', 0, c.rank).reach, y = w.ground(h.x, h.z) + 1.1, O = CHARMS.overlock.v, over = x.m.qe === 'overlock'; const near = w.query(qx, qz, LOOK, Q.heroes).filter((m) => (m.e.x - h.x) ** 2 + (m.e.z - h.z) ** 2 < (reach + 4) ** 2).sort((a, b) => (b.boss ? 50 : 0) - (a.boss ? 50 : 0) || (a.e.x - qx) ** 2 + (a.e.z - qz) ** 2 - (b.e.x - qx) ** 2 - (b.e.z - qz) ** 2)
    .slice(0, over ? O.n : x.m.qe === 'drawstring' ? CHARMS.drawstring.v.n : c.n('n')); const id = w.nextId++; const pts: [number, number, number][] = [[h.x, y, h.z]]; for (const m of near) { m.stitch = id; m.stitchK = over ? O.share : c.n('share'); m.stitchT = w.time + c.n('dur') * c.mul; pts.push([m.e.x, m.y, m.e.z]); } if (pts.length > 1) w.emit({ e: 'charmfx', by: h.id, id: 'stitch', x: qx, z: qz, r: 3 }); for (const m of near) w.damage(m, c.B * c.n('mul'), 'needle', h.id, 5, false, false, true);
  if (x.m.qe === 'drawstring') { const D = CHARMS.drawstring.v, l = near.filter((m) => !m.dead && m.mode === 'road'); for (const m of l) { let sum = 0, n = 0; for (const o of l) if (o.path === m.path) { sum += o.e.s; n++; } const ahead = Math.max(0, m.e.s - sum / n); if (m.boss) m.kb += Math.min(1.5, ahead); else { m.kb = Math.max(m.kb, Math.min(D.max, ahead)); m.laneT = 0; } w.stun(m, D.stun, 'stun'); } }
}
function patchwork(w: World, x: HeroX, c: Cast): void {
  const s = w.state, L = CHARMS.lining.v, T = CHARMS.tailorsrush.v, thick = x.m.re === 'lining', rush = x.m.re === 'tailorsrush', haste = rush ? T.haste : c.n('haste'), until = w.time + (rush ? T.dur : c.n('dur')); mendLamp(w, thick ? L.heal : c.n('lampHeal'), x.h.id); s.lampShield = Math.max(s.lampShield, thick ? L.shield : c.n('lampShield'));
  for (const o of w.heroes) if (o.h.state === 'alive') { o.hasteT = until; o.haste = haste; }
  for (const t of w.towers) { if (t.t.jam) releaseTower(w, t); if (t.t.type === 'pins') t.t.hp = t.t.maxHp; hurry(w, t, haste, until); w.emit({ e: 'heal', what: 'tower', id: t.t.id, x: t.t.x, z: t.t.z, value: 0 }); } for (const q of s.soldiers) q.hp = q.maxHp;
}
export const sim: HeroSim = { cast: { b: stitch, r: patchwork } };
