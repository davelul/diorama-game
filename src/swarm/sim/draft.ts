/** The table: cards at a new level, boons and relics from places, chests, the scales and the magpie's stall. While anything lies on it, the world stands still. */
import { BOONS } from '../content/boons';
import { PASSIVES } from '../content/passives';
import { RELICS } from '../content/relics';
import { WEAPONS } from '../content/weapons';
import { EVOLVE, type NightRules } from '../content/nights';
import { PASSIVE_IDS, WEAPON_IDS, type Choice, type PassiveId, type SwarmCommand, type SwarmDraft, type SwarmHero, type SwarmState, type WeaponId } from '../types';
import type { Hand } from './hand';
import type { World } from './world';

type Why = SwarmDraft['why']; type Card = Choice & { w: number };
/** seconds on the clock in company, seconds for the last hands of somebody who comes late, highest levels */ export const DRAFT = { t: 15, late: 20, weapon: 8, passive: 5 };
/** the magpie's prices, at dusk */ const PRICE = { relic: 60, weapon: 30, passive: 24, boon: 28, heal: 12 };
const gold = (v: number, rarity: 0 | 1 = 0): Choice => ({ kind: 'gold', id: 'gold', level: 0, fresh: false, rarity, v });
function plain(c: Choice & { w?: number }): Choice { const o: Choice & { w?: number } = { ...c }; delete o.w; return o; }

