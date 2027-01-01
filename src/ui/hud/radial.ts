/**
 * Building. A leaning label floats above the plot you stand at; tap the key to open a ring of choices around the plot
 * (the 3D ghost shows in the open centre), hold it to pour coins.
 *   tap  = open / choose          hold = pour into what is chosen          walk away = close
 */
import type { Branch, Command, GameState, Tower, TowerId, TowerLevel } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { SAME, TOWERS, describeTower, sameKind, priceOf, sellValue, TOWER_AFTER, towerDesc, towerName, towersBuilt } from '@/content';
import { holds } from '@/content/hand';
import type { Action, InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon, towerIcon } from '../icons';
import { JAM_ICON } from './edge';
import { Plate, type PlateWorld } from './plate';
import { glyphHtml, richText, uiBus } from '../widgets';

export interface Projected { x: number; y: number; behind: boolean }
export interface PlotPreview { plot: number; tower: TowerId; branch: Branch; level: number }
interface Item { kind: 'build' | 'up' | 'sell'; tower: TowerId; branch: Branch; cost: number; locked?: string; ang: number; el: HTMLElement; costEl: HTMLElement; key: number }
/** what the ring offers on ordinary ground. The ones a player has not brought are shown, but closed. */
const std = (): TowerId[] => towersBuilt().filter((x) => x !== 'pins' && TOWER_AFTER[x] !== undefined);
const HOLD = 0.2, SELL = 0.65;

/** where the longest names may break */
const soft = (s: string): string => s.replace('skytterrede', 'skytter\u00adrede');
export class PlotMenu extends View {
  private shown = false; private seat!: Plate; /** how long the hero has stood here; a plate about a tower is not for passers-by */ private stay = 0; /** where the plate over the build site stands, or null */ get plate(): Plate['at'] | null { return this.shown ? this.seat.at : null; }
  private tag!: HTMLButtonElement; private tagKey!: HTMLElement; private tagHow!: HTMLElement; private tagIco!: HTMLElement; private tagTitle!: HTMLElement; private tagSub!: HTMLElement; private ring!: HTMLElement; private items: Item[] = []; private info!: HTMLElement;
  private hi = -1; private plot = -1; private openPlot = -1; private sig = ''; private s: GameState | null = null;
  private heldT = -1; private mustRelease = false; private sellT = 0; private level = 0; private off: () => void; private compact = false; private busy = false;
  constructor(private o: { input: InputManager; slot: number; def: LevelDef; send(c: Command): void; world: PlateWorld; project(x: number, y: number, z: number): Projected; onPreview(p: PlotPreview | null): void; payAtOnce(): boolean }) {
    super('plotui'); this.off = o.input.push((slot, a, down, rep) => (slot === 0 ? this.handle(a, down, rep) : false));
  }
  get open(): boolean { return this.openPlot >= 0; }
  /** put this in MoveInput.pour */
  get pour(): boolean { return this.busy; }
  protected onDispose(): void { this.off(); this.close(); }

  protected build(): void {
    this.tagKey = h('span.kb'); this.tagHow = h('span.how'); this.tagTitle = h('b'); this.tagSub = h('span.num');
    this.tag = h<HTMLButtonElement>('button.plottag', { tabindex: -1, on: { pointerdown: (e: PointerEvent) => { e.preventDefault(); this.tag.setPointerCapture(e.pointerId); this.handle('interact', true, false); }, pointerup: () => this.handle('interact', false, false), pointercancel: () => this.handle('interact', false, false) } }, h('i.fillbar'), (this.tagIco = h('span.tico')), this.tagHow, this.tagKey, h('span.tt', null, this.tagTitle, this.tagSub));
    this.seat = new Plate(this.tag, this.o.world); this.ring = h('div.radial', { role: 'menu' }); this.info = h('div.rinfo.pnl.paper'); this.root.append(this.tag, this.ring, this.info); this.ring.hidden = this.info.hidden = true; this.sig = ''; this.openPlot = -1;
  }

