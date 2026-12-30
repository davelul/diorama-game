/**
 * Building. A small plate floats above the plot you stand at; tap the key to open a brass hoop of choices around the plot
 * (the 3D ghost shows in the open centre), hold it to pour coins. One instance per local player.
 *   tap  = open / choose          hold = pour into what is chosen          walk away = close
 */
import type { Branch, Command, GameState, Tower, TowerId } from '@/sim/types';
import { TOWER_IDS } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { TOWERS, describeTower, sellValue, towerCost, towerDesc, towerName, upgradeCost } from '@/content';
import type { Action, InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon, towerIcon } from '../icons';
import { glyphHtml, richText, uiBus } from '../widgets';

export interface Projected { x: number; y: number; behind: boolean }
export interface PlotPreview { plot: number; tower: TowerId; branch: Branch; level: number }
interface Item { kind: 'build' | 'up' | 'sell'; tower: TowerId; branch: Branch; cost: number; locked?: string; ang: number; el: HTMLElement; costEl: HTMLElement; key: number }
const STD = TOWER_IDS.filter((x) => x !== 'pins');
const HOLD = 0.2, SELL = 0.65;

export class PlotMenu extends View {
  private tag!: HTMLButtonElement; private tagKey!: HTMLElement; private tagHow!: HTMLElement; private tagTitle!: HTMLElement; private tagSub!: HTMLElement; private ring!: HTMLElement; private items: Item[] = []; private info!: HTMLElement; private info2!: HTMLElement;
  private hi = -1; private plot = -1; private openPlot = -1; private sig = ''; private s: GameState | null = null;
  private heldT = -1; private mustRelease = false; private sellT = 0; private level = 0; private off: () => void; private compact = false; private busy = false;
  constructor(private o: { input: InputManager; inSlot: number; slot: number; def: LevelDef; send(c: Command): void; project(x: number, y: number, z: number): Projected; onPreview(p: PlotPreview | null): void; payAtOnce(): boolean }) {
    super('plotui'); this.off = o.input.push((slot, a, down, rep) => (slot === o.inSlot ? this.handle(a, down, rep) : false));
  }
  get open(): boolean { return this.openPlot >= 0; }
  /** put this in MoveInput.pour */
  get pour(): boolean { return this.busy; }
  protected onDispose(): void { this.off(); this.close(); }

