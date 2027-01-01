/** How a stand-in player fights: where it stands, when it dashes, what it casts, and when a lever is worth the walk. Sees only GameState. */
import { ENEMIES } from '@/content/enemies';
import { HEROES } from '@/content/heroes';
import type { MechDef } from '@/levels/types';
import type { Bot } from '../bot';
import { EF, SLOTS, type Command, type Enemy, type GameState } from '../types';

interface Spot { x: number; z: number }
/** What it sees round itself: how many are at its heels, how many within nine steps, the one that is furthest on and how far that one still has to go, and the nearest. */
export interface Look { close: number; n8: number; lead: Enemy | null; lv: number; nearest: number; nx: number; nz: number }
export function look(b: Bot, s: GameState): Look {
  const h = s.heroes[b.slot]; let close = 0, n8 = 0, lead: Enemy | null = null, lv = 1e9, nearest = 1e9, nx = 0, nz = 0; for (const e of s.enemies) {
  if (e.flags & EF.BURROWED) continue; const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < 2.4 + ENEMIES[e.type].radius && e.alt < 1.8) close++; if (d < 9) n8++; if (d < nearest) { nearest = d; nx = e.x; nz = e.z; }
  const p = e.alt > 0.5 ? null : b.paths[e.path]; const rem = p ? p.length - e.s : Math.hypot(e.x - b.def.lamp.x, e.z - b.def.lamp.z) * 1.15; const v = rem + d * 0.45 - (ENEMIES[e.type].boss ? 6 : 0); if (v < lv) { lv = v; lead = e; }
}
  return { close, n8, lead, lv, nearest, nx, nz };
}
/** In a wave with nothing to build: where to go now. */
export function stand(b: Bot, s: GameState, L: Look, chewed: boolean, out: Command[]): Spot | null {
  const h = s.heroes[b.slot], K = b.skill, r = b.r, { lead, lv, nearest, nx, nz } = L, blade = HEROES[h.hero].melee; let goal: Spot | null = null;
  if (lead) { const d = Math.hypot(lead.x - h.x, lead.z - h.z), want = h.range * 0.72; if (d > h.range * (blade ? 0.55 : 0.9)) { goal = { x: lead.x, z: lead.z }; if (blade && d > 5 && d < 10 && h.dashCd <= 0 && r.chance(K.dodge * 0.15)) out.push({ t: 'dash' }); } else if (!blade && nearest < want * 0.55 && K.dodge > 0.5) { const l = Math.hypot(h.x - nx, h.z - nz) || 1; goal = { x: h.x + ((h.x - nx) / l) * 4, z: h.z + ((h.z - nz) / l) * 4 }; } }
  // a thief with a full bag, a tower that has been stung
  if (K.dodge > 0.5) { let bd = 20; for (const e of s.enemies) if (e.flags & EF.LOADED && !(e.flags & EF.INSIDE)) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < bd) { bd = d; if (d > h.range * 0.85) goal = { x: e.x, z: e.z }; b.input.focus = e.id; } } }
  if (nearest > 5 || K.dodge > 0.5) for (const t of s.towers) if (t.jam && t.disabledT > 2.5 && t.invested > 90) { const d = Math.hypot(t.x - h.x, t.z - h.z); if (d < (K.dodge > 0.5 ? 14 : 6) && d > 2.6 && lv > 12) goal = { x: t.x, z: t.z }; else if (d <= 2.6 && lv > 9) goal = { x: h.x, z: h.z }; }
  if (nearest > 6 && !chewed) { let bd = 14 * 14, c: { x: number; z: number } | null = null; for (const p of s.pickups) if (p.to < 0 && (p.kind !== 'oil' || s.lampHp < s.lampMaxHp)) { const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2; if (d < bd) { bd = d; c = p; } } if (c && (lv > 18 || bd < 25)) goal = { x: c.x, z: c.z }; }
  if (K.mech) goal = lever(b, s, lv, out) ?? goal;
  return goal;
}
/** Gets out of the way, and uses what is ready when it is worth it. Returns where it wants to go instead, if it does. */
export function act(b: Bot, s: GameState, L: Look, goal: Spot | null, out: Command[]): Spot | null {
  const h = s.heroes[b.slot], K = b.skill, r = b.r, { close, n8, lv, nearest, nx, nz } = L, blade = HEROES[h.hero].melee;
  if (!blade && close >= (K.dodge > 0.5 ? 1 : 3) && h.dashCd <= 0 && r.chance(K.dodge * 0.1)) { const l = Math.hypot(h.x - nx, h.z - nz) || 1; b.mind = { x: h.x + ((h.x - nx) / l) * 5, z: h.z + ((h.z - nz) / l) * 5 }; goal = b.mind; b.input = { mx: (h.x - nx) / l, mz: (h.z - nz) / l, pour: false, focus: 0 }; out.push({ t: 'dash' }); }
  if (n8 >= (h.hero === 'flint' || h.hero === 'saga' ? 3 : 4) || (s.bossId && nearest < 9)) for (const slot of SLOTS) if (slot !== 'r' && h[`${slot}R`] > 0 && h[`${slot}Cd`] <= 0 && r.chance(K.cast)) out.push({ t: 'cast', slot });
  if (h.rR > 0 && h.rCharge >= 1 && r.chance(K.cast * 0.6)) { const crowd = n8 >= 7 || s.bossId > 0 || lv < 14 || (h.hero === 'naal' && s.lampHp < s.lampMaxHp * 0.7); if (crowd) out.push({ t: 'cast', slot: 'r' }); }
  return goal;
}
/** Is it worth walking to a lever, and is this the moment to pull it? Looks ahead: what counts is who will be standing there when it strikes. */
export function lever(b: Bot, s: GameState, lv: number, out: Command[]): { x: number; z: number } | null {
  const h = s.heroes[b.slot]; let best: { x: number; z: number } | null = null, bv = 0; for (let i = 0; i < s.mechs.length; i++) {
    const m = s.mechs[i], d = b.def.mechs[i]; if (d.kind !== 'interact' || m.cd > 6 || m.warnT > 0 || m.activeT > 0) continue; const air = Math.hypot(d.x - h.x, d.z - h.z); if (air > 30) continue;
    /** what makes the walk worth while; once there, a lever that is soon ready again may be spent on less */ const worth = (2.8 + 0.3 * Math.min(16, s.wave)) * (d.shapes.includes('all') ? 1.6 : 1), need = worth * Math.min(1, d.cd / 32), at = d.warn + Math.min(1.5, d.dur * 0.4);
    if (air < 2 && m.cd <= 0) { const now = caught(b, s, d, at); if (now >= need && now >= 0.95 * Math.max(caught(b, s, d, at + 0.8), caught(b, s, d, at + 1.6), caught(b, s, d, at + 2.4))) { out.push({ t: 'mech', index: i }); continue; } }
    let v = 0; const way = air < 2 ? 0 : b.nav.dir(h.x, h.z, d.x, d.z).d; if (way > 34 || (lv < 12 && way > 10)) continue; const walk = Math.max(m.cd, way / 6); for (let k = 0; k < 5; k++) v = Math.max(v, caught(b, s, d, walk + at + k)); if (v < (air < 2 ? need : worth)) continue;
    /** what the bow gives up by going there */ let here = 0, there = 0; for (const e of s.enemies) { if (e.flags & (EF.INSIDE | EF.BURROWED)) continue; const E = ENEMIES[e.type], p = E.alt > 0.5 ? e : b.paths[e.path].at(Math.min(b.paths[e.path].length, e.s + E.speed * walk)), c = E.boss ? 6 : E.cost; if ((e.x - h.x) ** 2 + (e.z - h.z) ** 2 < h.range * h.range) here += c; if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 < h.range * h.range) there += c; }
    v -= way * 0.1 + Math.max(0, here - there) * 0.35; if (v >= (air < 2 ? need : worth) && v > bv) { bv = v; best = d; }
  }
  return best;
}
/** What will be standing in the way of a mechanism in `t` seconds, in pests' worth. */
function caught(b: Bot, s: GameState, d: MechDef, t: number): number {
  let n = 0; for (const e of s.enemies) {
    if (e.flags & (EF.INSIDE | EF.BURROWED)) continue; const E = ENEMIES[e.type], air = E.alt > 0.5; if (air && d.effect.air === false) continue; const p = air ? null : b.paths[e.path], q = p ? Math.min(p.length, e.s + E.speed * t) : 0; let x = e.x, z = e.z; if (p && (d.effect.buffRate || d.shapes.some((sh) => sh !== 'all' && 'r' in sh))) { const c = p.at(q); x = c.x; z = c.z; }
    if (d.effect.buffRate && !s.towers.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 80)) continue;   // faster towers want something to shoot at
    for (const sh of d.shapes) if (sh === 'all' || ('r' in sh ? (x - sh.x) ** 2 + (z - sh.z) ** 2 < sh.r ** 2 : p && e.path === sh.path && q > sh.from && q < sh.to)) { n += E.boss ? 6 : E.cost; break; }
  }
  return n;
}
/** How far they got in the last wave, 0..1. The next one is called early only when it was not far, and never before a big one. */
export function ease(b: Bot, s: GameState): boolean { const big = s.nextWave.some((g) => ENEMIES[g.enemy].cost >= 12); return Math.max(b.far, s.phase === 'wave' ? b.farNow : 0) < 0.62 && !big && s.lampHp > s.lampMaxHp * 0.6; }
export function watch(b: Bot, s: GameState): void { if (s.wave !== b.farW) { b.farW = s.wave; b.far = b.farNow; b.farNow = 0; } for (const e of s.enemies) if (!(e.flags & EF.INSIDE)) { const p = e.alt > 0.5 ? null : b.paths[e.path]; if (p) b.farNow = Math.max(b.farNow, e.s / p.length); else b.farNow = Math.max(b.farNow, 1 - Math.hypot(e.x - b.def.lamp.x, e.z - b.def.lamp.z) / 40); } }
/** Where to wait: by the road, about where the towers are. */
export function post(b: Bot, s: GameState): { x: number; z: number } { if (!s.towers.length) return b.def.spawn; b.lane = (s.nextWave[0]?.path ?? 0) % b.paths.length; const p = b.paths[b.lane]; let at = p.length * 0.5, bs = -1; for (let k = p.length * 0.25; k < p.length * 0.75; k += 3) { const c = p.at(k); let v = 0; for (const t of s.towers) if ((t.x - c.x) ** 2 + (t.z - c.z) ** 2 < 100) v += t.invested; if (v > bs) { bs = v; at = k; } } const c = p.at(at, p.width * 0.5 + 2.5); return { x: c.x, z: c.z }; }
