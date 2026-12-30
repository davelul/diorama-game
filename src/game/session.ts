/** A running game as seen by the app: played alone, or networked (src/net implements the same interface for host and guest). */
import type { LevelDef } from '@/levels/types';
import { Sim, type SlotCommand } from '@/sim/sim';
import { TICK, type Command, type GameState, type MoveInput, type RunSetup, type SimEvent } from '@/sim/types';

export interface Session {
  readonly state: GameState;
  readonly def: LevelDef;
  /** the hero controlled on this machine: one machine, one player */
  readonly slot: number;
  /** the same as a list, for the views */
  readonly localSlots: number[];
  readonly isHost: boolean;
  readonly online: boolean;
  /** 0..1 between the previous and current tick */
  readonly alpha: number;
  paused: boolean;
  setInput(slot: number, i: MoveInput): void;
  send(slot: number, cmd: Command): void;
  update(dt: number): void;
  drainEvents(): SimEvent[];
  dispose(): void;
}
export class LocalSession implements Session {
  readonly sim: Sim; readonly isHost = true; readonly online = false; paused = false; alpha = 1;
  private acc = 0; private inputs: (MoveInput | undefined)[] = []; private cmds: SlotCommand[] = []; private ev: SimEvent[] = [];
  readonly localSlots: number[];
  constructor(setup: RunSetup, readonly def: LevelDef, readonly slot = 0) { this.localSlots = [slot]; this.sim = new Sim(setup, def); }
  get state(): GameState { return this.sim.state; }
  setInput(slot: number, i: MoveInput): void { this.inputs[slot] = i; }
  send(slot: number, cmd: Command): void { this.cmds.push({ slot, cmd }); }
  update(dt: number): void {
    if (this.paused) return;
    this.acc = Math.min(this.acc + dt * Math.max(1, this.sim.state.speed), 0.25);
    while (this.acc >= TICK) { this.acc -= TICK; const c = this.cmds; this.cmds = []; for (const e of this.sim.step(this.inputs, c)) this.ev.push(e); }
    this.alpha = this.acc / TICK;
  }
  drainEvents(): SimEvent[] { const e = this.ev; this.ev = []; return e; }
  dispose(): void { /* nothing */ }
}
