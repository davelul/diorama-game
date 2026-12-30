/**
 * What happens at the moment a weapon goes off, lands or kills. One clear shape per blow, the rest is garnish and the first thing to go when much is happening.
 * A friend's blow is quieter than your own (kit.loud). Nothing here allocates per frame, and every kind has a budget per frame.
 */
import type * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { pestScale } from '@/view/pests/size';
import { col, rnd } from '@/view/fx/common';
import { D } from '@/view/fx/decals';
import { BLOW, BRASS, C_BEADS, C_BUTTONS, P, PEST, T, groundWave, hit as star, ironSlam, isHard, mortar } from '@/view/fx/recipes';
import { FF, type Foe, type HurtSrc, type SwarmEvent } from '../../types';
import type { MakeSystem, SwarmCtx } from '../types';
import { FK, FO } from './flats';
import { TAU, WHITE, kitOf } from './kit';
import { PK } from './paint';

/** which of the stars of the tower game a blow from this weapon looks like; '' = no star, its own drawing says enough */
const STAR: Partial<Record<HurtSrc, string>> = { longbow: 'arrow', opener: 'melee', quill: 'ink', matches: 'fire', needle: 'needle', musket: 'arrow', mortar: 'blast', globe: 'frost', lens: 'beam', leyden: 'spark', censer: '', toybox: 'arrow', musicbox: 'note', pins: 'needle', iron: 'blast', lantern: 'fire', top: 'mech', scissors: 'melee', marbles: 'mech', planes: 'arrow', cuckoo: 'gold', buttons: 'mech', ult: 'melee', relic: 'blast', burn: '', poison: '', event: 'blast', arena: 'blast' };
const HAIL = col('#fff0c0'), EMBER = col('#ff8a2a'), GOLD = col('#ffd45a'), VIOLET = col('#8a5cff'), LILAC = col('#d8c4ff'), ICE = col('#a8dcff'), SKY = col('#5a96ff');
const SWING = [0.09, 0.09, 0.17];

