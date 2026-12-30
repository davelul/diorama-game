import type { LevelId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { h, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { hasPreview, levelEmblem, levelInfo, previewUrl } from '../levels-info';
import { Screen } from './screen';
import type { UI } from '../ui';

/** A museum label and a brass rule that fills. */
export class LoadingScreen extends Screen {
  private p = 0; private shown = 0; private bar!: HTMLElement; private step!: HTMLElement; private others!: HTMLElement;
  constructor(ui: UI, private o: { levelId?: LevelId; def?: LevelDef }) { super(ui, 'loading'); }
  protected build(): void {
    const id = this.o.def?.id ?? this.o.levelId; const i = id ? levelInfo(id) : null, d = this.o.def ?? i; this.root.setAttribute('aria-label', t(S.load.title));
    const pic = h('div.lpic'); if (i) { this.root.style.setProperty('--s0', i.sky[0]); this.root.style.setProperty('--s1', i.sky[1]); this.root.style.setProperty('--s2', i.sky[2]); pic.innerHTML = levelEmblem(i.id); void hasPreview(i.id).then((ok) => { if (ok) { this.root.style.setProperty('--pic', `url("${previewUrl(i.id)}")`); this.root.classList.add('photo'); } }); }
    this.bar = h('i'); this.step = h('span.lstep', { role: 'status' }); this.others = h('div.lothers');
    this.root.append(h('div.lglow'), h('section.paper.ruled.llabel', null, i ? pic : null, d ? [h('small.fig', null, t(d.place)), h('h1', null, t(d.name)), h('p', null, t(d.blurb))] : [h('h1', null, t(S.title)), h('p', null, t(S.load.first))], h('div.lbar', { role: 'progressbar', 'aria-label': t(S.load.title) }, this.bar), this.step), this.others); this.progress(this.p);
  }
  def(d: LevelDef): void { this.o.def = d; this.rebuild(); }
  progress(p: number): void { this.p = Math.max(this.p, Math.min(1, p)); setVar(this.bar, '--p', this.p.toFixed(3)); setText(this.step, t(S.load.steps[Math.min(S.load.steps.length - 1, Math.floor(this.p * S.load.steps.length))])); }
  /** online: how far the others have come */
  team(list: { name: string; progress: number; color: number }[]): void { this.others.replaceChildren(...list.map((x) => h('span', { style: { '--pc': `var(--p${x.color})`, '--p': x.progress } }, x.name, h('i')))); }
  async done(): Promise<void> { this.progress(1); await new Promise((r) => setTimeout(r, 180)); this.root.classList.add('leaving'); this.passive = true; await new Promise((r) => setTimeout(r, this.ui.calm ? 0 : 520)); this.close(); }
  override onBack(): boolean { return true; }
  override tick(): void { void this.shown; }
}
