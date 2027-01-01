/** The ten great abilities. The world charges them with light and counts `ultT` down; what they do stands here. Measured in beetles, like the relics, so that they stay great all night. */
import type { HeroId } from '../../types';
import { TRAIT } from '../../content/figures';
import type { FoeX, HeroX, SwarmWorld } from '../api';
import { TAU, blast, blow, boom, fire, force, slowTo, standing, thick, toward } from './common';
import { decoy } from './wardens';

type P = { x: number; z: number };
/** `where`: for those that have a place or a direction, and not only the figure itself. It is given the point of the hand, null = nobody has pointed; what comes of it is given to `start`, and told to everybody. */
export interface Ult { where?(w: SwarmWorld, me: HeroX, at: P | null): P; start(w: SwarmWorld, me: HeroX, at: P): void; tick?(w: SwarmWorld, me: HeroX, dt: number): void }
const S = (me: HeroX, knock = 0): { crit: number; critMul: number; knock: number } => ({ crit: me.h.stats.crit, critMul: me.h.stats.critMul, knock });
/** how far Saga's shards whirl */ export const SHARDS = 4;

export const ULTS: Record<HeroId, Ult> = {
  // three rows of stags of light straight through the picture, toward the hand, else toward where it is fullest
  linnea: { where: (w, me, at) => place(w, me, at, 14, 4), start(w, me, p) {
    const h = me.h, dir = toward(h.x, h.z, p.x, p.z), s = Math.sin(dir), c = Math.cos(dir), q = { ...blow(me, 'ult', S(me, 3)), way: true }; h.ultT = 2.6;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const side = (i - 2) * 3.1 + (row % 2 ? 1.5 : 0), back = 15 + row * 7 + Math.abs(i - 2) * 1.2, hit: number[] = [], x0 = h.x - s * back + c * side, z0 = h.z - c * back - s * side;
      const stag = w.helper('stag', me.slot, x0, z0, (back + 24) / 19, (g, dt) => { g.x += s * 19 * dt; g.z += c * 19 * dt; g.dir = dir; g.moving = 1; q.from = { x: g.x - s, z: g.z - c }; for (const m of w.query(g.x, g.z, 1.7)) { if (hit.includes(m.f.id)) continue; hit.push(m.f.id); if (!w.hurt(m, force(w, me, m.boss ? 5 : 7), q)) w.ail(m, 'stun', 1); } w.smash(g.x, g.z, 1.5, me.slot); }); stag.dir = stag.pdir = dir;
    }
  } },
  // a whirl of steel and gold; the world keeps her from harm meanwhile
  saga: { start(_w, me) { me.h.ultT = 4.5; me.mem.shards = 0; },
    tick(w, me, dt) {
      const h = me.h, M = me.mem; if (h.ultT <= 0) { blast(w, h.x, h.z, SHARDS * 1.35, force(w, me, 5), blow(me, 'ult', S(me, 2.5)), true, (m) => w.ail(m, 'stun', 1)); w.heal(me.slot, h.maxHp * 0.1); return; }
      if ((M.shards -= dt) > 0) return; M.shards = 0.2; const q = blow(me, 'ult', S(me, 0.15), h); w.smash(h.x, h.z, SHARDS, me.slot); for (const m of w.query(h.x, h.z, SHARDS)) w.hurt(m, force(w, me, 0.86), q);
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
  // one hammer out of the sky, where she points: under it everybody, and far around it whatever flies
  tora: { where: (w, me, at) => place(w, me, at, 14, HAMMER.r), start(w, me, p) {
    const h = me.h, K = Math.sqrt(h.stats.area); h.ultT = HAMMER.fall + 0.4;
    w.after(HAMMER.fall, () => {
      blast(w, p.x, p.z, HAMMER.r * K, force(w, me, HAMMER.in), blow(me, 'ult', S(me, 2)), true, (m) => w.ail(m, 'stun', HAMMER.stun)); const R = HAMMER.wide * K, q = blow(me, 'ult', S(me, 1), p); boom(w, me.slot, 'ult', p.x, p.z, R, false);
      for (const m of w.query(p.x, p.z, R)) { if ((m.f.x - p.x) ** 2 + (m.f.z - p.z) ** 2 > (HAMMER.r * K + m.r) ** 2 && w.hurt(m, force(w, me, HAMMER.out), q)) continue; if (m.flying) w.bring(m, HAMMER.down); }
    });
  } },
  // Glo is large, and she sits on him: nothing reaches her, and he does not stop breathing
  embla: { start(w, me) { me.h.ultT = RIDE.dur; me.mem.ride = 0; boom(w, me.slot, 'ult', me.h.x, me.h.z, 3); },
    tick(w, me, dt) {
      const h = me.h, M = me.mem, K = Math.sqrt(h.stats.area), B = PET; if (h.ultT <= 0) { me.safe = Math.max(me.safe, w.state.time + 0.6); blast(w, h.x, h.z, RIDE.land * K, force(w, me, 3) * B, blow(me, 'ult', S(me, 3)), true); return; }
      if ((M.ride -= dt) > 0) return; M.ride = RIDE.beat; const p = me.point === null ? w.nearest(h.x, h.z, RIDE.r * K) : null, dir = me.point ?? (p ? toward(h.x, h.z, p.f.x, p.f.z) : h.dir), dps = force(w, me, 0.4) * B, dmg = force(w, me, RIDE.each) * B, q = { ...blow(me, 'ult', S(me, 0.2), h), way: true }; h.aim = dir; const o = h.weapons.find((e) => e.id === 'glo'); if (o) fire(w, me, o, dir, RIDE.r * K, RIDE.half * 2, 3);
      for (const m of w.arc(h.x, h.z, dir, RIDE.r * K, RIDE.half * 2)) if (!w.hurt(m, dmg, q)) w.ail(m, 'burn', 3, dps, me.slot); w.smash(h.x + Math.sin(dir) * 2.5, h.z + Math.cos(dir) * 2.5, 2.4, me.slot);
    } },
  // everything stands still, it snows, and then the ice breaks
  ylva: { where: (w, me, at) => place(w, me, at, 12, WINTER.r), start(w, me, p) {
    const h = me.h, r = WINTER.r * Math.sqrt(h.stats.area), dur = WINTER.dur * h.stats.lasting, q = blow(me, 'ult', S(me)); h.ultT = 1;
    for (const m of w.query(p.x, p.z, r)) { if (m.boss) slowTo(w, m, 0.5, dur); else w.ail(m, 'freeze', WINTER.freeze); }
    w.area({ kind: 'winter', owner: me.slot, src: 'ult', x: p.x, z: p.z, r, dur, dmg: force(w, me, WINTER.each), beat: 0.5, crit: q.crit, critMul: q.critMul, evolved: true, onBeat: (m) => { if (m.boss) slowTo(w, m, 0.5, 0.6); else w.ail(m, 'slow', 0.8, 0.6); }, onEnd: () => { blast(w, p.x, p.z, r, force(w, me, WINTER.end), blow(me, 'ult', S(me, 1)), true); } });
  } },
  // three more of him, round about him wherever he goes; they fall for whichever is nearest
  ravn: { start(w, me) {
    const h = me.h, dur = FOUR.dur * h.stats.lasting; h.ultT = dur;
    for (let i = 0; i < 3; i++) { const a = TAU * (i + 0.5) / 3; decoy(w, me, h.x + Math.sin(a) * FOUR.r, h.z + Math.cos(a) * FOUR.r, dur, FOUR.k, true, (c, dt) => { const A = a + w.state.time * 0.5, p = w.free(h.x + Math.sin(A) * FOUR.r, h.z + Math.cos(A) * FOUR.r, 0.35), k = Math.min(1, dt * 10); c.x += (p.x - c.x) * k; c.z += (p.z - c.z) * k; c.moving = h.moving; if (w.state.time - c.shotT > 0.3) c.dir = h.dir; if (!standing(me)) c.ttl = 0; }); }
  } },
};
const HAMMER = { fall: 0.6, r: 4.2, in: 12, stun: 1.6, wide: 11, out: 3, down: 3 }, RIDE = { dur: 4.5, beat: 0.25, r: 5.5, half: 0.6, each: 0.9, land: 5 }, WINTER = { r: 7, freeze: 2.4, dur: 5, each: 0.7, end: 6 }, FOUR = { dur: 7, r: 2.2, k: 0.7 };
/** everything that fights for Embla is a fifth stronger, and that is mostly Glo */ const PET = TRAIT.embla.helpers;
/** the point of the hand, no further than `reach`; nobody pointed: where it is fullest, else before its feet */
function place(w: SwarmWorld, me: HeroX, at: P | null, reach: number, r: number): P { const h = me.h, p = at ?? thick(w, h.x, h.z, reach, r, 1)[0] ?? { x: h.x + Math.sin(h.aim) * 4, z: h.z + Math.cos(h.aim) * 4 }, dx = p.x - h.x, dz = p.z - h.z, k = Math.min(1, reach / (Math.hypot(dx, dz) || 1)); return { x: h.x + dx * k, z: h.z + dz * k }; }
