/** How a stand-in player fights: where it stands, whom it aims at, when it dashes, what it casts and where, and when a lever is worth the walk. Sees only GameState, and nobody who hides. Its chance comes from its own generator. */
import { ENEMIES } from '@/content/enemies';
import { abilityOf, HEROES } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import type { MechDef } from '@/levels/types';
import { autoAim, settle, type AimFoe } from '../aim';
import type { Bot, BotSkill } from '../bot';
import { foesOf, friendsOf, groundOf, towersOf } from '../foes';
import { HERO_SIM } from '../heroes';
import { again, hits, landing, standOf } from '../landing';
import { memory } from '../memory';
import { EF, SLOTS, type AbilitySlot, type Command, type Enemy, type Form, type GameState, type Hero } from '../types';

interface Spot { x: number; z: number }
/** controls.md 17. aim: what it sends as MoveInput.atk, 0 = the weapon chooses; err: how far beside it points, rad; spot: how far beside the best place its abilities go, u. A skill may bring its own (tools/balance --aim 0). */
interface Hand { aim: 0 | 2 | 3; err: number; spot: number }
const GOOD: Hand = { aim: 2, err: 0.035, spot: 0.35 }, MIDDLING: Hand = { aim: 3, err: 0.1, spot: 1 }, NOTHING: Hand = { aim: 0, err: 0, spot: 0 };
const good = (K: BotSkill): boolean => K.dodge > 0.5;
/** the last one it aimed at; since when each ability lies ready, -1 = it does not; since when it waits for something to come down */
const mem = memory(() => ({ last: 0, since: [-1, -1, -1, -1], dive: -1, hand: null as Hand | null }));
function handOf(b: Bot): Hand { const M = mem(b); if (!M.hand) { const K = b.skill as BotSkill & Partial<Hand>, d = K.idle ? NOTHING : good(K) ? GOOD : MIDDLING; M.hand = { aim: K.aim ?? d.aim, err: K.err ?? d.err, spot: K.spot ?? d.spot }; } return M.hand; }
/** Somebody the weapon could be pointed at. */
const seen = (e: Enemy): boolean => e.hp > 0 && !(e.flags & (EF.INSIDE | EF.BURROWED | EF.FRESH | EF.HIDDEN));
/** What it sees round itself: how many are at its heels, how many within nine steps, the one that is furthest on and how far that one still has to go, and the nearest. */
export interface Look { close: number; n8: number; lead: Enemy | null; lv: number; nearest: number; nx: number; nz: number }
export function look(b: Bot, s: GameState): Look {
  const h = s.heroes[b.slot], A = handOf(b).aim; b.input.atk = A === 2 ? 1 : A; b.input.aim = h.dir; b.input.dist = 0;   // until there is somebody to shoot at the weapon rests
  let close = 0, n8 = 0, lead: Enemy | null = null, lv = 1e9, nearest = 1e9, nx = 0, nz = 0; for (const e of s.enemies) {
    if (e.flags & (EF.BURROWED | EF.HIDDEN)) continue; const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < 2.4 + ENEMIES[e.type].radius && e.alt < 1.8) close++; if (d < 9) n8++; if (d < nearest) { nearest = d; nx = e.x; nz = e.z; }
    const p = e.alt > 0.5 ? null : b.paths[e.path]; const rem = p ? p.length - e.s : Math.hypot(e.x - b.def.lamp.x, e.z - b.def.lamp.z) * 1.15; const v = rem + d * 0.45 - (ENEMIES[e.type].boss ? 6 : 0); if (v < lv) { lv = v; lead = e; }
  }
  return { close, n8, lead, lv, nearest, nx, nz };
}
/** In a wave with nothing to build: where to go now. */
export function stand(b: Bot, s: GameState, L: Look, chewed: boolean, out: Command[]): Spot | null {
  const h = s.heroes[b.slot], K = b.skill, r = b.r, { lead, lv, nearest } = L, blade = HEROES[h.hero].melee; let goal: Spot | null = lead ? place(b, s, h, L) : null;
  if (lead && blade && goal) { const d = Math.hypot(lead.x - h.x, lead.z - h.z); if (d > 5 && d < 10 && h.dashCd <= 0 && r.chance(K.dodge * 0.15)) out.push({ t: 'dash' }); }
  // behind a door nothing is hit from the front: a blade always goes round, an archer only if she is a good one
  const foe = s.enemies.find((e) => e.id === mem(b).last) ?? lead; if (foe && foe.flags & EF.GUARD && (blade || good(K))) { const dx = h.x - foe.x, dz = h.z - foe.z, fx = Math.sin(foe.dir), fz = Math.cos(foe.dir), d = Math.hypot(dx, dz); if (d < h.range + 4 && dx * fx + dz * fz > 0.5 * d) { const side = dx * fz - dz * fx < 0 ? -1 : 1; goal = { x: foe.x + fz * side * 3.5 - fx * 1.5, z: foe.z - fx * side * 3.5 - fz * 1.5 }; } }
  // a thief with a full bag, a tower that has been stung
  if (good(K)) { let bd = 20; for (const e of s.enemies) if (e.flags & EF.LOADED && !(e.flags & EF.INSIDE)) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < bd) { bd = d; if (d > h.range * 0.85) goal = { x: e.x, z: e.z }; b.input.focus = e.id; } } }
  if (nearest > 5 || good(K)) for (const t of s.towers) if (t.jam && t.disabledT > 2.5 && t.invested > 90) { const d = Math.hypot(t.x - h.x, t.z - h.z); if (d < (good(K) ? 14 : 6) && d > 2.6 && lv > 12) goal = { x: t.x, z: t.z }; else if (d <= 2.6 && lv > 9) goal = { x: h.x, z: h.z }; }
  // who is hidden is not seen, but somebody must be there: close by, they cannot hide
  if (good(K)) { let n = 0, bd = 1e9, c: Enemy | null = null; for (const e of s.enemies) if (e.flags & EF.HIDDEN) { const p = b.paths[e.path]; if (!p || e.s < p.length / 2 - 16) continue; n++; const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < bd) { bd = d; c = e; } } if (c && n >= 2 && lv > 9) goal = bd > 4 ? { x: c.x, z: c.z } : goal; }
  if (nearest > 6 && !chewed) { let bd = 14 * 14, c: { x: number; z: number } | null = null; for (const p of s.pickups) if (p.to < 0 && (p.kind !== 'oil' || s.lampHp < s.lampMaxHp)) { const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2; if (d < bd) { bd = d; c = p; } } if (c && (lv > 18 || bd < 25)) goal = { x: c.x, z: c.z }; }
  if (K.mech) goal = lever(b, s, lv, out) ?? goal; if (h.petS === 5 && h.again) goal = riding(b, h) ?? goal;
  return goal;
}
/** Where this Warden fights best (heroes.md 6). Nobody steps back who does not know how to. */
function place(b: Bot, s: GameState, h: Hero, L: Look): Spot | null {
  const e = L.lead!, W = HEROES[h.hero], smart = good(b.skill), d = Math.hypot(e.x - h.x, e.z - h.z), to = { x: e.x, z: e.z }, p = e.alt > 0.5 ? null : b.paths[e.path]; if (W.melee) return d > h.range * (W.tip ? 0.87 : 0.55) ? to : null;
  const at = (k: number): Spot | null => { const q = p!.at(Math.max(p!.gate + 1, Math.min(p!.length - 1, k))); return (q.x - h.x) ** 2 + (q.z - h.z) ** 2 > 2 ? { x: q.x, z: q.z } : null; };
  if (smart && p) { if (h.hero === 'ravn') return at(e.s - 4); if (h.hero === 'tora') return at(e.s + h.range * 0.6); if (h.hero === 'naal') return at(Math.max((p.length * 2) / 3, e.s + h.range * 0.5)); }
  if (h.hero === 'embla') { let c: Spot | null = null, bd = 400; s.plots.forEach((q, i) => { const o = b.def.plots[i], v = (o.x - h.x) ** 2 + (o.z - h.z) ** 2; if (q.want && q.cost > q.poured && v < bd) { bd = v; c = o; } }); if (c) return bd > 4 ? c : null; }
  const want = h.range * 0.8, back = h.hero === 'linnea' ? 0.7 : 0.5; if (d > h.range * 0.9) return to; if (!smart || L.nearest >= want * back) return null; const l = Math.hypot(h.x - L.nx, h.z - L.nz) || 1; return { x: h.x + ((h.x - L.nx) / l) * 4, z: h.z + ((h.z - L.nz) / l) * 4 };
}
/** On the dragon's back: out along the road, and home again at half time. */
function riding(b: Bot, h: Hero): Spot | null { let p = b.paths[0], n = p?.nearest(h.x, h.z); for (const q of b.paths) { const m = q.nearest(h.x, h.z); if (m.d < n.d) { p = q; n = m; } } if (!p) return null; const all = abilityOf('embla', 'r').n.dur?.[Math.max(0, h.rR - 1)] ?? 8, q = p.at(Math.max(p.gate + 1, Math.min(p.length - 2, n.s + (h.againT > all / 2 ? -9 : 9)))); return { x: q.x, z: q.z }; }

