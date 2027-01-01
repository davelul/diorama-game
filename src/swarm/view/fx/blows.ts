/**
 * What happens at the moment a weapon goes off, lands or kills. One clear shape per blow, the rest is garnish and the first thing to go when much is happening.
 * A friend's blow is quieter than your own (kit.loud). Nothing here allocates per frame, and every kind has a budget per frame.
 */
import type * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { pestScale } from '@/view/pests/size';
import { col, rnd } from '@/view/fx/common';
import { D } from '@/view/fx/decals';
import { BRASS, PEST, T } from '@/view/fx/recipes';
import { BLOW, P, isHard, star } from './palette';
import { FF, type Foe, type HurtSrc, type SwarmEvent } from '../../types';
import type { MakeSystem, SwarmCtx } from '../types';
import { FK, FO } from './flats';
import { TAU, WHITE, kitOf } from './kit';
import { PK } from './paint';

/** which of the stars of the tower game a blow from this weapon looks like; '' = no star, its own drawing says enough */
const STAR: Partial<Record<string, string>> = { longbow: 'arrow', opener: 'melee', quill: 'ink', matches: 'fire', needle: 'needle', musket: 'hail', mortar: 'blast', globe: 'frost', lens: 'beam', leyden: 'spark', censer: '', toybox: 'arrow', musicbox: 'note', pins: 'thorn', iron: 'blast', lantern: 'fire', top: 'hail', scissors: 'melee', marbles: 'mech', planes: 'arrow', cuckoo: 'gold', buttons: 'mech', sledge: 'spark', glo: 'fire', icespear: 'frost', ravenknives: 'raven', cast: 'melee', react: '', ult: 'melee', relic: 'blast', burn: '', poison: '', event: 'blast', arena: 'blast' };
const HAIL = col('#fff0c0'), EMBER = col('#ffcb1f'), GOLD = col('#ffd45a'), VIOLET = col('#7a5ae0'), LILAC = col('#c9b6ff'), ICE = col('#a8dcff'), SKY = col('#5a96ff'), BOLT = col('#bfe4ff'), FROST = col('#eaf6ff'), LIGHT = col('#c8b6ff'), THORN = col('#a8d870'), BREW = col('#5fcf8a'), PUFF = col('#b9c46a'), PUFFY = col('#f2f0c0'), STAR_C = col('#fff0b8'), INKY = col('#3a2c78'), BRONZE = col('#ffd98a');
/** the thrusts of the ice spear: ahead, back, to the sides, between */ const THRUST = [0, Math.PI, Math.PI / 2, -Math.PI / 2, 0.6, -0.6];
/** each Warden's great blow in colours of his own: heart, rim */
const BLAST: Partial<Record<string, [THREE.Color, THREE.Color]>> = { linnea: [col('#f0ffc8'), col('#a8e04a')], naal: [col('#fff6d8'), col('#ffc46a')], tinn: [col('#e6f0ff'), SKY], rune: [LILAC, VIOLET], tora: [col('#eaf4ff'), col('#5a9cff')], ylva: [WHITE, col('#7fc4ff')], ravn: [LILAC, col('#6a4ad0')] };
const SWING = [0.09, 0.09, 0.17];

