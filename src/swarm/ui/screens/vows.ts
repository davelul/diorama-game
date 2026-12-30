/** Eleven things one may promise before the night. Four at most; each pays. */
import { el, h, t } from '@/ui/dom';
import { icon } from '@/ui/icons';
import { Screen, headRow } from '@/ui/screens/screen';
import type { UI } from '@/ui';
import { button, uiBus } from '@/ui/widgets';
import { VOWS, VOWS_BY, type VowDef } from '../../content/vows';
import { dropIcon, vowIcon } from '../icons';
import { N } from '../strings';

export const vowPay = (v: readonly string[]): number => Math.round(v.reduce((a, id) => a + (VOWS_BY[id]?.pay ?? 0), 0) * 100);
export const vowCount = (n: number): string => (n === 0 ? t(N.desk.noVows) : n === 1 ? t(N.desk.oneVow) : t(N.desk.nVows, { n }));
export class VowScreen extends Screen {
  constructor(ui: UI, private vows: string[], private on: (v: string[]) => void) { super(ui, 'page nd-page nd-vowpage'); }
  protected build(): void {
    const D = N.desk, v = this.vows, clash = (d: VowDef): VowDef | null => { const o = v.find((x) => d.not?.includes(x) || VOWS_BY[x]?.not?.includes(d.id)); return o ? VOWS_BY[o] : null; };
    this.root.append(headRow(t(D.vows), () => this.close(), null, t(D.vowsSub)), h('div.scroll.nd-vows', null, VOWS.map((d, i) => { const on = v.includes(d.id), c = on ? null : clash(d), full = !on && v.length >= 4;
      return h('button.nd-vow', { 'aria-pressed': String(on), class: c || full ? 'no' : '', 'data-k': d.id, 'data-auto': i === 0 || undefined, 'data-snd': 'switch', on: { click: () => { if (c || full) { uiBus.sound('deny'); return; } this.vows = on ? v.filter((x) => x !== d.id) : [...v, d.id]; this.on(this.vows); this.rebuild(); } } }, h('span.nd-vi', { html: vowIcon(d.id) }), h('span.nd-vt', null, h('b', null, t(d.name)), h('span', null, t(d.desc)), c ? h('small', null, t(D.vowNot, { name: t(c.name) })) : null), h('em.num', null, `+${Math.round(d.pay * 100)} %`), h('i.nd-tick', { html: on ? icon('check', 'sm') : '' })); })),
      h('div.foot.nd-foot', null, h('p.nd-sum', null, h('b', null, vowCount(v.length)), h('span', null, el(dropIcon('coin', 'sm')), t(D.pay, { n: vowPay(v) }), v.length >= 4 ? ` · ${t(D.vowMax)}` : '')), button(t(D.done), { kind: 'brass', size: 'big', on: () => this.close() })));
  }
}
