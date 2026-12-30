import type { LevelId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import type { StageDef } from '@/swarm/stages';
import type { StageId } from '@/swarm/types';
import { el, h, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { playerSign } from '../icons';
import { levelEmblem, levelInfo, photo, tint, tintNight } from '../levels-info';
import { wantHero, wantPest } from '../pictures';
import { Screen } from './screen';
import type { UI } from '../ui';

/** A museum label and a brass rule that fills. */
export class LoadingScreen extends Screen {
  private p = 0; private shown = 0; private bar!: HTMLElement; private step!: HTMLElement; private others!: HTMLElement;
  private night: StageDef | null = null;
  constructor(ui: UI, private o: { levelId?: LevelId; def?: LevelDef; /** an arena of Night Swarm */ stage?: StageId }) { super(ui, 'loading'); const d = ui.store.data; wantHero(d.hero, 'face'); wantHero(d.hero, 'r'); }
  protected build(): void {
    const st = this.o.stage, id = this.o.def?.id ?? this.o.levelId; const i = id && !st ? levelInfo(id) : null, d = this.night ?? this.o.def ?? i; this.root.setAttribute('aria-label', t(S.load.title));
    if (st) { tintNight(st); photo(this.root, st); } else if (i) { tint(i.id); photo(this.root, i.id); }
    this.bar = h('i'); this.step = h('span.lstep', { role: 'status' }); this.others = h('div.lothers');
    this.root.append(h('i.lback'), h('i.ldots'), h('span.lem', { html: i ? levelEmblem(i.id) : '' }), h('section.llabel', null, d ? [h('small.latin', null, t(d.place)), h('h1', null, t(d.name)), h('p.latin', null, t(d.blurb))] : [h('h1', null, t(st ? S.menu.swarm : S.title)), h('p.latin', null, t(st ? S.load.dusk : S.load.first))], h('div.lbar', { role: 'progressbar', 'aria-label': t(S.load.title) }, this.bar), this.step, this.others)); this.progress(this.p);
  }
  def(d: LevelDef): void { this.o.def = d; for (const b of [d.roster.miniboss, d.roster.boss]) if (b) wantPest(b.enemy); this.rebuild(); }
  /** STAND-IN by the lead: name, place and words of the arena belong here */
  stage(d: StageDef): void { this.o.stage = d.id; this.night = d; this.rebuild(); }
  progress(p: number): void { this.p = Math.max(this.p, Math.min(1, p)); setVar(this.bar, '--p', this.p.toFixed(3)); const w = this.o.stage ? S.load.nightSteps : S.load.steps; setText(this.step, t(w[Math.min(w.length - 1, Math.floor(this.p * w.length))])); }
  /** online: how far the others have come */
  team(list: { name: string; progress: number; color: number; /** seat in the run */ slot?: number }[]): void { this.others.replaceChildren(...list.map((x) => h('span', { style: { '--pc': `var(--p${x.color})`, '--p': x.progress } }, h('b', null, x.slot === undefined ? null : el(playerSign(x.slot)), x.name), h('i')))); }
  async done(): Promise<void> { this.progress(1); await new Promise((r) => setTimeout(r, 180)); this.root.classList.add('leaving'); this.passive = true; await new Promise((r) => setTimeout(r, this.ui.calm ? 0 : 260)); this.close(); }
  override onBack(): boolean { return true; }
  override tick(): void { void this.shown; }
}
