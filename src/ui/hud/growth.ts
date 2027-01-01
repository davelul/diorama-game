/** What the team has won on the way, on the screen: the level and how far it is to the next, the chest that waits, "Done well" (docs/round4/growth.md, 2 and 3). The cards themselves are in draft.ts. Empty: nothing is shown yet. */
import type { InputManager } from '@/core/input';
import type { LevelDef } from '@/levels/types';
import type { Command, GameState, SimEvent } from '@/sim/types';
import { View } from '../dom';
import type { Store } from '../store';
import type { Projected } from './radial';
import type { Slips } from './slips';

export interface GrowthOptions {
  input: InputManager; store: Store; def: LevelDef; slot: number;
  send(c: Command): void; project(x: number, y: number, z: number): Projected;
  /** a slip in the corner: what it is about, sign, text, seconds */ say: Slips['text'];
}
export class Growth extends View {
  constructor(protected o: GrowthOptions) { super('growth'); this.root.hidden = true; }
  protected build(): void { /* nothing yet */ }
  update(_s: GameState, _dt: number): void { /* nothing yet */ }
  event(_e: SimEvent): void { /* nothing yet */ }
}
