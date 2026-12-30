/**
 * Upper right: which wave, how far, and between waves what comes next with the bell to call it. A strip of small leaning boxes is
 * the whole run: the boxes with a knot give a charm, the marked ones have a boss.
 */
import type { GameState, EnemyId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { ENEMIES, RULES, earlyBonus } from '@/content';
import type { InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { pestArt } from '../pests-art';
import { icon } from '../icons';
import { glyphHtml, uiBus } from '../widgets';

export class WaveBox extends View {
  private num!: HTMLElement; private of!: HTMLElement; private left!: HTMLElement; private strip!: HTMLElement; private segs: HTMLElement[] = []; private wave = -1; private endless = false;
  constructor(private o: { def: LevelDef }) { super('wavebox'); }
  protected build(): void {
    const n = this.o.def.waveCount, mini = this.o.def.roster?.miniboss?.wave; this.wave = -1; this.num = h('b.num.wn'); this.of = h('span.wof'); this.left = h('span.wleft', { role: 'status' });
    this.segs = Array.from({ length: n }, (_, i) => { const w = i + 1, draft = w === RULES.draftFirst || (w > RULES.draftFirst && w % RULES.draftEvery === 0 && w < n); return h('i', { class: `${w === n ? 'boss' : w === mini ? 'mini' : ''}${draft ? ' knot' : ''}` }, h('i')); }); this.strip = h('div.wstrip', { 'aria-hidden': 'true' }, this.segs);
    this.root.append(h('div.wh', null, h('small', null, t(S.common.wave)), this.num, this.of, this.left), this.strip);
  }
  update(s: GameState): void {
    const endless = s.waves > 900, build = s.phase === 'build'; if (s.wave !== this.wave || endless !== this.endless) { if (this.wave >= 0) replay(this.num, 'tick'); this.wave = s.wave; this.endless = endless; setText(this.num, s.wave); setText(this.of, endless ? '' : `/${s.waves}`); setHidden(this.strip, endless); this.segs.forEach((e, i) => { setClass(e, 'done', i + 1 < s.wave); setClass(e, 'now', i + 1 === s.wave); }); }
    const seg = this.segs[s.wave - 1]; if (seg) setVar(seg, '--f', q(build || !s.waveSize ? 0 : 1 - s.waveLeft / s.waveSize, 60));
    setText(this.left, build ? '' : s.waveLeft === 1 ? t(S.hud.leftOne) : t(S.hud.left, { n: s.waveLeft })); setClass(this.root, 'fight', !build);
  }
}

/** What comes next, and the bell. Also there late in a wave, when the next one may be called on top of the stragglers. */
export class NextBox extends View {
  private clock!: HTMLElement; private pests!: HTMLElement; private call!: HTMLButtonElement; private txt!: HTMLElement; private bonus!: HTMLElement; private kb!: HTMLElement; private lastSec = -1; private isReady = false; private key = '';
  constructor(private o: { input: InputManager; slot: number; onReady(on: boolean): void }) { super('nextbox'); }
  get button(): HTMLElement { return this.call; }
  protected build(): void {
    this.key = ''; this.clock = h('b.num.clock'); this.pests = h('ul.next', { 'aria-label': t(S.hud.next) }); this.txt = h('span'); this.bonus = h('span.num.bonus'); this.kb = h('span.kb');
    this.call = h<HTMLButtonElement>('button.btn.brass.callbtn', { tabindex: -1, on: { click: () => { this.o.onReady(!this.isReady); uiBus.sound('stamp'); } } }, el(icon('bell')), this.txt, this.bonus, this.kb); this.root.append(h('div.nh', null, h('small', null, t(S.hud.next)), this.clock), this.pests, this.call); this.root.hidden = true;
  }
  update(s: GameState): void {
    const build = s.phase === 'build', late = s.phase === 'wave' && !!s.canCall && s.wave < s.waves, show = (build && !s.draft) || late; setHidden(this.root, !show); setClass(this.root, 'late', late); if (!show) { this.lastSec = -1; return; }
    const sec = Math.ceil(s.buildT); setText(this.clock, late ? '' : s.buildT < 0 ? t(S.hud.calm) : `0:${String(Math.max(0, sec)).padStart(2, '0')}`); setClass(this.clock, 'soon', build && s.buildT >= 0 && s.buildT <= 5);
    if (build && sec !== this.lastSec) { if (sec <= 5 && sec > 0 && this.lastSec > 0) uiBus.sound('tick'); this.lastSec = sec; }
    this.isReady = !!s.ready[this.o.slot]; const alive = s.heroes.filter((x) => x.state !== 'gone'), wait = this.isReady && alive.length > 1, bonus = build ? earlyBonus(s) : 0;
    setText(this.txt, wait ? t(S.hud.readyN, { a: alive.filter((x) => s.ready[x.id]).length, b: alive.length }) : late ? t(S.hud.callNext) : s.buildT < 0 ? t(S.hud.start) : t(S.hud.callEarly)); setHidden(this.bonus, bonus <= 0 || wait); setText(this.bonus, `+${bonus}`); setClass(this.call, 'is-ready', wait); setHtml(this.kb, glyphHtml(this.o.input.glyph(0, 'ready')));
    const key = s.nextWave.map((g) => `${g.enemy}${g.count}`).join(); if (this.key !== key) { this.key = key; this.fill(s.nextWave); }
  }
  private fill(next: GameState['nextWave']): void {
    const m = new Map<EnemyId, number>(); for (const g of next) m.set(g.enemy, (m.get(g.enemy) ?? 0) + g.count); const all = [...m].sort((a, b) => ENEMIES[b[0]].cost - ENEMIES[a[0]].cost);
    this.pests.replaceChildren(...all.slice(0, 6).map(([id, n]) => h('li', { class: ENEMIES[id].boss ? 'boss' : '', title: `${t(ENEMIES[id].name)}: ${t(ENEMIES[id].trait)}`, 'aria-label': `${n} ${t(n > 1 ? ENEMIES[id].plural : ENEMIES[id].name)}` }, el(pestArt(id, true)), h('b.num', null, n)))); if (all.length > 6) this.pests.append(h('li.more.num', null, `+${all.length - 6}`));
  }
}
