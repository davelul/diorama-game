import { h, t } from '../dom';
import { S } from '../strings';
import { icon, towerIcon } from '../icons';
import { pestArt } from '../pests-art';
import { thingIcon } from '../icons-things';
import { button } from '../widgets';
import { Screen, headRow } from './screen';

/** The instruction sheet: six engraved plates on one piece of paper. */
export class HowScreen extends Screen {
  constructor(ui: ConstructorParameters<typeof Screen>[0]) { super(ui, 'page how'); }
  protected build(): void {
    const art = [
      `<span class="a1">${pestArt('beetle')}</span><span class="a2">${icon('lamp')}</span><i class="road"></i>`,
      `<span class="a3">${icon('person')}</span><span class="a4">${icon('bow')}</span><span class="a5">${icon('steady')}</span>`,
      `<span class="b1">${icon('coin')}</span><span class="b2">${icon('coin')}</span><span class="b3">${icon('coin')}</span><span class="b4">${towerIcon('watch')}</span>`,
      `<span class="c1">${towerIcon('thimble')}</span><i class="fork"></i><span class="c2">${towerIcon('thimble', 'a')}</span><span class="c3">${towerIcon('thimble', 'b')}</span>`,
      `<i class="cardlet p0">${thingIcon('string')}</i><i class="cardlet p1">${thingIcon('arrowhead')}</i><i class="cardlet p2">${thingIcon('shoe')}</i>`,
      `<span class="d1">${icon('bell')}</span><span class="d2">${pestArt('silverfish')}</span><i class="rings"></i>`,
    ];
    this.root.append(headRow(t(S.how.title), () => this.close()), h('div.scroll.howsheet', null, h('ol.pnl.paper', null, S.how.steps.map((x, i) => h('li', null, h('div.fig', { html: art[i], class: 'f' + i }), h('h2', null, h('span.num', null, `${i + 1}`), t(x.t)), h('p', null, t(x.d)))))), h('div.foot', null, button(t(S.common.ok), { kind: 'brass', auto: true, on: () => this.close() })));
  }
}
