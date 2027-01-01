/**
 * Two things. `Slips`: what has just happened, along the right edge, and cards to read, two at a time.
 * `SLIPS`: every small note the game ever pins up during a run, in the order in which it may come (docs/round4/controls.md 15.3). `Notebook` walks the list and says which one is up; hints.ts draws it. No other file shows one by itself.
 */
import { BRANCH_LEVEL, EF, HF, TOP_LEVEL, TOWER_IDS, type EnemyId, type GameState, type Hero, type HeroId, type SimEvent, type TowerLevel } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { BOSS_TIP, ENEMIES, HEROES, elementOf, lampCost, priceOf } from '@/content';
import { holds } from '@/content/hand';
import { View, el, h, setText, t } from '../dom';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { pestArt } from '../pests-art';

export class Slips extends View {
  private list: { el: HTMLElement; t: number; key: string }[] = []; /** cards to read: two at a time and never beside a hint, the rest wait their turn */ private held = 0; private queue: { el: HTMLElement; t: number; key: string }[] = [];
  constructor() { super('slips'); this.root.setAttribute('aria-live', 'polite'); }
  protected build(): void { this.list = []; this.queue = []; }
  /** a card to read is up */ get reading(): boolean { return this.cards > 0; }
  private get cards(): number { let n = 0; for (const x of this.list) if (x.el.classList.contains('spec')) n++; return n; }
  add(key: string, node: HTMLElement, secs = 4): void { const same = this.list.find((x) => x.key === key); if (same) { same.t = secs; return; } if (this.list.length >= 4) this.drop(this.list[0]); this.list.push({ el: node, t: secs, key }); this.root.append(node); }
  text(key: string, ico: UiIcon, s: string, secs = 3.2, kind = ''): void { const same = this.list.find((x) => x.key === key)?.el; if (same) { /* the same matter, but perhaps better or worse news by now */ setText(same.lastElementChild as HTMLElement, s); same.className = `slip ${kind}`; same.firstElementChild?.replaceWith(el(icon(ico, 'sm'))); } this.add(key, h('div.slip', { class: kind }, el(icon(ico, 'sm')), h('span', null, s)), secs); }
  private card(key: string, art: string, small: L, title: string, text: string, secs: number): void { const has = (x: { key: string }): boolean => x.key === key; if (this.list.some(has) || this.queue.some(has)) return; this.queue.push({ key, t: secs, el: h('div.slip.spec.pnl.paper', null, h('div.pin', { html: art }), h('div', null, h('small', null, t(small)), h('b', null, title), h('span', null, text))) }); }
  specimen(id: EnemyId): void { const e = ENEMIES[id]; this.card('new' + id, pestArt(id), S.hud.firstSeen, t(e.name), t(e.trait), 7); }
  /** a boss two waves from now, and what to have ready */ omen(id: EnemyId): void { const tip = BOSS_TIP[id]; if (tip) this.card('omen' + id, pestArt(id), S.hud.omen, t(ENEMIES[id].name), t(tip), 9); }
  /** the works of the diorama, the first time they matter */ mechanism(id: string, name: string, desc: string): void { this.card('mech' + id, icon('mech'), S.mech.label, name, desc, 9); }
  private drop(x: { el: HTMLElement }): void { x.el.classList.add('out'); setTimeout(() => x.el.remove(), 200); this.list = this.list.filter((y) => y !== x); }
  /** `hold`: a hint is up, so new cards wait (but not for ever) */
  update(dt: number, hold = false): void {
    for (let i = this.list.length - 1; i >= 0; i--) { const x = this.list[i]; x.t -= dt; if (x.t <= 0) this.drop(x); }
    this.held = hold && this.queue.length ? this.held + dt : 0;
    if (this.queue.length && this.cards < 2 && (!hold || this.held > 14)) { this.held = 0; const x = this.queue.shift()!; this.add(x.key, x.el, x.t); }
  }
}

