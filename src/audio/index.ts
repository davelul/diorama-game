/** Public face of the sound department. Every call is a harmless no-op until `init()` has run after a user gesture. */
import type { GameState, LevelId, SimEvent } from '@/sim/types';

export interface Volumes { master: number; music: number; sfx: number; ambience: number }
export class AudioEngine {
  muted = false; protected vol: Volumes = { master: 0.8, music: 0.7, sfx: 0.8, ambience: 0.7 };
  async init(): Promise<void> { /* landing in the next commit */ }
  setVolumes(v: Partial<Volumes>): void { Object.assign(this.vol, v); }
  setScene(_id: 'menu' | LevelId): void { /* */ }
  setListener(_x: number, _z: number, _dist: number, _yaw = 0): void { /* */ }
  ui(_id: string, _n = 0): void { /* */ }
  onEvents(_events: readonly SimEvent[], _state: GameState, _localSlots: readonly number[]): void { /* */ }
  /** `null` = menu, paused or photo mode: ducks, never stops. */
  update(_state: GameState | null, _dt: number): void { /* */ }
}
export const audio = new AudioEngine();