export class Table {
  private readonly waiting: { why: Why; only?: number[]; t?: number }[] = []; seq = 0; /** since which number each hand lies as it lies */ private readonly since = [0, 0, 0, 0]; readonly banned: Set<string>[] = [new Set(), new Set(), new Set(), new Set()]; private readonly bought = [0, 0, 0, 0];
  /** gold for everybody (a chest) */ onGold: (v: number) => void = () => {}; /** a little light for a hand passed over */ onSkip: () => void = () => {};
  constructor(readonly w: World, readonly rules: NightRules) {}
  private get s(): SwarmState { return this.w.state; }
  private get company(): boolean { let n = 0; for (const h of this.w.heroes) if (h.here) n++; return n > 1; }
  get pending(): number { return this.waiting.length; }
  ask(why: Why, only?: number[], t?: number): void { this.waiting.push({ why, only, t }); }
  /** the next hand, if one waits and the table is free */
  next(): boolean {
    const s = this.s; while (s.phase === 'play' && this.waiting.length) {
      const q = this.waiting.shift()!, options = this.w.heroes.map((h) => (h.here && (!q.only || q.only.includes(h.slot)) ? this.hand(h, q.why) : [])); if (!options.some((o) => o.length)) continue;
      const seq = ++this.seq; this.since.fill(seq); s.draft = { seq, why: q.why, options, picked: options.map((o) => (o.length ? null : -1)), t: this.company ? q.t ?? DRAFT.t : -1, more: this.waiting.length }; s.phase = 'draft'; this.w.emit({ e: 'draft', seq }); this.w.emit({ e: 'phase', phase: 'draft' }); return true;
    }
    return false;
  }
  private hand(me: Hand, why: Why): Choice[] { switch (why) { case 'lamp': return this.boons(me, 3); case 'cursed': case 'boss': return this.relics(me, 3); case 'scales': return this.trades(me); case 'start': return this.startHand(me); default: return this.cards(me); } }
  /** one from a list by weight, taken out of it */
  private draw<T extends { w: number }>(l: T[]): T | null { let t = 0; for (const q of l) t += q.w; if (!(t > 0)) return null; let r = this.w.rng.next() * t; for (let i = 0; i < l.length; i++) if ((r -= l[i].w) <= 0) return l.splice(i, 1)[0]; return l.pop() ?? null; }
  private deal(l: Card[], n: number): Choice[] { const out: Choice[] = []; while (out.length < n) { const c = this.draw(l); if (!c) break; out.push(plain(c)); } return out; }
  /** The dark must be deep before a weapon turns into something else, and it does so one at a time: each evolution is an event of the night. */
  ripe(me: Hand): boolean { return this.s.time >= (me.h.evoFrom ?? EVOLVE.from); }
  /** everything that may be dealt at a new level, with weights */
  pool(me: Hand, upgradesOnly = false): Card[] {
    const h = me.h, l: Card[] = [], ban = this.banned[me.slot], luck = Math.max(0.5, h.stats.luck), rare = (r: number): number => (r === 0 ? 1 : Math.min(1.6, [1, 0.75, 0.5, 0.3][r] * luck ** r)), slots = this.rules.slots, ripe = this.ripe(me);
    const uses = new Set<string>(h.weapons.flatMap((o) => WEAPONS[o.id].uses));
    for (const o of h.weapons) { const d = WEAPONS[o.id]; if (o.level < DRAFT.weapon) l.push({ kind: 'weapon', id: o.id, level: o.level + 1, fresh: false, rarity: 0, w: 1.45 }); else if (!o.evolved && ripe && h.passives.some((p) => p.id === d.evo.with)) l.push({ kind: 'evolve', id: o.id, level: 9, fresh: false, rarity: 3, w: 2.5 }); }
    for (const p of h.passives) if (p.level < DRAFT.passive) l.push({ kind: 'passive', id: p.id, level: p.level + 1, fresh: false, rarity: 0, w: 1.1 }); if (upgradesOnly) return l;
    if (h.weapons.length < slots) for (const id of WEAPON_IDS) { const d = WEAPONS[id]; if (!me.kit.weapons.includes(id) || ban.has(id) || h.weapons.some((o) => o.id === id)) continue; l.push({ kind: 'weapon', id, level: 1, fresh: true, rarity: d.rarity, w: d.weight * rare(d.rarity) * (h.weapons.length < 3 ? 0.85 : 0.55) }); }
    if (h.passives.length < slots) for (const id of PASSIVE_IDS) { const d = PASSIVES[id]; if (!me.kit.passives.includes(id) || ban.has(id) || h.passives.some((o) => o.id === id)) continue; const evo = h.weapons.some((o) => WEAPONS[o.id].evo.with === id), of = KEY[id]; l.push({ kind: 'passive', id, level: 1, fresh: true, rarity: d.rarity, w: d.weight * rare(d.rarity) * (evo ? 1 : 0.5) * (!of || uses.has(of) ? 1 : 0.35) }); }
    return l;
  }
  cards(me: Hand): Choice[] {
    const h = me.h, r = this.w.rng, n = this.rules.cards + (me.kit.meta.fourth ? 1 : 0) + (h.relics.includes('deck') ? 1 : 0) + (this.rules.cards >= 3 && r.next() < Math.min(0.45, (h.stats.luck - 1) * 0.5) ? 1 : 0), l = this.pool(me), out: Choice[] = [];
    // the first hands are there to give one a second and a third weapon
    if (h.weapons.length < 2 || (h.weapons.length < 3 && this.s.level > 5)) { const f = l.filter((c) => c.kind === 'weapon' && c.fresh); for (let i = h.weapons.length < 2 ? 2 : 1; i > 0; i--) { const c = this.draw(f); if (c) { out.push(plain(c)); l.splice(l.indexOf(c), 1); } } }
    out.push(...this.deal(l, n - out.length)); r.shuffle(out); if (out.length < 2) { out.push(gold(10)); if (this.rules.jam > 0) out.push({ kind: 'heal', id: 'heal', level: 0, fresh: false, rarity: 0, v: 40 }); } return out;
  }
  private startHand(me: Hand): Choice[] { const n = Math.min(4, Math.max(me.h.hero === 'naal' && me.kit.trait === 1 ? 3 : 0, me.kit.meta.packed ? 1 + me.kit.meta.packed : 0)); return n ? this.deal(PASSIVE_IDS.filter((id) => me.kit.passives.includes(id)).map((id): Card => ({ kind: 'passive', id, level: 1, fresh: true, rarity: PASSIVES[id].rarity, w: PASSIVES[id].weight })), n) : []; }
  boons(me: Hand, n: number): Choice[] { return this.deal(Object.values(BOONS).filter((b) => (b.stacks || !me.boons[b.id]) && (!b.only || b.only(me.h))).map((b): Card => ({ kind: 'boon', id: b.id, level: (me.boons[b.id] ?? 0) + 1, fresh: !me.boons[b.id], rarity: b.rarity, w: b.weight * (b.rarity ? me.h.stats.luck : 1) })), n); }
  relics(me: Hand, n: number): Choice[] { const out = this.deal(Object.values(RELICS).filter((d) => (d.start || me.kit.relics.includes(d.id)) && (this.rules.lives || d.id !== 'loosethread') && !me.h.relics.includes(d.id) && !this.banned[me.slot].has(d.id) && (!d.only || d.only(me.h))).map((d): Card => ({ kind: 'relic', id: d.id, level: 1, fresh: true, rarity: d.rarity, w: [1, 1, 0.7, 0.35][d.rarity] * (d.rarity > 1 ? me.h.stats.luck : 1) })), n); return out.length ? out : [gold(30, 1)]; }
  /** the scales: something for something */
  private trades(me: Hand): Choice[] {
    const h = me.h, r = this.w.rng, out: Choice[] = [], rel = this.relics(me, 1)[0]; if (rel.kind === 'relic') out.push({ ...rel, take: { kind: 'health', v: 0.2 } });
    const up = this.pool(me, true).filter((c) => c.kind === 'weapon' && c.level < DRAFT.weapon), gives: NonNullable<Choice['take']>[] = [...h.passives.filter((p) => p.level > 1).map((p) => ({ kind: 'passive' as const, id: p.id, v: 1 })), ...h.weapons.filter((o) => o.level > 2 && !o.evolved).map((o) => ({ kind: 'weapon' as const, id: o.id, v: 1 }))];
    if (up.length) { const c = r.pick(up), g = gives.filter((q) => q.id !== c.id); if (g.length) out.push({ ...plain(c), level: c.level + 1, take: r.pick(g) }); }
    const b = this.boons(me, 1)[0]; if (b) out.push({ ...b, take: { kind: 'gold', v: Math.max(20, Math.min(120, Math.round(h.gold * 0.4))) } }); if (out.length < 3) out.push({ ...gold(35), take: { kind: 'health', v: 0.1 } }); return out;
  }

