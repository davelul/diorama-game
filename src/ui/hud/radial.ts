/**
 * Building. A leaning label floats above the site you stand at; tap the key to open a ring of choices round it (the ghost shows in the open middle), hold it to pour coins.
 *   tap  = open / choose          hold = pour into what is chosen          walk away = close
 * On free ground the ring is the player's hand, each tower in its own place with its own digit, always. Over a tower that stands: the next level, the two branches, or the awakening; whom it shoots at; and taking it down.
 */
import { BRANCH_LEVEL, ELEMENTS, TOP_LEVEL, TOWER_IDS, type Branch, type Command, type ElementId, type GameState, type Tower, type TowerId, type TowerLevel } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { SAME, TOWERS, describeTower, elementOf, hasSig, priceOf, sameKind, sellValue, signOf, towerName, wakeOf, wayOf, type StatRow } from '@/content';
import { holds } from '@/content/hand';
import { mayWake } from '@/sim/plots';
import type { L } from '@/core/i18n';
import type { Action, By, InputManager } from '@/core/input';
import { skyUi } from '@/view/boards';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { airBadge, icon, playerSign, towerIcon, type UiIcon } from '../icons';
import { MODE_PIC, elementPic } from '../icons/abilities';
import { JAM_ICON } from './edge';
import { free, Plate, capHtml, type PlateWorld } from './plate';
import { richText, uiBus } from '../widgets';

export interface Projected { x: number; y: number; behind: boolean }
export interface PlotPreview { plot: number; tower: TowerId; branch: Branch; level: number }

// ---- what the ring offers, and to whom ------------------------------------------------------------------------
export interface RingItem {
  kind: 'build' | 'up' | 'wake' | 'awake' | 'mode' | 'sell'; tower: TowerId; branch: Branch; /** what it would be afterwards */ level: number; /** what it costs the one who holds the ring, 0 = nothing */ cost: number;
  /** the digit, 0 = it has none */ key: number; /** why it cannot be had */ why?: 'asleep' | 'taken'; /** degrees from the top, clockwise */ ang: number;
}
/** The towers a player has brought, in the order in which they laid them: place in the list + 1 = the digit. Without a list it is the order of the game itself. */
export const inHand = (bits: number, order: readonly TowerId[] = []): TowerId[] => { const own = [...new Set(order)].filter((x) => holds(bits, x)); return [...own, ...TOWER_IDS.filter((x) => holds(bits, x) && !own.includes(x))]; };
/** May this kind stand on that sort of site? */
export const fits = (id: TowerId, plot: 'std' | 'path'): boolean => TOWERS[id].plot === 'both' || TOWERS[id].plot === plot;
/** Everything in the ring over this site for this player, with the prices this player pays. The digits are those of the whole hand: a tower that cannot stand here is left out, and the others keep theirs. */
export function ringItems(s: GameState, plot: number, kind: 'std' | 'path', slot: number, order: readonly TowerId[] = []): RingItem[] {
  const tw = s.towers.find((x) => x.plot === plot), me = s.heroes[slot]; if (!me) return [];
  if (!tw) { const all = inHand(me.hand, order), on = all.filter((id) => fits(id, kind)); return on.map((id, i) => ({ kind: 'build', tower: id, branch: '', level: 1, cost: priceOf(s, slot, id, 1, ''), key: all.indexOf(id) + 1, ang: (i * 360) / on.length })); }
  const out: RingItem[] = [], up = (k: RingItem['kind'], branch: Branch, ang: number, key: number, why?: RingItem['why']): void => { out.push({ kind: k, tower: tw.type, branch, level: tw.level + 1, cost: priceOf(s, slot, tw.type, (tw.level + 1) as TowerLevel, branch), key, ang, ...(why ? { why } : {}) }); };
  if (tw.level < BRANCH_LEVEL - 1) up('up', '', 0, 1); else if (tw.level === BRANCH_LEVEL - 1) { up('up', 'a', -52, 1); up('up', 'b', 52, 2); } else if (tw.level === BRANCH_LEVEL) { const w = mayWake(s, slot, tw); up('wake', tw.branch, 0, 1, w === 'ok' ? undefined : w); } else out.push({ kind: 'awake', tower: tw.type, branch: tw.branch, level: tw.level, cost: 0, key: 0, ang: 0 });
  if (modesOf(tw.type).length > 1) out.push({ kind: 'mode', tower: tw.type, branch: tw.branch, level: tw.level, cost: 0, key: 3, ang: 232 });
  out.push({ kind: 'sell', tower: tw.type, branch: '', level: 0, cost: 0, key: 0, ang: 180 }); return out;
}
export const modesOf = (id: TowerId): readonly number[] => TOWERS[id].modes ?? [];
/** the next thing it can be told to shoot at, or the next element a pylon gives away */
export const nextMode = (id: TowerId, mode: number): number => { const m = modesOf(id); return m[(m.indexOf(mode) + 1) % m.length] ?? 0; };
const modeName = (id: TowerId, mode: number): string => (id === 'pylon' ? t(S.mode.el, { element: t(S.element[ELEMENTS[mode + 1] as ElementId]) }) : t(S.mode.tip, { mode: t(S.mode.pick[mode] ?? S.mode.pick[0]) }));
const modePic = (id: TowerId, mode: number): UiIcon => (id === 'pylon' ? elementPic(ELEMENTS[mode + 1] as ElementId) : MODE_PIC[mode] ?? MODE_PIC[0]);
/** At most so many lines on a plate, and how far it reaches always last. */
export const plateRows = (rows: StatRow[], most = 5): StatRow[] => { const far = rows.filter((r) => r.key === 'range'); return [...rows.filter((r) => r.key !== 'range').slice(0, most - far.length), ...far]; };
/** the numbers a sentence about a tower speaks of, as they are written */
const say = (line: L, v: Readonly<Record<string, number>>, n?: number): string => { const w = (x: number): string => String(Math.round(x * 100) / 100).replace('.', t({ en: '.', no: ',' })); return t(line, Object.fromEntries(Object.entries({ ...v, ...(n === undefined ? {} : { n }) }).map(([k, x]) => [k, w(x)]))); };
const HOLD = 0.2, SELL = 0.65;

