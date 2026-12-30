/** Errands: what there is to do out there and what it gives. The three that are nearly done lie on top. */
import { h, mmss, t } from '@/ui/dom';
import { icon } from '@/ui/icons';
import { Screen, headRow } from '@/ui/screens/screen';
import type { UI } from '@/ui';
import { seg } from '@/ui/widgets';
import type { SwarmProfile } from '../../content/profile';
import { big, gift } from '../book';
import { unknownIcon } from '../icons';
import { ERRANDS, ERRAND_GROUPS, inTime, isDone, progress, readStages, type ErrandDef as Errand } from '../rules';
import { N } from '../strings';

const part = (p: SwarmProfile, e: Errand): number => Math.min(1, progress(p, e.id) / Math.max(1, e.goal));
/** open ones that have come far, furthest first */ export const near = (p: SwarmProfile, from = 0.5): Errand[] => ERRANDS.filter((e) => !e.secret && !isDone(p, e.id) && part(p, e) >= from).sort((a, b) => part(p, b) - part(p, a));
/** 1 200 / 1 500, or 2:40 / 3:00 */ export const count = (p: SwarmProfile, e: Errand): string => { const n = Math.min(e.goal, progress(p, e.id)); return inTime(e) ? `${mmss(n)} / ${mmss(e.goal)}` : `${big(Math.floor(n))} / ${big(e.goal)}`; };
export function errandRow(p: SwarmProfile, e: Errand, cls = ''): HTMLElement {
  const E = N.errands, done = isDone(p, e.id), dark = !!e.secret && !done, k = part(p, e), /* finished, but only so many are handed over after one night */ ready = !done && !dark && k >= 1;
  return h('li.nd-er', { class: `${done ? 'done' : ''} ${dark ? 'dark' : ''} ${ready ? 'ready' : ''} ${cls}` }, h('span.nd-egs', null, dark ? h('span.nd-eg', { html: unknownIcon() }) : e.gives.slice(0, 2).map((g) => { const x = gift(g.kind, g.id, g.n); return h('span.nd-eg', { class: 'k-' + g.kind, title: x.name, html: x.icon }); })),
    h('div', null, h('b', null, t(dark ? E.secret : e.name)), h('p', null, t(dark ? E.secretDesc : e.desc)), dark ? null : h('small', null, e.gives.map((g) => (g.kind === 'gold' ? t(N.desk.gold, { n: gift('gold', g.id, g.n).name }) : gift(g.kind, g.id).name)).join(' · ')), ready ? h('em.nd-rdy', null, t(E.ready)) : done || dark || e.goal <= 1 ? null : h('span.nd-prog', null, h('i', { style: { '--p': k.toFixed(3) } }), h('em.num', null, count(p, e)))), done ? h('i.nd-done', { html: icon('check') }) : null);
}
export class ErrandScreen extends Screen {
  private f: 'all' | 'open' | 'done' = 'open';
  constructor(ui: UI) { super(ui, 'page nd-page nd-errands'); void readStages().then(() => { if (this.alive && !this.root.hidden) this.rebuild(); }); }
  protected build(): void {
    const E = N.errands, p = this.ui.store.data.swarm, list = ERRANDS.filter((e) => this.f === 'all' || isDone(p, e.id) === (this.f === 'done')), top = this.f === 'open' ? near(p, 0.4).slice(0, 3) : [];
    const s = seg<'all' | 'open' | 'done'>({ label: t(E.title), value: this.f, options: [{ v: 'open', text: t(E.open) }, { v: 'done', text: t(E.done) }, { v: 'all', text: t(E.all) }], on: (v) => { this.f = v; this.rebuild(); } });
    const sect = (title: string, es: Errand[], cls = ''): HTMLElement | null => (es.length ? h('section', { class: cls }, h('h2', null, title), h('ul.nd-ers', null, es.map((e) => errandRow(p, e)))) : null);
    this.root.append(headRow(t(E.title), () => this.close(), s, t(E.sub, { n: ERRANDS.filter((e) => isDone(p, e.id)).length, m: ERRANDS.length })), h('div.scroll.nd-elist', { tabindex: 0, 'data-k': 'list' }, sect(t(E.near), top, 'near'), ERRAND_GROUPS.map((g) => sect(t(g.name), list.filter((e) => e.group === g.id && !top.includes(e)))), list.length ? null : h('p.latin.quiet', null, t(E.none))));
  }
}
