/** What binds landing.ts and aim.ts to Guard the Hearth: its ground, and its monsters, towers and friends as an eye sees them. The host, the guest, the preview and the bot ask the same functions. */
import { ENEMIES } from '@/content/enemies';
import type { LevelDef } from '@/levels/types';
import type { AimFoe, AimFriend, AimTower } from './aim';
import { order } from './elements';
import { chosen, copyAt, hits, type Aim, type Ground, type Landing, type Spread } from './landing';
import { canStop, inBounds, slide, standNear, type SoftTower } from './move';
import { gateS, Path } from './path';
import { EF, type Enemy, type GameState } from './types';
import { Q, type Mob, type World } from './world';

interface Roads { road: Path[]; air: Path[] }
const roads = new WeakMap<LevelDef, Roads>();
/** The roads of an island as curves, made once. */
function roadsOf(def: LevelDef): Roads { let r = roads.get(def); if (!r) { const make = (l: LevelDef['paths'], air: boolean): Path[] => l.map((p, i) => new Path(p.pts, p.width, i, air, gateS(p), p.gate?.w)); roads.set(def, (r = { road: make(def.paths, false), air: make(def.airPaths.length ? def.airPaths : def.paths, true) })); } return r; }

/** Towers are soft: they ease a Warden out of them, so they close nothing. */
export function groundOf(def: LevelDef, _towers: readonly SoftTower[]): Ground {
  return {
    inside: (x, z) => inBounds(def, x, z), stand: (x, z) => canStop(def, x, z), slide: (o, dx, dz) => { slide(def, o, dx, dz); }, near: (x, z, r) => standNear(def, x, z, r),
    along: (i, s) => { const q = roadsOf(def).road[i], a = q.at(Math.min(q.length, Math.max(q.gate + 1, s))); return { x: a.x, z: a.z, tx: a.tx, tz: a.tz }; },
    road: (x, z) => { const R = roadsOf(def).road; let b = -1, bd = 1e9, bs = 0; R.forEach((q, i) => { const n = q.nearest(x, z); if (n.d < bd) { bd = n.d; b = i; bs = n.s; } }); if (b < 0) return null; const q = R[b].at(bs); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz, path: b, s: bs, d: bd }; },
  };
}
const HELD = EF.STUNNED | EF.FROZEN | EF.ASLEEP;
/** Where it will be in so many seconds: along its road or its line in the air, at the pace it has now. Whoever is held or has been thrown up into the air stays where it is. */
export function ahead(e: Enemy, sec: number, def: LevelDef): Aim {
  const air = ENEMIES[e.type].alt > 0; if (!(sec > 0) || e.flags & HELD || e.held || e.speed < 0.01 || !air && e.flags & EF.LOW) return { x: e.x, z: e.z }; const q = roadsOf(def)[air ? 'air' : 'road'][e.path]; if (!q) return { x: e.x, z: e.z };
  const now = q.at(e.s, e.lane), ox = e.x - now.x, oz = e.z - now.z; if (ox * ox + oz * oz > 2.25) return { x: e.x + (e.x - e.px) * 30 * sec, z: e.z + (e.z - e.pz) * 30 * sec };   // off its road: straight on
  const to = q.at(Math.min(q.length, e.s + (e.flags & EF.CONFUSED ? -1 : 1) * e.speed * sec), e.lane); return { x: to.x + ox, z: to.z + oz };
}
/** What one is worth to an aimed ability. */
const worthOf = (e: Enemy): number => (ENEMIES[e.type].boss ? 5 : e.flags & EF.LOADED ? 3 : e.flags & EF.ELITE ? 2 : e.type === 'mold' ? 1.5 : 1);
/** Everybody who can be touched, each where `ahead` puts it. Hidden ones are in it and carry the flag. */
export function foesOf(s: GameState, def: LevelDef, sec: number): AimFoe[] {
  const out: AimFoe[] = [], R = roadsOf(def); for (const e of s.enemies) {
    if (e.hp <= 0 || e.flags & (EF.INSIDE | EF.FRESH | EF.BURROWED)) continue; const d = ENEMIES[e.type], a = ahead(e, sec, def), air = d.alt > 0, q = R[air ? 'air' : 'road'][e.path];
    out.push({ id: e.id, x: a.x, z: a.z, y: def.height(a.x, a.z) + e.alt + d.height * e.scale * 0.5, r: d.radius * e.scale, air: e.alt > 1.25, low: !!(e.flags & EF.LOW), hidden: !!(e.flags & EF.HIDDEN), hunted: !!(e.flags & EF.HUNTED), guard: e.flags & EF.GUARD ? e.dir : NaN, path: e.path, left: Math.max(0, (q?.length ?? 0) - e.s), hp: e.hp + e.shield, worth: worthOf(e) });
  } return out;
}
export const towersOf = (s: GameState): AimTower[] => s.towers.map((t) => ({ id: t.id, x: t.x, z: t.z, jammed: t.jam !== '', dmg: t.damage }));
export const friendsOf = (s: GameState, slot: number): AimFriend[] => s.heroes.filter((h) => h.id !== slot && h.state === 'alive').map((h) => ({ slot: h.id, x: h.x, z: h.z }));
const c: Landing = { shape: 'self', x0: 0, z0: 0, x: 0, z: 0, dir: 0, len: 0, r: 0, ang: 0, end: 0, over: 0, pd: 0, pl: 0, path: -1, id: 0, n: 1, row: [] };
/** Long bodies count link by link. */
function inside(w: World, l: Landing, S: Spread, m: Mob): boolean {
  const e = m.e, up = w.isAir(m), low = !!(e.flags & EF.LOW); if (hits(l, S, e.x, e.z, m.r, up, low, e.id, e.path)) return true; if (m.segs) for (let i = 0; i < m.segN * 2; i += 2) if (hits(l, S, m.segs[i], m.segs[i + 1], m.r, up, low, e.id, e.path)) return true; return false;
}
/** Who is inside, and which of them are taken. Ability files call this and never reckon a distance themselves. */
export function within(w: World, l: Landing, S: Spread): Mob[] {
  const got: Mob[] = []; if (l.shape === 'tower') return got;
  if (l.shape === 'road' || l.shape === 'global') { for (const m of w.mobs) if (!m.dead && !w.safe(m) && m.burrow <= 0 && inside(w, l, S, m)) got.push(m); }
  else for (let i = 0; i < l.n; i++) {
    const q = copyAt(l, S, i, c), long = q.shape === 'line' || q.shape === 'path' || q.shape === 'cross', x = long ? (q.x0 + q.x) / 2 : q.shape === 'cone' ? q.x0 : q.x, z = long ? (q.z0 + q.z) / 2 : q.shape === 'cone' ? q.z0 : q.z, r = q.shape === 'cone' ? q.len : Math.max(q.r, q.end) + (long ? q.len / 2 : 0.01);
    for (const m of w.query(x, z, r, Q.cast)) if ((i === 0 || !got.includes(m)) && inside(w, q, S, m)) got.push(m);
  }
  return order(w, chosen(l, S, got, (m) => ({ id: m.e.id, x: m.e.x, z: m.e.z, worth: worthOf(m.e) })), w.deal.el, -1);
}
