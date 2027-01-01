/**
 * What the team has won on the way, as far as it is not in the row at the lower left: cluster.ts has the level, the points and "Done well", draft.ts has the cards.
 * Here: where the player's Warden stands on the screen, because that is where a taken card flies, and a word about the chest the first time one falls. Nobody has to fetch it, and nobody can know that.
 */
import type { InputManager } from '@/core/input';
import type { LevelDef } from '@/levels/types';
import type { Command, GameState, SimEvent } from '@/sim/types';
import { View, t } from '../dom';
import { S } from '../strings';
import type { Store } from '../store';
import type { Projected } from './radial';
import type { Slips } from './slips';

export interface GrowthOptions {
  input: InputManager; store: Store; def: LevelDef; slot: number;
  send(c: Command): void; project(x: number, y: number, z: number): Projected;
  /** a slip in the corner: what it is about, sign, text, seconds */ say: Slips['text'];
}
/** The middle of the player's own Warden in CSS pixels, as of the last picture (the middle of the screen before the first). */
export const warden = { x: 0, y: 0 };
export class Growth extends View {
  constructor(protected o: GrowthOptions) { super('growth'); this.root.hidden = true; warden.x = innerWidth / 2; warden.y = innerHeight / 2; }
  protected build(): void { /* nothing of its own on the page */ }
  update(s: GameState, _dt: number): void {
    if (!s.draft) return; const x = s.heroes[this.o.slot]; if (!x) return; const p = this.o.project(x.x, this.o.def.height(x.x, x.z) + 1.3, x.z);
    warden.x = p.behind ? innerWidth / 2 : Math.max(0, Math.min(innerWidth, p.x)); warden.y = p.behind ? innerHeight : Math.max(0, Math.min(innerHeight, p.y));
  }
  event(e: SimEvent): void { if (e.e === 'chest') this.o.say('chest', 'starSolid', t(this.o.store.once('chest') ? S.draft.chestFell : S.draft.chestFellAgain), 4.5, 'good'); }
}
