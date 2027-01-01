/** The six great abilities. The world charges them with light and counts `ultT` down; what they do stands here. Measured in beetles, like the relics, so that they stay great all night. */
import type { HeroId } from '../../types';
import type { FoeX, HeroX, SwarmWorld } from '../api';
import { TAU, beetle, blast, blow, boom, thick } from './common';
import { perHero } from '@/content/standins';

export interface Ult { start(w: SwarmWorld, me: HeroX): void; tick?(w: SwarmWorld, me: HeroX, dt: number): void }
const force = (w: SwarmWorld, me: HeroX, beetles: number): number => beetle(w) * beetles * (0.5 + 0.5 * me.h.stats.might);
const S = (me: HeroX, knock = 0): { crit: number; critMul: number; knock: number } => ({ crit: me.h.stats.crit, critMul: me.h.stats.critMul, knock });
/** how far Saga's shards whirl */ export const SHARDS = 4;

export const ULTS: Record<HeroId, Ult> = perHero({
  // three rows of carved stags straight through the picture, toward where it is fullest
  linnea: { start(w, me) {
    const h = me.h, p = thick(w, h.x, h.z, 14, 4, 1)[0], dir = p ? Math.atan2(p.x - h.x, p.z - h.z) : h.dir, s = Math.sin(dir), c = Math.cos(dir), q = blow(me, 'ult', S(me, 3)); h.ultT = 2.6;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const side = (i - 2) * 3.1 + (row % 2 ? 1.5 : 0), back = 15 + row * 7 + Math.abs(i - 2) * 1.2, hit: number[] = [], x0 = h.x - s * back + c * side, z0 = h.z - c * back - s * side;
      const stag = w.helper('stag', me.slot, x0, z0, (back + 24) / 19, (g, dt) => { g.x += s * 19 * dt; g.z += c * 19 * dt; g.dir = dir; g.moving = 1; q.from = { x: g.x - s, z: g.z - c }; for (const m of w.query(g.x, g.z, 1.7)) { if (hit.includes(m.f.id)) continue; hit.push(m.f.id); if (!w.hurt(m, force(w, me, m.boss ? 5 : 7), q)) w.ail(m, 'stun', 1); } w.smash(g.x, g.z, 1.5, me.slot); }); stag.dir = stag.pdir = dir;
    }
  } },
  // whirling porcelain; the world keeps her from harm meanwhile
  saga: { start(_w, me) { me.h.ultT = 6; me.mem.shards = 0; },
    tick(w, me, dt) {
      const h = me.h, M = me.mem; if (h.ultT <= 0) { blast(w, h.x, h.z, SHARDS * 1.35, force(w, me, 5), blow(me, 'ult', S(me, 2.5)), true, (m) => w.ail(m, 'stun', 1)); w.heal(me.slot, h.maxHp * 0.1); return; }
      if ((M.shards -= dt) > 0) return; M.shards = 0.2; const q = blow(me, 'ult', S(me, 0.15), h); w.smash(h.x, h.z, SHARDS, me.slot); for (const m of w.query(h.x, h.z, SHARDS)) w.hurt(m, force(w, me, 0.75), q);
    } },
  // fourteen signs, one after another, where they stand thickest
  rune: { start(_w, me) { me.h.ultT = 4.2; me.mem.sign = 0; },
    tick(w, me, dt) {
      const M = me.mem, h = me.h; if ((M.sign -= dt) > 0) return; M.sign = 0.3; const r = 2.9 * h.stats.area, p = thick(w, h.x, h.z, 15, r, 1)[0], x = p ? p.x : h.x + w.rng.range(-8, 8), z = p ? p.z : h.z + w.rng.range(-6, 6);
      blast(w, x, z, r, force(w, me, 4.5), blow(me, 'ult', S(me, 0.8), undefined, true), false, (m) => w.ail(m, 'ink', 6));
    } },
  // a ring of fire that stays: nobody crosses it unharmed, neither in nor out
  flint: { start(w, me) {
    const h = me.h, R = 5 * Math.sqrt(h.stats.area), n = 12, dur = 9 * h.stats.lasting, dps = force(w, me, 0.9); h.ultT = 1; blast(w, h.x, h.z, R + 1.5, force(w, me, 3.5), blow(me, 'ult', S(me, 2.5)), false, (m) => w.ail(m, 'burn', 4, dps, me.slot));
    for (let i = 0; i < n; i++) { const a = i / n * TAU; w.area({ kind: 'fire', owner: me.slot, src: 'ult', x: h.x + Math.sin(a) * R, z: h.z + Math.cos(a) * R, r: 1.55, dur, dmg: force(w, me, 0.7), beat: 0.4, evolved: true, onBeat: (m) => { w.ail(m, 'burn', 3, dps, me.slot); w.ail(m, 'slow', 0.5, 0.6); } }); }
  } },
  // mends and shields everybody, and sews the nearest pests to the ground
  naal: { start(w, me) {
    me.h.ultT = 1; for (const o of w.heroes) if (o.h.state === 'alive') { w.heal(o.slot, o.h.maxHp * 0.4); w.buff(o.slot, 'shield', 12, 30 + o.h.maxHp * 0.25); w.buff(o.slot, 'haste', 8, 0.4); boom(w, me.slot, 'ult', o.h.x, o.h.z, 5); for (const m of w.query(o.h.x, o.h.z, 5.5)) if (!w.hurt(m, force(w, me, 2.5), blow(me, 'ult', S(me, 1), o.h))) w.ail(m, 'stun', 2); }
  } },
  // four guards at the corners: they strike, and what comes near is shown the way out
  tinn: { start(w, me) {
    const h = me.h, dur = 10 * h.stats.lasting; h.ultT = Math.min(10, dur); boom(w, me.slot, 'ult', h.x, h.z, 4.5); for (const m of w.query(h.x, h.z, 4.5)) w.hurt(m, force(w, me, 2), blow(me, 'ult', S(me, 4), h));
    for (let i = 0; i < 4; i++) { let cd = 0.1 + i * 0.12; w.helper('guard', me.slot, h.x + Math.sin(i * TAU / 4) * 2, h.z + Math.cos(i * TAU / 4) * 2, dur, (g, dt) => {
      const a = i * TAU / 4 + 0.785, tx = h.x + Math.sin(a) * 2.4, tz = h.z + Math.cos(a) * 2.4, dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz), k = Math.min(d, 8 * dt); if (d > 0.1) { g.x += dx / d * k; g.z += dz / d * k; } g.moving = d > 0.3 ? 1 : 0; if (h.state !== 'alive') { g.ttl = 0; return; } if (g.moving) g.dir = a;
      if ((cd -= dt) > 0) return; const f: FoeX | null = w.nearest(g.x, g.z, 3); if (!f) { cd = 0.15; return; } cd = 0.55; g.dir = Math.atan2(f.f.x - g.x, f.f.z - g.z); g.shotT = w.state.time; const q = blow(me, 'ult', S(me, 2.2), h); for (const m of w.arc(g.x, g.z, g.dir, 3.2, 2.4)) w.hurt(m, force(w, me, 1.8), q);
    }); }
  } },
});
