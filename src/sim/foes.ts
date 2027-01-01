/** What binds landing.ts and aim.ts to Guard the Hearth: its ground, and its monsters, towers and friends as an eye sees them. The host, the guest, the preview and the bot ask the same functions. */
import { ENEMIES } from '@/content/enemies';
import type { ShapeSpec } from '@/content/shapes';
import type { LevelDef } from '@/levels/types';
import type { AimFoe, AimFriend, AimTower } from './aim';
import { order } from './elements';
import { chosen, hits, type Aim, type Ground, type Landing } from './landing';
import { canStand, inBounds, pushOut, slide, type SoftTower } from './move';
import { gateS, Path } from './path';
import { EF, type Enemy, type GameState } from './types';
import { Q, type Mob, type World } from './world';

interface Roads { road: Path[]; air: Path[] }
const roads = new WeakMap<LevelDef, Roads>();
/** The roads of an island as curves, made once. */
function roadsOf(def: LevelDef): Roads { let r = roads.get(def); if (!r) { const make = (l: LevelDef['paths'], air: boolean): Path[] => l.map((p, i) => new Path(p.pts, p.width, i, air, gateS(p), p.gate?.w)); roads.set(def, (r = { road: make(def.paths, false), air: make(def.airPaths.length ? def.airPaths : def.paths, true) })); } return r; }

const p = { x: 0, z: 0 };
/** Towers are soft: they ease a Warden out of them, so they close nothing. */
export function groundOf(def: LevelDef, _towers: readonly SoftTower[]): Ground {
  const free = (x: number, z: number): boolean => { p.x = x; p.z = z; return canStand(def, x, z) && pushOut(def.colliders, p, 0.5) < 0.05; };
  return {
    inside: (x, z) => inBounds(def, x, z), stand: free, slide: (o, dx, dz) => { slide(def, o, dx, dz); },
    near: (x, z, r) => { if (free(x, z)) return { x, z }; for (let d = 0.25; d <= r + 1e-6; d += 0.25) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, nx = x + Math.sin(a) * d, nz = z + Math.cos(a) * d; if (free(nx, nz)) return { x: nx, z: nz }; } return null; },
    road: (x, z) => { const R = roadsOf(def).road; let b = -1, bd = 1e9, bs = 0; R.forEach((q, i) => { const n = q.nearest(x, z); if (n.d < bd) { bd = n.d; b = i; bs = n.s; } }); if (b < 0) return null; const q = R[b].at(bs); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz, path: b, s: bs, d: bd }; },
  };
}
const HELD = EF.STUNNED | EF.FROZEN | EF.ASLEEP;
/** Where it will be in so many seconds: along its road or its line in the air, at the pace it has now. Whoever is held stays where it is. */
export function ahead(e: Enemy, sec: number, def: LevelDef): Aim {
  if (!(sec > 0) || e.flags & HELD || e.held || e.speed < 0.01) return { x: e.x, z: e.z }; const air = ENEMIES[e.type].alt > 0, q = roadsOf(def)[air ? 'air' : 'road'][e.path]; if (!q) return { x: e.x, z: e.z };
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
/** Who is inside, and which of them are taken. Ability files call this and never reckon a distance themselves. */
export function within(w: World, l: Landing, S: ShapeSpec): Mob[] {
  const list = w.query(l.x, l.z, l.r, Q.cast).filter((m) => hits(l, S, m.e.x, m.e.z, m.r, w.isAir(m), !!(m.e.flags & EF.LOW), m.e.id, m.e.path));
  return order(w, chosen(l, S, list, (m) => ({ id: m.e.id, x: m.e.x, z: m.e.z, worth: worthOf(m.e) })), w.deal.el, -1);
}