// ---- the one list ----------------------------------------------------------------------------------------------
export type SlipId = 'move2' | 'aim' | 'grip' | 'plot' | 'build' | 'pour' | 'ready' | 'cast' | 'point' | 'flyer' | 'jam' | 'great' | 'form' | 'lampup' | 'upgrade' | 'lamp' | 'thief' | 'mech' | 'taste' | 'mark1' | 'react1' | 'melee' | 'steady' | 'coins' | 'dash' | 'low' | 'sky' | 'drop' | 'alone' | 'mono1' | 'react6' | 'oldE';
/** What only the screen knows. */
export interface Facts {
  /** nothing may be shown now: cards on the table, a monster's card or a title is up */ quiet: boolean; /** seconds the ability in the hand has been held, 0 = none */ held: number;
  /** there is a point and a plate to put it on */ offers: boolean; /** the two forms are up */ choosing: boolean; /** it stands aside for something else and cannot be read: its clock stops */ waits: boolean; /** 'now' has no preview to speak of, a thumb has no key to put away with */ touch: boolean;
}
/** What has been seen of this player in this run, for the rows below. */
export interface Seen {
  s: GameState; h: Hero; def: LevelDef; f: Facts; calm: boolean; fight: boolean; near: boolean; mine: boolean; old: boolean; walked: number; /** shots somebody has pointed */ shots: number; steady: number; casts: number; great: boolean; raised: number; dashed: boolean; freed: boolean;
  /** the sim time of the last of each, -99 = never */ horn: number; bitten: number; met: number; /** `c` was pressed where one used to build */ oldE: boolean; /** a flyer has been explained, and in which wave */ flew: number; /** waves played by hand with the button mostly up */ idle: number; done(id: SlipId): boolean;
}
export interface SlipRow { id: SlipId; /** finished runs, and islands saved, that must lie behind the player */ runs: number; isles: number; /** first: a chain, each stays until it is done · wave: one new one a wave · free: counted nowhere */ group: 'first' | 'wave' | 'free'; /** seconds it stands at most */ secs?: number; when(e: Seen): boolean; /** it has been done, and needs no more telling */ ok(e: Seen): boolean }
const never = (): boolean => false;
/** who has to walk up to them */ const CLOSE: readonly HeroId[] = ['saga', 'tora', 'ylva', 'ravn'];
/** these speak of the hand itself, and stay while it aims */ export const IN_HAND: readonly string[] = ['cast', 'great', 'drop', 'aim'];
const flyer = (t: EnemyId): boolean => ENEMIES[t].tags.includes('air');
const near = (e: Seen, r: number, f: (x: GameState['enemies'][number]) => boolean = () => true): boolean => e.s.enemies.some((m) => !(m.flags & EF.INSIDE) && f(m) && Math.hypot(m.x - e.h.x, m.z - e.h.z) < r);
/** the kinds of element in what this player has brought, and in what stands there */
const handKinds = (h: Hero): Set<string> => new Set(TOWER_IDS.filter((t) => holds(h.hand, t)).map((t) => elementOf(t)).filter((x) => x !== ''));
const standing = (s: GameState): string[] => s.towers.map((t) => elementOf(t)).filter((x) => x !== '');
const row = (id: SlipId, runs: number, isles: number, when: (e: Seen) => boolean, ok: (e: Seen) => boolean = never, group: SlipRow['group'] = 'wave', secs?: number): SlipRow => ({ id, runs, isles, group, when, ok, ...(secs ? { secs } : {}) });
export const SLIPS: readonly SlipRow[] = [
  row('move2', 0, 0, () => true, (e) => e.walked > 0.4 || e.near || e.mine, 'first'),
  row('grip', 0, 0, (e) => e.old && e.calm, (e) => !e.old, 'first'), row('aim', 0, 0, (e) => !e.old && (e.mine || !e.near), (e) => e.shots >= 3 || e.old, 'first'),
  row('plot', 0, 0, (e) => !e.mine, (e) => e.near || e.mine, 'first'), row('build', 0, 0, (e) => !e.mine && e.near, (e) => e.mine || (e.near && !!e.s.plots[e.h.nearPlot]?.want), 'first'), row('pour', 0, 0, (e) => !e.mine && e.near && !!e.s.plots[e.h.nearPlot]?.want, (e) => e.mine, 'first'),
  row('ready', 0, 0, (e) => e.mine && e.calm && e.s.wave <= 2 && (e.s.buildT > 5 || e.s.buildT < 0), (e) => e.fight, 'first'),
  row('cast', 0, 0, (e) => e.fight && e.h.aR > 0 && (e.h.aN > 0 || e.h.aCd <= 0) && near(e, Math.max(8, e.h.range)), (e) => e.casts > 0),
  row('point', 0, 0, (e) => e.calm && e.f.offers, (e) => e.raised > 0),
  row('flyer', 0, 0, (e) => e.fight && e.s.time - e.horn < 6, never, 'wave', 8),
  row('jam', 0, 0, (e) => e.s.towers.some((t) => t.disabledT > 2), (e) => e.freed),
  row('great', 0, 0, (e) => e.fight && e.h.rR > 0 && e.h.rCharge >= 1, (e) => e.great),
  row('form', 0, 0, (e) => e.f.choosing, (e) => [e.h.aR, e.h.bR, e.h.cR, e.h.rR].some((r) => r >= 3)),
  row('lampup', 0, 0, (e) => e.s.wave >= 3 && e.calm && lampCost(e.s) > 0 && e.s.gold >= lampCost(e.s) - e.s.lamp.poured, (e) => e.s.lamp.level > 0),
  row('upgrade', 0, 0, (e) => e.s.wave >= 2 && e.s.towers.some((t) => t.level < BRANCH_LEVEL - 1 && e.s.gold >= priceOf(e.s, e.h.id, t.type, (t.level + 1) as TowerLevel, '')), (e) => e.s.towers.some((t) => t.level > 1)),
  row('lamp', 0, 0, (e) => e.s.time - e.bitten < 4),
  row('thief', 0, 0, (e) => e.s.enemies.some((m) => m.flags & EF.LOADED)),
  row('mech', 1, 0, (e) => e.def.mechs.some((m) => m.kind === 'interact') && (e.h.nearMech >= 0 || e.s.wave >= 3), (e) => e.s.stats.mechs > 0),
  row('taste', 1, 1, (e) => e.s.towers.some((t) => t.level === BRANCH_LEVEL && e.h.craft[TOWER_IDS.indexOf(t.type)] === 'w'), (e) => e.s.towers.some((t) => t.level === TOP_LEVEL && t.by === e.h.id)),
  row('mark1', 1, 1, (e) => e.fight && e.s.enemies.some((m) => m.mark > 0 && !(m.flags & EF.INSIDE)), never),
  row('react1', 1, 1, (e) => e.done('mark1') && e.s.time - e.met < 5),
  row('melee', 1, 0, (e) => e.fight && CLOSE.includes(e.h.hero)), row('steady', 1, 0, (e) => e.fight && !CLOSE.includes(e.h.hero) && HEROES[e.h.hero].steady && e.s.waveLeft > 3, (e) => e.steady > 2.5),
  row('coins', 1, 0, (e) => e.fight && e.s.pickups.reduce((n, p) => n + (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin') ? p.value : 0), 0) >= 12),
  row('dash', 1, 0, (e) => e.fight && e.s.wave >= 2, (e) => e.dashed),
  row('low', 1, 0, (e) => e.s.enemies.some((m) => m.flags & EF.LOW && flyer(m.type))),
  row('sky', 1, 0, (e) => e.fight && e.done('flyer') && e.flew !== e.s.wave && near(e, 14, (m) => flyer(m.type))),
  row('drop', 1, 0, (e) => !e.f.touch && e.f.held > 2 && e.casts >= 2 && e.done('cast')),
  row('alone', 1, 0, (e) => e.idle >= 2),
  row('mono1', 2, 2, (e) => { const k = standing(e.s), one = new Set(k); return k.length >= 2 && one.size === 1 && handKinds(e.h).size <= 1; }, (e) => e.s.stats.reactions > 0),
  row('react6', 2, 2, (e) => e.s.stats.reactKinds === 63 && e.s.time - e.met < 6),
  row('oldE', 0, 0, (e) => e.old && e.oldE, never, 'free'),
];
/** In the very first run at most so many, beside the chain. */
export const FIRST_MOST = 8;
/** seconds a slip stands before it counts as read, and how often it may come before it is given up */ const READ = 12, TIMES = 3;
export interface Shelf { seen(id: string): boolean; once(id: string): boolean }
/** Which note is up. No DOM: it reads the state, the events and what the screen knows, and keeps to the rules of 15.3. */
export class Notebook {
  cur: SlipId | '' = ''; /** seconds the one that is up has stood */ stood = 0; /** the ones that have come in this run beside the chain, and in which wave */ readonly log: { id: SlipId; wave: number }[] = [];
  private gap = 0.8; private e: Seen; private wave = -1; private shot = 0; private points = -1; private hand = { in: 0, up: 0 }; private old: boolean;
  constructor(private o: { shelf: Shelf; runs: number; isles: number; def: LevelDef; /** the slot of this player */ slot: number }) {
    const S = o.shelf; this.old = ['move', 'ability', 'ult'].some((k) => S.seen('hint:' + k));   // words of the round before this one: this player knows other keys
    this.e = { s: null!, h: null!, def: o.def, f: { quiet: false, held: 0, offers: false, choosing: false, waits: false, touch: false }, calm: true, fight: false, near: false, mine: false, old: this.old, walked: 0, shots: 0, steady: 0, casts: 0, great: false, raised: 0, dashed: false, freed: false, horn: -99, bitten: -99, met: -99, oldE: false, flew: -1, idle: 0, done: (id) => S.seen('hint:' + id) };
  }
  event(v: SimEvent): void {
    const e = this.e, t = e.s?.time ?? 0, me = this.o.slot;
    if (v.e === 'cast' && v.by === me) { e.casts++; if (v.slot === 'r') e.great = true; } else if (v.e === 'rank' && v.by === me) e.raised++; else if (v.e === 'dash' && v.by === me) e.dashed = true; else if (v.e === 'free' && v.by === me) e.freed = true;
    else if (v.e === 'react') e.met = t; else if (v.e === 'lamp' && v.dmg > 0) e.bitten = t; else if ((v.e === 'gate' && v.gate >= this.o.def.paths.length) || (v.e === 'spawn' && flyer(v.type))) { if (t - e.horn > 6) e.horn = t; } else if (v.e === 'waveclear') { const H = this.hand; if (H.in > 6 && H.up / H.in > 0.6) e.idle++; this.hand = { in: 0, up: 0 }; }
  }
  /** `c` where one used to build, and nothing came of it */ tell(id: 'oldE'): void { if (id === 'oldE') this.e.oldE = true; }
  /** "Got it", or it has stood long enough. */ finish(): void { if (this.cur) this.o.shelf.once('hint:' + this.cur); this.hide(1.2); }
  private hide(gap: number): void { this.cur = ''; this.stood = 0; this.gap = gap; }
  private allowed(r: SlipRow, wave: number): boolean {
    if (this.o.runs < r.runs || this.o.isles < r.isles) return false; if (r.group !== 'wave' || this.log.some((x) => x.id === r.id && x.wave === wave)) return true;   // the same one again is no new one
    return !this.log.some((x) => x.wave === wave) && (this.o.runs > 0 || new Set(this.log.map((x) => x.id)).size < FIRST_MOST || this.log.some((x) => x.id === r.id));
  }
  /** One step. What is up afterwards: `cur`. `auto`: the weapon fires by itself, so the button may well be up. */
  update(s: GameState, h: Hero, f: Facts, dt: number, auto = false): void {
    const e = this.e, S = this.o.shelf; e.s = s; e.h = h; e.f = f; e.calm = s.phase === 'build'; e.fight = s.phase === 'wave'; e.near = h.nearPlot >= 0; e.mine = s.towers.length > 0; e.walked += h.moving * dt; if (h.flags & HF.STEADY && e.fight) e.steady += dt;
    if (h.shotT > this.shot) { this.shot = h.shotT; if (h.flags & HF.AIMING) e.shots++; } if (e.fight && near(e, h.range)) { this.hand.in += dt; if (!auto && !(h.flags & HF.AIMING) && s.time - h.shotT > h.shotPeriod * 1.5) this.hand.up += dt; } if (this.points >= 0 && h.points < this.points) e.raised++; this.points = h.points;
    this.wave = e.calm ? s.wave + 1 : s.wave;   // the calm before a wave belongs to it
    const over = s.phase === 'victory' || s.phase === 'defeat', still = f.quiet || over || (f.held > 0 && !IN_HAND.includes(this.cur));
    if (this.cur) {
      const r = SLIPS.find((x) => x.id === this.cur)!; if (over) { if (this.stood > 3 && r.group !== 'first') this.finish(); else this.hide(0.5); return; } if (!f.waits && !still) this.stood += dt; const first = r.group === 'first' && r.id !== 'grip' && r.id !== 'aim';
      if (r.ok(e) && (this.stood > 1 || first)) { S.once('hint:' + this.cur); this.hide(first ? 0.6 : 1.2); return; }
      if (!first && this.stood >= (r.secs ?? READ)) { this.finish(); return; } if (still && f.quiet && !first) { this.hide(0.5); return; } if (!r.when(e) && this.stood > (first ? 0.4 : 4)) { if (!first && this.stood > 6) this.finish(); else this.hide(0.5); } return;
    }
    if (f.quiet || over) return; this.gap -= dt; if (this.gap > 0) return; let chain = true;
    for (const r of SLIPS) {
      if (e.done(r.id) || (f.held > 0 && r.id !== 'drop')) continue; if (r.ok(e)) { S.once('hint:' + r.id); continue; } if (r.group === 'first') { if (!chain) continue; if (!r.when(e)) { if (r.id !== 'grip' && r.id !== 'aim') chain = false; continue; } } else if (!r.when(e) || !this.allowed(r, this.wave)) continue;
      if (r.group === 'wave' && !this.log.some((x) => x.id === r.id && x.wave === this.wave)) { this.log.push({ id: r.id, wave: this.wave }); for (let n = 1; n <= TIMES; n++) { if (!S.once(`hint:${r.id}~${n}`)) continue; if (n === TIMES) S.once('hint:' + r.id); break; } }
      this.cur = r.id; this.stood = 0; if (r.id === 'flyer') e.flew = s.wave; if (r.id === 'oldE') S.once('hint:oldE'); return;
    }
  }
}
