/** The banner for what comes from the air, an element of its own and not in the queue of titles: a boss card would push it out. Stands over everything, cards too, and reads `skyUi` (view/boards.ts; docs/round4/monsters.md, 12.6 and 12.8). Empty: nothing is shown yet. */
import type { LevelDef } from '@/levels/types';
import type { GameState, SimEvent } from '@/sim/types';
import { View } from '../dom';
import type { Store } from '../store';
import type { Projected } from './radial';
import type { Slips } from './slips';

export interface SkyBannerOptions {
  store: Store; def: LevelDef; slot: number; project(x: number, y: number, z: number): Projected;
  /** a slip in the corner: what it is about, sign, text, seconds */ say: Slips['text'];
}
export class SkyBanner extends View {
  constructor(protected o: SkyBannerOptions) { super('skybanner'); this.root.hidden = true; }
  protected build(): void { /* nothing yet */ }
  update(_s: GameState, _dt: number): void { /* nothing yet */ }
  event(_e: SimEvent): void { /* nothing yet */ }
}