interface Item extends RingItem { el: HTMLElement; costEl: HTMLElement }
/** where the longest names may break */
const soft = (s: string): string => s.replace('skytterrede', 'skytter\u00adrede');
export class PlotMenu extends View {
  private shown = false; private seat!: Plate; /** how long the hero has stood here; a plate about a tower is not for passers-by */ private stay = 0; /** where the plate over the build site stands, or null */ get plate(): Plate['at'] | null { return this.shown ? this.seat.at : null; }
  private tag!: HTMLButtonElement; private tagKey!: HTMLElement; private tagHow!: HTMLElement; private tagIco!: HTMLElement; private tagTitle!: HTMLElement; private tagSub!: HTMLElement; private ring!: HTMLElement; private items: Item[] = []; private info!: HTMLElement;
  private hi = -1; private plot = -1; private openPlot = -1; private s: GameState | null = null; /** what it has just been told, until the host has said so */ private told = { plot: -1, mode: 0, t: 0 };
  private heldT = -1; private mustRelease = false; private sellT = 0; private level = 0; private off: () => void; private compact = false; private busy = false;
  constructor(private o: { input: InputManager; slot: number; def: LevelDef; send(c: Command): void; world: PlateWorld; project(x: number, y: number, z: number): Projected; onPreview(p: PlotPreview | null): void; payAtOnce(): boolean; /** the order in which the towers were laid in the hand */ hand(): readonly TowerId[]; /** the two forms of an ability are up, and the digits are theirs while the ring is closed */ choosing(): boolean }) {
    super('plotui'); this.off = o.input.push((slot, a, down, rep, by) => (slot === 0 ? this.handle(a, down, rep, by) : false));
  }
  get open(): boolean { return this.openPlot >= 0; }
  /** put this in MoveInput.pour */
  get pour(): boolean { return this.busy; }
  /** a tower could be built where the hero stands, and nothing is there yet */ get vacant(): boolean { return this.plot >= 0 && !this.tower() && this.canOpen(); }
  protected onDispose(): void { this.off(); this.close(); }

  protected build(): void {
    this.tagKey = h('span.kb'); this.tagHow = h('span.how'); this.tagTitle = h('b'); this.tagSub = h('span.num'); const up = (real: boolean) => (): void => { this.handle('interact', false, false, { real, source: 'touch', code: '' }); };
    this.tag = h<HTMLButtonElement>('button.plottag', { tabindex: -1, on: { pointerdown: (e: PointerEvent) => { e.preventDefault(); this.tag.setPointerCapture(e.pointerId); this.handle('interact', true, false); }, pointerup: up(true), pointercancel: up(false) } }, h('i.fillbar'), (this.tagIco = h('span.tico')), this.tagHow, this.tagKey, h('span.tt', null, this.tagTitle, this.tagSub));
    this.seat = new Plate(this.tag, this.o.world); this.ring = h('div.radial', { role: 'menu' }); this.info = h('div.rinfo.pnl.paper'); this.root.append(this.tag, this.ring, this.info); this.ring.hidden = this.info.hidden = true; this.openPlot = -1;
  }

