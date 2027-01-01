import { h, t } from '../dom';
import { S } from '../strings';
import { button } from '../widgets';
import { icon } from '../icons';
import { mark } from '../logo';
import { NIGHT, skyBehind } from './isle';
import { Screen } from './screen';
import type { UI } from '../ui';

export type FailKind = 'webgl' | 'crash' | 'context';
/** When the sky stays shut: the Hearth without its fire, what is wrong, and what helps. */
export class FailScreen extends Screen {
  constructor(ui: UI, private kind: FailKind, private detail?: string) { super(ui, 'failing'); }
  protected build(): void {
    const w = this.kind === 'webgl'; this.root.append(skyBehind(NIGHT), h('section.pnl.paper.sorry', null, h('span.sic', { html: mark() + icon('warn') }), h('h1', null, t(w ? S.fail.webgl : S.fail.crash)), h('p', null, t(w ? S.fail.webglSub : this.kind === 'context' ? S.fail.context : S.fail.crashSub)), button(t(S.fail.reload), { kind: 'brass', auto: true, on: () => location.reload() }), this.detail ? h('details', null, h('summary', null, t(S.fail.details)), h('pre.scroll', null, this.detail)) : null));
  }
  override onBack(): boolean { return true; }
}