  protected build(): void {
    this.tagKey = h('span.kb'); this.tagHow = h('span.how'); this.tagTitle = h('b'); this.tagSub = h('span.num');
    this.tag = h<HTMLButtonElement>('button.plottag.plate', { tabindex: -1, on: { pointerdown: (e: PointerEvent) => { e.preventDefault(); this.tag.setPointerCapture(e.pointerId); this.handle('interact', true, false); }, pointerup: () => this.handle('interact', false, false), pointercancel: () => this.handle('interact', false, false) } }, h('i.fillbar'), this.tagHow, this.tagKey, h('span.tt', null, this.tagTitle, this.tagSub));
    this.ring = h('div.radial', { role: 'menu' }); this.info = h('div.rinfo.paper'); this.info2 = h('div.rinfo.paper.other'); this.root.append(this.tag, this.ring, this.info, this.info2); this.ring.hidden = this.info.hidden = this.info2.hidden = true; this.sig = ''; this.openPlot = -1;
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
    const d = /^slot(\d+)$/.exec(a); if (d) { const p = this.o.def.plots[this.plot]; const id = STD[Number(d[1]) - 1]; if (!down) { this.release(); return true; } if (rep || !id || p.kind !== 'std' || this.tower()) return !!rep; if (s.unlocked && !s.unlocked.includes(id)) { uiBus.sound('deny'); return true; } if (this.o.payAtOnce()) this.o.send({ t: 'build', plot: this.plot, tower: id }); else { this.o.send({ t: 'select', plot: this.plot, tower: id }); this.heldT = HOLD; this.mustRelease = false; } return true; }
    if (down && !rep && (a === 'next' || a === 'sell') && this.canOpen()) { this.show(); if (a === 'sell') this.handle('sell', true, false); return true; }
    return false;
  }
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
    const s = this.s!, tw = this.tower(); this.openPlot = this.plot; this.items = []; this.hi = -1; this.ring.replaceChildren(h('i.hoop')); this.level = tw?.level ?? 0; this.compact = innerWidth < 720 || innerHeight < 520;
    const mk = (kind: Item['kind'], tower: TowerId, branch: Branch, cost: number, ang: number, key: number, locked?: string): void => {
      const costEl = h('span.num.cost'), num = kind === 'build' && !locked ? this.o.input.number(this.o.inSlot, key) : ''; const label = kind === 'sell' ? t(S.plot.sell) : kind === 'up' ? (branch ? t(TOWERS[tower][branch].name) : t(S.plot.upgrade, { n: this.level + 1 })) : t(TOWERS[tower].name); const i = this.items.length;
      const e = h('button.ritem', { role: 'menuitem', class: `${kind}${locked ? ' locked' : ''}`, tabindex: -1, 'aria-label': label, style: { '--a': `${ang}deg`, '--i': i }, on: { pointerenter: (ev: PointerEvent) => { if (ev.pointerType !== 'touch') this.setHi(i); }, pointerdown: (ev: PointerEvent) => { ev.preventDefault(); if (ev.pointerType === 'touch' && this.hi !== i && this.compact) { this.setHi(i); return; } e.setPointerCapture(ev.pointerId); this.setHi(i); this.press(); }, pointerup: () => this.release(), pointercancel: () => this.release(), contextmenu: (ev: Event) => ev.preventDefault() } },
        h('span.port.tok', { html: locked ? icon('lock') : kind === 'sell' ? icon('sell') : kind === 'up' && !branch ? icon('up') : towerIcon(tower, branch) }), num.length === 1 ? h('span.hk.num', null, num) : null, costEl);
      this.items.push({ kind, tower, branch, cost, locked, ang, el: e, costEl, key }); this.ring.append(e);
    };
    if (!tw) STD.forEach((id, i) => { const lk = s.unlocked && !s.unlocked.includes(id) ? (TOWERS[id].unlock === 1 ? t(S.plot.lockedOne) : t(S.plot.locked, { n: TOWERS[id].unlock })) : undefined; mk('build', id, '', towerCost(s, id), i * (360 / STD.length), i + 1, lk); });
    else { if (tw.level < 3) mk('up', tw.type, '', upgradeCost(s, tw), 0, 1); else if (tw.level === 3) { mk('up', tw.type, 'a', upgradeCost(s, tw, 'a'), -52, 1); mk('up', tw.type, 'b', upgradeCost(s, tw, 'b'), 52, 2); } mk('sell', tw.type, '', 0, 180, 9); }
    setClass(this.ring, 'few', !!tw); this.ring.hidden = false; replay(this.ring, 'show'); uiBus.sound('open'); this.o.input.camLock.add(this.o.inSlot);
    const st = s.plots?.[this.openPlot]; let first = tw ? 0 : this.items.findIndex((x) => x.tower === st?.want); if (first < 0) first = this.items.findIndex((x) => !x.locked && x.cost <= s.gold); this.setHi(Math.max(0, first), true); this.place(); this.costs(s);
  }
  close(): void { if (this.openPlot < 0) return; this.openPlot = -1; this.hi = -1; this.items = []; this.ring.hidden = this.info.hidden = this.info2.hidden = true; this.sellT = 0; this.o.input.camLock.delete(this.o.inSlot); this.o.onPreview(null); }
  private move(d: number): void { let i = this.hi; for (let k = 0; k < this.items.length; k++) { i = (i + d + this.items.length) % this.items.length; if (!this.items[i].locked) break; } this.setHi(i); }
  private setHi(i: number, quiet = false): void {
    if (i === this.hi || !this.items[i]) return; this.hi = i; this.sellT = 0; const it = this.items[i]; this.items.forEach((x, k) => setClass(x.el, 'hi', k === i)); if (!quiet) uiBus.sound('dial');
    this.o.onPreview(it.kind === 'sell' || it.locked ? null : { plot: this.openPlot, tower: it.tower, branch: it.branch, level: it.kind === 'build' ? 1 : this.level + 1 }); this.fillInfo();
  }
  private card(root: HTMLElement, it: Item): void {
    const d = TOWERS[it.tower], tw = this.tower(this.openPlot), kids: (Node | null)[] = []; const p = this.o.def.plots[this.openPlot];
    if (it.kind === 'sell') { kids.push(h('h3', null, t(S.plot.sell)), h('p', null, t(S.plot.refund, { n: tw ? sellValue(this.s!, tw) : 0 })), h('p.foot', null, richText(t(S.plot.sellHold), { key: glyphHtml(this.o.input.glyph(this.o.inSlot, 'interact')) }))); }
    else if (it.kind === 'build') {
      const rows = describeTower(it.tower, 1, '').slice(0, 4);
      kids.push(h('div.rh', null, h('h3', null, t(d.name)), h('span.num.big', null, h('span', { html: icon('coin', 'sm') }), it.cost)), h('p.role', null, t(d.role)), h('p', null, t(d.desc)), it.locked ? h('p.foot.lk', null, it.locked) : h('dl.rows', null, rows.map((r) => h('div', null, h('dt', null, t(r.label)), h('dd.num', null, t(r.value))))), p?.bonus === 'high' && !it.locked ? h('p.foot', null, t(S.plot.high)) : null);
    } else {
      const next = { level: this.level + 1, branch: it.branch }; const rows = describeTower(it.tower, this.level, '', next).slice(0, 6);
      kids.push(h('div.rh', null, h('h3', null, it.branch ? t(d[it.branch].name) : t(d.name)), h('span.num.big', null, h('span', { html: icon('coin', 'sm') }), it.cost)), h('p.role', null, it.branch ? t(S.plot.branch) : t(S.plot.upgrade, { n: this.level + 1 })), it.branch ? h('p', null, t(d[it.branch].desc)) : null,
        h('dl.rows', null, rows.map((r) => h('div', { class: r.next && r.better ? (r.better > 0 ? 'up' : 'dn') : '' }, h('dt', null, t(r.label)), h('dd.num', null, r.next && t(r.next) !== t(r.value) ? [h('span.old', null, t(r.value)), h('span.arr', null, '→'), t(r.next)] : t(r.value))))));
    }
    root.replaceChildren(...kids.filter((x): x is Node => !!x));
  }
  private fillInfo(): void {
    const it = this.items[this.hi]; if (!it) return; this.info.hidden = false; this.card(this.info, it); const two = this.level === 3 && !this.compact && it.kind === 'up';
    this.info2.hidden = !two; if (two) { const other = this.items.find((x) => x.kind === 'up' && x !== it); if (other) { const [a, b] = it.branch === 'a' ? [this.info, this.info2] : [this.info2, this.info]; this.card(this.info2, other); setClass(a, 'atl', true); setClass(b, 'atl', false); setClass(this.info, 'dim', false); setClass(this.info2, 'dim', true); } } else { setClass(this.info2, 'dim', false); }
    setVar(this.root, '--two', two ? 1 : 0); this.place();
  }
  private place(): void {
    const p = this.o.def.plots[this.openPlot]; if (!p) return; const c = this.o.project(p.x, this.o.def.height(p.x, p.z) + 0.8, p.z); const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; const R = (this.compact ? 7.9 : 9.4) * rem;
    const W = innerWidth, H = innerHeight, portrait = this.compact && W < H; const x = Math.max(R + 4, Math.min(W - R - 4, c.x)), y = Math.max(R + (portrait ? 96 : 8), Math.min(H - R - (portrait ? H * 0.26 : 34), c.y));
    this.root.style.setProperty('--x', `${Math.round(x)}px`); this.root.style.setProperty('--y', `${Math.round(y)}px`); setClass(this.root, 'compact', this.compact); setClass(this.root, 'portrait', portrait);
    const two = !this.info2.hidden; setClass(this.info, 'left', two ? this.items[this.hi]?.branch === 'a' : x > W * 0.56); setClass(this.info2, 'left', two && this.items[this.hi]?.branch !== 'a');
  }
  private costs(s: GameState): void { for (const it of this.items) { if (it.kind === 'sell') { const tw = this.tower(this.openPlot); setText(it.costEl, tw ? `+${sellValue(s, tw)}` : ''); } else { setText(it.costEl, it.locked ? '' : it.cost); setClass(it.el, 'poor', !it.locked && s.gold < it.cost); } } }

  // ---- frame -------------------------------------------------------------------------------------------------
  update(s: GameState, dt: number): void {
    this.s = s; const me = s.heroes[this.o.slot]; const near = me && me.state === 'alive' && s.phase !== 'victory' && s.phase !== 'defeat' && !s.draft ? me.nearPlot : -1;
    if (near !== this.plot) { if (this.open && near !== this.openPlot) this.close(); this.plot = near; this.busy = false; this.heldT = -1; this.sig = ''; }
    const tw = this.tower(), st = s.plots?.[this.plot];
    if (this.open) {
      if ((tw?.level ?? 0) !== this.level) { this.close(); this.mustRelease = true; }
      else {
        const aim = this.o.input.aim(this.o.inSlot); if (Math.hypot(aim.x, aim.y) > 0.5) { const a = (Math.atan2(aim.x, -aim.y) * 180) / Math.PI; let b = 999, bi = -1; this.items.forEach((x, i) => { let d = Math.abs(((x.ang - a + 540) % 360) - 180); if (x.locked) d += 8; if (d < b) { b = d; bi = i; } }); if (bi >= 0) this.setHi(bi); }
        if (this.sellT > 0) { this.sellT += dt; if (this.sellT >= SELL) { this.o.send({ t: 'sell', plot: this.openPlot }); uiBus.sound('stamp'); this.close(); } }
        if (this.open) { setVar(this.ring, '--sell', q(this.sellT / SELL)); this.costs(s); this.place(); }
      }
    }
    // pouring: only while held, and never on into the next thing after one is finished
    const lvl = this.plot * 10 + (tw?.level ?? 0); if (lvl !== this.sigLvl) { if (this.sigLvl >= 0 && Math.floor(this.sigLvl / 10) === this.plot && this.busy) { this.mustRelease = true; } this.sigLvl = lvl; }
    if (this.heldT >= 0) this.heldT += dt;
    const target = this.plot >= 0 && !this.open && (st?.want || (tw && tw.level < 3));
    this.busy = !!target && this.heldT >= HOLD && !this.mustRelease && !this.o.payAtOnce(); if (this.heldT >= HOLD && this.o.payAtOnce() && target && !this.mustRelease) { this.mustRelease = true; if (tw) this.o.send({ t: 'upgrade', plot: this.plot, branch: st?.branch || undefined }); else if (st?.want) this.o.send({ t: 'build', plot: this.plot, tower: st.want }); }
    this.updateTag(s, tw);
  }
  private sigLvl = -1;
  /** lowest line of the wave dial (and the boss plate) above this spot, plus the height of the tag */
  private under(x: number, boss: boolean): number { const rem = parseFloat(document.documentElement.style.fontSize) || 16, off = Math.abs(x - innerWidth / 2) / rem; return rem * (boss && off < 23 ? 14.75 : off < 13 ? 10.9 : 8.2); }
  private updateTag(s: GameState, tw?: Tower): void {
    const p = this.o.def.plots[this.plot]; const showTag = !!p && !this.open; setHidden(this.tag, !showTag); if (!showTag || !p) return;
    const st = s.plots?.[this.plot]; const c = this.o.project(p.x, this.o.def.height(p.x, p.z) + (tw ? 4.4 : 1.9), p.z);
    this.tag.style.transform = `translate(-50%, -100%) translate(${Math.round(Math.max(118, Math.min(innerWidth - 118, c.x)))}px, ${Math.round(Math.max(this.under(c.x, !!s.bossId), Math.min(innerHeight - 60, c.y)))}px)`;
    const want = st?.want; const cost = want ? st!.cost : tw && tw.level < 3 ? upgradeCost(s, tw) : !tw && p.kind === 'path' ? towerCost(s, 'pins') : 0; const poured = st?.poured ?? 0;
    setHtml(this.tagKey, glyphHtml(this.o.input.glyph(this.o.inSlot, 'interact')));
    let title: string, sub = '';
    if (tw && tw.disabledT > 0) { title = t(S.plot.jammed, { n: Math.ceil(tw.disabledT) }); }
    else if (want && !st!.up) title = t(TOWERS[want].name); else if (tw) title = want && st!.branch ? t(TOWERS[want][st!.branch].name) : tw.level < 3 ? t(S.plot.upgrade, { n: tw.level + 1 }) : tw.level === 3 ? t(S.plot.choose) : t(towerName(tw.type, tw.level, tw.branch)); else title = p.kind === 'path' ? t(TOWERS.pins.name) : t(S.plot.build);
    const stuck = !!tw && tw.disabledT > 0 && !this.busy; if (cost && !stuck) sub = poured > 0 || this.busy ? `${Math.floor(poured)} / ${cost}` : String(cost);
    setText(this.tagHow, cost && !stuck && s.gold > 0 ? t(this.o.payAtOnce() ? S.plot.pay : S.plot.hold) : '');
    setText(this.tagTitle, title); setText(this.tagSub, sub); setClass(this.tag, 'poor', cost > 0 && s.gold < cost - poured); setClass(this.tag, 'pouring', this.busy); setVar(this.tag, '--f', q(cost ? poured / cost : 0, 200)); void towerDesc;
  }
}
