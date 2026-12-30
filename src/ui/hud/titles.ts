/** Titles over the picture: the wave card low on the left, the boss card low on the right, and the cut-in of a great ability. None of them touches the middle. */
import type { EnemyId, HeroId } from '@/sim/types';
import { ENEMIES, HEROES } from '@/content';
import { View, el, h, setHidden, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { pestPic, heroPic } from '../pictures';

export type CardKind = 'wave' | 'boss' | 'clear' | 'warn';
export class Titles extends View {
  private q: { title: string; line: string; kind: CardKind; ms: number }[] = []; private t = 0; private cur: HTMLElement | null = null; private bossT = 0; private boss: HTMLElement | null = null; private strip: HTMLElement | null = null; private stripT = 0; private live!: HTMLElement;
  constructor() { super('titles'); }
  protected build(): void { this.cur = this.boss = this.strip = null; this.live = h('span.sr', { 'aria-live': 'polite' }); this.root.append(this.live); }
  show(title: string, line: string, kind: CardKind = 'wave', ms = 2300): void { if (this.q.length > 1) this.q.shift(); this.q.push({ title, line, kind, ms }); }
  /** `secs`: as long as it takes to step out of the gate */
  bossCard(id: EnemyId, secs = 2.6, last = false): void {
    const e = ENEMIES[id]; this.boss?.remove(); this.q.length = 0; this.bossT = Math.max(2.2, Math.min(3.2, secs + 0.6));
    this.boss = h('div.bosscard', { 'aria-hidden': 'true' }, h('i.bg'), h('i.rays'), h('div.bpic', { html: pestPic(id) }), h('div.btxt', null, h('small', null, t(last ? S.titles.boss : S.titles.miniboss)), h('b.disp', { style: { '--n': Math.max(8, ...t(e.name).split(/[ -]/).map((w) => w.length)) } }, t(e.name)), h('i.latin', null, e.latin), h('p', null, t(e.trait)))); this.root.append(this.boss); setText(this.live, `${t(e.name)}. ${t(e.trait)}`);
  }
  get bossUp(): boolean { return this.bossT > 0; }
  get cardUp(): boolean { return !!this.cur || this.q.length > 0; }
  cutin(hero: HeroId, color: number): void {
    this.strip?.remove(); this.stripT = 0.62; const H = HEROES[hero]; this.strip = h('div.cutin', { 'aria-hidden': 'true', style: { '--pc': `var(--p${color})` } }, h('i.bg'), h('i.rays'), h('div.cutpic', { html: heroPic(hero, 'r') }), h('b.disp', null, t(H.r.name))); this.root.append(this.strip);
  }
  update(dt: number): void {
    if (this.strip && (this.stripT -= dt) <= 0) { this.strip.remove(); this.strip = null; }
    if (this.boss && (this.bossT -= dt) <= 0) { const b = this.boss; this.boss = null; b.classList.add('out'); setTimeout(() => b.remove(), 240); }
    if (this.cur) { this.t -= dt * 1000; if (this.t <= 0) { const c = this.cur; this.cur = null; c.classList.add('out'); setTimeout(() => c.remove(), 220); } return; }
    if (this.boss) return; const n = this.q.shift(); if (!n) return; this.t = n.ms; this.cur = h('div.wcard', { class: n.kind, 'aria-hidden': 'true' }, h('i.bg'), h('i.tail'), h('b.disp', null, n.title), n.line ? h('p.latin', null, n.line) : null); this.root.append(this.cur); setText(this.live, `${n.title}. ${n.line}`);
  }
}

/** One slim plate at the top: the boss, else a fine specimen, else the last ones that are left. */
export class FoePlate extends View {
  private name!: HTMLElement; private latin!: HTMLElement; private pic!: HTMLElement; private key = '';
  constructor() { super('foeplate'); }
  protected build(): void { this.key = ''; this.pic = h('span.fpic'); this.name = h('b'); this.latin = h('i.latin'); this.root.append(this.pic, h('div.fx', null, h('div.fn', null, this.name, this.latin), h('div.fbar', null, h('i'))));  this.root.hidden = true; }
  set(f: { id: EnemyId; hp: number; note: string; big: boolean } | null): void {
    setHidden(this.root, !f); if (!f) return; const k = `${f.id}|${f.note}|${f.big}`; if (k !== this.key) { this.key = k; this.root.className = `foeplate${f.big ? ' big' : ''}${f.note ? ' noted' : ''}`; this.pic.replaceChildren(el(pestPic(f.id, false))); setText(this.name, t(ENEMIES[f.id].name)); setText(this.latin, f.note || ENEMIES[f.id].latin); } setVar(this.root, '--hp', Math.round(f.hp * 300) / 300);
  }
}
