/** Alone at the table. The networked sessions (src/swarm/net) have the same face: `SwarmSession`. */
import { loadStage, type StageDef } from './stages';
import { SwarmSim, type SlotCommand } from './sim';
import { TICK, type MoveInput, type SwarmCommand, type SwarmEvent, type SwarmSession, type SwarmSetup, type SwarmState } from './types';

export class LocalSwarmSession implements SwarmSession {
  readonly sim: SwarmSim; readonly slot = 0; readonly isHost = true; alpha = 1; paused = false; private acc = 0; private readonly input: MoveInput[]; private cmds: SlotCommand[] = []; private ev: SwarmEvent[] = [];
  constructor(setup: SwarmSetup, readonly stage: StageDef) { this.sim = new SwarmSim(setup, stage); this.input = setup.players.map(() => ({ mx: 0, mz: 0 })); }
  static async create(setup: SwarmSetup): Promise<LocalSwarmSession> { return new LocalSwarmSession(setup, await loadStage(setup.stage)); }
  get state(): SwarmState { return this.sim.state; }
  setInput(m: MoveInput): void { this.drive(0, m); }
  /** bots and tests move the others */ drive(slot: number, m: MoveInput): void { const i = this.input[slot]; if (i) { i.mx = m.mx; i.mz = m.mz; i.aim = m.aim; i.dist = m.dist; i.atk = m.atk; i.hold = m.hold; i.focus = m.focus; } }
  send(c: SwarmCommand): void { this.cmds.push({ slot: 0, c }); } sendAs(slot: number, c: SwarmCommand): void { this.cmds.push({ slot, c }); }
  update(dt: number): void {
    if (this.paused) return; this.acc = Math.min(this.acc + dt * Math.max(1, this.state.speed), 0.25);
    while (this.acc >= TICK) { this.acc -= TICK; this.step(); } this.alpha = this.acc / TICK;
  }
  step(): void { const c = this.cmds; this.cmds = []; for (const e of this.sim.step(this.input, c)) this.ev.push(e); }
  drain(): SwarmEvent[] { const e = this.ev; this.ev = []; return e; }
  dispose(): void { this.ev = []; }
}
