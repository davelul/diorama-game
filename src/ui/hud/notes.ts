/** Things the museum tells you while you play: labels on strings, slips of paper, edge markers, and first-run hints. */
import type { EnemyId, GameState } from '@/sim/types';
import { HF } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { ENEMIES, HEROES, upgradeCost } from '@/content';
import type { InputManager } from '@/core/input';
import type { Store } from '../store';
import { View, el, h, replay, setClass, setHidden, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { heroIcon, icon, type UiIcon } from '../icons';
import { pestArt } from '../pests-art';
import { button, glyphHtml, richText, uiBus } from '../widgets';
import type { Projected } from './radial';

/** One label at a time drops from behind the wave dial, swings, and is pulled back up. */
export class Announcer extends View {
  private q: { title: string; line: string; kind: string; ms: number }[] = []; private t = 0; private cur: HTMLElement | null = null;
  constructor() { super('announce'); this.root.setAttribute('aria-live', 'polite'); }
  protected build(): void { this.cur = null; }
  show(title: string, line: string, kind: 'wave' | 'boss' | 'clear' | 'warn' = 'wave', ms = 3200): void { if (this.q.length > 2) this.q.shift(); this.q.push({ title, line, kind, ms }); }
  update(dt: number): void {
    if (this.cur) { this.t -= dt * 1000; if (this.t <= 0 && !this.cur.classList.contains('up')) { const c = this.cur; c.classList.add('up'); setTimeout(() => { c.remove(); if (this.cur === c) this.cur = null; }, 380); } return; }
    const n = this.q.shift(); if (!n) return; this.t = n.ms; this.cur = h('div.hanger', { class: n.kind }, h('i.str.a'), h('i.str.b'), h('div.sign.paper.ruled', null, h('b', null, n.title), n.line ? h('span', null, n.line) : null)); this.root.append(this.cur);
  }
}
/** Slips along the right edge. */
export class Slips extends View {
  private list: { el: HTMLElement; t: number; key: string }[] = [];
  constructor() { super('slips'); this.root.setAttribute('aria-live', 'polite'); }
  protected build(): void { this.list = []; }
  add(key: string, node: HTMLElement, secs = 4): void { const same = this.list.find((x) => x.key === key); if (same) { same.t = secs; return; } if (this.list.length >= 3) this.drop(this.list[0]); this.list.push({ el: node, t: secs, key }); this.root.append(node); }
  text(key: string, ico: UiIcon, s: string, secs = 3.2, kind = ''): void { const same = this.list.find((x) => x.key === key)?.el.lastElementChild; if (same) setText(same as HTMLElement, s); this.add(key, h('div.slip.plate', { class: kind }, el(icon(ico, 'sm')), h('span', null, s)), secs); }
  specimen(id: EnemyId): void { const e = ENEMIES[id]; this.add('new' + id, h('div.slip.paper.spec', null, h('div.pin', { html: pestArt(id) }), h('div', null, h('small', null, t(S.hud.firstSeen)), h('b', null, t(e.name)), h('span', null, t(e.trait)))), 7); }
  /** the works of the diorama, the first time they matter */
  mechanism(id: string, name: string, desc: string): void { this.add('mech' + id, h('div.slip.paper.spec', null, h('div.pin', { html: icon('mech') }), h('div', null, h('small', null, t(S.mech.label)), h('b', null, name), h('span', null, desc))), 9); }
  private drop(x: { el: HTMLElement }): void { x.el.classList.add('out'); setTimeout(() => x.el.remove(), 260); this.list = this.list.filter((y) => y !== x); }
  update(dt: number): void { for (const x of [...this.list]) { x.t -= dt; if (x.t <= 0) this.drop(x); } }
}

interface Mark { el: HTMLElement; arrow: HTMLElement; on: boolean; key: string }
/** Brass markers that slide along the screen edge toward what you cannot see: the Lamp under attack, bosses, fallen friends, pings. */
export class EdgeMarks extends View {
  private m = new Map<string, Mark>(); private pings: { x: number; z: number; t: number; by: number; id: number }[] = []; private pid = 0; private seen = new Set<string>();
  constructor(private o: { def: LevelDef; slots: number[]; project(x: number, y: number, z: number): Projected }) { super('edges'); }
  protected build(): void { this.m.clear(); }
  ping(x: number, z: number, by: number): void { this.pings.push({ x, z, t: 4, by, id: ++this.pid }); }
  private put(key: string, x: number, y: number, z: number, html: () => string, cls: string, always = false, color = ''): void {
    const p = this.o.project(x, y, z), W = innerWidth, H = innerHeight, pad = 46, top = 64; const off = p.behind || p.x < pad * 0.6 || p.x > W - pad * 0.6 || p.y < 24 || p.y > H - 24; if (!off && !always) return; this.seen.add(key);
    let k = this.m.get(key); if (!k) { const arrow = h('i.arr'); k = { el: h('div.edge', { class: cls, html: html() }, arrow), arrow, on: true, key }; if (color) k.el.style.setProperty('--pc', color); this.m.set(key, k); this.root.append(k.el); }
    let px = p.x, py = p.y; const cx = W / 2, cy = H / 2; if (p.behind) { px = 2 * cx - px; py = H + 200; }
    const dx = px - cx, dy = py - cy; let ex = px, ey = py - 38;
    if (off) { const s = Math.min((W / 2 - pad) / (Math.abs(dx) || 1), (dy < 0 ? H / 2 - top : H / 2 - pad) / (Math.abs(dy) || 1)); ex = cx + dx * s; ey = cy + dy * s; }
    setClass(k.el, 'off', off); k.el.style.transform = `translate(${Math.round(ex)}px, ${Math.round(ey)}px)`; if (off) setVar(k.arrow, '--r', `${Math.round((Math.atan2(dx, -dy) * 180) / Math.PI)}deg`);
  }
  /** mech: the mechanism a hint is talking about, or -1 */
  update(s: GameState, dt: number, lampHurt: boolean, mech = -1): void {
    this.seen.clear(); const l = this.o.def.lamp, d = this.o.def.mechs[mech]; if (d) this.put('mech', d.x, this.o.def.height(d.x, d.z) + 2.6, d.z, () => icon('mech'), 'mechm', true);
    if (lampHurt) this.put('lamp', l.x, l.y + 1.4, l.z, () => icon('lamp'), 'lamp', true);
    if (s.bossId) { const b = s.enemies.find((e) => e.id === s.bossId); if (b) this.put('boss' + b.type, b.x, this.o.def.height(b.x, b.z) + 2, b.z, () => pestArt(b.type, true), 'boss'); }
    for (const x of s.heroes) { if (x.state === 'gone') continue; const mine = this.o.slots.includes(x.id); if (x.state === 'down') this.put('d' + x.id, x.x, this.o.def.height(x.x, x.z) + 1.4, x.z, () => heroIcon(x.hero, 'sm'), 'fallen', !mine || s.heroes.length > 1, `var(--p${x.color})`); else if (!mine) this.put('h' + x.id, x.x, this.o.def.height(x.x, x.z) + 1, x.z, () => heroIcon(x.hero, 'sm'), 'mateoff', false, `var(--p${x.color})`); }
    for (const p of this.pings) { p.t -= dt; this.put('p' + p.id, p.x, this.o.def.height(p.x, p.z) + 0.6, p.z, () => icon('ping'), 'pinged', true, `var(--p${s.heroes[p.by]?.color ?? 0})`); } this.pings = this.pings.filter((p) => p.t > 0);
    for (const [k, v] of this.m) if (!this.seen.has(k)) { v.el.remove(); this.m.delete(k); }
  }
}

type HintId = 'move' | 'plot' | 'build' | 'pour' | 'ready' | 'steady' | 'dash' | 'ability' | 'upgrade' | 'mech' | 'ult' | 'coins';
/** the way to a first tower: one after the other, and each stays until it is done */ const FIRST: HintId[] = ['move', 'plot', 'build', 'pour'];
const ORDER: HintId[] = ['move', 'plot', 'build', 'pour', 'ready', 'coins', 'dash', 'ability', 'steady', 'mech', 'upgrade', 'ult'];
/** Contextual first-run notes. Each appears when it becomes true and leaves when you have done it. */
export class Hints extends View {
  private cur: HintId | null = null; private txt!: HTMLElement; private card!: HTMLElement; private walked = 0; private steadyT = 0; private shownT = 0; private gap = 1.2; private kind = '';
  constructor(private o: { store: Store; input: InputManager; def: LevelDef; slot: number }) { super('hints'); this.root.setAttribute('aria-live', 'polite'); }
  protected build(): void { this.txt = h('p'); this.card = h('div.hint.paper', null, h('i.eyelet'), this.txt, h('div.hb', null, h('button.hx', { on: { click: () => this.finish() } }, t(S.hints.dismiss)), h('button.hx.quiet', { on: { click: () => { this.o.store.set('hints', false); this.hide(); } } }, t(S.hints.skip)))); this.card.hidden = true; this.root.append(this.card); this.cur = null; }
  /** the mechanism being pointed out right now, or -1 */
  get mech(): number { return this.cur === 'mech' ? this.o.def.mechs.findIndex((m) => m.kind === 'interact') : -1; }
  private done(id: HintId): boolean { return this.o.store.seen('hint:' + id); }
  private finish(): void { if (this.cur) this.o.store.once('hint:' + this.cur); this.hide(); this.gap = 1.6; }
  private hide(): void { this.cur = null; if (!this.card.hidden) { this.card.classList.add('out'); setTimeout(() => { if (!this.cur) this.card.hidden = true; this.card.classList.remove('out'); }, 220); } }
  used(a: 'dash' | 'q' | 'r' | 'mech' | 'upgrade'): void { const id: HintId = a === 'q' ? 'ability' : a === 'r' ? 'ult' : a; this.o.store.once('hint:' + id); if (this.cur === id) { this.hide(); this.gap = 1.6; } }
  update(s: GameState, dt: number): void {
    if (!this.o.store.settings.hints || s.draft || s.phase === 'victory' || s.phase === 'defeat') { if (this.cur) this.hide(); return; }
    const x = s.heroes[this.o.slot]; if (!x) return; this.walked += x.moving * dt; if (x.flags & HF.STEADY && s.phase === 'wave') this.steadyT += dt;
    const mine = s.towers.length > 0; const near = x.nearPlot >= 0; const want = near && !!s.plots?.[x.nearPlot]?.want;
    const w: Record<HintId, [when: boolean, ok: boolean]> = {
      move: [true, this.walked > 0.4 || near || mine], plot: [!mine, near || mine], build: [!mine && near, want || mine], pour: [!mine && want, mine], ready: [mine && s.phase === 'build' && (s.buildT > 5 || s.buildT < 0) && s.wave <= 2, s.phase === 'wave'], coins: [s.phase === 'wave' && s.pickups.reduce((n, p) => n + (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin') ? p.value : 0), 0) >= 12, false],
      steady: [s.phase === 'wave' && s.wave >= 1 && s.waveLeft > 3, this.steadyT > 2.5], dash: [s.phase === 'wave' && (x.hp < x.maxHp * 0.9 || s.wave >= 2), x.dashT > 0], ability: [s.phase === 'wave' && x.qCd <= 0 && s.enemies.length >= 5, false],
      upgrade: [s.wave >= 2 && s.towers.some((q) => q.level < 3 && s.gold >= upgradeCost(s, q)), s.towers.some((q) => q.level > 1)], mech: [this.o.def.mechs.some((m) => m.kind === 'interact') && (x.nearMech >= 0 || s.wave >= 3), s.stats.mechs > 0], ult: [x.rCharge >= 1 && s.phase === 'wave', false],
    };
    if (this.cur) { this.shownT += dt; const [when, ok] = w[this.cur]; if (ok && (this.shownT > 3 || FIRST.includes(this.cur) || this.cur === 'ready')) { this.o.store.once('hint:' + this.cur); uiBus.sound('stamp'); this.hide(); this.gap = 1.2; } else if (!when && this.shownT > 2) { this.hide(); this.gap = 0.5; } else if (this.shownT > 14 && s.buildT >= 0 && !FIRST.includes(this.cur)) this.finish(); if (this.cur && this.o.input.device(0) !== this.kind) this.write(x.hero, s.buildT < 0); return; }
    this.gap -= dt; if (this.gap > 0) return;
    for (const id of ORDER) { if (this.done(id)) continue; const [when, ok] = w[id]; if (ok) { this.o.store.once('hint:' + id); continue; } if (when) { this.cur = id; this.shownT = 0; this.write(x.hero, s.buildT < 0); this.card.hidden = false; replay(this.card, 'in'); return; } if (FIRST.includes(id) && !mine) return; }
  }
  private write(hero: keyof typeof HEROES, waits: boolean): void {
    const i = this.o.input; this.kind = i.device(0); const touch = this.kind === 'touch'; const g = (a: Parameters<InputManager['glyph']>[1]): string => glyphHtml(i.glyph(0, a)); const id = this.cur!;
    const table: Record<HintId, L> = { move: touch ? S.hints.moveTouch : S.hints.move, plot: S.hints.plot, build: touch ? S.hints.buildTouch : S.hints.build, pour: touch ? S.hints.pourTouch : S.hints.pour, ready: waits ? (touch ? S.hints.firstTouch : S.hints.first) : touch ? S.hints.readyTouch : S.hints.ready, coins: S.hints.coins, steady: S.hints.steady, dash: touch ? S.hints.dashTouch : S.hints.dash, ability: S.hints.ability, upgrade: S.hints.upgrade, mech: touch ? S.hints.mechTouch : S.hints.mech, ult: S.hints.ult };
    const move = this.kind === 'pad' ? `<b>${t(S.actions.stickL)}</b>` : g('up') + g('left') + g('down') + g('right'); const H = HEROES[hero]; const nm = (s: string, k: string): string => `${k} <b>${s}</b>`;
    this.txt.replaceChildren(richText(t(table[id]), { move, interact: g('interact'), ready: g('ready'), dash: g('dash'), q: nm(t(H.q.name), g('q')), r: nm(t(H.r.name), g('r')) })); void setHidden; void setText;
  }
}