  // ---- input -------------------------------------------------------------------------------------------------
  private handle(a: Action, down: boolean, rep: boolean): boolean {
    const s = this.s; if (!s) return false;
    if (this.open) {
      if (a === 'interact') { if (rep) return true; if (down) this.press(); else this.release(); return true; }
      if (a === 'confirm') return true;
      if (a === 'sell') { const i = this.items.findIndex((x) => x.kind === 'sell'); if (i < 0) return false; if (rep) return true; if (down) { this.setHi(i); this.press(); } else this.release(); return true; }   // held, it takes down at once
      if (!down) return false;
      if (a === 'next' || a === 'prev') { this.move(a === 'next' ? 1 : -1); return true; }
      if (a === 'cancel') { this.close(); uiBus.sound('close'); return true; }
      if (a === 'pause') { this.close(); return false; }     // P and Start pause at once; Esc is 'cancel' first and only closes the hoop
      const m = /^slot(\d+)$/.exec(a); if (m) { const it = this.items.findIndex((x) => x.key === Number(m[1])); if (it >= 0 && !rep) { this.setHi(it); this.press(); } return true; }
      return false;
    }
    if (this.plot < 0) return false;
    if (a === 'interact') { if (rep) return true; if (down) this.pressClosed(); else { const tap = this.heldT >= 0 && this.heldT < HOLD; this.release(); if (tap && this.canOpen()) this.show(); } return true; }
    // a number key at an empty plot picks and pours in one go
    const d = /^slot(\d+)$/.exec(a); if (d) { const p = this.o.def.plots[this.plot]; const id = std()[Number(d[1]) - 1]; if (!down) { this.release(); return true; } if (rep || !id || p.kind !== 'std' || this.tower()) return !!rep; if (!this.has(s, id)) { uiBus.sound('deny'); return true; } if (this.o.payAtOnce()) this.o.send({ t: 'build', plot: this.plot, tower: id }); else { this.o.send({ t: 'select', plot: this.plot, tower: id }); this.heldT = HOLD; this.mustRelease = false; } return true; }
    if (down && !rep && (a === 'next' || a === 'sell') && this.canOpen()) { this.show(); if (a === 'sell') this.handle('sell', true, false); return true; }
    return false;
  }
  /** what the next step costs whoever holds this ring: the same question the host asks (priceOf) */
  private cost(s: GameState, type: TowerId, tw?: Tower, branch: Branch = ''): number { return priceOf(s, this.o.slot, type, ((tw?.level ?? 0) + 1) as TowerLevel, branch); }
  /** did this player bring it along? */ private has(s: GameState, id: TowerId): boolean { return holds(s.heroes[this.o.slot]?.hand ?? 0, id); }
  private tower(p = this.plot): Tower | undefined { return this.s?.towers.find((x) => x.plot === p); }
  private canOpen(): boolean { const p = this.o.def.plots[this.plot]; return !!p && (p.kind === 'std' || !!this.tower()); }
  private pressClosed(): void {
    const s = this.s!, p = this.o.def.plots[this.plot], st = s.plots?.[this.plot], tw = this.tower(); if (!p) return;
    this.mustRelease = false; this.heldT = 0;
    if (!tw && p.kind === 'path') { if (!st?.want) this.o.send({ t: 'select', plot: this.plot, tower: 'pins' }); if (this.o.payAtOnce()) { this.o.send({ t: 'build', plot: this.plot, tower: 'pins' }); this.mustRelease = true; } else this.heldT = HOLD; return; }
    if (!tw && !st?.want) { this.show(); this.heldT = -1; return; }
    if (tw && tw.level === 3 && !st?.want) { this.show(); this.heldT = -1; }
  }
  private press(): void {
    const it = this.items[this.hi], s = this.s!; if (!it) return; const plot = this.openPlot;
    if (it.locked) { uiBus.sound('deny'); replay(it.el, 'nope'); return; }
    if (it.kind === 'sell') { this.sellT = 0.0001; return; }
    const once = this.o.payAtOnce(); const poor = s.gold < it.cost;
    if (once) { if (poor) { uiBus.sound('deny'); replay(it.el, 'nope'); replay(this.info, 'nope'); } if (it.kind === 'build') this.o.send(poor ? { t: 'select', plot, tower: it.tower } : { t: 'build', plot, tower: it.tower }); else this.o.send(poor ? { t: 'select', plot, tower: it.tower, branch: it.branch } : { t: 'upgrade', plot, branch: it.branch || undefined }); if (!poor) { uiBus.sound('coin'); this.close(); } return; }
    this.o.send({ t: 'select', plot, tower: it.tower, branch: it.branch || undefined }); uiBus.sound('press'); this.close(); this.plot = plot; this.heldT = HOLD; this.mustRelease = false; this.busy = true;
  }
  private release(): void {
    if (this.busy && this.heldT < HOLD + 0.35 && !this.mustRelease) replay(this.tag, 'nudge');   // let go too soon: point at "Hold"
    this.heldT = -1; this.busy = false; this.sellT = 0; this.mustRelease = false;
  }
  /** From a click or tap on the plot itself in the world. */
  tapped(plot: number): boolean { if (plot !== this.plot) return false; if (this.open) { this.close(); return true; } if (this.canOpen()) { this.show(); return true; } this.pressClosed(); return true; }