  // ---- input -------------------------------------------------------------------------------------------------
  private handle(a: Action, down: boolean, rep: boolean, by?: By): boolean {
    const s = this.s; if (!s) return false; const digit = Number(/^slot(\d+)$/.exec(a)?.[1] ?? 0), pad = by?.source === 'pad';
    if (this.open) {
      if (a === 'interact') { if (rep) return true; if (down) this.press(); else this.release(); return true; }
      if (a === 'confirm') return true;
      if (a === 'sell') { const i = this.items.findIndex((x) => x.kind === 'sell'); if (i < 0) return false; if (rep) return true; if (down) { this.setHi(i); this.press(); } else this.release(); return true; }   // held, it takes down at once
      if (!down) return false;
      if (a === 'next' || a === 'prev') { this.move(a === 'next' ? 1 : -1); return true; }
      if (a === 'cancel') { this.close(); uiBus.sound('close'); return true; }
      if (a === 'pause') { this.close(); return false; }     // P and Start pause at once; Esc is 'cancel' first and only closes the ring
      if (a === 'a' || a === 'b' || a === 'c' || a === 'r' || (a === 'attack' && !pad)) { if (rep) return true; this.close(); uiBus.sound('close'); return true; }   // somebody wants to fight: the ring makes way, and nothing goes off by mistake
      if (digit) { const it = this.items.findIndex((x) => x.key === digit); if (rep) return true; if (it >= 0) { this.setHi(it); this.press(); } else if (this.items.some((x) => x.kind === 'build')) this.stranger(digit); return true; }
      return false;
    }
    if (this.plot < 0) return false;
    if (a === 'interact') { if (rep) return true; if (down) this.pressClosed(); else { const tap = this.heldT >= 0 && this.heldT < HOLD && by?.real !== false; this.release(); if (tap && this.canOpen()) this.show(); } return true; }
    // a digit at a free site picks and pours in one go; over a tower 3 tells it whom to shoot at
    if (digit) {
      if (digit < 3 && this.o.choosing()) return false; const tw = this.tower(); if (!down) { this.release(); return true; } if (rep) return true; if (tw) { if (digit === 3 && modesOf(tw.type).length > 1) this.turn(tw); return true; } const id = this.hand()[digit - 1]; if (!id) return false;
      if (!fits(id, this.kind())) { this.stranger(digit); return true; }
      if (this.o.payAtOnce()) this.o.send({ t: 'build', plot: this.plot, tower: id }); else { this.o.send({ t: 'select', plot: this.plot, tower: id }); this.heldT = HOLD; this.mustRelease = false; } return true;
    }
    if (down && !rep && !pad && (a === 'next' || a === 'sell') && this.canOpen() && (a === 'next' || this.tower())) { this.show(); if (a === 'sell') this.handle('sell', true, false); return true; }
    return false;
  }
  private hand(): TowerId[] { return inHand(this.s?.heroes[this.o.slot]?.hand ?? 0, this.o.hand()); }
  private kind(p = this.plot): 'std' | 'path' { return this.o.def.plots[p]?.kind ?? 'std'; }
  /** a tower of the hand that cannot stand here */ private stranger(n: number): void { if (this.hand()[n - 1]) { uiBus.sound('deny'); replay(this.open ? this.ring : this.tag, 'nope'); } }
  private tower(p = this.plot): Tower | undefined { return this.s?.towers.find((x) => x.plot === p); }
  /** what would go up on a free site by the road or on it */ private choice(): TowerId[] { const k = this.kind(); return this.hand().filter((id) => fits(id, k)); }
  private canOpen(): boolean { const p = this.o.def.plots[this.plot]; return !!p && (!!this.tower() || this.choice().length > (p.kind === 'path' ? 1 : 0)); }
  private pressClosed(): void {
    const p = this.o.def.plots[this.plot], st = this.s!.plots?.[this.plot], tw = this.tower(); if (!p) return; this.mustRelease = false; this.heldT = 0; const c = tw ? [] : this.choice();
    if (!tw && !c.length && !st?.want) { this.heldT = -1; uiBus.sound('deny'); replay(this.tag, 'nope'); return; }
    if (!tw && p.kind === 'path' && c.length === 1) { if (!st?.want) this.o.send({ t: 'select', plot: this.plot, tower: c[0] }); if (this.o.payAtOnce()) { this.o.send({ t: 'build', plot: this.plot, tower: c[0] }); this.mustRelease = true; } else this.heldT = HOLD; return; }
    if (!st?.want && (!tw || tw.level >= BRANCH_LEVEL - 1)) { this.show(); this.heldT = -1; }   // a choice, or something large: first look, then pay
  }
  private press(): void {
    const it = this.items[this.hi], s = this.s!; if (!it) return; const plot = this.openPlot;
    if (it.kind === 'mode') { const tw = this.tower(plot); if (tw) this.turn(tw); return; } if (it.kind === 'awake') return; if (it.why) { uiBus.sound('deny'); replay(it.el, 'nope'); replay(this.info, 'nope'); return; }
    if (it.kind === 'sell') { this.sellT = 0.0001; return; }
    const once = this.o.payAtOnce(), poor = s.gold < it.cost;
    if (once) { if (poor) { uiBus.sound('deny'); replay(it.el, 'nope'); replay(this.info, 'nope'); } if (it.kind === 'build') this.o.send(poor ? { t: 'select', plot, tower: it.tower } : { t: 'build', plot, tower: it.tower }); else this.o.send(poor ? { t: 'select', plot, tower: it.tower, branch: it.branch } : { t: 'upgrade', plot, branch: it.branch || undefined }); if (!poor) { uiBus.sound('coin'); this.close(); } return; }
    this.o.send({ t: 'select', plot, tower: it.tower, branch: it.branch || undefined }); uiBus.sound('press'); this.close(); this.plot = plot; this.heldT = HOLD; this.mustRelease = false; this.busy = true;
  }
  /** Whom it shoots at first. Shown at once, for the host needs a moment. */
  private turn(tw: Tower): void { const mode = nextMode(tw.type, this.modeOf(tw)); this.told = { plot: tw.plot, mode, t: 1.2 }; this.o.send({ t: 'mode', plot: tw.plot, mode }); uiBus.sound('tick'); const it = this.items.find((x) => x.kind === 'mode'); if (it && this.open) { this.dressMode(it, tw); replay(it.el, 'turned'); this.setHi(this.items.indexOf(it), true); this.fillInfo(); } else this.turnT = 1.6; }
  /** seconds the plate says whom it shoots at from now on */ private turnT = 0;
  private modeOf(tw: Tower): number { return this.told.t > 0 && this.told.plot === tw.plot ? this.told.mode : tw.mode; }
  private dressMode(it: Item, tw: Tower): void { const m = this.modeOf(tw); setHtml(it.el.querySelector<HTMLElement>('.tok')!, icon(modePic(tw.type, m))); it.el.setAttribute('aria-label', modeName(tw.type, m)); }
  private release(): void {
    if (this.busy && this.heldT < HOLD + 0.35 && !this.mustRelease) replay(this.tag, 'nudge');   // let go too soon: point at "Hold"
    this.heldT = -1; this.busy = false; this.sellT = 0; this.mustRelease = false;
  }
  /** From a click or tap on the site itself in the world. */
  tapped(plot: number): boolean { if (plot !== this.plot) return false; if (this.open) { this.close(); return true; } if (this.canOpen()) { this.show(); return true; } this.pressClosed(); return true; }

