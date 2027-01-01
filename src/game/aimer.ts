/**
 * The hand of a player: keys, mouse, stick and thumb become a direction for the weapon and a place for an ability. One for both games; what a game knows comes in through `AimerWorld` (aim-guard.ts, swarm/aim-night.ts).
 * No DOM, no three.js: tests drive it with a made-up input.
 * Not written yet (docs/round4/controls.md, 8): for now an ability goes off the moment its key is pressed and the game chooses the place (`autoAim`), and the weapon finds its own target.
 */
import type { Action, DeviceKind, InputManager } from '@/core/input';
import type { ShapeSpec } from '@/content/shapes';
import type { AimFoe, AimFriend, AimTower } from '@/sim/aim';
import type { Aim, Ground, Landing, Stand } from '@/sim/landing';
import { SLOTS, type AbilitySlot, type Command, type Form, type MoveInput } from '@/sim/types';
import type { Settings } from '@/ui/store';

export type Device = DeviceKind;
/** What the player has chosen about it. */
export type AimSettings = Pick<Settings, 'autoAttack' | 'castMode' | 'assist' | 'camLean' | 'touchSwap'>;
/** The Warden who aims, in the words both games have for one. again: 1 + the slot of a second press that is open, 0 = none; againT: seconds left; againX, againZ: where it goes */
export type AimHero = Stand & { again: number; againT: number; againX: number; againZ: number };
/** Without x, z the game chooses the place. id: a monster or a tower, -1 - slot = a friend */
export type Cast = Omit<Extract<Command, { t: 'cast' }>, 't'>;
/** What the hand does, one frame long: goes into the MoveInput as it is. */
export type Handed = Required<Pick<MoveInput, 'aim' | 'dist' | 'atk' | 'hold' | 'focus'>>;

/** All the Aimer knows of the game it is in. Everything is asked for anew each frame: session, Warden and camera may change while a run goes on. */
export interface AimerWorld {
  /** null = nobody to aim for: gone, carried off, lying down */ hero(): AimHero | null;
  /** seconds until this one can go off, 0 = now. The great one has no seconds: 0 when it is charged, else 99 */ left(slot: AbilitySlot): number;
  /** the same as a share, 0..1, 1 = now: what the ring fills to */ ready(slot: AbilitySlot): number;
  /** 0 = not taken */ rank(slot: AbilitySlot): number; form(slot: AbilitySlot): Form;
  /** how far the weapon reaches, units */ range(): number;
  /** monsters, each where it will be so many seconds from now, on this screen */ foes(sec: number): readonly AimFoe[];
  towers(): readonly AimTower[]; /** the other Wardens who are up */ friends(): readonly AimFriend[];
  readonly ground: Ground;
  /** the point under the mouse, on the ground or, beside the island, on the plane the Warden stands on; null = the mouse is not over the picture */ aimPoint(): Aim | null;
  /** where the line of sight through the mouse is at this height of the world: assist() asks with the middle of each body. null = it never gets there */ rayAt(y: number): Aim | null;
  send(c: Cast): void;
  /** cards on the table, a page, a photo, the ring round a site, the run is over: nothing may be aimed */ blocked(): boolean;
  /** seconds this screen is behind, and a word needs to arrive: 0 for the host and alone */ readonly lag: number;
}

/** What is being aimed, for whoever draws it (view/aim.ts, brackets, cursor, tiles). Everybody reads it from the board, view/boards.ts. */
export interface AimUi {
  /** 0 = nothing, else 1 + the place in SLOTS */ slot: 0 | 1 | 2 | 3 | 4;
  l: Landing | null; spec: ShapeSpec | null;
  /** ok: let go and it goes off. wait: it has been let go a breath too early and goes off by itself. none: nobody there, or not ready. drop: letting go puts it away */ state: 'ok' | 'wait' | 'none' | 'drop';
  ready: number /* 0..1 */; inside: number[] /* ids */; n: number; /** the monster the assist has chosen, 0 = none */ lock: number;
  /** the hand */ x: number; z: number; device: Device;
}

export class Aimer {
  readonly ui: AimUi = { slot: 0, l: null, spec: null, state: 'none', ready: 1, inside: [], n: 0, lock: 0, x: 0, z: 0, device: 'kbm' };
  private readonly out: Handed = { aim: 0, dist: 0, atk: 0, hold: 0, focus: 0 };
  constructor(private input: InputManager, private world: AimerWorld, protected readonly settings: () => AimSettings) {}

  /** Once a frame, before the input goes to the session. atk 0 = the weapon finds its own target. The same object every time. */
  frame(_dt: number): Handed { this.ui.device = this.input.device(0); return this.out; }

  /** A key has gone down or come up and nobody above had a use for it: the HUD hands on every press and every release (Hud.action). True = it was one of an ability. */
  action(a: Action, down: boolean, rep = false): boolean {
    const slot = this.slotOf(a); if (!slot) return false;
    if (down && !rep && this.world.hero() && !this.world.blocked()) this.world.send({ slot }); return true;
  }
  /** One key for everything but the great one, as long as a Warden starts with one ability: the first that is there. */
  private slotOf(a: Action): AbilitySlot | null { return a === 'r' ? 'r' : a === 'q' ? SLOTS.find((s) => s !== 'r' && this.world.rank(s) > 0) ?? 'a' : null; }

  /** A page, a photo, the end of the run, another session: whatever is being aimed is put away, nothing is spent. */
  cancel(_why: string): void { const u = this.ui; u.slot = 0; u.l = u.spec = null; u.state = 'none'; u.inside.length = 0; u.n = u.lock = 0; }
}