/** Whom the weapon is pointed at, and how well. */
function weapon(b: Bot, s: GameState, L: Look): void {
  const h = s.heroes[b.slot], H = handOf(b), I = b.input, M = mem(b); if (!H.aim) return; const toward = (e: Enemy): void => { const dx = e.x - h.x, dz = e.z - h.z; I.aim = Math.atan2(dx, dz) + b.r.gauss() * H.err; I.dist = Math.sqrt(dx * dx + dz * dz); };
  if (H.aim === 3) { if (L.lead) toward(L.lead); return; }
  const lamp = b.def.lamp, hit = HEROES[h.hero].dmg * (1 + 0.055 * (Math.min(s.wave, 40) - 1)) * 2; let t: Enemy | null = null, bv = -1e9;
  for (const e of s.enemies) {
    if (!seen(e)) continue; const d = Math.hypot(e.x - h.x, e.z - h.z), E = ENEMIES[e.type]; if (d - E.radius * e.scale > h.range || e.type === 'sapper' && !ripe(b, s, e)) continue;
    const v = 1 + (e.flags & EF.LOADED ? 3 : 0) + (e.type === 'mold' ? 1.5 : 0) + (e.flags & EF.ELITE ? 1 : 0) + (E.alt > 0 && (e.x - lamp.x) ** 2 + (e.z - lamp.z) ** 2 < 400 ? 1 : 0) + (e.hp + e.shield <= hit ? 0.5 : 0) + (e.type === 'balloon' && e.act !== 'summon' && e.speed < E.speed * 1.2 ? 0.3 : 0) - 0.03 * d + (e.id === M.last ? 0.6 : 0);
    if (v > bv) { bv = v; t = e; }
  }
  M.last = t?.id ?? 0; I.focus = M.last; if (t) { toward(t); I.atk = 2; }
}
/** A keg of powder is best shot where its own people stand round it, or not a step further. */
function ripe(b: Bot, s: GameState, e: Enemy): boolean { let n = 0; for (const o of s.enemies) if (o !== e && seen(o) && (o.x - e.x) ** 2 + (o.z - e.z) ** 2 < 4.84 && ++n >= 2) return true; if (Math.hypot(e.x - b.def.lamp.x, e.z - b.def.lamp.z) < 6) return true; return s.towers.some((t) => t.type === 'pins' && (t.x - e.x) ** 2 + (t.z - e.z) ** 2 < 36); }