  // ---- the ring ----------------------------------------------------------------------------------------------
  private show(): void {
    const s = this.s!, tw = this.tower(), d = this.o.def.plots[this.plot]; if (!d) return; this.openPlot = this.plot; this.items = []; this.hi = -1; this.ring.replaceChildren(h('i.hoop'), h('i.hoop2')); this.level = tw?.level ?? 0; this.compact = innerWidth < 720 || innerHeight < 520;
    for (const r of ringItems(s, this.plot, d.kind, this.o.slot, this.o.hand())) {
      const costEl = h('span.num.cost'), i = this.items.length, num = r.key && this.o.input.device(0) === 'kbm' ? this.o.input.number(0, r.key) : '', W = r.kind === 'wake' || r.kind === 'awake' ? wakeOf(r.tower, r.branch) : null, name = r.kind === 'sell' ? t(S.plot.sell) : r.kind === 'mode' ? '' : W ? `${t(S.wake.level)}: ${t(W.name)}` : r.kind === 'up' ? (r.branch ? t(TOWERS[r.tower][r.branch].name) : t(S.plot.upgrade, { n: r.level })) : t(TOWERS[r.tower].name);
      const e = h('button.ritem', { role: 'menuitem', class: `${r.kind}${r.why ? ' shut' : ''}`, tabindex: -1, 'aria-label': name, 'data-k': `ring-${r.kind}${r.key || ''}`, style: { '--a': `${r.ang}deg`, '--i': i }, on: { pointerenter: (ev: PointerEvent) => { if (ev.pointerType !== 'touch') this.setHi(i); }, pointerdown: (ev: PointerEvent) => { ev.preventDefault(); if (ev.pointerType === 'touch' && this.hi !== i && this.compact && r.kind !== 'mode') { this.setHi(i); return; } e.setPointerCapture(ev.pointerId); this.setHi(i); this.press(); }, pointerup: () => this.release(), pointercancel: () => this.release(), contextmenu: (ev: Event) => ev.preventDefault() } },
        h('span.tok', { html: r.kind === 'sell' ? icon('sell') : r.kind === 'up' && !r.branch ? icon('up') : towerIcon(r.tower, r.branch) }), W ? h('span.tmark', { html: icon(r.why === 'asleep' ? 'asleep' : 'wake', 'sm') }) : null, r.kind === 'build' ? h('span.rair', { html: airBadge({ type: r.tower, level: 1, branch: '' }) }) : null, num.length === 1 ? h('span.hk.num', null, num) : null, costEl);
      const it: Item = { ...r, el: e, costEl }; this.items.push(it); this.ring.append(e); if (r.kind === 'mode' && tw) this.dressMode(it, tw);
    }
    setClass(this.ring, 'few', !!tw); setClass(this.ring, 'skyward', !tw && this.skyward(s)); this.ring.hidden = false; replay(this.ring, 'show'); uiBus.sound('open'); this.o.input.camLock.add(0);
    const st = s.plots?.[this.openPlot]; let first = tw ? 0 : this.items.findIndex((x) => x.tower === st?.want); if (first < 0) first = this.items.findIndex((x) => x.cost <= s.gold); this.setHi(Math.max(0, first), true); this.place(); this.costs(s);
  }
  /** something with wings is on its way and nothing that stands reaches it: the ones that do stand out (monsters.md 12.8) */
  private skyward(s: GameState): boolean { return skyUi.routes.length > 0 && !s.towers.some((x) => TOWERS[x.type].air || (x.branch && TOWERS[x.type][x.branch].air)); }
  close(): void { if (this.openPlot < 0) return; this.root.parentElement?.classList.remove('crowd', 'crowdr'); this.openPlot = -1; this.hi = -1; this.items = []; this.ring.hidden = this.info.hidden = true; this.sellT = 0; this.o.input.camLock.delete(0); this.o.onPreview(null); }
  private move(d: number): void { const n = this.items.length, by = [...this.items.keys()].sort((a, b) => ((this.items[a].ang + 360) % 360) - ((this.items[b].ang + 360) % 360)); this.setHi(by[(by.indexOf(this.hi) + d + n) % n]); }
  private setHi(i: number, quiet = false): void {
    if (i === this.hi || !this.items[i]) return; this.hi = i; this.sellT = 0; const it = this.items[i]; this.items.forEach((x, k) => setClass(x.el, 'hi', k === i)); if (!quiet) uiBus.sound('dial');
    this.o.onPreview(it.kind === 'build' || it.kind === 'up' || (it.kind === 'wake' && !it.why) ? { plot: this.openPlot, tower: it.tower, branch: it.branch, level: it.level } : null); this.fillInfo();
  }
  /** Three marks that say at a glance what it is good for: how high it reaches, where it may stand, and its element. */
  private badges(id: TowerId, branch: Branch, level: number): HTMLElement {
    const d = TOWERS[id], e = elementOf({ type: id, branch, level: level as TowerLevel, lent: 0 }), up = (branch && level >= BRANCH_LEVEL ? d[branch].air : undefined) ?? d.air, down = (branch && level >= BRANCH_LEVEL ? d[branch].ground : undefined) ?? d.ground, A = S.plot.reach;
    return h('p.bdg', null, up || down ? h('span', { class: up ? 'sky' : '' }, (() => { const b = airBadge({ type: id, branch, level: level as TowerLevel }); return b ? el(b) : null; })(), t(up && down ? A.both : up ? A.air : A.ground)) : null, h('span', null, el(icon(d.plot === 'path' ? 'onroad' : 'byroad', 'sm')), t(S.plot[d.plot])), e ? h('span', { class: `e-${e}` }, el(icon(elementPic(e), 'sm')), t(S.element[e])) : null);
  }
  /** whose it is and how it was built: what the owner has learned about this kind */
  private craft(id: TowerId, craft: number): Node[] { const w = wayOf(craft), D = TOWERS[id]; return ([1, 2] as const).filter((i) => w & i).map((i) => { const W = D.ways[i - 1]; return h('p.sigway', null, h('b', null, t(W.name) + '. '), say(W.desc, { ...W.v, ...(w === 3 ? {} : W.less ?? {}) })); }); }
  private owner(by: number): string { const x = this.s?.heroes[by]; return !x || this.s!.heroes.length < 2 ? '' : by === this.o.slot ? t(S.plot.mine) : t(S.plot.theirs, { name: x.name || '' }); }
  /** What this choice does, in numbers. Level 3 to 4 is a real fork, so both roads stand side by side in one table. */
  private card(it: Item): (Node | null)[] {
    const s = this.s!, d = TOWERS[it.tower], tw = this.tower(this.openPlot), p = this.o.def.plots[this.openPlot], me = s.heroes[this.o.slot]; const price = (n: number): Node => h('span.num.big', null, h('span', { html: icon('coin', 'sm') }), n), head = (ic: string, small: string, name: string, cost: number | null): Node => h('div.rh', null, h('span.rico', { html: ic }), h('div', null, h('p.role', null, small), h('h3', null, name)), cost === null ? null : price(cost)), own = tw ? this.owner(tw.by) : '';
    if (it.kind === 'sell') return [head(icon('sell'), t(d.name), t(S.plot.sell), null), h('p', null, t(S.plot.refund, { n: tw ? sellValue(s, tw) : 0 })), h('p.rfoot', null, richText(t(S.plot.sellHold), { key: capHtml(this.o.input.glyph(0, 'interact')) }))];
    if (it.kind === 'mode' && tw) { const now = this.modeOf(tw); return [h('p.role', null, t(towerName(tw.type, tw.level, tw.branch))), h('h3', null, modeName(tw.type, now)), h('div.modes', null, modesOf(tw.type).map((m) => h('span', { class: m === now ? 'on' : '' }, el(icon(modePic(tw.type, m))), tw.type === 'pylon' ? t(S.element[ELEMENTS[m + 1] as ElementId]) : t(S.mode.pick[m]))))]; }
    if ((it.kind === 'wake' || it.kind === 'awake') && tw) {
      const W = wakeOf(it.tower, it.branch), sign = me?.craft[TOWER_IDS.indexOf(it.tower)] ?? '0', craft = it.kind === 'awake' ? tw.craft : signOf(me?.craft ?? '', it.tower), mine = s.towers.find((x) => x !== tw && x.level >= TOP_LEVEL && x.by === this.o.slot), why = it.why === 'asleep' ? t(S.wake.asleep) : it.why === 'taken' ? ((me?.buy ?? 0) & 4 ? t(S.wake.takenTwo) : mine ? t(S.wake.taken, { tower: t(towerName(mine.type, mine.level, mine.branch)) }) : t(S.wake.takenSoon, { tower: t(TOWERS[this.waking() ?? it.tower].name) })) : '', by = it.kind === 'awake' && s.heroes.length > 1 && s.heroes[tw.by] && tw.by !== this.o.slot ? t(S.wake.by, { name: s.heroes[tw.by].name }) : own;
      return [head(towerIcon(it.tower, it.branch), t(S.wake.level), t(W.name), it.cost || null), it.kind === 'wake' && !it.why && sign === 'w' ? h('p.taste', null, h('b', null, t(S.wake.taste)), h('span', null, t(S.wake.tasteOnce))) : null, h('p', null, say(W.desc, W.v, W.every)), hasSig(craft) ? h('p.sigway', null, t(d.sig)) : null,
        it.kind === 'awake' ? h('p.rfoot.good', null, tw.act >= 1 ? t(S.wake.ready) : t(S.wake.next, { n: Math.max(1, Math.ceil((1 - tw.act) * W.every)) })) : h('p.rfoot', null, t(S.wake.stronger)), why ? h('p.rfoot.lk', null, why) : null, by ? h('p.rfoot', null, by) : null];
    }
    if (it.kind === 'build') {
      const rows = plateRows(describeTower(it.tower, 1, '')), craft = signOf(me?.craft ?? '', it.tower);
      return [head(towerIcon(it.tower), t(d.role), t(d.name), it.cost), this.badges(it.tower, '', 1), h('p', null, t(d.desc)), h('dl.rows', null, rows.map((r) => h('div', null, h('dt', null, t(r.label)), h('dd.num', null, t(r.value))))), ...this.craft(it.tower, craft), ...this.dear(it.tower, '', SAME.build), p?.bonus === 'high' ? h('p.rfoot.good', null, t(S.plot.high)) : null, h('p.rfoot', null, t(S.plot.later, { a: t(d.a.name), b: t(d.b.name) }))];
    }
    if (!it.branch) { const rows = plateRows(describeTower(it.tower, this.level, '', { level: this.level + 1, branch: '' })); return [head(towerIcon(it.tower), t(S.plot.upgrade, { n: this.level + 1 }), t(d.name), it.cost), h('dl.rows', null, rows.map((r) => { const ch = r.next && t(r.next) !== t(r.value), up = (r.better ?? 0) > 0; return h('div', { class: ch ? (up ? 'up' : r.better ? 'dn' : 'ch') : '' }, h('dt', null, t(r.label)), h('dd.num', null, ch ? [h('span.old', null, t(r.value)), h('span.arr', null, '→'), t(r.next!)] : t(r.value))); })), ...(tw ? this.craft(it.tower, tw.craft) : []), this.level === 2 ? h('p.rfoot', null, t(S.plot.later, { a: t(d.a.name), b: t(d.b.name) })) : null, own ? h('p.rfoot', null, own) : null]; }
    const A = describeTower(it.tower, 3, '', { level: 4, branch: 'a' }), B = describeTower(it.tower, 3, '', { level: 4, branch: 'b' }), all = [...new Map([...A, ...B].map((r) => [r.key, r])).values()], keys = plateRows(all, 6).map((r) => r.key); const cell = (r: StatRow | undefined, on: boolean): Node => { const ch = r?.next && t(r.next) !== t(r.value); return h('td.num', { class: `${on ? 'on ' : ''}${ch ? ((r!.better ?? 0) > 0 ? 'up' : r!.better ? 'dn' : 'ch') : ''}` }, r ? t(r.next ?? r.value) : '–'); };
    const on = it.branch, cost = (b: Branch): number => priceOf(s, this.o.slot, it.tower, BRANCH_LEVEL, b);
    return [h('p.role', null, t(S.plot.branch)), h('table.cmp', null, h('thead', null, h('tr', null, h('td'), h('th.now', { scope: 'col' }, h('span.rico', { html: towerIcon(it.tower) }), h('b', null, t(S.plot.now))), (['a', 'b'] as const).map((b) => h('th', { scope: 'col', class: on === b ? 'on' : '' }, h('span.rico', { html: towerIcon(it.tower, b) }), h('b', { style: { '--n': Math.max(...soft(t(d[b].name)).split(/[ \u00ad-]/).map((w) => w.length)) } }, soft(t(d[b].name))), tw ? price(cost(b)) : null)))),
      h('tbody', null, keys.map((k) => { const a = A.find((r) => r.key === k), b = B.find((r) => r.key === k); return h('tr', null, h('th', { scope: 'row' }, t((a ?? b)!.label)), h('td.num.now', null, a && a.value ? t(a.value) : '–'), cell(a, on === 'a'), cell(b, on === 'b')); }))), h('p.waydesc', null, t(d[on].desc)), ...this.dear(it.tower, on, SAME.expert)];
  }
  /** the one this player is already paying for */ private waking(): TowerId | null { const s = this.s!, i = s.plots.findIndex((p, k) => k !== this.openPlot && p.up && p.by === this.o.slot && p.poured > 0 && this.tower(k)?.level === BRANCH_LEVEL); return i < 0 ? null : this.tower(i)!.type; }
  /** why it costs more than last time */
  private dear(tower: TowerId, b: Branch, share: number): Node[] { const n = sameKind(this.s!, tower, b); return n ? [h('p.rfoot.dear', null, t(S.plot.same, { n: n + 1, p: Math.round(n * share * 100) }))] : []; }
  private fillInfo(): void { const it = this.items[this.hi]; if (!it) return; this.info.hidden = false; this.info.replaceChildren(...this.card(it).filter((x): x is Node => !!x)); setClass(this.info, 'wide', it.kind === 'up' && !!it.branch); this.infoSig = this.sigOf(it); this.place(); }
  /** what may change on the card while it lies there */ private infoSig = ''; private sigOf(it: Item): string { const tw = this.tower(this.openPlot); return it.kind === 'awake' && tw ? `${Math.ceil((1 - tw.act) * wakeOf(tw.type, tw.branch).every)}` : `${it.cost}|${it.why ?? ''}`; }
  private place(): void {
    const p = this.o.def.plots[this.openPlot]; if (!p) return; const c = this.o.project(p.x, this.o.def.height(p.x, p.z) + 0.8, p.z); const rem = parseFloat(document.documentElement.style.fontSize) || 16; const R = (this.compact ? 7.9 : 9.4) * rem;
    const W = innerWidth, H = innerHeight, portrait = this.compact && W < H, wide = this.info.classList.contains('wide'), room = ((this.compact ? 10.6 : 12.6) + (wide ? 24 : 18) + 0.6) * rem /* .rinfo in hud.css */; const pad = R + 2.3 * rem; let x = Math.max(pad, Math.min(W - pad, c.x)); const y = Math.max(R + (portrait ? 96 : 2.3 * rem), Math.min(H - R - (portrait ? H * 0.26 : 3.1 * rem), c.y));
    const left = x > W * 0.5; if (!portrait) x = left ? Math.max(x, room) : Math.min(x, W - room);
    this.root.style.setProperty('--x', `${Math.round(x)}px`); this.root.style.setProperty('--y', `${Math.round(y)}px`); setClass(this.root, 'compact', this.compact); setClass(this.root, 'portrait', portrait); setClass(this.info, 'left', left);
    if (portrait) return; const iw = this.info.offsetWidth, ih = this.info.offsetHeight / 2, a = left ? x - R - 3.2 * rem - iw : x + R + 3.2 * rem, b = a + iw;   // the card keeps clear of the Lamp's number, the wave box and the abilities, as far as the height allows
    let [lo, hi] = free(this.o.world.panels(), a, b, H, 0.625 * rem); setClass(this.root.parentElement!, 'crowd', a < 20 * rem && hi - lo < ih * 2); setClass(this.root.parentElement!, 'crowdr', b > W - 20 * rem && hi - lo < ih * 2); if (hi - lo < ih * 2) { hi = H - 0.5 * rem; lo = Math.min(lo, hi - ih * 2); }
    this.root.style.setProperty('--iy', `${Math.round(Math.max(lo + ih, Math.min(hi - ih, y)))}px`);
  }
  private costs(s: GameState): void {
    const d = this.o.def.plots[this.openPlot], now = d ? ringItems(s, this.openPlot, d.kind, this.o.slot, this.o.hand()) : [];
    this.items.forEach((it, i) => { const n = now[i]; if (n && n.kind === it.kind && n.tower === it.tower) { it.cost = n.cost; if (n.why !== it.why) { it.why = n.why; setClass(it.el, 'shut', !!it.why); } } if (it.kind === 'sell') { const tw = this.tower(this.openPlot); setText(it.costEl, tw ? `+${sellValue(s, tw)}` : ''); } else if (it.kind === 'mode') { const tw = this.tower(this.openPlot); if (tw) this.dressMode(it, tw); } else { setText(it.costEl, it.cost || ''); setClass(it.el, 'poor', !!it.cost && s.gold < it.cost); } });
    const it = this.items[this.hi]; if (it && this.sigOf(it) !== this.infoSig) this.fillInfo();
  }

