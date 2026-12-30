/** The interface over a night. STAND-IN; owned by `hud`. Mounted by the glue (run.ts); everything it needs comes in through the options, everything the player decides goes out through `send`. */
import type { InputManager } from '@/core/input';
import type { UI } from '@/ui';
import type { StageDef } from '../stages/types';
import type { SwarmCommand, SwarmEvent, SwarmState } from '../types';
export interface SwarmHudOptions { ui: UI | null; root: HTMLElement; state: SwarmState; stage: StageDef; slot: number; input: InputManager | null; net: boolean; send(c: SwarmCommand): void; /** where a world place is on the screen (px), for names, arrows and numbers */ project(x: number, y: number, z: number): { x: number; y: number; on: boolean }; /** pause page, leave, stay out … handled by the game */ menu(what: 'pause' | 'resume' | 'leave' | 'invite'): void }
export interface SwarmHud { event(e: SwarmEvent): void; update(s: SwarmState, dt: number, net?: { ping: number; reconnecting: boolean; note: string }): void; /** news on a slip of paper */ toast(text: string): void; /** a page lies over it */ covered: boolean; dispose(): void }
export function createSwarmHud(o: SwarmHudOptions): SwarmHud {
  const el = document.createElement('div'); el.style.cssText = 'position:absolute;left:50%;top:10px;transform:translateX(-50%);color:#fff;font:700 18px sans-serif;text-shadow:0 1px 3px #000'; o.root.append(el);
  return { covered: false, toast() {}, event() {}, update(s) { const t = Math.floor(s.time); el.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · ${s.kills} · ${s.level}`; }, dispose() { el.remove(); } };
}
