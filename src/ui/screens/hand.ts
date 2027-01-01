import { h, t } from '../dom';
import { S } from '../strings';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';

/** The towers that go along. Still empty: nothing in the game leads here yet. */
export class HandScreen extends Screen {
  /** `back`: whoever opened the page wants to hear when it closes (the map, the room, the Armoury) */
  constructor(protected f: MenuFlow, private back?: () => void) { super(f.ui, 'page hand'); }
  protected build(): void { this.root.append(headRow(t(S.hand.title), () => this.leave(), null, t(S.hand.sub)), h('div.handgrid')); }
  private leave(): void { this.close(); this.back?.(); }
}
