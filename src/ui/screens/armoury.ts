import { h, t } from '../dom';
import { S } from '../strings';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';

/** Where towers are learned and made better. Still empty: nothing in the game leads here yet. */
export class ArmouryScreen extends Screen {
  constructor(protected f: MenuFlow) { super(f.ui, 'page armoury'); }
  protected build(): void { this.root.append(headRow(t(S.armoury.title), () => this.close(), null, t(S.armoury.sub)), h('div.towers')); }
}