/** So much must be caught before it is spent; the longer it has lain ready, the less. */
const NEED: Record<AbilitySlot, number> = { a: 2.5, b: 3, c: 3.5, r: 7 };
/** Every slot alike: the place autoAim finds, if it is worth it there, and a little beside it. Where the Warden's file has a condition of its own, that one says when. */
function casts(b: Bot, s: GameState, out: Command[]): void {
  const h = s.heroes[b.slot], K = b.skill, H = handOf(b), M = mem(b), def = b.def; if (!(K.cast > 0)) return; let boss = false, diving = false, down = false;
  for (const e of s.enemies) { if (!seen(e) || (e.x - h.x) ** 2 + (e.z - h.z) ** 2 > 144) continue; if (ENEMIES[e.type].boss) boss = true; if (e.type === 'wyvern' || e.type === 'dragon') { if (e.flags & EF.LOW) down = true; else if (e.act === 'windup' || e.act === 'dive') diving = true; } }
  if (!diving) M.dive = -1; else if (M.dive < 0) M.dive = s.time; const wait = good(K) && diving && !down && s.time - M.dive < 2;   // it will be within reach in a moment
  let G: ReturnType<typeof groundOf> | null = null; const foes = new Map<number, AimFoe[]>();
  for (let i = 0; i < SLOTS.length; i++) {
    const slot = SLOTS[i], rank = h[`${slot}R`]; if (rank <= 0) continue; const once = h.again === 1 + i, ready = slot === 'r' ? h.rCharge >= 1 : h[`${slot}Cd`] <= 0 || h[`${slot}N`] > 0; if (!ready) M.since[i] = -1; else if (M.since[i] < 0) M.since[i] = s.time; if (!once && (!ready || wait)) continue;
    const ab = abilityOf(h.hero, slot), form = h[`${slot}F`] as Form, S = shapeOf(ab.id, form, rank); G ??= groundOf(def, s.towers); let F = foes.get(S.delay); if (!F) foes.set(S.delay, (F = foesOf(s, def, S.delay))); const at = autoAim(F, towersOf(s), G, h, slot);
    if (once) { if (ab.id === 'ride') continue; const l = again(G, h, slot, form, rank, at); let v = 0; for (const f of F) if (!f.hidden && hits(l, S, f.x, f.z, f.r, f.air, f.low, f.id, f.path)) v += f.worth; if (h.againT < 0.4 || v >= 3) out.push({ t: 'cast', slot, x: at.x, z: at.z }); continue; }
    const own = HERO_SIM[h.hero].bot?.[slot], lain = s.time - M.since[i], need = NEED[slot] * (boss ? 0.6 : 1) * (down && good(K) ? 0.35 : 1) * Math.max(0.35, 1 - lain / (1.5 * ab.cd[rank - 1]));
    if (!(own ? own(s, h, at, def) : at.value >= need || ab.id === 'patchwork' && s.lampHp < s.lampMaxHp * 0.7) || !b.r.chance(K.cast)) continue;
    const p = { x: at.x + b.r.gauss() * H.spot, z: at.z + b.r.gauss() * H.spot }; if (S.shape === 'path') { const k = at.id ? settle(S, standOf(S, h), p, F, [], friendsOf(s, h.id)) : null, l = landing(G, h, slot, form, rank, p, k); out.push({ t: 'cast', slot, x: l.x, z: l.z, ...(k ? { id: k.id } : {}) }); } else out.push({ t: 'cast', slot, x: p.x, z: p.z, ...(at.id && (S.shape === 'unit' || S.shape === 'tower') ? { id: at.id } : {}) });
  }
}
/** Points the weapon, gets out of the way, and uses what is ready when it is worth it. Returns where it wants to go instead, if it does. */
export function act(b: Bot, s: GameState, L: Look, goal: Spot | null, out: Command[]): Spot | null {
  const h = s.heroes[b.slot], K = b.skill, r = b.r, { close, nx, nz } = L, blade = HEROES[h.hero].melee; weapon(b, s, L);
  if (!blade && close >= (good(K) ? 1 : 3) && h.dashCd <= 0 && r.chance(K.dodge * 0.1)) { const l = Math.hypot(h.x - nx, h.z - nz) || 1; b.mind = { x: h.x + ((h.x - nx) / l) * 5, z: h.z + ((h.z - nz) / l) * 5 }; goal = b.mind; b.input = { ...b.input, mx: (h.x - nx) / l, mz: (h.z - nz) / l, pour: false }; out.push({ t: 'dash' }); }
  casts(b, s, out); return goal;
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
