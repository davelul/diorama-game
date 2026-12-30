/**
 * The wave dial: a brass clock with one hour per wave. The red hand creeps through the run as pests fall, the boss sits at twelve,
 * drafts are marked with a small knot. In the calm between waves two wings slide out: what comes next, and the bell to call it early.
 */
import type { GameState, EnemyId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { ENEMIES, RULES, earlyBonus } from '@/content';
import type { InputManager } from '@/core/input';
import { View, el, h, q, replay, setAttr, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { pestArt } from '../pests-art';
import { icon } from '../icons';
import { glyphHtml, uiBus } from '../widgets';

const R2 = Math.PI * 2;
const polar = (r: number, a: number): string => `${(60 + Math.sin(a * R2) * r).toFixed(2)} ${(60 - Math.cos(a * R2) * r).toFixed(2)}`;
const ARC = 2 * Math.PI * 33.5;

export class WaveDial extends View {
  private hand!: SVGElement; private arc!: SVGElement; private num!: HTMLElement; private plaque!: HTMLElement; private wingL!: HTMLElement; private wingR!: HTMLElement; private pests!: HTMLElement; private callTxt!: HTMLElement; private bonus!: HTMLElement; private keyBox!: HTMLElement; private call!: HTMLElement; private pips: SVGElement[] = [];
  private angle = 0; private lastWave = -1; private lastSec = -1; private buildMax = 25;
  constructor(private o: { input: InputManager; def: LevelDef; onReady(on: boolean): void; slots: number[] }) { super('dialbar'); }

  protected build(): void {
    const n = this.o.def.waveCount; this.pips = []; this.lastWave = -1;
    const mini = this.o.def.roster.miniboss.wave; let ticks = '', nums = '';
    for (let i = 1; i <= 12; i++) {
      const a = i / 12, w = Math.round(a * n); const boss = w === n, m = w === mini; const draft = w === RULES.draftFirst || (w > RULES.draftFirst && w % RULES.draftEvery === 0 && w < n);
      nums += `<text x="${(60 + Math.sin(a * R2) * 43.500).toFixed(1)}" y="${(60 - Math.cos(a * R2) * 43.500 + 4.5).toFixed(1)}" class="dn${boss ? ' boss' : m ? ' mini' : ''}" data-w="${w}">${w}</text>`;
      if (draft) ticks += `<circle cx="${polar(52.2, a).split(' ')[0]}" cy="${polar(52.2, a).split(' ')[1]}" r="1.700" class="knot"/>`; else ticks += `<path d="M${polar(50.8, a)}L${polar(53.6, a)}" class="tk"/>`;
    }
    const svg = el<SVGElement>(`<svg viewBox="0 0 120 120" class="dialface" aria-hidden="true">
      <defs><linearGradient id="dbz" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#f8e8b8"/><stop offset=".24" stop-color="#cfa850"/><stop offset=".5" stop-color="#86662a"/><stop offset=".72" stop-color="#ddb968"/><stop offset="1" stop-color="#74561f"/></linearGradient>
      <radialGradient id="dfc" cx=".5" cy=".36" r=".7"><stop offset="0" stop-color="#27524a"/><stop offset=".62" stop-color="#17342d"/><stop offset="1" stop-color="#0c1c18"/></radialGradient></defs>
      <circle cx="60" cy="60" r="59" fill="#0a1512"/><circle cx="60" cy="60" r="57" fill="none" stroke="url(#dbz)" stroke-width="4.500"/><circle cx="60" cy="60" r="54.600" fill="url(#dfc)" stroke="#050d0b" stroke-width="1"/>
      <path d="M14 42A50 50 0 0 1 106 42A70 46 0 0 0 14 42Z" fill="#fff" opacity=".07"/>
      ${ticks}${nums}<circle cx="60" cy="60" r="33.500" class="arcbed"/><circle cx="60" cy="60" r="33.500" class="arc" transform="rotate(-90 60 60)" stroke-dasharray="${ARC.toFixed(1)}"/>
      <g class="hand"><path d="M60 4.500l5.200-3.600h-10.400Z" transform="translate(0 2)" fill="none"/><path d="M60 24.500 55.800 13.500Q60 11 64.200 13.500Z" class="ptr"/></g></svg>`);
    this.hand = svg.querySelector('.hand')!; this.arc = svg.querySelector('.arc')!; this.pips = [...svg.querySelectorAll<SVGElement>('.dn')];
    this.num = h('span.num.dialnum'); this.plaque = h('div.plaque.plate', { role: 'status' });
    this.pests = h('ul.next', { 'aria-label': t(S.hud.next) }); this.callTxt = h('span'); this.bonus = h('span.num.bonus'); this.keyBox = h('span.kb');
    this.call = h('button.callbtn', { 'data-snd': 'stamp', on: { click: () => { const on = !this.isReady; this.o.onReady(on); uiBus.sound('stamp'); } } }, h('span.bellico', { html: icon('bell') }), h('span.ct', null, this.callTxt, this.bonus), this.keyBox);
    this.wingL = h('div.wing.l.plate', null, this.pests); this.wingR = h('div.wing.r.plate', null, this.call);
    this.root.append(this.wingL, h('div.dialbody', null, svg, this.num), this.wingR, this.plaque);
  }
  private isReady = false;

  update(s: GameState, dt: number): void {
    const build = s.phase === 'build', endless = s.waves > 900, n = endless ? 12 : s.waves;
    if (s.wave !== this.lastWave) {
      if (this.lastWave >= 0) replay(this.num, 'tick'); this.lastWave = s.wave; setText(this.num, s.wave); setClass(this.root, 'endless', endless);
      for (const p of this.pips) { const w = Number(p.dataset.w); p.classList.toggle('done', !endless && w < s.wave); p.classList.toggle('now', !endless && w === s.wave); }
    }
    // the hand: whole waves survived plus the share of this one already dealt with
    const frac = build ? 0 : s.waveSize > 0 ? 1 - s.waveLeft / s.waveSize : 0; const target = (s.wave - 1 + frac) / n;
    this.angle += (target - this.angle) * (1 - Math.exp(-6 * dt)); if (Math.abs(target - this.angle) < 0.0005 || Math.abs(target - this.angle) > 0.5) this.angle = target;
    setAttr(this.hand, 'transform', `rotate(${(Math.round(this.angle * 3600) / 10).toFixed(1)} 60 60)`);
    // the arc: calm left, or pests left
    if (build && s.buildT > this.buildMax) this.buildMax = s.buildT; if (!build) this.buildMax = 15;
    const p = build ? (s.buildT < 0 ? 1 : s.buildT / this.buildMax) : s.waveSize ? s.waveLeft / s.waveSize : 0;
    setAttr(this.arc, 'stroke-dashoffset', (ARC * (1 - q(p, 240))).toFixed(1)); setClass(this.root, 'fight', !build);
    const over = s.phase === 'victory' || s.phase === 'defeat';
    setClass(this.root, 'open', build && !s.draft && !over);
    if (build) {
      const sec = Math.ceil(s.buildT); setText(this.plaque, s.buildT < 0 ? t(S.hud.calm) : `0:${String(Math.max(0, sec)).padStart(2, '0')}`); setClass(this.plaque, 'soon', s.buildT >= 0 && s.buildT <= 5 && !s.draft);
      if (sec !== this.lastSec) { if (sec <= 5 && sec > 0 && !s.draft && this.lastSec > 0) uiBus.sound('tick'); this.lastSec = sec; }
      const slot = this.o.slots[0]; this.isReady = !!s.ready[slot]; const alive = s.heroes.filter((x) => x.state !== 'gone'); const co = alive.length > this.o.slots.length; const nReady = alive.filter((x) => s.ready[x.id]).length;
      const wait = this.isReady && co; const bonus = earlyBonus(s);
      setText(this.callTxt, wait ? t(S.hud.readyN, { a: nReady, b: alive.length }) : s.buildT < 0 ? t(S.hud.start) : t(S.hud.callEarly)); setHidden(this.bonus, bonus <= 0 || wait); setText(this.bonus, `+${bonus}`); setClass(this.call, 'is-ready', wait);
      setHtml(this.keyBox, glyphHtml(this.o.input.glyph(0, 'ready')));
      const key = s.nextWave.map((g) => `${g.enemy}${g.count}`).join(); if (this.pests.dataset.k !== key) { this.pests.dataset.k = key; this.fill(s.nextWave); }
    } else setText(this.plaque, s.waveLeft === 1 ? t(S.hud.leftOne) : t(S.hud.left, { n: s.waveLeft }));
    void setVar;
  }
  private fill(next: GameState['nextWave']): void {
    const m = new Map<EnemyId, { n: number; paths: Set<number> }>(); for (const g of next) { const e = m.get(g.enemy) ?? { n: 0, paths: new Set() }; e.n += g.count; e.paths.add(g.path); m.set(g.enemy, e); }
    const all = [...m].sort((a, b) => ENEMIES[b[0]].cost - ENEMIES[a[0]].cost); const list = all.slice(0, 5);
    this.pests.replaceChildren(...list.map(([id, v]) => h('li', { class: ENEMIES[id].boss ? 'boss' : '', title: `${t(ENEMIES[id].name)} — ${t(ENEMIES[id].trait)}`, 'aria-label': `${v.n} ${t(v.n > 1 ? ENEMIES[id].plural : ENEMIES[id].name)}` }, el(pestArt(id, true)), h('b.num', null, v.n))));
    if (all.length > 5) this.pests.append(h('li.more.num', null, `+${all.length - 5}`));
  }
}