  // ---- the hoop ----------------------------------------------------------------------------------------------
  private show(): void {
    const s = this.s!, tw = this.tower(); this.openPlot = this.plot; this.items = []; this.hi = -1; this.ring.replaceChildren(h('i.hoop'), h('i.hoop2')); this.level = tw?.level ?? 0; this.compact = innerWidth < 720 || innerHeight < 520;
    const mk = (kind: Item['kind'], tower: TowerId, branch: Branch, cost: number, ang: number, key: number, locked?: string): void => {
      const costEl = h('span.num.cost'), num = kind === 'build' && !locked ? this.o.input.number(0, key) : ''; const label = kind === 'sell' ? t(S.plot.sell) : kind === 'up' ? (branch ? t(TOWERS[tower][branch].name) : t(S.plot.upgrade, { n: this.level + 1 })) : t(TOWERS[tower].name); const i = this.items.length;
      const e = h('button.ritem', { role: 'menuitem', class: `${kind}${locked ? ' locked' : ''}`, tabindex: -1, 'aria-label': label, style: { '--a': `${ang}deg`, '--i': i }, on: { pointerenter: (ev: PointerEvent) => { if (ev.pointerType !== 'touch') this.setHi(i); }, pointerdown: (ev: PointerEvent) => { ev.preventDefault(); if (ev.pointerType === 'touch' && this.hi !== i && this.compact) { this.setHi(i); return; } e.setPointerCapture(ev.pointerId); this.setHi(i); this.press(); }, pointerup: () => this.release(), pointercancel: () => this.release(), contextmenu: (ev: Event) => ev.preventDefault() } },
        h('span.tok', { html: locked ? icon('lock') : kind === 'sell' ? icon('sell') : kind === 'up' && !branch ? icon('up') : towerIcon(tower, branch) }), num.length === 1 ? h('span.hk.num', null, num) : null, costEl);
      this.items.push({ kind, tower, branch, cost, locked, ang, el: e, costEl, key }); this.ring.append(e);
    };
    if (!tw) std().forEach((id, i, all) => { const after = TOWER_AFTER[id] ?? 0, lk = this.has(s, id) ? undefined : after === 1 ? t(S.plot.lockedOne) : t(S.plot.locked, { n: after }); mk('build', id, '', this.cost(s, id), i * (360 / all.length), i + 1, lk); });
    else { if (tw.level < 3) mk('up', tw.type, '', this.cost(s, tw.type, tw), 0, 1); else if (tw.level === 3) { mk('up', tw.type, 'a', this.cost(s, tw.type, tw, 'a'), -52, 1); mk('up', tw.type, 'b', this.cost(s, tw.type, tw, 'b'), 52, 2); } mk('sell', tw.type, '', 0, 180, 9); }
    setClass(this.ring, 'few', !!tw); this.ring.hidden = false; replay(this.ring, 'show'); uiBus.sound('open'); this.o.input.camLock.add(0);
    const st = s.plots?.[this.openPlot]; let first = tw ? 0 : this.items.findIndex((x) => x.tower === st?.want); if (first < 0) first = this.items.findIndex((x) => !x.locked && x.cost <= s.gold); this.setHi(Math.max(0, first), true); this.place(); this.costs(s);
  }
  close(): void { if (this.openPlot < 0) return; this.root.parentElement?.classList.remove('crowd', 'crowdr'); this.openPlot = -1; this.hi = -1; this.items = []; this.ring.hidden = this.info.hidden = true; this.sellT = 0; this.o.input.camLock.delete(0); this.o.onPreview(null); }
  private move(d: number): void { let i = this.hi; for (let k = 0; k < this.items.length; k++) { i = (i + d + this.items.length) % this.items.length; if (!this.items[i].locked) break; } this.setHi(i); }
  private setHi(i: number, quiet = false): void {
    if (i === this.hi || !this.items[i]) return; this.hi = i; this.sellT = 0; const it = this.items[i]; this.items.forEach((x, k) => setClass(x.el, 'hi', k === i)); if (!quiet) uiBus.sound('dial');
    this.o.onPreview(it.kind === 'sell' || it.locked ? null : { plot: this.openPlot, tower: it.tower, branch: it.branch, level: it.kind === 'build' ? 1 : this.level + 1 }); this.fillInfo();
  }
  /** What this choice does, in numbers. Level 3 → 4 is a real fork, so both roads stand side by side in one table. */
  private card(it: Item): Node[] {
    const d = TOWERS[it.tower], tw = this.tower(this.openPlot), p = this.o.def.plots[this.openPlot]; const price = (n: number): Node => h('span.num.big', null, h('span', { html: icon('coin', 'sm') }), n), head = (ic: string, small: string, name: string, cost: number | null): Node => h('div.rh', null, h('span.rico', { html: ic }), h('div', null, h('p.role', null, small), h('h3', null, name)), cost === null ? null : price(cost));
    if (it.kind === 'sell') return [head(icon('sell'), t(TOWERS[it.tower].name), t(S.plot.sell), null), h('p', null, t(S.plot.refund, { n: tw ? sellValue(this.s!, tw) : 0 })), h('p.foot', null, richText(t(S.plot.sellHold), { key: glyphHtml(this.o.input.glyph(0, 'interact')) }))];
    if (it.kind === 'build') {
      const rows = describeTower(it.tower, 1, '').slice(0, 4), std = p?.kind === 'std';
      return [head(it.locked ? icon('lock') : towerIcon(it.tower), t(d.role), t(d.name), it.cost), h('p', null, t(d.desc)), ...(it.locked ? [h('p.foot.lk', null, it.locked)] : [h('dl.rows', null, rows.map((r) => h('div', null, h('dt', null, t(r.label)), h('dd.num', null, t(r.value))))), ...this.dear(it.tower, '', SAME.build), ...(p?.bonus === 'high' ? [h('p.foot.good', null, t(S.plot.high))] : []), ...(std ? [h('p.foot', null, t(S.plot.later, { a: t(d.a.name), b: t(d.b.name) }))] : [])])];
    }
    if (!it.branch) { const rows = describeTower(it.tower, this.level, '', { level: this.level + 1, branch: '' }).slice(0, 7); return [head(towerIcon(it.tower), t(S.plot.upgrade, { n: this.level + 1 }), t(d.name), it.cost), h('dl.rows', null, rows.map((r) => { const ch = r.next && t(r.next) !== t(r.value), up = (r.better ?? 0) > 0; return h('div', { class: ch ? (up ? 'up' : r.better ? 'dn' : 'ch') : '' }, h('dt', null, t(r.label)), h('dd.num', null, ch ? [h('span.old', null, t(r.value)), h('span.arr', null, '→'), t(r.next!)] : t(r.value))); })), ...(this.level === 2 ? [h('p.foot', null, t(S.plot.later, { a: t(d.a.name), b: t(d.b.name) }))] : [])]; }
    const A = describeTower(it.tower, 3, '', { level: 4, branch: 'a' }), B = describeTower(it.tower, 3, '', { level: 4, branch: 'b' }); const keys = [...new Set([...A, ...B].map((r) => r.key))]; const cell = (r: (typeof A)[number] | undefined, on: boolean): Node => { const ch = r?.next && t(r.next) !== t(r.value); return h('td.num', { class: `${on ? 'on ' : ''}${ch ? ((r!.better ?? 0) > 0 ? 'up' : r!.better ? 'dn' : 'ch') : ''}` }, r ? t(r.next ?? r.value) : '–'); };
    const on = it.branch, cost = (b: Branch): number => this.cost(this.s!, tw!.type, tw, b);
    return [h('p.role', null, t(S.plot.branch)), h('table.cmp', null, h('thead', null, h('tr', null, h('td'), h('th.now', { scope: 'col' }, h('span.rico', { html: towerIcon(it.tower) }), h('b', null, t(S.plot.now))), (['a', 'b'] as const).map((b) => h('th', { scope: 'col', class: on === b ? 'on' : '' }, h('span.rico', { html: towerIcon(it.tower, b) }), h('b', { style: { '--n': Math.max(...soft(t(d[b].name)).split(/[ \u00ad-]/).map((w) => w.length)) } }, soft(t(d[b].name))), tw ? price(cost(b)) : null)))),
      h('tbody', null, keys.slice(0, 8).map((k) => { const a = A.find((r) => r.key === k), b = B.find((r) => r.key === k); return h('tr', null, h('th', { scope: 'row' }, t((a ?? b)!.label)), h('td.num.now', null, a && a.value ? t(a.value) : '–'), cell(a, on === 'a'), cell(b, on === 'b')); }))), h('p.cdesc', null, t(d[on].desc)), ...this.dear(it.tower, on, SAME.expert)];
  }
  /** why it costs more than last time */
  private dear(tower: TowerId, b: Branch, share: number): Node[] { const n = sameKind(this.s!, tower, b); return n ? [h('p.foot.dear', null, t(S.plot.same, { n: n + 1, p: Math.round(n * share * 100) }))] : []; }
  private fillInfo(): void { const it = this.items[this.hi]; if (!it) return; this.info.hidden = false; this.info.replaceChildren(...this.card(it)); setClass(this.info, 'wide', it.kind === 'up' && !!it.branch); this.place(); }
  private place(): void {
    const p = this.o.def.plots[this.openPlot]; if (!p) return; const c = this.o.project(p.x, this.o.def.height(p.x, p.z) + 0.8, p.z); const rem = parseFloat(document.documentElement.style.fontSize) || 16; const R = (this.compact ? 7.9 : 9.4) * rem;
    const W = innerWidth, H = innerHeight, portrait = this.compact && W < H, wide = this.info.classList.contains('wide'), room = ((this.compact ? 10.6 : 12.6) + (wide ? 24 : 18) + 0.6) * rem /* .rinfo in hud.css */; const pad = R + 2.3 * rem; let x = Math.max(pad, Math.min(W - pad, c.x)); const y = Math.max(R + (portrait ? 96 : 2.3 * rem), Math.min(H - R - (portrait ? H * 0.26 : 3.1 * rem), c.y));
    const left = x > W * 0.5; if (!portrait) x = left ? Math.max(x, room) : Math.min(x, W - room);
    this.root.style.setProperty('--x', `${Math.round(x)}px`); this.root.style.setProperty('--y', `${Math.round(y)}px`); setClass(this.root, 'compact', this.compact); setClass(this.root, 'portrait', portrait); setClass(this.info, 'left', left);
    if (portrait) return; const iw = this.info.offsetWidth, ih = this.info.offsetHeight / 2, a = left ? x - R - 3.2 * rem - iw : x + R + 3.2 * rem, b = a + iw;   // the card keeps clear of the Lamp's number, the wave box and the abilities, as far as the height allows
    let lo = 0.5 * rem, hi = H - 0.5 * rem; if (a < 20 * rem) { lo = 8 * rem; hi = H - 8.5 * rem; } if (b > W - 20 * rem) lo = Math.max(lo, (this.s!.phase === 'build' ? 13 : 4.5) * rem); setClass(this.root.parentElement!, 'crowd', a < 20 * rem && hi - lo < ih * 2); setClass(this.root.parentElement!, 'crowdr', b > W - 20 * rem && hi - lo < ih * 2); if (hi - lo < ih * 2) { hi = H - 0.5 * rem; lo = Math.min(lo, hi - ih * 2); }
    this.root.style.setProperty('--iy', `${Math.round(Math.max(lo + ih, Math.min(hi - ih, y)))}px`);
  }
  private costs(s: GameState): void { for (const it of this.items) { if (it.kind === 'sell') { const tw = this.tower(this.openPlot); setText(it.costEl, tw ? `+${sellValue(s, tw)}` : ''); } else { setText(it.costEl, it.locked ? '' : it.cost); setClass(it.el, 'poor', !it.locked && s.gold < it.cost); } } }