  // -------------------------------------------------------------------------------------------- having
  /** hands it over: the one place where anything becomes somebody's own */
  give(me: Hand, c: Choice, quiet = false): void {
    const h = me.h, s = this.s; if (c.take) this.pay(me, c.take);
    switch (c.kind) {
      case 'weapon': { const o = h.weapons.find((q) => q.id === c.id); if (o) o.level = Math.min(DRAFT.weapon, Math.max(o.level + 1, c.level)); else h.weapons.push({ id: c.id as WeaponId, level: Math.max(1, c.level), evolved: false, cd: 0.2, cdMax: 1, damage: 0, kills: 0, a: 0, b: 0 }); break; }
      case 'passive': { const p = h.passives.find((q) => q.id === c.id); if (p) p.level = Math.min(DRAFT.passive, Math.max(p.level + 1, c.level)); else h.passives.push({ id: c.id as PassiveId, level: Math.max(1, c.level) }); break; }
      case 'evolve': { const o = h.weapons.find((q) => q.id === c.id); if (o && !o.evolved) { o.level = DRAFT.weapon; o.evolved = true; h.evoFrom = Math.max(EVOLVE.from, Math.ceil(s.time + EVOLVE.gap)); s.stats.evolved.push(o.id); this.w.emit({ e: 'evolve', by: h.id, weapon: o.id }); } break; }
      case 'relic': if (!h.relics.includes(c.id)) { h.relics.push(c.id); (s.stats.relics ??= []).push(c.id); } break;
      case 'boon': me.boons[c.id] = (me.boons[c.id] ?? 0) + 1; s.stats.boons = (s.stats.boons ?? 0) + 1; break;
      case 'gold': h.gold += c.v ?? 0; break; case 'heal': this.w.healBy(h.id, c.v ?? 30, 'other'); break;
    }
    me.dirty = true; if (s.phase !== 'play') me.refresh(s.level); if (!quiet) this.w.emit({ e: 'pick', by: h.id, choice: { ...c } });
  }
  private pay(me: Hand, t: NonNullable<Choice['take']>): void { const h = me.h; if (t.kind === 'gold') h.gold = Math.max(0, h.gold - t.v); else if (t.kind === 'health') me.owed = 1 - (1 - me.owed) * (1 - t.v); else { const o = t.kind === 'weapon' ? h.weapons.find((q) => q.id === t.id) : h.passives.find((q) => q.id === t.id); if (o) o.level = Math.max(1, o.level - t.v); } }
  /** what a sensible person would take: for bots, for those who run out of time, for levels missed */
  static worth(h: SwarmHero, c: Choice): number {
    let q: number; if (c.kind === 'evolve') q = 100; else if (c.kind === 'weapon') q = c.fresh ? (h.weapons.length < 2 ? 30 : h.weapons.length < 4 ? 14 : 8) : 12 + c.level * 0.9 + (h.weapons[0]?.id === c.id ? 3 : 0);
    else if (c.kind === 'passive') { const evo = h.weapons.some((o) => WEAPONS[o.id].evo.with === c.id && !o.evolved); q = (c.fresh ? (evo ? 13 : 7) : 9 + c.level * 0.5) + (WORTH[c.id as PassiveId] ?? 0); } else if (c.kind === 'relic') q = 10 + c.rarity * 2; else if (c.kind === 'boon') q = 9 + c.rarity * 3; else if (c.kind === 'heal') q = h.hp < h.maxHp * 0.5 ? 20 : 2; else q = 3;
    return c.take ? q - (c.take.kind === 'health' ? 40 * c.take.v : c.take.kind === 'gold' ? 0 : 5) : q;
  }
  static best(h: SwarmHero, l: readonly Choice[]): number { let b = 0, bs = -1e9; for (let i = 0; i < l.length; i++) { const q = Table.worth(h, l[i]); if (q > bs) { bs = q; b = i; } } return b; }
  command(slot: number, c: SwarmCommand): void {
    const s = this.s, me = this.w.heroes[slot], d = s.draft; if (!me) return; const h = me.h;
    if (c.t === 'close') { if (s.chest && c.seq === s.chest.seq && s.chest.t > 0.5 && (slot === s.chest.by || !this.w.heroes[s.chest.by]?.here)) this.clear(); else if (s.shop && c.seq === s.shop.seq && slot === s.shop.by) this.clear(); return; }
    if (c.t === 'buy') { const q = s.shop, o = q?.offers[c.i]; if (!q || c.seq !== q.seq || slot !== q.by || !o || o.price === undefined || o.price < 0) return; if (h.gold < o.price) { this.w.emit({ e: 'denied', by: slot, why: 'gold' }); return; } h.gold -= o.price; this.give(me, o); o.price = -1; return; }
    if (!d || (c.t !== 'pick' && c.t !== 'reroll' && c.t !== 'banish' && c.t !== 'skip')) return; if (d.picked[slot] !== null || c.seq > d.seq || c.seq < this.since[slot]) return; const l = d.options[slot];
    if (c.t === 'pick') { const o = l[c.i]; if (!o) return; d.picked[slot] = c.i; this.give(me, o); }
    else if (c.t === 'skip') { if (d.why === 'level') { if (h.skips <= 0) return; h.skips--; this.onSkip(); } d.picked[slot] = -1; }
    else if (c.t === 'reroll') { if (h.rerolls <= 0 || d.why === 'scales' || !this.rules.rerolls) return; h.rerolls--; s.stats.rerolls = (s.stats.rerolls ?? 0) + 1; d.options[slot] = this.hand(me, d.why); this.fresh(d, slot); }
    else { const o = l[c.i]; if (h.banishes <= 0 || !o || (d.why !== 'level' && d.why !== 'start') || (o.kind !== 'weapon' && o.kind !== 'passive') || !o.fresh) return; h.banishes--; this.banned[slot].add(o.id); const n = this.draw(this.pool(me).filter((q) => !l.some((k) => k.id === q.id && k.kind === q.kind))); if (n) l[c.i] = plain(n); else l.splice(c.i, 1); if (!l.length) l.push(gold(10)); this.fresh(d, slot); }
    if (this.settled(d)) this.clear();
  }
  private fresh(d: SwarmDraft, slot: number): void { d.seq = ++this.seq; this.since[slot] = d.seq; this.w.emit({ e: 'draft', seq: d.seq }); }
  private settled(d: SwarmDraft): boolean { for (let i = 0; i < d.picked.length; i++) if (d.picked[i] === null && this.w.heroes[i]?.here) return false; return true; }
  private clear(): void { const s = this.s; s.draft = null; s.chest = null; s.shop = null; s.phase = 'play'; if (!this.next()) this.w.emit({ e: 'phase', phase: 'play' }); }
  /** real seconds: the world's clock stands still meanwhile */
  step(dt: number): void {
    const s = this.s, d = s.draft; if (d) { if (this.settled(d)) { this.clear(); return; } if (d.t >= 0) { d.t = Math.max(0, d.t - dt); if (d.t <= 0) { for (const h of this.w.heroes) if (h.here && d.picked[h.slot] === null) { const i = Table.best(h.h, d.options[h.slot]); d.picked[h.slot] = i; this.give(h, d.options[h.slot][i]); } this.clear(); } } return; }
    if (s.chest) { s.chest.t += dt; if (s.chest.t > s.chest.dur + (this.company ? 2.5 : 60)) this.clear(); return; } if (s.shop) { s.shop.t += dt; if ((this.company && s.shop.t > 25) || !this.w.heroes[s.shop.by]?.here) this.clear(); return; } this.clear();
  }

