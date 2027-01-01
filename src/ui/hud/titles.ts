/** Titles over the picture: the wave card low on the left, the boss card low on the right, and the cut-in of a great ability. None of them touches the middle. */
import { EF, type Enemy, type EnemyId, type HeroId } from '@/sim/types';
import { ENEMIES } from '@/content';
import { rAbility } from '@/content/heroes/keys';
import { View, el, h, setHidden, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { pestPic, heroPic } from '../pictures';

/** is it the last wave, the one half-way, or neither of them (null)? */ type When = boolean | null;
/** seconds for a boss card when more bosses are waiting */ const QUICK = 1.4;
/** What to know about somebody at the plate just now, '' = nothing: whoever fills the plate asks for it. */
export const foeNote = (e: Pick<Enemy, 'type' | 'flags' | 'act'>): string => (e.flags & EF.GUARD && !(e.flags & EF.TOAD) ? t(S.foe.door) : e.flags & EF.HIDDEN ? t(S.foe.dark) : e.type === 'dragon' && e.act === 'pant' ? t(S.foe.pant) : '');
export type CardKind = 'wave' | 'boss' | 'clear' | 'warn';
export class Titles extends View {
  private q: { title: string; line: string; kind: CardKind; ms: number }[] = []; private t = 0; private cur: HTMLElement | null = null; private bossT = 0; private bossAge = 0; private flipAt = 0; private boss: HTMLElement | null = null; private bossId: EnemyId | null = null; /** arrivals wait their turn: nobody is thrown out by the next one */ private bosses: { id: EnemyId; secs: number; last: When }[] = []; private strip: HTMLElement | null = null; private stripT = 0; private live!: HTMLElement;
  constructor() { super('titles'); }
  protected build(): void { this.cur = this.boss = this.strip = null; this.bosses = []; this.bossId = null; this.live = h('span.sr', { 'aria-live': 'polite' }); this.root.append(this.live); }
  show(title: string, line: string, kind: CardKind = 'wave', ms = 2300): void { if (this.q.length > 1) this.q.shift(); this.q.push({ title, line, kind, ms }); }
  /** `secs`: as long as it takes to step out of the gate. Several at once come one after the other, and shorter. */
  bossCard(id: EnemyId, secs = 2.6, last: When = false): void {
    if (this.boss && this.bossId === id || this.bosses.some((b) => b.id === id)) return; this.q.length = 0; secs = Math.max(2.2, Math.min(3.2, secs + 0.6));
    if (this.boss) { this.bosses.push({ id, secs: QUICK, last }); this.bossT = Math.min(this.bossT, Math.max(0.1, QUICK - this.bossAge)); } else this.present(id, secs, last);
  }
  private present(id: EnemyId, secs: number, last: When): void {
    const e = ENEMIES[id]; this.bossT = secs; this.bossAge = this.flipAt = 0; this.bossId = id;
    this.boss = h('div.bosscard', { 'aria-hidden': 'true' }, h('i.bg'), h('i.rays'), h('div.bpic', { html: pestPic(id) }), h('div.btxt', null, h('div.bsm', null, last === null ? null : h('small', null, t(last ? S.titles.boss : S.titles.miniboss)), e.alt > 0 ? h('small.sky', null, el(icon('wing', 'sm')), t(S.air.title)) : null), h('b.disp', { style: { '--n': Math.max(8, ...t(e.name).split(/[ -]/).map((w) => w.length)) } }, t(e.name)), h('p', null, t(e.trait)))); this.root.append(this.boss); setText(this.live, `${t(e.name)}. ${t(e.trait)}`);
  }
  /** the figure in your hands, on the screen: the boss card steps to the other side rather than stand on it */
  keepOff(l: number, t: number, r: number, b: number): void {
    const c = this.boss; if (!c || this.bossAge < this.flipAt) return; const on = (): boolean => r > c.offsetLeft && l < c.offsetLeft + c.offsetWidth && b > c.offsetTop && t < c.offsetTop + c.offsetHeight;
    if (on()) { c.classList.toggle('aside'); if (on()) c.classList.toggle('aside'); this.flipAt = this.bossAge + 0.4; }
  }
  get bossUp(): boolean { return this.bossT > 0; }
  /** whose card is up */ get naming(): EnemyId | null { return this.bossId; }
  get cardUp(): boolean { return !!this.cur || this.q.length > 0; }
  cutin(hero: HeroId, color: number): void {
    this.strip?.remove(); this.stripT = 0.62; this.strip = h('div.cutin', { 'aria-hidden': 'true', style: { '--pc': `var(--p${color})` } }, h('i.bg'), h('i.rays'), h('div.cutpic', { html: heroPic(hero, 'r') }), h('b.disp', null, t(rAbility({ hero }).name))); this.root.append(this.strip);
  }
  update(dt: number): void {
    if (this.strip && (this.stripT -= dt) <= 0) { this.strip.remove(); this.strip = null; }
    this.bossAge += dt; if (this.boss && (this.bossT -= dt) <= 0) { const b = this.boss; this.boss = null; this.bossId = null; b.classList.add('out'); setTimeout(() => b.remove(), 240); const n = this.bosses.shift(); if (n) this.present(n.id, n.secs, n.last); }
    if (this.cur) { this.t -= dt * 1000; if (this.t <= 0) { const c = this.cur; this.cur = null; c.classList.add('out'); setTimeout(() => c.remove(), 220); } return; }
    if (this.boss) return; const n = this.q.shift(); if (!n) return; this.t = n.ms; this.cur = h('div.wcard', { class: n.kind, 'aria-hidden': 'true' }, h('i.bg'), h('i.tail'), h('b.disp', null, n.title), n.line ? h('p.latin', null, n.line) : null); this.root.append(this.cur); setText(this.live, `${n.title}. ${n.line}`);
  }
}

/** One slim plate at the top: the boss, else a fine specimen, else the last ones that are left. More bosses than one: each has its own bar, the others small beneath. */
export class FoePlate extends View {
  private name!: HTMLElement; private latin!: HTMLElement; private pic!: HTMLElement; private more!: HTMLElement; private key = ''; private keys = '';
  constructor() { super('foeplate'); }
  protected build(): void { this.key = this.keys = ''; this.more = h('div.fmore'); this.pic = h('span.fpic'); this.name = h('b'); this.latin = h('i.latin'); this.root.append(this.pic, h('div.fx', null, h('div.fn', null, this.name, this.latin), h('div.fbar', null, h('i'))), this.more); this.root.hidden = true; }
  set(f: { id: EnemyId; hp: number; note: string; big: boolean } | null, more: readonly { type: EnemyId; hp: number; maxHp: number }[] = []): void {
    setHidden(this.root, !f); if (!f) return; const k = `${f.id}|${f.note}|${f.big}`; if (k !== this.key) { this.key = k; this.root.className = `foeplate${f.big ? ' big' : ''}${f.note ? ' noted' : ''}`; this.pic.replaceChildren(el(pestPic(f.id, false))); const nm = t(ENEMIES[f.id].name); setText(this.name, nm); setVar(this.name, '--n', Math.max(8, nm.length)); setText(this.latin, f.note); } setVar(this.root, '--hp', Math.round(f.hp * 300) / 300);
    const ks = more.map((e) => e.type).join(); if (ks !== this.keys) { this.keys = ks; this.more.replaceChildren(...more.map((e) => h('div.fslim', { role: 'img', 'aria-label': t(ENEMIES[e.type].name) }, h('span.fpic', null, el(pestPic(e.type, false))), h('div.fbar', null, h('i'))))); } more.forEach((e, i) => setVar(this.more.children[i] as HTMLElement, '--hp', Math.round((e.hp / e.maxHp) * 300) / 300));
  }
}