  // ---- frame -------------------------------------------------------------------------------------------------
  update(s: GameState, dt: number): void {
    this.s = s; const me = s.heroes[this.o.slot]; const near = me && me.state === 'alive' && s.phase !== 'victory' && s.phase !== 'defeat' && !s.draft ? me.nearPlot : -1;
    if (near !== this.plot) { if (this.open && near !== this.openPlot) this.close(); this.plot = near; this.busy = false; this.heldT = -1; this.sig = ''; this.stay = 0; }
    const tw = this.tower(), st = s.plots?.[this.plot];
    if (this.open) {
      if ((tw?.level ?? 0) !== this.level) { this.close(); this.mustRelease = true; }
      else {
        const aim = this.o.input.aim(0); if (Math.hypot(aim.x, aim.y) > 0.5) { const a = (Math.atan2(aim.x, -aim.y) * 180) / Math.PI; let b = 999, bi = -1; this.items.forEach((x, i) => { let d = Math.abs(((x.ang - a + 540) % 360) - 180); if (x.locked) d += 8; if (d < b) { b = d; bi = i; } }); if (bi >= 0) this.setHi(bi); }
        if (this.sellT > 0) { this.sellT += dt; if (this.sellT >= SELL) { this.o.send({ t: 'sell', plot: this.openPlot }); uiBus.sound('stamp'); this.close(); } }
        if (this.open) { setVar(this.ring, '--sell', q(this.sellT / SELL)); this.costs(s); this.place(); }
      }
    }
    // pouring: only while held, and never on into the next thing after one is finished
    const lvl = this.plot * 10 + (tw?.level ?? 0); if (lvl !== this.sigLvl) { if (this.sigLvl >= 0 && Math.floor(this.sigLvl / 10) === this.plot && this.busy) { this.mustRelease = true; } this.sigLvl = lvl; }
    if (this.heldT >= 0) this.heldT += dt;
    const target = this.plot >= 0 && !this.open && (st?.want || (tw && tw.level < 3));
    this.busy = !!target && this.heldT >= HOLD && !this.mustRelease && !this.o.payAtOnce(); if (this.heldT >= HOLD && this.o.payAtOnce() && target && !this.mustRelease) { this.mustRelease = true; if (tw) this.o.send({ t: 'upgrade', plot: this.plot, branch: st?.branch || undefined }); else if (st?.want) this.o.send({ t: 'build', plot: this.plot, tower: st.want }); }
    this.stay = this.heldT >= 0 || this.busy ? 0.45 : Math.max(0, Math.min(0.45, this.stay + ((me?.moving ?? 0) < 0.25 ? dt : -1.5 * dt))); this.updateTag(s, dt, tw);
  }
  private sigLvl = -1;
  private updateTag(s: GameState, dt: number, tw?: Tower): void {
    const p = this.o.def.plots[this.plot]; const showTag = !!p && !this.open && ((!tw && s.phase === 'build') || this.stay > (this.shown ? 0 : 0.15)); setHidden(this.tag, !showTag); this.shown = showTag; if (!showTag || !p) { this.seat.rest(); return; }
    const st = s.plots?.[this.plot]; const c = this.o.project(p.x, this.o.def.height(p.x, p.z) + (tw ? 4.4 : 1.9), p.z);
    const want = st?.want; const cost = want ? st!.cost : tw && tw.level < 3 ? this.cost(s, tw.type, tw) : !tw && p.kind === 'path' ? this.cost(s, 'pins') : 0; const poured = st?.poured ?? 0;
    setHtml(this.tagKey, glyphHtml(this.o.input.glyph(0, 'interact')));
    let title: string, sub = '';
    if (tw && tw.disabledT > 0) { title = t(S.jam[tw.jam || 'knock']); sub = t(S.plot.jammed, { n: Math.ceil(tw.disabledT) }); }
    else if (want && !st!.up) title = t(TOWERS[want].name); else if (tw) title = want && st!.branch ? t(TOWERS[want][st!.branch].name) : tw.level < 3 ? t(S.plot.upgrade, { n: tw.level + 1 }) : tw.level === 3 ? t(S.plot.choose) : t(towerName(tw.type, tw.level, tw.branch)); else title = p.kind === 'path' ? t(TOWERS.pins.name) : t(S.plot.build);
    const stuck = !!tw && tw.disabledT > 0 && !this.busy; setHtml(this.tagIco, stuck ? icon(JAM_ICON[tw!.jam || 'knock'], 'sm') : want && !st!.up ? towerIcon(want, '', 'sm') : tw && cost ? icon('up', 'sm') : ''); setClass(this.tag, 'stuck', stuck); if (cost && !stuck) sub = `${icon('coin', 'sm')}${poured > 0 || this.busy ? `${Math.floor(poured)} / ${cost}` : cost}`;
    setText(this.tagHow, cost && !stuck && s.gold > 0 ? t(this.o.payAtOnce() ? S.plot.pay : S.plot.hold) : '');
    setText(this.tagTitle, title); setHtml(this.tagSub, sub); setClass(this.tag, 'poor', cost > 0 && s.gold < cost - poured); setClass(this.tag, 'pouring', this.busy); setVar(this.tag, '--f', q(cost ? poured / cost : 0, 200)); this.seat.place(c.x, c.y, s.heroes[this.o.slot], dt); void towerDesc;
  }
}