export const blows: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core } = kit; let stars = 0, sums = 0, falls = 0, bangs = 0, bolts = 0, backs = 0, frost = 0, clock = 0, oldest = 0; /** the last thrust of each: a blow near its end gets the star of the tip */ const spear = Array.from({ length: 4 }, () => ({ x: 0, z: 0, r: 0, t: -9 })); const pits = [-9, -9, -9];
  const foeOf = (c: SwarmCtx, id: number): Foe | null => { const l = c.state.foes; for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
  const some = (n: number): number => Math.max(0, Math.round(n * (1 - 0.65 * kit.busy)));

  /** the knife came the way the monster is going, or the monster could not look: the rules count it double, the picture says so */
  function behind(f: Foe, e: { x: number; z: number }, c: SwarmCtx): boolean {
    if (f.flags & (FF.STUNNED | FF.FROZEN | FF.ASLEEP)) return true; let bx = 0, bz = 0, best = 1e9; for (const h of c.state.heroes) if (h.state === 'alive' && h.weapons.some((w) => w.id === ('ravenknives' as string))) { const dx = e.x - h.x, dz = e.z - h.z, d = dx * dx + dz * dz; if (d < best && d > 0.01) { best = d; bx = dx; bz = dz; } } if (best > 1e8) return false; const l = Math.sqrt(best); return (bx / l) * Math.sin(f.dir) + (bz / l) * Math.cos(f.dir) > 0.26;
  }
  function hit(e: Extract<SwarmEvent, { e: 'hit' }>, c: SwarmCtx): void {
    if (!kit.near(e.x, e.z, 1)) return; kit.tick(1); if (sums++ < 60 || e.crit) { const f = stars < 12 || e.crit ? foeOf(c, e.id) : null, s = f ? f.scale * pestScale(f.type) : 1, y = core.ground.y(e.x, e.z) + (f?.alt ?? 0), top = y + 0.9 + 0.7 * s; const back = e.src === ('ravenknives' as string) && !!f && behind(f, e, c); kit.numbers.hit(e.x, top, e.z, e.dmg, e.crit, back && ++backs % 4 === 0 ? ('react' as HurtSrc) /* white, every fourth time */ : e.src);
      let st = back ? 'back' : STAR[e.src]; if (e.src === ('icespear' as string)) for (const q of spear) if (clock - q.t < 0.25 && q.r > 2 && Math.hypot(e.x - q.x, e.z - q.z) > q.r - 1.5) { core.sprites.emit(P.crit, e.x, y + 0.8, e.z + 0.2, 0, 0, 0, 1.25, WHITE, SKY); st = ''; break; } if (!st || stars >= (kit.busy > 0.6 ? 7 : 12)) return; stars++; const by = e.src === 'longbow' || e.src === 'musket' ? c.state.heroes[c.slot] : undefined; if (by) { const dx = e.x - by.x, dz = e.z - by.z, l = Math.sqrt(dx * dx + dz * dz) || 1; BLOW.x = dx / l; BLOW.y = 0; BLOW.z = dz / l; } else BLOW.x = BLOW.y = BLOW.z = 0; const few = kit.busy > 0.25 || stars > 5, hy = y + 0.45 + 0.35 * s, z = e.z + 0.2, w = f?.type;
      if (e.crit || (st !== 'ink' && st !== 'note' && st !== 'gold')) star(core, st === 'ink' || st === 'note' || st === 'gold' ? 'arrow' : st, e.x, hy, z, e.crit, w ? PEST[w] : undefined, few, isHard(w));
      else if (st === 'ink') { core.sprites.emit(P.star, e.x, hy, z, 0, 0, 0, 0.9, LILAC, VIOLET); if (!few) core.puff(P.drop, 3, e.x, hy, z, 2, 2.4, 0.1, 1.2, VIOLET, LILAC); }
      else core.sprites.emit(P.thud, e.x, hy, z, 0, 0, 0, st === 'gold' ? 1.35 : 0.95, WHITE, GOLD); BLOW.x = BLOW.y = BLOW.z = 0; }
  }
  /** the crowd draws the body, its flight and the puff at the end of it; what it was made of is ours, thrown on from where it was struck */
  function die(e: Extract<SwarmEvent, { e: 'die' }>, c: SwarmCtx): void {
    if (e.flags & FF.BOSS || !kit.near(e.x, e.z, 1)) return; kit.tick(1.5); if (falls++ > (kit.busy > 0.7 ? 3 : 7)) return; const r = PEST[e.type as EnemyId], s = r.size * e.scale, heavy = s > 1.7;
    const { x, z } = e, y = core.ground.y(x, z) + 0.3 * s, t = heavy ? 0.1 : 0.05, k = 1 - 0.6 * kit.busy, a = col(r.chip), b = col(r.chip2);
    if (r.chips) core.toss(T.chip, Math.min(6, r.chips * 0.6 * k), x, y, z, 1.8 + s * 0.6, 3.2 + s * 0.6, a, b, 0.95 + s * 0.2, t); if (r.lints) core.puff(P.lint, Math.min(8, r.lints * 0.4 * k), x, y, z, 2.4, 2.2, 0.2 * s, 0.85 + s * 0.2, col(r.lint), col(r.lint2), t); if (r.scale) core.puff(P.scale, Math.min(8, r.scales * 0.4 * k), x, y, z, 2.4, 2.2, 0.2 * s, 0.9 + s * 0.2, col(r.scale[0]), col(r.scale[1]), t);
    if (e.flags & FF.ELITE) { core.sprites.emit(P.crit, x, y + 0.4, z, 0, 0, 0, 1.8, null, null, t); kit.ring(x, z, 3.4, GOLD, 0.5, WHITE, 1, t); core.toss(T.coin, 5, x, y, z, 3, 6, col(BRASS), col(BRASS), 1.3, t); kit.bump(x, z, 0.22); }
    if (e.flags & (FF.GOLDEN | FF.THIEF)) core.toss(T.coin, 9, x, y, z, 3, 6.5, col(BRASS), col(BRASS), 1.6, t);
    if (e.src === 'globe' || e.flags & FF.FROZEN) core.toss(T.ice, 4 * k, x, y, z, 2.8, 4.4, ICE, WHITE, 1.1, 0.06);
  }

  function fire(e: Extract<SwarmEvent, { e: 'fire' }>, c: SwarmCtx): void {
    if (!kit.near(e.x, e.z, Math.min(10, e.r))) return; const q = kit.loud(e.by), sx = Math.sin(e.dir), sz = Math.cos(e.dir), y = core.ground.y(e.x, e.z), g = e.evolved;
    switch (e.weapon as string) {
      case 'opener': { // the blade sweeps from one side to the other, the third stroke comes down heavy
        const heavy = e.step >= 3, side = e.step % 2 ? 1 : -1, r = Math.max(1, e.r), half = Math.max(0.5, (e.arc || 2.4) / 2), wait = Math.max(0, (SWING[Math.min(2, e.step - 1)] ?? 0.09) - 0.05), c1 = g ? col('#ffe27a') : col(heavy ? '#ffc94a' : '#8cc4ff'), c2 = g ? col('#ffc21a') : heavy ? col('#ff9f1e') : col('#3f86f0');
        const m = kit.flat(FK.SWEEP, FO.LYING, e.x, 0.75, e.z, e.dir, r, r, c1, c2, heavy ? 0.34 : 0.25, half, side, g ? (heavy ? 0.26 : 0.2) : heavy ? 0.4 : 0.3, heavy ? 9 : 7); m.t = -wait; m.to = e.by; m.a = q * (g ? 0.85 : 1); if (!kit.hero(e.by)) m.y += y; if (heavy) { const n = kit.flat(FK.SWEEP, FO.LYING, e.x, 0.5, e.z, e.dir, r * 0.72, r * 0.72, c1, c2, 0.3, half * 0.85, side, g ? 0.16 : 0.26, 5); n.t = -wait - 0.03; n.to = e.by; n.a = q * 0.7; if (!kit.hero(e.by)) n.y += y; core.wheel(P.skirt, some(7), e.x + sx * r * 0.6, e.z + sz * r * 0.6, 0.6, 0.1, 3.4, 0.7, 0, 0.9, core.dust, null, wait + 0.05); if (q === 1) kit.bump(e.x, e.z, 0.12); } break; }
      case 'musket': { // one way: a cone of hail from the bow. All round: a ring of it that leaves the figure free, gone before the next step
        const half = Math.min(3.1416, Math.max(0.2, (e.arc || 0.62) / 2)), round = half > 3, r = round ? 4.4 : Math.max(2, e.r) * 0.72, m = kit.flat(FK.CONE, FO.LYING, e.x + (round ? 0 : sx * 0.6), y + 0.8, e.z + (round ? 0 : sz * 0.6), e.dir, r, r, FROST, col('#8fc8ff'), round ? 0.15 : 0.18, half, round ? 24 : 7, round ? 0.57 : 0); m.a = q * 0.92;
        if (!round) core.sprites.emit(P.ice6, e.x + sx * 0.9, y + 0.95, e.z + sz * 0.9, sx, 0, sz, 1.2); core.flash(e.x + sx, y + 1.2, e.z + sz, '#cfe8ff', (round ? 7 : 10) * q, 7, 0.12); if (q === 1) kit.bump(e.x, e.z, round ? 0.2 : 0.14); const n = some(round ? 7 : 4); for (let i = 0; i < n; i++) { const a = round ? i / n * TAU : e.dir + rnd(-half, half), v = rnd(2, 4), d = round ? 2.7 : 1.1; core.sprites.emit(P.rime, e.x + Math.sin(a) * d, y + 0.8, e.z + Math.cos(a) * d, Math.sin(a) * v * 2, 1, Math.cos(a) * v * 2, 1.1, null, null, 0.03, 0.7); } break; }
      case 'globe': { const r = Math.max(1, e.r); kit.ring(e.x, e.z, r, ICE, 0.42, WHITE, g ? 0 : 1).a = q * (g ? 0.55 : 0.9); if (!g && frost++ < 2) core.decals.add(D.FROSTRING, e.x, e.z, r * 0.96, col('#bfe2ff'), 0.45, { alpha: 0.6 * q }); core.wheel(P.rime, some(4 + r * 0.6), e.x, e.z, r * 0.45, 0.5, r * 1.5, 1.2, 1.4, 1.05); if (!g) core.wheel(P.mist, some(3), e.x, e.z, r * 0.4, 0.2, r * 1.6, 0.2, 0.4, 0.75); break; }
      case 'musicbox': kit.ring(e.x, e.z, 1.6, g ? col('#8fa4ff') : LIGHT, 0.35, WHITE).a = q; core.wheel(P.glint, some(3), e.x, e.z, 0.7, 1.9, 1.6, 1.4, 0.9, 1, g ? col('#c8d2ff') : STAR_C); break;
      case 'cuckoo': { // the whole picture hears it: twelve strokes light up on the ground, the sound runs out to the edge. The bell itself hangs in hung.ts
        const cc = g ? col('#c8d2ff') : BRONZE, m = kit.mark(PK.DIAL, e.x, e.z, 8.5, cc, WHITE, 0.95); m.a = q * 0.55; kit.ring(e.x, e.z, Math.min(30, e.r), cc, 0.75, WHITE, 0.6).a = q * 0.8; kit.ring(e.x, e.z, Math.min(26, e.r * 0.8), g ? LILAC : GOLD, 0.8, WHITE, 0, 0.1).a = q * 0.5; core.wheel(P.glint, some(7), e.x, e.z, 1.4, 1.2, 2.6, 2.2, 0.6, 1.1, cc); if (q === 1) kit.bump(e.x, e.z, 0.2); break; }
      case 'pins': kit.ring(e.x, e.z, 3.2, THORN, 0.3, WHITE, 1).a = q * 0.8; break;
      case 'mortar': break; // nothing on the Warden: the stars come from behind the picture (shots.ts)
      case 'longbow': if (g || e.step > 1) core.sprites.emit(P.pop, e.x + sx * 0.7, y + 1, e.z + sz * 0.7, 0, 0, 0, 0.9, WHITE, g ? col('#6affc0') : col('#c6ee7a')); break;
      case 'quill': core.puff(P.drop, some(3), e.x + sx * 0.6, y + 1.1, e.z + sz * 0.6, 1.6, 2.4, 0.1, 1.1, VIOLET, LILAC); break;
      case 'matches': core.puff(P.finespark, some(4), e.x, y + 1.2, e.z, 3, 3, 0.1); break;
      case 'needle': core.sprites.emit(P.glint, e.x + sx * 0.7, y + 1, e.z + sz * 0.7, 0, 0, 0, 0.9, STAR_C); break;
      case 'top': case 'scissors': case 'marbles': case 'planes': case 'buttons': if (kit.busy < 0.5) core.puff(P.dust, 1, e.x, y + 0.15, e.z, 1.4, 0.6, 0.2, 0.7, core.dust); break;
      case 'censer': core.puff(P.steam, some(1), e.x - sx * 0.7, y + 0.8, e.z - sz * 0.7, 0.6, 0.5, 0.2, 0.8, col('#d4ffd0'), BREW); break;
      case 'sledge': { const m = kit.flat(FK.SWEEP, FO.LYING, e.x, 0.8, e.z, e.dir - 0.4, 1.7, 1.7, BOLT, SKY, 0.2, 1.1, 1, 0.28, 6); m.to = e.by; m.a = q * 0.9; if (!kit.hero(e.by)) m.y += y; core.wheel(P.skirt, some(4), e.x, e.z, 0.5, 0.1, 2.4, 0.6, 0, 0.8, core.dust); if (g) core.sprites.emit(P.zap, e.x + sx * 0.8, y + 1.2, e.z + sz * 0.8, 0, 0, 0, 1); break; }
      case 'glo': { // 1 a bite: two small arcs that shut; 2 and 3 breath: the cone itself comes out of his mouth (helpers.ts), here only its light and what flies out of it
        if (e.step < 2) { for (let i = -1; i < 2; i += 2) { const m = kit.flat(FK.CRESCENT, FO.FACING, e.x + sx * 0.5, y + 1.1 + i * 0.26, e.z + sz * 0.5, i > 0 ? 0 : Math.PI, 0.62, 0.42, WHITE, EMBER, 0.16, 1); m.a = q; m.grow = -0.45; } core.puff(P.flame, some(2), e.x + sx * 0.8, y + 0.8, e.z + sz * 0.8, 1, 1, 0.2, 0.9); }
        else { const n = some(e.step > 2 ? 2 : 8), L = Math.max(3, e.r), half = Math.min(1.4, (e.arc || 1.2) / 2), he = c.state.helpers.find((p) => (p.kind as string) === 'glo' && p.owner === e.by), size = he ? 0.6 : 1.3 /* only embers beside his own flames */, fx = he?.x ?? e.x, fz = he?.z ?? e.z; for (let i = 0; i < n; i++) { const a = e.dir + rnd(-half, half) * 0.8; core.sprites.emit(P.flame, fx + Math.sin(a) * 0.9, y + 0.9, fz + Math.cos(a) * 0.9, Math.sin(a) * L * 2.1, 0.2, Math.cos(a) * L * 2.1, size, null, null, rnd(0, 0.15), 1); } core.flash(e.x + sx * L * 0.5, y + 1.2, e.z + sz * L * 0.5, '#ffd884', (e.step > 2 ? 6 : 11) * q, L * 1.6, 0.25); } break; }
      case 'icespear': { // a long thin blade per thrust, one twentieth of a second apart; the tip gets its star where it strikes (hit)
        const L = Math.max(2, e.r), n = Math.min(THRUST.length, Math.max(1, e.step || 1)); if (spear[e.by]) Object.assign(spear[e.by], { x: e.x, z: e.z, r: L, t: clock }); for (let i = 0; i < n; i++) { const a = e.dir + THRUST[i], s = Math.sin(a), c = Math.cos(a), m = kit.flat(FK.SLASH, FO.LYING, 0, 0.85 + i * 0.03, 0, a, 0.42, L * 0.5, WHITE, col('#7fc4ff'), 0.16); m.to = e.by; m.ox = s * L * 0.52; m.oz = c * L * 0.52; if (!kit.hero(e.by)) { m.x = e.x + m.ox; m.z = e.z + m.oz; m.y += y; } m.t = -0.05 * i; m.a = q; const w = kit.flat(FK.STREAK, FO.LYING, 0, 0.8, 0, a, 0.2, L * 0.46, FROST, ICE, 0.2, 0.9); w.to = e.by; w.ox = s * L * 0.45; w.oz = c * L * 0.45; if (!kit.hero(e.by)) { w.x = e.x + w.ox; w.z = e.z + w.oz; w.y += y; } w.t = -0.05 * i; w.a = q * 0.7; if (i < 2) core.puff(P.rime, some(2), e.x + s * L * 0.8, y + 0.7, e.z + c * L * 0.8, 1.6, 1.2, 0.3, 0.9, null, null, 0.05 * i); } break; }
      case 'ravenknives': core.sprites.emit(P.glint, e.x + sx * 0.6, y + 1, e.z + sz * 0.6, 0, 0, 0, 0.8, LILAC); break;
    }
  }

  /**
   * Something heavy has come down. At most three pits at a time lie in the grass, each gone in 0.6 s; the fourth is a thin ring and nothing else.
   * slam = the Titan's Fist: cracks, spokes, stones, and its print that stays for two seconds; else a star: splinters of light
   */
  function pit(x: number, y: number, z: number, r: number, q: number, slam: boolean): void {
    let n = 0; for (let i = 0; i < pits.length; i++) if (clock - pits[i] < 0.6) n++; kit.ring(x, z, r, HAIL, 0.3, WHITE, slam ? 1 : 0).a = q * (n < 3 ? 0.9 : 0.55); if (n >= 3) { core.sprites.emit(P.pop, x, y + 0.4, z, 0, 0, 0, 0.7 + r * 0.2); return; }
    pits[oldest] = clock; oldest = (oldest + 1) % pits.length; const k = Math.max(0.6, r / 2.4); core.sprites.emit(P.flare, x, y + 0.45, z, 0, 1, 0, Math.min(1.5, 1.35 * k)); core.flash(x, y + 1, z, '#ffe9b0', 8 * k * q, 5 + r, 0.18);
    if (slam) { const m = kit.mark(PK.PRINT, x, z, Math.min(1.5, Math.max(0.95, r * 0.62)), core.dust, WHITE, 2); m.a = 0.95; core.decals.add(D.CRACK, x, z, r * 0.95, core.dustDark, 0.7); core.decals.add(D.BURST, x, z, r * 1.35, col('#fff4d8'), 0.28, { p: 1, alpha: 0.7 * q }); core.wheel(P.skirt, some(7), x, z, 0.75, 0.15, 5, 0.9, 0, 1.3, core.dust); core.toss(T.pebble, some(7), x, y + 0.15, z, 5, 6.4, core.dustDark, core.dust, 1.1); if (q === 1) kit.bump(x, z, 0.36); }
    else { core.decals.add(D.BURST, x, z, r * 1.1, STAR_C, 0.3, { p: 1, alpha: 0.7 * q }); core.sprites.emit(P.crit, x, y + 0.6, z, 0, 0, 0, Math.min(1.7, 1.25 * k), WHITE, EMBER); core.toss(T.ice, some(4), x, y + 0.3, z, 3.6 * k, 5.6, STAR_C, WHITE, 0.9); core.puff(P.spark, some(5), x, y + 0.2, z, 5 * k, 5, 0.1); core.puff(P.glint, some(2), x, y + 0.5, z, 1.4, 1.6, 0.4, 1, STAR_C); if (q === 1) kit.bump(x, z, 0.16); }
  }

  function boom(e: Extract<SwarmEvent, { e: 'boom' }>): void {
    if (!kit.near(e.x, e.z, e.r + 1)) return; kit.tick(2); const q = kit.loud(e.by), y = core.ground.y(e.x, e.z), r = Math.max(0.6, e.r), { x, z } = e, full = bangs++ < (kit.busy > 0.6 ? 2 : 4);
    const plain = (c1: THREE.Color, c2: THREE.Color): void => { kit.ring(x, z, r, c1, 0.34, WHITE).a = q; core.sprites.emit(P.thud, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.45, c1, c2); };
    switch (e.src as string) {
      case 'mortar': if (r < 1.5) { plain(STAR_C, EMBER); core.puff(P.glint, some(3), x, y + 0.4, z, 2.4, 2.6, 0.2, 1, STAR_C); } else pit(x, y, z, r, q, false); break;
      case 'iron': pit(x, y, z, r, q, true); break;
      case 'quill': { const m = kit.mark(PK.SPLAT, x, z, r * 1.05, VIOLET, LILAC, 0.6); m.a = 0.62 * q; m.rot = Math.random() * TAU; core.sprites.emit(P.star, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.35, LILAC, INKY); core.puff(P.drop, some(7), x, y + 0.4, z, 2 + r, 3.6, 0.2, 1.4, VIOLET, LILAC); if (e.evolved && full) core.sprites.emit(P.rays, x, y + 0.6, z, 0, 0, 0, 1 + r * 0.4, LILAC); break; }
      case 'matches': core.sprites.emit(P.flare, x, y + 0.5, z, 0, 1, 0, Math.min(1.5, 0.8 + r * 0.25)); kit.ring(x, z, r * 1.1, GOLD, 0.32, WHITE).a = q * 0.85; core.puff(P.flame, some(4), x, y + 0.1, z, r * 0.9, 1.4, r * 0.4, 1.4); core.puff(P.spark, some(4), x, y + 0.4, z, 4 + r, 4.6, 0.2); core.flash(x, y + 1, z, '#ffe08a', 10 * q, 4 + r * 1.4, 0.25); if (e.evolved && full) core.wheel(P.flame, some(6), x, z, r * 0.7, 0.1, r * 0.8, 1.4, 0, 1.7); break;
      case 'musket': plain(FROST, ICE); core.toss(T.ice, some(3), x, y + 0.3, z, 2.8, 3.6, FROST, ICE, 0.8); break;
      case 'toybox': plain(HAIL, EMBER); core.puff(P.dust, some(2), x, y + 0.3, z, 1, 1.2, 0.2, 0.7, core.dust); break;
      case 'censer': kit.ring(x, z, r, PUFF, 0.42, WHITE).a = q; core.sprites.emit(P.pop, x, y + 0.5, z, 0, 0, 0, 1.4, WHITE, PUFF); core.puff(P.powder, some(7), x, y + 0.6, z, 1.4 + r * 0.7, 2.2, 0.25, 1.3, PUFFY, PUFF); core.wheel(P.steam, some(4), x, z, 0.4, 0.3, r * 1.4, 0.4, 0, 0.8, PUFFY, PUFF, 0, 0.7); break;
      case 'globe': kit.ring(x, z, r, ICE, 0.4, WHITE, 1).a = q; core.toss(T.ice, some(4), x, y + 0.4, z, 3, 4.4, ICE, WHITE, 1); core.puff(P.rime, some(6), x, y + 0.5, z, 2.6, 2.6, 0.2, 1.2); break;
      case 'leyden': core.sprites.emit(P.zap, x, y + 0.6, z, 0, 0, 0, 1 + r * 0.3); kit.ring(x, z, r, SKY, 0.28, WHITE).a = q; core.puff(P.cold, some(6), x, y + 0.6, z, 5, 3.4, 0.1); break;
      case 'musicbox': kit.ring(x, z, r, e.evolved ? col('#8fa4ff') : LIGHT, 0.45, WHITE).a = q; core.wheel(P.glint, some(4), x, z, 0.6, 0.8, 1.6, 1.4, 0.8, 1, e.evolved ? col('#c8d2ff') : STAR_C); break;
      case 'buttons': plain(col('#ffe9a0'), col('#ffcb1f')); core.toss(T.coin, some(e.evolved ? 16 : 6), x, y + 0.4, z, 3.4 + r * 0.6, 6.4, col(BRASS), col(BRASS), 1.6); if (e.evolved) { kit.flat(FK.NOVA, FO.LYING, x, y + 0.4, z, 0, r * 1.5, r * 1.5, HAIL, EMBER, 0.5).a = q * 0.8; core.sprites.emit(P.crit, x, y + 0.7, z, 0, 0, 0, 1.4); if (q === 1) kit.bump(x, z, 0.2); } break;
      case 'marbles': plain(col('#d8f4ff'), col('#4a9ae8')); core.toss(T.ice, some(3), x, y + 0.4, z, 2.4, 3.4, WHITE, ICE, 0.8); break;
      case 'cuckoo': kit.ring(x, z, r, GOLD, 0.45, WHITE).a = q; core.puff(P.foil, some(6), x, y + 0.8, z, 2.4, 3, 0.3); break;
      case 'lantern': case 'burn': core.sprites.emit(P.flare, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.3); kit.ring(x, z, r, EMBER, 0.34, WHITE).a = q; core.puff(P.flame, some(3), x, y + 0.1, z, r * 0.7, 1.2, r * 0.3, 1.2); break;
      case 'ult': { const who: string | undefined = kit.hero(e.by)?.hero; // each figure's great blow in its own colour; Rune writes a sign where it falls
        if (who === 'rune') { const m = kit.mark(PK.SPLAT, x, z, r, VIOLET, LILAC, 0.5); m.a = 0.55 * q; m.rot = Math.random() * TAU; kit.ring(x, z, r, LILAC, 0.32, WHITE, 1).a = q; core.sprites.emit(P.star, x, y + 0.6, z, 0, 0, 0, 1.8, LILAC, INKY); core.puff(P.drop, some(6), x, y + 0.4, z, 3.4, 4, 0.2, 1.4, VIOLET, LILAC); }
        else { const [c1, c2] = BLAST[who ?? ''] ?? [HAIL, EMBER]; if (who === 'tora') { core.decals.add(D.CRACK, x, z, r * 0.9, core.dustDark, 1.2); const Y = y; core.bolt(x + 1.5, Y + 13, z - 2, x, Y + 0.2, z, WHITE, 0.3 * q, 0.35, 2); } else if (who === 'ylva') core.toss(T.ice, some(12), x, y + 0.5, z, 5, 6, ICE, WHITE, 1.4); kit.ring(x, z, r, c2, 0.45, WHITE, 1).a = q; kit.ring(x, z, r * 0.7, c1, 0.4, WHITE, 0, 0.07).a = q * 0.8; core.sprites.emit(P.crit, x, y + 0.6, z, 0, 0, 0, 1.5, c1, c2); core.puff(P.spark, some(8), x, y + 0.4, z, 6, 4.6, 0.2, 1.2, c1, c2); } if (q === 1) kit.bump(x, z, 0.24); break; }
      case 'sledge': { kit.ring(x, z, r, BOLT, 0.3, WHITE, 1).a = q; core.sprites.emit(P.zap, x, y + 0.7, z, 0, 0, 0, 1 + r * 0.35); core.decals.add(D.CRACK, x, z, r * 0.7, core.dustDark, 0.5); for (let i = 0; i < 3 && bolts < 26; i++) { bolts++; const a = i * 2.1 + Math.random(), px = x + Math.sin(a) * r * 0.9, pz = z + Math.cos(a) * r * 0.9; core.bolt(x, y + 0.9, z, px, kit.y(px, pz) + 0.2, pz, SKY, 0.08 * q, 0.2, 0); } core.flash(x, y + 1.2, z, '#bfe0ff', 9 * q, 6, 0.16); break; }
      case 'glo': core.sprites.emit(P.flare, x, y + 0.5, z, 0, 0, 0, 0.8 + r * 0.3); kit.ring(x, z, r, EMBER, 0.34, WHITE).a = q; core.puff(P.flame, some(5), x, y + 0.1, z, r, 1.4, r * 0.3, 1.3); break;
      case 'icespear': kit.ring(x, z, r, ICE, 0.35, WHITE, 1).a = q; core.toss(T.ice, some(4), x, y + 0.4, z, 3, 4, ICE, WHITE, 0.9); core.sprites.emit(P.ice6, x, y + 0.6, z, 0, 0, 0, 1 + r * 0.25); break;
      case 'ravenknives': kit.ring(x, z, r, LILAC, 0.3, WHITE).a = q; core.sprites.emit(P.star, x, y + 0.6, z, 0, 0, 0, 1.2, WHITE, VIOLET); break;
      case 'cast': case 'react': { const [c1, c2] = BLAST[kit.hero(e.by)?.hero ?? ''] ?? [HAIL, EMBER]; kit.ring(x, z, r, c2, 0.4, WHITE, 1).a = q; core.sprites.emit(P.crit, x, y + 0.6, z, 0, 0, 0, 1 + r * 0.2, c1, c2); core.puff(P.spark, some(6), x, y + 0.4, z, 5, 4, 0.2, 1.1, c1, c2); if (q === 1 && r > 2) kit.bump(x, z, 0.16); break; }
      case 'event': case 'arena': case 'relic': plain(HAIL, EMBER); if (full) core.puff(P.spark, some(6), x, y + 0.4, z, 5, 4, 0.2); if (r > 2.5) kit.bump(x, z, 0.24); break;
      default: plain(HAIL, EMBER);
    }
  }

  function chain(e: Extract<SwarmEvent, { e: 'chain' }>): void {
    const p = e.pts; if (p.length < 2 || !kit.near(p[0][0], p[0][1], 12)) return; const src = e.src ?? 'leyden', q = kit.loud(e.by), ink = src === 'quill', c1 = ink ? VIOLET : src === 'relic' ? col('#bfe0ff') : e.evolved ? col('#c8b8ff') : SKY;
    for (let i = 0; i + 1 < p.length && bolts < 26; i++) { bolts++; const [ax, az] = p[i], [bx, bz] = p[i + 1], ay = kit.y(ax, az) + 0.9, by = kit.y(bx, bz) + 0.6; if (ink) { core.streak(ax, ay, az, bx, by, bz, 0.13 * q, c1, 0.22); if (i < 5) core.puff(P.drop, some(2), bx, by, bz, 1.6, 2, 0.1, 1.1, VIOLET, LILAC); } else { core.bolt(ax, ay, az, bx, by, bz, c1, (e.evolved ? 0.12 : 0.085) * q, 0.24, kit.busy > 0.5 ? 0 : 1); if (i < 6) core.sprites.emit(P.zap, bx, by, bz, 0, 0, 0, 0.85); } }
    if (!ink) { // the evolved one falls from the sky onto the first
      if (e.evolved) { const [x, z] = p[1] ?? p[0], y = kit.y(x, z); core.bolt(x + rnd(-2, 2), y + 13, z - 1.5, x, y + 0.2, z, WHITE, 0.17 * q, 0.3, 2); kit.ring(x, z, 1.9, SKY, 0.3, WHITE, 1).a = q; core.sprites.emit(P.crit, x, y + 0.6, z, 0, 1, 0, 1.15, col('#f0f4ff'), col('#5a6aff')); core.decals.add(D.SCORCH, x, z, 0.9, col('#3a3a5a'), 0.7, { alpha: 0.6 }); }
      core.flash(p[0][0], kit.y(p[0][0], p[0][1]) + 1.4, p[0][1], '#9cc4ff', 9 * q, 9, 0.16); }
  }

  return {
    update(c) { clock += c.dt; stars = sums = falls = bangs = bolts = frost = 0; },
    onEvent(e, c) { switch (e.e) { case 'hit': hit(e, c); break; case 'die': die(e, c); break; case 'fire': fire(e, c); break; case 'boom': boom(e); break; case 'chain': chain(e); break; } },
  };
};