export const blows: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core } = kit; let stars = 0, sums = 0, falls = 0, bangs = 0, bolts = 0, frost = 0;
  const foeOf = (c: SwarmCtx, id: number): Foe | null => { const l = c.state.foes; for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
  const some = (n: number): number => Math.max(0, Math.round(n * (1 - 0.65 * kit.busy)));

  function hit(e: Extract<SwarmEvent, { e: 'hit' }>, c: SwarmCtx): void {
    if (!kit.near(e.x, e.z, 1)) return; kit.tick(1); if (sums++ < 60 || e.crit) { const f = stars < 12 || e.crit ? foeOf(c, e.id) : null, s = f ? f.scale * pestScale(f.type) : 1, y = core.ground.y(e.x, e.z) + (f?.alt ?? 0), top = y + 0.9 + 0.7 * s; kit.numbers.hit(e.x, top, e.z, e.dmg, e.crit, e.src);
      const st = STAR[e.src]; if (!st || stars >= (kit.busy > 0.6 ? 7 : 12)) return; stars++; const by = e.src === 'longbow' || e.src === 'musket' ? c.state.heroes[c.slot] : undefined; if (by) { const dx = e.x - by.x, dz = e.z - by.z, l = Math.sqrt(dx * dx + dz * dz) || 1; BLOW.x = dx / l; BLOW.y = 0; BLOW.z = dz / l; } else BLOW.x = BLOW.y = BLOW.z = 0; const few = kit.busy > 0.25 || stars > 5, hy = y + 0.45 + 0.35 * s, z = e.z + 0.2, w = f?.type;
      if (e.crit || (st !== 'ink' && st !== 'note' && st !== 'gold')) star(core, st === 'ink' || st === 'note' || st === 'gold' ? 'arrow' : st, e.x, hy, z, e.crit, w ? PEST[w] : undefined, few, isHard(w));
      else if (st === 'ink') { core.sprites.emit(P.star, e.x, hy, z, 0, 0, 0, 0.9, LILAC, VIOLET); if (!few) core.puff(P.drop, 3, e.x, hy, z, 2, 2.4, 0.1, 1.2, VIOLET, LILAC); }
      else core.sprites.emit(P.thud, e.x, hy, z, 0, 0, 0, st === 'gold' ? 1.35 : 0.95, WHITE, GOLD); BLOW.x = BLOW.y = BLOW.z = 0; }
  }
  /** the crowd draws the body, its flight and the puff at the end of it; what it was made of is ours, thrown on from where it was struck */
  function die(e: Extract<SwarmEvent, { e: 'die' }>, c: SwarmCtx): void {
    if (e.flags & FF.BOSS || !kit.near(e.x, e.z, 1)) return; kit.tick(1.5); if (falls++ > (kit.busy > 0.7 ? 3 : 7)) return; const r = PEST[e.type as EnemyId], s = r.size * e.scale, heavy = s > 1.7;
    const { x, z } = e, y = core.ground.y(x, z) + 0.3 * s, t = heavy ? 0.1 : 0.05, k = 1 - 0.6 * kit.busy, a = col(r.chip), b = col(r.chip2);
    if (r.chips) core.toss(T.chip, Math.min(6, r.chips * 0.6 * k), x, y, z, 1.8 + s * 0.6, 3.2 + s * 0.6, a, b, 0.95 + s * 0.2, t); if (r.lints) core.puff(P.lint, Math.min(8, r.lints * 0.4 * k), x, y, z, 2.4, 2.2, 0.2 * s, 0.85 + s * 0.2, col(r.lint), col(r.lint2), t); if (r.scale) core.puff(P.scale, Math.min(8, r.scales * 0.4 * k), x, y, z, 2.4, 2.2, 0.2 * s, 0.9 + s * 0.2, col(r.scale[0]), col(r.scale[1]), t);
    if (e.flags & FF.ELITE) { core.sprites.emit(P.crit, x, y + 0.4, z, 0, 0, 0, 1.8, null, null, t); kit.ring(x, z, 3.4, GOLD, 0.5, WHITE, 1, t); core.toss(T.brass, 5, x, y, z, 3, 6, col(BRASS), undefined, 1.3, t); kit.bump(x, z, 0.22); }
    if (e.flags & (FF.GOLDEN | FF.THIEF)) core.toss(T.coin, 9, x, y, z, 3, 6.5, col(BRASS), col(BRASS), 1.6, t);
    if (e.src === 'globe' || e.flags & FF.FROZEN) core.toss(T.ice, 4 * k, x, y, z, 2.8, 4.4, ICE, WHITE, 1.1, 0.06);
  }

  function fire(e: Extract<SwarmEvent, { e: 'fire' }>): void {
    if (!kit.near(e.x, e.z, Math.min(10, e.r))) return; const q = kit.loud(e.by), sx = Math.sin(e.dir), sz = Math.cos(e.dir), y = core.ground.y(e.x, e.z), g = e.evolved;
    switch (e.weapon) {
      case 'opener': { // the blade sweeps from one side to the other, the third stroke comes down heavy
        const heavy = e.step >= 3, side = e.step % 2 ? 1 : -1, r = Math.max(1, e.r), half = Math.max(0.5, (e.arc || 2.4) / 2), wait = Math.max(0, (SWING[Math.min(2, e.step - 1)] ?? 0.09) - 0.05), c1 = g ? col('#ffe27a') : col('#f4f8ff'), c2 = g ? col('#ff9a1e') : heavy ? col('#ffb84a') : col('#7fa4e0');
        const m = kit.flat(FK.SWEEP, FO.LYING, e.x, 0.75, e.z, e.dir, r, r, c1, c2, heavy ? 0.34 : 0.25, half, side, heavy ? 0.46 : 0.32, heavy ? 9 : 7); m.t = -wait; m.to = e.by; m.a = q; if (!kit.hero(e.by)) m.y += y; if (heavy) { const n = kit.flat(FK.SWEEP, FO.LYING, e.x, 0.5, e.z, e.dir, r * 0.72, r * 0.72, c1, c2, 0.3, half * 0.85, side, 0.3, 5); n.t = -wait - 0.03; n.to = e.by; n.a = q * 0.8; if (!kit.hero(e.by)) n.y += y; core.wheel(P.skirt, some(7), e.x + sx * r * 0.6, e.z + sz * r * 0.6, 0.6, 0.1, 3.4, 0.7, 0, 0.9, core.dust, null, wait + 0.05); if (q === 1) kit.bump(e.x, e.z, 0.12); } break; }
      case 'musket': { const r = Math.max(2, e.r), half = Math.min(3.1416, Math.max(0.2, (e.arc || 0.62) / 2)), round = half > 3; const m = kit.flat(FK.CONE, FO.LYING, e.x + (round ? 0 : sx * 0.6), y + 0.8, e.z + (round ? 0 : sz * 0.6), e.dir, r * (round ? 0.62 : 0.72), r * (round ? 0.62 : 0.72), col('#ffd45a'), col('#ff7a1e'), 0.2, half, round ? 21 : 7); m.a = q * (round ? 0.75 : 0.95);
        core.sprites.emit(P.flare, e.x + sx * 0.9, y + 0.95, e.z + sz * 0.9, sx, 0, sz, round ? 1.6 : 1.3); core.flash(e.x + sx, y + 1.2, e.z + sz, '#ffcf80', 12 * q, 7, 0.14); if (q === 1) kit.bump(e.x, e.z, round ? 0.24 : 0.14); const n = some(round ? 12 : 5); for (let i = 0; i < n; i++) { const a = round ? i / n * TAU : e.dir + rnd(-half, half), v = rnd(2.4, 5); core.sprites.emit(P.smoke, e.x + Math.sin(a) * 1.1, y + 0.7, e.z + Math.cos(a) * 1.1, Math.sin(a) * v, 0.4, Math.cos(a) * v, 0.95, col('#d8d0dc'), col('#8f879c'), 0.03, 0.75); } break; }
      case 'globe': { const r = Math.max(1, e.r); kit.ring(e.x, e.z, r, ICE, 0.42, WHITE, 1).a = q; if (frost++ < 2) core.decals.add(D.FROSTRING, e.x, e.z, r * 0.96, col('#bfe2ff'), g ? 0.9 : 0.6, { alpha: 0.85 * q }); core.wheel(P.rime, some(5 + r), e.x, e.z, r * 0.45, 0.5, r * 1.5, 1.2, 1.4, 1.05); if (!g) core.wheel(P.mist, some(3), e.x, e.z, r * 0.4, 0.2, r * 1.6, 0.2, 0.4, 0.75); break; }
      case 'musicbox': kit.ring(e.x, e.z, 1.6, g ? col('#9fb0ff') : GOLD, 0.35, WHITE).a = q; core.wheel(g ? P.note : P.noteBrass, some(3), e.x, e.z, 0.7, 1.4, 1.6, 1.4, 0.9, 0.95); break;
      case 'cuckoo': { // the whole picture hears it: the clock face lies on the ground, the stroke runs out to the edge
        const cc = g ? col('#bfc8ff') : col('#ffe08a'), m = kit.mark(PK.DIAL, e.x, e.z, 8.5, cc, WHITE, 0.95); m.a = q * 0.85; kit.ring(e.x, e.z, Math.min(30, e.r), cc, 0.75, WHITE, 0.6).a = q * 0.8; if (g) kit.ring(e.x, e.z, Math.min(26, e.r * 0.8), VIOLET, 0.8, WHITE, 0, 0.1).a = q * 0.6; core.puff(P.paper, some(5), e.x, y + 2, e.z, 2, 4, 0.3, 1.1, col('#ffe9b0'), col('#c98a4a')); if (q === 1) kit.bump(e.x, e.z, 0.2); break; }
      case 'mortar': core.puff(P.smoke, some(3), e.x, y + 1.5, e.z, 0.8, 2.6, 0.2, 0.9, col('#e0d8e4'), col('#948ca2'), 0, 0.7); core.sprites.emit(P.flare, e.x, y + 1.6, e.z, 0, 1, 0, 0.9); break;
      case 'longbow': if (g || e.step > 1) core.sprites.emit(P.pop, e.x + sx * 0.7, y + 1, e.z + sz * 0.7, 0, 0, 0, 0.9, WHITE, g ? col('#6affc0') : GOLD); break;
      case 'quill': core.puff(P.drop, some(3), e.x + sx * 0.6, y + 1.1, e.z + sz * 0.6, 1.6, 2.4, 0.1, 1.1, VIOLET, LILAC); break;
      case 'matches': core.puff(P.finespark, some(4), e.x, y + 1.2, e.z, 3, 3, 0.1); break;
      case 'needle': core.sprites.emit(P.glint, e.x + sx * 0.7, y + 1, e.z + sz * 0.7, 0, 0, 0, 0.9, col('#ffd0d8')); break;
      case 'iron': case 'top': case 'scissors': case 'marbles': case 'planes': case 'buttons': if (kit.busy < 0.5) core.puff(P.dust, 1, e.x, y + 0.15, e.z, 1.4, 0.6, 0.2, 0.7, core.dust); break;
      case 'censer': core.puff(P.lavender, some(1), e.x, y + 0.9, e.z, 0.6, 0.5, 0.2, 0.8); break;
    }
  }

  function boom(e: Extract<SwarmEvent, { e: 'boom' }>): void {
    if (!kit.near(e.x, e.z, e.r + 1)) return; kit.tick(2); const q = kit.loud(e.by), y = core.ground.y(e.x, e.z), r = Math.max(0.6, e.r), { x, z } = e, full = bangs++ < (kit.busy > 0.6 ? 2 : 4);
    const plain = (c1: THREE.Color, c2: THREE.Color): void => { kit.ring(x, z, r, c1, 0.34, WHITE).a = q; core.sprites.emit(P.thud, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.45, c1, c2); };
    switch (e.src) {
      case 'mortar': if (r < 1.5) { plain(HAIL, EMBER); core.toss(T.bead, some(4), x, y + 0.2, z, 3.4, 4.6, C_BEADS); } else if (full) { mortar(core, x, y, z, r, e.evolved); if (q === 1) kit.bump(x, z, 0.2); } else plain(HAIL, EMBER); break;
      case 'iron': if (full) { ironSlam(core, x, y, z, r); for (let i = 0; i < 2; i++) kit.ring(x, z, r * (1.5 + i * 0.5), i ? core.dust : HAIL, 0.4 + i * 0.1, WHITE, 1, i * 0.05).a = q; if (q === 1) kit.bump(x, z, 0.42); } else { plain(HAIL, EMBER); core.decals.add(D.CRACK, x, z, r, core.dustDark, 3); } break;
      case 'quill': { const m = kit.mark(PK.SPLAT, x, z, r * 1.12, VIOLET, LILAC, 1.1); m.a = 0.9 * q; m.rot = Math.random() * TAU; core.sprites.emit(P.star, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.35, LILAC, col('#5a2ad0')); core.puff(P.drop, some(7), x, y + 0.4, z, 2 + r, 3.6, 0.2, 1.4, VIOLET, LILAC); if (e.evolved && full) core.sprites.emit(P.rays, x, y + 0.6, z, 0, 0, 0, 1 + r * 0.4, LILAC); break; }
      case 'matches': core.sprites.emit(P.flare, x, y + 0.5, z, 0, 1, 0, 1 + r * 0.4); kit.ring(x, z, r * 1.1, col('#ffb03a'), 0.35, WHITE).a = q; core.puff(P.flame, some(5), x, y + 0.1, z, r * 0.9, 1.4, r * 0.4, 1.4); core.puff(P.spark, some(6), x, y + 0.4, z, 4 + r, 4.6, 0.2); core.flash(x, y + 1, z, '#ff9a3c', 14 * q, 4 + r * 1.6, 0.3); if (e.evolved && full) core.wheel(P.flame, some(10), x, z, r * 0.7, 0.1, r * 0.8, 1.4, 0, 2.1); break;
      case 'musket': case 'toybox': plain(HAIL, EMBER); core.puff(P.smoke, some(2), x, y + 0.4, z, 1, 1.6, 0.2, 0.7, null, null, 0, 0.7); break;
      case 'censer': kit.ring(x, z, r, col('#c9a6ff'), 0.42, WHITE).a = q; core.sprites.emit(P.pop, x, y + 0.5, z, 0, 0, 0, 1.4, WHITE, col('#b892f2')); core.wheel(P.lavender, some(5), x, z, 0.4, 0.3, r * 1.4, 0.4, 0, 0.8, col('#f0ecfa'), col('#b8aede'), 0, 0.7); break;
      case 'globe': kit.ring(x, z, r, ICE, 0.4, WHITE, 1).a = q; core.toss(T.ice, some(4), x, y + 0.4, z, 3, 4.4, ICE, WHITE, 1); core.puff(P.rime, some(6), x, y + 0.5, z, 2.6, 2.6, 0.2, 1.2); break;
      case 'leyden': core.sprites.emit(P.zap, x, y + 0.6, z, 0, 0, 0, 1 + r * 0.3); kit.ring(x, z, r, SKY, 0.28, WHITE).a = q; core.puff(P.cold, some(6), x, y + 0.6, z, 5, 3.4, 0.1); break;
      case 'musicbox': kit.ring(x, z, r, e.evolved ? col('#9fb0ff') : GOLD, 0.45, WHITE).a = q; core.wheel(e.evolved ? P.note : P.noteBrass, some(3), x, z, 0.6, 0.8, 1.6, 1.4, 0.8, 1); break;
      case 'buttons': plain(col('#ffe9a0'), col('#ffb02e')); core.toss(T.coin, some(e.evolved ? 16 : 6), x, y + 0.4, z, 3.4 + r * 0.6, 6.4, col(BRASS), col(BRASS), 1.6); core.toss(T.button, some(3), x, y + 0.4, z, 3, 5, C_BUTTONS); if (e.evolved) { core.toss(T.chip, 8, x, y + 0.5, z, 4, 5.4, col('#ff9ab8'), col('#e86a90'), 1.4); core.sprites.emit(P.crit, x, y + 0.7, z, 0, 0, 0, 1.4); if (q === 1) kit.bump(x, z, 0.2); } break;
      case 'marbles': plain(col('#d8f4ff'), col('#4a9ae8')); core.toss(T.ice, some(3), x, y + 0.4, z, 2.4, 3.4, WHITE, ICE, 0.8); break;
      case 'cuckoo': kit.ring(x, z, r, GOLD, 0.45, WHITE).a = q; core.puff(P.foil, some(6), x, y + 0.8, z, 2.4, 3, 0.3); break;
      case 'lantern': case 'burn': core.sprites.emit(P.flare, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.3); kit.ring(x, z, r, EMBER, 0.34, WHITE).a = q; core.puff(P.flame, some(3), x, y + 0.1, z, r * 0.7, 1.2, r * 0.3, 1.2); break;
      case 'ult': case 'event': case 'arena': case 'relic': plain(HAIL, EMBER); if (full) { groundWave(core, x, z, r * 0.9, core.dust, 0.7); core.puff(P.spark, some(6), x, y + 0.4, z, 5, 4, 0.2); } if (r > 2.5) kit.bump(x, z, 0.24); break;
      default: plain(HAIL, EMBER);
    }
  }

  function chain(e: Extract<SwarmEvent, { e: 'chain' }>): void {
    const p = e.pts; if (p.length < 2 || !kit.near(p[0][0], p[0][1], 12)) return; const src = e.src ?? 'leyden', q = kit.loud(e.by), ink = src === 'quill', c1 = ink ? VIOLET : src === 'relic' ? col('#bfe0ff') : e.evolved ? col('#c8b8ff') : SKY;
    for (let i = 0; i + 1 < p.length && bolts < 26; i++) { bolts++; const [ax, az] = p[i], [bx, bz] = p[i + 1], ay = kit.y(ax, az) + 0.9, by = kit.y(bx, bz) + 0.6; if (ink) { core.streak(ax, ay, az, bx, by, bz, 0.13 * q, c1, 0.22); if (i < 5) core.puff(P.drop, some(2), bx, by, bz, 1.6, 2, 0.1, 1.1, VIOLET, LILAC); } else { core.bolt(ax, ay, az, bx, by, bz, c1, (e.evolved ? 0.12 : 0.085) * q, 0.24, kit.busy > 0.5 ? 0 : 1); if (i < 6) core.sprites.emit(P.zap, bx, by, bz, 0, 0, 0, 0.85); } }
    if (!ink) { // the evolved one falls from the sky onto the first
      if (e.evolved) { const [x, z] = p[1] ?? p[0], y = kit.y(x, z); core.bolt(x + rnd(-2, 2), y + 13, z - 1.5, x, y + 0.2, z, WHITE, 0.17 * q, 0.3, 2); kit.ring(x, z, 1.9, SKY, 0.3, WHITE, 1).a = q; core.sprites.emit(P.crit, x, y + 0.6, z, 0, 1, 0, 1.15, col('#f0f4ff'), col('#5a6aff')); core.decals.add(D.SCORCH, x, z, 0.9, col('#3a3a5a'), 2, { alpha: 0.7 }); }
      core.flash(p[0][0], kit.y(p[0][0], p[0][1]) + 1.4, p[0][1], '#9cc4ff', 9 * q, 9, 0.16); }
  }

  return {
    update() { stars = sums = falls = bangs = bolts = frost = 0; },
    onEvent(e, c) { switch (e.e) { case 'hit': hit(e, c); break; case 'die': die(e, c); break; case 'fire': fire(e); break; case 'boom': boom(e); break; case 'chain': chain(e); break; } },
  };
};