  // -------------------------------------------------------------------------------------------- chests and the stall
  chest(slot: number, x: number, z: number, big: boolean): void {
    const s = this.s; if (s.phase !== 'play') { this.w.after(0.05, () => this.chest(slot, x, z, big)); return; } const me = this.w.heroes[slot], r = this.w.rng, luck = me.h.stats.luck, p = r.next(), n = p < (big ? 0.15 : 0.02) * luck ? 5 : big || p < 0.13 * luck ? 3 : 1, prizes: Choice[] = [];
    for (let i = 0; i < n; i++) { const c = this.prize(me); prizes.push(c); this.give(me, c, true); } const g = Math.round((3 + r.next() * 4) * Math.sqrt(n) * (1 + s.time / 900)); this.onGold(g); for (const h of this.w.heroes) if (h !== me && h.here) this.give(h, this.prize(h));
    s.stats.chests++; s.chest = { seq: ++this.seq, by: slot, x, z, prizes, gold: g, t: 0, dur: 2.5 + (n > 1 ? 0.4 * n : 0) }; s.phase = 'chest'; this.w.emit({ e: 'chest', by: slot, n, x, z }); this.w.emit({ e: 'phase', phase: 'chest' });
  }
  private prize(me: Hand): Choice { const l = this.pool(me, true), c = l.find((q) => q.kind === 'evolve') ?? this.draw(l); return c ? plain(c) : gold(8); }
  stall(slot: number): void {
    const me = this.w.heroes[slot], s = this.s, k = (1 - 0.1 * (me.kit.meta.haggle ?? 0)) * (1 + s.time / 900) * (1 + 0.3 * this.bought[slot]++), offers: Choice[] = [], offer = (c: Choice | null | undefined, p: number): void => { if (c) offers.push({ ...plain(c), price: Math.round(p * k) }); };
    const rel = this.relics(me, 1)[0]; if (rel.kind === 'relic') offer(rel, PRICE.relic * (0.8 + rel.rarity * 0.25)); const up = this.pool(me, true), arm = this.draw(up.filter((q) => q.kind !== 'passive')); offer(arm, PRICE.weapon * (arm?.kind === 'evolve' ? 3 : 1)); offer(this.draw(up.filter((q) => q.kind === 'passive')), PRICE.passive);
    const b = this.boons(me, 1)[0]; if (b) offer(b, PRICE.boon * (1 + b.rarity * 0.5)); if (this.rules.jam > 0) offer({ kind: 'heal', id: 'heal', level: 0, fresh: false, rarity: 0, v: Math.round(me.h.maxHp * 0.5) }, PRICE.heal); s.shop = { seq: ++this.seq, by: slot, offers, t: 0 }; s.phase = 'draft'; this.w.emit({ e: 'phase', phase: 'draft' });
  }
}
/** which general number a passive raises: dealt less often to somebody none of whose weapons care */ const KEY: Partial<Record<PassiveId, string>> = { magnifier: 'area', spool: 'amount', bellows: 'reach', candle: 'lasting', mirror: 'crit' };
/** what tends to help */ const WORTH: Partial<Record<PassiveId, number>> = { whetstone: 2, clockwork: 2.5, spool: 3, magnifier: 1.5, patch: 1.5, thimble: 1.5, honey: 1, primer: 1.5, ledger: -3, coat: -4, clover: -1, horseshoe: 0.5, slippers: 0.5, mirror: 1 };