  // ---- frame -------------------------------------------------------------------------------------------------
  update(s: GameState, dt: number): void {
    this.s = s; const me = s.heroes[this.o.slot]; const near = me && me.state === 'alive' && s.phase !== 'victory' && s.phase !== 'defeat' && !s.draft ? me.nearPlot : -1;
    if (near !== this.plot) { if (this.open && near !== this.openPlot) this.close(); this.plot = near; this.busy = false; this.heldT = -1; this.turnT = 0; this.stay = 0; }
    const tw = this.tower(), st = s.plots?.[this.plot]; this.turnT = Math.max(0, this.turnT - dt); if (this.told.t > 0 && ((this.told.t -= dt) <= 0 || this.tower(this.told.plot)?.mode === this.told.mode)) this.told.t = 0;
    if (this.open) {
      if ((tw?.level ?? 0) !== this.level) { this.close(); this.mustRelease = true; }
      else {
        const aim = this.o.input.aim(0); if (Math.hypot(aim.x, aim.y) > 0.5) { const a = (Math.atan2(aim.x, -aim.y) * 180) / Math.PI; let b = 999, bi = -1; this.items.forEach((x, i) => { let d = Math.abs(((x.ang - a + 540) % 360) - 180); if (x.why) d += 8; if (d < b) { b = d; bi = i; } }); if (bi >= 0) this.setHi(bi); }
        if (this.sellT > 0) { this.sellT += dt; if (this.sellT >= SELL) { this.o.send({ t: 'sell', plot: this.openPlot }); uiBus.sound('stamp'); this.close(); } }
        if (this.open) { setVar(this.ring, '--sell', q(this.sellT / SELL)); this.costs(s); this.place(); }
      }
    }
    // pouring: only while held, and never on into the next thing after one is finished
    const lvl = this.plot * 10 + (tw?.level ?? 0); if (lvl !== this.sigLvl) { if (this.sigLvl >= 0 && Math.floor(this.sigLvl / 10) === this.plot && this.busy) { this.mustRelease = true; } this.sigLvl = lvl; }
    if (this.heldT >= 0) this.heldT += dt;
    const target = this.plot >= 0 && !this.open && (st?.want || (tw && tw.level < BRANCH_LEVEL - 1));
    this.busy = !!target && this.heldT >= HOLD && !this.mustRelease && !this.o.payAtOnce(); if (this.heldT >= HOLD && this.o.payAtOnce() && target && !this.mustRelease) { this.mustRelease = true; if (tw) this.o.send({ t: 'upgrade', plot: this.plot, branch: st?.branch || undefined }); else if (st?.want) this.o.send({ t: 'build', plot: this.plot, tower: st.want }); }
    this.stay = this.heldT >= 0 || this.busy ? 0.45 : Math.max(0, Math.min(0.45, this.stay + ((me?.moving ?? 0) < 0.25 ? dt : -1.5 * dt))); this.updateTag(s, dt, tw);
  }
  private sigLvl = -1;
  private updateTag(s: GameState, dt: number, tw?: Tower): void {
    const p = this.o.def.plots[this.plot]; const showTag = !!p && !this.open && ((!tw && s.phase === 'build') || this.stay > (this.shown ? 0 : 0.15)); setHidden(this.tag, !showTag); this.shown = showTag; if (!showTag || !p) { this.seat.rest(); return; }
    const st = s.plots?.[this.plot], me = this.o.slot, c = this.o.project(p.x, this.o.def.height(p.x, p.z) + (tw ? 4.4 : 1.9), p.z), want = st?.want, next = (b: Branch = ''): number => (tw ? priceOf(s, me, tw.type, (tw.level + 1) as TowerLevel, b) : 0), can = tw || want ? [] : this.choice(), one = p.kind === 'path' && can.length === 1 ? can[0] : null, sleeps = tw?.level === BRANCH_LEVEL && !want && mayWake(s, me, tw) === 'ok';
    const cost = want ? st!.cost : tw && tw.level < BRANCH_LEVEL - 1 ? next() : sleeps ? next(tw.branch) : one ? priceOf(s, me, one, 1, '') : 0, poured = st?.poured ?? 0, dry = !tw && !want && !can.length, whole = tw ? t(towerName(tw.type, tw.level, tw.branch)) : '', other = want && st!.by >= 0 && st!.by !== me && s.heroes.length > 1 ? st!.by : -1;
    setHtml(this.tagKey, dry ? '' : capHtml(this.o.input.glyph(0, 'interact'))); let title: string, sub = '';
    if (tw && tw.disabledT > 0) { title = t(S.jam[tw.jam || 'knock']); sub = t(S.plot.jammed, { n: Math.ceil(tw.disabledT) }); }
    else if (this.turnT > 0 && tw) title = modeName(tw.type, this.modeOf(tw));
    else if (want && !st!.up) title = t(TOWERS[want].name); else if (tw) title = sleeps || (want && tw.level === BRANCH_LEVEL) ? t(wakeOf(tw.type, tw.branch).name) : want && st!.branch ? t(TOWERS[tw.type][st!.branch].name) : tw.level < BRANCH_LEVEL - 1 ? t(S.plot.upgrade, { n: tw.level + 1 }) : tw.level === BRANCH_LEVEL - 1 ? t(S.plot.choose) : whole; else title = one ? t(TOWERS[one].name) : dry ? t(p.kind === 'path' ? S.denied.road : S.plot.build) : t(S.plot.build);
    const stuck = !!tw && tw.disabledT > 0 && !this.busy, said = this.turnT > 0 && !!tw; setHtml(this.tagIco, stuck ? icon(JAM_ICON[tw!.jam || 'knock'], 'sm') : said ? icon(modePic(tw!.type, this.modeOf(tw!)), 'sm') : want && !st!.up ? towerIcon(want, '', 'sm') : tw && cost ? icon(tw.level === BRANCH_LEVEL ? 'wake' : 'up', 'sm') : ''); setClass(this.tag, 'stuck', stuck); if (cost && !stuck && !said) sub = `${icon('coin', 'sm')}${poured > 0 || this.busy ? `${Math.floor(poured)} / ${cost}` : cost}${other >= 0 ? playerSign(other) : ''}`;
    setText(this.tagHow, cost && !stuck && !said && s.gold > 0 && !sleeps ? t(this.o.payAtOnce() ? S.plot.pay : S.plot.hold) : ''); setClass(this.tag, 'dry', dry); setClass(this.tag, 'dawn', sleeps || (!!want && tw?.level === BRANCH_LEVEL)); this.tag.title = other >= 0 ? t(S.plot.order, { name: s.heroes[other].name }) : '';
    setText(this.tagTitle, title); setHtml(this.tagSub, sub); setClass(this.tag, 'poor', cost > 0 && s.gold < cost - poured); setClass(this.tag, 'pouring', this.busy); setVar(this.tag, '--f', q(cost ? poured / cost : 0, 200)); this.seat.place(c.x, c.y, s.heroes[me], dt);
  }
}
